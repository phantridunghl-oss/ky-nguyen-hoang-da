/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #36 (Đợt 7 — Chúa Tể Bầu Trời & Rồng Nguyên Tố)
 * Loài: Hỏa Long (id: 'fire_drake') — Hệ Không | Tier 3 (Rồng Lửa Phun Cầu Hỏa RANGED #ff6a26)
 * Đặt file tại: data/models/model_fire_drake.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 56x56 px (Tier 3 Elemental Dragon) | 4 hướng x 6 frame cốt lõi -> 336x224px Sheet (~300KB RAM).
 * - Silhouette đặc trưng: **Cặp sừng vương miện rồng cong sắc (+15% điểm nhấn)** màu vàng rực (#ffdf4d),
 *   **đôi cánh Wyvern khổng lồ khung vảy đỏ thẫm (#cf3827) căng màng lửa cam-vàng rực rỡ** vỗ toàn biên độ
 *   (walk_a/walk_b), **hàng gai sống lưng nhọn**, bụng vảy giáp vàng và **đuôi rồng mũi giáo lửa sắc bén**.
 * - Chi tiết giới tính: Con Đực (♂) cặp sừng rồng dài cong uy quyền + gai sống lưng & mũi giáo đuôi lớn hơn;
 *   Con Cái (♀) sừng rồng thon sắc thanh thoát và màng cánh lượn gọn.
 * - Tư thế attack: Giương cánh gầm vang, há ngoác hàm rồng tụ cầu lửa lõi trắng-vàng-cam khớp chính xác muzzleAnchor.
 * - Đầy đủ touchRadius (56px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng chuẩn tọa độ phun lửa.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const FIRE_DRAKE_MODEL = {
    id: 'fire_drake',
    name: 'Hỏa Long',
    habitat: 'air',
    frameW: 56,
    frameH: 56,
    displayW: 92,
    displayH: 92,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Rồng Lửa sải cánh khổng lồ, bán kính chạm rộng ~24%)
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
    // Khai báo muzzleAnchor chính xác ngay miệng phun hỏa diễm cho game.js bắn đạn lửa #ff6a26!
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
      const scale = pal.base;         // Vảy rồng đỏ hồng ngọc (#cf3827 hoặc màu đột biến/nguyên tố)
      const scaleD = pal.dark;        // Bóng vảy cánh & thân đậm
      const scaleDeep = pal.deep;     // Cánh xa & khe vảy tối sâu
      const scaleL = pal.light;       // Highlight sống vảy rực
      const gold = pal.accent;        // Sừng rồng, vảy bụng & gai lưng vàng nắng (#ffdf4d)
      const goldD = pal.accentDark;   // Gốc sừng đậm
      const flame = '#ff6a26';        // Màng cánh rực lửa & viền cầu hỏa
      const core = '#ffffff';         // Lõi lửa trắng nóng & nanh sắc
      const claw = '#24191c';         // Móng vuốt rồng đen sắc
      const mouthIn = '#7a161e';      // Khoang miệng rực đỏ
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isFlapUp = frameName === 'walk_a';
      const isFlapDn = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ nằm nghiêng bệt đất, cánh rồng màng lửa gập rũ, đuôi giáo rũ ngang, hàm tắt lửa, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(56, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi rồng mũi giáo nằm bệt bên trái
        px(ctx, 2, 31, 13, 4, scaleD);
        px(ctx, 1, 29, 5, 6, flame);
        px(ctx, 2, 31, 3, 2, gold);

        // Thân vảy rồng & cánh gập rũ phủ ngang
        px(ctx, 13, 24, 20, 13, scale);
        px(ctx, 15, 34, 15, 4, gold); // Vảy bụng vàng
        px(ctx, 11, 27, 21, 8, scaleD); // Cánh gập rũ
        px(ctx, 13, 30, 15, 4, flame);  // Màng cánh lửa lộ nhẹ

        // Chân vuốt sau duỗi ngang
        px(ctx, 18, 37, 8, 4, scaleD);
        px(ctx, 25, 38, 4, 3, claw);

        // Cổ & đầu rồng sừng dài gục sang phải
        px(ctx, 31, 25, 6, 8, scale);
        px(ctx, 35, 23, 14, 10, scale);
        px(ctx, 37, 22, 9, 2, scaleL);
        // Cặp sừng rồng vàng cong về sau
        const koHorn = isMale ? 8 : 5;
        px(ctx, 37 - koHorn, 20, koHorn + 2, 3, gold);
        // Hàm hé mở tắt lửa lộ nanh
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

        // ĐÔI CÁNH WYVERN KHỔNG LỒ MÀNG LỬA CAM-VÀNG (+15% ĐIỂM NHẤN!)
        // Cánh trái
        px(ctx, 1, 14 + bobY + wingY, 20, 5, scale);
        px(ctx, 2, 14 + bobY + wingY, 18, 2, scaleL);
        px(ctx, 2, 18 + bobY + Math.round(wingY * 0.75), 18, 12, flame); // Màng cánh rực lửa!
        px(ctx, 5, 20 + bobY + Math.round(wingY * 0.7), 12, 7, gold);
        px(ctx, 1, 13 + bobY + wingY, 3, 3, claw); // Móng ngón cánh sắc
        // Cánh phải
        px(ctx, 35, 14 + bobY + wingY, 20, 5, scale);
        px(ctx, 36, 14 + bobY + wingY, 18, 2, scaleL);
        px(ctx, 36, 18 + bobY + Math.round(wingY * 0.75), 18, 12, flame);
        px(ctx, 39, 20 + bobY + Math.round(wingY * 0.7), 12, 7, gold);
        px(ctx, 52, 13 + bobY + wingY, 3, 3, claw);

        // Đuôi rồng mũi giáo lửa uốn phía dưới
        px(ctx, 25, 34 + bobY, 6, 8, scaleD);
        px(ctx, 24, 41 + bobY, 8, 5, flame);
        px(ctx, 26, 42 + bobY, 4, 3, gold);

        // Thân rồng cơ bắp & giáp bụng vảy vàng ngang
        px(ctx, 19, 18 + bobY, 18, 17, scale);
        px(ctx, 22, 21 + bobY, 12, 13, gold);
        px(ctx, 22, 24 + bobY, 12, 1, goldD);
        px(ctx, 22, 28 + bobY, 12, 1, goldD);

        // Hai chân vuốt rồng gập gọn 2 bên
        px(ctx, 17, 32 + bobY, 5, 6, scaleD);
        px(ctx, 16, 37 + bobY, 6, 3, claw);
        px(ctx, 34, 32 + bobY, 5, 6, scaleD);
        px(ctx, 34, 37 + bobY, 6, 3, claw);

        // CẶP SỪNG VƯƠNG MIỆN RỒNG DÀI CONG SẮC (+15% ĐIỂM NHẤN!)
        const hH = isMale ? 9 : 6;
        px(ctx, 18, 12 - hH + bobY, 4, hH, gold);
        px(ctx, 16, 12 - hH + bobY, 3, 4, core);
        px(ctx, 34, 12 - hH + bobY, 4, hH, gold);
        px(ctx, 37, 12 - hH + bobY, 3, 4, core);

        // Đầu rồng góc cạnh uy nghiêm & đôi mắt rực sáng
        px(ctx, 20, 11 + bobY, 16, 13, scale);
        px(ctx, 22, 10 + bobY, 12, 3, scaleL);
        if (isBlink) {
          px(ctx, 21, 15 + bobY, 3, 1, gold);
          px(ctx, 32, 15 + bobY, 3, 1, gold);
        } else {
          px(ctx, 21, 14 + bobY, 4, 3, gold);
          px(ctx, 22, 15 + bobY, 2, 2, core);
          px(ctx, 31, 14 + bobY, 4, 3, gold);
          px(ctx, 32, 15 + bobY, 2, 2, core);
        }

        // Hàm rồng đầy nanh & CẦU HỎA DIỄM TỤ NGAY TẠI MUZZLEANCHOR KHI ATTACK!
        if (isAtk) {
          px(ctx, 21, 19 + bobY, 14, 10, mouthIn);
          px(ctx, 20, 28 + bobY, 16, 3, scaleD);
          // Hàng nanh trắng trên
          px(ctx, 22, 19 + bobY, 2, 3, core);
          px(ctx, 32, 19 + bobY, 2, 3, core);
          // Cầu lửa 3 tầng rực sáng chuẩn bị phun!
          px(ctx, 23, 22 + bobY, 10, 9, flame);
          px(ctx, 25, 24 + bobY, 6, 5, gold);
          px(ctx, 27, 25 + bobY, 2, 3, core);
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

        // Cặp sừng rồng & đầu phía trên
        const hH = isMale ? 7 : 5;
        px(ctx, 18, 9 - hH + 2 + bobY, 4, hH, gold);
        px(ctx, 34, 9 - hH + 2 + bobY, 4, hH, gold);
        px(ctx, 21, 7 + bobY, 14, 11, scale);
        px(ctx, 23, 6 + bobY, 10, 3, scaleL);

        // Đôi cánh Wyvern màng lửa sải rộng 2 bên
        px(ctx, 1, 15 + bobY + wingY, 20, 5, scale);
        px(ctx, 2, 19 + bobY + Math.round(wingY * 0.75), 18, 12, flame);
        px(ctx, 5, 21 + bobY + Math.round(wingY * 0.7), 12, 7, gold);
        px(ctx, 35, 15 + bobY + wingY, 20, 5, scale);
        px(ctx, 36, 19 + bobY + Math.round(wingY * 0.75), 18, 12, flame);
        px(ctx, 39, 21 + bobY + Math.round(wingY * 0.7), 12, 7, gold);

        // Thân rồng nhìn từ sau lưng + hàng gai sống lưng vàng rực
        px(ctx, 20, 17 + bobY, 16, 18, scale);
        for (let gy = 11; gy <= 34; gy += 5) {
          px(ctx, 26, gy + bobY, 4, 3, gold);
        }

        // Đuôi rồng dài kết thúc bằng mũi giáo lửa sắc bén
        px(ctx, 25 + tailWag * 0.5, 34 + bobY, 6, 10, scaleD);
        px(ctx, 23 + tailWag, 43 + bobY, 10, 7, flame);
        px(ctx, 25 + tailWag, 45 + bobY, 6, 4, gold);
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

      // ĐUÔI RỒNG DÀI MŨI GIÁO LỬA BÊN TRÁI
      px(ctx, 6, 27 + bobY + tailWave * 0.6, 12, 5, scaleD);
      px(ctx, 1, 24 + bobY + tailWave, isMale ? 8 : 6, 8, flame); // Mũi giáo lửa
      px(ctx, 2, 26 + bobY + tailWave, 4, 4, gold);
      px(ctx, 10, 25 + bobY + tailWave * 0.6, 2, 2, gold);

      // Cánh Wyvern bên xa (màu tối sâu tạo chiều sâu 2.5D)
      if (isFlapUp) {
        px(ctx, 12, 4 + bobY, 18, 19, scaleDeep);
      } else if (isFlapDn) {
        px(ctx, 12, 29 + bobY, 18, 18, scaleDeep);
      } else {
        px(ctx, 11, 17 + bobY, 18, 11, scaleDeep);
      }

      // Thân rồng vạm vỡ + giáp bụng vảy vàng + hàng gai sống lưng
      px(ctx, 14, 21 + bobY, 19, 13, scale);
      px(ctx, 16, 20 + bobY, 15, 3, scaleL);
      px(ctx, 17, 31 + bobY, 15, 4, gold);
      // Gai sống lưng vàng rực
      const spH = isMale ? 4 : 3;
      px(ctx, 16, 21 - spH + 1 + bobY, 3, spH, gold);
      px(ctx, 22, 20 - spH + 1 + bobY, 3, spH, gold);

      // Chân vuốt rồng gập chắc phía dưới
      px(ctx, 19, 33 + bobY, 7, 7, scaleD);
      px(ctx, 21, 39 + bobY, 6, 3, claw);

      // CÁNH WYVERN KHỔNG LỒ BÊN GẦN — KHUNG VẢY ĐỎ CĂNG MÀNG LỬA RỰC RỠ (+15% ĐIỂM NHẤN!)
      if (isFlapUp) {
        px(ctx, 14, 3 + bobY, 19, 22, flame);
        px(ctx, 17, 6 + bobY, 12, 13, gold);
        px(ctx, 23, 3 + bobY, 5, 21, scale); // Xương khung cánh đỏ
        px(ctx, 11, 2 + bobY, 15, 4, scaleL);
        px(ctx, 25, 2 + bobY, 3, 3, claw);   // Móng khớp cánh
      } else if (isFlapDn) {
        px(ctx, 14, 25 + bobY, 19, 22, flame);
        px(ctx, 17, 31 + bobY, 12, 11, gold);
        px(ctx, 23, 25 + bobY, 5, 20, scaleD);
        px(ctx, 11, 44 + bobY, 15, 4, scaleDeep);
      } else {
        const diveY = isAtk ? -3 : 0;
        px(ctx, 8, 17 + bobY + diveY, 22, 13, flame);
        px(ctx, 11, 20 + bobY + diveY, 14, 7, gold);
        px(ctx, 9, 16 + bobY + diveY, 21, 4, scale);
        px(ctx, 11, 16 + bobY + diveY, 17, 2, scaleL);
        px(ctx, 27, 17 + bobY + diveY, 3, 3, claw);
      }

      // Cổ rồng uốn chữ S vạm vỡ vươn cao
      px(ctx, 29 + atkX * 0.4, 15 + bobY, 8, 14, scale);
      px(ctx, 32 + atkX * 0.4, 21 + bobY, 4, 9, gold);
      px(ctx, 28 + atkX * 0.4, 15 + bobY, 3, 3, gold); // Gai gáy

      // ĐẦU RỒNG GÓC CẠNH & CẶP SỪNG VƯƠNG MIỆN VÚT NGƯỢC (+15% SILHOUETTE!)
      const hLen = isMale ? 11 : 7;
      px(ctx, 35 - hLen + atkX, 9 + bobY, hLen + 2, 4, gold);
      px(ctx, 36 - hLen + atkX, 9 + bobY, hLen - 2, 2, core);
      px(ctx, 34 + atkX, 12 + bobY, 14, 10, scale);
      px(ctx, 36 + atkX, 11 + bobY, 11, 3, scaleL);

      // Mắt rồng rực vàng
      if (isBlink) {
        px(ctx, 39 + atkX, 15 + bobY, 3, 1, gold);
      } else {
        px(ctx, 39 + atkX, 14 + bobY, 4, 3, gold);
        px(ctx, 41 + atkX, 15 + bobY, 2, 2, core);
      }

      // Hàm rồng & CẦU LỬA HỎA DIỄM TỤ NGAY TẠI MUZZLEANCHOR KHI ATTACK!
      if (isAtk) {
        px(ctx, 39 + atkX, 19 + bobY, 10, 6, mouthIn);
        px(ctx, 38 + atkX, 24 + bobY, 11, 3, scaleD);
        // Nanh trắng sắc
        px(ctx, 41 + atkX, 19 + bobY, 2, 3, core);
        px(ctx, 46 + atkX, 19 + bobY, 2, 3, core);
        // Cầu lửa 3 tầng rực sáng ở ngay miệng rồng (muzzleAnchor)!
        px(ctx, 46 + atkX, 18 + bobY, 9, 8, flame);
        px(ctx, 48 + atkX, 20 + bobY, 6, 4, gold);
        px(ctx, 50 + atkX, 21 + bobY, 3, 2, core);
      } else {
        px(ctx, 39 + atkX, 20 + bobY, 10, 2, scaleD);
        px(ctx, 42 + atkX, 20 + bobY, 2, 2, core);
        px(ctx, 46 + atkX, 20 + bobY, 2, 2, core);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[FIRE_DRAKE_MODEL.id] = FIRE_DRAKE_MODEL;
})();