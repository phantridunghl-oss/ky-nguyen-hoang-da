/**
 * Đường dẫn lưu file: data/models/model_lava_beetle.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #16 (Nhóm Gốc — Chiến Giáp Dung Nham Núi Lửa)
 * Loài: Bọ Dung Nham (id: 'lava_beetle') — Hệ Cạn | SizeTier 1 | Tier Small | Passive | Giáp Đá & Lõi Dung Nham
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 68x48 -> 64x45px đúng tầm vóc Bọ Dung Nham Tier 1 gọn chắc: mai cánh cứng vòm tròn đá núi lửa
 *   (#a82c1d) nứt rãnh dung nham vàng rực (#ffd242), sừng tê giác núi lửa cong vút ánh chóp dung nham, 6 chân giáp
 *   khớp gập bước tripod bám đất; 0% khối hộp thô.
 * - Phối màu đỏ trầm bazan + rãnh dung nham vàng rực độc nhất, đổ bóng 4 sắc độ thể tích (rimHighlight -> base ->
 *   midShadow -> deep), bộ 3 chân phía xa tối hơn 21% lệch pha 5px ở góc ngang.
 * - Đòn Húc Sừng & Hé Mai Dung Nham 3 pha (Anticipation chúi sừng -> Strike bật sừng + hé mai lóe lõi trắng nóng
 *   kèm tàn lửa bay -> Recoil khép mai), đáy 6 chân chạm sát đáy khung vẽ (y = 46 -> 0px hở đất ở cả 4 hướng),
 *   chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: mai tròn bóng xinh, nụ sừng nhỏ, mắt to 2 đốm sáng, má hồng),
 *   dị hình Đực/Cái (Đực sừng chẻ nhánh cao uy lực), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO/Corpse (nguội sẫm).
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 68;
  const CELL_H = 48;
  const DISPLAY_W = 64;
  const DISPLAY_H = 45;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 168, g: 44, b: 29 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 168, g: 44, b: 29 };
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
      rim: mixHex(baseHex, rimTint || '#ffbe9e', 0.38),
      base: baseHex,
      mid: shadeHex(baseHex, 0.75),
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

  function makePalette(pal, isKO) {
    const rawBase = (pal && pal.base) || '#a82c1d';
    const rawAccent = (pal && pal.accent) || '#ffd242';
    const isBaby = !!(pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv'));
    const gender = (pal && (pal.gender || pal.sex)) || 'M';
    const isMale = gender === 'M' || gender === 'male';
    const elem = (pal && (pal.element || pal.elementalType || pal.elem)) || '';

    // Mai giáp bazan đỏ trầm (khi KO nguội sẫm xuống)
    let shellBase = rawBase;
    if (isKO) shellBase = mixHex(rawBase, '#3d2a28', 0.45);
    else if (isBaby) shellBase = mixHex(rawBase, '#e06448', 0.25);
    else if (!isMale) shellBase = mixHex(rawBase, '#c44b33', 0.16);

    const shell = build4Tones(shellBase, '#ffcab0');

    // Đầu, giáp ngực & chân màu đá bazan đen ánh đỏ
    const basaltBase = mixHex(shellBase, '#2d1c1a', 0.62);
    const basalt = build4Tones(basaltBase, '#9e746c');
    const farBasalt = buildFar4Tones(basalt);

    // Dung nham phát sáng (đổi theo nguyên tố; nguội đỏ sẫm khi KO)
    let lavaBase = rawAccent;
    if (elem === 'ice') lavaBase = '#54e8ff';
    else if (elem === 'lightning') lavaBase = '#fff054';
    else if (elem === 'poison') lavaBase = '#9cff38';
    else if (elem === 'fire') lavaBase = '#ff7b24';
    if (isKO) lavaBase = mixHex(lavaBase, '#662418', 0.65);

    const lava = {
      core: isKO ? '#993e24' : '#fffbe0',
      rim: isKO ? '#8a3520' : '#fff2a6',
      base: lavaBase,
      mid: mixHex(lavaBase, '#e04e14', 0.48),
      deep: '#6b1c0e'
    };

    return {
      isBaby,
      isMale,
      elem,
      shell,
      basalt,
      farBasalt,
      lava,
      eyeGlow: lavaBase,
      eyeDark: '#160c0a',
      cheek: '#f58c82',
      outline: (pal && pal.outline) || '#1a0c0a'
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
      if (halfW >= 5 && fracY >= 0.14 && fracY <= 0.26) {
        const glossW = Math.max(2, Math.round(halfW * 0.7));
        px(ctx, icx - Math.round(glossW * 0.55), y, glossW, 1, t.rim);
      }
    }
  }

  // Vẽ đoạn nối thon mượt (chân giáp / sừng cong) 4 sắc độ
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
          const col = fy < 0.28 ? t.rim : (fy > 0.78 ? t.deep : (fy > 0.56 ? t.mid : t.base));
          px(ctx, ix - hw, iy + oy, hw * 2, 1, col);
        }
      }
    }
  }

  // Vẽ 1 chân bọ cánh cứng khớp gập 2 đốt bám đất
  function drawBeetleLeg(ctx, hipX, hipY, kneeX, kneeY, footX, footY, tones, isFar) {
    drawTaperedSegment(ctx, hipX, hipY, kneeX, kneeY, isFar ? 1.8 : 2.1, isFar ? 1.4 : 1.7, tones);
    drawTaperedSegment(ctx, kneeX, kneeY, footX, footY, isFar ? 1.4 : 1.7, 1.0, tones);
    px(ctx, kneeX, kneeY - 1, 1, 1, tones.rim);
    px(ctx, footX - 1, footY, 2, 1, tones.deep);
  }

  // Vẽ mắt bọ dung nham (Con non to tròn 2 đốm sáng + má hồng / Trưởng thành mắt rực sáng 1px specular)
  function drawEye(ctx, x, y, P, pose) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (pose.isKO) {
      px(ctx, ix - 1, iy, 3, 1, P.eyeDark);
      px(ctx, ix, iy - 1, 1, 3, P.eyeDark);
      return;
    }
    if (P.isBaby) {
      px(ctx, ix - 1, iy - 1, 3, 3, P.eyeDark);
      px(ctx, ix - 1, iy - 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 2, 2, 1, P.cheek);
    } else {
      px(ctx, ix - 1, iy - 1, 3, 2, P.eyeDark);
      px(ctx, ix, iy - 1, 2, 1, P.eyeGlow);
      px(ctx, ix, iy - 1, 1, 1, '#ffffff');
    }
  }

  // =========================================================================
  // GÓC NGANG (LEFT — xoay gương sang RIGHT ở ngoài)
  // Mặt & sừng tê giác hướng TRÁI, mai vòm dung nham ở giữa-phải. Ground = y = 46
  // =========================================================================
  function drawSideView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 46
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const ant = pose.anticipation || 0;
    const stk = pose.strike || 0;
    const rec = pose.recoil || 0;
    const isPulse = !!(pose.isPulse || (pose.isAtk && stk > 0.2));

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const bodyShiftX = Math.round(ant * 1.8 - stk * 2.8 + rec * 0.8);
    const bodyCX = 38 + bodyShiftX;
    const bodyCY = (isBaby ? 33 : 30) + breathY;
    const limbs = pose.limbs || [];

    // 1. BỘ 3 CHÂN GIÁP PHÍA XA (tối hơn 21%, lệch pha 5px)
    const legOffsetsX = isBaby ? [-6, 0, 6] : [-9, 0, 9];
    for (let i = 0; i < 3; i++) {
      const lm = limbs[i] || { x: 0, y: 0 };
      const hx = bodyCX + legOffsetsX[i] + 5;
      const hy = bodyCY + 4;
      const kx = clamp(hx + (i - 1) * 3 + Math.round(lm.x * 0.5), 10, CELL_W - 6);
      const ky = bodyCY + 2 + Math.round(lm.y * 0.5);
      const fx = clamp(hx + (i - 1) * 5 + Math.round(lm.x), 8, CELL_W - 5);
      const fy = clamp(GROUND_Y - 1 + Math.round(lm.y), 40, GROUND_Y - 1);
      drawBeetleLeg(ctx, hx, hy, kx, ky, fx, fy, P.farBasalt, true);
    }

    // 2. BỤNG DƯỚI & LÕI DUNG NHAM RỰC (lóe sáng mạnh khi hé mai Strike!)
    const shellRX = isBaby ? 11 : 15;
    const shellRY = isBaby ? 8 : 10;
    drawVolumetricOval(ctx, bodyCX, bodyCY + 4, shellRX - 2, isBaby ? 4 : 5, P.basalt, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });

    // Nếu đang tấn công Strike -> hé mai cánh cứng nâng lên 3px lộ lõi trắng-vàng nóng rực!
    const elytraLift = (pose.isAtk && stk > 0.25) ? 3 : 0;
    if (elytraLift > 0) {
      drawVolumetricOval(ctx, bodyCX + 2, bodyCY - 1, shellRX - 3, isBaby ? 5 : 6, {
        rim: P.lava.core, base: P.lava.base, mid: P.lava.mid, deep: P.lava.deep
      }, { rimFrac: 0.35, midFrac: 0.7, deepFrac: 0.9 });
      // Tàn lửa bay lên (0% shadowBlur)
      px(ctx, bodyCX + 1, clamp(bodyCY - shellRY - 5, 2, 20), 2, 2, P.lava.core);
      px(ctx, bodyCX + 7, clamp(bodyCY - shellRY - 4, 2, 20), 1, 2, P.lava.base);
      px(ctx, bodyCX - 3, clamp(bodyCY - shellRY - 3, 2, 20), 1, 1, P.lava.rim);
    }

    // 3. MAI CÁNH CỨNG VÒM TRÒN ĐÁ NÚI LỬA + RÃNH NỨT DUNG NHAM PHÁT SÁNG
    const shellY = bodyCY - elytraLift;
    drawVolumetricOval(ctx, bodyCX + 2, shellY, shellRX, shellRY, P.shell, { rimFrac: 0.22, midFrac: 0.64, deepFrac: 0.86 });

    // Rãnh nứt dung nham phát sáng phân nhánh trên mai (đổi sáng core khi isPulse/Strike)
    const veinMain = isPulse ? P.lava.core : P.lava.base;
    const veinEdge = isPulse ? P.lava.base : P.lava.mid;
    px(ctx, bodyCX - 4, shellY - 4, 3, 1, veinEdge);
    px(ctx, bodyCX - 2, shellY - 3, 4, 1, veinMain);
    px(ctx, bodyCX + 2, shellY - 2, 5, 1, veinMain);
    px(ctx, bodyCX + 6, shellY - 1, 4, 1, veinEdge);
    // Nhánh nứt phụ lên đỉnh mai & xuống hông
    px(ctx, bodyCX + 2, shellY - 6, 1, 4, veinMain);
    px(ctx, bodyCX + 1, shellY - 7, 2, 1, veinEdge);
    px(ctx, bodyCX + 7, shellY - 5, 1, 4, veinEdge);
    px(ctx, bodyCX + 4, shellY, 1, 4, veinEdge);

    // 4. GIÁP NGỰC (PRONOTUM), ĐẦU BAZAN, MẮT & SỪNG TÊ GIÁC NÚI LỬA
    const pronX = bodyCX - shellRX + 3;
    const pronY = bodyCY + 1;
    drawVolumetricOval(ctx, pronX, pronY, isBaby ? 6 : 8, isBaby ? 6 : 7, P.basalt, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    // Mấu sừng vai nhỏ trên pronotum (trưởng thành)
    if (!isBaby) {
      px(ctx, pronX - 3, pronY - 7, 3, 2, P.basalt.base);
      px(ctx, pronX - 3, pronY - 8, 2, 1, P.lava.base);
    }

    // Đầu nhỏ gắn sừng phía trước
    const headDip = Math.round(ant * 2.5 - stk * 3.5);
    const headX = clamp(pronX - (isBaby ? 6 : 8), 12, 30);
    const headY = clamp(pronY + 2 + headDip, 18, GROUND_Y - 8);
    drawVolumetricOval(ctx, headX, headY, isBaby ? 4.5 : 5.5, isBaby ? 3.8 : 4.5, P.basalt, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });

    // Mắt biểu cảm
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    drawEye(ctx, headX - 1 + gx, headY - 1, P, pose);

    // Sừng tê giác cong vút (lớn & chẻ nhánh ở Đực, thon gọn ở Cái, nụ tròn ở Con Non)
    const hornBaseX = headX - 4;
    const hornBaseY = headY + 1;
    if (isBaby) {
      drawTaperedSegment(ctx, hornBaseX, hornBaseY, hornBaseX - 3, hornBaseY - 3, 1.5, 0.9, P.basalt);
      px(ctx, hornBaseX - 3, hornBaseY - 3, 1, 1, P.lava.base);
    } else {
      const hLen = isMale ? 11 : 8;
      const hMidX = clamp(hornBaseX - Math.round(hLen * 0.6), 4, 24);
      const hMidY = clamp(hornBaseY - 2 - Math.round(stk * 2), 10, 38);
      const hTipX = clamp(hornBaseX - hLen + 2, 2, 22);
      const hTipY = clamp(hornBaseY - (isMale ? 10 : 7) - Math.round(stk * 3), 6, 32);

      drawTaperedSegment(ctx, hornBaseX, hornBaseY, hMidX, hMidY, isMale ? 2.2 : 1.8, isMale ? 1.7 : 1.4, P.basalt);
      drawTaperedSegment(ctx, hMidX, hMidY, hTipX, hTipY, isMale ? 1.7 : 1.4, 0.9, P.basalt);
      // Nhánh chẻ chữ Y ở đầu sừng con Đực
      if (isMale) {
        px(ctx, clamp(hTipX - 2, 2, 22), clamp(hTipY - 1, 4, 30), 2, 1, P.lava.base);
      }
      // Chóp sừng rực dung nham
      px(ctx, hTipX, hTipY, 2, 2, isPulse ? P.lava.core : P.lava.base);
      px(ctx, hTipX + 1, hTipY + 1, 1, 1, P.lava.mid);
    }

    // 5. BỘ 3 CHÂN GIÁP PHÍA GẦN (vẽ đè thân, chạm sát y = 46 -> footGap = 0)
    for (let i = 0; i < 3; i++) {
      const lm = limbs[3 + i] || { x: 0, y: 0 };
      const hx = bodyCX + legOffsetsX[i];
      const hy = bodyCY + 5;
      const kx = clamp(hx + (i - 1) * 3 + Math.round(lm.x * 0.5), 8, CELL_W - 8);
      const ky = bodyCY + 3 + Math.round(lm.y * 0.5);
      const fx = clamp(hx + (i - 1) * 5 + Math.round(lm.x), 6, CELL_W - 7);
      const fy = clamp(GROUND_Y + Math.round(lm.y), 40, GROUND_Y);
      drawBeetleLeg(ctx, hx, hy, kx, ky, fx, fy, P.basalt, false);
    }
  }

  // Tư thế KO / Xác thú (nguội sẫm, nằm bệt sát đáy y = 46)
  function drawSideKO(ctx, P, GROUND_Y) {
    const cx = 36;
    const cy = GROUND_Y - 7;
    drawVolumetricOval(ctx, cx, cy, 15, 7, P.shell, { rimFrac: 0.25, midFrac: 0.66, deepFrac: 0.88 });
    px(ctx, cx - 3, cy - 2, 8, 1, P.lava.mid);
    drawVolumetricOval(ctx, cx - 14, GROUND_Y - 5, 5, 4, P.basalt, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    // Chân co sát đất
    px(ctx, cx - 9, GROUND_Y - 2, 4, 3, P.basalt.mid);
    px(ctx, cx, GROUND_Y - 2, 4, 3, P.basalt.mid);
    px(ctx, cx + 9, GROUND_Y - 2, 4, 3, P.basalt.mid);
    drawEye(ctx, cx - 15, GROUND_Y - 6, P, { isKO: true });
  }

  // =========================================================================
  // GÓC TRƯỚC (DOWN): Mai vòm dung nham sau lưng, sừng tê giác rực sáng đè phía trước
  // =========================================================================
  function drawDownView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 46
    const cx = Math.round(CELL_W * 0.5); // 34
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;
    const isPulse = !!(pose.isPulse || (pose.isAtk && stk > 0.2));
    const limbs = pose.limbs || [];

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    // 1. 6 CHÂN GIÁP XÒE ĐỐI XỨNG 2 BÊN (chân trước chạm sát y = 46 -> footGap = 0)
    const pairYs = [28, 34, 39];
    const pairSpans = isBaby ? [13, 15, 12] : [16, 19, 15];
    for (let i = 0; i < 3; i++) {
      const lmL = limbs[i] || { x: 0, y: 0 };
      const lmR = limbs[3 + i] || { x: 0, y: 0 };
      const footBaseY = i === 2 ? GROUND_Y : (GROUND_Y - (2 - i) * 2);
      const tCol = i === 0 ? P.farBasalt : P.basalt;

      drawBeetleLeg(
        ctx, cx - 7, pairYs[i] + breathY,
        cx - pairSpans[i] + 2, pairYs[i] - 2 + Math.round(lmL.y * 0.5),
        cx - pairSpans[i] - Math.round(lmL.x * 0.4), clamp(footBaseY + Math.round(lmL.y), 39, GROUND_Y),
        tCol, i === 0
      );
      drawBeetleLeg(
        ctx, cx + 7, pairYs[i] + breathY,
        cx + pairSpans[i] - 2, pairYs[i] - 2 + Math.round(lmR.y * 0.5),
        cx + pairSpans[i] + Math.round(lmR.x * 0.4), clamp(footBaseY + Math.round(lmR.y), 39, GROUND_Y),
        tCol, i === 0
      );
    }

    // 2. MAI CÁNH CỨNG VÒM RỘNG + RÃNH DUNG NHAM (hé tách 2 bên lộ lõi nóng khi Strike!)
    const bodyCY = (isBaby ? 31 : 28) + breathY;
    const split = (pose.isAtk && stk > 0.25) ? 2 : 0;
    if (split > 0) {
      drawVolumetricOval(ctx, cx, bodyCY - 2, 7, 7, { rim: P.lava.core, base: P.lava.base, mid: P.lava.mid, deep: P.lava.deep }, { rimFrac: 0.35, midFrac: 0.7, deepFrac: 0.9 });
      px(ctx, cx - 3, clamp(bodyCY - 14, 2, 18), 2, 2, P.lava.core);
      px(ctx, cx + 3, clamp(bodyCY - 13, 2, 18), 1, 2, P.lava.base);
    }
    drawVolumetricOval(ctx, cx - split, bodyCY, isBaby ? 10 : 12, isBaby ? 8 : 10, P.shell, { rimFrac: 0.22, midFrac: 0.64, deepFrac: 0.86 });
    if (split > 0) {
      drawVolumetricOval(ctx, cx + split, bodyCY, isBaby ? 10 : 12, isBaby ? 8 : 10, P.shell, { rimFrac: 0.22, midFrac: 0.64, deepFrac: 0.86 });
      px(ctx, cx - 1, bodyCY - 7, 2, 10, P.lava.core);
    } else {
      const vc = isPulse ? P.lava.core : P.lava.base;
      px(ctx, cx - 1, bodyCY - 7, 2, 8, vc);
      px(ctx, cx - 6, bodyCY - 4, 5, 1, P.lava.base);
      px(ctx, cx + 2, bodyCY - 4, 5, 1, P.lava.base);
    }

    // 3. GIÁP NGỰC, ĐẦU BAZAN, MẮT 2 BÊN & SỪNG TÊ GIÁC RỰC SÁNG Ở CHÍNH GIỮA
    const headCY = (isBaby ? 37 : 36) + breathY - Math.round(stk * 2);
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 7 : 9, isBaby ? 5.5 : 6.5, P.basalt, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    drawEye(ctx, cx - (isBaby ? 4 : 5) + gx, headCY, P, pose);
    drawEye(ctx, cx + (isBaby ? 4 : 5) + gx, headCY, P, pose);

    // Sừng tê giác vươn cong lên chính giữa
    if (isBaby) {
      drawTaperedSegment(ctx, cx, headCY + 2, cx, headCY - 3, 1.5, 0.8, P.basalt);
      px(ctx, cx, headCY - 3, 1, 1, P.lava.base);
    } else {
      const hTipY = clamp(headCY - (isMale ? 13 : 10) - Math.round(stk * 3), 8, 28);
      drawTaperedSegment(ctx, cx, headCY + 3, cx, hTipY, isMale ? 2.2 : 1.8, 0.9, P.basalt);
      if (isMale) {
        px(ctx, cx - 3, hTipY, 7, 2, P.lava.base);
        px(ctx, cx - 2, hTipY - 1, 2, 1, P.lava.core);
        px(ctx, cx + 1, hTipY - 1, 2, 1, P.lava.core);
      } else {
        px(ctx, cx - 1, hTipY, 2, 2, P.lava.base);
      }
    }
  }

  // =========================================================================
  // GÓC SAU (UP): Mai cánh cứng xẻ rãnh dung nham ở tiền cảnh, yên đặt giữa lưng, sừng nhô trước
  // =========================================================================
  function drawUpView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 46
    const cx = Math.round(CELL_W * 0.5); // 34
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;
    const isPulse = !!(pose.isPulse || (pose.isAtk && stk > 0.2));
    const limbs = pose.limbs || [];

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    // 1. ĐẦU & SỪNG TÊ GIÁC NHÔ PHÍA TRƯỚC (vẽ trước ở xa)
    const headCY = clamp((isBaby ? 22 : 19) + breathY - Math.round(stk * 2), 10, 28);
    if (!isBaby) {
      const hTipY = clamp(headCY - (isMale ? 10 : 7), 3, 16);
      drawTaperedSegment(ctx, cx, headCY - 2, cx, hTipY, 1.8, 0.8, P.farBasalt);
      px(ctx, cx - 1, hTipY, 2, 2, P.lava.base);
    }
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 6.5 : 8, isBaby ? 5 : 6, P.farBasalt, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });

    // 2. 6 CHÂN GIÁP XÒE 2 BÊN (chân sau chạm sát y = 46 -> footGap = 0)
    const pairYs = [27, 33, 39];
    const pairSpans = isBaby ? [13, 15, 13] : [16, 19, 16];
    for (let i = 0; i < 3; i++) {
      const lmL = limbs[i] || { x: 0, y: 0 };
      const lmR = limbs[3 + i] || { x: 0, y: 0 };
      const footBaseY = i === 2 ? GROUND_Y : (GROUND_Y - (2 - i) * 2);
      const tCol = i === 0 ? P.farBasalt : P.basalt;

      drawBeetleLeg(
        ctx, cx - 7, pairYs[i] + breathY,
        cx - pairSpans[i] + 2, pairYs[i] - 2 + Math.round(lmL.y * 0.5),
        cx - pairSpans[i] - Math.round(lmL.x * 0.4), clamp(footBaseY + Math.round(lmL.y), 39, GROUND_Y),
        tCol, i === 0
      );
      drawBeetleLeg(
        ctx, cx + 7, pairYs[i] + breathY,
        cx + pairSpans[i] - 2, pairYs[i] - 2 + Math.round(lmR.y * 0.5),
        cx + pairSpans[i] + Math.round(lmR.x * 0.4), clamp(footBaseY + Math.round(lmR.y), 39, GROUND_Y),
        tCol, i === 0
      );
    }

    // 3. MAI CÁNH CỨNG VÒM RỘNG XẺ RÃNH DUNG NHAM (tiền cảnh, chỗ đặt yên phẳng ở giữa mai)
    const bodyCY = (isBaby ? 33 : 31) + breathY;
    const split = (pose.isAtk && stk > 0.25) ? 2 : 0;
    if (split > 0) {
      drawVolumetricOval(ctx, cx, bodyCY, 7, 8, { rim: P.lava.core, base: P.lava.base, mid: P.lava.mid, deep: P.lava.deep }, { rimFrac: 0.35, midFrac: 0.7, deepFrac: 0.9 });
    }
    drawVolumetricOval(ctx, cx - split, bodyCY, isBaby ? 10 : 12, isBaby ? 9 : 11, P.shell, { rimFrac: 0.22, midFrac: 0.64, deepFrac: 0.86 });
    if (split > 0) {
      drawVolumetricOval(ctx, cx + split, bodyCY, isBaby ? 10 : 12, isBaby ? 9 : 11, P.shell, { rimFrac: 0.22, midFrac: 0.64, deepFrac: 0.86 });
      px(ctx, cx - 1, bodyCY - 8, 2, 16, P.lava.core);
    } else {
      const vc = isPulse ? P.lava.core : P.lava.base;
      px(ctx, cx - 1, bodyCY - 8, 2, 16, vc);
      px(ctx, cx - 7, bodyCY - 3, 6, 1, P.lava.base);
      px(ctx, cx + 2, bodyCY - 3, 6, 1, P.lava.base);
      px(ctx, cx - 6, bodyCY + 3, 5, 1, P.lava.mid);
      px(ctx, cx + 2, bodyCY + 3, 5, 1, P.lava.mid);
    }
  }

  // =========================================================================
  // BỘ ĐIỀU PHỐI 4 HƯỚNG
  // =========================================================================
  function renderLavaBeetlePose(ctx, dir, pose, pal) {
    const P = makePalette(pal, !!(pose && pose.isKO));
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

    const outlineCol = (pal && pal.outline) || '#1a0c0a';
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

  const LAVA_BEETLE_MODEL = {
    id: 'lava_beetle',
    name: 'Bọ Dung Nham',
    version: '1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'medium',
    limbCount: 6,
    touchRadius: 36,
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.42,

    // Điểm neo chuẩn hóa 4 hướng:
    // - spineAnchor / saddleAnchor: đặt yên giữa mai giáp dung nham (hướng up không đội lên đầu/sừng)
    // - headAnchor / mouthAnchor / muzzleAnchor: khớp đầu bazan & chóp sừng dung nham
    headAnchor: {
      down:  toAnchor(34, 36),
      up:    toAnchor(34, 19),
      left:  toAnchor(18, 33),
      right: toAnchor(50, 33)
    },
    spineAnchor: {
      down:  toAnchor(34, 27),
      up:    toAnchor(34, 31),
      left:  toAnchor(40, 24),
      right: toAnchor(28, 24)
    },
    saddleAnchor: {
      down:  toAnchor(34, 27),
      up:    toAnchor(34, 31),
      left:  toAnchor(40, 24),
      right: toAnchor(28, 24)
    },
    mouthAnchor: {
      down:  toAnchor(34, 41),
      up:    toAnchor(34, 14),
      left:  toAnchor(12, 34),
      right: toAnchor(56, 34)
    },
    muzzleAnchor: {
      down:  toAnchor(34, 43),
      up:    toAnchor(34, 11),
      left:  toAnchor(9, 28),
      right: toAnchor(59, 28)
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (tương thích ngược & hỗ trợ headOverlay/tailOverlay)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isPulse = frameName === 'idle_b';
      const s = isWalkA ? 2.4 : isWalkB ? -2.4 : 0;

      const pose = {
        isKO: frameName === 'ko_down',
        isPulse,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -1 : 0,
        glanceX: 0,
        glanceY: 0,
        limbs: [
          { x: -s, y: isWalkB ? -1.5 : 0 },
          { x: s,  y: isWalkA ? -1.5 : 0 },
          { x: -s, y: isWalkB ? -1.5 : 0 },
          { x: s,  y: isWalkA ? -1.5 : 0 },
          { x: -s, y: isWalkB ? -1.5 : 0 },
          { x: s,  y: isWalkA ? -1.5 : 0 }
        ]
      };
      renderLavaBeetlePose(ctx, dir, pose, pal);
    },

    /**
     * Render sống động 120-240FPS+ với dáng đi tripod 6 chân, xung sáng dung nham & đòn húc sừng hé mai 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, _Shading, _OrganicMotion, fAlpha) {
      const org = (tf && tf.organic) || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const atk = (tf && tf.atkTf) || { anticipation: 0, strike: 0, recoil: 0 };
      const breathY = (org.breath && org.breath.ribShiftY) || 0;

      const pose = {
        isKO: !!(tf && (tf.isKO || tf.isCorpse)),
        isPulse: breathY < -0.35 || !!(org.blink && org.blink.isBlinking),
        isAtk: !!(tf && tf.isAttacking),
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        limbs: [
          limbs[0] || { x: 0, y: 0 },
          limbs[1] || { x: 0, y: 0 },
          limbs[2] || { x: 0, y: 0 },
          limbs[3] || { x: 0, y: 0 },
          limbs[4] || { x: 0, y: 0 },
          limbs[5] || { x: 0, y: 0 }
        ]
      };

      if (!LIVE_CELL_CTX) {
        renderLavaBeetlePose(ctx, (tf && tf.dir) || 'down', pose, pal);
        return;
      }

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderLavaBeetlePose(LIVE_CELL_CTX, (tf && tf.dir) || 'down', pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[LAVA_BEETLE_MODEL.id] = LAVA_BEETLE_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);