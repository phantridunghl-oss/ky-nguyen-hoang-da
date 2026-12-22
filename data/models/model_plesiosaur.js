/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #30 (Đợt 6 — Quái Thú Đại Dương Sâu)
 * Loài: Plesiosaur (id: 'plesiosaur') — Hệ Nước/Đại Dương | Tier 3 (Thằn Lằn Cổ Dài Biển, Cưỡi Bơi Nhanh)
 * Đặt file tại: data/models/model_plesiosaur.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 56x56 px (Tier 3 Ocean Apex) | 4 hướng x 6 frame cốt lõi -> 336x224px Sheet (~300KB RAM).
 * - Silhouette đặc trưng: **Chiếc cổ rắn biển siêu dài vươn cao uốn chữ S (+15% điểm nhấn)**, **4 vây mái chèo
 *   (paddle flippers) to bản** quạt nước nhịp nhàng (walk_a/walk_b), thân thuôn tròn màu xanh thẳm biển sâu
 *   (#246c9e) phân mảng bụng & mào cổ xanh băng dạ quang (#8ff0ff), đầu nhỏ đầy răng kim sắc bén và đuôi bánh lái.
 * - Chi tiết giới tính: Con Đực (♂) vây mào cổ & sống lưng xanh băng dựng cao sắc nét;
 *   Con Cái (♀) dáng cổ mượt thanh thoát với vây mào bo gọn.
 * - Tư thế attack: Quất lao chiếc cổ dài về trước, há rộng miệng lộ hàng răng kim sắc bén kèm vệt sáng đớp.
 * - Tư thế ko_down: Nổi nghiêng rũ cổ nằm cuộn sang bên, 4 vây chèo buông lỏng và mắt nhắm > cực rõ nét.
 * - Đầy đủ touchRadius (50px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const PLESIOSAUR_MODEL = {
    id: 'plesiosaur',
    name: 'Plesiosaur',
    habitat: 'water',
    frameW: 56,
    frameH: 56,
    displayW: 84,
    displayH: 84,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 thân dài cổ cao, bán kính chạm rộng ~24%)
    touchRadius: 50,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -44 },
      up:    { x: 0,   y: -46 },
      left:  { x: -24, y: -40 },
      right: { x: 24,  y: -40 }
    },
    // Điểm yên cưỡi vững chắc trên lưng rộng giữa 2 cặp vây chèo chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 3,  y: -27 },
      right: { x: -3, y: -27 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -34 },
      up:    { x: 0,   y: -45 },
      left:  { x: -31, y: -35 },
      right: { x: 31,  y: -35 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -32 },
      up:    { x: 0,   y: -47 },
      left:  { x: -33, y: -35 },
      right: { x: 33,  y: -35 }
    },

    /**
     * Vẽ 1 frame vào cell 56x56 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const skin = pal.base;          // Xanh thẳm biển sâu (#246c9e hoặc màu đột biến/nguyên tố)
      const skinD = pal.dark;         // Bóng vây & thân đậm
      const skinDeep = pal.deep;      // Vây xa & đốm lưng tối sâu
      const skinL = pal.light;        // Highlight sống lưng ướt bóng
      const aqua = pal.accent;        // Bụng, đốm biển sâu & mào cổ xanh băng (#8ff0ff)
      const aquaD = pal.accentDark;   // Gốc vây mào đậm
      const tooth = '#ffffff';        // Răng kim & ánh sáng trắng sắc
      const mouthIn = '#5a1e38';      // Khoang miệng tím đỏ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Nổi nghiêng rũ cổ dài gục xuống bên phải, 4 vây chèo xòe lỏng, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(56, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi bánh lái nằm ngang bên trái
        px(ctx, 2, 30, 10, 4, skinD);
        px(ctx, 1, 29, 4, 4, aquaD);

        // Thân rùa biển dài lật nghiêng lộ bụng xanh băng sáng
        px(ctx, 10, 23, 22, 13, skin);
        px(ctx, 13, 22, 16, 3, skinL);
        px(ctx, 13, 32, 16, 4, aqua);
        // Đốm phát sáng biển sâu trên lưng
        px(ctx, 16, 26, 2, 2, aqua);
        px(ctx, 22, 25, 2, 2, aqua);
        px(ctx, 27, 27, 2, 2, aqua);

        // 2 vây chèo buông rũ xuống dưới
        px(ctx, 12, 35, 9, 5, skinD);
        px(ctx, 24, 35, 10, 5, skinD);

        // Cổ dài rũ thấp nằm cuộn sang phải
        px(ctx, 30, 28, 12, 6, skin);
        px(ctx, 32, 32, 9, 2, aqua);
        if (isMale) {
          px(ctx, 34, 26, 3, 2, aqua);
          px(ctx, 39, 26, 3, 2, aqua);
        }

        // Đầu nhỏ gục sát đất + răng kim hé lộ
        px(ctx, 41, 27, 10, 7, skin);
        px(ctx, 46, 32, 5, 2, mouthIn);
        px(ctx, 48, 32, 1, 2, tooth);
        px(ctx, 50, 32, 1, 2, tooth);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 43, 29, 2, 1, '#12141c');
        px(ctx, 45, 30, 1, 1, '#12141c');
        px(ctx, 43, 31, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const row = isSwimA ? -3 : isSwimB ? 3 : 0;
        const bobY = (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0);
        const atkDrop = isAtk ? 5 : 0;

        // 4 VÂY MÁI CHÈO TO BẢN QUẠT NƯỚC 2 BÊN
        // Cặp vây sau (màu tối hơn ở phía sau)
        px(ctx, 6, 26 + bobY - row, 10, 5, skinDeep);
        px(ctx, 40, 26 + bobY - row, 10, 5, skinDeep);
        // Cặp vây trước (to bản quạt nước nhịp nhàng!)
        px(ctx, 3, 32 + bobY + row, 14, 7, skin);
        px(ctx, 1, 34 + bobY + row, 5, 5, skinD);
        px(ctx, 39, 32 + bobY + row, 14, 7, skin);
        px(ctx, 50, 34 + bobY + row, 5, 5, skinD);

        // Thân thuôn tròn vạm vỡ + bụng xanh băng sáng
        px(ctx, 14, 24 + bobY, 28, 16, skin);
        px(ctx, 18, 23 + bobY, 20, 4, skinL);
        px(ctx, 19, 34 + bobY, 18, 6, aqua);
        px(ctx, 16, 29 + bobY, 3, 2, aqua);
        px(ctx, 37, 29 + bobY, 3, 2, aqua);

        // CHIẾC CỔ RẮN BIỂN SIÊU DÀI VƯƠN CAO (+15% ĐIỂM NHẤN!)
        px(ctx, 23, 12 + bobY + atkDrop, 10, 18 - atkDrop, skin);
        px(ctx, 25, 13 + bobY + atkDrop, 6, 17 - atkDrop, aqua);
        if (isMale) {
          // Vây mào cổ xanh băng dựng sắc
          px(ctx, 26, 6 + bobY + atkDrop, 4, 5, aqua);
          px(ctx, 27, 5 + bobY + atkDrop, 2, 4, tooth);
        }

        // Đầu nhỏ thon gọn trên đỉnh cổ dài
        px(ctx, 20, 9 + bobY + atkDrop, 16, 10, skin);
        px(ctx, 22, 8 + bobY + atkDrop, 12, 3, skinL);

        // Đôi mắt đại dương sáng sắc
        if (isBlink) {
          px(ctx, 21, 13 + bobY + atkDrop, 3, 1, pal.eye);
          px(ctx, 32, 13 + bobY + atkDrop, 3, 1, pal.eye);
        } else {
          px(ctx, 21, 12 + bobY + atkDrop, 3, 3, pal.eyeWhite);
          px(ctx, 22, 13 + bobY + atkDrop, 2, 2, pal.eye);
          px(ctx, 32, 12 + bobY + atkDrop, 3, 3, pal.eyeWhite);
          px(ctx, 32, 13 + bobY + atkDrop, 2, 2, pal.eye);
        }

        // Miệng & hàng răng kim sắc bén
        if (isAtk) {
          px(ctx, 22, 16 + bobY + atkDrop, 12, 7, mouthIn);
          px(ctx, 23, 16 + bobY + atkDrop, 2, 3, tooth);
          px(ctx, 27, 16 + bobY + atkDrop, 2, 3, tooth);
          px(ctx, 31, 16 + bobY + atkDrop, 2, 3, tooth);
          px(ctx, 25, 21 + bobY + atkDrop, 2, 2, tooth);
          px(ctx, 29, 21 + bobY + atkDrop, 2, 2, tooth);
        } else {
          px(ctx, 22, 17 + bobY + atkDrop, 12, 2, skinDeep);
          px(ctx, 24, 18 + bobY + atkDrop, 1, 2, tooth);
          px(ctx, 31, 18 + bobY + atkDrop, 1, 2, tooth);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const row = isSwimA ? -3 : isSwimB ? 3 : 0;
        const bobY = (isSwimA || isSwimB) ? -1 : 0;
        const tailWag = isSwimA ? -2 : isSwimB ? 2 : 0;

        // Cặp vây trước to bản quạt 2 bên
        px(ctx, 3, 21 + bobY + row, 14, 7, skin);
        px(ctx, 1, 23 + bobY + row, 5, 5, skinD);
        px(ctx, 39, 21 + bobY + row, 14, 7, skin);
        px(ctx, 50, 23 + bobY + row, 5, 5, skinD);

        // Cặp vây sau 2 bên
        px(ctx, 7, 32 + bobY - row, 10, 6, skinD);
        px(ctx, 39, 32 + bobY - row, 10, 6, skinD);

        // Thân sau & đốm sáng đại dương
        px(ctx, 14, 21 + bobY, 28, 17, skin);
        px(ctx, 18, 20 + bobY, 20, 4, skinL);
        px(ctx, 18, 27 + bobY, 3, 3, aqua);
        px(ctx, 35, 27 + bobY, 3, 3, aqua);
        px(ctx, 26, 25 + bobY, 4, 3, aqua);

        // Cổ dài vươn thẳng lên phía trước + sống vây mào
        px(ctx, 24, 8 + bobY, 8, 15, skin);
        px(ctx, 21, 5 + bobY, 14, 6, skin);
        if (isMale) {
          for (let gy = 7; gy <= 28; gy += 5) {
            px(ctx, 27, gy + bobY, 2, 3, aqua);
          }
        }

        // Đuôi bánh lái nhọn phía dưới
        px(ctx, 24 + tailWag * 0.5, 37 + bobY, 8, 6, skinD);
        px(ctx, 25 + tailWag, 42 + bobY, 6, 7, skinDeep);
        px(ctx, 26 + tailWag, 45 + bobY, 4, 4, aquaD);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(56, 0);
        ctx.scale(-1, 1);
      }

      const row = isSwimA ? -3 : isSwimB ? 3 : 0;
      const bobY = (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0);
      // Khi attack: quất lao cổ dài & há rộng miệng về phía trước cực mạnh!
      const neckX = isAtk ? 5 : 0;
      const neckY = isAtk ? 3 : 0;
      const tailWave = isSwimA ? 2 : isSwimB ? -2 : 0;

      // Đuôi bánh lái nhọn bên trái
      px(ctx, 1, 29 + bobY + tailWave, 9, 5, skinD);
      px(ctx, 1, 27 + bobY + tailWave, 5, 3, aquaD);
      px(ctx, 7, 27 + bobY + tailWave * 0.5, 7, 7, skin);

      // Cặp vây mái chèo bên xa (màu tối sâu tạo chiều sâu 2.5D)
      px(ctx, 12, 34 + bobY - Math.round(row * 0.6), 9, 7, skinDeep);
      px(ctx, 25, 34 + bobY + Math.round(row * 0.6), 11, 8, skinDeep);

      // Thân thuôn tròn lướt nước + bụng xanh băng sáng + đốm biển sâu
      px(ctx, 11, 24 + bobY, 24, 12, skin);
      px(ctx, 14, 23 + bobY, 18, 3, skinL);
      px(ctx, 14, 33 + bobY, 19, 4, aqua);
      px(ctx, 16, 27 + bobY, 3, 2, aqua);
      px(ctx, 23, 26 + bobY, 3, 2, aqua);
      if (isMale) {
        // Sống gai lưng thấp nổi bật
        px(ctx, 15, 21 + bobY, 3, 2, aqua);
        px(ctx, 21, 21 + bobY, 3, 2, aqua);
        px(ctx, 27, 21 + bobY, 3, 2, aqua);
      }

      // Cặp vây mái chèo (paddle flippers) bên gần — quạt nước nhịp nhàng!
      // Vây sau
      px(ctx, 11, 33 + bobY - row, 9, 6, skin);
      px(ctx, 8, 38 + bobY - row, 8, 6, skinD);
      // Vây trước lớn hơn
      px(ctx, 23, 32 + bobY + row, 10, 7, skin);
      px(ctx, 21, 38 + bobY + row, 9, 7, skinD);
      px(ctx, 24, 34 + bobY + row, 4, 3, skinL);

      // CHIẾC CỔ RẮN BIỂN SIÊU DÀI UỐN CHỮ S (+15% ĐIỂM NHẤN — BIỂU TƯỢNG PLESIOSAUR!)
      px(ctx, 30, 19 + bobY + neckY * 0.3, 8, 12, skin);
      px(ctx, 33, 12 + bobY + neckY * 0.6, 8 + neckX * 0.3, 12, skin);
      px(ctx, 36 + neckX * 0.4, 8 + bobY + neckY, 7 + neckX * 0.4, 9, skin);
      // Dải bụng xanh băng chạy dọc mặt trước cổ
      px(ctx, 36, 22 + bobY + neckY * 0.3, 3, 8, aqua);
      px(ctx, 39 + neckX * 0.2, 14 + bobY + neckY * 0.6, 3, 8, aqua);
      if (isMale) {
        // Vây mào xanh băng dọc sau gáy cổ rắn biển
        px(ctx, 31, 13 + bobY + neckY * 0.6, 3, 4, aqua);
        px(ctx, 34 + neckX * 0.3, 8 + bobY + neckY, 3, 4, aqua);
        px(ctx, 38 + neckX * 0.5, 5 + bobY + neckY, 4, 3, tooth);
      }

      // ĐẦU NHỎ & HÀM RĂNG KIM SẮC BÉN BÊN PHẢI
      const hx = 39 + neckX;
      const hy = 9 + bobY + neckY;
      px(ctx, hx, hy, 12, 7, skin);
      px(ctx, hx + 2, hy - 1, 8, 2, skinL);

      // Mắt
      if (isBlink) {
        px(ctx, hx + 4, hy + 2, 3, 1, pal.eye);
      } else {
        px(ctx, hx + 4, hy + 1, 3, 3, pal.eyeWhite);
        px(ctx, hx + 5, hy + 2, 2, 2, pal.eye);
      }

      // Miệng đầy răng kim sắc (há rộng khi attack!)
      if (isAtk) {
        px(ctx, hx + 5, hy + 5, 7, 5, mouthIn);
        px(ctx, hx + 4, hy + 9, 8, 2, skinD);
        px(ctx, hx + 7, hy + 5, 1, 2, tooth);
        px(ctx, hx + 10, hy + 5, 1, 2, tooth);
        px(ctx, hx + 8, hy + 8, 1, 2, tooth);
        // Vệt sáng đớp răng kim!
        px(ctx, hx + 12, hy + 4, 2, 5, tooth);
      } else {
        px(ctx, hx + 5, hy + 5, 7, 2, skinDeep);
        px(ctx, hx + 8, hy + 6, 1, 2, tooth);
        px(ctx, hx + 11, hy + 6, 1, 2, tooth);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[PLESIOSAUR_MODEL.id] = PLESIOSAUR_MODEL;
})();