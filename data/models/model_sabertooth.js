/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #09 (Đợt 2)
 * Loài: Sói Răng Kiếm / Smilodon (id: 'sabertooth') — Hệ Cạn | Tier 2 (Cưỡi nhanh spd 150, canRoar)
 * Đặt file tại: data/models/model_sabertooth.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: Vai & ngực hổ cơ bắp dày nặng, **cặp răng nanh kiếm ngà dài uốn cong (+15% điểm nhấn)**
 *   nhô rõ xuống dưới cằm, đuôi cụt đặc trưng của Smilodon, vằn sẫm trên bộ lông vàng hổ phách (#e69b3a),
 *   viền đen 1px sắc nét tách nền trên màn hình điện thoại 6 inch.
 * - Chi tiết giới tính: Con Đực (♂) có bờm cổ & râu má xù dày + nanh kiếm dài vượt trội;
 *   Con Cái (♀) cổ vai gọn linh hoạt sắc sảo hơn.
 * - Đầy đủ touchRadius (40px), headAnchor, saddleAnchor (chuẩn yên cưỡi 4 hướng), mouthAnchor.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const SABERTOOTH_MODEL = {
    id: 'sabertooth',
    name: 'Sói Răng Kiếm',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 64,
    displayH: 64,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 to rõ, rộng hơn thân ~25% để chạm dễ khi lao nhanh spd 150)
    touchRadius: 40,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -31 },
      up:    { x: 0,   y: -31 },
      left:  { x: -16, y: -28 },
      right: { x: 16,  y: -28 }
    },
    // Điểm yên cưỡi ngay sau bả vai chuẩn 4 hướng xoay Joystick mượt không lệch khớp
    saddleAnchor: {
      down:  { x: 0,  y: -20 },
      up:    { x: 0,  y: -20 },
      left:  { x: 1,  y: -20 },
      right: { x: -1, y: -20 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -19 },
      up:    { x: 0,   y: -26 },
      left:  { x: -23, y: -21 },
      right: { x: 23,  y: -21 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const fur = pal.base;           // Vàng cam hổ phách (#e69b3a hoặc màu đột biến/nguyên tố)
      const furD = pal.dark;          // Bóng cơ đậm
      const furDeep = pal.deep;       // Sọc vằn lưng & bờm sẫm
      const furL = pal.light;         // Highlight vai & sống lưng
      const belly = pal.belly;        // Ngực & bụng sáng kem
      const fang = pal.accent;        // Răng nanh kiếm ngà sáng (#fff4d4)
      const fangL = '#ffffff';        // Ánh sáng bóng sắc trên răng kiếm
      const claw = '#f2ead3';         // Vuốt hổ sáng sắc
      const nose = '#2b1c1a';         // Mũi hổ sẫm
      const mouthRed = '#b82538';     // Họng đỏ khi gầm cắn
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Nằm nghiêng hẳn sang bên, thân hổ vai rộng duỗi sát đất, cặp răng kiếm vẫn lộ rõ, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi cụt Smilodon bên trái
        px(ctx, 5, 27, 6, 4, furD);
        px(ctx, 4, 28, 3, 3, furDeep);

        // 4 chân to khỏe duỗi ngang sát đất
        px(ctx, 11, 35, 9, 4, furD);
        px(ctx, 19, 36, 4, 3, belly);
        px(ctx, 25, 35, 10, 4, furD);
        px(ctx, 34, 36, 3, 2, claw);

        // Thân hổ cơ bắp nằm nghiêng có vằn lưng
        px(ctx, 9, 23, 21, 13, fur);
        px(ctx, 11, 22, 17, 3, furL);
        px(ctx, 13, 23, 2, 6, furDeep);
        px(ctx, 18, 23, 2, 6, furDeep);
        px(ctx, 23, 23, 2, 5, furDeep);
        px(ctx, 13, 32, 15, 4, belly);

        // Bờm cổ (con Đực) & Đầu hổ gục xuống đất bên phải
        if (isMale) {
          px(ctx, 25, 22, 6, 11, furDeep);
        }
        px(ctx, 29, 24, 13, 9, fur);
        px(ctx, 30, 22, 3, 3, furD); // Tai tròn
        px(ctx, 39, 27, 4, 4, belly);
        px(ctx, 41, 27, 2, 2, nose);

        // Răng nanh kiếm trắng ngà nhô xuống sát đất
        px(ctx, 38, 31, 3, isMale ? 6 : 5, fang);
        px(ctx, 39, 31, 1, 4, fangL);

        // Mắt nhắm hình > rõ nét
        px(ctx, 33, 26, 2, 1, '#12141c');
        px(ctx, 35, 27, 1, 1, '#12141c');
        px(ctx, 33, 28, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -3 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const atkPush = isAtk ? 3 : 0;

        // Hai chân sau mờ tối phía sau
        px(ctx, 13, 29 + bobY + legR * 0.5, 5, 11, furDeep);
        px(ctx, 30, 29 + bobY + legL * 0.5, 5, 11, furDeep);

        // Thân & vai hổ nở rộng cực khỏe
        px(ctx, 12, 18 + bobY, 24, 15, fur);
        px(ctx, 14, 17 + bobY, 20, 4, furL);
        px(ctx, 17, 24 + bobY, 14, 9, belly);

        // Hai chân trước cơ bắp + bàn chân vuốt sắc (vung cao khi attack)
        const pawAtk = isAtk ? -3 : 0;
        px(ctx, 13, 28 + bobY + legL + pawAtk, 6, 12, fur);
        px(ctx, 13, 38 + bobY + legL + pawAtk, 6, 4, belly);
        px(ctx, 13, 41 + bobY + legL + pawAtk, 2, 2, claw);
        px(ctx, 17, 41 + bobY + legL + pawAtk, 2, 2, claw);

        px(ctx, 29, 28 + bobY + legR + pawAtk, 6, 12, fur);
        px(ctx, 29, 38 + bobY + legR + pawAtk, 6, 4, belly);
        px(ctx, 29, 41 + bobY + legR + pawAtk, 2, 2, claw);
        px(ctx, 33, 41 + bobY + legR + pawAtk, 2, 2, claw);

        // Bờm cổ xù dày cho con Đực (♂)
        if (isMale) {
          px(ctx, 12, 13 + bobY + atkPush, 24, 12, furDeep);
          px(ctx, 14, 12 + bobY + atkPush, 20, 10, furD);
        }

        // Đầu hổ bản vuông uy dũng + Đôi tai tròn
        px(ctx, 14, 9 + bobY + atkPush, 4, 4, furD);
        px(ctx, 15, 10 + bobY + atkPush, 2, 2, belly);
        px(ctx, 30, 9 + bobY + atkPush, 4, 4, furD);
        px(ctx, 31, 10 + bobY + atkPush, 2, 2, belly);

        px(ctx, 15, 10 + bobY + atkPush, 18, 12, fur);
        px(ctx, 17, 9 + bobY + atkPush, 14, 3, furL);
        // Sọc trán hổ
        px(ctx, 21, 10 + bobY + atkPush, 2, 3, furDeep);
        px(ctx, 25, 10 + bobY + atkPush, 2, 3, furDeep);

        // Mắt săn mồi sắc lẹm
        if (isBlink) {
          px(ctx, 17, 15 + bobY + atkPush, 4, 1, pal.eye);
          px(ctx, 27, 15 + bobY + atkPush, 4, 1, pal.eye);
        } else {
          px(ctx, 17, 14 + bobY + atkPush, 4, 3, '#ffe545');
          px(ctx, 19, 14 + bobY + atkPush, 1, 3, pal.eye);
          px(ctx, 27, 14 + bobY + atkPush, 4, 3, '#ffe545');
          px(ctx, 28, 14 + bobY + atkPush, 1, 3, pal.eye);
        }

        // Mõm trắng kem + mũi sẫm + CẶP RĂNG NANH KIẾM KHỔNG LỒ (+15% điểm nhấn!)
        px(ctx, 19, 18 + bobY + atkPush, 10, 5, belly);
        px(ctx, 22, 18 + bobY + atkPush, 4, 2, nose);
        if (isAtk) {
          px(ctx, 19, 21 + bobY + atkPush, 10, 5, mouthRed);
          px(ctx, 20, 25 + bobY + atkPush, 8, 2, belly);
        }
        const fLen = isMale ? 8 : 6;
        // Nanh kiếm trái
        px(ctx, 18, 21 + bobY + atkPush, 3, fLen, fang);
        px(ctx, 19, 21 + bobY + atkPush, 1, fLen - 1, fangL);
        // Nanh kiếm phải
        px(ctx, 27, 21 + bobY + atkPush, 3, fLen, fang);
        px(ctx, 28, 21 + bobY + atkPush, 1, fLen - 1, fangL);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -3 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -1 : isWalkB ? 1 : (isBlink ? 1 : 0);

        // Hai chân sau khỏe
        px(ctx, 14, 28 + bobY + legL, 6, 12, furD);
        px(ctx, 14, 39 + bobY + legL, 6, 3, belly);
        px(ctx, 28, 28 + bobY + legR, 6, 12, furD);
        px(ctx, 28, 39 + bobY + legR, 6, 3, belly);

        // Thân sau vạm vỡ có vằn sẫm ngang lưng
        px(ctx, 13, 18 + bobY, 22, 16, fur);
        px(ctx, 15, 17 + bobY, 18, 4, furL);
        px(ctx, 15, 21 + bobY, 18, 2, furDeep);
        px(ctx, 15, 26 + bobY, 18, 2, furDeep);
        px(ctx, 17, 30 + bobY, 14, 2, furDeep);

        // Đuôi cụt đặc trưng của Sói Răng Kiếm
        px(ctx, 21 + tailWag, 31 + bobY, 6, 6, furD);
        px(ctx, 22 + tailWag, 35 + bobY, 4, 3, furDeep);

        // Bờm vai & Đầu sau + đôi tai tròn
        if (isMale) {
          px(ctx, 13, 13 + bobY, 22, 8, furDeep);
        }
        px(ctx, 16, 9 + bobY, 16, 10, fur);
        px(ctx, 18, 8 + bobY, 12, 3, furL);
        px(ctx, 14, 8 + bobY, 4, 4, furD);
        px(ctx, 30, 8 + bobY, 4, 4, furD);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 5 : isWalkB ? -4 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 4 : 0;
      const atkY = isAtk ? 1 : 0;

      // Hai chân bên xa (màu đậm tạo chiều sâu 2.5D)
      px(ctx, 13 - stride * 0.8, 28 + bobY, 5, 11, furDeep);
      px(ctx, 13 - stride * 0.8, 38 + bobY, 6, 3, furD);
      px(ctx, 27 + stride * 0.8, 27 + bobY, 5, 12, furDeep);
      px(ctx, 27 + stride * 0.8, 38 + bobY, 6, 3, furD);

      // Đuôi cụt lực lưỡng bên trái (đặc trưng Smilodon)
      const tailLift = isWalkA ? -2 : (isBlink ? -1 : 0);
      px(ctx, 5, 22 + bobY + tailLift, 6, 4, furD);
      px(ctx, 4, 23 + bobY + tailLift, 3, 3, furDeep);

      // Thân hổ cơ bắp (vai trước cao rộng hơn hông sau — chuẩn dáng Smilodon!)
      px(ctx, 9, 20 + bobY, 22, 12, fur);
      px(ctx, 11, 18 + bobY, 19, 4, furL);
      // Vằn lưng đậm sắc nét
      px(ctx, 13, 19 + bobY, 2, 7, furDeep);
      px(ctx, 18, 19 + bobY, 2, 7, furDeep);
      px(ctx, 23, 19 + bobY, 2, 6, furDeep);
      // Bụng sáng kem
      px(ctx, 13, 29 + bobY, 16, 3, belly);

      // Bờm vai/cổ xù dày cho con Đực (♂)
      if (isMale) {
        px(ctx, 24, 15 + bobY, 9, 13, furDeep);
        px(ctx, 26, 17 + bobY, 6, 9, furD);
      }

      // Chân sau bên gần (đùi lò xo săn mồi)
      px(ctx, 11 + stride * 0.6, 25 + bobY, 7, 8, fur);
      px(ctx, 12 + stride, 32 + bobY, 4, 8, furL);
      px(ctx, 12 + stride, 39 + bobY, 6, 3, belly);
      px(ctx, 17 + stride, 40 + bobY, 2, 2, claw);

      // Chân trước bên gần (tay hổ cực khỏe — vung vồ kèm vệt chém khi attack!)
      const swipeX = isAtk ? 5 : 0;
      const swipeY = isAtk ? -5 : 0;
      px(ctx, 25 - stride * 0.5 + swipeX * 0.5, 24 + bobY + swipeY * 0.5, 6, 9, fur);
      px(ctx, 26 - stride + swipeX, 31 + bobY + swipeY, 5, 9, furL);
      px(ctx, 26 - stride + swipeX, 38 + bobY + swipeY, 6, 3, belly);
      px(ctx, 31 - stride + swipeX, 38 + bobY + swipeY, 3, 3, claw);
      if (isAtk) {
        px(ctx, 34 + swipeX, 33 + bobY + swipeY, 2, 8, '#ffffff'); // Vệt chém vuốt
      }

      // Đầu hổ bản to & Đôi tai tròn
      px(ctx, 28 + atkX, 11 + bobY + atkY, 12, 10, fur);
      px(ctx, 30 + atkX, 10 + bobY + atkY, 9, 3, furL);
      px(ctx, 29 + atkX, 8 + bobY + atkY, 4, 4, furD);
      px(ctx, 30 + atkX, 9 + bobY + atkY, 2, 2, belly);

      // Mõm hổ + Mũi đen
      px(ctx, 38 + atkX, 14 + bobY + atkY, 6, 5, belly);
      px(ctx, 42 + atkX, 14 + bobY + atkY, 2, 2, nose);

      // Mắt vàng đồng tử dọc dữ tợn
      if (isBlink) {
        px(ctx, 34 + atkX, 14 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 34 + atkX, 13 + bobY + atkY, 3, 3, '#ffe545');
        px(ctx, 35 + atkX, 13 + bobY + atkY, 1, 3, pal.eye);
      }

      // CẶP RĂNG NANH KIẾM CONG DÀI (+15% điểm nhấn nhận diện tức thì!)
      const fLen = isMale ? 8 : 6;
      if (isAtk) {
        // Há hàm rộng gầm cắn — nanh kiếm sáng rực vươn hẳn ra ngoài!
        px(ctx, 36 + atkX, 18 + bobY + atkY, 7, 4, mouthRed);
        px(ctx, 36 + atkX, 22 + bobY + atkY, 7, 2, belly);
        px(ctx, 39 + atkX, 17 + bobY + atkY, 3, fLen + 1, fang);
        px(ctx, 40 + atkX, 17 + bobY + atkY, 1, fLen, fangL);
        px(ctx, 37 + atkX, 18 + bobY + atkY, 2, fLen - 1, fang);
      } else {
        // Miệng ngậm nhưng cặp nanh kiếm vẫn thò dài xuống quá cằm!
        px(ctx, 39 + atkX, 18 + bobY + atkY, 3, fLen, fang);
        px(ctx, 40 + atkX, 18 + bobY + atkY, 1, fLen - 1, fangL);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[SABERTOOTH_MODEL.id] = SABERTOOTH_MODEL;
})();