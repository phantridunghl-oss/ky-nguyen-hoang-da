/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #44 (Đợt 8 — Quân Đoàn Cơ Khí Mecha)
 * Loài: Mecha-Spino (id: 'mecha_spino') — Hệ Nước/Lưỡng Cư | Tier 3 Mecha (⚙ Hack EMP, Cánh Buồm Hologram Plasma & Vuốt Thủy Lực)
 * Đặt file tại: data/models/model_mecha_spino.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 56x56 px (Tier 3 Giant Apex Mecha) | 4 hướng x 6 frame cốt lõi -> 336x224px Sheet (~300KB RAM).
 * - Silhouette đặc trưng: **Cánh buồm lưng vòm khổng lồ căng màng năng lượng hologram hồng tím (#ff7ef2) trên 5 nan thép
 *   (+15% điểm nhấn)**, **mõm cá sấu cơ khí thuôn dài** đầy răng nanh hợp kim kèm kính visor neon, **đôi tay trước 3 vuốt
 *   plasma sắc lẹm**, thân giáp titan xanh lục lam (#2b596e) và **đuôi vây chèo thủy lực** viền plasma.
 * - Tư thế attack: Vươn cổ há ngoác mõm cá sấu lộ lõi plasma trong họng kết hợp vung cặp vuốt plasma cào AOE, lóe tia trắng-hồng ngay muzzleAnchor.
 * - Tư thế ko_down: Đổ nghiêng sập nguồn EMP, màng cánh buồm hologram tắt hẳn chỉ còn khung nan thép tối, vuốt & kính visor tắt nguồn.
 * - Đầy đủ touchRadius (52px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const MECHA_SPINO_MODEL = {
    id: 'mecha_spino',
    name: 'Mecha-Spino',
    habitat: 'water',
    frameW: 56,
    frameH: 56,
    displayW: 86,
    displayH: 86,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Giant Apex Mecha thân dài buồm lớn, bán kính chạm rộng ~24%)
    touchRadius: 52,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -45 },
      up:    { x: 0,   y: -46 },
      left:  { x: -23, y: -41 },
      right: { x: 23,  y: -41 }
    },
    // Điểm yên buồng lái bọc giáp ngay phía trước cánh buồm plasma chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -34 },
      up:    { x: 0,  y: -34 },
      left:  { x: 4,  y: -34 },
      right: { x: -4, y: -34 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -38 },
      left:  { x: -34, y: -30 },
      right: { x: 34,  y: -30 }
    },
    // Khai báo muzzleAnchor chính xác ngay đầu mõm cá sấu cơ khí cho game.js
    muzzleAnchor: {
      down:  { x: 0,   y: -21 },
      up:    { x: 0,   y: -41 },
      left:  { x: -37, y: -30 },
      right: { x: 37,  y: -30 }
    },

    /**
     * Vẽ 1 frame vào cell 56x56 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hull = pal.base;          // Giáp titan xanh lục lam (#2b596e hoặc biến thể)
      const hullD = pal.dark;         // Khung sườn tối
      const hullDeep = pal.deep;      // Khớp piston xa & khoang hàm tối sâu
      const hullL = pal.light;        // Mặt vát kim loại sáng
      const steel = '#9cc0d4';        // Viền thép sắc nét & răng nanh hợp kim
      const neon = pal.accent;        // Cánh buồm hologram, vuốt & visor hồng tím (#ff7ef2)
      const neonD = pal.accentDark;   // Đường dẫn năng lượng đậm
      const core = '#ffffff';         // Lõi plasma trắng tinh
      const ventCyan = '#3de8ff';     // Khe tản nhiệt thủy lực xanh băng nhỏ

      const isScan = frameName === 'idle_b';
      const isStepA = frameName === 'walk_a';
      const isStepB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
      // Đổ nghiêng thân giáp, màng cánh buồm hologram tắt hẳn chỉ còn 5 nan khung thép tối & visor tắt nguồn
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(56, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi vây chèo tắt năng lượng bên trái
        px(ctx, 2, 35, 13, 5, hullDeep);
        px(ctx, 4, 34, 9, 2, '#223340');

        // 5 nan khung thép cánh buồm đã tắt màng hologram
        px(ctx, 16, 20, 2, 10, hullD);
        px(ctx, 20, 17, 2, 13, hullD);
        px(ctx, 24, 16, 2, 14, steel);
        px(ctx, 28, 17, 2, 13, hullD);
        px(ctx, 32, 20, 2, 10, hullD);

        // Thân giáp đổ nghiêng & cặp chân piston gập rũ
        px(ctx, 13, 29, 23, 13, hull);
        px(ctx, 15, 29, 19, 3, hullL);
        px(ctx, 14, 39, 21, 4, hullD);
        px(ctx, 16, 42, 7, 6, hullDeep);
        px(ctx, 26, 42, 7, 6, hullD);
        // Tay vuốt buông thõng tắt plasma
        px(ctx, 33, 38, 6, 4, hullD);
        px(ctx, 37, 40, 4, 3, '#334452');

        // Cổ & mõm cá sấu cơ khí dài tắt kính visor bên phải
        px(ctx, 34, 29, 6, 8, hullD);
        px(ctx, 38, 28, 14, 8, hull);
        px(ctx, 44, 30, 8, 5, hullD);
        px(ctx, 40, 29, 4, 2, '#17202b'); // Kính visor tắt nguồn
        px(ctx, 46, 34, 2, 2, steel);
        px(ctx, 49, 34, 2, 2, steel);
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const bobY = isScan ? 1 : (isStepA || isStepB ? -1 : 0);
        const legL = isStepA ? -2 : (isStepB ? 2 : 0);
        const legR = isStepA ? 2 : (isStepB ? -2 : 0);
        const clawLift = isAtk ? -4 : (isScan ? -1 : 0);

        // CÁNH BUỒM LƯNG HOLOGRAM HỒNG TÍM DỰNG CAO CHÍNH GIỮA (+15% ĐIỂM NHẤN!)
        px(ctx, 24, 3 + bobY, 8, 18, hullD);
        px(ctx, 25, 2 + bobY, 6, 17, neon);
        px(ctx, 27, 2 + bobY, 2, 16, isAtk || isScan ? core : neon);
        // Thanh khung nan thép giữ buồm
        px(ctx, 24, 9 + bobY, 8, 2, steel);
        px(ctx, 25, 14 + bobY, 6, 2, hullD);

        // Thân giáp cơ khí cao lớn & khe tản nhiệt thủy lực
        px(ctx, 17, 19 + bobY, 22, 19, hull);
        px(ctx, 19, 19 + bobY, 18, 4, hullL);
        px(ctx, 23, 25 + bobY, 10, 8, hullD);
        px(ctx, 25, 27 + bobY, 6, 3, ventCyan);

        // 2 chân sau piston hạng nặng
        px(ctx, 15, 36 + bobY + legL, 8, 14, hull);
        px(ctx, 16, 37 + bobY + legL, 6, 3, steel);
        px(ctx, 18, 41 + bobY + legL, 2, 5, neonD);
        px(ctx, 14, 48 + bobY + legL, 9, 3, hullDeep);

        px(ctx, 33, 36 + bobY + legR, 8, 14, hull);
        px(ctx, 34, 37 + bobY + legR, 6, 3, steel);
        px(ctx, 36, 41 + bobY + legR, 2, 5, neonD);
        px(ctx, 33, 48 + bobY + legR, 9, 3, hullDeep);

        // ĐÔI TAY TRƯỚC 3 VUỐT PLASMA HỒNG TÍM (vung cào AOE khi attack!)
        // Tay trái
        px(ctx, 10, 25 + bobY + clawLift, 8, 6, hullD);
        px(ctx, 8,  29 + bobY + clawLift, 6, 5, hull);
        px(ctx, 6,  33 + bobY + clawLift, 3, 6, neon);
        px(ctx, 9,  34 + bobY + clawLift, 3, 6, neon);
        px(ctx, 12, 33 + bobY + clawLift, 2, 5, neon);
        if (isAtk) px(ctx, 6, 36 + bobY + clawLift, 6, 2, core);
        // Tay phải
        px(ctx, 38, 25 + bobY + clawLift, 8, 6, hullD);
        px(ctx, 42, 29 + bobY + clawLift, 6, 5, hull);
        px(ctx, 47, 33 + bobY + clawLift, 3, 6, neon);
        px(ctx, 44, 34 + bobY + clawLift, 3, 6, neon);
        px(ctx, 42, 33 + bobY + clawLift, 2, 5, neon);
        if (isAtk) px(ctx, 44, 36 + bobY + clawLift, 6, 2, core);

        // ĐẦU & MÕM CÁ SẤU CƠ KHÍ THUÔN DÀI
        const hy = 13 + bobY + (isAtk ? 2 : 0);
        px(ctx, 20, hy, 16, 11, hull);
        px(ctx, 22, hy, 12, 3, steel);
        // Mào cảm biến giữa trán
        px(ctx, 27, hy - 2, 2, 4, neon);
        // Kính mắt visor hồng tím sắc lạnh
        px(ctx, 20, hy + 4, 5, 3, hullDeep);
        px(ctx, 21, hy + 5, 4, 2, neon);
        px(ctx, 22, hy + 5, 2, 1, core);
        px(ctx, 31, hy + 4, 5, 3, hullDeep);
        px(ctx, 31, hy + 5, 4, 2, neon);
        px(ctx, 32, hy + 5, 2, 1, core);

        // Mõm cá sấu hẹp thuôn xuống & bộ hàm răng nanh hợp kim
        const jawOpen = isAtk ? 6 : (isScan ? 2 : 1);
        px(ctx, 23, hy + 9, 10, 8, hull);
        px(ctx, 24, hy + 10, 8, 3, hullL);
        // Khoang miệng & lõi plasma khi attack
        px(ctx, 24, hy + 15, 8, 3 + jawOpen, hullDeep);
        if (isAtk) {
          px(ctx, 25, hy + 16, 6, 4, neon);
          px(ctx, 27, hy + 17, 2, 3, core);
        }
        // Răng nanh thép
        px(ctx, 24, hy + 15, 2, 2, core);
        px(ctx, 27, hy + 15, 2, 2, steel);
        px(ctx, 30, hy + 15, 2, 2, core);
        px(ctx, 24, hy + 17 + jawOpen, 8, 3, hullD);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const bobY = isScan ? 1 : (isStepA || isStepB ? -1 : 0);
        const legL = isStepA ? -2 : (isStepB ? 2 : 0);
        const legR = isStepA ? 2 : (isStepB ? -2 : 0);
        const tailSway = isStepA ? -3 : (isStepB ? 3 : 0);

        // Đỉnh đầu & mõm vươn lên phía trên
        px(ctx, 22, 8 + bobY, 12, 9, hull);
        px(ctx, 24, 6 + bobY, 8, 4, steel);
        if (isAtk) {
          px(ctx, 26, 3 + bobY, 4, 3, neon);
          px(ctx, 27, 3 + bobY, 2, 2, core);
        }

        // Đôi tay vuốt plasma vươn 2 bên
        px(ctx, 10, 21 + bobY, 8, 5, hullD);
        px(ctx, 7, 23 + bobY, 4, 5, neon);
        px(ctx, 38, 21 + bobY, 8, 5, hullD);
        px(ctx, 45, 23 + bobY, 4, 5, neon);

        // Thân giáp lưng rộng
        px(ctx, 16, 17 + bobY, 24, 20, hull);
        px(ctx, 18, 18 + bobY, 20, 4, hullL);

        // CÁNH BUỒM HOLOGRAM DỰNG THẲNG DỌC SỐNG LƯNG
        px(ctx, 24, 10 + bobY, 8, 23, hullD);
        px(ctx, 25, 11 + bobY, 6, 21, neon);
        px(ctx, 27, 11 + bobY, 2, 20, isAtk || isScan ? core : neon);
        px(ctx, 24, 16 + bobY, 8, 2, steel);
        px(ctx, 24, 24 + bobY, 8, 2, steel);

        // 2 chân sau piston hạng nặng
        px(ctx, 15, 34 + bobY + legL, 8, 14, hull);
        px(ctx, 16, 35 + bobY + legL, 5, 3, steel);
        px(ctx, 14, 46 + bobY + legL, 9, 3, hullDeep);

        px(ctx, 33, 34 + bobY + legR, 8, 14, hull);
        px(ctx, 35, 35 + bobY + legR, 5, 3, steel);
        px(ctx, 33, 46 + bobY + legR, 9, 3, hullDeep);

        // Đuôi vây chèo thủy lực quẫy nhịp phía sau
        px(ctx, 25 + Math.round(tailSway * 0.5), 35 + bobY, 6, 9, hullD);
        px(ctx, 26 + tailSway, 42 + bobY, 4, 10, hull);
        px(ctx, 27 + tailSway, 43 + bobY, 2, 9, neon);
        return;
      }

      // ========= 4. HƯỚNG NGANG (LEFT & RIGHT — LẬT GƯƠNG ĐỐI XỨNG) =========
      if (dir === 'right') {
        ctx.translate(56, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isScan ? 1 : (isStepA || isStepB ? -1 : 0);
      const atkX = isAtk ? -2 : 0;
      const strideA = isStepA ? -3 : (isStepB ? 3 : (isAtk ? -2 : 0));
      const strideB = isStepA ? 3 : (isStepB ? -3 : (isAtk ? 2 : 0));
      const tailWag = isStepA ? -2 : (isStepB ? 2 : 0);

      // Chân xa & Tay xa (tối hơn tạo chiều sâu 2.5D)
      px(ctx, 28 + strideB, 34 + bobY, 7, 15, hullDeep);
      px(ctx, 26 + strideB, 47 + bobY, 9, 3, '#17222b');
      px(ctx, 14 + atkX, 30 + bobY, 6, 5, hullDeep);
      px(ctx, 11 + atkX, 34 + bobY, 4, 4, neonD);

      // ĐUÔI VÂY CHÈO THỦY LỰC VIỀN PLASMA BÊN PHẢI (giữ x <= 54 cho outline 1px)
      px(ctx, 37, 29 + bobY + Math.round(tailWag * 0.4), 7, 7, hullD);
      px(ctx, 43, 30 + bobY + Math.round(tailWag * 0.7), 6, 6, hull);
      px(ctx, 48, 30 + bobY + tailWag, 6, 5, hull);
      // Màng vây chèo năng lượng trên-dưới đuôi
      px(ctx, 42, 26 + bobY + Math.round(tailWag * 0.7), 11, 4, neon);
      px(ctx, 45, 27 + bobY + Math.round(tailWag * 0.7), 7, 2, isAtk || isStepA || isStepB ? core : neon);
      px(ctx, 45, 35 + bobY + tailWag, 8, 3, neonD);

      // CÁNH BUỒM LƯNG VÒM HOLOGRAM HỒNG TÍM KHỔNG LỒ (+15% ĐIỂM NHẤN!)
      // Màng năng lượng vòm cao
      px(ctx, 19, 10 + bobY, 19, 13, neon);
      px(ctx, 21, 6 + bobY, 15, 16, neon);
      px(ctx, 24, 4 + bobY, 9, 17, neon);
      // Vùng lõi plasma sáng rực ở tâm cánh buồm
      px(ctx, 23, 8 + bobY, 11, 10, isAtk || isScan ? core : '#ffb8f8');
      px(ctx, 26, 6 + bobY, 5, 12, core);
      // 5 nan khung thép dọc đặc trưng Spinosaurus chia mảng sắc nét
      px(ctx, 20, 11 + bobY, 2, 11, hullD);
      px(ctx, 24, 6 + bobY, 2, 16, steel);
      px(ctx, 28, 5 + bobY, 2, 17, steel);
      px(ctx, 32, 7 + bobY, 2, 15, steel);
      px(ctx, 36, 11 + bobY, 2, 11, hullD);

      // THÂN GIÁP TITAN LƯỠNG CƯ & KHE TẢN NHIỆT THỦY LỰC
      px(ctx, 17, 21 + bobY, 23, 15, hull);
      px(ctx, 19, 21 + bobY, 19, 4, hullL);
      px(ctx, 18, 33 + bobY, 21, 4, hullD);
      // Tấm giáp sườn + khe tản nhiệt xanh băng
      px(ctx, 22, 25 + bobY, 12, 6, hullD);
      px(ctx, 23, 26 + bobY, 10, 2, steel);
      px(ctx, 24, 29 + bobY, 8, 2, ventCyan);

      // Chân sau gần hạng nặng (có khớp piston phát sáng & 3 móng thép)
      px(ctx, 29 + strideA, 32 + bobY, 8, 17, hull);
      px(ctx, 30 + strideA, 33 + bobY, 6, 4, steel);
      px(ctx, 32 + strideA, 38 + bobY, 2, 6, neonD);
      px(ctx, 27 + strideA, 47 + bobY, 10, 3, hullDeep);
      px(ctx, 26 + strideA, 48 + bobY, 3, 2, steel);

      // Tay trước gần 3 VUỐT PLASMA DÀI SẮC LẸM (vung lên cào AOE khi attack!)
      const armX = isAtk ? -4 : 0;
      const armY = isAtk ? -4 : 0;
      px(ctx, 16 + armX, 29 + bobY + armY, 7, 6, hull);
      px(ctx, 14 + armX, 33 + bobY + armY, 5, 5, hullD);
      // 3 vuốt plasma hồng tím-trắng
      px(ctx, 10 + armX, 34 + bobY + armY, 5, 2, neon);
      px(ctx, 9  + armX, 37 + bobY + armY, 6, 2, neon);
      px(ctx, 11 + armX, 40 + bobY + armY, 5, 2, neon);
      if (isAtk) {
        px(ctx, 7 + armX, 35 + bobY + armY, 4, 5, core);
      }

      // CỔ BỌC GIÁP & MÕM CÁ SẤU CƠ KHÍ THUÔN DÀI HƯỚNG TRÁI (giữ x >= 2 khi atkX = -2)
      const jawDrop = isAtk ? 5 : (isScan ? 2 : 0);
      px(ctx, 13 + atkX, 17 + bobY, 8, 9, hullD);
      px(ctx, 14 + atkX, 18 + bobY, 6, 4, hull);
      // Khối hộp sọ & mào cảm biến
      px(ctx, 9 + atkX, 14 + bobY, 10, 9, hull);
      px(ctx, 11 + atkX, 14 + bobY, 7, 2, steel);
      px(ctx, 7 + atkX, 13 + bobY, 3, 2, neon); // Mào cảm biến mũi
      // Kính visor hồng tím sắc lạnh
      px(ctx, 11 + atkX, 16 + bobY, 6, 3, hullDeep);
      px(ctx, 11 + atkX, 17 + bobY, 5, 2, neon);
      px(ctx, 12 + atkX, 17 + bobY, 2, 1, core);

      // Mõm cá sấu dài phía trên
      px(ctx, 4 + atkX, 17 + bobY, 9, 4, hull);
      px(ctx, 4 + atkX, 17 + bobY, 7, 2, steel);
      // Khoang hàm & răng nanh hợp kim
      px(ctx, 4 + atkX, 20 + bobY, 10, 3 + jawDrop, hullDeep);
      if (isAtk) {
        // Lõi plasma bùng sáng trong vòm họng + tia chớp tại đầu mõm (muzzleAnchor)
        px(ctx, 6 + atkX, 21 + bobY, 6, 3, neon);
        px(ctx, 7 + atkX, 22 + bobY, 4, 2, core);
        px(ctx, 2, 20 + bobY, 3, 2, core);
        px(ctx, 2, 23 + bobY, 3, 2, neon);
      }
      // Răng nanh trên
      px(ctx, 4 + atkX, 20 + bobY, 2, 2, core);
      px(ctx, 7 + atkX, 20 + bobY, 2, 2, steel);
      px(ctx, 10 + atkX, 20 + bobY, 2, 2, core);
      // Hàm dưới & răng nanh dưới
      px(ctx, 5 + atkX, 21 + bobY + jawDrop, 2, 2, steel);
      px(ctx, 8 + atkX, 21 + bobY + jawDrop, 2, 2, core);
      px(ctx, 5 + atkX, 23 + bobY + jawDrop, 10, 3, hullD);
      px(ctx, 6 + atkX, 24 + bobY + jawDrop, 8, 2, hull);
    }
  };

  window.CUSTOM_CREATURE_MODELS['mecha_spino'] = MECHA_SPINO_MODEL;
})();