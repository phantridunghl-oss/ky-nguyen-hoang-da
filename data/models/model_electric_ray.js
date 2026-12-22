/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #28 (Mở màn Đợt 6 — Quái Thú Đại Dương Sâu)
 * Loài: Cá Đuối Điện (id: 'electric_ray') — Hệ Nước/Đại Dương | Tier 2 (Bắn Điện Tầm Xa RANGED #ffe545)
 * Đặt file tại: data/models/model_electric_ray.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Sheet (~220KB RAM).
 * - Silhouette đặc trưng: **Đôi cánh vây hình thoi sải rộng uyển chuyển (+15% điểm nhấn)** màu xanh lam đại dương
 *   (#2875a8) vỗ nhịp mượt khi bơi (walk_a/walk_b), **hoa văn cơ quan phát điện vàng cao thế (#ffe545)** sắc nét
 *   dọc cánh, **cặp sừng đầu (cephalic fins)** kẹp nòng phóng điện và **đuôi roi gai điện dài**.
 * - Chi tiết giới tính: Con Đực (♂) sải cánh góc cạnh sắc rộng hơn + ngòi gai đuôi dài sáng rực;
 *   Con Cái (♀) cánh bo uyển chuyển hơn với dải điện cân đối.
 * - Tư thế attack: Hướng cặp sừng đầu về trước, chớp tia sét pixel zíc-zắc 1px tụ cầu điện ngay tại muzzleAnchor.
 * - Tư thế ko_down: Lật ngửa bụng sáng bạc nổi ngang, 2 cánh rũ xuống và mắt nhắm > tách biệt rõ khi xỉu/chết.
 * - Đầy đủ touchRadius (44px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const ELECTRIC_RAY_MODEL = {
    id: 'electric_ray',
    name: 'Cá Đuối Điện',
    habitat: 'water',
    frameW: 48,
    frameH: 48,
    displayW: 72,
    displayH: 72,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 sải cánh rộng, bán kính chạm rộng ~24%)
    touchRadius: 44,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -30 },
      left:  { x: -18, y: -25 },
      right: { x: 18,  y: -25 }
    },
    // Điểm yên cưỡi trên sống lưng mượt giữa 2 cánh vây chuẩn 4 hướng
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
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const wing = pal.base;          // Xanh lam đại dương sâu (#2875a8 hoặc màu đột biến/nguyên tố)
      const wingD = pal.dark;         // Bóng cánh vây đậm
      const wingDeep = pal.deep;      // Khe mang & bóng sâu
      const wingL = pal.light;        // Highlight sống lưng
      const belly = pal.belly;        // Bụng sáng ánh bạc
      const volt = pal.accent;        // Dải phát điện & ngòi đuôi vàng cao thế (#ffe545)
      const voltD = pal.accentDark;   // Viền dải điện đậm
      const spark = '#ffffff';        // Tia chớp lõi trắng sắc nét
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Lật ngửa bụng sáng bạc nổi ngang, 2 cánh vây rũ xuống, đuôi roi buông thõng, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi roi điện rũ ngang bên trái
        px(ctx, 2, 24, 13, 3, wingD);
        px(ctx, 1, 24, 3, 3, voltD);

        // Thân hình thoi lật ngửa (bụng trắng bạc hướng lên trên, cánh rũ xuống dưới)
        px(ctx, 13, 19, 22, 11, wing);
        px(ctx, 16, 17, 16, 6, belly); // Bụng bạc lộ rõ khi lật ngửa!
        // Khe mang nhỏ dưới bụng
        px(ctx, 20, 19, 2, 2, wingDeep);
        px(ctx, 24, 19, 2, 2, wingDeep);
        px(ctx, 28, 19, 2, 2, wingDeep);
        // Cánh vây rũ xuống dưới
        px(ctx, 17, 29, 13, 6, wingD);
        px(ctx, 20, 31, 6, 2, voltD);

        // Đầu & 2 sừng cephalic buông rũ bên phải
        px(ctx, 33, 20, 8, 9, wing);
        px(ctx, 40, 20, 4, 3, wingD);
        px(ctx, 40, 26, 4, 3, wingD);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 35, 22, 2, 1, '#12141c');
        px(ctx, 37, 23, 1, 1, '#12141c');
        px(ctx, 35, 24, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const flap = isSwimA ? -3 : isSwimB ? 3 : 0;
        const bobY = (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0);
        const wingExtra = isMale ? 2 : 0;

        // Đuôi roi điện uốn nhẹ phía trên đỉnh lưng
        px(ctx, 23 + (isSwimA ? -1 : 1), 3 + bobY, 2, 11, wingD);
        px(ctx, 22 + (isSwimA ? -1 : 1), 2 + bobY, 4, 3, volt);

        // ĐÔI CÁNH VÂY HÌNH THOI SẢI RỘNG (+15% ĐIỂM NHẤN — VỖ NHỊP MƯỢT MÀ!)
        // Mép ngoài cánh (vỗ lên xuống theo flap)
        px(ctx, 4 - wingExtra, 17 + bobY + flap, 8 + wingExtra, 8, wing);
        px(ctx, 2 - wingExtra, 19 + bobY + flap, 5, 5, wingD);
        px(ctx, 36, 17 + bobY + flap, 8 + wingExtra, 8, wing);
        px(ctx, 41 + wingExtra, 19 + bobY + flap, 5, 5, wingD);

        // Thân hình thoi trung tâm & sống lưng
        px(ctx, 11, 13 + bobY, 26, 17, wing);
        px(ctx, 15, 11 + bobY, 18, 4, wingL);
        px(ctx, 17, 27 + bobY, 14, 5, belly);

        // Hoa văn cơ quan phát điện vàng cao thế đối xứng 2 bên cánh!
        px(ctx, 8, 19 + bobY + Math.round(flap * 0.6), 6, 3, volt);
        px(ctx, 13, 17 + bobY, 4, 3, volt);
        px(ctx, 9, 20 + bobY + Math.round(flap * 0.6), 3, 1, spark);

        px(ctx, 34, 19 + bobY + Math.round(flap * 0.6), 6, 3, volt);
        px(ctx, 31, 17 + bobY, 4, 3, volt);
        px(ctx, 36, 20 + bobY + Math.round(flap * 0.6), 3, 1, spark);

        // Đôi mắt sát mép đầu 2 bên
        if (isBlink) {
          px(ctx, 15, 25 + bobY, 3, 1, pal.eye);
          px(ctx, 30, 25 + bobY, 3, 1, pal.eye);
        } else {
          px(ctx, 15, 24 + bobY, 3, 3, pal.eyeWhite);
          px(ctx, 16, 25 + bobY, 2, 2, pal.eye);
          px(ctx, 30, 24 + bobY, 3, 3, pal.eyeWhite);
          px(ctx, 30, 25 + bobY, 2, 2, pal.eye);
        }

        // Cặp sừng đầu (cephalic fins) kẹp lấy miệng/nòng phóng điện
        px(ctx, 16, 29 + bobY, 4, 7, wingD);
        px(ctx, 28, 29 + bobY, 4, 7, wingD);
        px(ctx, 17, 34 + bobY, 2, 2, volt);
        px(ctx, 29, 34 + bobY, 2, 2, volt);

        // Tụ cầu điện & tia sét 1px sắc nét khi attack ngay tại muzzleAnchor!
        if (isAtk) {
          px(ctx, 20, 31 + bobY, 8, 7, volt);
          px(ctx, 22, 33 + bobY, 4, 3, spark);
          // Tia sét zíc-zắc nhỏ nối 2 sừng đầu
          px(ctx, 18, 35 + bobY, 3, 1, spark);
          px(ctx, 27, 35 + bobY, 3, 1, spark);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const flap = isSwimA ? -3 : isSwimB ? 3 : 0;
        const bobY = (isSwimA || isSwimB) ? -1 : 0;
        const tailWag = isSwimA ? -2 : isSwimB ? 2 : 0;
        const wingExtra = isMale ? 2 : 0;

        // Cặp sừng đầu nhô về phía trước
        px(ctx, 17, 6 + bobY, 4, 6, wingD);
        px(ctx, 27, 6 + bobY, 4, 6, wingD);
        if (isAtk) {
          px(ctx, 21, 5 + bobY, 6, 5, volt);
          px(ctx, 23, 6 + bobY, 2, 2, spark);
        }

        // Đôi cánh vây hình thoi sải rộng
        px(ctx, 4 - wingExtra, 15 + bobY + flap, 8 + wingExtra, 8, wing);
        px(ctx, 2 - wingExtra, 17 + bobY + flap, 5, 5, wingD);
        px(ctx, 36, 15 + bobY + flap, 8 + wingExtra, 8, wing);
        px(ctx, 41 + wingExtra, 17 + bobY + flap, 5, 5, wingD);

        // Thân hình thoi nhìn từ sau lưng + dải phát điện dọc lưng
        px(ctx, 11, 11 + bobY, 26, 18, wing);
        px(ctx, 16, 10 + bobY, 16, 4, wingL);
        px(ctx, 8, 17 + bobY + Math.round(flap * 0.6), 7, 3, volt);
        px(ctx, 33, 17 + bobY + Math.round(flap * 0.6), 7, 3, volt);
        px(ctx, 22, 14 + bobY, 4, 12, volt);
        px(ctx, 23, 16 + bobY, 2, 8, spark);

        // Đuôi roi gai điện dài vẩy mượt phía dưới
        px(ctx, 22 + tailWag * 0.5, 28 + bobY, 4, 7, wingD);
        px(ctx, 23 + tailWag, 34 + bobY, 2, 8, wingDeep);
        px(ctx, 22 + tailWag, 41 + bobY, 4, isMale ? 5 : 4, volt);
        px(ctx, 23 + tailWag, 42 + bobY, 2, 2, spark);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const flap = isSwimA ? -5 : isSwimB ? 5 : 0;
      const bobY = (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 3 : 0;
      const tailWave = isSwimA ? 2 : isSwimB ? -2 : 0;

      // ĐUÔI ROI GAI ĐIỆN DÀI BÊN TRÁI (uốn lượn tích điện!)
      px(ctx, 2, 24 + bobY + tailWave, 13, 3, wingD);
      px(ctx, 11, 23 + bobY + tailWave * 0.5, 6, 5, wing);
      // Ngòi gai phát điện vàng rực ở chóp đuôi
      px(ctx, 1, 23 + bobY + tailWave, isMale ? 5 : 4, 4, volt);
      px(ctx, 1, 24 + bobY + tailWave, 2, 2, spark);

      // Cánh vây bên xa (vỗ ngược nhẹ tạo chiều sâu 2.5D bay lượn dưới nước!)
      px(ctx, 18, 13 + bobY - Math.round(flap * 0.5), 11, 9, wingDeep);

      // Thân hình thoi thuôn dẹt lướt nước + bụng sáng bạc
      px(ctx, 14, 19 + bobY, 22, 11, wing);
      px(ctx, 17, 18 + bobY, 16, 3, wingL);
      px(ctx, 17, 27 + bobY, 17, 4, belly);

      // ĐÔI CÁNH VÂY HÌNH THOI BÊN GẦN (+15% ĐIỂM NHẤN — VỖ SẢI RỘNG!)
      if (flap < 0) {
        // Cánh vươn cao lên trên
        px(ctx, 17, 10 + bobY, 13, 12, wing);
        px(ctx, 19, 8 + bobY, 8, 4, wingL);
        px(ctx, 20, 12 + bobY, 7, 3, volt);
        px(ctx, 22, 12 + bobY, 3, 1, spark);
      } else if (flap > 0) {
        // Cánh đập mạnh xuống dưới
        px(ctx, 17, 24 + bobY, 13, 13, wingD);
        px(ctx, 19, 34 + bobY, 8, 4, wingDeep);
        px(ctx, 20, 29 + bobY, 7, 3, volt);
        px(ctx, 22, 30 + bobY, 3, 1, spark);
      } else {
        // Cánh lướt ngang uyển chuyển
        px(ctx, 16, 20 + bobY, 15, 9, wingD);
        px(ctx, 18, 22 + bobY, 9, 3, volt);
        px(ctx, 20, 23 + bobY, 4, 1, spark);
      }

      // Đầu, mắt & cặp sừng đầu (cephalic fins) bên phải
      px(ctx, 32 + atkX, 20 + bobY, 8, 9, wing);
      px(ctx, 38 + atkX, 19 + bobY, 6, 4, wingD); // Sừng đầu trên
      px(ctx, 38 + atkX, 26 + bobY, 6, 4, wingD); // Sừng đầu dưới
      px(ctx, 41 + atkX, 20 + bobY, 2, 2, volt);
      px(ctx, 41 + atkX, 27 + bobY, 2, 2, volt);

      // Mắt
      if (isBlink) {
        px(ctx, 34 + atkX, 22 + bobY, 3, 1, pal.eye);
      } else {
        px(ctx, 34 + atkX, 21 + bobY, 3, 3, pal.eyeWhite);
        px(ctx, 35 + atkX, 22 + bobY, 2, 2, pal.eye);
      }

      // Phóng cầu điện & tia sét 1px sắc nét ngay giữa 2 sừng đầu tại muzzleAnchor khi attack!
      if (isAtk) {
        px(ctx, 40 + atkX, 21 + bobY, 6, 6, volt);
        px(ctx, 42 + atkX, 23 + bobY, 3, 2, spark);
        // Tia chớp dọc sống lưng tích điện (1px sắc nét, không aura tròn)
        px(ctx, 27, 17 + bobY, 4, 1, spark);
        px(ctx, 30, 18 + bobY, 4, 1, volt);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[ELECTRIC_RAY_MODEL.id] = ELECTRIC_RAY_MODEL;
})();