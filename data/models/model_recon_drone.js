/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #38 (Mở màn Đợt 8 — Quân Đoàn Cơ Khí Mecha)
 * Loài: Drone Trinh Sát (id: 'recon_drone') — Hệ Không | Tier 1 Mecha (⚙ Hack EMP, Bắn Đạn Năng Lượng RANGED)
 * Đặt file tại: data/models/model_recon_drone.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 44x44 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 264x176px Sheet (~185KB RAM).
 * - Silhouette đặc trưng: **Thân giáp vát cạnh tàng hình màu thép xám xanh (#3e5d7a)** có cạnh sáng kim loại,
 *   **ống kính cảm biến Cyclops xanh neon (#2ae8ff) cỡ lớn (+15% điểm nhấn)** quét tia khi idle_b,
 *   **cặp cánh động cơ phản lực VTOL 2 bên** phun luồng ion xanh thay đổi nhịp (walk_a/walk_b), cặp ăng-ten radar
 *   và **nòng pháo plasma gắn dưới bụng** khớp tọa độ muzzleAnchor.
 * - Tư thế attack: Khóa mục tiêu, nòng pháo đẩy tới trước lóe tia năng lượng trắng-lam ngay đầu nòng (muzzleAnchor).
 * - Tư thế ko_down: Rơi nghiêng sập nguồn EMP, ống kính tắt tối xám, động cơ ngưng phun lửa (Engine tự thêm tia EMP).
 * - Đầy đủ touchRadius (36px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng ngay đầu nòng pháo.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const RECON_DRONE_MODEL = {
    id: 'recon_drone',
    name: 'Drone Trinh Sát',
    habitat: 'air',
    frameW: 44,
    frameH: 44,
    displayW: 58,
    displayH: 58,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 1 Drone cơ động, bán kính chạm rộng ~25%)
    touchRadius: 36,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -31 },
      up:    { x: 0,   y: -31 },
      left:  { x: -13, y: -28 },
      right: { x: 13,  y: -28 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 0,  y: -27 },
      right: { x: 0,  y: -27 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -32 },
      left:  { x: -20, y: -20 },
      right: { x: 20,  y: -20 }
    },
    // Khai báo muzzleAnchor chính xác ngay đầu nòng pháo plasma dưới bụng cho game.js!
    muzzleAnchor: {
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -34 },
      left:  { x: -24, y: -19 },
      right: { x: 24,  y: -19 }
    },

    /**
     * Vẽ 1 frame vào cell 44x44 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hull = pal.base;          // Thép titan xanh xám (#3e5d7a hoặc màu biến thể)
      const hullD = pal.dark;         // Khung sườn đậm
      const hullDeep = pal.deep;      // Khe tản nhiệt & nòng súng tối
      const hullL = pal.light;        // Cạnh vát phản chiếu kim loại
      const steel = '#9fb9d1';        // Viền thép sáng sắc nét
      const neon = pal.accent;        // Ống kính Cyclops & lõi ion xanh neon (#2ae8ff)
      const neonD = pal.accentDark;   // Vỏ bọc ống kính tối
      const core = '#ffffff';         // Lõi chớp laser trắng tinh
      const alertRed = '#ff425e';     // Đèn khóa mục tiêu khi bắn

      const isScan = frameName === 'idle_b';  // Chớp quét radar
      const isBoostA = frameName === 'walk_a';
      const isBoostB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
      // Rơi nghiêng sập nguồn trên đất, ống kính tắt xám, động cơ tắt lửa, ăng-ten gãy nghiêng
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(44, 0);
          ctx.scale(-1, 1);
        }
        // Cánh động cơ phản lực nằm nghiêng tắt lửa
        px(ctx, 6, 28, 9, 6, hullDeep);
        px(ctx, 29, 26, 9, 6, hullD);

        // Thân giáp vát cạnh đổ nghiêng sát đất
        px(ctx, 11, 22, 22, 13, hull);
        px(ctx, 14, 21, 16, 3, hullD);
        px(ctx, 13, 33, 18, 3, hullDeep);
        // Ăng-ten gãy gập sang bên
        px(ctx, 13, 17, 2, 5, hullD);
        px(ctx, 10, 17, 4, 2, hullDeep);

        // Ống kính Cyclops tắt nguồn xám tối (có đường nứt chéo)
        px(ctx, 18, 25, 8, 6, '#1a2029');
        px(ctx, 19, 26, 6, 4, '#364152');
        px(ctx, 20, 27, 2, 1, '#12141c');
        px(ctx, 22, 28, 2, 1, '#12141c');

        // Nòng pháo gập tắt năng lượng
        px(ctx, 31, 31, 6, 3, hullDeep);
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const hoverY = isBoostA ? -2 : isBoostB ? 1 : (isScan ? 1 : 0);
        const jetLen = isBoostA ? 6 : isBoostB ? 3 : 4;

        // Cặp ăng-ten radar trên nóc
        px(ctx, 15, 7 + hoverY, 2, 6, hullD);
        px(ctx, 27, 7 + hoverY, 2, 6, hullD);
        px(ctx, 15, 6 + hoverY, 2, 2, isAtk ? alertRed : neon);
        px(ctx, 27, 6 + hoverY, 2, 2, isAtk ? alertRed : neon);

        // CẶP CÁNH ĐỘNG CƠ PHẢN LỰC VTOL 2 BÊN + LUỒNG ION XANH
        px(ctx, 4, 15 + hoverY, 9, 8, hullD);
        px(ctx, 5, 15 + hoverY, 7, 2, steel);
        px(ctx, 31, 15 + hoverY, 9, 8, hullD);
        px(ctx, 32, 15 + hoverY, 7, 2, steel);
        // Luồng phản lực ion sắc nét bên dưới 2 động cơ
        px(ctx, 6, 23 + hoverY, 5, jetLen, neon);
        px(ctx, 7, 23 + hoverY, 3, Math.max(2, jetLen - 2), core);
        px(ctx, 33, 23 + hoverY, 5, jetLen, neon);
        px(ctx, 34, 23 + hoverY, 3, Math.max(2, jetLen - 2), core);

        // Thân giáp đa giác vát cạnh sắc bén
        px(ctx, 12, 12 + hoverY, 20, 15, hull);
        px(ctx, 15, 10 + hoverY, 14, 3, hullL);
        px(ctx, 16, 11 + hoverY, 12, 2, steel);
        px(ctx, 14, 25 + hoverY, 16, 3, hullD);

        // ỐNG KÍNH CẢM BIẾN CYCLOPS CỠ LỚN (+15% ĐIỂM NHẤN!)
        px(ctx, 16, 15 + hoverY, 12, 9, hullDeep);
        if (isScan) {
          // Chế độ quét ngang sắc nét khi idle_b
          px(ctx, 17, 19 + hoverY, 10, 2, neon);
          px(ctx, 20, 19 + hoverY, 4, 2, core);
        } else {
          px(ctx, 17, 16 + hoverY, 10, 7, isAtk ? alertRed : neon);
          px(ctx, 19, 17 + hoverY, 6, 5, neon);
          px(ctx, 20, 18 + hoverY, 3, 2, core);
        }

        // NÒNG PHÁO PLASMA DƯỚI BỤNG KHỚP CHUẨN MUZZLEANCHOR!
        px(ctx, 19, 27 + hoverY, 6, 6, hullDeep);
        px(ctx, 20, 28 + hoverY, 4, 5, hullD);
        px(ctx, 21, 31 + hoverY, 2, 2, neon);
        if (isAtk) {
          // Chớp lóe đầu nòng laser sắc nét!
          px(ctx, 19, 32 + hoverY, 6, 5, neon);
          px(ctx, 21, 33 + hoverY, 2, 3, core);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const hoverY = isBoostA ? -2 : isBoostB ? 1 : 0;
        const jetLen = isBoostA ? 6 : isBoostB ? 3 : 4;

        // Ăng-ten radar & nòng pháo nhô nhẹ phía trên
        px(ctx, 15, 7 + hoverY, 2, 6, hullD);
        px(ctx, 27, 7 + hoverY, 2, 6, hullD);
        px(ctx, 20, 8 + hoverY, 4, 4, hullDeep);
        if (isAtk) px(ctx, 20, 5 + hoverY, 4, 4, core);

        // Cặp cánh động cơ VTOL 2 bên + luồng phản lực ion
        px(ctx, 4, 15 + hoverY, 9, 8, hullD);
        px(ctx, 31, 15 + hoverY, 9, 8, hullD);
        px(ctx, 6, 23 + hoverY, 5, jetLen, neon);
        px(ctx, 7, 23 + hoverY, 3, Math.max(2, jetLen - 2), core);
        px(ctx, 33, 23 + hoverY, 5, jetLen, neon);
        px(ctx, 34, 23 + hoverY, 3, Math.max(2, jetLen - 2), core);

        // Lưng giáp thép & lõi lò phản ứng năng lượng sau lưng
        px(ctx, 12, 12 + hoverY, 20, 16, hull);
        px(ctx, 15, 11 + hoverY, 14, 3, steel);
        // Lõi lò phản ứng neon + khe tản nhiệt sau lưng
        px(ctx, 17, 16 + hoverY, 10, 8, hullDeep);
        px(ctx, 19, 18 + hoverY, 6, 4, neon);
        px(ctx, 21, 19 + hoverY, 2, 2, core);
        px(ctx, 14, 26 + hoverY, 16, 2, neonD);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(44, 0);
        ctx.scale(-1, 1);
      }

      const hoverY = isBoostA ? -2 : isBoostB ? 1 : (isScan ? 1 : 0);
      const jetLen = isBoostA ? 7 : isBoostB ? 4 : 5;
      const recoilX = isAtk ? -2 : 0; // Giật nhẹ thân khi khai hỏa!

      // Luồng đẩy phản lực sau đuôi bên trái (tăng tốc khi walk_a/walk_b!)
      px(ctx, 11 - jetLen + recoilX, 17 + hoverY, jetLen + 2, 6, neon);
      px(ctx, 13 - jetLen + recoilX, 19 + hoverY, Math.max(2, jetLen - 2), 2, core);

      // Ăng-ten radar nghiêng khí động học trên nóc
      px(ctx, 14 + recoilX, 8 + hoverY, 2, 6, hullD);
      px(ctx, 12 + recoilX, 7 + hoverY, 3, 2, isAtk ? alertRed : neon);

      // Thân giáp khí động học vát nhọn về phía trước
      px(ctx, 11 + recoilX, 13 + hoverY, 21, 14, hull);
      px(ctx, 14 + recoilX, 11 + hoverY, 15, 3, hullL);
      px(ctx, 16 + recoilX, 12 + hoverY, 12, 2, steel);
      px(ctx, 12 + recoilX, 24 + hoverY, 18, 3, hullD);

      // Cánh động cơ phản lực VTOL bên gần + vệt ion đẩy xuống
      px(ctx, 16 + recoilX, 18 + hoverY, 9, 7, hullD);
      px(ctx, 17 + recoilX, 19 + hoverY, 7, 2, steel);
      px(ctx, 18 + recoilX, 25 + hoverY, 5, Math.max(3, jetLen - 1), neon);
      px(ctx, 19 + recoilX, 25 + hoverY, 3, 2, core);

      // ỐNG KÍNH CYCLOPS MẶT TRƯỚC BÊN PHẢI (+15% ĐIỂM NHẤN!)
      px(ctx, 27 + recoilX, 15 + hoverY, 7, 9, hullDeep);
      if (isScan) {
        px(ctx, 29 + recoilX, 19 + hoverY, 5, 2, neon);
        px(ctx, 31 + recoilX, 19 + hoverY, 3, 2, core);
      } else {
        px(ctx, 29 + recoilX, 16 + hoverY, 5, 7, isAtk ? alertRed : neon);
        px(ctx, 30 + recoilX, 17 + hoverY, 4, 5, neon);
        px(ctx, 32 + recoilX, 18 + hoverY, 2, 2, core);
      }

      // NÒNG PHÁO PLASMA DƯỚI BỤNG VƯƠN VỀ PHÍA PHẢI KHỚP MUZZLEANCHOR!
      px(ctx, 25 + recoilX, 25 + hoverY, 11, 5, hullDeep);
      px(ctx, 26 + recoilX, 26 + hoverY, 9, 2, steel);
      px(ctx, 34 + recoilX, 26 + hoverY, 3, 3, neon);

      if (isAtk) {
        // Chớp lửa đầu nòng laser trắng-lam sắc nét ngay tại muzzleAnchor!
        px(ctx, 36 + recoilX, 24 + hoverY, 7, 7, neon);
        px(ctx, 38 + recoilX, 26 + hoverY, 5, 3, core);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[RECON_DRONE_MODEL.id] = RECON_DRONE_MODEL;
})();