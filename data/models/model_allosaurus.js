/**
 * Đường dẫn lưu file: data/models/model_allosaurus.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #18 (Nhóm Gốc — Sư Tử Kỷ Jura Tier 3 Apex)
 * Loài: Allosaurus (id: 'allosaurus') — Hệ Cạn | SizeTier 3 | Tier Large | Carnivore | Săn Mồi Cắn Xé & Cào 3 Vuốt
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật trường mình 94x62 -> 128x84px đúng tầm vóc Allosaurus săn mồi Tier 3: cặp mào sừng mắt
 *   (lacrimal crest) vàng hổ phách (#ffb84d) vút ngược, hộp sọ thuôn dài sắc bén, cổ chữ S linh hoạt, tay trước
 *   3 vuốt sắc khỏe, 2 chân sau cơ bắp khớp ngón & đuôi dài thăng bằng; 0% khối hộp thô.
 * - Phối màu đỏ đô trầm (#8a3e33) + vằn hổ sẫm, hàng gai sống lưng & mào hổ phách độc nhất, đổ bóng 4 sắc độ
 *   thể tích (rimHighlight -> base -> midShadow -> deep), chân, tay & mào phía xa tối hơn 21% lệch pha 5px.
 * - Đòn Cắn Xé & Cào 3 Vuốt 3 pha (Anticipation thu cổ -> Strike lao tới há hàm nanh + vệt chém 3 vuốt -> Recoil),
 *   2 bàn chân 3 móng chạm sát đáy khung vẽ (y = 60 -> 0px hở đất ở cả 4 hướng), chuẩn hóa headAnchor /
 *   spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: đầu tròn, nụ mào hổ phách nhỏ xinh, mắt to 2 đốm sáng, má hồng),
 *   dị hình Đực/Cái (Đực mào mắt cao rực & gai lưng đậm sắc), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 94;
  const CELL_H = 62;
  const DISPLAY_W = 128;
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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 138, g: 62, b: 51 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 138, g: 62, b: 51 };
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
      rim: mixHex(baseHex, '#ffdcc4', 0.34),
      base: baseHex,
      mid: shadeHex(baseHex, 0.77),
      deep: shadeHex(baseHex, 0.50)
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
    const rawBase = (pal && pal.base) || '#8a3e33';
    const rawAccent = (pal && pal.accent) || '#ffb84d';
    const isBaby = !!(pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv'));
    const gender = (pal && (pal.gender || pal.sex)) || 'M';
    const isMale = gender === 'M' || gender === 'male';
    const elem = (pal && (pal.element || pal.elementalType || pal.elem)) || '';

    // Dị hình: Đực đỏ đô đậm sắc, Cái đỏ gạch dịu sáng hơn, Con non đỏ cam tươi mềm
    let hideBase = rawBase;
    if (isBaby) hideBase = mixHex(rawBase, '#e08568', 0.30);
    else if (!isMale) hideBase = mixHex(rawBase, '#b86858', 0.20);

    const hide = build4Tones(hideBase);
    const farHide = buildFar4Tones(hide);

    // Bụng cát kem sáng (countershading)
    const bellyBase = (pal && pal.belly) || mixHex(hideBase, '#f2ddc2', 0.56);
    const belly = build4Tones(bellyBase);

    // Vằn hổ lưng sẫm
    const stripeBase = mixHex(hide.deep, '#2b100e', 0.50);
    const stripe = build4Tones(stripeBase);

    // Mào mắt hổ phách & gai sống lưng (đổi theo nguyên tố nếu có)
    let crestBase = rawAccent;
    if (elem === 'fire') crestBase = '#ff6d00';
    else if (elem === 'ice') crestBase = '#54e8ff';
    else if (elem === 'lightning') crestBase = '#ffee58';
    else if (elem === 'poison') crestBase = '#9cff38';
    const crest = {
      rim: '#fff8d6',
      base: crestBase,
      mid: shadeHex(crestBase, 0.76),
      deep: shadeHex(crestBase, 0.50)
    };
    const farCrest = buildFar4Tones(crest);

    const claw = '#f2e8d4';
    const farClaw = shadeHex(claw, 0.79);

    return {
      isBaby,
      isMale,
      elem,
      hide,
      farHide,
      belly,
      stripe,
      crest,
      farCrest,
      claw,
      farClaw,
      mouthRed: '#9e2424',
      fang: '#ffffff',
      eyeIris: isMale ? '#ffcc33' : '#f0b840',
      eyeDark: '#160c0a',
      cheek: '#f58c82',
      outline: (pal && pal.outline) || '#1c0c0a'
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

  // Vẽ đoạn nối thon mượt (cổ chữ S / đuôi dài / chân cơ bắp / tay 3 vuốt) 4 sắc độ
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

  // Vẽ chân sau thú ăn thịt 2 chân (đùi cơ bắp -> gối -> ống chân ngược -> bàn chân 3 móng chạm groundY)
  function drawSideTheropodLeg(ctx, hipX, hipY, footX, groundY, tones, clawCol, isBaby) {
    const kneeX = Math.round(hipX - (isBaby ? 2 : 3));
    const kneeY = Math.round(hipY + (isBaby ? 7 : 10));
    const ankleX = Math.round(footX + (isBaby ? 3 : 4));
    const ankleY = Math.round(groundY - (isBaby ? 5 : 7));

    // Đùi cơ bắp to khỏe
    drawVolumetricOval(ctx, hipX, hipY + 2, isBaby ? 4.5 : 6.5, isBaby ? 5.5 : 7.5, tones, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    // Ống chân gập chữ Z săn mồi
    drawTaperedSegment(ctx, kneeX, kneeY, ankleX, ankleY, isBaby ? 2.6 : 3.4, isBaby ? 1.8 : 2.3, tones);
    drawTaperedSegment(ctx, ankleX, ankleY, footX, groundY - 2, isBaby ? 1.8 : 2.3, 1.2, tones);

    // Bàn chân 3 ngón & móng vuốt sắc chạm sát y = groundY
    const fx = Math.round(footX);
    const fy = Math.round(groundY);
    px(ctx, fx - 5, fy - 1, 7, 2, tones.mid);
    px(ctx, fx - 7, fy, 3, 1, clawCol);
    px(ctx, fx - 4, fy, 2, 1, clawCol);
    px(ctx, fx + 1, fy - 1, 2, 1, clawCol);
  }

  // Vẽ tay trước 3 vuốt khỏe khoắn (hướng trái)
  function drawSideForearm(ctx, shX, shY, slashAmt, tones, clawCol, isBaby) {
    const reachX = Math.round(slashAmt * -6);
    const reachY = Math.round(slashAmt * -2);
    const elbX = shX - 2 + Math.round(reachX * 0.4);
    const elbY = shY + (isBaby ? 4 : 6);
    const handX = clamp(shX - (isBaby ? 6 : 9) + reachX, 6, CELL_W - 6);
    const handY = clamp(elbY + 2 + reachY, 18, CELL_H - 6);

    drawTaperedSegment(ctx, shX, shY, elbX, elbY, isBaby ? 1.8 : 2.4, isBaby ? 1.4 : 1.9, tones);
    drawTaperedSegment(ctx, elbX, elbY, handX, handY, isBaby ? 1.4 : 1.9, isBaby ? 1.2 : 1.5, tones);
    // 3 móng vuốt sắc cong
    px(ctx, handX - 3, handY - 1, 3, 1, clawCol);
    px(ctx, handX - 3, handY + 1, 3, 1, clawCol);
    px(ctx, handX - 2, handY + 2, 2, 1, clawCol);
  }

  // Vẽ chân sau mặt trước/sau (down/up)
  function drawFrontBackLeg(ctx, cx, topY, groundY, tones, clawCol, showClaws, isBaby) {
    const midY = Math.round((topY + groundY) * 0.55);
    drawTaperedSegment(ctx, cx, topY, cx, midY, isBaby ? 3.5 : 4.8, isBaby ? 2.2 : 2.8, tones);
    drawTaperedSegment(ctx, cx, midY, cx, groundY - 2, isBaby ? 2.2 : 2.8, isBaby ? 1.8 : 2.2, tones);
    px(ctx, cx - 3, groundY - 1, 6, 2, tones.mid);
    if (showClaws) {
      px(ctx, cx - 3, groundY, 2, 1, clawCol);
      px(ctx, cx - 1, groundY, 2, 1, clawCol);
      px(ctx, cx + 2, groundY, 2, 1, clawCol);
    }
  }

  // Vẽ mắt săn mồi (Trưởng thành mắt hổ phách sắc lạnh / Con non to tròn 2 đốm sáng + má hồng)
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
      px(ctx, ix - 1, iy - 1, 3, 2, P.eyeIris);
      px(ctx, ix, iy - 1, 1, 2, P.eyeDark);
      px(ctx, ix + 1, iy - 1, 1, 1, '#ffffff');
    }
  }

  // =========================================================================
  // GÓC NGANG (LEFT — xoay gương sang RIGHT ở ngoài)
  // Mặt & hàm nanh hướng TRÁI, đuôi dài thăng bằng hướng PHẢI. Ground = y = 60
  // =========================================================================
  function drawSideView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 60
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

    const bodyShiftX = Math.round(ant * 2.5 - stk * 4.5 + rec * 1.2);
    const torsoCX = 47 + bodyShiftX;
    const torsoCY = (isBaby ? 39 : 33) + breathY;
    const torsoRX = isBaby ? 11 : 15;
    const torsoRY = isBaby ? 7 : 9;

    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    // 1. CHÂN PHÍA XA & TAY PHÍA XA (tối hơn 21%, lệch pha 5px)
    drawSideTheropodLeg(
      ctx,
      torsoCX + 5, torsoCY + 4,
      clamp(torsoCX + 6 + Math.round(legFar.x), 24, CELL_W - 14),
      clamp(GROUND_Y - 1 + Math.round(legFar.y), 52, GROUND_Y - 1),
      P.farHide, P.farClaw, isBaby
    );
    drawSideForearm(ctx, torsoCX - torsoRX + 4, torsoCY + 3, stk * 0.6, P.farHide, P.farClaw, isBaby);

    // 2. ĐUÔI DÀI THĂNG BẰNG 2 ĐỐT LỆCH PHA (hướng phải, thon thanh thoát)
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const tBaseX = torsoCX + torsoRX - 2;
    const tBaseY = torsoCY - 1;
    const tMidX = clamp(tBaseX + (isBaby ? 10 : 15) + Math.round(t0.dx), 56, CELL_W - 12);
    const tMidY = clamp(tBaseY - 1 + Math.round(t0.dy), 16, 44);
    const tTipX = clamp(tMidX + (isBaby ? 8 : 13) + Math.round(t1.dx), 64, CELL_W - 2);
    const tTipY = clamp(tMidY + 1 + Math.round(t1.dy), 16, 46);

    drawTaperedSegment(ctx, tBaseX, tBaseY, tMidX, tMidY, isBaby ? 4.2 : 5.6, isBaby ? 2.4 : 3.2, P.hide);
    drawTaperedSegment(ctx, tMidX, tMidY, tTipX, tTipY, isBaby ? 2.4 : 3.2, 1.0, P.hide);
    // Vằn đuôi & gai nhỏ sống đuôi
    px(ctx, tBaseX + 5, tBaseY - 5, 2, 4, P.stripe.base);
    px(ctx, tMidX - 2, tMidY - 4, 2, 3, P.stripe.base);
    px(ctx, tBaseX + 4, tBaseY - 6, 2, 1, P.crest.base);
    px(ctx, tMidX - 2, tMidY - 5, 2, 1, P.crest.base);

    // 3. THÂN SĂN MỒI THON KHỎE + COUNTERSHADING BỤNG + VẰN HỔ & HÀNG GAI LƯNG
    drawVolumetricOval(ctx, torsoCX, torsoCY, torsoRX, torsoRY, P.hide, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.86 });
    drawVolumetricOval(ctx, torsoCX - 1, torsoCY + (isBaby ? 4 : 5), torsoRX - 3, isBaby ? 2.5 : 3.5, P.belly, { rimFrac: 0.3, midFrac: 0.72, deepFrac: 0.9 });

    // Vằn hổ lưng sẫm & hàng gai sống lưng màu hổ phách
    const stripes = isBaby ? [-5, 1, 7] : [-8, -2, 4, 10];
    for (let i = 0; i < stripes.length; i++) {
      const sx = torsoCX + stripes[i];
      const sy = torsoCY - torsoRY + 2;
      px(ctx, sx, sy, 2, isBaby ? 4 : 6, P.stripe.base);
      px(ctx, sx, sy - (isMale && !isBaby ? 3 : 2), 2, isMale && !isBaby ? 3 : 2, P.crest.base);
      if (isMale && !isBaby) px(ctx, sx, sy - 3, 1, 1, P.crest.rim);
    }

    // 4. CỔ CHỮ S CƠ BẮP, HỘP SỌ THUÔN SẮC, MÀO MẮT HỔ PHÁCH 2.5D & HÀM NANH
    const neckX = torsoCX - torsoRX + 2 + Math.round((pose.neck0 && pose.neck0.dx) || 0);
    const neckY = torsoCY - 3 + Math.round((pose.neck0 && pose.neck0.dy) || 0);
    const headX = clamp(neckX - (isBaby ? 7 : 10) + Math.round(ant * 2.5 - stk * 4.5), 16, 40);
    const headY = clamp(neckY - (isBaby ? 6 : 9) + Math.round(stk * 3.5), 11, 36);

    drawTaperedSegment(ctx, neckX + 3, neckY + 3, headX + 4, headY + 2, isBaby ? 3.8 : 5.2, isBaby ? 3.0 : 4.0, P.hide);
    // Gai cổ
    px(ctx, Math.round((neckX + headX) * 0.5) + 3, Math.round((neckY + headY) * 0.5) - 3, 2, 2, P.crest.base);

    // Mào mắt (lacrimal crest) phía xa — tối hơn 21% lệch pha +2px/-1px
    if (!isBaby) {
      px(ctx, headX - 2, headY - (isMale ? 9 : 7), 3, isMale ? 4 : 3, P.farCrest.base);
      px(ctx, headX - 1, headY - (isMale ? 10 : 8), 2, 1, P.farCrest.rim);
    }

    // Hộp sọ thuôn dài sắc bén đặc trưng Allosaurus
    drawVolumetricOval(ctx, headX, headY, isBaby ? 6 : 8, isBaby ? 4.5 : 5.2, P.hide, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    // Mõm trên dài
    const snoutX = clamp(headX - (isBaby ? 7 : 10), 4, 30);
    const snoutY = headY;
    drawVolumetricOval(ctx, snoutX + 2, snoutY, isBaby ? 4 : 5.5, isBaby ? 2.8 : 3.2, P.hide, { rimFrac: 0.24, midFrac: 0.68, deepFrac: 0.88 });
    // Lỗ mũi
    px(ctx, snoutX - 1, snoutY - 1, 2, 1, P.hide.deep);

    // Hàm dưới & răng nanh sắc (há rộng rợn người khi tấn công Strike!)
    const jawDrop = (pose.isAtk && (stk > 0.2 || ant > 0.3)) ? (isBaby ? 3 : 5) : 0;
    if (jawDrop > 0) {
      px(ctx, snoutX, snoutY + 2, isBaby ? 7 : 10, jawDrop, P.mouthRed);
      // Hàng răng nanh trên
      px(ctx, snoutX + 1, snoutY + 2, 1, 2, P.fang);
      px(ctx, snoutX + 4, snoutY + 2, 1, 2, P.fang);
      px(ctx, snoutX + 7, snoutY + 2, 1, 2, P.fang);
      // Hàm dưới mở góc
      drawTaperedSegment(ctx, headX, headY + 4, snoutX + 1, snoutY + 3 + jawDrop, 2.0, 1.2, P.hide);
    } else {
      px(ctx, snoutX, snoutY + 2, isBaby ? 7 : 10, 2, P.hide.mid);
      px(ctx, snoutX + 2, snoutY + 2, 1, 1, P.fang);
      px(ctx, snoutX + 5, snoutY + 2, 1, 1, P.fang);
    }

    // Mắt biểu cảm
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    const gy = Math.round((pose.glanceY || 0) * 0.4);
    drawEye(ctx, headX - 2 + gx, headY - 1 + gy, P, pose);

    // Mào mắt hổ phách phía gần (biểu tượng sáng rực của Allosaurus!)
    if (isBaby) {
      px(ctx, headX - 3, headY - 5, 2, 2, P.crest.base);
      px(ctx, headX - 3, headY - 5, 1, 1, P.crest.rim);
    } else {
      const cH = isMale ? 5 : 3;
      drawTaperedSegment(ctx, headX - 4, headY - 4, headX - 1, headY - 4 - cH, 1.8, 0.8, P.crest);
      px(ctx, headX - 1, headY - 4 - cH, 2, 1, P.crest.rim);
    }

    // 5. CHÂN SAU PHÍA GẦN & TAY TRƯỚC 3 VUỐT PHÍA GẦN (chạm sát y = 60 -> footGap = 0)
    drawSideTheropodLeg(
      ctx,
      torsoCX, torsoCY + 5,
      clamp(torsoCX + 1 + Math.round(legNear.x), 20, CELL_W - 18),
      clamp(GROUND_Y + Math.round(legNear.y), 53, GROUND_Y),
      P.hide, P.claw, isBaby
    );
    drawSideForearm(ctx, torsoCX - torsoRX + 8, torsoCY + 4, stk, P.hide, P.claw, isBaby);

    // Vệt chém 3 vuốt & cắn xé khi Strike (0% shadowBlur)
    if (pose.isAtk && stk > 0.25) {
      const sx = clamp(snoutX - 3, 1, 20);
      const sy = clamp(snoutY + 2, 4, GROUND_Y - 10);
      px(ctx, sx, sy - 2, 3, 1, P.crest.rim);
      px(ctx, sx - 1, sy, 4, 1, '#ffffff');
      px(ctx, sx, sy + 2, 3, 1, P.crest.base);
    }
  }

  // Tư thế KO / Xác thú nằm nghiêng chạm sát đáy y = 60
  function drawSideKO(ctx, P, GROUND_Y) {
    const cx = 46;
    const cy = GROUND_Y - 7;
    drawVolumetricOval(ctx, cx, cy, 16, 7, P.hide, { rimFrac: 0.24, midFrac: 0.65, deepFrac: 0.88 });
    drawTaperedSegment(ctx, cx + 14, GROUND_Y - 5, cx + 34, GROUND_Y - 3, 4.0, 1.2, P.hide);
    px(ctx, cx - 5, GROUND_Y - 2, 10, 3, P.hide.mid);
    // Cổ & đầu gục sát đất
    drawTaperedSegment(ctx, cx - 13, cy, cx - 25, GROUND_Y - 5, 4.0, 3.0, P.hide);
    drawVolumetricOval(ctx, cx - 28, GROUND_Y - 5, 7, 4, P.hide, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    px(ctx, cx - 28, GROUND_Y - 10, 3, 2, P.crest.base);
    drawEye(ctx, cx - 29, GROUND_Y - 6, P, { isKO: true });
  }

  // =========================================================================
  // GÓC TRƯỚC (DOWN): Cặp mào hổ phách sắc cạnh, hàm nanh & 2 tay 3 vuốt đè phía trước yên
  // =========================================================================
  function drawDownView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 60
    const cx = Math.round(CELL_W * 0.5); // 47
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    // 1. THÂN SĂN MỒI & BỤNG KEM
    const torsoCY = (isBaby ? 38 : 34) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY, isBaby ? 10 : 13, isBaby ? 9 : 11, P.hide, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx, torsoCY + 4, isBaby ? 6 : 8, isBaby ? 5 : 6, P.belly, { rimFrac: 0.28, midFrac: 0.72, deepFrac: 0.9 });

    // 2. HAI CHÂN SAU CƠ BẮP (chạm sát y = 60 -> footGap = 0)
    const legSpan = isBaby ? 7 : 9;
    drawFrontBackLeg(ctx, cx - legSpan, 40 + breathY, clamp(GROUND_Y + Math.round(legFar.y), 53, GROUND_Y), P.hide, P.claw, true, isBaby);
    drawFrontBackLeg(ctx, cx + legSpan, 40 + breathY, clamp(GROUND_Y + Math.round(legNear.y), 53, GROUND_Y), P.hide, P.claw, true, isBaby);

    // 2 tay trước 3 vuốt hai bên ngực (vung lên cào khi Strike!)
    const armY = torsoCY + 2 - Math.round(stk * 4);
    drawTaperedSegment(ctx, cx - 9, torsoCY, cx - 14, armY + 5, 2.0, 1.4, P.hide);
    drawTaperedSegment(ctx, cx + 9, torsoCY, cx + 14, armY + 5, 2.0, 1.4, P.hide);
    px(ctx, cx - 15, armY + 5, 3, 2, P.claw);
    px(ctx, cx + 13, armY + 5, 3, 2, P.claw);

    // 3. CỔ, ĐẦU SẮC BÉN, CẶP MÀO MẮT HỔ PHÁCH & HÀM NANH (đè mũi yên)
    const headCY = clamp((isBaby ? 28 : 23) + breathY + Math.round(stk * 4), 13, 36);
    drawTaperedSegment(ctx, cx, torsoCY - 4, cx, headCY + 3, isBaby ? 4.2 : 5.2, isBaby ? 3.4 : 4.2, P.hide);

    // Cặp mào mắt hổ phách đối xứng dựng chéo
    const cH = isBaby ? 3 : (isMale ? 7 : 5);
    drawTaperedSegment(ctx, cx - 5, headCY - 3, cx - (isMale ? 9 : 7), clamp(headCY - 3 - cH, 4, 24), 1.8, 0.8, P.crest);
    drawTaperedSegment(ctx, cx + 5, headCY - 3, cx + (isMale ? 9 : 7), clamp(headCY - 3 - cH, 4, 24), 1.8, 0.8, P.crest);

    // Khuôn mặt & mõm dài
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 6.5 : 8, isBaby ? 6 : 7, P.hide, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx, headCY + 5, isBaby ? 4 : 5, 3.5, P.hide, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });

    if (pose.isAtk && stk > 0.2) {
      px(ctx, cx - 4, headCY + 6, 8, 5, P.mouthRed);
      px(ctx, cx - 3, headCY + 6, 1, 2, P.fang);
      px(ctx, cx, headCY + 6, 1, 2, P.fang);
      px(ctx, cx + 2, headCY + 6, 1, 2, P.fang);
    } else {
      px(ctx, cx - 3, headCY + 7, 6, 1, P.hide.deep);
    }

    const gx = Math.round((pose.glanceX || 0) * 0.4);
    drawEye(ctx, cx - 4 + gx, headCY - 1, P, pose);
    drawEye(ctx, cx + 4 + gx, headCY - 1, P, pose);
  }

  // =========================================================================
  // GÓC SAU (UP): Đuôi dài có gai sống lưng ở tiền cảnh, yên đặt giữa lưng, cặp mào nhô trước
  // =========================================================================
  function drawUpView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 60
    const cx = Math.round(CELL_W * 0.5); // 47
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    // 1. CẶP MÀO HỔ PHÁCH & ĐẦU PHÍA TRƯỚC (xa người xem -> vẽ trước)
    const headCY = clamp((isBaby ? 22 : 17) + breathY - Math.round(stk * 2), 9, 28);
    const cH = isBaby ? 3 : (isMale ? 7 : 5);
    drawTaperedSegment(ctx, cx - 5, headCY - 2, cx - (isMale ? 9 : 7), clamp(headCY - 2 - cH, 3, 20), 1.6, 0.8, P.farCrest);
    drawTaperedSegment(ctx, cx + 5, headCY - 2, cx + (isMale ? 9 : 7), clamp(headCY - 2 - cH, 3, 20), 1.6, 0.8, P.farCrest);
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 6 : 7.5, isBaby ? 5 : 6, P.farHide, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });
    drawTaperedSegment(ctx, cx, headCY + 3, cx, 32 + breathY, isBaby ? 3.5 : 4.5, isBaby ? 4.5 : 5.5, P.farHide);

    // 2. THÂN LƯNG VẰN HỔ & HÀNG GAI SỐNG LƯNG (yên đặt giữa lưng, không đội lên cổ/đầu)
    const torsoCY = (isBaby ? 36 : 33) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY, isBaby ? 10 : 13, isBaby ? 9 : 11, P.hide, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.88 });
    px(ctx, cx - 7, torsoCY - 4, 14, 2, P.stripe.base);
    px(ctx, cx - 8, torsoCY + 1, 16, 2, P.stripe.base);
    // Hàng gai hổ phách dọc sống lưng
    px(ctx, cx - 1, torsoCY - 7, 2, 2, P.crest.base);
    px(ctx, cx - 1, torsoCY - 2, 2, 2, P.crest.base);
    px(ctx, cx - 1, torsoCY + 3, 2, 2, P.crest.base);

    // 3. HAI CHÂN SAU CƠ BẮP (chạm sát y = 60 -> footGap = 0)
    const legSpan = isBaby ? 7 : 9;
    drawFrontBackLeg(ctx, cx - legSpan, 40 + breathY, clamp(GROUND_Y + Math.round(legFar.y), 53, GROUND_Y), P.hide, P.claw, false, isBaby);
    drawFrontBackLeg(ctx, cx + legSpan, 40 + breathY, clamp(GROUND_Y + Math.round(legNear.y), 53, GROUND_Y), P.hide, P.claw, false, isBaby);

    // 4. ĐUÔI DÀI THON VẪY LỆCH PHA Ở TIỀN CẢNH
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const tMidX = cx + Math.round(t0.dx * 1.4);
    const tMidY = clamp(torsoCY + 13, 42, GROUND_Y - 8);
    const tTipX = clamp(tMidX + Math.round(t1.dx * 1.6), 24, CELL_W - 24);
    const tTipY = clamp(tMidY + (isBaby ? 7 : 10), 48, GROUND_Y - 2);

    drawTaperedSegment(ctx, cx, torsoCY + 6, tMidX, tMidY, isBaby ? 3.5 : 4.4, isBaby ? 2.0 : 2.6, P.hide);
    drawTaperedSegment(ctx, tMidX, tMidY, tTipX, tTipY, isBaby ? 2.0 : 2.6, 1.0, P.hide);
    px(ctx, tMidX - 1, tMidY - 2, 2, 2, P.crest.base);
  }

  // =========================================================================
  // BỘ ĐIỀU PHỐI 4 HƯỚNG
  // =========================================================================
  function renderAllosaurusPose(ctx, dir, pose, pal) {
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

    const outlineCol = (pal && pal.outline) || '#1c0c0a';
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

  const ALLOSAURUS_MODEL = {
    id: 'allosaurus',
    name: 'Allosaurus',
    version: '1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'heavy',
    limbCount: 2,
    touchRadius: 50,
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.44,

    // Điểm neo chuẩn hóa 4 hướng:
    // - spineAnchor / saddleAnchor: đặt yên giữa lưng (hướng up không đội lên cổ/đầu)
    // - headAnchor / mouthAnchor / muzzleAnchor: khớp hộp sọ, hàm nanh & chóp mõm
    headAnchor: {
      down:  toAnchor(47, 23),
      up:    toAnchor(47, 17),
      left:  toAnchor(24, 21),
      right: toAnchor(70, 21)
    },
    spineAnchor: {
      down:  toAnchor(47, 30),
      up:    toAnchor(47, 32),
      left:  toAnchor(47, 26),
      right: toAnchor(47, 26)
    },
    saddleAnchor: {
      down:  toAnchor(47, 30),
      up:    toAnchor(47, 32),
      left:  toAnchor(47, 26),
      right: toAnchor(47, 26)
    },
    mouthAnchor: {
      down:  toAnchor(47, 30),
      up:    toAnchor(47, 12),
      left:  toAnchor(12, 23),
      right: toAnchor(82, 23)
    },
    muzzleAnchor: {
      down:  toAnchor(47, 32),
      up:    toAnchor(47, 10),
      left:  toAnchor(9, 22),
      right: toAnchor(85, 22)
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
        neck0: { dx: 0, dy: 0 },
        tail0: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : (isBlink ? 0.8 : 0), dy: isWalkA ? -0.8 : isWalkB ? 0.8 : 0 },
        tail1: { dx: isWalkA ? -1.8 : isWalkB ? 1.8 : (isBlink ? 1.0 : 0), dy: isWalkA ? -1.0 : isWalkB ? 1.0 : 0 },
        legFar:  { x: -stride * 0.8, y: isWalkB ? -2.5 : 0 },
        legNear: { x: stride * 0.8,  y: isWalkA ? -2.5 : 0 }
      };
      renderAllosaurusPose(ctx, dir, pose, pal);
    },

    /**
     * Render sống động 120-240FPS+ với dáng chạy 2 chân săn mồi, mào mắt hổ phách & đòn cắn xé + cào vuốt 3 pha (0% shadowBlur)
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
        legFar:  limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 }
      };

      if (!LIVE_CELL_CTX) {
        renderAllosaurusPose(ctx, (tf && tf.dir) || 'down', pose, pal);
        return;
      }

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderAllosaurusPose(LIVE_CELL_CTX, (tf && tf.dir) || 'down', pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[ALLOSAURUS_MODEL.id] = ALLOSAURUS_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);