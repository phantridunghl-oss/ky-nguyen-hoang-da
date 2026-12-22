/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #46 (Mở màn Đợt 9 — 5 Siêu Boss Huyền Thoại)
 * Siêu Boss: Nữ Hoàng Độc Tơ Arachne (id: 'boss_arachne') — Hệ Cạn | Siêu Boss Đầm Lầy (Nguyên tố Độc Poison)
 * Đặt file tại: data/models/model_boss_arachne.js
 *
 * Đặc tả HD Pixel Art Siêu Boss (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 64x64 px (Siêu Boss Huyền Thoại) | 4 hướng x 6 frame cốt lõi -> 384x256px Sheet (~393KB RAM).
 * - Kích thước hiển thị lớn uy nghi: displayW/H = 112x112 px, touchRadius = 68 px.
 * - Silhouette đặc trưng: **Bụng Nhện Chúa khổng lồ mang hoa văn đồng hồ cát & túi nọc độc dạ quang xanh axit (#8aff42)
 *   (+15% điểm nhấn)**, **8 chân nhện gai góc khớp dài bọc giáp kitin tím hoàng gia (#59236e)** có đốt gối phát sáng,
 *   **vương miện gai kitin**, **cụm 6 mắt độc dạ quang xếp tầng** và **cặp răng nanh khổng lồ nhỏ giọt axit**.
 * - Tư thế attack: Nhổm cao cặp chân trước đe dọa, tách toạc cặp nanh độc lộ khoang phun tơ axit bùng sáng ngay muzzleAnchor.
 * - Tư thế ko_down: Quỵ sụp co quắp 8 chân, bụng độc nghiêng xẹp, 6 mắt độc & túi nọc tắt mờ tối.
 * - Đầy đủ touchRadius (68px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng chuẩn xác để bắn kỹ năng Boss.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const BOSS_ARACHNE_MODEL = {
    id: 'boss_arachne',
    name: 'Nữ Hoàng Độc Tơ Arachne',
    habitat: 'land',
    frameW: 64,
    frameH: 64,
    displayW: 112,
    displayH: 112,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Siêu Boss thân rộng 8 chân dài, bán kính chạm lớn ~24%)
    touchRadius: 68,

    // Điểm neo chuẩn 4 hướng cho Boss (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -42 },
      up:    { x: 0,   y: -56 },
      left:  { x: -34, y: -40 },
      right: { x: 34,  y: -40 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -52 },
      up:    { x: 0,  y: -52 },
      left:  { x: 4,  y: -52 },
      right: { x: -4, y: -52 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -62 },
      left:  { x: -44, y: -33 },
      right: { x: 44,  y: -33 }
    },
    // Khai báo muzzleAnchor chính xác ngay khe cặp nanh độc để game.js bắn kỹ năng Boss (cầu độc / lưới tơ)!
    muzzleAnchor: {
      down:  { x: 0,   y: -19 },
      up:    { x: 0,   y: -67 },
      left:  { x: -49, y: -33 },
      right: { x: 49,  y: -33 }
    },

    /**
     * Vẽ 1 frame vào cell 64x64 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const chitin = pal.base;         // Giáp kitin tím hoàng gia (#59236e)
      const chitinD = pal.dark;        // Mảng giáp tối
      const chitinDeep = pal.deep;     // Chân xa & khe giáp sâu
      const chitinL = pal.light;       // Cạnh vát kitin tím sáng
      const violet = '#9a4ec2';        // Điểm nhấn viền giáp tím rực
      const venom = pal.accent;        // Độc tố dạ quang xanh axit (#8aff42)
      const venomD = pal.accentDark;   // Độc tố đậm
      const core = '#ffffff';          // Lõi axit trắng chói
      const fang = '#d9f7c8';          // Mũi nanh sắc trắng xanh

      const isPulse = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI BẠI TRẬN / GỤC NGÃ (KO_DOWN) =========
      // Quỵ sụp co quắp 8 chân chổng nhẹ, bụng độc nghiêng xẹp, mắt & túi nọc tắt mờ
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(64, 0);
          ctx.scale(-1, 1);
        }
        // Bụng nhện chúa đổ xẹp bên trái
        px(ctx, 8, 28, 24, 18, chitinD);
        px(ctx, 10, 26, 20, 16, chitin);
        px(ctx, 13, 30, 12, 8, '#365429'); // Túi độc tắt mờ
        px(ctx, 16, 32, 6, 4, '#24381c');

        // 4 cặp chân co quắp gập lên xuống bất động
        px(ctx, 10, 44, 5, 10, chitinDeep);
        px(ctx, 17, 45, 5, 11, chitinD);
        px(ctx, 25, 45, 5, 11, chitinD);
        px(ctx, 33, 44, 5, 10, chitinDeep);
        // Khớp chân chổng ngược phía trên
        px(ctx, 18, 20, 4, 8, chitinDeep);
        px(ctx, 27, 19, 4, 9, chitinD);
        px(ctx, 36, 21, 4, 9, chitinD);

        // Đầu ngực & cặp nanh rũ xuống bên phải, 6 mắt tắt tối
        px(ctx, 30, 32, 16, 13, chitin);
        px(ctx, 33, 30, 10, 4, chitinD);   // Vương miện gai rũ
        px(ctx, 40, 36, 5, 3, '#1e1624');  // Cụm mắt tắt tối
        px(ctx, 45, 39, 7, 5, chitinDeep); // Nanh khép rũ
        px(ctx, 49, 42, 4, 3, '#72826c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const bobY = isPulse ? 1 : (isWalkA || isWalkB ? -1 : 0);
        const sA = isWalkA ? -3 : (isWalkB ? 3 : 0);
        const sB = isWalkA ? 3 : (isWalkB ? -3 : 0);
        const rearLift = isAtk ? -6 : 0;
        const sacCore = isAtk || isPulse ? core : venom;

        // BỤNG NHỆN CHÚA KHỔNG LỒ VỒNG CAO PHÍA SAU (+15% ĐIỂM NHẤN!)
        px(ctx, 18, 6 + bobY, 28, 22, chitinD);
        px(ctx, 20, 4 + bobY, 24, 20, chitin);
        px(ctx, 23, 5 + bobY, 18, 5, chitinL);
        // Hoa văn đồng hồ cát & túi nọc phát sáng rực trên đỉnh bụng
        px(ctx, 26, 8 + bobY, 12, 5, venom);
        px(ctx, 29, 13 + bobY, 6, 4, venom);
        px(ctx, 27, 17 + bobY, 10, 4, venomD);
        px(ctx, 29, 9 + bobY, 6, 3, sacCore);
        // 2 túi nọc phụ 2 bên hông bụng
        px(ctx, 20, 14 + bobY, 4, 5, venom);
        px(ctx, 40, 14 + bobY, 4, 5, venom);

        // 8 CHÂN NHỆN GAI GÓC KHỚP DÀI XÒE RỘNG 2 BÊN (giữ biên [2..62])
        // Cặp 4 (sau cùng)
        px(ctx, 6,  14 + bobY + sA, 14, 4, chitinDeep);
        px(ctx, 3,  17 + bobY + sA, 4, 15, chitinDeep);
        px(ctx, 44, 14 + bobY + sB, 14, 4, chitinDeep);
        px(ctx, 57, 17 + bobY + sB, 4, 15, chitinDeep);

        // Cặp 3 (giữa sau)
        px(ctx, 6,  23 + bobY + sB, 14, 4, chitinD);
        px(ctx, 2,  26 + bobY + sB, 5, 16, chitinD);
        px(ctx, 5,  24 + bobY + sB, 2, 2, venom); // Đốt gối phát sáng
        px(ctx, 44, 23 + bobY + sA, 14, 4, chitinD);
        px(ctx, 57, 26 + bobY + sA, 5, 16, chitinD);
        px(ctx, 57, 24 + bobY + sA, 2, 2, venom);

        // Cặp 2 (giữa trước)
        px(ctx, 9,  30 + bobY + sA, 13, 4, chitin);
        px(ctx, 5,  33 + bobY + sA, 5, 18, chitin);
        px(ctx, 7,  32 + bobY + sA, 2, 2, venom);
        px(ctx, 6,  49 + bobY + sA, 3, 4, violet);
        px(ctx, 42, 30 + bobY + sB, 13, 4, chitin);
        px(ctx, 54, 33 + bobY + sB, 5, 18, chitin);
        px(ctx, 55, 32 + bobY + sB, 2, 2, venom);
        px(ctx, 55, 49 + bobY + sB, 3, 4, violet);

        // Cặp 1 (chân trước chiến đấu — nhổm cao đe dọa khi attack!)
        px(ctx, 13, 35 + bobY + sB + rearLift, 11, 5, chitin);
        px(ctx, 10, 39 + bobY + sB + rearLift, 5, 17, chitin);
        px(ctx, 11, 38 + bobY + sB + rearLift, 3, 2, venom);
        px(ctx, 11, 53 + bobY + sB + rearLift, 3, 5, isAtk ? venom : fang);

        px(ctx, 40, 35 + bobY + sA + rearLift, 11, 5, chitin);
        px(ctx, 49, 39 + bobY + sA + rearLift, 5, 17, chitin);
        px(ctx, 50, 38 + bobY + sA + rearLift, 3, 2, venom);
        px(ctx, 50, 53 + bobY + sA + rearLift, 3, 5, isAtk ? venom : fang);

        // ĐẦU NGỰC GIÁP KITIN & VƯƠNG MIỆN GAI NỮ HOÀNG
        const hy = 22 + bobY + (isAtk ? 2 : 0);
        px(ctx, 20, hy, 24, 18, chitin);
        px(ctx, 22, hy, 20, 4, chitinL);
        // Vương miện 3 gai kitin tím rực
        px(ctx, 23, hy - 4, 3, 5, violet);
        px(ctx, 30, hy - 6, 4, 7, violet); px(ctx, 31, hy - 5, 2, 3, venom);
        px(ctx, 38, hy - 4, 3, 5, violet);

        // CỤM 6 MẮT ĐỘC DẠ QUANG XẾP TẦNG ĐẶC TRƯNG NHỆN CHÚA!
        px(ctx, 22, hy + 5, 20, 7, chitinDeep);
        // 2 mắt lớn trung tâm
        px(ctx, 26, hy + 7, 4, 4, venom); px(ctx, 27, hy + 8, 2, 2, core);
        px(ctx, 34, hy + 7, 4, 4, venom); px(ctx, 35, hy + 8, 2, 2, core);
        // 4 mắt phụ xếp tầng 2 bên
        px(ctx, 22, hy + 6, 3, 2, venom);
        px(ctx, 23, hy + 9, 2, 2, venomD);
        px(ctx, 39, hy + 6, 3, 2, venom);
        px(ctx, 39, hy + 9, 2, 2, venomD);

        // CẶP RĂNG NANH KHỔNG LỒ NHỎ GIỌT AXIT & KHOANG PHUN ĐỘC
        const fangSpread = isAtk ? 3 : 0;
        px(ctx, 23 - fangSpread, hy + 15, 7, 9, chitinD);
        px(ctx, 24 - fangSpread, hy + 21, 5, 6, fang);
        px(ctx, 25 - fangSpread, hy + 25, 3, 3, venom);

        px(ctx, 34 + fangSpread, hy + 15, 7, 9, chitinD);
        px(ctx, 35 + fangSpread, hy + 21, 5, 6, fang);
        px(ctx, 36 + fangSpread, hy + 25, 3, 3, venom);

        // Khoang phun độc bùng sáng ngay muzzleAnchor khi attack (KHÔNG vẽ aura tròn!)
        if (isAtk) {
          px(ctx, 28, hy + 16, 8, 8, venom);
          px(ctx, 30, hy + 18, 4, 5, core);
          px(ctx, 29, hy + 25, 6, 3, venom);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const bobY = isPulse ? 1 : (isWalkA || isWalkB ? -1 : 0);
        const sA = isWalkA ? -3 : (isWalkB ? 3 : 0);
        const sB = isWalkA ? 3 : (isWalkB ? -3 : 0);
        const sacCore = isAtk || isPulse ? core : venom;

        // Cặp nanh độc & vương miện gai nhô lên phía trước
        px(ctx, 24, 7 + bobY, 5, 7, fang);
        px(ctx, 35, 7 + bobY, 5, 7, fang);
        if (isAtk) {
          px(ctx, 29, 3 + bobY, 6, 6, venom);
          px(ctx, 30, 4 + bobY, 4, 4, core);
        }
        px(ctx, 21, 13 + bobY, 22, 13, chitin);
        px(ctx, 30, 10 + bobY, 4, 5, violet);

        // 8 chân nhện xòe rộng đối xứng
        px(ctx, 8,  13 + bobY + sA, 14, 4, chitin);
        px(ctx, 5,  16 + bobY + sA, 5, 14, chitin);
        px(ctx, 42, 13 + bobY + sB, 14, 4, chitin);
        px(ctx, 54, 16 + bobY + sB, 5, 14, chitin);

        px(ctx, 5,  24 + bobY + sB, 15, 4, chitinD);
        px(ctx, 2,  27 + bobY + sB, 5, 15, chitinD);
        px(ctx, 44, 24 + bobY + sA, 15, 4, chitinD);
        px(ctx, 57, 27 + bobY + sA, 5, 15, chitinD);

        px(ctx, 6,  34 + bobY + sA, 14, 4, chitin);
        px(ctx, 4,  37 + bobY + sA, 5, 16, chitin);
        px(ctx, 6,  35 + bobY + sA, 2, 2, venom);
        px(ctx, 44, 34 + bobY + sB, 14, 4, chitin);
        px(ctx, 55, 37 + bobY + sB, 5, 16, chitin);
        px(ctx, 56, 35 + bobY + sB, 2, 2, venom);

        px(ctx, 11, 42 + bobY + sB, 11, 4, chitinD);
        px(ctx, 9,  45 + bobY + sB, 5, 13, chitinDeep);
        px(ctx, 42, 42 + bobY + sA, 11, 4, chitinD);
        px(ctx, 50, 45 + bobY + sA, 5, 13, chitinDeep);

        // BỤNG NHỆN CHÚA KHỔNG LỒ PHÍA TRƯỚC MẶT NHÌN (ĐỒNG HỒ CÁT ĐỘC RỰC RỠ!)
        px(ctx, 16, 22 + bobY, 32, 30, chitinD);
        px(ctx, 18, 20 + bobY, 28, 28, chitin);
        px(ctx, 21, 21 + bobY, 22, 5, chitinL);
        // Hoa văn đồng hồ cát độc dạ quang cỡ đại
        px(ctx, 25, 27 + bobY, 14, 6, venom);
        px(ctx, 29, 33 + bobY, 6, 4, venom);
        px(ctx, 25, 37 + bobY, 14, 6, venom);
        px(ctx, 28, 28 + bobY, 8, 3, sacCore);
        px(ctx, 28, 38 + bobY, 8, 3, sacCore);
        // Gai nhả tơ ở cuối bụng
        px(ctx, 28, 50 + bobY, 8, 5, chitinDeep);
        px(ctx, 30, 52 + bobY, 4, 3, venom);
        return;
      }

      // ========= 4. HƯỚNG NGANG (LEFT & RIGHT — LẬT GƯƠNG ĐỐI XỨNG) =========
      if (dir === 'right') {
        ctx.translate(64, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isPulse ? 1 : (isWalkA || isWalkB ? -1 : 0);
      const atkX = isAtk ? -2 : 0;
      const sA = isWalkA ? -3 : (isWalkB ? 3 : 0);
      const sB = isWalkA ? 3 : (isWalkB ? -3 : 0);
      const frontLift = isAtk ? -7 : 0;
      const sacCore = isAtk || isPulse ? core : venom;

      // 4 CHÂN XA (màu sẫm tạo chiều sâu 2.5D — giữ biên [2..62])
      px(ctx, 43 + sB, 29 + bobY, 5, 24, chitinDeep);
      px(ctx, 35 + sA, 32 + bobY, 5, 23, chitinDeep);
      px(ctx, 26 + sB, 34 + bobY, 5, 21, chitinDeep);
      px(ctx, 17 + sA, 34 + bobY, 5, 20, chitinDeep);

      // BỤNG NHỆN CHÚA KHỔNG LỒ VỒNG CAO PHÍA SAU BÊN PHẢI (+15% ĐIỂM NHẤN!)
      px(ctx, 31, 12 + bobY, 27, 25, chitinD);
      px(ctx, 33, 10 + bobY, 24, 22, chitin);
      px(ctx, 36, 11 + bobY, 18, 5, chitinL);
      // Các túi nọc & sọc độc dạ quang chạy dọc bụng
      px(ctx, 38, 17 + bobY, 14, 6, venom);
      px(ctx, 41, 18 + bobY, 8, 3, sacCore);
      px(ctx, 42, 25 + bobY, 11, 4, venomD);
      px(ctx, 55, 26 + bobY, 5, 6, chitinDeep); // Gai nhả tơ cuối bụng
      px(ctx, 57, 28 + bobY, 3, 2, venom);

      // ĐẦU NGỰC GIÁP KITIN & VƯƠNG MIỆN GAI NỮ HOÀNG HƯỚNG TRÁI
      px(ctx, 15 + atkX, 23 + bobY, 20, 15, chitin);
      px(ctx, 17 + atkX, 23 + bobY, 16, 4, chitinL);
      // Vương miện 3 gai kitin trên đỉnh đầu ngực
      px(ctx, 18 + atkX, 17 + bobY, 4, 7, violet);
      px(ctx, 23 + atkX, 15 + bobY, 4, 9, violet); px(ctx, 24 + atkX, 16 + bobY, 2, 4, venom);
      px(ctx, 28 + atkX, 18 + bobY, 4, 6, chitinD);

      // Cụm mắt độc dạ quang xếp tầng mặt bên
      px(ctx, 13 + atkX, 27 + bobY, 9, 6, chitinDeep);
      px(ctx, 14 + atkX, 28 + bobY, 4, 3, venom); px(ctx, 15 + atkX, 29 + bobY, 2, 1, core);
      px(ctx, 19 + atkX, 27 + bobY, 3, 2, venom);
      px(ctx, 18 + atkX, 30 + bobY, 3, 2, venomD);

      // Cặp răng nanh khổng lồ nhỏ giọt axit hướng TRÁI (giữ x >= 2 khi atkX = -2)
      const fangLift = isAtk ? -2 : 0;
      px(ctx, 9 + atkX, 31 + bobY + fangLift, 8, 7, chitinD);
      px(ctx, 6 + atkX, 35 + bobY + fangLift, 6, 7, fang);
      px(ctx, 6 + atkX, 40 + bobY + fangLift, 3, 4, venom);
      // Khoang phun độc & tia axit sắc nét ngay muzzleAnchor khi attack!
      if (isAtk) {
        px(ctx, 4, 33 + bobY, 6, 5, venom);
        px(ctx, 2, 34 + bobY, 5, 3, core);
        px(ctx, 3, 39 + bobY, 3, 3, venom);
      }

      // 4 CHÂN GẦN GAI GÓC KHỚP DÀI SÁNG RÕ CÓ ĐỐT GỐI PHÁT SÁNG
      // Chân sau gần (4)
      px(ctx, 44, 28 + bobY, 11, 5, chitin);
      px(ctx, 52 + sA, 31 + bobY, 5, 25, chitin);
      px(ctx, 52 + sA, 30 + bobY, 3, 3, venom);
      px(ctx, 54 + sA, 53 + bobY, 3, 5, violet);

      // Chân giữa sau gần (3)
      px(ctx, 34, 31 + bobY, 10, 5, chitin);
      px(ctx, 40 + sB, 34 + bobY, 5, 23, chitin);
      px(ctx, 40 + sB, 33 + bobY, 3, 3, venom);
      px(ctx, 41 + sB, 54 + bobY, 3, 5, violet);

      // Chân giữa trước gần (2)
      px(ctx, 24, 33 + bobY, 9, 5, chitin);
      px(ctx, 24 + sA, 36 + bobY, 5, 21, chitin);
      px(ctx, 25 + sA, 35 + bobY, 3, 3, venom);
      px(ctx, 23 + sA, 54 + bobY, 3, 5, violet);

      // Chân trước gần (1 — nhổm cao vươn tới trước đe dọa khi attack!)
      px(ctx, 14 + atkX, 34 + bobY + frontLift, 9, 5, chitin);
      px(ctx, 10 + atkX + sB, 37 + bobY + frontLift, 5, 19, chitin);
      px(ctx, 11 + atkX + sB, 36 + bobY + frontLift, 3, 3, venom);
      px(ctx, 8  + atkX + sB, 52 + bobY + frontLift, 4, 5, isAtk ? venom : fang);
    }
  };

  window.CUSTOM_CREATURE_MODELS['boss_arachne'] = BOSS_ARACHNE_MODEL;
})();