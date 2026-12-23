/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — CAMP BUILDINGS 2.5D (1/3): LÕI 10 CẤP & 5 CÔNG TRÌNH
 * Đường dẫn: data/models/models_camp_buildings.js (v1.8.0 HD 2.5D)
 * --------------------------------------------------------------------------
 * Hệ thống Công Trình Doanh Trại 2.5D Tiến Hóa 10 Cấp (Lv.1 -> Lv.10) qua 5 Kỷ Nguyên:
 *   Era 1 (Lv.1–2): Gỗ Tranh / Da Thú (Thô sơ -> Gia cố)
 *   Era 2 (Lv.3–4): Đá Rèn (Tường đá khối -> Mái ngói & đuốc đồng)
 *   Era 3 (Lv.5–6): Thép Công Nghiệp (Khung thép đinh tán -> Ống khói & đèn)
 *   Era 4 (Lv.7–8): Hợp Kim Titan (Vỏ góc cạnh bạc-lam -> Dải LED & tụ điện)
 *   Era 5 (Lv.9–10): Lõi Aether / Tek (Trụ năng lượng -> Lõi tinh thể lơ lửng phát sáng)
 *
 * Chuẩn HD Pixel Art 2.5D: 3 sắc độ thể tích, viền 1px (#0b0d13),
 * Offscreen Canvas Cache theo từng cấp (Lv.1..10), 0% ctx.shadowBlur.
 *
 * 5 Công trình trong tệp này: tent, main_house, campfire, forge, workbench.
 * Xuất KNG.CampBuildingModels.register(type, def) cho #B12 & #B13 dùng chung.
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const CUSTOM_BUILDINGS = (global.CUSTOM_BUILDING_MODELS = global.CUSTOM_BUILDING_MODELS || {});

  const VERSION = '1.8.0';
  const OUTLINE = [11, 13, 19, 255];
  const _spriteCache = new Map();
  const BUILDINGS = {};

  // ------------------------------------------------------------------------
  // 1. BẢNG VẬT LIỆU 5 KỶ NGUYÊN KIẾN TRÚC (LV.1 -> LV.10)
  // ------------------------------------------------------------------------
  const ERA_PALS = {
    1: {
      name: 'Gỗ Tranh',
      wallHi: '#b08968', wallMid: '#7f5539', wallLo: '#4a2e19',
      roofHi: '#fde047', roofMid: '#ca8a04', roofLo: '#854d0e',
      trim: '#d6c3a5', metal: '#78716c', glow: '#fb923c', glowHi: '#fef08a',
      baseHi: '#a47148', baseLo: '#3e2723'
    },
    2: {
      name: 'Đá Rèn',
      wallHi: '#cbd5e1', wallMid: '#788496', wallLo: '#475569',
      roofHi: '#b45309', roofMid: '#92400e', roofLo: '#451a03',
      trim: '#e2e8f0', metal: '#64748b', glow: '#f59e0b', glowHi: '#fef3c7',
      baseHi: '#94a3b8', baseLo: '#334155'
    },
    3: {
      name: 'Thép Công Nghiệp',
      wallHi: '#94a3b8', wallMid: '#526073', wallLo: '#293545',
      roofHi: '#64748b', roofMid: '#334155', roofLo: '#1e293b',
      trim: '#facc15', metal: '#cbd5e1', glow: '#fbbf24', glowHi: '#fef9c3',
      baseHi: '#64748b', baseLo: '#1e293b'
    },
    4: {
      name: 'Hợp Kim Titan',
      wallHi: '#e2e8f0', wallMid: '#94a3b8', wallLo: '#334155',
      roofHi: '#38bdf8', roofMid: '#0369a1', roofLo: '#0c4a6e',
      trim: '#5ef2ff', metal: '#f8fafc', glow: '#38bdf8', glowHi: '#e0f2fe',
      baseHi: '#cbd5e1', baseLo: '#1e293b'
    },
    5: {
      name: 'Lõi Aether / Tek',
      wallHi: '#e0e7ff', wallMid: '#3730a3', wallLo: '#1e1b4b',
      roofHi: '#fef08a', roofMid: '#4f46e5', roofLo: '#1e1b4b',
      trim: '#facc15', metal: '#fef9c3', glow: '#38f9ff', glowHi: '#ffffff',
      baseHi: '#6366f1', baseLo: '#0f0e29'
    }
  };

  function clampLevel(lv) {
    const n = Math.floor(lv || 1);
    return n < 1 ? 1 : n > 10 ? 10 : n;
  }

  function getEra(lv) {
    return Math.ceil(clampLevel(lv) / 2); // 1..5
  }

  function getTier(lv) {
    const c = clampLevel(lv);
    return c <= 3 ? 1 : c <= 7 ? 2 : 3;
  }

  // ------------------------------------------------------------------------
  // 2. BỘ VẼ PIXEL ART 2.5D DÙNG CHUNG CHO 15 CÔNG TRÌNH (0% shadowBlur)
  // ------------------------------------------------------------------------
  const PX = {
    rect: function (ctx, x, y, w, h, c) {
      if (!c || w <= 0 || h <= 0) return;
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    },
    dot: function (ctx, x, y, c) {
      if (!c) return;
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    },
    hline: function (ctx, x, y, len, c) {
      if (!c || len <= 0) return;
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(len), 1);
    },
    vline: function (ctx, x, y, len, c) {
      if (!c || len <= 0) return;
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), 1, Math.round(len));
    },
    bevelBox: function (ctx, x, y, w, h, hi, mid, lo) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      ctx.fillStyle = mid;
      ctx.fillRect(rx, ry, rw, rh);
      if (hi) {
        ctx.fillStyle = hi;
        ctx.fillRect(rx, ry, rw, 1);
        if (rh > 1) ctx.fillRect(rx, ry, 1, rh - 1);
      }
      if (lo) {
        ctx.fillStyle = lo;
        if (rh > 1) ctx.fillRect(rx, ry + rh - 1, rw, 1);
        if (rw > 1) ctx.fillRect(rx + rw - 1, ry + 1, 1, rh - 1);
      }
    },
    poly: function (ctx, pts, c) {
      if (!c || !pts || pts.length < 3) return;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
      ctx.closePath();
      ctx.fill();
    },
    oval: function (ctx, cx, cy, rx, ry, c) {
      if (!c || rx <= 0 || ry <= 0) return;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(Math.round(cx), Math.round(cy), rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    dither: function (ctx, x, y, w, h, c) {
      ctx.fillStyle = c;
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      for (let py = 0; py < rh; py++) {
        for (let px = py & 1; px < rw; px += 2) ctx.fillRect(rx + px, ry + py, 1, 1);
      }
    },
    // Bệ nền 2.5D tiến hóa theo kỷ nguyên & cấp độ
    drawPlatform: function (ctx, x, y, w, h, pal, era, isEven) {
      this.bevelBox(ctx, x, y, w, h, pal.baseHi, pal.wallLo, '#0f172a');
      if (era >= 2) this.hline(ctx, x + 2, y + 1, w - 4, pal.trim);
      if (era >= 4) {
        // Viền năng lượng xanh/vàng trên bệ nền
        this.hline(ctx, x + 3, y + h - 2, w - 6, pal.glow);
      }
      if (isEven && era >= 2) {
        // Góc gia cố khi đạt cấp chẵn (Lv.2, 4, 6, 8, 10)
        this.rect(ctx, x, y - 1, 3, h + 1, pal.trim);
        this.rect(ctx, x + w - 3, y - 1, 3, h + 1, pal.trim);
      }
    },
    // Cột trụ kiến trúc 2.5D
    drawPillar: function (ctx, x, y, w, h, pal, era) {
      this.bevelBox(ctx, x, y, w, h, pal.wallHi, pal.wallMid, pal.wallLo);
      if (era >= 3) this.hline(ctx, x, y + Math.floor(h / 2), w, pal.trim);
      if (era === 5) this.vline(ctx, x + Math.floor(w / 2), y + 2, Math.max(1, h - 4), pal.glow);
    },
    // Tinh thể / Lõi Aether phát sáng sắc nét (0% shadowBlur)
    drawAetherCrystal: function (ctx, cx, cy, r, pal) {
      this.poly(ctx, [[cx, cy - r - 2], [cx + r, cy], [cx, cy + r + 2], [cx - r, cy]], pal.glow);
      this.poly(ctx, [[cx, cy - r - 2], [cx, cy + r + 2], [cx - r, cy]], pal.glowHi);
      this.dot(ctx, cx, cy - 1, '#ffffff');
    },
    // Đốm lửa / năng lượng động 2.5D
    drawFlamePixel: function (ctx, cx, cy, size, t, cOuter, cInner) {
      const f = Math.sin(t * 9 + cx * 0.1) * 1.5;
      const h = Math.round(size + f);
      this.rect(ctx, cx - Math.floor(size * 0.5), cy - h, Math.max(2, Math.round(size)), h, cOuter);
      this.rect(ctx, cx - Math.floor(size * 0.25), cy - Math.max(2, h - 2), Math.max(1, Math.round(size * 0.5)), Math.max(2, h - 2), cInner);
    }
  };

  // ------------------------------------------------------------------------
  // 3. OFFSCREEN CANVAS & VIỀN 1PX SẮC NÉT
  // ------------------------------------------------------------------------
  function createCanvas(w, h) {
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    return null;
  }

  function applyOutline(src, w, h) {
    const out = createCanvas(w, h);
    if (!out) return src;
    const octx = out.getContext('2d');
    const sctx = src.getContext('2d', { willReadFrequently: true });
    if (!octx || !sctx || typeof sctx.getImageData !== 'function') return src;
    octx.imageSmoothingEnabled = false;
    const s = sctx.getImageData(0, 0, w, h).data;
    const dst = octx.createImageData(w, h);
    const d = dst.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) << 2;
        if (s[i + 3] > 20) {
          d[i] = s[i]; d[i + 1] = s[i + 1]; d[i + 2] = s[i + 2]; d[i + 3] = s[i + 3];
        } else {
          let touch = false;
          if (x > 0 && s[i - 1] > 20) touch = true;
          else if (x < w - 1 && s[i + 7] > 20) touch = true;
          else if (y > 0 && s[i - (w << 2) + 3] > 20) touch = true;
          else if (y < h - 1 && s[i + (w << 2) + 3] > 20) touch = true;
          if (touch) {
            d[i] = OUTLINE[0]; d[i + 1] = OUTLINE[1]; d[i + 2] = OUTLINE[2]; d[i + 3] = OUTLINE[3];
          }
        }
      }
    }
    octx.putImageData(dst, 0, 0);
    return out;
  }

  function getBakedSprite(type, lv) {
    const def = BUILDINGS[type];
    if (!def) return null;
    const cLv = clampLevel(lv);
    const key = type + '|lv' + cLv;
    const cached = _spriteCache.get(key);
    if (cached) return cached;

    const w = def.w || 64;
    const h = def.h || 64;
    const raw = createCanvas(w, h);
    if (!raw) return null;
    const rctx = raw.getContext('2d');
    if (!rctx) return null;
    rctx.imageSmoothingEnabled = false;

    const era = getEra(cLv);
    const pal = ERA_PALS[era];
    const isEven = (cLv % 2) === 0;
    def.bake(rctx, PX, pal, { lv: cLv, era: era, isEven: isEven, w: w, h: h });

    const outlined = applyOutline(raw, w, h);
    if (_spriteCache.size > 256) _spriteCache.clear();
    _spriteCache.set(key, outlined);
    return outlined;
  }

  // Hiệu ứng lõi Aether lơ lửng chung cho mọi công trình đạt Lv.9–10
  function drawAetherCrownVfx(ctx, x, y, topOffset, t, lv) {
    if (lv < 9) return;
    const floatY = Math.round(Math.sin(t * 3.4) * 3);
    const cy = Math.round(y - topOffset + floatY);
    const cx = Math.round(x);
    PX.drawAetherCrystal(ctx, cx, cy, lv === 10 ? 5 : 4, ERA_PALS[5]);
    if (lv === 10) {
      // Hai vệ tinh tinh thể quay quanh lõi Lv.10
      const ox = Math.round(Math.cos(t * 2.6) * 14);
      const oy = Math.round(Math.sin(t * 2.6) * 4);
      PX.rect(ctx, cx + ox - 1, cy + oy - 1, 3, 3, '#facc15');
      PX.dot(ctx, cx + ox, cy + oy, '#ffffff');
      PX.rect(ctx, cx - ox - 1, cy - oy - 1, 3, 3, '#38f9ff');
      PX.dot(ctx, cx - ox, cy - oy, '#ffffff');
    }
  }

  // ------------------------------------------------------------------------
  // 4. ĐĂNG KÝ 5 CÔNG TRÌNH CĂN CỨ & CHẾ TẠO (ĐỦ 10 CẤP LV.1 -> LV.10)
  // ------------------------------------------------------------------------
  function register(type, def) {
    if (!type || !def) return;
    BUILDINGS[type] = def;
    CUSTOM_BUILDINGS[type] = def;
    _spriteCache.clear();
  }

  // 1) tent — Lều Trại -> Nhà Gỗ -> Nhà Đá -> Trạm Thép -> Trạm Titan -> Điện Aether
  register('tent', {
    w: 64, h: 60, scale: 1.45, footY: 54, shadowRx: 34, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 8, 48, 48, 6, pal, era, isEven);
      if (era === 1) {
        // Lều tam giác vải/tranh
        px.poly(ctx, [[10, 48], [32, 16], [54, 48]], pal.roofMid);
        px.poly(ctx, [[10, 48], [32, 16], [32, 48]], pal.roofHi);
        px.poly(ctx, [[24, 48], [32, 30], [40, 48]], '#1e140c');
        px.vline(ctx, 32, 12, 6, pal.wallLo);
        if (isEven) px.rect(ctx, 33, 12, 8, 4, '#dc2626'); // Cờ hiệu Lv.2
      } else if (era === 2) {
        // Nhà đá mái vòm
        px.bevelBox(ctx, 13, 28, 38, 20, pal.wallHi, pal.wallMid, pal.wallLo);
        px.poly(ctx, [[9, 29], [32, 14], [55, 29]], pal.roofMid);
        px.poly(ctx, [[9, 29], [32, 14], [32, 29]], pal.roofHi);
        px.bevelBox(ctx, 26, 35, 12, 13, '#78350f', '#451a03', '#1c0a00');
        if (isEven) {
          px.rect(ctx, 16, 34, 6, 6, pal.glow);
          px.rect(ctx, 42, 34, 6, 6, pal.glow);
        }
      } else {
        // Era 3 (Thép), 4 (Titan), 5 (Aether)
        px.bevelBox(ctx, 11, 24, 42, 24, pal.wallHi, pal.wallMid, pal.wallLo);
        px.bevelBox(ctx, 9, 18, 46, 7, pal.roofHi, pal.roofMid, pal.roofLo);
        px.drawPillar(ctx, 11, 24, 5, 24, pal, era);
        px.drawPillar(ctx, 48, 24, 5, 24, pal, era);
        // Cửa tự động + kính quan sát
        px.bevelBox(ctx, 25, 33, 14, 15, '#334155', '#0f172a', '#020617');
        px.hline(ctx, 26, 34, 12, pal.glow);
        px.rect(ctx, 18, 30, 5, 6, pal.glow);
        px.rect(ctx, 41, 30, 5, 6, pal.glow);
        if (isEven) {
          px.vline(ctx, 32, 8, 10, pal.trim);
          px.rect(ctx, 30, 8, 5, 3, pal.glow);
        }
        if (era === 5) {
          px.drawAetherCrystal(ctx, 13, 15, 3, pal);
          px.drawAetherCrystal(ctx, 51, 15, 3, pal);
        }
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      drawAetherCrownVfx(ctx, x, y, 76, t, lv);
    }
  });

  // 2) main_house — Nhà Chính Doanh Trại (Quy mô lớn nhất, tiến hóa rõ rệt 10 cấp)
  register('main_house', {
    w: 84, h: 76, scale: 1.55, footY: 70, shadowRx: 48, shadowRy: 15,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 6, 62, 72, 8, pal, era, isEven);
      // Tầng 1
      px.bevelBox(ctx, 12, 36, 60, 26, pal.wallHi, pal.wallMid, pal.wallLo);
      px.drawPillar(ctx, 12, 36, 6, 26, pal, era);
      px.drawPillar(ctx, 66, 36, 6, 26, pal, era);
      // Cổng chính
      px.bevelBox(ctx, 33, 45, 18, 17, pal.trim, '#1e1b18', '#09090b');
      px.hline(ctx, 35, 47, 14, era >= 4 ? pal.glow : pal.wallHi);
      // Cửa sổ tầng 1
      px.bevelBox(ctx, 21, 44, 8, 8, pal.trim, pal.glow, pal.wallLo);
      px.bevelBox(ctx, 55, 44, 8, 8, pal.trim, pal.glow, pal.wallLo);

      // Tầng 2 (mở rộng từ Lv.2 trở lên)
      if (info.lv >= 2) {
        px.bevelBox(ctx, 20, 20, 44, 16, pal.wallHi, pal.wallMid, pal.wallLo);
        px.bevelBox(ctx, 36, 24, 12, 8, pal.trim, pal.glow, pal.wallLo);
      }

      // Mái kiến trúc theo từng kỷ nguyên
      if (era <= 2) {
        px.poly(ctx, [[6, 37], [42, 10], [78, 37]], pal.roofMid);
        px.poly(ctx, [[6, 37], [42, 10], [42, 37]], pal.roofHi);
        if (isEven) px.bevelBox(ctx, 56, 14, 7, 14, pal.wallHi, pal.wallMid, pal.wallLo); // Ống khói
      } else {
        px.bevelBox(ctx, 10, 32, 64, 5, pal.roofHi, pal.roofMid, pal.roofLo);
        px.bevelBox(ctx, 18, 14, 48, 7, pal.roofHi, pal.roofMid, pal.roofLo);
        if (isEven) {
          px.drawPillar(ctx, 22, 6, 5, 10, pal, era);
          px.drawPillar(ctx, 57, 6, 5, 10, pal, era);
        }
        if (era === 5) {
          px.drawAetherCrystal(ctx, 42, 9, 4, pal);
        }
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      drawAetherCrownVfx(ctx, x, y, 104, t, lv);
    }
  });

  // 3) campfire — Bếp Lửa Trại -> Bếp Đá -> Lò Gang -> Lò Nhiệt Titan -> Lõi Nhiệt Aether
  register('campfire', {
    w: 44, h: 42, scale: 1.35, footY: 36, shadowRx: 20, shadowRy: 8,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      if (era === 1) {
        px.oval(ctx, 22, 32, 13, 6, '#3e2723');
        px.bevelBox(ctx, 11, 29, 22, 4, '#a47148', '#7f5539', '#4a2e19');
        px.bevelBox(ctx, 14, 26, 16, 4, '#b08968', '#7f5539', '#4a2e19');
        if (isEven) {
          // Vòng đá nhỏ Lv.2
          for (let i = 0; i < 5; i++) px.bevelBox(ctx, 9 + i * 6, 32, 4, 4, '#cbd5e1', '#64748b', '#334155');
        }
      } else {
        px.drawPlatform(ctx, 8, 30, 28, 7, pal, era, isEven);
        px.bevelBox(ctx, 12, 23, 20, 8, pal.wallHi, pal.wallMid, pal.wallLo);
        px.rect(ctx, 15, 24, 14, 4, era === 5 ? '#0c4a6e' : '#431407');
        px.hline(ctx, 16, 25, 12, pal.glow);
        if (isEven && era >= 3) {
          px.vline(ctx, 10, 18, 12, pal.trim);
          px.vline(ctx, 33, 18, 12, pal.trim);
        }
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const era = getEra(lv);
      const cOut = era === 5 ? '#38f9ff' : era === 4 ? '#38bdf8' : '#f97316';
      const cIn = era === 5 ? '#ffffff' : '#fef08a';
      PX.drawFlamePixel(ctx, Math.round(x), Math.round(y - 14), 10 + era * 1.5, t, cOut, cIn);
      drawAetherCrownVfx(ctx, x, y, 48, t, lv);
    }
  });

  // 4) forge — Lò Rèn -> Lò Đá -> Lò Thép Công Nghiệp -> Lò Plasma Titan -> Lò Rèn Aether
  register('forge', {
    w: 64, h: 66, scale: 1.45, footY: 60, shadowRx: 32, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 8, 53, 48, 7, pal, era, isEven);
      // Thân lò & ống khói
      px.bevelBox(ctx, 14, 28, 34, 25, pal.wallHi, pal.wallMid, pal.wallLo);
      px.bevelBox(ctx, 22, 10, 18, 19, pal.wallHi, pal.wallMid, pal.wallLo);
      px.bevelBox(ctx, 20, 8, 22, 4, pal.roofHi, pal.roofMid, pal.roofLo);
      // Họng lò rực cháy
      px.bevelBox(ctx, 21, 36, 20, 14, pal.trim, '#1c0a00', '#09090b');
      px.rect(ctx, 23, 39, 16, 9, era >= 4 ? '#0284c7' : '#ea580c');
      px.rect(ctx, 26, 42, 10, 5, pal.glowHi);
      // Đe rèn bên phải
      px.bevelBox(ctx, 46, 44, 12, 9, pal.metal, '#475569', '#1e293b');
      px.hline(ctx, 45, 44, 14, '#e2e8f0');
      if (isEven) {
        // Ống thổi khí / tháp phụ ở cấp chẵn
        px.bevelBox(ctx, 8, 32, 7, 19, pal.roofHi, pal.metal, pal.wallLo);
        px.hline(ctx, 8, 36, 7, pal.glow);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const era = getEra(lv);
      // Tia lửa bốc từ ống khói
      const rise = Math.round((t * 18) % 16);
      const sx = Math.round(x + Math.sin(t * 5) * 4);
      PX.rect(ctx, sx, Math.round(y - 68 - rise), 3, 3, era >= 4 ? '#38f9ff' : '#fbbf24');
      drawAetherCrownVfx(ctx, x, y, 86, t, lv);
    }
  });

  // 5) workbench — Bàn Chế Tạo Gỗ -> Bàn Đá -> Bàn Cơ Khí Thép -> Bàn Laser Titan -> Đài Aether
  register('workbench', {
    w: 62, h: 52, scale: 1.4, footY: 46, shadowRx: 30, shadowRy: 11,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 8, 40, 46, 6, pal, era, isEven);
      // Chân bàn & khung
      px.drawPillar(ctx, 11, 26, 6, 15, pal, era);
      px.drawPillar(ctx, 45, 26, 6, 15, pal, era);
      // Mặt bàn chế tạo rộng
      px.bevelBox(ctx, 8, 22, 46, 6, pal.wallHi, pal.wallMid, pal.wallLo);
      // Dụng cụ / bản vẽ / màn hình hologram trên mặt bàn
      if (era <= 2) {
        px.bevelBox(ctx, 13, 17, 14, 5, '#fef3c7', '#e5d5b5', '#a89f8c'); // Bản vẽ giấy
        px.bevelBox(ctx, 34, 15, 6, 7, '#cbd5e1', '#64748b', '#334155'); // Búa & ê-tô
      } else {
        // Giá treo dụng cụ / cánh tay robot
        px.bevelBox(ctx, 14, 10, 34, 12, pal.roofHi, pal.roofMid, pal.roofLo);
        px.rect(ctx, 18, 13, 26, 6, '#0f172a');
        px.hline(ctx, 20, 15, 18, pal.glow);
        px.hline(ctx, 20, 17, 12, pal.trim);
      }
      if (isEven) {
        // Đèn bàn / cần trục phụ ở cấp chẵn
        px.vline(ctx, 50, 11, 12, pal.trim);
        px.rect(ctx, 47, 10, 5, 3, pal.glow);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      if (lv >= 7) {
        const scanX = Math.round(x - 10 + ((t * 22) % 20));
        PX.vline(ctx, scanX, Math.round(y - 36), 8, lv >= 9 ? '#38f9ff' : '#38bdf8');
      }
      drawAetherCrownVfx(ctx, x, y, 64, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // 5. ENGINE CHÍNH: window.KNG.CampBuildingModels
  // ------------------------------------------------------------------------
  const Engine = {
    VERSION: VERSION,
    BUILDINGS: BUILDINGS,
    ERA_PALS: ERA_PALS,
    PX: PX,
    clampLevel: clampLevel,
    getEra: getEra,
    getTier: getTier,
    register: register,
    drawAetherCrownVfx: drawAetherCrownVfx,

    has: function (type) {
      return !!(type && BUILDINGS[type]);
    },

    list: function () {
      return Object.keys(BUILDINGS);
    },

    getBakedSprite: getBakedSprite,

    drawBuilding: function (ctx, st, t, campLevels, state) {
      if (!ctx || !st || !BUILDINGS[st.type]) return false;
      const def = BUILDINGS[st.type];
      const lv = clampLevel((st.campId && campLevels && campLevels[st.campId]) || st.lv || 1);
      const spr = getBakedSprite(st.type, lv);
      if (!spr) return false;

      const x = Math.round(st.x || 0);
      const y = Math.round(st.y || 0);
      const scale = def.scale || 1.4;
      const dw = Math.round((def.w || 64) * scale);
      const dh = Math.round((def.h || 64) * scale);
      const dx = Math.round(x - dw * 0.5);
      const dy = Math.round(y + 16 - (def.footY || def.h - 6) * scale);

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Bóng tiếp đất 2 tầng sắc nét (0% shadowBlur)
      ctx.fillStyle = 'rgba(10, 14, 22, 0.34)';
      ctx.beginPath();
      ctx.ellipse(x, y + 14, def.shadowRx || 30, def.shadowRy || 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vòng sáng nền cho Era 5 (Lv.9–10 Aether/Tek)
      if (lv >= 9) {
        ctx.strokeStyle = lv === 10 ? 'rgba(56, 249, 255, 0.55)' : 'rgba(99, 102, 241, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y + 14, (def.shadowRx || 30) + 4, (def.shadowRy || 11) + 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.drawImage(spr, dx, dy, dw, dh);

      if (typeof def.vfx === 'function') {
        def.vfx(ctx, x, y + 16, t || 0, lv, st, state);
      }

      // Nhãn tên công trình + cấp độ
      if (st.label) {
        const tag = st.campId && campLevels && campLevels[st.campId] ? st.label + ' [Lv.' + lv + ']' : st.label;
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(10, 14, 24, 0.78)';
        const tw = ctx.measureText ? ctx.measureText(tag).width + 10 : tag.length * 7 + 10;
        ctx.fillRect(Math.round(x - tw * 0.5), dy - 16, Math.round(tw), 14);
        ctx.fillStyle = lv >= 9 ? '#38f9ff' : lv >= 7 ? '#bae6fd' : '#f8fafc';
        ctx.fillText(tag, x, dy - 5);
      }

      ctx.restore();
      return true;
    },

    clearCache: function () {
      _spriteCache.clear();
    }
  };

  KNG.CampBuildingModels = Engine;
})(typeof window !== 'undefined' ? window : globalThis);