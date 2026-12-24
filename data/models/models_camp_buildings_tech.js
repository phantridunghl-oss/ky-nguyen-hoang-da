/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — CAMP BUILDINGS 2.5D (2/3): SINH HỌC, KHO & NÂNG CẤP
 * Đường dẫn: data/models/models_camp_buildings_tech.js (v1.8.9 HD 2.5D)
 * --------------------------------------------------------------------------
 * Tái sử dụng KNG.CampBuildingModels từ models_camp_buildings.js (#B11).
 * Đăng ký 5 công trình tiến hóa đủ 10 cấp (5 Kỷ Nguyên Lv.1 -> Lv.10):
 *   1. enhancer     (Đài Cường Hóa)
 *   2. incubator    (Lò Ấp Trứng)
 *   3. bio_hatchery (Trại Ươm Sinh Học)
 *   4. vault        (Kho Lưu Trữ)
 *   5. cryo_depot   (Trạm Đông Lạnh Cryo)
 * Chuẩn HD Pixel Art 2.5D, viền 1px, Offscreen Cache, 0% ctx.shadowBlur.
 * ========================================================================== */
(function (global) {
  'use strict';

  const B = global.KNG && global.KNG.CampBuildingModels;
  if (!B || typeof B.register !== 'function') return;

  const PX = B.PX;
  const getEra = B.getEra;
  const drawAetherCrown = B.drawAetherCrownVfx;

  // 1) enhancer — Đài Cường Hóa (Lv.1–10)
  B.register('enhancer', {
    w: 60, h: 62, scale: 1.45, footY: 56, shadowRx: 30, shadowRy: 11,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 8, 49, 44, 7, pal, era, isEven);
      // Bệ trung tâm & 2 trụ cộng hưởng hai bên
      px.bevelBox(ctx, 18, 33, 24, 16, pal.wallHi, pal.wallMid, pal.wallLo);
      px.drawPillar(ctx, 10, 24 - era * 2, 6, 25 + era * 2, pal, era);
      px.drawPillar(ctx, 44, 24 - era * 2, 6, 25 + era * 2, pal, era);
      // Mặt bàn rune / lõi cường hóa
      px.bevelBox(ctx, 16, 30, 28, 4, pal.roofHi, pal.roofMid, pal.roofLo);
      px.rect(ctx, 24, 38, 12, 6, '#0f172a');
      px.hline(ctx, 25, 40, 10, pal.glow);
      // Tinh thể tụ lực trung tâm
      px.drawAetherCrystal(ctx, 30, 21 - Math.min(4, era), 3 + (era >= 4 ? 1 : 0), pal);
      if (isEven) {
        px.dot(ctx, 13, 22 - era * 2, pal.glowHi);
        px.dot(ctx, 47, 22 - era * 2, pal.glowHi);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const era = getEra(lv);
      const bob = Math.round(Math.sin(t * 4.5) * 2.5);
      const col = era >= 5 ? '#38f9ff' : era >= 4 ? '#38bdf8' : '#facc15';
      PX.rect(ctx, Math.round(x) - 2, Math.round(y - 48 + bob), 4, 4, col);
      PX.dot(ctx, Math.round(x), Math.round(y - 47 + bob), '#ffffff');
      drawAetherCrown(ctx, x, y, 78, t, lv);
    }
  });

  // 2) incubator — Lò Ấp Trứng (Lv.1–10)
  B.register('incubator', {
    w: 62, h: 58, scale: 1.42, footY: 52, shadowRx: 30, shadowRy: 11,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 8, 46, 46, 6, pal, era, isEven);
      if (era === 1) {
        // Ổ rơm ấm & giàn gỗ treo đèn
        px.oval(ctx, 31, 41, 18, 8, '#ca8a04');
        px.oval(ctx, 31, 39, 14, 6, '#fde047');
        px.drawPillar(ctx, 11, 20, 4, 26, pal, era);
        px.drawPillar(ctx, 47, 20, 4, 26, pal, era);
        px.bevelBox(ctx, 9, 17, 44, 4, pal.wallHi, pal.wallMid, pal.wallLo);
        // 2 quả trứng đang ấp
        px.oval(ctx, 25, 36, 4, 5, '#fef9c3');
        px.oval(ctx, 37, 36, 4, 5, '#bbf7d0');
      } else {
        // Buồng ấp kính giữ nhiệt tiến hóa theo kỷ nguyên
        px.bevelBox(ctx, 12, 22, 38, 24, pal.wallHi, pal.wallMid, pal.wallLo);
        px.bevelBox(ctx, 10, 17, 42, 6, pal.roofHi, pal.roofMid, pal.roofLo);
        // Cửa kính buồng ấp
        px.bevelBox(ctx, 17, 26, 28, 16, '#bae6fd', '#0c4a6e', '#082f49');
        // Trứng bên trong buồng kính
        px.oval(ctx, 25, 35, 4, 5, '#fde047');
        px.oval(ctx, 37, 35, 4, 5, '#7dd3fc');
        px.vline(ctx, 19, 28, 10, '#e0f2fe');
        if (isEven) {
          px.rect(ctx, 14, 12, 6, 5, pal.trim);
          px.rect(ctx, 42, 12, 6, 5, pal.trim);
          px.dot(ctx, 16, 14, pal.glow);
          px.dot(ctx, 44, 14, pal.glow);
        }
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const pulse = Math.sin(t * 3.5) > 0;
      if (pulse) {
        PX.rect(ctx, Math.round(x - 10), Math.round(y - 30), 2, 2, '#fb7185');
        PX.rect(ctx, Math.round(x + 8), Math.round(y - 32), 2, 2, '#fde047');
      }
      drawAetherCrown(ctx, x, y, 74, t, lv);
    }
  });

  // 3) bio_hatchery — Trại Ươm Sinh Học (Lv.1–10)
  B.register('bio_hatchery', {
    w: 72, h: 64, scale: 1.45, footY: 58, shadowRx: 36, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 6, 51, 60, 7, pal, era, isEven);
      // Thân nhà kính / vòm sinh quyển
      px.bevelBox(ctx, 12, 32, 48, 19, pal.wallHi, pal.wallMid, pal.wallLo);
      // Vòm kính xanh sinh học
      px.oval(ctx, 36, 30, 22, 14, era >= 4 ? '#0284c7' : '#15803d');
      px.oval(ctx, 34, 27, 17, 10, era >= 4 ? '#38bdf8' : '#4ade80');
      px.oval(ctx, 31, 24, 9, 5, '#e0f2fe');
      // Thanh khung vòm
      px.vline(ctx, 25, 19, 13, pal.trim);
      px.vline(ctx, 36, 16, 16, pal.trim);
      px.vline(ctx, 47, 19, 13, pal.trim);
      // Cửa phòng ươm
      px.bevelBox(ctx, 29, 37, 14, 14, pal.trim, '#0f172a', '#020617');
      px.hline(ctx, 31, 39, 10, '#4ade80');
      if (isEven) {
        px.bevelBox(ctx, 7, 36, 6, 15, pal.roofHi, pal.metal, pal.wallLo);
        px.bevelBox(ctx, 59, 36, 6, 15, pal.roofHi, pal.metal, pal.wallLo);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const rise = Math.round((t * 14) % 14);
      PX.rect(ctx, Math.round(x - 6 + Math.sin(t * 3) * 5), Math.round(y - 36 - rise), 2, 2, '#86efac');
      drawAetherCrown(ctx, x, y, 82, t, lv);
    }
  });

  // 4) vault — Kho Lưu Trữ (Lv.1–10)
  B.register('vault', {
    w: 62, h: 60, scale: 1.45, footY: 54, shadowRx: 32, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 8, 48, 46, 6, pal, era, isEven);
      // Khối két sắt kiên cố
      px.bevelBox(ctx, 11, 18, 40, 30, pal.wallHi, pal.wallMid, pal.wallLo);
      px.bevelBox(ctx, 9, 14, 44, 5, pal.roofHi, pal.roofMid, pal.roofLo);
      // Cửa két dày + bánh xoay khóa cơ học / khóa số Aether
      px.bevelBox(ctx, 18, 24, 26, 22, pal.metal, pal.wallLo, '#090d16');
      px.oval(ctx, 31, 35, 7, 7, pal.trim);
      px.oval(ctx, 31, 35, 4, 4, era >= 4 ? pal.glow : '#1e293b');
      px.hline(ctx, 25, 35, 12, pal.wallHi);
      px.vline(ctx, 31, 29, 12, pal.wallHi);
      if (isEven) {
        // Đinh tán / thanh khóa gia cường 4 góc
        px.rect(ctx, 13, 21, 3, 3, pal.trim);
        px.rect(ctx, 46, 21, 3, 3, pal.trim);
        px.rect(ctx, 13, 42, 3, 3, pal.trim);
        px.rect(ctx, 46, 42, 3, 3, pal.trim);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      if (lv >= 7 && Math.sin(t * 4) > 0.2) {
        PX.rect(ctx, Math.round(x - 2), Math.round(y - 29), 4, 4, lv >= 9 ? '#38f9ff' : '#38bdf8');
      }
      drawAetherCrown(ctx, x, y, 78, t, lv);
    }
  });

  // 5) cryo_depot — Trạm Đông Lạnh Cryo (Lv.1–10)
  B.register('cryo_depot', {
    w: 62, h: 64, scale: 1.45, footY: 58, shadowRx: 30, shadowRy: 11,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 8, 51, 46, 7, pal, era, isEven);
      // Thân tháp cấp đông nhiều ngăn
      px.bevelBox(ctx, 13, 16, 36, 35, pal.wallHi, pal.wallMid, pal.wallLo);
      px.bevelBox(ctx, 11, 12, 40, 5, pal.roofHi, pal.roofMid, pal.roofLo);
      // 3 ngăn Cryopod phát sáng xanh băng
      for (let i = 0; i < 3; i++) {
        const sx = 16 + i * 11;
        px.bevelBox(ctx, sx, 21, 8, 24, '#bae6fd', '#0284c7', '#082f49');
        px.vline(ctx, sx + 2, 23, 18, '#e0f2fe');
        px.rect(ctx, sx + 2, 30, 4, 4, era >= 5 ? '#38f9ff' : '#7dd3fc');
      }
      if (isEven) {
        // Ống dẫn khí lạnh hai bên
        px.bevelBox(ctx, 8, 22, 5, 25, '#bae6fd', '#38bdf8', '#0c4a6e');
        px.bevelBox(ctx, 49, 22, 5, 25, '#bae6fd', '#38bdf8', '#0c4a6e');
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      // Hơi lạnh pixel bay xuống từ trạm Cryo
      const drop = Math.round((t * 16) % 14);
      PX.rect(ctx, Math.round(x - 12), Math.round(y - 40 + drop), 2, 2, '#e0f2fe');
      PX.rect(ctx, Math.round(x + 11), Math.round(y - 34 + ((drop + 7) % 14)), 2, 2, '#7dd3fc');
      drawAetherCrown(ctx, x, y, 82, t, lv);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);



