/**
 * Đường dẫn lưu file: data/models/model_stego.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #09 (Nhóm Gốc — Pháo Đài Giáp Lưng Thảo Nguyên)
 * Loài: Stegosaurus (id: 'stego') — Hệ Cạn | SizeTier 2 | Tier Medium | Herbivore | Giáp Vảy Kiếm & Đuôi Gai
 * Chuẩn v1.8.8 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 90x60 -> 108x72px đúng tầm vóc Stegosaurus vạm vỡ: lưng vòm cao dựng 2 hàng vảy kiếm ngũ giác
 *   so le 2.5D, đầu nhỏ hạ thấp gặm cỏ, chân sau cao trụ lớn, đuôi gai Thagomizer 4 mũi ngà; 0% khối hộp thô.
 * - Phối màu xanh ô-liu rừng sâu + vảy kiếm cam rực viền vàng gân xương độc nhất, đổ bóng 4 sắc độ thể tích
 *   (rimHighlight -> base -> midShadow -> deep), chân & hàng vảy phía xa tối hơn 21% lệch pha 6px ở góc ngang.
 * - Đòn quật đuôi Thagomizer 3 pha uy lực, đáy 4 bàn chân trụ chạm sát đáy khung vẽ (y = 58 -> 0px hở đất ở
 *   cả 4 hướng), khóa chuẩn headAnchor / spineAnchor / mouthAnchor / muzzleAnchor 4 hướng.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: mắt to 2 đốm sáng, má hồng, vảy lưng bo tròn nhỏ xinh), dị hình
 *   Đực/Cái (vảy kiếm cao rực chóp đỏ đồng ở con Đực), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 90;
  const CELL_H = 60;
  const DISPLAY_W = 108;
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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 107, g: 163, b: 70 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 107, g: 163, b: 70 };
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
    const base = baseHex || '#6ba346';
    const rim = rimHex || mixHex(base, '#dcf7a8', 0.36);
    const mid = midHex || shadeHex(base, 0.72);
    const deep = deepHex || shadeHex(base, 0.44);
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
        px(ctx, rowX + 1, rowY, Math.max(2, Math.round(w * 0.42)), 1, cRim);
      }
      if (ny > 0.24 && ny <= 0.60 && w >= 4) {
        px(ctx, rowX, rowY, 2, 1, cDeep);
      }
    }
  }

  /**
   * Vẽ đoạn nối thuôn mượt 4 sắc độ (đuôi 3 đốt, cổ và 4 chân trụ nặng)
   */
  function drawTaperedSeg(ctx, x0, y0, x1, y1, r0, r1, tones, far, scuteColor) {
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
      if (scuteColor && i > 0 && i < steps && i % 4 === 0) {
        px(ctx, lx, ly, Math.max(1, Math.round(w * 0.65)), Math.max(1, Math.round(h * 0.5)), scuteColor);
      }
    }
  }

  /**
   * Vẽ tấm vảy kiếm ngũ giác Stegosaurus 4 sắc độ (có gân xương & chóp sắc, không khối hộp)
   */
  function drawStegoPlate(ctx, cx, baseY, w, h, plateTones, far, isMale, isBaby) {
    const cR = far ? plateTones.farRim : plateTones.rim;
    const cB = far ? plateTones.farBase : plateTones.base;
    const cM = far ? plateTones.farMid : plateTones.mid;
    const cD = far ? plateTones.farDeep : plateTones.deep;
    const ih = Math.max(3, Math.round(h));
    const iw = Math.max(3, Math.round(w));
    for (let row = 0; row < ih; row++) {
      const t = row / (ih - 1); // 0 = đỉnh, 1 = gốc
      let widthFrac;
      if (isBaby) {
        widthFrac = Math.sin(Math.min(1, t * 0.92 + 0.15) * Math.PI * 0.85);
      } else {
        // Hình ngũ giác / lá kiếm Stegosaurus đặc trưng (nhọn đỉnh, phình rộng ở giữa, thu nhẹ ở gốc)
        widthFrac = t < 0.45 ? (0.25 + (t / 0.45) * 0.75) : (1.0 - ((t - 0.45) / 0.55) * 0.28);
      }
      const rw = Math.max(1, Math.round(iw * widthFrac));
      const rx = Math.round(cx - rw / 2);
      const ry = Math.round(baseY - ih + row);
      let col = cB;
      if (t < 0.22) col = (!far && isMale && !isBaby) ? '#d94d26' : cR;
      else if (t > 0.78) col = cD;
      else if (t > 0.55) col = cM;
      px(ctx, rx, ry, rw, 1, col);
      // Gân sáng mặt vảy
      if (rw >= 4 && t >= 0.22 && t <= 0.65) {
        px(ctx, rx + 1, ry, Math.max(1, Math.round(rw * 0.32)), 1, cR);
      }
    }
  }

  /**
   * Dựng hình giải phẫu Stegosaurus HD Pixel Art 2.5D vào khung 90x60
   */
  function renderStegoPose(ctx, dir, pose, pal) {
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const isMale = pal.gender === 'male' || pal.gender === 'M';
    const elemId = pal.elemId || null;

    // Bảng màu 4 sắc độ xanh ô-liu rừng sâu + vảy kiếm cam rực + bụng kem cát
    const bodyTones = build4Tones(
      pal.base || '#6ba346',
      pal.rimHighlight || pal.light || '#a4db72',
      pal.midShadow || pal.dark || '#46732b',
      pal.deepShadow || pal.deep || '#244215'
    );
    const bellyTones = build4Tones(
      pal.belly || '#e8e2be',
      '#fcf8e3',
      mixHex(pal.belly || '#e8e2be', '#b3ab80', 0.48),
      '#78704b'
    );
    const plateTones = build4Tones(
      pal.accent || '#f08a35',
      pal.accentLight || '#ffd085',
      pal.accentDark || '#b85618',
      '#702e09'
    );

    const scuteDark = shadeHex(bodyTones.deep, 0.85);
    const spikeCol = '#f2ead4';
    const spikeHi = '#ffffff';
    const spikeDark = '#a39576';
    const spikeFar = shadeHex(spikeCol, 0.79);
    const hoofCol = '#40372b';
    const hoofFar = '#322b21';
    const beakCol = '#6b5538';
    const blushCol = '#f48e9a';
    const eyeCol = pal.eye || '#12151d';
    const eyeIris = isBaby ? '#12151d' : '#ffbf2e';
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
    const neck0 = pose.neck0 || { dx: 0, dy: 0 };
    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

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
      }
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      const bShift = Math.round(breathY * 0.5);
      // Đuôi gai Thagomizer nằm duỗi sát đất bên trái
      drawTaperedSeg(ctx, 29, 50 + bShift, 18, 53, 3.8, 2.3, bodyTones, false, scuteDark);
      drawTaperedSeg(ctx, 18, 53, 8, 54, 2.3, 1.3, bodyTones, false, scuteDark);
      // 4 gai Thagomizer nằm nghiêng
      px(ctx, 7, 50, 2, 4, spikeCol);
      px(ctx, 11, 50, 2, 4, spikeCol);
      px(ctx, 4, 53, 4, 2, spikeFar);

      // Hàng vảy lưng phía xa nằm nghiêng
      drawStegoPlate(ctx, 38, 41 + bShift, 7, isBaby ? 6 : 9, plateTones, true, isMale, isBaby);
      drawStegoPlate(ctx, 49, 40 + bShift, 8, isBaby ? 7 : 10, plateTones, true, isMale, isBaby);
      drawStegoPlate(ctx, 60, 42 + bShift, 6, isBaby ? 5 : 8, plateTones, true, isMale, isBaby);

      // Chân xa tối 21% duỗi ngang sát đáy y = 58
      drawTaperedSeg(ctx, 40, 51, 35, 56, 3.6, 2.4, bodyTones, true);
      px(ctx, 32, 56, 5, 2, hoofFar);
      drawTaperedSeg(ctx, 60, 52, 67, 56, 3.0, 2.0, bodyTones, true);
      px(ctx, 66, 56, 5, 2, hoofFar);

      // Thân pháo đài lớn nằm nghiêng bẹt sát đất (4 sắc độ)
      drawOrganicBlob(ctx, 47, 48 + bShift, 19, 8.8, bodyTones);
      drawOrganicBlob(ctx, 47, 53 + bShift, 15, 3.8, bellyTones, { noRim: true });

      // Hàng vảy kiếm phía gần nổi bật
      drawStegoPlate(ctx, 34, 42 + bShift, 7, isBaby ? 6 : 9, plateTones, false, isMale, isBaby);
      drawStegoPlate(ctx, 44, 40 + bShift, 9, isBaby ? 7 : 11, plateTones, false, isMale, isBaby);
      drawStegoPlate(ctx, 55, 41 + bShift, 8, isBaby ? 6 : 10, plateTones, false, isMale, isBaby);
      drawStegoPlate(ctx, 64, 44 + bShift, 6, isBaby ? 5 : 7, plateTones, false, isMale, isBaby);
      drawElemSparks(44, 30 + bShift, 10, 49);

      // Chân gần gập sát đất
      drawTaperedSeg(ctx, 36, 51, 31, 56, 4.0, 2.6, bodyTones, false);
      px(ctx, 29, 56, 5, 2, hoofCol);
      drawTaperedSeg(ctx, 56, 52, 62, 56, 3.2, 2.2, bodyTones, false);
      px(ctx, 61, 56, 5, 2, hoofCol);

      // Đầu nhỏ gục sát mặt đất bên phải
      drawTaperedSeg(ctx, 64, 49 + bShift, 71, 51, 3.2, 2.5, bodyTones, false);
      drawOrganicBlob(ctx, 74, 52, isBaby ? 5.0 : 4.6, isBaby ? 4.2 : 3.6, bodyTones);
      px(ctx, 78, 52, 5, 3, bodyTones.base);
      px(ctx, 81, 53, 3, 2, beakCol);
      // Mắt nhắm chữ X
      px(ctx, 74, 51, 1, 1, eyeCol);
      px(ctx, 76, 51, 1, 1, eyeCol);
      px(ctx, 75, 52, 1, 1, eyeCol);
      px(ctx, 74, 53, 1, 1, eyeCol);
      px(ctx, 76, 53, 1, 1, eyeCol);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const lFL = Math.round(clamp(legFF.y, -2.5, 0));
      const lFR = Math.round(clamp(legNF.y, -2.5, 0));
      const lRL = Math.round(clamp(legFR.y, -2.5, 0));
      const lRR = Math.round(clamp(legNR.y, -2.5, 0));
      const bobY = Math.round(breathY);
      const gx = Math.round(clamp(glanceX * 1.4, -2, 2));
      const gy = Math.round(clamp(glanceY * 0.8, -1, 1));
      const plateH = isBaby ? 7 : (isMale ? 13 : 10);

      // 2 hàng vảy kiếm dựng hai bên sống lưng cao vút phía sau đầu (2.5D)
      drawStegoPlate(ctx, 39, 24 + bobY, 6, plateH, plateTones, true, isMale, isBaby);
      drawStegoPlate(ctx, 51, 24 + bobY, 6, plateH, plateTones, true, isMale, isBaby);
      drawStegoPlate(ctx, 41, 27 + bobY, 6, Math.round(plateH * 0.85), plateTones, false, isMale, isBaby);
      drawStegoPlate(ctx, 49, 27 + bobY, 6, Math.round(plateH * 0.85), plateTones, false, isMale, isBaby);
      if (elemId) drawElemSparks(39, 13 + bobY, 51, 13 + bobY);

      // Hai chân sau trụ lớn phía sau (tối hơn 21%)
      drawOrganicBlob(ctx, 30, 40 + bobY + Math.round(lRL * 0.3), 5.0, 6.4, bodyTones, { far: true });
      px(ctx, 27, 45 + lRL, 6, 10, bodyTones.farMid);
      px(ctx, 26, 54 + lRL, 7, 3, hoofFar);
      drawOrganicBlob(ctx, 60, 40 + bobY + Math.round(lRR * 0.3), 5.0, 6.4, bodyTones, { far: true });
      px(ctx, 57, 45 + lRR, 6, 10, bodyTones.farMid);
      px(ctx, 57, 54 + lRR, 7, 3, hoofFar);

      // Thân pháo đài lớn tròn chắc 4 sắc độ
      drawOrganicBlob(ctx, 45, 35 + bobY, isBaby ? 13.0 : 14.5, isBaby ? 10.6 : 11.8, bodyTones);
      drawOrganicBlob(ctx, 45, 39 + bobY, 9.6, 6.8, bellyTones, { noRim: true });
      px(ctx, 34, 30 + bobY, 3, 3, scuteDark);
      px(ctx, 53, 30 + bobY, 3, 3, scuteDark);

      // Hai chân trước trụ ngắn khỏe chạm sát đáy y = 58 (0px hở đất!)
      const drawFrontPillar = (cx, liftY) => {
        const fy = 58 + liftY;
        drawTaperedSeg(ctx, cx, 40 + bobY, cx, fy - 3, 3.6, 3.0, bodyTones, false);
        px(ctx, cx - 3, fy - 2, 7, 3, hoofCol);
        px(ctx, cx - 2, fy - 2, 5, 1, beakCol);
      };
      drawFrontPillar(35, lFL);
      drawFrontPillar(55, lFR);

      // Cổ & ĐẦU NHỎ HẠ THẤP (đặc trưng Stegosaurus — đè lên trước mũi yên khi quay down!)
      const hx = 45 + gx;
      const hy = (isBaby ? 32 : 31) + bobY + gy + Math.round(str * 2);
      drawTaperedSeg(ctx, 45, 33 + bobY, hx, hy, 4.4, 3.4, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 6.4 : 5.6, isBaby ? 5.4 : 4.6, bodyTones);

      // Đôi mắt
      drawEye(hx - (isBaby ? 5 : 4), hy - 2, gx, false);
      drawEye(hx + 2, hy - 2, gx, false);

      // Mỏ ăn cỏ nhỏ gọn
      px(ctx, hx - 3, hy + 1, 6, 4, bodyTones.base);
      px(ctx, hx - 2, hy + 4, 4, 2, beakCol);
      px(ctx, hx - 2, hy + 2, 1, 1, bodyTones.deep);
      px(ctx, hx + 1, hy + 2, 1, 1, bodyTones.deep);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const lFL = Math.round(clamp(legFF.y, -2.5, 0));
      const lFR = Math.round(clamp(legNF.y, -2.5, 0));
      const lRL = Math.round(clamp(legFR.y, -2.5, 0));
      const lRR = Math.round(clamp(legNR.y, -2.5, 0));
      const bobY = Math.round(breathY);
      const plateH = isBaby ? 7 : (isMale ? 12 : 9);

      // Hai chân trước phía xa
      px(ctx, 32, 40 + lFL, 5, 14, bodyTones.farMid);
      px(ctx, 31, 53 + lFL, 6, 3, hoofFar);
      px(ctx, 53, 40 + lFR, 5, 14, bodyTones.farMid);
      px(ctx, 53, 53 + lFR, 6, 3, hoofFar);

      // Đầu nhỏ nhô nhẹ phía trước cổ (tách biệt hoàn toàn vùng lưng giữa đặt yên!)
      const hx = 45 + Math.round(clamp(glanceX * 1.2, -2, 2));
      const hy = 21 + bobY;
      drawOrganicBlob(ctx, hx, hy, isBaby ? 5.6 : 5.0, isBaby ? 4.4 : 3.8, bodyTones);

      // Thân lưng rộng đặt yên chuẩn ở giữa lưng (y ~ 26..36)
      drawOrganicBlob(ctx, 45, 35 + bobY, isBaby ? 13.0 : 14.5, isBaby ? 10.6 : 11.8, bodyTones);
      // 2 hàng vảy kiếm so le dọc hai bên sống lưng (nhường khe giữa cho yên cưỡi!)
      drawStegoPlate(ctx, 38, 28 + bobY, 6, plateH, plateTones, true, isMale, isBaby);
      drawStegoPlate(ctx, 52, 28 + bobY, 6, plateH, plateTones, true, isMale, isBaby);
      drawStegoPlate(ctx, 39, 34 + bobY, 6, Math.round(plateH * 0.9), plateTones, false, isMale, isBaby);
      drawStegoPlate(ctx, 51, 34 + bobY, 6, Math.round(plateH * 0.9), plateTones, false, isMale, isBaby);
      if (elemId) drawElemSparks(38, 17 + bobY, 52, 17 + bobY);

      // Hai chân sau trụ lớn chạm sát đáy y = 58 (0px hở đất!)
      const drawBackPillar = (cx, liftY, far) => {
        const fy = 58 + liftY;
        const cH = far ? hoofFar : hoofCol;
        drawOrganicBlob(ctx, cx, 40 + bobY + Math.round(liftY * 0.3), 5.0, 6.4, bodyTones, { far });
        drawTaperedSeg(ctx, cx, 44 + bobY, cx, fy - 3, 3.8, 3.0, bodyTones, far);
        px(ctx, cx - 3, fy - 2, 7, 3, cH);
      };
      drawBackPillar(34, lRL, true);
      drawBackPillar(56, lRR, false);

      // Đuôi gai Thagomizer 3 đốt quét ngang khi tấn công (tailOverlay đè sau lưng yên!)
      const sweepX = Math.round(str * 11 - ant * 6);
      const t0x = 45 + Math.round(tail0.dx * 0.7 + sweepX * 0.35);
      const t1x = 45 + Math.round(tail1.dx * 1.1 + sweepX * 0.7);
      const t2x = 45 + Math.round(tail2.dx * 1.5 + sweepX);
      drawTaperedSeg(ctx, 45, 42 + bobY, t0x, 46 + bobY, 4.4, 3.2, bodyTones, false, scuteDark);
      drawTaperedSeg(ctx, t0x, 46 + bobY, t1x, 50 + bobY, 3.2, 2.2, bodyTones, false, scuteDark);
      drawTaperedSeg(ctx, t1x, 50 + bobY, t2x, 53 + bobY, 2.2, 1.3, bodyTones, false);
      // 4 gai Thagomizer xòe 2 bên chóp đuôi
      const spLen = isBaby ? 3 : 6;
      px(ctx, t2x - spLen - 1, 51 + bobY, spLen, 2, spikeCol);
      px(ctx, t2x + 2,         51 + bobY, spLen, 2, spikeCol);
      px(ctx, t1x - spLen,     48 + bobY, spLen - 1, 2, spikeCol);
      px(ctx, t1x + 2,         48 + bobY, spLen - 1, 2, spikeCol);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Đòn quật đuôi Thagomizer 3 pha: hạ đuôi lấy đà -> vung mạnh lên cao đập gai -> giật hồi
    const tailWhipY = Math.round(-str * 11 + ant * 5 + rec * 2);

    // 4.1 HÀNG VẢY KIẾM PHÍA XA (tối hơn 21%, xếp so le +4px với hàng vảy gần -> hiệu ứng 2.5D rõ rệt!)
    const pScale = isBaby ? 0.62 : (isMale ? 1.12 : 0.94);
    drawStegoPlate(ctx, 29, 31 + bobY, 6,  Math.round(8 * pScale),  plateTones, true, isMale, isBaby);
    drawStegoPlate(ctx, 38, 25 + bobY, 8,  Math.round(13 * pScale), plateTones, true, isMale, isBaby);
    drawStegoPlate(ctx, 48, 25 + bobY, 9,  Math.round(14 * pScale), plateTones, true, isMale, isBaby);
    drawStegoPlate(ctx, 57, 29 + bobY, 7,  Math.round(10 * pScale), plateTones, true, isMale, isBaby);
    drawStegoPlate(ctx, 64, 34 + bobY, 5,  Math.round(7 * pScale),  plateTones, true, isMale, isBaby);

    // Hàm vẽ 4 chân trụ nặng Stegosaurus (chân sau cao lớn, chân trước ngắn chắc — chạm sát đáy y = 58!)
    const drawSidePillar = (hipX, hipY, stepX, liftY, far, isFront) => {
      const clampedLift = Math.round(clamp(liftY, -3.5, 0));
      const footX = Math.round(hipX + (isFront ? 1 : -1) + stepX);
      const footY = 58 + clampedLift;
      const midX = Math.round(hipX + (isFront ? 0 : -2) + stepX * 0.45);
      const midY = (isFront ? 49 : 46) + Math.round(clampedLift * 0.45);
      const cH = far ? hoofFar : hoofCol;

      if (isFront) {
        drawOrganicBlob(ctx, hipX, hipY + bobY, 4.8, 5.2, bodyTones, { far });
        drawTaperedSeg(ctx, hipX, hipY + 3 + bobY, midX, midY, 3.4, 2.8, bodyTones, far);
        drawTaperedSeg(ctx, midX, midY, footX, footY - 2, 2.8, 2.6, bodyTones, far);
        px(ctx, footX - 3, footY - 2, 7, 3, cH);
        px(ctx, footX - 2, footY - 2, 5, 1, far ? shadeHex(beakCol, 0.79) : beakCol);
      } else {
        // Chân sau trụ cao đồ sộ nâng hông Stego lên cao!
        drawOrganicBlob(ctx, hipX, hipY + bobY, 6.2, 7.6, bodyTones, { far, skewX: -0.8 });
        if (!far) px(ctx, hipX - 2, hipY - 2 + bobY, 3, 3, scuteDark);
        drawTaperedSeg(ctx, hipX, hipY + 4 + bobY, midX, midY, 4.0, 3.1, bodyTones, far);
        drawTaperedSeg(ctx, midX, midY, footX, footY - 2, 3.1, 2.8, bodyTones, far);
        px(ctx, footX - 3, footY - 2, 8, 3, cH);
        px(ctx, footX - 2, footY - 2, 6, 1, far ? shadeHex(beakCol, 0.79) : beakCol);
      }
    };

    // 4.2 HAI CHÂN PHÍA XA (tối hơn 21%, lệch pha ngang +6px so với chân gần!)
    drawSidePillar(43, 37, clamp(legFR.x, -3.5, 3.5), legFR.y, true, false);
    drawSidePillar(63, 41, clamp(legFF.x, -3.5, 3.5), legFF.y, true, true);

    // 4.3 ĐUÔI 3 ĐỐT & BỘ 4 GAI THAGOMIZER NGÀ SẮC BÉN (x=31 -> x=6)
    const t0y = 35 + bobY + Math.round(tail0.dy * 0.6 + tailWhipY * 0.35);
    const t1y = 37 + bobY + Math.round(tail1.dy * 0.9 + tailWhipY * 0.7);
    const t2y = 39 + bobY + Math.round(tail2.dy * 1.2 + tailWhipY);
    drawTaperedSeg(ctx, 31, 34 + bobY, 22, t0y, 5.2, 3.7, bodyTones, false, scuteDark);
    drawTaperedSeg(ctx, 22, t0y, 14, t1y, 3.7, 2.5, bodyTones, false, scuteDark);
    drawTaperedSeg(ctx, 14, t1y, 7,  t2y, 2.5, 1.4, bodyTones, false);
    // 2 cặp gai Thagomizer (cặp xa tối 21%, cặp gần sáng trắng ngà sắc nhọn!)
    const spH = isBaby ? 3 : 7;
    // Gai xa
    px(ctx, 11, t1y - spH + 1, 2, spH - 1, spikeFar);
    px(ctx, 6,  t2y - spH + 2, 2, spH - 2, spikeFar);
    // Gai gần sắc nét chếch lên
    px(ctx, 13, t1y - spH,     3, spH, spikeCol);
    px(ctx, 13, t1y - spH,     1, spH - 1, spikeHi);
    px(ctx, 15, t1y - spH + 2, 1, spH - 2, spikeDark);
    px(ctx, 8,  t2y - spH + 1, 3, spH - 1, spikeCol);
    px(ctx, 8,  t2y - spH + 1, 1, spH - 2, spikeHi);
    px(ctx, 10, t2y - spH + 3, 1, spH - 3, spikeDark);
    if (elemId) drawElemSparks(7, t2y - spH, 14, t1y - spH);

    // 4.4 THÂN VÒM CAO ĐỒ SỘ — 4 SẮC ĐỘ THỂ TÍCH (hông cao vồng lên, vai hạ thấp — đặc trưng Stegosaurus!)
    // Hông sau cao nhất
    drawOrganicBlob(ctx, 38, 33 + bobY, isBaby ? 11.4 : 12.8, isBaby ? 9.4 : 10.6, bodyTones, { skewX: -1.0 });
    // Thân giữa vòm lưng dày
    drawOrganicBlob(ctx, 49, 34 + bobY, isBaby ? 12.6 : 14.0, isBaby ? 9.2 : 10.2, bodyTones, { skewX: 0.5 });
    // Vai trước hạ thấp vững chắc
    drawOrganicBlob(ctx, 60, 38 + bobY, isBaby ? 8.2 : 9.2, isBaby ? 7.0 : 7.8, bodyTones, { skewX: 1.4 });
    // Bụng kem ấm uốn cong
    drawOrganicBlob(ctx, 48, 42 + bobY, isBaby ? 13.0 : 14.8, 3.4, bellyTones, { noRim: true });
    // Đốm vảy giáp da dọc sườn
    px(ctx, 36, 30 + bobY, 3, 3, scuteDark);
    px(ctx, 43, 29 + bobY, 3, 4, scuteDark);
    px(ctx, 51, 30 + bobY, 3, 3, scuteDark);
    px(ctx, 57, 33 + bobY, 2, 3, scuteDark);

    // 4.5 HÀNG VẢY KIẾM NGŨ GIÁC PHÍA GẦN (xếp dọc sống lưng vòm từ đuôi tới cổ — sáng rực 4 sắc độ!)
    drawStegoPlate(ctx, 24, t0y - 2,   6,  Math.round(7 * pScale),  plateTones, false, isMale, isBaby);
    drawStegoPlate(ctx, 33, 27 + bobY, 8,  Math.round(12 * pScale), plateTones, false, isMale, isBaby);
    drawStegoPlate(ctx, 43, 24 + bobY, 10, Math.round(15 * pScale), plateTones, false, isMale, isBaby);
    drawStegoPlate(ctx, 53, 26 + bobY, 9,  Math.round(13 * pScale), plateTones, false, isMale, isBaby);
    drawStegoPlate(ctx, 62, 32 + bobY, 7,  Math.round(9 * pScale),  plateTones, false, isMale, isBaby);
    if (elemId) drawElemSparks(43, 10 + bobY, 53, 14 + bobY);

    // 4.6 HAI CHÂN PHÍA GẦN (sáng rõ, hipX = 37 & 57, chạm sát đáy y = 58!)
    drawSidePillar(37, 37, clamp(legNR.x, -3.5, 3.5), legNR.y, false, false);
    drawSidePillar(57, 41, clamp(legNF.x, -3.5, 3.5), legNF.y, false, true);

    // 4.7 CỔ VƯƠN THẤP & ĐẦU NHỎ GẶM CỎ ĐẶC TRƯNG STEGOSAURUS
    const n0x = Math.round(neck0.dx * 0.4);
    const hx = (isBaby ? 73 : 75) + n0x + Math.round(clamp(glanceX * 0.8, -1.5, 1.5));
    const hy = (isBaby ? 39 : 38) + bobY + Math.round(clamp(glanceY * 0.6, -1, 1));

    // Cổ hạ thấp vững chắc nối vai -> đầu
    drawTaperedSeg(ctx, 65, 39 + bobY, hx - 2, hy + 1, 4.4, 3.2, bodyTones, false);
    // Hạt vảy giáp nhỏ bảo vệ cổ họng
    px(ctx, 66, 42 + bobY, 4, 2, bellyTones.base);
    // Vảy kiếm mini trên gáy
    drawStegoPlate(ctx, 68, 36 + bobY, 4, isBaby ? 3 : 5, plateTones, false, isMale, isBaby);

    // Hộp sọ nhỏ thon hiền hòa (con non bầu bĩnh hơn chút)
    drawOrganicBlob(ctx, hx, hy, isBaby ? 5.2 : 4.6, isBaby ? 4.4 : 3.6, bodyTones);

    // Mắt
    drawEye(hx - (isBaby ? 1 : 0), hy - 2, glanceX, true);

    // Mỏ ăn cỏ nhỏ gọn thuôn nhọn
    const sx = hx + 4;
    const sy = hy - 1;
    const sLen = isBaby ? 5 : 7;
    px(ctx, sx, sy, sLen - 1, 4, bodyTones.base);
    px(ctx, sx, sy, sLen - 2, 1, bodyTones.rim);
    px(ctx, sx + sLen - 3, sy + 1, 1, 1, bodyTones.deep); // Lỗ mũi
    px(ctx, sx + sLen - 2, sy + 1, 3, 3, beakCol);        // Mỏ sừng gặm cỏ
    px(ctx, sx, sy + 3, sLen - 2, 1, bellyTones.base);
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

  const STEGO_MODEL = {
    id: 'stego',
    name: 'Stegosaurus',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 52,

    // Z-Order 4 hướng: down đầu thấp đè mũi yên; up đuôi gai Thagomizer đè sau lưng yên
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.44,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với tọa độ vẽ 90x60 -> 108x72
    headAnchor: {
      down:  pxToAnchor(45, 31),
      up:    pxToAnchor(45, 21),
      left:  pxToAnchor(CELL_W - 75, 38),
      right: pxToAnchor(75, 38)
    },
    spineAnchor: {
      down:  pxToAnchor(45, 25),
      up:    pxToAnchor(45, 29),
      left:  pxToAnchor(CELL_W - 47, 25),
      right: pxToAnchor(47, 25)
    },
    saddleAnchor: {
      down:  pxToAnchor(45, 25),
      up:    pxToAnchor(45, 29),
      left:  pxToAnchor(CELL_W - 47, 25),
      right: pxToAnchor(47, 25)
    },
    mouthAnchor: {
      down:  pxToAnchor(45, 35),
      up:    pxToAnchor(45, 20),
      left:  pxToAnchor(CELL_W - 85, 39),
      right: pxToAnchor(85, 39)
    },
    muzzleAnchor: {
      down:  pxToAnchor(45, 35),
      up:    pxToAnchor(45, 20),
      left:  pxToAnchor(CELL_W - 85, 39),
      right: pxToAnchor(85, 39)
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (tương thích 100% creature_model_engine.js v1.8.7+)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
      const stride = isWalkA ? 2.6 : isWalkB ? -2.6 : 0;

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
        tail0: { dx: isWalkA ? -0.8 : isWalkB ? 0.8 : 0, dy: isWalkA ? 0.5 : isWalkB ? -0.5 : 0 },
        tail1: { dx: isWalkA ? -1.4 : isWalkB ? 1.4 : 0, dy: isWalkA ? 0.9 : isWalkB ? -0.9 : 0 },
        tail2: { dx: isWalkA ? -2.0 : isWalkB ? 2.0 : 0, dy: isWalkA ? 1.2 : isWalkB ? -1.2 : 0 },
        neck0: { dx: 0, dy: 0 },
        legFR: { x: -stride * 0.75, y: isWalkB ? -2 : 0 },
        legFF: { x: stride * 0.75,  y: isWalkA ? -2 : 0 },
        legNR: { x: stride * 0.75,  y: isWalkA ? -2 : 0 },
        legNF: { x: -stride * 0.75, y: isWalkB ? -2 : 0 }
      };
      ctx.save();
      renderStegoPose(ctx, dir, pose, pal);
      ctx.restore();
    },

    /**
     * Render sống động 120-240FPS+ với 2 hàng vảy so le 2.5D, đuôi gai Thagomizer 3 đốt & 4 chân trụ nặng (0% shadowBlur)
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
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderStegoPose(LIVE_CELL_CTX, tf.dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[STEGO_MODEL.id] = STEGO_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);