/**
 * Đường dẫn lưu file: data/models/model_sabertooth.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #06 (Nhóm Gốc — Mãnh Thú Băng Hà & Thảo Nguyên)
 * Loài: Sói Răng Kiếm / Smilodon (id: 'sabertooth') — Hệ Cạn | SizeTier 2 | Tier Medium | Carnivore | Tứ Chi
 * Chuẩn v1.8.8 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 78x52 -> 78x52px (tỷ lệ pixel 1:1 sắc nét) đúng tầm vóc Smilodon vai vạm vỡ, lưng uyển chuyển,
 *   đuôi cộc linh miêu 2 đốt đặc trưng và cặp nanh kiếm cong dài; 0% khối hộp chữ nhật thô.
 * - Phối màu vàng hổ phách (golden-ochre) + vằn nâu gụ & lông bờm kem ngà độc nhất, đổ bóng 4 sắc độ thể tích
 *   (rimHighlight -> base -> midShadow -> deep), 2 chân phía xa tối hơn 21% lệch pha 5px ở góc ngang.
 * - Nhịp bước chéo 4 chân (legFR, legFF, legNR, legNF), đòn vồ cào vung vuốt & ngoác hàm rộng 120° lộ cặp nanh kiếm,
 *   đáy 4 bàn chân đệm thịt chạm sát đáy khung vẽ (y = 50 -> 0px hở đất ở cả 4 hướng).
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: sư tử/hổ con mắt to 2 đốm sáng, má hồng, nanh sữa bé xinh, chân mập),
 *   dị hình Đực/Cái (bờm dày oai vệ ở con Đực), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 78;
  const CELL_H = 52;
  const DISPLAY_W = 78;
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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 230, g: 155, b: 58 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 230, g: 155, b: 58 };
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
    const base = baseHex || '#e69b3a';
    const rim = rimHex || mixHex(base, '#fff1bd', 0.42);
    const mid = midHex || shadeHex(base, 0.74);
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
   * Vẽ đoạn nối thuôn mượt 4 sắc độ (chân 4 chi cơ bắp, đuôi cộc linh miêu)
   */
  function drawTaperedSeg(ctx, x0, y0, x1, y1, r0, r1, tones, far) {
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
    }
  }

  /**
   * Dựng hình giải phẫu Sói Răng Kiếm (Smilodon) HD Pixel Art 2.5D vào khung 78x52
   */
  function renderSabertoothPose(ctx, dir, pose, pal) {
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const isMale = pal.gender === 'male' || pal.gender === 'M';
    const elemId = pal.elemId || null;

    // Bảng màu 4 sắc độ vàng hổ phách Smilodon + bờm nâu ấm + bụng & mõm kem ngà
    const bodyTones = build4Tones(
      pal.base || '#e69b3a',
      pal.rimHighlight || pal.light || '#ffd382',
      pal.midShadow || pal.dark || '#b0691e',
      pal.deepShadow || pal.deep || '#66370d'
    );
    const maneTones = build4Tones(
      mixHex(pal.base || '#e69b3a', '#7c4116', 0.42),
      mixHex(pal.light || '#ffd382', '#d99a52', 0.45),
      shadeHex(pal.dark || '#b0691e', 0.78),
      '#472108'
    );
    const bellyTones = build4Tones(
      pal.belly || '#fff4d4',
      '#fffdf2',
      mixHex(pal.belly || '#fff4d4', '#cfb382', 0.48),
      '#8f7248'
    );

    const stripeDark = '#52290b';
    const earTipDark = '#301a0b';
    const noseCol = '#3b1e16';
    const saberCol = pal.accent || '#fff4d4';
    const saberHi = '#ffffff';
    const saberShade = '#cfc09d';
    const clawCol = '#f2ede0';
    const mouthRed = '#c93c49';
    const mouthDeep = '#6b1824';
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
    const neck0 = pose.neck0 || { dx: 0, dy: 0 };
    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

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
      // Đuôi cộc linh miêu nằm duỗi bên trái
      drawTaperedSeg(ctx, 18, 43 + bShift, 11, 46, 2.2, 1.5, bodyTones, false);
      px(ctx, 9, 45, 3, 2, earTipDark);

      // Chân sau xa & chân trước xa (tối hơn 21%) duỗi sát đáy y = 50
      drawTaperedSeg(ctx, 24, 44, 19, 49, 2.8, 2.2, bodyTones, true);
      px(ctx, 17, 48, 5, 2, bellyTones.farBase);
      drawTaperedSeg(ctx, 48, 44, 56, 49, 3.0, 2.2, bodyTones, true);
      px(ctx, 54, 48, 5, 2, bellyTones.farBase);

      // Thân mãnh thú vạm vỡ nằm nghiêng bẹt sát đất (4 sắc độ)
      drawOrganicBlob(ctx, 35, 42 + bShift, 17, 7.2, bodyTones);
      drawOrganicBlob(ctx, 35, 46 + bShift, 13, 3.4, bellyTones, { noRim: true });
      // Sọc vằn báo trên hông
      px(ctx, 26, 37 + bShift, 2, 4, stripeDark);
      px(ctx, 32, 36 + bShift, 2, 5, stripeDark);
      px(ctx, 38, 37 + bShift, 2, 4, stripeDark);
      drawElemSparks(30, 35 + bShift, 44, 36 + bShift);

      // Chân gần gập sát đất
      drawTaperedSeg(ctx, 28, 44, 24, 49, 3.2, 2.3, bodyTones, false);
      px(ctx, 22, 48, 5, 2, bellyTones.base);
      drawTaperedSeg(ctx, 44, 44, 50, 49, 3.4, 2.4, bodyTones, false);
      px(ctx, 48, 48, 6, 2, bellyTones.base);

      // Bờm & đầu gục xuống đất bên phải
      if (isMale && !isBaby) {
        drawOrganicBlob(ctx, 51, 41 + bShift, 6.5, 6.2, maneTones);
      }
      drawOrganicBlob(ctx, 57, 42, isBaby ? 6.6 : 6.2, isBaby ? 5.6 : 5.2, bodyTones);
      // Tai tròn đầu đen
      px(ctx, 53, 35, 3, 3, bodyTones.base);
      px(ctx, 53, 35, 2, 1, earTipDark);
      // Mõm nằm ngang + cặp nanh kiếm lộ rõ
      px(ctx, 61, 41, 7, 5, bellyTones.base);
      px(ctx, 66, 41, 2, 2, noseCol);
      px(ctx, 63, 45, 2, isBaby ? 3 : 5, saberCol);
      px(ctx, 63, 45, 1, isBaby ? 2 : 4, saberHi);
      // Mắt nhắm chữ X
      px(ctx, 56, 40, 1, 1, eyeCol);
      px(ctx, 58, 40, 1, 1, eyeCol);
      px(ctx, 57, 41, 1, 1, eyeCol);
      px(ctx, 56, 42, 1, 1, eyeCol);
      px(ctx, 58, 42, 1, 1, eyeCol);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const lFL = Math.round(clamp(legFF.y, -3, 0));
      const lFR = Math.round(clamp(legNF.y, -3, 0));
      const lRL = Math.round(clamp(legFR.y, -3, 0));
      const lRR = Math.round(clamp(legNR.y, -3, 0));
      const bobY = Math.round(breathY);
      const atkPush = Math.round(str * 2.8 - ant * 1.4 - rec * 0.8);
      const gx = Math.round(clamp(glanceX * 1.4, -2, 2));
      const gy = Math.round(clamp(glanceY * 0.8, -1, 1));

      // Hai chân sau thấp thoáng phía sau (tối hơn 21%)
      px(ctx, 25, 35 + lRL, 4, 11, bodyTones.farMid);
      px(ctx, 24, 44 + lRL, 6, 3, bellyTones.farBase);
      px(ctx, 49, 35 + lRR, 4, 11, bodyTones.farMid);
      px(ctx, 48, 44 + lRR, 6, 3, bellyTones.farBase);

      // Thân vai vạm vỡ 4 sắc độ
      drawOrganicBlob(ctx, 39, 31 + bobY, isBaby ? 11.2 : 12.2, isBaby ? 8.6 : 9.4, bodyTones);
      drawOrganicBlob(ctx, 39, 34 + bobY, 7.6, 5.8, bellyTones, { noRim: true });
      px(ctx, 29, 27 + bobY, 2, 3, stripeDark);
      px(ctx, 47, 27 + bobY, 2, 3, stripeDark);
      drawElemSparks(30, 24 + bobY, 46, 24 + bobY);

      // Hai chân trước cơ bắp cực khỏe + đệm bàn chân chạm sát đáy y = 50 (0px hở đất!)
      const drawFrontPaw = (cx, liftY, isSlash) => {
        const slashLift = isSlash ? Math.round(-str * 5) : 0;
        const fy = 50 + liftY + slashLift;
        drawTaperedSeg(ctx, cx, 35 + bobY, cx, fy - 3, 3.2, 2.5, bodyTones, false);
        px(ctx, cx - 2, 36 + bobY, 3, 2, stripeDark);
        // Bàn chân tròn có đệm lông kem + móng sắc
        px(ctx, cx - 3, fy - 2, 7, 3, bellyTones.base);
        px(ctx, cx - 2, fy - 3, 5, 1, bellyTones.rim);
        px(ctx, cx - 3, fy, 7, 1, bellyTones.mid);
        if (isSlash && str > 0.3) {
          px(ctx, cx - 3, fy + 1, 1, 2, clawCol);
          px(ctx, cx,     fy + 1, 1, 2, clawCol);
          px(ctx, cx + 3, fy + 1, 1, 2, clawCol);
        } else {
          px(ctx, cx - 2, fy, 1, 1, clawCol);
          px(ctx, cx + 2, fy, 1, 1, clawCol);
        }
      };
      drawFrontPaw(31, lFL, false);
      drawFrontPaw(47, lFR, isAtk && str > 0.25);

      // Bờm vai & má dày (đè lên mũi yên khi quay down!)
      const hx = 39 + gx;
      const hy = (isBaby ? 20 : 19) + bobY + atkPush + gy;
      if (isMale && !isBaby) {
        drawOrganicBlob(ctx, hx, hy + 2, 11.4, 9.2, maneTones);
        px(ctx, hx - 10, hy + 5, 3, 3, maneTones.mid);
        px(ctx, hx + 7,  hy + 5, 3, 3, maneTones.mid);
      } else {
        drawOrganicBlob(ctx, hx, hy + 2, isBaby ? 9.2 : 9.4, 7.6, bodyTones);
      }

      // Đôi tai tròn linh miêu chóp đen + lông tai trắng
      const earH = isBaby ? 5 : 4;
      px(ctx, hx - 9, hy - 8, 4, earH, bodyTones.base);
      px(ctx, hx - 9, hy - 9, 3, 2, earTipDark);
      px(ctx, hx - 8, hy - 6, 2, 2, bellyTones.rim);
      px(ctx, hx + 5, hy - 8, 4, earH, bodyTones.base);
      px(ctx, hx + 6, hy - 9, 3, 2, earTipDark);
      px(ctx, hx + 6, hy - 6, 2, 2, bellyTones.rim);

      // Hộp sọ rộng oai vệ (con non tròn bầu bĩnh)
      drawOrganicBlob(ctx, hx, hy, isBaby ? 8.6 : 8.2, isBaby ? 7.0 : 6.4, bodyTones);
      // Lông má hai bên xù sắc nét
      px(ctx, hx - 10, hy + 1, 3, 4, bellyTones.base);
      px(ctx, hx + 7,  hy + 1, 3, 4, bellyTones.base);
      // Sọc trán mãnh thú
      px(ctx, hx - 2, hy - 5, 1, 3, stripeDark);
      px(ctx, hx + 1, hy - 5, 1, 3, stripeDark);

      // Đôi mắt
      drawEye(hx - (isBaby ? 6 : 5), hy - 2, gx, false);
      drawEye(hx + 2, hy - 2, gx, false);

      // Mõm trắng kem + mũi nâu đen + cặp NANH KIẾM NGÀ DÀI uy lực!
      const jawOpen = isAtk && str > 0.25;
      drawOrganicBlob(ctx, hx, hy + 3, 5.2, 3.0, bellyTones, { noRim: true });
      px(ctx, hx - 2, hy + 1, 4, 2, noseCol);
      px(ctx, hx - 1, hy + 1, 2, 1, '#6e4033');

      if (jawOpen) {
        // Ngoác hàm rộng 120° lộ khoang miệng đỏ thẫm
        px(ctx, hx - 4, hy + 4, 8, 6, mouthDeep);
        px(ctx, hx - 3, hy + 6, 6, 3, mouthRed);
        px(ctx, hx - 4, hy + 9, 8, 2, bellyTones.mid);
        // Cặp nanh kiếm dài vút xuống hai bên hàm!
        const fangLen = isBaby ? 4 : 7;
        px(ctx, hx - 4, hy + 4, 2, fangLen, saberCol);
        px(ctx, hx - 4, hy + 4, 1, fangLen - 1, saberHi);
        px(ctx, hx - 3, hy + 4 + fangLen - 2, 1, 2, saberShade);
        px(ctx, hx + 2, hy + 4, 2, fangLen, saberCol);
        px(ctx, hx + 2, hy + 4, 1, fangLen - 1, saberHi);
        px(ctx, hx + 3, hy + 4 + fangLen - 2, 1, 2, saberShade);
      } else {
        // Cặp nanh kiếm nhô xuống ngay cả khi ngậm miệng!
        const fangLen = isBaby ? 3 : 6;
        px(ctx, hx - 4, hy + 4, 2, fangLen, saberCol);
        px(ctx, hx - 4, hy + 4, 1, fangLen - 1, saberHi);
        px(ctx, hx + 2, hy + 4, 2, fangLen, saberCol);
        px(ctx, hx + 2, hy + 4, 1, fangLen - 1, saberHi);
      }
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
      px(ctx, 26, 34 + lFL, 4, 11, bodyTones.farMid);
      px(ctx, 25, 43 + lFL, 5, 2, bellyTones.farBase);
      px(ctx, 48, 34 + lFR, 4, 11, bodyTones.farMid);
      px(ctx, 48, 43 + lFR, 5, 2, bellyTones.farBase);

      // Đầu & đôi tai nhô cao phía trước (tách biệt hoàn toàn khỏi vùng lưng giữa đặt yên!)
      const hx = 39 + Math.round(clamp(glanceX * 1.2, -2, 2));
      const hy = (isBaby ? 17 : 15) + bobY;
      if (isMale && !isBaby) {
        drawOrganicBlob(ctx, hx, hy + 3, 10.6, 8.2, maneTones);
      }
      drawOrganicBlob(ctx, hx, hy, isBaby ? 8.2 : 7.6, isBaby ? 6.4 : 5.8, bodyTones);
      px(ctx, hx - 8, hy - 7, 4, 4, bodyTones.base);
      px(ctx, hx - 8, hy - 8, 3, 2, earTipDark);
      px(ctx, hx + 4, hy - 7, 4, 4, bodyTones.base);
      px(ctx, hx + 5, hy - 8, 3, 2, earTipDark);

      // Thân lưng rộng cơ bắp đặt yên chuẩn ở giữa lưng (y ~ 26..34)
      drawOrganicBlob(ctx, 39, 32 + bobY, isBaby ? 11.4 : 12.4, isBaby ? 9.2 : 10.0, bodyTones);
      px(ctx, 33, 25 + bobY, 12, 2, stripeDark);
      px(ctx, 32, 30 + bobY, 14, 2, stripeDark);
      px(ctx, 34, 35 + bobY, 10, 2, stripeDark);
      px(ctx, 35, 23 + bobY, 8, 1, bodyTones.rim);
      drawElemSparks(31, 27 + bobY, 45, 27 + bobY);

      // Hai chân sau cơ bắp chạm sát đáy y = 50 (0px hở đất!)
      const drawBackPaw = (cx, liftY, far) => {
        const fy = 50 + liftY;
        const cM = far ? bodyTones.farMid : bodyTones.mid;
        const cP = far ? bellyTones.farBase : bellyTones.base;
        drawTaperedSeg(ctx, cx, 36 + bobY, cx, fy - 3, 3.3, 2.4, bodyTones, far);
        px(ctx, cx - 3, fy - 2, 7, 3, cP);
        px(ctx, cx - 3, fy, 7, 1, cM);
      };
      drawBackPaw(31, lRL, true);
      drawBackPaw(47, lRR, false);

      // Đuôi cộc linh miêu 2 đốt chóp đen (tailOverlay đè sau lưng yên)
      const t0x = 39 + Math.round(tail0.dx * 0.7);
      const t1x = 39 + Math.round(tail1.dx * 1.1);
      drawTaperedSeg(ctx, 39, 38 + bobY, t0x, 42 + bobY, 2.8, 2.2, bodyTones, false);
      drawTaperedSeg(ctx, t0x, 42 + bobY, t1x, 45 + bobY, 2.2, 1.8, bodyTones, false);
      px(ctx, t1x - 2, 44 + bobY, 4, 3, earTipDark);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    const atkX = Math.round(str * 3.4 - ant * 2.2 - rec * 1.2);
    const atkY = Math.round(str * 1.4 - ant * 1.2 + rec * 0.6);

    // Hàm vẽ 4 chân hổ/sói răng kiếm cơ bắp chạm sát đáy y = 50 (0px hở đất!)
    const drawSidePawLeg = (hipX, hipY, stepX, liftY, far, isFront, isSlash) => {
      const clampedLift = Math.round(clamp(liftY, -5, 0));
      const slashX = isSlash ? Math.round(str * 7) : 0;
      const slashY = isSlash ? Math.round(-str * 6) : 0;
      const footX = Math.round(hipX + (isFront ? 2 : -1) + stepX + slashX);
      const footY = 50 + clampedLift + slashY;
      const kneeX = Math.round(hipX + (isFront ? 1 : -2) + stepX * 0.45 + slashX * 0.5);
      const kneeY = 41 + Math.round((clampedLift + slashY) * 0.45);

      const cP = far ? bellyTones.farBase : bellyTones.base;
      const cPM = far ? bellyTones.farMid : bellyTones.mid;
      const cClaw = far ? shadeHex(clawCol, 0.79) : clawCol;

      // Đùi / bắp vai săn chắc
      drawOrganicBlob(ctx, hipX, hipY + bobY, isFront ? 4.8 : 5.2, isFront ? 5.6 : 5.8, bodyTones, { far });
      if (!far) px(ctx, hipX - 2, hipY - 1 + bobY, 3, 2, stripeDark);
      // Cẳng chân cơ bắp nối gối -> cổ chân
      drawTaperedSeg(ctx, hipX, hipY + 3 + bobY, kneeX, kneeY, isFront ? 3.2 : 3.0, 2.3, bodyTones, far);
      drawTaperedSeg(ctx, kneeX, kneeY, footX, footY - 2, 2.3, 2.0, bodyTones, far);
      // Bàn chân đệm thịt kem ngà chạm đáy y = 50 (footGap = 0)
      px(ctx, footX - 2, footY - 2, 7, 3, cP);
      px(ctx, footX - 2, footY, 7, 1, cPM);
      px(ctx, footX + 4, footY - 1, 2, 2, cClaw);
      if (isSlash && str > 0.3) {
        // Bung 3 móng vuốt sắc bén khi vồ cào!
        px(ctx, footX + 5, footY - 3, 2, 1, cClaw);
        px(ctx, footX + 6, footY - 1, 2, 1, cClaw);
        px(ctx, footX + 5, footY + 1, 2, 1, cClaw);
      }
    };

    // 4.1 HAI CHÂN PHÍA XA (tối hơn 21%, lệch pha ngang +5px so với chân gần!)
    drawSidePawLeg(27, 34, clamp(legFR.x, -4.5, 4.5), legFR.y, true, false, false);
    drawSidePawLeg(52, 33, clamp(legFF.x, -4.5, 4.5), legFF.y, true, true, false);

    // 4.2 ĐUÔI CỘC LINH MIÊU 2 ĐỐT CHÓP ĐEN (đặc trưng sinh học Smilodon!)
    const t0y = 28 + bobY + Math.round(tail0.dy * 0.7);
    const t1y = 25 + bobY + Math.round(tail1.dy * 1.1);
    drawTaperedSeg(ctx, 18, 30 + bobY, 12, t0y, 2.8, 2.2, bodyTones, false);
    drawTaperedSeg(ctx, 12, t0y, 8,  t1y, 2.2, 1.8, bodyTones, false);
    px(ctx, 6, t1y - 1, 4, 3, earTipDark);
    if (elemId) drawElemSparks(6, t1y - 2, 13, t0y - 2);

    // 4.3 THÂN MÃNH THÚ VẠM VỠ — 4 SẮC ĐỘ THỂ TÍCH (vai cao cơ bắp, eo thon linh hoạt, 0% hình hộp)
    // Hông sau
    drawOrganicBlob(ctx, 25, 31 + bobY, isBaby ? 8.8 : 9.6, isBaby ? 6.8 : 7.4, bodyTones, { skewX: -1.0 });
    // Thân giữa & lồng ngực vạm vỡ
    drawOrganicBlob(ctx, 36, 30 + bobY, isBaby ? 11.5 : 12.6, isBaby ? 7.2 : 7.8, bodyTones, { skewX: 0.5 });
    // Vai trước nở rộng đầy uy lực
    drawOrganicBlob(ctx, 47, 29 + bobY, isBaby ? 8.4 : 9.4, isBaby ? 7.6 : 8.4, bodyTones, { skewX: 1.5 });
    // Bụng kem ngà mềm mại
    drawOrganicBlob(ctx, 36, 35 + bobY, isBaby ? 11.5 : 13.0, 3.0, bellyTones, { noRim: true });

    // Hoa văn vằn hổ / đốm báo nâu gụ trên thân
    px(ctx, 23, 25 + bobY, 2, 5, stripeDark);
    px(ctx, 28, 24 + bobY, 2, 6, stripeDark);
    px(ctx, 34, 23 + bobY, 2, 6, stripeDark);
    px(ctx, 40, 23 + bobY, 2, 5, stripeDark);
    px(ctx, 31, 31 + bobY, 2, 2, stripeDark);
    px(ctx, 37, 30 + bobY, 2, 2, stripeDark);
    if (isBaby) {
      // Đốm lông sư tử/hổ con đáng yêu
      px(ctx, 26, 29 + bobY, 2, 2, stripeDark);
      px(ctx, 43, 28 + bobY, 2, 2, stripeDark);
    }
    drawElemSparks(32, 21 + bobY, 44, 20 + bobY);

    // 4.4 HAI CHÂN PHÍA GẦN (sáng rõ, hipX = 22 & 47, chân trước gần tung đòn vồ cào khi strike!)
    drawSidePawLeg(22, 34, clamp(legNR.x, -4.5, 4.5), legNR.y, false, false, false);
    drawSidePawLeg(47, 33, clamp(legNF.x, -4.5, 4.5), legNF.y, false, true, isAtk && str > 0.25);

    // 4.5 BỜM CỔ OAI VỆ & ĐẦU SMILODON VỚI CẶP NANH KIẾM CONG DÀI
    const n0x = Math.round(neck0.dx * 0.4 + atkX * 0.45);
    const hx = (isBaby ? 56 : 57) + atkX + Math.round(clamp(glanceX * 0.8, -1.5, 1.5));
    const hy = (isBaby ? 23 : 21) + bobY + atkY + Math.round(clamp(glanceY * 0.6, -1, 1));

    // Bờm vai & cổ xù (con Đực trưởng thành có bờm nâu vàng cực dày oai phong!)
    if (isMale && !isBaby) {
      drawOrganicBlob(ctx, 52 + n0x, 25 + bobY + Math.round(atkY * 0.5), 7.6, 8.2, maneTones, { skewX: 1.0 });
      px(ctx, 46 + n0x, 20 + bobY, 4, 3, maneTones.rim);
      px(ctx, 47 + n0x, 29 + bobY, 5, 3, maneTones.deep);
    } else {
      drawOrganicBlob(ctx, 52 + n0x, 25 + bobY + Math.round(atkY * 0.5), 5.6, 6.2, bodyTones);
    }

    // Tai xa (tối hơn 21%)
    px(ctx, hx + 1, hy - 8, 3, 3, bodyTones.farBase);
    px(ctx, hx + 2, hy - 9, 2, 2, earTipDark);

    // Hộp sọ mãnh thú vuông vức khỏe khoắn (con non bầu bĩnh)
    drawOrganicBlob(ctx, hx, hy, isBaby ? 6.8 : 6.4, isBaby ? 6.0 : 5.4, bodyTones);
    // Lông má kem xù đặc trưng linh miêu/Smilodon
    px(ctx, hx - 4, hy + 2, 5, 4, bellyTones.base);
    px(ctx, hx - 5, hy + 3, 3, 3, bellyTones.mid);

    // Tai gần chóp đen + lông trắng trong tai
    px(ctx, hx - 4, hy - 7, 4, 4, bodyTones.base);
    px(ctx, hx - 4, hy - 8, 3, 2, earTipDark);
    px(ctx, hx - 3, hy - 6, 2, 2, bellyTones.rim);

    // Mắt
    drawEye(hx + (isBaby ? 0 : 1), hy - 2, glanceX, true);

    // 4.6 MÕM MÃNH THÚ & CẶP NANH KIẾM NGÀ DÀI (Ngoác hàm rộng 120° khi strike!)
    const jawOpen = isAtk && str > 0.25;
    const mx = hx + 5;
    const my = hy - 1;
    const mLen = isBaby ? 6 : 8;
    const fangLen = isBaby ? 4 : 8;

    if (jawOpen) {
      // Hàm trên nâng cao + mũi nâu đen
      px(ctx, mx, my - 2, mLen, 4, bodyTones.base);
      px(ctx, mx + 1, my - 3, mLen - 2, 1, bodyTones.rim);
      px(ctx, mx, my, mLen, 2, bellyTones.base);
      px(ctx, mx + mLen - 2, my - 2, 2, 2, noseCol);
      // Khoang miệng đỏ thẫm
      px(ctx, mx, my + 2, mLen - 2, 5, mouthDeep);
      px(ctx, mx + 1, my + 4, mLen - 3, 3, mouthRed);
      // Hàm dưới ngoác sâu xuống (Smilodon 120° gape) + răng dưới
      px(ctx, mx - 1, my + 7, mLen - 1, 2, bellyTones.mid);
      px(ctx, mx + mLen - 4, my + 5, 1, 2, saberCol);
      // CẶP NANH KIẾM CONG DÀI TỎA SÁNG (nanh xa tối 21%, nanh gần sáng bóng!)
      px(ctx, mx + mLen - 2, my + 2, 2, fangLen - 1, shadeHex(saberCol, 0.79));
      px(ctx, mx + mLen - 4, my + 2, 2, fangLen, saberCol);
      px(ctx, mx + mLen - 4, my + 2, 1, fangLen - 1, saberHi);
      px(ctx, mx + mLen - 3, my + 2 + fangLen - 2, 1, 2, saberShade);
    } else {
      // Mõm khép oai vệ + mũi nâu đen
      px(ctx, mx, my, mLen, 4, bodyTones.base);
      px(ctx, mx + 1, my - 1, mLen - 2, 1, bodyTones.rim);
      px(ctx, mx, my + 2, mLen, 3, bellyTones.base);
      px(ctx, mx + mLen - 2, my, 2, 2, noseCol);
      px(ctx, mx, my + 4, mLen - 1, 1, bellyTones.mid);
      // Cặp nanh kiếm ngà nhô dài bên dưới mép hàm trên!
      px(ctx, mx + mLen - 2, my + 4, 2, fangLen - 2, shadeHex(saberCol, 0.79));
      px(ctx, mx + mLen - 4, my + 4, 2, fangLen - 1, saberCol);
      px(ctx, mx + mLen - 4, my + 4, 1, fangLen - 2, saberHi);
      px(ctx, mx + mLen - 3, my + 4 + fangLen - 3, 1, 2, saberShade);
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

  const SABERTOOTH_MODEL = {
    id: 'sabertooth',
    name: 'Sói Răng Kiếm',
    habitat: 'land',
    weightClass: 'medium',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 42,

    // Z-Order 4 hướng: down đầu/tai/bờm đè lên trước mũi yên; up đuôi cộc linh miêu đè sau lưng yên
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.34,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với tọa độ vẽ 78x52 -> 78x52
    headAnchor: {
      down:  pxToAnchor(39, 19),
      up:    pxToAnchor(39, 15),
      left:  pxToAnchor(CELL_W - 57, 21),
      right: pxToAnchor(57, 21)
    },
    spineAnchor: {
      down:  pxToAnchor(39, 25),
      up:    pxToAnchor(39, 29),
      left:  pxToAnchor(CELL_W - 36, 23),
      right: pxToAnchor(36, 23)
    },
    saddleAnchor: {
      down:  pxToAnchor(39, 25),
      up:    pxToAnchor(39, 29),
      left:  pxToAnchor(CELL_W - 36, 23),
      right: pxToAnchor(36, 23)
    },
    mouthAnchor: {
      down:  pxToAnchor(39, 25),
      up:    pxToAnchor(39, 14),
      left:  pxToAnchor(CELL_W - 69, 23),
      right: pxToAnchor(69, 23)
    },
    muzzleAnchor: {
      down:  pxToAnchor(39, 25),
      up:    pxToAnchor(39, 14),
      left:  pxToAnchor(CELL_W - 69, 23),
      right: pxToAnchor(69, 23)
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (tương thích 100% creature_model_engine.js v1.8.7+)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
      const stride = isWalkA ? 4.2 : isWalkB ? -4.0 : 0;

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
        tail0: { dx: isWalkA ? -0.8 : isWalkB ? 0.8 : 0, dy: isWalkA ? -1.4 : isBlink ? -0.6 : 0 },
        tail1: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : 0, dy: isWalkA ? -2.0 : isBlink ? -0.9 : 0 },
        neck0: { dx: 0, dy: 0 },
        legFR: { x: -stride * 0.8, y: isWalkB ? -2.5 : 0 },
        legFF: { x: stride * 0.8,  y: isWalkA ? -2.5 : 0 },
        legNR: { x: stride,        y: isWalkA ? -2.5 : 0 },
        legNF: { x: -stride,       y: isWalkB ? -2.5 : 0 }
      };
      ctx.save();
      renderSabertoothPose(ctx, dir, pose, pal);
      ctx.restore();
    },

    /**
     * Render sống động 120-240FPS+ với 4 chân chéo vòng cung, nanh kiếm cong & vồ cào 3 pha (0% shadowBlur)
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
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderSabertoothPose(LIVE_CELL_CTX, tf.dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[SABERTOOTH_MODEL.id] = SABERTOOTH_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);