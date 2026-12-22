/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #50 (Cuối Đợt 9 — Hoàn Thiện Trọn Bộ 50/50!)
 * Siêu Boss: Leviathan Kraken (id: 'boss_leviathan') — Hệ Nước/Vực Thẳm | Thủy Thần Lv.95 (Nguyên tố Băng Ice)
 * Đặt file tại: data/models/model_boss_leviathan.js
 *
 * Đặc tả HD Pixel Art Siêu Boss (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 64x64 px (Siêu Boss Vực Thẳm) | 4 hướng x 6 frame cốt lõi -> 384x256px Sheet (~393KB RAM).
 * - Kích thước hiển thị lớn uy nghi: displayW/H = 124x124 px, touchRadius = 74 px.
 * - Silhouette đặc trưng: **Vòm đầu Thủy Thần Kraken khổng lồ đội vương miện gai băng & đôi vây cánh vực thẳm
 *   (+15% điểm nhấn)** nổi gân phát quang xanh ngọc (#36f5ff) trên nền xanh lam thẳm (#1b3b6f), **cụm 4 mắt vực thẳm
 *   sắc lạnh**, **mỏ vẹt Kraken khổng lồ** và **6 xúc tu dài uốn lượn gắn giác hút phát quang**.
 * - Tư thế attack: Xòe rộng 6 xúc tu uy lực, há mỏ vẹt Kraken lộ lõi xoáy băng trắng-xanh bùng sáng ngay muzzleAnchor.
 * - Tư thế ko_down: Vòm đầu đổ nghiêng chìm lửng, 6 xúc tu buông thõng mềm, hoa văn phát quang & 4 mắt tắt mờ tối.
 * - Đầy đủ touchRadius (74px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng chuẩn xác để bắn kỹ năng Boss.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const BOSS_LEVIATHAN_MODEL = {
    id: 'boss_leviathan',
    name: 'Leviathan Kraken',
    habitat: 'water',
    frameW: 64,
    frameH: 64,
    displayW: 124,
    displayH: 124,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Siêu Boss Thủy Thần 6 xúc tu xòe rộng, bán kính chạm lớn ~24%)
    touchRadius: 74,

    // Điểm neo chuẩn 4 hướng cho Boss (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -74 },
      up:    { x: 0,   y: -74 },
      left:  { x: 16,  y: -62 },
      right: { x: -16, y: -62 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -60 },
      up:    { x: 0,  y: -60 },
      left:  { x: 8,  y: -60 },
      right: { x: -8, y: -60 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -56 },
      left:  { x: -44, y: -44 },
      right: { x: 44,  y: -44 }
    },
    // Khai báo muzzleAnchor chính xác ngay tâm mỏ vẹt Kraken để game.js bắn kỹ năng Boss (xoáy băng / sóng thần)!
    muzzleAnchor: {
      down:  { x: 0,   y: -30 },
      up:    { x: 0,   y: -62 },
      left:  { x: -52, y: -44 },
      right: { x: 52,  y: -44 }
    },

    /**
     * Vẽ 1 frame vào cell 64x64 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const body = pal.base;          // Da Thủy Thần vực thẳm xanh lam đậm (#1b3b6f)
      const bodyD = pal.dark;         // Bóng thân sâu
      const bodyDeep = pal.deep;      // Xúc tu xa & khoang mỏ tối sâu
      const bodyL = pal.light;        // Ánh sáng lưng vòm
      const crown = '#2e639e';        // Mảng giáp vương miện & vây cánh
      const bio = pal.accent;         // Phát quang sinh học & băng vực thẳm (#36f5ff)
      const bioD = pal.accentDark;    // Phát quang đậm
      const core = '#ffffff';         // Lõi thủy băng trắng chói
      const beak = '#d8f0ff';         // Mỏ vẹt Kraken sắc bén

      const isPulse = frameName === 'idle_b';
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI BẠI TRẬN / CHÌM LỬNG (KO_DOWN) =========
      // Vòm đầu Kraken đổ ngang bất động, 6 xúc tu buông thõng rũ mềm, mắt & gân phát quang tắt mờ
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(64, 0);
          ctx.scale(-1, 1);
        }
        // Vòm đầu khổng lồ & vây cánh rũ bên trái
        px(ctx, 4, 24, 28, 22, bodyD);
        px(ctx, 6, 22, 24, 18, body);
        px(ctx, 10, 26, 14, 5, '#244763'); // Gân phát quang tắt mờ
        px(ctx, 8, 17, 12, 6, bodyDeep);   // Vây rũ trên
        px(ctx, 8, 45, 12, 5, bodyDeep);   // Vây rũ dưới

        // Phần mặt & 4 mắt abyssal tắt tối
        px(ctx, 29, 25, 12, 20, body);
        px(ctx, 33, 28, 4, 3, '#101c2b');
        px(ctx, 33, 36, 4, 3, '#101c2b');
        px(ctx, 38, 32, 5, 6, '#7a95ab');  // Mỏ vẹt khép

        // 6 xúc tu buông thõng rũ sang phải
        px(ctx, 40, 23, 18, 4, bodyDeep);
        px(ctx, 41, 28, 20, 4, bodyD);
        px(ctx, 41, 33, 21, 5, body);
        px(ctx, 41, 39, 19, 4, bodyD);
        px(ctx, 39, 44, 16, 4, bodyDeep);
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const bobY = isPulse ? 1 : (isSwimA ? -2 : isSwimB ? 2 : 0);
        const wA = isSwimA ? -3 : (isSwimB ? 3 : 0);
        const wB = isSwimA ? 3 : (isSwimB ? -3 : 0);
        const atkSpread = isAtk ? 4 : 0;
        const glow = isAtk || isPulse ? core : bio;

        // ĐÔI VÂY CÁNH THIÊN THẦN VỰC THẲM XÒE RỘNG 2 BÊN VÒM ĐẦU (+15% ĐIỂM NHẤN!)
        // Vây trái
        px(ctx, 5,  8  + bobY + Math.round(wA * 0.5), 16, 10, crown);
        px(ctx, 3,  11 + bobY + Math.round(wA * 0.5), 14, 6, body);
        px(ctx, 6,  10 + bobY + Math.round(wA * 0.5), 11, 3, bio);
        // Vây phải
        px(ctx, 43, 8  + bobY - Math.round(wA * 0.5), 16, 10, crown);
        px(ctx, 47, 11 + bobY - Math.round(wA * 0.5), 14, 6, body);
        px(ctx, 47, 10 + bobY - Math.round(wA * 0.5), 11, 3, bio);

        // VÒM ĐẦU THỦY THẦN KRAKEN KHỔNG LỒ ĐỘI VƯƠNG MIỆN GAI BĂNG
        px(ctx, 18, 6 + bobY, 28, 24, bodyD);
        px(ctx, 20, 4 + bobY, 24, 24, body);
        px(ctx, 23, 5 + bobY, 18, 5, bodyL);
        // Vương miện 3 gai băng trên đỉnh vòm
        px(ctx, 23, 2 + bobY, 4, 5, bio);
        px(ctx, 30, 1 + bobY, 4, 6, bio); px(ctx, 31, 2 + bobY, 2, 3, glow);
        px(ctx, 37, 2 + bobY, 4, 5, bio);
        // Đường gân phát quang sinh học dọc vòm đầu
        px(ctx, 24, 10 + bobY, 3, 12, bioD);
        px(ctx, 37, 10 + bobY, 3, 12, bioD);
        px(ctx, 29, 9  + bobY, 6, 11, bio);
        px(ctx, 31, 11 + bobY, 2, 7, glow);

        // KHỐI MẶT & CỤM 4 MẮT THỦY THẦN PHÁT SÁNG LẠNH LẼO
        px(ctx, 19, 24 + bobY, 26, 14, body);
        // 2 mắt chính lớn sắc lạnh
        px(ctx, 20, 27 + bobY, 7, 5, bodyDeep);
        px(ctx, 21, 28 + bobY, 5, 3, bio); px(ctx, 23, 28 + bobY, 2, 2, core);
        px(ctx, 37, 27 + bobY, 7, 5, bodyDeep);
        px(ctx, 38, 28 + bobY, 5, 3, bio); px(ctx, 39, 28 + bobY, 2, 2, core);
        // 2 mắt phụ phía trên
        px(ctx, 24, 24 + bobY, 3, 2, bio);
        px(ctx, 37, 24 + bobY, 3, 2, bio);

        // 6 XÚC TU KHỔNG LỒ UỐN LƯỢN GẮN GIÁC HÚT PHÁT QUANG (giữ biên [2..62])
        // Cặp xúc tu ngoài cùng (vung rộng uy lực!)
        px(ctx, 6 - Math.min(3, atkSpread),  34 + bobY, 14, 6, bodyD);
        px(ctx, 4 - Math.min(2, atkSpread) + wA, 39 + bobY, 7, 17, body);
        px(ctx, 6 - Math.min(2, atkSpread) + wA, 42 + bobY, 2, 11, bio);
        px(ctx, 44 + Math.min(3, atkSpread), 34 + bobY, 14, 6, bodyD);
        px(ctx, 53 + Math.min(2, atkSpread) + wB, 39 + bobY, 7, 17, body);
        px(ctx, 56 + Math.min(2, atkSpread) + wB, 42 + bobY, 2, 11, bio);

        // Cặp xúc tu giữa
        px(ctx, 14 + wB, 37 + bobY, 7, 21, body);
        px(ctx, 16 + wB, 41 + bobY, 3, 14, bioD);
        px(ctx, 16 + wB, 43 + bobY, 2, 2, bio);
        px(ctx, 16 + wB, 49 + bobY, 2, 2, bio);

        px(ctx, 43 + wA, 37 + bobY, 7, 21, body);
        px(ctx, 45 + wA, 41 + bobY, 3, 14, bioD);
        px(ctx, 46 + wA, 43 + bobY, 2, 2, bio);
        px(ctx, 46 + wA, 49 + bobY, 2, 2, bio);

        // Cặp xúc tu trong
        px(ctx, 22 + wA, 40 + bobY, 6, 19, bodyD);
        px(ctx, 24 + wA, 44 + bobY, 2, 11, bio);
        px(ctx, 36 + wB, 40 + bobY, 6, 19, bodyD);
        px(ctx, 38 + wB, 44 + bobY, 2, 11, bio);

        // MỎ VẸT KRAKEN KHỔNG LỒ & LÕI XOÁY BĂNG NGAY MUZZLEANCHOR KHI ATTACK!
        px(ctx, 26, 35 + bobY, 12, 9, bodyDeep);
        px(ctx, 28, 35 + bobY, 8, 4, beak);
        px(ctx, 29, 41 + bobY, 6, 3, beak);
        if (isAtk) {
          px(ctx, 27, 37 + bobY, 10, 7, bio);
          px(ctx, 29, 38 + bobY, 6, 6, core);
          px(ctx, 28, 45 + bobY, 8, 3, bio);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const bobY = isPulse ? 1 : (isSwimA ? -2 : isSwimB ? 2 : 0);
        const wA = isSwimA ? -3 : (isSwimB ? 3 : 0);
        const wB = isSwimA ? 3 : (isSwimB ? -3 : 0);
        const glow = isAtk || isPulse ? core : bio;

        // Tia xoáy băng lóe phía trước khi attack
        if (isAtk) {
          px(ctx, 26, 2 + bobY, 12, 6, bio);
          px(ctx, 29, 2 + bobY, 6, 4, core);
        }

        // Đôi vây cánh vực thẳm xòe 2 bên
        px(ctx, 5,  10 + bobY + Math.round(wA * 0.5), 16, 11, crown);
        px(ctx, 6,  12 + bobY + Math.round(wA * 0.5), 11, 3, bio);
        px(ctx, 43, 10 + bobY - Math.round(wA * 0.5), 16, 11, crown);
        px(ctx, 47, 12 + bobY - Math.round(wA * 0.5), 11, 3, bio);

        // 6 xúc tu cuộn dài về phía sau/dưới
        px(ctx, 6  + wA, 34 + bobY, 7, 23, bodyD); px(ctx, 8  + wA, 39 + bobY, 2, 12, bio);
        px(ctx, 15 + wB, 36 + bobY, 7, 24, body);  px(ctx, 17 + wB, 41 + bobY, 2, 13, bio);
        px(ctx, 24 + wA, 38 + bobY, 6, 22, bodyD);
        px(ctx, 34 + wB, 38 + bobY, 6, 22, bodyD);
        px(ctx, 42 + wA, 36 + bobY, 7, 24, body);  px(ctx, 45 + wA, 41 + bobY, 2, 13, bio);
        px(ctx, 51 + wB, 34 + bobY, 7, 23, bodyD); px(ctx, 54 + wB, 39 + bobY, 2, 12, bio);

        // VÒM LƯNG THỦY THẦN KRAKEN KHỔNG LỒ PHÁT QUANG ĐỐI XỨNG
        px(ctx, 17, 7 + bobY, 30, 31, bodyD);
        px(ctx, 19, 5 + bobY, 26, 30, body);
        px(ctx, 22, 6 + bobY, 20, 6, bodyL);
        // Vương miện 3 gai băng
        px(ctx, 23, 3 + bobY, 4, 5, bio);
        px(ctx, 30, 2 + bobY, 4, 6, bio); px(ctx, 31, 3 + bobY, 2, 3, glow);
        px(ctx, 37, 3 + bobY, 4, 5, bio);
        // Mạch phát quang sinh học dọc sống lưng
        px(ctx, 29, 10 + bobY, 6, 22, bio);
        px(ctx, 31, 12 + bobY, 2, 17, glow);
        px(ctx, 23, 16 + bobY, 3, 13, bioD);
        px(ctx, 38, 16 + bobY, 3, 13, bioD);
        return;
      }

      // ========= 4. HƯỚNG NGANG (LEFT & RIGHT — LẬT GƯƠNG ĐỐI XỨNG) =========
      if (dir === 'right') {
        ctx.translate(64, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isPulse ? 1 : (isSwimA ? -2 : isSwimB ? 2 : 0);
      const atkX = isAtk ? -2 : 0;
      const wA = isSwimA ? -3 : (isSwimB ? 3 : 0);
      const wB = isSwimA ? 3 : (isSwimB ? -3 : 0);
      const glow = isAtk || isPulse ? core : bio;

      // Vây cánh xa (trên/dưới phía sau vòm đầu)
      px(ctx, 43, 8 + bobY + Math.round(wA * 0.5), 14, 9, bodyDeep);

      // VÒM ĐẦU THỦY THẦN KRAKEN NGHIÊNG LƯỚT NƯỚC BÊN PHẢI (+15% ĐIỂM NHẤN! giữ x <= 62)
      px(ctx, 29, 12 + bobY, 31, 24, bodyD);
      px(ctx, 31, 10 + bobY, 28, 22, body);
      px(ctx, 34, 11 + bobY, 22, 5, bodyL);
      // Vương miện gai băng chóp vòm sau
      px(ctx, 55, 13 + bobY, 6, 5, bio);
      px(ctx, 57, 19 + bobY, 5, 5, glow);
      px(ctx, 55, 25 + bobY, 6, 5, bio);
      // Vây cánh thiên thần vực thẳm gần
      px(ctx, 42, 6  + bobY + Math.round(wB * 0.5), 15, 8, crown);
      px(ctx, 45, 8  + bobY + Math.round(wB * 0.5), 10, 3, bio);
      px(ctx, 42, 33 + bobY - Math.round(wB * 0.5), 14, 7, crown);
      px(ctx, 45, 35 + bobY - Math.round(wB * 0.5), 9, 2, bioD);
      // Đường gân phát quang chạy dọc vòm đầu
      px(ctx, 35, 17 + bobY, 19, 4, bio);
      px(ctx, 38, 18 + bobY, 13, 2, glow);
      px(ctx, 37, 24 + bobY, 14, 3, bioD);

      // KHỐI MẶT & CỤM MẮT THỦY THẦN HƯỚNG TRÁI
      px(ctx, 21 + atkX, 17 + bobY, 15, 20, body);
      px(ctx, 23 + atkX, 17 + bobY, 11, 4, bodyL);
      // Mắt chính lớn & mắt phụ phát sáng xanh băng
      px(ctx, 22 + atkX, 21 + bobY, 7, 5, bodyDeep);
      px(ctx, 23 + atkX, 22 + bobY, 5, 3, bio);
      px(ctx, 24 + atkX, 22 + bobY, 2, 2, core);
      px(ctx, 26 + atkX, 18 + bobY, 3, 2, bio);

      // 6 XÚC TU KHỔNG LỒ VƯƠN VỀ PHÍA TRÁI CUỘN SÓNG & GẮN GIÁC HÚT PHÁT QUANG (giữ x >= 2)
      // Xúc tu trên cùng (vung cao khi attack!)
      const topLift = isAtk ? -5 : 0;
      px(ctx, 7  + atkX, 14 + bobY + wA + topLift, 17, 5, bodyD);
      px(ctx, 4  + atkX, 11 + bobY + wA + topLift, 8, 5, body);
      px(ctx, 6  + atkX, 13 + bobY + wA + topLift, 11, 2, bio);

      // Xúc tu trên giữa
      px(ctx, 4  + atkX, 21 + bobY + wB, 19, 5, body);
      px(ctx, 6  + atkX, 23 + bobY + wB, 12, 2, bio);

      // Xúc tu dưới giữa
      px(ctx, 4  + atkX, 32 + bobY + wA, 19, 5, body);
      px(ctx, 6  + atkX, 34 + bobY + wA, 12, 2, bio);

      // Xúc tu dưới cùng (vung thấp mở rộng hàm khi attack!)
      const botDrop = isAtk ? 4 : 0;
      px(ctx, 7  + atkX, 38 + bobY + wB + botDrop, 18, 6, bodyD);
      px(ctx, 5  + atkX, 43 + bobY + wB + botDrop, 9, 6, body);
      px(ctx, 8  + atkX, 40 + bobY + wB + botDrop, 10, 2, bioD);
      // Xúc tu phụ sâu dưới bụng
      px(ctx, 14 + atkX, 45 + bobY + wA, 15, 5, bodyDeep);
      px(ctx, 10 + atkX, 49 + bobY + wA, 9, 5, bodyD);

      // MỎ VẸT KRAKEN KHỔNG LỒ & XOÁY BĂNG VỰC THẲM NGAY MUZZLEANCHOR KHI ATTACK!
      px(ctx, 15 + atkX, 26 + bobY, 8, 8, bodyDeep);
      px(ctx, 14 + atkX, 26 + bobY, 5, 3, beak);
      px(ctx, 14 + atkX, 31 + bobY, 5, 3, beak);
      if (isAtk) {
        px(ctx, 10 + atkX, 26 + bobY, 9, 8, bio);
        px(ctx, 2, 25 + bobY, 10, 10, bio);
        px(ctx, 1, 27 + bobY, 9, 6, core);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS['boss_leviathan'] = BOSS_LEVIATHAN_MODEL;
})();