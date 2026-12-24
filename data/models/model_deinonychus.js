/**
 * Đường dẫn lưu file: data/models/model_deinonychus.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #05 (Nhóm Gốc — Thợ Săn Lông Vũ Tốc Độ Đỉnh Cao)
 * Loài: Deinonychus (id: 'deinonychus') — Hệ Cạn | SizeTier 1 | Tier Medium | Carnivore | Thợ Săn Lông Vũ
 * Chuẩn v1.8.8 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 80x54 -> 80x54px (tỷ lệ pixel 1:1 sắc nét) đúng tầm vóc Deinonychus nhỉnh hơn Raptor,
 *   lông vũ phủ dày, bờm cổ xếp lớp, cánh tay lông vũ 3 tầng cong và quạt đuôi hình thoi rực rỡ; 0% khối hộp thô.
 * - Phối màu xanh lam ngọc đại dương (oceanic teal-slate) + lông vũ san hô đỏ cam (coral-vermilion) độc nhất,
 *   đổ bóng 4 sắc độ thể tích (rimHighlight -> base -> midShadow -> deep), chân/cánh phía xa tối 21% lệch pha 6px.
 * - Vũ khí đặc trưng: Móng vuốt khủng khiếp (Terrible Claw) cỡ lớn vểnh cong sắc bén trên cả 2 chân sau,
 *   cánh tay lông vũ bung rộng 3 pha khi vồ cào; đáy bàn chân chạm sát đáy khung vẽ (y = 52 -> 0px hở đất).
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: mắt to 2 đốm sáng, má hồng, bộ lông tơ xù bông), dị hình Đực/Cái,
 *   nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 80;
  const CELL_H = 54;
  const DISPLAY_W = 80;
  const DISPLAY_H = 54;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 59, g: 128, b: 143 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 59, g: 128, b: 143 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    const toH = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
    return '#' + toH(r) + toH(g) + toH(b);
  }

  function shadeHex(hex, factor) {
    const c = hexToRgb(hex);
    return rgbToHex(c.r * factor, c.g * factor, c.b * factor);
  }

  function mixHex(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    return rgbToHex(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
  }

  function build4Tones(baseHex, rimHex, midHex, deepHex) {
    const base = baseHex || '#3b808f';
    const rim = rimHex || mixHex(base, '#b6f2fa', 0.38);
    const mid = midHex || shadeHex(base, 0.72);
    const deep = deepHex || shadeHex(base, 0.45);
    return {
      rim,
      base,
      mid,
      deep,
      farRim: shadeHex(rim, 0.79),
      farBase: shadeHex(base, 0.79),
      farMid: shadeHex(mid, 0.79),
      farDeep: shadeHex(deep, 0.79)
    };
  }

  /**
   * Vẽ khối hữu cơ 4 sắc độ thể tích theo từng lát ngang (0% khối hộp chữ nhật thô)
   */
  function drawOrganicBlob(ctx, cx, cy, rx, ry, tones, opts) {
    const o = opts || {};
    const far = !!o.far;
    const cRim = far ? tones.farRim : tones.rim;
    const cBase = far ? tones.farBase : tones.base;
    const cMid = far ? tones.farMid : tones.mid;
    const cDeep = far ? tones.farDeep : tones.deep;
    const iry = Math.max(1, Math.round(ry));
    const skewX = o.skewX || 0;

    for (let dy = -iry; dy <= iry; dy++) {
      const ny = dy / (iry + 0.35);
      const sq = 1 - ny * ny;
      if (sq <= 0) continue;
      const w = Math.max(1, Math.round(rx * Math.sqrt(sq) * 2));
      const rowX = Math.round(cx - w / 2 + ny * skewX);
      const rowY = Math.round(cy + dy);

      let col = cBase;
      if (ny < -0.56 && !o.noRim) col = cRim;
      else if (ny > 0.60) col = cDeep;
      else if (ny > 0.24) col = cMid;

      px(ctx, rowX, rowY, w, 1, col);
      if (!o.noRim && ny >= -0.56 && ny < -0.18 && w >= 4) {
        px(ctx, rowX + 1, rowY, Math.max(2, Math.round(w * 0.4)), 1, cRim);
      }
      if (ny > 0.24 && ny <= 0.60 && w >= 4) {
        px(ctx, rowX, rowY, 2, 1, cDeep);
      }
    }
  }

  /**
   * Vẽ đoạn nối thuôn mượt 4 sắc độ (đuôi lông vũ 4 đốt, cổ chữ S, đùi và cẳng chân)
   */
  function drawTaperedSeg(ctx, x0, y0, x1, y1, r0, r1, tones, far, stripeColor) {
    const steps = Math.max(3, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
    const cRim = far ? tones.farRim : tones.rim;
    const cBase = far ? tones.farBase : tones.base;
    const cMid = far ? tones.farMid : tones.mid;
    const cDeep = far ? tones.farDeep : tones.deep;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      const r = r0 + (r1 - r0) * t;
      const w = Math.max(1, Math.round(r * 2));
      const h = Math.max(1, Math.round(r * 1.7));
      const lx = Math.round(x - w / 2);
      const ly = Math.round(y - h / 2);
      px(ctx, lx, ly, w, h, cBase);
      if (h >= 2) {
        px(ctx, lx, ly, w, 1, cRim);
        px(ctx, lx, ly + h - 1, w, 1, cDeep);
      }
      if (h >= 3) {
        px(ctx, lx, ly + h - 2, w, 1, cMid);
      }
      if (stripeColor && i > 0 && i < steps && i % 4 === 0) {
        px(ctx, lx, ly, Math.max(1, Math.round(w * 0.7)), Math.max(1, Math.round(h * 0.55)), stripeColor);
      }
    }
  }

  /**
   * Dựng hình giải phẫu Deinonychus HD Pixel Art 2.5D vào khung 80x54
   */
  function renderDeinonychusPose(ctx, dir, pose, pal) {
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const isMale = pal.gender === 'male' || pal.gender === 'M';
    const elemId = pal.elemId || null;

    // Bảng màu 4 sắc độ xanh lam ngọc đại dương + lông vũ san hô đỏ cam + chóp lông vàng kem
    const bodyTones = build4Tones(
      pal.base || '#3b808f',
      pal.rimHighlight || pal.light || '#79c7d6',
      pal.midShadow || pal.dark || '#245866',
      pal.deepShadow || pal.deep || '#12313b'
    );
    const bellyTones = build4Tones(
      pal.belly || '#dcebe8',
      '#f4fcfa',
      mixHex(pal.belly || '#dcebe8', '#8eb3b0', 0.48),
      '#527573'
    );
    const plumeTones = build4Tones(
      pal.accent || '#ff7059',
      pal.accentLight || '#ffb899',
      pal.accentDark || '#c73e2c',
      '#781d14'
    );

    const stripeDark = shadeHex(bodyTones.deep, 0.85);
    const stripeFar = shadeHex(stripeDark, 0.79);
    const plumeGold = '#ffe294';
    const sickleCol = '#f2f0e6';
    const sickleTip = '#3f3b35';
    const clawCol = '#ebe5cf';
    const toothCol = '#ffffff';
    const mouthRed = '#c73a48';
    const mouthDeep = '#6e1925';
    const blushCol = '#f48e9a';
    const eyeCol = pal.eye || '#12151d';
    const eyeIris = isBaby ? '#12151d' : '#ffcf38';
    const eyeWhite = pal.eyeWhite || '#f7f9fc';

    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = pose.breathY || 0;
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const tail0 = pose.tail0 || { dx: 0, dy: 0 };
    const tail1 = pose.tail1 || { dx: 0, dy: 0 };
    const tail2 = pose.tail2 || { dx: 0, dy: 0 };
    const tail3 = pose.tail3 || { dx: 0, dy: 0 };
    const neck0 = pose.neck0 || { dx: 0, dy: 0 };
    const neck1 = pose.neck1 || { dx: 0, dy: 0 };
    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    // Điểm nhấn nguyên tố sắc nét (0% shadowBlur)
    const drawElemSparks = (x1, y1, x2, y2) => {
      if (!elemId) return;
      if (elemId === 'fire') {
        px(ctx, x1, y1, 2, 1, '#ff731d');
        px(ctx, x1 + 1, y1 - 1, 1, 1, '#ffe45e');
        px(ctx, x2, y2, 2, 1, '#ff5912');
        px(ctx, x2 + 1, y2 - 1, 1, 1, '#fff18c');
      } else if (elemId === 'ice') {
        px(ctx, x1, y1, 3, 1, '#9ef0ff');
        px(ctx, x1 + 1, y1 - 1, 1, 1, '#ffffff');
        px(ctx, x2, y2, 2, 1, '#54dcff');
        px(ctx, x2 + 1, y2, 1, 1, '#e8fdff');
      } else if (elemId === 'lightning') {
        px(ctx, x1, y1, 2, 1, '#ffe545');
        px(ctx, x1 + 1, y1 + 1, 2, 1, '#ffffff');
        px(ctx, x2, y2, 2, 1, '#ffd01e');
        px(ctx, x2 - 1, y2 + 1, 1, 1, '#ffffff');
      } else if (elemId === 'poison') {
        px(ctx, x1, y1, 2, 2, '#6eff42');
        px(ctx, x1 + 1, y1, 1, 1, '#d8ffbd');
        px(ctx, x2, y2, 2, 1, '#52d62b');
        px(ctx, x2, y2 - 1, 1, 1, '#ccffab');
      }
    };

    const drawEye = (ex, ey, lookShift, sideView) => {
      if (isBlink) {
        px(ctx, ex, ey + 1, isBaby ? 4 : 3, 1, eyeCol);
        return;
      }
      if (isBaby) {
        px(ctx, ex, ey, 4, 4, eyeWhite);
        px(ctx, ex + (lookShift > 0 ? 1 : 0), ey + 1, 3, 3, eyeCol);
        px(ctx, ex + 1, ey, 1, 1, '#ffffff');
        px(ctx, ex + 2, ey + 2, 1, 1, '#ffffff');
        px(ctx, sideView ? ex - 1 : ex, ey + 4, 2, 1, blushCol);
      } else {
        px(ctx, ex, ey, 3, 3, eyeIris);
        px(ctx, ex + (lookShift > 0 ? 1 : 0), ey + 1, 2, 2, eyeCol);
        px(ctx, ex, ey, 1, 1, '#ffffff');
        px(ctx, ex - 1, ey - 1, 4, 1, bodyTones.deep);
      }
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      const bShift = Math.round(breathY * 0.5);
      // Đuôi & quạt lông thoi lớn nằm bẹp sát đất bên trái
      drawTaperedSeg(ctx, 29, 45 + bShift, 18, 48, 2.8, 1.7, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, 18, 48, 8, 49, 1.7, 1.0, bodyTones, false, stripeDark);
      drawOrganicBlob(ctx, 8, 49, 6.0, 2.2, plumeTones);
      px(ctx, 4, 48, 5, 1, bodyTones.mid);
      px(ctx, 3, 49, 3, 1, plumeGold);

      // Chân xa tối 21% duỗi ngang sát đáy y = 52
      drawTaperedSeg(ctx, 40, 46, 48, 50, 2.6, 1.4, bodyTones, true);
      px(ctx, 47, 50, 5, 2, bodyTones.farMid);
      px(ctx, 50, 48, 2, 2, shadeHex(sickleCol, 0.79));

      // Thân phủ lông vũ nằm nghiêng sát đất (4 sắc độ)
      drawOrganicBlob(ctx, 39, 45 + bShift, 13, 6.4, bodyTones);
      drawOrganicBlob(ctx, 39, 48 + bShift, 9.5, 3.2, bellyTones, { noRim: true });
      // Cánh tay lông vũ buông trên sườn
      drawOrganicBlob(ctx, 43, 46 + bShift, 6.2, 3.0, plumeTones);
      px(ctx, 40, 45 + bShift, 5, 1, bodyTones.rim);
      px(ctx, 38, 47 + bShift, 4, 1, plumeGold);
      drawElemSparks(35, 39 + bShift, 8, 47);

      // Chân gần gập sát đất + móng vuốt khủng khiếp
      drawTaperedSeg(ctx, 34, 46, 40, 50, 3.0, 1.5, bodyTones, false);
      px(ctx, 39, 50, 5, 2, bodyTones.mid);
      px(ctx, 42, 47, 3, 2, sickleCol);
      px(ctx, 44, 48, 1, 2, sickleTip);

      // Bờm cổ lông vũ, đầu & mào quạt gục xuống đất bên phải
      drawTaperedSeg(ctx, 49, 44 + bShift, 56, 46, 3.5, 2.8, bodyTones, false);
      drawOrganicBlob(ctx, 51, 44 + bShift, 4.0, 3.4, plumeTones, { noRim: true });
      drawOrganicBlob(ctx, 59, 46, isBaby ? 5.8 : 5.4, isBaby ? 4.8 : 4.2, bodyTones);
      px(ctx, 52, 40, 7, 3, plumeTones.base);
      px(ctx, 53, 39, 5, 1, plumeTones.rim);
      // Mõm nằm ngang sát đất
      const snoutLen = isBaby ? 7 : 10;
      px(ctx, 63, 45, snoutLen, 3, bodyTones.base);
      px(ctx, 63, 45, snoutLen - 1, 1, bodyTones.rim);
      px(ctx, 63, 47, snoutLen, 1, bellyTones.base);
      // Mắt nhắm chữ X
      px(ctx, 58, 45, 1, 1, eyeCol);
      px(ctx, 60, 45, 1, 1, eyeCol);
      px(ctx, 59, 46, 1, 1, eyeCol);
      px(ctx, 58, 47, 1, 1, eyeCol);
      px(ctx, 60, 47, 1, 1, eyeCol);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const legLY = Math.round(clamp(legFar.y, -3, 0));
      const legRY = Math.round(clamp(legNear.y, -3, 0));
      const bobY = Math.round(breathY);
      const atkPush = Math.round(str * 3.0 - ant * 1.5 - rec * 0.8);
      const gx = Math.round(clamp(glanceX * 1.4, -2, 2));
      const gy = Math.round(clamp(glanceY * 0.8, -1, 1));
      const wingFlare = Math.round(str * 4.5 + ant * 2.0);

      // Quạt đuôi hình thoi thấp thoáng phía sau hông
      const tSw = Math.round(tail2.dx * 1.3);
      drawTaperedSeg(ctx, 40, 34 + bobY, 40 + tSw, 22 + bobY, 2.8, 1.3, bodyTones, true, stripeFar);
      drawOrganicBlob(ctx, 40 + tSw, 20 + bobY, 4.6, 2.6, plumeTones, { far: true });

      // Hai chân sau cơ bắp + móng vuốt khủng khiếp chạm sát đáy y = 52 (0px hở đất)
      const drawFrontLeg = (cx, liftY, isLeft) => {
        const fy = 52 + liftY;
        drawOrganicBlob(ctx, cx, 38 + bobY + Math.round(liftY * 0.3), 4.4, 5.2, bodyTones);
        // Lông ống đùi xếp tầng đặc trưng Deinonychus
        px(ctx, cx - 3, 39 + bobY, 6, 2, bodyTones.mid);
        px(ctx, cx - 1, fy - 9, 3, 8, bodyTones.base);
        px(ctx, cx - 1, fy - 9, 1, 7, bodyTones.rim);
        px(ctx, cx + 1, fy - 8, 1, 7, bodyTones.mid);
        // Bàn chân bám đất ở y = 51..52
        px(ctx, cx - 3, fy - 1, 7, 2, bodyTones.mid);
        px(ctx, cx - 2, fy - 2, 5, 1, bodyTones.base);
        px(ctx, cx - 3, fy, 1, 1, clawCol);
        px(ctx, cx + 3, fy, 1, 1, clawCol);
        // Móng vuốt khủng khiếp vểnh cong sắc bén hướng vào giữa
        const scX = isLeft ? cx + 2 : cx - 4;
        px(ctx, scX, fy - 4, 2, 3, sickleCol);
        px(ctx, isLeft ? scX + 1 : scX - 1, fy - 2, 2, 2, sickleTip);
      };
      drawFrontLeg(32, legLY, true);
      drawFrontLeg(48, legRY, false);

      // Đôi cánh tay lông vũ 3 tầng cong bung rộng hai bên khi vồ tấn công!
      const wY = 32 + bobY - Math.round(wingFlare * 0.4);
      // Cánh trái
      drawOrganicBlob(ctx, 26 - wingFlare, wY, 5.2 + Math.round(wingFlare * 0.45), 4.2, bodyTones, { skewX: -1.5 });
      drawOrganicBlob(ctx, 24 - wingFlare, wY + 2, 4.8 + Math.round(wingFlare * 0.4), 3.0, plumeTones, { skewX: -1.5 });
      px(ctx, 21 - wingFlare, wY + 3, 3, 2, plumeGold);
      px(ctx, 27 - wingFlare, wY + 4, 2, 2, clawCol);
      // Cánh phải
      drawOrganicBlob(ctx, 54 + wingFlare, wY, 5.2 + Math.round(wingFlare * 0.45), 4.2, bodyTones, { skewX: 1.5 });
      drawOrganicBlob(ctx, 56 + wingFlare, wY + 2, 4.8 + Math.round(wingFlare * 0.4), 3.0, plumeTones, { skewX: 1.5 });
      px(ctx, 56 + wingFlare, wY + 3, 3, 2, plumeGold);
      px(ctx, 51 + wingFlare, wY + 4, 2, 2, clawCol);

      // Thân cơ bắp phủ lông 4 sắc độ + bờm cổ xếp lớp
      drawOrganicBlob(ctx, 40, 34 + bobY, isBaby ? 9.2 : 10.0, isBaby ? 8.6 : 9.2, bodyTones);
      drawOrganicBlob(ctx, 40, 36 + bobY, 6.4, 6.0, bellyTones, { noRim: true });
      // Bờm cổ lông vũ san hô - lam ngọc quanh ức
      drawOrganicBlob(ctx, 40, 27 + bobY, isBaby ? 7.2 : 8.0, 3.6, plumeTones, { noRim: true });
      px(ctx, 34, 26 + bobY, 12, 2, bodyTones.rim);
      px(ctx, 36, 29 + bobY, 8, 1, plumeGold);
      drawElemSparks(32, 28 + bobY, 46, 28 + bobY);

      // Cổ chữ S & đầu nhô về trước đè mũi yên (down headOverlay)
      const hx = 40 + gx + Math.round(neck1.dx * 0.4);
      const hy = (isBaby ? 19 : 17) + bobY + atkPush + gy + Math.round(neck1.dy * 0.4);
      drawTaperedSeg(ctx, 40, 27 + bobY, hx, hy + 3, 4.5, 3.7, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 7.4 : 6.6, isBaby ? 6.2 : 5.4, bodyTones);

      // Mào quạt lông vũ san hô rực rỡ trên đỉnh đầu
      const crestH = isBaby ? 4 : (isMale ? 7 : 5);
      px(ctx, hx - 6, hy - 5 - crestH + 3, 12, crestH - 1, plumeTones.base);
      px(ctx, hx - 4, hy - 5 - crestH + 1, 8, 2, plumeTones.rim);
      px(ctx, hx - 2, hy - 5 - crestH, 4, 1, plumeGold);
      if (isMale && !isBaby) {
        px(ctx, hx - 6, hy - 6, 2, 2, plumeGold);
        px(ctx, hx + 4, hy - 6, 2, 2, plumeGold);
      }

      // Đôi mắt
      drawEye(hx - (isBaby ? 6 : 5), hy - 2, gx, false);
      drawEye(hx + 2, hy - 2, gx, false);

      // Mõm nhọn chính diện (mở hàm lộ 2 hàng răng sắc khi tấn công)
      const jawOpen = isAtk && str > 0.25;
      const mw = isBaby ? 7 : 8;
      const mh = jawOpen ? 10 : (isBaby ? 5 : 6);
      px(ctx, hx - Math.floor(mw / 2), hy + 1, mw, mh, bodyTones.base);
      px(ctx, hx - Math.floor(mw / 2) + 1, hy, mw - 2, 2, bodyTones.rim);
      px(ctx, hx - 2, hy + 2, 1, 1, bodyTones.deep);
      px(ctx, hx + 1, hy + 2, 1, 1, bodyTones.deep);
      if (jawOpen) {
        px(ctx, hx - 3, hy + 4, 6, 4, mouthDeep);
        px(ctx, hx - 2, hy + 5, 4, 2, mouthRed);
        px(ctx, hx - 3, hy + 4, 1, 2, toothCol);
        px(ctx, hx + 2, hy + 4, 1, 2, toothCol);
        px(ctx, hx - 1, hy + 4, 1, 1, toothCol);
        px(ctx, hx,     hy + 4, 1, 1, toothCol);
      } else {
        px(ctx, hx - 2, hy + mh, 4, 1, bellyTones.base);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const legLY = Math.round(clamp(legFar.y, -3, 0));
      const legRY = Math.round(clamp(legNear.y, -3, 0));
      const bobY = Math.round(breathY);
      const wingFlare = Math.round(str * 4.0 + ant * 1.8);

      // Hai chân sau chạm sát đáy y = 52 (0px hở đất)
      const drawBackLeg = (cx, liftY, far) => {
        const fy = 52 + liftY;
        const cB = far ? bodyTones.farBase : bodyTones.base;
        const cM = far ? bodyTones.farMid : bodyTones.mid;
        const cD = far ? bodyTones.farDeep : bodyTones.deep;
        drawOrganicBlob(ctx, cx, 38 + bobY + Math.round(liftY * 0.3), 4.4, 5.2, bodyTones, { far });
        px(ctx, cx - 1, fy - 9, 3, 8, cB);
        px(ctx, cx + 1, fy - 8, 1, 7, cM);
        px(ctx, cx - 3, fy - 1, 6, 2, cM);
        px(ctx, cx - 3, fy, 6, 1, cD);
      };
      drawBackLeg(32, legLY, true);
      drawBackLeg(48, legRY, false);

      // Đôi cánh tay lông vũ 3 tầng nhìn từ phía sau
      const wY = 32 + bobY - Math.round(wingFlare * 0.4);
      drawOrganicBlob(ctx, 26 - wingFlare, wY, 5.0 + Math.round(wingFlare * 0.4), 4.2, bodyTones, { far: true });
      drawOrganicBlob(ctx, 24 - wingFlare, wY + 2, 4.4 + Math.round(wingFlare * 0.35), 2.8, plumeTones, { far: true });
      drawOrganicBlob(ctx, 54 + wingFlare, wY, 5.0 + Math.round(wingFlare * 0.4), 4.2, bodyTones, { far: true });
      drawOrganicBlob(ctx, 56 + wingFlare, wY + 2, 4.4 + Math.round(wingFlare * 0.35), 2.8, plumeTones, { far: true });

      // Cổ & đầu nhô cao phía trước (tách biệt hoàn toàn khỏi vùng lưng giữa đặt yên!)
      const hx = 40 + Math.round(clamp(glanceX * 1.2, -2, 2));
      const hy = (isBaby ? 16 : 14) + bobY + Math.round(neck1.dy * 0.4);
      drawTaperedSeg(ctx, 40, 26 + bobY, hx, hy + 2, 4.4, 3.5, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 6.8 : 6.0, isBaby ? 5.6 : 4.8, bodyTones);
      // Mào quạt lông vũ san hô nhìn từ phía sau
      const crestH = isBaby ? 4 : (isMale ? 7 : 5);
      px(ctx, hx - 5, hy - 4 - crestH + 2, 10, crestH, plumeTones.base);
      px(ctx, hx - 3, hy - 4 - crestH + 1, 6, 2, plumeTones.rim);
      px(ctx, hx - 1, hy - 4 - crestH, 2, 1, plumeGold);

      // Thân lưng rộng đặt yên chuẩn ở giữa lưng (y ~ 29..35)
      drawOrganicBlob(ctx, 40, 34 + bobY, isBaby ? 9.2 : 10.0, isBaby ? 8.6 : 9.2, bodyTones);
      // Bờm vai lông vũ + sọc lưng
      px(ctx, 33, 26 + bobY, 14, 2, plumeTones.mid);
      px(ctx, 34, 29 + bobY, 12, 2, stripeDark);
      px(ctx, 33, 33 + bobY, 14, 2, stripeDark);
      if (isMale && !isBaby) {
        px(ctx, 39, 26 + bobY, 2, 9, plumeTones.base);
      }
      drawElemSparks(32, 29 + bobY, 46, 29 + bobY);

      // Đuôi 4 đốt & quạt lông đuôi hình thoi cỡ lớn (tailOverlay đè sau lưng yên)
      const t0x = 40 + Math.round(tail0.dx * 0.6);
      const t1x = 40 + Math.round(tail1.dx * 1.0);
      const t2x = 40 + Math.round(tail2.dx * 1.4);
      const t3x = 40 + Math.round(tail3.dx * 1.8);
      drawTaperedSeg(ctx, 40, 39 + bobY, t0x, 42 + bobY, 3.8, 2.8, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, t0x, 42 + bobY, t1x, 45 + bobY, 2.8, 2.1, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, t1x, 45 + bobY, t2x, 47 + bobY, 2.1, 1.5, bodyTones, false, stripeDark);
      drawOrganicBlob(ctx, t3x, 48 + bobY, 6.0, 2.8, plumeTones);
      px(ctx, t3x - 3, 47 + bobY, 6, 1, bodyTones.mid);
      px(ctx, t3x - 2, 49 + bobY, 4, 1, plumeGold);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    const atkX = Math.round(str * 3.4 - ant * 2.4 - rec * 1.2);
    const atkY = Math.round(str * 1.6 - ant * 1.2 + rec * 0.6);

    // 4.1 CHÂN PHÍA XA (tối hơn 21%, lệch pha ngang +6px về trước so với chân gần, chạm đáy y = 52!)
    const drawSideLeg = (hipX, stepX, liftY, far, isKick) => {
      const cB = far ? bodyTones.farBase : bodyTones.base;
      const cM = far ? bodyTones.farMid : bodyTones.mid;
      const cD = far ? bodyTones.farDeep : bodyTones.deep;
      const cR = far ? bodyTones.farRim : bodyTones.rim;
      const clampedLift = Math.round(clamp(liftY, -5, 0));
      const kickOffX = isKick ? Math.round(str * 5) : 0;
      const kickOffY = isKick ? Math.round(-str * 4) : 0;
      const footX = Math.round(hipX + 1 + stepX + kickOffX);
      const footY = 52 + clampedLift + kickOffY;
      const ankleX = Math.round(hipX - 2 + stepX * 0.45 + kickOffX * 0.5);
      const ankleY = 44 + Math.round((clampedLift + kickOffY) * 0.45);

      // Đùi phủ lông vũ dày đầy uy lực
      drawOrganicBlob(ctx, hipX, 36 + bobY, 5.0, 5.6, bodyTones, { far, skewX: -1.0 });
      // Chùm lông ống đùi xếp bậc thang
      px(ctx, hipX - 4, 38 + bobY, 5, 2, far ? plumeTones.farMid : plumeTones.mid);
      if (!far) {
        px(ctx, hipX - 2, 33 + bobY, 2, 3, stripeDark);
        px(ctx, hipX + 1, 34 + bobY, 2, 2, stripeDark);
      }
      // Cẳng chân trên -> cổ chân lùi sau -> bàn cổ chân mảnh
      drawTaperedSeg(ctx, hipX, 39 + bobY, ankleX, ankleY, 2.7, 1.7, bodyTones, far);
      drawTaperedSeg(ctx, ankleX, ankleY, footX, footY - 1, 1.7, 1.3, bodyTones, far);
      // Bàn chân 2 ngón chịu lực chạm sát đáy y = 52 (footGap = 0)
      px(ctx, footX - 2, footY - 1, 8, 2, cM);
      px(ctx, footX - 1, footY - 1, 6, 1, cB);
      px(ctx, footX - 1, footY - 2, 4, 1, cR);
      px(ctx, footX - 2, footY, 2, 1, cD);
      px(ctx, footX + 5, footY, 2, 1, far ? shadeHex(clawCol, 0.79) : clawCol);

      // MÓNG VUỐT KHỦNG KHIẾP (Terrible Claw) cỡ lớn đặc trưng Deinonychus!
      const scCol = far ? shadeHex(sickleCol, 0.79) : sickleCol;
      const scTip = far ? shadeHex(sickleTip, 0.79) : sickleTip;
      px(ctx, footX + 2, footY - 5, 3, 2, scCol);
      px(ctx, footX + 4, footY - 6, 3, 2, scCol);
      px(ctx, footX + 6, footY - 4, 2, 3, scTip);
    };

    // Chân xa tại hipX = 43 (lệch +6px về trước so với chân gần hipX = 37)
    drawSideLeg(43, clamp(legFar.x, -4.5, 4.5), legFar.y, true, false);

    // 4.2 CÁNH TAY LÔNG VŨ PHÍA XA (tối hơn 21%, lệch trước +5px, bung lên khi tấn công)
    const wingLift = Math.round(-str * 3.5 - ant * 1.5);
    const armY = 32 + bobY + wingLift;
    drawTaperedSeg(ctx, 51, armY, 57, armY + 4, 1.8, 1.2, bodyTones, true);
    drawOrganicBlob(ctx, 53, armY + 3, 4.8, 2.6, plumeTones, { far: true, skewX: -1.5 });
    px(ctx, 57, armY + 4, 2, 2, shadeHex(clawCol, 0.79));

    // 4.3 ĐUÔI 4 ĐỐT + QUẠT LÔNG ĐUÔI HÌNH THOI CỠ LỚN RỰC RỠ (x=33 -> x=3)
    const t0y = 31 + bobY + Math.round(tail0.dy * 0.5);
    const t1y = 29 + bobY + Math.round(tail1.dy * 0.85);
    const t2y = 27 + bobY + Math.round(tail2.dy * 1.15);
    const t3y = 26 + bobY + Math.round(tail3.dy * 1.4);
    drawTaperedSeg(ctx, 33, 31 + bobY, 25, t0y, 3.8, 2.8, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 25, t0y, 17, t1y, 2.8, 2.1, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 17, t1y, 10, t2y, 2.1, 1.4, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 10, t2y, 4,  t3y, 1.4, 0.8, bodyTones, false);
    // Quạt lông đuôi hình thoi 3 tầng xếp lớp (lam ngọc -> san hô đỏ cam -> chóp vàng kem)
    drawOrganicBlob(ctx, 10, t2y, 8.2, 3.8, plumeTones);
    drawOrganicBlob(ctx, 11, t2y, 5.4, 2.2, bodyTones);
    px(ctx, 3, t3y - 1, 5, 2, plumeTones.rim);
    px(ctx, 2, t3y, 3, 1, plumeGold);
    px(ctx, 6, t2y + 2, 6, 1, plumeGold);
    if (elemId) drawElemSparks(3, t3y - 2, 12, t1y - 2);

    // 4.4 THÂN PHỦ LÔNG VŨ — 4 SẮC ĐỘ THỂ TÍCH + BỜM VAI SAN HÔ (0% hình hộp)
    drawOrganicBlob(ctx, 41, 31 + bobY, isBaby ? 10.6 : 11.8, isBaby ? 6.0 : 6.6, bodyTones, { skewX: 1.5 });
    // Bụng xanh băng sáng uốn mềm
    drawOrganicBlob(ctx, 43, 34 + bobY, isBaby ? 7.8 : 8.6, 2.9, bellyTones, { noRim: true, skewX: 1.0 });
    // Sọc lông đậm & điểm nhấn san hô trên sống lưng
    px(ctx, 34, 26 + bobY, 2, 5, stripeDark);
    px(ctx, 38, 25 + bobY, 2, 5, stripeDark);
    px(ctx, 42, 25 + bobY, 2, 5, stripeDark);
    px(ctx, 46, 26 + bobY, 2, 4, stripeDark);
    if (isMale && !isBaby) {
      px(ctx, 36, 24 + bobY, 2, 1, plumeTones.base);
      px(ctx, 40, 24 + bobY, 2, 1, plumeTones.rim);
      px(ctx, 44, 25 + bobY, 2, 1, plumeTones.base);
    }
    drawElemSparks(37, 23 + bobY, 45, 24 + bobY);

    // 4.5 CHÂN PHÍA GẦN (sáng rõ, hipX = 37, tung đá móng vuốt khủng khiếp khi strike, chạm đáy y = 52!)
    drawSideLeg(37, clamp(legNear.x, -4.5, 4.5), legNear.y, false, isAtk && str > 0.35);

    // 4.6 CÁNH TAY LÔNG VŨ 3 TẦNG PHÍA GẦN (cong 3 khớp xếp lớp lông sắc nét + 3 móng quắp!)
    const armFwd = Math.round(str * 2.8);
    // Khớp vai -> khuỷu -> cổ tay
    drawTaperedSeg(ctx, 46, armY, 51 + armFwd, armY + 5, 2.0, 1.3, bodyTones, false);
    // Tầng 1: Lông phủ vai xanh lam ngọc
    drawOrganicBlob(ctx, 47, armY + 2, 5.0, 2.6, bodyTones, { skewX: -1.5 });
    // Tầng 2: Lông cánh trung san hô đỏ cam xếp bậc thang
    drawOrganicBlob(ctx, 46, armY + 4, 5.6, 2.6, plumeTones, { skewX: -2.0 });
    // Tầng 3: Mép lông cánh sơ cấp vàng kem tách ngọn sắc nét
    px(ctx, 41, armY + 4, 3, 2, plumeGold);
    px(ctx, 44, armY + 6, 4, 1, plumeGold);
    px(ctx, 48, armY + 5, 3, 1, plumeTones.rim);
    // 3 móng vuốt sắc bén nhô khỏi cổ tay cánh
    px(ctx, 51 + armFwd, armY + 4, 3, 2, clawCol);
    px(ctx, 53 + armFwd, armY + 5, 2, 2, sickleTip);

    // 4.7 CỔ CHỮ S PHỦ BỜM LÔNG VŨ, MÀO QUẠT SAN HÔ & ĐẦU SĂN MỒI
    const n0x = Math.round(neck0.dx * 0.35 + atkX * 0.45);
    const n0y = Math.round(neck0.dy * 0.35 + atkY * 0.45);
    const hx = (isBaby ? 55 : 56) + atkX + Math.round(neck1.dx * 0.55 + clamp(glanceX * 0.8, -1.5, 1.5));
    const hy = (isBaby ? 19 : 17) + bobY + atkY + Math.round(neck1.dy * 0.55 + clamp(glanceY * 0.6, -1, 1));

    // Cổ chữ S cơ bắp + bờm lông cổ xếp lớp san hô - lam ngọc
    drawTaperedSeg(ctx, 49, 28 + bobY, 52 + n0x, 23 + bobY + n0y, 4.0, 3.2, bodyTones, false);
    drawOrganicBlob(ctx, 50 + n0x, 25 + bobY + n0y, 4.4, 3.6, plumeTones, { skewX: -1.0 });
    px(ctx, 47 + n0x, 23 + bobY + n0y, 4, 2, bodyTones.rim);
    drawTaperedSeg(ctx, 52 + n0x, 23 + bobY + n0y, hx - 1, hy + 2, 3.2, 2.7, bodyTones, false);
    px(ctx, 52 + n0x, 25 + bobY + n0y, 2, 3, bellyTones.base);

    // Hộp sọ thuôn gọn sắc bén (con non tròn đầy dễ thương)
    drawOrganicBlob(ctx, hx, hy, isBaby ? 6.2 : 5.6, isBaby ? 5.2 : 4.4, bodyTones);

    // Mào quạt lông vũ chiến binh san hô tỏa ngược nhiều tầng (biểu tượng Deinonychus!)
    if (isBaby) {
      px(ctx, hx - 5, hy - 6, 6, 3, plumeTones.base);
      px(ctx, hx - 4, hy - 7, 4, 1, plumeGold);
    } else if (isMale) {
      // Con Đực: mào quạt 4 tầng san hô - chóp vàng óng uy nghi
      px(ctx, hx - 9, hy - 5, 9, 2, plumeTones.mid);
      px(ctx, hx - 11, hy - 7, 10, 2, plumeTones.base);
      px(ctx, hx - 9, hy - 9, 8, 2, plumeTones.rim);
      px(ctx, hx - 11, hy - 7, 2, 2, plumeGold);
      px(ctx, hx - 8, hy - 10, 5, 1, plumeGold);
      px(ctx, hx - 7, hy - 3, 5, 2, bodyTones.rim);
    } else {
      // Con Cái: mào lông 2 tầng gọn gàng thanh lịch
      px(ctx, hx - 7, hy - 5, 7, 2, plumeTones.base);
      px(ctx, hx - 8, hy - 7, 6, 2, plumeTones.rim);
      px(ctx, hx - 7, hy - 7, 2, 1, plumeGold);
    }

    // Mắt
    drawEye(hx - (isBaby ? 1 : 0), hy - 2, glanceX, true);

    // 4.8 MÕM SĂN MỒI THUÔN KHỎE (mở hàm rộng lộ 2 hàng răng nanh sắc khi cắn!)
    const jawOpen = isAtk && str > 0.25;
    const sx = hx + (isBaby ? 4 : 4);
    const sy = hy - 1;
    const sLen = isBaby ? 7 : 11;

    if (jawOpen) {
      px(ctx, sx, sy - 2, sLen - 1, 3, bodyTones.base);
      px(ctx, sx + 1, sy - 3, sLen - 3, 1, bodyTones.rim);
      px(ctx, sx + sLen - 2, sy - 1, 2, 2, bodyTones.base);
      px(ctx, sx + sLen - 3, sy - 2, 1, 1, bodyTones.deep);
      px(ctx, sx + 1, sy + 1, 1, 2, toothCol);
      px(ctx, sx + 4, sy + 1, 1, 2, toothCol);
      px(ctx, sx + 7, sy + 1, 1, 1, toothCol);
      px(ctx, sx, sy + 1, sLen - 3, 3, mouthDeep);
      px(ctx, sx + 1, sy + 2, sLen - 4, 2, mouthRed);
      px(ctx, sx, sy + 4, sLen - 2, 2, bodyTones.mid);
      px(ctx, sx + 1, sy + 5, sLen - 3, 1, bellyTones.base);
      px(ctx, sx + 2, sy + 3, 1, 1, toothCol);
      px(ctx, sx + 5, sy + 3, 1, 1, toothCol);
      px(ctx, sx + 8, sy + 3, 1, 1, toothCol);
    } else {
      px(ctx, sx, sy, sLen - 1, 3, bodyTones.base);
      px(ctx, sx + 1, sy - 1, sLen - 3, 1, bodyTones.rim);
      px(ctx, sx + sLen - 2, sy + 1, 2, 2, bodyTones.base);
      px(ctx, sx + sLen - 3, sy, 1, 1, bodyTones.deep);
      px(ctx, sx, sy + 2, sLen - 1, 1, bodyTones.deep);
      px(ctx, sx, sy + 3, sLen - 2, 1, bellyTones.base);
      px(ctx, sx + 2, sy + 2, 1, 1, toothCol);
      if (!isBaby) {
        px(ctx, sx + 5, sy + 2, 1, 1, toothCol);
        px(ctx, sx + 8, sy + 2, 1, 1, toothCol);
      }
    }
  }

  /**
   * Tổng hợp Offscreen 1px Crisp Outline + HitFlash + Corpse Darken (0% shadowBlur, 0 getImageData)
   */
  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    if (!LIVE_CELL_CTX || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;

    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = pal.outline || '#0b0d12';
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.globalCompositeOperation = 'source-over';
    LIVE_OUT_CTX.globalAlpha = 1;
    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    if (tf.isCorpse || fAlpha > 0) {
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.drawImage(LIVE_OUT, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = tf.isCorpse ? '#090b10' : '#ffffff';
      LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

      LIVE_OUT_CTX.save();
      LIVE_OUT_CTX.globalAlpha = tf.isCorpse ? 0.34 : Math.min(0.90, fAlpha);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 0);
      LIVE_OUT_CTX.restore();
    }

    const yOff = (tf.inWater ? 6 : 4) * tf.totalScale;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH);
  }

  function pxToAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  const DEINONYCHUS_MODEL = {
    id: 'deinonychus',
    name: 'Deinonychus',
    habitat: 'land',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 40,

    // Z-Order 4 hướng: down đầu/mào/bờm cổ đè lên mũi yên; up quạt đuôi hình thoi 4 đốt đè sau lưng yên
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.39,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với tọa độ vẽ 80x54 -> 80x54
    headAnchor: {
      down:  pxToAnchor(40, 17),
      up:    pxToAnchor(40, 14),
      left:  pxToAnchor(CELL_W - 56, 17),
      right: pxToAnchor(56, 17)
    },
    spineAnchor: {
      down:  pxToAnchor(40, 26),
      up:    pxToAnchor(40, 30),
      left:  pxToAnchor(CELL_W - 40, 25),
      right: pxToAnchor(40, 25)
    },
    saddleAnchor: {
      down:  pxToAnchor(40, 26),
      up:    pxToAnchor(40, 30),
      left:  pxToAnchor(CELL_W - 40, 25),
      right: pxToAnchor(40, 25)
    },
    mouthAnchor: {
      down:  pxToAnchor(40, 23),
      up:    pxToAnchor(40, 13),
      left:  pxToAnchor(CELL_W - 70, 18),
      right: pxToAnchor(70, 18)
    },
    muzzleAnchor: {
      down:  pxToAnchor(40, 23),
      up:    pxToAnchor(40, 13),
      left:  pxToAnchor(CELL_W - 70, 18),
      right: pxToAnchor(70, 18)
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (tương thích 100% creature_model_engine.js v1.8.7+)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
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
        tail0: { dx: isWalkA ? -1 : isWalkB ? 1 : 0, dy: isWalkA ? 0.5 : isWalkB ? -0.5 : 0 },
        tail1: { dx: isWalkA ? -1.5 : isWalkB ? 1.5 : 0, dy: isWalkA ? 1.0 : isWalkB ? -1.0 : 0 },
        tail2: { dx: isWalkA ? -2.0 : isWalkB ? 2.0 : 0, dy: isWalkA ? 1.4 : isWalkB ? -1.4 : 0 },
        tail3: { dx: isWalkA ? -2.4 : isWalkB ? 2.4 : 0, dy: isWalkA ? 1.8 : isWalkB ? -1.8 : 0 },
        neck0: { dx: 0, dy: 0 },
        neck1: { dx: 0, dy: 0 },
        legFar: { x: isWalkA ? -4.5 : isWalkB ? 4.5 : 0, y: isWalkA ? -3 : 0 },
        legNear: { x: isWalkA ? 4.5 : isWalkB ? -4.5 : 0, y: isWalkB ? -3 : 0 }
      };
      ctx.save();
      renderDeinonychusPose(ctx, dir, pose, pal);
      ctx.restore();
    },

    /**
     * Render sống động 120-240FPS+ với đôi cánh tay bung 3 pha, quạt đuôi hình thoi 4 đốt & bước chạy lò xo (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, _Shading, _OrganicMotion, fAlpha) {
      if (!LIVE_CELL_CTX) return;
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const neckSegs = org.neckSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const pose = {
        isKO: tf.isKO || tf.isCorpse,
        isBlink: !!(org.blink && org.blink.isBlinking),
        isAtk: tf.isAttacking,
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || { dx: 0, dy: 0 },
        tail2: tailSegs[2] || { dx: 0, dy: 0 },
        tail3: tailSegs[3] || { dx: 0, dy: 0 },
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        neck1: neckSegs[1] || { dx: 0, dy: 0 },
        legFar: limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderDeinonychusPose(LIVE_CELL_CTX, tf.dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[DEINONYCHUS_MODEL.id] = DEINONYCHUS_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);