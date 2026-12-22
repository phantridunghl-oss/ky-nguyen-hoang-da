/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #26 (Đợt 5 — Đầm Lầy & Thủy Sinh Cận Bờ)
 * Loài: Rùa Khổng Lồ (id: 'giant_turtle') — Hệ Nước/Bờ Sông | Tier 2 (Pháo Đài Giáp Lưỡng Cư, Cắn Quét Cleave)
 * Đặt file tại: data/models/model_giant_turtle.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Sheet (~220KB RAM).
 * - Silhouette đặc trưng: **Vòm mai pháo đài ngoại cỡ ghép tấm đa giác nổi khối (+15% điểm nhấn)** màu xanh ngọc
 *   rêu (#3b8a6b) viền đai xương cát (#c9b37d) có gai gờ, **đầu rùa mỏ quặp (snapping beak)** vươn cổ dày khỏe,
 *   4 chân trụ bọc vảy móng cứng và đuôi ngắn có gai, viền đen 1px sắc nét cực dễ nhận diện trên Mobile.
 * - Chi tiết giới tính: Con Đực (♂) vòm mai cao có sống gờ gai xương nhọn dọc đỉnh mai;
 *   Con Cái (♀) vòm mai bo tròn rộng vững chãi.
 * - Tư thế attack: Rướn dài cổ ra khỏi mai, há ngoác mỏ quặp sắc bén đớp Cleave kèm vệt sáng mỏ.
 * - Tư thế ko_down: Lật ngửa mai tròn lộ yếm bụng xương cát, 4 chân chổng lên trời và mắt nhắm > cực dễ nhận biết.
 * - Đầy đủ touchRadius (44px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const GIANT_TURTLE_MODEL = {
    id: 'giant_turtle',
    name: 'Rùa Khổng Lồ',
    habitat: 'water',
    frameW: 48,
    frameH: 48,
    displayW: 70,
    displayH: 70,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 pháo đài mai rộng, bán kính chạm rộng ~25%)
    touchRadius: 44,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -30 },
      left:  { x: -20, y: -23 },
      right: { x: 20,  y: -23 }
    },
    // Điểm yên cưỡi vững chắc trên đỉnh vòm mai chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 1,  y: -29 },
      right: { x: -1, y: -29 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -29 },
      left:  { x: -25, y: -19 },
      right: { x: 25,  y: -19 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ mỏ rùa
    muzzleAnchor: {
      down:  { x: 0,   y: -14 },
      up:    { x: 0,   y: -30 },
      left:  { x: -27, y: -19 },
      right: { x: 27,  y: -19 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const skin = pal.base;          // Da vảy & nền mai xanh ngọc rêu (#3b8a6b hoặc màu đột biến/nguyên tố)
      const skinD = pal.dark;         // Bóng tấm mai & chân đậm
      const skinDeep = pal.deep;      // Khe rãnh tấm mai & bóng sâu
      const skinL = pal.light;        // Highlight đỉnh mai ướt bóng
      const bone = pal.accent;        // Đai viền mai, yếm bụng & mỏ quặp màu xương cát (#c9b37d)
      const boneD = pal.accentDark;   // Rãnh yếm bụng & viền mỏ đậm
      const gleam = '#fff7e0';        // Ánh sáng mỏ cắn & đỉnh gai
      const claw = '#2f2824';         // Móng trụ tối chắc
      const mouthIn = '#6b222e';      // Khoang miệng đỏ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Lật ngửa mai tròn trên đất lộ yếm bụng xương cát, 4 chân chổng lên trời, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Vòm mai tròn lật ngửa chạm đất
        px(ctx, 10, 29, 26, 10, skinD);
        px(ctx, 13, 35, 20, 5, skinDeep);
        // Đai viền mai & yếm bụng phẳng hướng lên trời
        px(ctx, 9, 24, 28, 6, bone);
        px(ctx, 12, 25, 22, 2, gleam);
        px(ctx, 16, 26, 2, 4, boneD);
        px(ctx, 22, 26, 2, 4, boneD);
        px(ctx, 28, 26, 2, 4, boneD);

        // 4 chân trụ bọc vảy chổng lên trời bất lực!
        px(ctx, 12, 16, 5, 9, skin);
        px(ctx, 11, 14, 6, 3, claw);
        px(ctx, 29, 16, 5, 9, skin);
        px(ctx, 29, 14, 6, 3, claw);
        px(ctx, 18, 18, 4, 7, skinD);
        px(ctx, 24, 18, 4, 7, skinD);

        // Đuôi ngắn bên trái
        px(ctx, 5, 26, 5, 4, skinD);

        // Đầu rùa gục nghiêng bên phải + mỏ quặp + mắt nhắm >
        px(ctx, 35, 24, 9, 8, skin);
        px(ctx, 42, 26, 3, 5, bone); // Mỏ quặp
        px(ctx, 37, 26, 2, 1, '#12141c');
        px(ctx, 39, 27, 1, 1, '#12141c');
        px(ctx, 37, 28, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const neckOut = isAtk ? 4 : (isBlink ? -1 : 0); // Rướn cổ cắn khi attack, rụt nhẹ khi nghỉ!

        // Hai chân sau tối phía sau
        px(ctx, 10, 29 + bobY + legR * 0.5, 6, 9, skinDeep);
        px(ctx, 32, 29 + bobY + legL * 0.5, 6, 9, skinDeep);

        // VÒM MAI PHÁO ĐÀI NGOẠI CỠ (+15% ĐIỂM NHẤN — GHÉP TẤM ĐA GIÁC NỔI KHỐI!)
        px(ctx, 8, 12 + bobY, 32, 18, skin);
        px(ctx, 12, 9 + bobY, 24, 6, skin);
        px(ctx, 16, 8 + bobY, 16, 3, skinL);
        if (isMale) {
          // Gờ gai xương sống đỉnh mai của Rùa Đực
          px(ctx, 22, 6 + bobY, 4, 4, bone);
          px(ctx, 23, 6 + bobY, 2, 2, gleam);
        }
        // Rãnh tấm giáp lục giác sắc nét (không vẽ tròn thô!)
        px(ctx, 15, 13 + bobY, 18, 2, skinDeep);
        px(ctx, 16, 15 + bobY, 2, 8, skinDeep);
        px(ctx, 30, 15 + bobY, 2, 8, skinDeep);
        px(ctx, 19, 16 + bobY, 10, 5, skinL);
        // Đai viền mai xương cát có gai gờ chạy quanh mép
        px(ctx, 7, 26 + bobY, 34, 5, bone);
        px(ctx, 9, 29 + bobY, 30, 3, boneD);
        px(ctx, 6, 26 + bobY, 3, 3, gleam);
        px(ctx, 39, 26 + bobY, 3, 3, gleam);

        // Hai chân trước trụ cột bọc vảy khỏe chắc
        px(ctx, 9, 29 + bobY + legL, 8, 10, skin);
        px(ctx, 9, 37 + bobY + legL, 8, 3, claw);
        px(ctx, 31, 29 + bobY + legR, 8, 10, skin);
        px(ctx, 31, 37 + bobY + legR, 8, 3, claw);

        // Cổ & Đầu rùa mỏ quặp vươn ra chính giữa phía trước
        px(ctx, 18, 23 + bobY + neckOut, 12, 11, skin);
        px(ctx, 20, 22 + bobY + neckOut, 8, 2, skinL);

        // Mắt rùa lì lợm
        if (isBlink) {
          px(ctx, 19, 26 + bobY + neckOut, 3, 1, pal.eye);
          px(ctx, 26, 26 + bobY + neckOut, 3, 1, pal.eye);
        } else {
          px(ctx, 19, 25 + bobY + neckOut, 3, 3, pal.eyeWhite);
          px(ctx, 20, 26 + bobY + neckOut, 2, 2, pal.eye);
          px(ctx, 26, 25 + bobY + neckOut, 3, 3, pal.eyeWhite);
          px(ctx, 26, 26 + bobY + neckOut, 2, 2, pal.eye);
        }

        // Mỏ quặp sắc bén (há rộng đớp Cleave khi attack!)
        if (isAtk) {
          px(ctx, 20, 29 + bobY + neckOut, 8, 6, mouthIn);
          px(ctx, 21, 29 + bobY + neckOut, 6, 2, bone);
          px(ctx, 20, 34 + bobY + neckOut, 8, 3, bone);
          px(ctx, 21, 36 + bobY + neckOut, 6, 2, gleam); // Vệt sáng mỏ cắn!
        } else {
          px(ctx, 20, 30 + bobY + neckOut, 8, 4, bone);
          px(ctx, 22, 32 + bobY + neckOut, 4, 2, boneD);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -1 : isWalkB ? 1 : 0;

        // Đầu lấp ló phía trên mai
        px(ctx, 19, 7 + bobY, 10, 6, skin);
        px(ctx, 21, 6 + bobY, 6, 2, skinL);

        // Hai chân sau trụ to
        px(ctx, 9, 28 + bobY + legL, 8, 10, skinD);
        px(ctx, 9, 37 + bobY + legL, 8, 3, claw);
        px(ctx, 31, 28 + bobY + legR, 8, 10, skinD);
        px(ctx, 31, 37 + bobY + legR, 8, 3, claw);

        // Vòm mai pháo đài nhìn từ phía sau với các tấm đa giác nổi rõ
        px(ctx, 8, 11 + bobY, 32, 20, skin);
        px(ctx, 12, 9 + bobY, 24, 5, skinL);
        px(ctx, 15, 14 + bobY, 18, 2, skinDeep);
        px(ctx, 15, 22 + bobY, 18, 2, skinDeep);
        px(ctx, 23, 10 + bobY, 2, 18, skinDeep);
        if (isMale) {
          px(ctx, 22, 12 + bobY, 4, 3, bone);
          px(ctx, 22, 19 + bobY, 4, 3, bone);
        }
        // Đai viền mai xương cát
        px(ctx, 7, 27 + bobY, 34, 5, bone);
        px(ctx, 9, 30 + bobY, 30, 2, boneD);

        // Đuôi rùa ngắn có gai vẩy nhẹ
        px(ctx, 21 + tailWag, 31 + bobY, 6, 6, skin);
        px(ctx, 22 + tailWag, 36 + bobY, 4, 4, skinD);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 3 : isWalkB ? -3 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      // Khi attack: vươn dài cổ ra khỏi mai đớp mỏ quặp cực mạnh!
      const atkX = isAtk ? 5 : (isBlink ? -1 : 0);

      // Hai chân bên xa (màu tối sâu)
      px(ctx, 13 - stride * 0.5, 30 + bobY, 6, 9, skinDeep);
      px(ctx, 26 + stride * 0.5, 30 + bobY, 6, 9, skinDeep);

      // Đuôi ngắn có gai bên trái
      px(ctx, 3, 27 + bobY, 7, 4, skinD);
      px(ctx, 2, 29 + bobY, 4, 3, skinDeep);

      // VÒM MAI PHÁO ĐÀI NGOẠI CỠ (+15% ĐIỂM NHẤN!)
      px(ctx, 8, 15 + bobY, 27, 14, skin);
      px(ctx, 11, 11 + bobY, 21, 6, skin);
      px(ctx, 15, 9 + bobY, 13, 3, skinL);
      // Gờ gai xương sống đỉnh mai (rõ ở Rùa Đực)
      if (isMale) {
        px(ctx, 15, 7 + bobY, 4, 3, bone);
        px(ctx, 22, 7 + bobY, 4, 3, bone);
        px(ctx, 28, 10 + bobY, 3, 3, bone);
      }
      // Các tấm giáp đa giác (scutes) ghép nổi khối sắc nét
      px(ctx, 11, 17 + bobY, 21, 2, skinDeep);
      px(ctx, 16, 12 + bobY, 2, 13, skinDeep);
      px(ctx, 25, 12 + bobY, 2, 13, skinDeep);
      px(ctx, 18, 13 + bobY, 6, 4, skinL);

      // Đai viền mai & yếm bụng xương cát dày chắc
      px(ctx, 7, 26 + bobY, 29, 5, bone);
      px(ctx, 9, 29 + bobY, 25, 3, boneD);

      // Hai chân trụ bọc vảy bên gần chắc nịch
      px(ctx, 11 + stride * 0.6, 29 + bobY, 7, 10, skin);
      px(ctx, 12 + stride * 0.6, 30 + bobY, 4, 5, skinL);
      px(ctx, 11 + stride * 0.6, 37 + bobY, 8, 3, claw);

      px(ctx, 25 - stride * 0.6, 29 + bobY, 7, 10, skin);
      px(ctx, 26 - stride * 0.6, 30 + bobY, 4, 5, skinL);
      px(ctx, 25 - stride * 0.6, 37 + bobY, 8, 3, claw);

      // Cổ dày & ĐẦU RÙA MỎ QUẶP (SNAPPING BEAK) vươn về bên phải
      px(ctx, 31 + atkX * 0.5, 22 + bobY, 8, 7, skinD);
      px(ctx, 35 + atkX, 18 + bobY, 10, 10, skin);
      px(ctx, 37 + atkX, 17 + bobY, 6, 2, skinL);

      // Mắt rùa sắc lẹm
      if (isBlink) {
        px(ctx, 39 + atkX, 21 + bobY, 3, 1, pal.eye);
      } else {
        px(ctx, 39 + atkX, 20 + bobY, 3, 3, pal.eyeWhite);
        px(ctx, 40 + atkX, 21 + bobY, 2, 2, pal.eye);
      }

      // Mỏ quặp sắc bén (há toạc cắn Cleave khi attack!)
      if (isAtk) {
        px(ctx, 42 + atkX, 22 + bobY, 5, 5, mouthIn);
        px(ctx, 42 + atkX, 20 + bobY, 5, 3, bone); // Mỏ trên quặp xuống
        px(ctx, 41 + atkX, 27 + bobY, 6, 3, bone); // Mỏ dưới há rộng
        px(ctx, 46 + atkX, 21 + bobY, 2, 5, gleam); // Vệt sáng mỏ đớp!
      } else {
        px(ctx, 42 + atkX, 22 + bobY, 4, 5, bone);
        px(ctx, 44 + atkX, 25 + bobY, 2, 2, boneD);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[GIANT_TURTLE_MODEL.id] = GIANT_TURTLE_MODEL;
})();