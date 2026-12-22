/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #29 (Đợt 6 — Quái Thú Đại Dương Sâu)
 * Loài: Cá Mập Megalodon (id: 'megalodon') — Hệ Nước/Đại Dương | Tier 3 (Bá Chủ Đại Dương, Hàm Răng Khổng Lồ)
 * Đặt file tại: data/models/model_megalodon.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 56x56 px (Tier 3 Ocean Apex) | 4 hướng x 6 frame cốt lõi -> 336x224px Sheet (~300KB RAM).
 * - Silhouette đặc trưng: **Vây lưng tam giác dựng cao (+15% điểm nhấn)**, **đuôi cá mập hình lưỡi liềm quẫy mạnh**
 *   (walk_a/walk_b), thân ngư lôi cơ bắp phân mảng lưng xanh thép đại dương (#41658a) & bụng trắng băng (#d9ecff),
 *   **5 khe mang sâu sắc nét**, đôi vây ngực xòe rộng và **bộ hàm đầy răng tam giác trắng sắc lẹm**.
 * - Chi tiết giới tính: Con Đực (♂) vây lưng cao sắc có vết sẹo chiến đấu đặc trưng + vằn lưng sẫm;
 *   Con Cái (♀) thân hình đầy đặn uy lực với vây lưng mượt sắc.
 * - Tư thế attack: Lao vọt tới trước, há ngoác bộ hàm cá mập khổng lồ lộ 2 hàng răng trắng kèm vệt sáng cắn xé.
 * - Tư thế ko_down: Lật ngửa bụng trắng băng bất động (tonic immobility), lộ khe mang, vây lưng chúc xuống, mắt nhắm >.
 * - Đầy đủ touchRadius (52px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const MEGALODON_MODEL = {
    id: 'megalodon',
    name: 'Cá Mập Megalodon',
    habitat: 'water',
    frameW: 56,
    frameH: 56,
    displayW: 86,
    displayH: 86,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Quái Thú đại dương thân lớn, bán kính chạm rộng ~24%)
    touchRadius: 52,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -34 },
      left:  { x: -24, y: -27 },
      right: { x: 24,  y: -27 }
    },
    // Điểm yên cưỡi ngay phía trước vây lưng khổng lồ chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 2,  y: -29 },
      right: { x: -2, y: -29 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -36 },
      left:  { x: -33, y: -23 },
      right: { x: 33,  y: -23 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ hàm Megalodon
    muzzleAnchor: {
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -38 },
      left:  { x: -35, y: -23 },
      right: { x: 35,  y: -23 }
    },

    /**
     * Vẽ 1 frame vào cell 56x56 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const skin = pal.base;          // Xanh thép đại dương (#41658a hoặc màu đột biến/nguyên tố)
      const skinD = pal.dark;         // Bóng vây & thân đậm
      const skinDeep = pal.deep;      // 5 khe mang & bóng sâu
      const skinL = pal.light;        // Highlight sống lưng ướt bóng
      const belly = pal.accent;       // Bụng cá mập trắng băng tương phản (#d9ecff)
      const tooth = '#ffffff';        // Răng tam giác & vệt cắn trắng sắc
      const mouthIn = '#751c2e';      // Khoang miệng đỏ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Cá mập lật ngửa bụng trắng băng bất động (tonic immobility), vây lưng chúc xuống, hàm hé lộ răng, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(56, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi lưỡi liềm nằm ngang bên trái
        px(ctx, 2, 23, 8, 12, skinD);
        px(ctx, 5, 25, 8, 7, skin);

        // Vây lưng lớn chúc xuống phía dưới
        px(ctx, 20, 35, 11, 9, skinD);
        px(ctx, 23, 36, 5, 6, skin);

        // Thân ngư lôi lật ngửa (bụng trắng băng hướng lên trời!)
        px(ctx, 11, 21, 31, 15, skin);
        px(ctx, 14, 19, 26, 8, belly); // Bụng trắng lật ngửa cực dễ nhận biết!
        // 5 khe mang tối lộ rõ
        px(ctx, 31, 24, 1, 6, skinDeep);
        px(ctx, 33, 24, 1, 6, skinDeep);
        px(ctx, 35, 24, 1, 6, skinDeep);

        // Vây ngực buông rũ lên trên
        px(ctx, 25, 14, 8, 6, skinD);

        // Đầu & mõm nhọn bên phải + hàm hé lộ răng tam giác
        px(ctx, 40, 22, 12, 11, skin);
        px(ctx, 42, 21, 8, 4, belly);
        px(ctx, 43, 22, 7, 4, mouthIn);
        px(ctx, 44, 22, 2, 2, tooth);
        px(ctx, 48, 22, 2, 2, tooth);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 43, 28, 2, 1, '#12141c');
        px(ctx, 45, 29, 1, 1, '#12141c');
        px(ctx, 43, 30, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const wag = isSwimA ? -3 : isSwimB ? 3 : 0;
        const bobY = (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0);
        const lungeY = isAtk ? 3 : 0;

        // VÂY LƯNG TAM GIÁC DỰNG CAO SỪNG SỮNG (+15% ĐIỂM NHẤN — BIỂU TƯỢNG CÁ MẬP!)
        const finTop = isMale ? 4 : 6;
        px(ctx, 25, finTop + bobY, 6, 15 - finTop, skin);
        px(ctx, 26, finTop + bobY, 3, 12 - finTop, skinL);
        if (isMale) px(ctx, 29, finTop + 3 + bobY, 2, 2, skinDeep); // Vết sẹo mẻ vây đực

        // Đuôi lưỡi liềm quẫy lấp ló phía trên
        px(ctx, 23 + wag, 9 + bobY, 10, 6, skinDeep);

        // Đôi vây ngực lớn xòe ngang hai bên lướt nước
        px(ctx, 4, 23 + bobY + Math.round(wag * 0.4), 12, 8, skinD);
        px(ctx, 7, 23 + bobY + Math.round(wag * 0.4), 9, 5, skin);
        px(ctx, 40, 23 + bobY - Math.round(wag * 0.4), 12, 8, skinD);
        px(ctx, 40, 23 + bobY - Math.round(wag * 0.4), 9, 5, skin);

        // Thân ngư lôi tròn vạm vỡ & đầu cá mập rộng
        px(ctx, 14, 15 + bobY + lungeY, 28, 22, skin);
        px(ctx, 18, 13 + bobY + lungeY, 20, 5, skinL);
        // Phần bụng & cằm trắng băng tương phản
        px(ctx, 16, 28 + bobY + lungeY, 24, 10, belly);
        // Khe mang 2 bên má
        px(ctx, 14, 24 + bobY + lungeY, 2, 5, skinDeep);
        px(ctx, 40, 24 + bobY + lungeY, 2, 5, skinDeep);

        // Đôi mắt sát thủ lạnh lùng hai bên đầu
        if (isBlink) {
          px(ctx, 16, 22 + bobY + lungeY, 4, 1, pal.eye);
          px(ctx, 36, 22 + bobY + lungeY, 4, 1, pal.eye);
        } else {
          px(ctx, 16, 21 + bobY + lungeY, 4, 3, pal.eyeWhite);
          px(ctx, 17, 22 + bobY + lungeY, 2, 2, pal.eye);
          px(ctx, 36, 21 + bobY + lungeY, 4, 3, pal.eyeWhite);
          px(ctx, 37, 22 + bobY + lungeY, 2, 2, pal.eye);
        }

        // BỘ HÀM CÁ MẬP KHỔNG LỒ ĐẦY RĂNG TAM GIÁC TRẮNG!
        if (isAtk) {
          // Há ngoác hàm ngoạm trọn con mồi!
          px(ctx, 17, 26 + bobY + lungeY, 22, 13, mouthIn);
          px(ctx, 16, 38 + bobY + lungeY, 24, 4, belly);
          // Hàng răng tam giác trên & dưới sắc lẹm
          px(ctx, 19, 26 + bobY + lungeY, 2, 4, tooth);
          px(ctx, 23, 26 + bobY + lungeY, 3, 5, tooth);
          px(ctx, 28, 26 + bobY + lungeY, 3, 5, tooth);
          px(ctx, 34, 26 + bobY + lungeY, 2, 4, tooth);
          px(ctx, 21, 35 + bobY + lungeY, 2, 3, tooth);
          px(ctx, 26, 35 + bobY + lungeY, 3, 3, tooth);
          px(ctx, 32, 35 + bobY + lungeY, 2, 3, tooth);
        } else {
          px(ctx, 18, 29 + bobY + lungeY, 20, 4, mouthIn);
          px(ctx, 20, 29 + bobY + lungeY, 2, 3, tooth);
          px(ctx, 25, 29 + bobY + lungeY, 2, 3, tooth);
          px(ctx, 29, 29 + bobY + lungeY, 2, 3, tooth);
          px(ctx, 34, 29 + bobY + lungeY, 2, 3, tooth);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const wag = isSwimA ? -4 : isSwimB ? 4 : (isBlink ? 1 : 0);
        const bobY = (isSwimA || isSwimB) ? -1 : 0;

        // Đôi vây ngực sải rộng 2 bên
        px(ctx, 4, 18 + bobY, 13, 8, skinD);
        px(ctx, 7, 18 + bobY, 10, 5, skin);
        px(ctx, 39, 18 + bobY, 13, 8, skinD);
        px(ctx, 39, 18 + bobY, 10, 5, skin);

        // Đầu mõm nhọn & thân ngư lôi nhìn từ phía sau
        px(ctx, 18, 6 + bobY, 20, 10, skin);
        px(ctx, 21, 4 + bobY, 14, 4, skinL);
        px(ctx, 15, 14 + bobY, 26, 20, skin);
        px(ctx, 19, 14 + bobY, 18, 4, skinL);
        if (isMale) {
          // Vằn lưng đại dương sẫm
          px(ctx, 17, 20 + bobY, 22, 2, skinDeep);
          px(ctx, 18, 27 + bobY, 20, 2, skinDeep);
        }

        // Vây lưng tam giác sắc nhô giữa lưng
        px(ctx, 25, 11 + bobY, 6, 15, skinD);
        px(ctx, 26, 12 + bobY, 4, 12, skinL);

        // Đuôi cá mập hình lưỡi liềm quẫy mạnh phía dưới
        px(ctx, 22 + wag * 0.5, 33 + bobY, 12, 8, skin);
        px(ctx, 18 + wag, 40 + bobY, 20, 7, skinD);
        px(ctx, 24 + wag, 45 + bobY, 8, 6, skinDeep);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(56, 0);
        ctx.scale(-1, 1);
      }

      const tailWag = isSwimA ? -3 : isSwimB ? 3 : 0;
      const bobY = (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 3 : 0;

      // ĐUÔI CÁ MẬP HÌNH LƯỠI LIỀM KHỔNG LỒ BÊN TRÁI (QUẪY MẠNH ĐẨY NƯỚC!)
      px(ctx, 9, 25 + bobY, 7, 7, skin);
      // Thùy đuôi trên cao sắc & thùy dưới cân xứng
      px(ctx, 3, 14 + bobY + tailWag, 7, 13, skinD);
      px(ctx, 1, 12 + bobY + tailWag, 5, 7, skin);
      px(ctx, 4, 29 + bobY - tailWag * 0.6, 6, 10, skinD);
      px(ctx, 2, 35 + bobY - tailWag * 0.6, 5, 5, skin);

      // VÂY LƯNG TAM GIÁC KHỔNG LỒ (+15% ĐIỂM NHẤN — BIỂU TƯỢNG ĐẠI DƯƠNG!)
      const finTop = isMale ? 6 : 8;
      px(ctx, 21, finTop + 4 + bobY, 13, 15 - finTop, skin);
      px(ctx, 22, finTop + bobY, 8, 6, skin);
      px(ctx, 23, finTop + 1 + bobY, 4, 12 - finTop, skinL);
      if (isMale) {
        // Vết mẻ sẹo chiến đấu đặc trưng ở mép sau vây lưng Megalodon Đực
        px(ctx, 21, finTop + 6 + bobY, 2, 2, skinDeep);
      }
      // Vây lưng phụ nhỏ phía sau
      px(ctx, 13, 20 + bobY, 4, 4, skinD);

      // Thân ngư lôi cơ bắp đồ sộ phân 2 mảng màu rõ nét (Lưng thép + Bụng trắng băng)
      px(ctx, 14, 19 + bobY, 27, 15, skin);
      px(ctx, 17, 18 + bobY, 21, 3, skinL);
      if (isMale) {
        px(ctx, 19, 21 + bobY, 3, 5, skinDeep);
        px(ctx, 26, 21 + bobY, 3, 5, skinDeep);
      }
      px(ctx, 15, 30 + bobY, 25, 7, belly);

      // 5 KHE MANG SÂU SẮC NÉT (đặc sản nhận diện cá mập!)
      px(ctx, 32, 24 + bobY, 1, 7, skinDeep);
      px(ctx, 34, 24 + bobY, 1, 7, skinDeep);
      px(ctx, 36, 24 + bobY, 1, 7, skinDeep);
      px(ctx, 38, 24 + bobY, 1, 6, skinDeep);

      // Vây ngực lớn bên gần lướt sắc bên dưới
      px(ctx, 25, 33 + bobY + (isSwimA ? -1 : 1), 11, 8, skinD);
      px(ctx, 27, 34 + bobY + (isSwimA ? -1 : 1), 7, 5, skin);
      px(ctx, 23, 39 + bobY + (isSwimA ? -1 : 1), 7, 4, skinDeep);

      // ĐẦU & MÕM NHỌN CÁ MẬP BÊN PHẢI
      px(ctx, 38 + atkX, 20 + bobY, 14, 11, skin);
      px(ctx, 40 + atkX, 19 + bobY, 10, 3, skinL);
      px(ctx, 49 + atkX, 22 + bobY, 5, 6, skin); // Chóp mõm ngư lôi

      // Mắt sát thủ
      if (isBlink) {
        px(ctx, 43 + atkX, 24 + bobY, 3, 1, pal.eye);
      } else {
        px(ctx, 43 + atkX, 23 + bobY, 3, 3, pal.eyeWhite);
        px(ctx, 44 + atkX, 24 + bobY, 2, 2, pal.eye);
      }

      // BỘ HÀM NGHIỀN TÀU & 2 HÀNG RĂNG TAM GIÁC TRẮNG SẮC!
      if (isAtk) {
        // Há ngoác bộ hàm cá mập khổng lồ cắn xé!
        px(ctx, 41 + atkX, 28 + bobY, 12, 9, mouthIn);
        px(ctx, 39 + atkX, 36 + bobY, 13, 4, belly); // Hàm dưới trắng hạ sâu!
        // Hàng răng tam giác trên & dưới
        px(ctx, 43 + atkX, 28 + bobY, 2, 4, tooth);
        px(ctx, 47 + atkX, 28 + bobY, 2, 4, tooth);
        px(ctx, 50 + atkX, 28 + bobY, 2, 3, tooth);
        px(ctx, 44 + atkX, 33 + bobY, 2, 3, tooth);
        px(ctx, 48 + atkX, 33 + bobY, 2, 3, tooth);
        // Vệt sáng đớp hàm & bọt nước trắng!
        px(ctx, 53 + atkX, 29 + bobY, 2, 7, tooth);
      } else {
        px(ctx, 40 + atkX, 29 + bobY, 11, 3, mouthIn);
        px(ctx, 39 + atkX, 32 + bobY, 12, 4, belly);
        // Răng tam giác trắng ló sắc dưới mép hàm trên
        px(ctx, 42 + atkX, 29 + bobY, 2, 3, tooth);
        px(ctx, 46 + atkX, 29 + bobY, 2, 3, tooth);
        px(ctx, 49 + atkX, 29 + bobY, 2, 2, tooth);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[MEGALODON_MODEL.id] = MEGALODON_MODEL;
})();