/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #22 (Mở màn Đợt 5 — Đầm Lầy & Thủy Sinh Cận Bờ)
 * Loài: Cá Vây Tay (id: 'coelacanth') — Hệ Nước | Tier 1 (Hóa Thạch Sống ⚥, Nguồn Thịt Cá & Dầu Cổ Đại)
 * Đặt file tại: data/models/model_coelacanth.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 40x40 px (siêu nhẹ cho đàn cá bơi đông) | 4 hướng x 6 frame -> 240x160px Sheet (~150KB RAM).
 * - Silhouette đặc trưng: **Đuôi 3 thùy cổ đại (tri-lobed tail) xòe rộng (+15% điểm nhấn)** viền tia xanh băng
 *   (#b8f2ff), **2 cặp vây tay có cuống thịt (lobe-fins)** chèo nhịp nhàng khi bơi (walk_a/walk_b), thân vảy giáp
 *   xanh lam biển sâu (#3b9eb5) lấm tấm đốm trắng cổ đại sắc nét, mắt biển sâu sáng rõ.
 * - Tư thế attack: Xòe căng toàn bộ vây lưng & vây tay, há miệng đớp nước kèm bọt khí và cú quẫy đuôi mạnh.
 * - Tư thế ko_down: Lật ngửa bụng sáng nổi ngang mặt nước, vây rũ xuống và mắt nhắm > tách biệt rõ khi xỉu/chết.
 * - Đầy đủ touchRadius (34px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const COELACANTH_MODEL = {
    id: 'coelacanth',
    name: 'Cá Vây Tay',
    habitat: 'water',
    frameW: 40,
    frameH: 40,
    displayW: 54,
    displayH: 54,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 1 hệ nước bơi linh hoạt, bán kính chạm rộng ~25%)
    touchRadius: 34,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -22 },
      up:    { x: 0,   y: -25 },
      left:  { x: -15, y: -22 },
      right: { x: 15,  y: -22 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -20 },
      up:    { x: 0,  y: -20 },
      left:  { x: 1,  y: -20 },
      right: { x: -1, y: -20 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -14 },
      up:    { x: 0,   y: -27 },
      left:  { x: -21, y: -20 },
      right: { x: 21,  y: -20 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn tia nước / chiêu nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -28 },
      left:  { x: -23, y: -20 },
      right: { x: 23,  y: -20 }
    },

    /**
     * Vẽ 1 frame vào cell 40x40 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const scale = pal.base;         // Xanh lam biển cổ đại (#3b9eb5 hoặc màu đột biến/nguyên tố)
      const scaleD = pal.dark;        // Bóng vảy giáp đậm
      const scaleDeep = pal.deep;     // Sọc mang & vây xa tối sâu
      const scaleL = pal.light;       // Highlight sống lưng
      const belly = pal.belly;        // Bụng sáng ánh bạc
      const fin = pal.accent;         // Tia vây & đốm cổ đại xanh băng (#b8f2ff)
      const finD = pal.accentDark;    // Cuống vây đậm
      const gleam = '#ffffff';        // Ánh vảy & bọt nước trắng
      const mouthIn = '#283d52';      // Khoang miệng cá tối

      const isBlink = frameName === 'idle_b';
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Cá lật ngửa bụng sáng nổi ngang mặt nước, vây tay rũ xuống, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(40, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi 3 thùy rũ ngang bên trái
        px(ctx, 2, 18, 6, 4, fin);
        px(ctx, 3, 22, 5, 4, finD);
        px(ctx, 4, 15, 5, 3, finD);

        // Thân cá lật ngửa (bụng sáng quay lên trên, lưng sẫm ở dưới)
        px(ctx, 8, 15, 22, 11, scale);
        px(ctx, 11, 14, 16, 4, belly); // Bụng ngửa lên trên!
        px(ctx, 11, 24, 15, 3, scaleD);
        // Đốm cổ đại đặc trưng
        px(ctx, 13, 20, 2, 2, fin);
        px(ctx, 19, 21, 2, 2, fin);
        px(ctx, 24, 19, 2, 2, fin);

        // Vây lưng rũ xuống dưới & vây tay buông lỏng
        px(ctx, 14, 26, 5, 3, finD);
        px(ctx, 22, 26, 4, 3, finD);
        px(ctx, 21, 13, 4, 3, scaleD);

        // Đầu & mang cá bên phải (lật ngửa)
        px(ctx, 28, 16, 9, 9, scale);
        px(ctx, 29, 17, 2, 7, scaleDeep); // Khe mang
        px(ctx, 35, 18, 3, 3, mouthIn);   // Miệng hé

        // Mắt nhắm chữ > rõ nét
        px(ctx, 31, 20, 2, 1, '#12141c');
        px(ctx, 33, 21, 1, 1, '#12141c');
        px(ctx, 31, 22, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const finRow = isSwimA ? -2 : isSwimB ? 2 : 0;
        const bobY = (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0);
        const lungeY = isAtk ? 2 : 0;

        // Đuôi 3 thùy xòe lấp ló phía trên lưng
        px(ctx, 18 + finRow * 0.5, 5 + bobY, 4, 7, fin);
        px(ctx, 16 + finRow * 0.5, 8 + bobY, 8, 4, finD);

        // Cặp vây tay có cuống thịt (lobe-fins) xòe 2 bên chèo nước!
        px(ctx, 6, 17 + bobY + finRow, 7, 5, scaleD);
        px(ctx, 5, 19 + bobY + finRow, 5, 4, fin);
        px(ctx, 27, 17 + bobY - finRow, 7, 5, scaleD);
        px(ctx, 30, 19 + bobY - finRow, 5, 4, fin);

        // Vây lưng dựng chính giữa đỉnh
        px(ctx, 18, 9 + bobY, 4, 6, fin);
        px(ctx, 19, 10 + bobY, 2, 4, gleam);

        // Thân cá tròn chắc & đầu giáp cổ đại
        px(ctx, 12, 13 + bobY + lungeY, 16, 16, scale);
        px(ctx, 14, 12 + bobY + lungeY, 12, 4, scaleL);
        px(ctx, 15, 25 + bobY + lungeY, 10, 4, belly);
        // Đốm trắng cổ đại 2 bên má
        px(ctx, 14, 16 + bobY + lungeY, 2, 2, fin);
        px(ctx, 24, 16 + bobY + lungeY, 2, 2, fin);

        // Đôi mắt biển sâu to sáng
        if (isBlink) {
          px(ctx, 13, 20 + bobY + lungeY, 3, 1, pal.eye);
          px(ctx, 24, 20 + bobY + lungeY, 3, 1, pal.eye);
        } else {
          px(ctx, 13, 19 + bobY + lungeY, 3, 3, pal.eyeWhite);
          px(ctx, 14, 20 + bobY + lungeY, 2, 2, pal.eye);
          px(ctx, 24, 19 + bobY + lungeY, 3, 3, pal.eyeWhite);
          px(ctx, 24, 20 + bobY + lungeY, 2, 2, pal.eye);
        }

        // Miệng rộng & bọt khí khi đớp
        if (isAtk) {
          px(ctx, 16, 23 + bobY + lungeY, 8, 5, mouthIn);
          px(ctx, 17, 29 + bobY + lungeY, 2, 2, gleam);
          px(ctx, 22, 30 + bobY + lungeY, 2, 2, fin);
        } else {
          px(ctx, 16, 24 + bobY + lungeY, 8, 2, scaleDeep);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const tailWag = isSwimA ? -2 : isSwimB ? 2 : (isBlink ? 1 : 0);
        const bobY = (isSwimA || isSwimB) ? -1 : 0;

        // Cặp vây tay chèo 2 bên
        px(ctx, 6, 15 + bobY - tailWag * 0.5, 7, 5, scaleD);
        px(ctx, 5, 17 + bobY - tailWag * 0.5, 5, 4, fin);
        px(ctx, 27, 15 + bobY + tailWag * 0.5, 7, 5, scaleD);
        px(ctx, 30, 17 + bobY + tailWag * 0.5, 5, 4, fin);

        // Đầu & thân trên nhìn từ phía sau
        px(ctx, 13, 8 + bobY, 14, 17, scale);
        px(ctx, 15, 7 + bobY, 10, 4, scaleL);
        px(ctx, 14, 13 + bobY, 2, 2, fin);
        px(ctx, 24, 13 + bobY, 2, 2, fin);
        px(ctx, 15, 19 + bobY, 2, 2, fin);
        px(ctx, 23, 19 + bobY, 2, 2, fin);

        // Vây lưng chính giữa
        px(ctx, 19, 13 + bobY, 2, 8, fin);

        // Đuôi 3 thùy cổ đại vẩy mạnh phía dưới
        px(ctx, 16 + tailWag * 0.5, 24 + bobY, 8, 5, scaleD);
        px(ctx, 14 + tailWag, 28 + bobY, 12, 5, fin);
        px(ctx, 18 + tailWag, 31 + bobY, 4, 4, gleam); // Thùy giữa nhô dài đặc trưng!
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(40, 0);
        ctx.scale(-1, 1);
      }

      const swimWag = isSwimA ? -2 : isSwimB ? 2 : 0;
      const bobY = (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 3 : 0;

      // ĐUÔI 3 THÙY CỔ ĐẠI (TRI-LOBED TAIL — +15% ĐIỂM NHẤN KHÔNG THỂ NHẦM LẪN!)
      // Cuống đuôi nối thân
      px(ctx, 8, 17 + bobY, 5, 7, scaleD);
      // Thùy trên & thùy dưới xòe quạt
      px(ctx, 3, 12 + bobY + swimWag * 0.6, 7, 5, fin);
      px(ctx, 5, 13 + bobY + swimWag * 0.6, 4, 3, finD);
      px(ctx, 3, 24 + bobY - swimWag * 0.6, 7, 5, fin);
      px(ctx, 5, 25 + bobY - swimWag * 0.6, 4, 3, finD);
      // Thùy giữa nhô dài đặc trưng hóa thạch sống Coelacanth!
      px(ctx, 1, 18 + bobY + swimWag * 0.4, 8, 5, fin);
      px(ctx, 1, 19 + bobY + swimWag * 0.4, 5, 3, gleam);

      // 2 Vây lưng cổ đại (vây trước gai dựng + vây sau có cuống thịt)
      px(ctx, 19, 9 + bobY - (isAtk ? 1 : 0), 6, 5, fin);
      px(ctx, 20, 10 + bobY - (isAtk ? 1 : 0), 4, 3, finD);
      px(ctx, 12, 11 + bobY, 5, 4, fin);
      px(ctx, 13, 12 + bobY, 3, 3, scaleD);

      // Thân cá vảy giáp dày khỏe + đốm trắng cổ đại sắc nét + bụng ánh bạc
      px(ctx, 11, 14 + bobY, 19, 13, scale);
      px(ctx, 14, 13 + bobY, 13, 3, scaleL);
      px(ctx, 14, 24 + bobY, 14, 4, belly);
      // Các đốm trắng đặc trưng của Cá Vây Tay (không dùng dithering nhiễu!)
      px(ctx, 14, 17 + bobY, 2, 2, fin);
      px(ctx, 19, 16 + bobY, 2, 2, gleam);
      px(ctx, 23, 19 + bobY, 2, 2, fin);
      px(ctx, 17, 21 + bobY, 2, 2, fin);

      // Cặp vây tay có cuống thịt (lobe-fins) phía bụng chèo nhịp nhàng!
      // Vây bụng sau
      px(ctx, 13, 26 + bobY + (isSwimB ? 1 : 0), 4, 3, scaleD);
      px(ctx, 11, 28 + bobY + (isSwimB ? 1 : 0), 5, 3, fin);
      // Vây tay trước (pectoral lobe-fin lớn hơn)
      px(ctx, 22, 25 + bobY + (isSwimA ? -1 : 1), 5, 4, scaleD);
      px(ctx, 20, 28 + bobY + (isSwimA ? -1 : 1), 6, 3, fin);

      // Đầu giáp cổ đại & khe mang cong bên phải
      px(ctx, 27 + atkX, 15 + bobY, 10, 11, scale);
      px(ctx, 29 + atkX, 14 + bobY, 6, 2, scaleL);
      px(ctx, 27 + atkX, 16 + bobY, 2, 9, scaleDeep); // Đường khe mang sắc nét

      // Mắt biển sâu sáng rõ
      if (isBlink) {
        px(ctx, 31 + atkX, 18 + bobY, 3, 1, pal.eye);
      } else {
        px(ctx, 31 + atkX, 17 + bobY, 3, 3, pal.eyeWhite);
        px(ctx, 32 + atkX, 18 + bobY, 2, 2, pal.eye);
      }

      // Miệng đớp nước & bọt khí khi attack
      if (isAtk) {
        px(ctx, 34 + atkX, 21 + bobY, 4, 4, mouthIn);
        px(ctx, 33 + atkX, 25 + bobY, 5, 2, scaleD);
        // 2 hạt bọt nước sắc nét bật ra khi đớp
        px(ctx, 38 + atkX, 19 + bobY, 2, 2, gleam);
        px(ctx, 37 + atkX, 23 + bobY, 2, 2, fin);
      } else {
        px(ctx, 33 + atkX, 22 + bobY, 4, 2, scaleDeep);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[COELACANTH_MODEL.id] = COELACANTH_MODEL;
})();