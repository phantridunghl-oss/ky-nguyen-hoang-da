/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #41 (Đợt 8 — Quân Đoàn Cơ Khí Mecha)
 * Loài: Aether-Triceratops (id: 'aether_trike') — Hệ Cạn | Tier 3 Mecha (⚙ Hack EMP, Tank Khiên Vòm Aether & Húc 3 Sừng Plasma)
 * Đặt file tại: data/models/model_aether_trike.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 52x52 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 312x208px Sheet (~260KB RAM).
 * - Silhouette đặc trưng: **Khiên cổ cơ khí lục giác cỡ đại gắn 5 mắt phát khiên Aether xanh ngọc (#2ae8ff) (+15% điểm nhấn)**,
 *   **3 mũi sừng thép bọc lưỡi plasma phát sáng**, **lõi phát khiên vòm (domeShield) gắn lưng**, kính visor chiến thuật
 *   và thân 4 chân piston giáp titan xanh xám (#46617d) viền đen 1px sắc nét tách nền trên màn hình điện thoại 6 inch.
 * - Tư thế attack: Hạ thấp khiên cổ, gồng chân piston lao húc Cleave, 3 đầu sừng plasma lóe tia năng lượng trắng-xanh ngay muzzleAnchor.
 * - Tư thế ko_down: Sập nguồn EMP đổ nghiêng, toàn bộ mắt phát khiên Aether, lưỡi sừng plasma, lõi lưng & kính visor tắt tối hoàn toàn.
 * - Đầy đủ touchRadius (48px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const AETHER_TRIKE_MODEL = {
    id: 'aether_trike',
    name: 'Aether-Triceratops',
    habitat: 'land',
    frameW: 52,
    frameH: 52,
    displayW: 78,
    displayH: 78,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Mecha Tank thân lớn, bán kính chạm rộng ~25%)
    touchRadius: 48,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -38 },
      left:  { x: -22, y: -34 },
      right: { x: 22,  y: -34 }
    },
    // Điểm yên buồng lái bọc giáp ngay sau khiên cổ Aether chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 3,  y: -27 },
      right: { x: -3, y: -27 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -21 },
      up:    { x: 0,   y: -33 },
      left:  { x: -31, y: -24 },
      right: { x: 31,  y: -24 }
    },
    // Khai báo muzzleAnchor căn sát cụm 3 đầu sừng plasma / miệng phóng năng lượng cho game.js
    muzzleAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -39 },
      left:  { x: -36, y: -24 },
      right: { x: 36,  y: -24 }
    },

    /**
     * Vẽ 1 frame vào cell 52x52 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hull = pal.base;          // Giáp titan xanh xám (#46617d hoặc màu biến thể)
      const hullD = pal.dark;         // Khung giáp tối
      const hullDeep = pal.deep;      // Khớp piston xa & khe tản nhiệt tối
      const hullL = pal.light;        // Mặt vát giáp sáng
      const steel = '#a5bfd9';        // Viền thép sắc nét
      const neon = pal.accent;        // Năng lượng Aether xanh ngọc (#2ae8ff)
      const neonD = pal.accentDark;   // Đường dẫn năng lượng đậm
      const core = '#ffffff';         // Lõi plasma trắng tinh
      const amber = '#ffaa2b';        // Đèn trạng thái vàng cam nhỏ

      const isScan = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
      // Đổ nghiêng thân giáp nặng, tắt toàn bộ mắt khiên Aether, lưỡi sừng plasma & kính visor
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(52, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi giáp cơ khí duỗi bên trái
        px(ctx, 2, 35, 10, 5, hullDeep);
        px(ctx, 4, 36, 6, 2, hullD);

        // Thân giáp nặng đổ nghiêng & lõi khiên lưng tắt nguồn
        px(ctx, 10, 27, 25, 14, hull);
        px(ctx, 12, 27, 21, 3, hullL);
        px(ctx, 11, 37, 23, 4, hullD);
        // Bộ phát khiên vòm lưng tắt tối
        px(ctx, 17, 24, 11, 4, hullD);
        px(ctx, 19, 25, 7, 2, '#1f2b38');

        // 4 chân piston gập rũ
        px(ctx, 11, 40, 6, 7, hullDeep);
        px(ctx, 18, 41, 6, 7, hullD);
        px(ctx, 27, 40, 6, 7, hullD);
        px(ctx, 28, 45, 5, 2, steel);

        // Khiên cổ lục giác nghiêng tắt mắt phát sáng
        px(ctx, 31, 21, 9, 17, hullD);
        px(ctx, 32, 22, 6, 15, hull);
        px(ctx, 33, 21, 2, 2, '#1c2633');
        px(ctx, 37, 23, 2, 2, '#1c2633');
        px(ctx, 37, 34, 2, 2, '#1c2633');

        // Đầu, kính visor tắt & 3 sừng thép tắt plasma bên phải
        px(ctx, 36, 28, 10, 10, hull);
        px(ctx, 39, 30, 4, 2, '#18212c'); // Kính visor tắt nguồn
        px(ctx, 43, 35, 4, 3, hullDeep);  // Mỏ cơ khí
        // 3 sừng tắt năng lượng
        px(ctx, 43, 26, 7, 2, steel);
        px(ctx, 44, 29, 6, 2, '#3a4b5e');
        px(ctx, 46, 33, 4, 2, '#3a4b5e');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const bobY = isScan ? 1 : (isWalkA || isWalkB ? -1 : 0);
        const atkDrop = isAtk ? 3 : 0;
        const legL = isWalkA ? -2 : (isWalkB ? 2 : 0);
        const legR = isWalkA ? 2 : (isWalkB ? -2 : 0);

        // Thân sau & lõi phát khiên vòm trên lưng nhô lên sau khiên cổ
        px(ctx, 15, 19 + bobY, 22, 16, hullD);
        px(ctx, 17, 17 + bobY, 18, 5, hull);
        // Mô-đun phát khiên vòm Aether trên lưng
        px(ctx, 21, 13 + bobY, 10, 5, hullD);
        px(ctx, 23, 14 + bobY, 6, 3, neon);
        px(ctx, 25, 14 + bobY, 2, 2, isAtk || isScan ? core : neon);

        // 2 chân sau khuất hai bên
        px(ctx, 11, 32 + bobY - Math.round(legL * 0.5), 5, 12, hullDeep);
        px(ctx, 36, 32 + bobY - Math.round(legR * 0.5), 5, 12, hullDeep);

        // 2 chân trước piston hạng nặng có giáp gối & móng thép
        px(ctx, 13, 33 + bobY + legL, 7, 14, hull);
        px(ctx, 14, 34 + bobY + legL, 5, 3, steel);
        px(ctx, 15, 38 + bobY + legL, 2, 4, neonD); // Thanh piston phát sáng
        px(ctx, 13, 45 + bobY + legL, 7, 3, hullDeep);

        px(ctx, 32, 33 + bobY + legR, 7, 14, hull);
        px(ctx, 33, 34 + bobY + legR, 5, 3, steel);
        px(ctx, 35, 38 + bobY + legR, 2, 4, neonD);
        px(ctx, 32, 45 + bobY + legR, 7, 3, hullDeep);

        // Ngực giáp cơ khí + khe tản nhiệt lõi Aether
        px(ctx, 19, 32 + bobY, 14, 9, hullD);
        px(ctx, 22, 34 + bobY, 8, 3, neonD);

        // KHIÊN CỔ LỤC GIÁC AETHER CỠ ĐẠI (+15% ĐIỂM NHẤN!)
        const fy = 11 + bobY + atkDrop;
        px(ctx, 11, fy + 2, 30, 15, hullD);
        px(ctx, 9, fy + 5, 34, 10, hull);
        px(ctx, 13, fy, 26, 17, hull);
        px(ctx, 15, fy + 1, 22, 3, hullL);
        px(ctx, 13, fy + 4, 26, 10, hullD);
        // Hoa văn mạch Aether trên mặt khiên cổ
        px(ctx, 15, fy + 6, 4, 5, neonD);
        px(ctx, 33, fy + 6, 4, 5, neonD);
        px(ctx, 23, fy + 3, 6, 4, neon);
        px(ctx, 25, fy + 4, 2, 2, core);

        // 5 mắt phát khiên Aether viền đỉnh khiên cổ
        const nodeGlow = isAtk ? core : neon;
        px(ctx, 9,  fy + 6, 3, 3, neon);   px(ctx, 10, fy + 7, 1, 1, nodeGlow);
        px(ctx, 13, fy,     3, 3, neon);   px(ctx, 14, fy + 1, 1, 1, nodeGlow);
        px(ctx, 24, fy - 2, 4, 3, neon);   px(ctx, 25, fy - 1, 2, 1, core);
        px(ctx, 36, fy,     3, 3, neon);   px(ctx, 37, fy + 1, 1, 1, nodeGlow);
        px(ctx, 40, fy + 6, 3, 3, neon);   px(ctx, 41, fy + 7, 1, 1, nodeGlow);

        // Khối đầu bọc giáp & kính visor chiến thuật
        const hy = 21 + bobY + atkDrop;
        px(ctx, 17, hy, 18, 13, hull);
        px(ctx, 19, hy, 14, 3, steel);
        // Kính visor ngang phát sáng xanh ngọc
        px(ctx, 18, hy + 4, 16, 3, hullDeep);
        px(ctx, 19, hy + 5, 6, 2, neon);
        px(ctx, 27, hy + 5, 6, 2, neon);
        px(ctx, 21, hy + 5, 2, 1, core);
        px(ctx, 29, hy + 5, 2, 1, core);
        // Đèn trạng thái giữa trán
        px(ctx, 25, hy + 2, 2, 2, isAtk ? core : amber);

        // Mỏ cơ khí cứng cáp
        px(ctx, 21, hy + 10, 10, 7, hullD);
        px(ctx, 22, hy + 11, 8, 5, hull);
        px(ctx, 23, hy + 15, 6, 2, steel);

        // 3 SỪNG PLASMA AETHER (2 sừng trán dài chĩa trước + 1 sừng mũi trung tâm)
        const hornExt = isAtk ? 3 : 0;
        // Sừng trán trái
        px(ctx, 13, hy + 1, 5, 4, steel);
        px(ctx, 11, hy + 4, 4, 7 + hornExt, neon);
        px(ctx, 12, hy + 5, 2, 5 + hornExt, core);
        // Sừng trán phải
        px(ctx, 34, hy + 1, 5, 4, steel);
        px(ctx, 37, hy + 4, 4, 7 + hornExt, neon);
        px(ctx, 38, hy + 5, 2, 5 + hornExt, core);
        // Sừng mũi trung tâm
        px(ctx, 24, hy + 7, 4, 4, steel);
        px(ctx, 25, hy + 10, 2, 6 + hornExt, neon);
        px(ctx, 25, hy + 13 + hornExt, 2, 2, core);

        // Tia chớp plasma cực nét tại 3 đầu sừng khi húc attack (không vẽ aura tròn!)
        if (isAtk) {
          px(ctx, 10, hy + 14 + hornExt, 4, 2, core);
          px(ctx, 38, hy + 14 + hornExt, 4, 2, core);
          px(ctx, 24, hy + 17 + hornExt, 4, 2, core);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const bobY = isScan ? 1 : (isWalkA || isWalkB ? -1 : 0);
        const atkLift = isAtk ? -2 : 0;
        const legL = isWalkA ? -2 : (isWalkB ? 2 : 0);
        const legR = isWalkA ? 2 : (isWalkB ? -2 : 0);

        // 2 đầu sừng plasma vươn ra hai bên phía trước
        px(ctx, 9,  12 + bobY + atkLift, 5, 3, neon);
        px(ctx, 10, 12 + bobY + atkLift, 2, 2, core);
        px(ctx, 38, 12 + bobY + atkLift, 5, 3, neon);
        px(ctx, 40, 12 + bobY + atkLift, 2, 2, core);

        // Mặt sau KHIÊN CỔ LỤC GIÁC AETHER
        const fy = 10 + bobY + atkLift;
        px(ctx, 11, fy + 2, 30, 14, hullD);
        px(ctx, 13, fy, 26, 14, hull);
        px(ctx, 15, fy + 1, 22, 3, steel);
        // 5 mắt phát khiên viền đỉnh
        px(ctx, 10, fy + 5, 3, 3, neon);
        px(ctx, 14, fy,     3, 3, neon);
        px(ctx, 24, fy - 2, 4, 3, neon); px(ctx, 25, fy - 1, 2, 1, core);
        px(ctx, 35, fy,     3, 3, neon);
        px(ctx, 39, fy + 5, 3, 3, neon);

        // 2 chân trước khuất phía trên
        px(ctx, 11, 27 + bobY - Math.round(legL * 0.5), 5, 11, hullDeep);
        px(ctx, 36, 27 + bobY - Math.round(legR * 0.5), 5, 11, hullDeep);

        // Thân giáp lưng rộng + LÕI PHÁT KHIÊN VÒM AETHER TRUNG TÂM
        px(ctx, 14, 20 + bobY, 24, 18, hull);
        px(ctx, 16, 21 + bobY, 20, 4, hullL);
        px(ctx, 15, 34 + bobY, 22, 4, hullD);
        // Cụm lò phản ứng domeShield hình lục giác trên lưng
        px(ctx, 20, 21 + bobY, 12, 10, hullD);
        px(ctx, 21, 22 + bobY, 10, 8, steel);
        px(ctx, 22, 23 + bobY, 8, 6, neon);
        px(ctx, 24, 24 + bobY, 4, 4, isAtk || isScan ? core : neon);

        // 2 chân sau piston hạng nặng
        px(ctx, 13, 33 + bobY + legL, 7, 13, hull);
        px(ctx, 14, 35 + bobY + legL, 4, 3, steel);
        px(ctx, 13, 44 + bobY + legL, 7, 3, hullDeep);

        px(ctx, 32, 33 + bobY + legR, 7, 13, hull);
        px(ctx, 34, 35 + bobY + legR, 4, 3, steel);
        px(ctx, 32, 44 + bobY + legR, 7, 3, hullDeep);

        // Đuôi cơ khí phân đốt ở chính giữa
        const tailSway = isWalkA ? -1 : (isWalkB ? 1 : 0);
        px(ctx, 23 + tailSway, 35 + bobY, 6, 7, hullD);
        px(ctx, 24 + tailSway, 41 + bobY, 4, 6, hull);
        px(ctx, 25 + tailSway, 42 + bobY, 2, 3, neon);
        return;
      }

      // ========= 4. HƯỚNG NGANG (LEFT & RIGHT — LẬT GƯƠNG ĐỐI XỨNG) =========
      if (dir === 'right') {
        ctx.translate(52, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isScan ? 1 : (isWalkA || isWalkB ? -1 : 0);
      const atkX = isAtk ? -2 : 0;
      const atkY = isAtk ? 2 : 0;
      const strideA = isWalkA ? -3 : (isWalkB ? 3 : (isAtk ? -2 : 0));
      const strideB = isWalkA ? 3 : (isWalkB ? -3 : (isAtk ? 2 : 0));
      const tailWag = isWalkA ? -1 : (isWalkB ? 1 : 0);

      // Chân xa (sau & trước — màu sẫm tạo chiều sâu 2.5D)
      px(ctx, 33 + strideB, 33 + bobY, 6, 14, hullDeep);
      px(ctx, 33 + strideB, 45 + bobY, 7, 2, '#1d2733');
      px(ctx, 21 + strideA, 34 + bobY, 6, 13, hullDeep);
      px(ctx, 20 + strideA, 45 + bobY, 7, 2, '#1d2733');

      // Đuôi giáp phân đốt gắn khe phát sáng Aether bên phải (giữ biên <= 50 cho outline 1px)
      px(ctx, 41, 26 + bobY + tailWag, 5, 6, hullD);
      px(ctx, 45, 28 + bobY + tailWag, 4, 5, hull);
      px(ctx, 48, 30 + bobY + tailWag, 2, 3, steel);
      px(ctx, 43, 28 + bobY + tailWag, 3, 2, neon);

      // Thân giáp chiến xa nặng nề
      px(ctx, 20, 20 + bobY, 23, 16, hull);
      px(ctx, 22, 20 + bobY, 19, 4, hullL);
      px(ctx, 21, 32 + bobY, 21, 4, hullD);
      // Tấm giáp sườn & khe tản nhiệt năng lượng Aether
      px(ctx, 26, 24 + bobY, 12, 7, hullD);
      px(ctx, 27, 25 + bobY, 10, 2, steel);
      px(ctx, 28, 28 + bobY, 8, 2, neon);
      px(ctx, 30, 28 + bobY, 4, 1, isAtk ? core : neon);

      // MÔ-ĐUN PHÁT KHIÊN VÒM AETHER (domeShield) TRÊN LƯNG
      px(ctx, 26, 15 + bobY, 10, 6, hullD);
      px(ctx, 27, 14 + bobY, 7, 3, steel);
      px(ctx, 28, 16 + bobY, 5, 3, neon);
      px(ctx, 29, 16 + bobY, 3, 2, isAtk || isScan ? core : neon);

      // Chân gần (sau & trước — sáng rõ có trục piston phát sáng & móng thép)
      // Chân sau gần
      px(ctx, 35 + strideA, 31 + bobY, 7, 16, hull);
      px(ctx, 36 + strideA, 32 + bobY, 5, 4, steel);
      px(ctx, 38 + strideA, 37 + bobY, 2, 5, neonD);
      px(ctx, 34 + strideA, 45 + bobY, 8, 3, hullDeep);
      // Chân trước gần
      px(ctx, 22 + strideB, 32 + bobY, 7, 15, hull);
      px(ctx, 23 + strideB, 33 + bobY, 5, 4, steel);
      px(ctx, 24 + strideB, 38 + bobY, 2, 4, neonD);
      px(ctx, 21 + strideB, 45 + bobY, 8, 3, hullDeep);

      // KHIÊN CỔ LỤC GIÁC AETHER (+15% ĐIỂM NHẤN — dựng nghiêng uy nghi)
      const hx = atkX;
      const hy = bobY + atkY;
      px(ctx, 17 + hx, 11 + hy, 9, 19, hullD);
      px(ctx, 16 + hx, 13 + hy, 8, 15, hull);
      px(ctx, 18 + hx, 12 + hy, 5, 14, hullL);
      // Mạch dẫn năng lượng trên khiên cổ
      px(ctx, 18 + hx, 15 + hy, 3, 9, neonD);
      px(ctx, 19 + hx, 16 + hy, 2, 6, neon);
      // 4 mắt phát khiên Aether xếp dọc viền khiên
      const rimCore = isAtk ? core : neon;
      px(ctx, 19 + hx, 9  + hy, 3, 3, neon); px(ctx, 20 + hx, 10 + hy, 1, 1, core);
      px(ctx, 23 + hx, 12 + hy, 3, 3, neon); px(ctx, 24 + hx, 13 + hy, 1, 1, rimCore);
      px(ctx, 24 + hx, 18 + hy, 3, 3, neon); px(ctx, 25 + hx, 19 + hy, 1, 1, rimCore);
      px(ctx, 23 + hx, 25 + hy, 3, 3, neon); px(ctx, 24 + hx, 26 + hy, 1, 1, rimCore);

      // Đầu bọc giáp nặng, kính visor & mỏ cơ khí hướng TRÁI
      px(ctx, 9 + hx, 21 + hy, 11, 12, hull);
      px(ctx, 10 + hx, 21 + hy, 9, 3, steel);
      // Kính visor xanh ngọc sắc lẹm + đèn cảnh báo nhỏ
      px(ctx, 11 + hx, 24 + hy, 6, 3, hullDeep);
      px(ctx, 11 + hx, 25 + hy, 5, 2, neon);
      px(ctx, 12 + hx, 25 + hy, 2, 1, core);
      px(ctx, 17 + hx, 23 + hy, 2, 2, isAtk ? core : amber);
      // Mỏ cơ khí thép
      px(ctx, 7 + hx, 27 + hy, 6, 6, hullD);
      px(ctx, 8 + hx, 28 + hy, 5, 4, hull);
      px(ctx, 7 + hx, 31 + hy, 4, 2, steel);

      // 3 SỪNG PLASMA AETHER HƯỚNG TRÁI (giữ x >= 1 ngay cả khi atkX = -2 để không cắt outline 1px!)
      // Sừng trán xa (hơi cao hơn tạo độ khối)
      px(ctx, 6 + hx, 17 + hy, 8, 2, neonD);
      px(ctx, 5 + hx, 17 + hy, 4, 2, neon);
      // Sừng trán gần (dài, sắc, bọc lưỡi plasma rực sáng!)
      px(ctx, 12 + hx, 20 + hy, 5, 3, steel);
      px(ctx, 4 + hx, 19 + hy, 9, 3, neon);
      px(ctx, 3 + hx, 20 + hy, 6, 1, core);
      // Sừng mũi plasma
      px(ctx, 7 + hx, 24 + hy, 3, 3, steel);
      px(ctx, 5 + hx, 23 + hy, 3, 3, neon);
      px(ctx, 4 + hx, 23 + hy, 2, 1, core);

      // Tia chớp plasma ngay đầu sừng (muzzleAnchor) khi lao húc attack
      if (isAtk) {
        px(ctx, 1, 18 + hy, 3, 2, core);
        px(ctx, 1, 22 + hy, 3, 2, core);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS['aether_trike'] = AETHER_TRIKE_MODEL;
})();