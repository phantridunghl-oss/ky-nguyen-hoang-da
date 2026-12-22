/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #34 (Đợt 7 — Chúa Tể Bầu Trời & Rồng Nguyên Tố)
 * Loài: Argentavis (id: 'argentavis') — Hệ Không | Tier 2 (Đại Bàng Khổng Lồ, Thú Bay Chiến Đấu & Chở Quặng)
 * Đặt file tại: data/models/model_argentavis.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 52x52 px | 4 hướng (down, up, left, right) x 6 frame cốt lõi -> 312x208px Sheet (~260KB RAM).
 * - Silhouette đặc trưng: **Đôi cánh lông vũ tầng bản rộng xòe nan lông mút cánh (+15% điểm nhấn)** khác hẳn
 *   cánh da dơi Pteranodon, **vòng bờm cổ lông xù hoàng kim (#f5d293)**, **đầu đại bàng mỏ quặp sắc bén**,
 *   bộ lông nâu núi (#6e5849), đuôi quạt bản rộng và **đôi vuốt đại bàng vàng lớn** sẵn sàng quắp mồi.
 * - Chi tiết giới tính: Con Đực (♂) bờm lông cổ hoàng kim dựng dày oai vệ + sải cánh mút lông rực rỡ;
 *   Con Cái (♀) thân hình đầy đặn săn chắc với viền lông đuôi gọn sắc.
 * - Tư thế attack: Chìa mạnh cặp vuốt đại bàng sắc lẹm lao quắp tới trước đồng thời há mỏ quặp kèm vệt sáng vuốt.
 * - Tư thế ko_down: Rơi nằm nghiêng bệt trên đất với đôi cánh lông rũ xòe, vuốt duỗi ngang và mắt nhắm >.
 * - Đầy đủ touchRadius (48px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const ARGENTAVIS_MODEL = {
    id: 'argentavis',
    name: 'Argentavis',
    habitat: 'air',
    frameW: 52,
    frameH: 52,
    displayW: 80,
    displayH: 80,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 đại bàng sải cánh lớn, bán kính chạm rộng ~24%)
    touchRadius: 48,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -34 },
      up:    { x: 0,   y: -36 },
      left:  { x: -18, y: -34 },
      right: { x: 18,  y: -34 }
    },
    // Điểm yên cưỡi vững chắc trên lưng lông vũ rộng chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -26 },
      up:    { x: 0,  y: -26 },
      left:  { x: 2,  y: -26 },
      right: { x: -2, y: -26 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -22 },
      up:    { x: 0,   y: -38 },
      left:  { x: -27, y: -29 },
      right: { x: 27,  y: -29 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ mỏ đại bàng
    muzzleAnchor: {
      down:  { x: 0,   y: -20 },
      up:    { x: 0,   y: -40 },
      left:  { x: -29, y: -29 },
      right: { x: 29,  y: -29 }
    },

    /**
     * Vẽ 1 frame vào cell 52x52 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const plum = pal.base;          // Lông nâu núi trầm oai vệ (#6e5849 hoặc màu đột biến/nguyên tố)
      const plumD = pal.dark;         // Lớp lông cánh dưới đậm
      const plumDeep = pal.deep;      // Mút nan lông cánh & bóng sâu
      const plumL = pal.light;        // Highlight sống cánh & vai
      const gold = pal.accent;        // Bờm cổ, mỏ quặp & viền lông cánh hoàng kim (#f5d293)
      const goldD = pal.accentDark;   // Gốc mỏ & bóng bờm đậm
      const gleam = '#ffffff';        // Sống mỏ & vệt vuốt trắng sắc
      const talonLeg = '#d9a441';     // Chân vảy vàng đại bàng
      const claw = '#1f1b1d';         // Móng vuốt cong đen sắc
      const mouthIn = '#6e1c2a';      // Khoang miệng đỏ sẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isFlapUp = frameName === 'walk_a';
      const isFlapDn = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Rơi nằm nghiêng bệt đất, cánh lông rũ xòe, đôi vuốt vàng duỗi ngang, mỏ quặp hé, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(52, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi quạt lông vũ nằm ngang bên trái
        px(ctx, 2, 27, 10, 7, plumD);
        px(ctx, 1, 28, 4, 5, gold);

        // Thân & cánh lông vũ xòe rũ bệt
        px(ctx, 11, 23, 21, 13, plum);
        px(ctx, 13, 22, 15, 3, plumL);
        px(ctx, 10, 27, 20, 8, plumD); // Cánh rũ bệt
        px(ctx, 12, 33, 14, 2, gold);

        // Đôi chân vuốt vàng duỗi bất lực
        px(ctx, 19, 36, 9, 4, talonLeg);
        px(ctx, 27, 37, 4, 3, claw);

        // Vòng bờm cổ hoàng kim & đầu đại bàng gục sang phải
        px(ctx, 29, 23, 6, 10, gold);
        px(ctx, 33, 22, 9, 9, plum);
        px(ctx, 41, 24, 6, 5, gold); // Mỏ quặp
        px(ctx, 45, 27, 2, 3, goldD);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 36, 25, 2, 1, '#12141c');
        px(ctx, 38, 26, 1, 1, '#12141c');
        px(ctx, 36, 27, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const wingY = isFlapUp ? -8 : isFlapDn ? 7 : (isAtk ? -3 : 0);
        const bobY = isFlapUp ? 1 : isFlapDn ? -2 : (isBlink ? 1 : 0);
        const span = isMale ? 2 : 0;

        // ĐÔI CÁNH LÔNG VŨ TẦNG BẢN RỘNG XÒE NAN MÚT CÁNH (+15% ĐIỂM NHẤN!)
        // Cánh trái (2 tầng lông + 3 nan lông mút cánh tách biệt rõ nét)
        px(ctx, 4 - span, 14 + bobY + wingY, 15 + span, 8, plum);
        px(ctx, 5 - span, 14 + bobY + wingY, 14 + span, 2, plumL);
        px(ctx, 6 - span, 21 + bobY + Math.round(wingY * 0.7), 13 + span, 7, plumD);
        px(ctx, 1 - span, 16 + bobY + wingY, 4, 3, plumDeep); // Nan lông mút cánh 1
        px(ctx, 2 - span, 20 + bobY + wingY, 4, 3, gold);     // Nan lông mút cánh 2
        px(ctx, 4 - span, 24 + bobY + Math.round(wingY * 0.7), 4, 3, plumDeep);
        // Cánh phải
        px(ctx, 33, 14 + bobY + wingY, 15 + span, 8, plum);
        px(ctx, 33, 14 + bobY + wingY, 14 + span, 2, plumL);
        px(ctx, 33, 21 + bobY + Math.round(wingY * 0.7), 13 + span, 7, plumD);
        px(ctx, 47 + span, 16 + bobY + wingY, 4, 3, plumDeep);
        px(ctx, 46 + span, 20 + bobY + wingY, 4, 3, gold);
        px(ctx, 44 + span, 24 + bobY + Math.round(wingY * 0.7), 4, 3, plumDeep);

        // Đuôi quạt bản rộng lấp ló phía dưới thân
        px(ctx, 19, 32 + bobY, 14, 7, plumD);
        px(ctx, 20, 37 + bobY, 12, 3, gold);

        // Thân đại bàng vạm vỡ & ức sáng
        px(ctx, 18, 17 + bobY, 16, 17, plum);
        px(ctx, 21, 21 + bobY, 10, 12, pal.belly);

        // Đôi vuốt đại bàng vàng lớn (chìa thẳng xuống quắp mồi khi attack!)
        const talonDrop = isAtk ? 3 : 0;
        px(ctx, 18, 32 + bobY + talonDrop, 5, 5, talonLeg);
        px(ctx, 17, 36 + bobY + talonDrop, 6, 4, claw);
        px(ctx, 29, 32 + bobY + talonDrop, 5, 5, talonLeg);
        px(ctx, 29, 36 + bobY + talonDrop, 6, 4, claw);
        if (isAtk) {
          // Vệt sáng vuốt quắp sắc lẹm!
          px(ctx, 16, 40 + bobY + talonDrop, 6, 2, gleam);
          px(ctx, 30, 40 + bobY + talonDrop, 6, 2, gleam);
        }

        // VÒNG BỜM CỔ LÔNG XÙ HOÀNG KIM ĐẶC TRƯNG ARGENTAVIS!
        const ruffW = isMale ? 18 : 15;
        px(ctx, Math.round((52 - ruffW) / 2), 16 + bobY, ruffW, 6, gold);
        px(ctx, Math.round((52 - ruffW) / 2) + 2, 20 + bobY, ruffW - 4, 3, goldD);

        // Đầu đại bàng oai phong & đôi mắt sắc lạnh
        px(ctx, 20, 9 + bobY, 12, 10, plum);
        px(ctx, 22, 8 + bobY, 8, 3, plumL);
        if (isBlink) {
          px(ctx, 21, 13 + bobY, 3, 1, pal.eye);
          px(ctx, 28, 13 + bobY, 3, 1, pal.eye);
        } else {
          px(ctx, 21, 12 + bobY, 3, 3, pal.eyeWhite);
          px(ctx, 22, 13 + bobY, 2, 2, pal.eye);
          px(ctx, 28, 12 + bobY, 3, 3, pal.eyeWhite);
          px(ctx, 28, 13 + bobY, 2, 2, pal.eye);
        }

        // Mỏ quặp đại bàng vàng sắc bén
        if (isAtk) {
          px(ctx, 23, 15 + bobY, 6, 8, gold);
          px(ctx, 24, 17 + bobY, 4, 4, mouthIn);
          px(ctx, 25, 15 + bobY, 2, 5, gleam);
        } else {
          px(ctx, 23, 15 + bobY, 6, 7, gold);
          px(ctx, 25, 15 + bobY, 2, 5, gleam);
          px(ctx, 24, 20 + bobY, 4, 2, goldD);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const wingY = isFlapUp ? -8 : isFlapDn ? 7 : 0;
        const bobY = isFlapUp ? 1 : isFlapDn ? -2 : 0;
        const span = isMale ? 2 : 0;

        // Đôi cánh lông vũ bản rộng xòe nan mút cánh 2 bên
        px(ctx, 4 - span, 14 + bobY + wingY, 15 + span, 8, plum);
        px(ctx, 5 - span, 14 + bobY + wingY, 14 + span, 2, plumL);
        px(ctx, 6 - span, 21 + bobY + Math.round(wingY * 0.7), 13 + span, 8, plumD);
        px(ctx, 1 - span, 16 + bobY + wingY, 4, 3, plumDeep);
        px(ctx, 2 - span, 20 + bobY + wingY, 4, 3, gold);

        px(ctx, 33, 14 + bobY + wingY, 15 + span, 8, plum);
        px(ctx, 33, 14 + bobY + wingY, 14 + span, 2, plumL);
        px(ctx, 33, 21 + bobY + Math.round(wingY * 0.7), 13 + span, 8, plumD);
        px(ctx, 47 + span, 16 + bobY + wingY, 4, 3, plumDeep);
        px(ctx, 46 + span, 20 + bobY + wingY, 4, 3, gold);

        // Đầu, bờm cổ hoàng kim & lưng rộng
        px(ctx, 20, 8 + bobY, 12, 9, plum);
        px(ctx, 18, 15 + bobY, 16, 5, gold);
        px(ctx, 18, 18 + bobY, 16, 16, plum);
        px(ctx, 21, 19 + bobY, 10, 4, plumL);

        // Đuôi quạt lông vũ bản rộng viền hoàng kim
        px(ctx, 17, 32 + bobY, 18, 9, plumD);
        px(ctx, 18, 39 + bobY, 16, 4, gold);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(52, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isFlapUp ? 2 : isFlapDn ? -2 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 3 : 0;

      // Đuôi quạt lông vũ bản rộng bên trái (viền chóp vàng)
      px(ctx, 2, 23 + bobY, 12, 8, plumD);
      px(ctx, 1, 24 + bobY, 4, 6, gold);

      // Cánh bên xa (tạo chiều sâu 2.5D)
      if (isFlapUp) {
        px(ctx, 14, 5 + bobY, 15, 17, plumDeep);
      } else if (isFlapDn) {
        px(ctx, 14, 28 + bobY, 15, 16, plumDeep);
      } else {
        px(ctx, 13, 16 + bobY, 15, 10, plumDeep);
      }

      // Thân đại bàng chắc khỏe & ức sáng
      px(ctx, 13, 21 + bobY, 18, 13, plum);
      px(ctx, 15, 20 + bobY, 13, 3, plumL);
      px(ctx, 17, 30 + bobY, 12, 4, pal.belly);

      // Đôi vuốt đại bàng vàng lớn (vươn mạnh về trước quắp mồi khi attack!)
      const clawX = isAtk ? 6 : 0;
      const clawY = isAtk ? 2 : 0;
      px(ctx, 21 + clawX, 33 + bobY + clawY, 6, 5, talonLeg);
      px(ctx, 24 + clawX, 37 + bobY + clawY, 6, 4, claw);
      if (isAtk) {
        // Vệt sáng vuốt quắp sắc bén!
        px(ctx, 30 + clawX, 36 + bobY + clawY, 4, 4, gleam);
      }

      // CÁNH LÔNG VŨ TẦNG BẢN RỘNG BÊN GẦN (+15% ĐIỂM NHẤN — XÒE NAN LÔNG MÚT CÁNH!)
      if (isFlapUp) {
        px(ctx, 14, 4 + bobY, 17, 20, plum);
        px(ctx, 17, 4 + bobY, 11, 3, plumL);
        px(ctx, 10, 3 + bobY, 6, 4, plumDeep); // Nan lông mút cánh 1
        px(ctx, 9, 8 + bobY, 7, 3, gold);      // Nan lông mút cánh 2
        px(ctx, 11, 13 + bobY, 6, 3, plumD);
      } else if (isFlapDn) {
        px(ctx, 14, 24 + bobY, 17, 20, plumD);
        px(ctx, 16, 25 + bobY, 12, 4, plum);
        px(ctx, 10, 37 + bobY, 6, 4, gold);
        px(ctx, 11, 41 + bobY, 6, 4, plumDeep);
      } else {
        const diveY = isAtk ? -3 : 0;
        px(ctx, 9, 17 + bobY + diveY, 21, 12, plum);
        px(ctx, 11, 16 + bobY + diveY, 16, 3, plumL);
        px(ctx, 7, 19 + bobY + diveY, 5, 3, gold);
        px(ctx, 8, 24 + bobY + diveY, 6, 3, plumDeep);
      }

      // Vòng bờm cổ lông xù hoàng kim oai vệ
      px(ctx, 27 + atkX * 0.5, 17 + bobY, isMale ? 8 : 6, 12, gold);
      px(ctx, 28 + atkX * 0.5, 25 + bobY, 6, 3, goldD);

      // Đầu đại bàng & mắt sắc lạnh
      px(ctx, 31 + atkX, 13 + bobY, 10, 10, plum);
      px(ctx, 33 + atkX, 12 + bobY, 7, 3, plumL);
      if (isBlink) {
        px(ctx, 36 + atkX, 16 + bobY, 3, 1, pal.eye);
      } else {
        px(ctx, 36 + atkX, 15 + bobY, 3, 3, pal.eyeWhite);
        px(ctx, 37 + atkX, 16 + bobY, 2, 2, pal.eye);
      }

      // Mỏ quặp đại bàng vàng sắc lẹm bên phải
      if (isAtk) {
        px(ctx, 40 + atkX, 15 + bobY, 8, 4, gold);
        px(ctx, 42 + atkX, 15 + bobY, 5, 2, gleam);
        px(ctx, 46 + atkX, 18 + bobY, 2, 3, goldD);
        px(ctx, 39 + atkX, 19 + bobY, 6, 3, mouthIn);
        px(ctx, 39 + atkX, 22 + bobY, 7, 2, goldD);
      } else {
        px(ctx, 40 + atkX, 16 + bobY, 8, 5, gold);
        px(ctx, 42 + atkX, 16 + bobY, 5, 2, gleam);
        px(ctx, 46 + atkX, 19 + bobY, 2, 4, goldD); // Móc quặp nhọn
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[ARGENTAVIS_MODEL.id] = ARGENTAVIS_MODEL;
})();