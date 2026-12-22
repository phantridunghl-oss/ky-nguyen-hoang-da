/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #07 (Mở màn Đợt 2)
 * Loài: Velociraptor (id: 'raptor') — Hệ Cạn | Tier 1+ | Săn mồi tốc độ cao (spd 158, canRoar)
 * Đặt file tại: data/models/model_raptor.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: Dáng sát thủ chúi ngang kiểu tên lửa, **vuốt liềm cong khổng lồ (+15% điểm nhấn)**
 *   giương sáng ở bàn chân sau, chùm lông vũ gáy vuốt ngược + quạt lông đuôi màu vàng kem (#ffe18a),
 *   lưng đỏ gạch (#c45a3d) có sọc hổ đậm sắc sảo, viền đen 1px tách nền trên màn hình 6 inch.
 * - Chi tiết giới tính: Con Đực (♂) chùm lông gáy & quạt đuôi dài rực rõ hơn; Con Cái (♀) lông gáy gọn thanh mảnh.
 * - Đầy đủ touchRadius (36px), headAnchor, saddleAnchor, mouthAnchor cho 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const RAPTOR_MODEL = {
    id: 'raptor',
    name: 'Velociraptor',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 58,
    displayH: 58,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (rộng hơn thân ~25% để chạm trúng dễ dù Raptor lao nhanh spd 158)
    touchRadius: 36,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -29 },
      up:    { x: 0,   y: -29 },
      left:  { x: -14, y: -27 },
      right: { x: 14,  y: -27 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -17 },
      up:    { x: 0,  y: -18 },
      left:  { x: 0,  y: -17 },
      right: { x: 0,  y: -17 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -20 },
      up:    { x: 0,   y: -26 },
      left:  { x: -22, y: -22 },
      right: { x: 22,  y: -22 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const skin = pal.base;          // Đỏ đất / gạch nung (#c45a3d hoặc màu đột biến/nguyên tố)
      const skinD = pal.dark;         // Bóng cơ đậm
      const skinDeep = pal.deep;      // Sọc vằn hổ sẫm trên lưng
      const skinL = pal.light;        // Highlight sống lưng
      const belly = pal.belly;        // Bụng & ức sáng
      const plume = pal.accent;       // Lông vũ gáy & quạt đuôi vàng kem (#ffe18a)
      const plumeD = pal.accentDark;  // Bóng gốc lông vũ
      const plumeL = pal.accentLight; // Đỉnh lông sáng nổi bật
      const claw = '#f5f0dc';         // Vuốt liềm cong & nanh sắc trắng ngà
      const mouthRed = '#c93440';     // Họng đỏ khi vồ cắn
      const isMale = pal.gender === 'male';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Nằm bẹt nghiêng hẳn sang bên, quạt lông đuôi xẹp sát đất, vuốt liềm duỗi ngang, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi dài & quạt lông đuôi nằm bẹt bên trái
        px(ctx, 2, 28, 7, 5, plume);
        px(ctx, 3, 29, 4, 2, plumeL);
        px(ctx, 7, 29, 8, 4, skinD);
        px(ctx, 9, 28, 6, 2, skin);

        // Chân sau cơ bắp duỗi ngang kèm vuốt liềm trắng ngà
        px(ctx, 14, 34, 9, 4, skinD);
        px(ctx, 21, 36, 4, 2, claw);
        px(ctx, 24, 34, 2, 3, claw); // Vuốt liềm cong
        px(ctx, 12, 32, 6, 4, skinDeep);

        // Thân săn mồi nằm nghiêng có vằn hổ
        px(ctx, 12, 24, 17, 11, skin);
        px(ctx, 14, 23, 13, 3, skinL);
        px(ctx, 15, 24, 2, 5, skinDeep);
        px(ctx, 20, 24, 2, 5, skinDeep);
        px(ctx, 25, 24, 2, 4, skinDeep);
        px(ctx, 15, 31, 13, 4, belly);

        // Tay vuốt trước buông lơi
        px(ctx, 25, 33, 5, 2, skinD);
        px(ctx, 29, 34, 3, 2, claw);

        // Cổ & Đầu gục xuống đất bên phải + chùm lông gáy
        px(ctx, 27, 25, 6, 6, skin);
        px(ctx, 31, 25, 13, 8, skin);
        px(ctx, 33, 31, 10, 2, belly);
        px(ctx, 28, 22, isMale ? 7 : 5, 3, plume);
        px(ctx, 29, 22, 4, 2, plumeL);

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

        // Quạt lông đuôi vẫy cao phía sau lưng
        const tailSway = isWalkA ? -2 : isWalkB ? 2 : (isBlink ? 1 : 0);
        px(ctx, 21 + tailSway, 12 + bobY, 6, 7, plume);
        px(ctx, 22 + tailSway, 11 + bobY, 4, 3, plumeL);

        // Hai chân sau cơ bắp + VUỐT LIỀM CONG (+15% điểm nhấn bên mép trong!)
        px(ctx, 14, 29 + bobY + legL, 6, 11, skinD);
        px(ctx, 13, 39 + bobY + legL, 8, 3, skin);
        px(ctx, 13, 41 + bobY + legL, 2, 2, claw);
        // Vuốt liềm lớn giương lên ở ngón trong
        px(ctx, 19, 36 + bobY + legL, 3, 5, claw);
        px(ctx, 20, 35 + bobY + legL, 2, 2, '#ffffff');

        px(ctx, 28, 29 + bobY + legR, 6, 11, skinD);
        px(ctx, 27, 39 + bobY + legR, 8, 3, skin);
        px(ctx, 33, 41 + bobY + legR, 2, 2, claw);
        // Vuốt liềm lớn bên phải
        px(ctx, 26, 36 + bobY + legR, 3, 5, claw);
        px(ctx, 26, 35 + bobY + legR, 2, 2, '#ffffff');

        // Thân săn mồi lực lưỡng
        px(ctx, 15, 19 + bobY, 18, 14, skin);
        px(ctx, 17, 18 + bobY, 14, 3, skinL);
        px(ctx, 18, 23 + bobY, 12, 9, belly);

        // Hai tay vuốt dài vươn chém khi attack
        const armOut = isAtk ? 4 : 0;
        px(ctx, 10 - armOut, 23 + bobY, 5, 6, skinD);
        px(ctx, 9 - armOut, 28 + bobY, 4, 4, claw);
        px(ctx, 33 + armOut, 23 + bobY, 5, 6, skinD);
        px(ctx, 35 + armOut, 28 + bobY, 4, 4, claw);

        // Cổ & Đầu góc cạnh dữ tợn
        px(ctx, 19, 13 + bobY + atkPush, 10, 8, skin);
        px(ctx, 21, 15 + bobY + atkPush, 6, 6, belly);
        px(ctx, 16, 7 + bobY + atkPush, 16, 10, skin);
        px(ctx, 18, 6 + bobY + atkPush, 12, 3, skinL);

        // Chùm lông vũ gáy vươn đỉnh đầu
        const plumeH = isMale ? 5 : 3;
        px(ctx, 19, 7 - plumeH + bobY + atkPush, 10, plumeH, plume);
        px(ctx, 21, 6 - plumeH + bobY + atkPush, 6, 2, plumeL);
        if (isMale) {
          px(ctx, 17, 5 + bobY + atkPush, 3, 3, plumeD);
          px(ctx, 28, 5 + bobY + atkPush, 3, 3, plumeD);
        }

        // Mắt săn mồi sắc lẹm với gờ mày nhíu
        if (isBlink) {
          px(ctx, 17, 11 + bobY + atkPush, 4, 1, pal.eye);
          px(ctx, 27, 11 + bobY + atkPush, 4, 1, pal.eye);
        } else {
          px(ctx, 17, 10 + bobY + atkPush, 4, 3, '#ffe545');
          px(ctx, 19, 10 + bobY + atkPush, 1, 3, pal.eye);
          px(ctx, 27, 10 + bobY + atkPush, 4, 3, '#ffe545');
          px(ctx, 28, 10 + bobY + atkPush, 1, 3, pal.eye);
        }

        // Mõm nhọn & Hàm răng sắc (há rộng gầm cắn khi attack)
        px(ctx, 19, 14 + bobY + atkPush, 10, 4, skinL);
        if (isAtk) {
          px(ctx, 18, 17 + bobY + atkPush, 12, 6, mouthRed);
          px(ctx, 19, 17 + bobY + atkPush, 2, 2, claw);
          px(ctx, 23, 17 + bobY + atkPush, 2, 2, claw);
          px(ctx, 27, 17 + bobY + atkPush, 2, 2, claw);
          px(ctx, 20, 22 + bobY + atkPush, 8, 2, belly);
        } else {
          px(ctx, 20, 18 + bobY + atkPush, 8, 2, skinD);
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
        px(ctx, 14, 29 + bobY + legL, 6, 11, skinD);
        px(ctx, 13, 39 + bobY + legL, 8, 3, skin);
        px(ctx, 28, 29 + bobY + legR, 6, 11, skinD);
        px(ctx, 27, 39 + bobY + legR, 8, 3, skin);

        // Thân sau có vằn hổ đậm sắc nét
        px(ctx, 15, 18 + bobY, 18, 15, skin);
        px(ctx, 17, 17 + bobY, 14, 4, skinL);
        px(ctx, 16, 20 + bobY, 16, 2, skinDeep);
        px(ctx, 16, 25 + bobY, 16, 2, skinDeep);
        px(ctx, 17, 29 + bobY, 14, 2, skinDeep);

        // Đầu & chùm lông gáy vuốt ngược
        px(ctx, 18, 7 + bobY, 12, 11, skin);
        px(ctx, 20, 6 + bobY, 8, 3, skinL);
        px(ctx, 19, 6 + bobY, 10, isMale ? 7 : 5, plume);
        px(ctx, 21, 5 + bobY, 6, 3, plumeL);

        // Đuôi cứng + QUẠT LÔNG ĐUÔI vàng kem phía dưới
        px(ctx, 21 + tailWag * 0.5, 30 + bobY, 6, 6, skin);
        px(ctx, 22 + tailWag, 35 + bobY, 4, 4, skinD);
        px(ctx, 18 + tailWag, 37 + bobY, 12, 7, plume);
        px(ctx, 20 + tailWag, 39 + bobY, 8, 4, plumeL);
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

      // Chân sau (bên xa — màu đậm)
      px(ctx, 18 - stride * 0.6, 27 + bobY, 5, 7, skinDeep);
      px(ctx, 17 - stride, 33 + bobY, 4, 7, skinD);
      px(ctx, 16 - stride, 39 + bobY, 7, 2, skinD);
      px(ctx, 22 - stride, 37 + bobY, 3, 3, claw); // Vuốt liềm chân xa

      // Đuôi cân bằng cứng + QUẠT LÔNG ĐUÔI rực rỡ bên trái
      const fanW = isMale ? 9 : 7;
      px(ctx, 1, 20 + bobY + tailLift, fanW, 6, plume);
      px(ctx, 2, 21 + bobY + tailLift, fanW - 3, 3, plumeL);
      px(ctx, 1, 24 + bobY + tailLift, fanW - 2, 2, plumeD);
      px(ctx, 8, 21 + bobY + tailLift * 0.6, 9, 5, skin);
      px(ctx, 10, 21 + bobY + tailLift * 0.6, 2, 4, skinDeep);
      px(ctx, 14, 21 + bobY + tailLift * 0.4, 2, 4, skinDeep);

      // Thân sát thủ chúi ngang kiểu tên lửa + vằn hổ đậm
      px(ctx, 14, 19 + bobY, 16, 11, skin);
      px(ctx, 16, 18 + bobY, 13, 3, skinL);
      px(ctx, 17, 19 + bobY, 2, 6, skinDeep);
      px(ctx, 21, 19 + bobY, 2, 6, skinDeep);
      px(ctx, 25, 19 + bobY, 2, 5, skinDeep);
      px(ctx, 18, 27 + bobY, 11, 3, belly);

      // Chân trước (bên gần — đùi cơ bắp + VUỐT LIỀM CONG KHỔNG LỒ +15%!)
      const kickY = isAtk ? -4 : 0;
      const kickX = isAtk ? 4 : 0;
      px(ctx, 18 + stride * 0.5, 25 + bobY, 7, 8, skin);
      px(ctx, 19 + stride + kickX * 0.5, 32 + bobY + kickY * 0.5, 4, 8, skinL);
      px(ctx, 19 + stride + kickX, 39 + bobY + kickY, 7, 2, skin);
      // Vuốt liềm cong sáng sắc vươn cao lên trên bàn chân
      px(ctx, 25 + stride + kickX, 35 + bobY + kickY, 4, 5, claw);
      px(ctx, 27 + stride + kickX, 34 + bobY + kickY, 3, 2, '#ffffff');

      // Tay vuốt săn mồi 3 ngón dài (vung chém khi attack)
      const slashX = isAtk ? 5 : 0;
      px(ctx, 27 + slashX * 0.5, 24 + bobY, 5, 3, skinD);
      px(ctx, 30 + slashX, 25 + bobY, 4, 3, skin);
      px(ctx, 33 + slashX, 26 + bobY, 4, 4, claw);
      if (isAtk) {
        px(ctx, 36 + slashX, 24 + bobY, 2, 6, '#ffffff'); // Vệt chém vuốt
      }

      // Cổ chữ S cơ bắp & Đầu sát thủ góc cạnh
      px(ctx, 26 + atkX * 0.4, 14 + bobY + atkY, 6, 9, skin);
      px(ctx, 28 + atkX * 0.4, 16 + bobY + atkY, 4, 6, belly);
      px(ctx, 27 + atkX, 9 + bobY + atkY, 10, 8, skin);
      px(ctx, 29 + atkX, 8 + bobY + atkY, 7, 2, skinL);

      // Chùm lông vũ gáy vuốt ngược mạnh mẽ (con Đực dài rực hơn)
      const pLen = isMale ? 8 : 5;
      px(ctx, 29 - pLen + atkX, 6 + bobY + atkY, pLen, 4, plume);
      px(ctx, 30 - pLen + atkX, 6 + bobY + atkY, pLen - 2, 2, plumeL);
      px(ctx, 28 - pLen + atkX, 9 + bobY + atkY, pLen - 1, 1, plumeD);

      // Mắt vàng đồng tử dọc dữ tợn
      if (isBlink) {
        px(ctx, 32 + atkX, 12 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 32 + atkX, 10 + bobY + atkY, 3, 3, '#ffe545');
        px(ctx, 33 + atkX, 10 + bobY + atkY, 1, 3, pal.eye);
      }

      // Mõm dài & Hàm răng sắc bén (há rộng vồ cắn khi attack)
      if (isAtk) {
        px(ctx, 36 + atkX, 9 + bobY + atkY, 9, 4, skin);
        px(ctx, 37 + atkX, 9 + bobY + atkY, 7, 2, skinL);
        px(ctx, 37 + atkX, 13 + bobY + atkY, 2, 2, claw);
        px(ctx, 41 + atkX, 13 + bobY + atkY, 2, 2, claw);
        px(ctx, 35 + atkX, 13 + bobY + atkY, 7, 3, mouthRed);
        px(ctx, 35 + atkX, 16 + bobY + atkY, 9, 2, belly);
        px(ctx, 39 + atkX, 15 + bobY + atkY, 2, 1, claw);
      } else {
        px(ctx, 36 + atkX, 11 + bobY + atkY, 9, 4, skin);
        px(ctx, 37 + atkX, 11 + bobY + atkY, 7, 2, skinL);
        px(ctx, 43 + atkX, 12 + bobY + atkY, 1, 1, skinDeep);
        px(ctx, 35 + atkX, 15 + bobY + atkY, 9, 2, belly);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[RAPTOR_MODEL.id] = RAPTOR_MODEL;
})();