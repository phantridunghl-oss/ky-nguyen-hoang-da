/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — CAMP BUILDINGS 2.5D (3/3): CÔNG NGHỆ CAO & BIỂU TƯỢNG
 * Đường dẫn: data/models/models_camp_buildings_aether.js (v1.8.9 HD 2.5D)
 * --------------------------------------------------------------------------
 * Tái sử dụng KNG.CampBuildingModels từ models_camp_buildings.js (#B11).
 * Hoàn tất 5 công trình cuối (tổng 15/15 công trình tiến hóa đủ 10 cấp):
 *   1. mecha_foundry (Xưởng Cơ Giáp Mecha)
 *   2. teleporter    (Cổng Dịch Chuyển)
 *   3. beacon_tower  (Tháp Hải Đăng / Đèn Hiệu)
 *   4. hero_pedestal (Đài Triệu Hồi Tướng)
 *   5. stone_gate    (Cổng Thành Doanh Trại)
 * Chuẩn HD Pixel Art 2.5D, viền 1px, Offscreen Cache, 0% ctx.shadowBlur.
 * ========================================================================== */
(function (global) {
  'use strict';

  const B = global.KNG && global.KNG.CampBuildingModels;
  if (!B || typeof B.register !== 'function') return;

  const PX = B.PX;
  const getEra = B.getEra;
  const drawAetherCrown = B.drawAetherCrownVfx;

  // 1) mecha_foundry — Xưởng Cơ Giáp Mecha (Lv.1–10)
  B.register('mecha_foundry', {
    w: 78, h: 72, scale: 1.5, footY: 66, shadowRx: 42, shadowRy: 14,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 6, 58, 66, 8, pal, era, isEven);
      // Hai trụ giàn giáo cần cẩu
      px.drawPillar(ctx, 10, 14, 7, 44, pal, era);
      px.drawPillar(ctx, 61, 14, 7, 44, pal, era);
      // Xà ngang cần cẩu phía trên
      px.bevelBox(ctx, 8, 11, 62, 6, pal.roofHi, pal.roofMid, pal.roofLo);
      // Khung thân Mecha đang chế tác ở trung tâm
      px.bevelBox(ctx, 27, 26, 24, 22, pal.metal, pal.wallMid, pal.wallLo);
      px.bevelBox(ctx, 32, 20, 14, 7, pal.wallHi, pal.metal, pal.wallLo);
      px.hline(ctx, 35, 23, 8, pal.glow); // Mắt Mecha
      px.rect(ctx, 36, 33, 6, 6, pal.glow); // Lõi lò phản ứng ngực Mecha
      // Cánh tay cơ khí hàn 2 bên
      px.bevelBox(ctx, 17, 25, 9, 4, pal.trim, pal.metal, pal.wallLo);
      px.bevelBox(ctx, 52, 25, 9, 4, pal.trim, pal.metal, pal.wallLo);
      if (isEven) {
        // Bảng điều khiển & đèn cảnh báo ở cấp chẵn
        px.rect(ctx, 12, 8, 4, 3, pal.glow);
        px.rect(ctx, 62, 8, 4, 3, pal.glow);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      // Tia hàn điện pixel nhấp nháy quanh thân Mecha
      if (Math.sin(t * 14) > 0.35) {
        const side = Math.sin(t * 5) > 0 ? 12 : -12;
        PX.rect(ctx, Math.round(x + side), Math.round(y - 44), 3, 3, '#fef08a');
        PX.dot(ctx, Math.round(x + side + 1), Math.round(y - 43), '#ffffff');
      }
      drawAetherCrown(ctx, x, y, 98, t, lv);
    }
  });

  // 2) teleporter — Cổng Dịch Chuyển (Lv.1–10)
  B.register('teleporter', {
    w: 68, h: 68, scale: 1.48, footY: 62, shadowRx: 34, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 8, 54, 52, 8, pal, era, isEven);
      // Bệ bậc thang
      px.bevelBox(ctx, 14, 49, 40, 6, pal.baseHi, pal.wallMid, pal.wallLo);
      // Vòng cổng dịch chuyển lớn
      px.oval(ctx, 34, 31, 21, 21, pal.wallLo);
      px.oval(ctx, 34, 31, 18, 18, pal.wallMid);
      px.oval(ctx, 34, 31, 14, 14, era >= 4 ? '#0c4a6e' : '#1e1b4b');
      px.oval(ctx, 34, 31, 11, 11, pal.glow);
      px.oval(ctx, 34, 31, 6, 6, pal.glowHi);
      // 4 chốt rune trên vành cổng
      px.rect(ctx, 32, 9, 4, 4, pal.trim);
      px.rect(ctx, 12, 29, 4, 4, pal.trim);
      px.rect(ctx, 52, 29, 4, 4, pal.trim);
      if (isEven) {
        px.drawAetherCrystal(ctx, 12, 46, 3, pal);
        px.drawAetherCrystal(ctx, 56, 46, 3, pal);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const era = getEra(lv);
      // Hạt dịch chuyển xoáy tròn bên trong cổng (0% shadowBlur)
      for (let i = 0; i < 4; i++) {
        const a = t * 3.5 + i * (Math.PI * 0.5);
        const px0 = Math.round(x + Math.cos(a) * 11);
        const py0 = Math.round(y - 44 + Math.sin(a) * 11);
        PX.rect(ctx, px0 - 1, py0 - 1, 3, 3, era >= 5 ? '#38f9ff' : '#bae6fd');
      }
      drawAetherCrown(ctx, x, y, 92, t, lv);
    }
  });

  // 3) beacon_tower — Tháp Hải Đăng / Đèn Hiệu (Lv.1–10)
  B.register('beacon_tower', {
    w: 56, h: 86, scale: 1.5, footY: 80, shadowRx: 28, shadowRy: 11,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 8, 72, 40, 8, pal, era, isEven);
      // Thân tháp thuôn dần lên cao
      px.bevelBox(ctx, 14, 46, 28, 26, pal.wallHi, pal.wallMid, pal.wallLo);
      px.bevelBox(ctx, 18, 22, 20, 24, pal.wallHi, pal.wallMid, pal.wallLo);
      px.hline(ctx, 16, 45, 24, pal.trim);
      // Buồng đèn hiệu đỉnh tháp
      px.bevelBox(ctx, 15, 16, 26, 6, pal.roofHi, pal.roofMid, pal.roofLo);
      px.bevelBox(ctx, 20, 7, 16, 10, '#bae6fd', pal.glow, '#0c4a6e');
      px.rect(ctx, 24, 9, 8, 6, pal.glowHi);
      // Mái chóp
      px.poly(ctx, [[16, 8], [28, 1], [40, 8]], pal.roofMid);
      if (isEven) {
        px.vline(ctx, 11, 50, 22, pal.trim);
        px.vline(ctx, 44, 50, 22, pal.trim);
        px.dot(ctx, 11, 49, pal.glow);
        px.dot(ctx, 44, 49, pal.glow);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const era = getEra(lv);
      // Tia quét đèn hiệu sắc nét theo thời gian
      const sway = Math.round(Math.sin(t * 2.4) * 18);
      const col = era >= 5 ? 'rgba(56, 249, 255, 0.35)' : era >= 4 ? 'rgba(56, 189, 248, 0.32)' : 'rgba(253, 224, 71, 0.32)';
      PX.poly(ctx, [[x, y - 98], [x + sway - 12, y - 132], [x + sway + 12, y - 132]], col);
      drawAetherCrown(ctx, x, y, 124, t, lv);
    }
  });

  // 4) hero_pedestal — Đài Triệu Hồi Tướng (Lv.1–10)
  B.register('hero_pedestal', {
    w: 64, h: 66, scale: 1.45, footY: 60, shadowRx: 32, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 6, 52, 52, 8, pal, era, isEven);
      px.bevelBox(ctx, 14, 44, 36, 8, pal.baseHi, pal.wallMid, pal.wallLo);
      // Cột tượng đài chính
      px.bevelBox(ctx, 22, 26, 20, 18, pal.wallHi, pal.wallMid, pal.wallLo);
      px.bevelBox(ctx, 20, 23, 24, 4, pal.trim, pal.roofMid, pal.roofLo);
      // Biểu tượng kiếm/khiên anh hùng trên đài
      px.bevelBox(ctx, 29, 9, 6, 14, '#f8fafc', pal.glow, '#334155');
      px.bevelBox(ctx, 25, 16, 14, 3, pal.trim, '#ca8a04', '#713f12');
      // 2 trụ đuốc / trụ năng lượng hai bên
      px.drawPillar(ctx, 10, 32, 6, 20, pal, era);
      px.drawPillar(ctx, 48, 32, 6, 20, pal, era);
      px.rect(ctx, 11, 29, 4, 3, pal.glow);
      px.rect(ctx, 49, 29, 4, 3, pal.glow);
      if (isEven) {
        px.hline(ctx, 24, 34, 16, pal.glow);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const era = getEra(lv);
      const cOut = era >= 4 ? '#38bdf8' : '#f97316';
      const cIn = era >= 4 ? '#ffffff' : '#fef08a';
      PX.drawFlamePixel(ctx, Math.round(x - 28), Math.round(y - 42), 5, t, cOut, cIn);
      PX.drawFlamePixel(ctx, Math.round(x + 28), Math.round(y - 42), 5, t + 1.2, cOut, cIn);
      drawAetherCrown(ctx, x, y, 88, t, lv);
    }
  });

  // 5) stone_gate — Cổng Thành Doanh Trại (Lv.1–10)
  B.register('stone_gate', {
    w: 88, h: 72, scale: 1.5, footY: 66, shadowRx: 46, shadowRy: 13,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 4, 58, 22, 8, pal, era, isEven);
      px.drawPlatform(ctx, 62, 58, 22, 8, pal, era, isEven);
      // Hai trụ cổng đồ sộ
      px.drawPillar(ctx, 8, 16, 16, 44, pal, era);
      px.drawPillar(ctx, 64, 16, 16, 44, pal, era);
      // Xà cổng thành phía trên
      px.bevelBox(ctx, 6, 12, 76, 11, pal.roofHi, pal.roofMid, pal.roofLo);
      px.hline(ctx, 10, 17, 68, pal.trim);
      // Huy hiệu trung tâm cổng
      px.bevelBox(ctx, 37, 10, 14, 14, pal.trim, pal.wallLo, '#0f172a');
      px.rect(ctx, 41, 14, 6, 6, pal.glow);
      // Cánh cổng / lưới năng lượng 2 bên mép
      px.bevelBox(ctx, 24, 24, 6, 36, pal.metal, pal.wallLo, '#090d16');
      px.bevelBox(ctx, 58, 24, 6, 36, pal.metal, pal.wallLo, '#090d16');
      if (isEven) {
        // Tháp canh nhỏ đỉnh cổng ở cấp chẵn
        px.bevelBox(ctx, 10, 6, 12, 6, pal.wallHi, pal.wallMid, pal.wallLo);
        px.bevelBox(ctx, 66, 6, 12, 6, pal.wallHi, pal.wallMid, pal.wallLo);
      }
      if (era === 5) {
        // Màn chắn laser Aether mảnh
        px.hline(ctx, 30, 26, 28, pal.glow);
        px.hline(ctx, 30, 36, 28, pal.glow);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      if (lv >= 9 && Math.sin(t * 6) > 0) {
        PX.hline(ctx, Math.round(x - 20), Math.round(y - 36), 40, 'rgba(56, 249, 255, 0.55)');
      }
      drawAetherCrown(ctx, x, y, 98, t, lv);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);



