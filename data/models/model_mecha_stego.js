/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #42 (Đợt 8 — Quân Đoàn Cơ Khí Mecha)
 * Loài: Mecha-Stego (id: 'mecha_stego') — Hệ Cạn | Tier 3 Mecha (⚙ Hack EMP, Tụ Điện Vây Lưng & Quất Đuôi Thagomizer Hồ Quang)
 * Đặt file tại: data/models/model_mecha_stego.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 52x52 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 312x208px Sheet (~260KB RAM).
 * - Silhouette đặc trưng: **2 hàng vây lưng tụ điện lục giác phát sáng vàng năng lượng mặt trời (#ffe14a) (+15% điểm nhấn)**
 *   xếp dọc sống lưng vồng cao, **cụm 4 gai đuôi Thagomizer tích điện hồ quang**, đầu cơ khí thuôn có kính visor chiến thuật
 *   và thân 4 chân piston giáp thép xanh xám (#4e6378) với cặp chân sau cao uy nghi, viền đen 1px tách nền màn hình 6 inch.
 * - Tư thế attack: Dồn trọng tâm trụ chân trước, vung mạnh cụm 4 gai đuôi Thagomizer kèm tia hồ quang trắng-vàng sắc nét.
 * - Tư thế ko_down: Sập nguồn EMP đổ nghiêng, toàn bộ tấm vây lưng tụ điện, gai đuôi hồ quang & kính visor tắt tối hoàn toàn.
 * - Đầy đủ touchRadius (48px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const MECHA_STEGO_MODEL = {
    id: 'mecha_stego',
    name: 'Mecha-Stego',
    habitat: 'land',
    frameW: 52,
    frameH: 52,
    displayW: 78,
    displayH: 78,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Mecha Tank lưng vây cao, bán kính chạm rộng ~25%)
    touchRadius: 48,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -29 },
      up:    { x: 0,   y: -38 },
      left:  { x: -26, y: -27 },
      right: { x: 26,  y: -27 }
    },
    // Điểm yên buồng lái bọc giáp lọt giữa 2 hàng vây tụ điện chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: -1, y: -27 },
      right: { x: 1,  y: -27 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -19 },
      up:    { x: 0,   y: -39 },
      left:  { x: -33, y: -23 },
      right: { x: 33,  y: -23 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / năng lượng từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -42 },
      left:  { x: -36, y: -23 },
      right: { x: 36,  y: -23 }
    },

    /**
     * Vẽ 1 frame vào cell 52x52 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hull = pal.base;          // Giáp thép xám xanh (#4e6378 hoặc màu biến thể)
      const hullD = pal.dark;         // Khung sườn tối
      const hullDeep = pal.deep;      // Khớp piston xa & khe tản nhiệt tối
      const hullL = pal.light;        // Mặt vát kim loại sáng
      const steel = '#b0c5d9';        // Viền thép sắc nét
      const solar = pal.accent;       // Tụ điện vây lưng & gai đuôi vàng rực (#ffe14a)
      const solarD = pal.accentDark;  // Viền năng lượng vàng đậm
      const core = '#ffffff';         // Lõi hồ quang trắng tinh
      const sensor = '#3de8ff';       // Đèn cảm biến xanh băng nhỏ

      const isScan = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
      // Đổ nghiêng thân giáp nặng, tắt toàn bộ 2 hàng vây tụ điện, gai đuôi & kính visor
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(52, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi giáp & 4 gai Thagomizer tắt điện bên trái
        px(ctx, 4, 34, 12, 5, hullD);
        px(ctx, 2, 31, 4, 3, '#334252');
        px(ctx, 6, 30, 4, 4, '#334252');
        px(ctx, 3, 39, 4, 3, '#263340');
        px(ctx, 8, 39, 4, 3, '#263340');

        // Hàng vây lưng tụ điện tắt tối
        px(ctx, 15, 22, 5, 7, '#263340');
        px(ctx, 21, 19, 6, 9, '#2b3947');
        px(ctx, 28, 20, 6, 8, '#263340');
        px(ctx, 35, 23, 5, 6, '#202b36');

        // Thân giáp nặng đổ nghiêng
        px(ctx, 13, 27, 26, 14, hull);
        px(ctx, 15, 27, 22, 3, hullL);
        px(ctx, 14, 37, 24, 4, hullD);

        // 4 chân piston gập rũ
        px(ctx, 15, 40, 6, 7, hullDeep);
        px(ctx, 22, 41, 6, 6, hullD);
        px(ctx, 31, 40, 6, 7, hullD);
        px(ctx, 32, 45, 5, 2, steel);

        // Cổ & đầu cơ khí thuôn tắt kính visor bên phải
        px(ctx, 38, 30, 6, 7, hullD);
        px(ctx, 42, 31, 8, 7, hull);
        px(ctx, 45, 33, 4, 2, '#18212c'); // Kính visor tắt nguồn
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const bobY = isScan ? 1 : (isWalkA || isWalkB ? -1 : 0);
        const legL = isWalkA ? -2 : (isWalkB ? 2 : 0);
        const legR = isWalkA ? 2 : (isWalkB ? -2 : 0);
        const plateCore = isAtk || isScan ? core : solar;

        // 2 HÀNG VÂY LƯNG TỤ ĐIỆN LỤC GIÁC CAO UY NGHI (+15% ĐIỂM NHẤN!)
        // Cặp vây sau cao nhất
        px(ctx, 15, 6 + bobY, 6, 12, hullD);
        px(ctx, 16, 7 + bobY, 4, 9, solar);
        px(ctx, 17, 9 + bobY, 2, 5, plateCore);
        px(ctx, 31, 6 + bobY, 6, 12, hullD);
        px(ctx, 32, 7 + bobY, 4, 9, solar);
        px(ctx, 33, 9 + bobY, 2, 5, plateCore);

        // Cặp vây giữa lớn
        px(ctx, 19, 10 + bobY, 6, 11, hull);
        px(ctx, 20, 11 + bobY, 4, 8, solar);
        px(ctx, 21, 13 + bobY, 2, 4, core);
        px(ctx, 27, 10 + bobY, 6, 11, hull);
        px(ctx, 28, 11 + bobY, 4, 8, solar);
        px(ctx, 29, 13 + bobY, 2, 4, core);

        // Cặp vây vai gần
        px(ctx, 13, 15 + bobY, 5, 8, hullD);
        px(ctx, 14, 16 + bobY, 3, 5, solarD);
        px(ctx, 34, 15 + bobY, 5, 8, hullD);
        px(ctx, 35, 16 + bobY, 3, 5, solarD);

        // Gai đuôi Thagomizer vung ngang khi attack!
        if (isAtk) {
          px(ctx, 38, 18 + bobY, 10, 4, hullD);
          px(ctx, 43, 14 + bobY, 4, 5, solar);
          px(ctx, 46, 16 + bobY, 4, 3, core);
          px(ctx, 44, 21 + bobY, 5, 4, solar);
          px(ctx, 47, 22 + bobY, 3, 2, core);
        }

        // Thân giáp vồng cao
        px(ctx, 14, 18 + bobY, 24, 17, hull);
        px(ctx, 16, 18 + bobY, 20, 4, hullL);
        px(ctx, 15, 31 + bobY, 22, 5, hullD);

        // 2 chân sau khuất hai bên
        px(ctx, 10, 29 + bobY - Math.round(legL * 0.5), 5, 14, hullDeep);
        px(ctx, 37, 29 + bobY - Math.round(legR * 0.5), 5, 14, hullDeep);

        // 2 chân trước piston giáp nặng
        px(ctx, 13, 33 + bobY + legL, 7, 14, hull);
        px(ctx, 14, 34 + bobY + legL, 5, 3, steel);
        px(ctx, 15, 38 + bobY + legL, 2, 4, solarD);
        px(ctx, 13, 45 + bobY + legL, 7, 3, hullDeep);

        px(ctx, 32, 33 + bobY + legR, 7, 14, hull);
        px(ctx, 33, 34 + bobY + legR, 5, 3, steel);
        px(ctx, 35, 38 + bobY + legR, 2, 4, solarD);
        px(ctx, 32, 45 + bobY + legR, 7, 3, hullDeep);

        // Đầu cơ khí thuôn vươn ra phía trước + kính visor vàng-lam
        const hy = 25 + bobY + (isAtk ? 2 : 0);
        px(ctx, 20, hy, 12, 11, hull);
        px(ctx, 21, hy, 10, 3, steel);
        px(ctx, 21, hy + 4, 10, 3, hullDeep);
        px(ctx, 22, hy + 5, 3, 2, solar);
        px(ctx, 27, hy + 5, 3, 2, solar);
        px(ctx, 25, hy + 2, 2, 2, sensor);
        // Mỏ giáp thép
        px(ctx, 22, hy + 9, 8, 5, hullD);
        px(ctx, 23, hy + 10, 6, 3, hull);
        px(ctx, 24, hy + 12, 4, 2, steel);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const bobY = isScan ? 1 : (isWalkA || isWalkB ? -1 : 0);
        const legL = isWalkA ? -2 : (isWalkB ? 2 : 0);
        const legR = isWalkA ? 2 : (isWalkB ? -2 : 0);
        const tailSway = isAtk ? 7 : (isWalkA ? -2 : (isWalkB ? 2 : 0));

        // 2 hàng vây lưng tụ điện lục giác xếp tầng rõ nét
        px(ctx, 17, 7 + bobY, 5, 11, hullD);
        px(ctx, 18, 8 + bobY, 3, 8, solar);
        px(ctx, 30, 7 + bobY, 5, 11, hullD);
        px(ctx, 31, 8 + bobY, 3, 8, solar);

        px(ctx, 14, 13 + bobY, 6, 12, hull);
        px(ctx, 15, 14 + bobY, 4, 9, solar);
        px(ctx, 16, 16 + bobY, 2, 4, core);
        px(ctx, 32, 13 + bobY, 6, 12, hull);
        px(ctx, 33, 14 + bobY, 4, 9, solar);
        px(ctx, 34, 16 + bobY, 2, 4, core);

        // Thân giáp lưng rộng + đường dẫn điện trục sống lưng
        px(ctx, 13, 18 + bobY, 26, 18, hull);
        px(ctx, 15, 19 + bobY, 22, 4, hullL);
        px(ctx, 24, 18 + bobY, 4, 16, hullD);
        px(ctx, 25, 20 + bobY, 2, 12, solar);

        // 2 chân trước khuất phía trên
        px(ctx, 10, 26 + bobY - Math.round(legL * 0.5), 5, 11, hullDeep);
        px(ctx, 37, 26 + bobY - Math.round(legR * 0.5), 5, 11, hullDeep);

        // 2 chân sau cao hạng nặng
        px(ctx, 12, 31 + bobY + legL, 7, 15, hull);
        px(ctx, 13, 33 + bobY + legL, 4, 3, steel);
        px(ctx, 12, 44 + bobY + legL, 7, 3, hullDeep);

        px(ctx, 33, 31 + bobY + legR, 7, 15, hull);
        px(ctx, 35, 33 + bobY + legR, 4, 3, steel);
        px(ctx, 33, 44 + bobY + legR, 7, 3, hullDeep);

        // Đuôi giáp & CỤM 4 GAI THAGOMIZER HỒ QUANG Ở CHÍNH GIỮA
        const tx = 23 + tailSway;
        px(ctx, tx, 34 + bobY, 6, 10, hullD);
        px(ctx, tx + 1, 36 + bobY, 4, 9, hull);
        px(ctx, tx + 2, 37 + bobY, 2, 6, solarD);
        // 4 gai Thagomizer chĩa 2 bên đuôi
        px(ctx, tx - 5, 38 + bobY, 6, 3, solar);
        px(ctx, tx + 5, 38 + bobY, 6, 3, solar);
        px(ctx, tx - 4, 43 + bobY, 5, 3, solar);
        px(ctx, tx + 5, 43 + bobY, 5, 3, solar);
        if (isAtk) {
          px(ctx, tx - 6, 39 + bobY, 3, 1, core);
          px(ctx, tx + 9, 39 + bobY, 3, 1, core);
          px(ctx, tx - 5, 44 + bobY, 3, 1, core);
          px(ctx, tx + 8, 44 + bobY, 3, 1, core);
        }
        return;
      }

      // ========= 4. HƯỚNG NGANG (LEFT & RIGHT — LẬT GƯƠNG ĐỐI XỨNG) =========
      if (dir === 'right') {
        ctx.translate(52, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isScan ? 1 : (isWalkA || isWalkB ? -1 : 0);
      const strideA = isWalkA ? -3 : (isWalkB ? 3 : (isAtk ? -2 : 0));
      const strideB = isWalkA ? 3 : (isWalkB ? -3 : (isAtk ? 2 : 0));
      const tailLift = isAtk ? -6 : (isWalkA ? -1 : (isWalkB ? 1 : 0));
      const headDrop = isAtk ? 2 : 0;

      // HÀNG VÂY LƯNG TỤ ĐIỆN XA (tối hơn tạo chiều sâu 2 hàng so le)
      px(ctx, 16, 14 + bobY, 5, 7, hullDeep);
      px(ctx, 17, 15 + bobY, 3, 4, solarD);
      px(ctx, 23, 9 + bobY, 6, 10, hullDeep);
      px(ctx, 24, 10 + bobY, 4, 7, solarD);
      px(ctx, 31, 10 + bobY, 6, 9, hullDeep);
      px(ctx, 32, 11 + bobY, 4, 6, solarD);

      // Chân xa (sau cao & trước thấp — màu tối tạo độ khối 2.5D)
      px(ctx, 30 + strideB, 31 + bobY, 6, 16, hullDeep);
      px(ctx, 30 + strideB, 45 + bobY, 7, 2, '#1c2633');
      px(ctx, 17 + strideA, 34 + bobY, 5, 13, hullDeep);
      px(ctx, 16 + strideA, 45 + bobY, 6, 2, '#1c2633');

      // ĐUÔI CƠ KHÍ & CỤM 4 GAI THAGOMIZER TÍCH ĐIỆN BÊN PHẢI (giữ biên <= 50)
      px(ctx, 37, 24 + bobY + Math.round(tailLift * 0.4), 7, 7, hullD);
      px(ctx, 42, 25 + bobY + Math.round(tailLift * 0.7), 6, 5, hull);
      px(ctx, 40, 26 + bobY + Math.round(tailLift * 0.5), 5, 2, solarD);

      // 4 gai Thagomizer phát sáng vàng-trắng (vung cao & lóe hồ quang khi attack!)
      const ty = 23 + bobY + tailLift;
      px(ctx, 43, ty - 5, 3, 6, solar);
      px(ctx, 44, ty - 5, 1, 4, isAtk ? core : solar);
      px(ctx, 47, ty - 4, 3, 6, solar);
      px(ctx, 48, ty - 4, 1, 4, isAtk ? core : solar);
      px(ctx, 45, ty + 3, 4, 4, solar);
      px(ctx, 48, ty + 1, 3, 4, isAtk ? core : solar);
      if (isAtk) {
        // Tia hồ quang sắc nét ngay đầu cụm gai đuôi khi quất Cleave (không aura tròn)
        px(ctx, 42, ty - 7, 3, 2, core);
        px(ctx, 47, ty - 6, 3, 2, core);
        px(ctx, 49, ty - 1, 2, 3, core);
      }

      // Thân giáp vồng cao đặc trưng Stegosaurus (hông sau cao hơn vai trước!)
      px(ctx, 15, 21 + bobY, 24, 15, hull);
      px(ctx, 20, 17 + bobY, 17, 6, hull);
      px(ctx, 21, 17 + bobY, 15, 3, hullL);
      px(ctx, 16, 32 + bobY, 22, 4, hullD);
      // Tấm giáp sườn & thanh tụ năng lượng vàng
      px(ctx, 21, 24 + bobY, 13, 6, hullD);
      px(ctx, 22, 25 + bobY, 11, 2, steel);
      px(ctx, 23, 28 + bobY, 9, 2, solar);
      px(ctx, 26, 28 + bobY, 4, 1, isAtk ? core : solar);

      // HÀNG VÂY LƯNG TỤ ĐIỆN LỤC GIÁC GẦN (+15% ĐIỂM NHẤN RỰC SÁNG!)
      const flash = isAtk || isScan ? core : solar;
      // Tấm cổ
      px(ctx, 13, 17 + bobY, 5, 7, hullD);
      px(ctx, 14, 18 + bobY, 3, 5, solar);
      // Tấm vai
      px(ctx, 18, 11 + bobY, 6, 10, hullD);
      px(ctx, 19, 12 + bobY, 4, 8, solar);
      px(ctx, 20, 13 + bobY, 2, 5, flash);
      // Tấm đỉnh lưng lớn nhất
      px(ctx, 25, 6 + bobY, 7, 13, hullD);
      px(ctx, 26, 7 + bobY, 5, 11, solar);
      px(ctx, 27, 9 + bobY, 3, 6, core);
      // Tấm hông sau
      px(ctx, 33, 11 + bobY, 6, 10, hullD);
      px(ctx, 34, 12 + bobY, 4, 8, solar);
      px(ctx, 35, 13 + bobY, 2, 5, flash);

      // Chân gần (sau cao & trước chắc chắn — có trục piston vàng & móng thép)
      // Chân sau gần
      px(ctx, 31 + strideA, 29 + bobY, 7, 18, hull);
      px(ctx, 32 + strideA, 30 + bobY, 5, 4, steel);
      px(ctx, 34 + strideA, 36 + bobY, 2, 6, solarD);
      px(ctx, 30 + strideA, 45 + bobY, 8, 3, hullDeep);
      // Chân trước gần
      px(ctx, 17 + strideB, 33 + bobY, 6, 14, hull);
      px(ctx, 18 + strideB, 34 + bobY, 4, 3, steel);
      px(ctx, 19 + strideB, 38 + bobY, 2, 4, solarD);
      px(ctx, 16 + strideB, 45 + bobY, 7, 3, hullDeep);

      // Cổ bọc giáp & Đầu cơ khí thuôn hướng TRÁI (giữ x >= 3 để an toàn outline 1px)
      const hy = bobY + headDrop;
      px(ctx, 10, 24 + hy, 7, 8, hullD);
      px(ctx, 11, 25 + hy, 5, 3, steel);
      // Đầu cơ khí
      px(ctx, 4, 25 + hy, 8, 8, hull);
      px(ctx, 5, 25 + hy, 6, 2, hullL);
      // Kính visor vàng-lam sắc nét
      px(ctx, 5, 27 + hy, 5, 2, hullDeep);
      px(ctx, 5, 27 + hy, 3, 2, solar);
      px(ctx, 6, 27 + hy, 1, 1, core);
      px(ctx, 9, 27 + hy, 2, 1, sensor);
      // Mỏ cơ khí phía trước
      px(ctx, 2, 28 + hy, 4, 4, hullD);
      px(ctx, 2, 30 + hy, 3, 2, steel);
    }
  };

  window.CUSTOM_CREATURE_MODELS['mecha_stego'] = MECHA_STEGO_MODEL;
})();