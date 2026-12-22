/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #05 (Đợt 1)
 * Loài: Parasaurolophus (id: 'parasaur') — Hệ Cạn | Tier 2 (Cưỡi được) | Passive Herbivore
 * Đặt file tại: data/models/model_parasaur.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: Mào ống cộng hưởng vuốt dài về sau (+15% điểm nhấn) màu vàng hổ phách (#f0b84d),
 *   mõm mỏ vịt (Hadrosaur) bo tròn trên cổ cong thanh thoát, thân Tier 2 to cao hơn nhóm Tier 1 (display 64x64)
 *   với sọc vàng dọc sống lưng & đuôi bản lớn, viền đen 1px sắc nét tách nền.
 * - Chi tiết giới tính: Con Đực (♂) mào ống dài cong rực rỡ hơn + sọc lưng đậm; Con Cái (♀) mào ngắn gọn thanh lịch.
 * - Đầy đủ touchRadius (40px), headAnchor, saddleAnchor (chuẩn vị trí ngồi cưỡi 4 hướng), mouthAnchor.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const PARASAUR_MODEL = {
    id: 'parasaur',
    name: 'Parasaurolophus',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 64,
    displayH: 64,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 to rõ, bán kính chạm rộng hơn thân ~25%)
    touchRadius: 40,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -36 },
      up:    { x: 0,   y: -36 },
      left:  { x: -16, y: -33 },
      right: { x: 16,  y: -33 }
    },
    // Điểm yên cưỡi giữa lưng chuẩn 4 hướng để xoay Joystick mượt không lệch khớp
    saddleAnchor: {
      down:  { x: 0,  y: -21 },
      up:    { x: 0,  y: -22 },
      left:  { x: 1,  y: -21 },
      right: { x: -1, y: -21 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -32 },
      left:  { x: -24, y: -27 },
      right: { x: 24,  y: -27 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const skin = pal.base;          // Xanh lục dịu (#6ba882 hoặc màu đột biến/nguyên tố)
      const skinD = pal.dark;         // Bóng da đậm
      const skinDeep = pal.deep;      // Nếp bóng sâu
      const skinL = pal.light;        // Highlight sống lưng
      const belly = pal.belly;        // Bụng & ức sáng kem
      const crest = pal.accent;       // Vàng hổ phách đặc trưng (#f0b84d)
      const crestD = pal.accentDark;  // Bóng dưới mào ống
      const crestL = pal.accentLight; // Sáng đỉnh mào ống
      const hoof = '#3e352d';         // Móng chân tối chắc chắn
      const isMale = pal.gender === 'male';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Nằm nghiêng hẳn sang bên, mào ống dài gác xuôi sát đất, chân duỗi ngang, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi bản dày nằm ngang bên trái
        px(ctx, 2, 29, 11, 5, skinD);
        px(ctx, 4, 28, 9, 3, skin);
        px(ctx, 6, 28, 5, 2, crestD);

        // Chân sau & chân trước duỗi ngang sát đất
        px(ctx, 13, 35, 10, 4, skinD);
        px(ctx, 21, 37, 4, 2, hoof);
        px(ctx, 25, 34, 7, 3, skinD);
        px(ctx, 30, 36, 3, 2, hoof);

        // Thân Tier 2 dài chắc nằm nghiêng
        px(ctx, 11, 23, 19, 12, skin);
        px(ctx, 13, 22, 15, 3, skinL);
        px(ctx, 15, 23, 10, 3, crest); // Sọc vàng lưng
        px(ctx, 14, 31, 14, 4, belly);

        // Cổ & đầu mỏ vịt gục xuống đất bên phải
        px(ctx, 28, 25, 7, 7, skin);
        px(ctx, 32, 26, 12, 7, skin);
        px(ctx, 39, 28, 5, 4, skinL); // Mỏ vịt
        px(ctx, 33, 31, 10, 2, belly);

        // Mào ống cộng hưởng dài vuốt ngược về trái
        const cLen = isMale ? 11 : 8;
        px(ctx, 34 - cLen, 22, cLen, 4, crest);
        px(ctx, 35 - cLen, 22, cLen - 2, 2, crestL);
        px(ctx, 34 - cLen, 25, cLen - 1, 1, crestD);

        // Mắt nhắm hình > rõ nét
        px(ctx, 35, 28, 2, 1, '#12141c');
        px(ctx, 37, 29, 1, 1, '#12141c');
        px(ctx, 35, 30, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -3 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const atkPush = isAtk ? 4 : 0;

        // Mào ống dài vươn cao phía sau đỉnh đầu (điểm nhận diện ngay từ chính diện!)
        const crestH = isMale ? 8 : 6;
        px(ctx, 21, 9 - crestH + bobY + atkPush, 6, crestH, crest);
        px(ctx, 22, 8 - crestH + bobY + atkPush, 4, crestH - 1, crestL);
        px(ctx, 21, 8 + bobY + atkPush, 6, 2, crestD);

        // Hai chân sau khỏe
        px(ctx, 14, 29 + bobY + legL, 6, 11, skinD);
        px(ctx, 13, 39 + bobY + legL, 8, 3, skin);
        px(ctx, 14, 41 + bobY + legL, 6, 2, hoof);

        px(ctx, 28, 29 + bobY + legR, 6, 11, skinD);
        px(ctx, 27, 39 + bobY + legR, 8, 3, skin);
        px(ctx, 28, 41 + bobY + legR, 6, 2, hoof);

        // Thân Tier 2 bầu đầy chắc khỏe
        px(ctx, 13, 19 + bobY, 22, 15, skin);
        px(ctx, 15, 18 + bobY, 18, 3, skinL);
        px(ctx, 17, 23 + bobY, 14, 10, belly);

        // Hai chân trước mảnh hơn đặt trước ngực
        px(ctx, 11, 25 + bobY + legR * 0.5, 4, 9, skinD);
        px(ctx, 11, 33 + bobY + legR * 0.5, 4, 2, hoof);
        px(ctx, 33, 25 + bobY + legL * 0.5, 4, 9, skinD);
        px(ctx, 33, 33 + bobY + legL * 0.5, 4, 2, hoof);

        // Cổ cao thanh thoát & Đầu mỏ vịt
        px(ctx, 19, 13 + bobY + atkPush, 10, 9, skin);
        px(ctx, 21, 15 + bobY + atkPush, 6, 7, belly);
        px(ctx, 17, 8 + bobY + atkPush, 14, 9, skin);
        px(ctx, 19, 7 + bobY + atkPush, 10, 3, skinL);

        // Mắt hiền hòa
        if (isBlink) {
          px(ctx, 18, 12 + bobY + atkPush, 3, 1, pal.eye);
          px(ctx, 27, 12 + bobY + atkPush, 3, 1, pal.eye);
        } else {
          px(ctx, 18, 11 + bobY + atkPush, 3, 3, pal.eyeWhite);
          px(ctx, 19, 12 + bobY + atkPush, 2, 2, pal.eye);
          px(ctx, 27, 11 + bobY + atkPush, 3, 3, pal.eyeWhite);
          px(ctx, 27, 12 + bobY + atkPush, 2, 2, pal.eye);
        }

        // Mỏ vịt loe tròn phía trước (+15% đặc trưng Hadrosaur)
        px(ctx, 19, 15 + bobY + atkPush, 10, 5, skinL);
        px(ctx, 20, 19 + bobY + atkPush, 8, 2, skinD);
        if (isAtk) {
          // Vệt sóng âm vàng nhạt quanh đỉnh mào khi rống/húc
          px(ctx, 17, 4 + bobY + atkPush, 2, 3, crestL);
          px(ctx, 29, 4 + bobY + atkPush, 2, 3, crestL);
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
        px(ctx, 14, 29 + bobY + legL, 6, 11, skinD);
        px(ctx, 13, 39 + bobY + legL, 8, 3, skin);
        px(ctx, 28, 29 + bobY + legR, 6, 11, skinD);
        px(ctx, 27, 39 + bobY + legR, 8, 3, skin);

        // Thân sau & dải sọc vàng sống lưng nổi bật
        px(ctx, 13, 18 + bobY, 22, 16, skin);
        px(ctx, 15, 17 + bobY, 18, 4, skinL);
        px(ctx, 21, 18 + bobY, 6, 14, crest);
        px(ctx, 22, 18 + bobY, 4, 12, crestL);

        // Cổ & Đầu sau
        px(ctx, 19, 9 + bobY, 10, 10, skin);
        px(ctx, 20, 8 + bobY, 8, 3, skinL);

        // Mào ống dài vuốt ngược về phía người xem (rõ cực kỳ!)
        const crestH = isMale ? 10 : 8;
        px(ctx, 21, 6 + bobY, 6, crestH, crest);
        px(ctx, 22, 5 + bobY, 4, crestH - 1, crestL);
        px(ctx, 21, 6 + crestH - 2 + bobY, 6, 2, crestD);

        // Đuôi bản lớn vuốt xuống dưới
        px(ctx, 19 + tailWag * 0.5, 30 + bobY, 10, 7, skin);
        px(ctx, 20 + tailWag, 36 + bobY, 8, 6, skinD);
        px(ctx, 22 + tailWag, 31 + bobY, 4, 8, crestD);
        px(ctx, 22 + tailWag, 40 + bobY, 4, 4, skinDeep);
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
      const atkY = isAtk ? 4 : 0;
      const tailLift = isAtk ? -2 : (isBlink ? -1 : (isWalkA ? 1 : isWalkB ? -1 : 0));

      // Chân sau (bên xa) & Chân trước (bên xa)
      px(ctx, 16 - stride * 0.6, 28 + bobY, 6, 7, skinDeep);
      px(ctx, 15 - stride, 34 + bobY, 4, 7, skinD);
      px(ctx, 14 - stride, 40 + bobY, 7, 2, hoof);
      px(ctx, 27 + stride * 0.5, 29 + bobY, 4, 9, skinDeep);
      px(ctx, 27 + stride * 0.5, 37 + bobY, 4, 2, hoof);

      // Đuôi bản lớn cân bằng dài về bên trái
      px(ctx, 1, 24 + bobY + tailLift, 7, 4, skinD);
      px(ctx, 6, 21 + bobY + tailLift * 0.6, 10, 7, skin);
      px(ctx, 8, 21 + bobY + tailLift * 0.6, 7, 2, crestD);
      px(ctx, 5, 26 + bobY + tailLift * 0.8, 9, 2, skinDeep);

      // Thân Tier 2 thon dài nhưng đầy đặn (có yên lưng tự nhiên cho saddleAnchor)
      px(ctx, 13, 19 + bobY, 18, 13, skin);
      px(ctx, 15, 18 + bobY, 14, 3, skinL);
      // Dải sọc hổ phách nổi bật dọc sống lưng
      px(ctx, 15, 19 + bobY, 13, 3, crest);
      px(ctx, 17, 19 + bobY, 9, 1, crestL);
      // Bụng sáng kem
      px(ctx, 17, 29 + bobY, 13, 3, belly);

      // Chân sau (bên gần — đùi cơ bắp khỏe)
      px(ctx, 17 + stride * 0.5, 25 + bobY, 7, 9, skin);
      px(ctx, 18 + stride, 33 + bobY, 5, 8, skinL);
      px(ctx, 18 + stride, 40 + bobY, 7, 2, hoof);

      // Chân trước (bên gần — vươn nhẹ khi chạy/húc)
      const fLeg = -stride * 0.6;
      px(ctx, 27 + fLeg, 27 + bobY, 4, 11, skin);
      px(ctx, 28 + fLeg, 28 + bobY, 2, 8, skinL);
      px(ctx, 27 + fLeg, 37 + bobY, 5, 2, hoof);

      // Cổ cong thanh thoát chữ S
      px(ctx, 27 + atkX * 0.4, 14 + bobY + atkY * 0.6, 6, 11, skin);
      px(ctx, 29 + atkX * 0.4, 16 + bobY + atkY * 0.6, 4, 9, belly);

      // Đầu Hadrosaur & Mỏ Vịt đặc trưng
      px(ctx, 29 + atkX, 9 + bobY + atkY, 10, 8, skin);
      px(ctx, 31 + atkX, 8 + bobY + atkY, 7, 2, skinL);
      // Mõm mỏ vịt loe bo tròn phía trước
      px(ctx, 38 + atkX, 11 + bobY + atkY, 6, 5, skinL);
      px(ctx, 39 + atkX, 15 + bobY + atkY, 5, 2, skinD);
      px(ctx, 33 + atkX, 15 + bobY + atkY, 7, 2, belly);

      // MÀO ỐNG CỘNG HƯỞNG VUỐT DÀI VỀ SAU (+15% kích thước — nhận diện ngay ở 6 inch!)
      const cLen = isMale ? 13 : 10;
      px(ctx, 33 - cLen + atkX, 5 + bobY + atkY, cLen, 4, crest);
      px(ctx, 34 - cLen + atkX, 5 + bobY + atkY, cLen - 2, 2, crestL);
      px(ctx, 33 - cLen + atkX, 8 + bobY + atkY, cLen - 1, 1, crestD);
      // Khớp nối mào vào đỉnh trán
      px(ctx, 31 + atkX, 7 + bobY + atkY, 5, 3, crest);
      if (isMale) {
        // Đầu mút mào uốn nhẹ sáng rực cho con Đực
        px(ctx, 31 - cLen + atkX, 4 + bobY + atkY, 3, 2, crestL);
      }

      // Mắt hiền sáng rõ
      if (isBlink) {
        px(ctx, 34 + atkX, 12 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 34 + atkX, 11 + bobY + atkY, 3, 3, pal.eyeWhite);
        px(ctx, 35 + atkX, 12 + bobY + atkY, 2, 2, pal.eye);
      }

      // Vệt sáng cộng hưởng khi tấn công / rống cảnh báo
      if (isAtk) {
        px(ctx, 43 + atkX, 11 + bobY + atkY, 2, 3, crestL);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[PARASAUR_MODEL.id] = PARASAUR_MODEL;
})();