/**
 * Đường dẫn lưu file: data/models/model_cave_bear.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #13 (Nhóm Gốc — Mãnh Thú Bướu Vai Rừng Sâu)
 * Loài: Gấu Hang Động (id: 'cave_bear') — Hệ Cạn | SizeTier 2 | Tier Medium | Carnivore | Tank & Vả Vuốt Gầm
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 86x60 -> 100x70px đúng tầm vóc Gấu Hang Động đồ sộ: bướu vai cơ bắp cao lớn phủ lông xù,
 *   thân gấu vạm vỡ có yếm ngực chữ V màu be sáng (#c9a687), mõm dài mũi đen, đôi tai tròn, đuôi cụt xù &
 *   4 bàn chân to mang bộ móng vuốt ngà cong sắc bén; 0% khối hộp thô.
 * - Phối màu nâu hang động sẫm (#6b4d3b) + mõm & yếm ngực be sáng độc nhất, đổ bóng 4 sắc độ thể tích
 *   (rimHighlight -> base -> midShadow -> deep), chân phía xa tối hơn 21% lệch pha 5px ở góc ngang.
 * - Đòn Đứng Dựng Gầm Vả Móng 3 pha (Anticipation -> Strike -> Recoil) nhấc vai há hàm lộ nanh kèm 3 vệt chém
 *   vuốt sắc nét, đáy 4 bàn chân chạm sát đáy khung vẽ (y = 58 -> 0px hở đất ở cả 4 hướng), chuẩn hóa
 *   headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Gấu Con dễ thương (isBaby: lông nâu mật tròn xù, tai tròn, mắt to 2 đốm sáng, má hồng),
 *   dị hình Đực/Cái (con Đực bướu vai cao & bờm vai sẫm dày), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 86;
  const CELL_H = 60;
  const DISPLAY_W = 100;
  const DISPLAY_H = 70;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 107, g: 77, b: 59 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 107, g: 77, b: 59 };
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

  function build4Tones(baseHex) {
    return {
      rim: mixHex(baseHex, '#f5e4d0', 0.34),
      base: baseHex,
      mid: shadeHex(baseHex, 0.77),
      deep: shadeHex(baseHex, 0.52)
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
    const rawBase = (pal && pal.base) || '#6b4d3b';
    const rawAccent = (pal && pal.accent) || '#c9a687';
    const isBaby = !!(pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv'));
    const gender = (pal && (pal.gender || pal.sex)) || 'M';
    const isMale = gender === 'M' || gender === 'male';
    const elem = (pal && (pal.element || pal.elementalType || pal.elem)) || '';

    // Dị hình: Đực lông nâu sẫm bướu vai dày, Cái nâu ấm nhẹ nhàng hơn, Gấu con nâu mật sáng xù
    let furBase = rawBase;
    if (isBaby) furBase = mixHex(rawBase, '#b8865c', 0.36);
    else if (!isMale) furBase = mixHex(rawBase, '#8f6a52', 0.22);

    const fur = build4Tones(furBase);
    const farFur = buildFar4Tones(fur);

    // Bờm bướu vai sẫm dày ở con Đực
    const humpBase = isMale ? mixHex(fur.deep, '#2b1b12', 0.42) : fur.mid;
    const hump = build4Tones(humpBase);

    // Mõm, yếm ngực chữ V & lòng tai be sáng
    const muzzleBase = (pal && pal.belly) || rawAccent;
    const muzzle = build4Tones(muzzleBase);

    // Móng vuốt ngà trắng sắc nhọn
    const claw = '#f2e8d4';
    const farClaw = shadeHex(claw, 0.79);

    // Vệt chém vuốt & tia nguyên tố
    let slashCol = '#ffffff';
    if (elem === 'fire') slashCol = '#ff7043';
    else if (elem === 'ice') slashCol = '#7aeaff';
    else if (elem === 'lightning') slashCol = '#ffee58';
    else if (elem === 'poison') slashCol = '#9cff38';

    return {
      isBaby,
      isMale,
      elem,
      fur,
      farFur,
      hump,
      muzzle,
      claw,
      farClaw,
      slashCol,
      nose: '#1d1410',
      mouthRed: '#8f2626',
      fang: '#ffffff',
      eyeIris: isMale ? '#d98a2b' : '#b87a38',
      eyeDark: '#170f0b',
      cheek: '#f08a82',
      outline: (pal && pal.outline) || '#1c110b'
    };
  }

  // Vẽ hình bầu dục thể tích 4 sắc độ bước pixel hữu cơ (0% khối hộp thô)
  function drawVolumetricOval(ctx, cx, cy, rx, ry, t, opts) {
    const irx = Math.max(1, Math.round(rx));
    const iry = Math.max(1, Math.round(ry));
    const icx = Math.round(cx);
    const icy = Math.round(cy);
    const rimFrac = (opts && opts.rimFrac !== undefined) ? opts.rimFrac : 0.24;
    const midFrac = (opts && opts.midFrac !== undefined) ? opts.midFrac : 0.65;
    const deepFrac = (opts && opts.deepFrac !== undefined) ? opts.deepFrac : 0.85;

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
    }
  }

  // Vẽ đoạn nối thon mượt 4 sắc độ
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

  // Vẽ chân gấu đồ sộ có lông xù & bàn chân bè mang 3 móng vuốt dài trắng ngà (mặt ngang)
  function drawSideBearLeg(ctx, hipX, hipY, footX, groundY, wTop, wFoot, tones, clawCol, isFar) {
    const legH = Math.max(4, Math.round(groundY - hipY));
    for (let i = 0; i <= legH; i++) {
      const u = i / (legH || 1);
      const bend = Math.sin(u * Math.PI) * (isFar ? 1.0 : 1.4);
      const cx = hipX + (footX - hipX) * u + bend;
      const halfW = Math.max(2, Math.round((wTop + (wFoot - wTop) * u) * 0.5));
      const y = Math.round(hipY + i);

      px(ctx, cx - halfW, y, halfW * 2, 1, tones.base);
      px(ctx, cx - halfW, y, Math.max(1, Math.round(halfW * 0.42)), 1, tones.rim);
      px(ctx, cx + halfW - Math.max(1, Math.round(halfW * 0.45)), y, Math.max(1, Math.round(halfW * 0.45)), 1, tones.mid);
      if (u > 0.8) {
        px(ctx, cx - halfW, y, halfW * 2, 1, tones.mid);
        px(ctx, cx + halfW - 1, y, 1, 1, tones.deep);
      }
    }
    // Bàn chân gấu to bè chạm sát y = groundY + 3 móng vuốt ngà cong chĩa về trước (trái)
    const fx = Math.round(footX);
    const fy = Math.round(groundY);
    const fw = Math.max(5, Math.round(wFoot));
    px(ctx, fx - Math.round(fw * 0.6), fy - 2, fw + 2, 2, tones.mid);
    px(ctx, fx - Math.round(fw * 0.6), fy, fw + 2, 1, tones.deep);
    // 3 móng vuốt dài trắng ngà
    const cStart = fx - Math.round(fw * 0.6) - 2;
    px(ctx, cStart, fy - 1, 3, 1, clawCol);
    px(ctx, cStart - 1, fy, 2, 1, clawCol);
    px(ctx, cStart + 2, fy, 2, 1, clawCol);
  }

  // Vẽ chân gấu mặt trước/sau (down/up)
  function drawFrontBackBearLeg(ctx, cx, topY, groundY, wTop, wFoot, tones, clawCol, showClaws) {
    const legH = Math.max(4, Math.round(groundY - topY));
    for (let i = 0; i <= legH; i++) {
      const u = i / (legH || 1);
      const halfW = Math.max(2, Math.round((wTop + (wFoot - wTop) * u) * 0.5));
      const y = Math.round(topY + i);
      px(ctx, cx - halfW, y, halfW * 2, 1, tones.base);
      px(ctx, cx - halfW + 1, y, Math.max(1, Math.round(halfW * 0.55)), 1, tones.rim);
      px(ctx, cx + halfW - 1, y, 1, 1, tones.mid);
      px(ctx, cx - halfW, y, 1, 1, tones.mid);
      if (u > 0.8) px(ctx, cx - halfW, y, halfW * 2, 1, tones.mid);
    }
    const fw = Math.max(5, Math.round(wFoot));
    px(ctx, cx - Math.round(fw * 0.55), groundY, fw + 1, 1, tones.deep);
    if (showClaws) {
      px(ctx, cx - Math.round(fw * 0.45), groundY - 1, 2, 2, clawCol);
      px(ctx, cx - 1, groundY - 1, 2, 2, clawCol);
      px(ctx, cx + Math.round(fw * 0.25), groundY - 1, 2, 2, clawCol);
    }
  }

  // Vẽ mắt gấu biểu cảm (Trưởng thành oai dữ / Gấu con to tròn 2 đốm sáng + má hồng)
  function drawEye(ctx, x, y, P, pose) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (pose.isKO) {
      px(ctx, ix - 1, iy, 3, 1, P.eyeDark);
      px(ctx, ix, iy - 1, 1, 3, P.eyeDark);
      return;
    }
    if (pose.isBlink) {
      px(ctx, ix - 1, iy, 2, 1, P.fur.deep);
      return;
    }
    if (P.isBaby) {
      px(ctx, ix - 1, iy - 1, 3, 3, P.eyeDark);
      px(ctx, ix - 1, iy - 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 2, 2, 1, P.cheek);
    } else {
      px(ctx, ix - 1, iy - 2, 3, 1, P.fur.deep);
      px(ctx, ix, iy - 1, 2, 2, P.eyeIris);
      px(ctx, ix, iy, 1, 1, P.eyeDark);
      px(ctx, ix + 1, iy - 1, 1, 1, '#ffffff');
    }
  }

  // =========================================================================
  // GÓC NGANG (LEFT — xoay gương sang RIGHT ở ngoài)
  // Mặt hướng TRÁI, đuôi cụt hướng PHẢI. Ground = y = 58 (maxY = CELL_H - 2 = 58)
  // =========================================================================
  function drawSideView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 58
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const ant = pose.anticipation || 0;
    const stk = pose.strike || 0;
    const rec = pose.recoil || 0;

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    // Đòn Đứng Dựng Vả Móng 3 pha: nâng phần thân trước & vung tay trước quất vuốt
    const rearLift = Math.round((ant * 3.0 + stk * 7.5 - rec * 1.5) * (isBaby ? 0.55 : 1.0));
    const bodyShiftX = Math.round(ant * 2.0 - stk * 3.0 + rec * 1.0);

    const torsoCX = 48 + bodyShiftX;
    const torsoCY = (isBaby ? 40 : 35) + breathY - Math.round(rearLift * 0.35);
    const torsoRX = isBaby ? 13 : 18;
    const torsoRY = isBaby ? 10 : 12;

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    // 1. CHÂN PHÍA XA (tối hơn 21%, lệch pha 5px)
    drawSideBearLeg(
      ctx,
      torsoCX + (isBaby ? 8 : 13), torsoCY + 5,
      clamp(torsoCX + (isBaby ? 10 : 15) + Math.round(legFR.x), 20, CELL_W - 7),
      clamp(GROUND_Y - 1 + Math.round(legFR.y), 50, GROUND_Y - 1),
      isBaby ? 7 : 10, isBaby ? 6 : 8,
      P.farFur, P.farClaw, true
    );
    // Chân trước xa (nhấc lên vả khi tấn công)
    if (pose.isAtk && stk > 0.25) {
      const fPawX = clamp(torsoCX - (isBaby ? 18 : 26), 12, 38);
      const fPawY = clamp(torsoCY - 2 - Math.round(rearLift * 0.5), 14, 44);
      drawTaperedSegment(ctx, torsoCX - 10, torsoCY, fPawX, fPawY, isBaby ? 3.5 : 4.5, isBaby ? 2.8 : 3.5, P.farFur);
      px(ctx, fPawX - 4, fPawY - 1, 3, 1, P.farClaw);
      px(ctx, fPawX - 4, fPawY + 1, 3, 1, P.farClaw);
    } else {
      drawSideBearLeg(
        ctx,
        torsoCX - (isBaby ? 10 : 14), torsoCY + 5,
        clamp(torsoCX - (isBaby ? 11 : 15) + Math.round(legFF.x), 14, CELL_W - 14),
        clamp(GROUND_Y - 1 + Math.round(legFF.y), 50, GROUND_Y - 1),
        isBaby ? 7 : 9, isBaby ? 6 : 8,
        P.farFur, P.farClaw, true
      );
    }

    // 2. THÂN GẤU ĐỒ SỘ + BƯỚU VAI CƠ BẮP + ĐUÔI CỤT XÙ + YẾM NGỰC BE SÁNG
    // Đuôi cụt tròn xù ở mông phải
    drawVolumetricOval(ctx, torsoCX + torsoRX + 1, torsoCY - 1, isBaby ? 2.5 : 3.5, isBaby ? 2.5 : 3.5, P.fur, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });

    // Thân chính đồ sộ 4 sắc độ
    drawVolumetricOval(ctx, torsoCX, torsoCY, torsoRX, torsoRY, P.fur, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.86 });

    // Bướu vai cơ bắp khổng lồ (đặc trưng Gấu Hang Động — Đực cao & xù bờm hơn)
    const humpX = torsoCX - (isBaby ? 5 : 8);
    const humpY = torsoCY - (isBaby ? 5 : (isMale ? 9 : 7)) - Math.round(rearLift * 0.35);
    const humpRX = isBaby ? 7 : (isMale ? 11 : 9);
    const humpRY = isBaby ? 6 : (isMale ? 9 : 7);
    drawVolumetricOval(ctx, humpX, humpY, humpRX, humpRY, (isMale && !isBaby) ? P.hump : P.fur, { rimFrac: 0.22, midFrac: 0.64, deepFrac: 0.86 });

    // Búi lông xù hữu cơ dọc bướu vai & mông (0% đường thẳng thô)
    px(ctx, humpX - 3, humpY - humpRY, 4, 2, P.fur.rim);
    px(ctx, humpX + 2, humpY - humpRY + 1, 3, 2, P.fur.rim);
    px(ctx, torsoCX + 6, torsoCY - torsoRY + 1, 4, 2, P.fur.rim);

    // Yếm ngực chữ V màu be sáng dưới cổ-ngực
    drawVolumetricOval(ctx, torsoCX - (isBaby ? 9 : 13), torsoCY + 2 - Math.round(rearLift * 0.4), isBaby ? 4 : 5, isBaby ? 5 : 6, P.muzzle, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });

    // 3. ĐẦU GẤU BẢN RỘNG, TAI TRÒN, MÕM BE SÁNG & HÀM GẦM LỘ NANH
    const headX = clamp(torsoCX - torsoRX - (isBaby ? 3 : 5) + Math.round((pose.neck0 && pose.neck0.dx) || 0), 16, 40);
    const headY = clamp(torsoCY - (isBaby ? 3 : 5) - Math.round(rearLift * 0.75) + Math.round((pose.neck0 && pose.neck0.dy) || 0), 10, 40);

    // Tai tròn phía xa
    drawVolumetricOval(ctx, headX + 3, headY - (isBaby ? 6 : 7), isBaby ? 2.5 : 3, isBaby ? 2.5 : 3, P.farFur, { rimFrac: 0.3, midFrac: 0.7, deepFrac: 0.9 });

    // Hộp sọ gấu rộng khỏe
    drawVolumetricOval(ctx, headX, headY, isBaby ? 6.5 : 8, isBaby ? 6 : 7, P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });

    // Tai tròn phía gần (có lòng tai be ấm)
    drawVolumetricOval(ctx, headX + 5, headY - (isBaby ? 5 : 6), isBaby ? 2.5 : 3, isBaby ? 2.5 : 3, P.fur, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
    px(ctx, headX + 4, headY - (isBaby ? 5 : 6), 2, 2, P.muzzle.mid);

    // Mõm dài be sáng + mũi đen to
    const snoutX = headX - (isBaby ? 6 : 8);
    const snoutY = headY + 1;
    drawVolumetricOval(ctx, snoutX, snoutY, isBaby ? 3.5 : 4.5, isBaby ? 2.8 : 3.5, P.muzzle, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
    // Mũi đen
    px(ctx, snoutX - (isBaby ? 3 : 4), snoutY - 1, 3, 2, P.nose);

    // Hàm gầm há rộng lộ nanh trắng khi tấn công
    if (pose.isAtk && (stk > 0.2 || ant > 0.3)) {
      px(ctx, snoutX - 3, snoutY + 2, 6, 4, P.mouthRed);
      px(ctx, snoutX - 2, snoutY + 2, 1, 2, P.fang);
      px(ctx, snoutX + 1, snoutY + 2, 1, 2, P.fang);
      px(ctx, snoutX - 2, snoutY + 5, 5, 2, P.muzzle.mid);
    } else {
      px(ctx, snoutX - 2, snoutY + 2, 5, 1, P.fur.deep);
    }

    // Mắt biểu cảm
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    const gy = Math.round((pose.glanceY || 0) * 0.4);
    drawEye(ctx, headX - 2 + gx, headY - 2 + gy, P, pose);

    // 4. CHÂN PHÍA GẦN (vẽ đè thân — chân trước vung cao vả vuốt khi tấn công, đứng chạm y = 58 khi bình thường)
    // Chân sau gần (luôn trụ vững chạm sát y = 58)
    drawSideBearLeg(
      ctx,
      torsoCX + (isBaby ? 3 : 7), torsoCY + 6,
      clamp(torsoCX + (isBaby ? 4 : 9) + Math.round(legNR.x), 18, CELL_W - 9),
      clamp(GROUND_Y + Math.round(legNR.y), 51, GROUND_Y),
      isBaby ? 8 : 11, isBaby ? 6 : 9,
      P.fur, P.claw, false
    );

    // Chân trước gần
    if (pose.isAtk && stk > 0.25) {
      // Vung cánh tay trước vả móng uy lực kèm 3 vệt chém vuốt sắc nét
      const pawX = clamp(headX - (isBaby ? 6 : 10), 6, 30);
      const pawY = clamp(headY + 5, 16, GROUND_Y - 10);
      drawTaperedSegment(ctx, torsoCX - 8, torsoCY + 1, pawX + 3, pawY, isBaby ? 4.0 : 5.2, isBaby ? 3.2 : 4.2, P.fur);
      // 3 móng vuốt dài chĩa ra
      px(ctx, pawX - 3, pawY - 2, 4, 1, P.claw);
      px(ctx, pawX - 4, pawY, 5, 1, P.claw);
      px(ctx, pawX - 3, pawY + 2, 4, 1, P.claw);
      // 3 vệt chém vuốt Cleave (0% shadowBlur)
      const sx = clamp(pawX - 6, 2, 24);
      px(ctx, sx, clamp(pawY - 4, 2, GROUND_Y - 8), 3, 1, P.slashCol);
      px(ctx, sx - 1, clamp(pawY, 2, GROUND_Y - 6), 4, 1, '#ffffff');
      px(ctx, sx, clamp(pawY + 4, 2, GROUND_Y - 4), 3, 1, P.slashCol);
    } else {
      drawSideBearLeg(
        ctx,
        torsoCX - (isBaby ? 5 : 9), torsoCY + 6,
        clamp(torsoCX - (isBaby ? 6 : 10) + Math.round(legNF.x), 12, CELL_W - 18),
        clamp(GROUND_Y + Math.round(legNF.y), 51, GROUND_Y),
        isBaby ? 7 : 10, isBaby ? 6 : 8,
        P.fur, P.claw, false
      );
    }

    if (P.elem) {
      px(ctx, humpX, humpY - humpRY + 1, 2, 1, P.slashCol);
    }
  }

  // Tư thế KO / Xác thú nằm nghiêng nặng nề chạm sát đáy
  function drawSideKO(ctx, P, GROUND_Y) {
    const cx = 44;
    const cy = GROUND_Y - 8;
    drawVolumetricOval(ctx, cx, cy, 18, 8, P.fur, { rimFrac: 0.24, midFrac: 0.65, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx - 10, cy - 3, 8, 6, P.hump, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });
    // Chân duỗi thẳng chạm đất
    px(ctx, cx - 13, GROUND_Y - 3, 8, 4, P.fur.mid);
    px(ctx, cx + 6, GROUND_Y - 3, 8, 4, P.fur.mid);
    px(ctx, cx - 15, GROUND_Y - 1, 2, 2, P.claw);
    px(ctx, cx + 4, GROUND_Y - 1, 2, 2, P.claw);
    // Đầu gục xuống đất
    drawVolumetricOval(ctx, cx - 21, GROUND_Y - 6, 7, 5, P.fur, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    drawVolumetricOval(ctx, cx - 27, GROUND_Y - 5, 4, 3, P.muzzle, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
    drawEye(ctx, cx - 23, GROUND_Y - 7, P, { isKO: true });
  }

  // =========================================================================
  // GÓC TRƯỚC (DOWN): Bướu vai rộng, yếm ngực be chữ V, đầu to & vả móng uy lực
  // =========================================================================
  function drawDownView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 58
    const cx = Math.round(CELL_W * 0.5); // 43
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;
    const rearLift = Math.round(stk * (isBaby ? 3 : 6));

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    // 1. CHÂN SAU (phía sau tối hơn 21%)
    const backSpan = isBaby ? 11 : 14;
    drawFrontBackBearLeg(ctx, cx - backSpan, 38, clamp(GROUND_Y - 2 + Math.round(legFR.y), 50, GROUND_Y - 1), isBaby ? 6 : 8, isBaby ? 5 : 7, P.farFur, P.farClaw, true);
    drawFrontBackBearLeg(ctx, cx + backSpan, 38, clamp(GROUND_Y - 2 + Math.round(legNR.y), 50, GROUND_Y - 1), isBaby ? 6 : 8, isBaby ? 5 : 7, P.farFur, P.farClaw, true);

    // 2. BƯỚU VAI ĐỒ SỘ & THÂN GẤU + YẾM NGỰC CHỮ V
    const torsoCY = (isBaby ? 35 : 32) + breathY - Math.round(rearLift * 0.5);
    // Bướu vai nhô cao phía sau đầu
    drawVolumetricOval(ctx, cx, torsoCY - (isBaby ? 6 : (isMale ? 10 : 8)), isBaby ? 11 : (isMale ? 15 : 13), isBaby ? 7 : (isMale ? 10 : 8), (isMale && !isBaby) ? P.hump : P.fur, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.88 });
    // Thân ngực rộng
    drawVolumetricOval(ctx, cx, torsoCY, isBaby ? 12 : 16, isBaby ? 11 : 13, P.fur, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.88 });
    // Yếm ngực chữ V màu be sáng
    drawVolumetricOval(ctx, cx, torsoCY + 5, isBaby ? 6 : 8, isBaby ? 4 : 5, P.muzzle, { rimFrac: 0.28, midFrac: 0.72, deepFrac: 0.9 });

    // 3. CHÂN TRƯỚC ĐỒ SỘ (chạm sát y = 58 -> footGap = 0; vung 1 tay vả khi tấn công)
    const frontSpan = isBaby ? 8 : 11;
    drawFrontBackBearLeg(ctx, cx - frontSpan, 40 + breathY, clamp(GROUND_Y + Math.round(legFF.y), 51, GROUND_Y), isBaby ? 7 : 9, isBaby ? 6 : 8, P.fur, P.claw, true);
    if (pose.isAtk && stk > 0.25) {
      // Vung tay phải vả ngang kèm 3 vệt chém vuốt
      drawTaperedSegment(ctx, cx + 10, torsoCY + 2, cx + 20, torsoCY - 3, 4.5, 3.8, P.fur);
      px(ctx, cx + 21, torsoCY - 5, 3, 1, P.claw);
      px(ctx, cx + 22, torsoCY - 3, 3, 1, P.claw);
      px(ctx, cx + 21, torsoCY - 1, 3, 1, P.claw);
      px(ctx, cx + 25, torsoCY - 4, 3, 1, P.slashCol);
      px(ctx, cx + 26, torsoCY - 2, 3, 1, '#ffffff');
    } else {
      drawFrontBackBearLeg(ctx, cx + frontSpan, 40 + breathY, clamp(GROUND_Y + Math.round(legNF.y), 51, GROUND_Y), isBaby ? 7 : 9, isBaby ? 6 : 8, P.fur, P.claw, true);
    }

    // 4. ĐẦU GẤU RỘNG, TAI TRÒN, MÕM BE & HÀM GẦM (đè phía trước mũi yên)
    const headCY = clamp((isBaby ? 31 : 28) + breathY - rearLift, 14, 38);
    // Đôi tai tròn đối xứng
    const earSpan = isBaby ? 7 : 9;
    drawVolumetricOval(ctx, cx - earSpan, headCY - (isBaby ? 6 : 7), isBaby ? 3 : 3.5, isBaby ? 3 : 3.5, P.fur, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
    drawVolumetricOval(ctx, cx + earSpan, headCY - (isBaby ? 6 : 7), isBaby ? 3 : 3.5, isBaby ? 3 : 3.5, P.fur, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
    px(ctx, cx - earSpan - 1, headCY - (isBaby ? 6 : 7), 2, 2, P.muzzle.mid);
    px(ctx, cx + earSpan - 1, headCY - (isBaby ? 6 : 7), 2, 2, P.muzzle.mid);

    // Khuôn mặt tròn rộng
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 8 : 10, isBaby ? 7 : 8, P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    // Mõm be sáng + mũi đen to
    drawVolumetricOval(ctx, cx, headCY + 4, isBaby ? 4.5 : 5.5, isBaby ? 3.5 : 4, P.muzzle, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
    px(ctx, cx - 2, headCY + 2, 4, 2, P.nose);

    if (pose.isAtk && stk > 0.2) {
      px(ctx, cx - 3, headCY + 5, 6, 4, P.mouthRed);
      px(ctx, cx - 2, headCY + 5, 1, 2, P.fang);
      px(ctx, cx + 1, headCY + 5, 1, 2, P.fang);
    } else {
      px(ctx, cx - 2, headCY + 6, 4, 1, P.fur.deep);
    }

    // 2 mắt 2 bên
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    drawEye(ctx, cx - (isBaby ? 4 : 5) + gx, headCY - 1, P, pose);
    drawEye(ctx, cx + (isBaby ? 4 : 5) + gx, headCY - 1, P, pose);
  }

  // =========================================================================
  // GÓC SAU (UP): Mông tròn xù & đuôi cụt ở tiền cảnh, yên đặt giữa lưng sau bướu vai
  // =========================================================================
  function drawUpView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 58
    const cx = Math.round(CELL_W * 0.5); // 43
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;
    const rearLift = Math.round(stk * (isBaby ? 3 : 5));

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    // 1. ĐẦU & TAI TRÒN PHÍA TRƯỚC (xa người xem -> vẽ trước)
    const headCY = clamp((isBaby ? 24 : 20) + breathY - rearLift, 10, 30);
    const earSpan = isBaby ? 7 : 9;
    drawVolumetricOval(ctx, cx - earSpan, headCY - 5, isBaby ? 2.5 : 3.5, isBaby ? 2.5 : 3.5, P.farFur, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
    drawVolumetricOval(ctx, cx + earSpan, headCY - 5, isBaby ? 2.5 : 3.5, isBaby ? 2.5 : 3.5, P.farFur, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 7.5 : 9, isBaby ? 6 : 7, P.farFur, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });

    // 2. CHÂN TRƯỚC (phía xa tối 21%)
    const frontSpan = isBaby ? 11 : 14;
    drawFrontBackBearLeg(ctx, cx - frontSpan, 37, clamp(GROUND_Y - 2 + Math.round(legFF.y), 50, GROUND_Y - 1), isBaby ? 6 : 8, isBaby ? 5 : 7, P.farFur, P.farClaw, false);
    drawFrontBackBearLeg(ctx, cx + frontSpan, 37, clamp(GROUND_Y - 2 + Math.round(legNF.y), 50, GROUND_Y - 1), isBaby ? 6 : 8, isBaby ? 5 : 7, P.farFur, P.farClaw, false);

    // 3. BƯỚU VAI PHÍA TRÊN & LƯNG RỘNG VỮNG (đặt yên gọn giữa lưng sau bướu vai)
    const torsoCY = (isBaby ? 35 : 33) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY - (isBaby ? 5 : 7), isBaby ? 11 : (isMale ? 15 : 13), isBaby ? 6 : 8, (isMale && !isBaby) ? P.hump : P.fur, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx, torsoCY + 1, isBaby ? 12 : 16, isBaby ? 10 : 12, P.fur, { rimFrac: 0.22, midFrac: 0.66, deepFrac: 0.88 });

    // 4. CHÂN SAU ĐỒ SỘ (tiền cảnh, chạm sát y = 58 -> footGap = 0)
    const backSpan = isBaby ? 8 : 11;
    drawFrontBackBearLeg(ctx, cx - backSpan, 40 + breathY, clamp(GROUND_Y + Math.round(legFR.y), 51, GROUND_Y), isBaby ? 7 : 9, isBaby ? 6 : 8, P.fur, P.claw, false);
    drawFrontBackBearLeg(ctx, cx + backSpan, 40 + breathY, clamp(GROUND_Y + Math.round(legNR.y), 51, GROUND_Y), isBaby ? 7 : 9, isBaby ? 6 : 8, P.fur, P.claw, false);

    // 5. ĐUÔI CỤT TRÒN XÙ Ở GIỮA MÔNG
    drawVolumetricOval(ctx, cx, torsoCY + 8, isBaby ? 3 : 4, isBaby ? 3 : 3.5, P.fur, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
  }

  // =========================================================================
  // BỘ ĐIỀU PHỐI 4 HƯỚNG
  // =========================================================================
  function renderCaveBearPose(ctx, dir, pose, pal) {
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

    const outlineCol = (pal && pal.outline) || '#1c110b';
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

  const CAVE_BEAR_MODEL = {
    id: 'cave_bear',
    name: 'Gấu Hang Động',
    version: '1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'heavy',
    limbCount: 4,
    touchRadius: 48,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn hóa 4 hướng:
    // - spineAnchor / saddleAnchor: đặt yên giữa lưng ngay sau bướu vai (hướng up không đội lên đầu/cổ)
    // - headAnchor / mouthAnchor / muzzleAnchor: khớp đầu gấu & mõm gầm
    headAnchor: {
      down:  toAnchor(43, 28),
      up:    toAnchor(43, 20),
      left:  toAnchor(25, 30),
      right: toAnchor(61, 30)
    },
    spineAnchor: {
      down:  toAnchor(43, 26),
      up:    toAnchor(43, 33),
      left:  toAnchor(50, 26),
      right: toAnchor(36, 26)
    },
    saddleAnchor: {
      down:  toAnchor(43, 26),
      up:    toAnchor(43, 33),
      left:  toAnchor(50, 26),
      right: toAnchor(36, 26)
    },
    mouthAnchor: {
      down:  toAnchor(43, 34),
      up:    toAnchor(43, 15),
      left:  toAnchor(15, 32),
      right: toAnchor(71, 32)
    },
    muzzleAnchor: {
      down:  toAnchor(43, 35),
      up:    toAnchor(43, 13),
      left:  toAnchor(13, 32),
      right: toAnchor(73, 32)
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (tương thích ngược & hỗ trợ headOverlay/tailOverlay)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
      const stride = isWalkA ? 3.0 : isWalkB ? -3.0 : 0;

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -1 : (isBlink ? 0.6 : 0),
        glanceX: 0,
        glanceY: 0,
        neck0: { dx: 0, dy: 0 },
        legFR: { x: -stride * 0.7, y: isWalkB ? -2 : 0 },
        legFF: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNR: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNF: { x: -stride * 0.7, y: isWalkB ? -2 : 0 }
      };
      renderCaveBearPose(ctx, dir, pose, pal);
    },

    /**
     * Render sống động 120-240FPS+ với 4 chân trụ nặng, bướu vai đồ sộ & thế đứng dựng vả móng 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, _Shading, _OrganicMotion, fAlpha) {
      const org = (tf && tf.organic) || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const neckSegs = org.neckSegments || [];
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
        glanceY: (org.glance && org.glance.pitch) || 0,
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      if (!LIVE_CELL_CTX) {
        renderCaveBearPose(ctx, (tf && tf.dir) || 'down', pose, pal);
        return;
      }

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderCaveBearPose(LIVE_CELL_CTX, (tf && tf.dir) || 'down', pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[CAVE_BEAR_MODEL.id] = CAVE_BEAR_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);