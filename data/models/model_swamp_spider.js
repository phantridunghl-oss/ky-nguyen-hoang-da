/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #24 (Đợt 5 — Đầm Lầy & Thủy Sinh Cận Bờ)
 * Loài: Nhện Đầm Lầy (id: 'swamp_spider') — Hệ Nước/Đầm Lầy | Tier 1 (Bắn Độc Tầm Xa RANGED #8aff42, ⚥)
 * Đặt file tại: data/models/model_swamp_spider.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 44x44 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 264x176px Sheet (~185KB RAM).
 * - Silhouette đặc trưng: **Bụng nhện căng tròn mang hoa văn đồng hồ cát dạ quang xanh độc (+15% điểm nhấn, #9eff42)**
 *   trên nền vỏ kitin tím thẫm (#4f3859), **8 chân khớp nhọn chia đều 2 bên** bước so le mượt mà (walk_a/walk_b),
 *   cụm 4 mắt phát sáng xanh độc và cặp nanh kìm (chelicerae) rỉ độc sắc nét.
 * - Tư thế attack: Nhổm 2 chân trước lên cao, mở rộng cặp nanh tụ viên nọc độc phát sáng ngay tại muzzleAnchor.
 * - Tư thế ko_down: Lật ngửa bụng lên trời với 8 chân co quắp vào trong (dáng nhện xỉu/chết kinh điển cực dễ nhận biết).
 * - Đầy đủ touchRadius (38px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const SWAMP_SPIDER_MODEL = {
    id: 'swamp_spider',
    name: 'Nhện Đầm Lầy',
    habitat: 'water',
    frameW: 44,
    frameH: 44,
    displayW: 60,
    displayH: 60,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 1 thân nhện xòe chân rộng, bán kính chạm rộng ~25%)
    touchRadius: 38,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -29 },
      left:  { x: -16, y: -23 },
      right: { x: 16,  y: -23 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -23 },
      up:    { x: 0,  y: -23 },
      left:  { x: 2,  y: -23 },
      right: { x: -2, y: -23 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -28 },
      left:  { x: -21, y: -19 },
      right: { x: 21,  y: -19 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js bắn đạn độc #8aff42 chuẩn ngay cặp nanh!
    muzzleAnchor: {
      down:  { x: 0,   y: -13 },
      up:    { x: 0,   y: -30 },
      left:  { x: -23, y: -19 },
      right: { x: 23,  y: -19 }
    },

    /**
     * Vẽ 1 frame vào cell 44x44 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const shell = pal.base;         // Vỏ kitin tím thẫm (#4f3859 hoặc màu đột biến/nguyên tố)
      const shellD = pal.dark;        // Bóng khớp chân & bụng đậm
      const shellDeep = pal.deep;     // Chân xa & khe giáp tối sâu
      const shellL = pal.light;       // Highlight bóng vỏ kitin
      const venom = pal.accent;       // Đốm độc, cụm mắt & nọc dạ quang (#9eff42)
      const venomD = pal.accentDark;  // Viền đốm độc đậm
      const venomL = '#e6ffc7';       // Tâm nọc độc & ánh sáng trắng xanh
      const fang = '#221829';         // Nanh kìm đen sắc

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Lật ngửa bụng lên trời, 8 chân co quắp gập vào trong cực rõ ràng!
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(44, 0);
          ctx.scale(-1, 1);
        }
        // Bụng tròn lớn lật ngửa bên trái
        px(ctx, 7, 22, 16, 13, shell);
        px(ctx, 9, 21, 12, 3, shellL);
        px(ctx, 11, 25, 6, 4, venomD);
        px(ctx, 12, 26, 4, 2, venom);

        // Phần đầu-ngực nằm ngửa bên phải
        px(ctx, 22, 25, 11, 9, shellD);
        px(ctx, 24, 26, 7, 6, shell);
        // Cặp nanh kìm buông rũ
        px(ctx, 32, 28, 3, 4, fang);
        // Cụm mắt tắt tối
        px(ctx, 29, 27, 2, 1, '#12141c');
        px(ctx, 29, 30, 2, 1, '#12141c');

        // 4 cặp chân co quắp chĩa lên trời và gập móc vào trong
        for (let i = 0; i < 4; i++) {
          const lx = 15 + i * 5;
          px(ctx, lx, 16 + (i % 2), 3, 9, shellD);
          px(ctx, lx - 2, 14 + (i % 2), 4, 3, shellDeep);
        }
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const sA = isWalkA ? -2 : isWalkB ? 2 : 0;
        const sB = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const rearLift = isAtk ? -4 : 0; // Nhổm chân trước lên cao khi phun độc!

        // 4 cặp chân khớp nhọn 2 bên (trái & phải)
        // Cặp sau cùng (gập cao sau bụng)
        px(ctx, 6, 13 + bobY + sA, 6, 3, shellDeep);
        px(ctx, 4, 15 + bobY + sA, 3, 9, shellD);
        px(ctx, 32, 13 + bobY + sB, 6, 3, shellDeep);
        px(ctx, 37, 15 + bobY + sB, 3, 9, shellD);
        // Cặp giữa sau
        px(ctx, 4, 19 + bobY + sB, 7, 3, shellD);
        px(ctx, 2, 21 + bobY + sB, 3, 9, shellDeep);
        px(ctx, 33, 19 + bobY + sA, 7, 3, shellD);
        px(ctx, 39, 21 + bobY + sA, 3, 9, shellDeep);
        // Cặp giữa trước
        px(ctx, 5, 25 + bobY + sA, 7, 3, shell);
        px(ctx, 3, 27 + bobY + sA, 3, 8, shellD);
        px(ctx, 32, 25 + bobY + sB, 7, 3, shell);
        px(ctx, 38, 27 + bobY + sB, 3, 8, shellD);
        // Cặp trước cùng (nhổm cao uy hiếp khi attack!)
        px(ctx, 9, 28 + bobY + sB + rearLift, 5, 4, shell);
        px(ctx, 7, 31 + bobY + sB + rearLift, 3, 6, shellD);
        px(ctx, 30, 28 + bobY + sA + rearLift, 5, 4, shell);
        px(ctx, 34, 31 + bobY + sA + rearLift, 3, 6, shellD);

        // BỤNG NHỆN CĂNG TRÒN VỚI HOA VĂN ĐỒNG HỒ CÁT ĐỘC (+15% ĐIỂM NHẤN!)
        px(ctx, 13, 8 + bobY, 18, 15, shell);
        px(ctx, 16, 7 + bobY, 12, 3, shellL);
        // Hoa văn độc xanh dạ quang sắc nét trên lưng bụng
        px(ctx, 18, 10 + bobY, 8, 3, venom);
        px(ctx, 20, 13 + bobY, 4, 3, venomD);
        px(ctx, 19, 16 + bobY, 6, 3, venom);
        px(ctx, 20, 11 + bobY, 4, 1, venomL);

        // Phần đầu-ngực (cephalothorax) phía trước
        px(ctx, 15, 20 + bobY, 14, 11, shellD);
        px(ctx, 17, 21 + bobY, 10, 8, shell);

        // Cụm 4 mắt phát sáng xanh độc
        if (isBlink) {
          px(ctx, 17, 25 + bobY, 10, 1, venomD);
        } else {
          px(ctx, 17, 24 + bobY, 2, 2, venom);
          px(ctx, 20, 24 + bobY, 2, 3, venomL);
          px(ctx, 22, 24 + bobY, 2, 3, venomL);
          px(ctx, 25, 24 + bobY, 2, 2, venom);
        }

        // Cặp nanh kìm sắc nhọn & cầu nọc phát sáng khi phun độc!
        px(ctx, 17, 29 + bobY, 3, 5, fang);
        px(ctx, 24, 29 + bobY, 3, 5, fang);
        px(ctx, 18, 32 + bobY, 1, 2, venom);
        px(ctx, 25, 32 + bobY, 1, 2, venom);
        if (isAtk) {
          // Viên nọc độc sáng rực chuẩn bị bắn ngay tại muzzleAnchor!
          px(ctx, 19, 31 + bobY, 6, 6, venom);
          px(ctx, 21, 33 + bobY, 2, 2, venomL);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const sA = isWalkA ? -2 : isWalkB ? 2 : 0;
        const sB = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;

        // 4 cặp chân khớp 2 bên
        px(ctx, 8, 10 + bobY + sA, 6, 3, shellDeep);
        px(ctx, 6, 7 + bobY + sA, 3, 5, shellD);
        px(ctx, 30, 10 + bobY + sB, 6, 3, shellDeep);
        px(ctx, 35, 7 + bobY + sB, 3, 5, shellD);

        px(ctx, 5, 16 + bobY + sB, 7, 3, shellD);
        px(ctx, 3, 18 + bobY + sB, 3, 8, shellDeep);
        px(ctx, 32, 16 + bobY + sA, 7, 3, shellD);
        px(ctx, 38, 18 + bobY + sA, 3, 8, shellDeep);

        px(ctx, 5, 23 + bobY + sA, 7, 3, shell);
        px(ctx, 3, 25 + bobY + sA, 3, 9, shellD);
        px(ctx, 32, 23 + bobY + sB, 7, 3, shell);
        px(ctx, 38, 25 + bobY + sB, 3, 9, shellD);

        px(ctx, 8, 29 + bobY + sB, 6, 3, shell);
        px(ctx, 6, 31 + bobY + sB, 3, 7, shellD);
        px(ctx, 30, 29 + bobY + sA, 6, 3, shell);
        px(ctx, 35, 31 + bobY + sA, 3, 7, shellD);

        // Đầu-ngực phía trên
        px(ctx, 16, 11 + bobY, 12, 10, shellD);
        px(ctx, 18, 10 + bobY, 8, 3, shellL);

        // Bụng nhện lớn quay về sau với hoa văn đồng hồ cát độc rực rỡ!
        px(ctx, 12, 18 + bobY, 20, 17, shell);
        px(ctx, 15, 17 + bobY, 14, 3, shellL);
        px(ctx, 17, 21 + bobY, 10, 4, venom);
        px(ctx, 19, 25 + bobY, 6, 3, venomD);
        px(ctx, 18, 28 + bobY, 8, 4, venom);
        px(ctx, 20, 22 + bobY, 4, 2, venomL);
        // Núm nhả tơ phía cuối bụng
        px(ctx, 20, 34 + bobY, 4, 3, shellDeep);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(44, 0);
        ctx.scale(-1, 1);
      }

      const sA = isWalkA ? 3 : isWalkB ? -3 : 0;
      const sB = isWalkA ? -3 : isWalkB ? 3 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 2 : 0;
      const rearLift = isAtk ? -5 : 0; // Nhổm chân trước dựng lên khi bắn nọc!

      // 4 chân bên xa (màu tối sâu tạo chiều sâu 2.5D)
      px(ctx, 11 + sB * 0.5, 24 + bobY, 3, 10, shellDeep);
      px(ctx, 17 + sA * 0.5, 25 + bobY, 3, 10, shellDeep);
      px(ctx, 23 + sB * 0.5, 25 + bobY, 3, 10, shellDeep);
      px(ctx, 29 + sA * 0.5, 24 + bobY + rearLift, 3, 10, shellDeep);

      // BỤNG NHỆN CĂNG TRÒN LỚN BÊN TRÁI (+15% ĐIỂM NHẤN!)
      px(ctx, 5, 13 + bobY, 18, 15, shell);
      px(ctx, 8, 12 + bobY, 12, 3, shellL);
      // Hoa văn sọc độc dạ quang sắc nét trên bụng
      px(ctx, 9, 16 + bobY, 8, 3, venom);
      px(ctx, 11, 19 + bobY, 5, 3, venomD);
      px(ctx, 10, 22 + bobY, 7, 2, venom);
      px(ctx, 11, 16 + bobY, 4, 1, venomL);
      // Núm nhả tơ phía sau
      px(ctx, 3, 21 + bobY, 3, 4, shellD);

      // Phần đầu-ngực săn chắc nối bụng với nanh
      px(ctx, 21 + atkX * 0.5, 18 + bobY, 13, 11, shell);
      px(ctx, 23 + atkX * 0.5, 17 + bobY, 9, 2, shellL);

      // 4 chân khớp nhọn bên gần (gập khuỷu cao sắc nét, di chuyển so le mượt mà!)
      // Chân sau
      px(ctx, 11 + sA * 0.6, 21 + bobY, 4, 4, shellD);
      px(ctx, 7 + sA * 0.8, 24 + bobY, 4, 3, shell);
      px(ctx, 5 + sA, 26 + bobY, 3, 11, shellD);
      // Chân giữa sau
      px(ctx, 17 + sB * 0.6, 22 + bobY, 4, 4, shellD);
      px(ctx, 14 + sB * 0.8, 25 + bobY, 4, 3, shell);
      px(ctx, 13 + sB, 27 + bobY, 3, 11, shellD);
      // Chân giữa trước
      px(ctx, 23 + sA * 0.6, 22 + bobY, 4, 4, shellD);
      px(ctx, 22 + sA * 0.8, 25 + bobY, 4, 3, shell);
      px(ctx, 22 + sA, 27 + bobY, 3, 11, shellD);
      // Chân trước cùng (vươn cao uy hiếp khi phun độc attack!)
      px(ctx, 28 + sB * 0.4, 21 + bobY + rearLift * 0.6, 5, 4, shell);
      px(ctx, 31 + sB * 0.6, 23 + bobY + rearLift, 4, 4, shellD);
      px(ctx, 33 + sB * 0.8, 26 + bobY + rearLift, 3, 10, shellD);

      // Cụm mắt phát sáng xanh độc bên phải
      if (isBlink) {
        px(ctx, 29 + atkX, 21 + bobY, 4, 1, venomD);
      } else {
        px(ctx, 29 + atkX, 20 + bobY, 2, 2, venom);
        px(ctx, 32 + atkX, 20 + bobY, 2, 3, venomL);
        px(ctx, 30 + atkX, 23 + bobY, 2, 2, venom);
      }

      // Cặp nanh kìm sắc & cầu nọc độc sáng rực tại muzzleAnchor khi attack!
      px(ctx, 33 + atkX, 24 + bobY, 4, 5, fang);
      px(ctx, 35 + atkX, 27 + bobY, 2, 2, venom);
      if (isAtk) {
        px(ctx, 36 + atkX, 22 + bobY, 6, 6, venom);
        px(ctx, 38 + atkX, 24 + bobY, 2, 2, venomL);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[SWAMP_SPIDER_MODEL.id] = SWAMP_SPIDER_MODEL;
})();