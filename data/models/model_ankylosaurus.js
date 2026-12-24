/**
 * Đường dẫn lưu file: data/models/model_ankylosaurus.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #17 (Nhóm Gốc — Pháo Đài Đập Quặng & Chùy Đuôi)
 * Loài: Ankylosaurus (id: 'ankylosaurus') — Hệ Cạn | SizeTier 2 | Tier Large | Herbivore | Pháo Đài Chùy Đuôi
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật dài-thấp 90x54 -> 108x65px đúng tầm vóc Ankylosaurus: mai giáp đá phân khúc rộng vững chắc,
 *   2 hàng gai xương ngà (#e0c9a4) so le 2.5D cùng gai hông nhọn, đầu tam giác 4 sừng góc má/trán, 4 chân trụ
 *   ngắn chắc nịch & chùy đuôi xương kép khổng lồ; 0% khối hộp thô.
 * - Phối màu xám đá sa thạch (#8f7e6b) + tấm giáp trầm & gai xương ngà độc nhất, đổ bóng 4 sắc độ thể tích
 *   (rimHighlight -> base -> midShadow -> deep), chân & hàng gai phía xa tối hơn 21% lệch pha 5px ở góc ngang.
 * - Đòn Quật Chùy Đuôi Cleave 3 pha (Anticipation thu chùy -> Strike vung đập kèm vệt chấn động -> Recoil),
 *   đáy 4 bàn chân chạm sát đáy khung vẽ (y = 52 -> 0px hở đất ở cả 4 hướng), chuẩn hóa headAnchor / spineAnchor /
 *   saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: mai tròn nụ gai êm xinh, chùy đuôi tròn nhỏ, mắt to 2 đốm sáng,
 *   má hồng), dị hình Đực/Cái (Đực chùy đuôi to nặng & gai hông/sừng đầu sắc dài hơn), nguyên tố Hỏa/Băng/Lôi/Độc,
 *   HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 90;
  const CELL_H = 54;
  const DISPLAY_W = 108;
  const DISPLAY_H = 65;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 143, g: 126, b: 107 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 143, g: 126, b: 107 };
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
      rim: mixHex(baseHex, '#f7ecd8', 0.34),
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
    const rawBase = (pal && pal.base) || '#8f7e6b';
    const rawAccent = (pal && pal.accent) || '#e0c9a4';
    const isBaby = !!(pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv'));
    const gender = (pal && (pal.gender || pal.sex)) || 'M';
    const isMale = gender === 'M' || gender === 'male';
    const elem = (pal && (pal.element || pal.elementalType || pal.elem)) || '';

    // Da thân & chân (Đực xám đá trầm rắn chắc, Cái nâu cát ấm hơn, Con non sáng mềm)
    let hideBase = rawBase;
    if (isBaby) hideBase = mixHex(rawBase, '#d4c3ad', 0.34);
    else if (!isMale) hideBase = mixHex(rawBase, '#b5a38e', 0.20);

    const hide = build4Tones(hideBase);
    const farHide = buildFar4Tones(hide);

    // Mai giáp đá phân khúc sẫm màu hơn da thân tạo chiều sâu vỏ giáp
    const armorBase = isMale ? mixHex(hide.mid, '#4d4137', 0.42) : mixHex(hide.mid, '#665749', 0.32);
    const armor = build4Tones(armorBase);

    // Bụng mềm sáng
    const bellyBase = (pal && pal.belly) || mixHex(hideBase, '#e8dcc8', 0.48);
    const belly = build4Tones(bellyBase);

    // Gai xương, sừng đầu & chùy đuôi ngà (đổi sắc nhẹ theo nguyên tố nếu có)
    let boneBase = rawAccent;
    if (elem === 'fire') boneBase = '#ffaa66';
    else if (elem === 'ice') boneBase = '#c4f2ff';
    else if (elem === 'lightning') boneBase = '#fff085';
    else if (elem === 'poison') boneBase = '#c4ff88';

    const bone = {
      rim: '#ffffff',
      base: boneBase,
      mid: mixHex(boneBase, '#a8906e', 0.50),
      deep: mixHex(boneBase, '#5e4c36', 0.65)
    };
    const farBone = buildFar4Tones(bone);

    const nail = mixHex(boneBase, '#9e8b72', 0.45);
    const farNail = shadeHex(nail, 0.79);

    let sparkCol = '#ffffff';
    if (elem === 'fire') sparkCol = '#ff7043';
    else if (elem === 'ice') sparkCol = '#7aeaff';
    else if (elem === 'lightning') sparkCol = '#ffee58';
    else if (elem === 'poison') sparkCol = '#9cff38';

    return {
      isBaby,
      isMale,
      elem,
      hide,
      farHide,
      armor,
      belly,
      bone,
      farBone,
      nail,
      farNail,
      sparkCol,
      eyeIris: isMale ? '#e0982e' : '#c49648',
      eyeDark: '#1a1410',
      cheek: '#f08a82',
      outline: (pal && pal.outline) || '#201812'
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

  // Vẽ đoạn nối thon mượt (đuôi cơ bắp / gai nhọn) 4 sắc độ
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

  // Vẽ 1 gai giáp hình chóp tam giác (osteoderm spike) hướng lên
  function drawDorsalSpike(ctx, cx, baseY, halfW, h, tones, isBaby) {
    const ix = Math.round(cx);
    const by = Math.round(baseY);
    if (isBaby) {
      px(ctx, ix - 1, by - 2, 3, 2, tones.base);
      px(ctx, ix, by - 3, 1, 1, tones.rim);
      return;
    }
    const ih = Math.max(2, Math.round(h));
    for (let row = 0; row < ih; row++) {
      const u = row / ih;
      const hw = Math.max(0, Math.round(halfW * (1 - u)));
      const y = by - row;
      if (y < 2) continue;
      px(ctx, ix - hw, y, hw * 2 + 1, 1, u > 0.65 ? tones.rim : (u < 0.25 ? tones.mid : tones.base));
      if (hw >= 1) px(ctx, ix + hw, y, 1, 1, tones.deep);
    }
  }

  // Vẽ chân trụ ngắn chắc nịch chạm sát y = groundY (mặt ngang)
  function drawSideAnkyloLeg(ctx, hipX, hipY, footX, groundY, wTop, wFoot, tones, nailCol, isFar) {
    const legH = Math.max(4, Math.round(groundY - hipY));
    for (let i = 0; i <= legH; i++) {
      const u = i / (legH || 1);
      const bend = Math.sin(u * Math.PI) * (isFar ? 0.6 : 0.9);
      const cx = hipX + (footX - hipX) * u + bend;
      const halfW = Math.max(2, Math.round((wTop + (wFoot - wTop) * u) * 0.5));
      const y = Math.round(hipY + i);

      px(ctx, cx - halfW, y, halfW * 2, 1, tones.base);
      px(ctx, cx - halfW, y, Math.max(1, Math.round(halfW * 0.45)), 1, tones.rim);
      px(ctx, cx + halfW - Math.max(1, Math.round(halfW * 0.45)), y, Math.max(1, Math.round(halfW * 0.45)), 1, tones.mid);
      if (u > 0.78) {
        px(ctx, cx - halfW, y, halfW * 2, 1, tones.mid);
        px(ctx, cx + halfW - 1, y, 1, 1, tones.deep);
      }
    }
    const fx = Math.round(footX);
    const fy = Math.round(groundY);
    const fw = Math.max(5, Math.round(wFoot));
    px(ctx, fx - Math.round(fw * 0.55), fy - 2, fw + 1, 2, tones.mid);
    px(ctx, fx - Math.round(fw * 0.55), fy, fw + 1, 1, tones.deep);
    px(ctx, fx - Math.round(fw * 0.55) - 1, fy - 1, 2, 2, nailCol);
    px(ctx, fx - Math.round(fw * 0.2), fy - 1, 2, 2, nailCol);
    px(ctx, fx + Math.round(fw * 0.15), fy, 2, 1, nailCol);
  }

  // Vẽ chân trụ mặt trước/sau (down/up)
  function drawFrontBackAnkyloLeg(ctx, cx, topY, groundY, wTop, wFoot, tones, nailCol, showNails) {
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
    px(ctx, cx - Math.round(fw * 0.5), groundY, fw, 1, tones.deep);
    if (showNails) {
      px(ctx, cx - Math.round(fw * 0.45), groundY - 1, 2, 2, nailCol);
      px(ctx, cx - 1, groundY - 1, 2, 2, nailCol);
      px(ctx, cx + Math.round(fw * 0.25), groundY - 1, 2, 2, nailCol);
    }
  }

  // Vẽ mắt biểu cảm (Trưởng thành sắc lì / Con non to tròn 2 đốm sáng + má hồng)
  function drawEye(ctx, x, y, P, pose) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (pose.isKO) {
      px(ctx, ix - 1, iy, 3, 1, P.eyeDark);
      px(ctx, ix, iy - 1, 1, 3, P.eyeDark);
      return;
    }
    if (pose.isBlink) {
      px(ctx, ix - 1, iy, 2, 1, P.hide.deep);
      return;
    }
    if (P.isBaby) {
      px(ctx, ix - 1, iy - 1, 3, 3, P.eyeDark);
      px(ctx, ix - 1, iy - 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 2, 2, 1, P.cheek);
    } else {
      px(ctx, ix - 1, iy - 2, 3, 1, P.armor.deep);
      px(ctx, ix, iy - 1, 2, 2, P.eyeIris);
      px(ctx, ix, iy, 1, 1, P.eyeDark);
      px(ctx, ix + 1, iy - 1, 1, 1, '#ffffff');
    }
  }

  // =========================================================================
  // GÓC NGANG (LEFT — xoay gương sang RIGHT ở ngoài)
  // Đầu 4 sừng hướng TRÁI, đuôi chùy xương hướng PHẢI. Ground = y = 52
  // =========================================================================
  function drawSideView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 52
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

    const bodyShiftX = Math.round(ant * 2.0 - stk * 2.5 + rec * 0.8);
    const torsoCX = 40 + bodyShiftX;
    const torsoCY = (isBaby ? 37 : 33) + breathY;
    const torsoRX = isBaby ? 14 : 19;
    const torsoRY = isBaby ? 8 : 10;

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    // 1. CHÂN PHÍA XA (tối hơn 21%, lệch pha 5px)
    drawSideAnkyloLeg(
      ctx,
      torsoCX + (isBaby ? 8 : 12), torsoCY + 4,
      clamp(torsoCX + (isBaby ? 9 : 14) + Math.round(legFR.x), 20, CELL_W - 14),
      clamp(GROUND_Y - 1 + Math.round(legFR.y), 45, GROUND_Y - 1),
      isBaby ? 7 : 9, isBaby ? 6 : 7,
      P.farHide, P.farNail, true
    );
    drawSideAnkyloLeg(
      ctx,
      torsoCX - (isBaby ? 9 : 13), torsoCY + 4,
      clamp(torsoCX - (isBaby ? 10 : 14) + Math.round(legFF.x), 12, CELL_W - 20),
      clamp(GROUND_Y - 1 + Math.round(legFF.y), 45, GROUND_Y - 1),
      isBaby ? 6 : 8, isBaby ? 5 : 7,
      P.farHide, P.farNail, true
    );

    // 2. HÀNG GAI LƯNG PHÍA XA (tối hơn 21%, xếp so le phía sau đỉnh mai)
    const farSpikes = isBaby ? [-6, 0, 6] : [-10, -3, 4, 11];
    for (let i = 0; i < farSpikes.length; i++) {
      const sx = torsoCX + farSpikes[i] + 2;
      const sy = torsoCY - torsoRY + 2 + Math.round(Math.abs(farSpikes[i]) * 0.14);
      drawDorsalSpike(ctx, sx, sy, 2, isMale ? 6 : 5, P.farBone, isBaby);
    }

    // 3. ĐUÔI CƠ BẮP 2 ĐỐT & CHÙY XƯƠNG ĐẬP ĐÁ KHỔNG LỒ (quất vút lên khi Strike!)
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const clubLift = Math.round(ant * 4 - stk * 12 + rec * 2);
    const clubFwd = Math.round(ant * 3 - stk * 4);

    const tBaseX = torsoCX + torsoRX - 2;
    const tBaseY = torsoCY + 1;
    const tMidX = clamp(tBaseX + (isBaby ? 8 : 11) + Math.round(t0.dx) + Math.round(clubFwd * 0.4), 52, CELL_W - 14);
    const tMidY = clamp(tBaseY + 1 + Math.round(t0.dy) + Math.round(clubLift * 0.45), 18, GROUND_Y - 7);
    const clubX = clamp(tMidX + (isBaby ? 7 : 11) + Math.round(t1.dx) + clubFwd, 58, CELL_W - 7);
    const clubY = clamp(tMidY + Math.round(t1.dy) + Math.round(clubLift * 0.65), 14, GROUND_Y - 7);

    drawTaperedSegment(ctx, tBaseX, tBaseY, tMidX, tMidY, isBaby ? 3.8 : 4.8, isBaby ? 2.6 : 3.2, P.hide);
    drawTaperedSegment(ctx, tMidX, tMidY, clubX - 2, clubY, isBaby ? 2.6 : 3.2, isBaby ? 2.0 : 2.5, P.hide);

    // Chùy xương kép khổng lồ ở đầu đuôi (Đực to nặng & có gân đá nổi)
    const clubRX = isBaby ? 3.5 : (isMale ? 6.5 : 5.5);
    const clubRY = isBaby ? 3 : (isMale ? 5 : 4.2);
    drawVolumetricOval(ctx, clubX, clubY, clubRX, clubRY, P.bone, { rimFrac: 0.26, midFrac: 0.66, deepFrac: 0.88 });
    if (!isBaby) {
      // Hai múi xương chùy đặc trưng Ankylosaurus
      px(ctx, clubX - 2, clubY - 1, 5, 1, P.bone.mid);
      px(ctx, clubX + 2, clubY - 2, 2, 2, P.bone.rim);
    }

    // Vệt chấn động khi quật chùy Cleave (0% shadowBlur)
    if (pose.isAtk && stk > 0.25) {
      const wx = clamp(clubX + 1, 50, CELL_W - 4);
      const wy = clamp(clubY - clubRY - 2, 2, 34);
      px(ctx, wx - 4, wy, 5, 1, '#ffffff');
      px(ctx, wx - 2, wy - 2, 4, 1, P.sparkCol);
      px(ctx, clamp(clubX + clubRX, 54, CELL_W - 3), clamp(clubY - 1, 4, 40), 2, 3, P.sparkCol);
    }

    // 4. THÂN PHÁO ĐÀI MAI GIÁP ĐÁ PHÂN KHÚC + HÀNG GAI LƯNG & GAI HÔNG GẦN
    // Bụng mềm dưới giáp
    drawVolumetricOval(ctx, torsoCX, torsoCY + (isBaby ? 5 : 6), torsoRX - 3, isBaby ? 3 : 4, P.belly, { rimFrac: 0.3, midFrac: 0.72, deepFrac: 0.9 });
    // Thân giáp đá chính
    drawVolumetricOval(ctx, torsoCX, torsoCY, torsoRX, torsoRY, P.armor, { rimFrac: 0.22, midFrac: 0.64, deepFrac: 0.86 });

    // 3 đường rãnh phân khúc tấm giáp đá ngang thân
    const segXs = isBaby ? [-5, 1, 7] : [-9, -2, 5, 12];
    for (let i = 0; i < segXs.length; i++) {
      const sx = torsoCX + segXs[i];
      px(ctx, sx, torsoCY - torsoRY + 2, 1, torsoRY + 2, P.armor.deep);
      px(ctx, sx + 1, torsoCY - torsoRY + 2, 1, torsoRY, P.armor.rim);
    }

    // Hàng gai lưng phía gần (sáng rực ngà xương, so le với hàng xa)
    const nearSpikes = isBaby ? [-8, -2, 4, 9] : [-12, -5, 2, 9, 15];
    for (let i = 0; i < nearSpikes.length; i++) {
      const sx = torsoCX + nearSpikes[i];
      const sy = torsoCY - torsoRY + 3 + Math.round(Math.abs(nearSpikes[i]) * 0.14);
      drawDorsalSpike(ctx, sx, sy, isMale ? 2.5 : 2, isMale ? 6.5 : 5, P.bone, isBaby);
    }

    // Hàng gai hông chìa ngang nổi bật trên mặt bên mai giáp
    const flankSpikes = isBaby ? [-6, 0, 6] : [-10, -4, 2, 8, 13];
    for (let i = 0; i < flankSpikes.length; i++) {
      const fx = torsoCX + flankSpikes[i];
      const fy = torsoCY + 2;
      px(ctx, fx - 1, fy, 3, 2, P.bone.base);
      px(ctx, fx, fy - 1, 2, 1, P.bone.rim);
    }

    // 5. ĐẦU TAM GIÁC BỌC GIÁP 4 SỪNG GÓC MÁ/TRÁN & MỎ SỪNG
    const headX = clamp(torsoCX - torsoRX - (isBaby ? 4 : 6) + Math.round((pose.neck0 && pose.neck0.dx) || 0), 10, 28);
    const headY = clamp(torsoCY + (isBaby ? 2 : 3) + Math.round((pose.neck0 && pose.neck0.dy) || 0), 22, GROUND_Y - 10);

    // Cổ bọc vòng giáp ngắn
    drawVolumetricOval(ctx, headX + 6, headY, 5, 4.5, P.hide, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });
    // Hộp sọ bọc giáp
    drawVolumetricOval(ctx, headX, headY, isBaby ? 6 : 8, isBaby ? 4.5 : 5.5, P.armor, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    // Mỏ sừng rộng ăn cỏ phía trước đầu
    px(ctx, headX - (isBaby ? 7 : 9), headY, 3, 4, P.hide.mid);
    px(ctx, headX - (isBaby ? 7 : 9), headY + 3, 4, 1, P.hide.deep);

    // 2 sừng góc đầu phía gần (1 sừng trán trên + 1 sừng má dưới chĩa ra sau)
    const hLen = isBaby ? 2 : (isMale ? 5 : 4);
    drawTaperedSegment(ctx, headX + 3, headY - 4, headX + 3 + hLen, headY - 4 - hLen + 1, isBaby ? 1.2 : 1.7, 0.7, P.bone);
    drawTaperedSegment(ctx, headX + 3, headY + 2, headX + 3 + hLen, headY + 3, isBaby ? 1.2 : 1.6, 0.7, P.bone);

    // Mắt biểu cảm
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    const gy = Math.round((pose.glanceY || 0) * 0.4);
    drawEye(ctx, headX - 2 + gx, headY - 1 + gy, P, pose);

    // 6. CHÂN PHÍA GẦN (vẽ đè thân, chạm sát y = 52 -> footGap = 0)
    drawSideAnkyloLeg(
      ctx,
      torsoCX + (isBaby ? 3 : 7), torsoCY + 5,
      clamp(torsoCX + (isBaby ? 4 : 8) + Math.round(legNR.x), 18, CELL_W - 18),
      clamp(GROUND_Y + Math.round(legNR.y), 46, GROUND_Y),
      isBaby ? 7 : 10, isBaby ? 6 : 8,
      P.hide, P.nail, false
    );
    drawSideAnkyloLeg(
      ctx,
      torsoCX - (isBaby ? 4 : 8), torsoCY + 5,
      clamp(torsoCX - (isBaby ? 5 : 9) + Math.round(legNF.x), 10, CELL_W - 24),
      clamp(GROUND_Y + Math.round(legNF.y), 46, GROUND_Y),
      isBaby ? 7 : 9, isBaby ? 6 : 7,
      P.hide, P.nail, false
    );

    if (P.elem) {
      px(ctx, clubX, clubY - 2, 2, 1, P.sparkCol);
    }
  }

  // Tư thế KO / Xác thú nằm bệt sát đáy y = 52
  function drawSideKO(ctx, P, GROUND_Y) {
    const cx = 40;
    const cy = GROUND_Y - 7;
    drawVolumetricOval(ctx, cx, cy, 19, 7, P.armor, { rimFrac: 0.25, midFrac: 0.66, deepFrac: 0.88 });
    drawTaperedSegment(ctx, cx + 17, GROUND_Y - 5, cx + 32, GROUND_Y - 4, 3.5, 2.2, P.hide);
    drawVolumetricOval(ctx, cx + 35, GROUND_Y - 4, 5, 3.5, P.bone, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
    px(ctx, cx - 12, GROUND_Y - 2, 7, 3, P.hide.mid);
    px(ctx, cx + 6, GROUND_Y - 2, 7, 3, P.hide.mid);
    drawVolumetricOval(ctx, cx - 22, GROUND_Y - 5, 7, 4, P.armor, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    drawEye(ctx, cx - 24, GROUND_Y - 6, P, { isKO: true });
  }

  // =========================================================================
  // GÓC TRƯỚC (DOWN): Mai giáp gai rộng vòm cao, đầu tam giác 4 sừng đè phía trước mũi yên
  // =========================================================================
  function drawDownView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 52
    const cx = Math.round(CELL_W * 0.5); // 45
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    // 1. CHÂN SAU (phía sau tối hơn 21%)
    const backSpan = isBaby ? 12 : 16;
    drawFrontBackAnkyloLeg(ctx, cx - backSpan, 35, clamp(GROUND_Y - 2 + Math.round(legFR.y), 45, GROUND_Y - 1), isBaby ? 6 : 8, isBaby ? 5 : 7, P.farHide, P.farNail, true);
    drawFrontBackAnkyloLeg(ctx, cx + backSpan, 35, clamp(GROUND_Y - 2 + Math.round(legNR.y), 45, GROUND_Y - 1), isBaby ? 6 : 8, isBaby ? 5 : 7, P.farHide, P.farNail, true);

    // 2. MAI GIÁP PHÁO ĐÀI RỘNG + HÀNG GAI HÔNG & ĐỈNH MAI
    const torsoCY = (isBaby ? 32 : 29) + breathY;
    const torsoRX = isBaby ? 15 : 20;
    const torsoRY = isBaby ? 10 : 12;
    drawVolumetricOval(ctx, cx, torsoCY, torsoRX, torsoRY, P.armor, { rimFrac: 0.22, midFrac: 0.64, deepFrac: 0.88 });

    // Gai đỉnh mai & gai hông chĩa ra 2 bên
    drawDorsalSpike(ctx, cx - 7, torsoCY - torsoRY + 2, 2, isMale ? 6 : 5, P.bone, isBaby);
    drawDorsalSpike(ctx, cx + 7, torsoCY - torsoRY + 2, 2, isMale ? 6 : 5, P.bone, isBaby);
    drawDorsalSpike(ctx, cx, torsoCY - torsoRY + 1, 2, isMale ? 5 : 4, P.bone, isBaby);
    // Gai hông trái/phải
    const sideLen = isBaby ? 3 : (isMale ? 7 : 5);
    drawTaperedSegment(ctx, cx - torsoRX + 1, torsoCY, cx - torsoRX - sideLen, torsoCY - 1, 1.8, 0.7, P.bone);
    drawTaperedSegment(ctx, cx + torsoRX - 1, torsoCY, cx + torsoRX + sideLen, torsoCY - 1, 1.8, 0.7, P.bone);

    // Chùy đuôi vung ló ra bên phải khi tấn công Strike!
    if (pose.isAtk && stk > 0.25) {
      const cX = clamp(cx + torsoRX + 11, 60, CELL_W - 7);
      const cY = torsoCY + 2;
      drawTaperedSegment(ctx, cx + torsoRX - 2, torsoCY + 3, cX, cY, 3.0, 2.2, P.hide);
      drawVolumetricOval(ctx, cX, cY, 5, 4, P.bone, { rimFrac: 0.26, midFrac: 0.68, deepFrac: 0.9 });
      px(ctx, cX + 5, cY - 2, 2, 4, P.sparkCol);
    }

    // 3. CHÂN TRƯỚC TRỤ NGẮN (chạm sát y = 52 -> footGap = 0)
    const frontSpan = isBaby ? 9 : 12;
    drawFrontBackAnkyloLeg(ctx, cx - frontSpan, 37 + breathY, clamp(GROUND_Y + Math.round(legFF.y), 46, GROUND_Y), isBaby ? 7 : 9, isBaby ? 6 : 8, P.hide, P.nail, true);
    drawFrontBackAnkyloLeg(ctx, cx + frontSpan, 37 + breathY, clamp(GROUND_Y + Math.round(legNF.y), 46, GROUND_Y), isBaby ? 7 : 9, isBaby ? 6 : 8, P.hide, P.nail, true);

    // 4. ĐẦU TAM GIÁC 4 SỪNG BỌC GIÁP (đè phía trước mũi yên)
    const headCY = (isBaby ? 36 : 35) + breathY;
    const hSpread = isBaby ? 9 : (isMale ? 14 : 12);
    // 4 sừng góc đầu (2 sừng trán trên + 2 sừng má dưới)
    drawTaperedSegment(ctx, cx - 6, headCY - 3, cx - hSpread, headCY - 6, 1.8, 0.7, P.bone);
    drawTaperedSegment(ctx, cx + 6, headCY - 3, cx + hSpread, headCY - 6, 1.8, 0.7, P.bone);
    drawTaperedSegment(ctx, cx - 6, headCY + 2, cx - hSpread + 1, headCY + 4, 1.5, 0.7, P.bone);
    drawTaperedSegment(ctx, cx + 6, headCY + 2, cx + hSpread - 1, headCY + 4, 1.5, 0.7, P.bone);

    drawVolumetricOval(ctx, cx, headCY, isBaby ? 7.5 : 9.5, isBaby ? 6 : 7, P.armor, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    // Mỏ sừng rộng
    px(ctx, cx - 4, headCY + 5, 8, 3, P.hide.mid);
    px(ctx, cx - 3, headCY + 7, 6, 1, P.hide.deep);

    const gx = Math.round((pose.glanceX || 0) * 0.4);
    drawEye(ctx, cx - (isBaby ? 4 : 5) + gx, headCY, P, pose);
    drawEye(ctx, cx + (isBaby ? 4 : 5) + gx, headCY, P, pose);
  }

  // =========================================================================
  // GÓC SAU (UP): Chùy đuôi xương khổng lồ ở tiền cảnh, yên đặt giữa mai giáp phẳng
  // =========================================================================
  function drawUpView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 52
    const cx = Math.round(CELL_W * 0.5); // 45
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    // 1. ĐẦU & SỪNG TRÁN LÓ PHÍA TRƯỚC (xa người xem -> vẽ trước)
    const headCY = (isBaby ? 22 : 18) + breathY;
    const hSpread = isBaby ? 9 : (isMale ? 14 : 12);
    drawTaperedSegment(ctx, cx - 6, headCY, cx - hSpread, headCY - 2, 1.6, 0.7, P.farBone);
    drawTaperedSegment(ctx, cx + 6, headCY, cx + hSpread, headCY - 2, 1.6, 0.7, P.farBone);
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 7 : 8.5, isBaby ? 5 : 6, P.farHide, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });

    // 2. CHÂN TRƯỚC (phía xa tối 21%)
    const frontSpan = isBaby ? 12 : 16;
    drawFrontBackAnkyloLeg(ctx, cx - frontSpan, 34, clamp(GROUND_Y - 2 + Math.round(legFF.y), 45, GROUND_Y - 1), isBaby ? 6 : 8, isBaby ? 5 : 7, P.farHide, P.farNail, false);
    drawFrontBackAnkyloLeg(ctx, cx + frontSpan, 34, clamp(GROUND_Y - 2 + Math.round(legNF.y), 45, GROUND_Y - 1), isBaby ? 6 : 8, isBaby ? 5 : 7, P.farHide, P.farNail, false);

    // 3. MAI GIÁP PHÁO ĐÀI RỘNG (chỗ đặt yên phẳng vững giữa mai, không đội lên cổ/đầu)
    const torsoCY = (isBaby ? 31 : 29) + breathY;
    const torsoRX = isBaby ? 15 : 20;
    const torsoRY = isBaby ? 10 : 12;
    drawVolumetricOval(ctx, cx, torsoCY, torsoRX, torsoRY, P.armor, { rimFrac: 0.22, midFrac: 0.64, deepFrac: 0.88 });
    // Đường phân khúc ngang trên mai
    px(ctx, cx - 12, torsoCY - 4, 24, 1, P.armor.deep);
    px(ctx, cx - 14, torsoCY + 2, 28, 1, P.armor.deep);

    // Gai hông chĩa đối xứng 2 bên
    const sideLen = isBaby ? 3 : (isMale ? 7 : 5);
    drawTaperedSegment(ctx, cx - torsoRX + 1, torsoCY, cx - torsoRX - sideLen, torsoCY + 1, 1.8, 0.7, P.bone);
    drawTaperedSegment(ctx, cx + torsoRX - 1, torsoCY, cx + torsoRX + sideLen, torsoCY + 1, 1.8, 0.7, P.bone);
    drawDorsalSpike(ctx, cx - 7, torsoCY - 6, 2, isMale ? 5 : 4, P.bone, isBaby);
    drawDorsalSpike(ctx, cx + 7, torsoCY - 6, 2, isMale ? 5 : 4, P.bone, isBaby);

    // 4. CHÂN SAU TRỤ NGẮN (tiền cảnh, chạm sát y = 52 -> footGap = 0)
    const backSpan = isBaby ? 9 : 12;
    drawFrontBackAnkyloLeg(ctx, cx - backSpan, 37 + breathY, clamp(GROUND_Y + Math.round(legFR.y), 46, GROUND_Y), isBaby ? 7 : 9, isBaby ? 6 : 8, P.hide, P.nail, false);
    drawFrontBackAnkyloLeg(ctx, cx + backSpan, 37 + breathY, clamp(GROUND_Y + Math.round(legNR.y), 46, GROUND_Y), isBaby ? 7 : 9, isBaby ? 6 : 8, P.hide, P.nail, false);

    // 5. ĐUÔI & CHÙY XƯƠNG ĐẬP ĐÁ Ở TIỀN CẢNH (vung quét ngang mạnh khi tấn công Strike!)
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const swingX = Math.round((t0.dx + t1.dx) * 1.4 + stk * 12);
    const clubX = clamp(cx + swingX, 20, CELL_W - 20);
    const clubY = clamp(torsoCY + (isBaby ? 13 : 16) - Math.round(stk * 4), 34, GROUND_Y - 4);

    drawTaperedSegment(ctx, cx, torsoCY + 7, clubX, clubY - 2, isBaby ? 3.2 : 4.2, isBaby ? 2.2 : 2.8, P.hide);
    drawVolumetricOval(ctx, clubX, clubY, isBaby ? 3.5 : (isMale ? 6.5 : 5.5), isBaby ? 3 : (isMale ? 4.5 : 4), P.bone, { rimFrac: 0.26, midFrac: 0.66, deepFrac: 0.88 });
    if (pose.isAtk && stk > 0.25) {
      px(ctx, clamp(clubX + 6, 20, CELL_W - 4), clubY - 1, 3, 2, '#ffffff');
    }
  }

  // =========================================================================
  // BỘ ĐIỀU PHỐI 4 HƯỚNG
  // =========================================================================
  function renderAnkylosaurusPose(ctx, dir, pose, pal) {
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

    const outlineCol = (pal && pal.outline) || '#201812';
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

  const ANKYLOSAURUS_MODEL = {
    id: 'ankylosaurus',
    name: 'Ankylosaurus',
    version: '1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'heavy',
    limbCount: 4,
    touchRadius: 48,
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.46,

    // Điểm neo chuẩn hóa 4 hướng:
    // - spineAnchor / saddleAnchor: đặt yên chính giữa mai giáp đá (hướng up không đội lên cổ/đầu)
    // - headAnchor / mouthAnchor / muzzleAnchor: khớp đầu 4 sừng & mỏ sừng
    headAnchor: {
      down:  toAnchor(45, 35),
      up:    toAnchor(45, 18),
      left:  toAnchor(15, 36),
      right: toAnchor(75, 36)
    },
    spineAnchor: {
      down:  toAnchor(45, 25),
      up:    toAnchor(45, 28),
      left:  toAnchor(40, 23),
      right: toAnchor(50, 23)
    },
    saddleAnchor: {
      down:  toAnchor(45, 25),
      up:    toAnchor(45, 28),
      left:  toAnchor(40, 23),
      right: toAnchor(50, 23)
    },
    mouthAnchor: {
      down:  toAnchor(45, 41),
      up:    toAnchor(45, 14),
      left:  toAnchor(7, 37),
      right: toAnchor(83, 37)
    },
    muzzleAnchor: {
      down:  toAnchor(45, 43),
      up:    toAnchor(45, 12),
      left:  toAnchor(5, 37),
      right: toAnchor(85, 37)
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
        tail0: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : (isBlink ? 0.8 : 0), dy: isWalkA ? 0.8 : isWalkB ? -0.8 : 0 },
        tail1: { dx: isWalkA ? -1.8 : isWalkB ? 1.8 : (isBlink ? 1.0 : 0), dy: isWalkA ? 1.0 : isWalkB ? -1.0 : (isBlink ? -1 : 0) },
        legFR: { x: -stride * 0.7, y: isWalkB ? -2 : 0 },
        legFF: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNR: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNF: { x: -stride * 0.7, y: isWalkB ? -2 : 0 }
      };
      renderAnkylosaurusPose(ctx, dir, pose, pal);
    },

    /**
     * Render sống động 120-240FPS+ với mai giáp pháo đài 2.5D, 4 chân trụ nặng & đòn quật chùy đuôi Cleave 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, _Shading, _OrganicMotion, fAlpha) {
      const org = (tf && tf.organic) || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const neckSegs = org.neckSegments || [];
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
        glanceY: (org.glance && org.glance.pitch) || 0,
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      if (!LIVE_CELL_CTX) {
        renderAnkylosaurusPose(ctx, (tf && tf.dir) || 'down', pose, pal);
        return;
      }

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderAnkylosaurusPose(LIVE_CELL_CTX, (tf && tf.dir) || 'down', pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[ANKYLOSAURUS_MODEL.id] = ANKYLOSAURUS_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);