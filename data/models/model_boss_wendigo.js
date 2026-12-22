/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #47 (Đợt 9 — 5 Siêu Boss Huyền Thoại)
 * Siêu Boss: Cự Viên Wendigo Titan (id: 'boss_wendigo') — Hệ Cạn | Siêu Boss Băng Đỉnh (Nguyên tố Băng Ice)
 * Đặt file tại: data/models/model_boss_wendigo.js
 *
 * Đặc tả HD Pixel Art Siêu Boss (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 64x64 px (Siêu Boss Huyền Thoại) | 4 hướng x 6 frame cốt lõi -> 384x256px Sheet (~393KB RAM).
 * - Kích thước hiển thị lớn uy nghi: displayW/H = 116x116 px, touchRadius = 70 px.
 * - Silhouette đặc trưng: **Cặp gạc sừng Wendigo phân nhánh khổng lồ bọc pha lê băng phát sáng (#b8f7ff) (+15% điểm nhấn)**
 *   trên **hộp sọ trắng xương** có đôi hốc mắt băng rực cháy, **thân Cự Viên vai rộng đồ sộ lông xanh băng (#386f99)**
 *   mọc hàng **gai tinh thể băng 2 bờ vai**, **lõi băng giữa ngực** và **đôi tay cự viên dài khổng lồ bọc vuốt băng**.
 * - Tư thế attack: Vung cao đôi nắm đấm bọc băng khổng lồ đồng thời há hàm sọ gầm phóng hơi lạnh trắng-xanh ngay muzzleAnchor.
 * - Tư thế ko_down: Quỵ ngã đổ nghiêng thân cự viên, đôi mắt băng, lõi ngực & gai pha lê tắt mờ xám lạnh.
 * - Đầy đủ touchRadius (70px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng chuẩn xác để bắn kỹ năng Boss.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const BOSS_WENDIGO_MODEL = {
    id: 'boss_wendigo',
    name: 'Cự Viên Wendigo Titan',
    habitat: 'land',
    frameW: 64,
    frameH: 64,
    displayW: 116,
    displayH: 116,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Siêu Boss Cự Viên vai rộng khổng lồ, bán kính chạm lớn ~24%)
    touchRadius: 70,

    // Điểm neo chuẩn 4 hướng cho Boss (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -74 },
      up:    { x: 0,   y: -76 },
      left:  { x: -24, y: -72 },
      right: { x: 24,  y: -72 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -56 },
      up:    { x: 0,  y: -56 },
      left:  { x: 4,  y: -56 },
      right: { x: -4, y: -56 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -54 },
      up:    { x: 0,   y: -74 },
      left:  { x: -36, y: -58 },
      right: { x: 36,  y: -58 }
    },
    // Khai báo muzzleAnchor chính xác ngay hàm hộp sọ Wendigo để game.js bắn kỹ năng Boss (bão tuyết / giáo băng)!
    muzzleAnchor: {
      down:  { x: 0,   y: -49 },
      up:    { x: 0,   y: -79 },
      left:  { x: -42, y: -58 },
      right: { x: 42,  y: -58 }
    },

    /**
     * Vẽ 1 frame vào cell 64x64 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const fur = pal.base;          // Bộ lông cự viên xanh băng (#386f99)
      const furD = pal.dark;         // Bóng lông đậm
      const furDeep = pal.deep;      // Chi xa & hốc sọ tối sâu
      const furL = pal.light;        // Lông vai sáng ánh tuyết
      const skull = '#e8eef5';       // Hộp sọ Wendigo trắng xương
      const skullD = '#9eb2c7';      // Bóng hộp sọ & gạc xương
      const ice = pal.accent;        // Pha lê băng giá phát sáng (#b8f7ff)
      const iceD = pal.accentDark;   // Băng sâu xanh lam
      const core = '#ffffff';        // Lõi sương giá trắng chói

      const isBreathe = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI BẠI TRẬN / GỤC NGÃ (KO_DOWN) =========
      // Quỵ ngã đổ nghiêng thân Cự Viên khổng lồ, mắt sọ băng, lõi ngực & gai pha lê tắt mờ
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(64, 0);
          ctx.scale(-1, 1);
        }
        // Chân & thân cự viên đổ dài bên trái
        px(ctx, 5, 38, 12, 13, furDeep);
        px(ctx, 13, 29, 28, 21, fur);
        px(ctx, 15, 29, 24, 4, furL);
        px(ctx, 14, 45, 26, 6, furD);
        // Gai băng vai & lõi ngực tắt mờ
        px(ctx, 21, 24, 5, 6, '#506c82');
        px(ctx, 28, 23, 6, 7, '#5c7a91');
        px(ctx, 24, 38, 7, 5, '#466175');

        // Cánh tay cự viên khổng lồ duỗi bất động phía trước
        px(ctx, 24, 47, 18, 9, furD);
        px(ctx, 38, 49, 8, 7, '#6b8599');

        // Hộp sọ Wendigo & cặp gạc phân nhánh gục xuống bên phải
        px(ctx, 39, 31, 15, 14, skull);
        px(ctx, 41, 32, 11, 4, skullD);
        px(ctx, 46, 36, 4, 3, '#1a232e'); // Hốc mắt tắt tối
        // Gạc sừng nghiêng
        px(ctx, 42, 23, 4, 9, skullD);
        px(ctx, 47, 21, 4, 11, skullD);
        px(ctx, 51, 25, 5, 3, '#5c7a91');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const bobY = isBreathe ? 1 : (isWalkA || isWalkB ? -1 : 0);
        const legL = isWalkA ? -3 : (isWalkB ? 3 : 0);
        const legR = isWalkA ? 3 : (isWalkB ? -3 : 0);
        const armLift = isAtk ? -11 : 0;
        const glow = isAtk || isBreathe ? core : ice;

        // CẶP GẠC SỪNG WENDIGO PHÂN NHÁNH KHỔNG LỒ BỌC PHA LÊ BĂNG (+15% ĐIỂM NHẤN!)
        // Gạc trái
        px(ctx, 16, 4 + bobY, 4, 12, skullD);
        px(ctx, 12, 2 + bobY, 4, 7, ice);
        px(ctx, 19, 8 + bobY, 6, 4, skull);
        px(ctx, 13, 3 + bobY, 2, 4, glow);
        // Gạc phải
        px(ctx, 44, 4 + bobY, 4, 12, skullD);
        px(ctx, 48, 2 + bobY, 4, 7, ice);
        px(ctx, 39, 8 + bobY, 6, 4, skull);
        px(ctx, 49, 3 + bobY, 2, 4, glow);

        // HÀNG GAI PHA LÊ BĂNG DỰNG LỞM CHỞM TRÊN 2 BỜ VAI RỘNG
        px(ctx, 11, 13 + bobY, 5, 10, iceD);
        px(ctx, 12, 11 + bobY, 3, 9, ice);
        px(ctx, 16, 15 + bobY, 4, 7, ice);
        px(ctx, 48, 13 + bobY, 5, 10, iceD);
        px(ctx, 49, 11 + bobY, 3, 9, ice);
        px(ctx, 44, 15 + bobY, 4, 7, ice);

        // THÂN CỰ VIÊN VAI RỘNG ĐỒ SỘ & LÕI TINH THỂ BĂNG GIỮA NGỰC
        px(ctx, 14, 19 + bobY, 36, 23, fur);
        px(ctx, 17, 19 + bobY, 30, 5, furL);
        px(ctx, 16, 37 + bobY, 32, 6, furD);
        // Lõi tinh thể băng giá giữa lồng ngực
        px(ctx, 27, 29 + bobY, 10, 9, iceD);
        px(ctx, 29, 30 + bobY, 6, 7, ice);
        px(ctx, 31, 32 + bobY, 2, 3, glow);

        // 2 CHÂN CỘT CỰ VIÊN VỮNG CHÃI
        px(ctx, 18, 42 + bobY + legL, 11, 16, fur);
        px(ctx, 19, 43 + bobY + legL, 8, 4, furL);
        px(ctx, 17, 55 + bobY + legL, 12, 4, furDeep);
        px(ctx, 18, 57 + bobY + legL, 3, 2, ice);
        px(ctx, 24, 57 + bobY + legL, 3, 2, ice);

        px(ctx, 35, 42 + bobY + legR, 11, 16, fur);
        px(ctx, 37, 43 + bobY + legR, 8, 4, furL);
        px(ctx, 35, 55 + bobY + legR, 12, 4, furDeep);
        px(ctx, 37, 57 + bobY + legR, 3, 2, ice);
        px(ctx, 43, 57 + bobY + legR, 3, 2, ice);

        // ĐÔI TAY CỰ VIÊN DÀI KHỔNG LỒ BỌC NẮM ĐẤM BĂNG & 3 VUỐT BĂNG (vung cao khi attack!)
        // Tay trái
        px(ctx, 6,  23 + bobY + Math.round(legR * 0.5) + armLift, 11, 21, fur);
        px(ctx, 7,  24 + bobY + Math.round(legR * 0.5) + armLift, 8, 5, furL);
        px(ctx, 4,  41 + bobY + Math.round(legR * 0.5) + armLift, 13, 12, iceD);
        px(ctx, 5,  42 + bobY + Math.round(legR * 0.5) + armLift, 11, 9, ice);
        px(ctx, 5,  51 + bobY + Math.round(legR * 0.5) + armLift, 3, 5, core);
        px(ctx, 9,  52 + bobY + Math.round(legR * 0.5) + armLift, 3, 5, core);
        px(ctx, 13, 51 + bobY + Math.round(legR * 0.5) + armLift, 3, 4, ice);
        // Tay phải
        px(ctx, 47, 23 + bobY + Math.round(legL * 0.5) + armLift, 11, 21, fur);
        px(ctx, 49, 24 + bobY + Math.round(legL * 0.5) + armLift, 8, 5, furL);
        px(ctx, 47, 41 + bobY + Math.round(legL * 0.5) + armLift, 13, 12, iceD);
        px(ctx, 48, 42 + bobY + Math.round(legL * 0.5) + armLift, 11, 9, ice);
        px(ctx, 48, 51 + bobY + Math.round(legL * 0.5) + armLift, 3, 4, ice);
        px(ctx, 52, 52 + bobY + Math.round(legL * 0.5) + armLift, 3, 5, core);
        px(ctx, 56, 51 + bobY + Math.round(legL * 0.5) + armLift, 3, 5, core);

        // HỘP SỌ WENDIGO TRẮNG XƯƠNG & ĐÔI HỐC MẮT BĂNG RỰC CHÁY
        const hy = 11 + bobY + (isAtk ? -1 : 0);
        px(ctx, 22, hy, 20, 15, skull);
        px(ctx, 24, hy, 16, 4, core);
        px(ctx, 23, hy + 12, 18, 4, skullD);
        // Đôi hốc mắt sâu & ánh lửa băng
        px(ctx, 24, hy + 5, 6, 4, furDeep);
        px(ctx, 25, hy + 6, 4, 2, ice); px(ctx, 26, hy + 6, 2, 1, core);
        px(ctx, 34, hy + 5, 6, 4, furDeep);
        px(ctx, 35, hy + 6, 4, 2, ice); px(ctx, 36, hy + 6, 2, 1, core);

        // Hàm sọ gầm mở rộng phun sương giá ngay muzzleAnchor!
        const jawOpen = isAtk ? 6 : (isBreathe ? 2 : 1);
        px(ctx, 25, hy + 14, 14, 3 + jawOpen, furDeep);
        if (isAtk) {
          px(ctx, 27, hy + 15, 10, 5, ice);
          px(ctx, 29, hy + 16, 6, 4, core);
        }
        px(ctx, 26, hy + 14, 2, 3, core);
        px(ctx, 31, hy + 14, 2, 3, core);
        px(ctx, 36, hy + 14, 2, 3, core);
        px(ctx, 26, hy + 16 + jawOpen, 12, 3, skullD);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const bobY = isBreathe ? 1 : (isWalkA || isWalkB ? -1 : 0);
        const legL = isWalkA ? -3 : (isWalkB ? 3 : 0);
        const legR = isWalkA ? 3 : (isWalkB ? -3 : 0);
        const armLift = isAtk ? -9 : 0;

        // Cặp gạc sừng Wendigo vươn cao đối xứng
        px(ctx, 15, 4 + bobY, 4, 12, skullD);
        px(ctx, 11, 2 + bobY, 4, 7, ice);
        px(ctx, 18, 9 + bobY, 6, 4, skull);
        px(ctx, 45, 4 + bobY, 4, 12, skullD);
        px(ctx, 49, 2 + bobY, 4, 7, ice);
        px(ctx, 40, 9 + bobY, 6, 4, skull);

        // Đỉnh hộp sọ & chớp hơi lạnh phía trước khi attack
        px(ctx, 23, 10 + bobY, 18, 12, skullD);
        px(ctx, 25, 10 + bobY, 14, 4, skull);
        if (isAtk) {
          px(ctx, 27, 4 + bobY, 10, 5, ice);
          px(ctx, 29, 4 + bobY, 6, 3, core);
        }

        // Thân lưng Cự Viên rộng lớn & sống lưng mọc đầy gai pha lê băng!
        px(ctx, 14, 19 + bobY, 36, 24, fur);
        px(ctx, 17, 19 + bobY, 30, 5, furL);
        px(ctx, 16, 38 + bobY, 32, 5, furD);
        // Hàng gai băng dựng dọc sống lưng & 2 bờ vai
        px(ctx, 11, 14 + bobY, 5, 9, ice);
        px(ctx, 48, 14 + bobY, 5, 9, ice);
        px(ctx, 29, 17 + bobY, 6, 8, ice);  px(ctx, 31, 18 + bobY, 2, 5, core);
        px(ctx, 28, 26 + bobY, 8, 9, iceD); px(ctx, 30, 27 + bobY, 4, 6, ice);
        px(ctx, 29, 36 + bobY, 6, 6, ice);

        // Đôi tay cự viên dài 2 bên bọc băng
        px(ctx, 5,  22 + bobY + Math.round(legR * 0.5) + armLift, 11, 24, fur);
        px(ctx, 4,  43 + bobY + Math.round(legR * 0.5) + armLift, 12, 10, ice);
        px(ctx, 48, 22 + bobY + Math.round(legL * 0.5) + armLift, 11, 24, fur);
        px(ctx, 48, 43 + bobY + Math.round(legL * 0.5) + armLift, 12, 10, ice);

        // 2 chân cột sau
        px(ctx, 18, 41 + bobY + legL, 11, 16, fur);
        px(ctx, 17, 55 + bobY + legL, 12, 4, furDeep);
        px(ctx, 35, 41 + bobY + legR, 11, 16, fur);
        px(ctx, 35, 55 + bobY + legR, 12, 4, furDeep);
        return;
      }

      // ========= 4. HƯỚNG NGANG (LEFT & RIGHT — LẬT GƯƠNG ĐỐI XỨNG) =========
      if (dir === 'right') {
        ctx.translate(64, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isBreathe ? 1 : (isWalkA || isWalkB ? -1 : 0);
      const atkX = isAtk ? -2 : 0;
      const strideA = isWalkA ? -4 : (isWalkB ? 4 : (isAtk ? -2 : 0));
      const strideB = isWalkA ? 4 : (isWalkB ? -4 : (isAtk ? 2 : 0));
      const armLift = isAtk ? -12 : 0;
      const glow = isAtk || isBreathe ? core : ice;

      // Chân xa & Tay xa (tối hơn tạo chiều sâu 2.5D)
      px(ctx, 36 + strideB, 41 + bobY, 10, 17, furDeep);
      px(ctx, 34 + strideB, 56 + bobY, 12, 4, '#182b3b');
      px(ctx, 16 + atkX + strideA, 32 + bobY + Math.round(armLift * 0.7), 10, 21, furDeep);
      px(ctx, 14 + atkX + strideA, 50 + bobY + Math.round(armLift * 0.7), 11, 8, iceD);

      // HÀNG GAI PHA LÊ BĂNG MỌC DỌC BỜ VAI & SỐNG LƯNG PHÍA PHẢI (+15% ĐIỂM NHẤN!)
      px(ctx, 29, 11 + bobY, 6, 11, iceD); px(ctx, 30, 10 + bobY, 4, 9, ice); px(ctx, 31, 11 + bobY, 2, 5, glow);
      px(ctx, 36, 13 + bobY, 6, 10, iceD); px(ctx, 37, 12 + bobY, 4, 8, ice);
      px(ctx, 43, 18 + bobY, 6, 9, ice);
      px(ctx, 48, 25 + bobY, 5, 7, iceD);

      // THÂN CỰ VIÊN GÙ VAI ĐỒ SỘ (dáng Titan khom mạnh mẽ)
      px(ctx, 20, 19 + bobY, 28, 23, fur);
      px(ctx, 22, 18 + bobY, 22, 5, furL);
      px(ctx, 22, 37 + bobY, 25, 6, furD);
      // Lõi tinh thể băng phát sáng bên ngực trái
      px(ctx, 21, 29 + bobY, 7, 8, iceD);
      px(ctx, 22, 30 + bobY, 5, 6, ice);
      px(ctx, 23, 31 + bobY, 2, 3, glow);

      // Chân sau gần vững chãi
      px(ctx, 38 + strideA, 39 + bobY, 12, 19, fur);
      px(ctx, 39 + strideA, 40 + bobY, 9, 4, furL);
      px(ctx, 36 + strideA, 56 + bobY, 14, 4, furDeep);
      px(ctx, 35 + strideA, 57 + bobY, 3, 3, ice);

      // Cặp Gạc Sừng Wendigo phân nhánh khổng lồ vươn cao trên đầu
      px(ctx, 21 + atkX, 4 + bobY, 4, 13, skullD);
      px(ctx, 18 + atkX, 2 + bobY, 4, 7, ice);
      px(ctx, 25 + atkX, 6 + bobY, 4, 10, skull);
      px(ctx, 28 + atkX, 3 + bobY, 4, 7, ice);
      px(ctx, 29 + atkX, 4 + bobY, 2, 4, glow);

      // HỘP SỌ WENDIGO TRẮNG XƯƠNG HƯỚNG TRÁI (giữ x >= 2 khi atkX = -2)
      const jawDrop = isAtk ? 5 : (isBreathe ? 2 : 0);
      px(ctx, 9 + atkX, 15 + bobY, 17, 13, skull);
      px(ctx, 11 + atkX, 15 + bobY, 13, 3, core);
      // Hốc mắt băng rực sáng
      px(ctx, 13 + atkX, 19 + bobY, 6, 4, furDeep);
      px(ctx, 14 + atkX, 20 + bobY, 4, 2, ice);
      px(ctx, 15 + atkX, 20 + bobY, 2, 1, core);

      // Hàm sọ há rộng & luồng sương giá ngay muzzleAnchor khi attack!
      px(ctx, 8 + atkX, 26 + bobY, 13, 3 + jawDrop, furDeep);
      if (isAtk) {
        px(ctx, 10 + atkX, 27 + bobY, 8, 4, ice);
        px(ctx, 3, 25 + bobY, 6, 5, ice);
        px(ctx, 2, 26 + bobY, 5, 3, core);
      }
      px(ctx, 9 + atkX, 26 + bobY, 2, 3, core);
      px(ctx, 13 + atkX, 26 + bobY, 2, 3, core);
      px(ctx, 10 + atkX, 28 + bobY + jawDrop, 12, 4, skullD);

      // CÁNH TAY CỰ VIÊN GẦN DÀI KHỔNG LỒ BỌC NẮM ĐẤM BĂNG & 3 VUỐT BĂNG (vung cao khi attack!)
      const ax = 21 + atkX + strideB;
      const ay = 26 + bobY + armLift;
      px(ctx, ax, ay, 12, 20, fur);
      px(ctx, ax + 1, ay + 1, 9, 5, furL);
      // Nắm đấm bọc pha lê băng khổng lồ
      px(ctx, ax - 3, ay + 18, 15, 12, iceD);
      px(ctx, ax - 2, ay + 19, 13, 9, ice);
      px(ctx, ax - 4, ay + 26, 4, 5, core);
      px(ctx, ax + 1, ay + 28, 4, 5, core);
      px(ctx, ax + 6, ay + 27, 4, 4, ice);
    }
  };

  window.CUSTOM_CREATURE_MODELS['boss_wendigo'] = BOSS_WENDIGO_MODEL;
})();