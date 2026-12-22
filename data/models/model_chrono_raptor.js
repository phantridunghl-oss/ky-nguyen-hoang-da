/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #39 (Đợt 8 — Quân Đoàn Cơ Khí Mecha)
 * Loài: Chrono Raptor (id: 'chrono_raptor') — Hệ Cạn | Tier 2 Mecha (⚙ Hack EMP, Tàng Hình Stealth & Sát Thủ Tốc Độ)
 * Đặt file tại: data/models/model_chrono_raptor.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Sheet (~220KB RAM).
 * - Silhouette đặc trưng: **Mũ giáp kính Visor tím neon (#c46bff) cùng mào năng lượng hologram vút ngược (+15% điểm nhấn)**,
 *   khung giáp thép xanh chàm vát cạnh (#3e5470) có khe mạch sáng, **cặp móng liềm & lưỡi dao cổ tay phát sáng plasma**,
 *   khớp chân thủy lực chạy nước rút và **đuôi cơ khí phân đốt gắn lưỡi chém năng lượng**.
 * - Tư thế attack: Chồm thấp lao tới trước, vung lưỡi dao năng lượng tím-trắng chém xé & mở hàm cơ khí lóe sáng.
 * - Tư thế ko_down: Đổ nghiêng sập nguồn EMP, kính visor & mạch năng lượng tắt xám tối (Engine tự thêm tia EMP).
 * - Đầy đủ touchRadius (43px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const CHRONO_RAPTOR_MODEL = {
    id: 'chrono_raptor',
    name: 'Chrono Raptor',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 70,
    displayH: 70,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 sát thủ cơ khí chạy cực nhanh, bán kính chạm rộng ~25%)
    touchRadius: 43,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -38 },
      left:  { x: -18, y: -36 },
      right: { x: 18,  y: -36 }
    },
    // Điểm yên cưỡi cơ khí ngay sau lò phản ứng lưng chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -26 },
      up:    { x: 0,  y: -26 },
      left:  { x: 2,  y: -26 },
      right: { x: -2, y: -26 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -35 },
      left:  { x: -26, y: -29 },
      right: { x: 26,  y: -29 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn tia năng lượng / chiêu đặc biệt từ hàm cơ khí
    muzzleAnchor: {
      down:  { x: 0,   y: -23 },
      up:    { x: 0,   y: -37 },
      left:  { x: -28, y: -29 },
      right: { x: 28,  y: -29 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hull = pal.base;          // Giáp thép chàm tàng hình (#3e5470 hoặc màu biến thể)
      const hullD = pal.dark;         // Khung sườn đậm
      const hullDeep = pal.deep;      // Khớp thủy lực & bóng sâu
      const hullL = pal.light;        // Cạnh vát kim loại sáng
      const steel = '#99b2cf';        // Điểm sáng viền thép sắc nét
      const neon = pal.accent;        // Kính Visor, lưỡi năng lượng & mạch Chrono tím neon (#c46bff)
      const neonD = pal.accentDark;   // Gốc mạch năng lượng đậm
      const core = '#f7e3ff';         // Lõi chớp plasma trắng tím

      const isScan = frameName === 'idle_b';  // Quét kính visor + nhấp nháy mạch
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
      // Đổ nằm nghiêng sập nguồn, kính visor & lưỡi năng lượng tắt tối xám, chân thủy lực duỗi ngang
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi cơ khí phân đốt nằm bệt bên trái (tắt lưỡi plasma)
        px(ctx, 2, 30, 12, 4, hullD);
        px(ctx, 1, 30, 4, 3, '#3b334a');

        // Chân thủy lực dài duỗi ngang sát đất
        px(ctx, 14, 34, 13, 5, hullD);
        px(ctx, 25, 36, 6, 3, hullDeep);

        // Thân giáp vát cạnh nằm nghiêng + khe mạch tắt xám
        px(ctx, 12, 23, 18, 12, hull);
        px(ctx, 14, 22, 13, 2, hullD);
        px(ctx, 16, 27, 9, 2, '#3b334a');
        px(ctx, 27, 30, 5, 4, hullDeep); // Tay cơ khí rũ

        // Cổ & mũ giáp đầu gục sang phải (kính visor tắt nguồn xám đen)
        px(ctx, 28, 24, 6, 7, hullD);
        px(ctx, 32, 22, 12, 9, hull);
        px(ctx, 36, 24, 6, 3, '#1e2430'); // Kính visor tắt nguồn!
        px(ctx, 37, 25, 2, 1, '#475369');
        px(ctx, 29, 20, 5, 2, '#3b334a'); // Mào hologram tắt
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -3 : isWalkB ? 3 : 0;
        const legR = isWalkA ? 3 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isScan ? 1 : 0);
        const lungeY = isAtk ? 3 : 0;

        // Đuôi cơ khí lấp ló phía sau
        px(ctx, 22, 32 + bobY, 4, 6, hullDeep);

        // Cặp chân chạy thủy lực 2 bên + móng liềm plasma tím sáng!
        px(ctx, 14, 26 + bobY + legL * 0.5, 6, 9, hullD);
        px(ctx, 15, 34 + bobY + legL, 4, 6, hull);
        px(ctx, 13, 39 + bobY + legL, 6, 3, hullDeep);
        px(ctx, 18, 38 + bobY + legL, 2, 4, neon); // Móng liềm plasma trong!

        px(ctx, 28, 26 + bobY + legR * 0.5, 6, 9, hullD);
        px(ctx, 29, 34 + bobY + legR, 4, 6, hull);
        px(ctx, 29, 39 + bobY + legR, 6, 3, hullDeep);
        px(ctx, 28, 38 + bobY + legR, 2, 4, neon);

        // Thân giáp cơ khí & lõi lò phản ứng ngực tím neon
        px(ctx, 17, 19 + bobY, 14, 15, hull);
        px(ctx, 19, 19 + bobY, 10, 2, steel);
        px(ctx, 21, 23 + bobY, 6, 6, hullDeep);
        px(ctx, 22, 24 + bobY, 4, 4, neon);
        px(ctx, 23, 25 + bobY, 2, 2, core);

        // Đôi tay sát thủ gắn lưỡi dao năng lượng (vung rộng chém xé khi attack!)
        const armLift = isAtk ? -3 : 0;
        px(ctx, 11, 23 + bobY + armLift, 6, 5, hullD);
        px(ctx, 8, 27 + bobY + armLift, 4, isAtk ? 9 : 6, neon);
        px(ctx, 9, 28 + bobY + armLift, 2, isAtk ? 7 : 4, core);

        px(ctx, 31, 23 + bobY + armLift, 6, 5, hullD);
        px(ctx, 36, 27 + bobY + armLift, 4, isAtk ? 9 : 6, neon);
        px(ctx, 37, 28 + bobY + armLift, 2, isAtk ? 7 : 4, core);

        // Mào năng lượng hologram dựng sắc trên đỉnh đầu
        px(ctx, 22, 4 + bobY + lungeY, 4, 6, neon);
        px(ctx, 23, 3 + bobY + lungeY, 2, 5, core);

        // MŨ GIÁP ĐẦU & KÍNH VISOR TÍM NEON (+15% ĐIỂM NHẤN!)
        px(ctx, 18, 9 + bobY + lungeY, 12, 13, hull);
        px(ctx, 20, 8 + bobY + lungeY, 8, 2, steel);
        // Kính visor chữ V sắc lẹm chạy ngang mặt
        px(ctx, 18, 13 + bobY + lungeY, 12, 4, hullDeep);
        px(ctx, 19, 14 + bobY + lungeY, 10, isScan ? 1 : 2, neon);
        px(ctx, 22, 14 + bobY + lungeY, 4, 1, core);

        // Hàm cơ khí (mở lóe plasma khi attack!)
        if (isAtk) {
          px(ctx, 20, 19 + bobY + lungeY, 8, 6, hullDeep);
          px(ctx, 22, 20 + bobY + lungeY, 4, 4, neon);
          px(ctx, 23, 21 + bobY + lungeY, 2, 2, core);
        } else {
          px(ctx, 20, 20 + bobY + lungeY, 8, 2, hullDeep);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -3 : isWalkB ? 3 : 0;
        const legR = isWalkA ? 3 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -2 : isWalkB ? 2 : 0;

        // Mào hologram & mũ giáp đầu phía trên
        px(ctx, 22, 4 + bobY, 4, 6, neon);
        px(ctx, 19, 8 + bobY, 10, 10, hull);
        px(ctx, 21, 7 + bobY, 6, 2, steel);

        // Cặp chân thủy lực 2 bên
        px(ctx, 14, 25 + bobY + legL * 0.5, 6, 9, hullD);
        px(ctx, 15, 33 + bobY + legL, 4, 6, hull);
        px(ctx, 13, 38 + bobY + legL, 6, 3, hullDeep);

        px(ctx, 28, 25 + bobY + legR * 0.5, 6, 9, hullD);
        px(ctx, 29, 33 + bobY + legR, 4, 6, hull);
        px(ctx, 29, 38 + bobY + legR, 6, 3, hullDeep);

        // Lưng giáp thép vát cạnh & cột sống phát sáng Chrono tím neon!
        px(ctx, 17, 17 + bobY, 14, 17, hull);
        px(ctx, 22, 18 + bobY, 4, 14, hullDeep);
        for (let gy = 18; gy <= 30; gy += 4) {
          px(ctx, 23, gy + bobY, 2, 2, neon);
        }

        // Đuôi cơ khí phân đốt + lưỡi dao năng lượng ở chóp đuôi
        px(ctx, 22 + tailWag * 0.5, 33 + bobY, 4, 7, hullD);
        px(ctx, 22 + tailWag, 39 + bobY, 4, 6, neon);
        px(ctx, 23 + tailWag, 41 + bobY, 2, 4, core);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 4 : isWalkB ? -4 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isScan ? 1 : 0);
      const atkX = isAtk ? 4 : 0;
      const atkY = isAtk ? 2 : 0;
      const tailLift = isAtk ? -2 : (isWalkA ? -1 : isWalkB ? 1 : 0);

      // Chân chạy thủy lực bên xa (màu tối sâu)
      px(ctx, 19 - stride * 0.6, 25 + bobY, 6, 9, hullDeep);
      px(ctx, 18 - stride, 33 + bobY, 4, 7, hullDeep);
      px(ctx, 18 - stride, 39 + bobY, 6, 3, hullDeep);

      // ĐUÔI CƠ KHÍ PHÂN ĐỐT GẮN LƯỠI CHÉM NĂNG LƯỢNG BÊN TRÁI!
      px(ctx, 7, 20 + bobY + tailLift * 0.6, 10, 5, hullD);
      px(ctx, 9, 20 + bobY + tailLift * 0.6, 6, 2, steel);
      px(ctx, 1, 19 + bobY + tailLift, 8, 4, neon); // Lưỡi dao năng lượng chóp đuôi!
      px(ctx, 2, 20 + bobY + tailLift, 5, 2, core);

      // Thân giáp cơ khí vát cạnh + khe mạch Chrono phát sáng dọc hông
      px(ctx, 14, 18 + bobY, 17, 12, hull);
      px(ctx, 16, 17 + bobY, 13, 2, steel);
      px(ctx, 17, 22 + bobY, 11, 2, hullDeep);
      px(ctx, 18, 22 + bobY, 8, 2, neon); // Đường mạch năng lượng chạy ngang thân
      px(ctx, 20, 22 + bobY, 3, 1, core);
      // Vây năng lượng hologram nhỏ trên sống lưng
      px(ctx, 17, 15 + bobY, 3, 2, neon);
      px(ctx, 23, 15 + bobY, 3, 2, neon);

      // Chân chạy thủy lực bên gần + MÓNG LIỀM PLASMA SẮC LẸM!
      px(ctx, 18 + stride * 0.5, 23 + bobY, 7, 10, hull);
      px(ctx, 20 + stride * 0.5, 24 + bobY, 3, 5, hullL);
      px(ctx, 19 + stride, 32 + bobY, 4, 8, hullD);
      px(ctx, 19 + stride, 39 + bobY, 6, 3, hullDeep);
      // Móng liềm năng lượng đặc trưng Raptor nâng cấp thành lưỡi plasma!
      px(ctx, 24 + stride, 36 + bobY, 4, 4, neon);
      px(ctx, 26 + stride, 37 + bobY, 2, 2, core);

      // Tay sát thủ gắn LƯỠI DAO NĂNG LƯỢNG (chém vươn dài khi attack!)
      const bladeX = isAtk ? 5 : 0;
      const bladeY = isAtk ? -2 : 0;
      px(ctx, 28 + bladeX * 0.4, 25 + bobY + bladeY, 6, 4, hullD);
      px(ctx, 32 + bladeX, 26 + bobY + bladeY, isAtk ? 9 : 6, 3, neon);
      px(ctx, 34 + bladeX, 27 + bobY + bladeY, isAtk ? 6 : 3, 1, core);

      // Cổ bọc giáp phân đốt vươn tới trước
      px(ctx, 27 + atkX * 0.4, 13 + bobY + atkY * 0.6, 7, 12, hull);
      px(ctx, 29 + atkX * 0.4, 15 + bobY + atkY * 0.6, 2, 7, neonD);

      // MŨ GIÁP ĐẦU, KÍNH VISOR TÍM NEON & MÀO HOLOGRAM VÚT NGƯỢC (+15% ĐIỂM NHẤN!)
      // Mào năng lượng hologram vút dài ra sau gáy
      px(ctx, 24 + atkX, 8 + bobY + atkY, 9, 3, neon);
      px(ctx, 25 + atkX, 8 + bobY + atkY, 6, 1, core);
      // Mũ giáp đầu vát cạnh sắc bén
      px(ctx, 31 + atkX, 10 + bobY + atkY, 13, 9, hull);
      px(ctx, 33 + atkX, 9 + bobY + atkY, 9, 2, steel);
      // Kính Visor sáng sắc chạy dọc mắt
      px(ctx, 35 + atkX, 12 + bobY + atkY, 7, 3, hullDeep);
      px(ctx, 36 + atkX, 13 + bobY + atkY, 6, isScan ? 1 : 2, neon);
      px(ctx, 39 + atkX, 13 + bobY + atkY, 3, 1, core);

      // Hàm cơ khí bên dưới (mở lóe lõi năng lượng ngay tại muzzleAnchor khi attack!)
      if (isAtk) {
        px(ctx, 36 + atkX, 18 + bobY + atkY, 8, 4, hullDeep);
        px(ctx, 35 + atkX, 21 + bobY + atkY, 9, 2, hullD);
        px(ctx, 41 + atkX, 17 + bobY + atkY, 5, 5, neon);
        px(ctx, 43 + atkX, 18 + bobY + atkY, 2, 3, core);
      } else {
        px(ctx, 36 + atkX, 18 + bobY + atkY, 8, 2, hullDeep);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[CHRONO_RAPTOR_MODEL.id] = CHRONO_RAPTOR_MODEL;
})();