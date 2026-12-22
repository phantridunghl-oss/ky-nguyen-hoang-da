/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #43 (Đợt 8 — Quân Đoàn Cơ Khí Mecha)
 * Loài: Mecha-Megalodon (id: 'mecha_megalodon') — Hệ Nước/Đại Dương | Tier 3 Mecha (⚙ Hack EMP, Ngư Lôi Cá Mập Tuabin & Hàm Thủy Lực)
 * Đặt file tại: data/models/model_mecha_megalodon.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 56x56 px (Tier 3 Ocean Apex Mecha) | 4 hướng x 6 frame cốt lõi -> 336x224px Sheet (~300KB RAM).
 * - Silhouette đặc trưng: **Vây lưng lưỡi đao plasma tam giác dựng cao phát sáng xanh ngọc (#00f2ff) (+15% điểm nhấn)**,
 *   **thân ngư lôi giáp titan xanh thép (#324d69)** phân mảng bụng hợp kim sáng, **4 khe mang tản nhiệt phát sáng**,
 *   **đuôi cánh ngầm lưỡi liềm gắn tuabin phản lực thủy lực**, đôi vây ngực cánh ngầm và **bộ hàm thủy lực răng cưa titan**.
 * - Tư thế attack: Tăng áp tuabin phản lực lao vọt tới trước, há ngoác bộ hàm răng cưa titan lộ lõi năng lượng trong họng kèm tia lóe trắng-xanh ngay muzzleAnchor.
 * - Tư thế ko_down: Lật ngửa bụng hợp kim sập nguồn EMP, toàn bộ vây lưỡi đao plasma, khe mang, tuabin & kính sonar tắt tối hoàn toàn.
 * - Đầy đủ touchRadius (52px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const MECHA_MEGALODON_MODEL = {
    id: 'mecha_megalodon',
    name: 'Mecha-Megalodon',
    habitat: 'water',
    frameW: 56,
    frameH: 56,
    displayW: 86,
    displayH: 86,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Quái Thú Cơ Khí đại dương thân lớn, bán kính chạm rộng ~24%)
    touchRadius: 52,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -34 },
      left:  { x: -24, y: -27 },
      right: { x: 24,  y: -27 }
    },
    // Điểm yên buồng lái bọc kính ngay trước vây lưng lưỡi đao chuẩn 4 hướng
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
    // Khai báo muzzleAnchor chính xác ngay tâm hàm thủy lực phóng xung năng lượng cho game.js
    muzzleAnchor: {
      down:  { x: 0,   y: -11 },
      up:    { x: 0,   y: -40 },
      left:  { x: -36, y: -23 },
      right: { x: 36,  y: -23 }
    },

    /**
     * Vẽ 1 frame vào cell 56x56 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hull = pal.base;          // Vỏ ngư lôi titan xanh thép (#324d69 hoặc biến thể)
      const hullD = pal.dark;         // Mảng giáp tối
      const hullDeep = pal.deep;      // Khe cơ khí & khoang miệng tối sâu
      const hullL = pal.light;        // Cạnh vát kim loại sáng
      const steel = '#a8c6e0';        // Thép vát sáng & răng cưa titan
      const belly = '#6f8ea8';        // Bụng giáp hợp kim sáng tách mảng
      const neon = pal.accent;        // Plasma lưỡi vây, mang & tuabin (#00f2ff)
      const neonD = pal.accentDark;   // Đường dẫn năng lượng đậm
      const core = '#ffffff';         // Lõi plasma trắng tinh
      const alertRed = '#ff425e';     // Đèn khóa mục tiêu sonar

      const isScan = frameName === 'idle_b';
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
      // Lật ngửa bụng hợp kim trôi bất động, vây lưng chúc xuống tắt plasma, khe mang & kính sonar tắt tối
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(56, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi cánh ngầm tắt tuabin bên trái
        px(ctx, 4, 27, 9, 6, hullD);
        px(ctx, 2, 22, 5, 16, hullDeep);
        px(ctx, 4, 25, 3, 10, '#233240');

        // Vây lưng lưỡi đao chúc xuống dưới đã tắt năng lượng
        px(ctx, 22, 37, 10, 8, hullDeep);
        px(ctx, 25, 42, 6, 5, '#253442');

        // Thân ngư lôi lật ngửa lộ bụng hợp kim
        px(ctx, 11, 23, 30, 15, hull);
        px(ctx, 13, 22, 26, 7, belly);
        px(ctx, 15, 22, 22, 2, steel);
        // 4 khe mang tắt tối
        px(ctx, 27, 30, 2, 4, '#18222d');
        px(ctx, 30, 30, 2, 4, '#18222d');
        px(ctx, 33, 30, 2, 4, '#18222d');
        // Vây ngực buông thõng
        px(ctx, 24, 34, 10, 5, hullD);

        // Đầu & bộ hàm răng cưa hé mở, kính sonar tắt tối bên phải
        px(ctx, 38, 24, 12, 13, hull);
        px(ctx, 40, 23, 9, 5, belly);
        px(ctx, 43, 31, 4, 2, '#17202b'); // Kính sonar tắt nguồn
        px(ctx, 44, 26, 7, 3, hullDeep);  // Khe hàm hé
        px(ctx, 45, 26, 2, 2, steel);
        px(ctx, 48, 26, 2, 2, steel);
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const bobY = isScan ? 1 : (isSwimA ? -1 : isSwimB ? 1 : 0);
        const tailSway = isSwimA ? -4 : (isSwimB ? 4 : 0);
        const finTilt = isSwimA ? -2 : (isSwimB ? 2 : 0);

        // Đuôi lưỡi liềm phía sau quẫy nhịp + vệt bọt tuabin
        px(ctx, 24 + tailSway, 7 + bobY, 8, 9, hullDeep);
        px(ctx, 26 + tailSway, 5 + bobY, 4, 6, neonD);

        // VÂY LƯNG LƯỠI ĐAO PLASMA DỰNG CAO CHÍNH GIỮA (+15% ĐIỂM NHẤN!)
        px(ctx, 25, 4 + bobY, 6, 16, hullD);
        px(ctx, 26, 3 + bobY, 4, 15, hull);
        px(ctx, 27, 2 + bobY, 2, 14, neon);
        px(ctx, 27, 3 + bobY, 2, 6, isAtk || isScan ? core : neon);

        // Đôi vây ngực cánh ngầm xòe rộng + ống đẩy tuabin 2 bên
        // Vây trái
        px(ctx, 4, 26 + bobY + finTilt, 15, 7, hullD);
        px(ctx, 5, 27 + bobY + finTilt, 13, 3, hull);
        px(ctx, 6, 27 + bobY + finTilt, 9, 2, neon);
        px(ctx, 13, 24 + bobY, 4, 4, steel); // Ống tuabin trái
        // Vây phải
        px(ctx, 37, 26 + bobY - finTilt, 15, 7, hullD);
        px(ctx, 38, 27 + bobY - finTilt, 13, 3, hull);
        px(ctx, 41, 27 + bobY - finTilt, 9, 2, neon);
        px(ctx, 39, 24 + bobY, 4, 4, steel); // Ống tuabin phải

        // Thân ngư lôi giáp nặng
        px(ctx, 16, 16 + bobY, 24, 22, hull);
        px(ctx, 18, 16 + bobY, 20, 5, hullL);
        px(ctx, 17, 33 + bobY, 22, 6, belly);
        // Khe mang phát sáng 2 bên má giáp
        px(ctx, 16, 24 + bobY, 2, 6, neon);
        px(ctx, 38, 24 + bobY, 2, 6, neon);

        // Đầu ngư lôi & Kính sonar chiến thuật chữ V
        const hy = 21 + bobY + (isAtk ? 2 : 0);
        px(ctx, 17, hy, 22, 14, hull);
        px(ctx, 19, hy, 18, 3, steel);
        // Đèn sonar trung tâm
        px(ctx, 27, hy + 2, 2, 2, isAtk ? core : alertRed);
        // Cặp kính mắt sonar sắc lạnh hai bên
        px(ctx, 18, hy + 5, 6, 3, hullDeep);
        px(ctx, 19, hy + 6, 4, 2, neon);
        px(ctx, 20, hy + 6, 2, 1, core);
        px(ctx, 32, hy + 5, 6, 3, hullDeep);
        px(ctx, 33, hy + 6, 4, 2, neon);
        px(ctx, 34, hy + 6, 2, 1, core);

        // BỘ HÀM THỦY LỰC RĂNG CƯA TITAN
        const jawOpen = isAtk ? 7 : (isScan ? 3 : 2);
        px(ctx, 19, hy + 11, 18, 4 + jawOpen, hullDeep);
        // Lõi nạp năng lượng trong vòm họng khi tấn công
        if (isAtk) {
          px(ctx, 23, hy + 13, 10, 4, neon);
          px(ctx, 25, hy + 14, 6, 2, core);
        }
        // Hàng răng cưa titan trên
        px(ctx, 20, hy + 11, 2, 3, steel);
        px(ctx, 24, hy + 11, 2, 3, core);
        px(ctx, 27, hy + 11, 2, 3, core);
        px(ctx, 30, hy + 11, 2, 3, core);
        px(ctx, 34, hy + 11, 2, 3, steel);
        // Hàng răng cưa titan dưới & cằm hợp kim
        px(ctx, 21, hy + 12 + jawOpen, 2, 2, steel);
        px(ctx, 25, hy + 12 + jawOpen, 2, 2, steel);
        px(ctx, 29, hy + 12 + jawOpen, 2, 2, steel);
        px(ctx, 33, hy + 12 + jawOpen, 2, 2, steel);
        px(ctx, 20, hy + 14 + jawOpen, 16, 3, belly);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const bobY = isScan ? 1 : (isSwimA ? -1 : isSwimB ? 1 : 0);
        const tailSway = isSwimA ? -4 : (isSwimB ? 4 : 0);
        const finTilt = isSwimA ? 2 : (isSwimB ? -2 : 0);

        // Mũi ngư lôi phía trước + lóe chớp sonar khi attack
        px(ctx, 21, 9 + bobY, 14, 8, hull);
        px(ctx, 23, 7 + bobY, 10, 4, steel);
        if (isAtk) {
          px(ctx, 25, 4 + bobY, 6, 3, neon);
          px(ctx, 26, 4 + bobY, 4, 2, core);
        }

        // Đôi vây ngực cánh ngầm + ống đẩy tuabin phát sáng phía sau
        px(ctx, 4, 21 + bobY + finTilt, 15, 7, hullD);
        px(ctx, 5, 22 + bobY + finTilt, 13, 3, hull);
        px(ctx, 7, 25 + bobY + finTilt, 7, 2, neon);
        px(ctx, 13, 27 + bobY, 4, 4, neon);

        px(ctx, 37, 21 + bobY - finTilt, 15, 7, hullD);
        px(ctx, 38, 22 + bobY - finTilt, 13, 3, hull);
        px(ctx, 42, 25 + bobY - finTilt, 7, 2, neon);
        px(ctx, 39, 27 + bobY, 4, 4, neon);

        // Thân ngư lôi bọc giáp + đường sống lưng phát sáng
        px(ctx, 17, 14 + bobY, 22, 24, hull);
        px(ctx, 19, 15 + bobY, 18, 4, hullL);
        px(ctx, 26, 15 + bobY, 4, 18, hullD);
        // Vây lưng lưỡi đao plasma dựng thẳng ở trục giữa
        px(ctx, 25, 17 + bobY, 6, 15, hullD);
        px(ctx, 27, 16 + bobY, 2, 16, neon);
        px(ctx, 27, 18 + bobY, 2, 7, isAtk || isScan ? core : neon);

        // Cụm đuôi cánh ngầm lưỡi liềm + tuabin phản lực phụt plasma phía dưới
        px(ctx, 23 + Math.round(tailSway * 0.5), 36 + bobY, 10, 8, hullD);
        px(ctx, 24 + tailSway, 42 + bobY, 8, 9, hull);
        px(ctx, 26 + tailSway, 43 + bobY, 4, 8, neon);
        px(ctx, 27 + tailSway, 46 + bobY, 2, 5, isAtk || isSwimA || isSwimB ? core : neon);
        return;
      }

      // ========= 4. HƯỚNG NGANG (LEFT & RIGHT — LẬT GƯƠNG ĐỐI XỨNG) =========
      if (dir === 'right') {
        ctx.translate(56, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isScan ? 1 : (isSwimA ? -1 : isSwimB ? 1 : 0);
      const atkX = isAtk ? -2 : 0;
      const tailWag = isSwimA ? -3 : (isSwimB ? 3 : 0);
      const finSway = isSwimA ? -2 : (isSwimB ? 2 : 0);

      // Vây ngực xa (tối hơn tạo chiều sâu 2.5D)
      px(ctx, 20 + atkX, 34 + bobY - finSway, 11, 5, hullDeep);

      // ĐUÔI CÁNH NGẦM LƯỠI LIỀM GẮN TUABIN PHẢN LỰC BÊN PHẢI (giữ x <= 54 cho outline 1px)
      px(ctx, 39 + atkX, 24 + bobY + Math.round(tailWag * 0.4), 7, 9, hullD);
      px(ctx, 44 + atkX, 23 + bobY + Math.round(tailWag * 0.6), 5, 10, hull);
      // Cánh đuôi trên dài sắc bén
      px(ctx, 47 + atkX, 14 + bobY + tailWag, 5, 12, hullD);
      px(ctx, 49 + atkX, 12 + bobY + tailWag, 4, 10, hull);
      px(ctx, 51 + atkX, 13 + bobY + tailWag, 2, 8, neon);
      // Cánh đuôi dưới
      px(ctx, 47 + atkX, 30 + bobY + tailWag, 5, 10, hullD);
      px(ctx, 49 + atkX, 34 + bobY + tailWag, 3, 7, neonD);
      // Luồng đẩy tuabin thủy lực ngay khớp đuôi
      px(ctx, 47 + atkX, 26 + bobY + Math.round(tailWag * 0.6), 4, 4, neon);
      px(ctx, 49 + atkX, 27 + bobY + Math.round(tailWag * 0.6), 4, 2, isAtk || isSwimA || isSwimB ? core : neon);

      // VÂY LƯNG LƯỠI ĐAO PLASMA TAM GIÁC DỰNG CAO (+15% ĐIỂM NHẤN!)
      px(ctx, 22 + atkX, 11 + bobY, 13, 10, hullD);
      px(ctx, 24 + atkX, 7 + bobY, 9, 13, hull);
      px(ctx, 27 + atkX, 4 + bobY, 5, 14, hull);
      // Viền lưỡi đao plasma cyan-trắng dọc cạnh trước vây lưng
      px(ctx, 23 + atkX, 12 + bobY, 2, 7, neon);
      px(ctx, 25 + atkX, 8 + bobY, 2, 8, neon);
      px(ctx, 27 + atkX, 4 + bobY, 2, 9, neon);
      px(ctx, 28 + atkX, 5 + bobY, 1, 6, isAtk || isScan ? core : neon);
      // Vây lưng phụ nhỏ phía sau
      px(ctx, 37 + atkX, 19 + bobY, 5, 5, hullD);
      px(ctx, 38 + atkX, 19 + bobY, 2, 3, neon);

      // THÂN NGƯ LÔI GIÁP TITAN PHÂN MẢNG BỤNG HỢP KIM
      px(ctx, 11 + atkX, 19 + bobY, 31, 17, hull);
      px(ctx, 14 + atkX, 19 + bobY, 25, 4, hullL);
      px(ctx, 13 + atkX, 31 + bobY, 26, 6, belly);
      px(ctx, 16 + atkX, 35 + bobY, 20, 2, steel);
      // 4 khe mang tản nhiệt phát sáng xanh ngọc
      px(ctx, 18 + atkX, 24 + bobY, 2, 6, neon);
      px(ctx, 21 + atkX, 24 + bobY, 2, 6, neon);
      px(ctx, 24 + atkX, 25 + bobY, 2, 5, neonD);
      px(ctx, 27 + atkX, 25 + bobY, 2, 5, neonD);
      // Đường dẫn năng lượng thân sau nối tới tuabin
      px(ctx, 31 + atkX, 27 + bobY, 9, 2, neon);

      // Vây ngực gần cánh ngầm lớn + ống đẩy tuabin bên hông
      px(ctx, 21 + atkX, 32 + bobY + finSway, 13, 5, hull);
      px(ctx, 24 + atkX, 36 + bobY + finSway, 11, 5, hullD);
      px(ctx, 26 + atkX, 38 + bobY + finSway, 8, 3, neon);
      px(ctx, 22 + atkX, 31 + bobY, 5, 3, steel); // Vỏ ống tuabin hông

      // ĐẦU NGƯ LÔI HƯỚNG TRÁI & BỘ HÀM THỦY LỰC RĂNG CƯA TITAN (giữ x >= 2 khi atkX = -2)
      const jawDrop = isAtk ? 6 : (isScan ? 2 : 0);
      // Mõm trên khí động học
      px(ctx, 5 + atkX, 20 + bobY, 12, 8, hull);
      px(ctx, 4 + atkX, 22 + bobY, 8, 5, hull);
      px(ctx, 7 + atkX, 20 + bobY, 9, 2, steel);
      // Kính mắt sonar tam giác sắc lạnh + đèn khóa mục tiêu đỏ
      px(ctx, 9 + atkX, 23 + bobY, 6, 3, hullDeep);
      px(ctx, 9 + atkX, 24 + bobY, 5, 2, neon);
      px(ctx, 10 + atkX, 24 + bobY, 2, 1, core);
      px(ctx, 6 + atkX, 22 + bobY, 2, 1, isAtk ? core : alertRed);

      // Khoang hàm & 2 hàng răng cưa titan
      px(ctx, 5 + atkX, 27 + bobY, 11, 4 + jawDrop, hullDeep);
      if (isAtk) {
        // Lõi năng lượng bùng sáng trong vòm họng + tia chớp ngay đầu mõm (muzzleAnchor)
        px(ctx, 8 + atkX, 29 + bobY, 6, 4, neon);
        px(ctx, 9 + atkX, 30 + bobY, 4, 2, core);
        px(ctx, 2, 28 + bobY, 3, 2, core);
        px(ctx, 2, 32 + bobY, 3, 2, neon);
      }
      // Hàng răng cưa hàm trên
      px(ctx, 5 + atkX, 27 + bobY, 2, 3, core);
      px(ctx, 8 + atkX, 27 + bobY, 2, 3, steel);
      px(ctx, 11 + atkX, 27 + bobY, 2, 3, core);
      px(ctx, 14 + atkX, 27 + bobY, 2, 2, steel);
      // Hàm dưới thủy lực & răng cưa dưới
      px(ctx, 6 + atkX, 29 + bobY + jawDrop, 2, 2, steel);
      px(ctx, 9 + atkX, 29 + bobY + jawDrop, 2, 2, core);
      px(ctx, 12 + atkX, 29 + bobY + jawDrop, 2, 2, steel);
      px(ctx, 6 + atkX, 31 + bobY + jawDrop, 10, 4, belly);
      px(ctx, 8 + atkX, 33 + bobY + jawDrop, 7, 2, hullD);
    }
  };

  window.CUSTOM_CREATURE_MODELS['mecha_megalodon'] = MECHA_MEGALODON_MODEL;
})();