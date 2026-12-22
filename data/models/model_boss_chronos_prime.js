/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #49 (Đợt 9 — 5 Siêu Boss Huyền Thoại)
 * Siêu Boss: Thần Lõi Chronos Prime (id: 'boss_chronos_prime') — Hệ Cạn | Trùm Tối Thượng Lv.100 (Mecha Laser + Lôi Điện Lightning)
 * Đặt file tại: data/models/model_boss_chronos_prime.js
 *
 * Đặc tả HD Pixel Art Siêu Boss (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 64x64 px (Siêu Boss Tối Thượng) | 4 hướng x 6 frame cốt lõi -> 384x256px Sheet (~393KB RAM).
 * - Kích thước hiển thị uy nghi nhất game: displayW/H = 128x128 px, touchRadius = 76 px.
 * - Silhouette đặc trưng: **Cánh tản nhiệt năng lượng Chronos xòe hình vương miện sau lưng + Cặp Đại Pháo Railgun Laser
 *   hạng nặng gắn 2 vai phát sáng lôi điện (#00f7ff) (+15% điểm nhấn)**, **hộp sọ Bạo Chúa Cơ Khí đội vương miện hoàng kim
 *   (#f0c850)**, **Lõi Thời Gian Chronos rực sáng giữa ngực**, giáp titan xanh đêm (#263854) viền vàng kim và đuôi tụ điện.
 * - Tư thế attack: Mở rộng bộ hàm thủy lực đồng bộ cùng cặp Đại Pháo Laser vai, tụ chớp sét trắng-xanh cực nét ngay muzzleAnchor.
 * - Tư thế ko_down: Đổ nghiêng thân Titan sập nguồn EMP, tắt toàn bộ cánh tản nhiệt năng lượng, pháo vai, Lõi Chronos & kính visor.
 * - Đầy đủ touchRadius (76px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng căn chuẩn nòng pháo laser Boss.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const BOSS_CHRONOS_PRIME_MODEL = {
    id: 'boss_chronos_prime',
    name: 'Thần Lõi Chronos Prime',
    habitat: 'land',
    frameW: 64,
    frameH: 64,
    displayW: 128,
    displayH: 128,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Siêu Boss Tối Thượng Lv.100 lớn nhất game, bán kính chạm rộng ~24%)
    touchRadius: 76,

    // Điểm neo chuẩn 4 hướng cho Boss (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -68 },
      up:    { x: 0,   y: -70 },
      left:  { x: -36, y: -64 },
      right: { x: 36,  y: -64 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -50 },
      up:    { x: 0,  y: -50 },
      left:  { x: 4,  y: -50 },
      right: { x: -4, y: -50 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -40 },
      up:    { x: 0,   y: -60 },
      left:  { x: -50, y: -48 },
      right: { x: 50,  y: -48 }
    },
    // Khai báo muzzleAnchor chính xác ngay tâm phóng Laser Lôi Điện / đầu nòng pháo cho game.js!
    muzzleAnchor: {
      down:  { x: 0,   y: -34 },
      up:    { x: 0,   y: -66 },
      left:  { x: -58, y: -48 },
      right: { x: 58,  y: -48 }
    },

    /**
     * Vẽ 1 frame vào cell 64x64 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hull = pal.base;          // Giáp hợp kim nguyên thủy xanh đêm (#263854)
      const hullD = pal.dark;         // Khung sườn tối
      const hullDeep = pal.deep;      // Khớp piston xa & khoang hàm sâu
      const hullL = pal.light;        // Mặt vát kim loại sáng
      const gold = '#f0c850';         // Viền giáp & vương miện hoàng kim Kỷ Nguyên Thép
      const steel = '#b5d0e8';        // Viền thép sắc nét & răng cưa titan
      const neon = pal.accent;        // Năng lượng Lõi Chronos, pháo laser & lôi điện (#00f7ff)
      const neonD = pal.accentDark;   // Đường dẫn năng lượng đậm
      const core = '#ffffff';         // Lõi chùm tia laser / tia sét trắng chói

      const isPulse = frameName === 'idle_b';
      const isStepA = frameName === 'walk_a';
      const isStepB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / BẠI TRẬN (KO_DOWN) =========
      // Thân Titan đổ nghiêng, cánh tản nhiệt lưng, đại pháo vai, Lõi Chronos & kính visor tắt tối hoàn toàn
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(64, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi tụ điện tắt tối bên trái
        px(ctx, 2, 41, 15, 6, hullDeep);
        px(ctx, 5, 40, 9, 2, '#223142');

        // Cánh tản nhiệt lưng & đại pháo vai tắt nguồn
        px(ctx, 16, 22, 4, 10, hullD);
        px(ctx, 22, 19, 4, 13, hullD);
        px(ctx, 28, 22, 14, 6, hullD);      // Thân đại pháo laser tắt tối
        px(ctx, 38, 23, 6, 3, '#1a2533');   // Đầu nòng pháo tắt

        // Thân giáp Titan đổ nghiêng & Lõi Chronos tắt tối
        px(ctx, 14, 31, 27, 16, hull);
        px(ctx, 16, 31, 23, 3, gold);
        px(ctx, 15, 43, 25, 4, hullD);
        px(ctx, 24, 36, 8, 6, '#1a2533');   // Lõi Chronos tắt
        px(ctx, 18, 46, 10, 9, hullDeep);
        px(ctx, 30, 46, 10, 9, hullD);
        px(ctx, 31, 53, 9, 2, gold);

        // Hộp sọ Thần Lõi đội vương miện vàng & kính visor tắt tối bên phải
        px(ctx, 38, 30, 18, 14, hull);
        px(ctx, 40, 27, 12, 4, gold);       // Vương miện hoàng kim
        px(ctx, 45, 34, 6, 3, '#141d26');   // Kính visor tắt nguồn
        px(ctx, 47, 40, 9, 4, hullDeep);    // Khe hàm hé
        px(ctx, 48, 40, 2, 2, steel);
        px(ctx, 52, 40, 2, 2, steel);
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const bobY = isPulse ? 1 : (isStepA || isStepB ? -1 : 0);
        const legL = isStepA ? -3 : (isStepB ? 3 : 0);
        const legR = isStepA ? 3 : (isStepB ? -3 : 0);
        const glow = isAtk || isPulse ? core : neon;

        // CÁNH TẢN NHIỆT NĂNG LƯỢNG CHRONOS XÒE SAU LƯNG (+15% ĐIỂM NHẤN!)
        // Cánh trái
        px(ctx, 4,  8  + bobY, 15, 5, hullD); px(ctx, 5,  9  + bobY, 12, 3, neon);
        px(ctx, 7,  15 + bobY, 13, 4, hullD); px(ctx, 8,  16 + bobY, 10, 2, glow);
        // Cánh phải
        px(ctx, 45, 8  + bobY, 15, 5, hullD); px(ctx, 47, 9  + bobY, 12, 3, neon);
        px(ctx, 44, 15 + bobY, 13, 4, hullD); px(ctx, 46, 16 + bobY, 10, 2, glow);

        // CẶP ĐẠI PHÁO RAILGUN LASER HẠNG NẶNG GẮN 2 VAI CHĨA THẲNG PHÍA TRƯỚC!
        px(ctx, 10, 19 + bobY, 8, 11, hullD);
        px(ctx, 11, 20 + bobY, 6, 8, steel);
        px(ctx, 12, 23 + bobY, 4, 6, isAtk ? core : neon);
        px(ctx, 11, 19 + bobY, 6, 2, gold);

        px(ctx, 46, 19 + bobY, 8, 11, hullD);
        px(ctx, 47, 20 + bobY, 6, 8, steel);
        px(ctx, 48, 23 + bobY, 4, 6, isAtk ? core : neon);
        px(ctx, 47, 19 + bobY, 6, 2, gold);

        // Thân giáp Titan đồ sộ & LÕI THỜI GIAN CHRONOS RỰC SÁNG GIỮA NGỰC
        px(ctx, 17, 22 + bobY, 30, 22, hull);
        px(ctx, 19, 22 + bobY, 26, 4, hullL);
        px(ctx, 18, 39 + bobY, 28, 5, hullD);
        // Khung vàng kim & Lõi Chronos trung tâm
        px(ctx, 25, 29 + bobY, 14, 11, gold);
        px(ctx, 26, 30 + bobY, 12, 9, hullDeep);
        px(ctx, 27, 31 + bobY, 10, 7, neon);
        px(ctx, 29, 32 + bobY, 6, 5, glow);

        // Cặp tay trước 2 vuốt năng lượng
        px(ctx, 13, 33 + bobY, 6, 6, hullD);
        px(ctx, 12, 38 + bobY, 5, 4, neon);
        px(ctx, 45, 33 + bobY, 6, 6, hullD);
        px(ctx, 47, 38 + bobY, 5, 4, neon);

        // Cặp đùi piston Titan siêu nặng bọc giáp vàng kim
        px(ctx, 15, 41 + bobY + legL, 11, 16, hull);
        px(ctx, 16, 42 + bobY + legL, 9, 4, gold);
        px(ctx, 19, 47 + bobY + legL, 3, 6, neon);
        px(ctx, 14, 55 + bobY + legL, 12, 4, hullDeep);
        px(ctx, 15, 57 + bobY + legL, 3, 2, steel);
        px(ctx, 22, 57 + bobY + legL, 3, 2, steel);

        px(ctx, 38, 41 + bobY + legR, 11, 16, hull);
        px(ctx, 39, 42 + bobY + legR, 9, 4, gold);
        px(ctx, 42, 47 + bobY + legR, 3, 6, neon);
        px(ctx, 38, 55 + bobY + legR, 12, 4, hullDeep);
        px(ctx, 39, 57 + bobY + legR, 3, 2, steel);
        px(ctx, 46, 57 + bobY + legR, 3, 2, steel);

        // HỘP SỌ THẦN LÕI ĐỘI VƯƠNG MIỆN HOÀNG KIM 3 NHÁNH (+15% ĐIỂM NHẤN!)
        const hy = 9 + bobY + (isAtk ? 2 : 0);
        // Vương miện hoàng kim 3 nhánh rực sáng lôi điện
        px(ctx, 20, hy - 5, 4, 7, gold);
        px(ctx, 29, hy - 7, 6, 9, gold); px(ctx, 31, hy - 6, 2, 5, glow);
        px(ctx, 40, hy - 5, 4, 7, gold);

        // Khối hộp sọ Titan vuông dày
        px(ctx, 18, hy, 28, 16, hull);
        px(ctx, 20, hy, 24, 3, steel);
        // Kính visor ngang xuyên mặt sắc lạnh
        px(ctx, 19, hy + 5, 26, 4, hullDeep);
        px(ctx, 20, hy + 6, 24, 2, neon);
        px(ctx, 26, hy + 6, 12, 2, core);

        // Bộ hàm thủy lực tích hợp Lò Phóng Laser Lôi Điện ngay muzzleAnchor!
        const jawOpen = isAtk ? 8 : (isPulse ? 3 : 2);
        px(ctx, 21, hy + 14, 22, 3 + jawOpen, hullDeep);
        if (isAtk) {
          // Chùm tia tụ năng lượng trong hàm & 2 đại pháo vai lóe chớp trắng-xanh!
          px(ctx, 23, hy + 15, 18, 6, neon);
          px(ctx, 27, hy + 16, 10, 5, core);
          px(ctx, 11, 28 + bobY, 6, 4, core);
          px(ctx, 47, 28 + bobY, 6, 4, core);
        }
        // Răng cưa titan trên
        px(ctx, 22, hy + 14, 3, 3, core);
        px(ctx, 28, hy + 14, 2, 3, steel);
        px(ctx, 34, hy + 14, 2, 3, steel);
        px(ctx, 39, hy + 14, 3, 3, core);
        px(ctx, 22, hy + 16 + jawOpen, 20, 4, hullD);
        px(ctx, 24, hy + 17 + jawOpen, 16, 2, gold);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const bobY = isPulse ? 1 : (isStepA || isStepB ? -1 : 0);
        const legL = isStepA ? -3 : (isStepB ? 3 : 0);
        const legR = isStepA ? 3 : (isStepB ? -3 : 0);
        const tailSway = isStepA ? -4 : (isStepB ? 4 : 0);
        const glow = isAtk || isPulse ? core : neon;

        // Vương miện hoàng kim & lóe tia laser phía trước khi attack
        px(ctx, 21, 9 + bobY, 22, 12, hull);
        px(ctx, 23, 7 + bobY, 18, 4, gold);
        if (isAtk) {
          px(ctx, 26, 2 + bobY, 12, 5, neon);
          px(ctx, 29, 2 + bobY, 6, 4, core);
        }

        // Cặp Đại Pháo Railgun Laser vai hướng lên trên
        px(ctx, 10, 12 + bobY, 8, 13, hullD);
        px(ctx, 12, 7  + bobY, 4, 7, steel);
        px(ctx, 13, 6  + bobY, 2, 4, isAtk ? core : neon);

        px(ctx, 46, 12 + bobY, 8, 13, hullD);
        px(ctx, 48, 7  + bobY, 4, 7, steel);
        px(ctx, 49, 6  + bobY, 2, 4, isAtk ? core : neon);

        // Cánh tản nhiệt năng lượng Chronos xòe 2 bên
        px(ctx, 4,  18 + bobY, 14, 5, hullD); px(ctx, 5,  19 + bobY, 11, 3, neon);
        px(ctx, 46, 18 + bobY, 14, 5, hullD); px(ctx, 48, 19 + bobY, 11, 3, neon);

        // Thân lưng Titan rộng & Lõi Phản Ứng Lưng viền vàng kim
        px(ctx, 16, 19 + bobY, 32, 23, hull);
        px(ctx, 18, 20 + bobY, 28, 4, hullL);
        px(ctx, 26, 20 + bobY, 12, 16, gold);
        px(ctx, 28, 22 + bobY, 8, 12, hullDeep);
        px(ctx, 29, 23 + bobY, 6, 10, neon);
        px(ctx, 31, 25 + bobY, 2, 6, glow);

        // Cặp đùi sau Titan
        px(ctx, 15, 39 + bobY + legL, 11, 16, hull);
        px(ctx, 16, 41 + bobY + legL, 8, 3, gold);
        px(ctx, 14, 53 + bobY + legL, 12, 4, hullDeep);

        px(ctx, 38, 39 + bobY + legR, 11, 16, hull);
        px(ctx, 40, 41 + bobY + legR, 8, 3, gold);
        px(ctx, 38, 53 + bobY + legR, 12, 4, hullDeep);

        // Đuôi tụ điện ở giữa
        px(ctx, 27 + Math.round(tailSway * 0.5), 40 + bobY, 10, 10, hullD);
        px(ctx, 28 + tailSway, 48 + bobY, 8, 11, hull);
        px(ctx, 30 + tailSway, 49 + bobY, 4, 9, neon);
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
      const tailWag = isStepA ? -1 : (isStepB ? 1 : 0);
      const glow = isAtk || isPulse ? core : neon;

      // Đùi xa (màu tối tạo chiều sâu 2.5D)
      px(ctx, 31 + strideB, 39 + bobY, 10, 18, hullDeep);
      px(ctx, 28 + strideB, 55 + bobY, 13, 4, '#131d29');

      // Đuôi tụ điện lôi điện bên phải (giữ x <= 62 cho outline 1px)
      px(ctx, 42, 31 + bobY + tailWag, 9, 9, hullD);
      px(ctx, 49, 32 + bobY + tailWag, 8, 7, hull);
      px(ctx, 56, 33 + bobY + tailWag, 6, 5, gold);
      px(ctx, 44, 34 + bobY + tailWag, 14, 2, neon);

      // CÁNH TẢN NHIỆT NĂNG LƯỢNG CHRONOS DỰNG NGHIÊNG SAU LƯNG (+15% ĐIỂM NHẤN!)
      px(ctx, 32, 8  + bobY, 6, 15, hullD); px(ctx, 33, 7  + bobY, 4, 13, neon); px(ctx, 34, 9 + bobY, 2, 8, glow);
      px(ctx, 39, 12 + bobY, 6, 14, hullD); px(ctx, 40, 11 + bobY, 4, 12, neon);
      px(ctx, 46, 18 + bobY, 5, 11, hullD); px(ctx, 47, 18 + bobY, 3, 9, neonD);

      // THÂN GIÁP TITAN SIÊU NẶNG & LÕI CHRONOS BÊN NGỰC
      px(ctx, 20, 23 + bobY, 26, 19, hull);
      px(ctx, 22, 23 + bobY, 22, 4, hullL);
      px(ctx, 21, 38 + bobY, 24, 4, hullD);
      // Tấm giáp vàng kim & Lõi Chronos rực sáng
      px(ctx, 24, 27 + bobY, 14, 9, gold);
      px(ctx, 25, 28 + bobY, 12, 7, hullDeep);
      px(ctx, 26, 29 + bobY, 10, 5, neon);
      px(ctx, 28, 30 + bobY, 6, 3, glow);

      // Đùi gần Titan cơ bắp bọc giáp vàng kim & 3 móng thép
      px(ctx, 32 + strideA, 34 + bobY, 12, 23, hull);
      px(ctx, 33 + strideA, 35 + bobY, 10, 5, gold);
      px(ctx, 36 + strideA, 42 + bobY, 3, 8, neon);
      px(ctx, 29 + strideA, 55 + bobY, 15, 4, hullDeep);
      px(ctx, 28 + strideA, 56 + bobY, 3, 3, steel);

      // Tay trước 2 vuốt năng lượng
      px(ctx, 17, 33 + bobY, 7, 5, hullD);
      px(ctx, 14, 37 + bobY, 5, 4, neon);

      // ĐẠI PHÁO RAILGUN LASER HẠNG NẶNG GẮN VAI CHĨA THẲNG HƯỚNG TRÁI!
      px(ctx, 19 + atkX, 11 + bobY, 17, 8, hullD);
      px(ctx, 21 + atkX, 11 + bobY, 13, 3, gold);
      px(ctx, 10 + atkX, 12 + bobY, 11, 5, steel); // Nòng ray pháo dài vươn trên đầu
      px(ctx, 11 + atkX, 14 + bobY, 19, 2, neon);  // Mạch tụ laser lôi điện
      if (isAtk) {
        px(ctx, 6 + atkX, 11 + bobY, 5, 6, neon);
        px(ctx, 7 + atkX, 12 + bobY, 4, 4, core);
      }

      // CỔ BỌC GIÁP & HỘP SỌ THẦN LÕI ĐỘI VƯƠNG MIỆN HOÀNG KIM HƯỚNG TRÁI (giữ x >= 2 khi atkX = -2)
      const jawDrop = isAtk ? 7 : (isPulse ? 2 : 0);
      px(ctx, 17 + atkX, 19 + bobY, 9, 11, hullD);
      px(ctx, 18 + atkX, 20 + bobY, 7, 5, hull);

      // Vương miện hoàng kim vút cao trên đỉnh đầu
      px(ctx, 14 + atkX, 7 + bobY, 6, 8, gold);
      px(ctx, 15 + atkX, 6 + bobY, 3, 4, glow);

      // Hộp sọ Titan vuông dày
      px(ctx, 4 + atkX, 15 + bobY, 18, 11, hull);
      px(ctx, 6 + atkX, 15 + bobY, 15, 3, steel);
      // Kính visor lôi điện sắc lạnh
      px(ctx, 9 + atkX, 18 + bobY, 8, 4, hullDeep);
      px(ctx, 9 + atkX, 19 + bobY, 7, 2, neon);
      px(ctx, 10 + atkX, 19 + bobY, 3, 1, core);

      // Bộ hàm thủy lực & Lò Phóng Laser Lôi Điện ngay muzzleAnchor khi attack!
      px(ctx, 5 + atkX, 25 + bobY, 14, 3 + jawDrop, hullDeep);
      if (isAtk) {
        px(ctx, 7 + atkX, 26 + bobY, 9, 5, neon);
        px(ctx, 1, 24 + bobY, 6, 7, neon);
        px(ctx, 1, 25 + bobY, 5, 5, core);
      }
      // Răng cưa titan trên & dưới
      px(ctx, 5 + atkX, 25 + bobY, 2, 3, core);
      px(ctx, 9 + atkX, 25 + bobY, 2, 3, steel);
      px(ctx, 13 + atkX, 25 + bobY, 2, 3, core);
      px(ctx, 6 + atkX, 26 + bobY + jawDrop, 2, 2, steel);
      px(ctx, 10 + atkX, 26 + bobY + jawDrop, 2, 2, core);
      px(ctx, 14 + atkX, 26 + bobY + jawDrop, 2, 2, steel);
      // Hàm dưới viền vàng kim
      px(ctx, 6 + atkX, 28 + bobY + jawDrop, 13, 4, hullD);
      px(ctx, 7 + atkX, 29 + bobY + jawDrop, 11, 2, gold);
    }
  };

  window.CUSTOM_CREATURE_MODELS['boss_chronos_prime'] = BOSS_CHRONOS_PRIME_MODEL;
})();