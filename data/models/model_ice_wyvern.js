/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #37 (Cuối Đợt 7 — Chúa Tể Bầu Trời & Rồng Nguyên Tố)
 * Loài: Băng Long (id: 'ice_wyvern') — Hệ Không | Tier 3 (Rồng Băng Phun Hơi Thở Đóng Băng RANGED #5be8ff)
 * Đặt file tại: data/models/model_ice_wyvern.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 56x56 px (Tier 3 Elemental Dragon) | 4 hướng x 6 frame cốt lõi -> 336x224px Sheet (~300KB RAM).
 * - Silhouette đặc trưng (khác hẳn Hỏa Long): **Vương miện gai băng phân nhánh nhiều đỉnh (+15% điểm nhấn)**
 *   màu băng tinh thể (#d6f8ff), **đôi cánh Wyvern viền răng cưa nhũ băng** khung vảy xanh sông băng (#3899cc)
 *   căng màng băng phát sáng (#5be8ff) vỗ toàn biên độ (walk_a/walk_b), **hàng tinh thể băng dọc sống lưng**
 *   và **đuôi quạt 3 mũi băng tinh thể sắc bén**.
 * - Chi tiết giới tính: Con Đực (♂) vương miện tinh thể băng dựng cao nhiều nhánh + sống gai băng lưng lớn;
 *   Con Cái (♀) vương miện băng thanh gọn sắc nét và cánh lượn mượt mà.
 * - Tư thế attack: Giương cánh rộng, há hàm rồng tụ tinh thể băng lăng kính trắng-lam khớp chính xác muzzleAnchor.
 * - Đầy đủ touchRadius (56px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng chuẩn phun băng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const ICE_WYVERN_MODEL = {
    id: 'ice_wyvern',
    name: 'Băng Long',
    habitat: 'air',
    frameW: 56,
    frameH: 56,
    displayW: 92,
    displayH: 92,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Rồng Băng sải cánh khổng lồ, bán kính chạm rộng ~24%)
    touchRadius: 56,

    // Điểm neo chuẩn 4 hướng (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -44 },
      left:  { x: -24, y: -38 },
      right: { x: 24,  y: -38 }
    },
    // Điểm yên cưỡi giữa hai khớp vai cánh rồng chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 2,  y: -29 },
      right: { x: -2, y: -29 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -20 },
      up:    { x: 0,   y: -46 },
      left:  { x: -35, y: -31 },
      right: { x: 35,  y: -31 }
    },
    // Khai báo muzzleAnchor chính xác ngay miệng phun hơi băng cho game.js bắn đạn băng #5be8ff!
    muzzleAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -49 },
      left:  { x: -38, y: -31 },
      right: { x: 38,  y: -31 }
    },

    /**
     * Vẽ 1 frame vào cell 56x56 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const scale = pal.base;         // Vảy rồng xanh sông băng (#3899cc hoặc màu đột biến/nguyên tố)
      const scaleD = pal.dark;        // Bóng vảy cánh & thân đậm
      const scaleDeep = pal.deep;     // Cánh xa & khe vảy tối sâu
      const scaleL = pal.light;       // Highlight sống vảy băng
      const ice = pal.accent;         // Tinh thể băng, bụng vảy & gai vương miện (#d6f8ff)
      const iceD = pal.accentDark;    // Bóng tinh thể đậm
      const cryo = '#5be8ff';         // Màng cánh băng phát sáng & lõi khí lạnh
      const core = '#ffffff';         // Đỉnh pha lê trắng sắc & nanh băng
      const claw = '#1d2d40';         // Móng vuốt băng tối sắc
      const mouthIn = '#1c4266';      // Khoang miệng lạnh giá xanh thẫm
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isFlapUp = frameName === 'walk_a';
      const isFlapDn = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ nằm nghiêng bệt đất, cánh băng gập rũ, đuôi 3 mũi băng rũ ngang, hàm tắt băng, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(56, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi quạt 3 mũi băng tinh thể nằm bệt bên trái
        px(ctx, 3, 31, 12, 4, scaleD);
        px(ctx, 1, 28, 5, 3, cryo);
        px(ctx, 0, 31, 6, 3, ice);
        px(ctx, 1, 34, 5, 3, cryo);

        // Thân vảy băng & cánh băng gập rũ phủ ngang
        px(ctx, 13, 24, 20, 13, scale);
        px(ctx, 15, 34, 15, 4, ice); // Vảy bụng băng
        px(ctx, 11, 27, 21, 8, scaleD);
        px(ctx, 13, 30, 15, 4, cryo);

        // Chân vuốt sau duỗi ngang
        px(ctx, 18, 37, 8, 4, scaleD);
        px(ctx, 25, 38, 4, 3, claw);

        // Cổ & đầu rồng đội vương miện gai băng gục sang phải
        px(ctx, 31, 25, 6, 8, scale);
        px(ctx, 35, 23, 14, 10, scale);
        px(ctx, 37, 22, 9, 2, scaleL);
        // Vương miện gai băng chĩa ngược
        const koIce = isMale ? 8 : 5;
        px(ctx, 37 - koIce, 19, koIce + 2, 4, ice);
        px(ctx, 39 - koIce, 17, 3, 3, cryo);
        // Hàm hé mở lộ nanh băng
        px(ctx, 42, 31, 7, 3, mouthIn);
        px(ctx, 44, 31, 1, 2, core);
        px(ctx, 47, 31, 1, 2, core);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 38, 26, 2, 1, '#12141c');
        px(ctx, 40, 27, 1, 1, '#12141c');
        px(ctx, 38, 28, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const wingY = isFlapUp ? -9 : isFlapDn ? 8 : (isAtk ? -4 : 0);
        const bobY = isFlapUp ? 1 : isFlapDn ? -2 : (isBlink ? 1 : 0);

        // ĐÔI CÁNH WYVERN VIỀN NHŨ BĂNG CĂNG MÀNG BĂNG PHÁT SÁNG (+15% ĐIỂM NHẤN!)
        // Cánh trái
        px(ctx, 1, 14 + bobY + wingY, 20, 5, scale);
        px(ctx, 2, 14 + bobY + wingY, 18, 2, scaleL);
        px(ctx, 2, 18 + bobY + Math.round(wingY * 0.75), 18, 12, cryo);
        px(ctx, 5, 20 + bobY + Math.round(wingY * 0.7), 12, 7, ice);
        // Răng cưa nhũ băng nhọn dọc mép dưới cánh trái
        px(ctx, 3, 29 + bobY + Math.round(wingY * 0.7), 3, 3, core);
        px(ctx, 10, 29 + bobY + Math.round(wingY * 0.7), 3, 3, ice);
        px(ctx, 1, 13 + bobY + wingY, 3, 3, claw);
        // Cánh phải
        px(ctx, 35, 14 + bobY + wingY, 20, 5, scale);
        px(ctx, 36, 14 + bobY + wingY, 18, 2, scaleL);
        px(ctx, 36, 18 + bobY + Math.round(wingY * 0.75), 18, 12, cryo);
        px(ctx, 39, 20 + bobY + Math.round(wingY * 0.7), 12, 7, ice);
        px(ctx, 50, 29 + bobY + Math.round(wingY * 0.7), 3, 3, core);
        px(ctx, 43, 29 + bobY + Math.round(wingY * 0.7), 3, 3, ice);
        px(ctx, 52, 13 + bobY + wingY, 3, 3, claw);

        // Đuôi quạt 3 mũi băng tinh thể phía dưới
        px(ctx, 25, 34 + bobY, 6, 8, scaleD);
        px(ctx, 22, 41 + bobY, 12, 4, cryo);
        px(ctx, 26, 42 + bobY, 4, 5, core);

        // Thân rồng thon sắc & giáp bụng vảy băng
        px(ctx, 19, 18 + bobY, 18, 17, scale);
        px(ctx, 22, 21 + bobY, 12, 13, ice);
        px(ctx, 22, 24 + bobY, 12, 1, iceD);
        px(ctx, 22, 28 + bobY, 12, 1, iceD);

        // Hai chân vuốt băng gập gọn 2 bên
        px(ctx, 17, 32 + bobY, 5, 6, scaleD);
        px(ctx, 16, 37 + bobY, 6, 3, claw);
        px(ctx, 34, 32 + bobY, 5, 6, scaleD);
        px(ctx, 34, 37 + bobY, 6, 3, claw);

        // VƯƠNG MIỆN GAI BĂNG PHÂN NHÁNH NHIỀU ĐỈNH (+15% ĐIỂM NHẤN — KHÁC HẲN HỎA LONG!)
        const hH = isMale ? 10 : 7;
        px(ctx, 17, 12 - hH + bobY, 4, hH, cryo);
        px(ctx, 15, 12 - hH + 2 + bobY, 3, 5, ice);
        px(ctx, 18, 12 - hH + bobY, 2, 4, core);

        px(ctx, 35, 12 - hH + bobY, 4, hH, cryo);
        px(ctx, 38, 12 - hH + 2 + bobY, 3, 5, ice);
        px(ctx, 36, 12 - hH + bobY, 2, 4, core);
        // Nhánh băng giữa trán
        px(ctx, 26, 11 - Math.floor(hH * 0.7) + bobY, 4, Math.floor(hH * 0.7), ice);
        px(ctx, 27, 11 - Math.floor(hH * 0.7) + bobY, 2, 3, core);

        // Đầu rồng băng thon nhọn & đôi mắt lam rực
        px(ctx, 20, 11 + bobY, 16, 13, scale);
        px(ctx, 22, 10 + bobY, 12, 3, scaleL);
        if (isBlink) {
          px(ctx, 21, 15 + bobY, 3, 1, cryo);
          px(ctx, 32, 15 + bobY, 3, 1, cryo);
        } else {
          px(ctx, 21, 14 + bobY, 4, 3, cryo);
          px(ctx, 22, 15 + bobY, 2, 2, core);
          px(ctx, 31, 14 + bobY, 4, 3, cryo);
          px(ctx, 32, 15 + bobY, 2, 2, core);
        }

        // Hàm rồng băng & TINH THỂ BĂNG LĂNG KÍNH TỤ NGAY TẠI MUZZLEANCHOR KHI ATTACK!
        if (isAtk) {
          px(ctx, 21, 19 + bobY, 14, 10, mouthIn);
          px(ctx, 20, 28 + bobY, 16, 3, scaleD);
          px(ctx, 22, 19 + bobY, 2, 3, core);
          px(ctx, 32, 19 + bobY, 2, 3, core);
          // Lõi tinh thể băng hình thoi sáng rực chuẩn bị phun!
          px(ctx, 23, 23 + bobY, 10, 6, cryo);
          px(ctx, 25, 21 + bobY, 6, 10, ice);
          px(ctx, 27, 24 + bobY, 2, 4, core);
        } else {
          px(ctx, 22, 21 + bobY, 12, 3, scaleD);
          px(ctx, 23, 22 + bobY, 2, 2, core);
          px(ctx, 31, 22 + bobY, 2, 2, core);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const wingY = isFlapUp ? -9 : isFlapDn ? 8 : 0;
        const bobY = isFlapUp ? 1 : isFlapDn ? -2 : 0;
        const tailWag = isFlapUp ? -2 : isFlapDn ? 2 : 0;

        // Vương miện gai băng & đầu phía trên
        const hH = isMale ? 8 : 5;
        px(ctx, 17, 9 - hH + 2 + bobY, 4, hH, cryo);
        px(ctx, 35, 9 - hH + 2 + bobY, 4, hH, cryo);
        px(ctx, 26, 5 + bobY, 4, 5, core);
        px(ctx, 21, 7 + bobY, 14, 11, scale);
        px(ctx, 23, 6 + bobY, 10, 3, scaleL);

        // Đôi cánh Wyvern màng băng sải rộng 2 bên
        px(ctx, 1, 15 + bobY + wingY, 20, 5, scale);
        px(ctx, 2, 19 + bobY + Math.round(wingY * 0.75), 18, 12, cryo);
        px(ctx, 5, 21 + bobY + Math.round(wingY * 0.7), 12, 7, ice);
        px(ctx, 35, 15 + bobY + wingY, 20, 5, scale);
        px(ctx, 36, 19 + bobY + Math.round(wingY * 0.75), 18, 12, cryo);
        px(ctx, 39, 21 + bobY + Math.round(wingY * 0.7), 12, 7, ice);

        // Thân rồng nhìn từ sau lưng + hàng tinh thể băng dọc sống lưng
        px(ctx, 20, 17 + bobY, 16, 18, scale);
        for (let gy = 11; gy <= 34; gy += 5) {
          px(ctx, 26, gy + bobY, 4, 3, ice);
          px(ctx, 27, gy + bobY, 2, 2, core);
        }

        // Đuôi quạt 3 mũi băng tinh thể sắc bén
        px(ctx, 25 + tailWag * 0.5, 34 + bobY, 6, 9, scaleD);
        px(ctx, 21 + tailWag, 42 + bobY, 14, 5, cryo);
        px(ctx, 25 + tailWag, 45 + bobY, 6, 6, core);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(56, 0);
        ctx.scale(-1, 1);
      }

      const bobY = isFlapUp ? 2 : isFlapDn ? -2 : (isBlink ? 1 : 0);
      const atkX = isAtk ? 3 : 0;
      const tailWave = isFlapUp ? -2 : isFlapDn ? 2 : 0;

      // ĐUÔI QUẠT 3 MŨI BĂNG TINH THỂ BÊN TRÁI (KHÁC HẲN ĐUÔI HỎA LONG!)
      px(ctx, 6, 27 + bobY + tailWave * 0.6, 12, 5, scaleD);
      px(ctx, 2, 23 + bobY + tailWave, 6, 3, cryo);                  // Mũi băng trên
      px(ctx, 0, 27 + bobY + tailWave, isMale ? 8 : 6, 4, core);    // Mũi băng chính giữa sắc nhất!
      px(ctx, 2, 31 + bobY + tailWave, 6, 3, cryo);                  // Mũi băng dưới
      px(ctx, 10, 25 + bobY + tailWave * 0.6, 2, 2, ice);

      // Cánh Wyvern bên xa (màu tối sâu tạo chiều sâu 2.5D)
      if (isFlapUp) {
        px(ctx, 12, 4 + bobY, 18, 19, scaleDeep);
      } else if (isFlapDn) {
        px(ctx, 12, 29 + bobY, 18, 18, scaleDeep);
      } else {
        px(ctx, 11, 17 + bobY, 18, 11, scaleDeep);
      }

      // Thân rồng thon mạnh + giáp bụng băng + hàng tinh thể băng dọc sống lưng
      px(ctx, 14, 21 + bobY, 19, 13, scale);
      px(ctx, 16, 20 + bobY, 15, 3, scaleL);
      px(ctx, 17, 31 + bobY, 15, 4, ice);
      const spH = isMale ? 5 : 3;
      px(ctx, 16, 21 - spH + 1 + bobY, 3, spH, ice);
      px(ctx, 22, 20 - spH + 1 + bobY, 3, spH, core);

      // Chân vuốt băng gập chắc phía dưới
      px(ctx, 19, 33 + bobY, 7, 7, scaleD);
      px(ctx, 21, 39 + bobY, 6, 3, claw);

      // CÁNH WYVERN KHỔNG LỒ BÊN GẦN — VIỀN NHŨ BĂNG & MÀNG BĂNG PHÁT SÁNG (+15% ĐIỂM NHẤN!)
      if (isFlapUp) {
        px(ctx, 14, 3 + bobY, 19, 22, cryo);
        px(ctx, 17, 6 + bobY, 12, 13, ice);
        px(ctx, 23, 3 + bobY, 5, 21, scale);
        px(ctx, 11, 2 + bobY, 15, 4, scaleL);
        px(ctx, 11, 8 + bobY, 3, 4, core); // Nhũ băng mút cánh
        px(ctx, 25, 2 + bobY, 3, 3, claw);
      } else if (isFlapDn) {
        px(ctx, 14, 25 + bobY, 19, 22, cryo);
        px(ctx, 17, 31 + bobY, 12, 11, ice);
        px(ctx, 23, 25 + bobY, 5, 20, scaleD);
        px(ctx, 11, 44 + bobY, 15, 4, scaleDeep);
        px(ctx, 12, 46 + bobY, 3, 3, core);
      } else {
        const diveY = isAtk ? -3 : 0;
        px(ctx, 8, 17 + bobY + diveY, 22, 13, cryo);
        px(ctx, 11, 20 + bobY + diveY, 14, 7, ice);
        px(ctx, 9, 16 + bobY + diveY, 21, 4, scale);
        px(ctx, 11, 16 + bobY + diveY, 17, 2, scaleL);
        px(ctx, 8, 29 + bobY + diveY, 3, 3, core);
        px(ctx, 16, 29 + bobY + diveY, 3, 3, ice);
        px(ctx, 27, 17 + bobY + diveY, 3, 3, claw);
      }

      // Cổ rồng băng thanh thoát vươn cao + gai băng gáy
      px(ctx, 29 + atkX * 0.4, 15 + bobY, 8, 14, scale);
      px(ctx, 32 + atkX * 0.4, 21 + bobY, 4, 9, ice);
      px(ctx, 27 + atkX * 0.4, 14 + bobY, 4, 3, core);

      // ĐẦU RỒNG BĂNG & VƯƠNG MIỆN TINH THỂ BĂNG PHÂN NHÁNH (+15% SILHOUETTE!)
      const hLen = isMale ? 11 : 7;
      px(ctx, 35 - hLen + atkX, 8 + bobY, hLen + 2, 4, cryo);
      px(ctx, 36 - hLen + atkX, 8 + bobY, hLen - 2, 2, core);
      px(ctx, 38 - hLen + atkX, 5 + bobY, 4, 4, ice); // Nhánh băng chĩa lên đặc trưng!
      px(ctx, 34 + atkX, 12 + bobY, 14, 10, scale);
      px(ctx, 36 + atkX, 11 + bobY, 11, 3, scaleL);

      // Mắt rồng băng lam rực
      if (isBlink) {
        px(ctx, 39 + atkX, 15 + bobY, 3, 1, cryo);
      } else {
        px(ctx, 39 + atkX, 14 + bobY, 4, 3, cryo);
        px(ctx, 41 + atkX, 15 + bobY, 2, 2, core);
      }

      // Hàm rồng & TINH THỂ BĂNG LĂNG KÍNH TỤ NGAY TẠI MUZZLEANCHOR KHI ATTACK!
      if (isAtk) {
        px(ctx, 39 + atkX, 19 + bobY, 10, 6, mouthIn);
        px(ctx, 38 + atkX, 24 + bobY, 11, 3, scaleD);
        px(ctx, 41 + atkX, 19 + bobY, 2, 3, core);
        px(ctx, 46 + atkX, 19 + bobY, 2, 3, core);
        // Khối tinh thể băng lăng kính sắc cạnh ngay miệng rồng (muzzleAnchor)!
        px(ctx, 47 + atkX, 19 + bobY, 8, 6, cryo);
        px(ctx, 49 + atkX, 17 + bobY, 4, 10, ice);
        px(ctx, 50 + atkX, 20 + bobY, 3, 4, core);
      } else {
        px(ctx, 39 + atkX, 20 + bobY, 10, 2, scaleD);
        px(ctx, 42 + atkX, 20 + bobY, 2, 2, core);
        px(ctx, 46 + atkX, 20 + bobY, 2, 2, core);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[ICE_WYVERN_MODEL.id] = ICE_WYVERN_MODEL;
})();