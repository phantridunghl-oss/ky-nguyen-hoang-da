/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #23 (Đợt 5 — Đầm Lầy & Thủy Sinh Cận Bờ)
 * Loài: Ếch Khổng Lồ (id: 'giant_frog') — Hệ Nước/Đầm Lầy | Tier 1 (Cưỡi Nhảy Xa ⚥, Quất Lưỡi & Săn Côn Trùng)
 * Đặt file tại: data/models/model_giant_frog.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 44x44 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 264x176px Sheet (~185KB RAM).
 * - Silhouette đặc trưng: **Đôi mắt lồi cỡ lớn nhô cao trên đỉnh đầu (+15% điểm nhấn)**, **túi thanh quản vàng kem
 *   (#ffe17a) phồng nhẹ khi thở (idle_b)**, thân bè xanh ngọc đầm lầy (#45a858) điểm đốm vàng sắc nét, **cặp đùi sau
 *   gập lò xo cơ bắp có chân màng rộng** bung mạnh khi nhảy/bơi (walk_a/walk_b).
 * - Tư thế attack: Há rộng miệng phóng chiếc lưỡi dính màu hồng rực (#ff5e7e) quất thẳng tới trước cực rõ!
 * - Tư thế ko_down: Nằm bẹp duỗi thẳng 2 chân màng, thè nhẹ đầu lưỡi và đôi mắt lồi nhắm > tách biệt rõ.
 * - Đầy đủ touchRadius (38px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const GIANT_FROG_MODEL = {
    id: 'giant_frog',
    name: 'Ếch Khổng Lồ',
    habitat: 'water',
    frameW: 44,
    frameH: 44,
    displayW: 60,
    displayH: 60,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 1 thân bè đầm lầy, bán kính chạm rộng ~25%)
    touchRadius: 38,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -31 },
      up:    { x: 0,   y: -31 },
      left:  { x: -13, y: -30 },
      right: { x: 13,  y: -30 }
    },
    // Điểm yên cưỡi trên lưng rộng ngay sau cặp mắt lồi chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -23 },
      up:    { x: 0,  y: -23 },
      left:  { x: 3,  y: -23 },
      right: { x: -3, y: -23 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -28 },
      left:  { x: -20, y: -20 },
      right: { x: 20,  y: -20 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi phóng lưỡi / bắn chiêu nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -29 },
      left:  { x: -22, y: -20 },
      right: { x: 22,  y: -20 }
    },

    /**
     * Vẽ 1 frame vào cell 44x44 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const skin = pal.base;          // Xanh lục đầm lầy (#45a858 hoặc màu đột biến/nguyên tố)
      const skinD = pal.dark;         // Bóng cơ đùi & hông đậm
      const skinDeep = pal.deep;      // Vằn lưng & chân xa tối sâu
      const skinL = pal.light;        // Highlight sống lưng ẩm ướt
      const belly = pal.belly;        // Bụng sáng vàng nhạt
      const gold = pal.accent;        // Túi thanh quản & đốm đầm lầy vàng kem (#ffe17a)
      const goldD = pal.accentDark;   // Viền túi cổ đậm
      const tongue = '#ff5e7e';       // Lưỡi dính phóng xa hồng đỏ
      const tongueL = '#ffb3c4';      // Highlight bóng ướt đầu lưỡi
      const mouthIn = '#701c32';      // Khoang miệng đỏ sẫm

      const isCroak = frameName === 'idle_b'; // Thở phồng túi cổ + chớp mắt
      const isHopA = frameName === 'walk_a';  // Nhún lò xo chuẩn bị bật
      const isHopB = frameName === 'walk_b';  // Bật nhảy duỗi chân màng!
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Nằm bẹp duỗi thẳng 2 chân màng phía sau, đầu gục thè nhẹ đầu lưỡi hồng, mắt lồi nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(44, 0);
          ctx.scale(-1, 1);
        }
        // Chân sau có màng duỗi thẳng bất lực bên trái
        px(ctx, 2, 30, 12, 5, skinD);
        px(ctx, 1, 33, 6, 4, skinDeep); // Màng chân xòe

        // Thân ếch bè nằm bẹp sát đất
        px(ctx, 11, 22, 22, 13, skin);
        px(ctx, 14, 21, 15, 3, skinL);
        px(ctx, 15, 25, 3, 3, gold);
        px(ctx, 22, 24, 3, 3, gold);
        px(ctx, 14, 32, 16, 4, belly);

        // Chân trước duỗi xuôi
        px(ctx, 26, 33, 7, 4, skinD);

        // Mắt lồi gục bên phải (nhắm chữ >)
        px(ctx, 28, 18, 6, 6, skin);
        px(ctx, 29, 20, 2, 1, '#12141c');
        px(ctx, 31, 21, 1, 1, '#12141c');
        px(ctx, 29, 22, 2, 1, '#12141c');

        // Miệng hé & đầu lưỡi hồng thè nhẹ ra ngoài
        px(ctx, 33, 27, 4, 4, mouthIn);
        px(ctx, 35, 29, 6, 3, tongue);
        px(ctx, 38, 29, 2, 1, tongueL);
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const hopY = isHopB ? -4 : isHopA ? 2 : 0;
        const sacPuff = isCroak ? 2 : 0;

        // Cặp đùi sau gập lò xo to khỏe 2 bên hông (bung dài xuống khi bật nhảy walk_b!)
        px(ctx, 6, 21 + hopY, 8, 12, skinD);
        px(ctx, 30, 21 + hopY, 8, 12, skinD);
        if (isHopB) {
          px(ctx, 5, 32 + hopY, 7, 7, skin);
          px(ctx, 32, 32 + hopY, 7, 7, skin);
        } else {
          px(ctx, 5, 31 + hopY, 8, 4, skinDeep); // Bàn chân màng bám đất
          px(ctx, 31, 31 + hopY, 8, 4, skinDeep);
        }

        // Thân bè chắc nịch + đốm đầm lầy vàng
        px(ctx, 11, 16 + hopY, 22, 17, skin);
        px(ctx, 14, 15 + hopY, 16, 4, skinL);
        px(ctx, 13, 20 + hopY, 3, 2, gold);
        px(ctx, 28, 20 + hopY, 3, 2, gold);

        // Hai chân trước chống thẳng phía trước
        px(ctx, 11, 28 + hopY, 5, 9, skin);
        px(ctx, 10, 35 + hopY, 7, 3, skinD);
        px(ctx, 28, 28 + hopY, 5, 9, skin);
        px(ctx, 27, 35 + hopY, 7, 3, skinD);

        // Túi thanh quản vàng kem phồng dưới cằm (phồng to hơn khi idle_b!)
        px(ctx, 15, 25 + hopY, 14, 7 + sacPuff, gold);
        px(ctx, 17, 26 + hopY, 10, 4 + sacPuff, belly);

        // ĐÔI MẮT LỒI CỠ LỚN NHÔ CAO (+15% ĐIỂM NHẤN — NHẬN DIỆN NGAY TRÊN MOBILE!)
        px(ctx, 11, 10 + hopY, 7, 7, skin);
        px(ctx, 26, 10 + hopY, 7, 7, skin);
        px(ctx, 12, 9 + hopY, 5, 2, skinL);
        px(ctx, 27, 9 + hopY, 5, 2, skinL);
        if (isCroak) {
          px(ctx, 12, 13 + hopY, 5, 1, pal.eye);
          px(ctx, 27, 13 + hopY, 5, 1, pal.eye);
        } else {
          px(ctx, 12, 11 + hopY, 5, 4, gold);
          px(ctx, 13, 12 + hopY, 3, 2, pal.eye);
          px(ctx, 13, 11 + hopY, 1, 1, pal.eyeWhite);
          px(ctx, 27, 11 + hopY, 5, 4, gold);
          px(ctx, 28, 12 + hopY, 3, 2, pal.eye);
          px(ctx, 28, 11 + hopY, 1, 1, pal.eyeWhite);
        }

        // Miệng rộng & cú phóng lưỡi dính hồng rực khi attack!
        if (isAtk) {
          px(ctx, 14, 21 + hopY, 16, 6, mouthIn);
          // Lưỡi dính phóng dài thẳng xuống phía trước
          px(ctx, 19, 23 + hopY, 6, 16, tongue);
          px(ctx, 20, 24 + hopY, 2, 13, tongueL);
          px(ctx, 18, 37 + hopY, 8, 4, tongue); // Đầu lưỡi bết dính
          px(ctx, 20, 38 + hopY, 4, 2, tongueL);
        } else {
          px(ctx, 14, 22 + hopY, 16, 2, skinDeep);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const hopY = isHopB ? -4 : isHopA ? 2 : 0;

        // Đôi mắt lồi nhô rõ phía trên đầu
        px(ctx, 11, 9 + hopY, 7, 6, skin);
        px(ctx, 26, 9 + hopY, 7, 6, skin);
        px(ctx, 12, 8 + hopY, 5, 2, gold);
        px(ctx, 27, 8 + hopY, 5, 2, gold);

        // Cặp đùi sau gập mạnh 2 bên (duỗi dài khi nhảy walk_b!)
        px(ctx, 6, 20 + hopY, 8, 13, skinD);
        px(ctx, 30, 20 + hopY, 8, 13, skinD);
        if (isHopB) {
          px(ctx, 5, 32 + hopY, 7, 8, skin);
          px(ctx, 32, 32 + hopY, 7, 8, skin);
        } else {
          px(ctx, 5, 31 + hopY, 8, 4, skinDeep);
          px(ctx, 31, 31 + hopY, 8, 4, skinDeep);
        }

        // Lưng rộng mượt ẩm ướt có vằn đầm lầy & đốm vàng cân xứng
        px(ctx, 11, 14 + hopY, 22, 20, skin);
        px(ctx, 15, 13 + hopY, 14, 4, skinL);
        px(ctx, 13, 19 + hopY, 18, 2, skinDeep);
        px(ctx, 13, 26 + hopY, 18, 2, skinDeep);
        px(ctx, 15, 22 + hopY, 3, 3, gold);
        px(ctx, 26, 22 + hopY, 3, 3, gold);
        px(ctx, 20, 29 + hopY, 4, 3, gold);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(44, 0);
        ctx.scale(-1, 1);
      }

      const hopY = isHopB ? -4 : isHopA ? 2 : 0;
      const sacPuff = isCroak ? 2 : 0;
      const atkX = isAtk ? 2 : 0;

      // Chân sau bên xa (màu tối sâu)
      if (isHopB) {
        px(ctx, 4, 28 + hopY, 10, 6, skinDeep);
      } else {
        px(ctx, 10, 26 + hopY, 8, 9, skinDeep);
      }

      // Thân ếch nghiêng chúi sẵn sàng bật nhảy + vằn & đốm vàng đầm lầy
      px(ctx, 10, 17 + hopY, 22, 15, skin);
      px(ctx, 13, 15 + hopY, 16, 4, skinL);
      px(ctx, 14, 19 + hopY, 3, 6, skinDeep);
      px(ctx, 21, 18 + hopY, 3, 6, skinDeep);
      px(ctx, 16, 21 + hopY, 3, 3, gold);
      px(ctx, 23, 20 + hopY, 3, 3, gold);
      px(ctx, 14, 29 + hopY, 15, 4, belly);

      // Cặp đùi sau gập chữ Z lò xo bên gần (bung mạnh ra sau khi bật nhảy walk_b!)
      if (isHopB) {
        px(ctx, 7, 25 + hopY, 11, 7, skin);
        px(ctx, 2, 31 + hopY, 9, 5, skinD); // Chân màng duỗi dài bật nhảy!
        px(ctx, 1, 34 + hopY, 6, 4, skinDeep);
      } else {
        px(ctx, 8, 22 + hopY, 11, 10, skin);
        px(ctx, 9, 23 + hopY, 6, 4, skinL);
        px(ctx, 6, 31 + hopY, 11, 4, skinD);
        px(ctx, 5, 34 + hopY, 9, 3, skinDeep); // Bàn chân màng bám đất
      }

      // Chân trước chống đất chắc nịch
      px(ctx, 25, 28 + hopY, 5, 8, skin);
      px(ctx, 25, 34 + hopY, 7, 3, skinD);

      // Túi thanh quản vàng kem dưới cổ (phồng rõ khi thở idle_b)
      px(ctx, 26 + atkX, 24 + hopY, 9, 5 + sacPuff, gold);
      px(ctx, 27 + atkX, 27 + sacPuff + hopY, 7, 2, goldD);

      // ĐẦU RỘNG & ĐÔI MẮT LỒI CỠ LỚN NHÔ CAO (+15% ĐIỂM NHẤN!)
      px(ctx, 25 + atkX, 15 + hopY, 12, 11, skin);
      px(ctx, 27 + atkX, 14 + hopY, 8, 2, skinL);
      // Mắt lồi bên xa & bên gần
      px(ctx, 30 + atkX, 11 + hopY, 5, 5, skinD);
      px(ctx, 26 + atkX, 10 + hopY, 7, 7, skin);
      px(ctx, 27 + atkX, 9 + hopY, 5, 2, skinL);
      if (isCroak) {
        px(ctx, 27 + atkX, 13 + hopY, 5, 1, pal.eye);
      } else {
        px(ctx, 27 + atkX, 11 + hopY, 5, 4, gold);
        px(ctx, 29 + atkX, 12 + hopY, 3, 2, pal.eye);
        px(ctx, 28 + atkX, 11 + hopY, 1, 1, pal.eyeWhite);
      }

      // Miệng rộng & CÚ PHÓNG LƯỠI DÍNH HỒNG RỰC KHI ATTACK!
      if (isAtk) {
        px(ctx, 31 + atkX, 20 + hopY, 7, 5, mouthIn);
        // Lưỡi dính quất dài về phía phải!
        px(ctx, 34 + atkX, 21 + hopY, 10, 3, tongue);
        px(ctx, 36 + atkX, 21 + hopY, 7, 1, tongueL);
        px(ctx, 41 + atkX, 19 + hopY, 3, 6, tongue); // Đầu lưỡi dính phình to
      } else {
        px(ctx, 29 + atkX, 22 + hopY, 8, 2, skinDeep);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[GIANT_FROG_MODEL.id] = GIANT_FROG_MODEL;
})();