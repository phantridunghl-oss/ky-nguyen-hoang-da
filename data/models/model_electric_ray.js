/**
 * Đường dẫn lưu file: data/models/model_electric_ray.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #28 (Đợt 6 — Thủy Quái & Đại Dương Cổ Đại)
 * Loài: Cá Đuối Điện (id: 'electric_ray') — Hệ Nước/Đại Dương | Tier 2 (Bắn Điện Tầm Xa RANGED #ffe545)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 48x48 chuẩn gốc, weightClass 'medium',
 *   limbCount 2 (đôi cánh vây hình thoi vỗ lượn dưới nước), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 48x48 tái sử dụng.
 * - Giải phẫu đặc trưng: Đôi cánh vây hình thoi sải rộng uyển chuyển (+15% điểm nhấn) xanh lam đại dương (#2875a8)
 *   3 sắc độ thể tích (cánh bên xa tối hơn 20%), dải cơ quan phát điện vàng cao thế (#ffe545), cặp sừng đầu (cephalic fins)
 *   kẹp nòng phóng điện, mắt phản quang 1px và đuôi roi gai điện dài uốn lượn.
 * - Khác biệt giới tính: Con Đực (♂) sải cánh góc cạnh rộng hơn & ngòi gai điện đuôi dài rực; Con Cái (♀) cánh bo uyển chuyển cân đối.
 * - Chuyển động sinh học: Cánh vây vỗ lượn 2.5D (gait.limbs), đuôi roi điện uốn sóng 2 đốt (tailSegments), nhịp thở (breath.ribShiftY),
 *   chớp mắt & đảo mắt (glance), đòn PHÓNG CẦU ĐIỆN 3 pha (Anticipation: nạp tia sét 1px -> Strike: phóng cầu sét tại muzzleAnchor -> Recoil),
 *   hitFlash, KO (lật ngửa bụng bạc lộ khe mang, cánh rũ, mắt nhắm >) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (44px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Cá Đuối Điện HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderElectricRayPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const wingTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const elemId = pal.elemId || null;
    const volt = !elemId ? (pal.accent || '#ffe545')
      : elemId === 'fire' ? '#ff9933'
      : elemId === 'ice' ? '#7ef6ff'
      : elemId === 'electric' ? '#fff466'
      : elemId === 'shadow' ? '#d580ff'
      : (pal.accent || '#ffe545');
    const voltD = !elemId ? (pal.accentDark || farColor(volt, 0.26)) : farColor(volt, 0.26);
    const spark = '#ffffff';
    const belly = pal.belly || '#d4e8f5';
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
    const flapVal = pose.flap || 0;
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };

    const chargePhase = isAtk && ant > 0.18 && str <= 0.18;
    const strikePhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Lật ngửa bụng sáng bạc nổi ngang, 2 cánh vây rũ xuống, đuôi roi buông thõng, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi roi điện rũ ngang bên trái
      drawVRect(ctx, 2, 24, 13, 3, wingTones, { rimTop: false });
      px(ctx, 1, 24, 3, 3, voltD);

      // Cánh vây bên xa rũ sau (tối hơn 20%)
      drawVRect(ctx, 19, 27, 11, 5, wingTones, { far: true, rimTop: false });

      // Thân hình thoi lật ngửa (bụng trắng bạc hướng lên trên, cánh rũ xuống dưới)
      drawVEllipse(ctx, 24, 24, 11, 6, wingTones, { rimTop: false });
      px(ctx, 16, 17, 16, 6, belly); // Bụng bạc lộ rõ khi lật ngửa!
      // Khe mang nhỏ dưới bụng
      px(ctx, 20, 19, 2, 2, wingTones.deep);
      px(ctx, 24, 19, 2, 2, wingTones.deep);
      px(ctx, 28, 19, 2, 2, wingTones.deep);
      // Cánh vây bên gần rũ xuống dưới
      drawVRect(ctx, 17, 29, 13, 6, wingTones, { rimTop: false });
      px(ctx, 20, 31, 6, 2, voltD);

      // Đầu & 2 sừng cephalic buông rũ bên phải
      drawVRect(ctx, 33, 20, 8, 9, wingTones, { rimTop: false });
      drawVRect(ctx, 40, 20, 4, 3, wingTones, { far: true, rimTop: false });
      drawVRect(ctx, 40, 26, 4, 3, wingTones, { rimTop: false });

      // Mắt nhắm chữ > rõ nét
      px(ctx, 35, 22, 2, 1, '#12141c');
      px(ctx, 37, 23, 1, 1, '#12141c');
      px(ctx, 35, 24, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const flap = Math.round(flapVal * 0.65);
      const bobY = Math.round(breathY * 0.55 - str * 0.6 + ant * 0.5);
      const wingExtra = isMale ? 2 : 0;
      const tailWag = Math.round(t1.dx * 0.9);
      const gx = Math.round(glanceX * 0.6);
      const gy = Math.round(glanceY * 0.4);

      // Đuôi roi điện uốn nhẹ phía trên đỉnh lưng (tối hơn 20% vì ở sâu phía sau)
      drawVRect(ctx, 23 + tailWag, 3 + bobY, 2, 11, wingTones, { far: true, rimTop: false });
      px(ctx, 22 + tailWag, 2 + bobY, 4, 3, volt);

      // ĐÔI CÁNH VÂY HÌNH THOI SẢI RỘNG 3 SẮC ĐỘ (+15% ĐIỂM NHẤN — VỖ NHỊP MƯỢT MÀ!)
      drawVRect(ctx, 4 - wingExtra, 17 + bobY + flap, 8 + wingExtra, 8, wingTones, { rimTop: true });
      drawVRect(ctx, 2 - wingExtra, 19 + bobY + flap, 5, 5, wingTones, { rimTop: false });
      drawVRect(ctx, 36, 17 + bobY + flap, 8 + wingExtra, 8, wingTones, { rimTop: true });
      drawVRect(ctx, 41 + wingExtra, 19 + bobY + flap, 5, 5, wingTones, { rimTop: false });

      // Thân hình thoi trung tâm & sống lưng 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 21 + bobY, 13, 9, wingTones, { rimTop: true });
      px(ctx, 17, 27 + bobY, 14, 5, belly);

      // Hoa văn cơ quan phát điện vàng cao thế đối xứng 2 bên cánh!
      px(ctx, 8, 19 + bobY + Math.round(flap * 0.6), 6, 3, volt);
      px(ctx, 13, 17 + bobY, 4, 3, volt);
      px(ctx, 9, 20 + bobY + Math.round(flap * 0.6), 3, 1, spark);

      px(ctx, 34, 19 + bobY + Math.round(flap * 0.6), 6, 3, volt);
      px(ctx, 31, 17 + bobY, 4, 3, volt);
      px(ctx, 36, 20 + bobY + Math.round(flap * 0.6), 3, 1, spark);

      // Đôi mắt sát mép đầu 2 bên + 1px specular glint
      if (isBlink) {
        px(ctx, 15 + gx, 25 + bobY + gy, 3, 1, pal.eye);
        px(ctx, 30 + gx, 25 + bobY + gy, 3, 1, pal.eye);
      } else {
        px(ctx, 15 + gx, 24 + bobY + gy, 3, 3, pal.eyeWhite);
        px(ctx, 16 + gx, 25 + bobY + gy, 2, 2, pal.eye);
        px(ctx, 16 + gx, 24 + bobY + gy, 1, 1, '#ffffff');
        px(ctx, 30 + gx, 24 + bobY + gy, 3, 3, pal.eyeWhite);
        px(ctx, 30 + gx, 25 + bobY + gy, 2, 2, pal.eye);
        px(ctx, 31 + gx, 24 + bobY + gy, 1, 1, '#ffffff');
      }

      // Cặp sừng đầu (cephalic fins) kẹp lấy miệng/nòng phóng điện
      drawVRect(ctx, 16, 29 + bobY, 4, 7, wingTones, { rimTop: false });
      drawVRect(ctx, 28, 29 + bobY, 4, 7, wingTones, { rimTop: false });
      px(ctx, 17, 34 + bobY, 2, 2, volt);
      px(ctx, 29, 34 + bobY, 2, 2, volt);

      // Tụ cầu điện & tia sét 1px sắc nét 3 pha khi attack ngay tại muzzleAnchor!
      if (strikePhase) {
        px(ctx, 20, 31 + bobY, 8, 7, volt);
        px(ctx, 22, 33 + bobY, 4, 3, spark);
        px(ctx, 18, 35 + bobY, 3, 1, spark);
        px(ctx, 27, 35 + bobY, 3, 1, spark);
      } else if (chargePhase) {
        px(ctx, 22, 33 + bobY, 4, 4, volt);
        px(ctx, 23, 34 + bobY, 2, 2, spark);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const flap = Math.round(flapVal * 0.65);
      const bobY = Math.round(breathY * 0.55 - str * 0.6);
      const tailWag0 = Math.round(t0.dx * 1.1);
      const tailWag1 = Math.round(t1.dx * 1.8);
      const wingExtra = isMale ? 2 : 0;

      // Cặp sừng đầu nhô về phía trước
      drawVRect(ctx, 17, 6 + bobY, 4, 6, wingTones, { far: true, rimTop: false });
      drawVRect(ctx, 27, 6 + bobY, 4, 6, wingTones, { far: true, rimTop: false });
      if (strikePhase) {
        px(ctx, 21, 5 + bobY, 6, 5, volt);
        px(ctx, 23, 6 + bobY, 2, 2, spark);
      } else if (chargePhase) {
        px(ctx, 22, 6 + bobY, 4, 3, volt);
      }

      // Đôi cánh vây hình thoi sải rộng 3 sắc độ
      drawVRect(ctx, 4 - wingExtra, 15 + bobY + flap, 8 + wingExtra, 8, wingTones, { rimTop: true });
      drawVRect(ctx, 2 - wingExtra, 17 + bobY + flap, 5, 5, wingTones, { rimTop: false });
      drawVRect(ctx, 36, 15 + bobY + flap, 8 + wingExtra, 8, wingTones, { rimTop: true });
      drawVRect(ctx, 41 + wingExtra, 17 + bobY + flap, 5, 5, wingTones, { rimTop: false });

      // Thân hình thoi nhìn từ sau lưng + dải phát điện dọc lưng
      drawVEllipse(ctx, 24, 20 + bobY, 13, 9, wingTones, { rimTop: true });
      px(ctx, 8, 17 + bobY + Math.round(flap * 0.6), 7, 3, volt);
      px(ctx, 33, 17 + bobY + Math.round(flap * 0.6), 7, 3, volt);
      px(ctx, 22, 14 + bobY, 4, 12, volt);
      px(ctx, 23, 16 + bobY, 2, 8, spark);

      // Đuôi roi gai điện dài vẩy lệch pha 2 đốt phía dưới
      drawVRect(ctx, 22 + tailWag0, 28 + bobY, 4, 7, wingTones, { rimTop: true });
      px(ctx, 23 + tailWag1, 34 + bobY, 2, 8, wingTones.deep);
      px(ctx, 22 + tailWag1, 41 + bobY, 4, isMale ? 5 : 4, volt);
      px(ctx, 23 + tailWag1, 42 + bobY, 2, 2, spark);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const flap = Math.round(flapVal);
    const bobY = Math.round(breathY * 0.55 - str * 0.5 + ant * 0.5);
    const atkX = Math.round(str * 3.0 - ant * 1.2 + rec * 0.5);
    const gx = Math.round(glanceX * 0.4);
    const gy = Math.round(glanceY * 0.4);
    const tailWave0 = Math.round(t0.dy * 0.8);
    const tailWave1 = Math.round(t1.dy * 1.4);

    // 4a. ĐUÔI ROI GAI ĐIỆN DÀI BÊN TRÁI (uốn lượn lệch pha 2 đốt tích điện!)
    drawVRect(ctx, 2, 24 + bobY + tailWave1, 13, 3, wingTones, { rimTop: false });
    drawVRect(ctx, 11, 23 + bobY + tailWave0, 6, 5, wingTones, { rimTop: true });
    // Ngòi gai phát điện vàng rực ở chóp đuôi
    px(ctx, 1, 23 + bobY + tailWave1, isMale ? 5 : 4, 4, volt);
    px(ctx, 1, 24 + bobY + tailWave1, 2, 2, spark);

    // 4b. CÁNH VÂY BÊN XA (tối hơn 20% + vỗ ngược pha tạo chiều sâu 2.5D bay lượn dưới nước!)
    drawVRect(ctx, 18, 13 + bobY - Math.round(flap * 0.5), 11, 9, wingTones, { far: true, rimTop: false });

    // 4c. THÂN HÌNH THOI THUÔN DẸT LƯỚT NƯỚC 3 SẮC ĐỘ + BỤNG SÁNG BẠC
    drawVEllipse(ctx, 25, 24 + bobY, 11, 6, wingTones, { rimTop: true });
    px(ctx, 17, 27 + bobY, 17, 4, belly);

    // 4d. ĐÔI CÁNH VÂY HÌNH THOI BÊN GẦN (+15% ĐIỂM NHẤN — VỖ SẢI RỘNG!)
    if (flap < -1) {
      // Cánh vươn cao lên trên
      drawVRect(ctx, 17, 10 + bobY, 13, 12, wingTones, { rimTop: true });
      px(ctx, 19, 8 + bobY, 8, 4, wingTones.rimHighlight);
      px(ctx, 20, 12 + bobY, 7, 3, volt);
      px(ctx, 22, 12 + bobY, 3, 1, spark);
    } else if (flap > 1) {
      // Cánh đập mạnh xuống dưới
      drawVRect(ctx, 17, 24 + bobY, 13, 13, wingTones, { rimTop: false });
      px(ctx, 19, 34 + bobY, 8, 4, wingTones.deep);
      px(ctx, 20, 29 + bobY, 7, 3, volt);
      px(ctx, 22, 30 + bobY, 3, 1, spark);
    } else {
      // Cánh lướt ngang uyển chuyển
      drawVRect(ctx, 16, 20 + bobY, 15, 9, wingTones, { rimTop: true });
      px(ctx, 18, 22 + bobY, 9, 3, volt);
      px(ctx, 20, 23 + bobY, 4, 1, spark);
    }

    // 4e. ĐẦU, MẮT & CẶP SỪNG ĐẦU (CEPHALIC FINS) BÊN PHẢI
    const hx = 32 + atkX + gx;
    const hy = 20 + bobY + gy;
    drawVRect(ctx, hx + 6, hy - 1, 6, 4, wingTones, { far: true, rimTop: false }); // Sừng đầu trên (bên xa)
    drawVRect(ctx, hx, hy, 8, 9, wingTones, { rimTop: true });
    drawVRect(ctx, hx + 6, hy + 6, 6, 4, wingTones, { rimTop: false }); // Sừng đầu dưới (bên gần)
    px(ctx, hx + 9, hy, 2, 2, volt);
    px(ctx, hx + 9, hy + 7, 2, 2, volt);

    // Mắt sáng + 1px specular glint
    if (isBlink) {
      px(ctx, hx + 2, hy + 2, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 2, hy + 1, 3, 3, pal.eyeWhite);
      px(ctx, hx + 3, hy + 2, 2, 2, pal.eye);
      px(ctx, hx + 3, hy + 1, 1, 1, '#ffffff');
    }

    // 4f. PHÓNG CẦU ĐIỆN & TIA SÉT 1px SẮC NÉT 3 PHA NGAY TẠI MUZZLEANCHOR KHI ATTACK!
    if (strikePhase) {
      px(ctx, Math.min(CELL_W - 6, hx + 8), hy + 1, 6, 6, volt);
      px(ctx, Math.min(CELL_W - 4, hx + 10), hy + 3, 3, 2, spark);
      // Tia chớp dọc sống lưng tích điện (1px sắc nét, không aura tròn)
      px(ctx, 27, 17 + bobY, 4, 1, spark);
      px(ctx, 30, 18 + bobY, 4, 1, volt);
    } else if (chargePhase) {
      px(ctx, Math.min(CELL_W - 5, hx + 8), hy + 2, 4, 4, volt);
      px(ctx, Math.min(CELL_W - 4, hx + 9), hy + 3, 2, 2, spark);
      px(ctx, 28, 17 + bobY, 3, 1, volt);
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

  const ELECTRIC_RAY_MODEL = {
    id: 'electric_ray',
    name: 'Cá Đuối Điện',
    habitat: 'water',
    weightClass: 'medium',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 72,
    displayH: 72,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 sải cánh rộng, bán kính chạm rộng ~24%)
    touchRadius: 44,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -30 },
      left:  { x: -18, y: -25 },
      right: { x: 18,  y: -25 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -24 },
      up:    { x: 0,  y: -24 },
      left:  { x: 1,  y: -24 },
      right: { x: -1, y: -24 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -24 },
      up:    { x: 0,  y: -24 },
      left:  { x: 1,  y: -24 },
      right: { x: -1, y: -24 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -32 },
      left:  { x: -24, y: -22 },
      right: { x: 24,  y: -22 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js bắn tia sét #ffe545 ngay giữa 2 sừng đầu!
    muzzleAnchor: {
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -34 },
      left:  { x: -27, y: -22 },
      right: { x: 27,  y: -22 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isBlink = frameName === 'idle_b';
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0),
        glanceX: 0,
        glanceY: 0,
        flap: isSwimA ? -5 : isSwimB ? 5 : 0,
        tail0: { dx: isSwimA ? -1.0 : isSwimB ? 1.0 : 0, dy: isSwimA ? 1.0 : isSwimB ? -1.0 : 0 },
        tail1: { dx: isSwimA ? -1.5 : isSwimB ? 1.5 : 0, dy: isSwimA ? 1.6 : isSwimB ? -1.6 : 0 }
      };
      renderElectricRayPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với đôi cánh hình thoi vỗ lượn, đuôi roi điện uốn sóng & phóng cầu sét 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const wingStroke = (org.gait && typeof org.gait.wingStroke === 'number' && org.gait.wingStroke !== 0)
        ? org.gait.wingStroke * 5
        : ((limbs[0] && limbs[0].y) ? limbs[0].y * 2.4 : (org.breath ? org.breath.wave * 2.2 : 0));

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
        flap: wingStroke,
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderElectricRayPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[ELECTRIC_RAY_MODEL.id] = ELECTRIC_RAY_MODEL;
})();



