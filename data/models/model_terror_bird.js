/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #32 (Mở màn Đợt 7 — Chúa Tể Bầu Trời & Rồng Nguyên Tố)
 * Loài: Chim Khủng Bố (id: 'terror_bird') — Hệ Không/Lượn | Tier 1 (Sát Thủ Mỏ Rìu, Chạy Nước Rút & Lượn Ngắn)
 * Đặt file tại: data/models/model_terror_bird.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 44x44 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 264x176px Sheet (~185KB RAM).
 * - Silhouette đặc trưng: **Chiếc mỏ rìu quặp khổng lồ (+15% vũ khí)** màu vàng ngà sắc bén (#f7d894),
 *   **chùm mào lông đầu vút ngược**, thân phủ lông nâu đồng tầng (#8f5e3b) có **đôi cánh lông vỗ lượn**
 *   (walk_a/walk_b) và **đôi chân đà điểu cơ bắp 3 vuốt cong sắc lẹm**, viền đen 1px sắc nét nổi bật trên Mobile.
 * - Chi tiết giới tính: Con Đực (♂) chùm mào lông đầu & chùm lông đuôi vàng ngà vút dài rực rỡ hơn;
 *   Con Cái (♀) mào lông gọn thanh, dáng chạy lướt nhẹ nhàng.
 * - Tư thế attack: Xòe đôi cánh giữ thăng bằng, vươn cổ bửa mạnh mỏ rìu sắc lẹm kèm vệt sáng chém.
 * - Đầy đủ touchRadius (38px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const TERROR_BIRD_MODEL = {
    id: 'terror_bird',
    name: 'Chim Khủng Bố',
    habitat: 'air',
    frameW: 44,
    frameH: 44,
    displayW: 62,
    displayH: 62,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 1 sát thủ chạy & lượn nhanh, bán kính chạm rộng ~25%)
    touchRadius: 38,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -38 },
      left:  { x: -13, y: -36 },
      right: { x: 13,  y: -36 }
    },
    // Điểm yên cưỡi trên lưng lông êm ngay sau cổ chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -25 },
      up:    { x: 0,  y: -25 },
      left:  { x: 2,  y: -25 },
      right: { x: -2, y: -25 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -35 },
      left:  { x: -21, y: -31 },
      right: { x: 21,  y: -31 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ mỏ rìu
    muzzleAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -36 },
      left:  { x: -23, y: -31 },
      right: { x: 23,  y: -31 }
    },

    /**
     * Vẽ 1 frame vào cell 44x44 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const plum = pal.base;          // Lông nâu đồng ấm (#8f5e3b hoặc màu đột biến/nguyên tố)
      const plumD = pal.dark;         // Bóng lớp lông cánh đậm
      const plumDeep = pal.deep;      // Chân xa & gốc cánh tối sâu
      const plumL = pal.light;        // Highlight sống cánh & cổ
      const belly = pal.belly;        // Lông ức sáng cát
      const beak = pal.accent;        // Mỏ rìu, mào đầu & lông đuôi vàng ngà (#f7d894)
      const beakD = pal.accentDark;   // Gờ mỏ đậm sắc
      const gleam = '#ffffff';        // Sống lưỡi mỏ rìu & vệt chém trắng
      const legCol = '#c79a52';       // Ống chân vảy chim săn mồi
      const claw = '#241c1b';         // Vuốt cong sắc tối
      const mouthIn = '#731e2c';      // Khoang miệng đỏ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isRunA = frameName === 'walk_a';
      const isRunB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ nằm nghiêng hẳn sang bên, chân dài duỗi ngang, cánh xòe bệt, mỏ rìu hé mở, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(44, 0);
          ctx.scale(-1, 1);
        }
        // Chùm lông đuôi rũ bên trái
        px(ctx, 2, 26, 8, 5, plumD);
        px(ctx, 1, 25, 5, 3, beak);

        // Đôi chân dài duỗi ngang sát đất
        px(ctx, 12, 33, 12, 4, legCol);
        px(ctx, 22, 34, 4, 3, claw);

        // Thân lông vũ nằm nghiêng + cánh rũ bệt
        px(ctx, 9, 22, 18, 12, plum);
        px(ctx, 11, 21, 13, 3, plumL);
        px(ctx, 12, 25, 11, 6, plumD); // Cánh rũ
        px(ctx, 12, 31, 12, 3, belly);

        // Cổ & đầu gục sang phải + mào lông & mỏ rìu khổng lồ
        px(ctx, 25, 23, 6, 7, plum);
        px(ctx, 29, 21, 8, 9, plum);
        px(ctx, 26, 19, isMale ? 6 : 4, 3, beak); // Mào lông
        // Mỏ rìu khổng lồ hé mở
        px(ctx, 35, 22, 7, 5, beak);
        px(ctx, 39, 26, 3, 3, beakD); // Móc rìu
        px(ctx, 36, 27, 4, 2, mouthIn);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 31, 24, 2, 1, '#12141c');
        px(ctx, 33, 25, 1, 1, '#12141c');
        px(ctx, 31, 26, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isRunA ? -3 : isRunB ? 3 : 0;
        const legR = isRunA ? 3 : isRunB ? -3 : 0;
        const wingFlap = isRunA ? -2 : isRunB ? 2 : (isAtk ? -3 : 0);
        const bobY = (isRunA || isRunB) ? -1 : (isBlink ? 1 : 0);
        const chopY = isAtk ? 4 : 0;

        // Đôi chân chạy dài khỏe 2 bên
        px(ctx, 14, 29 + bobY + legL * 0.5, 5, 6, plumD);
        px(ctx, 15, 34 + bobY + legL, 3, 6, legCol);
        px(ctx, 13, 39 + bobY + legL, 6, 3, claw);

        px(ctx, 25, 29 + bobY + legR * 0.5, 5, 6, plumD);
        px(ctx, 26, 34 + bobY + legR, 3, 6, legCol);
        px(ctx, 25, 39 + bobY + legR, 6, 3, claw);

        // Đôi cánh lông vỗ lượn hai bên thân
        px(ctx, 6, 19 + bobY + wingFlap, 8, 9, plumD);
        px(ctx, 5, 21 + bobY + wingFlap, 5, 6, plum);
        px(ctx, 30, 19 + bobY + wingFlap, 8, 9, plumD);
        px(ctx, 34, 21 + bobY + wingFlap, 5, 6, plum);

        // Thân bầu dục lông dày & ức sáng
        px(ctx, 13, 18 + bobY, 18, 14, plum);
        px(ctx, 17, 21 + bobY, 10, 10, belly);

        // Cổ cơ bắp & đầu chim săn mồi
        px(ctx, 18, 12 + bobY + chopY * 0.4, 8, 9, plum);
        px(ctx, 16, 7 + bobY + chopY, 12, 10, plum);
        px(ctx, 18, 6 + bobY + chopY, 8, 2, plumL);
        // Chùm mào lông đầu dựng cao vàng ngà
        const crestH = isMale ? 5 : 3;
        px(ctx, 19, 6 - crestH + 1 + bobY + chopY, 6, crestH, beak);
        px(ctx, 20, 6 - crestH + bobY + chopY, 4, 2, gleam);

        // Đôi mắt sát thủ sắc lạnh
        if (isBlink) {
          px(ctx, 17, 11 + bobY + chopY, 3, 1, pal.eye);
          px(ctx, 24, 11 + bobY + chopY, 3, 1, pal.eye);
        } else {
          px(ctx, 17, 10 + bobY + chopY, 3, 3, pal.eyeWhite);
          px(ctx, 18, 11 + bobY + chopY, 2, 2, pal.eye);
          px(ctx, 24, 10 + bobY + chopY, 3, 3, pal.eyeWhite);
          px(ctx, 24, 11 + bobY + chopY, 2, 2, pal.eye);
        }

        // CHIẾC MỎ RÌU QUẶP KHỔNG LỒ CHÍNH GIỮA (+15% VŨ KHÍ!)
        if (isAtk) {
          px(ctx, 19, 13 + bobY + chopY, 6, 9, beak);
          px(ctx, 20, 14 + bobY + chopY, 4, 4, mouthIn);
          px(ctx, 21, 13 + bobY + chopY, 2, 9, gleam);
          px(ctx, 19, 22 + bobY + chopY, 6, 2, gleam); // Vệt sáng bổ mỏ rìu!
        } else {
          px(ctx, 19, 13 + bobY + chopY, 6, 8, beak);
          px(ctx, 21, 13 + bobY + chopY, 2, 6, gleam);
          px(ctx, 20, 20 + bobY + chopY, 4, 2, beakD); // Móc rìu nhọn
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isRunA ? -3 : isRunB ? 3 : 0;
        const legR = isRunA ? 3 : isRunB ? -3 : 0;
        const wingFlap = isRunA ? -2 : isRunB ? 2 : 0;
        const bobY = (isRunA || isRunB) ? -1 : 0;

        // Chùm mào lông vàng ngà & đầu phía trên
        const crestH = isMale ? 5 : 3;
        px(ctx, 19, 6 - crestH + 1 + bobY, 6, crestH, beak);
        px(ctx, 17, 7 + bobY, 10, 10, plum);
        px(ctx, 19, 6 + bobY, 6, 2, plumL);

        // Đôi chân chạy 2 bên
        px(ctx, 14, 29 + bobY + legL * 0.5, 5, 6, plumD);
        px(ctx, 15, 34 + bobY + legL, 3, 6, legCol);
        px(ctx, 13, 39 + bobY + legL, 6, 3, claw);

        px(ctx, 25, 29 + bobY + legR * 0.5, 5, 6, plumD);
        px(ctx, 26, 34 + bobY + legR, 3, 6, legCol);
        px(ctx, 25, 39 + bobY + legR, 6, 3, claw);

        // Đôi cánh lông vỗ 2 bên
        px(ctx, 6, 18 + bobY + wingFlap, 8, 9, plumD);
        px(ctx, 30, 18 + bobY + wingFlap, 8, 9, plumD);

        // Thân sau & chùm lông đuôi quạt vàng ngà
        px(ctx, 13, 17 + bobY, 18, 15, plum);
        px(ctx, 16, 16 + bobY, 12, 4, plumL);
        px(ctx, 17, 29 + bobY, 10, 6, plumD);
        px(ctx, 18, 33 + bobY, 8, isMale ? 5 : 3, beak);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(44, 0);
        ctx.scale(-1, 1);
      }

      const stride = isRunA ? 4 : isRunB ? -4 : 0;
      const bobY = (isRunA || isRunB) ? -1 : (isBlink ? 1 : 0);
      const wingLift = isRunA ? -4 : isRunB ? 2 : (isAtk ? -5 : 0);
      const atkX = isAtk ? 4 : 0;
      const atkY = isAtk ? 3 : 0;

      // Chân chạy bên xa (màu tối sâu)
      px(ctx, 17 - stride * 0.5, 27 + bobY, 5, 6, plumDeep);
      px(ctx, 18 - stride, 32 + bobY, 3, 7, plumDeep);
      px(ctx, 17 - stride, 38 + bobY, 6, 3, claw);

      // Chùm lông đuôi vểnh duyên dáng bên trái
      px(ctx, 4, 20 + bobY, 8, 6, plumD);
      px(ctx, 1, 18 + bobY, isMale ? 7 : 5, 4, beak);
      px(ctx, 2, 22 + bobY, 5, 3, plum);

      // Thân lông vũ săn chắc + ức sáng
      px(ctx, 10, 18 + bobY, 18, 13, plum);
      px(ctx, 13, 17 + bobY, 12, 3, plumL);
      px(ctx, 14, 28 + bobY, 12, 4, belly);

      // Cánh lông vũ bên gần (vỗ lượn rõ khi chạy hoặc xòe giữ thăng bằng khi attack!)
      px(ctx, 12, 18 + bobY + wingLift, 11, 8, plumD);
      px(ctx, 10, 19 + bobY + wingLift, 8, 5, plumL);
      px(ctx, 9, 22 + bobY + wingLift, 6, 3, beak); // Mút lông cánh sáng

      // Chân chạy bên gần (cơ đùi đà điểu + ống chân vàng + 3 vuốt cong sắc lẹm!)
      px(ctx, 16 + stride * 0.5, 25 + bobY, 6, 7, plum);
      px(ctx, 17 + stride, 31 + bobY, 4, 8, legCol);
      px(ctx, 16 + stride, 38 + bobY, 7, 3, claw);

      // Cổ chữ S vạm vỡ vươn cao
      px(ctx, 23 + atkX * 0.4, 11 + bobY + atkY * 0.5, 6, 13, plum);
      px(ctx, 26 + atkX * 0.4, 16 + bobY + atkY * 0.5, 3, 8, belly);

      // ĐẦU CHIM KHỦNG BỐ & CHÙM MÀO LÔNG VÚT NGƯỢC
      px(ctx, 24 + atkX, 6 + bobY + atkY, 9, 9, plum);
      px(ctx, 26 + atkX, 5 + bobY + atkY, 6, 2, plumL);
      // Chùm mào lông vàng ngà vút ra sau gáy
      const crestLen = isMale ? 8 : 5;
      px(ctx, 25 - crestLen + atkX, 5 + bobY + atkY, crestLen, 3, beak);
      px(ctx, 27 - crestLen + atkX, 4 + bobY + atkY, crestLen - 2, 2, gleam);

      // Mắt sát thủ
      if (isBlink) {
        px(ctx, 28 + atkX, 9 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 28 + atkX, 8 + bobY + atkY, 3, 3, pal.eyeWhite);
        px(ctx, 29 + atkX, 9 + bobY + atkY, 2, 2, pal.eye);
      }

      // CHIẾC MỎ RÌU QUẶP KHỔNG LỒ (+15% VŨ KHÍ — CHÉM XÉ CỰC NGẦU!)
      px(ctx, 32 + atkX, 7 + bobY + atkY, 9, 6, beak);
      px(ctx, 34 + atkX, 7 + bobY + atkY, 6, 2, gleam); // Sống mỏ sáng sắc
      px(ctx, 39 + atkX, 11 + bobY + atkY, 3, 4, beakD); // Móc rìu quặp xuống!
      if (isAtk) {
        // Há mỏ rìu bửa mạnh kèm vệt sáng chém!
        px(ctx, 32 + atkX, 12 + bobY + atkY, 7, 4, mouthIn);
        px(ctx, 31 + atkX, 15 + bobY + atkY, 8, 2, beakD);
        px(ctx, 41 + atkX, 9 + bobY + atkY, 2, 7, gleam); // Vệt sáng lưỡi mỏ rìu!
      } else {
        px(ctx, 32 + atkX, 12 + bobY + atkY, 7, 2, beakD);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[TERROR_BIRD_MODEL.id] = TERROR_BIRD_MODEL;
})();