/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #03 (Đợt 1)
 * Loài: Dilophosaurus (id: 'dilo') — Hệ Cạn | Tier 1 | Carnivore | Phun độc tầm xa
 * Đặt file tại: data/models/model_dilo.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: Đôi mào bán nguyệt màu cam rực trên đỉnh đầu (+15% điểm nhấn),
 *   diềm cổ xếp gọn khi đi/đứng và XÒE RỘNG RỰC RỠ kèm giọt độc xanh dạ quang (#8aff42) trong miệng
 *   khi tấn công phun độc (attack), thân xanh ngọc có vằn rừng đậm, viền đen 1px sắc nét tách nền.
 * - Chi tiết giới tính: Con Đực (♂) đôi mào đầu cao bản to + viền diềm cổ có đốm sáng; Con Cái (♀) mào gọn thanh hơn.
 * - Đầy đủ touchRadius, headAnchor, saddleAnchor, mouthAnchor (khớp điểm phun độc) cho 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const DILO_MODEL = {
    id: 'dilo',
    name: 'Dilophosaurus',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 56,
    displayH: 56,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (rộng hơn thân ~25% để dễ bấm trúng và ghim Ống nhòm)
    touchRadius: 34,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -28 },
      up:    { x: 0,   y: -28 },
      left:  { x: -13, y: -26 },
      right: { x: 13,  y: -26 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -15 },
      up:    { x: 0,  y: -16 },
      left:  { x: -1, y: -15 },
      right: { x: 1,  y: -15 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -19 },
      up:    { x: 0,   y: -25 },
      left:  { x: -20, y: -22 },
      right: { x: 20,  y: -22 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const skin = pal.base;          // Xanh ngọc rừng (#429e6d hoặc màu đột biến/nguyên tố)
      const skinD = pal.dark;         // Bóng vảy đậm
      const skinDeep = pal.deep;      // Vằn lưng & nếp gấp tối
      const skinL = pal.light;        // Highlight sống lưng
      const belly = pal.belly;        // Bụng & cằm sáng
      const frill = pal.accent;       // Cam rực cho đôi mào & diềm cổ (#ff9436)
      const frillD = pal.accentDark;  // Cam đậm tạo nếp quạt diềm cổ
      const frillL = pal.accentLight; // Cam vàng highlight đỉnh mào
      const venom = '#8aff42';        // Độc tố xanh dạ quang khớp projColor
      const venomL = '#d4ffad';       // Tâm giọt độc sáng
      const claw = '#e8dfc5';         // Móng vuốt & răng trắng ngà
      const mouthDark = '#3a1d2e';    // Khoang miệng sẫm làm nổi giọt độc
      const isMale = pal.gender === 'male';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Nằm nghiêng hẳn sang bên, đôi mào gục xuống đất, diềm cổ xẹp mềm, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi dài nằm bẹt bên trái
        px(ctx, 3, 30, 11, 4, skinD);
        px(ctx, 5, 29, 8, 2, skin);
        px(ctx, 7, 29, 2, 3, skinDeep);

        // Chân sau duỗi ngang sát đất
        px(ctx, 15, 35, 9, 4, skinD);
        px(ctx, 22, 37, 4, 2, claw);
        px(ctx, 12, 33, 6, 4, skinDeep);

        // Thân nằm nghiêng
        px(ctx, 12, 24, 17, 11, skin);
        px(ctx, 14, 23, 13, 3, skinL);
        px(ctx, 16, 24, 2, 5, skinDeep);
        px(ctx, 21, 24, 2, 5, skinDeep);
        px(ctx, 15, 31, 13, 4, belly);

        // Diềm cổ xẹp gọn trên cổ
        px(ctx, 26, 24, 5, 6, frillD);
        px(ctx, 27, 25, 3, 4, frill);

        // Tay trước buông lơi
        px(ctx, 25, 33, 4, 2, skinD);
        px(ctx, 28, 34, 2, 1, claw);

        // Đầu & đôi mào bán nguyệt gục xuống đất bên phải
        px(ctx, 30, 25, 13, 8, skin);
        px(ctx, 32, 31, 10, 2, belly);
        // Đôi mào cam nằm phía trên mõm
        px(ctx, 33, 21, 8, 4, frill);
        px(ctx, 34, 21, 5, 2, frillL);
        if (isMale) {
          px(ctx, 35, 20, 5, 2, frillL);
        }

        // Mắt nhắm hình > rõ nét
        px(ctx, 33, 27, 2, 1, '#12141c');
        px(ctx, 35, 28, 1, 1, '#12141c');
        px(ctx, 33, 29, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -3 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const atkPush = isAtk ? 2 : 0;

        // Đuôi cong phía sau
        const tailSway = isWalkA ? -2 : isWalkB ? 2 : (isBlink ? 1 : 0);
        px(ctx, 21 + tailSway, 15 + bobY, 6, 8, skinD);

        // Hai chân sau vững + móng vuốt
        px(ctx, 15, 30 + bobY + legL, 5, 10, skinD);
        px(ctx, 14, 39 + bobY + legL, 7, 3, skin);
        px(ctx, 14, 41 + bobY + legL, 2, 2, claw);
        px(ctx, 19, 41 + bobY + legL, 2, 2, claw);

        px(ctx, 28, 30 + bobY + legR, 5, 10, skinD);
        px(ctx, 27, 39 + bobY + legR, 7, 3, skin);
        px(ctx, 27, 41 + bobY + legR, 2, 2, claw);
        px(ctx, 32, 41 + bobY + legR, 2, 2, claw);

        // Thân gọn săn mồi
        px(ctx, 15, 20 + bobY, 18, 13, skin);
        px(ctx, 17, 19 + bobY, 14, 3, skinL);
        px(ctx, 18, 24 + bobY, 12, 8, belly);

        // Hai tay trước (giơ rộng khi phun độc)
        const armOut = isAtk ? 3 : 0;
        px(ctx, 12 - armOut, 24 + bobY, 4, 5, skinD);
        px(ctx, 12 - armOut, 28 + bobY, 2, 2, claw);
        px(ctx, 32 + armOut, 24 + bobY, 4, 5, skinD);
        px(ctx, 34 + armOut, 28 + bobY, 2, 2, claw);

        // DIỀM CỔ ĐẶC TRƯNG: Xòe quạt rực rỡ 2 bên khi attack, xếp gọn khi đứng/đi
        if (isAtk) {
          // Cánh quạt diềm trái & phải xòe cực rộng (+15% silhouette)
          px(ctx, 5, 8 + bobY + atkPush, 12, 13, frill);
          px(ctx, 7, 9 + bobY + atkPush, 8, 10, frillD);
          px(ctx, 6, 11 + bobY + atkPush, 4, 2, frillL);
          px(ctx, 6, 16 + bobY + atkPush, 4, 2, frillL);

          px(ctx, 31, 8 + bobY + atkPush, 12, 13, frill);
          px(ctx, 33, 9 + bobY + atkPush, 8, 10, frillD);
          px(ctx, 38, 11 + bobY + atkPush, 4, 2, frillL);
          px(ctx, 38, 16 + bobY + atkPush, 4, 2, frillL);

          if (isMale) {
            // Đốm độc phát sáng trên rìa diềm cổ con Đực
            px(ctx, 7, 13 + bobY + atkPush, 2, 2, venom);
            px(ctx, 39, 13 + bobY + atkPush, 2, 2, venom);
          }
        } else {
          // Diềm cổ xếp gọn ôm 2 bên cổ
          px(ctx, 15, 13 + bobY, 4, 7, frillD);
          px(ctx, 16, 14 + bobY, 2, 5, frill);
          px(ctx, 29, 13 + bobY, 4, 7, frillD);
          px(ctx, 30, 14 + bobY, 2, 5, frill);
        }

        // Cổ & Đầu
        px(ctx, 19, 14 + bobY + atkPush, 10, 7, skin);
        px(ctx, 21, 16 + bobY + atkPush, 6, 5, belly);
        px(ctx, 17, 7 + bobY + atkPush, 14, 11, skin);
        px(ctx, 19, 6 + bobY + atkPush, 10, 3, skinL);

        // Đôi mào bán nguyệt trên đỉnh đầu (biểu tượng Dilophosaurus)
        const crestH = isMale ? 5 : 4;
        px(ctx, 18, 7 - crestH + bobY + atkPush, 4, crestH, frill);
        px(ctx, 19, 7 - crestH + bobY + atkPush, 2, 2, frillL);
        px(ctx, 26, 7 - crestH + bobY + atkPush, 4, crestH, frill);
        px(ctx, 27, 7 - crestH + bobY + atkPush, 2, 2, frillL);

        // Mắt bò sát sắc nét
        if (isBlink) {
          px(ctx, 18, 11 + bobY + atkPush, 3, 1, pal.eye);
          px(ctx, 27, 11 + bobY + atkPush, 3, 1, pal.eye);
        } else {
          px(ctx, 18, 10 + bobY + atkPush, 3, 3, '#ffe545');
          px(ctx, 19, 10 + bobY + atkPush, 1, 3, pal.eye);
          px(ctx, 27, 10 + bobY + atkPush, 3, 3, '#ffe545');
          px(ctx, 28, 10 + bobY + atkPush, 1, 3, pal.eye);
        }

        // Mõm & Phun độc (Attack)
        px(ctx, 20, 14 + bobY + atkPush, 8, 4, skinL);
        if (isAtk) {
          px(ctx, 19, 17 + bobY + atkPush, 10, 6, mouthDark);
          px(ctx, 20, 17 + bobY + atkPush, 2, 2, claw);
          px(ctx, 26, 17 + bobY + atkPush, 2, 2, claw);
          // Giọt độc xanh dạ quang tụ ở giữa họng chuẩn bị phun
          px(ctx, 22, 18 + bobY + atkPush, 4, 4, venom);
          px(ctx, 23, 19 + bobY + atkPush, 2, 2, venomL);
          px(ctx, 20, 22 + bobY + atkPush, 8, 2, belly);
        } else {
          px(ctx, 21, 18 + bobY + atkPush, 6, 2, skinD);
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
        px(ctx, 15, 30 + bobY + legL, 5, 10, skinD);
        px(ctx, 14, 39 + bobY + legL, 7, 3, skin);
        px(ctx, 28, 30 + bobY + legR, 5, 10, skinD);
        px(ctx, 27, 39 + bobY + legR, 7, 3, skin);

        // Thân sau có vằn rừng đậm & sống lưng cam
        px(ctx, 15, 18 + bobY, 18, 14, skin);
        px(ctx, 17, 17 + bobY, 14, 4, skinL);
        px(ctx, 17, 21 + bobY, 14, 2, skinDeep);
        px(ctx, 17, 26 + bobY, 14, 2, skinDeep);
        px(ctx, 22, 19 + bobY, 4, 11, frillD);

        // Diềm cổ phía sau (xòe rộng khi attack)
        if (isAtk) {
          px(ctx, 6, 8 + bobY, 11, 12, frillD);
          px(ctx, 8, 10 + bobY, 7, 8, frill);
          px(ctx, 31, 8 + bobY, 11, 12, frillD);
          px(ctx, 33, 10 + bobY, 7, 8, frill);
        } else {
          px(ctx, 15, 13 + bobY, 4, 6, frillD);
          px(ctx, 29, 13 + bobY, 4, 6, frillD);
        }

        // Đầu & đôi mào sau
        px(ctx, 18, 7 + bobY, 12, 11, skin);
        px(ctx, 20, 6 + bobY, 8, 3, skinL);
        const crestH = isMale ? 5 : 4;
        px(ctx, 19, 7 - crestH + bobY, 3, crestH, frill);
        px(ctx, 26, 7 - crestH + bobY, 3, crestH, frill);

        // Đuôi vằn vẫy phía dưới
        px(ctx, 20 + tailWag * 0.5, 29 + bobY, 8, 7, skin);
        px(ctx, 21 + tailWag, 35 + bobY, 6, 6, skinD);
        px(ctx, 21 + tailWag, 32 + bobY, 6, 2, skinDeep);
        px(ctx, 22 + tailWag, 38 + bobY, 4, 4, frillD);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 4 : isWalkB ? -4 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 3 : 0;
      const atkY = isAtk ? 1 : 0;
      const tailLift = isAtk ? -3 : (isBlink ? -1 : (isWalkA ? 1 : isWalkB ? -1 : 0));

      // Chân sau (bên xa)
      px(ctx, 18 - stride * 0.6, 28 + bobY, 5, 6, skinDeep);
      px(ctx, 17 - stride, 33 + bobY, 4, 7, skinD);
      px(ctx, 16 - stride, 39 + bobY, 6, 2, skinD);
      px(ctx, 21 - stride, 40 + bobY, 2, 1, claw);

      // Đuôi dài có vằn đậm giữ thăng bằng
      px(ctx, 2, 22 + bobY + tailLift, 7, 3, skinD);
      px(ctx, 7, 21 + bobY + tailLift * 0.6, 9, 5, skin);
      px(ctx, 5, 22 + bobY + tailLift, 2, 2, skinDeep);
      px(ctx, 10, 21 + bobY + tailLift * 0.6, 2, 4, skinDeep);
      px(ctx, 12, 21 + bobY + tailLift * 0.5, 3, 2, frillD);

      // Thân chắc khỏe hơn Compy + vằn rừng đậm
      px(ctx, 14, 19 + bobY, 15, 11, skin);
      px(ctx, 16, 18 + bobY, 12, 3, skinL);
      px(ctx, 17, 19 + bobY, 2, 6, skinDeep);
      px(ctx, 22, 19 + bobY, 2, 6, skinDeep);
      px(ctx, 18, 27 + bobY, 10, 3, belly);

      // Chân trước (bên gần)
      px(ctx, 19 + stride * 0.5, 25 + bobY, 6, 8, skin);
      px(ctx, 20 + stride, 32 + bobY, 4, 8, skinL);
      px(ctx, 20 + stride, 39 + bobY, 6, 2, skin);
      px(ctx, 25 + stride, 39 + bobY, 2, 2, claw);

      // Tay trước có vuốt
      const clawX = isAtk ? 3 : 0;
      px(ctx, 26 + clawX, 25 + bobY, 4, 3, skinD);
      px(ctx, 29 + clawX, 26 + bobY, 3, 2, skin);
      px(ctx, 31 + clawX, 27 + bobY, 2, 2, claw);

      // Cổ cong & Diềm cổ (XÒE QUẠT LỚN khi attack, xếp nếp sau gáy khi đi/đứng)
      px(ctx, 25 + atkX * 0.4, 14 + bobY + atkY, 6, 9, skin);
      px(ctx, 27 + atkX * 0.4, 16 + bobY + atkY, 4, 6, belly);
      if (isAtk) {
        // Quạt diềm cổ bung xòe phía sau gáy/má cực kỳ nổi bật trên điện thoại
        px(ctx, 20 + atkX, 7 + bobY + atkY, 10, 15, frill);
        px(ctx, 22 + atkX, 9 + bobY + atkY, 7, 11, frillD);
        px(ctx, 21 + atkX, 10 + bobY + atkY, 4, 2, frillL);
        px(ctx, 21 + atkX, 16 + bobY + atkY, 4, 2, frillL);
        if (isMale) {
          px(ctx, 22 + atkX, 13 + bobY + atkY, 2, 2, venom);
        }
      } else {
        // Diềm cổ xếp gọn sau gáy
        px(ctx, 23, 13 + bobY, 4, 7, frillD);
        px(ctx, 24, 14 + bobY, 2, 5, frill);
      }

      // Đầu & Đôi Mào Bán Nguyệt đặc trưng (+15% kích thước)
      px(ctx, 27 + atkX, 9 + bobY + atkY, 10, 8, skin);
      px(ctx, 29 + atkX, 8 + bobY + atkY, 7, 2, skinL);

      // Mào bán nguyệt lớn trên đỉnh mõm/đầu
      const cH = isMale ? 5 : 4;
      px(ctx, 30 + atkX, 9 - cH + bobY + atkY, 9, cH, frill);
      px(ctx, 32 + atkX, 9 - cH + bobY + atkY, 6, 2, frillL);
      px(ctx, 31 + atkX, 8 + bobY + atkY, 7, 1, frillD);

      // Mắt bò sát vàng rực
      if (isBlink) {
        px(ctx, 32 + atkX, 12 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 32 + atkX, 10 + bobY + atkY, 3, 3, '#ffe545');
        px(ctx, 33 + atkX, 10 + bobY + atkY, 1, 3, pal.eye);
      }

      // Mõm & Phun nọc độc xanh dạ quang khi attack
      if (isAtk) {
        // Hàm trên nhấc cao + nanh
        px(ctx, 36 + atkX, 9 + bobY + atkY, 8, 4, skin);
        px(ctx, 37 + atkX, 9 + bobY + atkY, 6, 2, skinL);
        px(ctx, 38 + atkX, 13 + bobY + atkY, 2, 2, claw);
        // Họng tối + tia/giọt độc xanh dạ quang (#8aff42)
        px(ctx, 35 + atkX, 13 + bobY + atkY, 6, 3, mouthDark);
        px(ctx, 40 + atkX, 13 + bobY + atkY, 4, 3, venom);
        px(ctx, 41 + atkX, 14 + bobY + atkY, 2, 1, venomL);
        // Hàm dưới mở rộng
        px(ctx, 35 + atkX, 16 + bobY + atkY, 8, 2, belly);
      } else {
        // Mõm khép sắc sảo
        px(ctx, 36 + atkX, 11 + bobY + atkY, 8, 4, skin);
        px(ctx, 37 + atkX, 11 + bobY + atkY, 6, 2, skinL);
        px(ctx, 42 + atkX, 12 + bobY + atkY, 1, 1, skinDeep);
        px(ctx, 35 + atkX, 15 + bobY + atkY, 8, 2, belly);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[DILO_MODEL.id] = DILO_MODEL;
})();