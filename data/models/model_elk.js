/**
 * Đường dẫn lưu file: data/models/model_elk.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #12 (Nhóm Gốc — Thần Lộc Thảo Nguyên & Rừng Sâu)
 * Loài: Hươu Sừng Tấm (id: 'elk') — Hệ Cạn | SizeTier 2 | Tier Medium | Passive | Cưỡi Phi Nhanh (spd 152)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật đứng 80x66 -> 88x72px đúng tầm vóc Hươu Sừng Tấm thanh thoát cao ráo: 4 chân mảnh khớp guốc
 *   sắc nét, cổ cao kiêu hãnh, mông sáng kem kèm đuôi ngắn xù & cặp gạc sừng tấm bản rộng phân nhánh; 0% khối hộp.
 * - Phối màu nâu đỏ hạt dẻ (#a87449) + mảng mông kem (#f5e4c6) + bờm cổ nâu sẫm (con Đực) độc nhất, đổ bóng
 *   4 sắc độ thể tích (rimHighlight -> base -> midShadow -> deep), chân & nhánh gạc phía xa tối hơn 21% lệch pha 5px.
 * - Đòn Húc Quét Gạc 3 pha (Anticipation -> Strike -> Recoil) cúi gạc chĩa thẳng kèm tia sáng đầu gạc, 4 guốc
 *   chạm sát đáy khung vẽ (y = 64 -> 0px hở đất ở cả 4 hướng), chuẩn hóa headAnchor / spineAnchor / saddleAnchor /
 *   mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: hươu sao nhí có đốm lưng trắng kem, không gạc, mắt to 2 đốm sáng,
 *   má hồng), dị hình Đực/Cái rõ nét (Đực gạc sừng tấm khổng lồ + bờm cổ dày; Cái thanh tú không gạc, tai dựng),
 *   nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 80;
  const CELL_H = 66;
  const DISPLAY_W = 88;
  const DISPLAY_H = 72;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 168, g: 116, b: 73 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 168, g: 116, b: 73 };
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
    const rawBase = (pal && pal.base) || '#a87449';
    const rawAccent = (pal && pal.accent) || '#f5e4c6';
    const isBaby = !!(pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv'));
    const gender = (pal && (pal.gender || pal.sex)) || 'M';
    const isMale = gender === 'M' || gender === 'male';
    const elem = (pal && (pal.element || pal.elementalType || pal.elem)) || '';

    // Dị hình: Đực nâu đỏ sẫm oai vệ, Cái nâu mật sáng thanh tú, Con non vàng hươu sao có đốm kem
    let furBase = rawBase;
    if (isBaby) furBase = mixHex(rawBase, '#e8b680', 0.34);
    else if (!isMale) furBase = mixHex(rawBase, '#d4a174', 0.22);

    const fur = build4Tones(furBase);
    const farFur = buildFar4Tones(fur);

    // Bờm cổ dày sẫm màu ở con Đực
    const maneBase = isMale ? mixHex(fur.deep, '#3d2214', 0.52) : mixHex(fur.mid, '#5c3822', 0.28);
    const mane = build4Tones(maneBase);

    // Mảng mông sáng, bụng & đuôi kem
    const creamBase = (pal && pal.belly) || rawAccent;
    const cream = build4Tones(creamBase);

    // Gạc sừng tấm ngà voi (đổi sắc nhẹ theo nguyên tố nếu có)
    let antlerBase = rawAccent;
    if (elem === 'fire') antlerBase = '#ffab66';
    else if (elem === 'ice') antlerBase = '#c8f4ff';
    else if (elem === 'lightning') antlerBase = '#fff08a';
    else if (elem === 'poison') antlerBase = '#c8ff8c';

    const antler = {
      rim: '#ffffff',
      base: antlerBase,
      mid: mixHex(antlerBase, '#b89668', 0.48),
      deep: mixHex(antlerBase, '#6b4e2e', 0.65)
    };
    const farAntler = buildFar4Tones(antler);

    // Guốc đen bóng & mũi đen
    const hoof = '#261b16';
    const farHoof = '#1b120e';

    let sparkCol = '#fff8df';
    if (elem === 'fire') sparkCol = '#ff6d00';
    else if (elem === 'ice') sparkCol = '#66e6ff';
    else if (elem === 'lightning') sparkCol = '#ffee58';
    else if (elem === 'poison') sparkCol = '#9cff38';

    return {
      isBaby,
      isMale,
      elem,
      fur,
      farFur,
      mane,
      cream,
      antler,
      farAntler,
      hoof,
      farHoof,
      sparkCol,
      earPink: '#e6a69c',
      eyeDark: '#1b110c',
      eyeIris: '#7a4b24',
      cheek: '#f08a82',
      outline: (pal && pal.outline) || '#24150d'
    };
  }

  // Vẽ hình bầu dục thể tích 4 sắc độ bước pixel hữu cơ (0% khối hộp thô)
  function drawVolumetricOval(ctx, cx, cy, rx, ry, t, opts) {
    const irx = Math.max(1, Math.round(rx));
    const iry = Math.max(1, Math.round(ry));
    const icx = Math.round(cx);
    const icy = Math.round(cy);
    const rimFrac = (opts && opts.rimFrac !== undefined) ? opts.rimFrac : 0.24;
    const midFrac = (opts && opts.midFrac !== undefined) ? opts.midFrac : 0.66;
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

  // Vẽ đoạn nối thon mượt (cổ cao / chân mảnh / nhánh gạc) 4 sắc độ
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

  // Vẽ 1 chân hươu mảnh dài có khớp khuỷu/cổ chân & guốc đen chạm sát groundY
  function drawSideCervidLeg(ctx, hipX, hipY, footX, groundY, isHind, tones, hoofCol, isBaby) {
    const midY = Math.round((hipY + groundY) * 0.52);
    const kneeX = Math.round((hipX + footX) * 0.5) + (isHind ? 2 : -1);
    const rTop = isBaby ? (isHind ? 3.2 : 2.5) : (isHind ? 4.2 : 3.2);
    const rKnee = isBaby ? 1.5 : 1.9;
    const rAnkle = isBaby ? 1.1 : 1.3;

    // Đùi trên cơ bắp -> khớp gối -> ống chân mảnh
    drawTaperedSegment(ctx, hipX, hipY, kneeX, midY, rTop, rKnee, tones);
    drawTaperedSegment(ctx, kneeX, midY, footX, groundY - 2, rKnee, rAnkle, tones);

    // Guốc đen chẻ đôi chạm sát y = groundY
    const fx = Math.round(footX);
    const fy = Math.round(groundY);
    px(ctx, fx - 2, fy - 1, 3, 2, hoofCol);
    px(ctx, fx - 1, fy - 2, 2, 1, tones.deep);
  }

  // Vẽ chân mảnh mặt trước/sau (down/up)
  function drawFrontBackCervidLeg(ctx, cx, topY, groundY, tones, hoofCol, isBaby) {
    const midY = Math.round((topY + groundY) * 0.52);
    drawTaperedSegment(ctx, cx, topY, cx, midY, isBaby ? 2.4 : 3.1, isBaby ? 1.5 : 1.8, tones);
    drawTaperedSegment(ctx, cx, midY, cx, groundY - 2, isBaby ? 1.5 : 1.8, isBaby ? 1.1 : 1.3, tones);
    px(ctx, cx - 1, groundY - 1, 3, 2, hoofCol);
  }

  // Vẽ 1 bên gạc sừng tấm bản rộng (palmate antler) góc ngang (hướng trái)
  function drawSidePalmateAntler(ctx, baseX, baseY, tiltAmt, tones) {
    const dipY = Math.round(tiltAmt * 6);
    const pushX = Math.round(tiltAmt * -5);
    const palmX = clamp(baseX + 3 + pushX, 4, CELL_W - 6);
    const palmY = clamp(baseY - 10 + dipY, 4, 34);

    // Thân gạc chính vươn lên & bản rộng palmate
    drawTaperedSegment(ctx, baseX, baseY, palmX, palmY, 1.8, 2.2, tones);
    drawVolumetricOval(ctx, palmX + 1, palmY - 2, 4, 3, tones, { rimFrac: 0.3, midFrac: 0.7, deepFrac: 0.9 });

    // 4 nhánh mũi gạc sắc nhọn (nhánh trán chĩa tới trước + 3 nhánh vương miện vươn lên)
    drawTaperedSegment(ctx, baseX - 1, baseY - 3, clamp(baseX - 7 + pushX, 2, CELL_W - 2), clamp(baseY - 6 + dipY, 3, 36), 1.3, 0.7, tones);
    drawTaperedSegment(ctx, palmX - 2, palmY - 3, clamp(palmX - 5 + pushX, 2, CELL_W - 2), clamp(palmY - 9 + dipY, 2, 32), 1.3, 0.7, tones);
    drawTaperedSegment(ctx, palmX + 1, palmY - 4, clamp(palmX + 1 + pushX, 2, CELL_W - 2), clamp(palmY - 10 + dipY, 2, 30), 1.3, 0.7, tones);
    drawTaperedSegment(ctx, palmX + 4, palmY - 3, clamp(palmX + 7 + pushX, 2, CELL_W - 2), clamp(palmY - 8 + dipY, 2, 32), 1.2, 0.7, tones);
  }

  // Vẽ cặp gạc sừng tấm đối xứng (góc down/up)
  function drawSymmetricalAntlers(ctx, cx, baseY, tiltAmt, tones) {
    const dipY = Math.round(tiltAmt * 4);
    for (let side = -1; side <= 1; side += 2) {
      const pX = cx + side * 12;
      const pY = clamp(baseY - 9 + dipY, 5, 32);
      drawTaperedSegment(ctx, cx + side * 3, baseY, pX, pY, 1.7, 2.2, tones);
      drawVolumetricOval(ctx, pX + side * 2, pY - 1, 4, 3, tones, { rimFrac: 0.3, midFrac: 0.7, deepFrac: 0.9 });
      // 3 mũi gạc mỗi bên
      drawTaperedSegment(ctx, pX - side * 2, pY - 2, cx + side * 9, clamp(pY - 8, 2, 26), 1.2, 0.7, tones);
      drawTaperedSegment(ctx, pX + side * 2, pY - 3, cx + side * 16, clamp(pY - 8, 2, 26), 1.2, 0.7, tones);
      drawTaperedSegment(ctx, pX + side * 5, pY - 1, cx + side * 20, clamp(pY - 5, 3, 28), 1.2, 0.7, tones);
    }
  }

  // Vẽ mắt biểu cảm (Trưởng thành hiền minh sắc nét / Con non to tròn 2 đốm sáng + má hồng)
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
      px(ctx, ix, iy - 1, 2, 2, P.eyeDark);
      px(ctx, ix, iy - 1, 1, 1, '#ffffff');
    }
  }

  // =========================================================================
  // GÓC NGANG (LEFT — xoay gương sang RIGHT ở ngoài)
  // Mặt hướng TRÁI, mông kem & đuôi ngắn hướng PHẢI. Ground = y = 64
  // =========================================================================
  function drawSideView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 64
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

    const bodyShiftX = Math.round(ant * 2.0 - stk * 3.5 + rec * 1.0);
    const torsoCX = 45 + bodyShiftX;
    const torsoCY = (isBaby ? 45 : 40) + breathY;
    const torsoRX = isBaby ? 11 : 15;
    const torsoRY = isBaby ? 6 : 8;

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    // 1. CHÂN PHÍA XA (tối hơn 21%, lệch pha 5px)
    drawSideCervidLeg(
      ctx,
      torsoCX + (isBaby ? 7 : 11), torsoCY + 3,
      clamp(torsoCX + (isBaby ? 9 : 13) + Math.round(legFR.x), 20, CELL_W - 6),
      clamp(GROUND_Y - 1 + Math.round(legFR.y), 56, GROUND_Y - 1),
      true, P.farFur, P.farHoof, isBaby
    );
    drawSideCervidLeg(
      ctx,
      torsoCX - (isBaby ? 8 : 12), torsoCY + 3,
      clamp(torsoCX - (isBaby ? 9 : 13) + Math.round(legFF.x), 12, CELL_W - 16),
      clamp(GROUND_Y - 1 + Math.round(legFF.y), 56, GROUND_Y - 1),
      false, P.farFur, P.farHoof, isBaby
    );

    // 2. THÂN THON DÀI THANH THOÁT + MẢNG MÔNG KEM + ĐỐM HƯƠU SAO (BABY)
    drawVolumetricOval(ctx, torsoCX, torsoCY, torsoRX, torsoRY, P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.86 });
    // Ức ngực nhô thanh thoát phía trước
    drawVolumetricOval(ctx, torsoCX - (isBaby ? 6 : 9), torsoCY, isBaby ? 5 : 7, isBaby ? 5 : 7, isMale && !isBaby ? P.mane : P.fur, { rimFrac: 0.24, midFrac: 0.68, deepFrac: 0.88 });
    // Bụng kem sáng (countershading)
    drawVolumetricOval(ctx, torsoCX, torsoCY + (isBaby ? 4 : 5), isBaby ? 8 : 11, 2, P.cream, { rimFrac: 0.3, midFrac: 0.72, deepFrac: 0.9 });

    // Mảng mông sáng màu kem đặc trưng loài Hươu Sừng Tấm
    drawVolumetricOval(ctx, torsoCX + torsoRX - 2, torsoCY, isBaby ? 3 : 4, isBaby ? 4 : 5, P.cream, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });

    // Đuôi ngắn xù vẫy nhẹ (kem trắng + chóp nâu)
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const tailX = torsoCX + torsoRX + 2 + Math.round(t0.dx);
    const tailY = torsoCY - 2 + Math.round(t0.dy);
    drawTaperedSegment(ctx, torsoCX + torsoRX - 1, torsoCY - 1, tailX, tailY - 2, isBaby ? 2.2 : 2.6, 1.3, P.cream);
    px(ctx, tailX, tailY - 3, 2, 1, P.fur.mid);

    // Đốm hươu sao trắng kem cực dễ thương trên lưng khi là Con Non (isBaby)
    if (isBaby) {
      px(ctx, torsoCX - 4, torsoCY - 3, 2, 1, P.cream.rim);
      px(ctx, torsoCX + 1, torsoCY - 4, 2, 2, P.cream.rim);
      px(ctx, torsoCX + 6, torsoCY - 2, 2, 1, P.cream.rim);
      px(ctx, torsoCX - 1, torsoCY - 1, 2, 1, P.cream.base);
      px(ctx, torsoCX + 4, torsoCY, 2, 1, P.cream.base);
    }

    // 3. CỔ CAO 2 ĐỐT, BỜM CỔ ĐỰC & ĐẦU THANH TÚ
    const n0 = pose.neck0 || { dx: 0, dy: 0 };
    const n1 = pose.neck1 || { dx: 0, dy: 0 };
    const headTilt = clamp(stk * 0.9 - ant * 0.3, -0.4, 1.0);

    const neckBaseX = torsoCX - torsoRX + 3;
    const neckBaseY = torsoCY - 2;
    const neckMidX = neckBaseX - (isBaby ? 3 : 5) + Math.round(n0.dx) - Math.round(stk * 2);
    const neckMidY = neckBaseY - (isBaby ? 5 : 8) + Math.round(n0.dy) + Math.round(stk * 3);
    const headX = clamp(neckMidX - (isBaby ? 3 : 5) + Math.round(n1.dx) - Math.round(stk * 3), 14, 38);
    const headY = clamp(neckMidY - (isBaby ? 4 : 6) + Math.round(n1.dy) + Math.round(stk * 5), 14, 42);

    // Cổ nối 2 đốt + bờm cổ dày cho con Đực trưởng thành
    const neckTones = (isMale && !isBaby) ? P.mane : P.fur;
    drawTaperedSegment(ctx, neckBaseX, neckBaseY, neckMidX, neckMidY, isBaby ? 3.5 : (isMale ? 5.5 : 4.2), isBaby ? 2.8 : (isMale ? 4.4 : 3.4), neckTones);
    drawTaperedSegment(ctx, neckMidX, neckMidY, headX + 2, headY + 1, isBaby ? 2.8 : 3.8, isBaby ? 2.2 : 2.8, P.fur);
    // Viền bờm cổ xù phía trước họng con Đực
    if (isMale && !isBaby) {
      px(ctx, neckMidX - 4, neckMidY + 1, 3, 4, P.mane.deep);
      px(ctx, neckBaseX - 5, neckBaseY + 1, 3, 4, P.mane.mid);
    }

    // 4. GẠC SỪNG TẤM PHÍA XA (chỉ ở Con Đực trưởng thành — tối hơn 21%, lệch pha +5px)
    if (isMale && !isBaby) {
      drawSidePalmateAntler(ctx, headX + 5, headY - 3, headTilt, P.farAntler);
    }

    // Tai phía xa dựng lên
    px(ctx, headX + 4, headY - 6, 2, 4, P.farFur.base);

    // Hộp sọ & mõm dài thanh thoát
    drawVolumetricOval(ctx, headX, headY, isBaby ? 4.5 : 5.5, isBaby ? 3.8 : 4.2, P.fur, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });
    // Mõm thon hướng trái
    const snoutX = headX - (isBaby ? 5 : 7);
    const snoutY = headY + 1;
    drawVolumetricOval(ctx, snoutX, snoutY, isBaby ? 3 : 4, isBaby ? 2 : 2.5, P.fur, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });
    // Chóp mũi đen & cằm kem
    px(ctx, snoutX - (isBaby ? 3 : 4), snoutY, 2, 2, P.hoof);
    px(ctx, snoutX - 1, snoutY + 2, 4, 1, P.cream.base);

    // Tai phía gần dựng sắc nét (lót hồng mềm)
    px(ctx, headX + 2, headY - (isBaby ? 7 : 8), 3, isBaby ? 4 : 5, P.fur.base);
    px(ctx, headX + 3, headY - (isBaby ? 6 : 7), 1, 3, P.earPink);

    // Mắt biểu cảm
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    const gy = Math.round((pose.glanceY || 0) * 0.4);
    drawEye(ctx, headX - 2 + gx, headY - 1 + gy, P, pose);

    // 5. GẠC SỪNG TẤM PHÍA GẦN (Con Đực trưởng thành — sáng rực ngà voi)
    if (isMale && !isBaby) {
      drawSidePalmateAntler(ctx, headX, headY - 4, headTilt, P.antler);
      // Vệt sáng Cleave đầu gạc khi tấn công
      if (pose.isAtk && stk > 0.25) {
        const sx = clamp(headX - 10, 2, CELL_W - 4);
        const sy = clamp(headY - 8 + Math.round(headTilt * 6), 2, CELL_H - 4);
        px(ctx, sx, sy, 3, 1, '#ffffff');
        px(ctx, sx + 1, sy - 1, 1, 3, P.sparkCol);
      }
    }

    // 6. CHÂN PHÍA GẦN (vẽ đè thân, guốc chạm sát y = 64 -> footGap = 0)
    drawSideCervidLeg(
      ctx,
      torsoCX + (isBaby ? 3 : 6), torsoCY + 4,
      clamp(torsoCX + (isBaby ? 4 : 8) + Math.round(legNR.x), 18, CELL_W - 8),
      clamp(GROUND_Y + Math.round(legNR.y), 57, GROUND_Y),
      true, P.fur, P.hoof, isBaby
    );
    drawSideCervidLeg(
      ctx,
      torsoCX - (isBaby ? 4 : 7), torsoCY + 4,
      clamp(torsoCX - (isBaby ? 5 : 8) + Math.round(legNF.x), 10, CELL_W - 18),
      clamp(GROUND_Y + Math.round(legNF.y), 57, GROUND_Y),
      false, P.fur, P.hoof, isBaby
    );

    if (P.elem && !isBaby) {
      px(ctx, headX + 2, headY - 12, 2, 1, P.sparkCol);
    }
  }

  // Tư thế KO / Xác thú nằm gập chân sát đáy
  function drawSideKO(ctx, P, GROUND_Y) {
    const cx = 44;
    const cy = GROUND_Y - 7;
    drawVolumetricOval(ctx, cx, cy, 15, 6, P.fur, { rimFrac: 0.25, midFrac: 0.66, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx + 13, cy, 4, 4, P.cream, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
    // Chân gập sát đất
    px(ctx, cx - 10, GROUND_Y - 2, 8, 3, P.fur.mid);
    px(ctx, cx + 3, GROUND_Y - 2, 8, 3, P.fur.mid);
    px(ctx, cx - 11, GROUND_Y - 1, 2, 2, P.hoof);
    px(ctx, cx + 11, GROUND_Y - 1, 2, 2, P.hoof);
    // Cổ & đầu gục xuống đất
    drawTaperedSegment(ctx, cx - 12, cy, cx - 22, GROUND_Y - 5, 3.5, 2.5, P.fur);
    drawVolumetricOval(ctx, cx - 25, GROUND_Y - 5, 5, 3.5, P.fur, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    if (P.isMale && !P.isBaby) {
      drawTaperedSegment(ctx, cx - 24, GROUND_Y - 8, cx - 32, GROUND_Y - 14, 1.5, 0.8, P.antler);
    }
    drawEye(ctx, cx - 26, GROUND_Y - 6, P, { isKO: true });
  }

  // =========================================================================
  // GÓC TRƯỚC (DOWN): Cổ cao + đầu & gạc sừng tấm xòe rộng đè phía trước mũi yên
  // =========================================================================
  function drawDownView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 64
    const cx = Math.round(CELL_W * 0.5); // 40
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;
    const ant = pose.anticipation || 0;
    const headDrop = Math.round(stk * 5 - ant * 1.5);

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    // 1. CHÂN SAU (phía sau tối hơn 21%)
    const backSpan = isBaby ? 7 : 9;
    drawFrontBackCervidLeg(ctx, cx - backSpan, 44, clamp(GROUND_Y - 2 + Math.round(legFR.y), 56, GROUND_Y - 1), P.farFur, P.farHoof, isBaby);
    drawFrontBackCervidLeg(ctx, cx + backSpan, 44, clamp(GROUND_Y - 2 + Math.round(legNR.y), 56, GROUND_Y - 1), P.farFur, P.farHoof, isBaby);

    // 2. THÂN & ỨC NGỰC
    const torsoCY = (isBaby ? 43 : 39) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY, isBaby ? 8 : 10, isBaby ? 7 : 9, P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    // Bờm ngực sẫm (con Đực) hoặc ngực kem (con Cái/Con non)
    drawVolumetricOval(ctx, cx, torsoCY + 2, isBaby ? 5 : 7, isBaby ? 5 : 6, (isMale && !isBaby) ? P.mane : P.cream, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });

    // 3. CHÂN TRƯỚC MẢNH DÀI (chạm sát y = 64 -> footGap = 0)
    const frontSpan = isBaby ? 5 : 6;
    drawFrontBackCervidLeg(ctx, cx - frontSpan, 46 + breathY, clamp(GROUND_Y + Math.round(legFF.y), 57, GROUND_Y), P.fur, P.hoof, isBaby);
    drawFrontBackCervidLeg(ctx, cx + frontSpan, 46 + breathY, clamp(GROUND_Y + Math.round(legNF.y), 57, GROUND_Y), P.fur, P.hoof, isBaby);

    // 4. CỔ CAO, ĐẦU, TAI DỰNG & CẶP GẠC SỪNG TẤM ĐỐI XỨNG (đè phía trước yên)
    const headY = clamp((isBaby ? 31 : 25) + breathY + headDrop, 16, 40);
    drawTaperedSegment(ctx, cx, torsoCY - 3, cx, headY + 2, isBaby ? 3.5 : (isMale ? 5.2 : 4.0), isBaby ? 2.6 : 3.4, (isMale && !isBaby) ? P.mane : P.fur);

    // Cặp gạc sừng tấm xòe rộng (chỉ Con Đực trưởng thành)
    if (isMale && !isBaby) {
      drawSymmetricalAntlers(ctx, cx, headY - 4, stk, P.antler);
    }

    // Đôi tai dựng hai bên đầu
    const earW = isBaby ? 3 : 4;
    px(ctx, cx - (isBaby ? 7 : 8), headY - 5, earW, 3, P.fur.base);
    px(ctx, cx - (isBaby ? 6 : 7), headY - 4, 2, 1, P.earPink);
    px(ctx, cx + (isBaby ? 4 : 5), headY - 5, earW, 3, P.fur.base);
    px(ctx, cx + (isBaby ? 5 : 6), headY - 4, 2, 1, P.earPink);

    // Khuôn mặt thon & mõm kem + mũi đen
    drawVolumetricOval(ctx, cx, headY, isBaby ? 5 : 6, isBaby ? 5 : 6, P.fur, { rimFrac: 0.24, midFrac: 0.68, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx, headY + 4, isBaby ? 3 : 3.5, 2.5, P.cream, { rimFrac: 0.3, midFrac: 0.72, deepFrac: 0.9 });
    px(ctx, cx - 1, headY + 4, 3, 2, P.hoof);

    // 2 mắt 2 bên
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    drawEye(ctx, cx - 3 + gx, headY - 1, P, pose);
    drawEye(ctx, cx + 3 + gx, headY - 1, P, pose);
  }

  // =========================================================================
  // GÓC SAU (UP): Mảng mông kem & đuôi ngắn ở tiền cảnh, yên giữa lưng, gạc vươn trước
  // =========================================================================
  function drawUpView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 64
    const cx = Math.round(CELL_W * 0.5); // 40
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

    // 1. GẠC SỪNG TẤM, TAI & CỔ Ở PHÍA TRƯỚC (xa người xem -> vẽ trước)
    const headY = clamp((isBaby ? 29 : 23) + breathY - Math.round(stk * 2), 14, 34);
    if (isMale && !isBaby) {
      drawSymmetricalAntlers(ctx, cx, headY - 3, stk, P.farAntler);
    }
    // Tai dựng
    px(ctx, cx - (isBaby ? 7 : 8), headY - 4, 3, 3, P.farFur.base);
    px(ctx, cx + (isBaby ? 4 : 5), headY - 4, 3, 3, P.farFur.base);
    // Cổ & đầu nhìn từ sau
    drawVolumetricOval(ctx, cx, headY, isBaby ? 4.5 : 5.5, isBaby ? 4 : 5, P.farFur, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });
    drawTaperedSegment(ctx, cx, headY + 3, cx, 36 + breathY, isBaby ? 2.8 : 3.6, isBaby ? 3.5 : 4.6, (isMale && !isBaby) ? P.mane : P.farFur);

    // 2. CHÂN TRƯỚC (phía xa tối 21%)
    const frontSpan = isBaby ? 7 : 9;
    drawFrontBackCervidLeg(ctx, cx - frontSpan, 43, clamp(GROUND_Y - 2 + Math.round(legFF.y), 56, GROUND_Y - 1), P.farFur, P.farHoof, isBaby);
    drawFrontBackCervidLeg(ctx, cx + frontSpan, 43, clamp(GROUND_Y - 2 + Math.round(legNF.y), 56, GROUND_Y - 1), P.farFur, P.farHoof, isBaby);

    // 3. LƯNG & MÔNG SÁNG KEM (chỗ đặt yên phẳng vững ở giữa lưng)
    const torsoCY = (isBaby ? 42 : 39) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY, isBaby ? 8 : 10, isBaby ? 7 : 9, P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    // Đốm hươu sao trên lưng khi isBaby
    if (isBaby) {
      px(ctx, cx - 4, torsoCY - 4, 2, 1, P.cream.rim);
      px(ctx, cx + 2, torsoCY - 3, 2, 1, P.cream.rim);
      px(ctx, cx - 1, torsoCY - 6, 2, 1, P.cream.rim);
    }
    // Mảng mông kem rộng hình tim đặc trưng
    drawVolumetricOval(ctx, cx, torsoCY + 3, isBaby ? 5 : 7, isBaby ? 4 : 5, P.cream, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });

    // 4. CHÂN SAU MẢNH DÀI (tiền cảnh, chạm sát y = 64 -> footGap = 0)
    const backSpan = isBaby ? 5 : 6;
    drawFrontBackCervidLeg(ctx, cx - backSpan, 45 + breathY, clamp(GROUND_Y + Math.round(legFR.y), 57, GROUND_Y), P.fur, P.hoof, isBaby);
    drawFrontBackCervidLeg(ctx, cx + backSpan, 45 + breathY, clamp(GROUND_Y + Math.round(legNR.y), 57, GROUND_Y), P.fur, P.hoof, isBaby);

    // 5. ĐUÔI NGẮN XÙ VẪY Ở GIỮA MÔNG
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const tx = cx + Math.round(t0.dx * 1.2);
    const ty = torsoCY + 2 + Math.round(t0.dy);
    drawVolumetricOval(ctx, tx, ty, 2.5, 3, P.cream, { rimFrac: 0.3, midFrac: 0.7, deepFrac: 0.9 });
    px(ctx, tx - 1, ty + 2, 2, 1, P.fur.mid);
  }

  // =========================================================================
  // BỘ ĐIỀU PHỐI 4 HƯỚNG
  // =========================================================================
  function renderElkPose(ctx, dir, pose, pal) {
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

    const outlineCol = (pal && pal.outline) || '#24150d';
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

  const ELK_MODEL = {
    id: 'elk',
    name: 'Hươu Sừng Tấm',
    version: '1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'medium',
    limbCount: 4,
    touchRadius: 42,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn hóa 4 hướng:
    // - spineAnchor / saddleAnchor: đặt yên giữa lưng võng (hướng up không đội lên cổ/đầu)
    // - headAnchor / mouthAnchor / muzzleAnchor: khớp hộp sọ, mõm & gạc
    headAnchor: {
      down:  toAnchor(40, 25),
      up:    toAnchor(40, 23),
      left:  toAnchor(23, 24),
      right: toAnchor(57, 24)
    },
    spineAnchor: {
      down:  toAnchor(40, 35),
      up:    toAnchor(40, 38),
      left:  toAnchor(46, 33),
      right: toAnchor(34, 33)
    },
    saddleAnchor: {
      down:  toAnchor(40, 35),
      up:    toAnchor(40, 38),
      left:  toAnchor(46, 33),
      right: toAnchor(34, 33)
    },
    mouthAnchor: {
      down:  toAnchor(40, 30),
      up:    toAnchor(40, 19),
      left:  toAnchor(15, 25),
      right: toAnchor(65, 25)
    },
    muzzleAnchor: {
      down:  toAnchor(40, 31),
      up:    toAnchor(40, 17),
      left:  toAnchor(13, 25),
      right: toAnchor(67, 25)
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (tương thích ngược & hỗ trợ headOverlay/tailOverlay)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
      const stride = isWalkA ? 3.5 : isWalkB ? -3.5 : 0;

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
        tail0: { dx: isWalkA ? -0.8 : isWalkB ? 0.8 : 0, dy: isWalkA ? -1.2 : isBlink ? -0.6 : 0 },
        neck0: { dx: 0, dy: 0 },
        neck1: { dx: 0, dy: 0 },
        legFR: { x: -stride * 0.8, y: isWalkB ? -2.5 : 0 },
        legFF: { x: stride * 0.8,  y: isWalkA ? -2.5 : 0 },
        legNR: { x: stride,        y: isWalkA ? -2.5 : 0 },
        legNF: { x: -stride,       y: isWalkB ? -2.5 : 0 }
      };
      renderElkPose(ctx, dir, pose, pal);
    },

    /**
     * Render sống động 120-240FPS+ với 4 chân phi nước đại, gạc sừng tấm 2.5D & húc 3 pha (0% shadowBlur)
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
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        neck1: neckSegs[1] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      if (!LIVE_CELL_CTX) {
        renderElkPose(ctx, (tf && tf.dir) || 'down', pose, pal);
        return;
      }

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderElkPose(LIVE_CELL_CTX, (tf && tf.dir) || 'down', pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[ELK_MODEL.id] = ELK_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);