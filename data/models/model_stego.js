/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #14 (Đợt 3)
 * Loài: Stegosaurus (id: 'stego') — Hệ Cạn | Tier 2+ (Cưỡi Tank Giáp Gai, Cleave Quật Đuôi Gai)
 * Đặt file tại: data/models/model_stego.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 48x48 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 288x192px Offscreen Sheet (~220KB RAM).
 * - Silhouette đặc trưng: Lưng uốn vòm cao (hông sau cao hơn vai trước chuẩn Stegosaurus), **2 hàng vảy giáp
 *   hình thoi màu cam rực (#f08a35) dựng cao dọc sống lưng (+15% điểm nhấn)**, **chùm 4 gai đuôi Thagomizer
 *   trắng ngà sắc bén** quất vòng cung sáng lóe khi tấn công (attack cleave), đầu nhỏ cổ thấp, viền đen 1px.
 * - Chi tiết giới tính: Con Đực (♂) hàng vảy lưng thoi cao nhọn rực sáng + 4 gai đuôi dài hơn;
 *   Con Cái (♀) hàng vảy thấp bo gọn thanh hơn.
 * - Đầy đủ touchRadius (44px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor cho 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const STEGO_MODEL = {
    id: 'stego',
    name: 'Stegosaurus',
    habitat: 'land',
    frameW: 48,
    frameH: 48,
    displayW: 70,
    displayH: 70,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2+ thân lớn, bán kính chạm rộng ~25%)
    touchRadius: 44,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -30 },
      left:  { x: -22, y: -23 },
      right: { x: 22,  y: -23 }
    },
    // Điểm yên cưỡi đặt gọn giữa khe 2 hàng vảy lưng chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 1,  y: -27 },
      right: { x: -1, y: -27 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -18 },
      up:    { x: 0,   y: -27 },
      left:  { x: -27, y: -19 },
      right: { x: 27,  y: -19 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -28 },
      left:  { x: -28, y: -19 },
      right: { x: 28,  y: -19 }
    },

    /**
     * Vẽ 1 frame vào cell 48x48 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hide = pal.base;          // Xanh rêu đậm (#6ba346 hoặc màu đột biến/nguyên tố)
      const hideD = pal.dark;         // Bóng da đậm
      const hideDeep = pal.deep;      // Sọc hông & bóng sâu
      const hideL = pal.light;        // Highlight sống lưng
      const belly = pal.belly;        // Bụng sáng kem
      const plate = pal.accent;       // Vảy giáp hình thoi màu cam rực (#f08a35)
      const plateD = pal.accentDark;  // Gốc vảy cam đậm
      const plateL = pal.accentLight; // Đỉnh vảy cam vàng sáng
      const spike = '#f5eedc';        // 4 gai đuôi Thagomizer trắng ngà sắc
      const hoof = '#343b2a';         // Móng trụ tối
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ nghiêng hẳn sang bên, hàng vảy thoi cam xòe nổi bật dọc lưng, đuôi gai gác sát đất, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(48, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi gai Thagomizer nằm ngang bên trái
        px(ctx, 2, 29, 10, 4, hideD);
        px(ctx, 3, 25, 2, 4, spike);
        px(ctx, 6, 25, 2, 4, spike);
        px(ctx, 3, 33, 2, 3, spike);

        // 4 chân trụ nặng duỗi ngang sát đất
        px(ctx, 11, 35, 9, 5, hideD);
        px(ctx, 18, 37, 4, 3, hoof);
        px(ctx, 24, 35, 8, 4, hideD);
        px(ctx, 30, 37, 4, 2, hoof);

        // Hàng vảy lưng cam hình thoi xòe phía trên thân
        const pH = isMale ? 7 : 5;
        px(ctx, 11, 22 - pH, 5, pH, plate);
        px(ctx, 17, 20 - pH, 6, pH + 1, plate);
        px(ctx, 19, 20 - pH, 2, 2, plateL);
        px(ctx, 24, 21 - pH, 5, pH, plate);

        // Thân vòm lớn nằm nghiêng
        px(ctx, 9, 22, 22, 14, hide);
        px(ctx, 12, 20, 16, 4, hideL);
        px(ctx, 13, 32, 15, 4, belly);

        // Cổ nhỏ & đầu nhỏ gục xuống đất bên phải
        px(ctx, 30, 27, 6, 6, hide);
        px(ctx, 35, 28, 9, 6, hide);
        px(ctx, 37, 32, 6, 2, belly);

        // Mắt nhắm hình > rõ nét
        px(ctx, 38, 29, 2, 1, '#12141c');
        px(ctx, 40, 30, 1, 1, '#12141c');
        px(ctx, 38, 31, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);

        // 2 hàng vảy lưng thoi màu cam xếp so le vươn cao sau lưng (+15% điểm nhấn!)
        const pH = isMale ? 10 : 8;
        px(ctx, 15, 16 - pH + bobY, 6, pH, plate);
        px(ctx, 17, 15 - pH + bobY, 2, 3, plateL);
        px(ctx, 27, 16 - pH + bobY, 6, pH, plate);
        px(ctx, 29, 15 - pH + bobY, 2, 3, plateL);
        px(ctx, 20, 13 - pH + bobY, 8, pH + 2, plate);
        px(ctx, 22, 12 - pH + bobY, 4, 3, plateL);
        px(ctx, 20, 14 + bobY, 8, 2, plateD);

        // Đuôi gai vung mạnh sang bên phải khi attack (Cleave!)
        if (isAtk) {
          px(ctx, 34, 22 + bobY, 10, 6, hide);
          px(ctx, 38, 17 + bobY, 3, 6, spike);
          px(ctx, 42, 19 + bobY, 3, 6, spike);
          px(ctx, 40, 27 + bobY, 3, 5, spike);
          px(ctx, 45, 18 + bobY, 2, 10, '#ffffff'); // Vệt quật đuôi gai
        }

        // Hai chân sau cao hơn ở phía sau
        px(ctx, 11, 27 + bobY + legR * 0.5, 6, 13, hideDeep);
        px(ctx, 31, 27 + bobY + legL * 0.5, 6, 13, hideDeep);

        // Thân vòm dày chắc khỏe
        px(ctx, 12, 16 + bobY, 24, 18, hide);
        px(ctx, 15, 15 + bobY, 18, 4, hideL);
        px(ctx, 17, 25 + bobY, 14, 9, belly);

        // Hai chân trước thấp chắc chắn
        px(ctx, 12, 29 + bobY + legL, 6, 12, hide);
        px(ctx, 12, 39 + bobY + legL, 6, 3, hoof);
        px(ctx, 30, 29 + bobY + legR, 6, 12, hide);
        px(ctx, 30, 39 + bobY + legR, 6, 3, hoof);

        // Đầu nhỏ đặt thấp đặc trưng Stegosaurus
        const headDrop = isBlink ? 1 : 0;
        px(ctx, 19, 22 + bobY + headDrop, 10, 10, hide);
        px(ctx, 21, 21 + bobY + headDrop, 6, 3, hideL);
        px(ctx, 21, 29 + bobY + headDrop, 6, 4, hideD); // Mỏ nhỏ ăn cỏ

        // Mắt hiền
        if (isBlink) {
          px(ctx, 20, 26 + bobY + headDrop, 2, 1, pal.eye);
          px(ctx, 26, 26 + bobY + headDrop, 2, 1, pal.eye);
        } else {
          px(ctx, 20, 25 + bobY + headDrop, 2, 2, pal.eyeWhite);
          px(ctx, 21, 25 + bobY + headDrop, 1, 2, pal.eye);
          px(ctx, 26, 25 + bobY + headDrop, 2, 2, pal.eyeWhite);
          px(ctx, 26, 25 + bobY + headDrop, 1, 2, pal.eye);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailSwing = isAtk ? 8 : (isWalkA ? -2 : isWalkB ? 2 : (isBlink ? 1 : 0));

        // Hai chân sau trụ to
        px(ctx, 12, 27 + bobY + legL, 7, 14, hideD);
        px(ctx, 12, 40 + bobY + legL, 7, 3, hoof);
        px(ctx, 29, 27 + bobY + legR, 7, 14, hideD);
        px(ctx, 29, 40 + bobY + legR, 7, 3, hoof);

        // Thân sau vòm rộng
        px(ctx, 12, 15 + bobY, 24, 18, hide);
        px(ctx, 15, 14 + bobY, 18, 4, hideL);

        // 2 hàng vảy giáp cam chạy dọc sống lưng cực rõ
        px(ctx, 18, 8 + bobY, 4, 22, plate);
        px(ctx, 26, 10 + bobY, 4, 20, plate);
        px(ctx, 19, 8 + bobY, 2, 18, plateL);
        px(ctx, 27, 10 + bobY, 2, 16, plateL);
        px(ctx, 22, 12 + bobY, 4, 18, plateD);

        // Đuôi dài + CHÙM 4 GAI THAGOMIZER phía dưới (quật ngang mạnh khi attack!)
        px(ctx, 20 + tailSwing * 0.4, 30 + bobY, 8, 8, hide);
        px(ctx, 21 + tailSwing, 36 + bobY, 6, 7, hideD);
        // 4 gai trắng ngà xòe 2 bên chóp đuôi
        px(ctx, 16 + tailSwing, 37 + bobY, 5, 2, spike);
        px(ctx, 17 + tailSwing, 40 + bobY, 5, 2, spike);
        px(ctx, 27 + tailSwing, 37 + bobY, 5, 2, spike);
        px(ctx, 26 + tailSwing, 40 + bobY, 5, 2, spike);
        if (isAtk) {
          px(ctx, 32 + tailSwing, 36 + bobY, 2, 7, '#ffffff');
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
      const tailLift = isAtk ? -8 : (isBlink ? -1 : (isWalkA ? 1 : isWalkB ? -1 : 0));

      // Hai chân bên xa (chân sau cao, chân trước thấp)
      px(ctx, 14 - stride * 0.6, 26 + bobY, 6, 14, hideDeep);
      px(ctx, 14 - stride * 0.6, 39 + bobY, 7, 3, hoof);
      px(ctx, 28 + stride * 0.6, 29 + bobY, 5, 11, hideDeep);
      px(ctx, 28 + stride * 0.6, 39 + bobY, 6, 3, hoof);

      // HÀNG VẢY GIÁP HÌNH THOI MÀU CAM DỰNG CAO DỌC LƯNG (+15% điểm nhấn!)
      const pBoost = isMale ? 2 : 0;
      // Hàng vảy phía xa (màu tối hơn tạo hiệu ứng 2 hàng so le 2.5D!)
      px(ctx, 14, 11 - pBoost + bobY, 5, 7 + pBoost, plateD);
      px(ctx, 21, 9 - pBoost + bobY, 6, 8 + pBoost, plateD);
      px(ctx, 28, 12 - pBoost + bobY, 5, 6 + pBoost, plateD);
      // Hàng vảy phía gần (sáng rực sắc nét hình thoi!)
      // Vảy 1 (hông sau)
      px(ctx, 11, 13 - pBoost + bobY, 5, 7 + pBoost, plate);
      px(ctx, 12, 12 - pBoost + bobY, 3, 2, plateL);
      // Vảy 2 (đỉnh vòm lưng — lớn nhất)
      px(ctx, 17, 9 - pBoost + bobY, 7, 9 + pBoost, plate);
      px(ctx, 19, 7 - pBoost + bobY, 3, 3, plateL);
      // Vảy 3 (vai giữa)
      px(ctx, 25, 11 - pBoost + bobY, 6, 8 + pBoost, plate);
      px(ctx, 27, 10 - pBoost + bobY, 2, 3, plateL);
      // Vảy 4 (cổ)
      px(ctx, 32, 16 + bobY, 4, 5, plate);

      // ĐUÔI DÀY + CHÙM 4 GAI THAGOMIZER (+15% vũ khí — vung cao quất mạnh khi attack!)
      px(ctx, 2, 23 + bobY + tailLift, 11, 5, hideD);
      px(ctx, 7, 21 + bobY + tailLift * 0.6, 8, 7, hide);
      // 4 gai xương trắng ngà sắc nhọn ở chóp đuôi
      const spLen = isMale ? 6 : 5;
      px(ctx, 2, 23 - spLen + bobY + tailLift, 2, spLen, spike);
      px(ctx, 5, 22 - spLen + bobY + tailLift, 2, spLen, spike);
      px(ctx, 1, 24 + bobY + tailLift, 3, 2, spike);
      px(ctx, 4, 27 + bobY + tailLift, 2, 4, spike);
      if (isAtk) {
        // Vệt quật đuôi gai Cleave cực rõ!
        px(ctx, 0, 14 + bobY + tailLift, 2, 10, '#ffffff');
        px(ctx, 3, 13 + bobY + tailLift, 4, 2, '#ffffff');
      }

      // Thân vòm cao đặc trưng (hông cao dốc xuống vai trước)
      px(ctx, 12, 17 + bobY, 21, 15, hide);
      px(ctx, 15, 15 + bobY, 13, 4, hideL);
      px(ctx, 16, 19 + bobY, 3, 6, hideDeep);
      px(ctx, 23, 19 + bobY, 3, 6, hideDeep);
      px(ctx, 15, 29 + bobY, 15, 4, belly);

      // Chân sau bên gần (cao khỏe)
      px(ctx, 13 + stride * 0.6, 23 + bobY, 7, 17, hide);
      px(ctx, 14 + stride * 0.6, 24 + bobY, 4, 9, hideL);
      px(ctx, 13 + stride * 0.6, 39 + bobY, 8, 3, hoof);

      // Chân trước bên gần (ngắn hơn chân sau — chuẩn dáng Stegosaurus!)
      px(ctx, 26 - stride * 0.6, 27 + bobY, 6, 13, hide);
      px(ctx, 27 - stride * 0.6, 28 + bobY, 3, 7, hideL);
      px(ctx, 26 - stride * 0.6, 39 + bobY, 7, 3, hoof);

      // Cổ thấp & Đầu nhỏ đặc trưng ở bên phải
      const headDrop = isBlink ? 1 : 0;
      px(ctx, 32, 21 + bobY + headDrop, 6, 7, hide);
      px(ctx, 33, 25 + bobY + headDrop, 5, 3, belly);
      px(ctx, 37, 21 + bobY + headDrop, 9, 6, hide);
      px(ctx, 38, 20 + bobY + headDrop, 6, 2, hideL);
      px(ctx, 43, 24 + bobY + headDrop, 3, 3, hideD); // Mỏ nhỏ ăn cỏ

      // Mắt
      if (isBlink) {
        px(ctx, 40, 23 + bobY + headDrop, 2, 1, pal.eye);
      } else {
        px(ctx, 40, 22 + bobY + headDrop, 2, 2, pal.eyeWhite);
        px(ctx, 41, 22 + bobY + headDrop, 1, 2, pal.eye);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[STEGO_MODEL.id] = STEGO_MODEL;
})();