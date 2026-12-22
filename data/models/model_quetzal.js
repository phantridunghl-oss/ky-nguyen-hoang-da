/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #35 (Đợt 7 — Chúa Tể Bầu Trời & Rồng Nguyên Tố)
 * Loài: Quetzal (id: 'quetzal') — Hệ Không | Tier 3 (Pháo Đài Bầu Trời, Thú Bay Khổng Lồ Chở Hàng)
 * Đặt file tại: data/models/model_quetzal.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 56x56 px (Tier 3 Sky Colossus) | 4 hướng x 6 frame cốt lõi -> 336x224px Sheet (~300KB RAM).
 * - Silhouette đặc trưng: **Sải cánh titan khổng lồ viền dải vàng hoàng gia (+15% điểm nhấn)** màu xanh trời thẫm
 *   (#3f739e), **chiếc cổ siêu dài vươn thẳng uy nghi** khác hẳn cổ ngắn Pteranodon, **mỏ giáo khổng lồ đội mào
 *   vương miện vàng kim (#ffd366) viền đỏ son** cực kỳ dễ nhận diện khi sải cánh ngang màn hình 6 inch.
 * - Chi tiết giới tính: Con Đực (♂) mào vương miện trên sống mỏ dựng cao rực rỡ viền đỏ son + mút cánh rộng;
 *   Con Cái (♀) mào mỏ thanh gọn hơn, lưng rộng phẳng vững chãi.
 * - Tư thế attack: Vươn dài cổ khổng lồ tung cú mổ ngang bằng mỏ giáo vàng kèm vệt sáng sắc bén.
 * - Tư thế ko_down: Rơi nằm bệt với đôi cánh titan gập rũ, cổ dài gục ngang sang bên và mắt nhắm >.
 * - Đầy đủ touchRadius (56px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const QUETZAL_MODEL = {
    id: 'quetzal',
    name: 'Quetzal',
    habitat: 'air',
    frameW: 56,
    frameH: 56,
    displayW: 92,
    displayH: 92,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Pháo Đài Bầu Trời sải cánh lớn nhất, bán kính chạm rộng ~24%)
    touchRadius: 56,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -36 },
      up:    { x: 0,   y: -44 },
      left:  { x: -24, y: -36 },
      right: { x: 24,  y: -36 }
    },
    // Điểm yên cưỡi phẳng rộng trên lưng Pháo Đài Bầu Trời chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 3,  y: -29 },
      right: { x: -3, y: -29 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -48 },
      left:  { x: -38, y: -30 },
      right: { x: 38,  y: -30 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ đầu mỏ giáo
    muzzleAnchor: {
      down:  { x: 0,   y: -11 },
      up:    { x: 0,   y: -51 },
      left:  { x: -41, y: -30 },
      right: { x: 41,  y: -30 }
    },

    /**
     * Vẽ 1 frame vào cell 56x56 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const wing = pal.base;          // Xanh bầu trời thẫm hoàng gia (#3f739e hoặc màu đột biến/nguyên tố)
      const wingD = pal.dark;         // Bóng màng cánh đậm
      const wingDeep = pal.deep;      // Xương ngón cánh & cánh xa tối sâu
      const wingL = pal.light;        // Highlight sống cánh & cổ
      const gold = pal.accent;        // Mỏ giáo, mào vương miện & dải cánh vàng kim (#ffd366)
      const goldD = pal.accentDark;   // Bóng mỏ đậm
      const royal = '#e85d3f';        // Viền đỏ son Aztec trên đỉnh mào Quetzal
      const gleam = '#ffffff';        // Mũi mỏ & vệt mổ trắng sắc
      const claw = '#242228';         // Vuốt ngón cánh & chân tối
      const mouthIn = '#6b1c2c';      // Khoang miệng đỏ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isFlapUp = frameName === 'walk_a';
      const isFlapDn = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ nằm bệt với đôi cánh titan gập rũ phủ ngang, cổ siêu dài gục sang bên, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(56, 0);
          ctx.scale(-1, 1);
        }
        // Chân dài mảnh duỗi bên trái
        px(ctx, 3, 33, 10, 4, wingD);
        px(ctx, 2, 35, 4, 3, claw);

        // Thân & đôi cánh titan gập rũ phủ rộng
        px(ctx, 10, 25, 19, 13, wing);
        px(ctx, 8, 29, 22, 8, wingD);
        px(ctx, 11, 28, 16, 3, gold); // Dải vàng trên cánh gập

        // Cổ siêu dài duỗi gục sang phải
        px(ctx, 27, 27, 11, 6, wing);
        px(ctx, 29, 31, 8, 2, pal.belly);

        // Đầu & mỏ giáo khổng lồ có mào vương miện
        px(ctx, 36, 25, 8, 8, wing);
        px(ctx, 42, 26, 12, 5, gold);
        px(ctx, 41, 22, isMale ? 7 : 5, 4, royal); // Mào đỏ son
        px(ctx, 44, 30, 8, 2, mouthIn);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 38, 27, 2, 1, '#12141c');
        px(ctx, 40, 28, 1, 1, '#12141c');
        px(ctx, 38, 29, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const wingY = isFlapUp ? -9 : isFlapDn ? 8 : (isAtk ? -3 : 0);
        const bobY = isFlapUp ? 1 : isFlapDn ? -2 : (isBlink ? 1 : 0);

        // SẢI CÁNH TITAN KHỔNG LỒ CHẠM SÁT 2 MÉP CELL (+15% ĐIỂM NHẤN!)
        // Cánh trái
        px(ctx, 1, 15 + bobY + wingY, 21, 7, wing);
        px(ctx, 3, 21 + bobY + Math.round(wingY * 0.7), 19, 9, wingD);
        px(ctx, 2, 15 + bobY + wingY, 20, 2, wingL);
        px(ctx, 6, 25 + bobY + Math.round(wingY * 0.6), 13, 3, gold);
        px(ctx, 2, 18 + bobY + wingY, 5, 3, royal); // Hoa văn mút cánh hoàng gia
        // Cánh phải
        px(ctx, 34, 15 + bobY + wingY, 21, 7, wing);
        px(ctx, 34, 21 + bobY + Math.round(wingY * 0.7), 19, 9, wingD);
        px(ctx, 34, 15 + bobY + wingY, 20, 2, wingL);
        px(ctx, 37, 25 + bobY + Math.round(wingY * 0.6), 13, 3, gold);
        px(ctx, 49, 18 + bobY + wingY, 5, 3, royal);

        // Thân pháo đài vững chắc & đôi chân thu gọn
        px(ctx, 21, 16 + bobY, 14, 17, wing);
        px(ctx, 23, 19 + bobY, 10, 12, pal.belly);
        px(ctx, 22, 32 + bobY, 3, 6, wingDeep);
        px(ctx, 31, 32 + bobY, 3, 6, wingDeep);

        // Cổ dài vươn thẳng tới trước & đầu đội mào vương miện vàng – đỏ son
        px(ctx, 24, 12 + bobY, 8, 12, wing);
        const crestH = isMale ? 9 : 6;
        px(ctx, 26, 13 - crestH + bobY, 4, crestH, royal);
        px(ctx, 27, 13 - crestH + 1 + bobY, 2, crestH - 2, gold);

        // Đầu & đôi mắt uy nghiêm
        px(ctx, 22, 13 + bobY, 12, 9, wing);
        if (isBlink) {
          px(ctx, 23, 17 + bobY, 3, 1, pal.eye);
          px(ctx, 30, 17 + bobY, 3, 1, pal.eye);
        } else {
          px(ctx, 23, 16 + bobY, 3, 3, pal.eyeWhite);
          px(ctx, 24, 17 + bobY, 2, 2, pal.eye);
          px(ctx, 30, 16 + bobY, 3, 3, pal.eyeWhite);
          px(ctx, 30, 17 + bobY, 2, 2, pal.eye);
        }

        // MỎ GIÁO KHỔNG LỒ CHĨA THẲNG XUỐNG (+15% VŨ KHÍ!)
        if (isAtk) {
          px(ctx, 25, 21 + bobY, 6, 18, gold);
          px(ctx, 26, 22 + bobY, 4, 10, mouthIn);
          px(ctx, 26, 38 + bobY, 4, 4, gleam); // Vệt sáng mổ giáo!
        } else {
          px(ctx, 25, 21 + bobY, 6, 17, gold);
          px(ctx, 27, 21 + bobY, 2, 15, gleam);
          px(ctx, 26, 37 + bobY, 4, 2, goldD);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const wingY = isFlapUp ? -9 : isFlapDn ? 8 : 0;
        const bobY = isFlapUp ? 1 : isFlapDn ? -2 : 0;

        // Cổ dài & mỏ giáo vươn xa lên đỉnh trên
        px(ctx, 26, 2 + bobY, 4, 11, gold);
        px(ctx, 27, 2 + bobY, 2, 9, gleam);
        px(ctx, 25, 11 + bobY, 6, 9, wing);
        px(ctx, 27, 9 + bobY, 2, isMale ? 8 : 5, royal);

        // Sải cánh titan khổng lồ 2 bên
        px(ctx, 1, 17 + bobY + wingY, 21, 7, wing);
        px(ctx, 3, 23 + bobY + Math.round(wingY * 0.7), 19, 10, wingD);
        px(ctx, 2, 17 + bobY + wingY, 20, 2, wingL);
        px(ctx, 6, 27 + bobY + Math.round(wingY * 0.6), 13, 3, gold);
        px(ctx, 2, 20 + bobY + wingY, 5, 3, royal);

        px(ctx, 34, 17 + bobY + wingY, 21, 7, wing);
        px(ctx, 34, 23 + bobY + Math.round(wingY * 0.7), 19, 10, wingD);
        px(ctx, 34, 17 + bobY + wingY, 20, 2, wingL);
        px(ctx, 37, 27 + bobY + Math.round(wingY * 0.6), 13, 3, gold);
        px(ctx, 49, 20 + bobY + wingY, 5, 3, royal);

        // Thân pháo đài rộng vững & đôi chân duỗi sau
        px(ctx, 21, 18 + bobY, 14, 19, wing);
        px(ctx, 23, 19 + bobY, 10, 5, wingL);
        px(ctx, 22, 36 + bobY, 3, 7, wingDeep);
        px(ctx, 31, 36 + bobY, 3, 7, wingDeep);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(56, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isFlapUp ? 2 : isFlapDn ? -2 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 3 : 0;

      // Đôi chân dài mảnh duỗi thẳng khí động học bên trái
      px(ctx, 3, 31 + bobY, 10, 3, wingD);
      px(ctx, 1, 32 + bobY, 4, 3, claw);

      // Cánh bên xa (tạo chiều sâu 2.5D bay sải rộng!)
      if (isFlapUp) {
        px(ctx, 10, 4 + bobY, 17, 20, wingDeep);
      } else if (isFlapDn) {
        px(ctx, 10, 30 + bobY, 17, 18, wingDeep);
      } else {
        px(ctx, 9, 17 + bobY, 18, 11, wingDeep);
      }

      // Thân pháo đài vững chắc
      px(ctx, 11, 24 + bobY, 16, 11, wing);
      px(ctx, 13, 23 + bobY, 12, 3, wingL);
      px(ctx, 14, 32 + bobY, 12, 3, pal.belly);

      // CÁNH TITAN BÊN GẦN VỖ TOÀN BIÊN ĐỘ (+15% ĐIỂM NHẤN — DẢI VÀNG & MÚT ĐỎ SON!)
      if (isFlapUp) {
        px(ctx, 11, 3 + bobY, 19, 23, wing);
        px(ctx, 7, 1 + bobY, 11, 9, wingD);
        px(ctx, 20, 3 + bobY, 4, 21, wingL);
        px(ctx, 9, 10 + bobY, 10, 3, gold);
        px(ctx, 7, 2 + bobY, 5, 4, royal);
      } else if (isFlapDn) {
        px(ctx, 11, 26 + bobY, 19, 23, wingD);
        px(ctx, 6, 41 + bobY, 11, 8, wingDeep);
        px(ctx, 20, 27 + bobY, 4, 20, wingL);
        px(ctx, 10, 36 + bobY, 10, 3, gold);
        px(ctx, 7, 43 + bobY, 5, 4, royal);
      } else {
        const diveY = isAtk ? -2 : 0;
        px(ctx, 6, 18 + bobY + diveY, 23, 13, wing);
        px(ctx, 8, 17 + bobY + diveY, 19, 3, wingL);
        px(ctx, 9, 24 + bobY + diveY, 13, 3, gold);
        px(ctx, 6, 20 + bobY + diveY, 5, 4, royal);
        px(ctx, 26, 21 + bobY + diveY, 3, 3, claw);
      }

      // CHIẾC CỔ SIÊU DÀI HƯƠU CAO CỔ VƯƠN THẲNG TỚI TRƯỚC (ĐẶC SẢN QUETZAL!)
      px(ctx, 25 + atkX * 0.3, 18 + bobY, 13, 8, wing);
      px(ctx, 27 + atkX * 0.3, 17 + bobY, 10, 2, wingL);
      px(ctx, 27 + atkX * 0.3, 24 + bobY, 10, 2, pal.belly);

      // ĐẦU & MÀO VƯƠNG MIỆN AZTEC + MỎ GIÁO KHỔNG LỒ BÊN PHẢI (+15% SILHOUETTE!)
      px(ctx, 35 + atkX, 15 + bobY, 8, 9, wing);
      // Mào vương miện dựng đứng trên sống trán & mỏ (đặc sản Quetzalcoatlus!)
      const crestH = isMale ? 7 : 4;
      px(ctx, 39 + atkX, 16 - crestH + bobY, 8, crestH, royal);
      px(ctx, 41 + atkX, 16 - crestH + 2 + bobY, 5, crestH - 2, gold);

      // Mắt uy nghiêm
      if (isBlink) {
        px(ctx, 38 + atkX, 18 + bobY, 3, 1, pal.eye);
      } else {
        px(ctx, 38 + atkX, 17 + bobY, 3, 3, pal.eyeWhite);
        px(ctx, 39 + atkX, 18 + bobY, 2, 2, pal.eye);
      }

      // Mỏ giáo vàng siêu dài bên phải
      if (isAtk) {
        px(ctx, 42 + atkX, 16 + bobY, 12, 4, gold);
        px(ctx, 44 + atkX, 16 + bobY, 9, 2, gleam);
        px(ctx, 41 + atkX, 20 + bobY, 10, 3, mouthIn);
        px(ctx, 41 + atkX, 23 + bobY, 11, 2, goldD);
        // Vệt sáng mổ giáo uy lực!
        px(ctx, 54 + atkX, 17 + bobY, 2, 6, gleam);
      } else {
        px(ctx, 42 + atkX, 17 + bobY, 12, 5, gold);
        px(ctx, 44 + atkX, 17 + bobY, 9, 2, gleam);
        px(ctx, 42 + atkX, 21 + bobY, 10, 1, goldD);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[QUETZAL_MODEL.id] = QUETZAL_MODEL;
})();