/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #06 (Hoàn tất Đợt 1)
 * Loài: Hươu Sừng Tấm (id: 'elk') — Hệ Cạn | Tier 2 (Cưỡi chạy nhanh spd 152) | Cleave Húc Sừng
 * Đặt file tại: data/models/model_elk.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: Thú 4 chân thanh thoát chân dài, bờm cổ nâu sẫm, mông & đuôi ngắn màu kem,
 *   cặp gạc sừng tấm phân nhánh bản rộng (+15% điểm nhấn) quét ngang mạnh mẽ khi tấn công (attack cleave),
 *   viền đen 1px sắc nét tách nền cỏ/tuyết trên màn hình 6 inch.
 * - Chi tiết giới tính cực rõ: Con Đực (♂) sở hữu cặp gạc sừng tấm khổng lồ phân nhánh + bờm cổ dày;
 *   Con Cái (♀) dáng hươu cái thanh tú không gạc với đôi tai dựng rõ nét (nhìn lướt phân biệt ngay).
 * - Đầy đủ touchRadius (40px), headAnchor, saddleAnchor (chuẩn yên cưỡi 4 hướng), mouthAnchor.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const ELK_MODEL = {
    id: 'elk',
    name: 'Hươu Sừng Tấm',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 64,
    displayH: 64,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (rộng hơn thân ~25% để chạm dễ khi Hươu chạy tốc độ 152)
    touchRadius: 40,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -36 },
      up:    { x: 0,   y: -36 },
      left:  { x: -15, y: -34 },
      right: { x: 15,  y: -34 }
    },
    // Yên cưỡi cân giữa lưng 4 hướng mượt Joystick
    saddleAnchor: {
      down:  { x: 0,  y: -21 },
      up:    { x: 0,  y: -21 },
      left:  { x: 1,  y: -21 },
      right: { x: -1, y: -21 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -31 },
      left:  { x: -22, y: -26 },
      right: { x: 22,  y: -26 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const coat = pal.base;          // Nâu đỏ ấm (#a87449 hoặc màu đột biến/nguyên tố)
      const coatD = pal.dark;         // Bóng lông đậm
      const coatDeep = pal.deep;      // Bờm cổ & bóng sâu
      const coatL = pal.light;        // Highlight sống lưng
      const belly = pal.belly;        // Bụng, ngực & đuôi ngắn màu kem
      const antler = pal.accent;      // Gạc sừng ngà sáng (#f5e4c6)
      const antlerD = pal.accentDark; // Gốc & nhánh bóng gạc
      const antlerL = pal.accentLight;// Đầu nhánh gạc sáng trắng
      const hoof = '#261e1a';         // Guốc đen sắc nét
      const nose = '#2e221d';         // Mũi hươu sẫm
      const isMale = pal.gender !== 'female'; // Đực (♂) có gạc lớn; Cái (♀) không gạc thanh tú

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Nằm nghiêng hẳn sang bên, 4 chân thanh duỗi ngang, gạc sừng ngả sát đất, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi ngắn xù kem bên trái
        px(ctx, 6, 26, 5, 5, belly);
        px(ctx, 5, 27, 3, 3, '#ffffff');

        // 4 chân mảnh duỗi ngang sát đất
        px(ctx, 12, 35, 9, 3, coatD);
        px(ctx, 19, 36, 4, 2, hoof);
        px(ctx, 25, 35, 9, 3, coatD);
        px(ctx, 32, 36, 4, 2, hoof);

        // Thân hươu nằm nghiêng
        px(ctx, 10, 24, 20, 11, coat);
        px(ctx, 12, 23, 16, 3, coatL);
        px(ctx, 14, 31, 13, 4, belly);
        if (isMale) {
          px(ctx, 24, 24, 6, 9, coatDeep); // Bờm cổ con đực
        }

        // Cổ & Đầu hươu gục xuống đất bên phải
        px(ctx, 28, 26, 6, 6, coat);
        px(ctx, 32, 27, 11, 6, coat);
        px(ctx, 41, 29, 3, 3, nose);
        // Tai cụp
        px(ctx, 31, 24, 3, 3, coatD);

        // Gạc sừng tấm ngả ngang phía trên đầu (nếu là Đực)
        if (isMale) {
          px(ctx, 27, 19, 12, 4, antler);
          px(ctx, 29, 17, 7, 3, antlerL);
          px(ctx, 33, 22, 4, 4, antlerD);
        }

        // Mắt nhắm hình > rõ nét
        px(ctx, 35, 28, 2, 1, '#12141c');
        px(ctx, 37, 29, 1, 1, '#12141c');
        px(ctx, 35, 30, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -3 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const atkDrop = isAtk ? 5 : 0; // Cúi gạc húc quét ngang khi attack!

        // Bốn chân thanh cao (chân sau mờ tối phía sau, chân trước sắc phía trước)
        px(ctx, 15, 29 + bobY + legR * 0.5, 4, 11, coatDeep);
        px(ctx, 29, 29 + bobY + legL * 0.5, 4, 11, coatDeep);

        px(ctx, 16, 29 + bobY + legL, 4, 12, coat);
        px(ctx, 16, 40 + bobY + legL, 4, 3, hoof);
        px(ctx, 28, 29 + bobY + legR, 4, 12, coat);
        px(ctx, 28, 40 + bobY + legR, 4, 3, hoof);

        // Thân ngực rộng + bờm cổ dày (con Đực)
        px(ctx, 14, 19 + bobY, 20, 14, coat);
        px(ctx, 16, 18 + bobY, 16, 3, coatL);
        px(ctx, 18, 22 + bobY, 12, 9, isMale ? coatDeep : belly);
        px(ctx, 20, 25 + bobY, 8, 6, belly);

        // Cổ & Đầu hươu thanh thoát
        px(ctx, 20, 14 + bobY + atkDrop, 8, 8, isMale ? coatDeep : coat);
        px(ctx, 18, 9 + bobY + atkDrop, 12, 10, coat);
        px(ctx, 20, 8 + bobY + atkDrop, 8, 3, coatL);
        // Đôi tai dựng hai bên
        px(ctx, 14, 9 + bobY + atkDrop, 4, 3, coatD);
        px(ctx, 15, 10 + bobY + atkDrop, 2, 1, belly);
        px(ctx, 30, 9 + bobY + atkDrop, 4, 3, coatD);
        px(ctx, 31, 10 + bobY + atkDrop, 2, 1, belly);

        // CẶP GẠC SỪNG TẤM BẢN RỘNG (+15% điểm nhấn — xòe rộng sang 2 bên!)
        if (isMale) {
          // Nhánh gốc
          px(ctx, 18, 6 + bobY + atkDrop, 3, 4, antlerD);
          px(ctx, 27, 6 + bobY + atkDrop, 3, 4, antlerD);
          // Bản sừng tấm xòe trái & phải
          px(ctx, 6, 3 + bobY + atkDrop, 13, 5, antler);
          px(ctx, 7, 2 + bobY + atkDrop, 3, 3, antlerL);
          px(ctx, 12, 1 + bobY + atkDrop, 3, 3, antlerL);
          px(ctx, 5, 5 + bobY + atkDrop, 3, 2, antlerL);

          px(ctx, 29, 3 + bobY + atkDrop, 13, 5, antler);
          px(ctx, 38, 2 + bobY + atkDrop, 3, 3, antlerL);
          px(ctx, 33, 1 + bobY + atkDrop, 3, 3, antlerL);
          px(ctx, 40, 5 + bobY + atkDrop, 3, 2, antlerL);

          if (isAtk) {
            // Vệt sáng quét gạc cleave
            px(ctx, 4, 7 + bobY + atkDrop, 2, 3, '#ffffff');
            px(ctx, 42, 7 + bobY + atkDrop, 2, 3, '#ffffff');
          }
        }

        // Mắt hươu to trong sáng
        if (isBlink) {
          px(ctx, 19, 13 + bobY + atkDrop, 3, 1, pal.eye);
          px(ctx, 26, 13 + bobY + atkDrop, 3, 1, pal.eye);
        } else {
          px(ctx, 19, 12 + bobY + atkDrop, 3, 3, pal.eyeWhite);
          px(ctx, 20, 13 + bobY + atkDrop, 2, 2, pal.eye);
          px(ctx, 26, 12 + bobY + atkDrop, 3, 3, pal.eyeWhite);
          px(ctx, 26, 13 + bobY + atkDrop, 2, 2, pal.eye);
        }

        // Mõm thuôn + mũi đen
        px(ctx, 21, 16 + bobY + atkDrop, 6, 4, belly);
        px(ctx, 22, 18 + bobY + atkDrop, 4, 2, nose);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -3 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -1 : isWalkB ? 1 : (isBlink ? 1 : 0);

        // Hai chân sau
        px(ctx, 16, 29 + bobY + legL, 4, 12, coatD);
        px(ctx, 16, 40 + bobY + legL, 4, 3, hoof);
        px(ctx, 28, 29 + bobY + legR, 4, 12, coatD);
        px(ctx, 28, 40 + bobY + legR, 4, 3, hoof);

        // Thân sau & mảng mông sáng đặc trưng của hươu
        px(ctx, 14, 18 + bobY, 20, 15, coat);
        px(ctx, 16, 17 + bobY, 16, 4, coatL);
        px(ctx, 18, 26 + bobY, 12, 7, belly);
        // Đuôi ngắn xù màu kem trắng
        px(ctx, 21 + tailWag, 28 + bobY, 6, 5, '#ffffff');
        px(ctx, 22 + tailWag, 32 + bobY, 4, 2, belly);

        // Cổ & đầu sau
        px(ctx, 19, 9 + bobY, 10, 10, isMale ? coatDeep : coat);
        px(ctx, 20, 8 + bobY, 8, 3, coatL);
        px(ctx, 14, 9 + bobY, 4, 3, coatD);
        px(ctx, 30, 9 + bobY, 4, 3, coatD);

        // Cặp gạc sừng tấm rộng phía sau đầu (nếu là Đực)
        if (isMale) {
          px(ctx, 7, 3 + bobY, 13, 5, antler);
          px(ctx, 9, 1 + bobY, 3, 3, antlerL);
          px(ctx, 14, 2 + bobY, 3, 3, antlerL);
          px(ctx, 28, 3 + bobY, 13, 5, antler);
          px(ctx, 36, 1 + bobY, 3, 3, antlerL);
          px(ctx, 31, 2 + bobY, 3, 3, antlerL);
        }
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      // Bước phi nước đại nhanh nhẹn (spd 152)
      const stride = isWalkA ? 5 : isWalkB ? -4 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 4 : 0;
      const atkY = isAtk ? 6 : 0; // Cúi gạc húc về trước khi attack!

      // Hai chân bên xa (màu đậm tạo chiều sâu 2.5D)
      px(ctx, 14 - stride * 0.8, 28 + bobY, 4, 12, coatDeep);
      px(ctx, 14 - stride * 0.8, 39 + bobY, 4, 3, hoof);
      px(ctx, 28 + stride * 0.8, 28 + bobY, 4, 12, coatDeep);
      px(ctx, 28 + stride * 0.8, 39 + bobY, 4, 3, hoof);

      // Đuôi ngắn xù màu kem bên trái
      const tailLift = isWalkA ? -2 : (isBlink ? -1 : 0);
      px(ctx, 7, 21 + bobY + tailLift, 5, 5, belly);
      px(ctx, 6, 22 + bobY + tailLift, 3, 3, '#ffffff');

      // Thân hươu thon gọn, lưng võng yên tự nhiên cho saddleAnchor
      px(ctx, 11, 20 + bobY, 21, 11, coat);
      px(ctx, 13, 19 + bobY, 17, 3, coatL);
      px(ctx, 15, 28 + bobY, 14, 3, belly);
      // Bờm ngực rậm cho con Đực
      if (isMale) {
        px(ctx, 25, 19 + bobY, 8, 10, coatDeep);
        px(ctx, 27, 21 + bobY, 5, 6, coatD);
      }

      // Hai chân bên gần (dài, mảnh, khỏe)
      px(ctx, 14 + stride * 0.7, 26 + bobY, 5, 6, coat);
      px(ctx, 15 + stride, 31 + bobY, 3, 9, coatL);
      px(ctx, 15 + stride, 39 + bobY, 4, 3, hoof);

      px(ctx, 27 - stride * 0.7, 26 + bobY, 4, 7, coat);
      px(ctx, 28 - stride, 32 + bobY, 3, 8, coatL);
      px(ctx, 28 - stride, 39 + bobY, 4, 3, hoof);

      // Cổ cao kiêu hãnh & Đầu hươu
      px(ctx, 28 + atkX * 0.4, 13 + bobY + atkY * 0.6, 6, 10, isMale ? coatDeep : coat);
      px(ctx, 30 + atkX * 0.4, 15 + bobY + atkY * 0.6, 4, 8, belly);

      px(ctx, 30 + atkX, 9 + bobY + atkY, 10, 7, coat);
      px(ctx, 32 + atkX, 8 + bobY + atkY, 7, 2, coatL);
      // Mõm thuôn + mũi đen
      px(ctx, 39 + atkX, 11 + bobY + atkY, 5, 4, coatL);
      px(ctx, 42 + atkX, 11 + bobY + atkY, 2, 3, nose);
      px(ctx, 36 + atkX, 14 + bobY + atkY, 6, 2, belly);
      // Tai dựng rõ nét
      px(ctx, 29 + atkX, 7 + bobY + atkY, 3, 4, coatD);
      px(ctx, 30 + atkX, 8 + bobY + atkY, 1, 2, belly);

      // GẠC SỪNG TẤM PHÂN NHÁNH LỚN (+15% điểm nhấn — nghiêng thẳng ra trước khi húc!)
      if (isMale) {
        if (isAtk) {
          // Gạc chĩa ngang thẳng về phía trước tạo góc húc Cleave cực uy lực
          px(ctx, 32 + atkX, 5 + bobY + atkY, 12, 4, antler);
          px(ctx, 35 + atkX, 3 + bobY + atkY, 8, 3, antlerL);
          px(ctx, 42 + atkX, 4 + bobY + atkY, 3, 4, '#ffffff');
          px(ctx, 31 + atkX, 8 + bobY + atkY, 4, 2, antlerD);
        } else {
          // Gạc vươn cao tỏa rộng uy nghi
          px(ctx, 32, 6 + bobY, 3, 4, antlerD);
          px(ctx, 25, 2 + bobY, 13, 5, antler);
          px(ctx, 24, 1 + bobY, 3, 3, antlerL);
          px(ctx, 29, 0 + bobY, 3, 3, antlerL);
          px(ctx, 35, 1 + bobY, 4, 3, antlerL);
        }
      }

      // Mắt hươu
      if (isBlink || isAtk) {
        px(ctx, 35 + atkX, 11 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 35 + atkX, 10 + bobY + atkY, 3, 3, pal.eyeWhite);
        px(ctx, 36 + atkX, 11 + bobY + atkY, 2, 2, pal.eye);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[ELK_MODEL.id] = ELK_MODEL;
})();