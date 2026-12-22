/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #15 (Đợt 3)
 * Loài: Ankylosaurus (id: 'ankylosaurus') — Hệ Cạn | Tier 2+ (Pháo Đài Đập Đá/Quặng HP 320, Cleave Chùy Đuôi)
 * Đặt file tại: data/models/model_ankylosaurus.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: Pháo đài giáp thấp rộng như xe ủi đất bọc mai đá xám nâu (#8f7e6b) phủ hàng gai xương
 *   màu ngà (#e0c9a4), đầu tam giác bọc giáp có 4 sừng góc má/trán, và **chùy xương đập đá khổng lồ ở chóp đuôi
 *   (+15% điểm nhấn)** vung đập tạo vệt sáng Cleave cực rõ khi tấn công (attack), viền đen 1px tách nền.
 * - Chi tiết giới tính: Con Đực (♂) chùy đuôi to nặng hơn + hàng gai giáp hông & sừng góc đầu nhọn dài hơn;
 *   Con Cái (♀) mai giáp bo gọn mượt với chùy đuôi chắc vừa.
 * - Đầy đủ touchRadius (44px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor cho 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const ANKYLOSAURUS_MODEL = {
    id: 'ankylosaurus',
    name: 'Ankylosaurus',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 70,
    displayH: 70,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2+ thân rộng chắc, bán kính chạm rộng ~25%)
    touchRadius: 44,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -28 },
      left:  { x: -21, y: -23 },
      right: { x: 21,  y: -23 }
    },
    // Điểm yên cưỡi trên mặt mai giáp phẳng giữa lưng chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -24 },
      up:    { x: 0,  y: -24 },
      left:  { x: 1,  y: -24 },
      right: { x: -1, y: -24 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -26 },
      left:  { x: -26, y: -18 },
      right: { x: 26,  y: -18 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -27 },
      left:  { x: -27, y: -18 },
      right: { x: 27,  y: -18 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const armor = pal.base;         // Đá xám nâu bọc giáp (#8f7e6b hoặc màu đột biến/nguyên tố)
      const armorD = pal.dark;        // Bóng mai giáp đậm
      const armorDeep = pal.deep;     // Khe tấm giáp & bóng gầm sâu
      const armorL = pal.light;       // Highlight gờ giáp sáng
      const belly = pal.belly;        // Bụng sáng cát
      const bone = pal.accent;        // Gai giáp & chùy đuôi xương ngà (#e0c9a4)
      const boneD = pal.accentDark;   // Bóng chùy xương
      const boneL = '#fff7e6';        // Đỉnh gai & mặt đập sáng bóng
      const hoof = '#332d28';         // Móng trụ ngắn chắc
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ nghiêng sang bên, mai giáp đầy gai xương dựng lên trên, chùy đuôi nặng nằm bẹt, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Chùy đuôi xương nặng nằm bẹt bên trái
        px(ctx, 1, 27, 8, 7, bone);
        px(ctx, 2, 28, 5, 3, boneL);
        px(ctx, 8, 29, 6, 4, armorD);

        // 4 chân trụ ngắn duỗi ngang sát đất
        px(ctx, 13, 35, 8, 4, armorD);
        px(ctx, 19, 36, 3, 3, hoof);
        px(ctx, 24, 35, 8, 4, armorD);
        px(ctx, 30, 36, 3, 3, hoof);

        // Mai giáp rộng phủ gai nằm nghiêng
        px(ctx, 11, 21, 21, 15, armor);
        px(ctx, 13, 19, 17, 4, armorL);
        px(ctx, 14, 32, 16, 4, belly);
        // Hàng gai xương trên sống mai
        const spH = isMale ? 4 : 3;
        px(ctx, 14, 20 - spH, 3, spH, bone);
        px(ctx, 20, 19 - spH, 4, spH, bone);
        px(ctx, 26, 20 - spH, 3, spH, bone);

        // Đầu tam giác bọc giáp & sừng góc gục xuống đất bên phải
        px(ctx, 31, 25, 11, 9, armor);
        px(ctx, 30, 23, 4, 3, bone); // Sừng góc trên đầu
        px(ctx, 39, 29, 4, 4, armorD); // Mỏ ngắn

        // Mắt nhắm hình > rõ nét
        px(ctx, 35, 27, 2, 1, '#12141c');
        px(ctx, 37, 28, 1, 1, '#12141c');
        px(ctx, 35, 29, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);

        // Chùy đuôi vung mạnh sang bên phải khi đập (Attack Cleave!)
        if (isAtk) {
          px(ctx, 34, 21 + bobY, 6, 5, armorD);
          px(ctx, 38, 17 + bobY, 9, 11, bone);
          px(ctx, 40, 18 + bobY, 5, 4, boneL);
          px(ctx, 39, 25 + bobY, 7, 3, boneD);
          px(ctx, 46, 15 + bobY, 2, 14, '#ffffff'); // Vệt đập chùy xương
        }

        // Hai chân sau trụ ngắn phía sau
        px(ctx, 10, 30 + bobY + legR * 0.5, 6, 10, armorDeep);
        px(ctx, 32, 30 + bobY + legL * 0.5, 6, 10, armorDeep);

        // Mai giáp vòm rộng kiên cố như pháo đài + Gai xương 2 bên hông (+15% silhouette!)
        px(ctx, 9, 16 + bobY, 30, 18, armor);
        px(ctx, 13, 14 + bobY, 22, 4, armorL);
        px(ctx, 12, 20 + bobY, 24, 2, armorDeep); // Đường khớp giáp
        px(ctx, 12, 26 + bobY, 24, 2, armorDeep);
        // Hàng gai xương trên đỉnh & hai bên rìa mai
        const spW = isMale ? 4 : 3;
        px(ctx, 15, 11 + bobY, 4, 4, bone);
        px(ctx, 29, 11 + bobY, 4, 4, bone);
        px(ctx, 22, 10 + bobY, 4, 5, boneL);
        px(ctx, 9 - spW, 19 + bobY, spW, 3, bone);
        px(ctx, 9 - spW, 25 + bobY, spW, 3, bone);
        px(ctx, 39, 19 + bobY, spW, 3, bone);
        px(ctx, 39, 25 + bobY, spW, 3, bone);

        // Hai chân trước thấp chắc nịch
        px(ctx, 11, 31 + bobY + legL, 7, 10, armor);
        px(ctx, 11, 39 + bobY + legL, 7, 3, hoof);
        px(ctx, 30, 31 + bobY + legR, 7, 10, armor);
        px(ctx, 30, 39 + bobY + legR, 7, 3, hoof);

        // Đầu tam giác bọc giáp + 4 sừng góc đặc trưng Ankylosaurus
        px(ctx, 16, 21 + bobY, 16, 12, armor);
        px(ctx, 18, 20 + bobY, 12, 3, armorL);
        // 4 sừng góc trên & dưới 2 bên má
        px(ctx, 13, 20 + bobY, 4, 3, bone);
        px(ctx, 31, 20 + bobY, 4, 3, bone);
        px(ctx, 14, 27 + bobY, 3, 3, boneD);
        px(ctx, 31, 27 + bobY, 3, 3, boneD);

        // Mắt trầm tĩnh dưới mí giáp
        if (isBlink) {
          px(ctx, 18, 25 + bobY, 3, 1, pal.eye);
          px(ctx, 27, 25 + bobY, 3, 1, pal.eye);
        } else {
          px(ctx, 18, 24 + bobY, 3, 2, pal.eyeWhite);
          px(ctx, 19, 24 + bobY, 2, 2, pal.eye);
          px(ctx, 27, 24 + bobY, 3, 2, pal.eyeWhite);
          px(ctx, 27, 24 + bobY, 2, 2, pal.eye);
        }
        // Mỏ ngắn ăn cỏ
        px(ctx, 20, 29 + bobY, 8, 4, armorD);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const clubSwing = isAtk ? 9 : (isWalkA ? -2 : isWalkB ? 2 : (isBlink ? 1 : 0));

        // Hai chân sau trụ ngắn
        px(ctx, 11, 29 + bobY + legL, 7, 11, armorD);
        px(ctx, 11, 39 + bobY + legL, 7, 3, hoof);
        px(ctx, 30, 29 + bobY + legR, 7, 11, armorD);
        px(ctx, 30, 39 + bobY + legR, 7, 3, hoof);

        // Mai giáp rộng phủ các hàng gai xương đối xứng
        px(ctx, 9, 12 + bobY, 30, 21, armor);
        px(ctx, 13, 11 + bobY, 22, 4, armorL);
        px(ctx, 11, 17 + bobY, 26, 2, armorDeep);
        px(ctx, 11, 23 + bobY, 26, 2, armorDeep);
        px(ctx, 11, 29 + bobY, 26, 2, armorDeep);
        // Gai dọc hai bên hông & sống lưng
        const spW = isMale ? 4 : 3;
        px(ctx, 9 - spW, 15 + bobY, spW, 3, bone);
        px(ctx, 9 - spW, 22 + bobY, spW, 3, bone);
        px(ctx, 39, 15 + bobY, spW, 3, bone);
        px(ctx, 39, 22 + bobY, spW, 3, bone);
        px(ctx, 22, 13 + bobY, 4, 3, boneL);
        px(ctx, 22, 20 + bobY, 4, 3, boneL);
        px(ctx, 22, 26 + bobY, 4, 3, boneL);

        // ĐUÔI + CHÙY XƯƠNG ĐẬP ĐÁ KHỔNG LỒ (+15% vũ khí — quật ngang khi attack!)
        const cW = isMale ? 12 : 10;
        px(ctx, 21 + clubSwing * 0.4, 31 + bobY, 6, 7, armorD);
        px(ctx, 24 - cW / 2 + clubSwing, 36 + bobY, cW, 9, bone);
        px(ctx, 24 - cW / 2 + 2 + clubSwing, 37 + bobY, cW - 4, 4, boneL);
        px(ctx, 24 - cW / 2 + 1 + clubSwing, 42 + bobY, cW - 2, 3, boneD);
        if (isAtk) {
          px(ctx, 24 + cW / 2 + clubSwing + 1, 35 + bobY, 2, 10, '#ffffff');
        }
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 3 : isWalkB ? -3 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      const clubLift = isAtk ? -11 : (isBlink ? -1 : (isWalkA ? 1 : isWalkB ? -1 : 0));

      // Hai chân bên xa (ngắn, dày, màu tối sâu)
      px(ctx, 16 - stride * 0.6, 30 + bobY, 6, 10, armorDeep);
      px(ctx, 16 - stride * 0.6, 39 + bobY, 7, 3, hoof);
      px(ctx, 28 + stride * 0.6, 30 + bobY, 6, 10, armorDeep);
      px(ctx, 28 + stride * 0.6, 39 + bobY, 7, 3, hoof);

      // ĐUÔI + CHÙY XƯƠNG ĐẬP ĐÁ KHỔNG LỒ (+15% vũ khí — vung cao đập xuống khi attack!)
      const cSize = isMale ? 10 : 8;
      px(ctx, 6, 25 + bobY + clubLift * 0.6, 9, 5, armorD);
      px(ctx, 1, 22 + bobY + clubLift, cSize, cSize - 1, bone);
      px(ctx, 2, 23 + bobY + clubLift, cSize - 4, 3, boneL);
      px(ctx, 2, 22 + cSize - 3 + bobY + clubLift, cSize - 2, 2, boneD);
      if (isAtk) {
        // Vệt đập chùy xương tạo chấn động cực rõ trên màn hình nhỏ!
        px(ctx, 0, 11 + bobY + clubLift, 2, 11, '#ffffff');
        px(ctx, 2, 10 + bobY + clubLift, 6, 2, '#ffffff');
      }

      // MAI GIÁP PHÁO ĐÀI THẤP RỘNG + HÀNG GAI XƯƠNG LƯNG & HÔNG
      px(ctx, 12, 18 + bobY, 24, 15, armor);
      px(ctx, 15, 16 + bobY, 18, 4, armorL);
      // Tấm giáp phân khúc rõ nét
      px(ctx, 17, 18 + bobY, 2, 11, armorDeep);
      px(ctx, 23, 18 + bobY, 2, 11, armorDeep);
      px(ctx, 29, 18 + bobY, 2, 11, armorDeep);
      px(ctx, 15, 30 + bobY, 18, 3, belly);

      // Hàng gai xương trên đỉnh mai & rìa hông
      const spH = isMale ? 5 : 4;
      px(ctx, 15, 17 - spH + bobY, 3, spH, bone);
      px(ctx, 21, 15 - spH + bobY, 4, spH + 1, bone);
      px(ctx, 22, 15 - spH + bobY, 2, 2, boneL);
      px(ctx, 28, 17 - spH + bobY, 3, spH, bone);
      // Gai hông nằm ngang
      px(ctx, 14, 24 + bobY, 4, 3, boneD);
      px(ctx, 20, 24 + bobY, 4, 3, bone);
      px(ctx, 26, 24 + bobY, 4, 3, boneD);

      // Hai chân bên gần (ngắn, to chắc như xe ủi)
      px(ctx, 14 + stride * 0.6, 28 + bobY, 7, 12, armor);
      px(ctx, 15 + stride * 0.6, 29 + bobY, 4, 6, armorL);
      px(ctx, 14 + stride * 0.6, 39 + bobY, 8, 3, hoof);

      px(ctx, 26 - stride * 0.6, 28 + bobY, 7, 12, armor);
      px(ctx, 27 - stride * 0.6, 29 + bobY, 4, 6, armorL);
      px(ctx, 26 - stride * 0.6, 39 + bobY, 8, 3, hoof);

      // ĐẦU TAM GIÁC BỌC GIÁP + SỪNG GÓC MÁ/TRÁN
      px(ctx, 34, 21 + bobY, 11, 9, armor);
      px(ctx, 36, 20 + bobY, 7, 3, armorL);
      // Sừng góc trán & sừng góc má vuốt ngược
      px(ctx, 33, 18 + bobY, isMale ? 5 : 4, 3, bone);
      px(ctx, 34, 28 + bobY, 4, 3, boneD);
      // Mỏ ngắn ăn cỏ
      px(ctx, 43, 25 + bobY, 3, 4, armorD);

      // Mắt
      if (isBlink) {
        px(ctx, 39, 24 + bobY, 3, 1, pal.eye);
      } else {
        px(ctx, 39, 23 + bobY, 3, 2, pal.eyeWhite);
        px(ctx, 40, 23 + bobY, 2, 2, pal.eye);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[ANKYLOSAURUS_MODEL.id] = ANKYLOSAURUS_MODEL;
})();