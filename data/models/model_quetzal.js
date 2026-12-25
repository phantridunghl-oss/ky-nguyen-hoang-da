/**
 * Đường dẫn lưu file: data/models/model_quetzal.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #35 (Hệ Bay — Pháo Đài Bầu Trời Quetzalcoatlus)
 * Loài: Quetzalcoatlus (id: 'quetzal') — Hệ Bay | SizeTier 3 | Tier Apex | Passive Sky Fortress | Mổ Giáo Titan
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 116x68 -> 158x92px đúng tầm vóc pháo đài bầu trời khổng lồ (scale 2.25, HP 860, Weight 920):
 *   sải cánh titan xanh trời thẫm (#3f739e) đổ bóng 4 sắc độ thể tích, viền dải vàng hoàng gia (#ffd366) &
 *   hoa văn mút cánh đỏ son Aztec (#e85d3f), chiếc cổ siêu dài vươn thẳng uy nghi, mỏ giáo khổng lồ đội mào
 *   vương miện vàng kim và lưng rộng phẳng đặt yên pháo đài; 0% khối hộp chữ nhật thô.
 * - Cánh xa & chân xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D; chóp cánh/chân chạm chuẩn đáy khung
 *   (maxY = 66 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Mổ Giáo Titan 3 pha (Anticipation thu cổ & dang cánh hãm gió -> Strike phóng cổ tung cú mổ mỏ giáo kèm
 *   vệt sáng -> Recoil), chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Quetzal Non dễ thương (isBaby: cổ & cánh ngắn xinh, mắt to 2 đốm sáng, má hồng, mào nhỏ),
 *   dị hình Đực/Cái (Đực mào vương miện viền đỏ son dựng cao; Cái mào thanh gọn lưng pháo đài vững chãi),
 *   nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO nằm bệt gập cánh titan.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 116;
  const CELL_H = 68;
  const DISPLAY_W = 158;
  const DISPLAY_H = 92;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 63, g: 115, b: 158 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 63, g: 115, b: 158 };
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
    const k = clamp(t, 0, 1);
    return rgbToHex(
      a.r + (b.r - a.r) * k,
      a.g + (b.g - a.g) * k,
      a.b + (b.b - a.b) * k
    );
  }

  function make4Tones(baseHex, rimMix, midFactor, deepFactor) {
    return {
      rim: mixHex(baseHex, '#e8f7ff', rimMix != null ? rimMix : 0.28),
      base: baseHex,
      mid: shadeHex(baseHex, midFactor != null ? midFactor : 0.78),
      deep: shadeHex(baseHex, deepFactor != null ? deepFactor : 0.55)
    };
  }

  function darken4Tones(tones, factor) {
    const f = factor != null ? factor : 0.79;
    return {
      rim: shadeHex(tones.rim, f),
      base: shadeHex(tones.base, f),
      mid: shadeHex(tones.mid, f),
      deep: shadeHex(tones.deep, f)
    };
  }

  function resolvePalette(pal) {
    const src = pal || {};
    const baseHex = src.body || src.primary || src.color || '#3f739e';
    const accentHex = src.accent || src.secondary || '#ffd366';
    const elemType = src.element || src.elementType || src.elem || src.elemId || null;

    let bodyBase = baseHex;
    let memBase = shadeHex(baseHex, 0.78);
    let bellyBase = src.belly || '#c8dceb';
    let goldBase = accentHex;
    let royalBase = '#e85d3f';
    let windGleam = '#ffffff';

    if (elemType === 'fire') {
      bodyBase = mixHex(baseHex, '#b5341c', 0.52);
      memBase = '#7a1f10';
      bellyBase = '#ffdcb0';
      goldBase = '#ffb847';
      royalBase = '#ff5926';
      windGleam = '#ffe6a3';
    } else if (elemType === 'ice') {
      bodyBase = mixHex(baseHex, '#58a8d8', 0.42);
      memBase = '#2f6a99';
      bellyBase = '#eefaff';
      goldBase = '#aef5ff';
      royalBase = '#4de2ff';
      windGleam = '#e0fdff';
    } else if (elemType === 'lightning' || elemType === 'electric') {
      bodyBase = mixHex(baseHex, '#4b4da8', 0.48);
      memBase = '#29296e';
      bellyBase = '#edf0ff';
      goldBase = '#fff26b';
      royalBase = '#9e7aff';
      windGleam = '#ffffc7';
    } else if (elemType === 'poison') {
      bodyBase = mixHex(baseHex, '#2d7d57', 0.48);
      memBase = '#194d35';
      bellyBase = '#dcf7dd';
      goldBase = '#b7f56b';
      royalBase = '#54d968';
      windGleam = '#e5ffbd';
    }

    const body = make4Tones(bodyBase, 0.28, 0.78, 0.55);
    const mem = make4Tones(memBase, 0.22, 0.76, 0.52);
    const belly = make4Tones(bellyBase, 0.32, 0.84, 0.66);
    const gold = make4Tones(goldBase, 0.40, 0.78, 0.56);
    const royal = make4Tones(royalBase, 0.32, 0.78, 0.56);

    return {
      body,
      bodyFar: darken4Tones(body, 0.79),
      mem,
      memFar: darken4Tones(mem, 0.79),
      belly,
      bellyFar: darken4Tones(belly, 0.79),
      gold,
      goldFar: darken4Tones(gold, 0.79),
      royal,
      royalFar: darken4Tones(royal, 0.79),
      windGleam,
      claw: '#241c1d',
      mouthIn: '#6e1c2a',
      eyeIris: '#ffae2b',
      eyeDark: '#12151f',
      cheek: '#ff8da1',
      outline: src.outline || '#0c1824',
      flash: src.flash || '#ffffff'
    };
  }

  function fillEllipse4(ctx, cx, cy, rx, ry, tones, opts) {
    const o = opts || {};
    const rxi = Math.max(1, Math.round(rx));
    const ryi = Math.max(1, Math.round(ry));
    const cxi = Math.round(cx);
    const cyi = Math.round(cy);

    for (let dy = -ryi; dy <= ryi; dy++) {
      const ny = dy / ryi;
      const span = Math.floor(rxi * Math.sqrt(Math.max(0, 1 - ny * ny)));
      if (span <= 0) continue;
      for (let dx = -span; dx <= span; dx++) {
        const nx = dx / rxi;
        const shade = o.lightTop ? (ny * 0.78 + Math.abs(nx) * 0.25) : (ny * 0.70 + nx * 0.35);
        let col = tones.base;
        if (shade < -0.44) col = tones.rim;
        else if (shade > 0.55) col = tones.deep;
        else if (shade > 0.22) col = tones.mid;
        px(ctx, cxi + dx, cyi + dy, 1, 1, col);
      }
    }
  }

  function fillEllipseFlat(ctx, cx, cy, rx, ry, col) {
    const rxi = Math.max(1, Math.round(rx));
    const ryi = Math.max(1, Math.round(ry));
    const cxi = Math.round(cx);
    const cyi = Math.round(cy);
    for (let dy = -ryi; dy <= ryi; dy++) {
      const ny = dy / ryi;
      const span = Math.floor(rxi * Math.sqrt(Math.max(0, 1 - ny * ny)));
      if (span > 0) px(ctx, cxi - span, cyi + dy, span * 2 + 1, 1, col);
    }
  }

  function drawOrganicLimb(ctx, x0, y0, x1, y1, w0, w1, tones) {
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      const r = Math.max(1.0, (w0 * (1 - t) + w1 * t) * 0.5);
      fillEllipse4(ctx, x, y, r, r, tones, { lightTop: true });
    }
  }

  // Vẽ cánh titan Quetzal có viền vàng hoàng gia & hoa văn mút đỏ son Aztec
  function drawTitanWing(ctx, sx, sy, wx, wy, tx, ty, rx, ry, bodyTones, memTones, goldTones, royalTones, clawCol) {
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      let lx, ly;
      if (t < 0.45) {
        const k = t / 0.45;
        lx = sx + (wx - sx) * k;
        ly = sy + (wy - sy) * k;
      } else {
        const k = (t - 0.45) / 0.55;
        lx = wx + (tx - wx) * k;
        ly = wy + (ty - wy) * k;
      }
      const mt = 1 - t;
      const midBackX = (rx + tx) * 0.5 + (wx - sx) * 0.12;
      const midBackY = (ry + ty) * 0.5 + 3;
      const bx = mt * mt * rx + 2 * mt * t * midBackX + t * t * tx;
      const by = mt * mt * ry + 2 * mt * t * midBackY + t * t * ty;

      const segs = 10;
      for (let j = 0; j <= segs; j++) {
        const s = j / segs;
        const mx = lx + (bx - lx) * s;
        const my = ly + (by - ly) * s;
        let col = memTones.base;
        if (t > 0.72 && s < 0.65) {
          col = s < 0.25 ? royalTones.rim : royalTones.base; // Hoa văn mút cánh đỏ son Aztec
        } else if (t > 0.55 && t <= 0.72 && s < 0.35) {
          col = goldTones.base; // Dải vàng hoàng gia
        } else if (s < 0.22) {
          col = memTones.rim;
        } else if (s > 0.78) {
          col = memTones.deep;
        } else if (s > 0.52) {
          col = memTones.mid;
        }
        px(ctx, mx - 1, my - 1, 2, 2, col);
      }
    }
    // Xương cánh titan vững chãi & viền vàng hoàng gia
    drawOrganicLimb(ctx, sx, sy, wx, wy, 4.6, 3.6, bodyTones);
    drawOrganicLimb(ctx, wx, wy, tx, ty, 3.4, 1.5, bodyTones);
    drawOrganicLimb(ctx, sx, sy - 1, wx, wy - 1, 2.0, 1.4, goldTones);
    px(ctx, wx - 1, wy - 2, 2, 2, clawCol);
  }

  // Vẽ đầu Quetzal với mỏ giáo khổng lồ & mào vương miện vàng kim viền đỏ son
  function drawQuetzalHeadSide(ctx, hx, hy, isBaby, isMale, isBlink, isAtk, strikeOpen, p) {
    // Hộp sọ thuôn khí động học
    fillEllipse4(ctx, hx, hy, isBaby ? 6 : 7, isBaby ? 4.5 : 4.5, p.body);
    // Chóp gáy nhỏ
    px(ctx, hx - 7, hy - 3, 4, 2, p.royal.base);

    // Mỏ giáo khổng lồ & mào vương miện trên sống mỏ
    const beakLen = isBaby ? 12 : 22;
    const jawDrop = strikeOpen ? (isBaby ? 3 : 5) : 0;
    const crestH = isBaby ? 2 : (isMale ? 6 : 3);

    for (let i = 0; i <= beakLen; i++) {
      const t = i / beakLen;
      const bx = hx + 4 + i;
      const topY = hy - 2 + t * 2.0;
      const h = Math.max(1, Math.round((1 - t * 0.85) * (isBaby ? 3.5 : 4.8)));
      px(ctx, bx, topY, 1, h, t > 0.72 ? p.gold.deep : p.gold.base);
      px(ctx, bx, topY, 1, 1, p.gold.rim);

      // Mào vương miện trên giữa sống mỏ (biểu tượng Quetzalcoatlus)
      if (t > 0.14 && t < 0.72) {
        const ct = Math.sin(((t - 0.14) / 0.58) * Math.PI);
        const ch = Math.max(1, Math.round(ct * crestH));
        px(ctx, bx, topY - ch, 1, ch, t > 0.42 ? p.royal.base : p.gold.base);
        px(ctx, bx, topY - ch, 1, 1, isMale ? p.royal.rim : p.gold.rim);
      }
    }
    if (strikeOpen) {
      px(ctx, hx + 4, hy + 1, beakLen - 5, jawDrop, p.mouthIn);
    }
    for (let i = 0; i <= beakLen - 3; i++) {
      const t = i / Math.max(1, beakLen - 3);
      const bx = hx + 4 + i;
      const jy = hy + 1.8 + jawDrop * (0.3 + 0.7 * t);
      px(ctx, bx, jy, 1, Math.max(1, Math.round((1 - t * 0.7) * 2)), p.gold.mid);
    }
    if (strikeOpen) {
      px(ctx, clamp(hx + 6 + beakLen, 1, CELL_W - 4), hy - 2, 2, 1, p.windGleam);
      px(ctx, clamp(hx + 7 + beakLen, 1, CELL_W - 4), hy + 1, 2, 1, p.windGleam);
    }

    // Mắt
    const ex = hx + 1;
    const ey = hy - 1;
    if (isBlink) {
      px(ctx, ex - 1, ey, isBaby ? 4 : 3, 1, p.eyeDark);
    } else if (isBaby) {
      px(ctx, ex - 1, ey - 1, 4, 4, p.eyeDark);
      px(ctx, ex - 1, ey - 1, 2, 2, '#ffffff');
      px(ctx, ex + 2, ey + 2, 1, 1, '#fff3d6');
      px(ctx, ex - 2, ey + 3, 2, 1, p.cheek);
    } else {
      px(ctx, ex, ey, 3, 3, p.eyeDark);
      px(ctx, ex, ey + 1, 2, 1, p.eyeIris);
      px(ctx, ex + 1, ey + 1, 1, 1, p.eyeDark);
      px(ctx, ex, ey, 1, 1, '#ffffff');
      if (isAtk) px(ctx, ex - 1, ey - 1, 4, 1, p.body.deep);
    }
  }

  // =========================================================================
  // 1. SIDE VIEW (RIGHT — tự lật ngang cho LEFT)
  // =========================================================================
  function renderSide(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const gX = clamp((pose.glanceX || 0) * 1.2, -2, 2);
    const gY = clamp((pose.glanceY || 0) * 1.0, -2, 2);
    const wingP = clamp(pose.wingPhase || 0, -1.2, 1.2);
    const neckSway = clamp(pose.neckSwayY || 0, -3, 3);
    const strikeOpen = isAtk && str > 0.16;

    // --- KO: Nằm bệt gập cánh titan, cổ dài gục ngang sang phải ---
    if (isKO) {
      drawTitanWing(ctx, 40, 48, 28, 40, 10, 50, 32, 56, p.bodyFar, p.memFar, p.goldFar, p.royalFar, p.claw);
      fillEllipse4(ctx, 45, 53, isBaby ? 13 : 18, isBaby ? 8 : 9, p.body);
      fillEllipseFlat(ctx, 47, 56, isBaby ? 10 : 14, 4, p.belly.base);
      drawTitanWing(ctx, 43, 52, 26, 52, 12, 66, 35, 62, p.body, p.mem, p.gold, p.royal, p.claw);
      drawOrganicLimb(ctx, 59, 52, 82, 54, 5.5, 4.2, p.body);
      drawQuetzalHeadSide(ctx, 84, 54, isBaby, isMale, true, false, false, p);
      return;
    }

    const bodyCX = isBaby ? 45 : 44;
    const bodyCY = (isBaby ? 42 : 39) + breathY;
    const bodyRX = isBaby ? 12 : 16;
    const bodyRY = isBaby ? 8 : 9;

    // 1. Cánh titan phía XA (21% darker, lệch +5px ngang, sải rộng vươn cao)
    const farLift = -20 + wingP * 15 - ant * 6 + str * 10;
    const farTipX = clamp(bodyCX - (isBaby ? 18 : 30) + 5 + str * 8, 6, 48);
    const farTipY = clamp(bodyCY + farLift - 8, 5, 46);
    drawTitanWing(
      ctx,
      bodyCX + 6, bodyCY - 2,
      bodyCX + 2, clamp(bodyCY + farLift * 0.55, 10, 44),
      farTipX, farTipY,
      bodyCX - 8, bodyCY + 3,
      p.bodyFar, p.memFar, p.goldFar, p.royalFar, p.claw
    );

    // 2. Chân thu gọn phía XA (21% darker, lệch +5px)
    drawOrganicLimb(ctx, bodyCX - 9 + 5, bodyCY + 5, bodyCX - 19 + 5, bodyCY + 15, 3.4, 2.2, p.bodyFar);
    px(ctx, bodyCX - 21 + 5, bodyCY + 15, 4, 2, p.claw);

    // 3. Thân pháo đài vững chãi 4 sắc độ + bụng xanh sáng
    fillEllipse4(ctx, bodyCX, bodyCY, bodyRX, bodyRY, p.body);
    fillEllipse4(ctx, bodyCX + 2, bodyCY + 3, bodyRX * 0.74, bodyRY * 0.54, p.belly, { lightTop: true });
    // Đuôi ngắn khí động học
    fillEllipse4(ctx, bodyCX - bodyRX - 2, bodyCY + 2, 4.5, 2.5, p.body);

    // 4. Chân phía GẦN
    drawOrganicLimb(ctx, bodyCX - 10, bodyCY + 5, bodyCX - 21, bodyCY + 16, 3.8, 2.4, p.body);
    px(ctx, bodyCX - 23, bodyCY + 16, 4, 2, p.claw);

    // 5. Chiếc cổ siêu dài vươn thẳng uy nghi & Đầu mỏ giáo (đòn Mổ Giáo 3 pha)
    const lungeX = -ant * 7 + str * 13 - rec * 4 + gX;
    const lungeY = -ant * 4 + str * 6 + rec * 2 + gY + neckSway * 0.5;
    const neckX = bodyCX + (isBaby ? 9 : 13);
    const neckY = bodyCY - 2;
    const headX = clamp(neckX + (isBaby ? 13 : 22) + lungeX, 62, 86);
    const headY = clamp(neckY - (isBaby ? 9 : 14) + lungeY, 12, 40);

    drawOrganicLimb(ctx, neckX, neckY, headX - 2, headY + 1, isBaby ? 6.0 : 6.8, isBaby ? 4.4 : 4.8, p.body);
    drawOrganicLimb(ctx, neckX + 1, neckY + 2, headX - 1, headY + 2, 3.4, 2.6, p.belly);
    // Dải vàng trang trí dọc cổ uy nghi
    if (!isBaby) {
      const midNX = (neckX + headX) * 0.5;
      const midNY = (neckY + headY) * 0.5;
      px(ctx, midNX - 2, midNY - 2, 4, 1, p.gold.rim);
      px(ctx, midNX + 3, midNY - 4, 3, 1, p.royal.base);
    }
    drawQuetzalHeadSide(ctx, headX, headY, isBaby, isMale, isBlink, isAtk, strikeOpen, p);

    // 6. Cánh titan phía GẦN (vỗ toàn biên độ; ở idle_a wingP=0 chóp cánh chạm chuẩn y = 66 -> footGap = 0)
    const nearTipX = clamp(bodyCX - (isBaby ? 22 : 36) + str * 14, 5, 44);
    const nearTipY = clamp(66 + wingP * 11 - (wingP < 0 ? 20 : 0) - ant * 10, 14, 66);
    const nearWristX = bodyCX - (isBaby ? 7 : 11) + str * 5;
    const nearWristY = clamp(bodyCY + 13 + wingP * 6 - (wingP < 0 ? 14 : 0), 18, 55);
    drawTitanWing(
      ctx,
      bodyCX + 3, bodyCY + 1,
      nearWristX, nearWristY,
      nearTipX, nearTipY,
      bodyCX - 11, bodyCY + 6,
      p.body, p.mem, p.gold, p.royal, p.claw
    );
  }

  // =========================================================================
  // 2. FRONT VIEW (DOWN — sải cánh titan khổng lồ, cổ dài & mỏ giáo đè mũi yên)
  // =========================================================================
  function renderDown(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const str = pose.strike || 0;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const wingP = clamp(pose.wingPhase || 0, -1.2, 1.2);
    const cx = 58;
    const cy = (isBaby ? 39 : 36) + breathY;

    if (isKO) {
      drawTitanWing(ctx, cx - 10, cy + 8, cx - 30, cy + 16, cx - 48, 66, cx - 12, cy + 22, p.body, p.mem, p.gold, p.royal, p.claw);
      drawTitanWing(ctx, cx + 10, cy + 8, cx + 30, cy + 16, cx + 48, 66, cx + 12, cy + 22, p.body, p.mem, p.gold, p.royal, p.claw);
      fillEllipse4(ctx, cx, cy + 12, 14, 9, p.body, { lightTop: true });
      px(ctx, cx - 5, cy + 14, 3, 1, p.eyeDark);
      px(ctx, cx + 2, cy + 14, 3, 1, p.eyeDark);
      return;
    }

    // 2 chân buông sau chạm chuẩn đáy y = 66 -> footGap = 0
    drawOrganicLimb(ctx, cx - 7, cy + 9, cx - 10, 65, 3.4, 2.2, p.bodyFar);
    drawOrganicLimb(ctx, cx + 7, cy + 9, cx + 10, 65, 3.4, 2.2, p.bodyFar);
    px(ctx, cx - 12, 65, 4, 2, p.claw);
    px(ctx, cx + 8, 65, 4, 2, p.claw);

    // Đôi cánh titan sải rộng chạm gần mép khung
    const span = isBaby ? 38 : 53;
    const tipY = clamp(cy - 9 + wingP * 19, 6, 60);
    const wristY = clamp(cy - 6 + wingP * 11, 10, 50);
    drawTitanWing(ctx, cx - 8, cy - 1, cx - span * 0.48, wristY, cx - span, tipY, cx - 8, cy + 9, p.body, p.mem, p.gold, p.royal, p.claw);
    drawTitanWing(ctx, cx + 8, cy - 1, cx + span * 0.48, wristY, cx + span, tipY, cx + 8, cy + 9, p.body, p.mem, p.gold, p.royal, p.claw);

    // Thân & ngực sáng
    fillEllipse4(ctx, cx, cy, isBaby ? 11 : 13, isBaby ? 9 : 11, p.body, { lightTop: true });
    fillEllipse4(ctx, cx, cy + 2, isBaby ? 8 : 9.5, isBaby ? 6.5 : 8, p.belly, { lightTop: true });

    // Cổ siêu dài vươn thẳng lên trước
    const headY = (isBaby ? 22 : 16) + (isAtk ? str * 5 : 0);
    drawOrganicLimb(ctx, cx, cy - 4, cx, headY + 3, isBaby ? 6 : 6.8, isBaby ? 4.8 : 5.2, p.body);
    drawOrganicLimb(ctx, cx, cy - 3, cx, headY + 4, 3.4, 2.6, p.belly);

    // Đầu & mào vương miện nhìn chính diện
    fillEllipse4(ctx, cx, headY, isBaby ? 7 : 7.5, isBaby ? 5.5 : 5.5, p.body, { lightTop: true });
    if (isBlink) {
      px(ctx, cx - 5, headY - 1, 3, 1, p.eyeDark);
      px(ctx, cx + 2, headY - 1, 3, 1, p.eyeDark);
    } else if (isBaby) {
      px(ctx, cx - 6, headY - 2, 4, 4, p.eyeDark);
      px(ctx, cx - 6, headY - 2, 2, 2, '#ffffff');
      px(ctx, cx - 3, headY + 1, 1, 1, '#fff3d6');
      px(ctx, cx + 2, headY - 2, 4, 4, p.eyeDark);
      px(ctx, cx + 2, headY - 2, 2, 2, '#ffffff');
      px(ctx, cx + 5, headY + 1, 1, 1, '#fff3d6');
      px(ctx, cx - 7, headY + 2, 2, 1, p.cheek);
      px(ctx, cx + 5, headY + 2, 2, 1, p.cheek);
    } else {
      px(ctx, cx - 5, headY - 1, 3, 3, p.eyeDark);
      px(ctx, cx - 4, headY, 1, 1, p.eyeIris);
      px(ctx, cx - 5, headY - 1, 1, 1, '#ffffff');
      px(ctx, cx + 2, headY - 1, 3, 3, p.eyeDark);
      px(ctx, cx + 3, headY, 1, 1, p.eyeIris);
      px(ctx, cx + 2, headY - 1, 1, 1, '#ffffff');
    }

    // Mỏ giáo & mào vương miện đỏ son chính diện
    const bH = isBaby ? 10 : 17;
    px(ctx, cx - 3, headY + 2, 6, Math.floor(bH * 0.4), p.gold.base);
    px(ctx, cx - 2, headY + 2, 4, Math.floor(bH * 0.75), p.gold.base);
    px(ctx, cx - 1, headY + 2, 2, bH, p.gold.rim);
    px(ctx, cx - 1, headY - (isMale && !isBaby ? 6 : 3), 2, isMale && !isBaby ? 9 : 5, p.royal.base);
  }

  // =========================================================================
  // 3. BACK VIEW (UP — lưng pháo đài rộng phẳng đặt yên, cổ vươn thẳng lên)
  // =========================================================================
  function renderUp(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const wingP = clamp(pose.wingPhase || 0, -1.2, 1.2);
    const cx = 58;
    const cy = (isBaby ? 39 : 36) + breathY;

    if (isKO) {
      drawTitanWing(ctx, cx - 10, cy + 8, cx - 30, cy + 16, cx - 48, 66, cx - 12, cy + 22, p.bodyFar, p.memFar, p.goldFar, p.royalFar, p.claw);
      drawTitanWing(ctx, cx + 10, cy + 8, cx + 30, cy + 16, cx + 48, 66, cx + 12, cy + 22, p.bodyFar, p.memFar, p.goldFar, p.royalFar, p.claw);
      fillEllipse4(ctx, cx, cy + 12, 14, 9, p.body, { lightTop: true });
      return;
    }

    // Cổ siêu dài & đầu phía trước (trên)
    const headY = isBaby ? 20 : 14;
    drawOrganicLimb(ctx, cx, cy - 6, cx, headY + 2, isBaby ? 5.8 : 6.6, isBaby ? 4.6 : 5.0, p.bodyFar);
    fillEllipse4(ctx, cx, headY, 6.5, 4.8, p.bodyFar, { lightTop: true });
    const crestH = isBaby ? 4 : (isMale ? 9 : 5);
    px(ctx, cx - 1, headY - 2 - crestH, 2, crestH, p.royal.base);
    px(ctx, cx - 1, headY - 3 - crestH, 2, 2, p.gold.rim);

    // 2 chân chạm chuẩn đáy y = 66 -> footGap = 0
    drawOrganicLimb(ctx, cx - 7, cy + 9, cx - 10, 65, 3.4, 2.2, p.body);
    drawOrganicLimb(ctx, cx + 7, cy + 9, cx + 10, 65, 3.4, 2.2, p.body);
    px(ctx, cx - 12, 65, 4, 2, p.claw);
    px(ctx, cx + 8, 65, 4, 2, p.claw);

    // Đôi cánh titan nhìn từ phía sau
    const span = isBaby ? 38 : 53;
    const tipY = clamp(cy - 9 + wingP * 19, 6, 60);
    const wristY = clamp(cy - 6 + wingP * 11, 10, 50);
    drawTitanWing(ctx, cx - 8, cy - 1, cx - span * 0.48, wristY, cx - span, tipY, cx - 8, cy + 9, p.body, p.mem, p.gold, p.royal, p.claw);
    drawTitanWing(ctx, cx + 8, cy - 1, cx + span * 0.48, wristY, cx + span, tipY, cx + 8, cy + 9, p.body, p.mem, p.gold, p.royal, p.claw);

    // Lưng pháo đài rộng phẳng đặt yên
    fillEllipse4(ctx, cx, cy, isBaby ? 11 : 13.5, isBaby ? 9 : 11, p.body, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 1, isBaby ? 8.5 : 10.5, isBaby ? 6 : 7.5, p.mem, { lightTop: true });
    fillEllipse4(ctx, cx, cy + 11, 4.5, 3, p.body, { lightTop: true });
  }

  function renderQuetzalPose(ctx, dir, pose, pal) {
    const p = resolvePalette(pal);
    ctx.save();
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
      renderSide(ctx, pose, p);
    } else if (dir === 'down') {
      renderDown(ctx, pose, p);
    } else if (dir === 'up') {
      renderUp(ctx, pose, p);
    } else {
      renderSide(ctx, pose, p);
    }
    ctx.restore();
  }

  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    if (!LIVE_CELL_CTX || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;
    const p = resolvePalette(pal);

    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = p.outline;
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK,  1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK,  0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK,  0,  1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    if (fAlpha > 0.01) {
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = 'rgba(255,255,255,' + clamp(fAlpha, 0, 1).toFixed(2) + ')';
      LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 0);
    }

    const drawW = (tf && tf.drawW) || DISPLAY_W;
    const drawH = (tf && tf.drawH) || DISPLAY_H;
    const drawX = (tf && tf.drawX != null) ? tf.drawX : (-drawW * 0.5);
    const drawY = (tf && tf.drawY != null) ? tf.drawY : (-drawH + 12);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, Math.round(drawX), Math.round(drawY), Math.round(drawW), Math.round(drawH));
    ctx.restore();
  }

  function toAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  const HEAD_ANCHOR = {
    down:  toAnchor(58, 16),
    up:    toAnchor(58, 14),
    left:  toAnchor(37, 23),
    right: toAnchor(79, 23)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(58, 32),
    up:    toAnchor(58, 34),
    left:  toAnchor(72, 33),
    right: toAnchor(44, 33)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(58, 32),
    up:    toAnchor(58, 10),
    left:  toAnchor(12, 25),
    right: toAnchor(104, 25)
  };

  const QUETZAL_MODEL = {
    id: 'quetzal',
    name: 'Quetzalcoatlus',
    habitat: 'air',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 56,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.28,

    headAnchor: HEAD_ANCHOR,
    spineAnchor: SPINE_ANCHOR,
    saddleAnchor: SPINE_ANCHOR,
    mouthAnchor: MOUTH_ANCHOR,
    muzzleAnchor: MOUTH_ANCHOR,

    drawFrame(ctx, dir, frameName, pal, shading, extra) {
      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: frameName === 'idle_b',
        isAtk: frameName === 'attack',
        anticipation: 0,
        strike: frameName === 'attack' ? 0.92 : 0,
        recoil: 0,
        breathY: frameName === 'idle_b' ? -1.0 : 0,
        glanceX: 0,
        glanceY: 0,
        wingPhase: frameName === 'walk_a' ? -0.9 : (frameName === 'walk_b' ? 0.85 : 0),
        neckSwayY: frameName === 'walk_a' ? 1.2 : (frameName === 'walk_b' ? -1.2 : 0),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderQuetzalPose(ctx, dir || 'right', pose, pal, shading);
    },

    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlphaArg) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const atk = (tf && (tf.attackPhase || tf.atkTf)) || {};
      const limbs = (org.gait && org.gait.limbs) || (tf && tf.limbs) || [];
      const neckSegs = (org.neck && org.neck.segments) || org.neckSegments || [];
      const fAlpha = (typeof fAlphaArg === 'number') ? fAlphaArg : ((tf && tf.hitFlashAlpha) || 0);

      const rawWing = (org.gait && typeof org.gait.wingStroke === 'number')
        ? org.gait.wingStroke
        : ((limbs[0] && limbs[0].y) ? limbs[0].y * 0.65 : 0);
      const n0 = neckSegs[0] || { dx: 0, dy: 0 };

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
        wingPhase: rawWing,
        neckSwayY: n0.dy * 1.4,
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderQuetzalPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[QUETZAL_MODEL.id] = QUETZAL_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);