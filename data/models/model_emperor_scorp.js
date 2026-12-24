/**
 * Đường dẫn lưu file: data/models/model_emperor_scorp.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #11 (Nhóm Gốc — Chiến Giáp Chitin & Đuôi Độc)
 * Loài: Bò Cạp Đế Vương (id: 'emperor_scorp') — Hệ Cạn | SizeTier 2 | Tier Medium | Carnivore | Giáp Chitin & Độc
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 84x56 -> 92x62px đúng tầm vóc Bò Cạp Đế Vương: mai giáp chitin phân đốt bóng loáng,
 *   cặp càng kẹp giáp khổng lồ đa khớp có răng cưa, 6 chân nhện khớp gập bám đất & đuôi độc 4 đốt uốn cong
 *   chữ C mang bầu nọc dạ quang (#7eff47) kèm kim chích đen sắc; 0% khối hộp thô.
 * - Phối màu nâu gụ chitin bóng (#783b26) + đường gân nọc xanh dạ quang độc nhất, đổ bóng 4 sắc độ thể tích
 *   (rimHighlight -> base -> midShadow -> deep), bộ 3 chân & càng phía xa tối hơn 21% lệch pha 5px ở góc ngang.
 * - Đòn Chích Độc 3 pha (Anticipation -> Strike -> Recoil) quất vút kim chích kèm giọt nọc văng sắc nét,
 *   6 đầu móng chân chạm sát đáy khung vẽ (y = 54 -> 0px hở đất ở cả 4 hướng), chuẩn hóa headAnchor /
 *   spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: mắt to 2 đốm sáng, má hồng, càng tròn nhỏ xinh & đuôi cuộn gọn),
 *   dị hình Đực/Cái (càng kẹp bản rộng viền đồng ở con Đực), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 84;
  const CELL_H = 56;
  const DISPLAY_W = 92;
  const DISPLAY_H = 62;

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

  function px(ctx, x, y, w, h, color) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    if (rw <= 0 || rh <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(rx, ry, rw, rh);
  }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 120, g: 59, b: 38 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 120, g: 59, b: 38 };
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
    return rgbToHex(
      a.r + (b.r - a.r) * t,
      a.g + (b.g - a.g) * t,
      a.b + (b.b - a.b) * t
    );
  }

  function build4Tones(baseHex, rimTint) {
    return {
      rim: mixHex(baseHex, rimTint || '#ffdcc2', 0.42),
      base: baseHex,
      mid: shadeHex(baseHex, 0.76),
      deep: shadeHex(baseHex, 0.48)
    };
  }

  function buildFar4Tones(tones) {
    return {
      rim: shadeHex(tones.rim, 0.79),
      base: shadeHex(tones.base, 0.79),
      mid: shadeHex(tones.mid, 0.79),
      deep: shadeHex(tones.deep, 0.79)
    };
  }

  function makePalette(pal) {
    const rawBase = (pal && pal.base) || '#783b26';
    const rawAccent = (pal && pal.accent) || '#7eff47';
    const isBaby = !!(pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv'));
    const gender = (pal && (pal.gender || pal.sex)) || 'M';
    const isMale = gender === 'M' || gender === 'male';
    const elem = (pal && (pal.element || pal.elementalType || pal.elem)) || '';

    // Dị hình: Đực chitin nâu đỏ sẫm bóng gắt, Cái nâu hạt dẻ ấm, Con non sáng mềm hơn
    let shellBase = rawBase;
    if (isBaby) shellBase = mixHex(rawBase, '#d48d68', 0.28);
    else if (!isMale) shellBase = mixHex(rawBase, '#9c5a3e', 0.16);

    const shell = build4Tones(shellBase, '#ffd8b8');
    const farShell = buildFar4Tones(shell);

    // Giáp càng kẹp sẫm bóng (đực ánh đồng rực hơn)
    const clawBase = isMale ? mixHex(shellBase, '#5c1f12', 0.32) : mixHex(shellBase, '#6e3220', 0.2);
    const claw = build4Tones(clawBase, '#ffc89e');
    const farClaw = buildFar4Tones(claw);

    // Khe khớp & bụng dưới mềm (membrane)
    const jointBase = mixHex(shellBase, '#c89b6e', 0.42);
    const joint = build4Tones(jointBase, '#fff0d6');

    // Nọc độc dạ quang (đổi theo nguyên tố nếu có)
    let venomBase = rawAccent;
    if (elem === 'fire') venomBase = '#ff6d00';
    else if (elem === 'ice') venomBase = '#40e0ff';
    else if (elem === 'lightning') venomBase = '#ffee58';
    else if (elem === 'poison') venomBase = '#76ff03';
    const venom = {
      rim: '#f4ffd6',
      base: venomBase,
      mid: shadeHex(venomBase, 0.74),
      deep: shadeHex(venomBase, 0.45)
    };

    // Kim chích & răng càng obsidian đen bóng
    const barb = {
      rim: '#7a8a8e',
      base: '#2b2428',
      mid: '#1b1418',
      deep: '#0e0a0c'
    };

    return {
      isBaby,
      isMale,
      elem,
      shell,
      farShell,
      claw,
      farClaw,
      joint,
      venom,
      barb,
      eyeGlow: venomBase,
      eyeDark: '#160d0a',
      cheek: '#f08a82',
      outline: (pal && pal.outline) || '#1c0f0a'
    };
  }

  // Vẽ hình bầu dục thể tích 4 sắc độ bước pixel hữu cơ (0% khối hộp thô)
  function drawVolumetricOval(ctx, cx, cy, rx, ry, t, opts) {
    const irx = Math.max(1, Math.round(rx));
    const iry = Math.max(1, Math.round(ry));
    const icx = Math.round(cx);
    const icy = Math.round(cy);
    const rimFrac = (opts && opts.rimFrac !== undefined) ? opts.rimFrac : 0.24;
    const midFrac = (opts && opts.midFrac !== undefined) ? opts.midFrac : 0.64;
    const deepFrac = (opts && opts.deepFrac !== undefined) ? opts.deepFrac : 0.84;

    for (let dy = -iry; dy <= iry; dy++) {
      const ny = dy / (iry + 0.35);
      const halfW = Math.round(irx * Math.sqrt(Math.max(0, 1 - ny * ny)));
      if (halfW <= 0) continue;
      const y = icy + dy;
      const fracY = (dy + iry) / (2 * iry || 1);

      let rowCol = t.base;
      if (fracY < rimFrac) rowCol = t.rim;
      else if (fracY >= deepFrac) rowCol = t.deep;
      else if (fracY >= midFrac) rowCol = t.mid;

      px(ctx, icx - halfW, y, halfW * 2, 1, rowCol);
      if (halfW >= 4 && fracY >= rimFrac && fracY < deepFrac) {
        px(ctx, icx - halfW, y, 1, 1, t.mid);
        px(ctx, icx + halfW - 1, y, 1, 1, t.mid);
      }
      // Vệt bóng chitin sắc nét ở phần trên mai
      if (halfW >= 4 && fracY >= 0.14 && fracY <= 0.28) {
        const glossW = Math.max(2, Math.round(halfW * 0.75));
        px(ctx, icx - Math.round(glossW * 0.55), y, glossW, 1, t.rim);
      }
    }
  }

  // Vẽ đoạn nối khớp (chân nhện / đốt đuôi / tay càng) thon mượt 4 sắc độ
  function drawTaperedSegment(ctx, x0, y0, x1, y1, r0, r1, t) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(2, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 1.4));
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = x0 + dx * u;
      const y = y0 + dy * u;
      const r = r0 + (r1 - r0) * u;
      const ir = Math.max(1, Math.round(r));
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ir === 1) {
        px(ctx, ix, iy, 1, 1, u < 0.35 ? t.rim : t.base);
      } else {
        for (let oy = -ir; oy <= ir; oy++) {
          const hw = Math.round(ir * Math.sqrt(Math.max(0, 1 - (oy / (ir + 0.3)) * (oy / (ir + 0.3)))));
          if (hw <= 0) continue;
          const fy = (oy + ir) / (2 * ir);
          const col = fy < 0.26 ? t.rim : (fy > 0.78 ? t.deep : (fy > 0.56 ? t.mid : t.base));
          px(ctx, ix - hw, iy + oy, hw * 2, 1, col);
        }
      }
    }
  }

  // Vẽ 1 chân nhện khớp gập 2 đốt (đùi nâng -> cẳng gập -> móng nhọn chạm đất)
  function drawArachnidLeg(ctx, hipX, hipY, kneeX, kneeY, footX, footY, tones, isFar) {
    drawTaperedSegment(ctx, hipX, hipY, kneeX, kneeY, isFar ? 1.8 : 2.1, isFar ? 1.4 : 1.7, tones);
    drawTaperedSegment(ctx, kneeX, kneeY, footX, footY, isFar ? 1.4 : 1.7, 1.0, tones);
    // Đốm khớp đầu gối sáng nhẹ
    px(ctx, kneeX, kneeY - 1, 1, 1, tones.rim);
    // Đầu móng bám đất chắc chắn
    px(ctx, footX - 1, footY, 2, 1, tones.deep);
  }

  // Vẽ càng kẹp khổng lồ (chela) hướng trái trong góc ngang
  function drawSidePincer(ctx, shX, shY, clawX, clawY, openAmt, tones, P, isFar) {
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    // Khớp cánh tay nối từ vai ra càng
    const elbowX = Math.round((shX + clawX) * 0.5) + 1;
    const elbowY = Math.round((shY + clawY) * 0.5) + 2;
    drawTaperedSegment(ctx, shX, shY, elbowX, elbowY, isBaby ? 2.0 : 2.5, isBaby ? 1.8 : 2.3, tones);
    drawTaperedSegment(ctx, elbowX, elbowY, clawX + 3, clawY, isBaby ? 2.0 : 2.5, isBaby ? 2.4 : 3.2, tones);

    // Bầu càng to tròn phồng (chela palm)
    const palmRX = isBaby ? 4 : (isMale ? 6 : 5);
    const palmRY = isBaby ? 3 : (isMale ? 5 : 4);
    drawVolumetricOval(ctx, clawX, clawY, palmRX, palmRY, tones, { rimFrac: 0.24, midFrac: 0.64, deepFrac: 0.86 });

    // Hai gọng kẹp (mở rộng khi tấn công)
    const jawLen = isBaby ? 4 : (isMale ? 8 : 6);
    const spread = Math.round(1.5 + openAmt * 3.0);
    const upperTipX = clamp(clawX - palmRX - jawLen + 2, 2, CELL_W - 2);
    const upperTipY = clamp(clawY - spread - 1, 4, CELL_H - 4);
    const lowerTipX = clamp(clawX - palmRX - jawLen + 3, 2, CELL_W - 2);
    const lowerTipY = clamp(clawY + spread + 1, 4, CELL_H - 3);

    drawTaperedSegment(ctx, clawX - palmRX + 2, clawY - 1, upperTipX, upperTipY, isBaby ? 1.5 : 2.0, 0.9, tones);
    drawTaperedSegment(ctx, clawX - palmRX + 2, clawY + 1, lowerTipX, lowerTipY, isBaby ? 1.3 : 1.7, 0.8, tones);
    // Răng cưa đen bên trong hàm càng (chỉ rõ trên càng gần trưởng thành)
    if (!isFar && !isBaby) {
      px(ctx, upperTipX + 2, upperTipY + 1, 1, 1, P.barb.base);
      px(ctx, lowerTipX + 2, lowerTipY - 1, 1, 1, P.barb.base);
    }
  }

  // Vẽ bầu nọc dạ quang (telson) & kim chích cong obsidian
  function drawVenomStinger(ctx, bx, by, dirX, dirY, P, isAtkStrike) {
    const isBaby = P.isBaby;
    // Bầu nọc phát sáng xanh dạ quang (4 sắc độ, 0% shadowBlur)
    drawVolumetricOval(ctx, bx, by, isBaby ? 2.5 : 3.5, isBaby ? 2.2 : 3.0, P.venom, { rimFrac: 0.3, midFrac: 0.68, deepFrac: 0.88 });
    // Đốm phản quang trắng trên bầu nọc
    px(ctx, bx - 1, by - 1, 1, 1, '#ffffff');
    // Kim chích cong sắc màu obsidian
    const tipX = clamp(bx + dirX * (isBaby ? 4 : 6), 2, CELL_W - 2);
    const tipY = clamp(by + dirY * (isBaby ? 3 : 5), 2, CELL_H - 3);
    drawTaperedSegment(ctx, bx + dirX, by + dirY * 0.5, tipX, tipY, isBaby ? 1.2 : 1.6, 0.7, P.barb);
    // Giọt nọc xanh văng ở đầu kim khi tấn công
    if (isAtkStrike) {
      px(ctx, clamp(tipX + dirX * 2, 2, CELL_W - 3), clamp(tipY + dirY, 2, CELL_H - 3), 2, 2, P.venom.base);
      px(ctx, clamp(tipX + dirX * 4, 2, CELL_W - 2), clamp(tipY + dirY * 2 + 1, 2, CELL_H - 2), 1, 1, P.venom.rim);
    }
  }

  // Vẽ mắt bò cạp (Con non to tròn 2 đốm sáng + má hồng / Trưởng thành mắt dạ quang sắc lạnh)
  function drawEye(ctx, x, y, P, pose) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (pose.isKO) {
      px(ctx, ix - 1, iy, 3, 1, P.eyeDark);
      px(ctx, ix, iy - 1, 1, 3, P.eyeDark);
      return;
    }
    if (pose.isBlink) {
      px(ctx, ix - 1, iy, 2, 1, P.shell.deep);
      return;
    }
    if (P.isBaby) {
      px(ctx, ix - 1, iy - 1, 3, 3, P.eyeDark);
      px(ctx, ix - 1, iy - 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 2, 2, 1, P.cheek);
    } else {
      // Đôi mắt dạ quang 2px + phản quang 1px
      px(ctx, ix - 1, iy - 1, 3, 2, P.eyeDark);
      px(ctx, ix, iy - 1, 2, 1, P.eyeGlow);
      px(ctx, ix, iy - 1, 1, 1, '#ffffff');
    }
  }

  // =========================================================================
  // GÓC NGANG (LEFT — xoay gương sang RIGHT ở ngoài)
  // Mặt & càng hướng TRÁI, Đuôi độc uốn cong chữ C từ PHẢI vồng cao lên trên đầu.
  // Ground = y = 54 (maxY = CELL_H - 2 = 54)
  // =========================================================================
  function drawSideView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 54
    const isBaby = P.isBaby;
    const breathY = Math.round(pose.breathY || 0);
    const ant = pose.anticipation || 0;
    const stk = pose.strike || 0;
    const rec = pose.recoil || 0;

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const bodyShiftX = Math.round(ant * 2.0 - stk * 3.5 + rec * 1.0);
    const bodyCX = 46 + bodyShiftX;
    const bodyCY = (isBaby ? 40 : 38) + breathY;
    const limbs = pose.limbs || [];

    // 1. BỘ 3 CHÂN NHỆN PHÍA XA (tối hơn 21%, lệch pha 5px về phía phải để tách 2.5D rõ)
    const legOffsetsX = isBaby ? [-7, 0, 7] : [-10, 0, 10];
    for (let i = 0; i < 3; i++) {
      const lm = limbs[i] || { x: 0, y: 0 };
      const hx = bodyCX + legOffsetsX[i] + 5;
      const hy = bodyCY + 2;
      const kx = clamp(hx + (i - 1) * 4 + Math.round(lm.x * 0.5), 10, CELL_W - 8);
      const ky = bodyCY - (isBaby ? 2 : 3) + Math.round(lm.y * 0.5);
      const fx = clamp(hx + (i - 1) * 6 + Math.round(lm.x), 8, CELL_W - 6);
      const fy = clamp(GROUND_Y - 1 + Math.round(lm.y), 46, GROUND_Y - 1);
      drawArachnidLeg(ctx, hx, hy, kx, ky, fx, fy, P.farShell, true);
    }

    // 2. CÀNG KẸP PHÍA XA (tối hơn 21%, lệch pha 5px về trước-trên)
    const clawOpen = pose.isAtk ? clamp(ant * 0.8 + stk * 1.0, 0, 1) : 0.15;
    const farClawX = clamp(bodyCX - (isBaby ? 20 : 26) - Math.round(stk * 2), 14, 34);
    const farClawY = clamp(bodyCY - (isBaby ? 4 : 6) - Math.round(ant * 2), 20, 44);
    drawSidePincer(ctx, bodyCX - 10, bodyCY - 2, farClawX, farClawY, clawOpen, P.farClaw, P, true);

    // 3. ĐUÔI ĐỘC 4 ĐỐT UỐN CONG CHỮ C VỒNG CAO QUA LƯNG (metasoma 4 đốt)
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const t2 = pose.tail2 || { dx: 0, dy: 0 };
    const t3 = pose.tail3 || { dx: 0, dy: 0 };

    // Đòn chích 3 pha: thu đuôi ra sau (ant) -> quất mạnh vươn tới trước (stk)
    const whipX = Math.round(ant * 5.0 - stk * 11.0 + rec * 2.0);
    const whipY = Math.round(-ant * 2.5 + stk * 4.5);

    const p0x = bodyCX + (isBaby ? 11 : 15);
    const p0y = bodyCY - 1;
    const p1x = clamp(p0x + (isBaby ? 6 : 9) + Math.round(t0.dx) + Math.round(ant * 2), 54, CELL_W - 5);
    const p1y = clamp(p0y - (isBaby ? 7 : 10) + Math.round(t0.dy), 16, 38);
    const p2x = clamp(p1x - (isBaby ? 2 : 3) + Math.round(t1.dx) + Math.round(whipX * 0.35), 46, CELL_W - 6);
    const p2y = clamp(p1y - (isBaby ? 8 : 11) + Math.round(t1.dy), 8, 28);
    const p3x = clamp(p2x - (isBaby ? 9 : 13) + Math.round(t2.dx) + Math.round(whipX * 0.7), 30, CELL_W - 10);
    const p3y = clamp(p2y - (isBaby ? 2 : 4) + Math.round(t2.dy) + Math.round(whipY * 0.5), 6, 22);
    const bulbX = clamp(p3x - (isBaby ? 7 : 10) + Math.round(t3.dx) + Math.round(whipX * 0.5), 14, 58);
    const bulbY = clamp(p3y + (isBaby ? 4 : 5) + Math.round(t3.dy) + Math.round(whipY * 0.6), 7, 30);

    drawTaperedSegment(ctx, p0x, p0y, p1x, p1y, isBaby ? 3.5 : 4.4, isBaby ? 3.0 : 3.7, P.shell);
    drawTaperedSegment(ctx, p1x, p1y, p2x, p2y, isBaby ? 3.0 : 3.7, isBaby ? 2.6 : 3.2, P.shell);
    drawTaperedSegment(ctx, p2x, p2y, p3x, p3y, isBaby ? 2.6 : 3.2, isBaby ? 2.2 : 2.8, P.shell);
    drawTaperedSegment(ctx, p3x, p3y, bulbX + 2, bulbY, isBaby ? 2.2 : 2.7, isBaby ? 1.8 : 2.2, P.shell);

    // Khe dạ quang tại 3 khớp đốt đuôi
    px(ctx, p1x - 1, p1y, 2, 1, P.venom.base);
    px(ctx, p2x - 1, p2y, 2, 1, P.venom.base);
    px(ctx, p3x - 1, p3y, 2, 1, P.venom.base);

    // Bầu nọc dạ quang & kim chích
    drawVenomStinger(ctx, bulbX, bulbY, -1, stk > 0.3 ? 0.9 : 0.6, P, pose.isAtk && stk > 0.25);

    // 4. MAI GIÁP CHITIN PHÂN ĐỐT 4 SẮC ĐỘ (Thân chính + 5 đốt giáp xếp ngói)
    const bodyRX = isBaby ? 13 : 17;
    const bodyRY = isBaby ? 6 : 8;
    // Bụng mềm dưới mai
    drawVolumetricOval(ctx, bodyCX, bodyCY + 3, bodyRX - 2, isBaby ? 4 : 5, P.joint, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    // Mai giáp chính
    drawVolumetricOval(ctx, bodyCX, bodyCY, bodyRX, bodyRY, P.shell, { rimFrac: 0.22, midFrac: 0.62, deepFrac: 0.85 });

    // 4 đường rãnh phân đốt chitin + điểm sáng dạ quang trên sống lưng
    const segXs = isBaby ? [-5, 0, 5] : [-8, -2, 4, 10];
    for (let i = 0; i < segXs.length; i++) {
      const sx = bodyCX + segXs[i];
      px(ctx, sx, bodyCY - bodyRY + 2, 1, bodyRY + 1, P.shell.deep);
      px(ctx, sx + 1, bodyCY - bodyRY + 2, 1, bodyRY - 1, P.shell.rim);
      px(ctx, sx, bodyCY - bodyRY + 2, 1, 1, P.venom.mid);
    }

    // Đầu giáp (prosoma), kìm miệng (chelicerae) & mắt
    const headX = bodyCX - bodyRX + 3;
    const headY = bodyCY + 1;
    drawVolumetricOval(ctx, headX, headY, isBaby ? 5 : 6, isBaby ? 4 : 5, P.shell, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    // Kìm miệng nhỏ phía dưới đầu
    px(ctx, headX - 6, headY + 2, 3, 2, P.barb.base);
    px(ctx, headX - 5, headY + 1, 2, 1, P.venom.mid);
    // Mắt biểu cảm
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    drawEye(ctx, headX - 2 + gx, headY - 1, P, pose);

    // 5. BỘ 3 CHÂN NHỆN PHÍA GẦN (vẽ đè thân, chạm sát y = 54 -> footGap = 0)
    for (let i = 0; i < 3; i++) {
      const lm = limbs[3 + i] || { x: 0, y: 0 };
      const hx = bodyCX + legOffsetsX[i];
      const hy = bodyCY + 4;
      const kx = clamp(hx + (i - 1) * 4 + Math.round(lm.x * 0.5), 8, CELL_W - 10);
      const ky = bodyCY - (isBaby ? 1 : 2) + Math.round(lm.y * 0.5);
      const fx = clamp(hx + (i - 1) * 6 + Math.round(lm.x), 6, CELL_W - 8);
      const fy = clamp(GROUND_Y + Math.round(lm.y), 47, GROUND_Y);
      drawArachnidLeg(ctx, hx, hy, kx, ky, fx, fy, P.shell, false);
    }

    // 6. CÀNG KẸP PHÍA GẦN (bản lớn nổi bật phía tiền cảnh)
    const nearClawX = clamp(bodyCX - (isBaby ? 18 : 23) - Math.round(stk * 3), 13, 36);
    const nearClawY = clamp(bodyCY + 2 + Math.round(stk * 1), 28, GROUND_Y - 7);
    drawSidePincer(ctx, bodyCX - 12, bodyCY + 2, nearClawX, nearClawY, clawOpen, P.claw, P, false);
  }

  // Tư thế KO / Xác thú (lật nghiêng sát đáy, đuôi rũ xuống, chân co quắp)
  function drawSideKO(ctx, P, GROUND_Y) {
    const cx = 44;
    const cy = GROUND_Y - 6;
    drawVolumetricOval(ctx, cx, cy, 16, 6, P.shell, { rimFrac: 0.25, midFrac: 0.66, deepFrac: 0.88 });
    // Đuôi rũ nằm bệt xuống đất
    drawTaperedSegment(ctx, cx + 14, cy, cx + 26, GROUND_Y - 4, 3.2, 2.0, P.shell);
    drawVolumetricOval(ctx, cx + 28, GROUND_Y - 3, 3, 2, P.venom, { rimFrac: 0.3, midFrac: 0.7, deepFrac: 0.9 });
    // Chân co quắp chạm sát đất
    px(ctx, cx - 10, GROUND_Y - 2, 4, 3, P.shell.mid);
    px(ctx, cx - 1, GROUND_Y - 2, 4, 3, P.shell.mid);
    px(ctx, cx + 8, GROUND_Y - 2, 4, 3, P.shell.mid);
    // Càng buông xuôi
    drawVolumetricOval(ctx, cx - 21, GROUND_Y - 4, 5, 3, P.claw, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    drawEye(ctx, cx - 12, cy - 1, P, { isKO: true });
  }

  // =========================================================================
  // GÓC TRƯỚC (DOWN): Cặp càng khổng lồ mở rộng phía trước, đuôi độc vồng cao sau lưng
  // =========================================================================
  function drawDownView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 54
    const cx = Math.round(CELL_W * 0.5); // 42
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const ant = pose.anticipation || 0;
    const stk = pose.strike || 0;
    const limbs = pose.limbs || [];

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    // 1. ĐUÔI ĐỘC VỒNG CAO PHÍA SAU LƯNG (nhô cao phía trên thân)
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const t3 = pose.tail3 || { dx: 0, dy: 0 };
    const tailTopX = cx + Math.round((t1.dx + t3.dx) * 1.1);
    const tailTopY = clamp((isBaby ? 16 : 11) + breathY - Math.round(ant * 2) + Math.round(stk * 5), 6, 26);

    drawTaperedSegment(ctx, cx, 30 + breathY, cx + Math.round(t1.dx * 0.6), tailTopY + 7, isBaby ? 3.4 : 4.2, isBaby ? 2.6 : 3.2, P.farShell);
    drawTaperedSegment(ctx, cx + Math.round(t1.dx * 0.6), tailTopY + 7, tailTopX, tailTopY, isBaby ? 2.6 : 3.2, isBaby ? 2.0 : 2.5, P.shell);
    px(ctx, tailTopX - 1, tailTopY + 4, 2, 1, P.venom.base);
    // Bầu nọc & kim chích hướng thẳng xuống phía trước
    drawVenomStinger(ctx, tailTopX, tailTopY + 1, 0, 1, P, pose.isAtk && stk > 0.25);

    // 2. 6 CHÂN NHỆN XÒE ĐỐI XỨNG 2 BÊN (chạm sát y = 54)
    const pairYs = [33, 39, 44];
    const pairSpans = isBaby ? [16, 18, 15] : [21, 23, 19];
    for (let i = 0; i < 3; i++) {
      const lmL = limbs[i] || { x: 0, y: 0 };
      const lmR = limbs[3 + i] || { x: 0, y: 0 };
      const isFrontPair = i === 2;
      const footBaseY = isFrontPair ? GROUND_Y : (GROUND_Y - (2 - i) * 2);
      const tCol = i === 0 ? P.farShell : P.shell;

      // Trái
      drawArachnidLeg(
        ctx,
        cx - 8, pairYs[i] + breathY,
        cx - pairSpans[i] + 3, pairYs[i] - 3 + Math.round(lmL.y * 0.5),
        cx - pairSpans[i] - Math.round(lmL.x * 0.4), clamp(footBaseY + Math.round(lmL.y), 46, GROUND_Y),
        tCol, i === 0
      );
      // Phải
      drawArachnidLeg(
        ctx,
        cx + 8, pairYs[i] + breathY,
        cx + pairSpans[i] - 3, pairYs[i] - 3 + Math.round(lmR.y * 0.5),
        cx + pairSpans[i] + Math.round(lmR.x * 0.4), clamp(footBaseY + Math.round(lmR.y), 46, GROUND_Y),
        tCol, i === 0
      );
    }

    // 3. THÂN MAI GIÁP PHÂN ĐỐT
    const bodyCY = (isBaby ? 38 : 36) + breathY;
    drawVolumetricOval(ctx, cx, bodyCY, isBaby ? 11 : 14, isBaby ? 8 : 10, P.shell, { rimFrac: 0.22, midFrac: 0.64, deepFrac: 0.86 });
    // Các đường rãnh ngang giáp đốt
    px(ctx, cx - 8, bodyCY - 4, 16, 1, P.shell.deep);
    px(ctx, cx - 9, bodyCY, 18, 1, P.shell.deep);
    px(ctx, cx - 7, bodyCY - 3, 14, 1, P.shell.rim);
    px(ctx, cx - 3, bodyCY - 4, 6, 1, P.venom.mid);

    // Kìm miệng & Đôi mắt phía trước đầu
    const headY = bodyCY + (isBaby ? 5 : 6);
    px(ctx, cx - 3, headY + 2, 2, 3, P.barb.base);
    px(ctx, cx + 1, headY + 2, 2, 3, P.barb.base);
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    drawEye(ctx, cx - (isBaby ? 4 : 5) + gx, headY - 1, P, pose);
    drawEye(ctx, cx + (isBaby ? 4 : 5) + gx, headY - 1, P, pose);

    // 4. CẶP CÀNG KẸP KHỔNG LỒ ĐỐI XỨNG PHÍA TRƯỚC
    const cSpan = isBaby ? 13 : (isMale ? 18 : 16);
    const cY = clamp((isBaby ? 45 : 44) + breathY + Math.round(stk * 2), 36, GROUND_Y - 5);
    const cRX = isBaby ? 4 : (isMale ? 6 : 5);
    const cRY = isBaby ? 3 : (isMale ? 5 : 4);

    // Tay nối vai -> càng
    drawTaperedSegment(ctx, cx - 10, bodyCY + 2, cx - cSpan, cY - 2, 2.2, 2.5, P.claw);
    drawTaperedSegment(ctx, cx + 10, bodyCY + 2, cx + cSpan, cY - 2, 2.2, 2.5, P.claw);
    // Bầu càng trái & phải
    drawVolumetricOval(ctx, cx - cSpan, cY, cRX, cRY, P.claw, { rimFrac: 0.24, midFrac: 0.64, deepFrac: 0.86 });
    drawVolumetricOval(ctx, cx + cSpan, cY, cRX, cRY, P.claw, { rimFrac: 0.24, midFrac: 0.64, deepFrac: 0.86 });
    // Gọng kẹp chĩa xuống trước
    const jawY = clamp(cY + cRY + (isBaby ? 3 : 5), 42, GROUND_Y);
    drawTaperedSegment(ctx, cx - cSpan - 2, cY + 2, cx - cSpan + 1, jawY, 1.8, 0.9, P.claw);
    drawTaperedSegment(ctx, cx - cSpan + 2, cY + 2, cx - cSpan + 4, jawY - 1, 1.5, 0.8, P.claw);
    drawTaperedSegment(ctx, cx + cSpan + 2, cY + 2, cx + cSpan - 1, jawY, 1.8, 0.9, P.claw);
    drawTaperedSegment(ctx, cx + cSpan - 2, cY + 2, cx + cSpan - 4, jawY - 1, 1.5, 0.8, P.claw);
  }

  // =========================================================================
  // GÓC SAU (UP): Đuôi độc 4 đốt vươn lên từ hậu cảnh, yên đặt giữa mai giáp, cặp càng vươn trước
  // =========================================================================
  function drawUpView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 54
    const cx = Math.round(CELL_W * 0.5); // 42
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const ant = pose.anticipation || 0;
    const stk = pose.strike || 0;
    const limbs = pose.limbs || [];

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    // 1. CẶP CÀNG KẸP VƯƠN RA PHÍA TRƯỚC (vẽ trước ở xa -> tối nhẹ 21%)
    const cSpan = isBaby ? 14 : (isMale ? 19 : 17);
    const cY = clamp((isBaby ? 24 : 21) + breathY - Math.round(stk * 3), 10, 30);
    drawTaperedSegment(ctx, cx - 10, 30 + breathY, cx - cSpan, cY + 2, 2.0, 2.4, P.farClaw);
    drawTaperedSegment(ctx, cx + 10, 30 + breathY, cx + cSpan, cY + 2, 2.0, 2.4, P.farClaw);
    drawVolumetricOval(ctx, cx - cSpan, cY, isBaby ? 4 : (isMale ? 6 : 5), isBaby ? 3 : 4, P.farClaw, { rimFrac: 0.25, midFrac: 0.66, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx + cSpan, cY, isBaby ? 4 : (isMale ? 6 : 5), isBaby ? 3 : 4, P.farClaw, { rimFrac: 0.25, midFrac: 0.66, deepFrac: 0.88 });
    drawTaperedSegment(ctx, cx - cSpan, cY - 2, cx - cSpan + 3, clamp(cY - 6, 4, 24), 1.5, 0.8, P.farClaw);
    drawTaperedSegment(ctx, cx + cSpan, cY - 2, cx + cSpan - 3, clamp(cY - 6, 4, 24), 1.5, 0.8, P.farClaw);

    // 2. 6 CHÂN NHỆN XÒE 2 BÊN (chân sau chạm sát y = 54)
    const pairYs = [31, 37, 43];
    const pairSpans = isBaby ? [16, 18, 16] : [20, 23, 20];
    for (let i = 0; i < 3; i++) {
      const lmL = limbs[i] || { x: 0, y: 0 };
      const lmR = limbs[3 + i] || { x: 0, y: 0 };
      const isRearPair = i === 2;
      const footBaseY = isRearPair ? GROUND_Y : (GROUND_Y - (2 - i) * 2);
      const tCol = i === 0 ? P.farShell : P.shell;

      drawArachnidLeg(
        ctx,
        cx - 8, pairYs[i] + breathY,
        cx - pairSpans[i] + 3, pairYs[i] - 3 + Math.round(lmL.y * 0.5),
        cx - pairSpans[i] - Math.round(lmL.x * 0.4), clamp(footBaseY + Math.round(lmL.y), 46, GROUND_Y),
        tCol, i === 0
      );
      drawArachnidLeg(
        ctx,
        cx + 8, pairYs[i] + breathY,
        cx + pairSpans[i] - 3, pairYs[i] - 3 + Math.round(lmR.y * 0.5),
        cx + pairSpans[i] + Math.round(lmR.x * 0.4), clamp(footBaseY + Math.round(lmR.y), 46, GROUND_Y),
        tCol, i === 0
      );
    }

    // 3. MAI GIÁP LƯNG PHÂN ĐỐT (chỗ đặt yên phẳng vững giữa lưng)
    const bodyCY = (isBaby ? 36 : 35) + breathY;
    drawVolumetricOval(ctx, cx, bodyCY, isBaby ? 11 : 14, isBaby ? 9 : 11, P.shell, { rimFrac: 0.22, midFrac: 0.64, deepFrac: 0.86 });
    px(ctx, cx - 8, bodyCY - 4, 16, 1, P.shell.deep);
    px(ctx, cx - 9, bodyCY, 18, 1, P.shell.deep);
    px(ctx, cx - 8, bodyCY + 4, 16, 1, P.shell.deep);
    px(ctx, cx - 2, bodyCY - 2, 4, 1, P.venom.mid);

    // 4. ĐUÔI ĐỘC 4 ĐỐT DỰNG LÊN Ở TIỀN CẢNH (từ gốc đuôi vồng ngược lên cao)
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t2 = pose.tail2 || { dx: 0, dy: 0 };
    const t3 = pose.tail3 || { dx: 0, dy: 0 };

    const tBaseY = bodyCY + (isBaby ? 7 : 9);
    const tMidX = cx + Math.round(t0.dx * 1.2);
    const tMidY = clamp(tBaseY - 8, 28, 46);
    const tTopX = clamp(cx + Math.round((t2.dx + t3.dx) * 1.2), 24, CELL_W - 24);
    const tTopY = clamp((isBaby ? 19 : 13) + breathY + Math.round(ant * 2) - Math.round(stk * 4), 6, 28);

    drawTaperedSegment(ctx, cx, tBaseY, tMidX, tMidY, isBaby ? 3.6 : 4.4, isBaby ? 2.8 : 3.4, P.shell);
    drawTaperedSegment(ctx, tMidX, tMidY, tTopX, tTopY, isBaby ? 2.8 : 3.4, isBaby ? 2.0 : 2.5, P.shell);
    px(ctx, tMidX - 1, tMidY, 2, 1, P.venom.base);
    // Bầu nọc & kim chích hướng lên phía trước
    drawVenomStinger(ctx, tTopX, tTopY, 0, -1, P, pose.isAtk && stk > 0.25);
  }

  // =========================================================================
  // BỘ ĐIỀU PHỐI 4 HƯỚNG
  // =========================================================================
  function renderScorpPose(ctx, dir, pose, pal) {
    const P = makePalette(pal);
    ctx.save();
    if (dir === 'right') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
      drawSideView(ctx, pose, P);
    } else if (dir === 'left') {
      drawSideView(ctx, pose, P);
    } else if (dir === 'up') {
      drawUpView(ctx, pose, P);
    } else {
      drawDownView(ctx, pose, P);
    }
    ctx.restore();
  }

  // =========================================================================
  // VIỀN ĐEN 1PX SẮC NÉT & HITFLASH QUA SCRATCH OFFSCREEN CANVAS (0% shadowBlur)
  // =========================================================================
  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    if (!LIVE_CELL_CTX || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;

    const outlineCol = (pal && pal.outline) || '#1c0f0a';
    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = outlineCol;
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    const flash = (typeof fAlpha === 'number' && fAlpha > 0)
      ? fAlpha
      : ((tf && typeof tf.hitFlash === 'number') ? tf.hitFlash : 0);
    if (flash > 0.01) {
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_MASK_CTX.drawImage(LIVE_OUT, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = '#ffffff';
      LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

      LIVE_OUT_CTX.save();
      LIVE_OUT_CTX.globalAlpha = clamp(flash, 0, 0.85);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 0);
      LIVE_OUT_CTX.restore();
    }

    const dw = (tf && tf.displayW) || DISPLAY_W;
    const dh = (tf && tf.displayH) || DISPLAY_H;
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -dw * 0.5, -dh + 12, dw, dh);
    ctx.imageSmoothingEnabled = prevSmooth;
  }

  function toAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  const EMPEROR_SCORP_MODEL = {
    id: 'emperor_scorp',
    name: 'Bò Cạp Đế Vương',
    version: '1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'medium',
    limbCount: 6,
    touchRadius: 44,
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.46,

    // Điểm neo chuẩn hóa 4 hướng:
    // - spineAnchor / saddleAnchor: đặt yên giữa mai giáp lưng (hướng up không đội lên đầu/càng)
    // - mouthAnchor / muzzleAnchor: vị trí đầu kìm/kim chích
    headAnchor: {
      down:  toAnchor(42, 41),
      up:    toAnchor(42, 24),
      left:  toAnchor(30, 38),
      right: toAnchor(54, 38)
    },
    spineAnchor: {
      down:  toAnchor(42, 34),
      up:    toAnchor(42, 34),
      left:  toAnchor(46, 33),
      right: toAnchor(38, 33)
    },
    saddleAnchor: {
      down:  toAnchor(42, 34),
      up:    toAnchor(42, 34),
      left:  toAnchor(46, 33),
      right: toAnchor(38, 33)
    },
    mouthAnchor: {
      down:  toAnchor(42, 46),
      up:    toAnchor(42, 14),
      left:  toAnchor(20, 38),
      right: toAnchor(64, 38)
    },
    muzzleAnchor: {
      down:  toAnchor(42, 48),
      up:    toAnchor(42, 11),
      left:  toAnchor(16, 36),
      right: toAnchor(68, 36)
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (tương thích ngược & hỗ trợ headOverlay/tailOverlay)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
      const shift = isWalkA ? 2.6 : isWalkB ? -2.6 : 0;

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -1 : 0,
        glanceX: 0,
        tail0: { dx: 0, dy: 0 },
        tail1: { dx: isWalkA ? -0.8 : isWalkB ? 0.8 : 0, dy: isBlink ? 0.6 : 0 },
        tail2: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : 0, dy: isBlink ? 0.9 : 0 },
        tail3: { dx: isBlink ? 1.0 : 0, dy: isBlink ? 1.0 : 0 },
        limbs: [
          { x: -shift, y: isWalkA ? -2 : 0 },
          { x: shift,  y: isWalkB ? -2 : 0 },
          { x: -shift, y: isWalkA ? -2 : 0 },
          { x: shift,  y: isWalkB ? -2 : 0 },
          { x: -shift, y: isWalkA ? -2 : 0 },
          { x: shift,  y: isWalkB ? -2 : 0 }
        ]
      };
      renderScorpPose(ctx, dir, pose, pal);
    },

    /**
     * Render sống động 120-240FPS+ với 6 chân nhện luân phiên, đuôi độc 4 đốt & chích 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, _Shading, _OrganicMotion, fAlpha) {
      const org = (tf && tf.organic) || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const atk = (tf && tf.atkTf) || { anticipation: 0, strike: 0, recoil: 0 };

      const pose = {
        isKO: !!(tf && (tf.isKO || tf.isCorpse)),
        isBlink: !!(org.blink && org.blink.isBlinking),
        isAtk: !!(tf && tf.isAttacking),
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || { dx: 0, dy: 0 },
        tail2: tailSegs[2] || { dx: 0, dy: 0 },
        tail3: tailSegs[3] || { dx: 0, dy: 0 },
        limbs
      };

      if (!LIVE_CELL_CTX) {
        renderScorpPose(ctx, (tf && tf.dir) || 'down', pose, pal);
        return;
      }

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderScorpPose(LIVE_CELL_CTX, (tf && tf.dir) || 'down', pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[EMPEROR_SCORP_MODEL.id] = EMPEROR_SCORP_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);