/**
 * Đường dẫn lưu file: data/models/model_parasaur.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #08 (Nhóm Gốc — Thú Cưỡi Trinh Sát & Thồ Hàng Khởi Đầu)
 * Loài: Parasaurolophus (id: 'parasaur') — Hệ Cạn | SizeTier 2 | Tier Medium | Passive | Khủng Long Mỏ Vịt 4 Chân
 * Chuẩn v1.8.8 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 86x58 -> 92x62px đúng tầm vóc Parasaurolophus trường mình thanh thoát, lưng vòm rộng đặt yên,
 *   cổ cong 2 đốt, đuôi dẹt 3 đốt và mào ống cộng hưởng dài vút ra sau gáy; 0% khối hộp chữ nhật thô.
 * - Phối màu xanh ngọc thảo nguyên (meadow sage) + sọc vàng hổ phách & chóp mào đồng đỏ độc nhất, đổ bóng
 *   4 sắc độ thể tích (rimHighlight -> base -> midShadow -> deep), 2 chân phía xa tối hơn 21% lệch pha 6px.
 * - Dáng đứng 4 chân chuẩn Hadrosaur (chân sau cơ bắp, chân trước thon gọn có móng guốc) chạm sát đáy khung vẽ
 *   (y = 56 -> 0px hở đất ở cả 4 hướng), khóa chuẩn headAnchor / spineAnchor / mouthAnchor 4 hướng.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: mắt to 2 đốm sáng, má hồng, nụ mào nhỏ xinh), dị hình Đực/Cái
 *   (mào ống cộng hưởng dài vút rực rỡ ở con Đực), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 86;
  const CELL_H = 58;
  const DISPLAY_W = 92;
  const DISPLAY_H = 62;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 107, g: 168, b: 130 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 107, g: 168, b: 130 };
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
    const base = baseHex || '#6ba882';
    const rim = rimHex || mixHex(base, '#d6fae2', 0.38);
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
        px(ctx, rowX + 1, rowY, Math.max(2, Math.round(w * 0.42)), 1, cRim);
      }
      if (ny > 0.24 && ny <= 0.60 && w >= 4) {
        px(ctx, rowX, rowY, 2, 1, cDeep);
      }
    }
  }

  /**
   * Vẽ đoạn nối thuôn mượt 4 sắc độ (đuôi dẹt 3 đốt, cổ chữ S, mào ống cộng hưởng & 4 chân)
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
        px(ctx, lx, ly, Math.max(1, Math.round(w * 0.7)), Math.max(1, Math.round(h * 0.5)), stripeColor);
      }
    }
  }

  /**
   * Dựng hình giải phẫu Parasaurolophus HD Pixel Art 2.5D vào khung 86x58
   */
  function renderParasaurPose(ctx, dir, pose, pal) {
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const isMale = pal.gender === 'male' || pal.gender === 'M';
    const elemId = pal.elemId || null;

    // Bảng màu 4 sắc độ xanh ngọc thảo nguyên + mào ống vàng hổ phách + bụng kem cát
    const bodyTones = build4Tones(
      pal.base || '#6ba882',
      pal.rimHighlight || pal.light || '#a8e0b8',
      pal.midShadow || pal.dark || '#427858',
      pal.deepShadow || pal.deep || '#224734'
    );
    const bellyTones = build4Tones(
      pal.belly || '#f2ebcf',
      '#fffdf2',
      mixHex(pal.belly || '#f2ebcf', '#bfb58d', 0.48),
      '#827955'
    );
    const crestTones = build4Tones(
      pal.accent || '#f0b84d',
      pal.accentLight || '#ffe599',
      pal.accentDark || '#bf7c24',
      '#78450f'
    );

    const stripeDark = shadeHex(bodyTones.deep, 0.85);
    const crestTipCol = '#d45a3b';
    const beakCol = '#d9c598';
    const beakDark = '#99845c';
    const hoofCol = '#40362a';
    const hoofFar = '#322a21';
    const blushCol = '#f48e9a';
    const eyeCol = pal.eye || '#12151d';
    const eyeIris = isBaby ? '#12151d' : '#ffcf40';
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
    const neck1 = pose.neck1 || { dx: 0, dy: 0 };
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
      // Đuôi dẹt 3 đốt nằm duỗi sát đất bên trái
      drawTaperedSeg(ctx, 27, 48 + bShift, 16, 51, 4.0, 2.4, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, 16, 51, 6, 53, 2.4, 1.1, bodyTones, false, stripeDark);

      // Chân xa tối 21% duỗi ngang sát đáy y = 56
      drawTaperedSeg(ctx, 37, 49, 32, 54, 3.2, 2.0, bodyTones, true);
      px(ctx, 30, 54, 4, 2, hoofFar);
      drawTaperedSeg(ctx, 56, 49, 63, 54, 2.4, 1.6, bodyTones, true);
      px(ctx, 62, 54, 4, 2, hoofFar);

      // Thân lớn nằm nghiêng sát đất (4 sắc độ)
      drawOrganicBlob(ctx, 43, 46 + bShift, 17, 8.2, bodyTones);
      drawOrganicBlob(ctx, 43, 51 + bShift, 13.5, 3.6, bellyTones, { noRim: true });
      px(ctx, 33, 40 + bShift, 18, 2, crestTones.base);
      px(ctx, 36, 39 + bShift, 12, 1, crestTones.rim);
      drawElemSparks(37, 38 + bShift, 10, 51);

      // Chân gần gập sát đất
      drawTaperedSeg(ctx, 34, 49, 29, 54, 3.6, 2.2, bodyTones, false);
      px(ctx, 27, 54, 5, 2, hoofCol);
      drawTaperedSeg(ctx, 53, 49, 59, 54, 2.6, 1.8, bodyTones, false);
      px(ctx, 58, 54, 4, 2, hoofCol);

      // Cổ cong, đầu & mào ống cộng hưởng gục xuống đất bên phải
      drawTaperedSeg(ctx, 58, 46 + bShift, 66, 48, 3.6, 3.0, bodyTones, false);
      drawOrganicBlob(ctx, 68, 48, isBaby ? 5.6 : 5.2, isBaby ? 4.6 : 4.2, bodyTones);
      // Mào ống cộng hưởng nằm nghiêng ra sau đầu
      const cLen = isBaby ? 4 : (isMale ? 12 : 9);
      drawTaperedSeg(ctx, 68, 45, 68 - cLen, 41, 2.2, 1.3, crestTones, false);
      if (!isBaby) px(ctx, 67 - cLen, 40, 3, 2, crestTipCol);
      // Mỏ vịt nằm ngang
      px(ctx, 72, 47, isBaby ? 6 : 9, 4, bodyTones.base);
      px(ctx, 72 + (isBaby ? 4 : 7), 48, 3, 3, beakCol);
      // Mắt nhắm chữ X
      px(ctx, 68, 47, 1, 1, eyeCol);
      px(ctx, 70, 47, 1, 1, eyeCol);
      px(ctx, 69, 48, 1, 1, eyeCol);
      px(ctx, 68, 49, 1, 1, eyeCol);
      px(ctx, 70, 49, 1, 1, eyeCol);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const lFL = Math.round(clamp(legFF.y, -3, 0));
      const lFR = Math.round(clamp(legNF.y, -3, 0));
      const lRL = Math.round(clamp(legFR.y, -3, 0));
      const lRR = Math.round(clamp(legNR.y, -3, 0));
      const bobY = Math.round(breathY);
      const atkPush = Math.round(str * 3.0 - ant * 1.4 - rec * 0.8);
      const gx = Math.round(clamp(glanceX * 1.4, -2, 2));
      const gy = Math.round(clamp(glanceY * 0.8, -1, 1));

      // Hai chân sau cơ bắp thấp thoáng phía sau (tối hơn 21%)
      drawOrganicBlob(ctx, 29, 39 + bobY + Math.round(lRL * 0.3), 4.2, 5.4, bodyTones, { far: true });
      px(ctx, 27, 43 + lRL, 4, 10, bodyTones.farMid);
      px(ctx, 26, 52 + lRL, 6, 3, hoofFar);
      drawOrganicBlob(ctx, 57, 39 + bobY + Math.round(lRR * 0.3), 4.2, 5.4, bodyTones, { far: true });
      px(ctx, 55, 43 + lRR, 4, 10, bodyTones.farMid);
      px(ctx, 54, 52 + lRR, 6, 3, hoofFar);

      // Thân lớn vạm vỡ 4 sắc độ
      drawOrganicBlob(ctx, 43, 35 + bobY, isBaby ? 11.4 : 12.6, isBaby ? 9.4 : 10.4, bodyTones);
      drawOrganicBlob(ctx, 43, 38 + bobY, 8.2, 6.6, bellyTones, { noRim: true });
      px(ctx, 32, 31 + bobY, 3, 4, crestTones.base);
      px(ctx, 51, 31 + bobY, 3, 4, crestTones.base);
      drawElemSparks(34, 27 + bobY, 50, 27 + bobY);

      // Hai chân trước thon gọn có móng guốc chạm sát đáy y = 56 (0px hở đất!)
      const drawFrontLeg = (cx, liftY) => {
        const fy = 56 + liftY;
        drawTaperedSeg(ctx, cx, 39 + bobY, cx, fy - 3, 2.7, 2.0, bodyTones, false);
        px(ctx, cx - 2, fy - 2, 5, 3, hoofCol);
        px(ctx, cx - 2, fy - 2, 4, 1, beakDark);
      };
      drawFrontLeg(35, lFL);
      drawFrontLeg(51, lFR);

      // Cổ chữ S & ĐẦU MÀO ỐNG CỘNG HƯỞNG (đè lên trước mũi yên khi quay down!)
      const hx = 43 + gx + Math.round(neck1.dx * 0.4);
      const hy = (isBaby ? 20 : 18) + bobY + atkPush + gy + Math.round(neck1.dy * 0.4);
      drawTaperedSeg(ctx, 43, 30 + bobY, hx, hy + 3, 4.8, 3.8, bodyTones, false);
      px(ctx, hx - 2, hy + 4, 4, 5, bellyTones.base);

      // Mào ống cộng hưởng vươn cao chính giữa đỉnh đầu
      const crestH = isBaby ? 4 : (isMale ? 11 : 8);
      drawTaperedSeg(ctx, hx, hy - 3, hx, hy - 3 - crestH, 2.4, 1.5, crestTones, false);
      if (!isBaby) {
        px(ctx, hx - 1, hy - 3 - crestH, 3, 3, crestTipCol);
        px(ctx, hx, hy - 2 - crestH, 1, 2, crestTones.rim);
      }
      if (elemId) drawElemSparks(hx - 2, hy - 3 - crestH, hx + 1, hy - 2 - crestH);

      // Hộp sọ thon hiền hòa
      drawOrganicBlob(ctx, hx, hy, isBaby ? 7.0 : 6.4, isBaby ? 5.8 : 5.2, bodyTones);

      // Đôi mắt hiền hòa
      drawEye(hx - (isBaby ? 6 : 5), hy - 2, gx, false);
      drawEye(hx + 2, hy - 2, gx, false);

      // Mỏ vịt rộng dẹt đặc trưng Hadrosaur
      const mw = isBaby ? 7 : 9;
      px(ctx, hx - Math.floor(mw / 2), hy + 1, mw, 5, bodyTones.base);
      px(ctx, hx - Math.floor(mw / 2) + 1, hy + 4, mw - 2, 3, beakCol);
      px(ctx, hx - Math.floor(mw / 2) + 2, hy + 6, mw - 4, 1, beakDark);
      px(ctx, hx - 2, hy + 2, 1, 1, bodyTones.deep);
      px(ctx, hx + 1, hy + 2, 1, 1, bodyTones.deep);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const lFL = Math.round(clamp(legFF.y, -3, 0));
      const lFR = Math.round(clamp(legNF.y, -3, 0));
      const lRL = Math.round(clamp(legFR.y, -3, 0));
      const lRR = Math.round(clamp(legNR.y, -3, 0));
      const bobY = Math.round(breathY);

      // Hai chân trước phía xa
      px(ctx, 32, 38 + lFL, 4, 14, bodyTones.farMid);
      px(ctx, 31, 51 + lFL, 5, 3, hoofFar);
      px(ctx, 50, 38 + lFR, 4, 14, bodyTones.farMid);
      px(ctx, 50, 51 + lFR, 5, 3, hoofFar);

      // Cổ, đầu & mào ống cộng hưởng vươn cao phía trước (tách biệt hoàn toàn khỏi vùng lưng giữa đặt yên!)
      const hx = 43 + Math.round(clamp(glanceX * 1.2, -2, 2));
      const hy = (isBaby ? 17 : 15) + bobY + Math.round(neck1.dy * 0.4);
      drawTaperedSeg(ctx, 43, 27 + bobY, hx, hy + 2, 4.6, 3.6, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 6.6 : 6.0, isBaby ? 5.2 : 4.6, bodyTones);
      // Mào ống cộng hưởng hướng thẳng về phía sau đỉnh đầu
      const crestH = isBaby ? 4 : (isMale ? 10 : 7);
      drawTaperedSeg(ctx, hx, hy - 2, hx, hy - 2 - crestH, 2.3, 1.5, crestTones, false);
      if (!isBaby) px(ctx, hx - 1, hy - 2 - crestH, 3, 3, crestTipCol);

      // Thân lưng rộng đặt yên chuẩn ở giữa lưng (y ~ 29..36)
      drawOrganicBlob(ctx, 43, 35 + bobY, isBaby ? 11.4 : 12.6, isBaby ? 9.4 : 10.4, bodyTones);
      // Dải sọc vàng hổ phách dọc sống lưng
      px(ctx, 41, 26 + bobY, 4, 14, crestTones.base);
      px(ctx, 42, 26 + bobY, 2, 12, crestTones.rim);
      px(ctx, 34, 30 + bobY, 5, 2, stripeDark);
      px(ctx, 47, 30 + bobY, 5, 2, stripeDark);
      drawElemSparks(35, 29 + bobY, 49, 29 + bobY);

      // Hai chân sau cơ bắp chạm sát đáy y = 56 (0px hở đất!)
      const drawBackLeg = (cx, liftY, far) => {
        const fy = 56 + liftY;
        const cH = far ? hoofFar : hoofCol;
        drawOrganicBlob(ctx, cx, 39 + bobY + Math.round(liftY * 0.3), 4.4, 5.6, bodyTones, { far });
        drawTaperedSeg(ctx, cx, 42 + bobY, cx, fy - 3, 3.2, 2.4, bodyTones, far);
        px(ctx, cx - 3, fy - 2, 6, 3, cH);
      };
      drawBackLeg(34, lRL, true);
      drawBackLeg(52, lRR, false);

      // Đuôi dẹt 3 đốt vươn xuống dưới (tailOverlay đè sau lưng yên)
      const t0x = 43 + Math.round(tail0.dx * 0.6);
      const t1x = 43 + Math.round(tail1.dx * 1.0);
      const t2x = 43 + Math.round(tail2.dx * 1.4);
      drawTaperedSeg(ctx, 43, 41 + bobY, t0x, 45 + bobY, 4.2, 3.0, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, t0x, 45 + bobY, t1x, 49 + bobY, 3.0, 2.0, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, t1x, 49 + bobY, t2x, 52 + bobY, 2.0, 1.1, bodyTones, false);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    const atkX = Math.round(str * 1.8 - ant * 1.8 - rec * 1.0);
    const atkY = Math.round(-str * 2.2 + ant * 1.4 + rec * 0.6);

    // Hàm vẽ 4 chân Hadrosaur (chân sau cực khỏe, chân trước thon dài có móng guốc chạm y = 56!)
    const drawSideLeg = (hipX, hipY, stepX, liftY, far, isFront) => {
      const clampedLift = Math.round(clamp(liftY, -4, 0));
      const footX = Math.round(hipX + (isFront ? 2 : -1) + stepX);
      const footY = 56 + clampedLift;
      const jointX = Math.round(hipX + (isFront ? 1 : -3) + stepX * 0.45);
      const jointY = (isFront ? 46 : 45) + Math.round(clampedLift * 0.45);
      const cH = far ? hoofFar : hoofCol;

      if (isFront) {
        // Vai & chân trước thon linh hoạt
        drawOrganicBlob(ctx, hipX, hipY + bobY, 3.8, 4.8, bodyTones, { far });
        drawTaperedSeg(ctx, hipX, hipY + 3 + bobY, jointX, jointY, 2.5, 1.9, bodyTones, far);
        drawTaperedSeg(ctx, jointX, jointY, footX, footY - 2, 1.9, 1.6, bodyTones, far);
        px(ctx, footX - 2, footY - 2, 5, 3, cH);
      } else {
        // Đùi sau vạm vỡ đặc trưng khủng long mỏ vịt
        drawOrganicBlob(ctx, hipX, hipY + bobY, 5.8, 6.8, bodyTones, { far, skewX: -1.0 });
        if (!far) px(ctx, hipX - 2, hipY - 2 + bobY, 3, 3, stripeDark);
        drawTaperedSeg(ctx, hipX, hipY + 4 + bobY, jointX, jointY, 3.5, 2.3, bodyTones, far);
        drawTaperedSeg(ctx, jointX, jointY, footX, footY - 2, 2.3, 2.0, bodyTones, far);
        px(ctx, footX - 2, footY - 2, 7, 3, cH);
        px(ctx, footX - 1, footY - 2, 5, 1, far ? shadeHex(beakDark, 0.79) : beakDark);
      }
    };

    // 4.1 HAI CHÂN PHÍA XA (tối hơn 21%, lệch pha ngang +6px so với chân gần!)
    drawSideLeg(35, 37, clamp(legFR.x, -4.5, 4.5), legFR.y, true, false);
    drawSideLeg(56, 37, clamp(legFF.x, -4.0, 4.0), legFF.y, true, true);

    // 4.2 ĐUÔI DẸT BẢN RỘNG 3 ĐỐT THON DẦN (x=28 -> x=3)
    const t0y = 33 + bobY + Math.round(tail0.dy * 0.6);
    const t1y = 34 + bobY + Math.round(tail1.dy * 0.9);
    const t2y = 35 + bobY + Math.round(tail2.dy * 1.2);
    drawTaperedSeg(ctx, 28, 33 + bobY, 19, t0y, 5.2, 3.6, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 19, t0y, 11, t1y, 3.6, 2.3, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 11, t1y, 3,  t2y, 2.3, 1.0, bodyTones, false);
    // Dải vàng hổ phách dọc sống đuôi
    px(ctx, 18, t0y - 4, 8, 1, crestTones.base);
    px(ctx, 10, t1y - 3, 7, 1, crestTones.base);
    if (elemId) drawElemSparks(5, t2y - 2, 16, t0y - 4);

    // 4.3 THÂN HADROSAUR VÒM LƯNG THANH THOÁT — 4 SẮC ĐỘ THỂ TÍCH (0% hình hộp)
    // Hông sau nở rộng
    drawOrganicBlob(ctx, 32, 33 + bobY, isBaby ? 10.2 : 11.4, isBaby ? 7.8 : 8.6, bodyTones, { skewX: -1.0 });
    // Thân giữa vòm lưng dài đặt yên
    drawOrganicBlob(ctx, 43, 32 + bobY, isBaby ? 12.2 : 13.6, isBaby ? 7.8 : 8.6, bodyTones, { skewX: 0.5 });
    // Ức trước thon gọn
    drawOrganicBlob(ctx, 53, 34 + bobY, isBaby ? 7.4 : 8.4, isBaby ? 6.6 : 7.4, bodyTones, { skewX: 1.2 });
    // Bụng kem cát uốn cong mượt
    drawOrganicBlob(ctx, 42, 38 + bobY, isBaby ? 12.0 : 13.5, 3.2, bellyTones, { noRim: true });

    // Dải hoa văn vàng hổ phách chạy dọc hông & vằn lưng rừng sâu độc nhất của Parasaur!
    px(ctx, 30, 26 + bobY, 20, 2, crestTones.base);
    px(ctx, 33, 25 + bobY, 14, 1, crestTones.rim);
    px(ctx, 34, 29 + bobY, 3, 4, stripeDark);
    px(ctx, 41, 28 + bobY, 3, 5, stripeDark);
    px(ctx, 48, 29 + bobY, 3, 4, stripeDark);
    drawElemSparks(37, 24 + bobY, 47, 25 + bobY);

    // 4.4 HAI CHÂN PHÍA GẦN (sáng rõ, hipX = 29 & 50, chạm sát đáy y = 56!)
    drawSideLeg(29, 37, clamp(legNR.x, -4.5, 4.5), legNR.y, false, false);
    drawSideLeg(50, 37, clamp(legNF.x, -4.0, 4.0), legNF.y, false, true);

    // 4.5 CỔ CONG CHỮ S 2 ĐỐT, ĐẦU MỎ VỊT & MÀO ỐNG CỘNG HƯỞNG CONG VÚT RA SAU!
    const n0x = Math.round(neck0.dx * 0.35 + atkX * 0.4);
    const n0y = Math.round(neck0.dy * 0.35 + atkY * 0.4);
    const hx = (isBaby ? 64 : 66) + atkX + Math.round(neck1.dx * 0.55 + clamp(glanceX * 0.8, -1.5, 1.5));
    const hy = (isBaby ? 21 : 18) + bobY + atkY + Math.round(neck1.dy * 0.55 + clamp(glanceY * 0.6, -1, 1));

    // Cổ chữ S duyên dáng nối ức -> gáy
    drawTaperedSeg(ctx, 56, 32 + bobY, 60 + n0x, 25 + bobY + n0y, 4.6, 3.6, bodyTones, false);
    drawTaperedSeg(ctx, 60 + n0x, 25 + bobY + n0y, hx - 1, hy + 2, 3.6, 3.1, bodyTones, false);
    // Dải cổ kem dưới yết hầu
    px(ctx, 60 + n0x, 27 + bobY + n0y, 3, 5, bellyTones.base);

    // MÀO ỐNG CỘNG HƯỞNG DÀI CONG VÚT RA SAU GÁY (biểu tượng tuyệt đối của Parasaurolophus!)
    if (isBaby) {
      // Nụ mào ngắn tròn dễ thương ở con Non
      drawTaperedSeg(ctx, hx - 1, hy - 3, hx - 6, hy - 7, 2.3, 1.5, crestTones, false);
      px(ctx, hx - 6, hy - 8, 2, 2, crestTones.rim);
    } else {
      const cLen = isMale ? 16 : 11;
      const cRise = isMale ? 10 : 7;
      // Thân ống mào uốn cong nhẹ từ trán -> vút dài qua sau gáy
      drawTaperedSeg(ctx, hx + 2, hy - 3, hx - Math.round(cLen * 0.5), hy - 3 - Math.round(cRise * 0.6), 2.5, 2.0, crestTones, false);
      drawTaperedSeg(ctx, hx - Math.round(cLen * 0.5), hy - 3 - Math.round(cRise * 0.6), hx - cLen, hy - 3 - cRise, 2.0, 1.4, crestTones, false);
      // Chóp mào đỏ đồng & vệt sáng vàng óng trên lưng ống mào
      px(ctx, hx - cLen - 1, hy - 4 - cRise, 4, 3, crestTipCol);
      px(ctx, hx - Math.round(cLen * 0.6), hy - 5 - Math.round(cRise * 0.6), 5, 1, crestTones.rim);
      // Màng da mảnh nối dưới ống mào với gáy ở con Đực
      if (isMale) {
        px(ctx, hx - 6, hy - 3, 4, 3, bodyTones.mid);
      }
    }
    if (elemId) drawElemSparks(hx - 10, hy - 11, hx - 4, hy - 6);

    // Hộp sọ thon hiền hòa (con non tròn to hơn)
    drawOrganicBlob(ctx, hx, hy, isBaby ? 5.8 : 5.4, isBaby ? 5.0 : 4.4, bodyTones);

    // Mắt
    drawEye(hx - (isBaby ? 1 : 0), hy - 2, glanceX, true);

    // 4.6 MỎ VỊT RỘNG DẸT ĐẶC TRƯNG HADROSAUR (hơi mở hót sóng âm khi attack!)
    const sx = hx + 4;
    const sy = hy;
    const sLen = isBaby ? 7 : 10;
    const calling = isAtk && str > 0.25;

    px(ctx, sx, sy - 1, sLen - 2, 4, bodyTones.base);
    px(ctx, sx + 1, sy - 2, sLen - 4, 1, bodyTones.rim);
    px(ctx, sx + 3, sy, 2, 1, bodyTones.deep); // Lỗ mũi
    // Chóp mỏ vịt dẹt màu sừng ngà
    px(ctx, sx + sLen - 3, sy, 4, 4, beakCol);
    px(ctx, sx + sLen - 2, sy, 2, 1, '#fff5d9');
    px(ctx, sx + sLen - 3, sy + 3, 4, 1, beakDark);
    if (calling) {
      // Mở hàm phát tiếng gọi cảnh báo sóng âm sắc nét (0% shadowBlur)
      px(ctx, sx, sy + 4, sLen - 2, 2, bellyTones.base);
      px(ctx, sx + sLen + 1, sy - 2, 1, 5, crestTones.rim);
      px(ctx, sx + sLen + 2, sy - 3, 1, 7, crestTones.base);
    } else {
      px(ctx, sx, sy + 3, sLen - 3, 2, bellyTones.base);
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

  const PARASAUR_MODEL = {
    id: 'parasaur',
    name: 'Parasaurolophus',
    habitat: 'land',
    weightClass: 'medium',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 46,

    // Z-Order 4 hướng: down đầu/mào ống/cổ đè lên mũi yên; up đuôi dẹt 3 đốt đè sau lưng yên
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với tọa độ vẽ 86x58 -> 92x62
    headAnchor: {
      down:  pxToAnchor(43, 18),
      up:    pxToAnchor(43, 15),
      left:  pxToAnchor(CELL_W - 66, 18),
      right: pxToAnchor(66, 18)
    },
    spineAnchor: {
      down:  pxToAnchor(43, 28),
      up:    pxToAnchor(43, 31),
      left:  pxToAnchor(CELL_W - 42, 25),
      right: pxToAnchor(42, 25)
    },
    saddleAnchor: {
      down:  pxToAnchor(43, 28),
      up:    pxToAnchor(43, 31),
      left:  pxToAnchor(CELL_W - 42, 25),
      right: pxToAnchor(42, 25)
    },
    mouthAnchor: {
      down:  pxToAnchor(43, 24),
      up:    pxToAnchor(43, 14),
      left:  pxToAnchor(CELL_W - 79, 20),
      right: pxToAnchor(79, 20)
    },
    muzzleAnchor: {
      down:  pxToAnchor(43, 24),
      up:    pxToAnchor(43, 14),
      left:  pxToAnchor(CELL_W - 79, 20),
      right: pxToAnchor(79, 20)
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (tương thích 100% creature_model_engine.js v1.8.7+)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
      const stride = isWalkA ? 4.0 : isWalkB ? -4.0 : 0;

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
        tail0: { dx: isWalkA ? -0.8 : isWalkB ? 0.8 : 0, dy: isWalkA ? 0.6 : isWalkB ? -0.6 : 0 },
        tail1: { dx: isWalkA ? -1.4 : isWalkB ? 1.4 : 0, dy: isWalkA ? 1.0 : isWalkB ? -1.0 : 0 },
        tail2: { dx: isWalkA ? -2.0 : isWalkB ? 2.0 : 0, dy: isWalkA ? 1.4 : isWalkB ? -1.4 : 0 },
        neck0: { dx: 0, dy: 0 },
        neck1: { dx: 0, dy: 0 },
        legFR: { x: -stride,        y: isWalkB ? -2.5 : 0 },
        legFF: { x: stride * 0.7,   y: isWalkA ? -2.0 : 0 },
        legNR: { x: stride,         y: isWalkA ? -2.5 : 0 },
        legNF: { x: -stride * 0.7,  y: isWalkB ? -2.0 : 0 }
      };
      ctx.save();
      renderParasaurPose(ctx, dir, pose, pal);
      ctx.restore();
    },

    /**
     * Render sống động 120-240FPS+ với mào ống cộng hưởng, cổ 2 đốt, đuôi 3 đốt & 4 chân vòng cung (0% shadowBlur)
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
        neck1: neckSegs[1] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderParasaurPose(LIVE_CELL_CTX, tf.dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[PARASAUR_MODEL.id] = PARASAUR_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);