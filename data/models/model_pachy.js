/**
 * Đường dẫn lưu file: data/models/model_pachy.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #07 (Nhóm Gốc — Chiến Binh Húc Sọ Thảo Nguyên)
 * Loài: Pachy / Pachycephalosaurus (id: 'pachy') — Hệ Cạn | SizeTier 1 | Tier Small | Herbivore | Hai Chân Húc Sọ
 * Chuẩn v1.8.8 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 72x50 -> 68x47px đúng tầm vóc Pachycephalosaurus săn chắc, thân thùng chắc nịch,
 *   đuôi 3 đốt giữ thăng bằng và vòm sọ xương bóng loáng viền gai xương đặc trưng; 0% khối hộp chữ nhật thô.
 * - Phối màu nâu quế sa thạch (cinnamon-sandstone) + vằn vảy hạt dẻ & vòm sọ ngà bóng độc nhất, đổ bóng
 *   4 sắc độ thể tích (rimHighlight -> base -> midShadow -> deep), chân/tay phía xa tối hơn 21% lệch pha 5px.
 * - Đòn húc sọ 3 pha: cúi rạp cổ chúc thẳng vòm sọ ngà về trước như đầu búa công thành; đáy bàn chân 3 ngón
 *   chạm sát đáy khung vẽ (y = 48 -> 0px hở đất ở cả 4 hướng), khóa chuẩn headAnchor / spineAnchor / mouthAnchor.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: mắt to 2 đốm sáng, má hồng, vòm sọ trơn nhỏ xinh), dị hình Đực/Cái
 *   (vành gai xương dày & sọ cao hơn ở con Đực), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 72;
  const CELL_H = 50;
  const DISPLAY_W = 68;
  const DISPLAY_H = 47;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 196, g: 143, b: 90 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 196, g: 143, b: 90 };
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
    const base = baseHex || '#c48f5a';
    const rim = rimHex || mixHex(base, '#ffe6c2', 0.38);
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
   * Vẽ đoạn nối thuôn mượt 4 sắc độ (đuôi 3 đốt cứng cáp, cổ ramming, đùi & cẳng chân)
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
   * Dựng hình giải phẫu Pachycephalosaurus HD Pixel Art 2.5D vào khung 72x50
   */
  function renderPachyPose(ctx, dir, pose, pal) {
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const isMale = pal.gender === 'male' || pal.gender === 'M';
    const elemId = pal.elemId || null;

    // Bảng màu 4 sắc độ nâu quế sa thạch + bụng kem + vòm sọ xương ngà bóng loáng
    const bodyTones = build4Tones(
      pal.base || '#c48f5a',
      pal.rimHighlight || pal.light || '#f0c48e',
      pal.midShadow || pal.dark || '#8f5d32',
      pal.deepShadow || pal.deep || '#543217'
    );
    const bellyTones = build4Tones(
      pal.belly || '#f2e2c4',
      '#fff9eb',
      mixHex(pal.belly || '#f2e2c4', '#c4ab82', 0.48),
      '#856d49'
    );
    const domeTones = build4Tones(
      pal.accent || '#f5dfb8',
      '#ffffff',
      pal.accentDark || '#c7a471',
      '#826139'
    );

    const bandDark = '#5c3618';
    const hornCol = '#e6d3b1';
    const hornDark = '#8f724d';
    const clawCol = '#473625';
    const beakCol = '#6e4a2b';
    const blushCol = '#f48e9a';
    const eyeCol = pal.eye || '#12151d';
    const eyeIris = isBaby ? '#12151d' : '#ffae2b';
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
    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    // Vẽ điểm nhấn nguyên tố sắc nét (0% shadowBlur)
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
      // Đuôi cứng 3 đốt nằm duỗi bên trái
      drawTaperedSeg(ctx, 24, 42 + bShift, 15, 45, 3.0, 1.8, bodyTones, false, bandDark);
      drawTaperedSeg(ctx, 15, 45, 6, 46, 1.8, 1.0, bodyTones, false, bandDark);

      // Chân xa tối 21% duỗi sát đáy y = 48
      drawTaperedSeg(ctx, 35, 43, 43, 46, 3.0, 1.8, bodyTones, true);
      px(ctx, 42, 46, 5, 2, bodyTones.farMid);
      px(ctx, 46, 47, 2, 1, clawCol);

      // Thân thùng vạm vỡ nằm nghiêng bẹt sát đất (4 sắc độ)
      drawOrganicBlob(ctx, 34, 40 + bShift, 12.5, 6.8, bodyTones);
      drawOrganicBlob(ctx, 34, 44 + bShift, 9.5, 3.4, bellyTones, { noRim: true });
      px(ctx, 27, 35 + bShift, 3, 4, bandDark);
      px(ctx, 33, 34 + bShift, 3, 5, bandDark);
      px(ctx, 39, 35 + bShift, 3, 4, bandDark);
      drawElemSparks(30, 34 + bShift, 41, 34 + bShift);

      // Chân gần gập sát đất
      drawTaperedSeg(ctx, 29, 43, 35, 46, 3.4, 2.0, bodyTones, false);
      px(ctx, 34, 46, 5, 2, bodyTones.mid);
      px(ctx, 38, 47, 2, 1, clawCol);

      // Cổ & đầu vòm sọ gục xuống đất bên phải
      drawTaperedSeg(ctx, 44, 40 + bShift, 51, 41, 3.8, 3.2, bodyTones, false);
      drawOrganicBlob(ctx, 54, 41, 6.2, 4.6, bodyTones);
      // Vòm sọ ngà bóng loáng
      drawOrganicBlob(ctx, 54, 37, isBaby ? 5.2 : 6.0, isBaby ? 3.2 : 4.0, domeTones);
      px(ctx, 52, 34, 4, 1, '#ffffff');
      if (!isBaby) {
        px(ctx, 48, 38, 2, 2, hornCol);
        px(ctx, 49, 36, 2, 1, hornDark);
      }
      // Mõm ngắn tù ăn cỏ
      px(ctx, 59, 41, 6, 4, bodyTones.base);
      px(ctx, 63, 42, 2, 3, beakCol);
      // Mắt nhắm chữ X
      px(ctx, 54, 40, 1, 1, eyeCol);
      px(ctx, 56, 40, 1, 1, eyeCol);
      px(ctx, 55, 41, 1, 1, eyeCol);
      px(ctx, 54, 42, 1, 1, eyeCol);
      px(ctx, 56, 42, 1, 1, eyeCol);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const legLY = Math.round(clamp(legFar.y, -3, 0));
      const legRY = Math.round(clamp(legNear.y, -3, 0));
      const bobY = Math.round(breathY);
      const ramPush = Math.round(str * 4.5 - ant * 1.6 - rec * 0.8);
      const gx = Math.round(clamp(glanceX * 1.4, -2, 2));
      const gy = Math.round(clamp(glanceY * 0.8, -1, 1));

      // Đuôi cứng phía sau hông
      const tSw = Math.round(tail2.dx * 1.0);
      drawTaperedSeg(ctx, 36, 31 + bobY, 36 + tSw, 22 + bobY, 3.0, 1.5, bodyTones, true);

      // Hai chân sau cơ bắp săn chắc chạm sát đáy y = 48 (0px hở đất!)
      const drawFrontLeg = (cx, liftY) => {
        const fy = 48 + liftY;
        drawOrganicBlob(ctx, cx, 35 + bobY + Math.round(liftY * 0.3), 4.2, 5.0, bodyTones);
        px(ctx, cx - 2, fy - 8, 4, 7, bodyTones.base);
        px(ctx, cx - 2, fy - 8, 1, 6, bodyTones.rim);
        px(ctx, cx + 1, fy - 7, 1, 6, bodyTones.mid);
        // Bàn chân 3 ngón chắc khỏe chạm y = 48
        px(ctx, cx - 3, fy - 1, 7, 2, bodyTones.mid);
        px(ctx, cx - 2, fy - 2, 5, 1, bodyTones.base);
        px(ctx, cx - 3, fy, 1, 1, clawCol);
        px(ctx, cx,     fy, 1, 1, clawCol);
        px(ctx, cx + 3, fy, 1, 1, clawCol);
      };
      drawFrontLeg(29, legLY);
      drawFrontLeg(43, legRY);

      // Thân thùng tròn chắc 4 sắc độ
      drawOrganicBlob(ctx, 36, 32 + bobY, isBaby ? 9.4 : 10.2, isBaby ? 8.2 : 8.8, bodyTones);
      drawOrganicBlob(ctx, 36, 34 + bobY, 6.8, 5.8, bellyTones, { noRim: true });
      px(ctx, 27, 29 + bobY, 2, 3, bandDark);
      px(ctx, 43, 29 + bobY, 2, 3, bandDark);
      drawElemSparks(28, 25 + bobY, 42, 25 + bobY);

      // Hai tay nhỏ gọn trước ngực
      px(ctx, 25, 31 + bobY, 3, 4, bodyTones.mid);
      px(ctx, 26, 34 + bobY, 2, 1, clawCol);
      px(ctx, 44, 31 + bobY, 3, 4, bodyTones.mid);
      px(ctx, 44, 34 + bobY, 2, 1, clawCol);

      // Cổ & ĐẦU VÒM SỌ NGÀ (chúc rạp lao thẳng về trước khi húc — đè mũi yên khi quay down!)
      const hx = 36 + gx;
      const hy = (isBaby ? 19 : 18) + bobY + ramPush + gy;
      drawTaperedSeg(ctx, 36, 26 + bobY, hx, hy + 2, 5.0, 4.4, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy + 1, isBaby ? 7.6 : 7.4, isBaby ? 5.8 : 5.2, bodyTones);

      // VÒM SỌ XƯƠNG NGÀ BÓNG LOÁNG (biểu tượng tối thượng Pachycephalosaurus!)
      const domeRx = isBaby ? 6.2 : (isMale ? 7.6 : 6.8);
      const domeRy = isBaby ? 4.2 : (isMale ? 5.6 : 4.8);
      drawOrganicBlob(ctx, hx, hy - 3, domeRx, domeRy, domeTones);
      // Dải phản quang bóng loáng trên đỉnh vòm sọ
      px(ctx, hx - 3, hy - 6, 5, 2, '#ffffff');
      px(ctx, hx - 4, hy - 4, 2, 1, '#ffffff');
      // Vành gai xương (osteoderms) bọc quanh chân vòm sọ
      if (!isBaby) {
        const hornCount = isMale ? 2 : 1;
        px(ctx, hx - 9, hy - 2, 3, 2, hornCol);
        px(ctx, hx + 6, hy - 2, 3, 2, hornCol);
        px(ctx, hx - 8, hy - 5, 2, 2, hornCol);
        px(ctx, hx + 6, hy - 5, 2, 2, hornCol);
        if (hornCount > 1) {
          px(ctx, hx - 9, hy + 1, 2, 2, hornDark);
          px(ctx, hx + 7, hy + 1, 2, 2, hornDark);
        }
      }
      if (elemId) drawElemSparks(hx - 4, hy - 7, hx + 3, hy - 7);

      // Đôi mắt (núp dưới viền sọ chắc chắn)
      drawEye(hx - (isBaby ? 6 : 5), hy, gx, false);
      drawEye(hx + 2, hy, gx, false);

      // Mõm ngắn ăn cỏ tù chắc
      px(ctx, hx - 3, hy + 3, 6, 4, bodyTones.base);
      px(ctx, hx - 2, hy + 5, 4, 2, beakCol);
      px(ctx, hx - 2, hy + 3, 1, 1, bodyTones.deep);
      px(ctx, hx + 1, hy + 3, 1, 1, bodyTones.deep);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const legLY = Math.round(clamp(legFar.y, -3, 0));
      const legRY = Math.round(clamp(legNear.y, -3, 0));
      const bobY = Math.round(breathY);

      // Hai chân sau chạm sát đáy y = 48 (0px hở đất!)
      const drawBackLeg = (cx, liftY, far) => {
        const fy = 48 + liftY;
        const cB = far ? bodyTones.farBase : bodyTones.base;
        const cM = far ? bodyTones.farMid : bodyTones.mid;
        const cD = far ? bodyTones.farDeep : bodyTones.deep;
        drawOrganicBlob(ctx, cx, 35 + bobY + Math.round(liftY * 0.3), 4.2, 5.0, bodyTones, { far });
        px(ctx, cx - 2, fy - 8, 4, 7, cB);
        px(ctx, cx + 1, fy - 7, 1, 6, cM);
        px(ctx, cx - 3, fy - 1, 6, 2, cM);
        px(ctx, cx - 3, fy, 6, 1, cD);
      };
      drawBackLeg(29, legLY, true);
      drawBackLeg(43, legRY, false);

      // Cổ & đầu vòm sọ nhô cao phía trước (tách biệt hoàn toàn khỏi vùng lưng giữa đặt yên!)
      const hx = 36 + Math.round(clamp(glanceX * 1.2, -2, 2));
      const hy = (isBaby ? 15 : 14) + bobY;
      drawTaperedSeg(ctx, 36, 24 + bobY, hx, hy + 2, 4.8, 4.0, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 7.0 : 6.8, isBaby ? 5.2 : 4.8, bodyTones);
      drawOrganicBlob(ctx, hx, hy - 3, isBaby ? 5.6 : (isMale ? 7.0 : 6.2), isBaby ? 3.8 : 4.8, domeTones);
      px(ctx, hx - 2, hy - 6, 4, 2, '#ffffff');
      if (!isBaby) {
        px(ctx, hx - 8, hy - 2, 2, 2, hornCol);
        px(ctx, hx + 6, hy - 2, 2, 2, hornCol);
        px(ctx, hx - 5, hy + 1, 2, 2, hornCol);
        px(ctx, hx + 3, hy + 1, 2, 2, hornCol);
      }

      // Thân lưng rộng đặt yên chuẩn ở giữa lưng (y ~ 27..33)
      drawOrganicBlob(ctx, 36, 32 + bobY, isBaby ? 9.4 : 10.4, isBaby ? 8.2 : 9.0, bodyTones);
      px(ctx, 30, 26 + bobY, 12, 2, bandDark);
      px(ctx, 29, 30 + bobY, 14, 2, bandDark);
      px(ctx, 32, 24 + bobY, 8, 1, bodyTones.rim);
      drawElemSparks(29, 27 + bobY, 41, 27 + bobY);

      // Đuôi cứng 3 đốt uốn nhẹ phía sau (tailOverlay đè sau lưng yên)
      const t0x = 36 + Math.round(tail0.dx * 0.6);
      const t1x = 36 + Math.round(tail1.dx * 1.0);
      const t2x = 36 + Math.round(tail2.dx * 1.4);
      drawTaperedSeg(ctx, 36, 37 + bobY, t0x, 40 + bobY, 3.8, 2.8, bodyTones, false, bandDark);
      drawTaperedSeg(ctx, t0x, 40 + bobY, t1x, 43 + bobY, 2.8, 2.0, bodyTones, false, bandDark);
      drawTaperedSeg(ctx, t1x, 43 + bobY, t2x, 45 + bobY, 2.0, 1.2, bodyTones, false);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Đòn húc sọ 3 pha: lùi lấy đà -> cúi rạp chúc vòm sọ lao mạnh về trước -> giật hồi
    const ramX = Math.round(str * 4.5 - ant * 2.5 - rec * 1.2);
    const ramY = Math.round(str * 5.2 - ant * 1.5 + rec * 0.8);

    // 4.1 CHÂN PHÍA XA (tối hơn 21%, lệch pha ngang +5px về trước so với chân gần, chạm đáy y = 48!)
    const drawSideLeg = (hipX, stepX, liftY, far) => {
      const cB = far ? bodyTones.farBase : bodyTones.base;
      const cM = far ? bodyTones.farMid : bodyTones.mid;
      const cD = far ? bodyTones.farDeep : bodyTones.deep;
      const cR = far ? bodyTones.farRim : bodyTones.rim;
      const clampedLift = Math.round(clamp(liftY, -4, 0));
      const footX = Math.round(hipX + 1 + stepX);
      const footY = 48 + clampedLift;
      const ankleX = Math.round(hipX - 2 + stepX * 0.45);
      const ankleY = 41 + Math.round(clampedLift * 0.45);

      // Đùi dày khỏe chịu lực húc
      drawOrganicBlob(ctx, hipX, 34 + bobY, 5.2, 5.6, bodyTones, { far, skewX: -0.8 });
      if (!far) px(ctx, hipX - 2, 32 + bobY, 3, 2, bandDark);
      // Cẳng chân chắc khỏe
      drawTaperedSeg(ctx, hipX, 37 + bobY, ankleX, ankleY, 2.9, 1.9, bodyTones, far);
      drawTaperedSeg(ctx, ankleX, ankleY, footX, footY - 1, 1.9, 1.6, bodyTones, far);
      // Bàn chân 3 ngón tù chắc chạm sát đáy y = 48 (footGap = 0)
      px(ctx, footX - 2, footY - 1, 8, 2, cM);
      px(ctx, footX - 1, footY - 1, 6, 1, cB);
      px(ctx, footX - 1, footY - 2, 4, 1, cR);
      px(ctx, footX - 2, footY, 2, 1, cD);
      px(ctx, footX + 5, footY, 2, 1, clawCol);
    };

    // Chân xa tại hipX = 39 (lệch +5px về trước so với chân gần hipX = 34)
    drawSideLeg(39, clamp(legFar.x, -4, 4), legFar.y, true);

    // 4.2 TAY PHÍA XA (tối hơn 21%, lệch trước +4px)
    const armY = 31 + bobY;
    drawTaperedSeg(ctx, 46, armY, 50, armY + 3, 1.5, 1.1, bodyTones, true);

    // 4.3 ĐUÔI CỨNG 3 ĐỐT GIỮ THĂNG BẰNG KHI HÚC (x=28 -> x=4)
    const t0y = 29 + bobY + Math.round(tail0.dy * 0.5 - str * 1.8);
    const t1y = 28 + bobY + Math.round(tail1.dy * 0.85 - str * 2.4);
    const t2y = 27 + bobY + Math.round(tail2.dy * 1.15 - str * 3.0);
    drawTaperedSeg(ctx, 28, 30 + bobY, 20, t0y, 4.0, 2.9, bodyTones, false, bandDark);
    drawTaperedSeg(ctx, 20, t0y, 12, t1y, 2.9, 2.0, bodyTones, false, bandDark);
    drawTaperedSeg(ctx, 12, t1y, 5,  t2y, 2.0, 1.1, bodyTones, false, bandDark);
    if (elemId) drawElemSparks(6, t2y - 2, 15, t1y - 2);

    // 4.4 THÂN THÙNG VẠM VỠ — 4 SẮC ĐỘ THỂ TÍCH + DẢI VẢY HẠT DẺ (0% hình hộp)
    drawOrganicBlob(ctx, 36, 29 + bobY, isBaby ? 10.6 : 11.8, isBaby ? 6.8 : 7.6, bodyTones, { skewX: 1.2 });
    // Bụng kem ấm uốn cong mềm
    drawOrganicBlob(ctx, 38, 34 + bobY, isBaby ? 8.2 : 9.0, 3.0, bellyTones, { noRim: true, skewX: 0.8 });
    // Vằn lưng hình thoi hạt dẻ đặc trưng Pachy
    px(ctx, 29, 23 + bobY, 3, 5, bandDark);
    px(ctx, 34, 22 + bobY, 3, 6, bandDark);
    px(ctx, 39, 22 + bobY, 3, 5, bandDark);
    px(ctx, 32, 22 + bobY, 8, 1, bodyTones.rim);
    drawElemSparks(33, 21 + bobY, 41, 21 + bobY);

    // 4.5 CHÂN PHÍA GẦN (sáng rõ, hipX = 34, chạm sát đáy y = 48)
    drawSideLeg(34, clamp(legNear.x, -4, 4), legNear.y, false);

    // 4.6 TAY PHÍA GẦN (gọn gàng áp sát ngực khi húc)
    drawTaperedSeg(ctx, 43, armY, 47, armY + 4, 1.7, 1.2, bodyTones, false);
    px(ctx, 47, armY + 3, 2, 2, clawCol);

    // 4.7 CỔ DÀY CHỊU LỰC & ĐẦU VÒM SỌ NGÀ BÓNG LOÁNG (chúc thẳng về trước khi húc!)
    const n0x = Math.round(neck0.dx * 0.35 + ramX * 0.5);
    const n0y = Math.round(neck0.dy * 0.35 + ramY * 0.45);
    const hx = (isBaby ? 51 : 52) + ramX + Math.round(clamp(glanceX * 0.8, -1.5, 1.5));
    const hy = (isBaby ? 20 : 19) + bobY + ramY + Math.round(clamp(glanceY * 0.6, -1, 1));

    // Cổ chữ S cơ bắp cực dày nối vai -> chẩm sọ
    drawTaperedSeg(ctx, 45, 26 + bobY, 48 + n0x, 22 + bobY + n0y, 4.6, 3.8, bodyTones, false);
    drawTaperedSeg(ctx, 48 + n0x, 22 + bobY + n0y, hx - 2, hy + 1, 3.8, 3.4, bodyTones, false);

    // Hộp sọ nền + gò má
    drawOrganicBlob(ctx, hx, hy + 1, isBaby ? 6.2 : 6.4, isBaby ? 5.0 : 4.8, bodyTones);

    // VÒM SỌ XƯƠNG NGÀ BÓNG LOÁNG (Nghiêng về trước như đầu búa khi strike!)
    const domeOffX = isAtk && str > 0.3 ? 2 : 0;
    const domeOffY = isAtk && str > 0.3 ? -2 : -4;
    const domeRx = isBaby ? 5.2 : (isMale ? 6.8 : 6.0);
    const domeRy = isBaby ? 3.5 : (isMale ? 4.8 : 4.2);
    drawOrganicBlob(ctx, hx + domeOffX, hy + domeOffY, domeRx, domeRy, domeTones, { skewX: isAtk && str > 0.3 ? 1.5 : 0 });
    // Vệt sáng bóng loáng trắng sắc nét trên mặt vòm sọ
    px(ctx, hx + domeOffX - 2, hy + domeOffY - 3, 4, 2, '#ffffff');
    px(ctx, hx + domeOffX + 1, hy + domeOffY - 2, 2, 1, '#ffffff');
    if (isMale && !isBaby) {
      // Vết xước chiến đấu & đường khớp xương mạnh mẽ ở con Đực
      px(ctx, hx + domeOffX - 1, hy + domeOffY, 2, 1, domeTones.mid);
    }

    // Vành gai xương (osteoderm spikes) sau gáy & quanh vành sọ (biểu tượng Pachycephalosaurus!)
    if (!isBaby) {
      px(ctx, hx - 7, hy - 3, 3, 2, hornCol);
      px(ctx, hx - 8, hy - 1, 3, 2, hornCol);
      px(ctx, hx - 6, hy + 1, 2, 2, hornDark);
      if (isMale) {
        px(ctx, hx - 6, hy - 5, 3, 2, hornCol);
        px(ctx, hx - 9, hy - 3, 2, 1, '#ffffff');
        px(ctx, hx - 9, hy,     2, 1, '#ffffff');
      }
    } else {
      // Nụ gai nhỏ tròn dễ thương ở con Non
      px(ctx, hx - 6, hy - 2, 2, 2, hornCol);
    }
    if (elemId) drawElemSparks(hx + domeOffX - 1, hy + domeOffY - 4, hx - 6, hy - 3);

    // Mắt
    drawEye(hx + (isBaby ? 0 : 1), hy - 1, glanceX, true);

    // 4.8 MÕM NGẮN TÙ ĂN CỎ + MỎ SỪNG GỌN CHẮC
    const sx = hx + 5;
    const sy = hy;
    const sLen = isBaby ? 5 : 7;
    px(ctx, sx, sy, sLen, 4, bodyTones.base);
    px(ctx, sx, sy, sLen - 1, 1, bodyTones.rim);
    px(ctx, sx + sLen - 3, sy + 1, 1, 1, bodyTones.deep); // Lỗ mũi
    px(ctx, sx + sLen - 2, sy + 1, 3, 3, beakCol);        // Mỏ sừng ăn cỏ
    px(ctx, sx, sy + 3, sLen - 1, 2, bellyTones.base);    // Cằm kem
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

  const PACHY_MODEL = {
    id: 'pachy',
    name: 'Pachy',
    habitat: 'land',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 36,

    // Z-Order 4 hướng: down đầu/vòm sọ đè lên mũi yên; up đuôi 3 đốt đè sau lưng yên
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với tọa độ vẽ 72x50 -> 68x47
    headAnchor: {
      down:  pxToAnchor(36, 17),
      up:    pxToAnchor(36, 14),
      left:  pxToAnchor(CELL_W - 52, 18),
      right: pxToAnchor(52, 18)
    },
    spineAnchor: {
      down:  pxToAnchor(36, 25),
      up:    pxToAnchor(36, 28),
      left:  pxToAnchor(CELL_W - 35, 23),
      right: pxToAnchor(35, 23)
    },
    saddleAnchor: {
      down:  pxToAnchor(36, 25),
      up:    pxToAnchor(36, 28),
      left:  pxToAnchor(CELL_W - 35, 23),
      right: pxToAnchor(35, 23)
    },
    mouthAnchor: {
      down:  pxToAnchor(36, 23),
      up:    pxToAnchor(36, 13),
      left:  pxToAnchor(CELL_W - 63, 21),
      right: pxToAnchor(63, 21)
    },
    muzzleAnchor: {
      down:  pxToAnchor(36, 23),
      up:    pxToAnchor(36, 13),
      left:  pxToAnchor(CELL_W - 63, 21),
      right: pxToAnchor(63, 21)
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
        tail0: { dx: isWalkA ? -0.6 : isWalkB ? 0.6 : 0, dy: 0 },
        tail1: { dx: isWalkA ? -1.0 : isWalkB ? 1.0 : 0, dy: isBlink ? -0.6 : 0 },
        tail2: { dx: isWalkA ? -1.4 : isWalkB ? 1.4 : 0, dy: isBlink ? -0.9 : 0 },
        neck0: { dx: 0, dy: 0 },
        legFar:  { x: isWalkA ? -3.2 : isWalkB ? 3.2 : 0, y: isWalkA ? -2.5 : 0 },
        legNear: { x: isWalkA ? 3.2 : isWalkB ? -3.2 : 0, y: isWalkB ? -2.5 : 0 }
      };
      ctx.save();
      renderPachyPose(ctx, dir, pose, pal);
      ctx.restore();
    },

    /**
     * Render sống động 120-240FPS+ với vòm sọ bóng loáng, đuôi 3 đốt & đòn húc sọ 3 pha (0% shadowBlur)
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
        legFar: limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderPachyPose(LIVE_CELL_CTX, tf.dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[PACHY_MODEL.id] = PACHY_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);