/**
 * Đường dẫn lưu file: data/models/model_dilo.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #03 (Nhóm Gốc — Khởi Đầu Thảo Nguyên & Bờ Biển)
 * Loài: Dilophosaurus (id: 'dilo') — Hệ Cạn | SizeTier 1 | Tier Small | Carnivore | Khủng Long Phun Độc
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 68x50 -> 64x47px đúng tầm vóc Dilophosaurus nhanh nhẹn (lớn hơn Compy, gọn hơn Raptor),
 *   đuôi dài 4 đốt giữ thăng bằng, cổ chữ S linh hoạt, 0% khối hộp chữ nhật thô.
 * - Phối màu xanh ngọc rừng rậm (jade-teal) + mào đôi song song & diềm cổ cam rực đốm độc lục bảo độc nhất,
 *   đổ bóng 4 sắc độ thể tích (rimHighlight -> base -> midShadow -> deep), chân/tay/mào phía xa tối 21% lệch pha 5px.
 * - Cơ chế bung quạt diềm cổ 3 pha khi cảnh giác/phun độc (isAlert / attack), hàm mở lộ nanh sắc & giọt độc xanh,
 *   đáy bàn chân 3 ngón chạm sát đáy khung vẽ (y = CELL_H - 2 -> 0px hở đất ở cả 4 hướng).
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: mắt to 2 đốm sáng, má hồng, mào đôi nhỏ xinh), dị hình Đực/Cái,
 *   nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 68;
  const CELL_H = 50;
  const DISPLAY_W = 64;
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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 66, g: 158, b: 109 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 66, g: 158, b: 109 };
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
    const base = baseHex || '#429e6d';
    const rim = rimHex || mixHex(base, '#c4ffe0', 0.36);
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
   * Vẽ đoạn nối thuôn mượt 4 sắc độ (đuôi 4 đốt, cổ chữ S, đùi và cẳng chân)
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
   * Dựng hình giải phẫu Dilophosaurus HD Pixel Art 2.5D vào khung 68x50
   */
  function renderDiloPose(ctx, dir, pose, pal) {
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const isMale = pal.gender === 'male' || pal.gender === 'M';
    const elemId = pal.elemId || null;

    // Bảng màu 4 sắc độ xanh ngọc rừng sâu + mào đôi & diềm cổ cam rực
    const bodyTones = build4Tones(
      pal.base || '#429e6d',
      pal.rimHighlight || pal.light || '#7fd9a6',
      pal.midShadow || pal.dark || '#29704c',
      pal.deepShadow || pal.deep || '#15422d'
    );
    const bellyTones = build4Tones(
      pal.belly || '#d8e8c1',
      '#f2fae4',
      mixHex(pal.belly || '#d8e8c1', '#93b07c', 0.48),
      '#5c7849'
    );
    const frillTones = build4Tones(
      pal.accent || '#ff9436',
      pal.accentLight || '#ffd17a',
      pal.accentDark || '#cc521b',
      '#7a230b'
    );

    const stripeDark = shadeHex(bodyTones.deep, 0.85);
    const stripeFar = shadeHex(stripeDark, 0.79);
    const frillRib = '#872410';
    const venomGlow = '#7dff47';
    const venomCore = '#e4ffc7';
    const clawCol = '#ebe3c7';
    const clawTip = '#544937';
    const toothCol = '#ffffff';
    const mouthRed = '#c73a48';
    const mouthDeep = '#6e1925';
    const blushCol = '#f28c98';
    const eyeCol = pal.eye || '#12151d';
    const eyeIris = isBaby ? '#12151d' : '#ffcf38';
    const eyeWhite = pal.eyeWhite || '#f7f9fc';

    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const isAlert = !!pose.isAlert;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const frillOpen = clamp(str * 1.15 + ant * 0.7 + (isAlert ? 0.85 : 0), 0, 1);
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
      // Đuôi dài 4 đốt nằm duỗi sát đất bên trái
      drawTaperedSeg(ctx, 25, 42 + bShift, 15, 45, 2.5, 1.5, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, 15, 45, 5, 47, 1.5, 0.8, bodyTones, false, stripeDark);

      // Chân xa tối 21% duỗi ngang sát đáy y = 48
      drawTaperedSeg(ctx, 34, 43, 42, 47, 2.3, 1.4, bodyTones, true);
      px(ctx, 41, 47, 4, 2, bodyTones.farMid);
      px(ctx, 44, 47, 2, 1, clawCol);

      // Thân thon nằm nghiêng sát đất (4 sắc độ)
      drawOrganicBlob(ctx, 34, 41 + bShift, 11, 5.8, bodyTones);
      drawOrganicBlob(ctx, 34, 44 + bShift, 8.5, 3.0, bellyTones, { noRim: true });
      px(ctx, 29, 36 + bShift, 2, 4, stripeDark);
      px(ctx, 34, 36 + bShift, 2, 4, stripeDark);
      px(ctx, 39, 37 + bShift, 2, 3, stripeDark);
      drawElemSparks(30, 35 + bShift, 8, 45);

      // Chân gần gập sát đất
      drawTaperedSeg(ctx, 29, 43, 34, 47, 2.6, 1.5, bodyTones, false);
      px(ctx, 33, 47, 4, 2, bodyTones.mid);
      px(ctx, 36, 47, 2, 1, clawCol);

      // Cổ & diềm cổ xẹp + đầu gục xuống đất bên phải
      drawTaperedSeg(ctx, 43, 40 + bShift, 49, 42, 3.0, 2.5, bodyTones, false);
      px(ctx, 45, 38, 4, 5, frillTones.mid);
      px(ctx, 46, 39, 2, 3, frillTones.base);
      drawOrganicBlob(ctx, 51, 42, isBaby ? 5.2 : 4.8, isBaby ? 4.4 : 3.8, bodyTones);
      // Mào đôi nhỏ gọn khi gục
      px(ctx, 50, 36, 5, 2, frillTones.base);
      px(ctx, 51, 35, 3, 1, frillTones.rim);
      // Mõm nằm ngang
      const snoutLen = isBaby ? 6 : 9;
      px(ctx, 55, 41, snoutLen, 3, bodyTones.base);
      px(ctx, 55, 41, snoutLen - 1, 1, bodyTones.rim);
      px(ctx, 55, 43, snoutLen, 1, bellyTones.base);
      // Mắt nhắm chữ X
      px(ctx, 50, 41, 1, 1, eyeCol);
      px(ctx, 52, 41, 1, 1, eyeCol);
      px(ctx, 51, 42, 1, 1, eyeCol);
      px(ctx, 50, 43, 1, 1, eyeCol);
      px(ctx, 52, 43, 1, 1, eyeCol);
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

      // Đuôi uốn nhẹ phía sau hông
      const tSw = Math.round(tail2.dx * 1.2);
      drawTaperedSeg(ctx, 34, 32 + bobY, 34 + tSw, 22 + bobY, 2.5, 1.1, bodyTones, true, stripeFar);

      // Hai chân sau 3 ngón chạm sát đáy y = 48 (0px hở đất)
      const drawFrontLeg = (cx, liftY) => {
        const fy = 48 + liftY;
        drawOrganicBlob(ctx, cx, 35 + bobY + Math.round(liftY * 0.3), 3.8, 4.6, bodyTones);
        px(ctx, cx - 1, fy - 8, 3, 7, bodyTones.base);
        px(ctx, cx - 1, fy - 8, 1, 6, bodyTones.rim);
        px(ctx, cx + 1, fy - 7, 1, 6, bodyTones.mid);
        // Bàn chân 3 ngón + móng sắc chạm y = 48
        px(ctx, cx - 3, fy - 1, 7, 2, bodyTones.mid);
        px(ctx, cx - 2, fy - 2, 5, 1, bodyTones.base);
        px(ctx, cx - 3, fy, 1, 1, clawCol);
        px(ctx, cx,     fy, 1, 1, clawCol);
        px(ctx, cx + 3, fy, 1, 1, clawCol);
      };
      drawFrontLeg(27, legLY);
      drawFrontLeg(41, legRY);

      // Thân thon cơ bắp 4 sắc độ
      drawOrganicBlob(ctx, 34, 32 + bobY, isBaby ? 8.2 : 9.0, isBaby ? 8.0 : 8.6, bodyTones);
      drawOrganicBlob(ctx, 34, 34 + bobY, 5.8, 5.8, bellyTones, { noRim: true });
      px(ctx, 26, 29 + bobY, 2, 3, stripeDark);
      px(ctx, 40, 29 + bobY, 2, 3, stripeDark);
      drawElemSparks(26, 26 + bobY, 40, 26 + bobY);

      // Hai tay trước 3 móng sắc
      const armLift = Math.round(-str * 2);
      px(ctx, 24, 30 + bobY + armLift, 3, 5, bodyTones.mid);
      px(ctx, 25, 34 + bobY + armLift, 2, 2, clawCol);
      px(ctx, 41, 30 + bobY + armLift, 3, 5, bodyTones.mid);
      px(ctx, 41, 34 + bobY + armLift, 2, 2, clawCol);

      // Cổ & Diềm Cổ Quạt Bung Rộng hai bên (đặc trưng Dilophosaurus!)
      const hx = 34 + gx + Math.round(neck1.dx * 0.4);
      const hy = (isBaby ? 19 : 17) + bobY + atkPush + gy + Math.round(neck1.dy * 0.4);

      if (frillOpen > 0.12) {
        const fw = Math.round((isBaby ? 7 : 10) * frillOpen);
        const fh = Math.round((isBaby ? 8 : 11) * frillOpen);
        // Hai cánh quạt diềm cổ xòe cân xứng trái - phải có răng cưa & nan gân
        drawOrganicBlob(ctx, hx - 5 - Math.round(fw * 0.45), hy + 1, fw * 0.65, fh * 0.6, frillTones, { skewX: -1.5 });
        drawOrganicBlob(ctx, hx + 5 + Math.round(fw * 0.45), hy + 1, fw * 0.65, fh * 0.6, frillTones, { skewX: 1.5 });
        // Nan gân đỏ thẫm & đốm nọc độc lục bảo phát sáng trên quạt diềm
        px(ctx, hx - 6 - Math.round(fw * 0.5), hy - 1, Math.max(2, Math.round(fw * 0.5)), 1, frillRib);
        px(ctx, hx - 6 - Math.round(fw * 0.5), hy + 2, Math.max(2, Math.round(fw * 0.5)), 1, frillRib);
        px(ctx, hx + 6, hy - 1, Math.max(2, Math.round(fw * 0.5)), 1, frillRib);
        px(ctx, hx + 6, hy + 2, Math.max(2, Math.round(fw * 0.5)), 1, frillRib);
        if (fw >= 5) {
          px(ctx, hx - 7 - Math.round(fw * 0.35), hy, 2, 2, venomGlow);
          px(ctx, hx + 6 + Math.round(fw * 0.35), hy, 2, 2, venomGlow);
          px(ctx, hx - 7 - Math.round(fw * 0.35), hy, 1, 1, venomCore);
          px(ctx, hx + 7 + Math.round(fw * 0.35), hy, 1, 1, venomCore);
        }
      } else {
        // Diềm cổ xếp gọn hai bên cổ khi bình tĩnh
        px(ctx, hx - 7, hy + 2, 3, 5, frillTones.mid);
        px(ctx, hx - 6, hy + 3, 2, 3, frillTones.base);
        px(ctx, hx + 5, hy + 2, 3, 5, frillTones.mid);
        px(ctx, hx + 5, hy + 3, 2, 3, frillTones.base);
      }

      // Cổ & đầu (đè lên mũi yên khi quay down!)
      drawTaperedSeg(ctx, 34, 27 + bobY, hx, hy + 3, 4.0, 3.3, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 6.8 : 6.0, isBaby ? 5.8 : 5.0, bodyTones);

      // Cặp Mào Đôi song song (biểu tượng Dilophosaurus — cao rực ở con Đực, nhỏ xinh ở con Non)
      const crestH = isBaby ? 3 : (isMale ? 6 : 4);
      px(ctx, hx - 4, hy - 5 - crestH + 2, 3, crestH, frillTones.base);
      px(ctx, hx - 3, hy - 5 - crestH + 1, 2, 2, frillTones.rim);
      px(ctx, hx + 2, hy - 5 - crestH + 2, 3, crestH, frillTones.base);
      px(ctx, hx + 2, hy - 5 - crestH + 1, 2, 2, frillTones.rim);
      if (isMale && !isBaby) {
        px(ctx, hx - 4, hy - 5 - crestH + 3, 1, 2, frillRib);
        px(ctx, hx + 4, hy - 5 - crestH + 3, 1, 2, frillRib);
      }

      // Đôi mắt
      drawEye(hx - (isBaby ? 6 : 5), hy - 2, gx, false);
      drawEye(hx + 2, hy - 2, gx, false);

      // Mõm nhọn chính diện + hàm phun nọc độc xanh khi strike
      const jawOpen = isAtk && str > 0.25;
      const mw = isBaby ? 6 : 8;
      const mh = jawOpen ? 9 : (isBaby ? 5 : 6);
      px(ctx, hx - Math.floor(mw / 2), hy + 1, mw, mh, bodyTones.base);
      px(ctx, hx - Math.floor(mw / 2) + 1, hy, mw - 2, 2, bodyTones.rim);
      px(ctx, hx - 2, hy + 2, 1, 1, bodyTones.deep);
      px(ctx, hx + 1, hy + 2, 1, 1, bodyTones.deep);
      if (jawOpen) {
        px(ctx, hx - 3, hy + 4, 6, 4, mouthDeep);
        px(ctx, hx - 2, hy + 5, 4, 2, mouthRed);
        // Nanh sắc & giọt nọc độc lục bảo ngay miệng phun
        px(ctx, hx - 3, hy + 4, 1, 1, toothCol);
        px(ctx, hx + 2, hy + 4, 1, 1, toothCol);
        px(ctx, hx - 1, hy + 5, 2, 2, venomGlow);
        px(ctx, hx,     hy + 5, 1, 1, venomCore);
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

      // Hai chân sau chạm sát đáy y = 48 (0px hở đất)
      const drawBackLeg = (cx, liftY, far) => {
        const fy = 48 + liftY;
        const cB = far ? bodyTones.farBase : bodyTones.base;
        const cM = far ? bodyTones.farMid : bodyTones.mid;
        const cD = far ? bodyTones.farDeep : bodyTones.deep;
        drawOrganicBlob(ctx, cx, 35 + bobY + Math.round(liftY * 0.3), 3.8, 4.6, bodyTones, { far });
        px(ctx, cx - 1, fy - 8, 3, 7, cB);
        px(ctx, cx + 1, fy - 7, 1, 6, cM);
        px(ctx, cx - 3, fy - 1, 6, 2, cM);
        px(ctx, cx - 3, fy, 6, 1, cD);
      };
      drawBackLeg(27, legLY, true);
      drawBackLeg(41, legRY, false);

      // Cổ, diềm cổ phía sau & đầu nhô cao phía trước (tách biệt hoàn toàn vùng lưng giữa đặt yên!)
      const hx = 34 + Math.round(clamp(glanceX * 1.2, -2, 2));
      const hy = (isBaby ? 16 : 14) + bobY + Math.round(neck1.dy * 0.4);
      if (frillOpen > 0.12) {
        const fw = Math.round((isBaby ? 7 : 10) * frillOpen);
        const fh = Math.round((isBaby ? 7 : 10) * frillOpen);
        drawOrganicBlob(ctx, hx - 5 - Math.round(fw * 0.45), hy + 2, fw * 0.65, fh * 0.55, frillTones, { far: true });
        drawOrganicBlob(ctx, hx + 5 + Math.round(fw * 0.45), hy + 2, fw * 0.65, fh * 0.55, frillTones, { far: true });
      }
      drawTaperedSeg(ctx, 34, 24 + bobY, hx, hy + 2, 3.8, 3.1, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 6.2 : 5.4, isBaby ? 5.2 : 4.4, bodyTones);
      // Cặp mào đôi nhìn từ phía sau
      const crestH = isBaby ? 3 : (isMale ? 6 : 4);
      px(ctx, hx - 4, hy - 4 - crestH + 2, 3, crestH, frillTones.base);
      px(ctx, hx + 2, hy - 4 - crestH + 2, 3, crestH, frillTones.base);

      // Thân lưng rộng đặt yên chuẩn ở giữa lưng (y ~ 27..33)
      drawOrganicBlob(ctx, 34, 32 + bobY, isBaby ? 8.2 : 9.0, isBaby ? 8.0 : 8.6, bodyTones);
      px(ctx, 29, 26 + bobY, 10, 2, stripeDark);
      px(ctx, 28, 30 + bobY, 12, 2, stripeDark);
      px(ctx, 30, 24 + bobY, 8, 1, bodyTones.rim);
      if (isMale && !isBaby) {
        px(ctx, 33, 24 + bobY, 2, 8, frillTones.base);
      }
      drawElemSparks(27, 27 + bobY, 39, 27 + bobY);

      // Đuôi dài 4 đốt uốn sóng xuống dưới (tailOverlay đè sau yên)
      const t0x = 34 + Math.round(tail0.dx * 0.6);
      const t1x = 34 + Math.round(tail1.dx * 1.0);
      const t2x = 34 + Math.round(tail2.dx * 1.4);
      const t3x = 34 + Math.round(tail3.dx * 1.8);
      drawTaperedSeg(ctx, 34, 37 + bobY, t0x, 40 + bobY, 3.4, 2.5, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, t0x, 40 + bobY, t1x, 43 + bobY, 2.5, 1.9, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, t1x, 43 + bobY, t2x, 45 + bobY, 1.9, 1.3, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, t2x, 45 + bobY, t3x, 46 + bobY, 1.3, 0.8, isMale ? frillTones : bodyTones, false);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    const atkX = Math.round(str * 3.2 - ant * 2.2 - rec * 1.2);
    const atkY = Math.round(str * 1.6 - ant * 1.2 + rec * 0.6);

    // 4.1 CHÂN PHÍA XA (tối hơn 21%, lệch pha ngang +5px về trước so với chân gần, chạm sát đáy y = 48!)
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

      // Đùi săn chắc
      drawOrganicBlob(ctx, hipX, 34 + bobY, 4.3, 5.0, bodyTones, { far, skewX: -1.0 });
      if (!far) px(ctx, hipX - 1, 32 + bobY, 2, 3, stripeDark);
      // Cẳng chân trên & cổ chân lò xo theropod
      drawTaperedSeg(ctx, hipX, 37 + bobY, ankleX, ankleY, 2.3, 1.5, bodyTones, far);
      drawTaperedSeg(ctx, ankleX, ankleY, footX, footY - 1, 1.5, 1.2, bodyTones, far);
      // Bàn chân 3 ngón + móng sắc chạm đáy y = 48 (footGap = 0)
      px(ctx, footX - 2, footY - 1, 8, 2, cM);
      px(ctx, footX - 1, footY - 1, 6, 1, cB);
      px(ctx, footX - 1, footY - 2, 4, 1, cR);
      px(ctx, footX - 2, footY, 2, 1, cD);
      px(ctx, footX + 5, footY, 2, 1, far ? shadeHex(clawCol, 0.79) : clawCol);
      px(ctx, footX + 6, footY, 1, 1, clawTip);
    };

    // Chân xa tại hipX = 36 (lệch +5px về trước so với chân gần hipX = 31)
    drawSideLeg(36, clamp(legFar.x, -4, 4), legFar.y, true);

    // 4.2 TAY PHÍA XA (tối hơn 21%, lệch trước +4px)
    const armY = 31 + bobY + Math.round(-str * 1.5);
    drawTaperedSeg(ctx, 43, armY, 47, armY + 4, 1.4, 1.0, bodyTones, true);
    px(ctx, 47, armY + 4, 2, 1, shadeHex(clawCol, 0.79));

    // 4.3 ĐUÔI 4 ĐỐT UỐN SÓNG GIỮ THĂNG BẰNG (x=27 -> x=3)
    const t0y = 30 + bobY + Math.round(tail0.dy * 0.5);
    const t1y = 28 + bobY + Math.round(tail1.dy * 0.85);
    const t2y = 26 + bobY + Math.round(tail2.dy * 1.15);
    const t3y = 25 + bobY + Math.round(tail3.dy * 1.4);
    drawTaperedSeg(ctx, 27, 30 + bobY, 20, t0y, 3.3, 2.5, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 20, t0y, 13, t1y, 2.5, 1.8, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 13, t1y, 7,  t2y, 1.8, 1.2, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 7,  t2y, 3,  t3y, 1.2, 0.8, isMale ? frillTones : bodyTones, false);
    if (elemId) drawElemSparks(4, t3y - 1, 12, t1y - 2);

    // 4.4 THÂN THON SĂN MỒI — 4 SẮC ĐỘ THỂ TÍCH + SỌC VẰN & ĐỐM ĐỘC (0% hình hộp)
    drawOrganicBlob(ctx, 34, 30 + bobY, isBaby ? 9.4 : 10.4, isBaby ? 5.6 : 6.2, bodyTones, { skewX: 1.5 });
    // Bụng kem xanh nhạt uốn cong
    drawOrganicBlob(ctx, 36, 33 + bobY, isBaby ? 7.0 : 7.8, 2.8, bellyTones, { noRim: true, skewX: 1.0 });
    // Sọc vằn rừng sâu & chấm độc lục bảo bên sườn
    px(ctx, 28, 25 + bobY, 2, 4, stripeDark);
    px(ctx, 32, 24 + bobY, 2, 5, stripeDark);
    px(ctx, 36, 25 + bobY, 2, 4, stripeDark);
    px(ctx, 30, 27 + bobY, 1, 1, venomGlow);
    px(ctx, 35, 28 + bobY, 1, 1, venomGlow);
    if (isMale && !isBaby) {
      px(ctx, 30, 23 + bobY, 2, 1, frillTones.base);
      px(ctx, 34, 23 + bobY, 2, 1, frillTones.rim);
      px(ctx, 38, 24 + bobY, 2, 1, frillTones.base);
    }
    drawElemSparks(31, 22 + bobY, 38, 23 + bobY);

    // 4.5 CHÂN PHÍA GẦN (sáng rõ, hipX = 31, chạm sát đáy y = 48)
    drawSideLeg(31, clamp(legNear.x, -4, 4), legNear.y, false);

    // 4.6 TAY PHÍA GẦN (3 ngón quắp sắc)
    drawTaperedSeg(ctx, 39, armY, 43, armY + 5, 1.6, 1.1, bodyTones, false);
    px(ctx, 43, armY + 4, 2, 2, clawCol);
    px(ctx, 44, armY + 5, 1, 1, clawTip);

    // 4.7 CỔ CHỮ S 2 ĐỐT, DIỀM CỔ QUẠT & ĐẦU MÀO ĐÔI
    const n0x = Math.round(neck0.dx * 0.35 + atkX * 0.45);
    const n0y = Math.round(neck0.dy * 0.35 + atkY * 0.45);
    const hx = (isBaby ? 47 : 48) + atkX + Math.round(neck1.dx * 0.55 + clamp(glanceX * 0.8, -1.5, 1.5));
    const hy = (isBaby ? 18 : 16) + bobY + atkY + Math.round(neck1.dy * 0.55 + clamp(glanceY * 0.6, -1, 1));

    // Cánh diềm cổ phía xa (tối hơn 21%, bung ra phía sau cổ khi tấn công / cảnh giác)
    if (frillOpen > 0.12) {
      const fSize = Math.round((isBaby ? 5 : 7) * frillOpen);
      drawOrganicBlob(ctx, hx - 4, hy + 2, fSize * 0.65, fSize * 1.1, frillTones, { far: true, skewX: -1.0 });
    }

    // Cổ chữ S thanh thoát
    drawTaperedSeg(ctx, 41, 27 + bobY, 44 + n0x, 22 + bobY + n0y, 3.5, 2.8, bodyTones, false);
    drawTaperedSeg(ctx, 44 + n0x, 22 + bobY + n0y, hx - 1, hy + 2, 2.8, 2.4, bodyTones, false);
    px(ctx, 44 + n0x, 24 + bobY + n0y, 2, 3, bellyTones.base);

    // Mào đỉnh đầu phía xa (tối hơn 21%, lệch +2px về trước để thấy rõ cặp mào đôi song song!)
    const crestH = isBaby ? 3 : (isMale ? 5 : 4);
    px(ctx, hx + 1, hy - 4 - crestH + 1, isBaby ? 5 : 7, crestH, frillTones.farBase);
    px(ctx, hx + 2, hy - 4 - crestH, isBaby ? 3 : 5, 1, frillTones.farRim);

    // Hộp sọ Dilophosaurus
    drawOrganicBlob(ctx, hx, hy, isBaby ? 5.8 : 5.2, isBaby ? 5.0 : 4.2, bodyTones);

    // Mào đỉnh đầu phía gần (vòm bán nguyệt cam rực viền vàng)
    px(ctx, hx - 1, hy - 4 - crestH + 2, isBaby ? 6 : 8, crestH, frillTones.base);
    px(ctx, hx,     hy - 4 - crestH + 1, isBaby ? 4 : 6, 2, frillTones.rim);
    if (isMale && !isBaby) {
      px(ctx, hx + 1, hy - 4 - crestH + 3, 2, 2, frillRib);
      px(ctx, hx + 4, hy - 4 - crestH + 3, 2, 1, venomGlow);
    }

    // Cánh diềm cổ phía gần (xếp gọn dọc sau hàm khi đứng; bung quạt răng cưa rực rỡ khi phun độc!)
    if (frillOpen > 0.12) {
      const fW = Math.round((isBaby ? 5 : 7) * frillOpen);
      const fH = Math.round((isBaby ? 7 : 10) * frillOpen);
      drawOrganicBlob(ctx, hx - 5, hy + 3, fW * 0.72, fH * 0.72, frillTones, { skewX: -1.2 });
      // Gân nan đỏ & đốm nọc độc lục bảo nổi bật
      px(ctx, hx - 5 - Math.round(fW * 0.3), hy + 1, Math.max(2, Math.round(fW * 0.6)), 1, frillRib);
      px(ctx, hx - 5 - Math.round(fW * 0.3), hy + 4, Math.max(2, Math.round(fW * 0.6)), 1, frillRib);
      px(ctx, hx - 6, hy + 2, 2, 2, venomGlow);
      px(ctx, hx - 6, hy + 2, 1, 1, venomCore);
    } else {
      // Diềm cổ xếp gọn ôm dọc sau gáy
      px(ctx, hx - 5, hy + 1, 3, 6, frillTones.mid);
      px(ctx, hx - 4, hy + 2, 2, 4, frillTones.base);
      px(ctx, hx - 5, hy + 2, 1, 1, frillTones.rim);
      px(ctx, hx - 5, hy + 5, 1, 1, frillTones.rim);
    }

    // Mắt
    drawEye(hx - (isBaby ? 1 : 0), hy - 2, glanceX, true);

    // 4.8 MÕM CÓ KHẤC HÀM ĐẶC TRƯNG DILOPHOSAURUS (mở hàm phun nọc độc lục bảo khi strike!)
    const jawOpen = isAtk && str > 0.25;
    const sx = hx + (isBaby ? 4 : 4);
    const sy = hy - 1;
    const sLen = isBaby ? 7 : 10;

    if (jawOpen) {
      // Hàm trên nâng lên có khấc mõm đặc trưng
      px(ctx, sx, sy - 2, sLen - 1, 3, bodyTones.base);
      px(ctx, sx + 1, sy - 3, sLen - 3, 1, bodyTones.rim);
      px(ctx, sx + sLen - 2, sy - 1, 2, 2, bodyTones.base);
      px(ctx, sx + sLen - 3, sy - 2, 1, 1, bodyTones.deep);
      // Răng hàm trên
      px(ctx, sx + 1, sy + 1, 1, 1, toothCol);
      px(ctx, sx + 4, sy + 1, 1, 1, toothCol);
      px(ctx, sx + 7, sy + 1, 1, 1, toothCol);
      // Khoang miệng + giọt nọc độc lục bảo sẵn sàng phun
      px(ctx, sx, sy + 1, sLen - 3, 3, mouthDeep);
      px(ctx, sx + 1, sy + 2, sLen - 4, 2, mouthRed);
      px(ctx, sx + sLen - 4, sy + 1, 3, 2, venomGlow);
      px(ctx, sx + sLen - 3, sy + 1, 1, 1, venomCore);
      // Hàm dưới mở xuống
      px(ctx, sx, sy + 4, sLen - 2, 2, bodyTones.mid);
      px(ctx, sx + 1, sy + 5, sLen - 3, 1, bellyTones.base);
      px(ctx, sx + 2, sy + 3, 1, 1, toothCol);
      px(ctx, sx + 5, sy + 3, 1, 1, toothCol);
    } else {
      // Mõm khép thuôn gọn có đường khấc hàm trên
      px(ctx, sx, sy, sLen - 1, 3, bodyTones.base);
      px(ctx, sx + 1, sy - 1, sLen - 3, 1, bodyTones.rim);
      px(ctx, sx + sLen - 2, sy + 1, 2, 2, bodyTones.base);
      px(ctx, sx + sLen - 3, sy, 1, 1, bodyTones.deep);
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

  const DILO_MODEL = {
    id: 'dilo',
    name: 'Dilophosaurus',
    habitat: 'land',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 34,

    // Z-Order 4 hướng: down đầu/mào/diềm cổ đè lên mũi yên; up đuôi 4 đốt đè sau lưng yên
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với tọa độ vẽ 68x50 -> 64x47
    headAnchor: {
      down:  pxToAnchor(34, 17),
      up:    pxToAnchor(34, 14),
      left:  pxToAnchor(CELL_W - 48, 16),
      right: pxToAnchor(48, 16)
    },
    spineAnchor: {
      down:  pxToAnchor(34, 26),
      up:    pxToAnchor(34, 28),
      left:  pxToAnchor(CELL_W - 33, 25),
      right: pxToAnchor(33, 25)
    },
    saddleAnchor: {
      down:  pxToAnchor(34, 26),
      up:    pxToAnchor(34, 28),
      left:  pxToAnchor(CELL_W - 33, 25),
      right: pxToAnchor(33, 25)
    },
    mouthAnchor: {
      down:  pxToAnchor(34, 23),
      up:    pxToAnchor(34, 13),
      left:  pxToAnchor(CELL_W - 61, 17),
      right: pxToAnchor(61, 17)
    },
    muzzleAnchor: {
      down:  pxToAnchor(34, 23),
      up:    pxToAnchor(34, 13),
      left:  pxToAnchor(CELL_W - 61, 17),
      right: pxToAnchor(61, 17)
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
        isAlert: false,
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
      renderDiloPose(ctx, dir, pose, pal);
      ctx.restore();
    },

    /**
     * Render sống động 120-240FPS+ với bung quạt diềm cổ 3 pha, sóng đuôi 4 đốt & bước chạy vòng cung (0% shadowBlur)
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
        isAlert: !!tf.isAlert,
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
      renderDiloPose(LIVE_CELL_CTX, tf.dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[DILO_MODEL.id] = DILO_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
