/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #08 (Đợt 2)
 * Loài: Deinonychus (id: 'deinonychus') — Hệ Cạn | Tier 1+ | Raptor Lông Vũ Có Cánh Tay (spd 162)
 * Đặt file tại: data/models/model_deinonychus.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng (khác hẳn Velociraptor): **Đôi cánh lông vũ ở 2 tay trước (+15% điểm nhấn)**
 *   tầng lông xanh lam đậm (#3b808f) viền chóp đỏ san hô (#ff7059) bung xòe rộng như chim ưng khi vồ chém (attack),
 *   mào lông vương miện + bờm lông cổ xù, quạt lông đuôi hình thoi bản rộng và vuốt liềm cong trắng ngà,
 *   viền đen 1px sắc nét tách nền trên màn hình điện thoại 6 inch.
 * - Chi tiết giới tính: Con Đực (♂) mào lông vương miện cao + chóp cánh ánh vàng rực; Con Cái (♀) mào gọn thanh thoát.
 * - Đầy đủ touchRadius (38px), headAnchor, saddleAnchor, mouthAnchor cho 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const DEINONYCHUS_MODEL = {
    id: 'deinonychus',
    name: 'Deinonychus',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 60,
    displayH: 60,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (rộng hơn thân ~25% để chạm dễ ở tốc độ cực nhanh spd 162)
    touchRadius: 38,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -30 },
      up:    { x: 0,   y: -30 },
      left:  { x: -14, y: -28 },
      right: { x: 14,  y: -28 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -17 },
      up:    { x: 0,  y: -18 },
      left:  { x: 0,  y: -17 },
      right: { x: 0,  y: -17 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -21 },
      up:    { x: 0,   y: -27 },
      left:  { x: -22, y: -23 },
      right: { x: 22,  y: -23 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const teal = pal.base;          // Xanh lam ngọc đậm (#3b808f hoặc màu đột biến/nguyên tố)
      const tealD = pal.dark;         // Bóng lông đậm
      const tealDeep = pal.deep;      // Nếp lông sẫm tạo chiều sâu
      const tealL = pal.light;        // Highlight sống lưng & vai cánh
      const belly = pal.belly;        // Bụng & ức sáng
      const coral = pal.accent;       // Đỏ san hô rực rỡ cho mào, chóp cánh & quạt đuôi (#ff7059)
      const coralD = pal.accentDark;  // Đỏ sẫm gốc lông
      const coralL = pal.accentLight; // Cam san hô sáng chóp lông
      const goldTip = '#ffe169';      // Ánh vàng chóp cánh/mào con Đực
      const claw = '#f5f0dc';         // Vuốt liềm cong & nanh trắng ngà
      const mouthRed = '#b82538';     // Họng đỏ sẫm khi vồ
      const isMale = pal.gender === 'male';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Nằm nghiêng hẳn sang bên, cánh lông phủ mềm trên hông, quạt đuôi thoi xẹp sát đất, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Quạt lông đuôi hình thoi bản lớn nằm bẹt bên trái
        px(ctx, 1, 27, 9, 7, coral);
        px(ctx, 2, 28, 6, 4, coralL);
        px(ctx, 4, 29, 4, 2, tealL);
        px(ctx, 8, 29, 7, 4, tealD);

        // Chân sau có lông đùi + vuốt liềm trắng ngà duỗi ngang
        px(ctx, 14, 34, 9, 4, tealD);
        px(ctx, 21, 36, 4, 2, claw);
        px(ctx, 24, 34, 2, 3, claw);
        px(ctx, 12, 32, 6, 4, tealDeep);

        // Thân nằm nghiêng
        px(ctx, 12, 24, 17, 11, teal);
        px(ctx, 14, 23, 13, 3, tealL);
        px(ctx, 15, 31, 13, 4, belly);

        // Cánh lông vũ phủ mềm trên hông
        px(ctx, 16, 26, 11, 6, tealD);
        px(ctx, 16, 30, 9, 3, coral);
        if (isMale) px(ctx, 17, 31, 5, 1, goldTip);

        // Cổ có bờm lông & Đầu gục xuống đất bên phải
        px(ctx, 27, 25, 6, 6, teal);
        px(ctx, 26, 24, 4, 6, coralD); // Bờm cổ xù
        px(ctx, 31, 25, 13, 8, teal);
        px(ctx, 33, 31, 10, 2, belly);
        // Mào lông vương miện xẹp sau gáy
        px(ctx, 27, 21, isMale ? 8 : 6, 4, coral);
        px(ctx, 28, 21, 5, 2, coralL);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 34, 27, 2, 1, '#12141c');
        px(ctx, 36, 28, 1, 1, '#12141c');
        px(ctx, 34, 29, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -3 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const atkPush = isAtk ? 3 : 0;

        // Quạt lông đuôi hình thoi vẫy sau lưng
        const tailSway = isWalkA ? -2 : isWalkB ? 2 : (isBlink ? 1 : 0);
        px(ctx, 20 + tailSway, 11 + bobY, 8, 8, coral);
        px(ctx, 22 + tailSway, 10 + bobY, 4, 4, coralL);

        // Hai chân sau cơ bắp phủ lông đùi + vuốt liềm trắng ngà
        px(ctx, 14, 29 + bobY + legL, 6, 11, tealD);
        px(ctx, 13, 39 + bobY + legL, 8, 3, teal);
        px(ctx, 13, 41 + bobY + legL, 2, 2, claw);
        px(ctx, 19, 36 + bobY + legL, 3, 5, claw);
        px(ctx, 20, 35 + bobY + legL, 2, 2, '#ffffff');

        px(ctx, 28, 29 + bobY + legR, 6, 11, tealD);
        px(ctx, 27, 39 + bobY + legR, 8, 3, teal);
        px(ctx, 33, 41 + bobY + legR, 2, 2, claw);
        px(ctx, 26, 36 + bobY + legR, 3, 5, claw);
        px(ctx, 26, 35 + bobY + legR, 2, 2, '#ffffff');

        // Thân săn mồi gọn khỏe
        px(ctx, 15, 19 + bobY, 18, 14, teal);
        px(ctx, 17, 18 + bobY, 14, 3, tealL);
        px(ctx, 18, 23 + bobY, 12, 9, belly);

        // ĐÔI CÁNH LÔNG VŨ TAY TRƯỚC (+15% điểm nhấn — bung rộng khi attack!)
        if (isAtk) {
          // Cánh trái bung rộng rực rỡ
          px(ctx, 3, 19 + bobY, 13, 10, teal);
          px(ctx, 4, 20 + bobY, 10, 4, tealL);
          px(ctx, 3, 25 + bobY, 11, 5, coral);
          px(ctx, 4, 28 + bobY, 6, 2, isMale ? goldTip : coralL);
          px(ctx, 5, 29 + bobY, 3, 3, claw);
          // Cánh phải bung rộng rực rỡ
          px(ctx, 32, 19 + bobY, 13, 10, teal);
          px(ctx, 34, 20 + bobY, 10, 4, tealL);
          px(ctx, 34, 25 + bobY, 11, 5, coral);
          px(ctx, 38, 28 + bobY, 6, 2, isMale ? goldTip : coralL);
          px(ctx, 40, 29 + bobY, 3, 3, claw);
        } else {
          // Cánh tay lông vũ xếp sắc hai bên sườn
          px(ctx, 8, 21 + bobY, 7, 10, tealD);
          px(ctx, 9, 22 + bobY, 5, 4, tealL);
          px(ctx, 8, 27 + bobY, 6, 4, coral);
          px(ctx, 9, 30 + bobY, 3, 2, claw);

          px(ctx, 33, 21 + bobY, 7, 10, tealD);
          px(ctx, 34, 22 + bobY, 5, 4, tealL);
          px(ctx, 34, 27 + bobY, 6, 4, coral);
          px(ctx, 36, 30 + bobY, 3, 2, claw);
        }

        // Bờm lông cổ xù & Đầu
        px(ctx, 17, 14 + bobY + atkPush, 14, 7, coralD);
        px(ctx, 19, 14 + bobY + atkPush, 10, 7, teal);
        px(ctx, 21, 16 + bobY + atkPush, 6, 5, belly);
        px(ctx, 16, 7 + bobY + atkPush, 16, 10, teal);
        px(ctx, 18, 6 + bobY + atkPush, 12, 3, tealL);

        // Mào lông vương miện đỏ san hô rực rỡ
        const crestH = isMale ? 6 : 4;
        px(ctx, 17, 7 - crestH + bobY + atkPush, 14, crestH, coral);
        px(ctx, 19, 6 - crestH + bobY + atkPush, 10, 3, coralL);
        if (isMale) {
          px(ctx, 21, 5 - crestH + bobY + atkPush, 6, 2, goldTip);
        }

        // Mắt săn mồi sắc lẹm
        if (isBlink) {
          px(ctx, 17, 11 + bobY + atkPush, 4, 1, pal.eye);
          px(ctx, 27, 11 + bobY + atkPush, 4, 1, pal.eye);
        } else {
          px(ctx, 17, 10 + bobY + atkPush, 4, 3, '#ffe545');
          px(ctx, 19, 10 + bobY + atkPush, 1, 3, pal.eye);
          px(ctx, 27, 10 + bobY + atkPush, 4, 3, '#ffe545');
          px(ctx, 28, 10 + bobY + atkPush, 1, 3, pal.eye);
        }

        // Mõm & Hàm răng (há rộng vồ cắn khi attack)
        px(ctx, 19, 14 + bobY + atkPush, 10, 4, tealL);
        if (isAtk) {
          px(ctx, 18, 17 + bobY + atkPush, 12, 6, mouthRed);
          px(ctx, 19, 17 + bobY + atkPush, 2, 2, claw);
          px(ctx, 23, 17 + bobY + atkPush, 2, 2, claw);
          px(ctx, 27, 17 + bobY + atkPush, 2, 2, claw);
          px(ctx, 20, 22 + bobY + atkPush, 8, 2, belly);
        } else {
          px(ctx, 20, 18 + bobY + atkPush, 8, 2, tealD);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -3 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -2 : isWalkB ? 2 : (isBlink ? 1 : 0);

        // Hai chân sau
        px(ctx, 14, 29 + bobY + legL, 6, 11, tealD);
        px(ctx, 13, 39 + bobY + legL, 8, 3, teal);
        px(ctx, 28, 29 + bobY + legR, 6, 11, tealD);
        px(ctx, 27, 39 + bobY + legR, 8, 3, teal);

        // Cánh lông vũ hai bên hông (bung rộng khi attack)
        const wSpan = isAtk ? 11 : 6;
        px(ctx, 15 - wSpan, 20 + bobY, wSpan, 10, tealD);
        px(ctx, 15 - wSpan, 26 + bobY, wSpan, 4, coral);
        px(ctx, 33, 20 + bobY, wSpan, 10, tealD);
        px(ctx, 33, 26 + bobY, wSpan, 4, coral);

        // Thân sau phủ lông nhiều tầng
        px(ctx, 15, 18 + bobY, 18, 15, teal);
        px(ctx, 17, 17 + bobY, 14, 4, tealL);
        px(ctx, 20, 19 + bobY, 8, 11, tealDeep);

        // Đầu & mào lông vương miện phía sau
        px(ctx, 18, 7 + bobY, 12, 11, teal);
        px(ctx, 17, 6 + bobY, 14, isMale ? 8 : 6, coral);
        px(ctx, 19, 5 + bobY, 10, 3, coralL);
        if (isMale) px(ctx, 21, 4 + bobY, 6, 2, goldTip);

        // Đuôi + QUẠT LÔNG ĐUÔI HÌNH THOI bản rộng phía dưới
        px(ctx, 21 + tailWag * 0.5, 30 + bobY, 6, 6, teal);
        px(ctx, 16 + tailWag, 35 + bobY, 16, 9, coral);
        px(ctx, 18 + tailWag, 36 + bobY, 12, 6, coralL);
        px(ctx, 21 + tailWag, 37 + bobY, 6, 5, tealL);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 5 : isWalkB ? -4 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 4 : 0;
      const atkY = isAtk ? 1 : 0;
      const tailLift = isAtk ? -3 : (isBlink ? -1 : (isWalkA ? 1 : isWalkB ? -1 : 0));

      // Chân sau (bên xa)
      px(ctx, 18 - stride * 0.6, 27 + bobY, 5, 7, tealDeep);
      px(ctx, 17 - stride, 33 + bobY, 4, 7, tealD);
      px(ctx, 16 - stride, 39 + bobY, 7, 2, tealD);
      px(ctx, 22 - stride, 37 + bobY, 3, 3, claw);

      // QUẠT LÔNG ĐUÔI HÌNH THOI BẢN RỘNG bên trái (đặc trưng Deinonychus)
      const fanW = isMale ? 11 : 9;
      px(ctx, 1, 19 + bobY + tailLift, fanW, 8, coral);
      px(ctx, 2, 20 + bobY + tailLift, fanW - 3, 5, coralL);
      px(ctx, 4, 21 + bobY + tailLift, fanW - 5, 3, tealL);
      if (isMale) px(ctx, 1, 21 + bobY + tailLift, 2, 3, goldTip);
      px(ctx, 9, 21 + bobY + tailLift * 0.6, 8, 5, teal);
      px(ctx, 11, 21 + bobY + tailLift * 0.6, 5, 2, tealL);

      // Thân săn mồi gọn linh hoạt
      px(ctx, 14, 19 + bobY, 16, 11, teal);
      px(ctx, 16, 18 + bobY, 13, 3, tealL);
      px(ctx, 18, 27 + bobY, 11, 3, belly);

      // Chân trước (bên gần — đùi phủ lông + vuốt liềm trắng ngà bật mạnh)
      const kickY = isAtk ? -4 : 0;
      const kickX = isAtk ? 4 : 0;
      px(ctx, 18 + stride * 0.5, 25 + bobY, 7, 8, teal);
      px(ctx, 19 + stride * 0.5, 26 + bobY, 5, 3, tealL);
      px(ctx, 19 + stride + kickX * 0.5, 32 + bobY + kickY * 0.5, 4, 8, tealL);
      px(ctx, 19 + stride + kickX, 39 + bobY + kickY, 7, 2, teal);
      px(ctx, 25 + stride + kickX, 35 + bobY + kickY, 4, 5, claw);
      px(ctx, 27 + stride + kickX, 34 + bobY + kickY, 3, 2, '#ffffff');

      // ĐÔI CÁNH LÔNG VŨ TAY TRƯỚC (+15% điểm nhấn — vung bung rực rỡ khi attack!)
      if (isAtk) {
        // Cánh lông vũ bung cao vươn tới trước kèm vệt chém vuốt
        px(ctx, 23, 18 + bobY, 12, 9, teal);
        px(ctx, 24, 19 + bobY, 9, 3, tealL);
        px(ctx, 24, 24 + bobY, 11, 5, coral);
        px(ctx, 27, 27 + bobY, 6, 2, isMale ? goldTip : coralL);
        px(ctx, 34, 25 + bobY, 4, 4, claw);
        px(ctx, 37, 23 + bobY, 2, 7, '#ffffff'); // Vệt chém chảy máu
      } else {
        // Cánh lông vũ xếp gọn ôm sườn với chóp đỏ san hô sắc nét
        const wingSwing = isWalkA ? -2 : isWalkB ? 1 : 0;
        px(ctx, 21 + wingSwing, 22 + bobY, 10, 7, tealD);
        px(ctx, 22 + wingSwing, 23 + bobY, 7, 3, tealL);
        px(ctx, 20 + wingSwing, 26 + bobY, 9, 4, coral);
        if (isMale) px(ctx, 21 + wingSwing, 28 + bobY, 5, 2, goldTip);
        px(ctx, 30 + wingSwing, 26 + bobY, 3, 3, claw);
      }

      // Cổ có bờm lông xù & Đầu sắc bén
      px(ctx, 26 + atkX * 0.4, 14 + bobY + atkY, 6, 9, teal);
      px(ctx, 24 + atkX * 0.4, 15 + bobY + atkY, 4, 6, coralD); // Bờm gáy xù
      px(ctx, 28 + atkX * 0.4, 16 + bobY + atkY, 4, 6, belly);
      px(ctx, 27 + atkX, 9 + bobY + atkY, 10, 8, teal);
      px(ctx, 29 + atkX, 8 + bobY + atkY, 7, 2, tealL);

      // MÀO LÔNG VƯƠNG MIỆN ĐỎ SAN HÔ VUỐT NGƯỢC (+15% điểm nhấn)
      const cLen = isMale ? 10 : 7;
      px(ctx, 31 - cLen + atkX, 4 + bobY + atkY, cLen, 6, coral);
      px(ctx, 32 - cLen + atkX, 4 + bobY + atkY, cLen - 2, 3, coralL);
      if (isMale) {
        px(ctx, 30 - cLen + atkX, 3 + bobY + atkY, 4, 2, goldTip);
      }

      // Mắt vàng đồng tử dọc
      if (isBlink) {
        px(ctx, 32 + atkX, 12 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 32 + atkX, 10 + bobY + atkY, 3, 3, '#ffe545');
        px(ctx, 33 + atkX, 10 + bobY + atkY, 1, 3, pal.eye);
      }

      // Mõm dài & Hàm răng sắc (há rộng vồ cắn khi attack)
      if (isAtk) {
        px(ctx, 36 + atkX, 9 + bobY + atkY, 9, 4, teal);
        px(ctx, 37 + atkX, 9 + bobY + atkY, 7, 2, tealL);
        px(ctx, 37 + atkX, 13 + bobY + atkY, 2, 2, claw);
        px(ctx, 41 + atkX, 13 + bobY + atkY, 2, 2, claw);
        px(ctx, 35 + atkX, 13 + bobY + atkY, 7, 3, mouthRed);
        px(ctx, 35 + atkX, 16 + bobY + atkY, 9, 2, belly);
        px(ctx, 39 + atkX, 15 + bobY + atkY, 2, 1, claw);
      } else {
        px(ctx, 36 + atkX, 11 + bobY + atkY, 9, 4, teal);
        px(ctx, 37 + atkX, 11 + bobY + atkY, 7, 2, tealL);
        px(ctx, 43 + atkX, 12 + bobY + atkY, 1, 1, tealDeep);
        px(ctx, 35 + atkX, 15 + bobY + atkY, 9, 2, belly);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[DEINONYCHUS_MODEL.id] = DEINONYCHUS_MODEL;
})();