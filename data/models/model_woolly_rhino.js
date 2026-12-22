/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #16 (Đợt 3)
 * Loài: Tê Giác Lông Mượt (id: 'woolly_rhino') — Hệ Cạn | Tier 2 (Cưỡi Tank Tuyết, Cleave Húc Sừng Đẩy Lùi)
 * Đặt file tại: data/models/model_woolly_rhino.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: **Sừng mũi chính cong vút ngoại cỡ (+15% vũ khí)** màu ngà kem (#fff0d1) kèm sừng phụ,
 *   **bướu vai cơ bắp cao phủ lớp lông xù dày tầng** màu nâu xám ấm (#9c8b7a) có tua lông rủ dọc hông bụng,
 *   4 chân trụ ngắn chắc nịch và đuôi chùm lông, viền đen 1px sắc nét dễ nhận diện trên màn hình 6 inch.
 * - Chi tiết giới tính: Con Đực (♂) sừng chính dài cong sắc vượt trội + bờm vai dựng dày;
 *   Con Cái (♀) sừng thon gọn hơn và bướu vai mượt tròn.
 * - Tư thế attack: Chúi thấp đầu sát đất, hất mạnh cặp sừng ngà lao húc Cleave kèm vệt sáng đầu sừng.
 * - Đầy đủ touchRadius (44px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const WOOLLY_RHINO_MODEL = {
    id: 'woolly_rhino',
    name: 'Tê Giác Lông Mượt',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 70,
    displayH: 70,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 thân nặng dày lông, bán kính chạm rộng ~25%)
    touchRadius: 44,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -31 },
      up:    { x: 0,   y: -33 },
      left:  { x: -20, y: -27 },
      right: { x: 20,  y: -27 }
    },
    // Điểm yên cưỡi ngay sau bướu vai lông xù chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -26 },
      up:    { x: 0,  y: -26 },
      left:  { x: 3,  y: -26 },
      right: { x: -3, y: -26 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -27 },
      left:  { x: -25, y: -18 },
      right: { x: 25,  y: -18 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -28 },
      left:  { x: -27, y: -18 },
      right: { x: 27,  y: -18 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const fur = pal.base;           // Lông nâu xám ấm (#9c8b7a hoặc màu đột biến/nguyên tố)
      const furD = pal.dark;          // Bóng tầng lông đậm
      const furDeep = pal.deep;       // Chân xa & khe lông tối sâu
      const furL = pal.light;         // Highlight bờm vai & chỏm lông phủ sương
      const belly = pal.belly;        // Lớp lông bụng sáng mịn
      const horn = pal.accent;        // Sừng ngà kem (#fff0d1)
      const hornD = pal.accentDark;   // Gốc sừng đậm chắc
      const hornL = '#ffffff';        // Mũi sừng bóng sắc
      const hoof = '#342923';         // Móng trụ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ nghiêng hẳn sang bên, lớp lông xù sụp xuống, sừng ngà chĩa ngang, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi chùm lông nằm bệt bên trái
        px(ctx, 3, 29, 7, 4, furD);
        px(ctx, 2, 30, 3, 3, furDeep);

        // 4 chân trụ ngắn duỗi ngang sát đất
        px(ctx, 10, 35, 8, 5, furD);
        px(ctx, 16, 37, 4, 3, hoof);
        px(ctx, 22, 35, 8, 5, furD);
        px(ctx, 28, 37, 4, 3, hoof);

        // Thân phủ lông xù dày nằm nghiêng
        px(ctx, 8, 21, 24, 15, fur);
        px(ctx, 12, 19, 17, 4, furL); // Bướu vai cao
        // Các lọn tua lông rủ ngang
        px(ctx, 10, 33, 5, 3, furD);
        px(ctx, 17, 33, 5, 3, furD);
        px(ctx, 24, 33, 5, 3, furD);
        px(ctx, 13, 24, 3, 6, furD);
        px(ctx, 21, 23, 3, 7, furD);

        // Đầu to phủ lông gục xuống đất bên phải
        px(ctx, 29, 23, 12, 11, fur);
        px(ctx, 31, 22, 8, 3, furL);
        px(ctx, 29, 21, 3, 3, furD); // Tai nhỏ phủ lông

        // Sừng chính lớn & sừng phụ chĩa ngang
        const koHornLen = isMale ? 9 : 7;
        px(ctx, 38, 22, koHornLen, 4, horn);
        px(ctx, 40, 22, koHornLen - 2, 2, hornL);
        px(ctx, 35, 21, 4, 3, hornD);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 32, 27, 2, 1, '#12141c');
        px(ctx, 34, 28, 1, 1, '#12141c');
        px(ctx, 32, 29, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const ramDrop = isAtk ? 4 : 0; // Cúi đầu hạ sừng húc trực diện!

        // Hai chân sau tối phía sau
        px(ctx, 11, 29 + bobY + legR * 0.5, 6, 11, furDeep);
        px(ctx, 31, 29 + bobY + legL * 0.5, 6, 11, furDeep);

        // Bướu vai lông xù cao sừng sững phía sau đầu
        const humpTop = isMale ? 10 : 12;
        px(ctx, 12, humpTop + bobY, 24, 12, fur);
        px(ctx, 15, humpTop - 1 + bobY, 18, 4, furL);

        // Thân rộng dày lông + diềm tua lông rủ ngang bụng
        px(ctx, 10, 18 + bobY, 28, 15, fur);
        px(ctx, 12, 29 + bobY, 5, 5, furD);
        px(ctx, 19, 30 + bobY, 10, 4, belly);
        px(ctx, 31, 29 + bobY, 5, 5, furD);

        // Hai chân trước trụ cột phủ lông dày
        px(ctx, 11, 28 + bobY + legL, 7, 12, fur);
        px(ctx, 11, 39 + bobY + legL, 7, 3, hoof);
        px(ctx, 30, 28 + bobY + legR, 7, 12, fur);
        px(ctx, 30, 39 + bobY + legR, 7, 3, hoof);

        // Đầu to phủ lông dày & 2 tai nhỏ dựng 2 bên
        px(ctx, 15, 16 + bobY + ramDrop, 18, 14, fur);
        px(ctx, 17, 15 + bobY + ramDrop, 14, 3, furL);
        px(ctx, 13, 14 + bobY + ramDrop, 4, 4, furD); // Tai trái
        px(ctx, 31, 14 + bobY + ramDrop, 4, 4, furD); // Tai phải
        // Râu & bờm cằm dày
        px(ctx, 17, 28 + bobY + ramDrop, 14, 3, furD);
        px(ctx, 19, 26 + bobY + ramDrop, 10, 3, belly);

        // Mắt sắc lạnh (nheo lại khi lao húc)
        if (isBlink || isAtk) {
          px(ctx, 16, 21 + bobY + ramDrop, 3, 1, pal.eye);
          px(ctx, 29, 21 + bobY + ramDrop, 3, 1, pal.eye);
        } else {
          px(ctx, 16, 20 + bobY + ramDrop, 3, 3, pal.eyeWhite);
          px(ctx, 17, 21 + bobY + ramDrop, 2, 2, pal.eye);
          px(ctx, 29, 20 + bobY + ramDrop, 3, 3, pal.eyeWhite);
          px(ctx, 29, 21 + bobY + ramDrop, 2, 2, pal.eye);
        }

        // SỪNG PHỤ & SỪNG CHÍNH NGÀ KHỔNG LỒ (+15% điểm nhấn giữa mặt!)
        const hLen = isMale ? 13 : 10;
        // Sừng phụ phía trên
        px(ctx, 22, 16 + bobY + ramDrop, 4, 4, hornD);
        px(ctx, 23, 15 + bobY + ramDrop, 2, 3, horn);
        // Sừng mũi chính to dài chĩa thẳng về trước
        px(ctx, 21, 20 + bobY + ramDrop, 6, hLen, horn);
        px(ctx, 22, 20 + bobY + ramDrop, 3, hLen - 2, hornL);
        px(ctx, 21, 20 + bobY + ramDrop, 6, 2, hornD); // Đế sừng
        if (isAtk) {
          // Vệt sáng đâm sừng Cleave
          px(ctx, 22, 20 + hLen + bobY + ramDrop, 4, 2, hornL);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -1 : isWalkB ? 1 : (isBlink ? 1 : 0);

        // Hai chân sau trụ to
        px(ctx, 11, 28 + bobY + legL, 7, 12, furD);
        px(ctx, 11, 39 + bobY + legL, 7, 3, hoof);
        px(ctx, 30, 28 + bobY + legR, 7, 12, furD);
        px(ctx, 30, 39 + bobY + legR, 7, 3, hoof);

        // Đầu sừng nhô nhẹ phía đỉnh đầu
        px(ctx, 22, 5 + bobY, 4, 5, horn);
        px(ctx, 14, 11 + bobY, 4, 4, furD);
        px(ctx, 30, 11 + bobY, 4, 4, furD);

        // Bướu vai lông xù nhô cao rộng
        px(ctx, 11, 10 + bobY, 26, 12, fur);
        px(ctx, 14, 9 + bobY, 20, 4, furL);

        // Thân sau thùng lông dày có các tầng lớp lông sẫm
        px(ctx, 10, 18 + bobY, 28, 16, fur);
        px(ctx, 12, 21 + bobY, 24, 2, furD);
        px(ctx, 12, 27 + bobY, 24, 2, furD);
        // Diềm lông rủ 2 bên hông
        px(ctx, 10, 31 + bobY, 5, 4, furD);
        px(ctx, 33, 31 + bobY, 5, 4, furD);

        // Đuôi chùm lông nhỏ rung nhẹ
        px(ctx, 21 + tailWag, 31 + bobY, 6, 6, furD);
        px(ctx, 22 + tailWag, 36 + bobY, 4, 4, furDeep);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 3 : isWalkB ? -3 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      // Khi attack: chúi đầu thấp + đẩy thân hất sừng cong húc tung đối thủ!
      const atkX = isAtk ? 4 : 0;
      const atkY = isAtk ? 4 : 0;
      const tailLift = isAtk ? -2 : (isBlink ? -1 : 0);

      // Hai chân bên xa (màu tối sâu)
      px(ctx, 11 - stride * 0.6, 29 + bobY, 6, 11, furDeep);
      px(ctx, 11 - stride * 0.6, 39 + bobY, 7, 3, hoof);
      px(ctx, 24 + stride * 0.6, 29 + bobY, 6, 11, furDeep);
      px(ctx, 24 + stride * 0.6, 39 + bobY, 7, 3, hoof);

      // Đuôi chùm lông bên trái
      px(ctx, 3, 24 + bobY + tailLift, 5, 4, furD);
      px(ctx, 1, 26 + bobY + tailLift, 4, 5, furDeep);

      // Thân thùng lớn phủ lông xù dày + BƯỚU VAI CAO đặc trưng Tê Giác Lông Mượt
      px(ctx, 7, 17 + bobY, 25, 16, fur);
      // Bướu vai cao nhô lên phía trước lưng
      const humpY = isMale ? 11 : 13;
      px(ctx, 19, humpY + bobY, 13, 9, fur);
      px(ctx, 20, humpY - 1 + bobY, 10, 4, furL);
      px(ctx, 10, 16 + bobY, 12, 3, furL);

      // Lớp lông tầng xù đậm + diềm lông rủ sắc nét dọc bụng
      px(ctx, 12, 20 + bobY, 3, 8, furD);
      px(ctx, 19, 19 + bobY, 3, 9, furD);
      px(ctx, 26, 20 + bobY, 3, 8, furD);
      px(ctx, 9, 31 + bobY, 5, 3, furD);
      px(ctx, 16, 31 + bobY, 5, 4, furD);
      px(ctx, 23, 31 + bobY, 5, 3, furD);
      px(ctx, 12, 30 + bobY, 14, 3, belly);

      // Hai chân bên gần (trụ dày chắc nịch phủ lông)
      px(ctx, 9 + stride * 0.6, 27 + bobY, 7, 13, fur);
      px(ctx, 10 + stride * 0.6, 28 + bobY, 4, 6, furL);
      px(ctx, 9 + stride * 0.6, 39 + bobY, 8, 3, hoof);

      px(ctx, 22 - stride * 0.6, 27 + bobY, 7, 13, fur);
      px(ctx, 23 - stride * 0.6, 28 + bobY, 4, 6, furL);
      px(ctx, 22 - stride * 0.6, 39 + bobY, 8, 3, hoof);

      // Đầu to dài chúi thấp + tai nhỏ dựng + bờm cổ dày
      px(ctx, 28 + atkX * 0.7, 16 + bobY + atkY * 0.7, 13, 12, fur);
      px(ctx, 30 + atkX * 0.7, 15 + bobY + atkY * 0.7, 9, 3, furL);
      px(ctx, 29 + atkX * 0.7, 13 + bobY + atkY * 0.7, 3, 4, furD); // Tai phủ lông
      px(ctx, 37 + atkX, 20 + bobY + atkY, 6, 7, fur); // Mõm vuông khỏe
      px(ctx, 31 + atkX * 0.8, 26 + bobY + atkY * 0.8, 9, 3, furD); // Lông cằm

      // Mắt
      if (isBlink || isAtk) {
        px(ctx, 33 + atkX * 0.8, 21 + bobY + atkY * 0.8, 3, 1, pal.eye);
      } else {
        px(ctx, 33 + atkX * 0.8, 20 + bobY + atkY * 0.8, 3, 3, pal.eyeWhite);
        px(ctx, 34 + atkX * 0.8, 21 + bobY + atkY * 0.8, 2, 2, pal.eye);
      }

      // CẶP SỪNG NGÀ CONG VÚT NGOẠI CỠ (+15% vũ khí — đặc sản Tê Giác Lông Mượt!)
      // Sừng phụ phía sau
      px(ctx, 36 + atkX, 15 + bobY + atkY, 3, 5, hornD);
      px(ctx, 37 + atkX, 14 + bobY + atkY, 2, 4, horn);
      // Sừng mũi chính siêu dài cong ngược lên phía trước
      const hHeight = isMale ? 13 : 10;
      // Đế sừng rộng gắn chặt mũi
      px(ctx, 39 + atkX, 16 + bobY + atkY, 5, 6, hornD);
      px(ctx, 40 + atkX, 15 + bobY + atkY, 4, 6, horn);
      // Thân sừng vươn cong sắc lên trên & về trước
      px(ctx, 41 + atkX, 16 - Math.floor(hHeight * 0.55) + bobY + atkY, 4, Math.ceil(hHeight * 0.65), horn);
      px(ctx, 43 + atkX, 16 - hHeight + 2 + bobY + atkY, 3, Math.ceil(hHeight * 0.55), horn);
      // Highlight sống sừng trắng bóng
      px(ctx, 42 + atkX, 16 - hHeight + 3 + bobY + atkY, 2, hHeight - 4, hornL);

      if (isAtk) {
        // Vệt sáng quét sừng Cleave cực bén!
        px(ctx, 45 + atkX, 16 - hHeight + 1 + bobY + atkY, 2, 5, hornL);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[WOOLLY_RHINO_MODEL.id] = WOOLLY_RHINO_MODEL;
})();