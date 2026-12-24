/**
 * Đường dẫn lưu file: data/models/model_swamp_spider.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #24 (Hệ Nước / Đầm Lầy — Nhện Độc Phun Tơ)
 * Loài: Nhện Đầm Lầy (id: 'swamp_spider') — Hệ Nước/Đầm Lầy | SizeTier 1 | Tier Small | Carnivore | Phun Tơ & Nọc Độc
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 72x48 -> 72x48px đúng dáng nhện săn mồi 8 chân xòe rộng: bụng nhện căng tròn mang hoa văn
 *   đồng hồ cát dạ quang xanh độc (#9eff42) trên vỏ kitin tím thẫm (#4f3859) bóng khối, 8 chân khớp gập khuỷu
 *   sắc nhọn có viền khớp xanh độc, cụm 4 mắt phát sáng và cặp nanh kìm (chelicerae) rỉ nọc; 0% khối hộp thô.
 * - Phối màu tím kitin đầm lầy (#4f3859) + hoa văn đồng hồ cát xanh độc (#9eff42) độc nhất, đổ bóng 4 sắc độ
 *   thể tích (rimHighlight -> base -> midShadow -> deep), 4 chân phía xa tối hơn 21% lệch pha 5px.
 * - Đòn Phun Bóng Tơ & Nọc Độc 3 pha (Anticipation nhổm 2 chân trước tụ cầu nọc -> Strike phóng tia nọc độc & tơ
 *   tại muzzleAnchor -> Recoil), 8 đầu chân nhọn chạm sát đáy khung vẽ (y = 46 -> 0px hở đất ở cả 4 hướng), chuẩn hóa
 *   headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng (up đặt yên giữa lưng không đội
 *   lên đầu, down đầu nanh đè lên trước mũi yên).
 * - Hỗ trợ đầy đủ Nhện Con dễ thương (isBaby: dáng nhện nhảy tròn xinh, 2 mắt chính to long lanh 2 đốm sáng, má hồng),
 *   dị hình Đực/Cái (Cái bụng tròn lớn đậm hoa văn; Đực chân trước vươn dài sắc nét), nguyên tố Hỏa/Băng/Lôi/Độc,
 *   HitFlash & KO lật ngửa bụng 8 chân co quắp kinh điển.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 72;
  const CELL_H = 48;
  const DISPLAY_W = 72;
  const DISPLAY_H = 48;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 79, g: 56, b: 89 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 79, g: 56, b: 89 };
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
      rim: mixHex(baseHex, '#e8d8ff', rimMix != null ? rimMix : 0.30),
      base: baseHex,
      mid: shadeHex(baseHex, midFactor != null ? midFactor : 0.78),
      deep: shadeHex(baseHex, deepFactor != null ? deepFactor : 0.54)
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
    const baseHex = src.body || src.primary || src.color || '#4f3859';
    const accentHex = src.accent || src.secondary || '#9eff42';
    const elemType = src.element || src.elementType || src.elem || null;

    const body = make4Tones(baseHex, 0.30, 0.78, 0.54);
    const bodyFar = darken4Tones(body, 0.79);
    const leg = make4Tones(mixHex(baseHex, '#26182e', 0.35), 0.24, 0.78, 0.54);
    const legFar = darken4Tones(leg, 0.79);
    const venom = make4Tones(accentHex, 0.42, 0.80, 0.58);
    const venomFar = darken4Tones(venom, 0.79);
    const fang = make4Tones('#2a2030', 0.25, 0.76, 0.52);
    const webCol = '#e6f0f5';
    const outline = src.outline || '#170d1c';

    let elemGlow = null;
    if (elemType === 'fire') elemGlow = '#ff7224';
    else if (elemType === 'ice') elemGlow = '#7ce8ff';
    else if (elemType === 'lightning') elemGlow = '#ffe652';
    else if (elemType === 'poison') elemGlow = '#b4ff4d';

    return {
      body, bodyFar, leg, legFar, venom, venomFar, fang, webCol,
      outline, elemType, elemGlow,
      cheek: '#f794a4'
    };
  }

  /**
   * Vẽ khối elip hữu cơ 4 sắc độ thể tích (rim -> base -> mid -> deep) bằng pixel bước mượt
   */
  function drawOrganicEllipse(ctx, cx, cy, rx, ry, tones, lightDir) {
    const rxi = Math.max(1, Math.round(rx));
    const ryi = Math.max(1, Math.round(ry));
    const x0 = Math.round(cx);
    const y0 = Math.round(cy);
    const lx = lightDir || -0.3;

    for (let dy = -ryi; dy <= ryi; dy++) {
      const ny = dy / ryi;
      const span = Math.sqrt(Math.max(0, 1 - ny * ny));
      const halfW = Math.round(rxi * span);
      if (halfW <= 0 && rxi > 1) continue;
      const py = y0 + dy;
      if (py < 1 || py > CELL_H - 2) continue;

      const xL = Math.max(1, x0 - halfW);
      const xR = Math.min(CELL_W - 2, x0 + halfW);
      if (xR < xL) continue;

      for (let pxX = xL; pxX <= xR; pxX++) {
        const nx = (pxX - x0) / Math.max(1, rxi);
        const shade = ny * 0.72 + nx * lx * 0.42;
        let col = tones.base;
        if (shade < -0.44) col = tones.rim;
        else if (shade > 0.48) col = tones.deep;
        else if (shade > 0.14) col = tones.mid;
        ctx.fillStyle = col;
        ctx.fillRect(pxX, py, 1, 1);
      }
    }
  }

  /**
   * Vẽ đốt chân nhện khớp gập nhọn 2 đoạn (đùi nâng cao -> cẳng chĩa xuống đáy đất)
   */
  function drawSpiderLeg(ctx, x0, y0, kneeX, kneeY, footX, footY, tones, jointCol) {
    const drawSeg = (ax, ay, bx, by, wStart, wEnd) => {
      const dx = bx - ax;
      const dy = by - ay;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.4));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = Math.round(ax + dx * t);
        const cy = Math.round(ay + dy * t);
        const r = wStart + (wEnd - wStart) * t;
        const col = t < 0.35 ? tones.rim : (t < 0.75 ? tones.base : tones.deep);
        if (r <= 1.1) {
          if (cx >= 1 && cx <= CELL_W - 2 && cy >= 1 && cy <= CELL_H - 2) {
            ctx.fillStyle = col;
            ctx.fillRect(cx, cy, 1, 1);
          }
        } else {
          px(ctx, clamp(cx - 1, 1, CELL_W - 3), clamp(cy - 1, 1, CELL_H - 3), 2, 2, col);
        }
      }
    };

    const kx = clamp(Math.round(kneeX), 2, CELL_W - 3);
    const ky = clamp(Math.round(kneeY), 2, CELL_H - 3);
    const fx = clamp(Math.round(footX), 1, CELL_W - 2);
    const fy = clamp(Math.round(footY), 2, CELL_H - 2);

    drawSeg(x0, y0, kx, ky, 1.6, 1.2);
    drawSeg(kx, ky, fx, fy, 1.2, 0.8);
    // Điểm sáng khớp gối nhện
    if (jointCol) {
      px(ctx, kx, ky, 1, 1, jointCol);
    }
  }

  /**
   * Dựng hình Nhện Đầm Lầy góc ngang (Left / Right) — 4 chân phía xa tối hơn 21% lệch pha 5px
   */
  function renderSideView(ctx, facingDir, pose, p, isBaby, isMale) {
    const f = facingDir; // -1 left, +1 right
    const groundY = CELL_H - 2; // 46 -> 1px outline tại y = 47 (footGap = 0)
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      // Lật ngửa bụng lên trời, 8 chân co quắp kinh điển
      const cx = Math.round(CELL_W * 0.50);
      const cy = groundY - (isBaby ? 7 : 9);
      drawOrganicEllipse(ctx, cx - f * (isBaby ? 6 : 9), cy + 1, isBaby ? 8 : 11, isBaby ? 5.5 : 7.5, p.body, -f * 0.2);
      drawOrganicEllipse(ctx, cx + f * (isBaby ? 6 : 9), cy + 2, isBaby ? 5.5 : 7.2, isBaby ? 4.2 : 5.2, p.body, -f * 0.2);
      // 4 cặp chân co quắp hướng lên trên
      for (let i = 0; i < 4; i++) {
        const lx = cx - f * 6 + f * i * 5;
        drawSpiderLeg(ctx, lx, cy, lx + f * 3, cy - 9, lx + f * 1, cy - 13, p.legFar, null);
        drawSpiderLeg(ctx, lx + f * 1, cy + 2, lx - f * 2, cy - 8, lx + f * 2, cy - 12, p.leg, p.venom.mid);
      }
      // Chạm chuẩn đáy khung y = 46 bằng lưng bụng nhện
      px(ctx, cx - f * 6 - 3, groundY - 1, 7, 2, p.body.deep);
      return;
    }

    const scuttleA = pose.legFar ? Math.round(pose.legFar.x * 1.1) : 0;
    const scuttleB = pose.legNear ? Math.round(pose.legNear.x * 1.1) : 0;
    const liftA = pose.legFar ? Math.max(0, Math.round(-pose.legFar.y * 1.1)) : 0;
    const liftB = pose.legNear ? Math.max(0, Math.round(-pose.legNear.y * 1.1)) : 0;

    const cx = Math.round(CELL_W * 0.50);
    const cy = Math.round((isBaby ? 32 : 29) + breathY * 0.5);

    const cephX = cx + f * (isBaby ? 6 : 8);
    const cephY = cy + (isBaby ? 1 : 1);
    const abdX = cx - f * (isBaby ? 7 : 10);
    const abdY = cy - (isBaby ? 2 : 3) + (pose.tail0 ? Math.round(pose.tail0.dy * 0.4) : 0);

    // 1. 4 chân phía xa (tối hơn 21%, lệch pha +5px)
    const legSpecs = isBaby
      ? [
          { off: -3, kneeDx: -9, kneeY: cy - 5, footDx: -14, grp: 0 },
          { off: 0,  kneeDx: -3, kneeY: cy - 7, footDx: -5,  grp: 1 },
          { off: 3,  kneeDx: 5,  kneeY: cy - 7, footDx: 6,   grp: 0 },
          { off: 6,  kneeDx: 12, kneeY: cy - 6, footDx: 15,  grp: 1 }
        ]
      : [
          { off: -4, kneeDx: -14, kneeY: cy - 8,  footDx: -21, grp: 0 },
          { off: -1, kneeDx: -5,  kneeY: cy - 11, footDx: -8,  grp: 1 },
          { off: 3,  kneeDx: 6,   kneeY: cy - 11, footDx: 8,   grp: 0 },
          { off: 6,  kneeDx: 16,  kneeY: cy - 9,  footDx: 21,  grp: 1 }
        ];

    for (let i = 0; i < 4; i++) {
      const ls = legSpecs[i];
      const sw = ls.grp === 0 ? scuttleA : scuttleB;
      const ly = ls.grp === 0 ? liftA : liftB;
      // Chân trước nhổm cao khi tấn công
      const atkRear = (i === 3 && pose.isAtk) ? Math.round((pose.anticipation * 8 + pose.strike * 6) * (isBaby ? 0.65 : 1)) : 0;
      const bx = cephX + f * (ls.off - 3) + f * 5;
      const kx = cephX + f * ls.kneeDx + f * 5 + sw * 0.5;
      const ky = ls.kneeY - Math.round(atkRear * 0.7);
      const fx = cephX + f * ls.footDx + f * 5 + sw;
      const fy = groundY - ly - atkRear;
      drawSpiderLeg(ctx, bx, cephY, kx, ky, fx, fy, p.legFar, p.venomFar.mid);
    }

    // 2. Bụng nhện căng tròn phía sau (Con Cái tròn đầy hơn Con Đực)
    const abdRx = isBaby ? 8.0 : (isMale ? 11.0 : 12.8);
    const abdRy = isBaby ? 6.5 : (isMale ? 8.5 : 9.8);
    drawOrganicEllipse(ctx, abdX, abdY, abdRx, abdRy, p.body, -f * 0.35);

    // Hoa văn đồng hồ cát dạ quang xanh độc (#9eff42) nổi bật trên bụng
    const runeX = abdX - f * (isBaby ? 1 : 2);
    const runeY = abdY - (isBaby ? 1 : 2);
    const glowCol = p.elemGlow || p.venom.rim;
    if (isBaby) {
      px(ctx, runeX - 1, runeY - 1, 3, 2, p.venom.base);
      px(ctx, runeX, runeY - 1, 1, 1, glowCol);
    } else {
      // Hình đồng hồ cát sắc nét
      px(ctx, runeX - 2, runeY - 3, 5, 2, p.venom.base);
      px(ctx, runeX - 1, runeY - 1, 3, 2, glowCol);
      px(ctx, runeX - 2, runeY + 1, 5, 2, p.venom.base);
      px(ctx, runeX - 1, runeY - 3, 3, 1, glowCol);
    }
    // Núm nhả tơ (spinnerets) ở chóp đuôi bụng
    px(ctx, clamp(abdX - f * (Math.round(abdRx) + 1), 1, CELL_W - 3), abdY + 1, 2, 2, p.leg.deep);

    // 3. Đầu-ngực (Cephalothorax) 4 sắc độ
    drawOrganicEllipse(ctx, cephX, cephY, isBaby ? 6.2 : 8.2, isBaby ? 5.0 : 6.2, p.body, -f * 0.35);
    // Sống kitin sáng trên đầu ngực
    px(ctx, cephX - 2, cephY - (isBaby ? 4 : 5), 4, 1, p.body.rim);

    // 4. Cặp nanh kìm (chelicerae) rỉ độc & Đòn Phun Bóng Tơ / Nọc Độc 3 pha
    const fangX = clamp(cephX + f * (isBaby ? 5 : 7), 2, CELL_W - 3);
    const fangY = cephY + (isBaby ? 2 : 3);
    px(ctx, fangX, fangY, 2, isBaby ? 3 : 4, p.fang.base);
    px(ctx, clamp(fangX + f * 1, 1, CELL_W - 2), fangY + (isBaby ? 2 : 3), 1, 1, glowCol);

    if (pose.isAtk && (pose.anticipation > 0.2 || pose.strike > 0.15)) {
      const orbX = clamp(fangX + f * (pose.strike > 0.2 ? 6 : 3), 2, CELL_W - 4);
      const orbY = clamp(fangY + 1, 2, CELL_H - 4);
      drawOrganicEllipse(ctx, orbX, orbY, pose.strike > 0.2 ? 2.4 : 1.8, 2.0, p.venom, -f * 0.2);
      if (pose.strike > 0.25) {
        // Tia tơ & giọt nọc bắn vút
        px(ctx, clamp(orbX + f * 3, 1, CELL_W - 3), clamp(orbY - 2, 2, CELL_H - 3), 2, 1, p.webCol);
        px(ctx, clamp(orbX + f * 4, 1, CELL_W - 3), orbY, 2, 1, glowCol);
        px(ctx, clamp(orbX + f * 3, 1, CELL_W - 3), clamp(orbY + 2, 2, CELL_H - 3), 2, 1, p.webCol);
      }
    }

    // 5. Cụm mắt nhện (Con non 2 mắt to long lanh 2 đốm sáng + má hồng; Trưởng thành cụm 4 mắt xanh độc)
    const eyeX = clamp(cephX + f * (isBaby ? 3 : 4), 2, CELL_W - 4);
    const eyeY = cephY - 1;
    if (pose.isBlink) {
      px(ctx, eyeX, eyeY, isBaby ? 3 : 2, 1, p.outline);
    } else if (isBaby) {
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 3, 3, '#120a18');
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 1, 1, '#ffffff');
      px(ctx, eyeX + (f < 0 ? 1 : 2), eyeY + 1, 1, 1, '#ffffff');
      // Mắt phụ nhỏ xíu
      px(ctx, clamp(eyeX - f * 2, 2, CELL_W - 3), eyeY - 1, 1, 1, glowCol);
      // Má hồng dễ thương
      px(ctx, clamp(eyeX, 2, CELL_W - 4), eyeY + 2, 2, 1, p.cheek);
    } else {
      // Mắt chính sáng xanh độc + phản quang 1px
      px(ctx, eyeX, eyeY - 1, 2, 2, glowCol);
      px(ctx, eyeX, eyeY - 1, 1, 1, '#ffffff');
      // 2 mắt phụ phát sáng cạnh bên
      px(ctx, clamp(eyeX - f * 2, 2, CELL_W - 3), eyeY - 2, 1, 1, p.venom.base);
      px(ctx, clamp(eyeX + f * 2, 2, CELL_W - 3), eyeY, 1, 1, p.venom.base);
    }

    // 6. 4 chân phía gần (sắc nét nổi khối, chạm sát đáy y = 46 -> footGap = 0)
    for (let i = 0; i < 4; i++) {
      const ls = legSpecs[i];
      const sw = ls.grp === 0 ? scuttleB : scuttleA;
      const ly = ls.grp === 0 ? liftB : liftA;
      const atkRear = (i === 3 && pose.isAtk) ? Math.round((pose.anticipation * 9 + pose.strike * 7) * (isBaby ? 0.65 : 1)) : 0;
      const bx = cephX + f * (ls.off - 3);
      const kx = cephX + f * ls.kneeDx + sw * 0.5;
      const ky = ls.kneeY - Math.round(atkRear * 0.7);
      const fx = cephX + f * ls.footDx + sw;
      const fy = groundY - ly - atkRear;
      drawSpiderLeg(ctx, bx, cephY + 1, kx, ky, fx, fy, p.leg, glowCol);
    }
  }

  /**
   * Dựng hình Nhện Đầm Lầy góc Chính diện (Down) — Cụm 4 mắt dạ quang & 8 chân xòe đối xứng 2 bên
   */
  function renderFrontView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 46
    const breathY = pose.breathY || 0;
    const glowCol = p.elemGlow || p.venom.rim;

    if (pose.isKO) {
      const cy = groundY - 8;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 9 : 12, isBaby ? 6 : 8, p.body, -0.2);
      for (let s = -1; s <= 1; s += 2) {
        for (let i = 0; i < 4; i++) {
          drawSpiderLeg(ctx, cx + s * 6, cy + i - 1, cx + s * (13 + i * 2), cy - 8 + i, cx + s * (9 + i * 2), cy - 12 + i, p.leg, null);
        }
      }
      px(ctx, cx - 4, groundY - 1, 9, 2, p.body.deep);
      return;
    }

    const cy = Math.round((isBaby ? 31 : 28) + breathY * 0.5);
    const liftA = pose.legFar ? Math.max(0, Math.round(-pose.legFar.y * 1.1)) : 0;
    const liftB = pose.legNear ? Math.max(0, Math.round(-pose.legNear.y * 1.1)) : 0;

    // 1. Bụng nhện nhô cao phía sau đầu + đỉnh hoa văn đồng hồ cát
    const abdRx = isBaby ? 8.5 : (isMale ? 11.5 : 13.5);
    const abdRy = isBaby ? 6.5 : (isMale ? 8.5 : 9.8);
    drawOrganicEllipse(ctx, cx, cy - (isBaby ? 6 : 8), abdRx, abdRy, p.bodyFar, -0.2);
    px(ctx, cx - 2, cy - (isBaby ? 10 : 13), 5, 2, p.venom.base);
    px(ctx, cx - 1, cy - (isBaby ? 11 : 14), 3, 1, glowCol);

    // 2. 8 chân xòe đối xứng 2 bên chạm sát đáy y = 46
    const legRows = isBaby
      ? [
          { kx: 13, ky: cy - 8,  fx: 17, fy: groundY - 4, grp: 0 },
          { kx: 16, ky: cy - 5,  fx: 21, fy: groundY - 2, grp: 1 },
          { kx: 17, ky: cy - 1,  fx: 22, fy: groundY,     grp: 0 },
          { kx: 13, ky: cy + 3,  fx: 16, fy: groundY,     grp: 1 }
        ]
      : [
          { kx: 17, ky: cy - 11, fx: 23, fy: groundY - 5, grp: 0 },
          { kx: 21, ky: cy - 7,  fx: 28, fy: groundY - 2, grp: 1 },
          { kx: 22, ky: cy - 2,  fx: 29, fy: groundY,     grp: 0 },
          { kx: 16, ky: cy + 3,  fx: 20, fy: groundY,     grp: 1 }
        ];

    for (let s = -1; s <= 1; s += 2) {
      for (let i = 0; i < 4; i++) {
        const lr = legRows[i];
        const ly = (lr.grp === 0 ? liftA : liftB);
        const atkRear = (i === 3 && pose.isAtk) ? Math.round(pose.anticipation * 7 + pose.strike * 5) : 0;
        const tones = i < 2 ? p.legFar : p.leg;
        drawSpiderLeg(
          ctx,
          cx + s * (isBaby ? 5 : 7),
          cy + (i - 1) * 2,
          cx + s * lr.kx,
          lr.ky - Math.round(atkRear * 0.6),
          cx + s * lr.fx,
          lr.fy - ly - atkRear,
          tones,
          i >= 2 ? glowCol : p.venomFar.mid
        );
      }
    }

    // 3. Đầu-ngực chính diện 4 sắc độ
    drawOrganicEllipse(ctx, cx, cy + 2, isBaby ? 7.2 : 9.2, isBaby ? 5.6 : 6.8, p.body, -0.25);

    // 4. Cụm 4 mắt dạ quang (Con non 2 mắt to 2 đốm sáng + má hồng)
    if (pose.isBlink) {
      px(ctx, cx - 4, cy + 1, 3, 1, p.outline);
      px(ctx, cx + 2, cy + 1, 3, 1, p.outline);
    } else if (isBaby) {
      for (let s = -1; s <= 1; s += 2) {
        const ex = cx + s * 3 - 1;
        px(ctx, ex, cy - 1, 3, 3, '#120a18');
        px(ctx, ex, cy - 1, 1, 1, '#ffffff');
        px(ctx, ex + 2, cy + 1, 1, 1, '#ffffff');
        px(ctx, cx + s * 6, cy, 1, 1, glowCol);
        px(ctx, ex, cy + 2, 2, 1, p.cheek);
      }
    } else {
      // 2 mắt chính giữa
      px(ctx, cx - 3, cy, 2, 2, glowCol);
      px(ctx, cx - 3, cy, 1, 1, '#ffffff');
      px(ctx, cx + 2, cy, 2, 2, glowCol);
      px(ctx, cx + 2, cy, 1, 1, '#ffffff');
      // 2 mắt phụ hai bên
      px(ctx, cx - 6, cy + 1, 1, 1, p.venom.base);
      px(ctx, cx + 6, cy + 1, 1, 1, p.venom.base);
    }

    // 5. Cặp nanh kìm rỉ nọc + cầu nọc độc khi tấn công
    px(ctx, cx - 3, cy + 5, 2, isBaby ? 3 : 4, p.fang.base);
    px(ctx, cx + 2, cy + 5, 2, isBaby ? 3 : 4, p.fang.base);
    px(ctx, cx - 3, cy + (isBaby ? 7 : 8), 1, 1, glowCol);
    px(ctx, cx + 3, cy + (isBaby ? 7 : 8), 1, 1, glowCol);

    if (pose.isAtk && (pose.anticipation > 0.2 || pose.strike > 0.15)) {
      const oy = clamp(cy + 8 + Math.round(pose.strike * 5), 10, groundY - 2);
      drawOrganicEllipse(ctx, cx, oy, 2.5, 2.2, p.venom, -0.2);
      if (pose.strike > 0.25) {
        px(ctx, cx - 4, oy + 1, 2, 1, p.webCol);
        px(ctx, cx + 3, oy + 1, 2, 1, p.webCol);
      }
    }
  }

  /**
   * Dựng hình Nhện Đầm Lầy góc Từ sau (Up) — Nổi bật toàn bộ hoa văn đồng hồ cát dạ quang trên bụng
   */
  function renderBackView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 46
    const breathY = pose.breathY || 0;
    const glowCol = p.elemGlow || p.venom.rim;

    if (pose.isKO) {
      const cy = groundY - 8;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 9 : 12, isBaby ? 6 : 8, p.body, 0.2);
      for (let s = -1; s <= 1; s += 2) {
        for (let i = 0; i < 4; i++) {
          drawSpiderLeg(ctx, cx + s * 6, cy + i - 1, cx + s * (13 + i * 2), cy - 8 + i, cx + s * (9 + i * 2), cy - 12 + i, p.leg, null);
        }
      }
      px(ctx, cx - 4, groundY - 1, 9, 2, p.body.deep);
      return;
    }

    const cy = Math.round((isBaby ? 30 : 27) + breathY * 0.5);
    const liftA = pose.legFar ? Math.max(0, Math.round(-pose.legFar.y * 1.1)) : 0;
    const liftB = pose.legNear ? Math.max(0, Math.round(-pose.legNear.y * 1.1)) : 0;

    // 1. Đầu-ngực phía trước
    drawOrganicEllipse(ctx, cx, cy - (isBaby ? 7 : 9), isBaby ? 6.2 : 8.0, isBaby ? 4.8 : 5.8, p.bodyFar, 0.2);

    // 2. 8 chân xòe đối xứng 2 bên chạm sát đáy y = 46
    const legRows = isBaby
      ? [
          { kx: 13, ky: cy - 10, fx: 17, fy: groundY - 5, grp: 0 },
          { kx: 17, ky: cy - 6,  fx: 22, fy: groundY - 2, grp: 1 },
          { kx: 17, ky: cy - 1,  fx: 22, fy: groundY,     grp: 0 },
          { kx: 13, ky: cy + 4,  fx: 16, fy: groundY,     grp: 1 }
        ]
      : [
          { kx: 17, ky: cy - 12, fx: 23, fy: groundY - 6, grp: 0 },
          { kx: 21, ky: cy - 8,  fx: 28, fy: groundY - 2, grp: 1 },
          { kx: 22, ky: cy - 2,  fx: 29, fy: groundY,     grp: 0 },
          { kx: 16, ky: cy + 4,  fx: 20, fy: groundY,     grp: 1 }
        ];

    for (let s = -1; s <= 1; s += 2) {
      for (let i = 0; i < 4; i++) {
        const lr = legRows[i];
        const ly = (lr.grp === 0 ? liftA : liftB);
        const tones = i < 2 ? p.legFar : p.leg;
        drawSpiderLeg(
          ctx,
          cx + s * (isBaby ? 5 : 7),
          cy + (i - 2) * 2,
          cx + s * lr.kx,
          lr.ky,
          cx + s * lr.fx,
          lr.fy - ly,
          tones,
          i >= 2 ? glowCol : p.venomFar.mid
        );
      }
    }

    // 3. Bụng nhện căng tròn phía gần mang trọn hoa văn đồng hồ cát xanh độc
    const abdRx = isBaby ? 9.0 : (isMale ? 12.0 : 14.0);
    const abdRy = isBaby ? 7.2 : (isMale ? 9.4 : 10.6);
    drawOrganicEllipse(ctx, cx, cy + 2, abdRx, abdRy, p.body, 0.2);

    if (isBaby) {
      px(ctx, cx - 2, cy, 5, 3, p.venom.base);
      px(ctx, cx - 1, cy + 1, 3, 1, glowCol);
    } else {
      // Hoa văn đồng hồ cát rực rỡ chính giữa bụng
      px(ctx, cx - 3, cy - 3, 7, 2, p.venom.base);
      px(ctx, cx - 2, cy - 1, 5, 2, glowCol);
      px(ctx, cx - 1, cy + 1, 3, 2, glowCol);
      px(ctx, cx - 3, cy + 3, 7, 2, p.venom.base);
      px(ctx, cx - 2, cy - 3, 5, 1, glowCol);
    }
    // Núm nhả tơ phía cuối bụng
    px(ctx, cx - 2, cy + (isBaby ? 9 : 12), 2, 2, p.leg.deep);
    px(ctx, cx + 1, cy + (isBaby ? 9 : 12), 2, 2, p.leg.deep);
  }

  /**
   * Hàm dựng hình trung tâm cho cả Pre-baked Sheet (6 frame) & drawLive (120-240FPS+)
   */
  function renderSwampSpiderPose(ctx, dir, pose, pal) {
    const p = resolvePalette(pal);
    const isBaby = !!(
      (pose && pose.isBaby) ||
      (pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv' || pal.stage === 'baby'))
    );
    const sexRaw = (pose && pose.sex) || (pal && (pal.sex || pal.gender)) || 'M';
    const isMale = (sexRaw === 'M' || sexRaw === 'male' || sexRaw === '♂');

    if (dir === 'left') {
      renderSideView(ctx, -1, pose, p, isBaby, isMale);
    } else if (dir === 'right') {
      renderSideView(ctx, 1, pose, p, isBaby, isMale);
    } else if (dir === 'up') {
      renderBackView(ctx, pose, p, isBaby, isMale);
    } else {
      renderFrontView(ctx, pose, p, isBaby, isMale);
    }
  }

  /**
   * Áp viền pixel 1px sắc nét & hitFlash qua Offscreen Scratch Canvas tái sử dụng (0% shadowBlur)
   */
  function blitLiveWithOutline(ctx, tf, pal, flashAlpha) {
    if (!LIVE_CELL_CTX || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;
    const outlineCol = (pal && pal.outline) || '#170d1c';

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

    if (flashAlpha > 0.02) {
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_MASK_CTX.drawImage(LIVE_OUT, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = 'rgba(255,255,255,' + clamp(flashAlpha, 0, 0.85).toFixed(2) + ')';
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
    down:  toAnchor(36, 30),
    up:    toAnchor(36, 18),
    left:  toAnchor(26, 29),
    right: toAnchor(46, 29)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(36, 22),
    up:    toAnchor(36, 28),
    left:  toAnchor(38, 25),
    right: toAnchor(34, 25)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(36, 36),
    up:    toAnchor(36, 15),
    left:  toAnchor(18, 32),
    right: toAnchor(54, 32)
  };

  const SWAMP_SPIDER_MODEL = {
    id: 'swamp_spider',
    name: 'Nhện Đầm Lầy',
    habitat: 'water',
    weightClass: 'light',
    limbCount: 8,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 38,
    headOverlayRatio: 0.40,
    tailOverlayRatio: 0.42,

    headAnchor: HEAD_ANCHOR,
    spineAnchor: SPINE_ANCHOR,
    saddleAnchor: SPINE_ANCHOR,
    mouthAnchor: MOUTH_ANCHOR,
    muzzleAnchor: MOUTH_ANCHOR,

    drawFrame(ctx, dir, frameName, pal, shading, extra) {
      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: false,
        isAtk: frameName === 'attack',
        anticipation: 0,
        strike: frameName === 'attack' ? 0.92 : 0,
        recoil: 0,
        breathY: frameName === 'idle_b' ? -1.0 : 0,
        glanceX: 0,
        glanceY: 0,
        tail0: frameName === 'idle_b' ? { dx: 0, dy: -1.0 } : { dx: 0, dy: 0 },
        legFar: frameName === 'walk_a' ? { x: -2.2, y: -2.0 } : (frameName === 'walk_b' ? { x: 2.2, y: 0 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 2.2, y: 0 } : (frameName === 'walk_b' ? { x: -2.2, y: -2.0 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderSwampSpiderPose(ctx, dir || 'right', pose, pal, shading);
    },

    drawLive(ctx, tf, pal, Shading) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const atk = (tf && tf.attackPhase) || {};
      const limbs = (tf && tf.limbs) || [];
      const tailSegs = (org.tail && org.tail.segments) || [];
      const fAlpha = (tf && tf.hitFlashAlpha) || 0;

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
        legFar: limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 },
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderSwampSpiderPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[SWAMP_SPIDER_MODEL.id] = SWAMP_SPIDER_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);