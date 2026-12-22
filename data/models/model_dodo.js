/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #01 (Đợt 1)
 * Loài: Dodo (id: 'dodo') — Hệ Cạn | Tier 1 | Passive | Chim không bay
 * Đặt file tại: data/models/model_dodo.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: Thân tròn mập kiểu trái lê, mỏ móc khổng lồ (+15% tỷ lệ điểm nhấn),
 *   chùm lông đuôi xù màu kem, cánh cụt xếp tầng, chân 3 ngón chắc khỏe, viền đen 1px tách nền.
 * - Chi tiết giới tính: Con Đực (♂) có mào lông đỉnh đầu nổi bật; Con Cái (♀) đỉnh đầu mượt gọn.
 * - Đầy đủ touchRadius, headAnchor, saddleAnchor, mouthAnchor cho 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const DODO_MODEL = {
    id: 'dodo',
    name: 'Dodo',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 54,
    displayH: 54,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (rộng hơn thân thú ~25% để chạm chọn / ghim Ống nhòm dễ dàng)
    touchRadius: 34,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -26 },
      left:  { x: -11, y: -24 },
      right: { x: 11,  y: -24 }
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
     * Vẽ 1 frame vào cell 48x48 (outline 1px sẽ được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const feather = pal.base;       // Lông xám xanh đặc trưng (#8f9ea8 hoặc màu đột biến/nguyên tố)
      const featherD = pal.dark;      // Bóng lông đậm
      const featherDeep = pal.deep;   // Nếp gấp tối
      const featherL = pal.light;     // Highlight lưng/đầu
      const belly = pal.belly;        // Bụng & chùm đuôi kem sáng
      const beak = pal.accent;        // Mỏ vàng nghệ (#ffe169)
      const beakD = pal.accentDark;   // Cạnh dưới mỏ / gốc mỏ
      const beakTip = '#4a3a28';      // Đầu mỏ móc tối màu tạo độ sắc nét
      const foot = '#e09b3d';         // Chân vàng cam
      const footD = '#a86b22';
      const isMale = pal.gender === 'male';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Ngã nghiêng hẳn sang 1 bên, mắt nhắm chữ U/>, chân duỗi ngang, cánh xòe mềm
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Chân duỗi ngang phía dưới
        px(ctx, 18, 36, 7, 3, footD);
        px(ctx, 23, 38, 4, 2, foot);
        px(ctx, 12, 35, 7, 3, foot);
        px(ctx, 11, 37, 3, 2, footD);

        // Chùm lông đuôi xù bên trái
        px(ctx, 5, 24, 6, 7, belly);
        px(ctx, 4, 26, 4, 4, '#ffffff');
        px(ctx, 7, 29, 4, 3, featherL);

        // Thân tròn nằm nghiêng bẹt sát đất
        px(ctx, 10, 23, 19, 13, feather);
        px(ctx, 12, 22, 15, 4, featherL);
        px(ctx, 12, 32, 16, 4, featherD);
        px(ctx, 14, 30, 11, 4, belly);

        // Cánh cụt buông thõng trên hông
        px(ctx, 15, 26, 9, 5, featherD);
        px(ctx, 16, 27, 7, 2, featherDeep);

        // Cổ & đầu gục xuống đất bên phải
        px(ctx, 27, 25, 10, 9, feather);
        px(ctx, 29, 24, 7, 3, featherL);
        if (isMale) {
          px(ctx, 30, 22, 4, 2, beak); // Mào nhỏ con đực
        }

        // Mỏ móc to nằm ngang sát mặt đất
        px(ctx, 36, 28, 8, 5, beak);
        px(ctx, 36, 31, 7, 2, beakD);
        px(ctx, 42, 31, 3, 3, beakTip);

        // Mắt nhắm hình chữ U / > rõ nét trên màn hình nhỏ
        px(ctx, 31, 28, 1, 2, '#12141c');
        px(ctx, 32, 29, 2, 1, '#12141c');
        px(ctx, 34, 28, 1, 2, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const atkPush = isAtk ? 3 : 0;

        // Hai chân 3 ngón chắc khỏe
        px(ctx, 17, 36 + legL, 4, 6, footD);
        px(ctx, 15, 40 + legL, 7, 3, foot);
        px(ctx, 27, 36 + legR, 4, 6, footD);
        px(ctx, 26, 40 + legR, 7, 3, foot);

        // Thân tròn mập kiểu trái lê
        px(ctx, 12, 20 + bobY, 24, 17, feather);
        px(ctx, 14, 18 + bobY, 20, 4, featherL);
        px(ctx, 14, 34 + bobY, 20, 4, featherD);
        // Ngực sáng kem
        px(ctx, 16, 25 + bobY, 16, 10, belly);
        px(ctx, 18, 23 + bobY, 12, 3, '#ffffff');

        // Đôi cánh cụt hai bên (xòe nhẹ khi attack)
        const wingOut = isAtk ? 3 : 0;
        px(ctx, 9 - wingOut, 23 + bobY, 4 + wingOut, 9, featherD);
        px(ctx, 10 - wingOut, 24 + bobY, 2, 6, featherL);
        px(ctx, 35, 23 + bobY, 4 + wingOut, 9, featherD);
        px(ctx, 36 + wingOut, 24 + bobY, 2, 6, featherL);

        // Đầu & cổ tròn rõ khối
        px(ctx, 16, 9 + bobY + atkPush, 16, 12, feather);
        px(ctx, 18, 8 + bobY + atkPush, 12, 3, featherL);
        if (isMale) {
          px(ctx, 21, 5 + bobY + atkPush, 6, 3, beak);
          px(ctx, 22, 6 + bobY + atkPush, 4, 2, pal.accentLight);
        }

        // Mắt hai bên to dễ đọc trên mobile
        if (isBlink) {
          px(ctx, 18, 14 + bobY + atkPush, 3, 1, pal.eye);
          px(ctx, 27, 14 + bobY + atkPush, 3, 1, pal.eye);
        } else {
          px(ctx, 18, 12 + bobY + atkPush, 3, 3, pal.eyeWhite);
          px(ctx, 19, 13 + bobY + atkPush, 2, 2, pal.eye);
          px(ctx, 27, 12 + bobY + atkPush, 3, 3, pal.eyeWhite);
          px(ctx, 27, 13 + bobY + atkPush, 2, 2, pal.eye);
        }

        // Mỏ móc khổng lồ chính diện (mở há rộng khi attack)
        px(ctx, 20, 15 + bobY + atkPush, 8, isAtk ? 9 : 7, beak);
        px(ctx, 21, 15 + bobY + atkPush, 6, 2, pal.accentLight);
        px(ctx, 21, 20 + bobY + atkPush, 6, 2, beakD);
        if (isAtk) {
          px(ctx, 21, 19 + bobY + atkPush, 6, 3, '#c94343'); // Miệng há đỏ khi mổ
        }
        px(ctx, 22, (isAtk ? 23 : 21) + bobY + atkPush, 4, 3, beakTip);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isBlink ? 1 : (isWalkA ? -1 : isWalkB ? 1 : 0);

        // Hai chân
        px(ctx, 17, 36 + legL, 4, 6, footD);
        px(ctx, 16, 40 + legL, 6, 2, foot);
        px(ctx, 27, 36 + legR, 4, 6, footD);
        px(ctx, 26, 40 + legR, 6, 2, foot);

        // Thân sau tròn mập
        px(ctx, 12, 19 + bobY, 24, 18, feather);
        px(ctx, 14, 18 + bobY, 20, 5, featherL);
        px(ctx, 14, 32 + bobY, 20, 5, featherD);

        // Hai cánh ốp lưng
        const wingOut = isAtk ? 3 : 0;
        px(ctx, 9 - wingOut, 22 + bobY, 4 + wingOut, 10, featherD);
        px(ctx, 35, 22 + bobY, 4 + wingOut, 10, featherD);

        // Đầu sau
        px(ctx, 17, 8 + bobY, 14, 11, feather);
        px(ctx, 19, 7 + bobY, 10, 3, featherL);
        if (isMale) {
          px(ctx, 21, 5 + bobY, 6, 3, beak);
        }

        // Chùm lông đuôi xù màu kem nổi bật (phe phẩy nhẹ)
        px(ctx, 19 + tailWag, 27 + bobY, 10, 8, belly);
        px(ctx, 21 + tailWag, 25 + bobY, 6, 4, '#ffffff');
        px(ctx, 20 + tailWag, 33 + bobY, 8, 3, featherL);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 3 : isWalkB ? -3 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 4 : 0;
      const atkY = isAtk ? 2 : 0;
      const tailLift = isBlink ? 1 : (isAtk ? -2 : 0);

      // Chân sau (tối hơn để tạo chiều sâu 2.5D)
      px(ctx, 19 - stride, 34, 4, 7, footD);
      px(ctx, 18 - stride, 40, 7, 2, footD);

      // Chùm lông đuôi xù đặc trưng của Dodo
      px(ctx, 5, 20 + bobY + tailLift, 8, 9, belly);
      px(ctx, 4, 21 + bobY + tailLift, 5, 5, '#ffffff');
      px(ctx, 7, 27 + bobY + tailLift, 5, 3, featherL);

      // Thân tròn mập kiểu trái lê
      px(ctx, 11, 19 + bobY, 20, 16, feather);
      px(ctx, 13, 17 + bobY, 16, 4, featherL);
      px(ctx, 13, 32 + bobY, 16, 4, featherD);
      // Bụng sáng màu
      px(ctx, 19, 27 + bobY, 11, 7, belly);

      // Chân trước (sáng hơn)
      px(ctx, 22 + stride, 34, 4, 7, foot);
      px(ctx, 22 + stride, 40, 8, 2, foot);
      px(ctx, 21 + stride, 40, 2, 2, footD);

      // Cánh cụt xếp lớp bên hông (bật cao khi attack)
      const wingY = isAtk ? -3 : 0;
      px(ctx, 14, 23 + bobY + wingY, 11, 7, featherD);
      px(ctx, 15, 24 + bobY + wingY, 8, 3, featherL);
      px(ctx, 16, 28 + bobY + wingY, 8, 2, featherDeep);

      // Cổ cong & Đầu (+15% điểm nhấn)
      px(ctx, 24 + atkX * 0.5, 13 + bobY + atkY, 9, 10, feather);
      px(ctx, 25 + atkX, 8 + bobY + atkY, 11, 10, feather);
      px(ctx, 27 + atkX, 7 + bobY + atkY, 8, 3, featherL);

      // Mào lông đỉnh đầu cho con Đực (♂)
      if (isMale) {
        px(ctx, 27 + atkX, 5 + bobY + atkY, 5, 2, beak);
        px(ctx, 29 + atkX, 4 + bobY + atkY, 3, 2, pal.accentLight);
      }

      // Mắt tròn sáng rõ
      if (isBlink) {
        px(ctx, 30 + atkX, 12 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 30 + atkX, 10 + bobY + atkY, 3, 3, pal.eyeWhite);
        px(ctx, 31 + atkX, 11 + bobY + atkY, 2, 2, pal.eye);
      }

      // Mỏ móc khổng lồ (+15% kích thước — silhouette nhận diện ngay ở 6 inch)
      if (isAtk) {
        // Mỏ trên giương lên + mỏ dưới há ra khi mổ
        px(ctx, 34 + atkX, 9 + bobY + atkY, 9, 4, beak);
        px(ctx, 35 + atkX, 9 + bobY + atkY, 6, 2, pal.accentLight);
        px(ctx, 41 + atkX, 11 + bobY + atkY, 3, 3, beakTip);
        px(ctx, 34 + atkX, 13 + bobY + atkY, 6, 2, '#c94343'); // Họng đỏ
        px(ctx, 34 + atkX, 15 + bobY + atkY, 8, 3, beakD);
      } else {
        // Mỏ móc đóng chuẩn Dodo
        px(ctx, 34 + atkX, 11 + bobY + atkY, 9, 5, beak);
        px(ctx, 35 + atkX, 11 + bobY + atkY, 7, 2, pal.accentLight);
        px(ctx, 34 + atkX, 15 + bobY + atkY, 7, 2, beakD);
        // Đầu móc cong đặc trưng
        px(ctx, 41 + atkX, 13 + bobY + atkY, 3, 4, beakTip);
        px(ctx, 40 + atkX, 16 + bobY + atkY, 2, 2, beakTip);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[DODO_MODEL.id] = DODO_MODEL;
})();