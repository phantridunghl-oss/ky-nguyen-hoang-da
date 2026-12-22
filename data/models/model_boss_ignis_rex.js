/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #48 (Đợt 9 — 5 Siêu Boss Huyền Thoại)
 * Siêu Boss: Hỏa Long Vương Ignis Rex (id: 'boss_ignis_rex') — Hệ Cạn | Siêu Boss Phế Tích Thép (Nguyên tố Lửa Fire)
 * Đặt file tại: data/models/model_boss_ignis_rex.js
 *
 * Đặc tả HD Pixel Art Siêu Boss (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 64x64 px (Siêu Boss Huyền Thoại) | 4 hướng x 6 frame cốt lõi -> 384x256px Sheet (~393KB RAM).
 * - Kích thước hiển thị lớn uy nghi: displayW/H = 120x120 px, touchRadius = 72 px.
 * - Silhouette đặc trưng: **Hộp sọ Hỏa Long Vương khổng lồ đội vương miện 4 sừng hắc diện thạch rực lửa vàng (#ffe04a)
 *   (+15% điểm nhấn)**, **hàng gai lưng dung nham** chạy dọc sống lưng xuống **chóp đuôi rực lửa**, thân Bạo Chúa rồng
 *   đỏ thẫm (#cf2a1b) nứt khe dung nham ở ngực & vai, cặp đùi cơ bắp đồ sộ với 3 móng hắc diện thạch.
 * - Tư thế attack: Chúi thân rướn cổ há ngoác bộ hàm rồng lộ lõi hỏa diệm trắng-vàng bùng cháy, phóng lửa ngay muzzleAnchor.
 * - Tư thế ko_down: Đổ nghiêng thân rồng khổng lồ, mắt nhắm tắt lửa, khe dung nham & đuôi lửa nguội thành than tro.
 * - Đầy đủ touchRadius (72px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng chuẩn xác để bắn kỹ năng Boss.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const BOSS_IGNIS_REX_MODEL = {
    id: 'boss_ignis_rex',
    name: 'Hỏa Long Vương Ignis Rex',
    habitat: 'land',
    frameW: 64,
    frameH: 64,
    displayW: 120,
    displayH: 120,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Siêu Boss Hỏa Long Vương đồ sộ, bán kính chạm lớn ~24%)
    touchRadius: 72,

    // Điểm neo chuẩn 4 hướng cho Boss (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -64 },
      up:    { x: 0,   y: -66 },
      left:  { x: -34, y: -60 },
      right: { x: 34,  y: -60 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -46 },
      up:    { x: 0,  y: -46 },
      left:  { x: 4,  y: -46 },
      right: { x: -4, y: -46 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -56 },
      left:  { x: -48, y: -46 },
      right: { x: 48,  y: -46 }
    },
    // Khai báo muzzleAnchor chính xác ngay vòm hàm phun lửa để game.js bắn kỹ năng Boss (cầu lửa / hơi thở dung nham)!
    muzzleAnchor: {
      down:  { x: 0,   y: -32 },
      up:    { x: 0,   y: -62 },
      left:  { x: -54, y: -46 },
      right: { x: 54,  y: -46 }
    },

    /**
     * Vẽ 1 frame vào cell 64x64 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const scale = pal.base;        // Vảy Hỏa Long đỏ thẫm (#cf2a1b)
      const scaleD = pal.dark;       // Bóng vảy đậm
      const scaleDeep = pal.deep;    // Chi xa & họng sâu tối
      const scaleL = pal.light;      // Cạnh vảy đỏ sáng
      const obsidian = '#2c1e24';    // Đá hắc diện thạch cháy sém (sừng, gai lưng, móng)
      const magma = pal.accent;      // Dung nham vàng rực (#ffe04a)
      const orange = '#ff6a1a';      // Lửa cam chuyển sắc
      const core = '#ffffff';        // Lõi hỏa diệm trắng chói

      const isPulse = frameName === 'idle_b';
      const isStepA = frameName === 'walk_a';
      const isStepB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI BẠI TRẬN / GỤC NGÃ (KO_DOWN) =========
      // Thân rồng khổng lồ đổ nghiêng, khe dung nham & đuôi lửa nguội thành than xám đỏ, mắt nhắm tối
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(64, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi rồng duỗi bên trái & chóp than nguội
        px(ctx, 2, 41, 16, 6, scaleDeep);
        px(ctx, 2, 40, 5, 4, '#473034');

        // Hàng gai hắc diện thạch lưng tắt lửa
        px(ctx, 18, 28, 4, 5, obsidian);
        px(ctx, 24, 26, 4, 6, obsidian);
        px(ctx, 30, 27, 4, 5, obsidian);

        // Thân Hỏa Long đổ nghiêng & cặp đùi khổng lồ gập rũ
        px(ctx, 14, 32, 27, 16, scale);
        px(ctx, 16, 32, 23, 3, scaleL);
        px(ctx, 15, 44, 25, 4, scaleD);
        px(ctx, 22, 37, 10, 4, '#592924'); // Khe dung nham nguội
        px(ctx, 18, 47, 10, 8, scaleDeep);
        px(ctx, 30, 47, 10, 8, scaleD);

        // Đầu Hỏa Long Vương gục bên phải, vương miện sừng đen & mắt nhắm tắt
        px(ctx, 38, 31, 18, 14, scale);
        px(ctx, 40, 31, 14, 3, obsidian);
        px(ctx, 37, 25, 4, 7, obsidian);
        px(ctx, 42, 24, 4, 8, obsidian);
        px(ctx, 45, 35, 5, 2, '#1d1418'); // Mắt nhắm tắt lửa
        px(ctx, 47, 40, 9, 4, scaleDeep); // Khe hàm hé
        px(ctx, 48, 40, 2, 2, '#b8a898');
        px(ctx, 52, 40, 2, 2, '#b8a898');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const bobY = isPulse ? 1 : (isStepA || isStepB ? -1 : 0);
        const legL = isStepA ? -3 : (isStepB ? 3 : 0);
        const legR = isStepA ? 3 : (isStepB ? -3 : 0);
        const glow = isAtk || isPulse ? core : magma;

        // Hàng gai lưng hắc diện thạch & chóp lửa đỉnh gáy
        px(ctx, 29, 3 + bobY, 6, 8, obsidian);
        px(ctx, 30, 2 + bobY, 4, 6, orange);
        px(ctx, 31, 3 + bobY, 2, 3, glow);

        // Thân Bạo Chúa Rồng đồ sộ & LÒ DUNG NHAM NỨT SÁNG GIỮA NGỰC
        px(ctx, 17, 22 + bobY, 30, 22, scale);
        px(ctx, 19, 22 + bobY, 26, 5, scaleL);
        px(ctx, 18, 39 + bobY, 28, 5, scaleD);
        // Khe dung nham ngực & 2 vai hắc diện thạch
        px(ctx, 14, 23 + bobY, 5, 8, obsidian); px(ctx, 15, 25 + bobY, 2, 4, orange);
        px(ctx, 45, 23 + bobY, 5, 8, obsidian); px(ctx, 47, 25 + bobY, 2, 4, orange);
        px(ctx, 25, 31 + bobY, 14, 9, obsidian);
        px(ctx, 27, 32 + bobY, 10, 7, orange);
        px(ctx, 29, 34 + bobY, 6, 3, glow);

        // Cặp tay trước 2 vuốt rồng sắc nóng
        px(ctx, 14, 33 + bobY, 6, 6, scaleD);
        px(ctx, 13, 38 + bobY, 5, 4, magma);
        px(ctx, 44, 33 + bobY, 6, 6, scaleD);
        px(ctx, 46, 38 + bobY, 5, 4, magma);

        // Cặp đùi cơ bắp đồ sộ & 3 móng hắc diện thạch
        px(ctx, 15, 41 + bobY + legL, 11, 16, scale);
        px(ctx, 16, 42 + bobY + legL, 8, 4, scaleL);
        px(ctx, 18, 47 + bobY + legL, 3, 5, orange);
        px(ctx, 14, 55 + bobY + legL, 12, 4, obsidian);
        px(ctx, 15, 57 + bobY + legL, 3, 2, magma);
        px(ctx, 22, 57 + bobY + legL, 3, 2, magma);

        px(ctx, 38, 41 + bobY + legR, 11, 16, scale);
        px(ctx, 40, 42 + bobY + legR, 8, 4, scaleL);
        px(ctx, 43, 47 + bobY + legR, 3, 5, orange);
        px(ctx, 38, 55 + bobY + legR, 12, 4, obsidian);
        px(ctx, 39, 57 + bobY + legR, 3, 2, magma);
        px(ctx, 46, 57 + bobY + legR, 3, 2, magma);

        // HỘP SỌ HỎA LONG VƯƠNG KHỔNG LỒ & VƯƠNG MIỆN 4 SỪNG RỰC LỬA (+15% ĐIỂM NHẤN!)
        const hy = 10 + bobY + (isAtk ? 2 : 0);
        // 4 sừng vương miện hắc diện thạch rực lửa vàng
        px(ctx, 14, hy - 5, 5, 9, obsidian); px(ctx, 15, hy - 6, 3, 5, magma);
        px(ctx, 21, hy - 7, 4, 9, obsidian); px(ctx, 22, hy - 7, 2, 5, orange);
        px(ctx, 39, hy - 7, 4, 9, obsidian); px(ctx, 40, hy - 7, 2, 5, orange);
        px(ctx, 45, hy - 5, 5, 9, obsidian); px(ctx, 46, hy - 6, 3, 5, magma);

        // Khối hộp sọ vuông dày bọc giáp hắc diện thạch
        px(ctx, 18, hy, 28, 16, scale);
        px(ctx, 20, hy, 24, 4, obsidian);
        px(ctx, 28, hy + 2, 8, 4, orange);
        // Đôi mắt lửa bùng sáng
        px(ctx, 20, hy + 6, 7, 4, obsidian);
        px(ctx, 21, hy + 7, 5, 2, magma); px(ctx, 22, hy + 7, 2, 1, core);
        px(ctx, 37, hy + 6, 7, 4, obsidian);
        px(ctx, 38, hy + 7, 5, 2, magma); px(ctx, 40, hy + 7, 2, 1, core);

        // Bộ hàm Hỏa Long & Lõi hỏa diệm phun lửa ngay muzzleAnchor!
        const jawOpen = isAtk ? 8 : (isPulse ? 3 : 2);
        px(ctx, 21, hy + 14, 22, 3 + jawOpen, scaleDeep);
        if (isAtk) {
          px(ctx, 23, hy + 15, 18, 6, orange);
          px(ctx, 26, hy + 16, 12, 5, magma);
          px(ctx, 29, hy + 17, 6, 4, core);
        }
        // Răng nanh trắng sắc nhọn
        px(ctx, 22, hy + 14, 3, 3, core);
        px(ctx, 28, hy + 14, 2, 3, core);
        px(ctx, 34, hy + 14, 2, 3, core);
        px(ctx, 39, hy + 14, 3, 3, core);
        px(ctx, 22, hy + 16 + jawOpen, 20, 4, scaleD);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const bobY = isPulse ? 1 : (isStepA || isStepB ? -1 : 0);
        const legL = isStepA ? -3 : (isStepB ? 3 : 0);
        const legR = isStepA ? 3 : (isStepB ? -3 : 0);
        const tailSway = isStepA ? -4 : (isStepB ? 4 : 0);
        const glow = isAtk || isPulse ? core : magma;

        // Vương miện 4 sừng rực lửa & lóe hơi thở lửa phía trên khi attack
        px(ctx, 14, 6 + bobY, 5, 9, obsidian); px(ctx, 15, 5 + bobY, 3, 5, magma);
        px(ctx, 45, 6 + bobY, 5, 9, obsidian); px(ctx, 46, 5 + bobY, 3, 5, magma);
        px(ctx, 21, 9 + bobY, 22, 12, scale);
        px(ctx, 23, 9 + bobY, 18, 4, obsidian);
        if (isAtk) {
          px(ctx, 26, 2 + bobY, 12, 6, orange);
          px(ctx, 28, 3 + bobY, 8, 4, magma);
          px(ctx, 30, 3 + bobY, 4, 3, core);
        }

        // Thân lưng Hỏa Long rộng lớn & HÀNG GAI DUNG NHAM DỌC SỐNG LƯNG
        px(ctx, 16, 19 + bobY, 32, 23, scale);
        px(ctx, 18, 20 + bobY, 28, 5, scaleL);
        px(ctx, 28, 17 + bobY, 8, 24, obsidian);
        px(ctx, 30, 18 + bobY, 4, 6, magma); px(ctx, 31, 19 + bobY, 2, 3, glow);
        px(ctx, 30, 26 + bobY, 4, 6, orange);
        px(ctx, 30, 34 + bobY, 4, 6, magma);

        // Cặp đùi sau đồ sộ
        px(ctx, 15, 39 + bobY + legL, 11, 16, scale);
        px(ctx, 14, 53 + bobY + legL, 12, 4, obsidian);
        px(ctx, 38, 39 + bobY + legR, 11, 16, scale);
        px(ctx, 38, 53 + bobY + legR, 12, 4, obsidian);

        // Đuôi rồng nặng & CHÓP ĐUÔI RỰC LỬA PHÍA DƯỚI
        px(ctx, 27 + Math.round(tailSway * 0.5), 40 + bobY, 10, 10, scaleD);
        px(ctx, 28 + tailSway, 48 + bobY, 8, 9, orange);
        px(ctx, 29 + tailSway, 51 + bobY, 6, 8, magma);
        px(ctx, 31 + tailSway, 53 + bobY, 2, 4, glow);
        return;
      }

      // ========= 4. HƯỚNG NGANG (LEFT & RIGHT — LẬT GƯƠNG ĐỐI XỨNG) =========
      if (dir === 'right') {
        ctx.translate(64, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isPulse ? 1 : (isStepA || isStepB ? -1 : 0);
      const atkX = isAtk ? -2 : 0;
      const strideA = isStepA ? -4 : (isStepB ? 4 : (isAtk ? -2 : 0));
      const strideB = isStepA ? 4 : (isStepB ? -4 : (isAtk ? 2 : 0));
      const tailWag = isStepA ? -2 : (isStepB ? 2 : 0);
      const glow = isAtk || isPulse ? core : magma;

      // Đùi xa (màu tối tạo chiều sâu 2.5D)
      px(ctx, 31 + strideB, 39 + bobY, 10, 18, scaleDeep);
      px(ctx, 28 + strideB, 55 + bobY, 13, 4, obsidian);

      // ĐUÔI RỒNG NẶNG & CHÓP ĐUÔI RỰC LỬA HỎA LONG BÊN PHẢI (giữ x <= 62 cho outline 1px)
      px(ctx, 42, 31 + bobY + Math.round(tailWag * 0.5), 9, 9, scaleD);
      px(ctx, 49, 32 + bobY + tailWag, 8, 7, scale);
      // Chóp lửa bùng cháy cuối đuôi
      px(ctx, 54, 29 + bobY + tailWag, 7, 10, orange);
      px(ctx, 56, 30 + bobY + tailWag, 5, 7, magma);
      px(ctx, 57, 32 + bobY + tailWag, 3, 3, glow);

      // HÀNG GAI LƯNG HẮC DIỆN THẠCH PHUN TRÀO DUNG NHAM (+15% ĐIỂM NHẤN!)
      px(ctx, 26, 17 + bobY, 5, 7, obsidian); px(ctx, 27, 16 + bobY, 3, 5, magma);
      px(ctx, 33, 18 + bobY, 5, 7, obsidian); px(ctx, 34, 17 + bobY, 3, 5, orange);
      px(ctx, 40, 21 + bobY, 5, 7, obsidian); px(ctx, 41, 20 + bobY, 3, 5, magma);
      px(ctx, 46, 26 + bobY, 4, 6, obsidian); px(ctx, 47, 26 + bobY, 2, 4, orange);

      // THÂN BẠO CHÚA RỒNG ĐỒ SỘ & KHE DUNG NHAM NGỰC/SƯỜN
      px(ctx, 20, 23 + bobY, 26, 19, scale);
      px(ctx, 22, 23 + bobY, 22, 4, scaleL);
      px(ctx, 21, 38 + bobY, 24, 4, scaleD);
      // Khe dung nham rực sáng chạy dọc sườn
      px(ctx, 25, 28 + bobY, 15, 6, obsidian);
      px(ctx, 26, 29 + bobY, 13, 4, orange);
      px(ctx, 28, 30 + bobY, 9, 2, glow);

      // Đùi gần khổng lồ cơ bắp & 3 móng hắc diện thạch
      px(ctx, 32 + strideA, 35 + bobY, 12, 22, scale);
      px(ctx, 34 + strideA, 36 + bobY, 8, 5, scaleL);
      px(ctx, 36 + strideA, 43 + bobY, 3, 7, orange);
      px(ctx, 29 + strideA, 55 + bobY, 15, 4, obsidian);
      px(ctx, 28 + strideA, 56 + bobY, 3, 3, magma);

      // Tay trước 2 vuốt rồng sắc nóng
      px(ctx, 17, 33 + bobY, 7, 5, scaleD);
      px(ctx, 14, 37 + bobY, 5, 4, magma);

      // CỔ VẠM VỠ & HỘP SỌ HỎA LONG VƯƠNG ĐỘI VƯƠNG MIỆN 4 SỪNG HƯỚNG TRÁI (giữ x >= 2 khi atkX = -2)
      const jawDrop = isAtk ? 7 : (isPulse ? 2 : 0);
      px(ctx, 17 + atkX, 19 + bobY, 9, 11, scaleD);
      px(ctx, 18 + atkX, 20 + bobY, 7, 5, scale);

      // Vương miện sừng hắc diện thạch rực lửa vút ngược trên đỉnh hộp sọ
      px(ctx, 15 + atkX, 7  + bobY, 5, 9, obsidian); px(ctx, 16 + atkX, 6  + bobY, 3, 5, magma);
      px(ctx, 21 + atkX, 9  + bobY, 6, 9, obsidian); px(ctx, 23 + atkX, 8  + bobY, 3, 5, orange);

      // Hộp sọ Hỏa Long vuông dày hướng TRÁI
      px(ctx, 4 + atkX, 15 + bobY, 18, 11, scale);
      px(ctx, 6 + atkX, 15 + bobY, 15, 3, obsidian);
      // Mắt lửa rực sáng sắc lạnh
      px(ctx, 11 + atkX, 18 + bobY, 6, 4, obsidian);
      px(ctx, 11 + atkX, 19 + bobY, 5, 2, magma);
      px(ctx, 12 + atkX, 19 + bobY, 2, 1, core);

      // Bộ hàm Hỏa Long & Lõi hỏa diệm phun lửa ngay muzzleAnchor khi attack!
      px(ctx, 5 + atkX, 25 + bobY, 14, 3 + jawDrop, scaleDeep);
      if (isAtk) {
        px(ctx, 7 + atkX, 26 + bobY, 9, 5, orange);
        px(ctx, 2, 24 + bobY, 6, 7, orange);
        px(ctx, 2, 25 + bobY, 5, 5, magma);
        px(ctx, 1, 26 + bobY, 4, 3, core);
      }
      // Răng nanh trắng trên & dưới
      px(ctx, 5 + atkX, 25 + bobY, 2, 3, core);
      px(ctx, 9 + atkX, 25 + bobY, 2, 3, core);
      px(ctx, 13 + atkX, 25 + bobY, 2, 3, core);
      px(ctx, 6 + atkX, 26 + bobY + jawDrop, 2, 2, core);
      px(ctx, 10 + atkX, 26 + bobY + jawDrop, 2, 2, core);
      px(ctx, 14 + atkX, 26 + bobY + jawDrop, 2, 2, core);
      // Hàm dưới
      px(ctx, 6 + atkX, 28 + bobY + jawDrop, 13, 4, scaleD);
      px(ctx, 7 + atkX, 29 + bobY + jawDrop, 11, 2, scale);
    }
  };

  window.CUSTOM_CREATURE_MODELS['boss_ignis_rex'] = BOSS_IGNIS_REX_MODEL;
})();