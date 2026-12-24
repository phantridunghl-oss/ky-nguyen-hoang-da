/**
 * Đường dẫn lưu file: data/models/model_triceratops.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #10 (Nhóm Gốc — Chiến Xa Tam Sừng Thảo Nguyên)
 * Loài: Triceratops (id: 'triceratops') — Hệ Cạn | SizeTier 2 | Tier Medium | Herbivore | Tank Húc 3 Sừng
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 88x58 -> 104x68px đúng tầm vóc Triceratops vạm vỡ: khiên cổ vương miện lớn viền gai xương
 *   ngà (epoccipital), 3 sừng ngà cong sắc bén (2 sừng trán dài + 1 sừng mũi), mỏ vẹt sừng cong, thân thùng
 *   cơ bắp có sọc lưng sẫm & 4 chân trụ nặng nề; 0% khối hộp thô.
 * - Phối màu nâu cam đất nung (#c97e42) + họa tiết mắt khiên đỏ đồng/nâu gụ & sừng ngà (#f7e4b5) độc nhất,
 *   đổ bóng 4 sắc độ thể tích (rimHighlight -> base -> midShadow -> deep), chân & sừng trán phía xa tối hơn
 *   21% lệch pha 5px ở góc ngang.
 * - Đòn Húc 3 Sừng (Gore Cleave) 3 pha uy lực (Anticipation -> Strike -> Recoil) kèm tia sáng đầu sừng sắc nét,
 *   đáy 4 bàn chân trụ chạm sát đáy khung vẽ (y = 56 -> 0px hở đất ở cả 4 hướng), chuẩn hóa headAnchor /
 *   spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: mắt to 2 đốm sáng, má hồng, chồi sừng tròn & khiên cổ nhỏ xinh),
 *   dị hình Đực/Cái (khiên cổ rộng rực hoa văn & sừng trán dài cong hơn ở con Đực), nguyên tố Hỏa/Băng/Lôi/Độc,
 *   HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 88;
  const CELL_H = 58;
  const DISPLAY_W = 104;
  const DISPLAY_H = 68;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 201, g: 126, b: 66 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 201, g: 126, b: 66 };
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
      rim: mixHex(baseHex, '#fff4df', 0.34),
      base: baseHex,
      mid: shadeHex(baseHex, 0.78),
      deep: shadeHex(baseHex, 0.54)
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
    const rawBase = (pal && pal.base) || '#c97e42';
    const rawAccent = (pal && pal.accent) || '#f7e4b5';
    const isBaby = !!(pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv'));
    const gender = (pal && (pal.gender || pal.sex)) || 'M';
    const isMale = gender === 'M' || gender === 'male';
    const elem = (pal && (pal.element || pal.elementalType || pal.elem)) || '';

    // Dị hình: con Đực màu đất nung rực sẫm hơn, con Cái nâu cát dịu ấm, con Non sáng mềm
    let hideBase = rawBase;
    if (isBaby) hideBase = mixHex(rawBase, '#f0ba82', 0.24);
    else if (!isMale) hideBase = mixHex(rawBase, '#d49a6a', 0.16);

    const hide = build4Tones(hideBase);
    const farHide = buildFar4Tones(hide);

    // Bụng cát kem sáng hơn (countershading tự nhiên)
    const bellyBase = (pal && pal.belly) || mixHex(hideBase, '#f5e4c4', 0.56);
    const belly = build4Tones(bellyBase);

    // Sọc vằn lưng & giáp vai nâu gụ đậm
    const stripeBase = mixHex(hide.deep, '#4a2210', 0.48);
    const stripe = build4Tones(stripeBase);

    // Hoa văn mắt khiên (frill medallion) đặc trưng: đỏ gạch/đồng rực (đực rực hơn cái)
    let frillMarkBase = isMale ? '#a93822' : '#9c4c2c';
    if (elem === 'fire') frillMarkBase = '#ff5722';
    else if (elem === 'ice') frillMarkBase = '#4fc3f7';
    else if (elem === 'lightning') frillMarkBase = '#ffd54f';
    else if (elem === 'poison') frillMarkBase = '#76ff03';
    const frillMark = build4Tones(frillMarkBase);
    const farFrillMark = buildFar4Tones(frillMark);

    // Sừng ngà & gai viền khiên (epoccipitals)
    const hornBase = rawAccent;
    const horn = {
      rim: '#ffffff',
      base: hornBase,
      mid: mixHex(hornBase, '#c8a878', 0.52),
      deep: mixHex(hornBase, '#755636', 0.65)
    };
    const farHorn = buildFar4Tones(horn);

    // Mỏ vẹt sừng sẫm
    const beakBase = '#6d4b34';
    const beak = build4Tones(beakBase);

    // Móng chân ngà xám
    const nail = mixHex(hornBase, '#c9b391', 0.45);
    const farNail = shadeHex(nail, 0.79);

    // Màu tia nguyên tố
    let sparkCol = '#fff6d6';
    if (elem === 'fire') sparkCol = '#ff7043';
    else if (elem === 'ice') sparkCol = '#80e5ff';
    else if (elem === 'lightning') sparkCol = '#ffee58';
    else if (elem === 'poison') sparkCol = '#aeea00';

    return {
      isBaby,
      isMale,
      elem,
      hide,
      farHide,
      belly,
      stripe,
      frillMark,
      farFrillMark,
      horn,
      farHorn,
      beak,
      nail,
      farNail,
      sparkCol,
      eyeIris: isMale ? '#f5a623' : '#e0b84c',
      eyeDark: '#1b110c',
      cheek: '#f08a82',
      outline: (pal && pal.outline) || '#24140c'
    };
  }

  // Vẽ hình bầu dục thể tích 4 sắc độ theo từng hàng pixel bước hữu cơ (0% khối hộp thô)
  function drawVolumetricOval(ctx, cx, cy, rx, ry, t, opts) {
    const irx = Math.max(1, Math.round(rx));
    const iry = Math.max(1, Math.round(ry));
    const icx = Math.round(cx);
    const icy = Math.round(cy);
    const rimFrac = (opts && opts.rimFrac !== undefined) ? opts.rimFrac : 0.24;
    const midFrac = (opts && opts.midFrac !== undefined) ? opts.midFrac : 0.66;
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

      // Tạo chuyển sắc ngang nhẹ cho cảm giác khối cầu 2.5D
      if (halfW >= 4 && fracY >= rimFrac && fracY < deepFrac) {
        px(ctx, icx - halfW, y, 1, 1, t.mid);
        px(ctx, icx + halfW - 1, y, 1, 1, t.mid);
      }
      if (halfW >= 5 && fracY < rimFrac + 0.14) {
        const hiW = Math.max(2, Math.round(halfW * 0.9));
        px(ctx, icx - Math.round(hiW * 0.6), y, hiW, 1, t.rim);
      }
    }
  }

  // Vẽ đoạn ống/đuôi/sừng thon mượt nối 2 điểm với 4 sắc độ thể tích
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

  // Vẽ chân trụ voi nặng nề chạm sát y = groundY (mặt ngang 2.5D)
  function drawSidePillarLeg(ctx, hipX, hipY, footX, groundY, wTop, wFoot, tones, nailCol, isFar) {
    const legH = Math.max(4, Math.round(groundY - hipY));
    for (let i = 0; i <= legH; i++) {
      const u = i / (legH || 1);
      // Cong nhẹ đầu gối/khuỷu chân hữu cơ
      const kneeBend = Math.sin(u * Math.PI) * (isFar ? 1.0 : 1.3);
      const cx = hipX + (footX - hipX) * u + kneeBend;
      const halfW = Math.max(2, Math.round((wTop + (wFoot - wTop) * u) * 0.5));
      const y = Math.round(hipY + i);

      // Đổ bóng 4 sắc độ theo chiều ngang của trụ chân
      px(ctx, cx - halfW, y, halfW * 2, 1, tones.base);
      px(ctx, cx - halfW, y, Math.max(1, Math.round(halfW * 0.45)), 1, tones.rim);
      px(ctx, cx + halfW - Math.max(1, Math.round(halfW * 0.5)), y, Math.max(1, Math.round(halfW * 0.5)), 1, tones.mid);
      if (u > 0.78) {
        px(ctx, cx - halfW, y, halfW * 2, 1, tones.mid);
        px(ctx, cx + halfW - 1, y, 1, 1, tones.deep);
      }
    }
    // Bàn chân bè & 3 móng ngà chạm sát y = groundY
    const fx = Math.round(footX);
    const fy = Math.round(groundY);
    const fw = Math.max(4, Math.round(wFoot));
    px(ctx, fx - Math.round(fw * 0.55), fy - 2, fw + 1, 2, tones.mid);
    px(ctx, fx - Math.round(fw * 0.55), fy, fw + 1, 1, tones.deep);
    // 3 móng ngà phía trước bàn chân (hướng trái là mặt trước chuẩn trong hàm side)
    px(ctx, fx - Math.round(fw * 0.55) - 1, fy - 1, 2, 2, nailCol);
    px(ctx, fx - Math.round(fw * 0.2), fy - 1, 2, 2, nailCol);
    px(ctx, fx + Math.round(fw * 0.15), fy, 2, 1, nailCol);
  }

  // Vẽ chân trụ mặt trước/sau (down/up)
  function drawFrontBackLeg(ctx, cx, topY, groundY, wTop, wFoot, tones, nailCol, showNails) {
    const legH = Math.max(4, Math.round(groundY - topY));
    for (let i = 0; i <= legH; i++) {
      const u = i / (legH || 1);
      const halfW = Math.max(2, Math.round((wTop + (wFoot - wTop) * u) * 0.5));
      const y = Math.round(topY + i);
      px(ctx, cx - halfW, y, halfW * 2, 1, tones.base);
      px(ctx, cx - halfW + 1, y, Math.max(1, Math.round(halfW * 0.6)), 1, tones.rim);
      px(ctx, cx + halfW - 1, y, 1, 1, tones.mid);
      px(ctx, cx - halfW, y, 1, 1, tones.mid);
      if (u > 0.8) px(ctx, cx - halfW, y, halfW * 2, 1, tones.mid);
    }
    const fw = Math.max(4, Math.round(wFoot));
    px(ctx, cx - Math.round(fw * 0.5), groundY, fw, 1, tones.deep);
    if (showNails) {
      px(ctx, cx - Math.round(fw * 0.45), groundY - 1, 2, 2, nailCol);
      px(ctx, cx - 1, groundY - 1, 2, 2, nailCol);
      px(ctx, cx + Math.round(fw * 0.25), groundY - 1, 2, 2, nailCol);
    }
  }

  // Vẽ mắt biểu cảm (Trưởng thành sắc sảo / Con non to tròn 2 đốm sáng + má hồng / Chớp mắt / KO)
  function drawEye(ctx, x, y, P, pose, dir) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (pose.isKO) {
      px(ctx, ix - 1, iy, 3, 1, P.eyeDark);
      px(ctx, ix, iy - 1, 1, 3, P.eyeDark);
      return;
    }
    if (pose.isBlink) {
      px(ctx, ix - 1, iy, 3, 1, P.hide.deep);
      return;
    }
    if (P.isBaby) {
      // Mắt con non to tròn long lanh 2 đốm sáng + má hồng
      px(ctx, ix - 1, iy - 1, 3, 3, P.eyeDark);
      px(ctx, ix - 1, iy - 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 1, 1, 1, '#ffffff');
      if (dir === 'left' || dir === 'right') {
        px(ctx, ix + 1, iy + 2, 2, 1, P.cheek);
      } else {
        px(ctx, ix, iy + 2, 2, 1, P.cheek);
      }
    } else {
      // Mắt trưởng thành có cung mày xương oai vệ & đốm phản quang 1px
      px(ctx, ix - 1, iy - 2, 4, 1, P.hide.deep);
      px(ctx, ix, iy - 1, 2, 2, P.eyeIris);
      px(ctx, ix, iy, 1, 1, P.eyeDark);
      px(ctx, ix + 1, iy - 1, 1, 1, '#ffffff');
    }
  }

  // =========================================================================
  // GÓC NGANG (LEFT — xoay gương sang RIGHT bằng transform ở ngoài)
  // Mặt hướng TRÁI, Đuôi hướng PHẢI. Ground = y = 56 (maxY = CELL_H - 2 = 56)
  // =========================================================================
  function drawSideView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 56
    const breathY = pose.breathY || 0;
    const isBaby = P.isBaby;
    const isMale = P.isMale;

    // 3 pha Húc 3 Sừng (Gore Cleave)
    const ant = pose.anticipation || 0;
    const stk = pose.strike || 0;
    const rec = pose.recoil || 0;
    const bodyShiftX = Math.round(ant * 2.5 - stk * 4.5 + rec * 1.5);
    const headDipY = Math.round(ant * 2.0 + stk * 2.5 - rec * 1.2);
    const headFwdX = Math.round(ant * 2.0 - stk * 4.0 + rec * 1.0);

    // KO / Xác thú nằm nghiêng chạm sát đáy
    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const torsoCX = 49 + bodyShiftX;
    const torsoCY = (isBaby ? 38 : 34) + Math.round(breathY);
    const torsoRX = isBaby ? 14 : 18;
    const torsoRY = isBaby ? 10 : 12;

    // 1. CHÂN PHÍA XA (tối hơn 21%, lệch pha 5px về phía trước/phải để rõ chiều sâu 2.5D)
    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    const farBackFootY = clamp(GROUND_Y + Math.round(legFR.y), 49, GROUND_Y);
    const farFrontFootY = clamp(GROUND_Y + Math.round(legFF.y), 49, GROUND_Y);
    const nearBackFootY = clamp(GROUND_Y + Math.round(legNR.y), 49, GROUND_Y);
    const nearFrontFootY = clamp(GROUND_Y + Math.round(legNF.y), 49, GROUND_Y);

    // Chân sau xa (lệch +5px)
    drawSidePillarLeg(
      ctx,
      torsoCX + (isBaby ? 9 : 13), torsoCY + 4,
      torsoCX + (isBaby ? 10 : 15) + Math.round(legFR.x), farBackFootY,
      isBaby ? 7 : 9, isBaby ? 6 : 7,
      P.farHide, P.farNail, true
    );
    // Chân trước xa (lệch -5px so với chân trước gần)
    drawSidePillarLeg(
      ctx,
      torsoCX - (isBaby ? 10 : 14), torsoCY + 5,
      torsoCX - (isBaby ? 11 : 15) + Math.round(legFF.x), farFrontFootY,
      isBaby ? 6 : 8, isBaby ? 5 : 7,
      P.farHide, P.farNail, true
    );

    // 2. ĐUÔI DÀY 3 ĐỐT LỆCH PHA (hướng phải, thon nhọn tự nhiên)
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const t2 = pose.tail2 || { dx: 0, dy: 0 };
    const tailBaseX = torsoCX + torsoRX - 2;
    const tailBaseY = torsoCY + 1;
    const tailMidX = clamp(tailBaseX + (isBaby ? 8 : 11) + t0.dx, 50, CELL_W - 8);
    const tailMidY = clamp(tailBaseY + 3 + t0.dy, 20, GROUND_Y - 5);
    const tailTipX = clamp(tailMidX + (isBaby ? 6 : 9) + t1.dx + t2.dx * 0.5, 55, CELL_W - 2);
    const tailTipY = clamp(tailMidY + 3 + t1.dy + t2.dy * 0.5, 22, GROUND_Y - 3);

    drawTaperedSegment(ctx, tailBaseX, tailBaseY, tailMidX, tailMidY, isBaby ? 5 : 6.5, isBaby ? 3 : 4, P.hide);
    drawTaperedSegment(ctx, tailMidX, tailMidY, tailTipX, tailTipY, isBaby ? 3 : 4, 1.3, P.hide);
    // Gai vảy dọc sống đuôi
    px(ctx, tailBaseX + 3, tailBaseY - 4, 2, 2, P.stripe.base);
    px(ctx, tailMidX - 1, tailMidY - 4, 2, 2, P.stripe.base);

    // 3. THÂN THÙNG CƠ BẮP 4 SẮC ĐỘ + COUNTERSHADING BỤNG + VẰN LƯNG SẪM
    drawVolumetricOval(ctx, torsoCX, torsoCY, torsoRX, torsoRY, P.hide, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.85 });
    // Phần vai nhô cơ bắp phía trước
    drawVolumetricOval(ctx, torsoCX - (isBaby ? 6 : 8), torsoCY - 1, isBaby ? 8 : 10, isBaby ? 8 : 10, P.hide, { rimFrac: 0.2, midFrac: 0.68, deepFrac: 0.88 });
    // Bụng cát kem sáng (countershading dưới gầm ngực-bụng)
    drawVolumetricOval(ctx, torsoCX - 1, torsoCY + (isBaby ? 6 : 7), isBaby ? 10 : 13, isBaby ? 3 : 4, P.belly, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });

    // Họa tiết sọc vằn lưng sẫm đặc trưng Triceratops (không bao giờ thành khối hộp)
    const bandOffsets = isBaby ? [-5, 1, 7] : [-7, -1, 5, 11];
    for (let i = 0; i < bandOffsets.length; i++) {
      const bx = torsoCX + bandOffsets[i];
      const by = torsoCY - torsoRY + 2 + (i === 0 ? 1 : 0);
      const bh = isBaby ? 5 : (i === 1 || i === 2 ? 8 : 6);
      px(ctx, bx, by, 2, bh, P.stripe.base);
      px(ctx, bx + 2, by + 1, 1, Math.max(2, bh - 2), P.stripe.mid);
      // Chấm vảy gờ sống lưng
      px(ctx, bx, by - 1, 2, 1, P.hide.rim);
    }

    // 4. SỪNG TRÁN PHÍA XA (tối hơn 21%, lệch pha phía trên-trước để thấy rõ 2 sừng trán 2.5D)
    const neckX = torsoCX - torsoRX + 2 + Math.round((pose.neck0 && pose.neck0.dx) || 0);
    const neckY = torsoCY + (isBaby ? 1 : 0) + Math.round((pose.neck0 && pose.neck0.dy) || 0);
    const headX = clamp(neckX - (isBaby ? 7 : 9) + headFwdX, 16, 44);
    const headY = clamp(neckY + (isBaby ? 1 : 2) + headDipY, 16, GROUND_Y - 12);

    const browLen = isBaby ? 5 : (isMale ? 16 : 13);
    const farHornBaseX = headX - 2;
    const farHornBaseY = headY - (isBaby ? 5 : 7);
    const farHornTipX = clamp(farHornBaseX - browLen + 3, 2, CELL_W - 2);
    const farHornTipY = clamp(farHornBaseY - (isBaby ? 3 : (isMale ? 7 : 5)) + Math.round(stk * 2), 3, GROUND_Y - 12);
    drawTaperedSegment(ctx, farHornBaseX, farHornBaseY, farHornTipX, farHornTipY, isBaby ? 1.6 : 2.3, 1, P.farHorn);

    // 5. KHIÊN CỔ VƯƠNG MIỆN KHỔNG LỒ (FRILL) VIỀN GAI XƯƠNG NGÀ + HOA VĂN MẮT KHIÊN
    const frillCX = headX + (isBaby ? 7 : 10);
    const frillCY = headY - (isBaby ? 5 : (isMale ? 9 : 7));
    const frillRX = isBaby ? 6 : (isMale ? 9 : 8);
    const frillRY = isBaby ? 8 : (isMale ? 13 : 11);

    // Cánh khiên phía xa hơi ló lên sau (tối hơn 21%)
    drawVolumetricOval(ctx, frillCX + 2, frillCY - 1, frillRX, frillRY, P.farHide, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.88 });
    // Thân khiên cổ chính nghiêng ra sau
    drawVolumetricOval(ctx, frillCX, frillCY, frillRX, frillRY, P.hide, { rimFrac: 0.22, midFrac: 0.66, deepFrac: 0.86 });

    // Hoa văn mắt khiên đỏ gạch/đồng (đặc trưng loài + nguyên tố)
    if (!isBaby) {
      drawVolumetricOval(ctx, frillCX + 1, frillCY - 2, Math.max(3, frillRX - 4), Math.max(4, frillRY - 5), P.frillMark, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
      px(ctx, frillCX + 1, frillCY - 3, 2, 2, P.horn.base);
    } else {
      px(ctx, frillCX + 1, frillCY - 2, 3, 3, P.frillMark.base);
    }

    // Gai xương ngà viền rìa sau & trên của khiên (epoccipital osteoderms)
    const epCount = isBaby ? 5 : 7;
    for (let i = 0; i < epCount; i++) {
      const ang = -Math.PI * 0.58 + (i / (epCount - 1)) * (Math.PI * 1.05);
      const ex = Math.round(frillCX + Math.cos(ang) * (frillRX + 0.5));
      const ey = Math.round(frillCY + Math.sin(ang) * (frillRY + 0.5));
      if (ex >= 1 && ex <= CELL_W - 3 && ey >= 1 && ey <= CELL_H - 3) {
        px(ctx, ex, ey, 2, 2, i < 3 ? P.horn.rim : P.horn.base);
        px(ctx, ex + 1, ey + 1, 1, 1, P.horn.mid);
      }
    }

    // 6. HỘP SỌ CƠ BẮP, MÕM DÀI, MỎ VẸT CONG & MẮT
    drawVolumetricOval(ctx, headX, headY, isBaby ? 7 : 9, isBaby ? 6 : 7, P.hide, { rimFrac: 0.24, midFrac: 0.68, deepFrac: 0.88 });
    // Mõm nhô về phía trước
    drawVolumetricOval(ctx, headX - (isBaby ? 6 : 8), headY + 2, isBaby ? 4 : 5, isBaby ? 3 : 4, P.hide, { rimFrac: 0.24, midFrac: 0.68, deepFrac: 0.88 });
    // Mỏ vẹt cong sắc màu sừng sẫm ở đầu mõm
    const beakX = headX - (isBaby ? 10 : 13);
    const beakY = headY + 1;
    px(ctx, beakX, beakY, 4, 3, P.beak.base);
    px(ctx, beakX, beakY, 3, 1, P.beak.rim);
    px(ctx, beakX - 1, beakY + 2, 2, 3, P.beak.mid);
    px(ctx, beakX, beakY + 4, 3, 1, P.beak.deep);
    // Lỗ mũi
    px(ctx, beakX + 4, beakY + 1, 2, 1, P.hide.deep);
    // Đường hàm dưới
    px(ctx, beakX + 2, beakY + 4, 5, 1, P.hide.deep);

    // Mắt biểu cảm
    const gx = Math.round((pose.glanceX || 0) * 0.5);
    const gy = Math.round((pose.glanceY || 0) * 0.5);
    drawEye(ctx, headX - (isBaby ? 2 : 3) + gx, headY - 1 + gy, P, pose, 'left');

    // 7. SỪNG MŨI + SỪNG TRÁN PHÍA GẦN (cong vút về trước-lên, sáng rực ngà voi)
    // Sừng mũi
    const noseHornX = beakX + 2;
    const noseHornY = beakY - 1;
    const noseLen = isBaby ? 2 : (isMale ? 5 : 4);
    drawTaperedSegment(ctx, noseHornX, noseHornY, noseHornX - 2, noseHornY - noseLen, isBaby ? 1.2 : 1.8, 0.8, P.horn);

    // Sừng trán phía gần (dài cong vút)
    const nearHornBaseX = headX - 1;
    const nearHornBaseY = headY - (isBaby ? 4 : 5);
    const nearHornMidX = clamp(nearHornBaseX - Math.round(browLen * 0.55), 3, CELL_W - 2);
    const nearHornMidY = clamp(nearHornBaseY - (isBaby ? 1 : 2) + Math.round(stk * 1.5), 4, GROUND_Y - 10);
    const nearHornTipX = clamp(nearHornBaseX - browLen, 2, CELL_W - 2);
    const nearHornTipY = clamp(nearHornBaseY - (isBaby ? 2 : (isMale ? 6 : 4)) + Math.round(stk * 2), 2, GROUND_Y - 10);
    // Vòng sừng gốc sẫm
    px(ctx, nearHornBaseX - 1, nearHornBaseY - 1, 3, 3, P.horn.deep);
    drawTaperedSegment(ctx, nearHornBaseX, nearHornBaseY, nearHornMidX, nearHornMidY, isBaby ? 1.7 : 2.5, isBaby ? 1.2 : 1.7, P.horn);
    drawTaperedSegment(ctx, nearHornMidX, nearHornMidY, nearHornTipX, nearHornTipY, isBaby ? 1.2 : 1.7, 0.8, P.horn);
    // Chóp sừng sáng trắng
    px(ctx, nearHornTipX, nearHornTipY, 2, 1, '#ffffff');

    // 8. CHÂN PHÍA GẦN (vẽ đè lên thân để tạo độ nổi 2.5D rõ rệt, chạm sát y = 56)
    // Chân sau gần
    drawSidePillarLeg(
      ctx,
      torsoCX + (isBaby ? 4 : 8), torsoCY + 5,
      torsoCX + (isBaby ? 5 : 9) + Math.round(legNR.x), nearBackFootY,
      isBaby ? 8 : 10, isBaby ? 6 : 8,
      P.hide, P.nail, false
    );
    // Chân trước gần
    drawSidePillarLeg(
      ctx,
      torsoCX - (isBaby ? 5 : 9), torsoCY + 6,
      torsoCX - (isBaby ? 6 : 10) + Math.round(legNF.x), nearFrontFootY,
      isBaby ? 7 : 9, isBaby ? 6 : 7,
      P.hide, P.nail, false
    );

    // 9. VỆT SÁNG ĐẦU SỪNG KHI HÚC (STRIKE) & TIA NGUYÊN TỐ (0% shadowBlur)
    if (pose.isAtk && stk > 0.25) {
      const gx0 = clamp(nearHornTipX - 1, 1, CELL_W - 4);
      const gy0 = clamp(nearHornTipY - 2, 1, CELL_H - 4);
      px(ctx, gx0, gy0, 3, 1, '#ffffff');
      px(ctx, gx0 + 1, gy0 - 1, 1, 3, '#ffffff');
      px(ctx, clamp(farHornTipX - 1, 1, CELL_W - 3), clamp(farHornTipY, 1, CELL_H - 3), 2, 1, P.sparkCol);
    }
    if (P.elem) {
      px(ctx, frillCX + 2, frillCY - 4, 2, 1, P.sparkCol);
      px(ctx, nearHornTipX + 1, nearHornTipY, 1, 1, P.sparkCol);
    }
  }

  // Tư thế KO / Xác thú góc ngang (chạm sát đáy GROUND_Y)
  function drawSideKO(ctx, P, GROUND_Y) {
    const cx = 46;
    const cy = GROUND_Y - 8;
    drawVolumetricOval(ctx, cx, cy, 18, 8, P.hide, { rimFrac: 0.25, midFrac: 0.65, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx + 17, GROUND_Y - 4, 8, 3, P.hide, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    // Chân duỗi thẳng sát đất
    px(ctx, cx - 12, GROUND_Y - 3, 7, 4, P.farHide.mid);
    px(ctx, cx + 4, GROUND_Y - 3, 7, 4, P.hide.mid);
    px(ctx, cx - 8, GROUND_Y - 2, 8, 3, P.hide.base);
    px(ctx, cx + 7, GROUND_Y - 2, 8, 3, P.hide.base);
    // Khiên cổ & đầu gục xuống đất
    drawVolumetricOval(ctx, cx - 15, cy - 3, 7, 9, P.hide, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    drawVolumetricOval(ctx, cx - 22, GROUND_Y - 6, 8, 5, P.hide, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    drawTaperedSegment(ctx, cx - 24, GROUND_Y - 9, cx - 34, GROUND_Y - 12, 2, 1, P.horn);
    drawEye(ctx, cx - 24, GROUND_Y - 7, P, { isKO: true }, 'left');
  }

  // =========================================================================
  // GÓC TRƯỚC (DOWN): Khiên cổ vương miện mở rộng, 3 sừng chĩa tới trước đè mũi yên
  // =========================================================================
  function drawDownView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 56
    const cx = Math.round(CELL_W * 0.5); // 44
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const ant = pose.anticipation || 0;
    const stk = pose.strike || 0;
    const headDrop = Math.round(ant * 1.5 + stk * 3.0);

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    const backFootLY = clamp(GROUND_Y - 2 + Math.round(legFR.y), 48, GROUND_Y - 1);
    const backFootRY = clamp(GROUND_Y - 2 + Math.round(legNR.y), 48, GROUND_Y - 1);
    const frontFootLY = clamp(GROUND_Y + Math.round(legFF.y), 50, GROUND_Y);
    const frontFootRY = clamp(GROUND_Y + Math.round(legNF.y), 50, GROUND_Y);

    // 1. CHÂN SAU (phía sau tối hơn 21%, rộng vai)
    const backSpan = isBaby ? 11 : 14;
    drawFrontBackLeg(ctx, cx - backSpan, 36, backFootLY, isBaby ? 6 : 8, isBaby ? 5 : 7, P.farHide, P.farNail, true);
    drawFrontBackLeg(ctx, cx + backSpan, 36, backFootRY, isBaby ? 6 : 8, isBaby ? 5 : 7, P.farHide, P.farNail, true);

    // 2. THÂN THÙNG CƠ BẮP PHÍA SAU KHIÊN
    const torsoCY = (isBaby ? 33 : 30) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY, isBaby ? 13 : 16, isBaby ? 11 : 13, P.hide, { rimFrac: 0.22, midFrac: 0.68, deepFrac: 0.88 });
    // Sọc lưng phía trên
    px(ctx, cx - 6, torsoCY - (isBaby ? 9 : 11), 12, 2, P.stripe.base);
    px(ctx, cx - 4, torsoCY - (isBaby ? 11 : 13), 8, 2, P.stripe.mid);

    // 3. CHÂN TRƯỚC TRỤ NẶNG (chạm sát y = 56)
    const frontSpan = isBaby ? 9 : 11;
    drawFrontBackLeg(ctx, cx - frontSpan, 39 + breathY, frontFootLY, isBaby ? 7 : 9, isBaby ? 6 : 8, P.hide, P.nail, true);
    drawFrontBackLeg(ctx, cx + frontSpan, 39 + breathY, frontFootRY, isBaby ? 7 : 9, isBaby ? 6 : 8, P.hide, P.nail, true);
    // Ngực bụng kem ở giữa 2 chân trước
    drawVolumetricOval(ctx, cx, 42 + breathY, isBaby ? 6 : 7, 4, P.belly, { rimFrac: 0.3, midFrac: 0.72, deepFrac: 0.9 });

    // 4. KHIÊN CỔ VƯƠNG MIỆN XÒE RỘNG ĐỐI XỨNG (đè phía trước lưng/yên)
    const frillCY = (isBaby ? 25 : (isMale ? 21 : 23)) + breathY + headDrop;
    const frillRX = isBaby ? 13 : (isMale ? 19 : 16);
    const frillRY = isBaby ? 10 : (isMale ? 14 : 12);
    drawVolumetricOval(ctx, cx, frillCY, frillRX, frillRY, P.hide, { rimFrac: 0.22, midFrac: 0.66, deepFrac: 0.86 });

    // 2 hoa văn mắt khiên đối xứng (fenestra medallions)
    const markOff = isBaby ? 6 : (isMale ? 9 : 7);
    const markRX = isBaby ? 3 : (isMale ? 5 : 4);
    const markRY = isBaby ? 3 : (isMale ? 5 : 4);
    drawVolumetricOval(ctx, cx - markOff, frillCY - 1, markRX, markRY, P.frillMark, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    drawVolumetricOval(ctx, cx + markOff, frillCY - 1, markRX, markRY, P.frillMark, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    if (!isBaby) {
      px(ctx, cx - markOff - 1, frillCY - 2, 2, 2, P.horn.base);
      px(ctx, cx + markOff - 1, frillCY - 2, 2, 2, P.horn.base);
    }

    // Viền gai xương ngà quanh vòm khiên trên (9 gai ở trưởng thành, 7 ở con non)
    const epCount = isBaby ? 7 : 9;
    for (let i = 0; i < epCount; i++) {
      const ang = Math.PI + (i / (epCount - 1)) * Math.PI;
      const ex = Math.round(cx + Math.cos(ang) * (frillRX + 0.5));
      const ey = Math.round(frillCY + Math.sin(ang) * (frillRY + 0.5));
      if (ey >= 1 && ex >= 1 && ex <= CELL_W - 3) {
        px(ctx, ex - 1, ey - 1, 2, 2, P.horn.rim);
        px(ctx, ex, ey, 1, 1, P.horn.mid);
      }
    }

    // 5. ĐẦU, MẮT 2 BÊN, MỎ VẸT & 3 SỪNG NGÀ CHĨA RA TRƯỚC
    const headCY = (isBaby ? 34 : 32) + breathY + headDrop;
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 8 : 10, isBaby ? 7 : 8, P.hide, { rimFrac: 0.24, midFrac: 0.68, deepFrac: 0.88 });
    // Mỏ vẹt ở giữa dưới đầu
    drawVolumetricOval(ctx, cx, headCY + (isBaby ? 5 : 6), isBaby ? 4 : 5, 3, P.beak, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    px(ctx, cx - 2, headCY + (isBaby ? 7 : 8), 4, 2, P.beak.deep);
    // 2 lỗ mũi
    px(ctx, cx - 3, headCY + 3, 1, 1, P.hide.deep);
    px(ctx, cx + 2, headCY + 3, 1, 1, P.hide.deep);

    // 2 mắt 2 bên đầu
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    drawEye(ctx, cx - (isBaby ? 5 : 6) + gx, headCY - 1, P, pose, 'down');
    drawEye(ctx, cx + (isBaby ? 5 : 6) + gx, headCY - 1, P, pose, 'down');

    // 2 Sừng trán dài vươn chéo ra ngoài & lên trên
    const hSpread = isBaby ? 10 : (isMale ? 17 : 14);
    const hLift = isBaby ? 4 : (isMale ? 9 : 7);
    const hBaseY = headCY - (isBaby ? 4 : 5);
    drawTaperedSegment(ctx, cx - 5, hBaseY, cx - hSpread, clamp(hBaseY - hLift + Math.round(stk * 3), 4, GROUND_Y - 10), isBaby ? 1.8 : 2.6, 0.9, P.horn);
    drawTaperedSegment(ctx, cx + 5, hBaseY, cx + hSpread, clamp(hBaseY - hLift + Math.round(stk * 3), 4, GROUND_Y - 10), isBaby ? 1.8 : 2.6, 0.9, P.horn);
    // Sừng mũi ở chính giữa
    drawTaperedSegment(ctx, cx, headCY + 2, cx, headCY - (isBaby ? 1 : 3), isBaby ? 1.3 : 1.9, 0.8, P.horn);

    // Vệt sáng khi húc & tia nguyên tố
    if (pose.isAtk && stk > 0.25) {
      px(ctx, cx - hSpread - 1, clamp(hBaseY - hLift + Math.round(stk * 3), 2, GROUND_Y - 10), 3, 1, '#ffffff');
      px(ctx, cx + hSpread - 1, clamp(hBaseY - hLift + Math.round(stk * 3), 2, GROUND_Y - 10), 3, 1, '#ffffff');
    }
    if (P.elem) {
      px(ctx, cx - markOff, frillCY - 2, 2, 1, P.sparkCol);
      px(ctx, cx + markOff - 1, frillCY - 2, 2, 1, P.sparkCol);
    }
  }

  // =========================================================================
  // GÓC SAU (UP): Đuôi & mông ở tiền cảnh, yên đặt giữa lưng phẳng, vành khiên + sừng trán nhô trước
  // =========================================================================
  function drawUpView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 56
    const cx = Math.round(CELL_W * 0.5); // 44
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;
    const ant = pose.anticipation || 0;
    const headPush = Math.round(ant * 1.5 - stk * 2.5);

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    const frontFootLY = clamp(GROUND_Y - 2 + Math.round(legFF.y), 48, GROUND_Y - 1);
    const frontFootRY = clamp(GROUND_Y - 2 + Math.round(legNF.y), 48, GROUND_Y - 1);
    const backFootLY = clamp(GROUND_Y + Math.round(legFR.y), 50, GROUND_Y);
    const backFootRY = clamp(GROUND_Y + Math.round(legNR.y), 50, GROUND_Y);

    // 1. ĐẦU SỪNG TRÁN & MẶT SAU KHIÊN CỔ Ở PHÍA TRƯỚC (xa người xem -> vẽ trước)
    const frillCY = clamp((isBaby ? 23 : (isMale ? 19 : 21)) + breathY + headPush, 12, 30);
    const frillRX = isBaby ? 13 : (isMale ? 19 : 16);
    const frillRY = isBaby ? 9 : (isMale ? 12 : 10);

    // 2 đầu sừng trán vươn chéo ra hai bên phía trên khiên
    const hSpread = isBaby ? 11 : (isMale ? 19 : 16);
    const hTipY = clamp(frillCY - (isBaby ? 5 : (isMale ? 9 : 7)), 3, 24);
    drawTaperedSegment(ctx, cx - 7, frillCY - 3, cx - hSpread, hTipY, isBaby ? 1.7 : 2.3, 0.9, P.farHorn);
    drawTaperedSegment(ctx, cx + 7, frillCY - 3, cx + hSpread, hTipY, isBaby ? 1.7 : 2.3, 0.9, P.farHorn);

    // Mặt sau khiên cổ (tối nhẹ để tạo chiều sâu)
    drawVolumetricOval(ctx, cx, frillCY, frillRX, frillRY, P.farHide, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });
    // Gai xương ngà viền trên khiên
    const epCount = isBaby ? 7 : 9;
    for (let i = 0; i < epCount; i++) {
      const ang = Math.PI + (i / (epCount - 1)) * Math.PI;
      const ex = Math.round(cx + Math.cos(ang) * (frillRX + 0.5));
      const ey = Math.round(frillCY + Math.sin(ang) * (frillRY + 0.5));
      if (ey >= 1 && ex >= 1 && ex <= CELL_W - 3) {
        px(ctx, ex - 1, ey - 1, 2, 2, P.horn.base);
      }
    }

    // 2. CHÂN TRƯỚC (ở xa hơn chân sau -> tối 21%)
    const frontSpan = isBaby ? 11 : 14;
    drawFrontBackLeg(ctx, cx - frontSpan, 35, frontFootLY, isBaby ? 6 : 8, isBaby ? 5 : 7, P.farHide, P.farNail, false);
    drawFrontBackLeg(ctx, cx + frontSpan, 35, frontFootRY, isBaby ? 6 : 8, isBaby ? 5 : 7, P.farHide, P.farNail, false);

    // 3. LƯNG RỘNG & MÔNG VẠM VỠ (tạo mặt lưng phẳng rõ cho Yên cưỡi)
    const torsoCY = (isBaby ? 32 : 30) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY, isBaby ? 14 : 17, isBaby ? 11 : 13, P.hide, { rimFrac: 0.22, midFrac: 0.66, deepFrac: 0.88 });
    // Các dải vằn lưng sẫm chạy ngang lưng
    px(ctx, cx - 9, torsoCY - 6, 18, 2, P.stripe.base);
    px(ctx, cx - 10, torsoCY - 1, 20, 2, P.stripe.base);
    px(ctx, cx - 7, torsoCY + 4, 14, 2, P.stripe.mid);

    // 4. CHÂN SAU TRỤ LỚN (tiền cảnh, chạm sát y = 56)
    const backSpan = isBaby ? 9 : 11;
    drawFrontBackLeg(ctx, cx - backSpan, 38 + breathY, backFootLY, isBaby ? 7 : 9, isBaby ? 6 : 8, P.hide, P.nail, false);
    drawFrontBackLeg(ctx, cx + backSpan, 38 + breathY, backFootRY, isBaby ? 7 : 9, isBaby ? 6 : 8, P.hide, P.nail, false);

    // 5. ĐUÔI DÀY LẮC 3 ĐỐT RỦ XUỐNG Ở TIỀN CẢNH
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const t2 = pose.tail2 || { dx: 0, dy: 0 };
    const tStartY = torsoCY + 6;
    const tMidX = cx + Math.round(t0.dx * 1.4);
    const tMidY = clamp(tStartY + 7 + Math.round(t0.dy), 38, GROUND_Y - 5);
    const tTipX = clamp(tMidX + Math.round((t1.dx + t2.dx) * 1.3), 24, CELL_W - 24);
    const tTipY = clamp(tMidY + (isBaby ? 5 : 7), 44, GROUND_Y - 1);

    drawTaperedSegment(ctx, cx, tStartY, tMidX, tMidY, isBaby ? 4.2 : 5.2, isBaby ? 2.5 : 3.2, P.hide);
    drawTaperedSegment(ctx, tMidX, tMidY, tTipX, tTipY, isBaby ? 2.5 : 3.2, 1.2, P.hide);
    // Gai sống đuôi
    px(ctx, cx - 1, tStartY + 2, 2, 2, P.stripe.base);
    px(ctx, tMidX - 1, tMidY, 2, 2, P.stripe.base);

    if (P.elem) {
      px(ctx, cx - 1, frillCY - frillRY + 1, 2, 1, P.sparkCol);
    }
  }

  // =========================================================================
  // BỘ ĐIỀU PHỐI 4 HƯỚNG
  // =========================================================================
  function renderTriceratopsPose(ctx, dir, pose, pal) {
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

    const outlineCol = (pal && pal.outline) || '#24140c';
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

    // HitFlash (trắng chớp mượt không dùng shadowBlur)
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

  // Công thức quy đổi pixel cell -> tọa độ world anchor chuẩn creature_model_engine.js v1.8.7+
  function toAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  const TRICERATOPS_MODEL = {
    id: 'triceratops',
    name: 'Triceratops',
    version: '1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'heavy',
    limbCount: 4,
    touchRadius: 48,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.42,

    // Điểm neo chuẩn hóa 4 hướng:
    // - spineAnchor / saddleAnchor: đặt yên chính giữa lưng sau khiên cổ (hướng up không bao giờ đội lên cổ/khiên)
    // - headAnchor / mouthAnchor / muzzleAnchor: khớp hộp sọ, mỏ vẹt & đầu sừng
    headAnchor: {
      down:  toAnchor(44, 32),
      up:    toAnchor(44, 19),
      left:  toAnchor(22, 34),
      right: toAnchor(66, 34)
    },
    spineAnchor: {
      down:  toAnchor(44, 27),
      up:    toAnchor(44, 30),
      left:  toAnchor(49, 25),
      right: toAnchor(39, 25)
    },
    saddleAnchor: {
      down:  toAnchor(44, 27),
      up:    toAnchor(44, 30),
      left:  toAnchor(49, 25),
      right: toAnchor(39, 25)
    },
    mouthAnchor: {
      down:  toAnchor(44, 38),
      up:    toAnchor(44, 15),
      left:  toAnchor(11, 36),
      right: toAnchor(77, 36)
    },
    muzzleAnchor: {
      down:  toAnchor(44, 40),
      up:    toAnchor(44, 13),
      left:  toAnchor(9, 36),
      right: toAnchor(79, 36)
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
        tail0: { dx: isWalkA ? -0.7 : isWalkB ? 0.7 : 0, dy: 0 },
        tail1: { dx: isWalkA ? -1.1 : isWalkB ? 1.1 : 0, dy: isBlink ? -0.5 : 0 },
        tail2: { dx: isWalkA ? -1.5 : isWalkB ? 1.5 : 0, dy: isBlink ? -0.8 : 0 },
        neck0: { dx: 0, dy: 0 },
        legFR: { x: -stride * 0.75, y: isWalkB ? -2 : 0 },
        legFF: { x: stride * 0.75,  y: isWalkA ? -2 : 0 },
        legNR: { x: stride * 0.75,  y: isWalkA ? -2 : 0 },
        legNF: { x: -stride * 0.75, y: isWalkB ? -2 : 0 }
      };
      renderTriceratopsPose(ctx, dir, pose, pal);
    },

    /**
     * Render sống động 120-240FPS+ với khiên cổ vương miện, 3 sừng ngà 2.5D & húc 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, _Shading, _OrganicMotion, fAlpha) {
      const org = (tf && tf.organic) || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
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
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || { dx: 0, dy: 0 },
        tail2: tailSegs[2] || { dx: 0, dy: 0 },
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      if (!LIVE_CELL_CTX) {
        renderTriceratopsPose(ctx, (tf && tf.dir) || 'down', pose, pal);
        return;
      }

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderTriceratopsPose(LIVE_CELL_CTX, (tf && tf.dir) || 'down', pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[TRICERATOPS_MODEL.id] = TRICERATOPS_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);