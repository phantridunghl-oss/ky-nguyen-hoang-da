/**
 * Đường dẫn lưu file: data/models/model_raptor.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #04 (Nhóm Gốc — Sát Thủ Tốc Độ Thảo Nguyên)
 * Loài: Velociraptor (id: 'raptor') — Hệ Cạn | SizeTier 1 | Tier Medium | Carnivore | Thú Cưỡi Săn Mồi Tốc Độ
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 76x52 -> 76x52px (tỷ lệ pixel 1:1 sắc nét) đúng tầm vóc Velociraptor thon dài cưỡi được,
 *   đuôi thăng bằng 4 đốt kết thúc bằng quạt lông đuôi xếp lớp, cổ chữ S săn mồi, 0% khối hộp chữ nhật thô.
 * - Phối màu đỏ đất nung (terracotta-rust) + sọc hổ nâu gụ & lông vũ vàng nắng độc nhất, đổ bóng 4 sắc độ
 *   thể tích (rimHighlight -> base -> midShadow -> deep), chân/tay phía xa tối hơn 21% lệch pha 6px ở góc ngang.
 * - Vũ khí đặc trưng: móng vuốt liềm tử thần (sickle claw) vểnh cong sắc bén trên cả 2 chân sau, chùm lông gáy
 *   vuốt ngược, cánh tay phủ lông vũ có 3 móng quắp; đáy bàn chân chạm sát đáy khung vẽ (y = 50 -> 0px hở đất).
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: mắt to 2 đốm sáng, má hồng, lông tơ xù), dị hình Đực/Cái,
 *   nguyên tố Hỏa/Băng/Lôi/Độc, đòn vồ đá vuốt liềm 3 pha, HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 76;
  const CELL_H = 52;
  const DISPLAY_W = 76;
  const DISPLAY_H = 52;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 196, g: 90, b: 61 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 196, g: 90, b: 61 };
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
    const base = baseHex || '#c45a3d';
    const rim = rimHex || mixHex(base, '#ffd2b0', 0.36);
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
   * Dựng hình giải phẫu Velociraptor HD Pixel Art 2.5D vào khung 76x52
   */
  function renderRaptorPose(ctx, dir, pose, pal) {
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const isMale = pal.gender === 'male' || pal.gender === 'M';
    const elemId = pal.elemId || null;

    // Bảng màu 4 sắc độ đỏ đất nung thảo nguyên + lông vũ vàng nắng + sọc hổ nâu gụ
    const bodyTones = build4Tones(
      pal.base || '#c45a3d',
      pal.rimHighlight || pal.light || '#ef926c',
      pal.midShadow || pal.dark || '#8e3924',
      pal.deepShadow || pal.deep || '#541e12'
    );
    const bellyTones = build4Tones(
      pal.belly || '#f0dfc2',
      '#fff7e6',
      mixHex(pal.belly || '#f0dfc2', '#c4a678', 0.48),
      '#856a44'
    );
    const plumeTones = build4Tones(
      pal.accent || '#ffe18a',
      pal.accentLight || '#fff7cc',
      pal.accentDark || '#d49a35',
      '#8a5814'
    );

    const stripeDark = shadeHex(bodyTones.deep, 0.82);
    const stripeFar = shadeHex(stripeDark, 0.79);
    const sickleCol = '#f2ede0';
    const sickleTip = '#4a4339';
    const clawCol = '#ebe3c7';
    const toothCol = '#ffffff';
    const mouthRed = '#c73a48';
    const mouthDeep = '#6e1925';
    const blushCol = '#f48e9a';
    const eyeCol = pal.eye || '#12151d';
    const eyeIris = isBaby ? '#12151d' : '#ffbf24';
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
        // Gờ mày săn mồi dữ tợn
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
      // Đuôi dài & quạt lông đuôi nằm bẹp sát đất bên trái
      drawTaperedSeg(ctx, 27, 44 + bShift, 16, 47, 2.8, 1.6, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, 16, 47, 7, 48, 1.6, 1.0, bodyTones, false, stripeDark);
      drawOrganicBlob(ctx, 6, 48, 4.5, 2.2, plumeTones);
      px(ctx, 3, 47, 3, 1, bodyTones.mid);

      // Chân xa tối 21% duỗi ngang sát đáy y = 50
      drawTaperedSeg(ctx, 38, 45, 46, 49, 2.6, 1.5, bodyTones, true);
      px(ctx, 45, 49, 5, 2, bodyTones.farMid);
      px(ctx, 48, 47, 2, 2, shadeHex(sickleCol, 0.79));

      // Thân thon cơ bắp nằm nghiêng sát đất (4 sắc độ)
      drawOrganicBlob(ctx, 37, 43 + bShift, 12.5, 6.2, bodyTones);
      drawOrganicBlob(ctx, 37, 46 + bShift, 9.5, 3.2, bellyTones, { noRim: true });
      px(ctx, 31, 38 + bShift, 2, 4, stripeDark);
      px(ctx, 36, 38 + bShift, 2, 4, stripeDark);
      px(ctx, 41, 38 + bShift, 2, 4, stripeDark);
      drawElemSparks(33, 37 + bShift, 7, 46);

      // Chân gần gập sát đất + móng liềm cong
      drawTaperedSeg(ctx, 32, 45, 38, 49, 3.0, 1.6, bodyTones, false);
      px(ctx, 37, 49, 5, 2, bodyTones.mid);
      px(ctx, 40, 47, 2, 2, sickleCol);

      // Cổ, chùm lông gáy & đầu gục xuống đất bên phải
      drawTaperedSeg(ctx, 47, 42 + bShift, 54, 44, 3.2, 2.8, bodyTones, false);
      drawOrganicBlob(ctx, 56, 44, isBaby ? 5.6 : 5.2, isBaby ? 4.6 : 4.0, bodyTones);
      // Lông gáy vuốt ngược
      px(ctx, 50, 39, 6, 2, plumeTones.base);
      px(ctx, 51, 38, 4, 1, plumeTones.rim);
      // Mõm nằm ngang sát đất
      const snoutLen = isBaby ? 7 : 10;
      px(ctx, 60, 43, snoutLen, 3, bodyTones.base);
      px(ctx, 60, 43, snoutLen - 1, 1, bodyTones.rim);
      px(ctx, 60, 45, snoutLen, 1, bellyTones.base);
      // Mắt nhắm chữ X
      px(ctx, 55, 43, 1, 1, eyeCol);
      px(ctx, 57, 43, 1, 1, eyeCol);
      px(ctx, 56, 44, 1, 1, eyeCol);
      px(ctx, 55, 45, 1, 1, eyeCol);
      px(ctx, 57, 45, 1, 1, eyeCol);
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

      // Đuôi & quạt lông đuôi thấp thoáng phía sau hông
      const tSw = Math.round(tail2.dx * 1.3);
      drawTaperedSeg(ctx, 38, 33 + bobY, 38 + tSw, 22 + bobY, 2.8, 1.3, bodyTones, true, stripeFar);
      drawOrganicBlob(ctx, 38 + tSw, 21 + bobY, 3.6, 2.2, plumeTones, { far: true });

      // Hai chân sau cơ bắp + móng liềm vểnh bên trong chạm sát đáy y = 50 (0px hở đất)
      const drawFrontLeg = (cx, liftY, isLeft) => {
        const fy = 50 + liftY;
        drawOrganicBlob(ctx, cx, 36 + bobY + Math.round(liftY * 0.3), 4.2, 5.0, bodyTones);
        px(ctx, cx - 1, fy - 9, 3, 8, bodyTones.base);
        px(ctx, cx - 1, fy - 9, 1, 7, bodyTones.rim);
        px(ctx, cx + 1, fy - 8, 1, 7, bodyTones.mid);
        // Bàn chân bám đất ở y = 49..50
        px(ctx, cx - 3, fy - 1, 7, 2, bodyTones.mid);
        px(ctx, cx - 2, fy - 2, 5, 1, bodyTones.base);
        px(ctx, cx - 3, fy, 1, 1, clawCol);
        px(ctx, cx + 3, fy, 1, 1, clawCol);
        // Móng liềm cong hướng vào giữa
        const scX = isLeft ? cx + 2 : cx - 3;
        px(ctx, scX, fy - 3, 2, 2, sickleCol);
        px(ctx, isLeft ? scX + 1 : scX - 1, fy - 2, 1, 2, sickleTip);
      };
      drawFrontLeg(30, legLY, true);
      drawFrontLeg(46, legRY, false);

      // Thân thon gọn cơ bắp 4 sắc độ
      drawOrganicBlob(ctx, 38, 33 + bobY, isBaby ? 8.8 : 9.6, isBaby ? 8.4 : 9.0, bodyTones);
      drawOrganicBlob(ctx, 38, 35 + bobY, 6.2, 6.0, bellyTones, { noRim: true });
      px(ctx, 30, 30 + bobY, 2, 3, stripeDark);
      px(ctx, 44, 30 + bobY, 2, 3, stripeDark);
      drawElemSparks(30, 27 + bobY, 44, 27 + bobY);

      // Đôi cánh tay phủ lông vũ có 3 móng quắp hai bên ngực (vung rộng khi vồ!)
      const armOut = Math.round(str * 2.5);
      px(ctx, 26 - armOut, 30 + bobY, 4, 6, bodyTones.mid);
      px(ctx, 25 - armOut, 32 + bobY, 3, 3, plumeTones.base);
      px(ctx, 27 - armOut, 35 + bobY, 2, 2, clawCol);
      px(ctx, 46 + armOut, 30 + bobY, 4, 6, bodyTones.mid);
      px(ctx, 48 + armOut, 32 + bobY, 3, 3, plumeTones.base);
      px(ctx, 47 + armOut, 35 + bobY, 2, 2, clawCol);

      // Cổ chữ S & đầu nhô về trước đè mũi yên (down headOverlay)
      const hx = 38 + gx + Math.round(neck1.dx * 0.4);
      const hy = (isBaby ? 19 : 17) + bobY + atkPush + gy + Math.round(neck1.dy * 0.4);
      drawTaperedSeg(ctx, 38, 28 + bobY, hx, hy + 3, 4.4, 3.6, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 7.2 : 6.4, isBaby ? 6.0 : 5.2, bodyTones);

      // Chùm lông gáy dựng ngược hai bên đỉnh đầu
      const plumeH = isBaby ? 3 : (isMale ? 6 : 4);
      px(ctx, hx - 5, hy - 5 - plumeH + 2, 10, plumeH - 1, plumeTones.base);
      px(ctx, hx - 3, hy - 5 - plumeH + 1, 6, 2, plumeTones.rim);
      if (isMale && !isBaby) {
        px(ctx, hx - 1, hy - 6 - plumeH + 1, 2, 2, bodyTones.rim);
      }

      // Đôi mắt săn mồi sắc bén
      drawEye(hx - (isBaby ? 6 : 5), hy - 2, gx, false);
      drawEye(hx + 2, hy - 2, gx, false);

      // Mõm nhọn chính diện (mở hàm lộ răng nanh sắc khi cắn)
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

      // Hai chân sau chạm sát đáy y = 50 (0px hở đất)
      const drawBackLeg = (cx, liftY, far) => {
        const fy = 50 + liftY;
        const cB = far ? bodyTones.farBase : bodyTones.base;
        const cM = far ? bodyTones.farMid : bodyTones.mid;
        const cD = far ? bodyTones.farDeep : bodyTones.deep;
        drawOrganicBlob(ctx, cx, 36 + bobY + Math.round(liftY * 0.3), 4.2, 5.0, bodyTones, { far });
        px(ctx, cx - 1, fy - 9, 3, 8, cB);
        px(ctx, cx + 1, fy - 8, 1, 7, cM);
        px(ctx, cx - 3, fy - 1, 6, 2, cM);
        px(ctx, cx - 3, fy, 6, 1, cD);
      };
      drawBackLeg(30, legLY, true);
      drawBackLeg(46, legRY, false);

      // Cổ & đầu nhô cao phía trước (tách biệt hoàn toàn khỏi vùng lưng giữa đặt yên!)
      const hx = 38 + Math.round(clamp(glanceX * 1.2, -2, 2));
      const hy = (isBaby ? 16 : 14) + bobY + Math.round(neck1.dy * 0.4);
      drawTaperedSeg(ctx, 38, 25 + bobY, hx, hy + 2, 4.2, 3.4, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 6.6 : 5.8, isBaby ? 5.4 : 4.6, bodyTones);
      // Lông gáy vuốt ngược nhìn từ sau
      const plumeH = isBaby ? 3 : (isMale ? 6 : 4);
      px(ctx, hx - 4, hy - 4 - plumeH + 2, 8, plumeH, plumeTones.base);
      px(ctx, hx - 2, hy - 4 - plumeH + 1, 4, 2, plumeTones.rim);

      // Thân lưng rộng cơ bắp đặt yên chuẩn ở giữa lưng (y ~ 28..34)
      drawOrganicBlob(ctx, 38, 33 + bobY, isBaby ? 8.8 : 9.6, isBaby ? 8.4 : 9.0, bodyTones);
      px(ctx, 33, 27 + bobY, 10, 2, stripeDark);
      px(ctx, 32, 31 + bobY, 12, 2, stripeDark);
      px(ctx, 34, 25 + bobY, 8, 1, bodyTones.rim);
      if (isMale && !isBaby) {
        px(ctx, 37, 25 + bobY, 2, 8, plumeTones.base);
      }
      drawElemSparks(31, 28 + bobY, 43, 28 + bobY);

      // Đuôi 4 đốt & quạt lông đuôi hình thoi ở chóp (tailOverlay đè sau lưng yên)
      const t0x = 38 + Math.round(tail0.dx * 0.6);
      const t1x = 38 + Math.round(tail1.dx * 1.0);
      const t2x = 38 + Math.round(tail2.dx * 1.4);
      const t3x = 38 + Math.round(tail3.dx * 1.8);
      drawTaperedSeg(ctx, 38, 38 + bobY, t0x, 41 + bobY, 3.6, 2.7, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, t0x, 41 + bobY, t1x, 44 + bobY, 2.7, 2.0, bodyTones, false, stripeDark);
      drawTaperedSeg(ctx, t1x, 44 + bobY, t2x, 46 + bobY, 2.0, 1.4, bodyTones, false, stripeDark);
      drawOrganicBlob(ctx, t3x, 47 + bobY, 4.5, 2.4, plumeTones);
      px(ctx, t3x - 2, 46 + bobY, 4, 1, bodyTones.mid);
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

    // 4.1 CHÂN PHÍA XA (tối hơn 21%, lệch pha ngang +6px về trước so với chân gần, chạm đáy y = 50!)
    const drawSideLeg = (hipX, stepX, liftY, far, isKick) => {
      const cB = far ? bodyTones.farBase : bodyTones.base;
      const cM = far ? bodyTones.farMid : bodyTones.mid;
      const cD = far ? bodyTones.farDeep : bodyTones.deep;
      const cR = far ? bodyTones.farRim : bodyTones.rim;
      const clampedLift = Math.round(clamp(liftY, -5, 0));
      const kickOffX = isKick ? Math.round(str * 5) : 0;
      const kickOffY = isKick ? Math.round(-str * 4) : 0;
      const footX = Math.round(hipX + 1 + stepX + kickOffX);
      const footY = 50 + clampedLift + kickOffY;
      const ankleX = Math.round(hipX - 2 + stepX * 0.45 + kickOffX * 0.5);
      const ankleY = 42 + Math.round((clampedLift + kickOffY) * 0.45);

      // Đùi cơ bắp đầy lực chạy tốc độ cao
      drawOrganicBlob(ctx, hipX, 35 + bobY, 4.8, 5.4, bodyTones, { far, skewX: -1.0 });
      if (!far) {
        px(ctx, hipX - 2, 32 + bobY, 2, 3, stripeDark);
        px(ctx, hipX + 1, 33 + bobY, 2, 2, stripeDark);
      }
      // Cẳng chân trên -> cổ chân lùi sau -> bàn cổ chân mảnh
      drawTaperedSeg(ctx, hipX, 38 + bobY, ankleX, ankleY, 2.6, 1.6, bodyTones, far);
      drawTaperedSeg(ctx, ankleX, ankleY, footX, footY - 1, 1.6, 1.3, bodyTones, far);
      // Bàn chân 2 ngón chịu lực chạm sát đáy y = 50 (footGap = 0)
      px(ctx, footX - 2, footY - 1, 8, 2, cM);
      px(ctx, footX - 1, footY - 1, 6, 1, cB);
      px(ctx, footX - 1, footY - 2, 4, 1, cR);
      px(ctx, footX - 2, footY, 2, 1, cD);
      px(ctx, footX + 5, footY, 2, 1, far ? shadeHex(clawCol, 0.79) : clawCol);

      // MÓNG VUỐT LIỀM TỬ THẦN (Sickle Claw) cong vểnh sắc bén phía trước cổ chân!
      const scCol = far ? shadeHex(sickleCol, 0.79) : sickleCol;
      const scTip = far ? shadeHex(sickleTip, 0.79) : sickleTip;
      px(ctx, footX + 2, footY - 4, 3, 2, scCol);
      px(ctx, footX + 4, footY - 5, 2, 2, scCol);
      px(ctx, footX + 5, footY - 3, 2, 2, scTip);
    };

    // Chân xa tại hipX = 41 (lệch +6px về trước so với chân gần hipX = 35)
    drawSideLeg(41, clamp(legFar.x, -4.5, 4.5), legFar.y, true, false);

    // 4.2 CÁNH TAY LÔNG VŨ PHÍA XA (tối hơn 21%, lệch trước +5px)
    const armY = 31 + bobY + Math.round(-str * 2.0);
    drawTaperedSeg(ctx, 49, armY, 54, armY + 4, 1.6, 1.1, bodyTones, true);
    px(ctx, 50, armY + 2, 4, 2, plumeTones.farBase);
    px(ctx, 54, armY + 4, 2, 2, shadeHex(clawCol, 0.79));

    // 4.3 ĐUÔI THĂNG BẰNG 4 ĐỐT + QUẠT LÔNG ĐUÔI XẾP LỚP (x=31 -> x=3)
    const t0y = 30 + bobY + Math.round(tail0.dy * 0.5);
    const t1y = 28 + bobY + Math.round(tail1.dy * 0.85);
    const t2y = 26 + bobY + Math.round(tail2.dy * 1.15);
    const t3y = 25 + bobY + Math.round(tail3.dy * 1.4);
    drawTaperedSeg(ctx, 31, 30 + bobY, 23, t0y, 3.6, 2.7, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 23, t0y, 16, t1y, 2.7, 2.0, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 16, t1y, 9,  t2y, 2.0, 1.3, bodyTones, false, stripeDark);
    drawTaperedSeg(ctx, 9,  t2y, 4,  t3y, 1.3, 0.8, bodyTones, false);
    // Quạt lông đuôi hình thoi 2 tầng xếp lớp sắc nét (biểu tượng Velociraptor)
    drawOrganicBlob(ctx, 8, t2y, 6.2, 3.0, plumeTones);
    px(ctx, 4, t2y - 1, 7, 1, bodyTones.mid);
    px(ctx, 5, t2y + 1, 6, 1, plumeTones.rim);
    px(ctx, 2, t3y, 3, 2, plumeTones.base);
    if (elemId) drawElemSparks(3, t3y - 2, 11, t1y - 2);

    // 4.4 THÂN THON SĂN MỒI — 4 SẮC ĐỘ THỂ TÍCH + SỌC HỔ NÂU GỤ (0% hình hộp)
    drawOrganicBlob(ctx, 39, 30 + bobY, isBaby ? 10.2 : 11.4, isBaby ? 5.8 : 6.4, bodyTones, { skewX: 1.5 });
    // Bụng cát ngà ấm uốn cong mềm
    drawOrganicBlob(ctx, 41, 33 + bobY, isBaby ? 7.6 : 8.4, 2.8, bellyTones, { noRim: true, skewX: 1.0 });
    // Sọc hổ nâu gụ sắc nét trên sống lưng & hông
    px(ctx, 32, 25 + bobY, 2, 5, stripeDark);
    px(ctx, 36, 24 + bobY, 2, 5, stripeDark);
    px(ctx, 40, 24 + bobY, 2, 5, stripeDark);
    px(ctx, 44, 25 + bobY, 2, 4, stripeDark);
    if (isMale && !isBaby) {
      px(ctx, 34, 23 + bobY, 2, 1, plumeTones.base);
      px(ctx, 38, 23 + bobY, 2, 1, plumeTones.rim);
      px(ctx, 42, 24 + bobY, 2, 1, plumeTones.base);
    }
    drawElemSparks(35, 22 + bobY, 43, 23 + bobY);

    // 4.5 CHÂN PHÍA GẦN (sáng rõ, hipX = 35, tung đá vuốt liềm khi strike, chạm sát đáy y = 50 khi đứng!)
    drawSideLeg(35, clamp(legNear.x, -4.5, 4.5), legNear.y, false, isAtk && str > 0.35);

    // 4.6 CÁNH TAY PHỦ LÔNG VŨ PHÍA GẦN (3 móng sắc + quạt lông tay xếp lớp)
    const armFwd = Math.round(str * 2.5);
    drawTaperedSeg(ctx, 44, armY, 49 + armFwd, armY + 5, 1.8, 1.2, bodyTones, false);
    // Lớp lông vũ vàng nắng buông dưới cẳng tay
    px(ctx, 45, armY + 2, 5, 3, plumeTones.base);
    px(ctx, 46, armY + 4, 4, 2, plumeTones.mid);
    px(ctx, 45, armY + 2, 3, 1, plumeTones.rim);
    // 3 móng quắp sắc bén
    px(ctx, 49 + armFwd, armY + 4, 3, 2, clawCol);
    px(ctx, 51 + armFwd, armY + 5, 1, 2, sickleTip);

    // 4.7 CỔ CHỮ S 2 ĐỐT, CHÙM LÔNG GÁY VUỐT NGƯỢC & ĐẦU SĂN MỒI
    const n0x = Math.round(neck0.dx * 0.35 + atkX * 0.45);
    const n0y = Math.round(neck0.dy * 0.35 + atkY * 0.45);
    const hx = (isBaby ? 53 : 54) + atkX + Math.round(neck1.dx * 0.55 + clamp(glanceX * 0.8, -1.5, 1.5));
    const hy = (isBaby ? 18 : 16) + bobY + atkY + Math.round(neck1.dy * 0.55 + clamp(glanceY * 0.6, -1, 1));

    // Cổ chữ S cơ bắp nối ngực -> gáy
    drawTaperedSeg(ctx, 47, 27 + bobY, 50 + n0x, 22 + bobY + n0y, 3.8, 3.0, bodyTones, false);
    drawTaperedSeg(ctx, 50 + n0x, 22 + bobY + n0y, hx - 1, hy + 2, 3.0, 2.6, bodyTones, false);
    px(ctx, 50 + n0x, 24 + bobY + n0y, 2, 3, bellyTones.base);

    // Hộp sọ thuôn gọn đầy sát khí (con non bầu bĩnh dễ thương)
    drawOrganicBlob(ctx, hx, hy, isBaby ? 6.0 : 5.4, isBaby ? 5.2 : 4.4, bodyTones);

    // Chùm lông gáy vuốt ngược nhiều tầng (đặc trưng ARK Velociraptor)
    if (isBaby) {
      px(ctx, hx - 4, hy - 5, 5, 2, plumeTones.base);
      px(ctx, hx - 3, hy - 6, 3, 1, plumeTones.rim);
    } else if (isMale) {
      // Con Đực: chùm lông gáy dài 3 tầng vàng nắng chóp đỏ rực
      px(ctx, hx - 8, hy - 5, 8, 2, plumeTones.base);
      px(ctx, hx - 10, hy - 7, 9, 2, plumeTones.rim);
      px(ctx, hx - 7, hy - 8, 6, 1, bodyTones.rim);
      px(ctx, hx - 10, hy - 7, 2, 2, bodyTones.base);
      px(ctx, hx - 7, hy - 3, 5, 2, plumeTones.mid);
    } else {
      // Con Cái: chùm lông gáy gọn gàng thanh thoát
      px(ctx, hx - 6, hy - 5, 6, 2, plumeTones.base);
      px(ctx, hx - 7, hy - 6, 5, 1, plumeTones.rim);
    }

    // Mắt (con non: 2 đốm sáng + má hồng; trưởng thành: mắt hổ phách sắc lẹm)
    drawEye(hx - (isBaby ? 1 : 0), hy - 2, glanceX, true);

    // 4.8 MÕM SĂN MỒI THUÔN NHỌN (mở hàm rộng lộ 2 hàng răng sắc khi tấn công!)
    const jawOpen = isAtk && str > 0.25;
    const sx = hx + (isBaby ? 4 : 4);
    const sy = hy - 1;
    const sLen = isBaby ? 7 : 11;

    if (jawOpen) {
      // Hàm trên nâng lên sắc nét
      px(ctx, sx, sy - 2, sLen - 1, 3, bodyTones.base);
      px(ctx, sx + 1, sy - 3, sLen - 3, 1, bodyTones.rim);
      px(ctx, sx + sLen - 2, sy - 1, 2, 2, bodyTones.base);
      px(ctx, sx + sLen - 3, sy - 2, 1, 1, bodyTones.deep);
      // Răng nanh hàm trên
      px(ctx, sx + 1, sy + 1, 1, 2, toothCol);
      px(ctx, sx + 4, sy + 1, 1, 2, toothCol);
      px(ctx, sx + 7, sy + 1, 1, 1, toothCol);
      // Khoang miệng đỏ & lưỡi
      px(ctx, sx, sy + 1, sLen - 3, 3, mouthDeep);
      px(ctx, sx + 1, sy + 2, sLen - 4, 2, mouthRed);
      // Hàm dưới mở xuống + răng dưới
      px(ctx, sx, sy + 4, sLen - 2, 2, bodyTones.mid);
      px(ctx, sx + 1, sy + 5, sLen - 3, 1, bellyTones.base);
      px(ctx, sx + 2, sy + 3, 1, 1, toothCol);
      px(ctx, sx + 5, sy + 3, 1, 1, toothCol);
      px(ctx, sx + 8, sy + 3, 1, 1, toothCol);
    } else {
      // Mõm khép thuôn dài thanh thoát + đường ngậm hàm & răng nhú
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

  const RAPTOR_MODEL = {
    id: 'raptor',
    name: 'Velociraptor',
    habitat: 'land',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 38,

    // Z-Order 4 hướng: down đầu/cổ/lông gáy đè lên mũi yên; up đuôi quạt lông 4 đốt đè sau lưng yên
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với tọa độ vẽ 76x52 -> 76x52
    headAnchor: {
      down:  pxToAnchor(38, 17),
      up:    pxToAnchor(38, 14),
      left:  pxToAnchor(CELL_W - 54, 16),
      right: pxToAnchor(54, 16)
    },
    spineAnchor: {
      down:  pxToAnchor(38, 26),
      up:    pxToAnchor(38, 29),
      left:  pxToAnchor(CELL_W - 38, 24),
      right: pxToAnchor(38, 24)
    },
    saddleAnchor: {
      down:  pxToAnchor(38, 26),
      up:    pxToAnchor(38, 29),
      left:  pxToAnchor(CELL_W - 38, 24),
      right: pxToAnchor(38, 24)
    },
    mouthAnchor: {
      down:  pxToAnchor(38, 23),
      up:    pxToAnchor(38, 13),
      left:  pxToAnchor(CELL_W - 68, 17),
      right: pxToAnchor(68, 17)
    },
    muzzleAnchor: {
      down:  pxToAnchor(38, 23),
      up:    pxToAnchor(38, 13),
      left:  pxToAnchor(CELL_W - 68, 17),
      right: pxToAnchor(68, 17)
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
        legFar: { x: isWalkA ? -4.5 : isWalkB ? 4.5 : 0, y: isWalkA ? -3 : 0 },
        legNear: { x: isWalkA ? 4.5 : isWalkB ? -4.5 : 0, y: isWalkB ? -3 : 0 }
      };
      ctx.save();
      renderRaptorPose(ctx, dir, pose, pal);
      ctx.restore();
    },

    /**
     * Render sống động 120-240FPS+ với đá vuốt liềm 3 pha, quạt lông đuôi 4 đốt & bước chạy lò xo (0% shadowBlur)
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
      renderRaptorPose(LIVE_CELL_CTX, tf.dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[RAPTOR_MODEL.id] = RAPTOR_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
