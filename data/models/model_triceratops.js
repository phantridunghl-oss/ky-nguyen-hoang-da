/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #13 (Mở màn Đợt 3)
 * Loài: Triceratops (id: 'triceratops') — Hệ Cạn | Tier 2+ (Cưỡi Tank & Farm Gỗ/Quả, Cleave Húc 3 Sừng)
 * Đặt file tại: data/models/model_triceratops.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: **Khiên cổ vương miện lớn viền gai xương (+15% điểm nhấn)**, **3 chiếc sừng ngà cong sắc
 *   (#f7e4b5)** gồm 2 sừng trán dài + 1 sừng mũi, mỏ vẹt ăn cỏ cứng cáp, thân 4 chân trụ nặng nề màu nâu cam
 *   (#c97e42) có vằn lưng sẫm, viền đen 1px sắc nét tách nền trên màn hình điện thoại 6 inch.
 * - Chi tiết giới tính: Con Đực (♂) khiên cổ cao rộng viền gai nhọn + cặp sừng trán dài vượt trội;
 *   Con Cái (♀) khiên cổ bo tròn gọn hơn với sừng chắc vừa.
 * - Tư thế attack: Hạ thấp khiên cổ, chĩa thẳng 3 sừng lao húc Cleave kèm vệt sáng đầu sừng.
 * - Đầy đủ touchRadius (44px), headAnchor, saddleAnchor (ngay sau khiên cổ chuẩn 4 hướng), mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const TRICERATOPS_MODEL = {
    id: 'triceratops',
    name: 'Triceratops',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 70,
    displayH: 70,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2+ thân lớn, bán kính chạm rộng ~25%)
    touchRadius: 44,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -35 },
      up:    { x: 0,   y: -35 },
      left:  { x: -19, y: -31 },
      right: { x: 19,  y: -31 }
    },
    // Điểm yên cưỡi ngay sau khiên cổ chuẩn 4 hướng xoay Joystick mượt
    saddleAnchor: {
      down:  { x: 0,  y: -24 },
      up:    { x: 0,  y: -24 },
      left:  { x: 3,  y: -24 },
      right: { x: -3, y: -24 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -20 },
      up:    { x: 0,   y: -28 },
      left:  { x: -27, y: -21 },
      right: { x: 27,  y: -21 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -19 },
      up:    { x: 0,   y: -29 },
      left:  { x: -28, y: -21 },
      right: { x: 28,  y: -21 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hide = pal.base;          // Nâu cam đất (#c97e42 hoặc màu đột biến/nguyên tố)
      const hideD = pal.dark;         // Bóng da đậm
      const hideDeep = pal.deep;      // Sọc lưng & bóng sâu
      const hideL = pal.light;        // Highlight sống lưng & đỉnh khiên
      const belly = pal.belly;        // Bụng sáng cát
      const horn = pal.accent;        // Sừng & gai viền khiên màu ngà (#f7e4b5)
      const hornD = pal.accentDark;   // Gốc sừng đậm
      const hornL = '#ffffff';        // Mũi sừng sắc bóng trắng
      const hoof = '#3a2c24';         // Móng trụ tối chắc
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ nghiêng hẳn sang bên, khiên cổ lớn áp sát đất, 3 sừng ngà chĩa ngang, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi dày nằm ngang bên trái
        px(ctx, 2, 29, 9, 5, hideD);
        px(ctx, 4, 28, 7, 3, hide);

        // 4 chân trụ nặng duỗi ngang sát đất
        px(ctx, 10, 35, 9, 5, hideD);
        px(ctx, 17, 37, 4, 3, hoof);
        px(ctx, 23, 35, 9, 5, hideD);
        px(ctx, 30, 37, 4, 3, hoof);

        // Thân thùng đồ sộ nằm nghiêng
        px(ctx, 8, 22, 22, 14, hide);
        px(ctx, 11, 20, 16, 4, hideL);
        px(ctx, 14, 22, 3, 6, hideDeep);
        px(ctx, 21, 22, 3, 6, hideDeep);
        px(ctx, 12, 32, 16, 4, belly);

        // Khiên cổ lớn đổ nghiêng bên phải
        px(ctx, 26, 17, 8, 17, hideD);
        px(ctx, 28, 19, 5, 13, hide);
        px(ctx, 25, 18, 2, 3, horn);
        px(ctx, 25, 24, 2, 3, horn);
        px(ctx, 25, 30, 2, 3, horn);

        // Đầu & mỏ vẹt gục xuống đất
        px(ctx, 32, 24, 10, 10, hide);
        px(ctx, 40, 28, 4, 5, hideD); // Mỏ vẹt
        // Sừng trán & sừng mũi chĩa ngang
        px(ctx, 36, 22, isMale ? 10 : 8, 3, horn);
        px(ctx, 41, 25, 4, 2, horn);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 34, 27, 2, 1, '#12141c');
        px(ctx, 36, 28, 1, 1, '#12141c');
        px(ctx, 34, 29, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const ramDrop = isAtk ? 4 : 0; // Hạ khiên & 3 sừng húc thẳng tới trước!

        // Hai chân sau mờ tối phía sau
        px(ctx, 11, 28 + bobY + legR * 0.5, 6, 12, hideDeep);
        px(ctx, 31, 28 + bobY + legL * 0.5, 6, 12, hideDeep);

        // Thân thùng rộng chắc khỏe
        px(ctx, 11, 18 + bobY, 26, 16, hide);
        px(ctx, 14, 17 + bobY, 20, 4, hideL);
        px(ctx, 16, 26 + bobY, 16, 8, belly);

        // Hai chân trước trụ cột dày khỏe
        px(ctx, 11, 28 + bobY + legL, 7, 13, hide);
        px(ctx, 11, 39 + bobY + legL, 7, 3, hoof);
        px(ctx, 30, 28 + bobY + legR, 7, 13, hide);
        px(ctx, 30, 39 + bobY + legR, 7, 3, hoof);

        // KHIÊN CỔ VƯƠNG MIỆN KHỔNG LỒ (+15% điểm nhấn — chắn trọn mặt trước!)
        const frillH = isMale ? 15 : 13;
        const frillW = isMale ? 30 : 26;
        const fx = Math.round((48 - frillW) / 2);
        const fy = 19 - frillH + bobY + ramDrop;
        px(ctx, fx, fy, frillW, frillH, hideD);
        px(ctx, fx + 2, fy + 2, frillW - 4, frillH - 3, hide);
        px(ctx, fx + 4, fy + 2, frillW - 8, 3, hideL);
        // Hoa văn giáp trên khiên
        px(ctx, fx + 4, fy + 5, 5, 4, hideDeep);
        px(ctx, fx + frillW - 9, fy + 5, 5, 4, hideDeep);
        // Hàng gai xương ngà quanh viền khiên
        for (let sx = fx; sx <= fx + frillW - 3; sx += 5) {
          px(ctx, sx, fy - 2, 3, 3, horn);
        }
        px(ctx, fx - 2, fy + 4, 3, 3, horn);
        px(ctx, fx + frillW - 1, fy + 4, 3, 3, horn);

        // Đầu & Mỏ vẹt ăn cỏ
        px(ctx, 16, 15 + bobY + ramDrop, 16, 13, hide);
        px(ctx, 18, 14 + bobY + ramDrop, 12, 3, hideL);
        px(ctx, 20, 24 + bobY + ramDrop, 8, 5, hideD); // Mỏ vẹt

        // Mắt kiên nghị (nheo lại khi lao húc)
        if (isBlink || isAtk) {
          px(ctx, 17, 19 + bobY + ramDrop, 3, 1, pal.eye);
          px(ctx, 28, 19 + bobY + ramDrop, 3, 1, pal.eye);
        } else {
          px(ctx, 17, 18 + bobY + ramDrop, 3, 3, pal.eyeWhite);
          px(ctx, 18, 19 + bobY + ramDrop, 2, 2, pal.eye);
          px(ctx, 28, 18 + bobY + ramDrop, 3, 3, pal.eyeWhite);
          px(ctx, 28, 19 + bobY + ramDrop, 2, 2, pal.eye);
        }

        // 3 CHIẾC SỪNG NGÀ SẮC BÉN (+15% vũ khí — chĩa thẳng tới khi attack!)
        const hLen = isMale ? 10 : 8;
        // 2 sừng trán
        px(ctx, 15, 16 + bobY + ramDrop, 4, hLen, horn);
        px(ctx, 16, 16 + bobY + ramDrop, 2, hLen - 2, hornL);
        px(ctx, 29, 16 + bobY + ramDrop, 4, hLen, horn);
        px(ctx, 30, 16 + bobY + ramDrop, 2, hLen - 2, hornL);
        // 1 sừng mũi giữa
        px(ctx, 22, 21 + bobY + ramDrop, 4, 6, horn);
        px(ctx, 23, 21 + bobY + ramDrop, 2, 4, hornL);
        if (isAtk) {
          px(ctx, 15, 16 + hLen + bobY + ramDrop, 3, 2, hornL);
          px(ctx, 30, 16 + hLen + bobY + ramDrop, 3, 2, hornL);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -1 : isWalkB ? 1 : (isBlink ? 1 : 0);

        // Hai chân sau trụ to
        px(ctx, 12, 28 + bobY + legL, 7, 13, hideD);
        px(ctx, 12, 40 + bobY + legL, 7, 3, hoof);
        px(ctx, 29, 28 + bobY + legR, 7, 13, hideD);
        px(ctx, 29, 40 + bobY + legR, 7, 3, hoof);

        // Mặt sau khiên cổ vương miện lớn nhô cao
        const frillW = isMale ? 30 : 26;
        const fx = Math.round((48 - frillW) / 2);
        px(ctx, fx, 6 + bobY, frillW, 13, hideD);
        px(ctx, fx + 2, 8 + bobY, frillW - 4, 9, hide);
        for (let sx = fx; sx <= fx + frillW - 3; sx += 5) {
          px(ctx, sx, 4 + bobY, 3, 3, horn);
        }

        // Thân sau thùng lớn có vằn ngang lưng
        px(ctx, 11, 17 + bobY, 26, 17, hide);
        px(ctx, 14, 16 + bobY, 20, 4, hideL);
        px(ctx, 13, 21 + bobY, 22, 2, hideDeep);
        px(ctx, 13, 27 + bobY, 22, 2, hideDeep);

        // Đuôi nặng ngắn phía dưới
        px(ctx, 19 + tailWag, 31 + bobY, 10, 7, hide);
        px(ctx, 21 + tailWag, 37 + bobY, 6, 5, hideD);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 3 : isWalkB ? -3 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      // Khi attack: chúi đầu lao húc 3 sừng về trước cực lực!
      const atkX = isAtk ? 4 : 0;
      const atkY = isAtk ? 4 : 0;
      const tailLift = isAtk ? -2 : (isBlink ? -1 : 0);

      // Hai chân bên xa (màu đậm sâu)
      px(ctx, 12 - stride * 0.6, 28 + bobY, 6, 12, hideDeep);
      px(ctx, 12 - stride * 0.6, 39 + bobY, 7, 3, hoof);
      px(ctx, 25 + stride * 0.6, 28 + bobY, 6, 12, hideDeep);
      px(ctx, 25 + stride * 0.6, 39 + bobY, 7, 3, hoof);

      // Đuôi dày cân bằng bên trái
      px(ctx, 1, 25 + bobY + tailLift, 7, 4, hideD);
      px(ctx, 5, 22 + bobY + tailLift * 0.6, 8, 7, hide);
      px(ctx, 7, 22 + bobY + tailLift * 0.6, 5, 2, hideL);

      // Thân thùng đồ sộ có vằn đất đậm
      px(ctx, 9, 17 + bobY, 23, 15, hide);
      px(ctx, 12, 15 + bobY, 17, 4, hideL);
      px(ctx, 14, 17 + bobY, 3, 7, hideDeep);
      px(ctx, 20, 17 + bobY, 3, 7, hideDeep);
      px(ctx, 12, 29 + bobY, 17, 4, belly);

      // Hai chân bên gần (chân trụ chắc như voi)
      px(ctx, 10 + stride * 0.6, 26 + bobY, 7, 14, hide);
      px(ctx, 11 + stride * 0.6, 27 + bobY, 4, 7, hideL);
      px(ctx, 10 + stride * 0.6, 39 + bobY, 8, 3, hoof);

      px(ctx, 23 - stride * 0.6, 26 + bobY, 7, 14, hide);
      px(ctx, 24 - stride * 0.6, 27 + bobY, 4, 7, hideL);
      px(ctx, 23 - stride * 0.6, 39 + bobY, 8, 3, hoof);

      // KHIÊN CỔ VƯƠNG MIỆN LỚN (+15% điểm nhấn — dựng che cổ & vai)
      const fTop = isMale ? 7 : 9;
      px(ctx, 26 + atkX * 0.5, fTop + bobY + atkY * 0.7, 9, 25 - fTop, hideD);
      px(ctx, 28 + atkX * 0.5, fTop + 2 + bobY + atkY * 0.7, 6, 21 - fTop, hide);
      px(ctx, 29 + atkX * 0.5, fTop + 3 + bobY + atkY * 0.7, 3, 5, hideDeep);
      // Gai xương ngà viền sau khiên
      px(ctx, 24 + atkX * 0.5, fTop + 1 + bobY + atkY * 0.7, 3, 3, horn);
      px(ctx, 24 + atkX * 0.5, fTop + 7 + bobY + atkY * 0.7, 3, 3, horn);
      px(ctx, 24 + atkX * 0.5, fTop + 13 + bobY + atkY * 0.7, 3, 3, horn);

      // Đầu to chắc & Mỏ vẹt ăn cỏ
      px(ctx, 31 + atkX, 15 + bobY + atkY, 11, 11, hide);
      px(ctx, 33 + atkX, 14 + bobY + atkY, 8, 3, hideL);
      px(ctx, 40 + atkX, 20 + bobY + atkY, 5, 6, hideD); // Mỏ vẹt cong
      px(ctx, 34 + atkX, 24 + bobY + atkY, 7, 2, belly);

      // Mắt
      if (isBlink || isAtk) {
        px(ctx, 34 + atkX, 19 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 34 + atkX, 18 + bobY + atkY, 3, 3, pal.eyeWhite);
        px(ctx, 35 + atkX, 19 + bobY + atkY, 2, 2, pal.eye);
      }

      // 3 CHIẾC SỪNG NGÀ SẮC BÉN (+15% vũ khí — chĩa ngang uy lực!)
      const hLen = isMale ? 11 : 8;
      // Sừng trán dài (bên xa mờ nhẹ + bên gần sáng sắc)
      px(ctx, 35 + atkX, 11 + bobY + atkY, hLen - 1, 3, hornD);
      px(ctx, 34 + atkX, 13 + bobY + atkY, hLen, 4, horn);
      px(ctx, 36 + atkX, 13 + bobY + atkY, hLen - 2, 2, hornL);
      // Sừng mũi nhọn trên đầu mỏ
      px(ctx, 40 + atkX, 16 + bobY + atkY, 4, 5, horn);
      px(ctx, 41 + atkX, 16 + bobY + atkY, 2, 3, hornL);

      if (isAtk) {
        // Vệt sáng đâm sừng Cleave sắc nét
        px(ctx, 34 + hLen + atkX, 13 + bobY + atkY, 3, 3, hornL);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[TRICERATOPS_MODEL.id] = TRICERATOPS_MODEL;
})();