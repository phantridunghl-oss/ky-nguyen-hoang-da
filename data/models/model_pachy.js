/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #04 (Đợt 1)
 * Loài: Pachy (id: 'pachy') — Hệ Cạn | Tier 1 | Herbivore | Húc đầu sọ vòm (Defensive Herd)
 * Đặt file tại: data/models/model_pachy.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: Vòm sọ xương màu kem ngà khổng lồ (+15% tỷ lệ điểm nhấn) viền gai xương quanh vành,
 *   thân ăn cỏ 2 chân mập chắc khỏe hơn Compy/Dilo, đuôi dày cứng giữ thăng bằng,
 *   tư thế tấn công (attack) chúi ngang thân lao đầu húc sọ cực rõ trên màn hình 6 inch, viền đen 1px tách nền.
 * - Chi tiết giới tính: Con Đực (♂) vòm sọ dày cao + vành gai xương nhô rõ; Con Cái (♀) vòm sọ gọn mượt hơn.
 * - Đầy đủ touchRadius, headAnchor, saddleAnchor, mouthAnchor cho 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const PACHY_MODEL = {
    id: 'pachy',
    name: 'Pachy',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 56,
    displayH: 56,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (rộng hơn thân ~25% để chạm chọn / ghim Ống nhòm mượt)
    touchRadius: 35,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -27 },
      left:  { x: -13, y: -25 },
      right: { x: 13,  y: -25 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -16 },
      up:    { x: 0,  y: -16 },
      left:  { x: -1, y: -16 },
      right: { x: 1,  y: -16 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -24 },
      left:  { x: -19, y: -19 },
      right: { x: 19,  y: -19 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hide = pal.base;          // Nâu đất ấm (#c48f5a hoặc màu đột biến/nguyên tố)
      const hideD = pal.dark;         // Bóng da đậm
      const hideDeep = pal.deep;      // Sọc lưng / mảng sẫm
      const hideL = pal.light;        // Highlight sống lưng
      const belly = pal.belly;        // Bụng sáng cát
      const dome = pal.accent;        // Vòm sọ xương kem ngà (#f5dfb8)
      const domeD = pal.accentDark;   // Vành bóng dưới vòm sọ
      const domeL = pal.accentLight;  // Bóng loáng đỉnh vòm sọ
      const hoof = '#4a382b';         // Móng guốc tối chắc khỏe
      const isMale = pal.gender === 'male';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Ngã nghiêng hẳn sang bên, vòm sọ nặng gục xuống đất, chân duỗi ngang, mắt nhắm U/>
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi dày nằm ngang bên trái
        px(ctx, 4, 29, 10, 5, hideD);
        px(ctx, 6, 28, 8, 3, hide);

        // Chân sau mập duỗi ngang sát đất
        px(ctx, 15, 35, 9, 4, hideD);
        px(ctx, 22, 37, 4, 2, hoof);
        px(ctx, 12, 33, 6, 4, hideDeep);

        // Thân ăn cỏ chắc nịch nằm nghiêng
        px(ctx, 12, 23, 18, 12, hide);
        px(ctx, 14, 22, 14, 3, hideL);
        px(ctx, 16, 24, 3, 4, hideDeep);
        px(ctx, 22, 24, 3, 4, hideDeep);
        px(ctx, 15, 31, 13, 4, belly);

        // Tay trước nhỏ buông lơi
        px(ctx, 26, 33, 4, 2, hideD);

        // Đầu & Vòm sọ xương lớn gục xuống đất bên phải
        px(ctx, 29, 25, 13, 9, hide);
        px(ctx, 32, 32, 9, 2, belly);
        // Vòm sọ kem ngà lớn nổi bật
        px(ctx, 31, 21, 11, 6, dome);
        px(ctx, 33, 21, 7, 2, domeL);
        px(ctx, 31, 26, 10, 1, domeD);
        if (isMale) {
          px(ctx, 29, 22, 2, 2, domeD); // Gai vành sau con đực
          px(ctx, 30, 24, 2, 2, dome);
        }

        // Mắt nhắm chữ > / U rõ nét
        px(ctx, 34, 28, 2, 1, '#12141c');
        px(ctx, 36, 29, 1, 1, '#12141c');
        px(ctx, 34, 30, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const ramDrop = isAtk ? 5 : 0; // Hạ thấp đầu lao thẳng vào mục tiêu khi húc!

        // Đuôi dày nhô nhẹ sau hông
        const tailSway = isWalkA ? -1 : isWalkB ? 1 : 0;
        px(ctx, 21 + tailSway, 16 + bobY, 6, 6, hideD);

        // Hai chân sau cơ bắp vững chãi
        px(ctx, 14, 30 + bobY + legL, 6, 10, hideD);
        px(ctx, 13, 39 + bobY + legL, 8, 3, hide);
        px(ctx, 14, 41 + bobY + legL, 6, 2, hoof);

        px(ctx, 28, 30 + bobY + legR, 6, 10, hideD);
        px(ctx, 27, 39 + bobY + legR, 8, 3, hide);
        px(ctx, 28, 41 + bobY + legR, 6, 2, hoof);

        // Thân tròn chắc khỏe
        px(ctx, 13, 20 + bobY, 22, 14, hide);
        px(ctx, 15, 19 + bobY, 18, 3, hideL);
        px(ctx, 17, 25 + bobY, 14, 8, belly);

        // Hai tay trước nhỏ gọn ép thân
        px(ctx, 11, 25 + bobY, 3, 5, hideD);
        px(ctx, 34, 25 + bobY, 3, 5, hideD);

        // Đầu & Mõm ngắn
        px(ctx, 16, 11 + bobY + ramDrop, 16, 10, hide);
        px(ctx, 19, 17 + bobY + ramDrop, 10, 4, belly);

        // VÒM SỌ XƯƠNG KHỔNG LỒ (+15% điểm nhấn — khi húc gần như phủ kín mặt trước!)
        const domeH = isMale ? 8 : 7;
        px(ctx, 15, 12 - domeH + bobY + ramDrop, 18, domeH, dome);
        px(ctx, 17, 11 - domeH + bobY + ramDrop, 14, 3, domeL);
        px(ctx, 16, 11 + bobY + ramDrop, 16, 2, domeD);
        // Vành gai xương 2 bên rìa sọ
        px(ctx, 13, 9 + bobY + ramDrop, 3, 3, domeD);
        px(ctx, 32, 9 + bobY + ramDrop, 3, 3, domeD);
        if (isMale) {
          px(ctx, 12, 7 + bobY + ramDrop, 3, 2, domeL);
          px(ctx, 33, 7 + bobY + ramDrop, 3, 2, domeL);
        }

        // Mắt hiền nhưng kiên nghị (nheo lại khi lao đầu húc)
        if (isBlink || isAtk) {
          px(ctx, 17, 15 + bobY + ramDrop, 3, 1, pal.eye);
          px(ctx, 28, 15 + bobY + ramDrop, 3, 1, pal.eye);
        } else {
          px(ctx, 17, 14 + bobY + ramDrop, 3, 3, pal.eyeWhite);
          px(ctx, 18, 15 + bobY + ramDrop, 2, 2, pal.eye);
          px(ctx, 28, 14 + bobY + ramDrop, 3, 3, pal.eyeWhite);
          px(ctx, 28, 15 + bobY + ramDrop, 2, 2, pal.eye);
        }

        // Mỏ/mõm ăn cỏ ngắn
        px(ctx, 21, 18 + bobY + ramDrop, 6, 3, hideD);
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -1 : isWalkB ? 1 : (isBlink ? 1 : 0);

        // Hai chân sau
        px(ctx, 14, 30 + bobY + legL, 6, 10, hideD);
        px(ctx, 13, 39 + bobY + legL, 8, 3, hide);
        px(ctx, 28, 30 + bobY + legR, 6, 10, hideD);
        px(ctx, 27, 39 + bobY + legR, 8, 3, hide);

        // Thân sau chắc nịch có sọc ngang đất đậm
        px(ctx, 13, 18 + bobY, 22, 15, hide);
        px(ctx, 15, 17 + bobY, 18, 4, hideL);
        px(ctx, 15, 22 + bobY, 18, 2, hideDeep);
        px(ctx, 15, 27 + bobY, 18, 2, hideDeep);

        // Đỉnh vòm sọ & vành gai phía sau đầu
        const domeY = isAtk ? 9 : 6;
        px(ctx, 16, domeY + bobY, 16, 10, dome);
        px(ctx, 18, domeY - 1 + bobY, 12, 3, domeL);
        px(ctx, 16, domeY + 8 + bobY, 16, 3, domeD);
        // Hàng gai xương sau gáy
        px(ctx, 14, domeY + 6 + bobY, 3, 3, dome);
        px(ctx, 31, domeY + 6 + bobY, 3, 3, dome);
        if (isMale) {
          px(ctx, 19, domeY + 9 + bobY, 2, 2, domeL);
          px(ctx, 23, domeY + 9 + bobY, 2, 2, domeL);
          px(ctx, 27, domeY + 9 + bobY, 2, 2, domeL);
        }

        // Đuôi dày cứng phía dưới
        px(ctx, 19 + tailWag, 29 + bobY, 10, 7, hide);
        px(ctx, 20 + tailWag, 35 + bobY, 8, 6, hideD);
        px(ctx, 22 + tailWag, 39 + bobY, 4, 4, hideDeep);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(48, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 3 : isWalkB ? -3 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      // Khi attack: chúi thấp đầu xuống ngang trục thân để HÚC SỌ (Ram Charge)
      const atkX = isAtk ? 5 : 0;
      const atkY = isAtk ? 7 : 0;
      const tailLift = isAtk ? -2 : (isBlink ? -1 : 0);

      // Chân sau (bên xa — màu đậm)
      px(ctx, 17 - stride * 0.6, 28 + bobY, 6, 6, hideDeep);
      px(ctx, 16 - stride, 33 + bobY, 4, 7, hideD);
      px(ctx, 15 - stride, 39 + bobY, 7, 2, hideD);
      px(ctx, 20 - stride, 40 + bobY, 3, 2, hoof);

      // Đuôi dày thẳng cứng giữ thăng bằng khi lao húc
      px(ctx, 2, 23 + bobY + tailLift, 8, 4, hideD);
      px(ctx, 7, 21 + bobY + tailLift * 0.6, 9, 6, hide);
      px(ctx, 9, 21 + bobY + tailLift * 0.6, 5, 2, hideL);
      px(ctx, 6, 25 + bobY + tailLift * 0.8, 8, 2, hideDeep);

      // Thân ăn cỏ chắc nịch (dày hơn Compy/Dilo rõ rệt)
      px(ctx, 13, 19 + bobY, 17, 13, hide);
      px(ctx, 15, 17 + bobY, 13, 4, hideL);
      px(ctx, 17, 19 + bobY, 3, 6, hideDeep);
      px(ctx, 23, 19 + bobY, 3, 6, hideDeep);
      px(ctx, 17, 28 + bobY, 12, 4, belly);

      // Chân trước (bên gần — đùi to khỏe)
      px(ctx, 18 + stride * 0.5, 25 + bobY, 7, 8, hide);
      px(ctx, 19 + stride, 32 + bobY, 5, 8, hideL);
      px(ctx, 19 + stride, 39 + bobY, 7, 2, hide);
      px(ctx, 24 + stride, 39 + bobY, 3, 2, hoof);

      // Tay trước nhỏ gọn
      px(ctx, 27, 26 + bobY, 4, 3, hideD);
      px(ctx, 30, 27 + bobY, 3, 2, hide);

      // Cổ lực lưỡng & Đầu (chúi hẳn ra trước khi Húc sọ!)
      px(ctx, 26 + atkX * 0.4, 15 + bobY + atkY * 0.6, 7, 8, hide);
      px(ctx, 28 + atkX * 0.4, 18 + bobY + atkY * 0.6, 5, 5, belly);
      px(ctx, 28 + atkX, 11 + bobY + atkY, 12, 8, hide);
      px(ctx, 33 + atkX, 17 + bobY + atkY, 7, 2, belly);

      // VÒM SỌ XƯƠNG KHỔNG LỒ (+15% điểm nhấn nhận diện tức thì)
      const domeH = isMale ? 7 : 6;
      px(ctx, 27 + atkX, 12 - domeH + bobY + atkY, 13, domeH, dome);
      px(ctx, 29 + atkX, 11 - domeH + bobY + atkY, 9, 3, domeL);
      px(ctx, 27 + atkX, 11 + bobY + atkY, 12, 2, domeD);
      // Vành gai xương sau gáy đặc trưng Pachycephalosaurus
      px(ctx, 25 + atkX, 9 + bobY + atkY, 3, 3, domeD);
      px(ctx, 26 + atkX, 11 + bobY + atkY, 3, 2, dome);
      if (isMale) {
        px(ctx, 24 + atkX, 7 + bobY + atkY, 3, 2, domeL);
        px(ctx, 24 + atkX, 10 + bobY + atkY, 2, 2, domeL);
      }

      // Mắt (nheo tập trung khi lao đầu húc)
      if (isBlink || isAtk) {
        px(ctx, 33 + atkX, 14 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 33 + atkX, 13 + bobY + atkY, 3, 3, pal.eyeWhite);
        px(ctx, 34 + atkX, 14 + bobY + atkY, 2, 2, pal.eye);
      }

      // Mõm ngắn ăn cỏ & vệt sáng lực húc trước trán khi attack
      px(ctx, 38 + atkX, 14 + bobY + atkY, 4, 4, hideD);
      if (isAtk) {
        // Vệt sáng va chạm mảnh trên đỉnh trán sọ
        px(ctx, 39 + atkX, 8 + bobY + atkY, 2, 4, '#ffffff');
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[PACHY_MODEL.id] = PACHY_MODEL;
})();