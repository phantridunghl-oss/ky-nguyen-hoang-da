/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #20 (Đợt 4 — Hung Thần Đỉnh Cao Hệ Cạn)
 * Loài: Spinosaurus (id: 'spinosaurus') — Hệ Cạn | Tier 3 (Bá Chủ Sông Ngòi, Cánh Buồm Khổng Lồ & Cào Cắn AOE)
 * Đặt file tại: data/models/model_spinosaurus.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 56x56 px (Tier 3 Giant Apex) | 4 hướng x 6 frame cốt lõi -> 336x224px Offscreen Sheet (~300KB RAM).
 * - Silhouette đặc trưng: **Cánh buồm lưng vòm khổng lồ (+15% điểm nhấn)** màu cam rực (#ff7d38) có các nan xương
 *   dọc nổi khối và viền sáng nắng, **mõm cá sấu thuôn dài** đầy răng nanh hình nón kèm mào mũi nhỏ, **đôi tay trước
 *   3 vuốt móc dài sắc lẹm** và đuôi vây chèo lưỡng cư màu xanh ngọc sông (#2b8a82).
 * - Chi tiết giới tính: Con Đực (♂) cánh buồm lưng vươn cao rực rỡ vượt trội + mào mũi nổi rõ;
 *   Con Cái (♀) cánh buồm uốn cong gọn hơn, dáng thân thuôn lướt nhanh.
 * - Tư thế attack: Vươn cổ há toạc mõm cá sấu đầy nanh kết hợp vung cặp vuốt móc khổng lồ cào AOE kèm vệt sáng.
 * - Đầy đủ touchRadius (52px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const SPINOSAURUS_MODEL = {
    id: 'spinosaurus',
    name: 'Spinosaurus',
    habitat: 'land',
    frameW: 56,
    frameH: 56,
    displayW: 86,
    displayH: 86,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Giant Apex thân dài buồm lớn, bán kính chạm rộng ~24%)
    touchRadius: 52,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -45 },
      up:    { x: 0,   y: -46 },
      left:  { x: -23, y: -41 },
      right: { x: 23,  y: -41 }
    },
    // Điểm yên cưỡi ngay chân trước cánh buồm lưng chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -34 },
      up:    { x: 0,  y: -34 },
      left:  { x: 4,  y: -34 },
      right: { x: -4, y: -34 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -38 },
      left:  { x: -34, y: -30 },
      right: { x: 34,  y: -30 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ mõm cá sấu
    muzzleAnchor: {
      down:  { x: 0,   y: -22 },
      up:    { x: 0,   y: -40 },
      left:  { x: -36, y: -30 },
      right: { x: 36,  y: -30 }
    },

    /**
     * Vẽ 1 frame vào cell 56x56 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const hide = pal.base;          // Xanh ngọc sông sâu (#2b8a82 hoặc màu đột biến/nguyên tố)
      const hideD = pal.dark;         // Bóng cơ bắp đậm
      const hideDeep = pal.deep;      // Vằn lưng & chân xa tối sâu
      const hideL = pal.light;        // Highlight sống lưng & đỉnh sọ
      const belly = pal.belly;        // Bụng sáng cát sông
      const sail = pal.accent;        // Cánh buồm cam hoàng hôn (#ff7d38)
      const sailD = pal.accentDark;   // Nan xương dọc trên cánh buồm
      const sailL = '#ffd17a';        // Viền đỉnh cánh buồm rực sáng
      const fang = '#ffffff';         // Nanh nhọn & vệt chém trắng sắc
      const claw = '#242026';         // Móng vuốt sắc tối
      const mouthIn = '#6b1c2a';      // Khoang miệng đỏ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ nằm nghiêng hẳn sang bên, cánh buồm cam rực trải rõ trên lưng, mõm cá sấu hé lộ nanh, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(56, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi vây chèo dài nằm ngang bên trái
        px(ctx, 1, 35, 13, 5, hideD);
        px(ctx, 3, 33, 9, 3, sail); // Vây chèo trên đuôi

        // Cánh buồm khổng lồ trải vòm phía trên thân nằm nghiêng
        const koSailH = isMale ? 10 : 7;
        px(ctx, 13, 27 - koSailH, 18, koSailH + 2, sail);
        px(ctx, 15, 27 - koSailH, 14, 2, sailL);
        px(ctx, 16, 27 - koSailH + 2, 2, koSailH - 1, sailD);
        px(ctx, 21, 27 - koSailH + 1, 2, koSailH, sailD);
        px(ctx, 26, 27 - koSailH + 2, 2, koSailH - 1, sailD);

        // Chân sau duỗi bệt trên đất
        px(ctx, 14, 38, 13, 6, hideD);
        px(ctx, 24, 41, 8, 4, hideDeep);
        px(ctx, 31, 42, 3, 3, claw);

        // Thân dài nằm nghiêng + bụng sáng
        px(ctx, 12, 27, 21, 14, hide);
        px(ctx, 15, 26, 15, 3, hideL);
        px(ctx, 15, 37, 15, 4, belly);
        // Tay trước 3 vuốt buông thõng
        px(ctx, 29, 36, 6, 4, hideD);
        px(ctx, 34, 38, 3, 3, claw);

        // Cổ & mõm cá sấu dài gục sang phải
        px(ctx, 31, 27, 6, 8, hide);
        px(ctx, 35, 27, 18, 8, hide);
        px(ctx, 37, 26, 12, 2, hideL);
        px(ctx, 41, 25, 3, 2, sail); // Mào mũi
        // Mõm hé mở lộ nanh
        px(ctx, 41, 34, 11, 3, mouthIn);
        px(ctx, 43, 34, 1, 2, fang);
        px(ctx, 47, 34, 1, 2, fang);
        px(ctx, 50, 34, 1, 2, fang);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 38, 29, 2, 1, '#12141c');
        px(ctx, 40, 30, 1, 1, '#12141c');
        px(ctx, 38, 31, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -3 : isWalkB ? 3 : 0;
        const legR = isWalkA ? 3 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const lungeY = isAtk ? 3 : 0;

        // CÁNH BUỒM LƯNG CAO SỪNG SỮNG PHÍA SAU ĐẦU (+15% điểm nhấn!)
        const sailTop = isMale ? 3 : 6;
        px(ctx, 25, sailTop + bobY, 6, 18 - sailTop, sail);
        px(ctx, 26, sailTop + bobY, 4, 3, sailL);
        px(ctx, 27, sailTop + 3 + bobY, 2, 13 - sailTop, sailD);

        // Cặp đùi cơ bắp & chân chạy khỏe 2 bên
        px(ctx, 13, 30 + bobY + legL * 0.5, 9, 11, hideD);
        px(ctx, 14, 40 + bobY + legL, 6, 7, hide);
        px(ctx, 13, 46 + bobY + legL, 8, 3, claw);

        px(ctx, 34, 30 + bobY + legR * 0.5, 9, 11, hideD);
        px(ctx, 36, 40 + bobY + legR, 6, 7, hide);
        px(ctx, 35, 46 + bobY + legR, 8, 3, claw);

        // Thân vạm vỡ & ngực bụng sáng
        px(ctx, 17, 21 + bobY, 22, 17, hide);
        px(ctx, 21, 24 + bobY, 14, 13, belly);

        // Đôi tay trước 3 vuốt móc dài sắc lẹm (vung rộng chém AOE khi attack!)
        const armLift = isAtk ? -4 : 0;
        px(ctx, 10, 25 + bobY + armLift, 8, 8, hideD);
        px(ctx, 8, 32 + bobY + armLift, 6, 5, claw);
        px(ctx, 38, 25 + bobY + armLift, 8, 8, hideD);
        px(ctx, 42, 32 + bobY + armLift, 6, 5, claw);
        if (isAtk) {
          px(ctx, 6, 35 + bobY + armLift, 3, 3, fang);
          px(ctx, 47, 35 + bobY + armLift, 3, 3, fang);
        }

        // Đầu & mõm cá sấu thuôn dài vươn xuống phía trước
        px(ctx, 20, 12 + bobY + lungeY, 16, 13, hide);
        px(ctx, 22, 11 + bobY + lungeY, 12, 3, hideL);
        px(ctx, 26, 10 + bobY + lungeY, 4, 4, sail); // Mào mũi cam nổi bật

        // Mắt sắc lạnh hai bên
        if (isBlink) {
          px(ctx, 21, 17 + bobY + lungeY, 3, 1, pal.eye);
          px(ctx, 32, 17 + bobY + lungeY, 3, 1, pal.eye);
        } else {
          px(ctx, 21, 16 + bobY + lungeY, 3, 3, pal.eyeWhite);
          px(ctx, 22, 17 + bobY + lungeY, 2, 2, pal.eye);
          px(ctx, 32, 16 + bobY + lungeY, 3, 3, pal.eyeWhite);
          px(ctx, 32, 17 + bobY + lungeY, 2, 2, pal.eye);
        }

        // Mõm cá sấu hẹp dài & hàng răng nanh sắc nhọn
        if (isAtk) {
          px(ctx, 22, 22 + bobY + lungeY, 12, 11, mouthIn);
          px(ctx, 21, 32 + bobY + lungeY, 14, 3, hideD);
          px(ctx, 23, 22 + bobY + lungeY, 2, 3, fang);
          px(ctx, 27, 22 + bobY + lungeY, 2, 3, fang);
          px(ctx, 31, 22 + bobY + lungeY, 2, 3, fang);
          px(ctx, 24, 30 + bobY + lungeY, 2, 2, fang);
          px(ctx, 30, 30 + bobY + lungeY, 2, 2, fang);
        } else {
          px(ctx, 22, 22 + bobY + lungeY, 12, 9, hide);
          px(ctx, 23, 29 + bobY + lungeY, 10, 3, hideD);
          px(ctx, 23, 30 + bobY + lungeY, 2, 2, fang);
          px(ctx, 27, 30 + bobY + lungeY, 2, 2, fang);
          px(ctx, 31, 30 + bobY + lungeY, 2, 2, fang);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -3 : isWalkB ? 3 : 0;
        const legR = isWalkA ? 3 : isWalkB ? -3 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -2 : isWalkB ? 2 : (isBlink ? 1 : 0);

        // Đầu & cổ thuôn dài phía trên
        px(ctx, 22, 8 + bobY, 12, 12, hide);
        px(ctx, 24, 7 + bobY, 8, 3, hideL);

        // Cặp đùi & chân sau hai bên
        px(ctx, 13, 28 + bobY + legL * 0.5, 9, 11, hideD);
        px(ctx, 14, 38 + bobY + legL, 6, 7, hide);
        px(ctx, 13, 44 + bobY + legL, 8, 3, claw);

        px(ctx, 34, 28 + bobY + legR * 0.5, 9, 11, hideD);
        px(ctx, 36, 38 + bobY + legR, 6, 7, hide);
        px(ctx, 35, 44 + bobY + legR, 8, 3, claw);

        // Thân sau & vằn sông sẫm
        px(ctx, 17, 19 + bobY, 22, 18, hide);
        px(ctx, 18, 23 + bobY, 20, 2, hideDeep);
        px(ctx, 18, 30 + bobY, 20, 2, hideDeep);

        // Đuôi vây chèo dài vẩy mạnh
        px(ctx, 24 + tailWag * 0.5, 36 + bobY, 8, 7, hide);
        px(ctx, 25 + tailWag, 42 + bobY, 6, 8, hideD);
        px(ctx, 27 + tailWag, 40 + bobY, 2, 10, sail); // Sống vây chèo trên đuôi

        // CÁNH BUỒM LƯNG CAM RỰC SỪNG SỮNG DỌC CHÍNH GIỮA LƯNG (+15% điểm nhấn!)
        const sailTop = isMale ? 4 : 7;
        px(ctx, 25, sailTop + bobY, 6, 33 - sailTop, sail);
        px(ctx, 26, sailTop + bobY, 4, 4, sailL);
        px(ctx, 27, sailTop + 4 + bobY, 2, 26 - sailTop, sailD);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(56, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 4 : isWalkB ? -4 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      // Khi attack: vươn cổ dài đớp mõm cá sấu + vung đôi vuốt móc chém AOE cực uy lực!
      const atkX = isAtk ? 3 : 0;
      const atkY = isAtk ? 2 : 0;
      const tailLift = isAtk ? -2 : (isWalkA ? -1 : isWalkB ? 1 : 0);

      // Chân sau bên xa (màu tối sâu)
      px(ctx, 21 - stride * 0.6, 30 + bobY, 8, 11, hideDeep);
      px(ctx, 20 - stride, 39 + bobY, 6, 8, hideDeep);
      px(ctx, 20 - stride, 46 + bobY, 8, 3, claw);

      // Đuôi vây chèo lưỡng cư dài cân bằng bên trái
      px(ctx, 1, 26 + bobY + tailLift, 11, 6, hideD);
      px(ctx, 2, 23 + bobY + tailLift, 9, 4, sail); // Vây chèo cam trên đuôi
      px(ctx, 9, 25 + bobY + tailLift * 0.6, 10, 8, hide);
      px(ctx, 11, 24 + bobY + tailLift * 0.6, 7, 2, hideL);

      // CÁNH BUỒM LƯNG KHỔNG LỒ (+15% ĐIỂM NHẤN — BIỂU TƯỢNG CỦA SPINOSAURUS!)
      const sailTop = isMale ? 5 : 8;
      // Vòm cánh buồm bậc thang sắc nét (không dùng hình tròn thô!)
      px(ctx, 14, sailTop + 5 + bobY, 19, 17 - sailTop, sail);
      px(ctx, 16, sailTop + 2 + bobY, 15, 4, sail);
      px(ctx, 19, sailTop + bobY, 9, 3, sailL); // Đỉnh buồm rực sáng
      px(ctx, 16, sailTop + 2 + bobY, 3, 2, sailL);
      px(ctx, 28, sailTop + 2 + bobY, 3, 2, sailL);
      // Các nan xương dọc đặc trưng căng cánh buồm
      px(ctx, 16, sailTop + 5 + bobY, 2, 16 - sailTop, sailD);
      px(ctx, 20, sailTop + 3 + bobY, 2, 18 - sailTop, sailD);
      px(ctx, 24, sailTop + 2 + bobY, 2, 19 - sailTop, sailD);
      px(ctx, 28, sailTop + 4 + bobY, 2, 17 - sailTop, sailD);

      // Thân dài mạnh mẽ + vằn nước sâu + bụng sáng
      px(ctx, 14, 22 + bobY, 21, 14, hide);
      px(ctx, 16, 21 + bobY, 17, 3, hideL);
      px(ctx, 18, 23 + bobY, 3, 7, hideDeep);
      px(ctx, 25, 23 + bobY, 3, 7, hideDeep);
      px(ctx, 17, 33 + bobY, 15, 4, belly);

      // Chân sau bên gần (đùi khỏe, bước sải oai vệ)
      px(ctx, 19 + stride * 0.5, 28 + bobY, 9, 12, hide);
      px(ctx, 21 + stride * 0.5, 29 + bobY, 4, 7, hideL);
      px(ctx, 20 + stride, 39 + bobY, 6, 8, hideD);
      px(ctx, 20 + stride, 46 + bobY, 9, 3, claw);

      // Đôi tay trước 3 vuốt móc khổng lồ (vũ khí cào xé đặc sản của Spinosaurus!)
      const clawX = isAtk ? 4 : 0;
      const clawY = isAtk ? -3 : 0;
      px(ctx, 31 + clawX * 0.5, 29 + bobY + clawY, 7, 5, hideD);
      px(ctx, 35 + clawX, 32 + bobY + clawY, 5, 6, hide);
      px(ctx, 38 + clawX, 36 + bobY + clawY, 5, 4, claw);
      if (isAtk) {
        // Vệt chém vuốt móc cực sắc!
        px(ctx, 43 + clawX, 34 + bobY + clawY, 3, 4, fang);
      }

      // Cổ dài uốn cong hình chữ S đặc trưng
      px(ctx, 30 + atkX * 0.4, 15 + bobY + atkY * 0.6, 8, 14, hide);
      px(ctx, 32 + atkX * 0.4, 22 + bobY + atkY * 0.6, 5, 8, belly);

      // ĐẦU & MÕM CÁ SẤU THUÔN DÀI ĐẶC TRƯNG (+15% silhouette!)
      px(ctx, 34 + atkX, 12 + bobY + atkY, 11, 9, hide);
      px(ctx, 43 + atkX, 14 + bobY + atkY, 10, 6, hide); // Mõm cá sấu hẹp dài vươn xa!
      px(ctx, 36 + atkX, 11 + bobY + atkY, 11, 2, hideL);
      // Mào mũi nhỏ màu cam trước mắt
      px(ctx, 41 + atkX, 10 + bobY + atkY, isMale ? 4 : 3, 3, sail);

      // Mắt hung tợn
      if (isBlink) {
        px(ctx, 38 + atkX, 15 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 38 + atkX, 14 + bobY + atkY, 3, 3, pal.eyeWhite);
        px(ctx, 39 + atkX, 15 + bobY + atkY, 2, 2, pal.eye);
      }

      // Hàm cá sấu dài & hàng răng nanh hình nón trắng sắc lẹm
      if (isAtk) {
        // Há rộng mõm cá sấu đớp AOE!
        px(ctx, 39 + atkX, 19 + bobY + atkY, 13, 6, mouthIn);
        px(ctx, 38 + atkX, 24 + bobY + atkY, 14, 3, hideD); // Hàm dưới dài mở rộng
        // Hàng răng nanh hình nón dày đặc
        px(ctx, 41 + atkX, 19 + bobY + atkY, 2, 3, fang);
        px(ctx, 45 + atkX, 19 + bobY + atkY, 2, 3, fang);
        px(ctx, 49 + atkX, 19 + bobY + atkY, 2, 3, fang);
        px(ctx, 43 + atkX, 22 + bobY + atkY, 2, 2, fang);
        px(ctx, 47 + atkX, 22 + bobY + atkY, 2, 2, fang);
      } else {
        px(ctx, 39 + atkX, 19 + bobY + atkY, 13, 2, hideD);
        px(ctx, 42 + atkX, 20 + bobY + atkY, 2, 2, fang);
        px(ctx, 46 + atkX, 20 + bobY + atkY, 2, 2, fang);
        px(ctx, 50 + atkX, 20 + bobY + atkY, 2, 2, fang);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[SPINOSAURUS_MODEL.id] = SPINOSAURUS_MODEL;
})();