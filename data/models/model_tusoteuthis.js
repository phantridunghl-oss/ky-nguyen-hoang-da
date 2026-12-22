/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #31 (Cuối Đợt 6 — Quái Thú Đại Dương Sâu)
 * Loài: Tusoteuthis (id: 'tusoteuthis') — Hệ Nước/Đại Dương Sâu | Tier 3 (Mực Kraken ⚥, Quất Xúc Tu & Phun Mực)
 * Đặt file tại: data/models/model_tusoteuthis.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 56x56 px (Tier 3 Abyssal Colossus) | 4 hướng x 6 frame cốt lõi -> 336x224px Sheet (~300KB RAM).
 * - Silhouette đặc trưng: **Chóp đầu mũ giáp vây mũi tên khổng lồ (+15% điểm nhấn)** màu tím mận đáy vực
 *   (#6b2852) điểm **dải dạ quang hồng neon (#ff70c6)** sắc nét, **đôi mắt đại dương cỡ lớn** và **chùm xúc tu
 *   cơ bắp gắn hàng giác hút phát sáng** co đẩy phản lực cực mượt khi bơi (walk_a/walk_b).
 * - Tư thế attack: Tung xòe toàn bộ xúc tu khổng lồ quất thẳng về trước kèm 2 xúc tu săn mồi dài vệt sáng & lộ mỏ Kraken.
 * - Tư thế ko_down: Nằm ngang xẹp vây chóp, các xúc tu buông rũ mềm sang bên và đôi mắt lớn nhắm > cực dễ nhận biết.
 * - Đầy đủ touchRadius (54px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const TUSOTEUTHIS_MODEL = {
    id: 'tusoteuthis',
    name: 'Tusoteuthis',
    habitat: 'water',
    frameW: 56,
    frameH: 56,
    displayW: 88,
    displayH: 88,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Kraken khổng lồ, bán kính chạm rộng ~24%)
    touchRadius: 54,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -44 },
      up:    { x: 0,   y: -44 },
      left:  { x: -12, y: -36 },
      right: { x: 12,  y: -36 }
    },
    // Điểm yên cưỡi ôm ngay cổ áo giữa chóp đầu & mắt chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -34 },
      up:    { x: 0,  y: -34 },
      left:  { x: -2, y: -32 },
      right: { x: 2,  y: -32 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -32 },
      left:  { x: -28, y: -24 },
      right: { x: 28,  y: -24 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi phun mực / bắn chiêu đặc biệt từ mỏ Kraken
    muzzleAnchor: {
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -34 },
      left:  { x: -32, y: -24 },
      right: { x: 32,  y: -24 }
    },

    /**
     * Vẽ 1 frame vào cell 56x56 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const body = pal.base;          // Tím mận đáy vực (#6b2852 hoặc màu đột biến/nguyên tố)
      const bodyD = pal.dark;         // Bóng xúc tu & vây đậm
      const bodyDeep = pal.deep;      // Xúc tu lớp sau tối sâu
      const bodyL = pal.light;        // Highlight sống đầu ướt bóng
      const neon = pal.accent;        // Giác hút & dải dạ quang hồng neon (#ff70c6)
      const neonD = pal.accentDark;   // Viền dạ quang đậm
      const glow = '#ffd9f2';         // Tâm phát sáng trắng hồng
      const beak = '#1e1624';         // Mỏ vẹt Kraken đen sắc

      const isBlink = frameName === 'idle_b';
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Nằm ngang xẹp chóp đầu bên trái, toàn bộ xúc tu buông rũ mềm sang phải, mắt lớn nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(56, 0);
          ctx.scale(-1, 1);
        }
        // Chóp đầu vây mũi tên nằm ngang bên trái
        px(ctx, 2, 22, 9, 12, bodyD);
        px(ctx, 6, 18, 12, 20, body);
        px(ctx, 10, 20, 14, 15, body);
        px(ctx, 12, 21, 9, 3, bodyL);
        // Dải dạ quang dịu tối khi xỉu
        px(ctx, 12, 26, 6, 2, neonD);
        px(ctx, 14, 30, 5, 2, neonD);

        // Đầu & đôi mắt lớn nhắm chữ >
        px(ctx, 23, 21, 11, 14, body);
        px(ctx, 26, 25, 2, 1, '#12141c');
        px(ctx, 28, 26, 1, 1, '#12141c');
        px(ctx, 26, 27, 2, 1, '#12141c');

        // Chùm xúc tu buông rũ mềm bệt sang bên phải
        px(ctx, 33, 22, 17, 4, bodyD);
        px(ctx, 34, 27, 19, 4, body);
        px(ctx, 33, 32, 15, 4, bodyD);
        px(ctx, 37, 28, 2, 2, neonD);
        px(ctx, 43, 28, 2, 2, neonD);
        px(ctx, 48, 28, 2, 2, neonD);
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const pulse = isSwimA ? -2 : isSwimB ? 2 : 0;
        const bobY = (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0);

        // CHÓP ĐẦU MŨ GIÁP VÂY MŨI TÊN KHỔNG LỒ (+15% ĐIỂM NHẤN KRAKEN!)
        // Đôi vây tam giác 2 bên đỉnh đầu
        px(ctx, 11, 8 + bobY, 10, 11, bodyD);
        px(ctx, 35, 8 + bobY, 10, 11, bodyD);
        px(ctx, 14, 6 + bobY, 7, 6, body);
        px(ctx, 35, 6 + bobY, 7, 6, body);
        // Thân chóp nón lớn ở giữa
        px(ctx, 17, 5 + bobY, 22, 21, body);
        px(ctx, 21, 3 + bobY, 14, 5, bodyL);
        // Hoa văn dạ quang hồng neon đối xứng sắc nét
        px(ctx, 20, 10 + bobY, 4, 8, neon);
        px(ctx, 32, 10 + bobY, 4, 8, neon);
        px(ctx, 21, 12 + bobY, 2, 4, glow);
        px(ctx, 33, 12 + bobY, 2, 4, glow);
        px(ctx, 26, 8 + bobY, 4, 4, neon);

        // Đầu & đôi mắt đáy vực cỡ lớn
        px(ctx, 16, 22 + bobY, 24, 11, body);
        if (isBlink) {
          px(ctx, 18, 27 + bobY, 5, 1, pal.eye);
          px(ctx, 33, 27 + bobY, 5, 1, pal.eye);
        } else {
          px(ctx, 18, 25 + bobY, 5, 4, pal.eyeWhite);
          px(ctx, 19, 26 + bobY, 3, 3, pal.eye);
          px(ctx, 19, 25 + bobY, 1, 1, glow);
          px(ctx, 33, 25 + bobY, 5, 4, pal.eyeWhite);
          px(ctx, 34, 26 + bobY, 3, 3, pal.eye);
          px(ctx, 34, 25 + bobY, 1, 1, glow);
        }

        // Mỏ vẹt Kraken đen sắc chính giữa (lộ rõ khi attack!)
        px(ctx, 26, 31 + bobY, 4, isAtk ? 5 : 3, beak);

        // CHÙM XÚC TU CƠ BẮP GẮN GIÁC HÚT PHÁT SÁNG (TUNG XÒE KHI ATTACK!)
        if (isAtk) {
          // 2 xúc tu săn mồi ngoài cùng quất vươn rộng cực dữ!
          px(ctx, 5, 31 + bobY, 12, 5, body);
          px(ctx, 3, 35 + bobY, 6, 12, bodyD);
          px(ctx, 5, 37 + bobY, 2, 2, neon);
          px(ctx, 5, 42 + bobY, 2, 3, glow);

          px(ctx, 39, 31 + bobY, 12, 5, body);
          px(ctx, 47, 35 + bobY, 6, 12, bodyD);
          px(ctx, 49, 37 + bobY, 2, 2, neon);
          px(ctx, 49, 42 + bobY, 2, 3, glow);

          // 4 xúc tu giữa xòe mạnh xuống dưới
          px(ctx, 13, 33 + bobY, 5, 16, body);
          px(ctx, 20, 34 + bobY, 5, 17, bodyD);
          px(ctx, 31, 34 + bobY, 5, 17, bodyD);
          px(ctx, 38, 33 + bobY, 5, 16, body);
          px(ctx, 14, 41 + bobY, 2, 3, neon);
          px(ctx, 21, 44 + bobY, 2, 3, glow);
          px(ctx, 33, 44 + bobY, 2, 3, glow);
          px(ctx, 40, 41 + bobY, 2, 3, neon);
        } else {
          // Xúc tu uốn lượn co đẩy phản lực theo nhịp swim!
          px(ctx, 11 + pulse, 32 + bobY, 5, 14, bodyD);
          px(ctx, 17 - pulse * 0.5, 33 + bobY, 5, 17, body);
          px(ctx, 25 + pulse * 0.5, 34 + bobY, 6, 16, bodyDeep);
          px(ctx, 34 + pulse * 0.5, 33 + bobY, 5, 17, body);
          px(ctx, 40 - pulse, 32 + bobY, 5, 14, bodyD);
          // Hàng giác hút hồng neon sắc nét
          px(ctx, 18 - pulse * 0.5, 39 + bobY, 2, 2, neon);
          px(ctx, 18 - pulse * 0.5, 44 + bobY, 2, 2, glow);
          px(ctx, 35 + pulse * 0.5, 39 + bobY, 2, 2, neon);
          px(ctx, 35 + pulse * 0.5, 44 + bobY, 2, 2, glow);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const pulse = isSwimA ? -2 : isSwimB ? 2 : 0;
        const bobY = (isSwimA || isSwimB) ? -1 : 0;

        // Vây chóp đầu mũi tên nhìn từ phía sau
        px(ctx, 11, 8 + bobY, 10, 11, bodyD);
        px(ctx, 35, 8 + bobY, 10, 11, bodyD);
        px(ctx, 17, 5 + bobY, 22, 24, body);
        px(ctx, 21, 3 + bobY, 14, 5, bodyL);
        // Dải dạ quang lưng rực rỡ
        px(ctx, 21, 10 + bobY, 3, 12, neon);
        px(ctx, 32, 10 + bobY, 3, 12, neon);
        px(ctx, 26, 9 + bobY, 4, 14, neonD);
        px(ctx, 27, 11 + bobY, 2, 10, glow);

        // Chùm xúc tu trải dài phía sau đẩy nước
        px(ctx, 12 + pulse, 29 + bobY, 5, 16, bodyD);
        px(ctx, 19 - pulse * 0.5, 30 + bobY, 5, 19, body);
        px(ctx, 26 + pulse * 0.5, 31 + bobY, 4, 18, bodyDeep);
        px(ctx, 32 + pulse * 0.5, 30 + bobY, 5, 19, body);
        px(ctx, 39 - pulse, 29 + bobY, 5, 16, bodyD);
        px(ctx, 20 - pulse * 0.5, 42 + bobY, 2, 3, neon);
        px(ctx, 33 + pulse * 0.5, 42 + bobY, 2, 3, neon);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(56, 0);
        ctx.scale(-1, 1);
      }

      const wave = isSwimA ? -3 : isSwimB ? 3 : 0;
      const bobY = (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 3 : 0;

      // CHÓP ĐẦU MŨ GIÁP VÂY MŨI TÊN KHỔNG LỒ BÊN TRÁI (+15% ĐIỂM NHẤN!)
      px(ctx, 2, 21 + bobY, 9, 12, bodyD); // Chóp nhọn phía sau
      px(ctx, 5, 13 + bobY, 12, 8, bodyD); // Vây mũi tên trên
      px(ctx, 5, 33 + bobY, 12, 8, bodyD); // Vây mũi tên dưới
      px(ctx, 8, 17 + bobY, 19, 20, body);
      px(ctx, 11, 16 + bobY, 14, 4, bodyL);
      // Dải dạ quang hồng neon sắc nét dọc chóp đầu
      px(ctx, 11, 22 + bobY, 11, 3, neon);
      px(ctx, 13, 23 + bobY, 7, 1, glow);
      px(ctx, 12, 29 + bobY, 9, 3, neon);

      // Đầu & Mắt đáy vực cỡ lớn
      px(ctx, 25 + atkX * 0.4, 19 + bobY, 11, 16, body);
      if (isBlink) {
        px(ctx, 28 + atkX * 0.4, 25 + bobY, 4, 1, pal.eye);
      } else {
        px(ctx, 28 + atkX * 0.4, 23 + bobY, 5, 5, pal.eyeWhite);
        px(ctx, 30 + atkX * 0.4, 24 + bobY, 3, 3, pal.eye);
        px(ctx, 29 + atkX * 0.4, 24 + bobY, 1, 1, glow);
      }

      // Mỏ vẹt Kraken đen sắc ngay gốc xúc tu
      px(ctx, 35 + atkX * 0.6, 25 + bobY, 3, 4, beak);

      // CHÙM XÚC TU CƠ BẮP VƯƠN VỀ BÊN PHẢI (QUẤT DỮ DỘI KHI ATTACK!)
      if (isAtk) {
        // 2 xúc tu săn mồi vươn cực dài quất xé con mồi + vệt sáng hồng trắng!
        px(ctx, 35, 18 + bobY, 15, 4, body);
        px(ctx, 47, 15 + bobY, 6, 4, neon);
        px(ctx, 51, 14 + bobY, 3, 3, glow);

        px(ctx, 35, 32 + bobY, 15, 4, body);
        px(ctx, 47, 35 + bobY, 6, 4, neon);
        px(ctx, 51, 37 + bobY, 3, 3, glow);

        // 2 xúc tu trung tâm lao thẳng về trước
        px(ctx, 36, 23 + bobY, 17, 4, bodyD);
        px(ctx, 36, 28 + bobY, 16, 4, body);
        px(ctx, 41, 24 + bobY, 2, 2, neon);
        px(ctx, 47, 24 + bobY, 2, 2, glow);
        px(ctx, 43, 29 + bobY, 2, 2, neon);
        px(ctx, 49, 29 + bobY, 2, 2, glow);
      } else {
        // 4 lớp xúc tu uốn lượn mượt mà theo sóng nước!
        px(ctx, 35, 19 + bobY + wave * 0.6, 14, 4, bodyDeep);
        px(ctx, 35, 23 + bobY - wave * 0.4, 17, 4, body);
        px(ctx, 35, 28 + bobY + wave * 0.4, 16, 4, bodyD);
        px(ctx, 35, 32 + bobY - wave * 0.6, 13, 4, bodyDeep);
        // Hàng giác hút hồng neon chạy dọc xúc tu
        px(ctx, 39, 24 + bobY - wave * 0.4, 2, 2, neon);
        px(ctx, 45, 24 + bobY - wave * 0.4, 2, 2, glow);
        px(ctx, 41, 29 + bobY + wave * 0.4, 2, 2, neon);
        px(ctx, 47, 29 + bobY + wave * 0.4, 2, 2, neon);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[TUSOTEUTHIS_MODEL.id] = TUSOTEUTHIS_MODEL;
})();