/**
 * Đường dẫn lưu file: data/models/model_megalodon.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #29 (Đợt 6 — Thủy Quái & Đại Dương Cổ Đại)
 * Loài: Cá Mập Megalodon (id: 'megalodon') — Hệ Nước/Đại Dương | Tier 3 (Bá Chủ Đại Dương, Hàm Răng Khổng Lồ)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 56x56 (Tier 3 Ocean Apex), weightClass 'heavy',
 *   limbCount 2 (đôi vây ngực lướt nước rộng), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 56x56 tái sử dụng.
 * - Giải phẫu đặc trưng: Vây lưng tam giác dựng cao (+15% điểm nhấn), đuôi cá mập hình lưỡi liềm quẫy mạnh 2 đốt,
 *   thân ngư lôi cơ bắp 3 sắc độ thể tích phân mảng lưng xanh thép (#41658a) & bụng trắng băng (#d9ecff),
 *   5 khe mang sâu hô hấp, vây ngực bên xa tối hơn 20%, mắt sát thủ phản quang 1px và bộ hàm đầy răng tam giác trắng.
 * - Khác biệt giới tính: Con Đực (♂) vây lưng cao sắc có vết mẻ sẹo chiến đấu & vằn lưng sẫm; Con Cái (♀) thân đầy đặn vây mượt.
 * - Chuyển động sinh học: Đuôi lưỡi liềm quẫy lệch pha 2 đốt (tailSegments), vây ngực lướt sóng (gait.limbs), nhịp thở khe mang
 *   (breath.ribShiftY), chớp mắt & liếc đầu (glance), đòn NGOẠM RĂNG CƯA 3 pha (Anticipation -> Strike -> Recoil),
 *   hitFlash, KO (lật ngửa bụng trắng tonic immobility, vây lưng chúc xuống, mắt nhắm >) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (52px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi), mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 56x56 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 56;
  const CELL_H = 56;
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
   * Dựng hình giải phẫu Cá Mập Megalodon HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderMegalodonPose(ctx, dir, pose, pal, shading) {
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

    const belly = pal.accent || '#d9ecff';
    const tooth = '#ffffff';
    const mouthIn = '#751c2e';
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
    const finRow = pose.finRow || 0;
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };

    const bitePhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Cá mập lật ngửa bụng trắng băng bất động (tonic immobility), vây lưng chúc xuống, hàm hé lộ răng, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi lưỡi liềm nằm ngang bên trái
      drawVRect(ctx, 2, 23, 8, 12, skinTones, { rimTop: false });
      drawVRect(ctx, 5, 25, 8, 7, skinTones, { rimTop: true });

      // Vây ngực bên xa buông rũ phía sau (tối hơn 20%)
      drawVRect(ctx, 28, 15, 7, 5, skinTones, { far: true, rimTop: false });

      // Vây lưng lớn chúc xuống phía dưới
      drawVRect(ctx, 20, 35, 11, 9, skinTones, { rimTop: false });
      px(ctx, 23, 36, 5, 6, skinTones.base);

      // Thân ngư lôi lật ngửa 3 sắc độ (bụng trắng băng hướng lên trời!)
      drawVEllipse(ctx, 26, 28, 15, 8, skinTones, { rimTop: false });
      px(ctx, 14, 19, 26, 8, belly); // Bụng trắng lật ngửa cực dễ nhận biết!
      // Khe mang tối lộ rõ
      px(ctx, 31, 24, 1, 6, skinTones.deep);
      px(ctx, 33, 24, 1, 6, skinTones.deep);
      px(ctx, 35, 24, 1, 6, skinTones.deep);

      // Vây ngực bên gần buông rũ lên trên
      drawVRect(ctx, 25, 14, 8, 6, skinTones, { rimTop: true });

      // Đầu & mõm nhọn bên phải + hàm hé lộ răng tam giác
      drawVRect(ctx, 40, 22, 12, 11, skinTones, { rimTop: false });
      px(ctx, 42, 21, 8, 4, belly);
      px(ctx, 43, 22, 7, 4, mouthIn);
      px(ctx, 44, 22, 2, 2, tooth);
      px(ctx, 48, 22, 2, 2, tooth);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 43, 28, 2, 1, '#12141c');
      px(ctx, 45, 29, 1, 1, '#12141c');
      px(ctx, 43, 30, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const wag = Math.round(t1.dx * 1.5);
      const bobY = Math.round(breathY * 0.55 - str * 0.6 + ant * 0.5);
      const lungeY = Math.round(str * 3.2 - ant * 1.2 + rec * 0.5);
      const gx = Math.round(glanceX * 0.7);
      const gy = Math.round(glanceY * 0.4);
      const fRow = Math.round(finRow * 0.8);

      // Đuôi lưỡi liềm quẫy lấp ló phía trên (tối hơn 20% vì ở sâu phía sau)
      drawVRect(ctx, 23 + wag, 9 + bobY, 10, 6, skinTones, { far: true, rimTop: false });

      // VÂY LƯNG TAM GIÁC DỰNG CAO SỪNG SỮNG (+15% ĐIỂM NHẤN — BIỂU TƯỢNG CÁ MẬP!)
      const finTop = isMale ? 4 : 6;
      drawVRect(ctx, 25, finTop + bobY, 6, 15 - finTop, skinTones, { rimTop: true });
      px(ctx, 26, finTop + bobY, 3, 12 - finTop, skinTones.rimHighlight);
      if (isMale) px(ctx, 29, finTop + 3 + bobY, 2, 2, skinTones.deep); // Vết sẹo mẻ vây đực

      // Đôi vây ngực lớn xòe ngang hai bên lướt nước
      drawVRect(ctx, 4, 23 + bobY + fRow, 12, 8, skinTones, { rimTop: true });
      drawVRect(ctx, 40, 23 + bobY - fRow, 12, 8, skinTones, { rimTop: true });

      // Thân ngư lôi tròn vạm vỡ & đầu cá mập rộng 3 sắc độ thể tích
      const hx = gx;
      const hy = bobY + lungeY + gy;
      drawVEllipse(ctx, 28 + hx, 26 + hy, 14, 11, skinTones, { rimTop: true });
      // Phần bụng & cằm trắng băng tương phản
      px(ctx, 16 + hx, 28 + hy, 24, 10, belly);
      // Khe mang 2 bên má
      px(ctx, 14 + hx, 24 + hy, 2, 5, skinTones.deep);
      px(ctx, 40 + hx, 24 + hy, 2, 5, skinTones.deep);

      // Đôi mắt sát thủ lạnh lùng hai bên đầu + 1px specular glint
      if (isBlink) {
        px(ctx, 16 + hx, 22 + hy, 4, 1, pal.eye);
        px(ctx, 36 + hx, 22 + hy, 4, 1, pal.eye);
      } else {
        px(ctx, 16 + hx, 21 + hy, 4, 3, pal.eyeWhite);
        px(ctx, 17 + hx, 22 + hy, 2, 2, pal.eye);
        px(ctx, 17 + hx, 21 + hy, 1, 1, '#ffffff');
        px(ctx, 36 + hx, 21 + hy, 4, 3, pal.eyeWhite);
        px(ctx, 37 + hx, 22 + hy, 2, 2, pal.eye);
        px(ctx, 38 + hx, 21 + hy, 1, 1, '#ffffff');
      }

      // BỘ HÀM CÁ MẬP KHỔNG LỒ ĐẦY RĂNG TAM GIÁC TRẮNG!
      if (bitePhase) {
        px(ctx, 17 + hx, 26 + hy, 22, 13, mouthIn);
        px(ctx, 16 + hx, 38 + hy, 24, 4, belly);
        // Hàng răng tam giác trên & dưới sắc lẹm
        px(ctx, 19 + hx, 26 + hy, 2, 4, tooth);
        px(ctx, 23 + hx, 26 + hy, 3, 5, tooth);
        px(ctx, 28 + hx, 26 + hy, 3, 5, tooth);
        px(ctx, 34 + hx, 26 + hy, 2, 4, tooth);
        px(ctx, 21 + hx, 35 + hy, 2, 3, tooth);
        px(ctx, 26 + hx, 35 + hy, 3, 3, tooth);
        px(ctx, 32 + hx, 35 + hy, 2, 3, tooth);
      } else {
        px(ctx, 18 + hx, 29 + hy, 20, 4, mouthIn);
        px(ctx, 20 + hx, 29 + hy, 2, 3, tooth);
        px(ctx, 25 + hx, 29 + hy, 2, 3, tooth);
        px(ctx, 29 + hx, 29 + hy, 2, 3, tooth);
        px(ctx, 34 + hx, 29 + hy, 2, 3, tooth);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const wag0 = Math.round(t0.dx * 1.2);
      const wag1 = Math.round(t1.dx * 2.0);
      const bobY = Math.round(breathY * 0.55 - str * 0.8);
      const fRow = Math.round(finRow * 0.7);

      // Đôi vây ngực sải rộng 2 bên
      drawVRect(ctx, 4, 18 + bobY - fRow, 13, 8, skinTones, { rimTop: true });
      drawVRect(ctx, 39, 18 + bobY + fRow, 13, 8, skinTones, { rimTop: true });

      // Đầu mõm nhọn & thân ngư lôi nhìn từ phía sau 3 sắc độ
      drawVRect(ctx, 18, 6 + bobY, 20, 10, skinTones, { rimTop: true });
      drawVEllipse(ctx, 28, 24 + bobY, 13, 10, skinTones, { rimTop: true });
      if (isMale) {
        // Vằn lưng đại dương sẫm
        px(ctx, 17, 20 + bobY, 22, 2, skinTones.deep);
        px(ctx, 18, 27 + bobY, 20, 2, skinTones.deep);
      }

      // Vây lưng tam giác sắc nhô giữa lưng
      drawVRect(ctx, 25, 11 + bobY, 6, 15, skinTones, { rimTop: true });
      px(ctx, 26, 12 + bobY, 4, 12, skinTones.rimHighlight);

      // Đuôi cá mập hình lưỡi liềm quẫy lệch pha 2 đốt phía dưới
      drawVRect(ctx, 22 + wag0, 33 + bobY, 12, 8, skinTones, { rimTop: true });
      drawVRect(ctx, 18 + wag1, 40 + bobY, 20, 7, skinTones, { rimTop: false });
      px(ctx, 24 + wag1, 45 + bobY, 8, 6, skinTones.deep);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const tailWag0 = Math.round(t0.dy * 0.9);
    const tailWag1 = Math.round(t1.dy * 1.6);
    const bobY = Math.round(breathY * 0.55 - str * 0.5 + ant * 0.5);
    const atkX = Math.round(str * 3.5 - ant * 1.4 + rec * 0.6);
    const gx = Math.round(glanceX * 0.4);
    const gy = Math.round(glanceY * 0.4);
    const fRow = Math.round(finRow * 0.8);

    // 4a. VÂY NGỰC BÊN XA (tối hơn 20% tạo chiều sâu 2.5D dưới bụng)
    drawVRect(ctx, 29, 32 + bobY - fRow, 9, 6, skinTones, { far: true, rimTop: false });

    // 4b. ĐUÔI CÁ MẬP HÌNH LƯỠI LIỀM KHỔNG LỒ BÊN TRÁI (QUẪY LỆCH PHA 2 ĐỐT!)
    drawVRect(ctx, 9, 25 + bobY + tailWag0 * 0.5, 7, 7, skinTones, { rimTop: true });
    // Thùy đuôi trên cao sắc & thùy dưới cân xứng
    drawVRect(ctx, 3, 14 + bobY + tailWag1, 7, 13, skinTones, { rimTop: true });
    drawVRect(ctx, 1, 12 + bobY + tailWag1, 5, 7, skinTones, { rimTop: true });
    drawVRect(ctx, 4, 29 + bobY - Math.round(tailWag1 * 0.6), 6, 10, skinTones, { rimTop: false });
    drawVRect(ctx, 2, 35 + bobY - Math.round(tailWag1 * 0.6), 5, 5, skinTones, { rimTop: false });

    // 4c. VÂY LƯNG TAM GIÁC KHỔNG LỒ (+15% ĐIỂM NHẤN — BIỂU TƯỢNG ĐẠI DƯƠNG!)
    const finTop = isMale ? 6 : 8;
    drawVRect(ctx, 21, finTop + 4 + bobY, 13, 15 - finTop, skinTones, { rimTop: true });
    drawVRect(ctx, 22, finTop + bobY, 8, 6, skinTones, { rimTop: true });
    px(ctx, 23, finTop + 1 + bobY, 4, 12 - finTop, skinTones.rimHighlight);
    if (isMale) {
      // Vết mẻ sẹo chiến đấu đặc trưng ở mép sau vây lưng Megalodon Đực
      px(ctx, 21, finTop + 6 + bobY, 2, 2, skinTones.deep);
    }
    // Vây lưng phụ nhỏ phía sau
    drawVRect(ctx, 13, 20 + bobY, 4, 4, skinTones, { rimTop: false });

    // 4d. THÂN NGƯ LÔI CƠ BẮP ĐỒ SỘ 3 SẮC ĐỘ (Lưng thép + Bụng trắng băng)
    drawVEllipse(ctx, 27, 27 + bobY, 14, 9, skinTones, { rimTop: true });
    if (isMale) {
      px(ctx, 19, 21 + bobY, 3, 5, skinTones.deep);
      px(ctx, 26, 21 + bobY, 3, 5, skinTones.deep);
    }
    px(ctx, 15, 30 + bobY, 25, 7, belly);

    // 5 KHE MANG SÂU SẮC NÉT (co giãn nhẹ theo nhịp thở)
    const gillH = breathY > 0.25 ? 8 : 7;
    px(ctx, 32, 24 + bobY, 1, gillH, skinTones.deep);
    px(ctx, 34, 24 + bobY, 1, gillH, skinTones.deep);
    px(ctx, 36, 24 + bobY, 1, gillH, skinTones.deep);
    px(ctx, 38, 24 + bobY, 1, gillH - 1, skinTones.deep);

    // 4e. VÂY NGỰC LỚN BÊN GẦN LƯỚT SẮC BÊN DƯỚI
    drawVRect(ctx, 25, 33 + bobY + fRow, 11, 8, skinTones, { rimTop: true });
    px(ctx, 23, 39 + bobY + fRow, 7, 4, skinTones.deep);

    // 4f. ĐẦU & MÕM NHỌN CÁ MẬP BÊN PHẢI
    const hx = 38 + atkX + gx;
    const hy = 20 + bobY + gy;
    drawVRect(ctx, hx, hy, 14, 11, skinTones, { rimTop: true });
    drawVRect(ctx, Math.min(CELL_W - 5, hx + 11), hy + 2, 5, 6, skinTones, { rimTop: true }); // Chóp mõm ngư lôi

    // Mắt sát thủ + 1px specular glint
    if (isBlink) {
      px(ctx, hx + 5, hy + 4, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 5, hy + 3, 3, 3, pal.eyeWhite);
      px(ctx, hx + 6, hy + 4, 2, 2, pal.eye);
      px(ctx, hx + 6, hy + 3, 1, 1, '#ffffff');
    }

    // 4g. BỘ HÀM NGHIỀN TÀU & 2 HÀNG RĂNG TAM GIÁC TRẮNG SẮC 3 PHA!
    if (bitePhase) {
      px(ctx, hx + 3, hy + 8, 12, 9, mouthIn);
      px(ctx, hx + 1, hy + 16, 13, 4, belly); // Hàm dưới trắng hạ sâu!
      // Hàng răng tam giác trên & dưới
      px(ctx, hx + 5, hy + 8, 2, 4, tooth);
      px(ctx, hx + 9, hy + 8, 2, 4, tooth);
      px(ctx, Math.min(CELL_W - 3, hx + 12), hy + 8, 2, 3, tooth);
      px(ctx, hx + 6, hy + 13, 2, 3, tooth);
      px(ctx, hx + 10, hy + 13, 2, 3, tooth);
      // Vệt sáng đớp hàm & bọt nước trắng!
      px(ctx, Math.min(CELL_W - 2, hx + 15), hy + 9, 2, 7, tooth);
    } else {
      px(ctx, hx + 2, hy + 9, 11, 3, mouthIn);
      px(ctx, hx + 1, hy + 12, 12, 4, belly);
      // Răng tam giác trắng ló sắc dưới mép hàm trên
      px(ctx, hx + 4, hy + 9, 2, 3, tooth);
      px(ctx, hx + 8, hy + 9, 2, 3, tooth);
      px(ctx, hx + 11, hy + 9, 2, 2, tooth);
    }
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 56x56 tái sử dụng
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

  const MEGALODON_MODEL = {
    id: 'megalodon',
    name: 'Cá Mập Megalodon',
    habitat: 'water',
    weightClass: 'heavy',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 86,
    displayH: 86,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Quái Thú đại dương thân lớn, bán kính chạm rộng ~24%)
    touchRadius: 52,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.40,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -34 },
      left:  { x: -24, y: -27 },
      right: { x: 24,  y: -27 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 2,  y: -29 },
      right: { x: -2, y: -29 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 2,  y: -29 },
      right: { x: -2, y: -29 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -36 },
      left:  { x: -33, y: -23 },
      right: { x: 33,  y: -23 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ hàm Megalodon
    muzzleAnchor: {
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -38 },
      left:  { x: -35, y: -23 },
      right: { x: 35,  y: -23 }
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
        finRow: isSwimA ? -1.5 : isSwimB ? 1.5 : 0,
        tail0: { dx: isSwimA ? -1.2 : isSwimB ? 1.2 : 0, dy: isSwimA ? -1.2 : isSwimB ? 1.2 : 0 },
        tail1: { dx: isSwimA ? -2.0 : isSwimB ? 2.0 : (isBlink ? 0.5 : 0), dy: isSwimA ? -1.9 : isSwimB ? 1.9 : 0 }
      };
      renderMegalodonPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với đuôi lưỡi liềm quẫy 2 đốt, vây ngực lướt sóng & ngoạm răng cưa 3 pha (0% shadowBlur)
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
        finRow: (limbs[0] && limbs[0].y) || 0,
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderMegalodonPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[MEGALODON_MODEL.id] = MEGALODON_MODEL;
})();



