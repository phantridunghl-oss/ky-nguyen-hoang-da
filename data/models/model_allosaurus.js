/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #19 (Đợt 4 — Hung Thần Đỉnh Cao Hệ Cạn)
 * Loài: Allosaurus (id: 'allosaurus') — Hệ Cạn | Tier 3 (Sư Tử Kỷ Jura, Săn Đàn Tốc Độ & Cắn Xé AOE)
 * Đặt file tại: data/models/model_allosaurus.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 52x52 px (Tier 3 Apex) | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 312x208px Sheet (~260KB RAM).
 * - Silhouette đặc trưng: **Cặp mào sừng mắt (lacrimal crest) vút ngược (+15% điểm nhấn)** màu vàng hổ phách (#ffb84d),
 *   **hộp sọ thuôn dài sắc bén** khác hẳn mõm ngắn Carnotaurus, **cặp tay trước 3 vuốt cong dài sắc lẹm** (vũ khí cào xé),
 *   sống lưng có hàng gai vảy nhọn chạy dọc thân đỏ đô (#8a3e33) và đuôi dài cân bằng linh hoạt.
 * - Chi tiết giới tính: Con Đực (♂) cặp mào mắt dựng cao sắc cạnh + hàng gai sống lưng nổi đậm;
 *   Con Cái (♀) mào mắt gọn thanh hơn và thân hình săn chắc linh hoạt.
 * - Tư thế attack: Vươn cổ há toạc hàm nanh trắng kết hợp vung cặp vuốt tay trước 3 ngón chém AOE kèm vệt sáng.
 * - Đầy đủ touchRadius (48px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const ALLOSAURUS_MODEL = {
    id: 'allosaurus',
    name: 'Allosaurus',
    habitat: 'land',
    frameW: 52,
    frameH: 52,
    displayW: 78,
    displayH: 78,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 thân lớn, bán kính chạm rộng ~24%)
    touchRadius: 48,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -43 },
      up:    { x: 0,   y: -43 },
      left:  { x: -21, y: -41 },
      right: { x: 21,  y: -41 }
    },
    // Điểm yên cưỡi trên sống lưng ngay sau cổ chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -30 },
      up:    { x: 0,  y: -30 },
      left:  { x: 2,  y: -30 },
      right: { x: -2, y: -30 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -26 },
      up:    { x: 0,   y: -37 },
      left:  { x: -29, y: -31 },
      right: { x: 29,  y: -31 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -38 },
      left:  { x: -31, y: -31 },
      right: { x: 31,  y: -31 }
    },

    /**
     * Vẽ 1 frame vào cell 52x52 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hide = pal.base;          // Đỏ đô thẫm (#8a3e33 hoặc màu đột biến/nguyên tố)
      const hideD = pal.dark;         // Bóng cơ bắp đậm
      const hideDeep = pal.deep;      // Vằn lưng & chân xa tối sâu
      const hideL = pal.light;        // Highlight sống lưng & đỉnh sọ
      const belly = pal.belly;        // Bụng sáng cát ấm
      const crest = pal.accent;       // Mào mắt & gai sống lưng vàng hổ phách (#ffb84d)
      const crestD = pal.accentDark;  // Gốc mào đậm
      const fang = '#ffffff';         // Nanh & vệt chém trắng sắc
      const claw = '#262024';         // Móng vuốt sắc tối
      const mouthIn = '#691926';      // Khoang miệng đỏ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ nằm nghiêng hẳn sang bên, chân sau duỗi dài, tay 3 vuốt buông thõng, hàm hé lộ nanh, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(52, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi dài duỗi ngang bên trái
        px(ctx, 1, 33, 13, 4, hideD);
        px(ctx, 4, 32, 10, 3, hide);
        px(ctx, 7, 31, 2, 2, crest);

        // Chân sau dài duỗi bệt trên đất
        px(ctx, 14, 36, 13, 6, hideD);
        px(ctx, 24, 39, 7, 4, hideDeep);
        px(ctx, 30, 40, 3, 3, claw);

        // Thân săn chắc nằm nghiêng + vằn lưng + hàng gai sống lưng
        px(ctx, 12, 24, 20, 14, hide);
        px(ctx, 14, 23, 15, 3, hideL);
        px(ctx, 16, 25, 3, 6, hideDeep);
        px(ctx, 23, 25, 3, 6, hideDeep);
        px(ctx, 15, 34, 14, 4, belly);
        px(ctx, 15, 22, 3, 2, crest);
        px(ctx, 21, 22, 3, 2, crest);
        px(ctx, 27, 22, 3, 2, crest);

        // Tay trước 3 vuốt dài buông xuống đất
        px(ctx, 28, 33, 6, 4, hideD);
        px(ctx, 33, 35, 3, 3, claw);

        // Cổ & đầu thuôn dài gục xuống bên phải
        px(ctx, 30, 24, 6, 9, hide);
        px(ctx, 34, 23, 14, 10, hide);
        px(ctx, 36, 22, 10, 3, hideL);
        // Mào sừng mắt vàng hổ phách nổi rõ
        px(ctx, 37, 20, isMale ? 5 : 4, 3, crest);
        // Hàm hé mở lộ nanh
        px(ctx, 39, 31, 8, 3, mouthIn);
        px(ctx, 41, 31, 1, 2, fang);
        px(ctx, 45, 31, 1, 2, fang);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 37, 26, 2, 1, '#12141c');
        px(ctx, 39, 27, 1, 1, '#12141c');
        px(ctx, 37, 28, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -3 : isWalkB ? 3 : 0;
        const legR = isWalkA ? 3 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const lungeY = isAtk ? 3 : 0;

        // Đuôi lấp ló phía sau
        px(ctx, 23, 34 + bobY, 6, 6, hideDeep);

        // Cặp đùi cơ bắp & chân chạy khỏe 2 bên
        px(ctx, 13, 27 + bobY + legL * 0.5, 8, 11, hideD);
        px(ctx, 14, 37 + bobY + legL, 5, 7, hide);
        px(ctx, 13, 43 + bobY + legL, 7, 3, claw);

        px(ctx, 31, 27 + bobY + legR * 0.5, 8, 11, hideD);
        px(ctx, 33, 37 + bobY + legR, 5, 7, hide);
        px(ctx, 32, 43 + bobY + legR, 7, 3, claw);

        // Thân săn chắc & ngực bụng sáng
        px(ctx, 16, 20 + bobY, 20, 16, hide);
        px(ctx, 20, 23 + bobY, 12, 12, belly);

        // Cặp tay trước 3 vuốt dài sắc lẹm (vung rộng cào xé khi attack!)
        const armLift = isAtk ? -3 : 0;
        px(ctx, 11, 24 + bobY + armLift, 6, 7, hideD);
        px(ctx, 10, 30 + bobY + armLift, 5, 4, claw);
        px(ctx, 35, 24 + bobY + armLift, 6, 7, hideD);
        px(ctx, 37, 30 + bobY + armLift, 5, 4, claw);
        if (isAtk) {
          px(ctx, 8, 32 + bobY + armLift, 3, 2, fang);
          px(ctx, 41, 32 + bobY + armLift, 3, 2, fang);
        }

        // Đầu thuôn dài hung tợn & sừng mào mắt vàng hổ phách (+15% điểm nhấn!)
        px(ctx, 18, 10 + bobY + lungeY, 16, 15, hide);
        px(ctx, 20, 9 + bobY + lungeY, 12, 3, hideL);

        // Cặp mào mắt vút sắc hai bên trán
        const crestH = isMale ? 6 : 4;
        px(ctx, 16, 11 - crestH + 2 + bobY + lungeY, 4, crestH, crest);
        px(ctx, 17, 11 - crestH + bobY + lungeY, 2, crestH - 1, fang);
        px(ctx, 32, 11 - crestH + 2 + bobY + lungeY, 4, crestH, crest);
        px(ctx, 33, 11 - crestH + bobY + lungeY, 2, crestH - 1, fang);

        // Mắt thú săn mồi sắc lạnh
        if (isBlink) {
          px(ctx, 19, 16 + bobY + lungeY, 3, 1, pal.eye);
          px(ctx, 30, 16 + bobY + lungeY, 3, 1, pal.eye);
        } else {
          px(ctx, 19, 15 + bobY + lungeY, 3, 3, pal.eyeWhite);
          px(ctx, 20, 16 + bobY + lungeY, 2, 2, pal.eye);
          px(ctx, 30, 15 + bobY + lungeY, 3, 3, pal.eyeWhite);
          px(ctx, 30, 16 + bobY + lungeY, 2, 2, pal.eye);
        }

        // Mõm dài & hàm răng trắng sắc bén
        if (isAtk) {
          px(ctx, 19, 20 + bobY + lungeY, 14, 9, mouthIn);
          px(ctx, 18, 28 + bobY + lungeY, 16, 3, hideD);
          px(ctx, 20, 20 + bobY + lungeY, 2, 3, fang);
          px(ctx, 25, 20 + bobY + lungeY, 2, 3, fang);
          px(ctx, 30, 20 + bobY + lungeY, 2, 3, fang);
          px(ctx, 21, 26 + bobY + lungeY, 2, 2, fang);
          px(ctx, 29, 26 + bobY + lungeY, 2, 2, fang);
        } else {
          px(ctx, 19, 22 + bobY + lungeY, 14, 3, hideD);
          px(ctx, 20, 23 + bobY + lungeY, 2, 2, fang);
          px(ctx, 25, 23 + bobY + lungeY, 2, 2, fang);
          px(ctx, 30, 23 + bobY + lungeY, 2, 2, fang);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -3 : isWalkB ? 3 : 0;
        const legR = isWalkA ? 3 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -2 : isWalkB ? 2 : (isBlink ? 1 : 0);

        // Cặp mào mắt vàng nhô sắc hai bên đầu
        const crestH = isMale ? 5 : 4;
        px(ctx, 16, 9 - crestH + 2 + bobY, 4, crestH, crest);
        px(ctx, 32, 9 - crestH + 2 + bobY, 4, crestH, crest);

        // Đầu & cổ cơ bắp
        px(ctx, 19, 8 + bobY, 14, 12, hide);
        px(ctx, 21, 7 + bobY, 10, 3, hideL);

        // Cặp đùi & chân sau hai bên
        px(ctx, 13, 26 + bobY + legL * 0.5, 8, 11, hideD);
        px(ctx, 14, 36 + bobY + legL, 5, 7, hide);
        px(ctx, 13, 42 + bobY + legL, 7, 3, claw);

        px(ctx, 31, 26 + bobY + legR * 0.5, 8, 11, hideD);
        px(ctx, 33, 36 + bobY + legR, 5, 7, hide);
        px(ctx, 32, 42 + bobY + legR, 7, 3, claw);

        // Thân sau có vằn sẫm & sống gai vàng sắc chạy giữa lưng
        px(ctx, 16, 19 + bobY, 20, 17, hide);
        px(ctx, 17, 22 + bobY, 18, 2, hideDeep);
        px(ctx, 17, 28 + bobY, 18, 2, hideDeep);
        // Sống gai sắc chạy giữa lưng xuống đuôi
        for (let gy = 13; gy <= 35; gy += 4) {
          px(ctx, 25, gy + bobY, 2, 3, crest);
        }

        // Đuôi dài uyển chuyển vẩy sang bên
        px(ctx, 22 + tailWag * 0.5, 34 + bobY, 8, 7, hide);
        px(ctx, 23 + tailWag, 40 + bobY, 6, 6, hideD);
        px(ctx, 24 + tailWag, 45 + bobY, 4, 4, hideDeep);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(52, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 4 : isWalkB ? -4 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      // Khi attack: lao rướn cổ, há hàm nanh trắng & chém vuốt trước cực gắt!
      const atkX = isAtk ? 4 : 0;
      const atkY = isAtk ? 2 : 0;
      const tailLift = isAtk ? -2 : (isWalkA ? -1 : isWalkB ? 1 : 0);

      // Chân sau bên xa (màu tối sâu)
      px(ctx, 20 - stride * 0.6, 26 + bobY, 8, 11, hideDeep);
      px(ctx, 19 - stride, 35 + bobY, 5, 8, hideDeep);
      px(ctx, 19 - stride, 42 + bobY, 8, 3, claw);

      // Đuôi dài thanh thoát cân bằng bên trái
      px(ctx, 1, 23 + bobY + tailLift, 9, 4, hideD);
      px(ctx, 7, 21 + bobY + tailLift * 0.6, 10, 7, hide);
      px(ctx, 9, 21 + bobY + tailLift * 0.6, 7, 2, hideL);
      px(ctx, 6, 19 + bobY + tailLift * 0.8, 3, 2, crest);
      px(ctx, 12, 18 + bobY + tailLift * 0.5, 3, 2, crest);

      // Thân dài cơ bắp săn chắc + vằn hổ đậm + bụng sáng
      px(ctx, 14, 18 + bobY, 19, 14, hide);
      px(ctx, 16, 17 + bobY, 15, 3, hideL);
      px(ctx, 17, 19 + bobY, 3, 7, hideDeep);
      px(ctx, 23, 19 + bobY, 3, 7, hideDeep);
      px(ctx, 17, 29 + bobY, 14, 4, belly);

      // Hàng gai sống lưng sắc bén chạy dọc thân & cổ
      const spikeH = isMale ? 4 : 3;
      px(ctx, 16, 18 - spikeH + 1 + bobY, 3, spikeH, crest);
      px(ctx, 21, 17 - spikeH + 1 + bobY, 3, spikeH, crest);
      px(ctx, 26, 16 - spikeH + 1 + bobY, 3, spikeH, crest);

      // Chân sau bên gần (đùi cơ bắp vạm vỡ + 3 móng sắc)
      px(ctx, 18 + stride * 0.5, 24 + bobY, 9, 12, hide);
      px(ctx, 20 + stride * 0.5, 25 + bobY, 4, 7, hideL);
      px(ctx, 19 + stride, 35 + bobY, 5, 8, hideD);
      px(ctx, 19 + stride, 42 + bobY, 8, 3, claw);

      // Cặp tay trước 3 vuốt dài sắc lẹm (đặc trưng Allosaurus — vung ra chém khi attack!)
      const clawX = isAtk ? 3 : 0;
      const clawY = isAtk ? -2 : 0;
      px(ctx, 29 + clawX * 0.5, 26 + bobY + clawY, 6, 4, hideD);
      px(ctx, 33 + clawX, 28 + bobY + clawY, 4, 5, hide);
      px(ctx, 35 + clawX, 31 + bobY + clawY, 4, 3, claw);
      if (isAtk) {
        // Vệt chém vuốt tay 3 ngón sắc lẹm!
        px(ctx, 39 + clawX, 30 + bobY + clawY, 3, 3, fang);
      }

      // Cổ hình chữ S săn chắc vươn cao
      px(ctx, 28 + atkX * 0.4, 13 + bobY + atkY * 0.6, 8, 13, hide);
      px(ctx, 30 + atkX * 0.4, 20 + bobY + atkY * 0.6, 5, 7, belly);
      px(ctx, 28 + atkX * 0.4, 12 + bobY + atkY * 0.6, 3, 2, crest);

      // HỘP SỌ THUÔN DÀI SẮC BÉN (khác biệt hoàn toàn mõm ngắn Carno!)
      px(ctx, 32 + atkX, 9 + bobY + atkY, 16, 10, hide);
      px(ctx, 34 + atkX, 8 + bobY + atkY, 12, 3, hideL);
      px(ctx, 44 + atkX, 11 + bobY + atkY, 4, 6, hide); // Mõm dài nhọn

      // CẶP MÀO SỪNG MẮT VÚT NGƯỢC (+15% điểm nhấn vàng hổ phách!)
      const crestH = isMale ? 5 : 4;
      px(ctx, 36 + atkX, 9 - crestH + 2 + bobY + atkY, 6, crestH, crestD);
      px(ctx, 35 + atkX, 9 - crestH + 1 + bobY + atkY, 5, crestH, crest);
      px(ctx, 35 + atkX, 9 - crestH + 1 + bobY + atkY, 3, 2, fang);

      // Mắt hung tợn
      if (isBlink) {
        px(ctx, 37 + atkX, 13 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 37 + atkX, 12 + bobY + atkY, 3, 3, pal.eyeWhite);
        px(ctx, 38 + atkX, 13 + bobY + atkY, 2, 2, pal.eye);
      }

      // Hàm & Nanh cưa trắng sắc lẹm
      if (isAtk) {
        // Há rộng hàm đớp xé AOE!
        px(ctx, 36 + atkX, 17 + bobY + atkY, 11, 6, mouthIn);
        px(ctx, 35 + atkX, 22 + bobY + atkY, 12, 3, hideD);
        // Hàng nanh trắng trên & dưới
        px(ctx, 38 + atkX, 17 + bobY + atkY, 2, 3, fang);
        px(ctx, 42 + atkX, 17 + bobY + atkY, 2, 3, fang);
        px(ctx, 45 + atkX, 17 + bobY + atkY, 2, 3, fang);
        px(ctx, 40 + atkX, 20 + bobY + atkY, 2, 2, fang);
        px(ctx, 44 + atkX, 20 + bobY + atkY, 2, 2, fang);
      } else {
        px(ctx, 36 + atkX, 18 + bobY + atkY, 11, 2, hideD);
        px(ctx, 39 + atkX, 18 + bobY + atkY, 2, 2, fang);
        px(ctx, 43 + atkX, 18 + bobY + atkY, 2, 2, fang);
        px(ctx, 46 + atkX, 18 + bobY + atkY, 1, 2, fang);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[ALLOSAURUS_MODEL.id] = ALLOSAURUS_MODEL;
})();