/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #02 (Đợt 1)
 * Loài: Compy (id: 'compy') — Hệ Cạn | Tier 1 | Carnivore | Khủng long chạy nhanh
 * Đặt file tại: data/models/model_compy.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: Dáng chạy 2 chân thanh mảnh chúi về trước, đuôi roi dài giữ thăng bằng có vằn vàng,
 *   cổ chữ S linh hoạt, mõm nhọn sắc (+15% điểm nhấn) với mắt bò sát sáng rõ & nanh trắng khi đớp (attack),
 *   chân sau lò xo dài + vuốt trước tí hon, viền đen 1px sắc nét tách nền cỏ/đất.
 * - Chi tiết giới tính: Con Đực (♂) có mào gai gáy + chùm vây cổ vàng rực; Con Cái (♀) đỉnh đầu trơn gọn.
 * - Đầy đủ touchRadius (chạm dễ dù Compy chạy nhanh), headAnchor, saddleAnchor, mouthAnchor cho 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const COMPY_MODEL = {
    id: 'compy',
    name: 'Compy',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 52,
    displayH: 52,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (rộng hơn thân mảnh ~25% để dễ bấm trúng khi Compy chạy tốc độ 145)
    touchRadius: 32,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -26 },
      left:  { x: -12, y: -24 },
      right: { x: 12,  y: -24 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -14 },
      up:    { x: 0,  y: -15 },
      left:  { x: 0,  y: -14 },
      right: { x: 0,  y: -14 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -18 },
      up:    { x: 0,   y: -24 },
      left:  { x: -19, y: -21 },
      right: { x: 19,  y: -21 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const scaleCol = pal.base;        // Xanh lục đặc trưng (#64c95b hoặc biến thể/nguyên tố)
      const scaleD = pal.dark;          // Bóng vảy đậm
      const scaleDeep = pal.deep;       // Vằn lưng tối tạo khối sắc nét
      const scaleL = pal.light;         // Highlight sống lưng
      const belly = pal.belly;          // Bụng & cổ họng kem sáng
      const stripe = pal.accent;        // Sọc/mào vàng tươi (#ffe169)
      const stripeD = pal.accentDark;   // Vàng đậm
      const stripeL = pal.accentLight;  // Vàng sáng
      const claw = '#e8dfc5';           // Móng vuốt & nanh trắng ngà
      const mouthRed = '#d13d47';       // Họng đỏ khi đớp
      const isMale = pal.gender === 'male';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Nằm bẹt nghiêng hẳn sang bên, đuôi roi uốn lơi, chân duỗi ngang, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi roi dài nằm bẹt bên trái
        px(ctx, 3, 30, 11, 3, scaleD);
        px(ctx, 5, 29, 8, 2, scaleCol);
        px(ctx, 6, 29, 2, 2, stripe);
        px(ctx, 10, 29, 2, 2, stripe);

        // Chân sau duỗi ngang sát đất
        px(ctx, 16, 35, 8, 3, scaleD);
        px(ctx, 22, 37, 4, 2, claw);
        px(ctx, 13, 33, 6, 4, scaleDeep);

        // Thân mảnh nằm nghiêng
        px(ctx, 13, 25, 16, 10, scaleCol);
        px(ctx, 15, 24, 12, 3, scaleL);
        px(ctx, 16, 25, 2, 4, scaleDeep); // Vằn lưng
        px(ctx, 21, 25, 2, 4, scaleDeep);
        px(ctx, 16, 31, 12, 4, belly);

        // Tay trước nhỏ buông lơi
        px(ctx, 25, 33, 4, 2, scaleD);
        px(ctx, 28, 34, 2, 1, claw);

        // Cổ & đầu nhọn gục xuống đất bên phải
        px(ctx, 27, 26, 6, 6, scaleCol);
        px(ctx, 31, 25, 12, 7, scaleCol);
        px(ctx, 33, 24, 8, 2, scaleL);
        px(ctx, 33, 30, 9, 2, belly);
        if (isMale) {
          px(ctx, 30, 22, 5, 3, stripe); // Mào gáy con đực
        }

        // Mắt nhắm chữ > / U sắc nét
        px(ctx, 34, 27, 2, 1, '#12141c');
        px(ctx, 36, 28, 1, 1, '#12141c');
        px(ctx, 34, 29, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -3 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const atkPush = isAtk ? 3 : 0;

        // Đuôi vểnh nhẹ phía sau đầu/lưng tạo chiều sâu
        const tailSway = isWalkA ? -2 : isWalkB ? 2 : (isBlink ? 1 : 0);
        px(ctx, 22 + tailSway, 14 + bobY, 4, 8, scaleD);
        px(ctx, 23 + tailSway, 13 + bobY, 2, 4, stripe);

        // Hai chân sau lò xo + móng 3 ngón
        px(ctx, 16, 30 + bobY + legL, 4, 10, scaleD);
        px(ctx, 15, 39 + bobY + legL, 6, 3, scaleCol);
        px(ctx, 15, 41 + bobY + legL, 2, 2, claw);
        px(ctx, 19, 41 + bobY + legL, 2, 2, claw);

        px(ctx, 28, 30 + bobY + legR, 4, 10, scaleD);
        px(ctx, 27, 39 + bobY + legR, 6, 3, scaleCol);
        px(ctx, 27, 41 + bobY + legR, 2, 2, claw);
        px(ctx, 31, 41 + bobY + legR, 2, 2, claw);

        // Thân thon gọn (hẹp hơn Dodo rõ rệt)
        px(ctx, 16, 20 + bobY, 16, 13, scaleCol);
        px(ctx, 18, 19 + bobY, 12, 3, scaleL);
        px(ctx, 19, 24 + bobY, 10, 8, belly);

        // Hai tay trước tí hon co trước ngực (vung ra khi attack)
        const armSpread = isAtk ? 3 : 0;
        px(ctx, 13 - armSpread, 24 + bobY, 4, 5, scaleD);
        px(ctx, 13 - armSpread, 28 + bobY, 2, 2, claw);
        px(ctx, 31 + armSpread, 24 + bobY, 4, 5, scaleD);
        px(ctx, 33 + armSpread, 28 + bobY, 2, 2, claw);

        // Cổ & Đầu nhọn (+15% kích thước cho rõ trên mobile)
        px(ctx, 19, 13 + bobY + atkPush, 10, 8, scaleCol);
        px(ctx, 21, 15 + bobY + atkPush, 6, 6, belly);
        px(ctx, 17, 7 + bobY + atkPush, 14, 10, scaleCol);
        px(ctx, 19, 6 + bobY + atkPush, 10, 3, scaleL);

        // Mào gáy & diềm cổ con Đực (♂)
        if (isMale) {
          px(ctx, 21, 3 + bobY + atkPush, 6, 3, stripe);
          px(ctx, 22, 4 + bobY + atkPush, 4, 2, stripeL);
          px(ctx, 16, 14 + bobY + atkPush, 3, 4, stripeD);
          px(ctx, 29, 14 + bobY + atkPush, 3, 4, stripeD);
        }

        // Mắt bò sát vàng rực sắc bén
        if (isBlink) {
          px(ctx, 18, 11 + bobY + atkPush, 3, 1, pal.eye);
          px(ctx, 27, 11 + bobY + atkPush, 3, 1, pal.eye);
        } else {
          px(ctx, 18, 10 + bobY + atkPush, 3, 3, stripe);
          px(ctx, 19, 10 + bobY + atkPush, 1, 3, pal.eye);
          px(ctx, 27, 10 + bobY + atkPush, 3, 3, stripe);
          px(ctx, 28, 10 + bobY + atkPush, 1, 3, pal.eye);
        }

        // Mõm nhọn chính diện + hàm mở rộng nanh trắng khi attack
        px(ctx, 20, 14 + bobY + atkPush, 8, 5, scaleL);
        px(ctx, 21, 15 + bobY + atkPush, 1, 1, scaleDeep); // Lỗ mũi
        px(ctx, 26, 15 + bobY + atkPush, 1, 1, scaleDeep);
        if (isAtk) {
          px(ctx, 19, 18 + bobY + atkPush, 10, 5, mouthRed);
          px(ctx, 20, 18 + bobY + atkPush, 2, 2, claw); // Nanh trên
          px(ctx, 26, 18 + bobY + atkPush, 2, 2, claw);
          px(ctx, 21, 22 + bobY + atkPush, 6, 2, belly);
        } else {
          px(ctx, 21, 18 + bobY + atkPush, 6, 2, scaleD);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -3 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -2 : isWalkB ? 2 : (isBlink ? 1 : 0);

        // Hai chân sau
        px(ctx, 16, 30 + bobY + legL, 4, 10, scaleD);
        px(ctx, 15, 39 + bobY + legL, 6, 3, scaleCol);
        px(ctx, 28, 30 + bobY + legR, 4, 10, scaleD);
        px(ctx, 27, 39 + bobY + legR, 6, 3, scaleCol);

        // Thân sau & vằn lưng nổi bật
        px(ctx, 16, 18 + bobY, 16, 14, scaleCol);
        px(ctx, 18, 17 + bobY, 12, 4, scaleL);
        px(ctx, 18, 21 + bobY, 12, 2, scaleDeep);
        px(ctx, 18, 26 + bobY, 12, 2, scaleDeep);
        px(ctx, 22, 18 + bobY, 4, 12, stripe); // Sọc vàng dọc sống lưng

        // Đầu & cổ sau
        px(ctx, 18, 7 + bobY, 12, 11, scaleCol);
        px(ctx, 20, 6 + bobY, 8, 3, scaleL);
        if (isMale) {
          px(ctx, 22, 4 + bobY, 4, 6, stripe);
          px(ctx, 23, 3 + bobY, 2, 3, stripeL);
        }

        // Đuôi roi dài vuốt xuống dưới, vẫy linh hoạt
        px(ctx, 21 + tailWag * 0.5, 29 + bobY, 6, 7, scaleCol);
        px(ctx, 22 + tailWag, 35 + bobY, 4, 6, scaleD);
        px(ctx, 22 + tailWag, 32 + bobY, 4, 2, stripe);
        px(ctx, 23 + tailWag, 38 + bobY, 2, 4, stripeD);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 4 : isWalkB ? -4 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 4 : 0;
      const atkY = isAtk ? 2 : 0;
      const tailLift = isAtk ? -3 : (isBlink ? -1 : (isWalkA ? 1 : isWalkB ? -1 : 0));

      // Chân sau (bên xa — màu đậm tạo chiều sâu 2.5D)
      px(ctx, 19 - stride * 0.6, 28 + bobY, 5, 6, scaleDeep);
      px(ctx, 18 - stride, 33 + bobY, 3, 7, scaleD);
      px(ctx, 17 - stride, 39 + bobY, 6, 2, scaleD);
      px(ctx, 22 - stride, 40 + bobY, 2, 1, claw);

      // Đuôi roi dài giữ thăng bằng vươn về bên trái (đặc trưng Compy)
      px(ctx, 2, 22 + bobY + tailLift, 7, 3, scaleD);
      px(ctx, 7, 21 + bobY + tailLift * 0.6, 9, 5, scaleCol);
      px(ctx, 5, 22 + bobY + tailLift, 2, 2, stripe);
      px(ctx, 10, 21 + bobY + tailLift * 0.6, 3, 2, stripe);
      px(ctx, 13, 24 + bobY + tailLift * 0.4, 4, 2, scaleDeep);

      // Thân mảnh chúi về trước (góc săn mồi nhanh nhẹn)
      px(ctx, 15, 20 + bobY, 14, 10, scaleCol);
      px(ctx, 17, 19 + bobY, 11, 3, scaleL);
      // Vằn lưng tối & sọc vàng
      px(ctx, 18, 20 + bobY, 2, 5, scaleDeep);
      px(ctx, 23, 20 + bobY, 2, 5, scaleDeep);
      px(ctx, 17, 19 + bobY, 9, 2, stripe);
      // Bụng sáng kem
      px(ctx, 18, 27 + bobY, 10, 3, belly);

      // Chân trước (bên gần — đùi khỏe, cẳng dài lò xo)
      px(ctx, 20 + stride * 0.5, 26 + bobY, 6, 7, scaleCol);
      px(ctx, 21 + stride, 32 + bobY, 3, 8, scaleL);
      px(ctx, 21 + stride, 39 + bobY, 6, 2, scaleCol);
      px(ctx, 26 + stride, 39 + bobY, 2, 2, claw);

      // Tay trước tí hon có 2 vuốt sắc (vươn chém khi attack)
      const clawX = isAtk ? 3 : 0;
      px(ctx, 27 + clawX, 25 + bobY, 4, 3, scaleD);
      px(ctx, 30 + clawX, 26 + bobY, 3, 2, scaleCol);
      px(ctx, 32 + clawX, 27 + bobY, 2, 2, claw);

      // Cổ chữ S vươn lên + Đầu bò sát nhọn (+15% điểm nhấn)
      px(ctx, 26 + atkX * 0.4, 15 + bobY + atkY, 6, 8, scaleCol);
      px(ctx, 28 + atkX * 0.4, 17 + bobY + atkY, 4, 6, belly);
      px(ctx, 27 + atkX, 9 + bobY + atkY, 10, 8, scaleCol);
      px(ctx, 29 + atkX, 8 + bobY + atkY, 8, 2, scaleL);

      // Mào gáy sắc & vây cổ con Đực (♂)
      if (isMale) {
        px(ctx, 25 + atkX, 7 + bobY + atkY, 5, 3, stripe);
        px(ctx, 24 + atkX, 6 + bobY + atkY, 3, 2, stripeL);
        px(ctx, 27 + atkX, 16 + bobY + atkY, 3, 3, stripeD);
      }

      // Mắt bò sát vàng đồng tử dọc cực sắc nét
      if (isBlink) {
        px(ctx, 32 + atkX, 12 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 32 + atkX, 10 + bobY + atkY, 3, 3, stripe);
        px(ctx, 33 + atkX, 10 + bobY + atkY, 1, 3, pal.eye);
      }

      // Mõm nhọn & Hàm răng (há rộng đớp mồi khi attack)
      if (isAtk) {
        // Hàm trên nhấc cao
        px(ctx, 36 + atkX, 9 + bobY + atkY, 8, 4, scaleCol);
        px(ctx, 37 + atkX, 9 + bobY + atkY, 6, 2, scaleL);
        px(ctx, 37 + atkX, 13 + bobY + atkY, 2, 2, claw); // Nanh trên
        px(ctx, 41 + atkX, 13 + bobY + atkY, 2, 2, claw);
        // Họng đỏ
        px(ctx, 35 + atkX, 13 + bobY + atkY, 6, 3, mouthRed);
        // Hàm dưới mở rộng
        px(ctx, 35 + atkX, 16 + bobY + atkY, 8, 2, belly);
        px(ctx, 39 + atkX, 15 + bobY + atkY, 2, 1, claw); // Nanh dưới
      } else {
        // Mõm khép nhọn thanh thoát
        px(ctx, 36 + atkX, 11 + bobY + atkY, 8, 4, scaleCol);
        px(ctx, 37 + atkX, 11 + bobY + atkY, 6, 2, scaleL);
        px(ctx, 42 + atkX, 12 + bobY + atkY, 1, 1, scaleDeep); // Lỗ mũi
        px(ctx, 35 + atkX, 15 + bobY + atkY, 8, 2, belly);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[COMPY_MODEL.id] = COMPY_MODEL;
})();