/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #27 (Cuối Đợt 5 — Đầm Lầy & Thủy Sinh Cận Bờ)
 * Loài: Cá Sấu Sarco (id: 'sarco') — Hệ Nước/Đầm Lầy | Tier 2 (Hoàng Đế Đầm Lầy, Cưỡi Bơi Nhanh & Đớp Phục Kích)
 * Đặt file tại: data/models/model_sarco.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 52x52 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 312x208px Sheet (~260KB RAM).
 * - Silhouette đặc trưng: **Bộ hàm cá sấu dài ngoằng đầy răng nanh so le kèm chóp mũi phình (bulla) (+15% điểm nhấn)**,
 *   đôi mắt gờ cao kiểu kính tiềm vọng, **hai hàng tấm giáp vảy xương (osteoderm) sắc cạnh** chạy dọc lưng xanh rêu
 *   đầm lầy (#2b704e) có điểm sáng xanh cốm (#b8e08d) nối xuống **đuôi mái chèo có gai vây** uốn lượn cực mượt.
 * - Chi tiết giới tính: Con Đực (♂) chóp mũi bulla nổi to đặc trưng Sarcosuchus + hàng gai vảy lưng/đuôi dựng cao;
 *   Con Cái (♀) mõm thuôn sắc thanh và giáp lưng gọn mượt.
 * - Tư thế attack: Lao chồm tới trước, há ngoác hàm cá sấu dài lộ 2 hàng nanh trắng sắc lẹm kèm vệt sáng cắn xé.
 * - Đầy đủ touchRadius (46px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const SARCO_MODEL = {
    id: 'sarco',
    name: 'Cá Sấu Sarco',
    habitat: 'water',
    frameW: 52,
    frameH: 52,
    displayW: 76,
    displayH: 76,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 thân dài bọc giáp, bán kính chạm rộng ~24%)
    touchRadius: 46,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -31 },
      left:  { x: -21, y: -23 },
      right: { x: 21,  y: -23 }
    },
    // Điểm yên cưỡi phẳng chắc trên tấm giáp lưng giữa chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -23 },
      up:    { x: 0,  y: -23 },
      left:  { x: 2,  y: -23 },
      right: { x: -2, y: -23 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -34 },
      left:  { x: -31, y: -19 },
      right: { x: 31,  y: -19 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ mõm cá sấu
    muzzleAnchor: {
      down:  { x: 0,   y: -10 },
      up:    { x: 0,   y: -36 },
      left:  { x: -33, y: -19 },
      right: { x: 33,  y: -19 }
    },

    /**
     * Vẽ 1 frame vào cell 52x52 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hide = pal.base;          // Xanh rêu đầm lầy (#2b704e hoặc màu đột biến/nguyên tố)
      const hideD = pal.dark;         // Bóng tấm giáp & chân đậm
      const hideDeep = pal.deep;      // Khe vảy giáp & bóng sâu
      const hideL = pal.light;        // Highlight sống lưng ướt bóng
      const belly = pal.accent;       // Bụng vảy ngang & đỉnh gai sáng (#b8e08d)
      const scuteD = pal.accentDark;  // Gốc vảy gai đậm
      const fang = '#ffffff';         // Nanh cá sấu sắc trắng
      const claw = '#202622';         // Móng vuốt tối
      const mouthIn = '#70202e';      // Khoang miệng đỏ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Lật nghiêng lộ bụng vảy sáng, 4 chân duỗi bất lực, hàm cá sấu dài hé lộ răng nanh, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(52, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi mái chèo có gai nằm bệt bên trái
        px(ctx, 1, 29, 13, 6, hideD);
        px(ctx, 3, 27, 9, 3, hide);
        px(ctx, 4, 26, 2, 2, scuteD);
        px(ctx, 9, 26, 2, 2, scuteD);

        // Thân dài bọc giáp lật nghiêng lộ bụng vảy sáng
        px(ctx, 12, 24, 20, 13, hide);
        px(ctx, 14, 29, 16, 7, belly); // Bụng vảy lộ rõ khi lật nghiêng!
        px(ctx, 17, 30, 1, 5, hideD);
        px(ctx, 22, 30, 1, 5, hideD);
        px(ctx, 27, 30, 1, 5, hideD);

        // 4 chân bò duỗi bất lực
        px(ctx, 14, 36, 6, 4, hideD);
        px(ctx, 19, 38, 3, 2, claw);
        px(ctx, 25, 36, 6, 4, hideD);
        px(ctx, 30, 38, 3, 2, claw);

        // Đầu & bộ hàm Sarco dài ngoằng gục sang phải
        px(ctx, 31, 25, 19, 8, hide);
        px(ctx, 33, 24, 14, 2, hideL);
        if (isMale) px(ctx, 47, 24, 4, 4, hide); // Chóp mũi bulla
        // Hàm hé mở lộ răng nanh trắng
        px(ctx, 38, 31, 11, 3, mouthIn);
        px(ctx, 40, 31, 1, 2, fang);
        px(ctx, 44, 31, 1, 2, fang);
        px(ctx, 47, 31, 1, 2, fang);

        // Mắt gờ cao nhắm chữ > rõ nét
        px(ctx, 33, 26, 2, 1, '#12141c');
        px(ctx, 35, 27, 1, 1, '#12141c');
        px(ctx, 33, 28, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const lungeY = isAtk ? 3 : 0;

        // Đuôi có vây lấp ló phía trên lưng
        px(ctx, 23 + legL * 0.5, 6 + bobY, 6, 8, hideD);
        px(ctx, 25 + legL * 0.5, 5 + bobY, 2, 6, belly);

        // 4 chân bò khuỳnh ngang 2 bên thân
        px(ctx, 8, 20 + bobY + legR, 7, 7, hideDeep);
        px(ctx, 37, 20 + bobY + legL, 7, 7, hideDeep);
        px(ctx, 7, 28 + bobY + legL, 8, 8, hide);
        px(ctx, 6, 34 + bobY + legL, 8, 3, claw);
        px(ctx, 37, 28 + bobY + legR, 8, 8, hide);
        px(ctx, 38, 34 + bobY + legR, 8, 3, claw);

        // Thân rộng bọc 2 hàng tấm giáp vảy xương nổi khối
        px(ctx, 13, 13 + bobY, 26, 21, hide);
        px(ctx, 16, 12 + bobY, 20, 4, hideL);
        px(ctx, 19, 15 + bobY, 4, 4, scuteD);
        px(ctx, 29, 15 + bobY, 4, 4, scuteD);
        px(ctx, 20, 15 + bobY, 2, 2, belly);
        px(ctx, 30, 15 + bobY, 2, 2, belly);
        px(ctx, 18, 29 + bobY, 16, 5, belly);

        // Đầu & gờ mắt kính tiềm vọng nhô cao
        px(ctx, 17, 19 + bobY + lungeY, 18, 10, hide);
        px(ctx, 18, 17 + bobY + lungeY, 5, 4, hideL); // Gờ mắt trái
        px(ctx, 29, 17 + bobY + lungeY, 5, 4, hideL); // Gờ mắt phải

        if (isBlink) {
          px(ctx, 19, 19 + bobY + lungeY, 3, 1, pal.eye);
          px(ctx, 30, 19 + bobY + lungeY, 3, 1, pal.eye);
        } else {
          px(ctx, 19, 18 + bobY + lungeY, 3, 3, pal.eyeWhite);
          px(ctx, 20, 19 + bobY + lungeY, 2, 2, pal.eye);
          px(ctx, 30, 18 + bobY + lungeY, 3, 3, pal.eyeWhite);
          px(ctx, 30, 19 + bobY + lungeY, 2, 2, pal.eye);
        }

        // MÕM CÁ SẤU DÀI NGOẰNG ĐẦY NANH (+15% ĐIỂM NHẤN — VƯƠN THẲNG XUỐNG!)
        if (isAtk) {
          // Há ngoác hàm đớp phục kích!
          px(ctx, 20, 26 + bobY + lungeY, 12, 13, mouthIn);
          px(ctx, 19, 25 + bobY + lungeY, 14, 4, hide); // Hàm trên
          px(ctx, 19, 38 + bobY + lungeY, 14, 4, hideD); // Hàm dưới mở rộng
          // Hai hàng răng nanh trắng sắc lẹm dọc 2 bên hàm!
          px(ctx, 20, 29 + bobY + lungeY, 2, 3, fang);
          px(ctx, 30, 29 + bobY + lungeY, 2, 3, fang);
          px(ctx, 20, 34 + bobY + lungeY, 2, 3, fang);
          px(ctx, 30, 34 + bobY + lungeY, 2, 3, fang);
          px(ctx, 24, 37 + bobY + lungeY, 4, 2, fang);
        } else {
          px(ctx, 20, 26 + bobY + lungeY, 12, 12, hide);
          px(ctx, 22, 27 + bobY + lungeY, 8, 9, hideL);
          if (isMale) {
            // Chóp mũi phình bulla đặc trưng Sarco Đực
            px(ctx, 19, 35 + bobY + lungeY, 14, 4, hideD);
          }
          // Răng nanh so le ló 2 bên mép mõm
          px(ctx, 19, 30 + bobY + lungeY, 2, 2, fang);
          px(ctx, 31, 30 + bobY + lungeY, 2, 2, fang);
          px(ctx, 19, 34 + bobY + lungeY, 2, 2, fang);
          px(ctx, 31, 34 + bobY + lungeY, 2, 2, fang);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -3 : isWalkB ? 3 : (isBlink ? 1 : 0);

        // Mõm dài vươn thẳng lên phía trước
        px(ctx, 21, 4 + bobY, 10, 11, hide);
        px(ctx, 23, 5 + bobY, 6, 8, hideL);
        if (isMale) px(ctx, 20, 3 + bobY, 12, 3, hideD);

        // 4 chân khuỳnh 2 bên
        px(ctx, 8, 17 + bobY + legL, 8, 7, hideD);
        px(ctx, 36, 17 + bobY + legR, 8, 7, hideD);
        px(ctx, 8, 28 + bobY + legR, 8, 8, hideD);
        px(ctx, 36, 28 + bobY + legL, 8, 8, hideD);

        // Thân dài bọc 2 hàng tấm giáp vảy xương nổi cực ngầu
        px(ctx, 14, 14 + bobY, 24, 21, hide);
        for (let sy = 16; sy <= 31; sy += 5) {
          px(ctx, 19, sy + bobY, 4, 3, scuteD);
          px(ctx, 29, sy + bobY, 4, 3, scuteD);
          px(ctx, 20, sy + bobY, 2, 2, belly);
          px(ctx, 30, sy + bobY, 2, 2, belly);
        }

        // Đuôi mái chèo có sống gai vẩy mạnh đẩy nước
        px(ctx, 21 + tailWag * 0.5, 34 + bobY, 10, 7, hide);
        px(ctx, 22 + tailWag, 40 + bobY, 8, 8, hideD);
        px(ctx, 25 + tailWag, 36 + bobY, 2, 12, belly); // Sống vây đuôi sáng
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(52, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 3 : isWalkB ? -3 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 3 : 0;
      const tailWave = isWalkA ? -2 : isWalkB ? 2 : 0;

      // Hai chân bên xa (màu tối sâu)
      px(ctx, 16 - stride * 0.5, 31 + bobY, 5, 8, hideDeep);
      px(ctx, 27 + stride * 0.5, 31 + bobY, 5, 8, hideDeep);

      // ĐUÔI MÁI CHÈO CÓ GAI VÂY BÊN TRÁI (uốn lượn đẩy nước!)
      px(ctx, 1, 25 + bobY + tailWave, 9, 6, hideD);
      px(ctx, 7, 24 + bobY + tailWave * 0.6, 10, 9, hide);
      // Hàng gai vây lưng trên đuôi
      const finH = isMale ? 4 : 3;
      px(ctx, 3, 25 - finH + 1 + bobY + tailWave, 3, finH, scuteD);
      px(ctx, 8, 24 - finH + 1 + bobY + tailWave * 0.6, 3, finH, belly);

      // Thân dài thấp sát đất bọc giáp vảy xương + bụng vảy sáng
      px(ctx, 13, 21 + bobY, 20, 12, hide);
      px(ctx, 15, 20 + bobY, 16, 3, hideL);
      px(ctx, 15, 30 + bobY, 16, 4, belly);
      // Hàng tấm giáp gai xương (osteoderm) sắc cạnh chạy dọc sống lưng
      const ridgeH = isMale ? 4 : 3;
      px(ctx, 14, 21 - ridgeH + 1 + bobY, 3, ridgeH, belly);
      px(ctx, 19, 20 - ridgeH + 1 + bobY, 3, ridgeH, scuteD);
      px(ctx, 24, 20 - ridgeH + 1 + bobY, 3, ridgeH, belly);
      px(ctx, 29, 21 - ridgeH + 1 + bobY, 3, ridgeH, scuteD);

      // Hai chân khuỳnh bọc vảy bên gần có móng sắc
      px(ctx, 14 + stride * 0.6, 29 + bobY, 6, 9, hide);
      px(ctx, 13 + stride * 0.6, 36 + bobY, 8, 3, claw);
      px(ctx, 26 - stride * 0.6, 29 + bobY, 6, 9, hide);
      px(ctx, 26 - stride * 0.6, 36 + bobY, 8, 3, claw);

      // ĐẦU & MÕM CÁ SẤU SARCO DÀI NGOẰNG (+15% ĐIỂM NHẤN — VƯƠN XA BÊN PHẢI!)
      // Gờ sọ & mắt kính tiềm vọng nhô cao
      px(ctx, 31 + atkX, 19 + bobY, 8, 9, hide);
      px(ctx, 33 + atkX, 17 + bobY, 5, 3, hideL);
      if (isBlink) {
        px(ctx, 34 + atkX, 19 + bobY, 3, 1, pal.eye);
      } else {
        px(ctx, 34 + atkX, 18 + bobY, 3, 3, pal.eyeWhite);
        px(ctx, 35 + atkX, 19 + bobY, 2, 2, pal.eye);
      }

      // Bộ hàm cá sấu siêu dài + bướu chóp mũi bulla + 2 hàng nanh trắng!
      if (isAtk) {
        // Há ngoác bộ hàm đớp xé phục kích!
        px(ctx, 37 + atkX, 18 + bobY, 13, 5, hide); // Hàm trên hất lên
        if (isMale) px(ctx, 47 + atkX, 17 + bobY, 4, 4, hideL);
        px(ctx, 36 + atkX, 23 + bobY, 13, 6, mouthIn);
        px(ctx, 35 + atkX, 28 + bobY, 14, 3, hideD); // Hàm dưới mở toạc
        // Răng nanh trắng trên & dưới dày đặc
        px(ctx, 39 + atkX, 23 + bobY, 2, 3, fang);
        px(ctx, 43 + atkX, 23 + bobY, 2, 3, fang);
        px(ctx, 47 + atkX, 23 + bobY, 2, 3, fang);
        px(ctx, 41 + atkX, 26 + bobY, 2, 2, fang);
        px(ctx, 45 + atkX, 26 + bobY, 2, 2, fang);
        // Vệt sáng đớp hàm sắc bén!
        px(ctx, 50 + atkX, 21 + bobY, 2, 6, fang);
      } else {
        // Mõm dài khép chặt lộ hàng răng nanh so le kinh điển!
        px(ctx, 37 + atkX, 21 + bobY, 13, 6, hide);
        px(ctx, 38 + atkX, 21 + bobY, 10, 2, hideL);
        if (isMale) px(ctx, 47 + atkX, 20 + bobY, 4, 5, hide); // Bướu mũi bulla Sarco Đực
        px(ctx, 37 + atkX, 26 + bobY, 13, 3, hideD);
        // Nanh trắng so le ló dọc mép hàm
        px(ctx, 40 + atkX, 25 + bobY, 2, 3, fang);
        px(ctx, 44 + atkX, 26 + bobY, 2, 2, fang);
        px(ctx, 48 + atkX, 25 + bobY, 2, 3, fang);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[SARCO_MODEL.id] = SARCO_MODEL;
})();