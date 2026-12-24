/**
 * Đường dẫn lưu file: data/models/model_giant_turtle.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #27 (Đợt 6 — Thủy Quái & Đại Dương Cổ Đại)
 * Loài: Rùa Khổng Lồ (id: 'giant_turtle') — Hệ Nước/Bờ Sông | Tier 2 (Pháo Đài Giáp Lưỡng Cư, Cắn Quét Cleave)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 48x48 chuẩn gốc, weightClass 'heavy',
 *   limbCount 4 (4 chân trụ bọc vảy móng cứng), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 48x48 tái sử dụng.
 * - Giải phẫu đặc trưng: Vòm mai pháo đài ngoại cỡ ghép tấm đa giác nổi khối (+15% điểm nhấn) xanh ngọc rêu (#3b8a6b)
 *   3 sắc độ thể tích viền đai xương cát (#c9b37d) có gai gờ, đầu rùa mỏ quặp (snapping beak) vươn cổ dày khỏe,
 *   mắt sắc phản quang 1px, đuôi ngắn có gai và 2 chân trụ bên xa tối hơn 20%.
 * - Khác biệt giới tính: Con Đực (♂) có gờ gai xương sống nhọn dọc đỉnh mai; Con Cái (♀) vòm mai bo tròn rộng vững chãi.
 * - Chuyển động sinh học: Dáng đi nặng chắc / quạt nước (gait.limbs), nhịp thở mai (breath.ribShiftY), chớp mắt & liếc đầu (glance),
 *   đòn RỤT CỔ — PHÓNG ĐẦU ĐỚP MỎ QUẶP 3 pha (Anticipation: rụt sâu vào mai -> Strike: phóng cổ đớp Cleave -> Recoil),
 *   hitFlash, KO (lật ngửa mai lộ yếm bụng xương cát, 4 chân chổng lên trời, mắt nhắm >) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (44px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi đỉnh mai), mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 48x48 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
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
   * Dựng hình giải phẫu Rùa Khổng Lồ HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderGiantTurtlePose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const skinTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const boneBase = pal.accent || '#c9b37d';
    const boneDark = pal.accentDark || farColor(boneBase, 0.24);
    const boneTones = {
      base: boneBase,
      midShadow: boneDark,
      deep: farColor(boneDark, 0.20),
      rimHighlight: '#fff7e0',
      farBase: farColor(boneBase, 0.20),
      farMidShadow: farColor(boneDark, 0.20),
      farRim: '#e0d6bc'
    };

    const gleam = '#fff7e0';
    const claw = '#2f2824';
    const farClaw = '#211c19';
    const mouthIn = '#6b222e';
    const isMale = pal.gender !== 'female';

    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = pose.breathY || 0;
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const fL = pose.foreL || { x: 0, y: 0 };
    const fR = pose.foreR || { x: 0, y: 0 };
    const hL = pose.hindL || { x: 0, y: 0 };
    const hR = pose.hindR || { x: 0, y: 0 };
    const t0 = pose.tail0 || { dx: 0, dy: 0 };

    const snapPhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Lật ngửa mai tròn trên đất lộ yếm bụng xương cát, 4 chân chổng lên trời, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // 2 chân bên xa chổng lên trời (tối hơn 20%)
      drawVRect(ctx, 18, 17, 4, 8, skinTones, { far: true, rimTop: false });
      px(ctx, 17, 15, 5, 2, farClaw);
      drawVRect(ctx, 24, 17, 4, 8, skinTones, { far: true, rimTop: false });
      px(ctx, 24, 15, 5, 2, farClaw);

      // Vòm mai tròn lật ngửa chạm đất 3 sắc độ
      drawVEllipse(ctx, 23, 33, 13, 7, skinTones, { rimTop: false });
      // Đai viền mai & yếm bụng phẳng hướng lên trời
      drawVRect(ctx, 9, 24, 28, 6, boneTones, { rimTop: true });
      px(ctx, 12, 25, 22, 2, gleam);
      px(ctx, 16, 26, 2, 4, boneDark);
      px(ctx, 22, 26, 2, 4, boneDark);
      px(ctx, 28, 26, 2, 4, boneDark);

      // 2 chân trụ bọc vảy bên gần chổng lên trời bất lực!
      drawVRect(ctx, 12, 16, 5, 9, skinTones, { rimTop: true });
      px(ctx, 11, 14, 6, 3, claw);
      drawVRect(ctx, 29, 16, 5, 9, skinTones, { rimTop: true });
      px(ctx, 29, 14, 6, 3, claw);

      // Đuôi ngắn bên trái
      drawVRect(ctx, 5, 26, 5, 4, skinTones, { rimTop: false });

      // Đầu rùa gục nghiêng bên phải + mỏ quặp + mắt nhắm >
      drawVRect(ctx, 35, 24, 9, 8, skinTones, { rimTop: true });
      drawVRect(ctx, 42, 26, 3, 5, boneTones, { rimTop: true }); // Mỏ quặp
      px(ctx, 37, 26, 2, 1, '#12141c');
      px(ctx, 39, 27, 1, 1, '#12141c');
      px(ctx, 37, 28, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.45 - str * 0.4 + ant * 0.4);
      const neckOut = Math.round(str * 4.0 - ant * 2.2 + rec * 0.5 + (isBlink && !isAtk ? -1 : 0));
      const gx = Math.round(glanceX * 0.6);
      const gy = Math.round(glanceY * 0.4);
      const legL = Math.round(fL.y * 0.85 + fL.x * 0.35);
      const legR = Math.round(fR.y * 0.85 + fR.x * 0.35);
      const hindLY = Math.round(hL.y * 0.6);
      const hindRY = Math.round(hR.y * 0.6);

      // Hai chân sau tối phía sau (-20%)
      drawVRect(ctx, 10, 29 + bobY + hindRY, 6, 9, skinTones, { far: true, rimTop: false });
      drawVRect(ctx, 32, 29 + bobY + hindLY, 6, 9, skinTones, { far: true, rimTop: false });

      // VÒM MAI PHÁO ĐÀI NGOẠI CỠ 3 SẮC ĐỘ (+15% ĐIỂM NHẤN — GHÉP TẤM ĐA GIÁC NỔI KHỐI!)
      drawVEllipse(ctx, 24, 19 + bobY, 16, 10, skinTones, { rimTop: true });
      if (isMale) {
        // Gờ gai xương sống đỉnh mai của Rùa Đực
        drawVRect(ctx, 22, 6 + bobY, 4, 4, boneTones, { rimTop: true });
        px(ctx, 23, 6 + bobY, 2, 2, gleam);
      }
      // Rãnh tấm giáp lục giác sắc nét
      px(ctx, 15, 13 + bobY, 18, 2, skinTones.deep);
      px(ctx, 16, 15 + bobY, 2, 8, skinTones.deep);
      px(ctx, 30, 15 + bobY, 2, 8, skinTones.deep);
      px(ctx, 19, 16 + bobY, 10, 5, skinTones.rimHighlight);
      // Đai viền mai xương cát có gai gờ chạy quanh mép
      drawVRect(ctx, 7, 26 + bobY, 34, 5, boneTones, { rimTop: true });
      px(ctx, 9, 29 + bobY, 30, 3, boneDark);
      px(ctx, 6, 26 + bobY, 3, 3, gleam);
      px(ctx, 39, 26 + bobY, 3, 3, gleam);

      // Hai chân trước trụ cột bọc vảy khỏe chắc
      drawVRect(ctx, 9, 29 + bobY + legL, 8, 10, skinTones, { rimTop: true });
      px(ctx, 9, 37 + bobY + legL, 8, 3, claw);
      drawVRect(ctx, 31, 29 + bobY + legR, 8, 10, skinTones, { rimTop: true });
      px(ctx, 31, 37 + bobY + legR, 8, 3, claw);

      // Cổ & Đầu rùa mỏ quặp vươn ra chính giữa phía trước
      const hx = gx;
      const hy = bobY + neckOut + gy;
      drawVRect(ctx, 18 + hx, 23 + hy, 12, 11, skinTones, { rimTop: true });

      // Mắt rùa lì lợm + 1px specular glint
      if (isBlink) {
        px(ctx, 19 + hx, 26 + hy, 3, 1, pal.eye);
        px(ctx, 26 + hx, 26 + hy, 3, 1, pal.eye);
      } else {
        px(ctx, 19 + hx, 25 + hy, 3, 3, pal.eyeWhite);
        px(ctx, 20 + hx, 26 + hy, 2, 2, pal.eye);
        px(ctx, 20 + hx, 25 + hy, 1, 1, '#ffffff');
        px(ctx, 26 + hx, 25 + hy, 3, 3, pal.eyeWhite);
        px(ctx, 26 + hx, 26 + hy, 2, 2, pal.eye);
        px(ctx, 27 + hx, 25 + hy, 1, 1, '#ffffff');
      }

      // Mỏ quặp sắc bén (há rộng đớp Cleave khi attack!)
      if (snapPhase) {
        px(ctx, 20 + hx, 29 + hy, 8, 6, mouthIn);
        drawVRect(ctx, 21 + hx, 29 + hy, 6, 2, boneTones, { rimTop: true });
        drawVRect(ctx, 20 + hx, 34 + hy, 8, 3, boneTones, { rimTop: false });
        px(ctx, 21 + hx, 36 + hy, 6, 2, gleam); // Vệt sáng mỏ cắn!
      } else {
        drawVRect(ctx, 20 + hx, 30 + hy, 8, 4, boneTones, { rimTop: true });
        px(ctx, 22 + hx, 32 + hy, 4, 2, boneDark);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.45 - str * 0.5);
      const legL = Math.round(hL.y * 0.85 + hL.x * 0.35);
      const legR = Math.round(hR.y * 0.85 + hR.x * 0.35);
      const tailWag = Math.round(t0.dx * 1.0);
      const headReach = Math.round(-str * 2.5 + ant * 1.5);

      // Đầu lấp ló phía trên mai
      drawVRect(ctx, 19, 7 + bobY + headReach, 10, 6, skinTones, { rimTop: true });

      // Hai chân sau trụ to
      drawVRect(ctx, 9, 28 + bobY + legL, 8, 10, skinTones, { rimTop: true });
      px(ctx, 9, 37 + bobY + legL, 8, 3, claw);
      drawVRect(ctx, 31, 28 + bobY + legR, 8, 10, skinTones, { rimTop: true });
      px(ctx, 31, 37 + bobY + legR, 8, 3, claw);

      // Vòm mai pháo đài nhìn từ phía sau với các tấm đa giác nổi rõ 3 sắc độ
      drawVEllipse(ctx, 24, 20 + bobY, 16, 11, skinTones, { rimTop: true });
      px(ctx, 15, 14 + bobY, 18, 2, skinTones.deep);
      px(ctx, 15, 22 + bobY, 18, 2, skinTones.deep);
      px(ctx, 23, 10 + bobY, 2, 18, skinTones.deep);
      if (isMale) {
        drawVRect(ctx, 22, 12 + bobY, 4, 3, boneTones, { rimTop: true });
        drawVRect(ctx, 22, 19 + bobY, 4, 3, boneTones, { rimTop: true });
      }
      // Đai viền mai xương cát
      drawVRect(ctx, 7, 27 + bobY, 34, 5, boneTones, { rimTop: true });
      px(ctx, 9, 30 + bobY, 30, 2, boneDark);

      // Đuôi rùa ngắn có gai vẩy nhẹ
      drawVRect(ctx, 21 + tailWag, 31 + bobY, 6, 6, skinTones, { rimTop: true });
      drawVRect(ctx, 22 + tailWag, 36 + bobY, 4, 4, skinTones, { rimTop: false });
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.45 - str * 0.4 + ant * 0.4);
    // Rụt sâu cổ vào mai khi Anticipation, phóng mạnh ra trước khi Strike!
    const atkX = Math.round(str * 5.0 - ant * 2.5 + rec * 0.6 + (isBlink && !isAtk ? -1 : 0));
    const gx = Math.round(glanceX * 0.4);
    const gy = Math.round(glanceY * 0.4);
    const tailY = Math.round(t0.dy * 0.6);
    const nearHindX = Math.round(hL.x * 0.8);
    const nearHindY = Math.round(hL.y * 0.55);
    const nearForeX = Math.round(fL.x * 0.8);
    const nearForeY = Math.round(fL.y * 0.55);
    const farHindX = Math.round(hR.x * 0.65);
    const farForeX = Math.round(fR.x * 0.65);

    // 4a. HAI CHÂN BÊN XA (tối hơn 20% tạo chiều sâu 2.5D chuẩn)
    drawVRect(ctx, 13 + farHindX, 30 + bobY, 6, 9, skinTones, { far: true, rimTop: false });
    px(ctx, 13 + farHindX, 37 + bobY, 7, 2, farClaw);
    drawVRect(ctx, 26 + farForeX, 30 + bobY, 6, 9, skinTones, { far: true, rimTop: false });
    px(ctx, 26 + farForeX, 37 + bobY, 7, 2, farClaw);

    // 4b. ĐUÔI NGẮN CÓ GAI BÊN TRÁI
    drawVRect(ctx, 3, 27 + bobY + tailY, 7, 4, skinTones, { rimTop: true });
    px(ctx, 2, 29 + bobY + tailY, 4, 3, skinTones.deep);

    // 4c. VÒM MAI PHÁO ĐÀI NGOẠI CỠ 3 SẮC ĐỘ (+15% ĐIỂM NHẤN!)
    drawVEllipse(ctx, 21, 19 + bobY, 14, 10, skinTones, { rimTop: true });
    // Gờ gai xương sống đỉnh mai (rõ ở Rùa Đực)
    if (isMale) {
      drawVRect(ctx, 15, 7 + bobY, 4, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 22, 7 + bobY, 4, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 28, 10 + bobY, 3, 3, boneTones, { rimTop: true });
    }
    // Các tấm giáp đa giác (scutes) ghép nổi khối sắc nét
    px(ctx, 11, 17 + bobY, 21, 2, skinTones.deep);
    px(ctx, 16, 12 + bobY, 2, 13, skinTones.deep);
    px(ctx, 25, 12 + bobY, 2, 13, skinTones.deep);
    px(ctx, 18, 13 + bobY, 6, 4, skinTones.rimHighlight);

    // Đai viền mai & yếm bụng xương cát dày chắc
    drawVRect(ctx, 7, 26 + bobY, 29, 5, boneTones, { rimTop: true });
    px(ctx, 9, 29 + bobY, 25, 3, boneDark);

    // 4d. HAI CHÂN TRỤ BỌC VẢY BÊN GẦN CHẮC NỊCH
    drawVRect(ctx, 11 + nearHindX, 29 + bobY + nearHindY, 7, 10, skinTones, { rimTop: true });
    px(ctx, 11 + nearHindX, 37 + bobY + Math.min(0, nearHindY), 8, 3, claw);

    drawVRect(ctx, 25 + nearForeX, 29 + bobY + nearForeY, 7, 10, skinTones, { rimTop: true });
    px(ctx, 25 + nearForeX, 37 + bobY + Math.min(0, nearForeY), 8, 3, claw);

    // 4e. CỔ DÀY & ĐẦU RÙA MỎ QUẶP (SNAPPING BEAK) VƯƠN VỀ BÊN PHẢI
    const hx = 35 + atkX + gx;
    const hy = 18 + bobY + gy;
    drawVRect(ctx, 31 + Math.round(atkX * 0.5), 22 + bobY, 8, 7, skinTones, { rimTop: false });
    drawVRect(ctx, hx, hy, 10, 10, skinTones, { rimTop: true });

    // Mắt rùa sắc lẹm + 1px specular glint
    if (isBlink) {
      px(ctx, hx + 4, hy + 3, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 4, hy + 2, 3, 3, pal.eyeWhite);
      px(ctx, hx + 5, hy + 3, 2, 2, pal.eye);
      px(ctx, hx + 5, hy + 2, 1, 1, '#ffffff');
    }

    // 4f. MỎ QUẶP SẮC BÉN (HÁ TOẠC CẮN CLEAVE 3 PHA KHI ATTACK!)
    if (snapPhase) {
      px(ctx, hx + 7, hy + 4, 5, 5, mouthIn);
      drawVRect(ctx, hx + 7, hy + 2, 5, 3, boneTones, { rimTop: true }); // Mỏ trên quặp xuống
      drawVRect(ctx, hx + 6, hy + 9, 6, 3, boneTones, { rimTop: false }); // Mỏ dưới há rộng
      px(ctx, Math.min(CELL_W - 2, hx + 11), hy + 3, 2, 5, gleam); // Vệt sáng mỏ đớp!
    } else {
      drawVRect(ctx, hx + 7, hy + 4, 4, 5, boneTones, { rimTop: true });
      px(ctx, hx + 9, hy + 7, 2, 2, boneDark);
    }
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 48x48 tái sử dụng
   * (Tuyệt đối không dùng ctx.shadowBlur hay getImageData)
   */
  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = pal.outline || '#0e1118';
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.globalCompositeOperation = 'source-over';
    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    // Hit-flash trắng hoặc tint xác thú (isCorpse) sạch sắc nét không lem bóng
    if (fAlpha > 0.01 || tf.isCorpse) {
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

  const GIANT_TURTLE_MODEL = {
    id: 'giant_turtle',
    name: 'Rùa Khổng Lồ',
    habitat: 'water',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 70,
    displayH: 70,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 pháo đài mai rộng, bán kính chạm rộng ~25%)
    touchRadius: 44,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.30,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -30 },
      left:  { x: -20, y: -23 },
      right: { x: 20,  y: -23 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 1,  y: -29 },
      right: { x: -1, y: -29 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 1,  y: -29 },
      right: { x: -1, y: -29 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -29 },
      left:  { x: -25, y: -19 },
      right: { x: 25,  y: -19 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ mỏ rùa
    muzzleAnchor: {
      down:  { x: 0,   y: -14 },
      up:    { x: 0,   y: -30 },
      left:  { x: -27, y: -19 },
      right: { x: 27,  y: -19 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0),
        glanceX: 0,
        glanceY: 0,
        foreL: { x: isWalkA ? -2.2 : isWalkB ? 2.2 : 0, y: isWalkA ? -1.8 : isWalkB ? 1.8 : 0 },
        foreR: { x: isWalkA ? 2.2 : isWalkB ? -2.2 : 0, y: isWalkA ? 1.8 : isWalkB ? -1.8 : 0 },
        hindL: { x: isWalkA ? 2.2 : isWalkB ? -2.2 : 0, y: isWalkA ? -1.8 : isWalkB ? 1.8 : 0 },
        hindR: { x: isWalkA ? -2.2 : isWalkB ? 2.2 : 0, y: isWalkA ? 1.8 : isWalkB ? -1.8 : 0 },
        tail0: { dx: isWalkA ? -1 : isWalkB ? 1 : 0, dy: 0 }
      };
      renderGiantTurtlePose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với bước nặng pháo đài mai, rụt cổ phóng đầu đớp mỏ quặp 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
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
        foreL: limbs[0] || { x: 0, y: 0 },
        foreR: limbs[1] || { x: 0, y: 0 },
        hindL: limbs[2] || limbs[0] || { x: 0, y: 0 },
        hindR: limbs[3] || limbs[1] || { x: 0, y: 0 },
        tail0: tailSegs[0] || { dx: 0, dy: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderGiantTurtlePose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[GIANT_TURTLE_MODEL.id] = GIANT_TURTLE_MODEL;
})();



