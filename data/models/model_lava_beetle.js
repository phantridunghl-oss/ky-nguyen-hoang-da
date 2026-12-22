/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #11 (Đợt 2)
 * Loài: Bọ Dung Nham (id: 'lava_beetle') — Hệ Cạn | Tier 1 (Giáp Núi Lửa, ⚙ Vô tính)
 * Đặt file tại: data/models/model_lava_beetle.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: Bọ cánh cứng tê giác bọc giáp đá núi lửa dày vòm tròn, **sừng tê giác cong lớn
 *   (+15% điểm nhấn)** ở đầu mũi ánh chóp dung nham, mai cánh cứng đỏ thẫm (#a82c1d) xẻ rãnh nứt dung nham
 *   vàng rực (#ffd242), 6 chân giáp bước chắc khỏe, viền đen 1px sắc nét tách nền trên màn hình 6 inch.
 * - Tư thế attack: Húc bật sừng tê giác lên trước kèm hé rãnh mai cánh cứng lóe lõi dung nham trắng nóng.
 * - Đầy đủ touchRadius (35px), headAnchor, saddleAnchor, mouthAnchor cho 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const LAVA_BEETLE_MODEL = {
    id: 'lava_beetle',
    name: 'Bọ Dung Nham',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 54,
    displayH: 54,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (rộng hơn thân ~25% để dễ chạm chọn & ghim Ống nhòm)
    touchRadius: 35,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -26 },
      left:  { x: -13, y: -23 },
      right: { x: 13,  y: -23 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -16 },
      up:    { x: 0,  y: -16 },
      left:  { x: -1, y: -16 },
      right: { x: 1,  y: -16 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -13 },
      up:    { x: 0,   y: -22 },
      left:  { x: -19, y: -16 },
      right: { x: 19,  y: -16 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const shell = pal.base;         // Giáp đỏ dung nham thẫm (#a82c1d hoặc màu biến thể)
      const shellD = pal.dark;        // Bóng giáp đá núi lửa đậm
      const shellDeep = pal.deep;     // Đá hắc diện thạch sẫm
      const shellL = pal.light;       // Highlight vòm giáp
      const magma = pal.accent;       // Vân dung nham vàng rực (#ffd242)
      const magmaD = pal.accentDark;  // Dung nham cam sẫm (khi dịu/xỉu)
      const magmaHot = '#fff6c2';     // Lõi dung nham trắng nóng khi tấn công
      const ember = '#ff6a26';        // Viền cam lửa rãnh nứt

      const isPulse = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Nằm nghiêng bẹt sát đất, 6 chân giáp co quắp vào trong, vân dung nham hạ nhiệt sẫm dịu
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Chân giáp co quắp phía dưới
        px(ctx, 13, 35, 4, 4, shellDeep);
        px(ctx, 19, 35, 4, 4, shellDeep);
        px(ctx, 25, 35, 4, 4, shellDeep);

        // Vòm mai cánh cứng nằm nghiêng
        px(ctx, 8, 22, 24, 14, shell);
        px(ctx, 11, 20, 18, 4, shellL);
        px(ctx, 10, 32, 20, 4, shellD);
        // Rãnh nứt dung nham hạ nhiệt (cam sẫm thay vì vàng chói)
        px(ctx, 14, 23, 2, 7, magmaD);
        px(ctx, 21, 24, 3, 6, magmaD);

        // Đầu giáp & Sừng tê giác gục sát đất bên phải
        px(ctx, 30, 25, 9, 9, shellD);
        px(ctx, 37, 26, 7, 4, shellDeep);
        px(ctx, 41, 24, 3, 4, magmaD); // Đầu sừng hạ nhiệt
        // Mắt nhắm vạch tối
        px(ctx, 33, 28, 3, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legShift = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const atkPush = isAtk ? 3 : 0;

        // 3 cặp chân giáp chắc khỏe hai bên
        for (let i = 0; i < 3; i++) {
          const ly = 23 + i * 4 + bobY;
          const stepL = (i % 2 === 0 ? legShift : -legShift);
          const stepR = -stepL;
          px(ctx, 7, ly + stepL, 6, 3, shellD);
          px(ctx, 5, ly + 2 + stepL, 3, 4, shellDeep);
          px(ctx, 35, ly + stepR, 6, 3, shellD);
          px(ctx, 40, ly + 2 + stepR, 3, 4, shellDeep);
        }

        // Vòm mai cánh cứng đá núi lửa cao dày
        px(ctx, 12, 13 + bobY, 24, 19, shell);
        px(ctx, 15, 11 + bobY, 18, 4, shellL);
        px(ctx, 14, 29 + bobY, 20, 4, shellD);

        // Khe xẻ giữa mai + Vân dung nham nứt rực (hé sáng trắng nóng khi attack!)
        const slitW = isAtk ? 4 : 2;
        px(ctx, 24 - slitW / 2, 12 + bobY, slitW, 14, isAtk ? magmaHot : (isPulse ? magma : ember));
        px(ctx, 16, 17 + bobY, 5, 2, isPulse || isAtk ? magma : ember);
        px(ctx, 27, 17 + bobY, 5, 2, isPulse || isAtk ? magma : ember);
        px(ctx, 18, 22 + bobY, 3, 2, magma);
        px(ctx, 27, 22 + bobY, 3, 2, magma);

        // Khiên đầu giáp tối chắc chắn phía trước
        px(ctx, 15, 25 + bobY + atkPush, 18, 10, shellDeep);
        px(ctx, 17, 24 + bobY + atkPush, 14, 4, shellD);

        // Đôi mắt phát sáng vàng rực dưới khiên trán
        px(ctx, 17, 29 + bobY + atkPush, 3, 2, isPulse ? magmaHot : magma);
        px(ctx, 28, 29 + bobY + atkPush, 3, 2, isPulse ? magmaHot : magma);

        // SỪNG TÊ GIÁC CONG KHỔNG LỒ (+15% điểm nhấn) nhô thẳng phía trước!
        const hornY = isAtk ? -3 : 0;
        px(ctx, 21, 29 + bobY + atkPush + hornY, 6, 9, shellD);
        px(ctx, 22, 27 + bobY + atkPush + hornY, 4, 10, shellDeep);
        // Chóp sừng rực dung nham nóng chảy
        px(ctx, 22, 34 + bobY + atkPush + hornY, 4, 4, isAtk ? magmaHot : magma);
        px(ctx, 23, 37 + bobY + atkPush + hornY, 2, 2, ember);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legShift = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;

        // 3 cặp chân giáp hai bên
        for (let i = 0; i < 3; i++) {
          const ly = 21 + i * 4 + bobY;
          const stepL = (i % 2 === 0 ? legShift : -legShift);
          const stepR = -stepL;
          px(ctx, 7, ly + stepL, 6, 3, shellD);
          px(ctx, 5, ly + 2 + stepL, 3, 4, shellDeep);
          px(ctx, 35, ly + stepR, 6, 3, shellD);
          px(ctx, 40, ly + 2 + stepR, 3, 4, shellDeep);
        }

        // Sừng tê giác nhô cao phía trước đầu (trên màn hình)
        const hornUp = isAtk ? -3 : 0;
        px(ctx, 21, 6 + bobY + hornUp, 6, 8, shellDeep);
        px(ctx, 22, 4 + bobY + hornUp, 4, 4, isAtk ? magmaHot : magma);

        // Khiên cổ giáp
        px(ctx, 16, 12 + bobY, 16, 6, shellD);

        // Vòm mai cánh cứng lớn rực vân dung nham
        px(ctx, 12, 16 + bobY, 24, 21, shell);
        px(ctx, 15, 15 + bobY, 18, 4, shellL);
        px(ctx, 14, 34 + bobY, 20, 4, shellD);

        // Đường xẻ giữa 2 cánh cứng + vân dung nham đối xứng cực rõ
        const slitW = isAtk ? 4 : 2;
        px(ctx, 24 - slitW / 2, 16 + bobY, slitW, 19, isAtk ? magmaHot : (isPulse ? magma : ember));
        px(ctx, 15, 22 + bobY, 6, 2, magma);
        px(ctx, 27, 22 + bobY, 6, 2, magma);
        px(ctx, 16, 29 + bobY, 5, 2, isPulse || isAtk ? magmaHot : ember);
        px(ctx, 27, 29 + bobY, 5, 2, isPulse || isAtk ? magmaHot : ember);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const legShift = isWalkA ? 3 : isWalkB ? -3 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : 0;
      const atkX = isAtk ? 3 : 0;

      // Hàng chân bên xa (tối sâu)
      px(ctx, 14 - legShift, 32 + bobY, 4, 8, shellDeep);
      px(ctx, 22 + legShift, 32 + bobY, 4, 8, shellDeep);
      px(ctx, 29 - legShift, 32 + bobY, 4, 8, shellDeep);

      // VÒM MAI CÁNH CỨNG NÚI LỬA BỌC GIÁP DÀY
      const wingLift = isAtk ? -3 : 0;
      px(ctx, 7, 17 + bobY + wingLift, 24, 16, shell);
      px(ctx, 10, 14 + bobY + wingLift, 18, 5, shellL);
      px(ctx, 9, 30 + bobY, 22, 4, shellD);

      // Khe sáng lõi dung nham hé mở dưới mai khi attack!
      if (isAtk) {
        px(ctx, 11, 27 + bobY, 17, 4, magmaHot);
        px(ctx, 9, 28 + bobY, 19, 2, magma);
      }

      // Vân nứt dung nham vàng rực sắc nét trên mặt mai
      px(ctx, 12, 18 + bobY + wingLift, 3, 8, isPulse || isAtk ? magma : ember);
      px(ctx, 15, 22 + bobY + wingLift, 4, 2, magma);
      px(ctx, 21, 17 + bobY + wingLift, 3, 9, isAtk ? magmaHot : magma);
      px(ctx, 24, 20 + bobY + wingLift, 3, 2, ember);

      // 3 chân giáp bên gần chắc khỏe bước luân phiên
      px(ctx, 11 + legShift, 30 + bobY, 5, 10, shellD);
      px(ctx, 10 + legShift, 38 + bobY, 4, 3, shellDeep);
      px(ctx, 19 - legShift, 30 + bobY, 5, 10, shell);
      px(ctx, 18 - legShift, 38 + bobY, 4, 3, shellDeep);
      px(ctx, 27 + legShift, 30 + bobY, 5, 10, shell);
      px(ctx, 27 + legShift, 38 + bobY, 4, 3, shellDeep);

      // Khiên cổ & Đầu giáp đá hắc diện thạch
      px(ctx, 28 + atkX * 0.5, 20 + bobY, 10, 12, shellD);
      px(ctx, 30 + atkX * 0.5, 19 + bobY, 7, 4, shell);
      px(ctx, 33 + atkX * 0.5, 25 + bobY, 3, 2, isPulse || isAtk ? magmaHot : magma); // Mắt rực lửa

      // SỪNG TÊ GIÁC CONG LỚN (+15% điểm nhấn — húc bật cao khi attack!)
      const hornLift = isAtk ? -4 : (isPulse ? -1 : 0);
      px(ctx, 36 + atkX, 24 + bobY + hornLift * 0.5, 7, 5, shellDeep);
      px(ctx, 40 + atkX, 17 + bobY + hornLift, 5, 10, shellDeep);
      px(ctx, 39 + atkX, 14 + bobY + hornLift, 5, 5, isAtk ? magmaHot : magma);
      px(ctx, 41 + atkX, 15 + bobY + hornLift, 2, 3, ember);
      if (isAtk) {
        // Tia lửa húc sừng mảnh sắc nét
        px(ctx, 44 + atkX, 12 + bobY + hornLift, 2, 3, magmaHot);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[LAVA_BEETLE_MODEL.id] = LAVA_BEETLE_MODEL;
})();