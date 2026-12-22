/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #12 (Hoàn tất Đợt 2)
 * Loài: Gấu Hang Động (id: 'cave_bear') — Hệ Cạn | Tier 2+ (Cưỡi tank trâu HP 270, canRoar)
 * Đặt file tại: data/models/model_cave_bear.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: Bướu vai cơ bắp khổng lồ, thân gấu to tròn phủ lông xù nâu đất (#6b4d3b),
 *   mõm be sáng (#c9a687) + mũi đen to, đôi tai tròn, **bàn tay gấu vuốt dài trắng ngà (+15% điểm nhấn)**,
 *   và tư thế tấn công (attack) **ĐỨNG DỰNG 2 CHÂN GẦM VẢ MÓNG** cực uy lực trên màn hình 6 inch, viền đen 1px.
 * - Chi tiết giới tính: Con Đực (♂) bướu vai lông xù cao dày hơn + bờm cổ rộng; Con Cái (♀) vai tròn mượt hơn.
 * - Đầy đủ touchRadius (42px), headAnchor, saddleAnchor (chuẩn yên cưỡi 4 hướng), mouthAnchor.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const CAVE_BEAR_MODEL = {
    id: 'cave_bear',
    name: 'Gấu Hang Động',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 68,
    displayH: 68,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 to nặng, bán kính chạm rộng ~25%)
    touchRadius: 42,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -34 },
      up:    { x: 0,   y: -34 },
      left:  { x: -18, y: -30 },
      right: { x: 18,  y: -30 }
    },
    // Điểm yên cưỡi ngay sau bướu vai chuẩn 4 hướng xoay Joystick mượt không lệch khớp
    saddleAnchor: {
      down:  { x: 0,  y: -24 },
      up:    { x: 0,  y: -24 },
      left:  { x: 2,  y: -24 },
      right: { x: -2, y: -24 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -21 },
      up:    { x: 0,   y: -28 },
      left:  { x: -25, y: -23 },
      right: { x: 25,  y: -23 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const fur = pal.base;           // Lông nâu hang động (#6b4d3b hoặc màu đột biến/nguyên tố)
      const furD = pal.dark;          // Bóng lông đậm
      const furDeep = pal.deep;       // Lông bờm vai & bóng sâu
      const furL = pal.light;         // Highlight bướu vai & đỉnh đầu
      const snout = pal.accent;       // Mõm & ngực sáng màu be (#c9a687)
      const snoutD = pal.accentDark;  // Bóng mõm
      const claw = '#f5eedc';         // Móng vuốt gấu dài trắng ngà
      const nose = '#1c1512';         // Mũi gấu đen to
      const mouthRed = '#b32434';     // Họng đỏ khi gầm vả
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Thân gấu nặng đổ nghiêng hẳn sang bên, 4 chân to duỗi sát đất, mõm be gục xuống, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi tròn cụt nhỏ bên trái
        px(ctx, 4, 27, 4, 4, furD);

        // Chân sau & chân trước to khỏe duỗi ngang
        px(ctx, 10, 35, 10, 5, furD);
        px(ctx, 18, 37, 4, 3, claw);
        px(ctx, 24, 35, 10, 5, furD);
        px(ctx, 33, 37, 4, 3, claw);

        // Thân gấu đồ sộ nằm nghiêng
        px(ctx, 7, 21, 24, 15, fur);
        px(ctx, 10, 19, 18, 4, furL);
        if (isMale) px(ctx, 21, 18, 9, 6, furDeep); // Bướu vai lông xù
        px(ctx, 11, 31, 17, 5, snoutD);

        // Đầu gấu to & mõm be gục sát đất bên phải
        px(ctx, 29, 23, 13, 11, fur);
        px(ctx, 30, 20, 4, 4, furD); // Tai tròn
        px(ctx, 39, 27, 6, 6, snout);
        px(ctx, 43, 27, 2, 3, nose);

        // Mắt nhắm hình > rõ nét
        px(ctx, 34, 26, 2, 1, '#12141c');
        px(ctx, 36, 27, 1, 1, '#12141c');
        px(ctx, 34, 28, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);

        if (isAtk) {
          // TƯ THẾ ĐỨNG DỰNG 2 CHÂN GẦM VẢ MÓNG (Rearing Bear Maul!)
          // Hai chân sau trụ vững
          px(ctx, 13, 33, 8, 10, furD);
          px(ctx, 13, 41, 8, 2, claw);
          px(ctx, 27, 33, 8, 10, furD);
          px(ctx, 27, 41, 8, 2, claw);

          // Thân gấu dựng thẳng đồ sộ
          px(ctx, 11, 16, 26, 20, fur);
          px(ctx, 14, 15, 20, 4, furL);
          px(ctx, 16, 21, 16, 13, snoutD);
          px(ctx, 18, 23, 12, 9, snout);

          // Hai cánh tay gấu khổng lồ giơ cao vung vả hai bên + vệt chém vuốt!
          px(ctx, 3, 14, 10, 9, fur);
          px(ctx, 2, 21, 7, 5, claw);
          px(ctx, 1, 25, 2, 5, '#ffffff');
          px(ctx, 35, 14, 10, 9, fur);
          px(ctx, 39, 21, 7, 5, claw);
          px(ctx, 45, 25, 2, 5, '#ffffff');

          // Đầu gấu gầm ngửa cao
          px(ctx, 14, 4, 4, 4, furD);
          px(ctx, 30, 4, 4, 4, furD);
          px(ctx, 15, 5, 18, 13, fur);
          px(ctx, 17, 4, 14, 3, furL);
          // Mắt dữ nheo sáng
          px(ctx, 17, 9, 3, 2, pal.eyeWhite);
          px(ctx, 18, 9, 2, 2, pal.eye);
          px(ctx, 28, 9, 3, 2, pal.eyeWhite);
          px(ctx, 28, 9, 2, 2, pal.eye);
          // Mõm há rộng gầm thét lộ nanh trắng
          px(ctx, 19, 11, 10, 4, snout);
          px(ctx, 22, 11, 4, 2, nose);
          px(ctx, 19, 14, 10, 5, mouthRed);
          px(ctx, 20, 14, 2, 2, claw);
          px(ctx, 26, 14, 2, 2, claw);
          px(ctx, 20, 18, 8, 2, snoutD);
          return;
        }

        // Bốn chân gấu trụ dày (chân sau mờ tối phía sau)
        px(ctx, 11, 28 + bobY + legR * 0.5, 6, 12, furDeep);
        px(ctx, 31, 28 + bobY + legL * 0.5, 6, 12, furDeep);

        // Thân gấu đồ sộ + bướu vai cao (con Đực cao rộng hơn)
        const humpH = isMale ? 4 : 2;
        px(ctx, 11, 16 - humpH + bobY, 26, 19 + humpH, fur);
        px(ctx, 14, 15 - humpH + bobY, 20, 4, furL);
        if (isMale) {
          px(ctx, 12, 15 + bobY, 24, 6, furDeep);
        }
        px(ctx, 16, 25 + bobY, 16, 9, snoutD);

        // Hai chân trước to như cột + móng vuốt dài (+15% điểm nhấn)
        px(ctx, 11, 27 + bobY + legL, 8, 14, fur);
        px(ctx, 11, 39 + bobY + legL, 8, 3, furD);
        px(ctx, 11, 41 + bobY + legL, 2, 2, claw);
        px(ctx, 14, 41 + bobY + legL, 2, 2, claw);
        px(ctx, 17, 41 + bobY + legL, 2, 2, claw);

        px(ctx, 29, 27 + bobY + legR, 8, 14, fur);
        px(ctx, 29, 39 + bobY + legR, 8, 3, furD);
        px(ctx, 29, 41 + bobY + legR, 2, 2, claw);
        px(ctx, 32, 41 + bobY + legR, 2, 2, claw);
        px(ctx, 35, 41 + bobY + legR, 2, 2, claw);

        // Đầu gấu bản rộng + Đôi tai tròn đặc trưng
        px(ctx, 13, 10 + bobY, 5, 5, furD);
        px(ctx, 14, 11 + bobY, 3, 2, snoutD);
        px(ctx, 30, 10 + bobY, 5, 5, furD);
        px(ctx, 31, 11 + bobY, 3, 2, snoutD);

        px(ctx, 14, 11 + bobY, 20, 14, fur);
        px(ctx, 16, 10 + bobY, 16, 3, furL);

        // Mắt gấu sắc trầm
        if (isBlink) {
          px(ctx, 17, 16 + bobY, 3, 1, pal.eye);
          px(ctx, 28, 16 + bobY, 3, 1, pal.eye);
        } else {
          px(ctx, 17, 15 + bobY, 3, 3, pal.eyeWhite);
          px(ctx, 18, 16 + bobY, 2, 2, pal.eye);
          px(ctx, 28, 15 + bobY, 3, 3, pal.eyeWhite);
          px(ctx, 28, 16 + bobY, 2, 2, pal.eye);
        }

        // Mõm be sáng to bản + mũi đen lớn
        px(ctx, 18, 18 + bobY, 12, 7, snout);
        px(ctx, 21, 19 + bobY, 6, 3, nose);
        px(ctx, 20, 24 + bobY, 8, 2, snoutD);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const rearLift = isAtk ? -4 : 0;

        // Hai chân sau trụ to
        px(ctx, 12, 28 + bobY + legL, 8, 13, furD);
        px(ctx, 12, 40 + bobY + legL, 8, 3, furDeep);
        px(ctx, 28, 28 + bobY + legR, 8, 13, furD);
        px(ctx, 28, 40 + bobY + legR, 8, 3, furDeep);

        // Tay vung rộng sang 2 bên khi đứng dựng vả móng
        if (isAtk) {
          px(ctx, 3, 14, 10, 9, fur);
          px(ctx, 2, 21, 6, 4, claw);
          px(ctx, 35, 14, 10, 9, fur);
          px(ctx, 40, 21, 6, 4, claw);
        }

        // Thân sau đồ sộ & bướu vai lông xù
        px(ctx, 10, 16 + bobY + rearLift, 28, 19, fur);
        px(ctx, 13, 14 + bobY + rearLift, 22, 5, furL);
        if (isMale) {
          px(ctx, 12, 16 + bobY + rearLift, 24, 5, furDeep);
        }
        // Đuôi gấu tròn cụt nhỏ
        px(ctx, 21, 32 + bobY, 6, 5, furD);

        // Đầu sau + đôi tai tròn
        px(ctx, 15, 8 + bobY + rearLift, 18, 11, fur);
        px(ctx, 17, 7 + bobY + rearLift, 14, 3, furL);
        px(ctx, 13, 7 + bobY + rearLift, 5, 5, furD);
        px(ctx, 30, 7 + bobY + rearLift, 5, 5, furD);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      if (isAtk) {
        // TƯ THẾ ĐỨNG DỰNG 2 CHÂN GẦM VẢ MÓNG NHÌN NGANG (siêu rõ trên Mobile!)
        // Chân sau (bên xa & bên gần) trụ chắc
        px(ctx, 12, 32, 8, 10, furDeep);
        px(ctx, 14, 31, 9, 11, fur);
        px(ctx, 14, 40, 10, 3, furD);
        px(ctx, 22, 40, 4, 3, claw);

        // Thân gấu dựng xiên uy dũng
        px(ctx, 10, 14, 19, 20, fur);
        px(ctx, 11, 13, 11, 5, furL);
        px(ctx, 23, 18, 7, 13, snoutD);

        // Đầu gấu gầm ngửa cao + hàm mở rộng lộ nanh trắng
        px(ctx, 21, 5, 13, 11, fur);
        px(ctx, 22, 3, 4, 4, furD); // Tai tròn
        px(ctx, 32, 7, 7, 4, snout);
        px(ctx, 37, 7, 2, 2, nose);
        px(ctx, 31, 11, 7, 4, mouthRed);
        px(ctx, 35, 11, 2, 2, claw);
        px(ctx, 31, 14, 7, 2, snoutD);
        px(ctx, 28, 8, 3, 2, pal.eyeWhite);
        px(ctx, 29, 8, 2, 2, pal.eye);

        // Cánh tay gấu khổng lồ vung vả về phía trước + vệt chém vuốt dài!
        px(ctx, 26, 17, 11, 7, fur);
        px(ctx, 35, 18, 6, 7, furL);
        px(ctx, 39, 19, 5, 6, claw);
        px(ctx, 44, 16, 2, 11, '#ffffff'); // Vệt chém vuốt gấu
        return;
      }

      const stride = isWalkA ? 4 : isWalkB ? -4 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);

      // Hai chân bên xa (màu tối sâu)
      px(ctx, 11 - stride * 0.7, 29 + bobY, 7, 11, furDeep);
      px(ctx, 11 - stride * 0.7, 39 + bobY, 8, 3, furD);
      px(ctx, 26 + stride * 0.7, 28 + bobY, 7, 12, furDeep);
      px(ctx, 26 + stride * 0.7, 39 + bobY, 8, 3, furD);

      // Đuôi gấu tròn cụt bên trái
      px(ctx, 4, 24 + bobY, 4, 5, furD);

      // Thân gấu đồ sộ + BƯỚU VAI CAO ĐẶC TRƯNG (+15% khối lượng)
      const humpH = isMale ? 4 : 2;
      px(ctx, 7, 17 + bobY, 26, 16, fur);
      px(ctx, 18, 15 - humpH + bobY, 14, 6 + humpH, fur); // Bướu vai trước cao
      px(ctx, 20, 14 - humpH + bobY, 10, 3, furL);
      if (isMale) {
        px(ctx, 24, 16 + bobY, 9, 13, furDeep); // Bờm vai lông xù con Đực
      }
      px(ctx, 12, 30 + bobY, 16, 4, snoutD);

      // Chân sau bên gần (cột chân to khỏe)
      px(ctx, 9 + stride * 0.6, 26 + bobY, 8, 14, fur);
      px(ctx, 10 + stride * 0.6, 27 + bobY, 5, 7, furL);
      px(ctx, 10 + stride * 0.6, 39 + bobY, 8, 3, furD);
      px(ctx, 17 + stride * 0.6, 40 + bobY, 3, 2, claw);

      // Chân trước bên gần (bàn tay gấu to + vuốt trắng ngà sắc nét)
      px(ctx, 24 - stride * 0.6, 25 + bobY, 8, 15, fur);
      px(ctx, 25 - stride * 0.6, 26 + bobY, 5, 8, furL);
      px(ctx, 25 - stride * 0.6, 39 + bobY, 8, 3, furD);
      px(ctx, 32 - stride * 0.6, 39 + bobY, 4, 3, claw);

      // Đầu gấu bản vuông nặng + Đôi tai tròn + Mõm be sáng to
      px(ctx, 29, 13 + bobY, 12, 12, fur);
      px(ctx, 31, 12 + bobY, 8, 3, furL);
      px(ctx, 30, 10 + bobY, 4, 4, furD); // Tai tròn
      px(ctx, 31, 11 + bobY, 2, 2, snoutD);

      // Mõm be sáng & mũi đen lớn
      px(ctx, 39, 16 + bobY, 7, 7, snout);
      px(ctx, 44, 16 + bobY, 2, 3, nose);
      px(ctx, 38, 22 + bobY, 7, 2, snoutD);

      // Mắt gấu
      if (isBlink) {
        px(ctx, 35, 16 + bobY, 3, 1, pal.eye);
      } else {
        px(ctx, 35, 15 + bobY, 3, 3, pal.eyeWhite);
        px(ctx, 36, 16 + bobY, 2, 2, pal.eye);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[CAVE_BEAR_MODEL.id] = CAVE_BEAR_MODEL;
})();