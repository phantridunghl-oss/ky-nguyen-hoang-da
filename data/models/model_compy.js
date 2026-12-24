/**
 * Đường dẫn lưu file: data/models/model_compy.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #02 (Nhóm Gốc — Khởi Đầu Thảo Nguyên & Bờ Biển)
 * Loài: Compy / Compsognathus (id: 'compy') — Hệ Cạn | SizeTier 1 | Tier Small | Carnivore | Thú Săn Đàn Mini
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật thuôn dài 64x44 -> 58x40px đúng tầm vóc Compsognathus mảnh khảnh, đuôi roi dài giữ thăng bằng,
 *   cổ chữ S linh hoạt và mõm nhọn săn mồi; 0% khối hộp chữ nhật thô.
 * - Phối màu xanh lục bảo rừng rậm + sọc vằn rừng sâu & khoanh đuôi độc nhất, đổ bóng 4 sắc độ thể tích
 *   (rimHighlight -> base -> midShadow -> deep), chân & tay phía xa tối hơn 21% lệch pha 5px ở góc ngang.
 * - Đáy móng chân 3 ngón chạm sát đáy khung vẽ (y = CELL_H - 2 -> 0px hở đất ở mọi hướng), chuẩn hóa
 *   headAnchor / spineAnchor / mouthAnchor 4 hướng (up yên đặt giữa lưng, down đầu/cổ đè mũi yên).
 * - Hỗ trợ dạng Con Non dễ thương (isBaby: mắt to 2 đốm sáng, má hồng, mõm ngắn tinh nghịch), dị hình Đực/Cái,
 *   hiệu ứng nguyên tố Hỏa/Băng/Lôi/Độc, đòn lao đớp 3 pha, HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 64;
  const CELL_H = 44;
  const DISPLAY_W = 58;
  const DISPLAY_H = 40;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 100, g: 201, b: 91 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 100, g: 201, b: 91 };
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
    const base = baseHex || '#64c95b';
    const rim = rimHex || mixHex(base, '#e4ffad', 0.38);
    const mid = midHex || shadeHex(base, 0.74);
    const deep = deepHex || shadeHex(base, 0.48);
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
   * Vẽ khối hữu cơ 4 sắc độ thể tích theo từng lát ngang (0% khối hộp thô)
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
   * Vẽ đoạn nối thuôn mượt 4 sắc độ (dùng cho đuôi roi, cổ chữ S, đùi và cẳng chân)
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
   * Dựng hình giải phẫu Compy HD Pixel Art 2.5D vào khung 64x44
   */
  function renderCompyPose(ctx, dir, pose, pal) {
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const isMale = pal.gender === 'male' || pal.gender === 'M';
    const elemId = pal.elemId || null;

    // Bảng màu 4 sắc độ xanh lục bảo rừng rậm + vằn rừng đậm + bụng vàng kem
    const bodyTones = build4Tones(
      pal.base || '#64c95b',
      pal.rimHighlight || pal.light || '#a7f08e',
      pal.midShadow || pal.dark || '#3e9442',
      pal.deepShadow || pal.deep || '#225b2d'
    );
    const bellyTones = build4Tones(
      pal.belly || '#eef2c4',
      '#fcffe6',
      mixHex(pal.belly || '#eef2c4', '#b4bf7a', 0.48),
      '#788547'
    );
    const accentTones = build4Tones(
      pal.accent || '#ffe169',
      pal.accentLight || '#fff5ad',
      pal.accentDark || '#d4a12a',
      '#8c6212'
    );

    const stripeDark = shadeHex(bodyTones.deep, 0.85);
    const stripeFar = shadeHex(stripeDark, 0.79);
    const clawCol = '#ece3c8';
    const clawTip = '#5e513e';
    const toothCol = '#ffffff';
    const mouthRed = '#cf3f4a';
    const mouthDeep = '#781b25';
    const blushCol = '#f28b96';
    const eyeCol = pal.eye || '#12151d';
    const eyeIris = isBaby ? '#12151d' : '#ffbf2e';
    const eyeWhite = pal.eyeWhite || '#f9fbff';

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

    // Vẽ vân nguyên tố sắc nét không dùng shadowBlur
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
        // Gờ mày săn mồi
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
      // Đuôi roi dài nằm duỗi sát mặt đất bên trái
      drawTaperedSeg(ctx, 24, 36 + bShift, 14, 39, 2.2, 1.4, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, 14, 39, 5, 41, 1.4, 0.8, bodyTones, false, stripeDark);

      // Chân xa tối 21% duỗi ngang sát đáy (y = 42)
      drawTaperedSeg(ctx, 32, 37, 39, 41, 2.2, 1.3, bodyTones, true);
      px(ctx, 38, 41, 4, 2, bodyTones.farMid);
      px(ctx, 41, 41, 2, 1, clawCol);

      // Thân thon nằm nghiêng bẹt sát đất (4 sắc độ)
      drawOrganicBlob(ctx, 32, 36 + bShift, 10, 5.2, bodyTones);
      drawOrganicBlob(ctx, 32, 39 + bShift, 8, 2.8, bellyTones, { noRim: true });
      px(ctx, 27, 32 + bShift, 2, 3, stripeDark);
      px(ctx, 32, 32 + bShift, 2, 3, stripeDark);
      px(ctx, 36, 33 + bShift, 2, 2, stripeDark);
      drawElemSparks(28, 31 + bShift, 8, 39);

      // Chân gần gập duỗi sát đất
      drawTaperedSeg(ctx, 27, 37, 32, 41, 2.5, 1.4, bodyTones, false);
      px(ctx, 31, 41, 4, 2, bodyTones.mid);
      px(ctx, 34, 41, 2, 1, clawCol);

      // Cổ & đầu gục sát mặt đất bên phải
      drawTaperedSeg(ctx, 40, 35 + bShift, 46, 37, 2.8, 2.4, bodyTones, false);
      drawOrganicBlob(ctx, 49, 37, isBaby ? 5.2 : 4.5, isBaby ? 4.2 : 3.6, bodyTones);
      if (isMale && !isBaby) {
        px(ctx, 46, 32, 4, 2, accentTones.base);
        px(ctx, 47, 31, 2, 1, accentTones.rim);
      }
      // Mõm nhọn gục sát đất
      const snoutLen = isBaby ? 6 : 8;
      px(ctx, 52, 36, snoutLen, 3, bodyTones.base);
      px(ctx, 52, 36, snoutLen - 1, 1, bodyTones.rim);
      px(ctx, 52, 38, snoutLen, 1, bellyTones.base);
      // Mắt nhắm chữ X
      px(ctx, 48, 36, 1, 1, eyeCol);
      px(ctx, 50, 36, 1, 1, eyeCol);
      px(ctx, 49, 37, 1, 1, eyeCol);
      px(ctx, 48, 38, 1, 1, eyeCol);
      px(ctx, 50, 38, 1, 1, eyeCol);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const legLY = Math.round(clamp(legFar.y, -3, 0));
      const legRY = Math.round(clamp(legNear.y, -3, 0));
      const bobY = Math.round(breathY);
      const atkPush = Math.round(str * 2.8 - ant * 1.4 - rec * 0.8);
      const gx = Math.round(clamp(glanceX * 1.4, -2, 2));
      const gy = Math.round(clamp(glanceY * 0.8, -1, 1));

      // Đuôi roi uốn lượn phía sau hông (nhô nhẹ sang bên khi chạy)
      const tSw = Math.round(tail2.dx * 1.2);
      drawTaperedSeg(ctx, 32, 27 + bobY, 32 + tSw, 18 + bobY, 2.2, 1.0, bodyTones, true, stripeFar);

      // Hai chân sau 3 ngón linh hoạt chạm sát đáy y = 42 (0px hở đất)
      const drawFrontLeg = (cx, liftY) => {
        const fy = 42 + liftY;
        // Đùi cơ bắp
        drawOrganicBlob(ctx, cx, 31 + bobY + Math.round(liftY * 0.3), 3.4, 4.2, bodyTones);
        // Cẳng chân mảnh
        px(ctx, cx - 1, fy - 7, 3, 6, bodyTones.base);
        px(ctx, cx - 1, fy - 7, 1, 5, bodyTones.rim);
        px(ctx, cx + 1, fy - 6, 1, 5, bodyTones.mid);
        // Bàn chân 3 ngón + móng sắc chạm y = 42
        px(ctx, cx - 3, fy - 1, 7, 2, bodyTones.mid);
        px(ctx, cx - 2, fy - 2, 5, 1, bodyTones.base);
        px(ctx, cx - 3, fy, 1, 1, clawCol);
        px(ctx, cx,     fy, 1, 1, clawCol);
        px(ctx, cx + 3, fy, 1, 1, clawCol);
      };
      drawFrontLeg(26, legLY);
      drawFrontLeg(38, legRY);

      // Thân mảnh năng động 4 sắc độ
      drawOrganicBlob(ctx, 32, 28 + bobY, isBaby ? 7.5 : 8.2, isBaby ? 7.2 : 7.8, bodyTones);
      drawOrganicBlob(ctx, 32, 30 + bobY, 5.2, 5.2, bellyTones, { noRim: true });
      // Sọc vằn hai bên sườn
      px(ctx, 25, 25 + bobY, 2, 2, stripeDark);
      px(ctx, 37, 25 + bobY, 2, 2, stripeDark);
      drawElemSparks(25, 22 + bobY, 37, 22 + bobY);

      // Hai tay nhỏ có 3 móng quắp trước ngực
      const armLift = Math.round(-str * 2);
      px(ctx, 23, 27 + bobY + armLift, 3, 4, bodyTones.mid);
      px(ctx, 24, 30 + bobY + armLift, 2, 2, clawCol);
      px(ctx, 38, 27 + bobY + armLift, 3, 4, bodyTones.mid);
      px(ctx, 38, 30 + bobY + armLift, 2, 2, clawCol);

      // Cổ chữ S & đầu nhô về trước đè mũi yên (down headOverlay)
      const hx = 32 + gx + Math.round(neck1.dx * 0.4);
      const hy = (isBaby ? 17 : 15) + bobY + atkPush + gy + Math.round(neck1.dy * 0.4);
      drawTaperedSeg(ctx, 32, 24 + bobY, hx, hy + 3, 3.6, 3.0, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 6.6 : 5.8, isBaby ? 5.6 : 4.8, bodyTones);

      // Mào lông đỉnh đầu con Đực / chỏm tơ con Non
      if (isBaby) {
        px(ctx, hx - 2, hy - 6, 4, 2, bodyTones.rim);
      } else if (isMale) {
        px(ctx, hx - 3, hy - 6, 6, 2, accentTones.base);
        px(ctx, hx - 2, hy - 8, 4, 2, accentTones.rim);
        px(ctx, hx - 1, hy - 9, 2, 1, '#ffffff');
      } else {
        px(ctx, hx - 2, hy - 5, 4, 1, bodyTones.rim);
      }

      // Đôi mắt săn mồi (hoặc mắt to 2 đốm sáng khi isBaby)
      drawEye(hx - (isBaby ? 6 : 5), hy - 2, gx, false);
      drawEye(hx + 2, hy - 2, gx, false);

      // Mõm nhọn chính diện (mở há lộ hàm răng sắc khi cắn)
      const jawOpen = isAtk && str > 0.25;
      const mw = isBaby ? 6 : 7;
      const mh = jawOpen ? 8 : (isBaby ? 4 : 5);
      px(ctx, hx - Math.floor(mw / 2), hy + 1, mw, mh, bodyTones.base);
      px(ctx, hx - Math.floor(mw / 2) + 1, hy, mw - 2, 2, bodyTones.rim);
      // Lỗ mũi nhỏ
      px(ctx, hx - 2, hy + 2, 1, 1, bodyTones.deep);
      px(ctx, hx + 1, hy + 2, 1, 1, bodyTones.deep);
      if (jawOpen) {
        px(ctx, hx - 2, hy + 4, 4, 3, mouthDeep);
        px(ctx, hx - 1, hy + 5, 2, 2, mouthRed);
        px(ctx, hx - 2, hy + 4, 1, 1, toothCol);
        px(ctx, hx + 1, hy + 4, 1, 1, toothCol);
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

      // Hai chân sau chạm sát đáy y = 42 (0px hở đất)
      const drawBackLeg = (cx, liftY, far) => {
        const fy = 42 + liftY;
        const cB = far ? bodyTones.farBase : bodyTones.base;
        const cM = far ? bodyTones.farMid : bodyTones.mid;
        const cD = far ? bodyTones.farDeep : bodyTones.deep;
        drawOrganicBlob(ctx, cx, 31 + bobY + Math.round(liftY * 0.3), 3.4, 4.2, bodyTones, { far });
        px(ctx, cx - 1, fy - 7, 3, 6, cB);
        px(ctx, cx + 1, fy - 6, 1, 5, cM);
        px(ctx, cx - 3, fy - 1, 6, 2, cM);
        px(ctx, cx - 3, fy, 6, 1, cD);
      };
      drawBackLeg(26, legLY, true);
      drawBackLeg(38, legRY, false);

      // Cổ & đầu nhô cao phía trước (tách biệt khỏi vùng lưng giữa đặt yên)
      const hx = 32 + Math.round(clamp(glanceX * 1.2, -2, 2));
      const hy = (isBaby ? 15 : 13) + bobY + Math.round(neck1.dy * 0.4);
      drawTaperedSeg(ctx, 32, 22 + bobY, hx, hy + 2, 3.4, 2.8, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 6 : 5.2, isBaby ? 5 : 4.2, bodyTones);
      if (isMale && !isBaby) {
        px(ctx, hx - 3, hy - 5, 6, 2, accentTones.base);
        px(ctx, hx - 2, hy - 7, 4, 2, accentTones.rim);
      }

      // Thân lưng rộng gọn (vùng đặt yên ở giữa lưng y ~ 24..28)
      drawOrganicBlob(ctx, 32, 28 + bobY, isBaby ? 7.5 : 8.2, isBaby ? 7 : 7.8, bodyTones);
      // Sọc vằn sống lưng đặc trưng Compy
      px(ctx, 28, 23 + bobY, 8, 2, stripeDark);
      px(ctx, 27, 27 + bobY, 10, 2, stripeDark);
      px(ctx, 29, 21 + bobY, 6, 1, bodyTones.rim);
      if (isMale && !isBaby) {
        px(ctx, 31, 21 + bobY, 2, 7, accentTones.base);
      }
      drawElemSparks(26, 24 + bobY, 37, 24 + bobY);

      // Đuôi roi 4 đốt uốn lượn mềm từ hông xuống dưới (tailOverlay đè sau yên)
      const t0x = 32 + Math.round(tail0.dx * 0.6);
      const t1x = 32 + Math.round(tail1.dx * 1.0);
      const t2x = 32 + Math.round(tail2.dx * 1.4);
      const t3x = 32 + Math.round(tail3.dx * 1.8);
      drawTaperedSeg(ctx, 32, 32 + bobY, t0x, 35 + bobY, 3.2, 2.4, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, t0x, 35 + bobY, t1x, 38 + bobY, 2.4, 1.8, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, t1x, 38 + bobY, t2x, 40 + bobY, 1.8, 1.2, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, t2x, 40 + bobY, t3x, 41 + bobY, 1.2, 0.7, isMale ? accentTones : bodyTones, false);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    const atkX = Math.round(str * 3.5 - ant * 2.2 - rec * 1.2);
    const atkY = Math.round(str * 1.6 - ant * 1.2 + rec * 0.6);

    // 4.1 CHÂN PHÍA XA (tối hơn 21%, lệch pha ngang +5px về trước so với chân gần, chạm sát đáy y = 42!)
    const drawSideLeg = (hipX, stepX, liftY, far) => {
      const cB = far ? bodyTones.farBase : bodyTones.base;
      const cM = far ? bodyTones.farMid : bodyTones.mid;
      const cD = far ? bodyTones.farDeep : bodyTones.deep;
      const cR = far ? bodyTones.farRim : bodyTones.rim;
      const clampedLift = Math.round(clamp(liftY, -4, 0));
      const footX = Math.round(hipX + 1 + stepX);
      const footY = 42 + clampedLift;
      const ankleX = Math.round(hipX - 2 + stepX * 0.45);
      const ankleY = 36 + Math.round(clampedLift * 0.45);

      // Đùi cơ bắp hình giọt nước
      drawOrganicBlob(ctx, hipX, 29 + bobY, 3.8, 4.4, bodyTones, { far, skewX: -1.0 });
      if (!far) px(ctx, hipX - 1, 27 + bobY, 2, 2, stripeDark);
      // Cẳng chân trên nối đùi -> cổ chân lùi sau (dáng chạy lò xo theropod)
      drawTaperedSeg(ctx, hipX, 32 + bobY, ankleX, ankleY, 2.1, 1.3, bodyTones, far);
      // Bàn cổ chân mảnh xuôi xuống đất
      drawTaperedSeg(ctx, ankleX, ankleY, footX, footY - 1, 1.3, 1.1, bodyTones, far);
      // Bàn chân 3 ngón dài + móng sắc chạm đáy y = 42 (0px hở đất)
      px(ctx, footX - 2, footY - 1, 7, 2, cM);
      px(ctx, footX - 1, footY - 1, 5, 1, cB);
      px(ctx, footX - 1, footY - 2, 3, 1, cR);
      px(ctx, footX - 2, footY, 2, 1, cD);
      px(ctx, footX + 4, footY, 2, 1, far ? shadeHex(clawCol, 0.79) : clawCol);
      px(ctx, footX + 5, footY, 1, 1, clawTip);
    };

    // Chân xa đặt tại hipX = 34 (lệch +5px so với chân gần hipX = 29)
    drawSideLeg(34, clamp(legFar.x, -4, 4), legFar.y, true);

    // 4.2 TAY PHÍA XA (tối hơn 21%, lệch trước +4px)
    const armY = 27 + bobY + Math.round(-str * 1.5);
    drawTaperedSeg(ctx, 41, armY, 45, armY + 3, 1.3, 0.9, bodyTones, true);
    px(ctx, 45, armY + 3, 2, 1, shadeHex(clawCol, 0.79));

    // 4.3 ĐUÔI ROI 4 ĐỐT UỐN SÓNG GIỮ THĂNG BẰNG (từ hông x=26 vươn dài tới x=3)
    const t0y = 26 + bobY + Math.round(tail0.dy * 0.5);
    const t1y = 24 + bobY + Math.round(tail1.dy * 0.85);
    const t2y = 22 + bobY + Math.round(tail2.dy * 1.15);
    const t3y = 21 + bobY + Math.round(tail3.dy * 1.4);
    drawTaperedSeg(ctx, 26, 26 + bobY, 19, t0y, 3.0, 2.2, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 19, t0y, 13, t1y, 2.2, 1.6, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 13, t1y, 7,  t2y, 1.6, 1.1, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 7,  t2y, 3,  t3y, 1.1, 0.7, isMale ? accentTones : bodyTones, false);
    if (elemId) drawElemSparks(4, t3y - 1, 12, t1y - 2);

    // 4.4 THÂN MẢNH NĂNG ĐỘNG — 4 SẮC ĐỘ THỂ TÍCH + SỌC VẰN RỪNG SÂU (0% hình hộp)
    drawOrganicBlob(ctx, 32, 26 + bobY, isBaby ? 8.8 : 9.6, isBaby ? 5.2 : 5.6, bodyTones, { skewX: 1.5 });
    // Bụng vàng kem uốn lượn từ ức tới hông
    drawOrganicBlob(ctx, 34, 29 + bobY, isBaby ? 6.5 : 7.2, 2.6, bellyTones, { noRim: true, skewX: 1.0 });
    // Sọc vằn rừng sâu trên sống lưng (3 sọc bậc thang sắc nét)
    px(ctx, 26, 21 + bobY, 2, 4, stripeDark);
    px(ctx, 30, 20 + bobY, 2, 5, stripeDark);
    px(ctx, 34, 21 + bobY, 2, 4, stripeDark);
    if (isMale && !isBaby) {
      // Dải điểm nhấn vàng óng dọc sống lưng con Đực
      px(ctx, 28, 20 + bobY, 2, 1, accentTones.base);
      px(ctx, 32, 20 + bobY, 2, 1, accentTones.rim);
      px(ctx, 36, 21 + bobY, 2, 1, accentTones.base);
    }
    drawElemSparks(29, 19 + bobY, 36, 20 + bobY);

    // 4.5 CHÂN PHÍA GẦN (sáng rõ, hipX = 29, chạm sát đáy y = 42)
    drawSideLeg(29, clamp(legNear.x, -4, 4), legNear.y, false);

    // 4.6 TAY PHÍA GẦN (3 ngón quắp săn mồi)
    drawTaperedSeg(ctx, 37, armY, 41, armY + 4, 1.5, 1.0, bodyTones, false);
    px(ctx, 41, armY + 3, 2, 2, clawCol);
    px(ctx, 42, armY + 4, 1, 1, clawTip);

    // 4.7 CỔ CHỮ S LINH HOẠT 2 ĐỐT LỆCH PHA & ĐẦU SĂN MỒI
    const n0x = Math.round(neck0.dx * 0.35 + atkX * 0.45);
    const n0y = Math.round(neck0.dy * 0.35 + atkY * 0.45);
    const hx = (isBaby ? 45 : 46) + atkX + Math.round(neck1.dx * 0.55 + clamp(glanceX * 0.8, -1.5, 1.5));
    const hy = (isBaby ? 16 : 14) + bobY + atkY + Math.round(neck1.dy * 0.55 + clamp(glanceY * 0.6, -1, 1));

    // Cổ chữ S cong thanh thoát nối ngực (39, 24) -> giữa cổ -> gáy đầu
    drawTaperedSeg(ctx, 39, 24 + bobY, 42 + n0x, 19 + bobY + n0y, 3.2, 2.5, bodyTones, false);
    drawTaperedSeg(ctx, 42 + n0x, 19 + bobY + n0y, hx - 1, hy + 2, 2.5, 2.2, bodyTones, false);
    // Dải cổ kem dưới yết hầu
    px(ctx, 42 + n0x, 21 + bobY + n0y, 2, 3, bellyTones.base);
    if (isMale && !isBaby) {
      px(ctx, 43 + n0x, 20 + bobY + n0y, 2, 2, accentTones.base);
    }

    // Hộp sọ gọn sắc nét (con non tròn to hơn)
    drawOrganicBlob(ctx, hx, hy, isBaby ? 5.6 : 4.8, isBaby ? 4.8 : 4.0, bodyTones);

    // Mào lông đỉnh đầu phân biệt giới tính & tuổi
    if (isBaby) {
      px(ctx, hx - 2, hy - 6, 4, 2, bodyTones.rim);
      px(ctx, hx - 1, hy - 7, 2, 1, '#ffffff');
    } else if (isMale) {
      px(ctx, hx - 4, hy - 5, 6, 2, accentTones.base);
      px(ctx, hx - 5, hy - 7, 5, 2, accentTones.rim);
      px(ctx, hx - 3, hy - 8, 2, 1, '#ffffff');
    } else {
      px(ctx, hx - 2, hy - 5, 4, 1, bodyTones.rim);
    }

    // Mắt (con non: 2 đốm sáng + má hồng; trưởng thành: mắt vàng hổ phách sắc bén)
    drawEye(hx - (isBaby ? 1 : 0), hy - 2, glanceX, true);

    // 4.8 MÕM NHỌN SĂN MỒI (mở hàm đớp lộ răng trắng sắc & lưỡi đỏ khi tấn công)
    const jawOpen = isAtk && str > 0.25;
    const sx = hx + (isBaby ? 4 : 4);
    const sy = hy - 1;
    const sLen = isBaby ? 6 : 9;

    if (jawOpen) {
      // Hàm trên nâng lên
      px(ctx, sx, sy - 2, sLen - 1, 3, bodyTones.base);
      px(ctx, sx + 1, sy - 3, sLen - 3, 1, bodyTones.rim);
      px(ctx, sx + sLen - 2, sy - 1, 2, 2, bodyTones.base);
      px(ctx, sx + sLen - 3, sy - 2, 1, 1, bodyTones.deep); // Lỗ mũi
      // Răng hàm trên
      px(ctx, sx + 1, sy + 1, 1, 1, toothCol);
      px(ctx, sx + 3, sy + 1, 1, 1, toothCol);
      px(ctx, sx + 5, sy + 1, 1, 1, toothCol);
      // Khoang miệng đỏ + lưỡi
      px(ctx, sx, sy + 1, sLen - 3, 3, mouthDeep);
      px(ctx, sx + 1, sy + 2, sLen - 4, 2, mouthRed);
      // Hàm dưới mở xuống + răng dưới
      px(ctx, sx, sy + 4, sLen - 2, 2, bodyTones.mid);
      px(ctx, sx + 1, sy + 5, sLen - 3, 1, bellyTones.base);
      px(ctx, sx + 2, sy + 3, 1, 1, toothCol);
      px(ctx, sx + 4, sy + 3, 1, 1, toothCol);
    } else {
      // Mõm khép thuôn nhọn tự nhiên (không khối hộp)
      px(ctx, sx, sy, sLen - 1, 3, bodyTones.base);
      px(ctx, sx + 1, sy - 1, sLen - 3, 1, bodyTones.rim);
      px(ctx, sx + sLen - 2, sy + 1, 2, 2, bodyTones.base);
      px(ctx, sx + sLen - 3, sy, 1, 1, bodyTones.deep); // Lỗ mũi
      // Đường ngậm hàm + cằm kem nhạt
      px(ctx, sx, sy + 2, sLen - 1, 1, bodyTones.deep);
      px(ctx, sx, sy + 3, sLen - 2, 1, bellyTones.base);
      px(ctx, sx + 2, sy + 2, 1, 1, toothCol);
      if (!isBaby) px(ctx, sx + 5, sy + 2, 1, 1, toothCol);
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

  const COMPY_MODEL = {
    id: 'compy',
    name: 'Compy',
    habitat: 'land',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 32,

    // Z-Order 4 hướng: down đầu/cổ/mào đè lên mũi yên; up đuôi roi 4 đốt đè sau lưng yên
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với tọa độ vẽ 64x44 -> 58x40
    headAnchor: {
      down:  pxToAnchor(32, 15),
      up:    pxToAnchor(32, 13),
      left:  pxToAnchor(CELL_W - 46, 14),
      right: pxToAnchor(46, 14)
    },
    spineAnchor: {
      down:  pxToAnchor(32, 22),
      up:    pxToAnchor(32, 25),
      left:  pxToAnchor(CELL_W - 31, 21),
      right: pxToAnchor(31, 21)
    },
    saddleAnchor: {
      down:  pxToAnchor(32, 22),
      up:    pxToAnchor(32, 25),
      left:  pxToAnchor(CELL_W - 31, 21),
      right: pxToAnchor(31, 21)
    },
    mouthAnchor: {
      down:  pxToAnchor(32, 20),
      up:    pxToAnchor(32, 12),
      left:  pxToAnchor(CELL_W - 58, 15),
      right: pxToAnchor(58, 15)
    },
    muzzleAnchor: {
      down:  pxToAnchor(32, 20),
      up:    pxToAnchor(32, 12),
      left:  pxToAnchor(CELL_W - 58, 15),
      right: pxToAnchor(58, 15)
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (tương thích 100% creature_model_engine.js v1.8.9+)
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
        legFar: { x: isWalkA ? -4 : isWalkB ? 4 : 0, y: isWalkA ? -3 : 0 },
        legNear: { x: isWalkA ? 4 : isWalkB ? -4 : 0, y: isWalkB ? -3 : 0 }
      };
      ctx.save();
      renderCompyPose(ctx, dir, pose, pal);
      ctx.restore();
    },

    /**
     * Render sống động 120-240FPS+ với sóng đuôi roi 4 đốt, bước chạy lò xo & đòn đớp 3 pha (0% shadowBlur)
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
      renderCompyPose(LIVE_CELL_CTX, tf.dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[COMPY_MODEL.id] = COMPY_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
