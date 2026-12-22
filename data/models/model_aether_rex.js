/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #45 (Cuối Đợt 8 — Quân Đoàn Cơ Khí Mecha)
 * Loài: Aether-Rex (id: 'aether_rex') — Hệ Cạn | Tier 3 Mecha Apex (⚙ Hack EMP, Bạo Chúa Cơ Khí Pháo Laser RANGED)
 * Đặt file tại: data/models/model_aether_rex.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 56x56 px (Tier 3 Mecha King Apex) | 4 hướng x 6 frame cốt lõi -> 336x224px Sheet (~300KB RAM).
 * - Silhouette đặc trưng: **Hộp sọ Bạo Chúa cơ khí vuông dày cỡ đại (+15% điểm nhấn)** gắn kính visor chiến thuật
 *   hồng tím (#ff52e5), **pháo Laser Aether hạng nặng gắn vai/lưng (laserCannon)** có ray thép tụ sáng, **lò phản ứng
 *   ngực Aether**, hàng gai tản nhiệt lưng phát sáng, cặp tay trước 2 vuốt cơ khí tí hon, cặp đùi piston giáp titan xanh
 *   navy (#354966) và đuôi cơ khí nặng cân bằng, viền đen 1px cực sắc.
 * - Tư thế attack: Chúi thân khóa mục tiêu, há ngoác hàm thủy lực đồng thời kích hoạt nòng pháo Laser Aether lóe tia trắng-hồng ngay muzzleAnchor.
 * - Tư thế ko_down: Đổ nghiêng sập nguồn EMP, pháo laser, lò phản ứng ngực, gai lưng & kính visor tắt tối hoàn toàn.
 * - Đầy đủ touchRadius (54px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng căn đúng nòng pháo laser.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const AETHER_REX_MODEL = {
    id: 'aether_rex',
    name: 'Aether-Rex',
    habitat: 'land',
    frameW: 56,
    frameH: 56,
    displayW: 88,
    displayH: 88,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Bạo Chúa Cơ Khí đồ sộ nhất Đợt 8, bán kính chạm rộng ~24%)
    touchRadius: 54,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -46 },
      up:    { x: 0,   y: -46 },
      left:  { x: -24, y: -43 },
      right: { x: 24,  y: -43 }
    },
    // Điểm yên buồng lái bọc giáp ngay sau cổ & cụm pháo laser chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -33 },
      up:    { x: 0,  y: -33 },
      left:  { x: 3,  y: -33 },
      right: { x: -3, y: -33 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -39 },
      left:  { x: -34, y: -32 },
      right: { x: 34,  y: -32 }
    },
    // Khai báo muzzleAnchor chính xác ngay đầu nòng pháo Laser Aether / cửa hàm cho game.js!
    muzzleAnchor: {
      down:  { x: 0,   y: -22 },
      up:    { x: 0,   y: -43 },
      left:  { x: -38, y: -32 },
      right: { x: 38,  y: -32 }
    },

    /**
     * Vẽ 1 frame vào cell 56x56 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hull = pal.base;          // Giáp titan xanh navy đậm (#354966 hoặc biến thể)
      const hullD = pal.dark;         // Khung sườn tối
      const hullDeep = pal.deep;      // Khớp piston xa & khoang hàm tối sâu
      const hullL = pal.light;        // Mặt vát kim loại sáng
      const steel = '#a5bfd9';        // Viền thép sắc nét & răng cưa titan
      const neon = pal.accent;        // Pháo laser Aether, visor & lõi ngực hồng tím (#ff52e5)
      const neonD = pal.accentDark;   // Đường dẫn năng lượng đậm
      const core = '#ffffff';         // Lõi chùm tia laser trắng tinh
      const ventCyan = '#38ebff';     // Khe tản nhiệt & cảm biến phụ xanh băng

      const isScan = frameName === 'idle_b';
      const isStepA = frameName === 'walk_a';
      const isStepB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
      // Đổ nghiêng thân giáp nặng, nòng pháo laser, lò phản ứng ngực, gai lưng & kính visor tắt tối
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(56, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi giáp nặng duỗi bên trái
        px(ctx, 2, 36, 13, 5, hullDeep);
        px(ctx, 5, 35, 8, 2, hullD);

        // Hàng gai tản nhiệt lưng & pháo laser tắt nguồn
        px(ctx, 17, 24, 3, 4, '#243140');
        px(ctx, 22, 23, 3, 5, '#243140');
        px(ctx, 27, 21, 11, 5, hullD);      // Thân pháo laser lưng tắt tối
        px(ctx, 35, 22, 5, 2, '#1d2733');   // Đầu nòng pháo tắt

        // Thân giáp Bạo Chúa đổ nghiêng & cặp đùi piston gập rũ
        px(ctx, 13, 28, 23, 14, hull);
        px(ctx, 15, 28, 19, 3, hullL);
        px(ctx, 14, 38, 21, 4, hullD);
        px(ctx, 16, 41, 8, 7, hullDeep);
        px(ctx, 26, 41, 8, 7, hullD);
        px(ctx, 27, 46, 7, 2, steel);
        // Tay trước tí hon buông thõng
        px(ctx, 34, 37, 5, 3, hullD);

        // Hộp sọ Bạo Chúa vuông dày lớn & kính visor tắt tối bên phải
        px(ctx, 35, 27, 15, 12, hull);
        px(ctx, 37, 27, 11, 3, steel);
        px(ctx, 41, 29, 5, 2, '#17202b'); // Kính visor tắt nguồn
        px(ctx, 42, 34, 8, 3, hullDeep);  // Khe hàm hé
        px(ctx, 43, 34, 2, 2, steel);
        px(ctx, 47, 34, 2, 2, steel);
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const bobY = isScan ? 1 : (isStepA || isStepB ? -1 : 0);
        const legL = isStepA ? -2 : (isStepB ? 2 : 0);
        const legR = isStepA ? 2 : (isStepB ? -2 : 0);

        // HÀNG GAI TẢN NHIỆT LƯNG & CỤM PHÁO LASER AETHER GẮN VAI LƯNG
        px(ctx, 26, 4 + bobY, 4, 7, hullD);
        px(ctx, 27, 5 + bobY, 2, 5, neon);
        // Hai ống pháo laser gắn 2 bên vai hướng thẳng về phía trước!
        px(ctx, 12, 11 + bobY, 6, 9, hullD);
        px(ctx, 13, 12 + bobY, 4, 6, steel);
        px(ctx, 14, 15 + bobY, 2, 4, isAtk ? core : neon);
        px(ctx, 38, 11 + bobY, 6, 9, hullD);
        px(ctx, 39, 12 + bobY, 4, 6, steel);
        px(ctx, 40, 15 + bobY, 2, 4, isAtk ? core : neon);

        // Thân giáp đồ sộ & LÒ PHẢN ỨNG AETHER Ở NGỰC
        px(ctx, 16, 18 + bobY, 24, 20, hull);
        px(ctx, 18, 18 + bobY, 20, 4, hullL);
        px(ctx, 22, 27 + bobY, 12, 8, hullD);
        px(ctx, 24, 29 + bobY, 8, 4, neon);
        px(ctx, 26, 30 + bobY, 4, 2, isAtk || isScan ? core : neon);

        // Cặp tay trước 2 vuốt cơ khí tí hon kinh điển
        px(ctx, 14, 29 + bobY, 5, 5, hullD);
        px(ctx, 13, 33 + bobY, 4, 3, steel);
        px(ctx, 37, 29 + bobY, 5, 5, hullD);
        px(ctx, 39, 33 + bobY, 4, 3, steel);

        // Cặp đùi piston hạng nặng & 3 móng thép khổng lồ
        px(ctx, 14, 35 + bobY + legL, 9, 15, hull);
        px(ctx, 15, 36 + bobY + legL, 7, 4, steel);
        px(ctx, 17, 41 + bobY + legL, 3, 5, neonD);
        px(ctx, 13, 48 + bobY + legL, 10, 3, hullDeep);
        px(ctx, 14, 49 + bobY + legL, 2, 2, steel);
        px(ctx, 20, 49 + bobY + legL, 2, 2, steel);

        px(ctx, 33, 35 + bobY + legR, 9, 15, hull);
        px(ctx, 34, 36 + bobY + legR, 7, 4, steel);
        px(ctx, 36, 41 + bobY + legR, 3, 5, neonD);
        px(ctx, 33, 48 + bobY + legR, 10, 3, hullDeep);
        px(ctx, 34, 49 + bobY + legR, 2, 2, steel);
        px(ctx, 40, 49 + bobY + legR, 2, 2, steel);

        // HỘP SỌ BẠO CHÚA CƠ KHÍ VUÔNG DÀY KHỔNG LỒ (+15% ĐIỂM NHẤN!)
        const hy = 9 + bobY + (isAtk ? 2 : 0);
        px(ctx, 17, hy, 22, 14, hull);
        px(ctx, 19, hy, 18, 3, steel);
        // Gờ mày giáp góc cạnh phát sáng viền laser
        px(ctx, 17, hy + 2, 6, 3, hullL);
        px(ctx, 33, hy + 2, 6, 3, hullL);
        px(ctx, 27, hy + 2, 2, 2, ventCyan);
        // Kính mắt visor hồng tím chiến thuật sắc lạnh
        px(ctx, 18, hy + 5, 7, 3, hullDeep);
        px(ctx, 19, hy + 6, 5, 2, neon);
        px(ctx, 20, hy + 6, 2, 1, core);
        px(ctx, 31, hy + 5, 7, 3, hullDeep);
        px(ctx, 32, hy + 6, 5, 2, neon);
        px(ctx, 34, hy + 6, 2, 1, core);

        // Bộ hàm nghiền thép tích hợp nòng phóng Laser Aether
        const jawOpen = isAtk ? 7 : (isScan ? 3 : 2);
        px(ctx, 19, hy + 12, 18, 3 + jawOpen, hullDeep);
        if (isAtk) {
          // Lõi chùm tia laser tụ sáng rực giữa hàm & 2 nòng vai
          px(ctx, 22, hy + 13, 12, 5, neon);
          px(ctx, 25, hy + 14, 6, 4, core);
          px(ctx, 13, 18 + bobY, 4, 3, core);
          px(ctx, 39, 18 + bobY, 4, 3, core);
        }
        // Răng cưa titan trên & dưới
        px(ctx, 20, hy + 12, 2, 3, core);
        px(ctx, 24, hy + 12, 2, 3, steel);
        px(ctx, 30, hy + 12, 2, 3, steel);
        px(ctx, 34, hy + 12, 2, 3, core);
        px(ctx, 20, hy + 14 + jawOpen, 16, 4, hullD);
        px(ctx, 22, hy + 15 + jawOpen, 12, 2, hull);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const bobY = isScan ? 1 : (isStepA || isStepB ? -1 : 0);
        const legL = isStepA ? -2 : (isStepB ? 2 : 0);
        const legR = isStepA ? 2 : (isStepB ? -2 : 0);
        const tailSway = isStepA ? -3 : (isStepB ? 3 : 0);

        // Đỉnh hộp sọ Bạo Chúa phía trên & lóe tia laser khi attack
        px(ctx, 19, 7 + bobY, 18, 11, hull);
        px(ctx, 21, 7 + bobY, 14, 3, steel);
        if (isAtk) {
          px(ctx, 24, 3 + bobY, 8, 4, neon);
          px(ctx, 26, 3 + bobY, 4, 3, core);
        }

        // 2 ụ pháo Laser Aether gắn vai hướng lên trên
        px(ctx, 12, 12 + bobY, 6, 10, hullD);
        px(ctx, 13, 9 + bobY, 4, 5, steel);
        px(ctx, 14, 8 + bobY, 2, 3, isAtk ? core : neon);

        px(ctx, 38, 12 + bobY, 6, 10, hullD);
        px(ctx, 39, 9 + bobY, 4, 5, steel);
        px(ctx, 40, 8 + bobY, 2, 3, isAtk ? core : neon);

        // Thân giáp lưng rộng & sống lưng gắn gai tản nhiệt hồng tím
        px(ctx, 16, 17 + bobY, 24, 20, hull);
        px(ctx, 18, 18 + bobY, 20, 4, hullL);
        px(ctx, 26, 16 + bobY, 4, 19, hullD);
        px(ctx, 27, 17 + bobY, 2, 5, neon);
        px(ctx, 27, 24 + bobY, 2, 5, neon);
        px(ctx, 27, 31 + bobY, 2, 4, ventCyan);

        // Cặp đùi piston sau đồ sộ
        px(ctx, 14, 34 + bobY + legL, 9, 15, hull);
        px(ctx, 15, 35 + bobY + legL, 6, 3, steel);
        px(ctx, 13, 47 + bobY + legL, 10, 3, hullDeep);

        px(ctx, 33, 34 + bobY + legR, 9, 15, hull);
        px(ctx, 35, 35 + bobY + legR, 6, 3, steel);
        px(ctx, 33, 47 + bobY + legR, 10, 3, hullDeep);

        // Đuôi giáp nặng cân bằng ở giữa
        px(ctx, 24 + Math.round(tailSway * 0.5), 35 + bobY, 8, 9, hullD);
        px(ctx, 25 + tailSway, 42 + bobY, 6, 10, hull);
        px(ctx, 27 + tailSway, 43 + bobY, 2, 8, neonD);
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
      const tailWag = isStepA ? -1 : (isStepB ? 1 : 0);

      // Đùi xa (màu sẫm tạo chiều sâu 2.5D)
      px(ctx, 27 + strideB, 34 + bobY, 8, 15, hullDeep);
      px(ctx, 25 + strideB, 47 + bobY, 10, 3, '#17212c');

      // Đuôi giáp nặng giữ thăng bằng bên phải (giữ x <= 54 cho outline 1px)
      px(ctx, 37, 27 + bobY + tailWag, 8, 8, hullD);
      px(ctx, 43, 28 + bobY + tailWag, 7, 6, hull);
      px(ctx, 49, 29 + bobY + tailWag, 5, 4, steel);
      px(ctx, 40, 29 + bobY + tailWag, 9, 2, neonD);

      // Hàng gai tản nhiệt lưng phát sáng
      px(ctx, 29, 17 + bobY, 4, 5, hullD); px(ctx, 30, 17 + bobY, 2, 4, neon);
      px(ctx, 34, 19 + bobY, 4, 5, hullD); px(ctx, 35, 19 + bobY, 2, 4, neon);

      // THÂN GIÁP BẠO CHÚA HẠNG NẶNG & LÒ PHẢN ỨNG NGỰC
      px(ctx, 18, 21 + bobY, 22, 16, hull);
      px(ctx, 20, 21 + bobY, 18, 4, hullL);
      px(ctx, 19, 33 + bobY, 20, 4, hullD);
      // Tấm giáp sườn + lõi lò phản ứng ngực Aether
      px(ctx, 22, 25 + bobY, 12, 7, hullD);
      px(ctx, 23, 26 + bobY, 10, 2, steel);
      px(ctx, 24, 29 + bobY, 8, 2, neon);
      px(ctx, 20, 26 + bobY, 2, 5, ventCyan);

      // Cặp đùi piston gần cơ bắp đồ sộ & 3 móng thép
      px(ctx, 28 + strideA, 30 + bobY, 10, 19, hull);
      px(ctx, 29 + strideA, 31 + bobY, 7, 5, steel);
      px(ctx, 32 + strideA, 38 + bobY, 3, 6, neonD);
      px(ctx, 26 + strideA, 47 + bobY, 12, 3, hullDeep);
      px(ctx, 25 + strideA, 48 + bobY, 3, 2, steel);

      // Cặp tay trước 2 vuốt cơ khí tí hon kinh điển
      px(ctx, 15, 29 + bobY, 6, 4, hullD);
      px(ctx, 13, 32 + bobY, 4, 3, steel);
      px(ctx, 12, 33 + bobY, 2, 2, neon);

      // PHÁO LASER AETHER HẠNG NẶNG GẮN VAI/LƯNG CHĨA THẲNG HƯỚNG TRÁI!
      px(ctx, 18 + atkX, 11 + bobY, 14, 7, hullD);
      px(ctx, 20 + atkX, 11 + bobY, 11, 3, steel);
      px(ctx, 11 + atkX, 12 + bobY, 9, 5, hull);    // Nòng ray pháo vươn ra trên đầu
      px(ctx, 12 + atkX, 13 + bobY, 14, 2, neon);   // Mạch tụ laser dọc thân pháo
      if (isAtk) {
        px(ctx, 8 + atkX, 12 + bobY, 4, 4, core);   // Chớp tụ năng lượng đầu nòng pháo vai
      }

      // CỔ BỌC GIÁP VẠM VỠ & HỘP SỌ BẠO CHÚA VUÔNG DÀY KHỔNG LỒ (+15% ĐIỂM NHẤN!)
      const jawDrop = isAtk ? 6 : (isScan ? 2 : 0);
      px(ctx, 15 + atkX, 18 + bobY, 8, 9, hullD);
      px(ctx, 16 + atkX, 19 + bobY, 6, 4, hull);

      // Khối hộp sọ vuông dày hướng TRÁI (giữ x >= 2 khi atkX = -2)
      px(ctx, 4 + atkX, 15 + bobY, 15, 9, hull);
      px(ctx, 5 + atkX, 15 + bobY, 13, 3, steel);
      // Kính mắt visor chiến thuật hồng tím rực sáng
      px(ctx, 10 + atkX, 17 + bobY, 6, 3, hullDeep);
      px(ctx, 10 + atkX, 18 + bobY, 5, 2, neon);
      px(ctx, 11 + atkX, 18 + bobY, 2, 1, core);
      px(ctx, 6 + atkX, 17 + bobY, 2, 1, ventCyan); // Cảm biến mũi

      // Khoang hàm nghiền thép tích hợp nòng phóng Laser Aether
      px(ctx, 5 + atkX, 23 + bobY, 12, 3 + jawDrop, hullDeep);
      if (isAtk) {
        // Lõi tụ chùm tia laser Aether cực mạnh trong vòm hàm & tia lóe ngay muzzleAnchor!
        px(ctx, 7 + atkX, 24 + bobY, 7, 4, neon);
        px(ctx, 8 + atkX, 25 + bobY, 5, 2, core);
        px(ctx, 1, 24 + bobY, 4, 3, core);
        px(ctx, 2, 23 + bobY, 3, 5, neon);
      }
      // Hàng răng cưa titan trên
      px(ctx, 5 + atkX, 23 + bobY, 2, 3, core);
      px(ctx, 8 + atkX, 23 + bobY, 2, 3, steel);
      px(ctx, 11 + atkX, 23 + bobY, 2, 3, core);
      px(ctx, 14 + atkX, 23 + bobY, 2, 2, steel);
      // Hàm dưới thủy lực & răng cưa dưới
      px(ctx, 6 + atkX, 24 + bobY + jawDrop, 2, 2, steel);
      px(ctx, 9 + atkX, 24 + bobY + jawDrop, 2, 2, core);
      px(ctx, 12 + atkX, 24 + bobY + jawDrop, 2, 2, steel);
      px(ctx, 6 + atkX, 26 + bobY + jawDrop, 11, 4, hullD);
      px(ctx, 7 + atkX, 27 + bobY + jawDrop, 9, 2, hull);
    }
  };

  window.CUSTOM_CREATURE_MODELS['aether_rex'] = AETHER_REX_MODEL;
})();