/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #25 (Đợt 5 — Đầm Lầy & Thủy Sinh Cận Bờ)
 * Loài: Hải Ly Khổng Lồ (id: 'giant_beaver') — Hệ Nước/Bờ Sông | Tier 1 (Cưỡi Lưỡng Cư, Vua Farm Gỗ Cổ Đại)
 * Đặt file tại: data/models/model_giant_beaver.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 44x44 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 264x176px Sheet (~185KB RAM).
 * - Silhouette đặc trưng: **Đuôi mái chèo dẹt to bản có vân vảy lưới (+15% điểm nhấn)** màu da xám đậm,
 *   **cặp răng cửa đốn gỗ khổng lồ màu cam ngà** lấp ló dưới mõm tròn phúng phính, thân lông nâu hạt dẻ
 *   chống thấm nước (#8f613b) có má & bụng kem sáng (#e0c29b), tai tròn nhỏ và chân sau có màng bơi.
 * - Chi tiết giới tính: Con Đực (♂) đuôi mái chèo bản rộng hơn + cặp răng cửa đốn gỗ dài khỏe;
 *   Con Cái (♀) đuôi chèo gọn thanh và má kem sáng đầy đặn.
 * - Tư thế attack: Chồm người cạp mạnh cặp răng cửa đốn gỗ kèm vệt sáng sắc bén đồng thời đập đuôi mái chèo.
 * - Đầy đủ touchRadius (39px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const GIANT_BEAVER_MODEL = {
    id: 'giant_beaver',
    name: 'Hải Ly Khổng Lồ',
    habitat: 'water',
    frameW: 44,
    frameH: 44,
    displayW: 62,
    displayH: 62,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 1 thân tròn đầy, bán kính chạm rộng ~25%)
    touchRadius: 39,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -29 },
      up:    { x: 0,   y: -29 },
      left:  { x: -16, y: -27 },
      right: { x: 16,  y: -27 }
    },
    // Điểm yên cưỡi êm ái trên lưng lông dày chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -24 },
      up:    { x: 0,  y: -24 },
      left:  { x: 2,  y: -24 },
      right: { x: -2, y: -24 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -26 },
      left:  { x: -21, y: -20 },
      right: { x: 21,  y: -20 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -28 },
      left:  { x: -23, y: -20 },
      right: { x: 23,  y: -20 }
    },

    /**
     * Vẽ 1 frame vào cell 44x44 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const fur = pal.base;           // Lông nâu hạt dẻ chống nước (#8f613b hoặc màu đột biến/nguyên tố)
      const furD = pal.dark;          // Bóng lông đậm
      const furDeep = pal.deep;       // Chân xa & bóng sâu
      const furL = pal.light;         // Highlight sống lưng mượt
      const cream = pal.accent;       // Má phúng phính & bụng sáng (#e0c29b)
      const tail = '#403838';         // Đuôi mái chèo da xám đen
      const tailGrid = '#5c5252';     // Vân vảy ô lưới đặc trưng trên đuôi
      const tooth = '#ffb85c';        // Răng cửa đốn gỗ sắc cam ngà đặc trưng hải ly
      const toothL = '#fff7e6';       // Đầu răng cửa sáng bóng
      const nose = '#261e1d';         // Mũi tròn tối
      const paw = '#342926';          // Bàn chân màng tối
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ nằm nghiêng hẳn sang bên, đuôi mái chèo dẹt trải ngang, lộ cặp răng cửa & mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(44, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi mái chèo dẹt nằm bệt bên trái
        px(ctx, 1, 27, 11, 6, tail);
        px(ctx, 3, 28, 2, 2, tailGrid);
        px(ctx, 7, 29, 2, 2, tailGrid);

        // Chân màng duỗi ngang
        px(ctx, 11, 33, 8, 4, furD);
        px(ctx, 17, 34, 4, 3, paw);
        px(ctx, 22, 33, 7, 4, furD);
        px(ctx, 27, 34, 4, 3, paw);

        // Thân tròn mũm mĩm nằm nghiêng
        px(ctx, 10, 21, 19, 14, fur);
        px(ctx, 13, 20, 13, 3, furL);
        px(ctx, 13, 31, 13, 4, cream);

        // Đầu tròn gục sang phải + tai nhỏ + răng cửa ló rõ
        px(ctx, 27, 22, 11, 11, fur);
        px(ctx, 27, 20, 3, 3, furD); // Tai tròn nhỏ
        px(ctx, 31, 28, 7, 4, cream); // Má phúng phính
        px(ctx, 36, 25, 3, 2, nose);
        // Cặp răng cửa đặc trưng
        px(ctx, 35, 31, 3, 4, tooth);
        px(ctx, 36, 32, 2, 2, toothL);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 31, 25, 2, 1, '#12141c');
        px(ctx, 33, 26, 1, 1, '#12141c');
        px(ctx, 31, 27, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const biteY = isAtk ? 3 : 0;

        // Chân sau có màng lấp ló 2 bên
        px(ctx, 10, 28 + bobY + legR * 0.5, 6, 9, furDeep);
        px(ctx, 28, 28 + bobY + legL * 0.5, 6, 9, furDeep);

        // Thân tròn mũm mĩm lông dày + bụng kem sáng
        px(ctx, 11, 16 + bobY, 22, 17, fur);
        px(ctx, 14, 15 + bobY, 16, 4, furL);
        px(ctx, 15, 24 + bobY, 14, 9, cream);

        // Hai chân trước nhỏ khỏe
        px(ctx, 12, 29 + bobY + legL, 5, 7, furD);
        px(ctx, 11, 35 + bobY + legL, 6, 3, paw);
        px(ctx, 27, 29 + bobY + legR, 5, 7, furD);
        px(ctx, 27, 35 + bobY + legR, 6, 3, paw);

        // Đầu tròn mập & cặp tai tròn nhỏ 2 bên
        px(ctx, 13, 12 + bobY + biteY, 18, 14, fur);
        px(ctx, 15, 11 + bobY + biteY, 14, 3, furL);
        px(ctx, 12, 10 + bobY + biteY, 4, 4, furD);
        px(ctx, 28, 10 + bobY + biteY, 4, 4, furD);

        // Má phúng phính màu kem & mũi tròn đen
        px(ctx, 15, 20 + bobY + biteY, 14, 5, cream);
        px(ctx, 20, 19 + bobY + biteY, 4, 3, nose);

        // Mắt tròn tinh anh
        if (isBlink) {
          px(ctx, 15, 17 + bobY + biteY, 3, 1, pal.eye);
          px(ctx, 26, 17 + bobY + biteY, 3, 1, pal.eye);
        } else {
          px(ctx, 15, 16 + bobY + biteY, 3, 3, pal.eyeWhite);
          px(ctx, 16, 17 + bobY + biteY, 2, 2, pal.eye);
          px(ctx, 26, 16 + bobY + biteY, 3, 3, pal.eyeWhite);
          px(ctx, 26, 17 + bobY + biteY, 2, 2, pal.eye);
        }

        // CẶP RĂNG CỬA ĐỐN GỖ KHỔNG LỒ (+15% điểm nhấn nhận diện ngay!)
        const tLen = isAtk ? 6 : (isMale ? 5 : 4);
        px(ctx, 19, 24 + bobY + biteY, 3, tLen, tooth);
        px(ctx, 22, 24 + bobY + biteY, 3, tLen, tooth);
        px(ctx, 20, 24 + bobY + biteY, 1, tLen - 1, toothL);
        px(ctx, 23, 24 + bobY + biteY, 1, tLen - 1, toothL);
        if (isAtk) {
          // Vệt sáng cạp gỗ sắc bén!
          px(ctx, 18, 24 + tLen + bobY + biteY, 8, 2, toothL);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailSlap = isAtk ? 2 : (isWalkA ? -1 : isWalkB ? 1 : 0);

        // Hai tai tròn nhỏ & đầu phía trên
        px(ctx, 13, 9 + bobY, 4, 4, furD);
        px(ctx, 27, 9 + bobY, 4, 4, furD);
        px(ctx, 14, 10 + bobY, 16, 10, fur);
        px(ctx, 16, 9 + bobY, 12, 3, furL);

        // Hai chân sau có màng 2 bên
        px(ctx, 10, 25 + bobY + legL, 6, 9, furD);
        px(ctx, 9, 33 + bobY + legL, 7, 3, paw);
        px(ctx, 28, 25 + bobY + legR, 6, 9, furD);
        px(ctx, 28, 33 + bobY + legR, 7, 3, paw);

        // Thân tròn lông dày
        px(ctx, 11, 16 + bobY, 22, 16, fur);
        px(ctx, 14, 15 + bobY, 16, 4, furL);
        px(ctx, 13, 22 + bobY, 18, 2, furD);

        // ĐUÔI MÁI CHÈO DẸT TO BẢN CÓ VÂN VẢY LƯỚI (+15% ĐIỂM NHẤN!)
        const tw = isMale ? 12 : 10;
        const tx = Math.round((44 - tw) / 2) + tailSlap;
        px(ctx, tx, 29 + bobY, tw, 12, tail);
        px(ctx, tx + 2, 31 + bobY, 2, 2, tailGrid);
        px(ctx, tx + tw - 4, 31 + bobY, 2, 2, tailGrid);
        px(ctx, tx + Math.floor(tw / 2) - 1, 34 + bobY, 2, 2, tailGrid);
        px(ctx, tx + 2, 37 + bobY, 2, 2, tailGrid);
        px(ctx, tx + tw - 4, 37 + bobY, 2, 2, tailGrid);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(44, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 3 : isWalkB ? -3 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 3 : 0;
      const tailSlapY = isAtk ? 3 : (isWalkA ? -1 : isWalkB ? 1 : 0);

      // Hai chân bên xa (màu tối sâu)
      px(ctx, 16 - stride * 0.5, 29 + bobY, 5, 7, furDeep);
      px(ctx, 25 + stride * 0.5, 29 + bobY, 5, 7, furDeep);

      // ĐUÔI MÁI CHÈO DẸT TO BẢN CÓ VÂN VẢY LƯỚI BÊN TRÁI (+15% ĐIỂM NHẤN!)
      const tailLen = isMale ? 13 : 11;
      px(ctx, 13 - tailLen, 26 + bobY + tailSlapY, tailLen + 2, 7, tail);
      px(ctx, 15 - tailLen, 27 + bobY + tailSlapY, 2, 2, tailGrid);
      px(ctx, 19 - tailLen, 29 + bobY + tailSlapY, 2, 2, tailGrid);
      px(ctx, 23 - tailLen, 27 + bobY + tailSlapY, 2, 2, tailGrid);

      // Thân tròn đầy lông nâu mượt chống nước + bụng kem sáng
      px(ctx, 11, 17 + bobY, 20, 15, fur);
      px(ctx, 14, 15 + bobY, 14, 4, furL);
      px(ctx, 14, 29 + bobY, 14, 4, cream);

      // Chân sau có màng bơi & chân trước bên gần
      px(ctx, 13 + stride * 0.6, 27 + bobY, 7, 9, fur);
      px(ctx, 12 + stride * 0.6, 34 + bobY, 9, 3, paw); // Bàn chân màng rộng

      px(ctx, 24 - stride * 0.6, 28 + bobY, 5, 8, fur);
      px(ctx, 24 - stride * 0.6, 34 + bobY, 6, 3, paw);

      // Đầu tròn đáng yêu nhưng mạnh mẽ + tai tròn nhỏ
      px(ctx, 26 + atkX, 16 + bobY, 12, 12, fur);
      px(ctx, 28 + atkX, 15 + bobY, 8, 3, furL);
      px(ctx, 26 + atkX, 14 + bobY, 4, 4, furD); // Tai tròn nhỏ
      // Má kem phúng phính & mũi đen
      px(ctx, 31 + atkX, 23 + bobY, 7, 4, cream);
      px(ctx, 36 + atkX, 20 + bobY, 3, 3, nose);

      // Mắt
      if (isBlink) {
        px(ctx, 31 + atkX, 20 + bobY, 3, 1, pal.eye);
      } else {
        px(ctx, 31 + atkX, 19 + bobY, 3, 3, pal.eyeWhite);
        px(ctx, 32 + atkX, 20 + bobY, 2, 2, pal.eye);
      }

      // Cặp răng cửa đốn gỗ cam ngà (+15% điểm nhấn — chĩa xuống rõ nét khi cạp attack!)
      const tLen = isAtk ? 6 : (isMale ? 5 : 4);
      px(ctx, 34 + atkX, 25 + bobY, 3, tLen, tooth);
      px(ctx, 35 + atkX, 25 + bobY, 2, tLen - 1, toothL);
      if (isAtk) {
        // Vệt sáng cạp gỗ sắc bén!
        px(ctx, 37 + atkX, 26 + bobY, 3, 4, toothL);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[GIANT_BEAVER_MODEL.id] = GIANT_BEAVER_MODEL;
})();