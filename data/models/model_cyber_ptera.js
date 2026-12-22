/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #40 (Đợt 8 — Quân Đoàn Cơ Khí Mecha)
 * Loài: Cyber Ptera (id: 'cyber_ptera') — Hệ Không | Tier 2 Mecha (⚙ Hack EMP, Tiêm Kích Dực Long Bắn Laser RANGED)
 * Đặt file tại: data/models/model_cyber_ptera.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 52x52 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 312x208px Sheet (~260KB RAM).
 * - Silhouette đặc trưng: **Đôi cánh tiêm kích khung thép xám (#3c5675) căng màng năng lượng hologram xanh băng
 *   (#5be0ff) phát sáng (+15% điểm nhấn)** vỗ nhịp kèm **động cơ phản lực sau cánh**, **mào radar vút ngược**
 *   và **mỏ pháo điện từ (railgun beak)** tách 2 thanh ray tụ năng lượng ngay đầu nòng muzzleAnchor.
 * - Tư thế attack: Tách nhẹ 2 thanh ray mỏ pháo, lóe chớp laser trắng-xanh lam ngay đầu nòng (muzzleAnchor).
 * - Tư thế ko_down: Rơi nghiêng sập nguồn EMP, màng cánh hologram tắt hẳn chỉ còn khung thép gập rũ & mắt tắt tối.
 * - Đầy đủ touchRadius (47px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng ngay đầu nòng pháo.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const CYBER_PTERA_MODEL = {
    id: 'cyber_ptera',
    name: 'Cyber Ptera',
    habitat: 'air',
    frameW: 52,
    frameH: 52,
    displayW: 78,
    displayH: 78,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 tiêm kích sải cánh rộng, bán kính chạm rộng ~24%)
    touchRadius: 47,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -31 },
      up:    { x: 0,   y: -37 },
      left:  { x: -19, y: -33 },
      right: { x: 19,  y: -33 }
    },
    // Điểm yên buồng lái cơ khí giữa 2 khớp vai cánh chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -25 },
      up:    { x: 0,  y: -25 },
      left:  { x: 2,  y: -25 },
      right: { x: -2, y: -25 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -41 },
      left:  { x: -31, y: -27 },
      right: { x: 31,  y: -27 }
    },
    // Khai báo muzzleAnchor chính xác ngay đầu nòng mỏ pháo railgun cho game.js!
    muzzleAnchor: {
      down:  { x: 0,   y: -11 },
      up:    { x: 0,   y: -44 },
      left:  { x: -35, y: -27 },
      right: { x: 35,  y: -27 }
    },

    /**
     * Vẽ 1 frame vào cell 52x52 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hull = pal.base;          // Thép tiêm kích xanh xám (#3c5675 hoặc màu biến thể)
      const hullD = pal.dark;         // Khung sườn đậm
      const hullDeep = pal.deep;      // Cánh xa & khe tản nhiệt tối
      const hullL = pal.light;        // Cạnh vát kim loại sáng
      const steel = '#a3bcd6';        // Viền thép sắc nét
      const neon = pal.accent;        // Màng cánh hologram, visor & lõi pháo xanh băng (#5be0ff)
      const neonD = pal.accentDark;   // Đường viền năng lượng đậm
      const core = '#ffffff';         // Lõi laser trắng tinh
      const alertRed = '#ff4763';     // Đèn khóa mục tiêu đỏ

      const isScan = frameName === 'idle_b';
      const isFlapUp = frameName === 'walk_a';
      const isFlapDn = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
      // Màng cánh hologram tắt hẳn, chỉ còn khung xương cánh thép gập rũ, kính visor tắt xám tối
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(52, 0);
          ctx.scale(-1, 1);
        }
        // Cụm đuôi phản lực tắt lửa bên trái
        px(ctx, 5, 31, 9, 4, hullDeep);

        // Thân tiêm kích & khung xương cánh thép gập rũ (màng hologram đã tắt!)
        px(ctx, 11, 25, 19, 11, hull);
        px(ctx, 9, 28, 22, 5, hullD);
        px(ctx, 12, 27, 15, 2, steel);
        px(ctx, 14, 32, 12, 2, '#2d3a4a');

        // Đầu & mào radar vút ngược + mỏ pháo railgun tắt nguồn bên phải
        px(ctx, 27, 26, 6, 7, hullD);
        px(ctx, 22, 22, 11, 4, hullD); // Mào radar tắt đèn
        px(ctx, 31, 24, 9, 8, hull);
        px(ctx, 34, 26, 4, 2, '#1c232e'); // Kính visor tắt nguồn!
        // Nòng mỏ railgun nằm ngang
        px(ctx, 39, 26, 11, 4, hullDeep);
        px(ctx, 41, 27, 8, 1, '#364659');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const wingY = isFlapUp ? -8 : isFlapDn ? 7 : (isAtk ? -3 : 0);
        const bobY = isFlapUp ? 1 : isFlapDn ? -2 : (isScan ? 1 : 0);

        // ĐÔI CÁNH TIÊM KÍCH KHUNG THÉP CĂNG MÀNG HOLOGRAM XANH BĂNG (+15% ĐIỂM NHẤN!)
        // Cánh trái
        px(ctx, 1, 16 + bobY + wingY, 19, 4, hull);
        px(ctx, 2, 16 + bobY + wingY, 17, 2, steel);
        px(ctx, 3, 20 + bobY + Math.round(wingY * 0.75), 17, 9, neon);
        px(ctx, 6, 22 + bobY + Math.round(wingY * 0.7), 11, 4, core);
        px(ctx, 9, 20 + bobY + Math.round(wingY * 0.75), 2, 9, hullD); // Thanh chia năng lượng
        // Cánh phải
        px(ctx, 32, 16 + bobY + wingY, 19, 4, hull);
        px(ctx, 33, 16 + bobY + wingY, 17, 2, steel);
        px(ctx, 32, 20 + bobY + Math.round(wingY * 0.75), 17, 9, neon);
        px(ctx, 35, 22 + bobY + Math.round(wingY * 0.7), 11, 4, core);
        px(ctx, 41, 20 + bobY + Math.round(wingY * 0.75), 2, 9, hullD);

        // Thân tiêm kích khí động học & 2 ống phản lực đuôi
        px(ctx, 20, 17 + bobY, 12, 15, hull);
        px(ctx, 22, 20 + bobY, 8, 8, hullD);
        px(ctx, 24, 22 + bobY, 4, 4, neon);
        px(ctx, 20, 31 + bobY, 3, 5, hullDeep);
        px(ctx, 29, 31 + bobY, 3, 5, hullDeep);

        // Mào radar vút cao trên đỉnh đầu
        px(ctx, 24, 5 + bobY, 4, 9, hullD);
        px(ctx, 25, 5 + bobY, 2, 7, isAtk ? alertRed : neon);

        // Đầu & kính visor chiến đấu sắc lẹm
        px(ctx, 20, 13 + bobY, 12, 9, hull);
        px(ctx, 21, 16 + bobY, 10, 3, hullDeep);
        px(ctx, 22, 17 + bobY, 8, isScan ? 1 : 2, isAtk ? alertRed : neon);
        px(ctx, 24, 17 + bobY, 4, 1, core);

        // MỎ PHÁO RAILGUN CHĨA THẲNG XUỐNG KHỚP MUZZLEANCHOR!
        px(ctx, 23, 21 + bobY, 2, 13, hullD); // Thanh ray trái
        px(ctx, 27, 21 + bobY, 2, 13, hullD); // Thanh ray phải
        px(ctx, 25, 21 + bobY, 2, 12, neon);  // Rãnh dẫn plasma giữa nòng!
        if (isAtk) {
          // Chớp lóe đầu nòng laser ngay tại muzzleAnchor!
          px(ctx, 22, 33 + bobY, 8, 6, neon);
          px(ctx, 24, 34 + bobY, 4, 4, core);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const wingY = isFlapUp ? -8 : isFlapDn ? 7 : 0;
        const bobY = isFlapUp ? 1 : isFlapDn ? -2 : 0;
        const jetLen = isFlapUp ? 6 : 4;

        // Đầu nòng mỏ railgun vươn thẳng lên trên
        px(ctx, 23, 2 + bobY, 2, 11, hullD);
        px(ctx, 27, 2 + bobY, 2, 11, hullD);
        px(ctx, 25, 3 + bobY, 2, 10, neon);
        if (isAtk) px(ctx, 23, 0 + bobY, 6, 4, core);

        // Đôi cánh tiêm kích hologram 2 bên
        px(ctx, 1, 16 + bobY + wingY, 19, 4, hull);
        px(ctx, 2, 16 + bobY + wingY, 17, 2, steel);
        px(ctx, 3, 20 + bobY + Math.round(wingY * 0.75), 17, 9, neon);
        px(ctx, 6, 22 + bobY + Math.round(wingY * 0.7), 11, 4, core);

        px(ctx, 32, 16 + bobY + wingY, 19, 4, hull);
        px(ctx, 33, 16 + bobY + wingY, 17, 2, steel);
        px(ctx, 32, 20 + bobY + Math.round(wingY * 0.75), 17, 9, neon);
        px(ctx, 35, 22 + bobY + Math.round(wingY * 0.7), 11, 4, core);

        // Thân sau, mào radar & 2 ống phản lực phun lửa xanh neon!
        px(ctx, 20, 12 + bobY, 12, 20, hull);
        px(ctx, 24, 12 + bobY, 4, 10, neonD);
        px(ctx, 25, 13 + bobY, 2, 8, neon);
        // Cặp động cơ phản lực sau lưng
        px(ctx, 21, 31 + bobY, 3, 4, hullDeep);
        px(ctx, 28, 31 + bobY, 3, 4, hullDeep);
        px(ctx, 21, 35 + bobY, 3, jetLen, neon);
        px(ctx, 28, 35 + bobY, 3, jetLen, neon);
        px(ctx, 22, 35 + bobY, 1, 3, core);
        px(ctx, 29, 35 + bobY, 1, 3, core);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(52, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isFlapUp ? 2 : isFlapDn ? -2 : (isScan ? 1 : 0);
      const recoilX = isAtk ? -2 : 0;
      const jetLen = isAtk ? 8 : (isFlapUp ? 6 : 4);

      // Luồng đẩy phản lực sau đuôi bên trái!
      px(ctx, 13 - jetLen + recoilX, 26 + bobY, jetLen + 2, 5, neon);
      px(ctx, 15 - jetLen + recoilX, 27 + bobY, Math.max(2, jetLen - 2), 3, core);

      // Cánh tiêm kích bên xa (tạo chiều sâu 2.5D)
      if (isFlapUp) {
        px(ctx, 13 + recoilX, 5 + bobY, 14, 18, hullDeep);
      } else if (isFlapDn) {
        px(ctx, 13 + recoilX, 28 + bobY, 14, 16, hullDeep);
      } else {
        px(ctx, 12 + recoilX, 16 + bobY, 15, 9, hullDeep);
      }

      // Thân tiêm kích vát cạnh khí động học
      px(ctx, 14 + recoilX, 23 + bobY, 16, 10, hull);
      px(ctx, 16 + recoilX, 22 + bobY, 12, 2, steel);
      px(ctx, 18 + recoilX, 27 + bobY, 9, 2, neon);

      // CÁNH TIÊM KÍCH BÊN GẦN — KHUNG THÉP CĂNG MÀNG HOLOGRAM (+15% ĐIỂM NHẤN!)
      if (isFlapUp) {
        px(ctx, 14 + recoilX, 4 + bobY, 17, 20, neon);
        px(ctx, 17 + recoilX, 7 + bobY, 9, 12, core);
        px(ctx, 22 + recoilX, 3 + bobY, 5, 21, hull); // Thanh xương cánh thép
        px(ctx, 23 + recoilX, 4 + bobY, 2, 18, steel);
      } else if (isFlapDn) {
        px(ctx, 14 + recoilX, 25 + bobY, 17, 20, neon);
        px(ctx, 17 + recoilX, 30 + bobY, 9, 10, core);
        px(ctx, 22 + recoilX, 25 + bobY, 5, 20, hullD);
        px(ctx, 23 + recoilX, 26 + bobY, 2, 17, steel);
      } else {
        const diveY = isAtk ? -2 : 0;
        px(ctx, 9 + recoilX, 18 + bobY + diveY, 20, 11, neon);
        px(ctx, 12 + recoilX, 20 + bobY + diveY, 12, 5, core);
        px(ctx, 9 + recoilX, 16 + bobY + diveY, 20, 4, hull);
        px(ctx, 11 + recoilX, 16 + bobY + diveY, 16, 2, steel);
      }

      // Cổ cơ khí nối đầu tiêm kích & mào radar vút ngược
      px(ctx, 27 + recoilX, 18 + bobY, 7, 10, hull);
      px(ctx, 20 + recoilX, 12 + bobY, 14, 4, hullD); // Mào radar vút sau gáy
      px(ctx, 21 + recoilX, 13 + bobY, 11, 2, isAtk ? alertRed : neon);

      // Đầu giáp & Kính Visor sắc lẹm
      px(ctx, 31 + recoilX, 15 + bobY, 9, 9, hull);
      px(ctx, 33 + recoilX, 14 + bobY, 6, 2, steel);
      px(ctx, 35 + recoilX, 17 + bobY, 5, 3, hullDeep);
      px(ctx, 36 + recoilX, 18 + bobY, 4, isScan ? 1 : 2, isAtk ? alertRed : neon);

      // MỎ PHÁO RAILGUN TÁCH 2 THANH RAY VƯƠN SANG PHẢI KHỚP MUZZLEANCHOR!
      const railGap = isAtk ? 1 : 0;
      px(ctx, 39 + recoilX, 17 - railGap + bobY, 11, 2, hullD); // Thanh ray trên
      px(ctx, 40 + recoilX, 17 - railGap + bobY, 9, 1, steel);
      px(ctx, 39 + recoilX, 21 + railGap + bobY, 11, 2, hullD); // Thanh ray dưới
      px(ctx, 39 + recoilX, 19 + bobY, 10, 2, neon);            // Rãnh dẫn năng lượng giữa!

      if (isAtk) {
        // Chớp lửa laser trắng-xanh lam sắc bén ngay đầu nòng muzzleAnchor!
        px(ctx, 46 + recoilX, 16 + bobY, 6, 8, neon);
        px(ctx, 48 + recoilX, 18 + bobY, 4, 4, core);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[CYBER_PTERA_MODEL.id] = CYBER_PTERA_MODEL;
})();