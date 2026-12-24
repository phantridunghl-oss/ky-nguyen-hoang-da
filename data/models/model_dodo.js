/**
 * Đường dẫn lưu file: data/models/model_dodo.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #01 (Đợt 1 — Khởi Đầu Thảo Nguyên & Bờ Biển)
 * Loài: Dodo (id: 'dodo') — Hệ Cạn | Tier 1 | Passive | Chim không bay
 * Chuẩn v1.8.7 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.7: weightClass 'light', limbCount 2,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Đổ bóng 2.5D Thể tích 3 sắc độ (Base -> Mid-Shadow dưới bụng -> Rim Highlight sống lưng),
 *   chân & cánh phía xa tối hơn 20% (far: true / palette.farBase), đốm sáng phản quang mắt 1px.
 * - Chuyển động sinh học: nhịp thở lồng ngực, chớp mắt & liếc đầu (glance), sóng chùm đuôi & cổ lệch pha,
 *   bước chân vòng cung bám đất (gait.limbs), đòn mổ 3 pha (Anticipation -> Strike -> Recoil), hitFlash & KO/Corpse.
 * - Khóa cứng Yên cưỡi vào spineAnchor & Z-Order 4 hướng (down: đầu/cổ/mào đè lên mũi yên).
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 48;
  const CELL_H = 48;
  const LIVE_CELL = document.createElement('canvas');
  LIVE_CELL.width = CELL_W;
  LIVE_CELL.height = CELL_H;
  const LIVE_CELL_CTX = LIVE_CELL.getContext('2d');
  if (LIVE_CELL_CTX) LIVE_CELL_CTX.imageSmoothingEnabled = false;

  const LIVE_MASK = document.createElement('canvas');
  LIVE_MASK.width = CELL_W;
  LIVE_MASK.height = CELL_H;
  const LIVE_MASK_CTX = LIVE_MASK.getContext('2d');
  if (LIVE_MASK_CTX) LIVE_MASK_CTX.imageSmoothingEnabled = false;

  const LIVE_OUT = document.createElement('canvas');
  LIVE_OUT.width = CELL_W;
  LIVE_OUT.height = CELL_H;
  const LIVE_OUT_CTX = LIVE_OUT.getContext('2d');
  if (LIVE_OUT_CTX) LIVE_OUT_CTX.imageSmoothingEnabled = false;

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /**
   * Dựng hình giải phẫu Dodo HD Pixel Art 2.5D vào cell 48x48 (dùng chung cho cả Bake Sheet & drawLive)
   */
  function renderDodoPose(ctx, dir, pose, pal, shading) {
    const drawVRect = shading && shading.drawVolumetricRect ? shading.drawVolumetricRect : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = shading && shading.drawVolumetricEllipse ? shading.drawVolumetricEllipse : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = shading && shading.farLimbColor ? shading.farLimbColor : (hex) => hex;
    const makeTones = shading && shading.volumetricTones ? shading.volumetricTones : (hex) => ({
      base: hex, midShadow: pal.dark, deepShadow: pal.deep, rimHighlight: pal.light,
      farBase: pal.farBase || pal.dark, farMidShadow: pal.farDark || pal.deep, farRim: pal.farRim || pal.base
    });

    const bodyTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const bellyTones = makeTones(pal.belly, 0.20);
    const beakTones = makeTones(pal.accent, 0.20);
    const footTones = makeTones('#e09b3d', 0.20);

    const beakTip = '#4a3a28';
    const beakTipLight = '#6e583f';
    const mouthRed = '#c94343';
    const isMale = pal.gender === 'male';
    const elemId = pal.elemId || null;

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

    // Hàm vẽ vân nguyên tố sắc nét bám lưng cho drawLive
    const drawElemBackFlecks = (bx, by, bw) => {
      if (!elemId) return;
      if (elemId === 'fire') {
        px(ctx, bx + 2, by + 2, 2, 1, '#ff9426');
        px(ctx, bx + Math.round(bw * 0.55), by + 4, 2, 1, '#ffd242');
      } else if (elemId === 'ice') {
        px(ctx, bx + 2, by, 3, 1, '#d9fbff');
        px(ctx, bx + Math.round(bw * 0.5), by, 3, 1, '#a6eeff');
      } else if (elemId === 'lightning') {
        px(ctx, bx + 3, by + 1, 2, 1, '#ffe545');
        px(ctx, bx + 5, by + 2, 2, 1, '#ffffff');
      } else if (elemId === 'poison') {
        px(ctx, bx + 3, by + 3, 2, 2, '#6eff42');
        px(ctx, bx + Math.round(bw * 0.6), by + 2, 2, 1, '#c4f59a');
      }
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Chân xa tối hơn 20% duỗi ngang
      drawVRect(ctx, 18, 36, 7, 3, footTones, { far: true, noRim: true });
      px(ctx, 23, 38, 4, 2, footTones.farBase);
      // Chân gần
      drawVRect(ctx, 12, 35, 7, 3, footTones);
      px(ctx, 11, 37, 3, 2, footTones.midShadow);

      // Chùm lông đuôi xù bên trái (3 tầng thể tích)
      drawVEllipse(ctx, 8, 27 + breathY * 0.5, 4, 4, bellyTones);
      px(ctx, 4, 25, 3, 3, '#ffffff');

      // Thân tròn nằm nghiêng bẹt sát đất (3 sắc độ)
      drawVEllipse(ctx, 20, 29 + breathY * 0.6, 10, 7, bodyTones);
      drawVRect(ctx, 14, 30 + breathY * 0.6, 11, 4, bellyTones, { noRim: true });
      drawElemBackFlecks(13, 23, 14);

      // Cánh cụt buông thõng trên hông
      drawVRect(ctx, 15, 26 + breathY * 0.6, 9, 5, bodyTones, { deepUnder: true });
      px(ctx, 16, 27 + breathY * 0.6, 7, 1, bodyTones.rimHighlight);

      // Cổ & đầu gục xuống đất bên phải
      drawVEllipse(ctx, 32, 29, 5, 5, bodyTones);
      if (isMale) {
        drawVRect(ctx, 30, 22, 4, 2, beakTones);
      }

      // Mỏ móc to nằm ngang sát mặt đất
      drawVRect(ctx, 36, 28, 8, 5, beakTones);
      px(ctx, 42, 31, 3, 3, beakTip);

      // Mắt nhắm chữ U/> sắc nét
      px(ctx, 31, 28, 1, 2, '#12141c');
      px(ctx, 32, 29, 2, 1, '#12141c');
      px(ctx, 34, 28, 1, 2, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const legLY = Math.round(legFar.y);
      const legRY = Math.round(legNear.y);
      const bobY = Math.round(breathY);
      const atkPush = Math.round(str * 3.2 - ant * 1.6 - rec * 0.9);
      const gx = Math.round(glanceX * 1.4);
      const gy = Math.round(glanceY * 0.8);

      // Hai chân 3 ngón chắc khỏe (đổ bóng thể tích)
      drawVRect(ctx, 17, 36 + legLY, 4, 6, footTones, { noRim: true });
      drawVRect(ctx, 15, 40 + legLY, 7, 3, footTones);
      px(ctx, 15, 42 + legLY, 2, 1, footTones.midShadow);
      px(ctx, 20, 42 + legLY, 2, 1, footTones.midShadow);

      drawVRect(ctx, 27, 36 + legRY, 4, 6, footTones, { noRim: true });
      drawVRect(ctx, 26, 40 + legRY, 7, 3, footTones);
      px(ctx, 26, 42 + legRY, 2, 1, footTones.midShadow);
      px(ctx, 31, 42 + legRY, 2, 1, footTones.midShadow);

      // Đôi cánh cụt hai bên (xòe rộng khi lấy đà / mổ)
      const wingOut = Math.round((str + ant * 0.7) * 3);
      drawVRect(ctx, 9 - wingOut, 23 + bobY, 4 + wingOut, 9, bodyTones, { far: true });
      px(ctx, 10 - wingOut, 24 + bobY, 2, 5, bodyTones.farRim);
      drawVRect(ctx, 35, 23 + bobY, 4 + wingOut, 9, bodyTones, { far: true });
      px(ctx, 36 + wingOut, 24 + bobY, 2, 5, bodyTones.farRim);

      // Thân tròn mập kiểu trái lê 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 28 + bobY, 12, 9, bodyTones);
      // Ức kem sáng có viền lông mềm
      drawVEllipse(ctx, 24, 30 + bobY, 8, 5, bellyTones);
      px(ctx, 19, 25 + bobY, 10, 2, '#ffffff');
      drawElemBackFlecks(16, 20 + bobY, 16);

      // Đầu & cổ tròn rõ khối (liếc nhẹ khi đứng yên, lao xuống khi mổ — đè lên mũi yên khi quay down!)
      const hx = 24 + gx + Math.round(neck1.dx * 0.4);
      const hy = 15 + bobY + atkPush + gy + Math.round(neck1.dy * 0.4);
      drawVEllipse(ctx, hx, hy, 8, 6, bodyTones);

      if (isMale) {
        drawVRect(ctx, hx - 3, hy - 9, 6, 3, beakTones);
        px(ctx, hx - 2, hy - 9, 4, 1, pal.accentLight);
      }

      // Mắt hai bên to rõ + đốm sáng phản quang 1px trắng
      if (isBlink) {
        px(ctx, hx - 6, hy - 1, 3, 1, pal.eye);
        px(ctx, hx + 3, hy - 1, 3, 1, pal.eye);
      } else {
        const pupilShift = gx > 0 ? 1 : (gx < 0 ? 0 : 1);
        px(ctx, hx - 6, hy - 3, 3, 3, pal.eyeWhite);
        px(ctx, hx - 6 + pupilShift, hy - 2, 2, 2, pal.eye);
        px(ctx, hx - 6, hy - 3, 1, 1, '#ffffff'); // Specular glint

        px(ctx, hx + 3, hy - 3, 3, 3, pal.eyeWhite);
        px(ctx, hx + 3 + (pupilShift ? 0 : 1), hy - 2, 2, 2, pal.eye);
        px(ctx, hx + 5, hy - 3, 1, 1, '#ffffff'); // Specular glint
      }

      // Mỏ móc khổng lồ chính diện (mở há rộng khi strike)
      const jawOpen = isAtk && str > 0.25;
      drawVRect(ctx, hx - 4, hy, 8, jawOpen ? 9 : 7, beakTones);
      px(ctx, hx - 3, hy, 6, 2, pal.accentLight);
      if (jawOpen) {
        px(ctx, hx - 3, hy + 4, 6, 3, mouthRed);
      }
      px(ctx, hx - 2, hy + (jawOpen ? 8 : 6), 4, 3, beakTip);
      px(ctx, hx - 1, hy + (jawOpen ? 8 : 6), 2, 1, beakTipLight);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const legLY = Math.round(legFar.y);
      const legRY = Math.round(legNear.y);
      const bobY = Math.round(breathY);
      const wingOut = Math.round((str + ant * 0.7) * 3);

      // Hai chân phía sau
      drawVRect(ctx, 17, 36 + legLY, 4, 6, footTones, { far: true, noRim: true });
      drawVRect(ctx, 16, 40 + legLY, 6, 2, footTones, { far: true });
      drawVRect(ctx, 27, 36 + legRY, 4, 6, footTones, { noRim: true });
      drawVRect(ctx, 26, 40 + legRY, 6, 2, footTones);

      // Hai cánh ốp lưng
      drawVRect(ctx, 9 - wingOut, 22 + bobY, 4 + wingOut, 10, bodyTones, { far: true });
      drawVRect(ctx, 35, 22 + bobY, 4 + wingOut, 10, bodyTones, { far: true });

      // Thân sau tròn mập 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 28 + bobY, 12, 9, bodyTones);
      drawElemBackFlecks(16, 21 + bobY, 16);

      // Đầu sau + mào đực
      const hx = 24 + Math.round(glanceX * 1.2);
      const hy = 14 + bobY + Math.round(neck1.dy * 0.4);
      drawVEllipse(ctx, hx, hy, 7, 6, bodyTones);
      if (isMale) {
        drawVRect(ctx, hx - 3, hy - 8, 6, 3, beakTones);
      }

      // Chùm lông đuôi xù màu kem 3 đốt lệch pha mượt (phe phẩy tự nhiên)
      const t0x = Math.round(tail0.dx * 0.6);
      const t1x = Math.round(tail1.dx * 0.9);
      const t2x = Math.round(tail2.dx * 1.2);
      drawVEllipse(ctx, 24 + t0x, 31 + bobY, 5, 4, bellyTones);
      drawVRect(ctx, 21 + t1x, 26 + bobY, 6, 5, bellyTones);
      px(ctx, 22 + t2x, 25 + bobY, 4, 3, '#ffffff');
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Tấn công 3 pha: Lấy đà (lùi đầu) -> Bùng lực (lao mổ) -> Giật hồi (nảy nhẹ về sau)
    const atkX = Math.round(str * 4.5 - ant * 2.4 - rec * 1.4);
    const atkY = Math.round(str * 2.2 - ant * 1.4 + rec * 0.6);
    const wingY = Math.round(-str * 3.5 - ant * 2.0 + rec * 0.8);

    // 4.1 CHÂN PHÍA XA (tối hơn 20% bằng far: true — quỹ đạo bước vòng cung bám đất!)
    const fx = Math.round(19 + legFar.x);
    const fy = Math.round(34 + legFar.y);
    drawVRect(ctx, fx, fy, 4, 7, footTones, { far: true, noRim: true });
    drawVRect(ctx, fx - 1, fy + 6, 7, 2, footTones, { far: true });

    // 4.2 CHÙM LÔNG ĐUÔI XÙ 3 ĐỐT LỆCH PHA (sóng cột sống đuôi tự nhiên)
    const t0y = Math.round(tail0.dy * 0.5);
    const t1y = Math.round(tail1.dy * 0.85);
    const t2y = Math.round(tail2.dy * 1.15);
    drawVEllipse(ctx, 9, 25 + bobY + t0y, 4, 4, bellyTones);
    drawVRect(ctx, 5, 21 + bobY + t1y, 6, 6, bellyTones);
    px(ctx, 4, 21 + bobY + t2y, 4, 4, '#ffffff');

    // 4.3 THÂN TRÒN MẬP KIỂU TRÁI LÊ — 3 SẮC ĐỘ THỂ TÍCH (Rim Highlight lưng -> Base -> Mid-Shadow bụng)
    drawVEllipse(ctx, 21, 27 + bobY, 10, 8, bodyTones);
    // Bụng kem sáng mềm
    drawVEllipse(ctx, 24, 30 + bobY, 6, 4, bellyTones, { noRim: true });
    // Đường lông xếp lớp tinh tế trên lưng
    px(ctx, 14, 21 + bobY, 6, 1, bodyTones.rimHighlight);
    px(ctx, 16, 23 + bobY, 4, 1, bodyTones.midShadow);
    drawElemBackFlecks(14, 20 + bobY, 14);

    // 4.4 CHÂN PHÍA GẦN (sáng rõ, bám đất vòng cung)
    const nx = Math.round(22 + legNear.x);
    const ny = Math.round(34 + legNear.y);
    drawVRect(ctx, nx, ny, 4, 7, footTones);
    drawVRect(ctx, nx, ny + 6, 8, 2, footTones);
    px(ctx, nx - 1, ny + 6, 2, 2, footTones.midShadow);

    // 4.5 CÁNH CỤT XẾP TẦNG BÊN HÔNG (3 sắc độ + viền lông)
    drawVRect(ctx, 14, 23 + bobY + wingY, 11, 7, bodyTones, { deepUnder: true });
    px(ctx, 15, 24 + bobY + wingY, 8, 2, bodyTones.rimHighlight);
    px(ctx, 16, 27 + bobY + wingY, 7, 1, bodyTones.midShadow);

    // 4.6 CỔ CONG 2 ĐỐT LỆCH PHA & ĐẦU (+15% điểm nhấn, liếc nhẹ khi đứng yên)
    const n0x = Math.round(neck0.dx * 0.35 + atkX * 0.45);
    const n0y = Math.round(neck0.dy * 0.35 + atkY * 0.45);
    const hx = 25 + atkX + Math.round(neck1.dx * 0.55 + glanceX * 0.9);
    const hy = 8 + bobY + atkY + Math.round(neck1.dy * 0.55 + glanceY * 0.8);

    drawVRect(ctx, 24 + n0x, 14 + bobY + n0y, 8, 9, bodyTones);
    drawVEllipse(ctx, hx + 5, hy + 5, 6, 5, bodyTones);

    // Mào lông đỉnh đầu cho con Đực (♂)
    if (isMale) {
      drawVRect(ctx, hx + 2, hy - 3, 5, 2, beakTones);
      px(ctx, hx + 4, hy - 4, 3, 2, pal.accentLight);
    }

    // Mắt tròn sáng rõ + đốm sáng phản quang 1px + chớp mắt sinh học
    if (isBlink) {
      px(ctx, hx + 5, hy + 4, 3, 1, pal.eye);
    } else {
      const lookOff = glanceX > 0.3 ? 1 : 0;
      px(ctx, hx + 5, hy + 2, 3, 3, pal.eyeWhite);
      px(ctx, hx + 6 + lookOff, hy + 3, 2, 2, pal.eye);
      px(ctx, hx + 5, hy + 2, 1, 1, '#ffffff'); // Specular glint 1px
    }

    // Mỏ móc khổng lồ (+15% silhouette) — mở há rộng ở pha Strike
    const jawOpen = isAtk && str > 0.25;
    if (jawOpen) {
      drawVRect(ctx, hx + 9, hy + 1, 9, 4, beakTones);
      px(ctx, hx + 16, hy + 3, 3, 3, beakTip);
      px(ctx, hx + 9, hy + 5, 6, 2, mouthRed);
      drawVRect(ctx, hx + 9, hy + 7, 8, 3, beakTones, { noRim: true });
    } else {
      drawVRect(ctx, hx + 9, hy + 3, 9, 5, beakTones);
      px(ctx, hx + 16, hy + 5, 3, 4, beakTip);
      px(ctx, hx + 15, hy + 8, 2, 2, beakTip);
      px(ctx, hx + 16, hy + 5, 1, 2, beakTipLight);
    }
  }

  /**
   * Tổng hợp Offscreen 1px Crisp Outline + HitFlash + Corpse Darken (0% shadowBlur, 0 getImageData!)
   */
  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    // 1. Tạo mặt nạ silhouette 1 màu viền từ LIVE_CELL
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = pal.outline || '#0b0d12';
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    // 2. Dập viền 4 hướng trực giao 1px + chồng hình gốc lên LIVE_OUT
    LIVE_OUT_CTX.globalCompositeOperation = 'source-over';
    LIVE_OUT_CTX.globalAlpha = 1;
    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    // 3. Xử lý tối xác 34% (Corpse) hoặc lóe trắng trúng đòn (HitFlash) ngay trên LIVE_OUT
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

  const DODO_MODEL = {
    id: 'dodo',
    name: 'Dodo',
    habitat: 'land',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 54,
    displayH: 54,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile
    touchRadius: 34,

    // Tỷ lệ cắt Z-Order 4 hướng (khi quay down đầu/cổ/mào đè lên mũi yên)
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.42,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.7 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -26 },
      left:  { x: -11, y: -24 },
      right: { x: 11,  y: -24 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -15 },
      up:    { x: 0,  y: -16 },
      left:  { x: -2, y: -15 },
      right: { x: 2,  y: -15 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -15 },
      up:    { x: 0,  y: -16 },
      left:  { x: -2, y: -15 },
      right: { x: 2,  y: -15 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -24 },
      left:  { x: -18, y: -20 },
      right: { x: 18,  y: -20 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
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
        breathY: (isWalkA || isWalkB) ? -1 : (isBlink ? 0.8 : 0),
        glanceX: 0,
        glanceY: 0,
        tail0: { dx: isWalkA ? -1 : isWalkB ? 1 : 0, dy: isAtk ? -1.5 : 0 },
        tail1: { dx: isWalkA ? -1.5 : isWalkB ? 1.5 : 0, dy: isAtk ? -2 : 0 },
        tail2: { dx: isWalkA ? -2 : isWalkB ? 2 : 0, dy: isAtk ? -2.5 : 0 },
        neck0: { dx: 0, dy: 0 },
        neck1: { dx: 0, dy: 0 },
        legFar: { x: isWalkA ? -3 : isWalkB ? 3 : 0, y: isWalkA ? -2 : 0 },
        legNear: { x: isWalkA ? 3 : isWalkB ? -3 : 0, y: isWalkB ? -2 : 0 }
      };
      renderDodoPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với chuyển động sinh học thời gian thực (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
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
      renderDodoPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[DODO_MODEL.id] = DODO_MODEL;
})();


