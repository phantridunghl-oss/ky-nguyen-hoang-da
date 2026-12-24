/**
 * Đường dẫn lưu file: data/models/model_dodo.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #01 (Nhóm Gốc — Khởi Đầu Thảo Nguyên & Bờ Biển)
 * Loài: Dodo (id: 'dodo') — Hệ Cạn | SizeTier 1 | Tier Small | Passive | Chim Không Bay Mauritius
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 56x48 -> 52x45px chuẩn tỷ lệ chim Dodo nhỏ gọn (so với Hero ~48px), 0% khối hộp chữ nhật thô.
 * - Phối màu lông xám xanh Mauritius countershading đặc trưng, đổ bóng 4 sắc độ thể tích
 *   (rimHighlight -> base -> midShadow -> deep), chân & cánh phía xa tối hơn 21% lệch pha 5px ở góc ngang.
 * - Giải phẫu sắc nét: mỏ móc phồng đa sắc (gốc vàng nghệ, sống mỏ ngà, đầu móc nâu than), mặt nạ má nhạt,
 *   cổ chữ S xếp vảy lông, cánh cụt 3 tầng lông cong, chùm đuôi xù 3 lọn kem lệch pha, bàn chân 3 ngón chạm đáy 0px.
 * - Hỗ trợ đầy đủ dạng Con Non dễ thương (isBaby: mắt to 2 đốm sáng, má hồng, lông tơ xù, mỏ ngắn xinh),
 *   dị hình Đực/Cái (mào lông vàng & dải cổ hổ phách ở con Đực), nguyên tố Hỏa/Băng/Lôi/Độc, KO/Corpse & HitFlash.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 56;
  const CELL_H = 48;
  const DISPLAY_W = 52;
  const DISPLAY_H = 45;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 143, g: 158, b: 168 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 143, g: 158, b: 168 };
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
    const base = baseHex || '#8f9ea8';
    const rim = rimHex || mixHex(base, '#eef6fb', 0.34);
    const mid = midHex || shadeHex(base, 0.78);
    const deep = deepHex || shadeHex(base, 0.56);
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
   * Vẽ hình khối hữu cơ 4 sắc độ thể tích theo từng dòng ngang (0% khối hộp chữ nhật thô)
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
    const topFlat = o.topFlat || 0;

    for (let dy = -iry; dy <= iry; dy++) {
      const ny = dy / (iry + 0.35);
      const sq = 1 - ny * ny;
      if (sq <= 0) continue;
      let halfW = rx * Math.sqrt(sq);
      if (topFlat && dy < 0) halfW *= (1 - topFlat * (-ny * 0.2));
      const w = Math.max(1, Math.round(halfW * 2));
      const rowX = Math.round(cx - w / 2 + ny * skewX);
      const rowY = Math.round(cy + dy);

      let col = cBase;
      if (ny < -0.58 && !o.noRim) col = cRim;
      else if (ny > 0.62) col = cDeep;
      else if (ny > 0.25) col = cMid;

      px(ctx, rowX, rowY, w, 1, col);

      // Viền bóng bên dưới & điểm sáng chéo tự nhiên
      if (!o.noRim && ny >= -0.58 && ny < -0.18 && w >= 5) {
        px(ctx, rowX + 1, rowY, Math.max(2, Math.round(w * 0.42)), 1, cRim);
      }
      if (ny >= -0.15 && ny <= 0.28 && w >= 6) {
        px(ctx, rowX + w - 2, rowY, 2, 1, cMid);
      }
      if (ny > 0.25 && ny <= 0.62 && w >= 5) {
        px(ctx, rowX, rowY, 2, 1, cDeep);
      }
    }
  }

  /**
   * Vẽ đốt cổ / thân nối cong mượt bằng các lát pixel nối tiếp (0% ống chữ nhật thẳng)
   */
  function drawTaperedLimb(ctx, x0, y0, x1, y1, r0, r1, tones, far) {
    const steps = Math.max(4, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.6));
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
      const h = Math.max(1, Math.round(r * 1.6));
      const lx = Math.round(x - w / 2);
      const ly = Math.round(y - h / 2);
      px(ctx, lx, ly, w, h, cBase);
      if (h >= 2) {
        px(ctx, lx, ly, Math.max(1, Math.round(w * 0.75)), 1, cRim);
        px(ctx, lx, ly + h - 1, w, 1, cDeep);
      }
      if (h >= 3) {
        px(ctx, lx, ly + h - 2, w, 1, cMid);
      }
    }
  }

  /**
   * Dựng hình giải phẫu Dodo HD Pixel Art 2.5D vào khung 56x48
   */
  function renderDodoPose(ctx, dir, pose, pal) {
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const isMale = pal.gender === 'male' || pal.gender === 'M';
    const elemId = pal.elemId || null;

    // Bảng màu 4 sắc độ thể tích chuẩn Dodo Mauritius (xám xanh đại dương - bụng kem ấm - mỏ vàng móc nâu)
    const bodyTones = build4Tones(
      pal.base || '#8f9ea8',
      pal.rimHighlight || pal.light || '#c4d5df',
      pal.midShadow || pal.dark || '#657480',
      pal.deepShadow || pal.deep || '#3f4b56'
    );
    const wingTones = build4Tones(
      mixHex(pal.base || '#8f9ea8', '#546573', 0.24),
      mixHex(pal.light || '#c4d5df', '#eef5f8', 0.22),
      shadeHex(pal.dark || '#657480', 0.88),
      shadeHex(pal.deep || '#3f4b56', 0.82)
    );
    const bellyTones = build4Tones(
      pal.belly || '#ebe4d2',
      '#fbf8ef',
      mixHex(pal.belly || '#ebe4d2', '#b8ab92', 0.45),
      mixHex(pal.belly || '#ebe4d2', '#82745c', 0.65)
    );
    const faceTones = build4Tones(
      mixHex(pal.belly || '#ebe4d2', pal.base || '#8f9ea8', 0.32),
      '#f4efe2',
      mixHex(pal.belly || '#ebe4d2', '#8f8470', 0.42),
      '#6d6454'
    );
    const tailTones = build4Tones(
      '#f5f1e4',
      '#ffffff',
      '#d4ccb6',
      '#9e947d'
    );
    const beakTones = build4Tones(
      pal.accent || '#ffe169',
      pal.accentLight || '#fff3ad',
      pal.accentDark || '#d4a635',
      '#8f681c'
    );
    const footTones = build4Tones(
      '#e2a23f',
      '#f9ca72',
      '#b67824',
      '#784c14'
    );

    const beakHook = '#433425';
    const beakHookLight = '#6c563f';
    const beakGroove = '#8c7640';
    const mouthRed = '#c94343';
    const mouthDeep = '#7e1e26';
    const clawDark = '#3a2c1e';
    const blushCol = '#f28c98';
    const eyeCol = pal.eye || '#141720';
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
    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    // Vẽ vân nguyên tố sắc nét không dùng shadowBlur
    const drawElemAccents = (x1, y1, x2, y2) => {
      if (!elemId) return;
      if (elemId === 'fire') {
        px(ctx, x1, y1, 2, 1, '#ff7b24');
        px(ctx, x1 + 1, y1 - 1, 1, 1, '#ffe15a');
        px(ctx, x2, y2, 2, 1, '#ff5919');
        px(ctx, x2 + 1, y2 - 1, 1, 1, '#fff08a');
      } else if (elemId === 'ice') {
        px(ctx, x1, y1, 3, 1, '#a8f2ff');
        px(ctx, x1 + 1, y1 - 1, 1, 1, '#ffffff');
        px(ctx, x2, y2, 2, 1, '#5ce2ff');
        px(ctx, x2 + 1, y2, 1, 1, '#e8fcff');
      } else if (elemId === 'lightning') {
        px(ctx, x1, y1, 2, 1, '#ffe545');
        px(ctx, x1 + 1, y1 + 1, 2, 1, '#ffffff');
        px(ctx, x2, y2, 2, 1, '#ffd426');
        px(ctx, x2 - 1, y2 + 1, 1, 1, '#ffffff');
      } else if (elemId === 'poison') {
        px(ctx, x1, y1, 2, 2, '#6eff42');
        px(ctx, x1 + 1, y1, 1, 1, '#d9ffbf');
        px(ctx, x2, y2, 2, 1, '#54db2e');
        px(ctx, x2, y2 - 1, 1, 1, '#c8ffa6');
      }
    };

    // Vẽ mắt linh hoạt (Con non: 2 đốm sáng long lanh + má hồng; Trưởng thành: mắt tròn sáng 1 đốm phản quang)
    const drawEye = (ex, ey, lookShift, sideView) => {
      if (isBlink) {
        px(ctx, ex, ey + 1, isBaby ? 4 : 3, 1, eyeCol);
        px(ctx, ex + 1, ey + 2, isBaby ? 2 : 1, 1, bodyTones.mid);
        return;
      }
      if (isBaby) {
        // Mắt con non to long lanh với 2 điểm bắt sáng trắng
        px(ctx, ex, ey, 4, 4, eyeWhite);
        px(ctx, ex + (lookShift > 0 ? 1 : 0), ey + 1, 3, 3, eyeCol);
        px(ctx, ex + 1, ey, 1, 1, '#ffffff');
        px(ctx, ex + 2, ey + 2, 1, 1, '#ffffff');
        // Má hồng đáng yêu
        px(ctx, sideView ? ex - 1 : ex, ey + 4, 2, 1, blushCol);
      } else {
        px(ctx, ex, ey, 3, 3, eyeWhite);
        px(ctx, ex + (lookShift > 0 ? 1 : 0), ey + 1, 2, 2, eyeCol);
        px(ctx, ex, ey, 1, 1, '#ffffff');
        // Vòng mí vàng nhạt đặc trưng chim Dodo
        px(ctx, ex, ey - 1, 3, 1, faceTones.rim);
      }
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      const bShift = Math.round(breathY * 0.5);
      // Chân xa tối 21% duỗi sát đáy (y=46)
      drawTaperedLimb(ctx, 21, 41, 29, 44, 1.8, 1.5, footTones, true);
      px(ctx, 28, 44, 5, 2, footTones.farBase);
      px(ctx, 32, 45, 2, 1, clawDark);
      // Chân gần duỗi sát đất
      drawTaperedLimb(ctx, 15, 40, 22, 45, 2.0, 1.6, footTones, false);
      px(ctx, 21, 44, 5, 2, footTones.base);
      px(ctx, 25, 45, 2, 1, clawDark);

      // Chùm lông đuôi xù nằm bẹp bên trái
      drawOrganicBlob(ctx, 10, 35 + bShift, 5, 4, tailTones);
      drawOrganicBlob(ctx, 7, 33 + bShift, 3, 3, tailTones);
      px(ctx, 5, 32 + bShift, 2, 2, '#ffffff');

      // Thân tròn nằm nghiêng bẹt sát đất (4 sắc độ)
      drawOrganicBlob(ctx, 24, 37 + bShift, 12, 8, bodyTones);
      drawOrganicBlob(ctx, 24, 41 + bShift, 9, 4, bellyTones, { noRim: true });
      drawElemAccents(19, 31 + bShift, 28, 32 + bShift);

      // Cánh cụt buông thõng 3 lớp lông trên hông
      drawOrganicBlob(ctx, 22, 36 + bShift, 7, 4, wingTones);
      px(ctx, 18, 34 + bShift, 6, 1, wingTones.rim);
      px(ctx, 17, 37 + bShift, 5, 1, wingTones.deep);
      px(ctx, 15, 36 + bShift, 2, 2, bellyTones.base);

      // Cổ & đầu gục sát mặt đất bên phải
      drawTaperedLimb(ctx, 33, 36 + bShift, 38, 38, 4.0, 3.6, bodyTones, false);
      drawOrganicBlob(ctx, 40, 38, isBaby ? 6 : 5, isBaby ? 5 : 4.5, bodyTones);
      drawOrganicBlob(ctx, 42, 39, 3.5, 2.5, faceTones, { noRim: true });
      if (isMale && !isBaby) {
        px(ctx, 37, 32, 4, 2, beakTones.base);
        px(ctx, 38, 31, 3, 1, beakTones.rim);
      }

      // Mỏ móc nằm ngang sát đất
      const bkLen = isBaby ? 6 : 9;
      px(ctx, 44, 37, bkLen, 4, beakTones.base);
      px(ctx, 44, 37, bkLen - 1, 1, beakTones.rim);
      px(ctx, 44, 40, bkLen, 1, beakTones.mid);
      px(ctx, 44 + bkLen - 2, 39, 3, 3, beakHook);
      px(ctx, 44 + bkLen - 1, 39, 1, 1, beakHookLight);

      // Mắt nhắm chữ X / uể oải
      px(ctx, 39, 37, 1, 1, eyeCol);
      px(ctx, 41, 37, 1, 1, eyeCol);
      px(ctx, 40, 38, 1, 1, eyeCol);
      px(ctx, 39, 39, 1, 1, eyeCol);
      px(ctx, 41, 39, 1, 1, eyeCol);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const legLY = Math.round(clamp(legFar.y, -3, 0));
      const legRY = Math.round(clamp(legNear.y, -3, 0));
      const bobY = Math.round(breathY);
      const atkPush = Math.round(str * 3.0 - ant * 1.5 - rec * 0.8);
      const gx = Math.round(clamp(glanceX * 1.3, -2, 2));
      const gy = Math.round(clamp(glanceY * 0.8, -1, 1));
      const wingOut = Math.round((str * 3.2 + ant * 1.8));

      // Hai chân 3 ngón chắc khỏe chạm sát đáy y=46 (0px hở đất)
      const drawFrontFoot = (cx, liftY, far) => {
        const yFoot = 46 + liftY;
        const cB = far ? footTones.farBase : footTones.base;
        const cM = far ? footTones.farMid : footTones.mid;
        const cD = far ? footTones.farDeep : footTones.deep;
        const cR = far ? footTones.farRim : footTones.rim;
        // Ống chân có ngấn vảy
        px(ctx, cx - 1, yFoot - 8, 3, 7, cB);
        px(ctx, cx - 1, yFoot - 8, 1, 6, cR);
        px(ctx, cx + 1, yFoot - 7, 1, 5, cM);
        px(ctx, cx - 1, yFoot - 5, 3, 1, cD);
        // 3 ngón xòe bám đất ở y = 45..46
        px(ctx, cx - 4, yFoot - 1, 9, 2, cB);
        px(ctx, cx - 3, yFoot - 2, 7, 1, cR);
        px(ctx, cx - 4, yFoot, 2, 1, clawDark);
        px(ctx, cx,     yFoot, 2, 1, clawDark);
        px(ctx, cx + 3, yFoot, 2, 1, clawDark);
      };
      drawFrontFoot(22, legLY, false);
      drawFrontFoot(34, legRY, false);

      // Chùm lông đuôi thấp thoáng phía sau hông khi nhìn thẳng
      drawOrganicBlob(ctx, 28 + Math.round(tail1.dx * 0.5), 22 + bobY, 5, 3, tailTones, { far: true });

      // Đôi cánh cụt cong xếp lớp hai bên hông (xòe ra khi mổ)
      const wY = 29 + bobY - Math.round(wingOut * 0.5);
      drawOrganicBlob(ctx, 14 - wingOut, wY, 4 + Math.round(wingOut * 0.5), 6, wingTones, { far: true, skewX: -1.5 });
      px(ctx, 12 - wingOut, wY + 2, 2, 3, bellyTones.farBase);
      drawOrganicBlob(ctx, 42 + wingOut, wY, 4 + Math.round(wingOut * 0.5), 6, wingTones, { far: true, skewX: 1.5 });
      px(ctx, 42 + wingOut, wY + 2, 2, 3, bellyTones.farBase);

      // Thân tròn mập kiểu trái lê 4 sắc độ thể tích
      const bodyRy = isBaby ? 9 : 10;
      const bodyRx = isBaby ? 11.5 : 12.5;
      drawOrganicBlob(ctx, 28, 31 + bobY, bodyRx, bodyRy, bodyTones);
      // Ức kem sáng xếp vảy lông mềm
      drawOrganicBlob(ctx, 28, 33 + bobY, isBaby ? 8 : 8.5, 6.5, bellyTones, { noRim: true });
      px(ctx, 23, 28 + bobY, 10, 2, bellyTones.rim);
      px(ctx, 25, 30 + bobY, 6, 1, bellyTones.mid);
      // Dải cổ hổ phách cho con Đực trưởng thành
      if (isMale && !isBaby) {
        px(ctx, 22, 24 + bobY, 12, 2, beakTones.mid);
        px(ctx, 24, 25 + bobY, 8, 1, beakTones.base);
      }
      drawElemAccents(19, 25 + bobY, 35, 25 + bobY);

      // Cổ & đầu tròn đè lên trước mũi yên (down headOverlay)
      const hx = 28 + gx + Math.round(neck1.dx * 0.4);
      const hy = (isBaby ? 18 : 16) + bobY + atkPush + gy + Math.round(neck1.dy * 0.4);
      drawTaperedLimb(ctx, 28, 25 + bobY, hx, hy + 3, 5.5, 4.5, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 8.5 : 7.5, isBaby ? 7 : 6.2, bodyTones);
      // Mặt nạ lông má nhạt đặc trưng Dodo
      drawOrganicBlob(ctx, hx, hy + 2, isBaby ? 6.5 : 6, 4.2, faceTones, { noRim: true });

      // Mào đỉnh đầu (con Đực: mào lông vàng 3 chỏm; con Non: chỏm lông tơ xù)
      if (isBaby) {
        px(ctx, hx - 2, hy - 8, 4, 2, bodyTones.rim);
        px(ctx, hx - 1, hy - 9, 2, 1, '#ffffff');
      } else if (isMale) {
        px(ctx, hx - 4, hy - 8, 8, 2, beakTones.base);
        px(ctx, hx - 3, hy - 10, 6, 2, beakTones.rim);
        px(ctx, hx - 1, hy - 11, 2, 1, '#ffffff');
      } else {
        px(ctx, hx - 2, hy - 7, 4, 1, bodyTones.rim);
      }

      // Mắt hai bên cân đối
      drawEye(hx - (isBaby ? 7 : 6), hy - (isBaby ? 2 : 2), gx, false);
      drawEye(hx + 3, hy - (isBaby ? 2 : 2), gx, false);

      // Mỏ móc khổng lồ chính diện (mở há rộng khi tấn công)
      const jawOpen = isAtk && str > 0.25;
      const bw = isBaby ? 6 : 8;
      const bh = isBaby ? (jawOpen ? 7 : 5) : (jawOpen ? 10 : 7);
      px(ctx, hx - Math.floor(bw / 2), hy + 1, bw, bh, beakTones.base);
      px(ctx, hx - Math.floor(bw / 2) + 1, hy, bw - 2, 2, beakTones.rim);
      px(ctx, hx - Math.floor(bw / 2), hy + 3, 1, bh - 3, beakTones.mid);
      px(ctx, hx + Math.ceil(bw / 2) - 1, hy + 3, 1, bh - 3, beakTones.mid);
      // Lỗ mũi hai bên sống mỏ
      px(ctx, hx - 2, hy + 2, 1, 1, beakGroove);
      px(ctx, hx + 1, hy + 2, 1, 1, beakGroove);
      if (jawOpen) {
        px(ctx, hx - 3, hy + 5, 6, 3, mouthDeep);
        px(ctx, hx - 2, hy + 6, 4, 2, mouthRed);
      }
      // Móc mỏ nâu than uốn cong xuống dưới
      const hookY = hy + bh;
      px(ctx, hx - 2, hookY, 4, 3, beakHook);
      px(ctx, hx - 1, hookY, 2, 1, beakHookLight);
      px(ctx, hx - 1, hookY + 2, 2, 2, beakHook);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const legLY = Math.round(clamp(legFar.y, -3, 0));
      const legRY = Math.round(clamp(legNear.y, -3, 0));
      const bobY = Math.round(breathY);
      const wingOut = Math.round((str * 3.0 + ant * 1.6));

      // Hai chân phía sau chạm sát đáy y=46 (0px hở đất)
      const drawBackFoot = (cx, liftY, far) => {
        const yFoot = 46 + liftY;
        const cB = far ? footTones.farBase : footTones.base;
        const cM = far ? footTones.farMid : footTones.mid;
        const cD = far ? footTones.farDeep : footTones.deep;
        px(ctx, cx - 1, yFoot - 8, 3, 7, cB);
        px(ctx, cx + 1, yFoot - 7, 1, 6, cM);
        px(ctx, cx - 3, yFoot - 1, 7, 2, cB);
        px(ctx, cx - 3, yFoot, 7, 1, cD);
        // Ngón sau
        px(ctx, cx - 1, yFoot - 2, 2, 2, cM);
      };
      drawBackFoot(22, legLY, true);
      drawBackFoot(34, legRY, false);

      // Đầu phía trước lưng (nhô cao ở trên cổ, tách biệt hoàn toàn vùng lưng đặt yên!)
      const hx = 28 + Math.round(clamp(glanceX * 1.2, -2, 2));
      const hy = (isBaby ? 17 : 15) + bobY + Math.round(neck1.dy * 0.4);
      drawTaperedLimb(ctx, 28, 24 + bobY, hx, hy + 2, 5.2, 4.4, bodyTones, false);
      drawOrganicBlob(ctx, hx, hy, isBaby ? 8 : 7, isBaby ? 6.5 : 5.8, bodyTones);
      if (isBaby) {
        px(ctx, hx - 2, hy - 7, 4, 2, bodyTones.rim);
      } else if (isMale) {
        px(ctx, hx - 4, hy - 7, 8, 2, beakTones.base);
        px(ctx, hx - 2, hy - 9, 4, 2, beakTones.rim);
      }

      // Hai cánh cụt ốp lưng xếp tầng lông
      const wY = 29 + bobY - Math.round(wingOut * 0.4);
      drawOrganicBlob(ctx, 14 - wingOut, wY, 4 + Math.round(wingOut * 0.5), 6.5, wingTones, { far: true });
      px(ctx, 13 - wingOut, wY + 2, 2, 3, wingTones.farDeep);
      drawOrganicBlob(ctx, 42 + wingOut, wY, 4 + Math.round(wingOut * 0.5), 6.5, wingTones, { far: true });
      px(ctx, 41 + wingOut, wY + 2, 2, 3, wingTones.farDeep);

      // Thân lưng rộng đặt yên chuẩn ở giữa lưng (y ~ 26..34)
      drawOrganicBlob(ctx, 28, 31 + bobY, isBaby ? 11.5 : 12.5, isBaby ? 9 : 10, bodyTones);
      // Vân lông sống lưng 4 sắc độ
      px(ctx, 23, 24 + bobY, 10, 2, bodyTones.rim);
      px(ctx, 21, 27 + bobY, 14, 1, bodyTones.mid);
      px(ctx, 22, 30 + bobY, 12, 1, bodyTones.mid);
      drawElemAccents(20, 25 + bobY, 34, 25 + bobY);

      // Chùm lông đuôi xù màu kem 3 lọn lệch pha (đè lên phía sau yên)
      const t0x = Math.round(tail0.dx * 0.6);
      const t1x = Math.round(tail1.dx * 0.9);
      const t2x = Math.round(tail2.dx * 1.2);
      drawOrganicBlob(ctx, 28 + t0x, 36 + bobY, 6, 4.5, tailTones);
      drawOrganicBlob(ctx, 26 + t1x, 32 + bobY, 4.5, 4, tailTones);
      drawOrganicBlob(ctx, 30 + t1x, 32 + bobY, 4, 3.5, tailTones);
      drawOrganicBlob(ctx, 28 + t2x, 29 + bobY, 3.5, 3, tailTones);
      px(ctx, 27 + t2x, 27 + bobY, 3, 2, '#ffffff');
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    const atkX = Math.round(str * 3.0 - ant * 2.0 - rec * 1.2);
    const atkY = Math.round(str * 2.0 - ant * 1.2 + rec * 0.5);
    const wingLift = Math.round(-str * 3.5 - ant * 2.0 + rec * 0.6);

    // 4.1 CÁNH PHÍA XA NHÔ NHẸ KHI VỖ (tối hơn 21%)
    if (wingLift < -1) {
      drawOrganicBlob(ctx, 25, 24 + bobY + wingLift, 6, 3.5, wingTones, { far: true });
    }

    // 4.2 CHÂN PHÍA XA (tối hơn 21%, lệch pha ngang 5px so với chân gần, chạm sát đáy y=46!)
    const drawSideLeg = (hipX, stepX, liftY, far) => {
      const cR = far ? footTones.farRim : footTones.rim;
      const cB = far ? footTones.farBase : footTones.base;
      const cM = far ? footTones.farMid : footTones.mid;
      const cD = far ? footTones.farDeep : footTones.deep;
      const fx = Math.round(hipX + stepX);
      const footY = 46 + Math.round(clamp(liftY, -4, 0));
      const kneeX = Math.round(hipX - 1 + stepX * 0.4);
      const kneeY = 39 + Math.round(clamp(liftY, -4, 0) * 0.4);
      // Đùi lông ngắn
      px(ctx, hipX - 2, 35 + bobY, 5, 4, far ? bodyTones.farMid : bodyTones.mid);
      // Cẳng chân khớp cổ chân chim (chếch nhẹ ra sau rồi xuôi xuống)
      drawTaperedLimb(ctx, kneeX, kneeY, fx, footY - 1, 1.8, 1.5, footTones, far);
      // Ngấn vảy chân
      px(ctx, fx - 1, footY - 4, 3, 1, cD);
      // Bàn chân 3 ngón trước + 1 ngón sau bám chặt y = 45..46 (footGap = 0)
      px(ctx, fx - 3, footY - 1, 9, 2, cB);
      px(ctx, fx - 2, footY - 1, 7, 1, cR);
      px(ctx, fx - 3, footY, 2, 1, cM);
      px(ctx, fx + 5, footY, 2, 1, clawDark);
      px(ctx, fx - 4, footY, 1, 1, clawDark);
    };

    // Chân xa tại x=27 (lệch +5px về trước so với chân gần x=22 -> thấy rõ cả 2 chân khi đứng/đi)
    drawSideLeg(27, clamp(legFar.x, -4, 4), legFar.y, true);

    // 4.3 CHÙM LÔNG ĐUÔI XÙ 3 LỌN CONG LỆCH PHA (đặc trưng chim Dodo Mauritius)
    const t0y = Math.round(tail0.dy * 0.5);
    const t1y = Math.round(tail1.dy * 0.85);
    const t2y = Math.round(tail2.dy * 1.15);
    drawOrganicBlob(ctx, 11, 29 + bobY + t0y, 5, 4.5, tailTones);
    drawOrganicBlob(ctx, 8, 25 + bobY + t1y, 4.5, 4, tailTones);
    drawOrganicBlob(ctx, 11, 23 + bobY + t2y, 3.8, 3.2, tailTones);
    px(ctx, 6, 23 + bobY + t2y, 3, 2, '#ffffff');
    px(ctx, 9, 21 + bobY + t2y, 2, 2, '#ffffff');
    px(ctx, 9, 27 + bobY + t1y, 3, 1, tailTones.mid);

    // 4.4 THÂN TRÒN MẬP KIỂU TRÁI LÊ — 4 SẮC ĐỘ THỂ TÍCH (0% hình hộp)
    const bodyRx = isBaby ? 11.5 : 12.5;
    const bodyRy = isBaby ? 8.8 : 9.6;
    drawOrganicBlob(ctx, 23, 30 + bobY, bodyRx, bodyRy, bodyTones, { skewX: 1.5 });
    // Phần ngực-bụng kem sáng uốn cong ôm theo đường cong cơ thể
    drawOrganicBlob(ctx, 27, 33 + bobY, isBaby ? 7.5 : 8.2, 5.5, bellyTones, { noRim: true, skewX: 1.0 });
    // Nếp lông xếp lớp mượt trên sống lưng
    px(ctx, 17, 22 + bobY, 9, 1, bodyTones.rim);
    px(ctx, 19, 24 + bobY, 6, 1, bodyTones.mid);
    px(ctx, 15, 27 + bobY, 4, 1, bodyTones.mid);
    drawElemAccents(16, 22 + bobY, 24, 21 + bobY);

    // 4.5 CHÂN PHÍA GẦN (sáng rõ, đặt tại x=22, chạm sát đáy y=46)
    drawSideLeg(22, clamp(legNear.x, -4, 4), legNear.y, false);

    // 4.6 CÁNH CỤT 3 TẦNG LÔNG CONG XẾP LỚP BÊN HÔNG (0% khối hộp chữ nhật)
    const wy = 29 + bobY + wingLift;
    // Tầng 1: Ốp vai cánh cong
    drawOrganicBlob(ctx, 22, wy, 7.2, 4.6, wingTones, { skewX: -1.5 });
    // Tầng 2: Đường xếp lông giữa cánh
    px(ctx, 18, wy - 3, 7, 1, wingTones.rim);
    px(ctx, 17, wy - 1, 8, 1, wingTones.mid);
    px(ctx, 16, wy + 1, 7, 1, wingTones.deep);
    // Tầng 3: Mép lông cánh nhạt uốn cong đuôi cánh (3 ngọn lông bậc thang)
    px(ctx, 14, wy + 1, 3, 2, bellyTones.base);
    px(ctx, 15, wy + 3, 4, 1, bellyTones.mid);
    px(ctx, 16, wy - 1, 2, 1, bellyTones.rim);

    // 4.7 CỔ CONG CHỮ S 2 ĐỐT LỆCH PHA & ĐẦU (+15% sắc nét)
    const n0x = Math.round(neck0.dx * 0.35 + atkX * 0.45);
    const n0y = Math.round(neck0.dy * 0.35 + atkY * 0.45);
    const hx = (isBaby ? 34 : 36) + atkX + Math.round(neck1.dx * 0.55 + clamp(glanceX * 0.9, -1.5, 1.5));
    const hy = (isBaby ? 18 : 15) + bobY + atkY + Math.round(neck1.dy * 0.55 + clamp(glanceY * 0.7, -1, 1));

    // Cổ chữ S uốn mềm nối ngực -> gáy
    drawTaperedLimb(ctx, 31, 25 + bobY, 34 + n0x, 20 + bobY + n0y, 5.2, 4.3, bodyTones, false);
    drawTaperedLimb(ctx, 34 + n0x, 20 + bobY + n0y, hx, hy + 2, 4.3, 3.8, bodyTones, false);

    // Dải cổ màu vàng hổ phách cho con Đực trưởng thành
    if (isMale && !isBaby) {
      px(ctx, 32 + n0x, 22 + bobY + n0y, 5, 2, beakTones.mid);
      px(ctx, 33 + n0x, 21 + bobY + n0y, 4, 1, beakTones.base);
    }

    // Hộp sọ tròn (con non đầu to bầu bĩnh hơn)
    drawOrganicBlob(ctx, hx, hy, isBaby ? 6.8 : 6.0, isBaby ? 6.0 : 5.2, bodyTones);
    // Mặt nạ lông má nhạt nối từ mắt ra gốc mỏ
    drawOrganicBlob(ctx, hx + 3, hy + 1, isBaby ? 4.2 : 3.8, 3.2, faceTones, { noRim: true });

    // Mào đầu phân biệt giới tính & tuổi
    if (isBaby) {
      px(ctx, hx - 2, hy - 7, 4, 2, bodyTones.rim);
      px(ctx, hx - 1, hy - 8, 2, 1, '#ffffff');
    } else if (isMale) {
      px(ctx, hx - 3, hy - 7, 5, 2, beakTones.base);
      px(ctx, hx - 2, hy - 9, 4, 2, beakTones.rim);
      px(ctx, hx - 4, hy - 8, 2, 2, beakTones.mid);
      px(ctx, hx - 1, hy - 10, 2, 1, '#ffffff');
    } else {
      px(ctx, hx - 2, hy - 6, 4, 1, bodyTones.rim);
    }

    // Mắt (con non: 2 đốm sáng + má hồng; trưởng thành: 1 đốm sáng sắc nét)
    drawEye(hx + (isBaby ? 0 : 1), hy - (isBaby ? 2 : 2), glanceX, true);

    // 4.8 MỎ MÓC KHỔNG LỒ UỐN CONG ĐA SẮC (0% hình chữ nhật thô — mở rộng khi mổ!)
    const jawOpen = isAtk && str > 0.25;
    const bx = hx + (isBaby ? 5 : 5);
    const by = hy - 1;
    const bLen = isBaby ? 7 : 10;

    if (jawOpen) {
      // Hàm trên nâng cong + móc nâu than
      px(ctx, bx, by - 2, bLen - 2, 4, beakTones.base);
      px(ctx, bx + 1, by - 3, bLen - 4, 2, beakTones.rim);
      px(ctx, bx + 2, by - 1, 2, 1, beakGroove);
      px(ctx, bx + bLen - 3, by - 1, 4, 3, beakHook);
      px(ctx, bx + bLen - 1, by + 1, 2, 2, beakHook);
      px(ctx, bx + bLen - 2, by - 1, 1, 1, beakHookLight);
      // Khoang miệng đỏ + lưỡi
      px(ctx, bx, by + 2, bLen - 4, 3, mouthDeep);
      px(ctx, bx + 1, by + 3, bLen - 5, 2, mouthRed);
      // Hàm dưới mở xuống
      px(ctx, bx, by + 5, bLen - 2, 2, beakTones.mid);
      px(ctx, bx + 1, by + 6, bLen - 3, 1, beakTones.deep);
    } else {
      // Thân mỏ phồng tự nhiên có sống mỏ cong vòm & rãnh mũi
      px(ctx, bx, by, bLen - 2, 5, beakTones.base);
      px(ctx, bx + 1, by - 1, bLen - 4, 2, beakTones.rim);
      px(ctx, bx + 2, by + 1, 2, 1, beakGroove);
      px(ctx, bx, by + 4, bLen - 2, 2, beakTones.mid);
      px(ctx, bx + 1, by + 5, bLen - 4, 1, beakTones.deep);
      // Đầu móc mỏ nâu than uốn cong xuống đặc trưng Dodo
      px(ctx, bx + bLen - 3, by, 4, 5, beakHook);
      px(ctx, bx + bLen - 2, by + 1, 2, 2, beakHookLight);
      px(ctx, bx + bLen - 1, by + 4, 3, 3, beakHook);
      px(ctx, bx + bLen - 2, by + 6, 2, 2, beakHook);
    }

    // Điểm nhấn nguyên tố trên chỏm mào / đầu đuôi khi có elemId
    if (elemId) {
      drawElemAccents(7, 22 + bobY + t2y, hx - 1, hy - 7);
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

  const DODO_MODEL = {
    id: 'dodo',
    name: 'Dodo',
    habitat: 'land',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 32,

    // Z-Order 4 hướng: down cổ/đầu/mỏ đè lên trước mũi yên; up chùm đuôi xù đè nhẹ sau yên
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với tọa độ vẽ 56x48 -> 52x45
    headAnchor: {
      down:  pxToAnchor(28, 16),
      up:    pxToAnchor(28, 15),
      left:  pxToAnchor(CELL_W - 36, 15),
      right: pxToAnchor(36, 15)
    },
    spineAnchor: {
      down:  pxToAnchor(28, 23),
      up:    pxToAnchor(28, 26),
      left:  pxToAnchor(CELL_W - 22, 24),
      right: pxToAnchor(22, 24)
    },
    saddleAnchor: {
      down:  pxToAnchor(28, 23),
      up:    pxToAnchor(28, 26),
      left:  pxToAnchor(CELL_W - 22, 24),
      right: pxToAnchor(22, 24)
    },
    mouthAnchor: {
      down:  pxToAnchor(28, 22),
      up:    pxToAnchor(28, 14),
      left:  pxToAnchor(CELL_W - 49, 17),
      right: pxToAnchor(49, 17)
    },
    muzzleAnchor: {
      down:  pxToAnchor(28, 22),
      up:    pxToAnchor(28, 14),
      left:  pxToAnchor(CELL_W - 49, 17),
      right: pxToAnchor(49, 17)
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
        tail0: { dx: isWalkA ? -1 : isWalkB ? 1 : 0, dy: isAtk ? -1.5 : 0 },
        tail1: { dx: isWalkA ? -1.5 : isWalkB ? 1.5 : 0, dy: isAtk ? -2.0 : 0 },
        tail2: { dx: isWalkA ? -2.0 : isWalkB ? 2.0 : 0, dy: isAtk ? -2.5 : 0 },
        neck0: { dx: 0, dy: 0 },
        neck1: { dx: 0, dy: 0 },
        legFar: { x: isWalkA ? -3 : isWalkB ? 3 : 0, y: isWalkA ? -2 : 0 },
        legNear: { x: isWalkA ? 3 : isWalkB ? -3 : 0, y: isWalkB ? -2 : 0 }
      };
      ctx.save();
      renderDodoPose(ctx, dir, pose, pal);
      ctx.restore();
    },

    /**
     * Render sống động 120-240FPS+ với chuyển động sinh học thời gian thực (0% shadowBlur)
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
        legFar: limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderDodoPose(LIVE_CELL_CTX, tf.dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[DODO_MODEL.id] = DODO_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
