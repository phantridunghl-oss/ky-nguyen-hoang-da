/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #18 (Mở màn Đợt 4 — Hung Thần Đỉnh Cao Hệ Cạn)
 * Loài: Carnotaurus (id: 'carno') — Hệ Cạn | Tier 2 (Hung Thần Tốc Độ Cao 130, Đớp & Húc Sừng AOE)
 * Đặt file tại: data/models/model_carno.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: **Cặp sừng bò mộng dựng sắc trên trán (+15% điểm nhấn)** màu vàng xương (#ffd485),
 *   **mõm ngắn vuông dày khỏe** đầy nanh trắng, cổ cơ bắp vươn ngang, **cặp tay trước tí hon đặc trưng Carnotaurus**,
 *   hai hàng vảy xương (osteoderm) chạy dọc sống lưng đỏ đất (#9e472d) và cặp đùi chạy nước rút siêu dài.
 * - Chi tiết giới tính: Con Đực (♂) cặp sừng bò dài cong sắc vượt trội + hàng gai lưng dựng cao nổi bật;
 *   Con Cái (♀) sừng bò gọn chắc và thân hình thuôn lướt gọn.
 * - Tư thế attack: Chúi thẳng đầu lao húc sừng & há rộng hàm nanh trắng cắn quét AOE kèm vệt sáng sắc bén.
 * - Đầy đủ touchRadius (45px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const CARNO_MODEL = {
    id: 'carno',
    name: 'Carnotaurus',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 72,
    displayH: 72,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 Hung Thần chạy nhanh, bán kính chạm rộng ~25%)
    touchRadius: 45,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -40 },
      up:    { x: 0,   y: -40 },
      left:  { x: -18, y: -38 },
      right: { x: 18,  y: -38 }
    },
    // Điểm yên cưỡi trên sống lưng ngay sau cổ chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 2,  y: -27 },
      right: { x: -2, y: -27 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -34 },
      left:  { x: -25, y: -29 },
      right: { x: 25,  y: -29 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -23 },
      up:    { x: 0,   y: -35 },
      left:  { x: -27, y: -29 },
      right: { x: 27,  y: -29 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hide = pal.base;          // Đỏ đất terracotta (#9e472d hoặc màu đột biến/nguyên tố)
      const hideD = pal.dark;         // Bóng cơ bắp sẫm
      const hideDeep = pal.deep;      // Vằn lưng & chân xa tối sâu
      const hideL = pal.light;        // Highlight sống lưng & đỉnh sọ
      const belly = pal.belly;        // Bụng sáng cát ấm
      const horn = pal.accent;        // Sừng bò & vảy gai lưng vàng xương (#ffd485)
      const hornD = pal.accentDark;   // Gốc sừng đậm
      const hornL = '#ffffff';        // Mũi sừng & nanh sắc trắng
      const claw = '#292226';         // Móng vuốt tối
      const mouthIn = '#6b1d28';      // Khoang miệng đỏ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ nằm nghiêng hẳn sang bên, chân sau duỗi dài, đầu gục lộ sừng bò & nanh, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi dài duỗi ngang bên trái
        px(ctx, 1, 30, 12, 4, hideD);
        px(ctx, 4, 29, 9, 3, hide);
        px(ctx, 7, 29, 2, 2, horn);

        // Chân sau dài duỗi bệt trên đất
        px(ctx, 13, 33, 12, 6, hideD);
        px(ctx, 22, 36, 7, 4, hideDeep);
        px(ctx, 28, 37, 3, 3, claw);

        // Thân săn chắc nằm nghiêng + vằn tối + bụng sáng
        px(ctx, 11, 22, 19, 13, hide);
        px(ctx, 13, 21, 14, 3, hideL);
        px(ctx, 15, 22, 3, 5, hideDeep);
        px(ctx, 21, 22, 3, 5, hideDeep);
        px(ctx, 14, 31, 13, 4, belly);
        // Hàng vảy gai xương trên lưng
        px(ctx, 14, 20, 2, 2, horn);
        px(ctx, 19, 20, 2, 2, horn);
        px(ctx, 24, 20, 2, 2, horn);
        // Tay trước tí hon buông thõng
        px(ctx, 27, 30, 3, 3, hideD);

        // Cổ & đầu vuông ngắn gục xuống bên phải
        px(ctx, 28, 22, 6, 9, hide);
        px(ctx, 32, 21, 11, 11, hide);
        px(ctx, 34, 20, 7, 3, hideL);
        // Hàm hé mở lộ nanh
        px(ctx, 36, 29, 6, 3, mouthIn);
        px(ctx, 38, 29, 1, 2, hornL);
        px(ctx, 41, 29, 1, 2, hornL);

        // Cặp sừng bò mộng chĩa lên rõ nét
        const koHornH = isMale ? 6 : 4;
        px(ctx, 34, 21 - koHornH, 3, koHornH + 1, horn);
        px(ctx, 35, 21 - koHornH, 1, koHornH - 1, hornL);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 34, 24, 2, 1, '#12141c');
        px(ctx, 36, 25, 1, 1, '#12141c');
        px(ctx, 34, 26, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -3 : isWalkB ? 3 : 0;
        const legR = isWalkA ? 3 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const lungeY = isAtk ? 3 : 0; // Lao đầu thấp về trước khi húc & đớp!

        // Đuôi cân bằng lấp ló phía sau
        px(ctx, 21, 31 + bobY, 6, 6, hideDeep);

        // Cặp đùi cơ bắp & chân chạy siêu khỏe 2 bên
        px(ctx, 12, 25 + bobY + legL * 0.5, 7, 10, hideD);
        px(ctx, 13, 34 + bobY + legL, 5, 7, hide);
        px(ctx, 12, 40 + bobY + legL, 7, 3, claw);

        px(ctx, 29, 25 + bobY + legR * 0.5, 7, 10, hideD);
        px(ctx, 30, 34 + bobY + legR, 5, 7, hide);
        px(ctx, 29, 40 + bobY + legR, 7, 3, claw);

        // Thân săn chắc & ngực bụng sáng
        px(ctx, 15, 19 + bobY, 18, 15, hide);
        px(ctx, 18, 22 + bobY, 12, 11, belly);
        // Cặp tay trước tí hon cụp 2 bên ngực (đặc sản Carnotaurus!)
        px(ctx, 13, 24 + bobY, 3, 4, hideD);
        px(ctx, 32, 24 + bobY, 3, 4, hideD);

        // Đầu vuông ngắn cực hung tợn
        px(ctx, 16, 10 + bobY + lungeY, 16, 14, hide);
        px(ctx, 18, 9 + bobY + lungeY, 12, 3, hideL);
        px(ctx, 17, 13 + bobY + lungeY, 14, 2, hideDeep); // Gờ mày dữ tợn

        // CẶP SỪNG BÒ MỘNG ĐẶC TRƯNG (+15% điểm nhấn — vểnh sắc hai bên trán!)
        const hLen = isMale ? 7 : 5;
        px(ctx, 14, 11 - hLen + 2 + bobY + lungeY, 4, hLen, horn);
        px(ctx, 12, 11 - hLen + bobY + lungeY, 3, 4, horn);
        px(ctx, 13, 11 - hLen + bobY + lungeY, 2, 3, hornL);

        px(ctx, 30, 11 - hLen + 2 + bobY + lungeY, 4, hLen, horn);
        px(ctx, 33, 11 - hLen + bobY + lungeY, 3, 4, horn);
        px(ctx, 33, 11 - hLen + bobY + lungeY, 2, 3, hornL);

        // Mắt thú săn mồi sắc lẹm
        if (isBlink) {
          px(ctx, 17, 16 + bobY + lungeY, 3, 1, pal.eye);
          px(ctx, 28, 16 + bobY + lungeY, 3, 1, pal.eye);
        } else {
          px(ctx, 17, 15 + bobY + lungeY, 3, 3, pal.eyeWhite);
          px(ctx, 18, 16 + bobY + lungeY, 2, 2, pal.eye);
          px(ctx, 28, 15 + bobY + lungeY, 3, 3, pal.eyeWhite);
          px(ctx, 28, 16 + bobY + lungeY, 2, 2, pal.eye);
        }

        // Mõm vuông & hàm răng sắc bén
        if (isAtk) {
          // Há rộng hàm gầm cắn AOE!
          px(ctx, 18, 19 + bobY + lungeY, 12, 8, mouthIn);
          px(ctx, 17, 26 + bobY + lungeY, 14, 3, hideD); // Hàm dưới hạ thấp
          // Hai hàng nanh trắng sắc nhọn
          px(ctx, 19, 19 + bobY + lungeY, 2, 3, hornL);
          px(ctx, 23, 19 + bobY + lungeY, 2, 3, hornL);
          px(ctx, 27, 19 + bobY + lungeY, 2, 3, hornL);
          px(ctx, 20, 24 + bobY + lungeY, 2, 2, hornL);
          px(ctx, 26, 24 + bobY + lungeY, 2, 2, hornL);
          // Vệt sáng đầu 2 sừng húc
          px(ctx, 11, 10 - hLen + bobY + lungeY, 2, 2, hornL);
          px(ctx, 35, 10 - hLen + bobY + lungeY, 2, 2, hornL);
        } else {
          px(ctx, 18, 21 + bobY + lungeY, 12, 3, hideD);
          px(ctx, 19, 22 + bobY + lungeY, 2, 2, hornL);
          px(ctx, 27, 22 + bobY + lungeY, 2, 2, hornL);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -3 : isWalkB ? 3 : 0;
        const legR = isWalkA ? 3 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -2 : isWalkB ? 2 : (isBlink ? 1 : 0);

        // Cặp sừng bò vểnh rõ hai bên đầu
        const hLen = isMale ? 6 : 4;
        px(ctx, 13, 9 - hLen + 2 + bobY, 4, hLen, horn);
        px(ctx, 31, 9 - hLen + 2 + bobY, 4, hLen, horn);

        // Đầu & cổ cơ bắp phía trên
        px(ctx, 17, 9 + bobY, 14, 11, hide);
        px(ctx, 19, 8 + bobY, 10, 3, hideL);

        // Cặp đùi & chân chạy 2 bên
        px(ctx, 12, 24 + bobY + legL * 0.5, 7, 10, hideD);
        px(ctx, 13, 33 + bobY + legL, 5, 7, hide);
        px(ctx, 12, 39 + bobY + legL, 7, 3, claw);

        px(ctx, 29, 24 + bobY + legR * 0.5, 7, 10, hideD);
        px(ctx, 30, 33 + bobY + legR, 5, 7, hide);
        px(ctx, 29, 39 + bobY + legR, 7, 3, claw);

        // Thân sau & vằn hổ đậm + 2 hàng gai vảy xương dọc sống lưng
        px(ctx, 15, 18 + bobY, 18, 16, hide);
        px(ctx, 16, 21 + bobY, 16, 2, hideDeep);
        px(ctx, 16, 27 + bobY, 16, 2, hideDeep);
        // Hàng vảy xương (osteoderm) nổi sáng
        for (let gy = 14; gy <= 30; gy += 4) {
          px(ctx, 21, gy + bobY, 2, 2, horn);
          px(ctx, 25, gy + bobY, 2, 2, horn);
        }

        // Đuôi dài thẳng cứng giữ thăng bằng vẩy mạnh
        px(ctx, 20 + tailWag * 0.5, 31 + bobY, 8, 7, hide);
        px(ctx, 21 + tailWag, 37 + bobY, 6, 7, hideD);
        px(ctx, 22 + tailWag, 42 + bobY, 4, 4, hideDeep);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 4 : isWalkB ? -4 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      // Khi attack: vươn cổ chúi đầu lao húc sừng & há hàm táp cực mạnh!
      const atkX = isAtk ? 4 : 0;
      const atkY = isAtk ? 3 : 0;
      const tailLift = isAtk ? -2 : (isWalkA ? -1 : isWalkB ? 1 : 0);

      // Chân sau bên xa (đùi & cẳng chạy nước rút màu tối sâu)
      px(ctx, 19 - stride * 0.6, 24 + bobY, 7, 10, hideDeep);
      px(ctx, 18 - stride, 32 + bobY, 5, 8, hideDeep);
      px(ctx, 18 - stride, 39 + bobY, 7, 3, claw);

      // Đuôi dài thuôn giữ thăng bằng bên trái (đặc trưng thú chạy tốc độ 130)
      px(ctx, 1, 21 + bobY + tailLift, 8, 4, hideD);
      px(ctx, 6, 19 + bobY + tailLift * 0.6, 9, 7, hide);
      px(ctx, 8, 19 + bobY + tailLift * 0.6, 6, 2, hideL);
      px(ctx, 5, 18 + bobY + tailLift * 0.8, 2, 2, horn);
      px(ctx, 10, 17 + bobY + tailLift * 0.5, 2, 2, horn);

      // Thân săn chắc hơi chúi về trước + vằn lưng sẫm + bụng sáng
      px(ctx, 13, 17 + bobY, 17, 13, hide);
      px(ctx, 15, 16 + bobY, 13, 3, hideL);
      px(ctx, 16, 18 + bobY, 3, 6, hideDeep);
      px(ctx, 22, 18 + bobY, 3, 6, hideDeep);
      px(ctx, 16, 27 + bobY, 12, 4, belly);

      // Hàng vảy xương (osteoderm) chạy dọc sống lưng
      const ridgeH = isMale ? 3 : 2;
      px(ctx, 15, 16 - ridgeH + 1 + bobY, 2, ridgeH, horn);
      px(ctx, 20, 15 - ridgeH + 1 + bobY, 2, ridgeH, horn);
      px(ctx, 25, 15 - ridgeH + 1 + bobY, 2, ridgeH, horn);

      // Chân sau bên gần (cơ đùi vạm vỡ, bước sải dài tốc độ)
      px(ctx, 17 + stride * 0.5, 22 + bobY, 8, 11, hide);
      px(ctx, 19 + stride * 0.5, 23 + bobY, 4, 6, hideL);
      px(ctx, 18 + stride, 32 + bobY, 5, 8, hideD);
      px(ctx, 18 + stride, 39 + bobY, 8, 3, claw);

      // Cặp tay trước tí hon cụp sát ngực (đặc sản chuẩn xác của Carnotaurus!)
      px(ctx, 28, 26 + bobY, 4, 3, hideD);
      px(ctx, 30, 28 + bobY, 2, 2, claw);

      // Cổ cơ bắp vươn cao (chúi ngang khi attack)
      px(ctx, 26 + atkX * 0.4, 13 + bobY + atkY * 0.6, 8, 12, hide);
      px(ctx, 28 + atkX * 0.4, 19 + bobY + atkY * 0.6, 5, 7, belly);

      // ĐẦU VUÔNG NGẮN CỰC NGẦU (đặc trưng mõm ngắn như bò mộng)
      px(ctx, 31 + atkX, 9 + bobY + atkY, 12, 11, hide);
      px(ctx, 33 + atkX, 8 + bobY + atkY, 9, 3, hideL);
      px(ctx, 39 + atkX, 11 + bobY + atkY, 5, 7, hide); // Mõm ngắn vuông dày

      // CẶP SỪNG BÒ MỘNG TRÊN TRÁN (+15% điểm nhấn nhận diện ngay!)
      const hLen = isMale ? 7 : 5;
      // Sừng bên xa
      px(ctx, 34 + atkX, 9 - hLen + 2 + bobY + atkY, 3, hLen - 1, hornD);
      // Sừng bên gần sắc cong về trước
      px(ctx, 32 + atkX, 9 - hLen + 2 + bobY + atkY, 4, hLen, horn);
      px(ctx, 34 + atkX, 9 - hLen + bobY + atkY, 3, 4, horn);
      px(ctx, 35 + atkX, 9 - hLen + bobY + atkY, 2, 3, hornL);

      // Mắt hung tợn
      if (isBlink) {
        px(ctx, 35 + atkX, 13 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 35 + atkX, 12 + bobY + atkY, 3, 3, pal.eyeWhite);
        px(ctx, 36 + atkX, 13 + bobY + atkY, 2, 2, pal.eye);
      }

      // Hàm & Nanh trắng sắc lẹm
      if (isAtk) {
        // Há toạc hàm đớp AOE!
        px(ctx, 35 + atkX, 17 + bobY + atkY, 8, 6, mouthIn);
        px(ctx, 34 + atkX, 22 + bobY + atkY, 10, 3, hideD); // Hàm dưới mở rộng
        // Nanh trên & nanh dưới
        px(ctx, 37 + atkX, 17 + bobY + atkY, 2, 3, hornL);
        px(ctx, 41 + atkX, 17 + bobY + atkY, 2, 3, hornL);
        px(ctx, 39 + atkX, 20 + bobY + atkY, 2, 2, hornL);
        // Vệt sáng đâm sừng & cắn xé
        px(ctx, 37 + atkX, 8 - hLen + bobY + atkY, 2, 3, hornL);
      } else {
        px(ctx, 35 + atkX, 18 + bobY + atkY, 8, 2, hideD);
        px(ctx, 38 + atkX, 18 + bobY + atkY, 2, 2, hornL);
        px(ctx, 41 + atkX, 18 + bobY + atkY, 2, 2, hornL);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[CARNO_MODEL.id] = CARNO_MODEL;
})();