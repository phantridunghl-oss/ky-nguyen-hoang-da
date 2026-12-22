/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #33 (Đợt 7 — Chúa Tể Bầu Trời & Rồng Nguyên Tố)
 * Loài: Pteranodon (id: 'pteranodon') — Hệ Không | Tier 2 (Dực Long Lướt Gió, Thú Bay Trinh Sát Tốc Độ Cao)
 * Đặt file tại: data/models/model_pteranodon.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 52x52 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 312x208px Sheet (~260KB RAM).
 * - Silhouette đặc trưng: **Đầu mũi tên khí động học với mào sọ vút ngược dài & mỏ giáo nhọn (+15% điểm nhấn)**
 *   màu vàng nắng (#ffe18a), **sải cánh màng da dơi rộng** màu cam san hô cháy (#d96c45) có thanh xương ngón cánh
 *   nổi khối vỗ nhịp quạt gió toàn biên độ (walk_a vươn cao / walk_b đập sâu), chân mảnh thu gọn khi bay.
 * - Chi tiết giới tính: Con Đực (♂) mào sọ vút ngược siêu dài rực rỡ + sải cánh rộng sắc cạnh hơn;
 *   Con Cái (♀) mào sọ ngắn thanh gọn, dáng bay nhẹ nhàng.
 * - Tư thế attack: Khép cánh bổ nhào tốc độ cao, há mỏ giáo sắc bén lao đâm kèm vệt sáng xé gió.
 * - Tư thế ko_down: Rơi nằm bệt trên đất với đôi cánh da gập rũ, mỏ dài hé mở và mắt nhắm > tách biệt hoàn toàn.
 * - Đầy đủ touchRadius (46px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const PTERANODON_MODEL = {
    id: 'pteranodon',
    name: 'Pteranodon',
    habitat: 'air',
    frameW: 52,
    frameH: 52,
    displayW: 76,
    displayH: 76,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 sải cánh rộng, bán kính chạm rộng ~24%)
    touchRadius: 46,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -30 },
      up:    { x: 0,   y: -36 },
      left:  { x: -18, y: -33 },
      right: { x: 18,  y: -33 }
    },
    // Điểm yên cưỡi ôm gọn trên lưng giữa 2 khớp vai cánh chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -25 },
      up:    { x: 0,  y: -25 },
      left:  { x: 2,  y: -25 },
      right: { x: -2, y: -25 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -40 },
      left:  { x: -31, y: -27 },
      right: { x: 31,  y: -27 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ đầu mỏ giáo
    muzzleAnchor: {
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -42 },
      left:  { x: -34, y: -27 },
      right: { x: 34,  y: -27 }
    },

    /**
     * Vẽ 1 frame vào cell 52x52 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const wing = pal.base;          // Màng cánh & thân cam san hô cháy (#d96c45 hoặc màu đột biến/nguyên tố)
      const wingD = pal.dark;         // Bóng màng cánh đậm
      const wingDeep = pal.deep;      // Xương ngón cánh & cánh xa tối sâu
      const wingL = pal.light;        // Highlight sống cánh & cổ
      const gold = pal.accent;        // Mào sọ, mỏ giáo & viền cánh vàng nắng (#ffe18a)
      const goldD = pal.accentDark;   // Gốc mỏ & bóng mào đậm
      const gleam = '#ffffff';        // Mũi mỏ giáo & vệt xé gió trắng sắc
      const claw = '#291f20';         // Vuốt ngón cánh & chân tối
      const mouthIn = '#6e1c2a';      // Khoang miệng đỏ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isFlapUp = frameName === 'walk_a';   // Vỗ cánh vươn cao lên!
      const isFlapDn = frameName === 'walk_b';   // Đập cánh sâu xuống!
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Rơi nằm bệt nghiêng trên đất, đôi cánh da gập rũ phủ ngang, mỏ giáo dài nằm ngang, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(52, 0);
          ctx.scale(-1, 1);
        }
        // Chân nhỏ & đuôi ngắn duỗi bệt bên trái
        px(ctx, 5, 31, 9, 4, wingD);
        px(ctx, 4, 33, 4, 3, claw);

        // Thân & đôi cánh da gập rũ phủ kín lưng
        px(ctx, 11, 25, 19, 11, wing);
        px(ctx, 9, 28, 22, 7, wingD); // Màng cánh gập bệt
        px(ctx, 13, 27, 14, 2, gold); // Viền xương cánh vàng

        // Cổ & đầu mũi tên gục sang phải + mào sọ vút ngược
        px(ctx, 27, 26, 6, 7, wing);
        const koCrest = isMale ? 10 : 6;
        px(ctx, 31 - koCrest, 22, koCrest + 2, 4, gold);
        px(ctx, 31, 24, 9, 8, wing);
        // Mỏ giáo dài nhọn nằm ngang bên phải
        px(ctx, 39, 26, 11, 4, gold);
        px(ctx, 41, 29, 7, 2, mouthIn);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 34, 26, 2, 1, '#12141c');
        px(ctx, 36, 27, 1, 1, '#12141c');
        px(ctx, 34, 28, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const wingY = isFlapUp ? -8 : isFlapDn ? 7 : (isAtk ? -3 : 0);
        const bobY = isFlapUp ? 1 : isFlapDn ? -2 : (isBlink ? 1 : 0);
        const span = isMale ? 2 : 0;

        // SẢI CÁNH MÀNG DA DƠI RỘNG VỖ TOÀN BIÊN ĐỘ (+15% SILHOUETTE BAY!)
        // Cánh trái
        px(ctx, 3 - span, 16 + bobY + wingY, 17 + span, 6, wing);
        px(ctx, 5 - span, 21 + bobY + Math.round(wingY * 0.7), 15 + span, 8, wingD);
        px(ctx, 4 - span, 16 + bobY + wingY, 16 + span, 2, wingL); // Thanh xương cánh
        px(ctx, 10 - span, 26 + bobY + Math.round(wingY * 0.6), 8, 2, gold);
        // Cánh phải
        px(ctx, 32, 16 + bobY + wingY, 17 + span, 6, wing);
        px(ctx, 32, 21 + bobY + Math.round(wingY * 0.7), 15 + span, 8, wingD);
        px(ctx, 32, 16 + bobY + wingY, 16 + span, 2, wingL);
        px(ctx, 34 + span, 26 + bobY + Math.round(wingY * 0.6), 8, 2, gold);

        // Thân thon khí động học & 2 chân mảnh thu gọn
        px(ctx, 20, 17 + bobY, 12, 15, wing);
        px(ctx, 22, 20 + bobY, 8, 10, pal.belly);
        px(ctx, 20, 31 + bobY, 3, 5, wingDeep);
        px(ctx, 29, 31 + bobY, 3, 5, wingDeep);

        // Mào sọ vút cao phía trên đỉnh đầu
        const crestH = isMale ? 9 : 6;
        px(ctx, 24, 14 - crestH + bobY, 4, crestH, gold);
        px(ctx, 25, 14 - crestH + bobY, 2, crestH - 2, gleam);

        // Đầu & đôi mắt săn mồi sắc nét
        px(ctx, 20, 14 + bobY, 12, 9, wing);
        if (isBlink) {
          px(ctx, 21, 17 + bobY, 3, 1, pal.eye);
          px(ctx, 28, 17 + bobY, 3, 1, pal.eye);
        } else {
          px(ctx, 21, 16 + bobY, 3, 3, pal.eyeWhite);
          px(ctx, 22, 17 + bobY, 2, 2, pal.eye);
          px(ctx, 28, 16 + bobY, 3, 3, pal.eyeWhite);
          px(ctx, 28, 17 + bobY, 2, 2, pal.eye);
        }

        // MỎ GIÁO DÀI NHỌN CHĨA THẲNG XUỐNG (+15% ĐIỂM NHẤN!)
        if (isAtk) {
          px(ctx, 23, 21 + bobY, 6, 14, gold);
          px(ctx, 24, 22 + bobY, 4, 8, mouthIn);
          px(ctx, 24, 34 + bobY, 4, 4, gleam); // Vệt sáng lao bổ nhào!
        } else {
          px(ctx, 23, 21 + bobY, 6, 13, gold);
          px(ctx, 25, 21 + bobY, 2, 12, gleam);
          px(ctx, 24, 33 + bobY, 4, 2, goldD);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const wingY = isFlapUp ? -8 : isFlapDn ? 7 : 0;
        const bobY = isFlapUp ? 1 : isFlapDn ? -2 : 0;
        const span = isMale ? 2 : 0;

        // Mỏ giáo nhọn vươn thẳng lên trên
        px(ctx, 24, 3 + bobY, 4, 11, gold);
        px(ctx, 25, 3 + bobY, 2, 9, gleam);

        // Sải cánh màng da dơi rộng 2 bên
        px(ctx, 3 - span, 16 + bobY + wingY, 17 + span, 6, wing);
        px(ctx, 5 - span, 21 + bobY + Math.round(wingY * 0.7), 15 + span, 9, wingD);
        px(ctx, 4 - span, 16 + bobY + wingY, 16 + span, 2, wingL);
        px(ctx, 9 - span, 25 + bobY + Math.round(wingY * 0.6), 9, 2, gold);

        px(ctx, 32, 16 + bobY + wingY, 17 + span, 6, wing);
        px(ctx, 32, 21 + bobY + Math.round(wingY * 0.7), 15 + span, 9, wingD);
        px(ctx, 32, 16 + bobY + wingY, 16 + span, 2, wingL);
        px(ctx, 34 + span, 25 + bobY + Math.round(wingY * 0.6), 9, 2, gold);

        // Đầu, mào sọ vút ngược & lưng thon
        px(ctx, 20, 12 + bobY, 12, 21, wing);
        px(ctx, 22, 13 + bobY, 8, 5, wingL);
        px(ctx, 24, 13 + bobY, 4, isMale ? 10 : 7, gold); // Mào sọ chạy dọc gáy
        // 2 chân nhỏ duỗi phía sau
        px(ctx, 21, 32 + bobY, 3, 6, wingDeep);
        px(ctx, 28, 32 + bobY, 3, 6, wingDeep);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(52, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isFlapUp ? 2 : isFlapDn ? -2 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 3 : 0;

      // Chân mảnh duỗi gọn về sau khí động học bên trái
      px(ctx, 7, 29 + bobY, 8, 3, wingD);
      px(ctx, 5, 30 + bobY, 4, 3, claw);

      // Cánh bên xa (vẽ mờ tối phía sau thân để tạo chiều sâu 2.5D bay lượn!)
      if (isFlapUp) {
        px(ctx, 13, 6 + bobY, 14, 17, wingDeep);
      } else if (isFlapDn) {
        px(ctx, 13, 28 + bobY, 14, 15, wingDeep);
      } else {
        px(ctx, 12, 16 + bobY, 15, 9, wingDeep);
      }

      // Thân gọn nhẹ khí động học + cổ vươn dài
      px(ctx, 14, 23 + bobY, 16, 10, wing);
      px(ctx, 16, 22 + bobY, 12, 3, wingL);
      px(ctx, 17, 30 + bobY, 11, 3, pal.belly);

      // CÁNH MÀNG DA BÊN GẦN VỖ TOÀN BIÊN ĐỘ (+15% SILHOUETTE BAY!)
      if (isFlapUp) {
        // Vỗ cánh vươn cao lên đỉnh trời!
        px(ctx, 15, 5 + bobY, 16, 20, wing);
        px(ctx, 11, 3 + bobY, 10, 9, wingD);
        px(ctx, 22, 5 + bobY, 4, 19, wingL); // Thanh xương cánh
        px(ctx, 13, 12 + bobY, 8, 3, gold);  // Hoa văn màng cánh vàng
      } else if (isFlapDn) {
        // Đập cánh mạnh xuống dưới tạo lực nâng!
        px(ctx, 15, 25 + bobY, 16, 20, wingD);
        px(ctx, 10, 38 + bobY, 10, 8, wingDeep);
        px(ctx, 22, 26 + bobY, 4, 17, wingL);
        px(ctx, 14, 34 + bobY, 8, 3, gold);
      } else {
        // Lướt gió uyển chuyển (hoặc khép góc lao bổ nhào khi attack!)
        const diveY = isAtk ? -3 : 0;
        px(ctx, 9, 17 + bobY + diveY, 20, 12, wing);
        px(ctx, 11, 16 + bobY + diveY, 16, 3, wingL);
        px(ctx, 12, 23 + bobY + diveY, 11, 3, gold);
        px(ctx, 26, 20 + bobY + diveY, 3, 3, claw); // Vuốt ngón cánh
      }

      // Cổ cong thanh thoát nối đầu mũi tên
      px(ctx, 27 + atkX * 0.4, 18 + bobY, 7, 10, wing);

      // ĐẦU MŨI TÊN KHÍ ĐỘNG HỌC: MÀO SỌ VÚT NGƯỢC + MỎ GIÁO DÀI (+15% ĐIỂM NHẤN!)
      const crestLen = isMale ? 12 : 7;
      // Mào sọ dài vút ra sau gáy cực ngầu!
      px(ctx, 32 - crestLen + atkX, 12 + bobY, crestLen + 2, 5, gold);
      px(ctx, 33 - crestLen + atkX, 12 + bobY, crestLen - 1, 2, gleam);
      px(ctx, 31 + atkX, 15 + bobY, 9, 9, wing);

      // Mắt săn mồi sắc lạnh
      if (isBlink) {
        px(ctx, 35 + atkX, 18 + bobY, 3, 1, pal.eye);
      } else {
        px(ctx, 35 + atkX, 17 + bobY, 3, 3, pal.eyeWhite);
        px(ctx, 36 + atkX, 18 + bobY, 2, 2, pal.eye);
      }

      // Mỏ giáo nhọn hoắt vươn dài bên phải
      if (isAtk) {
        // Há mỏ giáo bổ nhào đâm xé gió!
        px(ctx, 39 + atkX, 17 + bobY, 11, 4, gold);
        px(ctx, 41 + atkX, 17 + bobY, 8, 2, gleam);
        px(ctx, 38 + atkX, 21 + bobY, 9, 3, mouthIn);
        px(ctx, 38 + atkX, 23 + bobY, 10, 2, goldD);
        // Vệt sáng đâm xuyên xé gió!
        px(ctx, 50 + atkX, 18 + bobY, 2, 5, gleam);
      } else {
        px(ctx, 39 + atkX, 18 + bobY, 11, 5, gold);
        px(ctx, 41 + atkX, 18 + bobY, 8, 2, gleam);
        px(ctx, 39 + atkX, 22 + bobY, 9, 1, goldD);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[PTERANODON_MODEL.id] = PTERANODON_MODEL;
})();