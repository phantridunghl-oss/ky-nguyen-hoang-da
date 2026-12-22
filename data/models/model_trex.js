/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #21 (Cuối Đợt 4 — Hung Thần Đỉnh Cao Hệ Cạn)
 * Loài: T-Rex (id: 'trex') — Hệ Cạn | Tier 3 (Bạo Chúa Kỷ Phấn Trắng, Hàm Nghiền Xương & Cắn Quét AOE)
 * Đặt file tại: data/models/model_trex.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 56x56 px (Tier 3 King Apex) | 4 hướng x 6 frame cốt lõi -> 336x224px Offscreen Sheet (~300KB RAM).
 * - Silhouette đặc trưng: **Hộp sọ Bạo Chúa vuông dày khổng lồ (+15% điểm nhấn)** kèm gờ xương chân mày màu vàng
 *   vương giả (#ffd659), bộ hàm nghiền xương đầy nanh trắng cỡ lớn, **cổ bò vạm vỡ nối thân vằn đỏ rực (#b83b32)**,
 *   **cặp tay trước 2 ngón tí hon kinh điển**, cặp đùi cơ bắp đồ sộ và đuôi nặng cân bằng, viền đen 1px cực sắc.
 * - Chi tiết giới tính: Con Đực (♂) gờ xương mày vàng kim dựng dày uy quyền + vảy gai gáy nổi đậm;
 *   Con Cái (♀) dáng thân săn chắc đẫy đà với gờ mày gọn sắc nét.
 * - Tư thế attack: Chúi thân rướn cổ, há toạc bộ hàm khổng lồ lộ 2 hàng nanh trắng nghiền nát AOE kèm vệt sáng nanh.
 * - Đầy đủ touchRadius (54px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const TREX_MODEL = {
    id: 'trex',
    name: 'T-Rex',
    habitat: 'land',
    frameW: 56,
    frameH: 56,
    displayW: 88,
    displayH: 88,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Bạo Chúa thân đồ sộ nhất hệ cạn, bán kính chạm rộng ~24%)
    touchRadius: 54,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -46 },
      up:    { x: 0,   y: -46 },
      left:  { x: -24, y: -43 },
      right: { x: 24,  y: -43 }
    },
    // Điểm yên cưỡi vững chãi trên sống lưng rộng ngay sau cổ chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -33 },
      up:    { x: 0,  y: -33 },
      left:  { x: 3,  y: -33 },
      right: { x: -3, y: -33 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -39 },
      left:  { x: -34, y: -32 },
      right: { x: 34,  y: -32 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng Bạo Chúa
    muzzleAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -41 },
      left:  { x: -36, y: -32 },
      right: { x: 36,  y: -32 }
    },

    /**
     * Vẽ 1 frame vào cell 56x56 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hide = pal.base;          // Đỏ bạo chúa hoàng gia (#b83b32 hoặc màu đột biến/nguyên tố)
      const hideD = pal.dark;         // Bóng cơ bắp đậm
      const hideDeep = pal.deep;      // Vằn hổ lưng & chân xa tối sâu
      const hideL = pal.light;        // Highlight sống lưng & đỉnh sọ
      const belly = pal.belly;        // Bụng sáng cát vàng
      const gold = pal.accent;        // Gờ mày, vằn điểm nhấn & vảy gáy vàng kim (#ffd659)
      const goldD = pal.accentDark;   // Gốc gờ mày đậm
      const fang = '#ffffff';         // Nanh nghiền xương trắng sắc
      const claw = '#241e22';         // Móng vuốt tối chắc
      const mouthIn = '#6e1624';      // Khoang miệng đỏ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ sụp nghiêng hẳn sang bên, hộp sọ khổng lồ bệt đất, hàm hé lộ nanh trắng, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(56, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi lớn duỗi ngang bên trái
        px(ctx, 1, 35, 13, 5, hideD);
        px(ctx, 4, 34, 10, 3, hide);

        // Cặp đùi & chân sau đồ sộ duỗi bệt trên đất
        px(ctx, 13, 37, 15, 7, hideD);
        px(ctx, 24, 41, 8, 4, hideDeep);
        px(ctx, 31, 42, 4, 3, claw);

        // Thân vạm vỡ nằm nghiêng + vằn lưng + bụng sáng
        px(ctx, 11, 24, 21, 16, hide);
        px(ctx, 13, 23, 16, 3, hideL);
        px(ctx, 15, 25, 3, 7, hideDeep);
        px(ctx, 22, 25, 3, 7, hideDeep);
        px(ctx, 18, 24, 2, 4, gold);
        px(ctx, 25, 24, 2, 4, gold);
        px(ctx, 14, 36, 15, 4, belly);
        // Tay trước 2 ngón tí hon buông thõng
        px(ctx, 29, 34, 4, 3, hideD);

        // Cổ bò dày & hộp sọ Bạo Chúa khổng lồ gục sang phải
        px(ctx, 29, 24, 7, 11, hide);
        px(ctx, 34, 21, 18, 13, hide);
        px(ctx, 36, 20, 13, 3, hideL);
        px(ctx, 37, 20, isMale ? 6 : 4, 3, gold); // Gờ mày vàng kim
        // Hàm hé mở lộ nanh trắng cỡ lớn
        px(ctx, 40, 31, 11, 4, mouthIn);
        px(ctx, 42, 31, 2, 3, fang);
        px(ctx, 46, 31, 2, 3, fang);
        px(ctx, 49, 31, 2, 2, fang);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 38, 25, 2, 1, '#12141c');
        px(ctx, 40, 26, 1, 1, '#12141c');
        px(ctx, 38, 27, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -3 : isWalkB ? 3 : 0;
        const legR = isWalkA ? 3 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const lungeY = isAtk ? 3 : 0;

        // Đuôi lớn lấp ló phía sau
        px(ctx, 23, 36 + bobY, 10, 7, hideDeep);

        // Cặp đùi cơ bắp khổng lồ & chân trụ 3 móng 2 bên
        px(ctx, 12, 29 + bobY + legL * 0.5, 10, 12, hideD);
        px(ctx, 13, 40 + bobY + legL, 7, 7, hide);
        px(ctx, 12, 46 + bobY + legL, 9, 4, claw);

        px(ctx, 34, 29 + bobY + legR * 0.5, 10, 12, hideD);
        px(ctx, 36, 40 + bobY + legR, 7, 7, hide);
        px(ctx, 35, 46 + bobY + legR, 9, 4, claw);

        // Thân ngực rộng đồ sộ & bụng sáng
        px(ctx, 16, 20 + bobY, 24, 18, hide);
        px(ctx, 20, 24 + bobY, 16, 13, belly);

        // Cặp tay trước 2 ngón tí hon kinh điển cụp trước ngực
        px(ctx, 15, 27 + bobY, 4, 5, hideD);
        px(ctx, 16, 31 + bobY, 3, 2, claw);
        px(ctx, 37, 27 + bobY, 4, 5, hideD);
        px(ctx, 37, 31 + bobY, 3, 2, claw);

        // HỘP SỌ BẠO CHÚA VUÔNG DÀY KHỔNG LỒ (+15% điểm nhấn!)
        px(ctx, 17, 7 + bobY + lungeY, 22, 17, hide);
        px(ctx, 19, 6 + bobY + lungeY, 18, 3, hideL);
        // Gờ xương chân mày vàng kim dữ tợn hai bên trán
        const browH = isMale ? 4 : 3;
        px(ctx, 16, 10 + bobY + lungeY, 6, browH, gold);
        px(ctx, 34, 10 + bobY + lungeY, 6, browH, gold);
        px(ctx, 17, 13 + bobY + lungeY, 22, 2, hideDeep);

        // Mắt Bạo Chúa sắc lạnh
        if (isBlink) {
          px(ctx, 18, 15 + bobY + lungeY, 4, 1, pal.eye);
          px(ctx, 34, 15 + bobY + lungeY, 4, 1, pal.eye);
        } else {
          px(ctx, 18, 14 + bobY + lungeY, 4, 3, pal.eyeWhite);
          px(ctx, 19, 15 + bobY + lungeY, 2, 2, pal.eye);
          px(ctx, 34, 14 + bobY + lungeY, 4, 3, pal.eyeWhite);
          px(ctx, 35, 15 + bobY + lungeY, 2, 2, pal.eye);
        }

        // Bộ hàm nghiền xương khổng lồ & nanh trắng
        if (isAtk) {
          // Há ngoác hàm gầm cắn nghiền AOE!
          px(ctx, 19, 20 + bobY + lungeY, 18, 11, mouthIn);
          px(ctx, 18, 30 + bobY + lungeY, 20, 4, hideD); // Hàm dưới nặng nề
          // Hai hàng nanh cỡ lớn sắc lẹm
          px(ctx, 20, 20 + bobY + lungeY, 2, 4, fang);
          px(ctx, 25, 20 + bobY + lungeY, 2, 4, fang);
          px(ctx, 29, 20 + bobY + lungeY, 2, 4, fang);
          px(ctx, 34, 20 + bobY + lungeY, 2, 4, fang);
          px(ctx, 22, 27 + bobY + lungeY, 2, 3, fang);
          px(ctx, 27, 27 + bobY + lungeY, 2, 3, fang);
          px(ctx, 32, 27 + bobY + lungeY, 2, 3, fang);
        } else {
          px(ctx, 19, 22 + bobY + lungeY, 18, 4, hideD);
          px(ctx, 20, 23 + bobY + lungeY, 2, 3, fang);
          px(ctx, 25, 23 + bobY + lungeY, 2, 3, fang);
          px(ctx, 29, 23 + bobY + lungeY, 2, 3, fang);
          px(ctx, 34, 23 + bobY + lungeY, 2, 3, fang);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -3 : isWalkB ? 3 : 0;
        const legR = isWalkA ? 3 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -2 : isWalkB ? 2 : (isBlink ? 1 : 0);

        // Đỉnh hộp sọ rộng & gờ xương mày vàng nhô 2 bên
        px(ctx, 18, 7 + bobY, 20, 12, hide);
        px(ctx, 20, 6 + bobY, 16, 3, hideL);
        px(ctx, 16, 9 + bobY, 4, 3, gold);
        px(ctx, 36, 9 + bobY, 4, 3, gold);

        // Cặp đùi & chân trụ khổng lồ 2 bên
        px(ctx, 12, 28 + bobY + legL * 0.5, 10, 12, hideD);
        px(ctx, 13, 39 + bobY + legL, 7, 7, hide);
        px(ctx, 12, 45 + bobY + legL, 9, 4, claw);

        px(ctx, 34, 28 + bobY + legR * 0.5, 10, 12, hideD);
        px(ctx, 36, 39 + bobY + legR, 7, 7, hide);
        px(ctx, 35, 45 + bobY + legR, 9, 4, claw);

        // Thân lưng rộng đồ sộ với vằn hổ sẫm + điểm nhấn vảy vàng kim
        px(ctx, 16, 18 + bobY, 24, 19, hide);
        px(ctx, 18, 21 + bobY, 20, 3, hideDeep);
        px(ctx, 18, 28 + bobY, 20, 3, hideDeep);
        // Hàng vảy gai sống lưng vàng kim uy quyền
        for (let gy = 14; gy <= 35; gy += 5) {
          px(ctx, 26, gy + bobY, 4, 3, gold);
        }

        // Đuôi lớn vạm vỡ vẩy giữ thăng bằng
        px(ctx, 22 + tailWag * 0.5, 35 + bobY, 12, 7, hide);
        px(ctx, 24 + tailWag, 41 + bobY, 8, 7, hideD);
        px(ctx, 25 + tailWag, 47 + bobY, 6, 4, hideDeep);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(56, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 4 : isWalkB ? -4 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      // Khi attack: hạ cổ lao tới trước & há ngoác hàm nghiền xương AOE!
      const atkX = isAtk ? 3 : 0;
      const atkY = isAtk ? 3 : 0;
      const tailLift = isAtk ? -2 : (isWalkA ? -1 : isWalkB ? 1 : 0);

      // Chân sau bên xa (màu tối sâu)
      px(ctx, 19 - stride * 0.6, 29 + bobY, 9, 12, hideDeep);
      px(ctx, 18 - stride, 39 + bobY, 7, 8, hideDeep);
      px(ctx, 18 - stride, 46 + bobY, 9, 4, claw);

      // Đuôi cơ bắp dày nặng cân bằng bên trái
      px(ctx, 1, 25 + bobY + tailLift, 9, 5, hideD);
      px(ctx, 7, 22 + bobY + tailLift * 0.6, 11, 9, hide);
      px(ctx, 9, 22 + bobY + tailLift * 0.6, 8, 2, hideL);
      px(ctx, 9, 24 + bobY + tailLift * 0.6, 3, 4, hideDeep);

      // Thân Bạo Chúa đồ sộ săn chắc + vằn hổ sẫm + vảy điểm nhấn vàng kim
      px(ctx, 14, 19 + bobY, 21, 16, hide);
      px(ctx, 16, 18 + bobY, 17, 3, hideL);
      px(ctx, 17, 20 + bobY, 3, 8, hideDeep);
      px(ctx, 23, 20 + bobY, 3, 8, hideDeep);
      px(ctx, 29, 20 + bobY, 3, 7, hideDeep);
      // Điểm nhấn sọc vàng vương giả trên vai & lưng
      px(ctx, 19, 19 + bobY, 3, 3, gold);
      px(ctx, 25, 19 + bobY, 3, 3, gold);
      px(ctx, 17, 32 + bobY, 15, 4, belly);

      // Chân sau bên gần (cơ đùi khổng lồ, bước đi rung chuyển mặt đất!)
      px(ctx, 17 + stride * 0.5, 26 + bobY, 11, 14, hide);
      px(ctx, 19 + stride * 0.5, 27 + bobY, 5, 8, hideL);
      px(ctx, 18 + stride, 39 + bobY, 7, 8, hideD);
      px(ctx, 18 + stride, 46 + bobY, 10, 4, claw);

      // Cặp tay trước 2 ngón tí hon kinh điển của T-Rex!
      px(ctx, 32, 30 + bobY, 5, 3, hideD);
      px(ctx, 35, 32 + bobY, 3, 2, claw);

      // Cổ bò vạm vỡ nối liền hộp sọ khổng lồ
      px(ctx, 28 + atkX * 0.4, 13 + bobY + atkY * 0.6, 10, 15, hide);
      px(ctx, 31 + atkX * 0.4, 21 + bobY + atkY * 0.6, 6, 8, belly);
      if (isMale) {
        // Vảy gai gáy vàng kim của T-Rex Đực
        px(ctx, 27 + atkX * 0.4, 13 + bobY + atkY * 0.6, 3, 3, gold);
        px(ctx, 29 + atkX * 0.4, 10 + bobY + atkY * 0.6, 3, 3, gold);
      }

      // HỘP SỌ BẠO CHÚA KHỔNG LỒ (+15% ĐIỂM NHẤN — VUÔNG DÀY UY QUYỀN!)
      px(ctx, 33 + atkX, 7 + bobY + atkY, 19, 13, hide);
      px(ctx, 35 + atkX, 6 + bobY + atkY, 15, 3, hideL);
      px(ctx, 48 + atkX, 10 + bobY + atkY, 5, 9, hide); // Mõm vuông dày cực khỏe

      // Gờ xương chân mày vàng kim sắc nét
      px(ctx, 38 + atkX, 7 + bobY + atkY, isMale ? 7 : 5, 3, goldD);
      px(ctx, 37 + atkX, 6 + bobY + atkY, isMale ? 6 : 4, 3, gold);

      // Mắt Bạo Chúa hung tợn
      if (isBlink) {
        px(ctx, 38 + atkX, 12 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 38 + atkX, 11 + bobY + atkY, 4, 3, pal.eyeWhite);
        px(ctx, 39 + atkX, 12 + bobY + atkY, 2, 2, pal.eye);
      }

      // Bộ hàm nghiền xương & 2 hàng nanh cỡ lớn trắng sắc
      if (isAtk) {
        // Há toạc hàm khổng lồ cắn xé AOE!
        px(ctx, 38 + atkX, 18 + bobY + atkY, 14, 9, mouthIn);
        px(ctx, 36 + atkX, 26 + bobY + atkY, 16, 4, hideD); // Hàm dưới dày nặng hạ sâu
        // Hàng nanh nghiền xương trên & dưới
        px(ctx, 40 + atkX, 18 + bobY + atkY, 2, 4, fang);
        px(ctx, 44 + atkX, 18 + bobY + atkY, 2, 4, fang);
        px(ctx, 49 + atkX, 18 + bobY + atkY, 2, 4, fang);
        px(ctx, 42 + atkX, 23 + bobY + atkY, 2, 3, fang);
        px(ctx, 47 + atkX, 23 + bobY + atkY, 2, 3, fang);
        // Vệt sáng đớp hàm nghiền xương!
        px(ctx, 52 + atkX, 19 + bobY + atkY, 2, 6, fang);
      } else {
        px(ctx, 38 + atkX, 19 + bobY + atkY, 14, 3, hideD);
        px(ctx, 41 + atkX, 19 + bobY + atkY, 2, 3, fang);
        px(ctx, 45 + atkX, 19 + bobY + atkY, 2, 3, fang);
        px(ctx, 49 + atkX, 19 + bobY + atkY, 2, 3, fang);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[TREX_MODEL.id] = TREX_MODEL;
})();