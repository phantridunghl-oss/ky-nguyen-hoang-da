/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #10 (Đợt 2)
 * Loài: Bò Cạp Đế Vương (id: 'emperor_scorp') — Hệ Cạn | Tier 2 | Giáp Chitin & Đuôi Độc (⚥)
 * Đặt file tại: data/models/model_emperor_scorp.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: **Cặp càng kẹp giáp lớn (+15% điểm nhấn)** vươn phía trước, **đuôi đốt cong vồng cao
 *   có bầu nọc độc xanh dạ quang (#7eff47)** chĩa sẵn trên lưng và quất mạnh về trước khi chích độc (attack),
 *   mai giáp chitin phân đốt nâu gụ (#783b26) bóng sắc, 4 cặp chân nhện bước luân phiên, viền đen 1px tách nền.
 * - Đầy đủ touchRadius (40px), headAnchor, saddleAnchor (giữa mai giáp chuẩn 4 hướng), mouthAnchor.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const EMPEROR_SCORP_MODEL = {
    id: 'emperor_scorp',
    name: 'Bò Cạp Đế Vương',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 62,
    displayH: 62,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 to rộng, dễ chạm chọn & ghim Ống nhòm)
    touchRadius: 40,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -26 },
      up:    { x: 0,   y: -28 },
      left:  { x: -13, y: -26 },
      right: { x: 13,  y: -26 }
    },
    // Điểm yên cưỡi giữa mai giáp chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -17 },
      up:    { x: 0,  y: -17 },
      left:  { x: 0,  y: -17 },
      right: { x: 0,  y: -17 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -14 },
      up:    { x: 0,   y: -24 },
      left:  { x: -20, y: -16 },
      right: { x: 20,  y: -16 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const shell = pal.base;         // Giáp chitin nâu gụ (#783b26 hoặc màu đột biến/nguyên tố)
      const shellD = pal.dark;        // Bóng đốt giáp đậm
      const shellDeep = pal.deep;     // Khe khớp giáp tối
      const shellL = pal.light;       // Highlight bóng vỏ chitin
      const venom = pal.accent;       // Độc xanh dạ quang (#7eff47)
      const venomD = pal.accentDark;  // Xanh độc đậm
      const venomL = '#dcffbd';       // Tâm phát sáng bầu nọc độc
      const stinger = '#241a18';      // Đầu kim chích đen sắc

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Nằm bẹt sát đất, chân nhện co quắp vào trong, càng kẹp buông lỏng, đuôi độc gục xẹp xuống đất
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi đốt gục xẹp nằm ngang bên trái (bầu độc tối dịu hơn)
        px(ctx, 3, 28, 10, 4, shellD);
        px(ctx, 2, 27, 4, 4, venomD);
        px(ctx, 1, 29, 2, 2, stinger);

        // Chân nhện co quắp dưới bụng
        px(ctx, 13, 35, 4, 4, shellDeep);
        px(ctx, 19, 35, 4, 4, shellDeep);
        px(ctx, 25, 35, 4, 4, shellDeep);

        // Mai giáp phân đốt nằm bẹt
        px(ctx, 11, 24, 20, 11, shell);
        px(ctx, 13, 23, 16, 3, shellL);
        px(ctx, 16, 24, 2, 9, shellDeep);
        px(ctx, 22, 24, 2, 9, shellDeep);
        px(ctx, 13, 32, 16, 3, shellD);

        // Càng kẹp nặng buông xõa xuống đất bên phải
        px(ctx, 29, 29, 7, 4, shellD);
        px(ctx, 34, 27, 10, 8, shell);
        px(ctx, 36, 28, 6, 2, shellL);
        px(ctx, 41, 30, 3, 2, shellDeep); // Khe càng khép

        // Cụm mắt tắt dịu (dấu > / vạch tối)
        px(ctx, 29, 27, 3, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legShift = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const atkPush = isAtk ? 3 : 0;

        // 3 cặp chân nhện xòe hai bên (bước luân phiên rõ nhịp)
        for (let i = 0; i < 3; i++) {
          const ly = 24 + i * 4 + bobY;
          const stepL = (i % 2 === 0 ? legShift : -legShift);
          const stepR = -stepL;
          px(ctx, 7, ly + stepL, 7, 3, shellD);
          px(ctx, 5, ly + 2 + stepL, 3, 4, shellDeep);
          px(ctx, 34, ly + stepR, 7, 3, shellD);
          px(ctx, 40, ly + 2 + stepR, 3, 4, shellDeep);
        }

        // Thân giáp phân đốt cứng cáp
        px(ctx, 14, 19 + bobY, 20, 16, shell);
        px(ctx, 16, 18 + bobY, 16, 3, shellL);
        px(ctx, 15, 23 + bobY, 18, 2, shellDeep);
        px(ctx, 15, 28 + bobY, 18, 2, shellDeep);
        px(ctx, 16, 33 + bobY, 16, 3, shellD);

        // CẶP CÀNG KẸP KHỔNG LỒ (+15% điểm nhấn) vươn phía trước hai bên
        const clawY = 30 + bobY + atkPush;
        const pinch = (isBlink || isAtk) ? 1 : 0;
        // Càng trái
        px(ctx, 6, 26 + bobY, 9, 5, shellD);
        px(ctx, 4, clawY, 11, 10, shell);
        px(ctx, 6, clawY + 1, 7, 3, shellL);
        px(ctx, 9 - pinch, clawY + 7, 3, 4, shellDeep); // Khe kẹp càng
        px(ctx, 5, clawY + 8, 4, 3, venomD);
        // Càng phải
        px(ctx, 33, 26 + bobY, 9, 5, shellD);
        px(ctx, 33, clawY, 11, 10, shell);
        px(ctx, 35, clawY + 1, 7, 3, shellL);
        px(ctx, 36 + pinch, clawY + 7, 3, 4, shellDeep);
        px(ctx, 39, clawY + 8, 4, 3, venomD);

        // Cụm mắt bò cạp xanh dạ quang sắc nét phía trước mai
        px(ctx, 18, 29 + bobY, 3, 2, isBlink ? venomD : venom);
        px(ctx, 27, 29 + bobY, 3, 2, isBlink ? venomD : venom);
        px(ctx, 22, 31 + bobY, 4, 2, shellDeep); // Kìm miệng

        // ĐUÔI ĐỘC CONG VỒNG CAO TRÊN LƯNG (+15% điểm nhấn — chích mạnh xuống khi attack!)
        const tailDrop = isAtk ? 8 : (isBlink ? 1 : 0);
        px(ctx, 20, 10 + bobY + tailDrop * 0.4, 8, 10, shellD);
        px(ctx, 21, 9 + bobY + tailDrop * 0.4, 6, 8, shell);
        px(ctx, 21, 13 + bobY + tailDrop * 0.4, 6, 2, shellDeep);
        // Bầu nọc độc xanh dạ quang + kim chích đen
        px(ctx, 19, 6 + bobY + tailDrop, 10, 7, venom);
        px(ctx, 21, 7 + bobY + tailDrop, 6, 4, venomL);
        px(ctx, 22, 12 + bobY + tailDrop, 4, 4, stinger);
        if (isAtk) {
          // Tia độc văng khi chích
          px(ctx, 17, 15 + bobY + tailDrop, 2, 3, venomL);
          px(ctx, 29, 15 + bobY + tailDrop, 2, 3, venomL);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legShift = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;

        // 3 cặp chân nhện xòe hai bên
        for (let i = 0; i < 3; i++) {
          const ly = 21 + i * 4 + bobY;
          const stepL = (i % 2 === 0 ? legShift : -legShift);
          const stepR = -stepL;
          px(ctx, 7, ly + stepL, 7, 3, shellD);
          px(ctx, 5, ly + 2 + stepL, 3, 4, shellDeep);
          px(ctx, 34, ly + stepR, 7, 3, shellD);
          px(ctx, 40, ly + 2 + stepR, 3, 4, shellDeep);
        }

        // Cặp càng lớn nhô lên phía trước (trên màn hình)
        const clawUp = isAtk ? -3 : 0;
        px(ctx, 6, 11 + bobY + clawUp, 10, 10, shell);
        px(ctx, 8, 12 + bobY + clawUp, 6, 3, shellL);
        px(ctx, 32, 11 + bobY + clawUp, 10, 10, shell);
        px(ctx, 34, 12 + bobY + clawUp, 6, 3, shellL);

        // Mai giáp phân đốt sau
        px(ctx, 14, 17 + bobY, 20, 17, shell);
        px(ctx, 16, 16 + bobY, 16, 4, shellL);
        px(ctx, 15, 22 + bobY, 18, 2, shellDeep);
        px(ctx, 15, 27 + bobY, 18, 2, shellDeep);

        // Đuôi đốt vồng lên từ phần đuôi phía dưới
        const tailUp = isAtk ? -6 : (isBlink ? 1 : 0);
        px(ctx, 20, 28 + bobY + tailUp * 0.4, 8, 12, shellD);
        px(ctx, 21, 29 + bobY + tailUp * 0.4, 6, 10, shell);
        px(ctx, 21, 33 + bobY + tailUp * 0.4, 6, 2, shellDeep);
        // Bầu nọc độc phát sáng ở đỉnh đuôi
        px(ctx, 19, 17 + bobY + tailUp, 10, 7, venom);
        px(ctx, 21, 18 + bobY + tailUp, 6, 4, venomL);
        px(ctx, 22, 14 + bobY + tailUp, 4, 4, stinger);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const legShift = isWalkA ? 3 : isWalkB ? -3 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : 0;
      const atkX = isAtk ? 4 : 0;

      // Hàng chân bên xa (màu tối sâu)
      px(ctx, 14 - legShift, 32 + bobY, 4, 8, shellDeep);
      px(ctx, 21 + legShift, 32 + bobY, 4, 8, shellDeep);
      px(ctx, 28 - legShift, 32 + bobY, 4, 8, shellDeep);

      // Càng kẹp bên xa (vươn tới khi attack)
      px(ctx, 31 + atkX, 21 + bobY, 10, 7, shellDeep);

      // Thân mai giáp phân đốt đặc trưng
      px(ctx, 11, 22 + bobY, 21, 12, shell);
      px(ctx, 13, 20 + bobY, 17, 4, shellL);
      // 3 đường khớp đốt giáp rõ nét
      px(ctx, 15, 22 + bobY, 2, 10, shellDeep);
      px(ctx, 20, 22 + bobY, 2, 10, shellDeep);
      px(ctx, 25, 22 + bobY, 2, 10, shellDeep);
      px(ctx, 13, 31 + bobY, 17, 3, shellD);

      // 4 chân nhện bên gần bước luân phiên sắc nét
      px(ctx, 12 + legShift, 30 + bobY, 4, 10, shellD);
      px(ctx, 11 + legShift, 38 + bobY, 3, 3, shellDeep);
      px(ctx, 18 - legShift, 30 + bobY, 4, 10, shell);
      px(ctx, 17 - legShift, 38 + bobY, 3, 3, shellDeep);
      px(ctx, 24 + legShift, 30 + bobY, 4, 10, shell);
      px(ctx, 23 + legShift, 38 + bobY, 3, 3, shellDeep);
      px(ctx, 29 - legShift, 30 + bobY, 4, 10, shellD);
      px(ctx, 29 - legShift, 38 + bobY, 3, 3, shellDeep);

      // ĐUÔI ĐỘC CONG VỒNG HÌNH CHỮ C (+15% điểm nhấn — quất thẳng về trước khi attack!)
      const stX = isAtk ? 14 : (isBlink ? 1 : 0);
      const stY = isAtk ? 4 : (isBlink ? 1 : 0);
      // Gốc đuôi cong lên bên trái
      px(ctx, 5, 19 + bobY, 8, 7, shellD);
      px(ctx, 4, 12 + bobY, 6, 9, shell);
      px(ctx, 5, 13 + bobY, 4, 3, shellL);
      // Vòng cung trên lưng
      px(ctx, 7, 7 + bobY, 12 + stX * 0.5, 6, shell);
      px(ctx, 9, 7 + bobY, 8 + stX * 0.4, 2, shellL);
      px(ctx, 12, 7 + bobY, 2, 5, shellDeep);
      // Bầu nọc độc xanh dạ quang + kim chích cong sắc
      px(ctx, 17 + stX, 6 + bobY + stY, 9, 7, venom);
      px(ctx, 19 + stX, 7 + bobY + stY, 5, 4, venomL);
      px(ctx, 25 + stX, 9 + bobY + stY, 5, 3, stinger);
      px(ctx, 28 + stX, 11 + bobY + stY, 3, 3, stinger);
      if (isAtk) {
        // Giọt nọc độc xanh văng ra từ đầu kim chích
        px(ctx, 32 + stX, 13 + bobY + stY, 3, 3, venomL);
        px(ctx, 34 + stX, 16 + bobY + stY, 2, 2, venom);
      }

      // Mắt bò cạp xanh dạ quang ở đầu mai
      px(ctx, 29, 25 + bobY, 3, 2, isBlink ? venomD : venom);

      // CÀNG KẸP BÊN GẦN KHỔNG LỒ (+15% điểm nhấn)
      const clawX = 30 + atkX;
      const clawY = 23 + bobY;
      px(ctx, 28, 26 + bobY, 5, 5, shellD);
      px(ctx, clawX, clawY, 13, 10, shell);
      px(ctx, clawX + 2, clawY + 1, 9, 3, shellL);
      // Hàm kẹp trên & dưới (mở rộng khi attack, khép sắc khi idle)
      if (isAtk) {
        px(ctx, clawX + 9, clawY - 1, 6, 4, shell);
        px(ctx, clawX + 9, clawY + 8, 6, 4, shellD);
        px(ctx, clawX + 10, clawY + 3, 4, 4, venomD);
      } else {
        px(ctx, clawX + 10, clawY + 2, 4, 3, shell);
        px(ctx, clawX + 10, clawY + 6, 4, 3, shellD);
        px(ctx, clawX + 11, clawY + 5, 3, 1, shellDeep);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[EMPEROR_SCORP_MODEL.id] = EMPEROR_SCORP_MODEL;
})();