/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — HD Pixel Art 2.5D Creature Model Engine (v1.8.9 — Hình Thái Kép)
 * Đặt file tại: data/models/creature_model_engine.js (load TRƯỚC các file model_<id>.js và js/render.js)
 *
 * Kiến trúc v1.8.9 — Hình Thái Kép (Cute Juvenile vs. Sleek Adult) & 120-240FPS+:
 * 0. Hệ Hình Thái Kép (Dual-Form Morphology):
 *    - Thú Trưởng Thành (!isBaby & loài trung/lớn/săn mồi/rồng/mecha/boss): Tỷ lệ trường mình thanh thoát
 *      (left/right aspectX ~ 1.18–1.30, up/down thu gọn hông săn chắc aspectX ~ 0.86–0.92), đổ bóng thể tích 4 sắc độ oai vệ.
 *    - Thú Non (isBaby === true) & Thú Nhỏ Đáng Yêu (dodo, compy...): Dáng bầu bĩnh dễ thương, màu tươi dịu hơn ~12%,
 *      đốm sáng mắt long lanh kép (cute catchlight), bước chạy lon ton nhún nhảy & nghiêng đầu tò mò sống động.
 *    - Đồng bộ 100% aspectX/aspectY vào drawW/drawH, spineAnchor (khóa cứng Yên cưỡi), headAnchor, mouthAnchor,
 *      Z-Order 4 hướng và hình elip bóng đổ mặt đất. Giữ chuẩn Bottom-Center Foot Anchor & 0% ctx.shadowBlur.
 * 1. Bộ giải chuyển động sinh học (Procedural Organic Animation):
 *    - Nhịp thở lồng ngực đa hài bất đối xứng (hít chậm -> giữ nhẹ -> thở êm) + liếc đầu & chớp mắt tự nhiên theo seed khi đứng yên.
 *    - Sóng cột sống, đuôi & cổ 3-4 đốt lệch pha mượt (phase-shifted traveling wave).
 *    - Quỹ đạo bước chân bám đất vòng cung (Grounded Stance + Parabolic Swing Arc) có độ đầm theo trọng lượng (light/medium/heavy/colossal).
 *    - Đường cong tấn công 3 pha chuẩn sinh học: Lấy đà (Anticipation) -> Bùng lực (Strike) -> Giật hồi (Recoil) + phản lực hitFlash.
 * 2. Bộ hỗ trợ đổ bóng 2.5D Thể tích (Volumetric 2.5D Shading):
 *    - 3 sắc độ chuẩn thể tích: Base (thân chính) -> Mid-Shadow (bóng dưới bụng) -> Rim Highlight (viền sáng sống lưng).
 *    - Tách chiều sâu chân/cánh/sừng phía xa tối hơn 18-22% (mặc định 20%) kèm dịch lạnh nhẹ tạo khối 2.5D rõ nét.
 * 3. Kỷ luật 120-240FPS+ & Tương thích ngược 100% v1.8.9:
 *    - 0% shadowBlur: Toàn bộ sprite, bóng đổ 2.5D, yên cưỡi & hiệu ứng flash dùng Offscreen Canvas / Pre-baked Cache.
 *    - Giữ chuẩn Bottom-Center Foot Anchor, khóa cứng Yên cưỡi vào spineAnchor và Z-Order 4 hướng
 *      (khi quay down: đầu/cổ/sừng/cánh trước đè lên mũi yên; khi quay up: đuôi/cánh sau đè lên lưng người cưỡi).
 *    - Tương thích ngược 100% với mọi file model_*.js v1.8.9 cũ chưa nâng cấp và mọi điểm gọi trong js/render.js.
 */
(function () {
  'use strict';

  window.KNG = window.KNG || {};
  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const ENGINE_VERSION = '1.8.9';

  // Danh sách loài nhỏ đáng yêu giữ Hình Thái Cute ngay cả khi trưởng thành (không kéo dài thân săn mồi)
  const CUTE_SMALL_SPECIES = new Set([
    'dodo', 'compy', 'giant_frog', 'giant_beaver', 'coelacanth',
    'pachy', 'lava_beetle', 'otter', 'jerboa', 'glowtail', 'shinehorn', 'bulbdog'
  ]);

  // Nhóm thú săn mồi / rồng / bay / mecha tốc độ cao -> trường mình cực thanh thoát (aspectX 1.26 - 1.30)
  const SLEEK_AGILE_KEYWORDS = [
    'raptor', 'dilo', 'deinonychus', 'wyvern', 'dragon', 'ptera', 'spino',
    'rex', 'giga', 'carno', 'allo', 'saber', 'wolf', 'panther', 'lion',
    'shark', 'megalodon', 'mosa', 'leviathan', 'phoenix', 'griffin', 'chrono', 'aether'
  ];

  /**
   * Bộ giải Hình Thái Kép v1.8.9 (Cute Juvenile vs. Sleek Adult)
   * Trả về tỷ lệ aspectX/aspectY theo đúng hướng nhìn 4 chiều + cờ đổ bóng/biểu cảm.
   */
  function resolveMorphProfile(spec, entity, dir) {
    const isBaby = !!(entity && entity.isBaby);
    const isBoss = !!(entity && entity.isBoss) || !!(spec && spec.isBoss);
    const isMecha = !!(spec && spec.mecha) || !!(entity && entity.mecha);
    const sid = String((spec && spec.id) || (entity && entity.creatureId) || '').toLowerCase();
    const tier = (spec && spec.sizeTier) || 2;
    const isCuteSmall = !isBoss && !isMecha && CUTE_SMALL_SPECIES.has(sid);
    const isCuteForm = isBaby || isCuteSmall;
    const isSleekAdult = !isCuteForm;
    const isSide = (dir === 'left' || dir === 'right');

    let aspectX = 1.0;
    let aspectY = 1.0;

    if (isCuteForm) {
      // Thú Non & Thú Nhỏ Đáng Yêu: dáng gọn xinh bầu bĩnh, đầu tròn dễ thương
      if (isSide) {
        aspectX = isBaby ? 0.96 : 0.98;
        aspectY = isBaby ? 1.04 : 1.02;
      } else {
        aspectX = isBaby ? 1.04 : 1.02;
        aspectY = isBaby ? 1.02 : 1.00;
      }
    } else {
      // Thú Trưởng Thành: kiểm tra độ thanh thoát (săn mồi / rồng / mecha / boss vs giáp nặng)
      let isAgilePredator = false;
      for (let i = 0; i < SLEEK_AGILE_KEYWORDS.length; i++) {
        if (sid.indexOf(SLEEK_AGILE_KEYWORDS[i]) >= 0) {
          isAgilePredator = true;
          break;
        }
      }
      const isHeavyTank = !isAgilePredator && (
        sid.indexOf('ankylo') >= 0 || sid.indexOf('stego') >= 0 || sid.indexOf('trike') >= 0 ||
        sid.indexOf('mammoth') >= 0 || sid.indexOf('turtle') >= 0 || sid.indexOf('crab') >= 0 ||
        sid.indexOf('golem') >= 0 || sid.indexOf('rhino') >= 0
      );

      if (isSide) {
        // left/right: kéo dài trục thân-cổ-đuôi cân đối trong biên 0.96 - 1.10
        if (isBoss) {
          aspectX = 1.09;
          aspectY = 0.97;
        } else if (isAgilePredator || isMecha) {
          aspectX = tier >= 3 ? 1.10 : 1.08;
          aspectY = 0.96;
        } else if (isHeavyTank) {
          aspectX = 1.04;
          aspectY = 0.98;
        } else {
          aspectX = tier >= 3 ? 1.07 : 1.05;
          aspectY = 0.97;
        }
      } else {
        // up/down: thu gọn hông săn chắc trong biên 0.96 - 1.10, chiều dọc 0.96 - 1.04
        if (isAgilePredator) {
          aspectX = 0.96;
          aspectY = 1.04;
        } else if (isBoss || isHeavyTank) {
          aspectX = 0.99;
          aspectY = 1.03;
        } else {
          aspectX = 0.97;
          aspectY = 1.03;
        }
      }
    }

    // Giới hạn cứng aspectX trong 0.96–1.10, aspectY trong 0.96–1.04
    aspectX = Math.max(0.96, Math.min(1.10, aspectX));
    aspectY = Math.max(0.96, Math.min(1.04, aspectY));

    return {
      isBaby,
      isCuteSmall,
      isCuteForm,
      isSleekAdult,
      aspectX,
      aspectY,
      formKey: isBaby ? 'juv' : (isCuteSmall ? 'cute' : 'slk')
    };
  }
  const MAX_CACHED_SHEETS = 128; // LRU cache lớn chống re-bake getImageData khi đông thú
  const MAX_CACHED_SHADOWS = 96;
  const SHEET_CACHE = new Map();
  const SHADOW_CACHE = new Map();
  const SADDLE_CACHE = new Map();
  const DIRS = ['down', 'up', 'left', 'right'];
  const TWO_PI = Math.PI * 2;

  // Scratch canvas tái sử dụng duy nhất cho Hit-Flash / Corpse Darken (0 cấp phát mỗi frame)
  const FLASH_CANVAS = document.createElement('canvas');
  FLASH_CANVAS.width = 64;
  FLASH_CANVAS.height = 64;
  const FLASH_CTX = FLASH_CANVAS.getContext('2d');
  if (FLASH_CTX) FLASH_CTX.imageSmoothingEnabled = false;

  // ========= 1. TIỆN ÍCH TOÁN HỌC & MÀU SẮC =========
  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    const k = clamp(t, 0, 1);
    return k * k * (3 - 2 * k);
  }

  function hexToRgb(hex) {
    const clean = (hex || '#8f9ea8').replace('#', '');
    const full = clean.length === 3
      ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
      : clean;
    const v = parseInt(full, 16);
    const safe = Number.isNaN(v) ? 0x8f9ea8 : v;
    return [(safe >> 16) & 255, (safe >> 8) & 255, safe & 255];
  }

  function rgbToHex(r, g, b) {
    const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }

  function shadeHex(hex, factor) {
    const [r, g, b] = hexToRgb(hex);
    return rgbToHex(r * factor, g * factor, b * factor);
  }

  function mixHex(hexA, hexB, ratio) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const k = clamp(ratio, 0, 1);
    return rgbToHex(
      a[0] + (b[0] - a[0]) * k,
      a[1] + (b[1] - a[1]) * k,
      a[2] + (b[2] - a[2]) * k
    );
  }

  // ========= 2. BỘ HỖ TRỢ ĐỔ BÓNG 2.5D THỂ TÍCH (VOLUMETRIC SHADING) =========
  /**
   * Tách chiều sâu chân/cánh/sừng phía xa: tối hơn 18-22% (mặc định 20%) + dịch lạnh nhẹ tạo tách lớp 2.5D
   * @param {string} hex Màu gốc
   * @param {number} darkenPct Tỷ lệ giảm sáng trong khoảng 0.18..0.22 (mặc định 0.20)
   */
  function farLimbColor(hex, darkenPct) {
    const pct = (typeof darkenPct === 'number') ? clamp(darkenPct, 0.18, 0.22) : 0.20;
    const [r, g, b] = hexToRgb(hex);
    const k = 1 - pct;
    // Dịch sắc lạnh cực nhẹ (giảm đỏ thêm ~2%, giữ xanh dương nhỉnh ~2%) giúp chi xa lùi sâu tự nhiên
    return rgbToHex(r * (k - 0.015), g * k, b * Math.min(1, k + 0.018));
  }

  /**
   * Sinh bộ 3 sắc độ thể tích từ 1 màu gốc:
   * Base -> Mid-Shadow (dưới bụng, trầm & hơi lạnh) -> Rim Highlight (viền lưng, sáng & hơi ấm)
   * Kèm bộ màu tách lớp chi xa tối hơn 20% (farBase, farMidShadow, farRim).
   */
  function volumetricTones(baseHex, darkenPct) {
    const base = baseHex || '#8f9ea8';
    const midShadow = mixHex(shadeHex(base, 0.74), '#172033', 0.14);
    const deepShadow = mixHex(shadeHex(base, 0.54), '#0c101c', 0.20);
    const rimHighlight = mixHex(shadeHex(base, 1.24), '#fff5d6', 0.22);
    const farBase = farLimbColor(base, darkenPct);
    const farMidShadow = farLimbColor(midShadow, darkenPct);
    const farRim = farLimbColor(rimHighlight, darkenPct);
    return {
      base,
      midShadow,
      deepShadow,
      rimHighlight,
      farBase,
      farMidShadow,
      farRim
    };
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /**
   * Vẽ khối chữ nhật Pixel Art có đổ bóng thể tích 3 sắc độ (Rim Highlight trên lưng -> Base -> Mid-Shadow dưới bụng)
   * Hỗ trợ opts.far = true để tự động tối đi 20% cho chân/cánh phía xa.
   */
  function drawVolumetricRect(ctx, x, y, w, h, palOrHex, opts) {
    const o = opts || {};
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    if (rw <= 0 || rh <= 0) return;

    const isObj = palOrHex && typeof palOrHex === 'object';
    const isFar = !!o.far;
    let cBase, cShadow, cRim;

    if (isObj) {
      cBase = isFar ? (palOrHex.farBase || farLimbColor(palOrHex.base)) : palOrHex.base;
      cShadow = isFar ? (palOrHex.farMidShadow || farLimbColor(palOrHex.midShadow || palOrHex.dark)) : (palOrHex.midShadow || palOrHex.dark);
      cRim = isFar ? (palOrHex.farRim || farLimbColor(palOrHex.rimHighlight || palOrHex.light)) : (palOrHex.rimHighlight || palOrHex.light);
    } else {
      const t = volumetricTones(palOrHex, o.farDarken);
      cBase = isFar ? t.farBase : t.base;
      cShadow = isFar ? t.farMidShadow : t.midShadow;
      cRim = isFar ? t.farRim : t.rimHighlight;
    }

    // Lớp nền Base
    ctx.fillStyle = cBase;
    ctx.fillRect(rx, ry, rw, rh);

    // Viền sáng lưng Rim Highlight (1-2px cạnh trên, thu hẹp 1px hai đầu cho khối tròn tự nhiên)
    const rimH = o.noRim ? 0 : (o.rimThickness || (rh >= 6 ? 2 : rh >= 3 ? 1 : 0));
    if (rimH > 0) {
      const inset = rw >= 5 ? 1 : 0;
      ctx.fillStyle = cRim;
      ctx.fillRect(rx + inset, ry, Math.max(1, rw - inset * 2), rimH);
    }

    // Lớp bóng bụng Mid-Shadow (25-35% cạnh dưới)
    const shH = o.noShadow ? 0 : (o.shadowThickness || (rh >= 5 ? Math.max(1, Math.round(rh * 0.30)) : rh >= 3 ? 1 : 0));
    if (shH > 0) {
      ctx.fillStyle = cShadow;
      ctx.fillRect(rx, ry + rh - shH, rw, shH);
    }

    // Tuỳ chọn khe tối sâu cực dưới (belly crevice)
    if (o.deepUnder && rh >= 7) {
      ctx.fillStyle = isObj ? (palOrHex.deep || shadeHex(cShadow, 0.72)) : shadeHex(cShadow, 0.72);
      ctx.fillRect(rx + 1, ry + rh - 1, Math.max(1, rw - 2), 1);
    }
  }

  /**
   * Vẽ khối bầu dục Pixel Art sắc nét (scanline pixel-stepped, 0 anti-alias mờ) với 3 sắc độ thể tích.
   */
  function drawVolumetricEllipse(ctx, cx, cy, rx, ry, palOrHex, opts) {
    const o = opts || {};
    const irx = Math.max(1, Math.round(rx));
    const iry = Math.max(1, Math.round(ry));
    const icx = Math.round(cx);
    const icy = Math.round(cy);

    const isObj = palOrHex && typeof palOrHex === 'object';
    const isFar = !!o.far;
    let cBase, cShadow, cRim;

    if (isObj) {
      cBase = isFar ? (palOrHex.farBase || farLimbColor(palOrHex.base)) : palOrHex.base;
      cShadow = isFar ? (palOrHex.farMidShadow || farLimbColor(palOrHex.midShadow || palOrHex.dark)) : (palOrHex.midShadow || palOrHex.dark);
      cRim = isFar ? (palOrHex.farRim || farLimbColor(palOrHex.rimHighlight || palOrHex.light)) : (palOrHex.rimHighlight || palOrHex.light);
    } else {
      const t = volumetricTones(palOrHex, o.farDarken);
      cBase = isFar ? t.farBase : t.base;
      cShadow = isFar ? t.farMidShadow : t.midShadow;
      cRim = isFar ? t.farRim : t.rimHighlight;
    }

    for (let dy = -iry; dy <= iry; dy++) {
      const ny = dy / (iry + 0.35);
      const span = Math.round(irx * Math.sqrt(Math.max(0, 1 - ny * ny)));
      if (span <= 0) continue;
      if (!o.noRim && ny < -0.52) {
        ctx.fillStyle = cRim;
      } else if (!o.noShadow && ny > 0.36) {
        ctx.fillStyle = cShadow;
      } else {
        ctx.fillStyle = cBase;
      }
      ctx.fillRect(icx - span, icy + dy, span * 2, 1);
    }
  }

  /**
   * Hậu xử lý tự động tăng khối 3 sắc độ cho các model có gắn cờ `volumetricAutoShade: true`
   * (Không can thiệp vào pixel art thủ công của model v1.8.9 cũ để giữ nguyên 100% thẩm mỹ gốc).
   */
  function applyVolumetricPostPass(canvas, palette) {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const [rr, rg, rb] = hexToRgb(palette.rimHighlight);
    const [sr, sg, sb] = hexToRgb(palette.midShadow);
    const [dr, dg, db] = hexToRgb(palette.deepShadow || palette.deep || palette.midShadow);
    const isSleek = !!(palette && palette.isSleekAdult);
    const isCute = !!(palette && palette.isCuteForm);
    const rimStrength = isSleek ? 0.42 : (isCute ? 0.26 : 0.32);
    const shdStrength = isSleek ? 0.44 : (isCute ? 0.24 : 0.34);

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] < 200) continue;
        // Bảo toàn mắt / nanh trắng
        if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) continue;

        const aboveEmpty = d[((y - 1) * w + x) * 4 + 3] < 25;
        const belowEmpty = d[((y + 1) * w + x) * 4 + 3] < 25;
        const below2Empty = (y + 2 < h) ? (d[((y + 2) * w + x) * 4 + 3] < 25) : true;
        if (aboveEmpty && !belowEmpty) {
          d[i] = Math.round(lerp(d[i], rr, rimStrength));
          d[i + 1] = Math.round(lerp(d[i + 1], rg, rimStrength));
          d[i + 2] = Math.round(lerp(d[i + 2], rb, rimStrength));
        } else if (belowEmpty && !aboveEmpty) {
          // Lớp 4 (Deep Shadow) sắc nét cho Thú Trưởng Thành oai vệ
          const tr = isSleek ? dr : sr;
          const tg = isSleek ? dg : sg;
          const tb = isSleek ? db : sb;
          d[i] = Math.round(lerp(d[i], tr, shdStrength));
          d[i + 1] = Math.round(lerp(d[i + 1], tg, shdStrength));
          d[i + 2] = Math.round(lerp(d[i + 2], tb, shdStrength));
        } else if (isSleek && below2Empty && !aboveEmpty) {
          // Lớp 3 (Mid-Shadow) chuyển khối bụng sâu cho Thú Trưởng Thành
          d[i] = Math.round(lerp(d[i], sr, 0.26));
          d[i + 1] = Math.round(lerp(d[i + 1], sg, 0.26));
          d[i + 2] = Math.round(lerp(d[i + 2], sb, 0.26));
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const Shading = {
    hexToRgb,
    rgbToHex,
    shadeHex,
    mixHex,
    farLimbColor,
    volumetricTones,
    pxVolumetric: drawVolumetricRect,
    drawVolumetricRect,
    drawVolumetricEllipse
  };

  /**
   * Tạo bảng màu động theo biến thể (Tự nhiên / Đột biến / Nguyên tố Hỏa-Băng-Lôi-Độc / Tinh Anh / Giới tính)
   * Tương thích 100% khóa v1.8.9 + bổ sung bộ 3 sắc độ 2.5D Thể tích & chi xa tối hơn 20%.
   */
  function resolvePalette(spec, entity) {
    let base = (entity && entity.mutationColor) || (spec && spec.color) || '#8f9ea8';
    let accent = (entity && entity.mutationAccent) || (spec && spec.accent) || '#ffe169';
    const elemId = (entity && entity.element) || null;
    const isElite = !!(entity && entity.isElite);
    const gender = (entity && entity.gender) || 'none';

    let dark = shadeHex(base, 0.72);
    let deep = shadeHex(base, 0.52);
    let light = shadeHex(base, 1.20);
    let belly = mixHex(base, '#f5eedc', 0.58);

    // Bảng màu vằn cơ thể đặc trưng cho 4 hệ Nguyên tố (0% vòng aura tròn)
    if (elemId === 'fire') {
      base = mixHex(base, '#8a2218', 0.50);
      dark = '#4d1410';
      deep = '#2b0d0c';
      light = mixHex(base, '#ff6026', 0.48);
      accent = '#ff7b26';
      belly = '#ffbe55';
    } else if (elemId === 'ice') {
      base = mixHex(base, '#4c8fb8', 0.55);
      dark = '#2b597d';
      deep = '#1b3b59';
      light = '#a6eeff';
      accent = '#47e4ff';
      belly = '#e8fcff';
    } else if (elemId === 'lightning') {
      base = mixHex(base, '#334066', 0.55);
      dark = '#202845';
      deep = '#14192e';
      light = '#6f85c4';
      accent = '#ffe545';
      belly = '#d9e3ff';
    } else if (elemId === 'poison') {
      base = mixHex(base, '#395232', 0.52);
      dark = '#263822';
      deep = '#1d142b';
      light = '#6da84c';
      accent = '#6eff42';
      belly = '#c4f59a';
    }

    if (gender === 'male') {
      accent = shadeHex(accent, 1.08);
    } else if (gender === 'female') {
      base = shadeHex(base, 0.96);
    }

    // Hình Thái Kép v1.8.9: Thú Non / Thú Nhỏ tươi dịu hơn ~12% vs Thú Trưởng Thành tương phản 4 sắc độ oai vệ
    const morph = resolveMorphProfile(spec, entity, 'right');
    const isCuteForm = morph.isCuteForm;
    const isSleekAdult = morph.isSleekAdult;

    if (isCuteForm) {
      base = mixHex(shadeHex(base, 1.09), '#fff6e8', 0.12);
      dark = mixHex(shadeHex(dark, 1.08), '#f5eadb', 0.10);
      deep = mixHex(shadeHex(deep, 1.08), '#e8dccb', 0.08);
      light = mixHex(shadeHex(light, 1.06), '#ffffff', 0.14);
      belly = mixHex(belly, '#fffdf5', 0.16);
      accent = mixHex(shadeHex(accent, 1.06), '#fff6dc', 0.10);
    } else if (isSleekAdult) {
      dark = shadeHex(dark, 0.92);
      deep = shadeHex(deep, 0.84);
      light = shadeHex(light, 1.07);
    }

    // Mắt phát sáng rực cho Tinh Anh (hoặc lõi xanh cho Mecha)
    const eyeCol = isElite
      ? (elemId === 'ice' ? '#7ef7ff' : elemId === 'poison' ? '#8aff42' : '#ff3b30')
      : (spec && spec.mecha ? '#00f7ff' : '#12141c');

    // Bộ 4 sắc độ thể tích 2.5D (Deep Shadow -> Mid-Shadow -> Base -> Rim Highlight) + chi xa tối hơn 20%
    const deepShadow = mixHex(deep, '#090d18', isSleekAdult ? 0.34 : 0.16);
    const midShadow = mixHex(dark, '#141b2b', isSleekAdult ? 0.24 : 0.12);
    const rimHighlight = mixHex(light, '#fff7dc', elemId === 'ice' ? 0.16 : (isSleekAdult ? 0.30 : 0.20));
    const farBase = farLimbColor(base, isSleekAdult ? 0.22 : 0.18);
    const farDark = farLimbColor(dark, isSleekAdult ? 0.22 : 0.18);
    const farMidShadow = farLimbColor(midShadow, 0.20);
    const farRim = farLimbColor(rimHighlight, 0.20);
    const farAccent = farLimbColor(accent, 0.20);
    const farBelly = farLimbColor(belly, 0.20);

    return {
      key: `${base}_${accent}_${elemId || 'nat'}_${isElite ? 'el' : 'nm'}_${gender}_${morph.formKey}`,
      base,
      dark,
      deep,
      deepShadow,
      light,
      belly,
      accent,
      accentDark: shadeHex(accent, 0.74),
      accentLight: shadeHex(accent, 1.24),
      outline: '#0b0d12',
      eye: eyeCol,
      eyeWhite: isElite ? '#fff2a6' : '#f8fafc',
      // v1.8.9 Volumetric 4-Tone 2.5D & Dual-Form Morphology
      midShadow,
      rimHighlight,
      farBase,
      farDark,
      farMidShadow,
      farRim,
      farAccent,
      farBelly,
      elemId,
      isElite,
      gender,
      isCuteForm,
      isSleekAdult,
      formKey: morph.formKey
    };
  }

  // ========= 3. BỘ GIẢI CHUYỂN ĐỘNG SINH HỌC (PROCEDURAL ORGANIC ANIMATION) =========
  const WEIGHT_PROFILES = {
    light: {
      tier: 'light',
      mass: 0.65,
      breathFreq: 3.9,
      breathAmp: 0.026,
      strideFreq: 9.6,
      stanceRatio: 0.50,
      arcLift: 4.2,
      bodyBob: 2.8,
      impactSquash: 0.025,
      hipRoll: 0.032,
      spineWaveAmp: 1.5,
      tailWaveAmp: 2.8
    },
    medium: {
      tier: 'medium',
      mass: 1.0,
      breathFreq: 3.0,
      breathAmp: 0.034,
      strideFreq: 7.6,
      stanceRatio: 0.55,
      arcLift: 3.5,
      bodyBob: 2.3,
      impactSquash: 0.042,
      hipRoll: 0.042,
      spineWaveAmp: 1.8,
      tailWaveAmp: 3.2
    },
    heavy: {
      tier: 'heavy',
      mass: 1.55,
      breathFreq: 2.25,
      breathAmp: 0.042,
      strideFreq: 5.6,
      stanceRatio: 0.60,
      arcLift: 2.6,
      bodyBob: 1.9,
      impactSquash: 0.062,
      hipRoll: 0.052,
      spineWaveAmp: 1.4,
      tailWaveAmp: 2.6
    },
    colossal: {
      tier: 'colossal',
      mass: 2.2,
      breathFreq: 1.75,
      breathAmp: 0.048,
      strideFreq: 4.5,
      stanceRatio: 0.64,
      arcLift: 2.1,
      bodyBob: 1.6,
      impactSquash: 0.078,
      hipRoll: 0.058,
      spineWaveAmp: 1.1,
      tailWaveAmp: 2.2
    }
  };

  function getWeightProfile(spec, model, entity) {
    if (model && model.weightClass && WEIGHT_PROFILES[model.weightClass]) {
      return WEIGHT_PROFILES[model.weightClass];
    }
    if (entity && entity.isBaby) return WEIGHT_PROFILES.light;
    if (entity && entity.isBoss) return WEIGHT_PROFILES.colossal;
    const tier = (spec && spec.sizeTier) || 2;
    const dh = (model && model.displayH) || 56;
    if (tier >= 4 || dh >= 96) return WEIGHT_PROFILES.colossal;
    if (tier >= 3 || dh >= 74 || (entity && entity.isElite)) return WEIGHT_PROFILES.heavy;
    if (tier <= 1 || dh <= 48) return WEIGHT_PROFILES.light;
    return WEIGHT_PROFILES.medium;
  }

  /**
   * 3.1 Nhịp thở lồng ngực sinh học (bất đối xứng: hít phồng nhẹ -> giữ đỉnh ngắn -> thở ra êm)
   */
  function solveBreath(t, seed, weightProfile, isKO) {
    const wp = weightProfile || WEIGHT_PROFILES.medium;
    const freq = isKO ? wp.breathFreq * 0.62 : wp.breathFreq;
    const amp = isKO ? wp.breathAmp * 1.38 : wp.breathAmp;
    const ph = t * freq + seed * 2.13;
    // Dạng sóng hữu cơ không đều như sin thuần: kết hợp bậc 1 + bậc 2
    const raw = Math.sin(ph) * 0.78 + Math.sin(ph * 2 - 0.6) * 0.22;
    const chestExpandY = raw * amp;
    const chestExpandX = -raw * amp * (isKO ? 0.55 : 0.42);
    const ribShiftY = -Math.max(0, raw) * 1.15;
    return {
      wave: raw,
      scaleX: 1 + chestExpandX,
      scaleY: 1 + chestExpandY,
      chestExpandX,
      chestExpandY,
      ribShiftY
    };
  }

  /**
   * 3.2 Chớp mắt tự nhiên theo seed (không chớp đồng loạt, có chu kỳ chớp kép hiếm gặp)
   */
  function solveBlink(t, seed, isKO, isCorpse) {
    if (isCorpse || isKO) return { isBlinking: true, amount: 1 };
    const period = 3.2 + (Math.abs(Math.sin(seed * 17.31)) * 2.1); // 3.2s .. 5.3s
    const local = ((t + Math.abs(seed) * 4.7) % period);
    const blinkDur = 0.14;
    let amount = 0;
    if (local > period - blinkDur) {
      const u = (local - (period - blinkDur)) / blinkDur;
      amount = Math.sin(u * Math.PI);
    } else if (Math.sin(seed * 9.1) > 0.55 && local > period - blinkDur * 2.7 && local < period - blinkDur * 1.7) {
      // Chớp kép tự nhiên ở một số cá thể
      const u2 = (local - (period - blinkDur * 2.7)) / blinkDur;
      amount = Math.sin(u2 * Math.PI);
    }
    return { isBlinking: amount > 0.45, amount };
  }

  /**
   * 3.3 Liếc đầu tự nhiên khi đứng yên (nhìn trái/phải/ngẩng nhẹ theo chu kỳ chậm có dừng nghỉ)
   */
  function solveHeadGlance(t, seed, isIdle, isAlert) {
    if (!isIdle) {
      return { yaw: 0, pitch: 0, tilt: 0, lookDir: 0 };
    }
    const cycle = t * 0.55 + seed * 3.17;
    const baseWave = Math.sin(cycle);
    // Tạo khoảng dừng tự nhiên khi đang nhìn thẳng (deadzone mượt)
    const dead = Math.abs(baseWave) < 0.42 ? 0 : Math.sign(baseWave) * smoothstep((Math.abs(baseWave) - 0.42) / 0.58);
    const micro = Math.sin(t * 1.9 + seed * 5.3) * 0.18;
    const alertMul = isAlert ? 1.45 : 1.0;
    const yaw = clamp((dead + micro * 0.35) * alertMul, -1, 1);
    const pitch = Math.sin(t * 0.85 + seed * 1.9) * 0.55;
    const tilt = yaw * 0.045;
    return {
      yaw,
      pitch,
      tilt,
      lookDir: yaw > 0.35 ? 1 : (yaw < -0.35 ? -1 : 0)
    };
  }

  /**
   * 3.4 Sóng cột sống, đuôi & cổ 3-4 đốt lệch pha mượt (Traveling Wave Chain Solver)
   * @param {number} t Thời gian (giây)
   * @param {number} seed Seed cá thể
   * @param {number} segments Số đốt (3 hoặc 4, mặc định 4)
   * @param {object} opts { freq, ampX, ampY, phaseLag, angleAmp, whipBoost }
   */
  function solveChainWave(t, seed, segments, opts) {
    const count = clamp(segments || 4, 2, 6);
    const o = opts || {};
    const freq = o.freq !== undefined ? o.freq : 3.6;
    const ampX = o.ampX !== undefined ? o.ampX : 1.4;
    const ampY = o.ampY !== undefined ? o.ampY : 2.0;
    const phaseLag = o.phaseLag !== undefined ? o.phaseLag : 0.72;
    const angleAmp = o.angleAmp !== undefined ? o.angleAmp : 0.14;
    const whipBoost = o.whipBoost || 0;

    const nodes = new Array(count);
    for (let i = 0; i < count; i++) {
      const k = count > 1 ? i / (count - 1) : 1; // 0 ở gốc -> 1 ở ngọn
      const gain = 0.35 + 0.65 * (k * k * 0.45 + k * 0.55); // Biên độ tăng mượt về đầu mút
      const ph = t * freq + seed * 2.3 - i * phaseLag;
      const s = Math.sin(ph);
      const c = Math.cos(ph);
      const whip = whipBoost * Math.sin(ph * 1.8) * (0.5 + k);
      nodes[i] = {
        index: i,
        ratio: k,
        dx: (c * ampX + whip * 1.8) * gain,
        dy: (s * ampY + whip * 0.9) * gain,
        angle: (s * angleAmp + whip * 0.22) * gain,
        phase: ph
      };
    }
    return nodes;
  }

  /**
   * 3.5 Quỹ đạo bước chân bám đất vòng cung có độ đầm theo trọng lượng
   * - Pha bám đất (Stance: 0 .. stanceRatio): y = 0 tuyệt đối, trượt đều ngược chiều bước (0 trượt chân).
   * - Pha nhấc chân (Swing: stanceRatio .. 1): cung parabol mượt với điểm tiếp đất hơi đầm.
   */
  function solveFootArc(phase01, weightProfile, strideLen, liftHeight) {
    const wp = weightProfile || WEIGHT_PROFILES.medium;
    const p = ((phase01 % 1) + 1) % 1;
    const sr = wp.stanceRatio;
    const stride = strideLen !== undefined ? strideLen : 6;
    const lift = liftHeight !== undefined ? liftHeight : wp.arcLift;

    if (p < sr) {
      // Pha bám đất (grounded stance)
      const u = p / sr;
      const impact = u < 0.18 ? Math.sin((u / 0.18) * Math.PI) : 0;
      return {
        x: lerp(stride * 0.5, -stride * 0.5, u),
        y: 0,
        grounded: true,
        impact: impact * wp.impactSquash,
        phase: p
      };
    }
    // Pha nhấc chân vòng cung (parabolic swing arc)
    const u = (p - sr) / (1 - sr);
    const easedU = smoothstep(u);
    // Đỉnh vòng cung hơi lệch về trước (0.45) tạo cảm giác bước chắc khỏe
    const arcShape = Math.sin(Math.pow(u, 0.88) * Math.PI);
    return {
      x: lerp(-stride * 0.5, stride * 0.5, easedU),
      y: -arcShape * lift,
      grounded: false,
      impact: 0,
      phase: p
    };
  }

  /**
   * Giải bộ chân 2 chân / 4 chân / 6 chân hoặc cặp cánh bay lệch pha chuẩn sinh học
   */
  function solveGaitLimbs(t, seed, limbCount, weightProfile, isMoving, isFly) {
    const wp = weightProfile || WEIGHT_PROFILES.medium;
    const count = limbCount || 4;
    const cycle = isMoving ? ((t * (wp.strideFreq / TWO_PI) + seed * 0.37) % 1) : 0;

    if (isFly) {
      // Cánh đập sinh học: đập xuống nhanh mạnh (0..0.42), thu lên mượt (0.42..1.0)
      const wPh = ((t * 1.42 + seed * 0.53) % 1 + 1) % 1;
      const stroke = wPh < 0.42
        ? Math.cos((wPh / 0.42) * Math.PI) // +1 -> -1 nhanh
        : -Math.cos(((wPh - 0.42) / 0.58) * Math.PI); // -1 -> +1 chậm
      return {
        cycle: wPh,
        wingStroke: stroke,
        wingLiftY: -stroke * 4.5,
        limbs: [
          { x: 0, y: -stroke * 5.0, grounded: false, impact: 0, far: true },
          { x: 0, y: -stroke * 5.0, grounded: false, impact: 0, far: false }
        ]
      };
    }

    if (!isMoving) {
      const rest = new Array(count);
      for (let i = 0; i < count; i++) {
        rest[i] = { x: 0, y: 0, grounded: true, impact: 0, far: (i % 2 === 0) };
      }
      return { cycle: 0, wingStroke: 0, wingLiftY: 0, limbs: rest };
    }

    const offsets = count === 2
      ? [0.0, 0.5]
      : count === 6
        ? [0.0, 0.5, 0.33, 0.83, 0.66, 0.16]
        : [0.0, 0.5, 0.25, 0.75]; // 4 chân: nước kiệu chéo tự nhiên (FL, BR, FR, BL)

    const limbs = new Array(offsets.length);
    for (let i = 0; i < offsets.length; i++) {
      const f = solveFootArc(cycle + offsets[i], wp);
      f.far = (i % 2 === 0);
      limbs[i] = f;
    }
    return { cycle, wingStroke: 0, wingLiftY: 0, limbs };
  }

  /**
   * Tổng hợp toàn bộ trạng thái sinh học cho 1 frame render (gọn nhẹ, 0 DOM/Canvas allocation)
   */
  function solveOrganicPose(entity, spec, model, state) {
    const t = state.t || 0;
    const seed = state.seed || 0;
    const wp = getWeightProfile(spec, model, entity);
    const isIdle = !state.isMoving && !state.isAttacking && !state.isKO && !state.isCorpse && !state.isRoaring;

    const breath = state.isCorpse
      ? { wave: 0, scaleX: 1, scaleY: 1, chestExpandX: 0, chestExpandY: 0, ribShiftY: 0 }
      : solveBreath(t, seed, wp, state.isKO);
    const blink = solveBlink(t, seed, state.isKO, state.isCorpse);
    const glance = solveHeadGlance(t, seed, isIdle, state.isAlert);

    // Sóng cột sống 3 đốt + sóng đuôi 4 đốt + sóng cổ 3 đốt
    const waveFreq = state.isFly ? 6.8 : state.inWater ? 5.8 : state.isMoving ? wp.strideFreq * 0.88 : wp.breathFreq * 0.82;
    const waveMul = state.isCorpse ? 0 : state.isKO ? 0.22 : state.isMoving ? 1.15 : 0.45;
    const whipBoost = (state.isAttacking && entity && entity.attackStyle === 'tail_whip') ? 1.4 : 0;

    const spineSegments = solveChainWave(t, seed, 3, {
      freq: waveFreq,
      ampX: wp.spineWaveAmp * 0.45 * waveMul,
      ampY: wp.spineWaveAmp * 0.75 * waveMul,
      phaseLag: 0.68,
      angleAmp: 0.045 * waveMul
    });
    const tailSegments = solveChainWave(t, seed + 1.1, 4, {
      freq: waveFreq * 1.05,
      ampX: wp.tailWaveAmp * 0.55 * waveMul,
      ampY: wp.tailWaveAmp * waveMul,
      phaseLag: 0.78,
      angleAmp: 0.16 * waveMul,
      whipBoost
    });
    const neckSegments = solveChainWave(t, seed + 2.4, 3, {
      freq: waveFreq * 0.92,
      ampX: (wp.spineWaveAmp * 0.42 * waveMul) + glance.yaw * 1.1,
      ampY: (wp.spineWaveAmp * 0.58 * waveMul) + glance.pitch * 0.7,
      phaseLag: 0.62,
      angleAmp: 0.065 * waveMul
    });

    const limbCount = (model && model.limbCount) || (spec && spec.habitat === 'air' ? 2 : 4);
    const gait = solveGaitLimbs(t, seed, limbCount, wp, state.isMoving && !state.isKO && !state.isCorpse, state.isFly);

    // Độ đầm bước chân trên thân (impact squash khi chân vừa chạm đất + nhún vòng cung)
    let stepBounceY = 0;
    let stepSquashX = 1;
    let stepSquashY = 1;
    let stepRoll = 0;
    const isCuteMove = !!(state.isCuteForm);
    if (state.isMoving && !state.isFly && !state.inWater && !state.isKO && !state.isCorpse) {
      const ph2 = gait.cycle * TWO_PI * 2; // 2 bước trên 1 chu kỳ đầy đủ
      // Đỉnh nhún khi bước, nén nhẹ khi tiếp đất theo trọng lượng (Thú Non/Nhỏ chạy lon ton nhún nhảy rõ nét hơn)
      const cuteBounceMul = isCuteMove ? 1.42 : 1.0;
      const liftWave = Math.abs(Math.sin(gait.cycle * Math.PI * 2));
      const impact = Math.max(0, Math.cos(ph2)); // Cực đại ở thời điểm chân tiếp đất
      const impactPow = impact * impact * impact;
      stepBounceY = -liftWave * wp.bodyBob * cuteBounceMul + impactPow * (wp.mass * 0.85);
      stepSquashX = 1 + impactPow * wp.impactSquash * (isCuteMove ? 1.15 : 0.85);
      stepSquashY = 1 - impactPow * wp.impactSquash * (isCuteMove ? 1.15 : 1.0);
      stepRoll = Math.sin(gait.cycle * TWO_PI) * wp.hipRoll * (isCuteMove ? 1.45 : 1.0);
    } else if (state.isFly && !state.isKO && !state.isCorpse) {
      // Nhịp nhún nâng thân theo đập cánh
      stepBounceY = gait.wingLiftY * 0.42;
      stepRoll = Math.sin(t * 2.6 + seed) * 0.035;
    }

    // Phản lực hitFlash (lùi giật nhanh + nén nhẹ)
    let hitRecoilX = 0;
    let hitRecoilY = 0;
    let hitRot = 0;
    let hitSquashX = 1;
    let hitSquashY = 1;
    if (entity && entity.hitFlash > 0.005 && !state.isCorpse) {
      const hf = clamp(entity.hitFlash / 0.14, 0, 1);
      const punch = Math.sin(hf * Math.PI);
      const fDir = state.dir === 'left' ? 1 : (state.dir === 'right' ? -1 : 0);
      hitRecoilX = fDir * 3.8 * punch;
      hitRecoilY = -1.6 * punch;
      hitRot = (state.dir === 'left' ? 0.13 : -0.13) * punch;
      hitSquashX = 1 - 0.07 * punch;
      hitSquashY = 1 + 0.08 * punch;
    }

    return {
      weight: wp,
      breath,
      blink,
      glance,
      spineSegments,
      tailSegments,
      neckSegments,
      gait,
      stepBounceY,
      stepSquashX,
      stepSquashY,
      stepRoll,
      hitRecoilX,
      hitRecoilY,
      hitRot,
      hitSquashX,
      hitSquashY
    };
  }

  const OrganicMotion = {
    WEIGHT_PROFILES,
    getWeightProfile,
    solveBreath,
    solveBlink,
    solveHeadGlance,
    solveChainWave,
    solveFootArc,
    solveGaitLimbs,
    solveOrganicPose
  };

  // ========= 4. HẬU XỬ LÝ PIXEL ART (VÂN NGUYÊN TỐ & VIỀN SẮC NÉT 1PX) =========
  function applyElementalBodyMarkings(canvas, palette) {
    const elemId = palette.elemId;
    if (!elemId) return;

    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;

    const markHex = elemId === 'fire' ? '#ff9426'
      : elemId === 'ice' ? '#d9fbff'
      : elemId === 'lightning' ? '#ffe545'
      : '#6eff42';
    const [mr, mg, mb] = hexToRgb(markHex);

    for (let y = 2; y < h - 2; y++) {
      for (let x = 2; x < w - 2; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] < 200) continue;
        if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) continue;

        let hit = false;
        if (elemId === 'fire') {
          hit = ((x + y) % 9 === 0) && (y > 14 && y < 34) && ((x * 3 + y) % 5 < 2);
        } else if (elemId === 'ice') {
          const aboveEmpty = d[((y - 1) * w + x) * 4 + 3] < 20;
          hit = aboveEmpty && (x % 3 !== 0);
        } else if (elemId === 'lightning') {
          hit = ((x * 2 - y) % 11 === 0) && (y > 12 && y < 32);
        } else if (elemId === 'poison') {
          hit = (x % 7 === 1 || x % 7 === 2) && (y % 7 === 2) && (y > 14 && y < 34);
        }

        if (hit) {
          d[i] = mr;
          d[i + 1] = mg;
          d[i + 2] = mb;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  /**
   * Viền đen 1px sắc nét (4 hướng trực giao) — tách bạch 100% trên màn hình điện thoại & 4K
   */
  function applyCrispOutline(canvas, outlineHex) {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    const img = ctx.getImageData(0, 0, w, h);
    const src = img.data;
    const outImg = ctx.createImageData(w, h);
    const dst = outImg.data;
    const [or, og, ob] = hexToRgb(outlineHex || '#0b0d12');

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (src[i + 3] > 20) {
          dst[i] = src[i];
          dst[i + 1] = src[i + 1];
          dst[i + 2] = src[i + 2];
          dst[i + 3] = 255;
        } else {
          const hasNeighbor =
            (x > 0 && src[i - 4 + 3] > 20) ||
            (x < w - 1 && src[i + 4 + 3] > 20) ||
            (y > 0 && src[i - w * 4 + 3] > 20) ||
            (y < h - 1 && src[i + w * 4 + 3] > 20);
          if (hasNeighbor) {
            dst[i] = or;
            dst[i + 1] = og;
            dst[i + 2] = ob;
            dst[i + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(outImg, 0, 0);
    return canvas;
  }

  // ========= 5. PRE-BAKED OFFSCREEN CACHES (0% shadowBlur, 120-240FPS+) =========
  /**
   * Cache bóng đổ 2.5D Pixel-Stepped (lõi umbra đậm + vành penumbra mềm 2 tầng, 0 shadowBlur)
   */
  function getOrBuildShadowSprite(rx, ry, alpha) {
    const qrx = Math.max(6, Math.round(rx / 2) * 2);
    const qry = Math.max(3, Math.round(ry / 2) * 2);
    const qa = Math.round(clamp(alpha, 0.08, 0.45) * 20) / 20;
    const key = `${qrx}x${qry}_${qa}`;

    if (SHADOW_CACHE.has(key)) {
      const hit = SHADOW_CACHE.get(key);
      SHADOW_CACHE.delete(key);
      SHADOW_CACHE.set(key, hit);
      return hit;
    }

    if (SHADOW_CACHE.size >= MAX_CACHED_SHADOWS) {
      SHADOW_CACHE.delete(SHADOW_CACHE.keys().next().value);
    }

    const pad = 2;
    const cw = (qrx + pad) * 2;
    const ch = (qry + pad) * 2;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const sctx = c.getContext('2d');
    sctx.imageSmoothingEnabled = false;

    const cx = qrx + pad;
    const cy = qry + pad;
    // Vành ngoài penumbra nhẹ
    sctx.fillStyle = `rgba(6,8,14,${(qa * 0.45).toFixed(3)})`;
    for (let dy = -qry; dy <= qry; dy++) {
      const ny = dy / (qry + 0.4);
      const span = Math.round(qrx * Math.sqrt(Math.max(0, 1 - ny * ny)));
      if (span > 0) sctx.fillRect(cx - span, cy + dy, span * 2, 1);
    }
    // Lõi trong umbra đậm 2.5D
    const irx = Math.max(3, Math.round(qrx * 0.72));
    const iry = Math.max(2, Math.round(qry * 0.68));
    sctx.fillStyle = `rgba(4,6,10,${(qa * 0.72).toFixed(3)})`;
    for (let dy = -iry; dy <= iry; dy++) {
      const ny = dy / (iry + 0.4);
      const span = Math.round(irx * Math.sqrt(Math.max(0, 1 - ny * ny)));
      if (span > 0) sctx.fillRect(cx - span, cy + dy, span * 2, 1);
    }

    const entry = { canvas: c, cw, ch, cx, cy };
    SHADOW_CACHE.set(key, entry);
    return entry;
  }

  /**
   * Cache Yên cưỡi 2.5D Thể tích 3 sắc độ + viền 1px (front/back/side, leather & mecha)
   */
  function getOrBuildSaddleSprite(viewMode, isMecha) {
    const key = `${viewMode}_${isMecha ? 'm' : 'l'}`;
    if (SADDLE_CACHE.has(key)) return SADDLE_CACHE.get(key);

    const baseCol = isMecha ? '#2b3e52' : '#6e4323';
    const trimCol = isMecha ? '#2ae8ff' : '#c9974c';
    const tones = volumetricTones(baseCol);
    const trimTones = volumetricTones(trimCol);

    const cw = 32;
    const ch = 20;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const sctx = c.getContext('2d');
    sctx.imageSmoothingEnabled = false;
    const ox = 16;
    const oy = 12;

    if (viewMode === 'front' || viewMode === 'back') {
      // Đệm yên 3 sắc độ thể tích
      drawVolumetricRect(sctx, ox - 10, oy - 5, 20, 7, tones);
      // Dây đai bụng ôm hai bên hông
      px(sctx, ox - 11, oy - 2, 2, 4, tones.farMidShadow);
      px(sctx, ox + 9, oy - 2, 2, 4, tones.farMidShadow);
      // Viền trang trí mũi yên (front) hoặc tựa lưng yên (back)
      if (viewMode === 'back') {
        drawVolumetricRect(sctx, ox - 8, oy - 7, 16, 3, trimTones);
      } else {
        drawVolumetricRect(sctx, ox - 4, oy - 6, 8, 3, trimTones);
      }
    } else {
      // Góc nhìn ngang (side): thân yên cong ôm sống lưng + bướu trước/sau + bàn đạp chân
      drawVolumetricRect(sctx, ox - 10, oy - 5, 20, 6, tones);
      // Bướu yên sau (cantle) & bướu trước (pommel)
      drawVolumetricRect(sctx, ox - 10, oy - 7, 5, 3, trimTones);
      drawVolumetricRect(sctx, ox + 5, oy - 6, 4, 3, trimTones);
      // Dây đai & bàn đạp (stirrup) hơi tối hơn tạo chiều sâu
      px(sctx, ox - 1, oy + 1, 2, 4, tones.deepShadow);
      px(sctx, ox - 2, oy + 4, 4, 2, trimTones.midShadow);
    }

    applyCrispOutline(c, '#0b0d12');
    const entry = { canvas: c, cw, ch, ox, oy };
    SADDLE_CACHE.set(key, entry);
    return entry;
  }

  /**
   * Lazy Offscreen Sprite Sheet Cache (LRU) — giữ nguyên chữ ký v1.8.9 + truyền thêm helpers v1.8.9 ở tham số thứ 6
   */
  function getOrBuildSheet(modelDef, palette) {
    const poseKey = (modelDef.isFly || palette.landed !== undefined)
      ? (palette.landed ? '::land' : '::fly')
      : '';
    const cacheKey = `${modelDef.id}::${palette.key}${poseKey}`;
    if (SHEET_CACHE.has(cacheKey)) {
      const hit = SHEET_CACHE.get(cacheKey);
      SHEET_CACHE.delete(cacheKey);
      SHEET_CACHE.set(cacheKey, hit);
      return hit;
    }

    if (SHEET_CACHE.size >= MAX_CACHED_SHEETS) {
      const oldestKey = SHEET_CACHE.keys().next().value;
      SHEET_CACHE.delete(oldestKey);
    }

    const fw = modelDef.frameW || 48;
    const fh = modelDef.frameH || 48;
    const frames = modelDef.frames || ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'];
    const sheet = document.createElement('canvas');
    sheet.width = fw * frames.length;
    sheet.height = fh * DIRS.length;
    const sctx = sheet.getContext('2d');
    sctx.imageSmoothingEnabled = false;

    const cell = document.createElement('canvas');
    cell.width = fw;
    cell.height = fh;
    const cctx = cell.getContext('2d');
    cctx.imageSmoothingEnabled = false;

    const bakeHelpers = {
      px,
      pxVolumetric: drawVolumetricRect,
      drawVolumetricRect,
      drawVolumetricEllipse,
      farLimbColor,
      volumetricTones,
      shadeHex,
      mixHex,
      OrganicMotion,
      Shading
    };

    const idleIdx = frames.indexOf('idle_a') >= 0 ? frames.indexOf('idle_a') : 0;
    const footGap = { down: 0, up: 0, left: 0, right: 0 };
    const topRowByDir = {};
    const dirBounds = {};

    for (let r = 0; r < DIRS.length; r++) {
      const dir = DIRS[r];
      for (let c = 0; c < frames.length; c++) {
        const frameName = frames[c];
        cctx.clearRect(0, 0, fw, fh);
        cctx.save();
        // Tương thích 100% model v1.8.9 (5 tham số) và model v1.8.9 (6 tham số có bakeHelpers)
        modelDef.drawFrame(cctx, dir, frameName, palette, px, bakeHelpers);
        cctx.restore();
        if (modelDef.volumetricAutoShade) applyVolumetricPostPass(cell, palette);
        if (palette.elemId) applyElementalBodyMarkings(cell, palette);
        applyCrispOutline(cell, palette.outline);
        sctx.drawImage(cell, c * fw, r * fh);

        // Quét frame idle của mỗi hướng: lưu footGap (alpha > 60), hàng đục cao nhất theo cột & biên thân
        if (c === idleIdx) {
          const idata = cctx.getImageData(0, 0, fw, fh).data;
          let bottomY = -1;
          let minTopY = fh;
          const colTop = new Int16Array(fw);
          colTop.fill(-1);
          for (let y = 0; y < fh; y++) {
            const rowOff = y * fw * 4;
            for (let x = 0; x < fw; x++) {
              if (idata[rowOff + (x << 2) + 3] > 60) {
                if (colTop[x] < 0) colTop[x] = y;
                if (y < minTopY) minTopY = y;
                if (y > bottomY) bottomY = y;
              }
            }
          }
          footGap[dir] = bottomY >= 0 ? (fh - 1 - bottomY) : 0;
          topRowByDir[dir] = colTop;
          dirBounds[dir] = {
            topY: minTopY < fh ? minTopY : 0,
            bottomY: bottomY >= 0 ? bottomY : (fh - 1)
          };
        }
      }
    }

    const entry = {
      sheet,
      fw,
      fh,
      frames,
      dirIndex: { down: 0, up: 1, left: 2, right: 3 },
      footGap,
      topRowByDir,
      dirBounds
    };
    SHEET_CACHE.set(cacheKey, entry);
    return entry;
  }

  // ========= 6. VẼ FRAME + HIT-FLASH / CORPSE DARKEN (0% shadowBlur) =========
  function drawSheetCell(ctx, entry, dir, frameIdx, dx, dy, dw, dh, hitFlashAlpha, isCorpse) {
    const row = entry.dirIndex[dir] !== undefined ? entry.dirIndex[dir] : 3;
    const col = Math.max(0, Math.min(entry.frames.length - 1, frameIdx));
    const sx = col * entry.fw;
    const sy = row * entry.fh;

    ctx.drawImage(entry.sheet, sx, sy, entry.fw, entry.fh, dx, dy, dw, dh);

    if (isCorpse) {
      if (FLASH_CANVAS.width !== entry.fw || FLASH_CANVAS.height !== entry.fh) {
        FLASH_CANVAS.width = entry.fw;
        FLASH_CANVAS.height = entry.fh;
        FLASH_CTX.imageSmoothingEnabled = false;
      }
      FLASH_CTX.globalCompositeOperation = 'source-over';
      FLASH_CTX.clearRect(0, 0, entry.fw, entry.fh);
      FLASH_CTX.drawImage(entry.sheet, sx, sy, entry.fw, entry.fh, 0, 0, entry.fw, entry.fh);
      FLASH_CTX.globalCompositeOperation = 'source-in';
      FLASH_CTX.fillStyle = '#090b10';
      FLASH_CTX.fillRect(0, 0, entry.fw, entry.fh);
      FLASH_CTX.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.drawImage(FLASH_CANVAS, 0, 0, entry.fw, entry.fh, dx, dy, dw, dh);
      ctx.restore();
      return;
    }

    if (hitFlashAlpha > 0) {
      if (FLASH_CANVAS.width !== entry.fw || FLASH_CANVAS.height !== entry.fh) {
        FLASH_CANVAS.width = entry.fw;
        FLASH_CANVAS.height = entry.fh;
        FLASH_CTX.imageSmoothingEnabled = false;
      }
      FLASH_CTX.globalCompositeOperation = 'source-over';
      FLASH_CTX.clearRect(0, 0, entry.fw, entry.fh);
      FLASH_CTX.drawImage(entry.sheet, sx, sy, entry.fw, entry.fh, 0, 0, entry.fw, entry.fh);
      FLASH_CTX.globalCompositeOperation = 'source-in';
      FLASH_CTX.fillStyle = '#ffffff';
      FLASH_CTX.fillRect(0, 0, entry.fw, entry.fh);
      FLASH_CTX.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.globalAlpha = Math.min(0.90, hitFlashAlpha);
      ctx.drawImage(FLASH_CANVAS, 0, 0, entry.fw, entry.fh, dx, dy, dw, dh);
      ctx.restore();
    }
  }

  /**
   * Chọn frame đồng bộ 100% giữa thân chính, headOverlay (down) và tailOverlay (up)
   */
  function resolveFrameIndex(sheetEntry, tf) {
    if (tf.isCorpse || tf.isKO) {
      const idx = sheetEntry.frames.indexOf('ko_down');
      return idx >= 0 ? idx : sheetEntry.frames.length - 1;
    }
    if (tf.isAttacking) {
      const idx = sheetEntry.frames.indexOf('attack');
      return idx >= 0 ? idx : 0;
    }
    if (tf.isMoving) {
      // Nhịp chuyển frame walk bám đúng strideFreq theo trọng lượng cơ thể
      const wp = (tf.organic && tf.organic.weight) || WEIGHT_PROFILES.medium;
      const walkRate = tf.isCrouching ? wp.strideFreq * 0.65 : wp.strideFreq * 1.05;
      const step = Math.floor(tf.t * walkRate + tf.seed) % 2;
      const idx = step === 0 ? sheetEntry.frames.indexOf('walk_a') : sheetEntry.frames.indexOf('walk_b');
      return idx >= 0 ? idx : 0;
    }
    // Đứng yên: chớp mắt tự nhiên theo bộ giải OrganicMotion.solveBlink
    const isBlinking = !!(tf.organic && tf.organic.blink && tf.organic.blink.isBlinking);
    return isBlinking ? (sheetEntry.frames.length > 1 ? 1 : 0) : 0;
  }

  // ========= 7. HẠT PIXEL NGUYÊN TỐ BÁM THÂN & FX TRẠNG THÁI (0% shadowBlur) =========
  function drawElementalBodyFX(ctx, cx, cy, drawW, drawH, elemId, t, seed, sc) {
    if (!elemId) return;
    ctx.save();
    const bodyY = cy - drawH * 0.32;
    const spreadX = drawW * 0.28;

    if (elemId === 'fire') {
      for (let i = 0; i < 4; i++) {
        const ph = (t * 1.45 + seed * 1.7 + i * 0.27) % 1;
        const ex = cx + Math.sin(i * 2.3 + seed + ph * 4) * spreadX;
        const ey = bodyY + 4 * sc - ph * (drawH * 0.55);
        const sz = ph > 0.7 ? 2 : 3;
        ctx.fillStyle = '#0b0d12';
        ctx.fillRect(Math.round(ex - 1), Math.round(ey - 1), sz + 2, sz + 2);
        ctx.fillStyle = ph < 0.35 ? '#fff4b8' : ph < 0.7 ? '#ffd242' : '#ff6026';
        ctx.fillRect(Math.round(ex), Math.round(ey), sz, sz);
      }
    } else if (elemId === 'ice') {
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.95 + seed * 1.3 + i * 0.26) % 1;
        const ix = cx + Math.cos(i * 2.1 + seed + ph * 2.5) * spreadX;
        const iy = bodyY - drawH * 0.28 + ph * (drawH * 0.56);
        const rx = Math.round(ix);
        const ry = Math.round(iy);
        ctx.fillStyle = i % 2 === 0 ? '#e8fcff' : '#47e4ff';
        ctx.fillRect(rx, ry, 2, 2);
        if (i === 0) {
          ctx.fillRect(rx - 1, ry, 4, 1);
          ctx.fillRect(rx, ry - 1, 1, 4);
        }
      }
    } else if (elemId === 'lightning') {
      const flashCycle = Math.sin(t * 18 + seed * 5);
      if (flashCycle > -0.25) {
        const boltX = cx - spreadX * 0.65;
        const boltY = bodyY - drawH * 0.14;
        const step = Math.max(3, Math.round(4 * sc));
        ctx.strokeStyle = '#ffe545';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(Math.round(boltX), Math.round(boltY));
        ctx.lineTo(Math.round(boltX + step), Math.round(boltY - step * 0.8));
        ctx.lineTo(Math.round(boltX + step * 2), Math.round(boltY + step * 0.4));
        ctx.lineTo(Math.round(boltX + step * 3.2), Math.round(boltY - step * 0.6));
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(boltX + step * 2), Math.round(boltY + step * 0.3), 2, 2);
        ctx.fillRect(Math.round(boltX + step * 3.1), Math.round(boltY - step * 0.7), 2, 2);
      }
    } else if (elemId === 'poison') {
      for (let i = 0; i < 3; i++) {
        const ph = (t * 1.1 + seed * 1.9 + i * 0.33) % 1;
        const px0 = cx + Math.sin(i * 2.6 + seed) * spreadX;
        const py0 = bodyY + 6 * sc - ph * (drawH * 0.45);
        const rx = Math.round(px0);
        const ry = Math.round(py0);
        ctx.fillStyle = '#0b0d12';
        ctx.fillRect(rx - 1, ry - 1, 4, 4);
        ctx.fillStyle = ph < 0.5 ? '#6eff42' : '#d8ffbd';
        ctx.fillRect(rx, ry, 2, 2);
      }
    }
    ctx.restore();
  }

  function drawEliteEyeGlint(ctx, hx, hy, dir, t, sc, elemId, isBlinking) {
    if (dir === 'up' || isBlinking) return;
    ctx.save();
    const pulse = 0.72 + 0.28 * Math.sin(t * 9);
    const col = elemId === 'ice' ? '#7ef7ff' : elemId === 'poison' ? '#8aff42' : '#ff3b30';
    const core = '#fff7c2';
    const ex = Math.round(hx + (dir === 'left' ? -2 * sc : dir === 'right' ? 2 * sc : 0));
    const ey = Math.round(hy + 5 * sc);

    ctx.globalAlpha = pulse;
    if (dir === 'down') {
      for (const ox of [-4 * sc, 4 * sc]) {
        const x = Math.round(ex + ox);
        ctx.fillStyle = col;
        ctx.fillRect(x - 2, ey, 5, 1);
        ctx.fillRect(x, ey - 1, 1, 3);
        ctx.fillStyle = core;
        ctx.fillRect(x, ey, 1, 1);
      }
    } else {
      ctx.fillStyle = col;
      ctx.fillRect(ex - 3, ey, 7, 1);
      ctx.fillRect(ex, ey - 2, 1, 5);
      ctx.fillStyle = core;
      ctx.fillRect(ex, ey, 2, 1);
    }
    ctx.restore();
  }

  /**
   * Đốm sáng long lanh kép (Cute Catchlight) cho Thú Non & Thú Nhỏ Đáng Yêu (0% shadowBlur)
   */
  function drawCuteEyeCatchlight(ctx, hx, hy, dir, t, sc, isBlinking, isBaby) {
    if (dir === 'up' || isBlinking) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const sparkle = 0.78 + 0.22 * Math.sin(t * 7.2);
    const sz = Math.max(1, Math.round((isBaby ? 1.4 : 1.15) * sc));
    const ex = Math.round(hx + (dir === 'left' ? -2.2 * sc : dir === 'right' ? 2.2 * sc : 0));
    const ey = Math.round(hy + 4.2 * sc);

    ctx.globalAlpha = sparkle;
    if (dir === 'down') {
      const eyeGap = Math.max(2, Math.round(3.6 * sc));
      for (const ox of [-eyeGap, eyeGap]) {
        const x = ex + ox;
        // Đốm sáng chính góc trên trái + đốm lấp lánh phụ góc dưới phải
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 1, ey - 1, sz, sz);
        ctx.fillStyle = '#d9f6ff';
        ctx.fillRect(x + sz, ey + sz - 1, 1, 1);
      }
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex - 1, ey - 1, sz, sz);
      ctx.fillStyle = '#d9f6ff';
      ctx.fillRect(ex + sz, ey + sz - 1, 1, 1);
    }
    ctx.restore();
  }

  function drawDizzyStars(ctx, hx, hy, t, sc) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const ang = t * 5.2 + i * (TWO_PI / 3);
      const sx = hx + Math.cos(ang) * 11 * sc;
      const sy = hy - 4 * sc + Math.sin(ang) * 4 * sc;
      const r = Math.max(2, Math.round(2.4 * sc));
      ctx.fillStyle = '#0b0d12';
      ctx.fillRect(Math.round(sx - r), Math.round(sy - r), r * 2 + 1, r * 2 + 1);
      ctx.fillStyle = i % 2 === 0 ? '#ffe545' : '#ffffff';
      ctx.fillRect(Math.round(sx - r + 1), Math.round(sy - r + 1), Math.max(1, r * 2 - 1), Math.max(1, r * 2 - 1));
    }
    ctx.restore();
  }

  function drawSleepZzz(ctx, hx, hy, t, sc, isMecha) {
    ctx.save();
    if (isMecha) {
      const spark = Math.sin(t * 22) > 0;
      ctx.strokeStyle = spark ? '#ff3b5c' : '#2ae8ff';
      ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const a = t * 4 + i * 3.1;
        const ox = hx + Math.cos(a) * 9 * sc;
        const oy = hy + Math.sin(a) * 5 * sc;
        ctx.beginPath();
        ctx.moveTo(ox - 4, oy - 3);
        ctx.lineTo(ox + 1, oy);
        ctx.lineTo(ox - 2, oy + 4);
        ctx.stroke();
      }
    } else {
      ctx.font = `bold ${Math.round(9 * sc)}px Consolas, monospace`;
      ctx.textAlign = 'center';
      for (let i = 0; i < 2; i++) {
        const phase = (t * 0.75 + i * 0.5) % 1;
        const zx = hx + 6 * sc + phase * 8 * sc + Math.sin(phase * 6) * 2;
        const zy = hy - 2 * sc - phase * 18 * sc;
        ctx.globalAlpha = Math.sin(phase * Math.PI);
        ctx.fillStyle = '#0b0d12';
        ctx.fillText(i === 0 ? 'Z' : 'z', Math.round(zx + 1), Math.round(zy + 1));
        ctx.fillStyle = '#b9e8ff';
        ctx.fillText(i === 0 ? 'Z' : 'z', Math.round(zx), Math.round(zy));
      }
    }
    ctx.restore();
  }

  function drawFeedHearts(ctx, mx, my, t, sc) {
    ctx.save();
    const phase = (t * 2.2) % 1;
    const hy = my - 4 * sc - phase * 14 * sc;
    ctx.globalAlpha = 1 - phase;
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(Math.round(mx - 3), Math.round(hy - 3), 7, 6);
    ctx.fillStyle = '#ff5e9c';
    ctx.fillRect(Math.round(mx - 2), Math.round(hy - 2), 2, 2);
    ctx.fillRect(Math.round(mx + 1), Math.round(hy - 2), 2, 2);
    ctx.fillRect(Math.round(mx - 2), Math.round(hy), 5, 2);
    ctx.fillRect(Math.round(mx - 1), Math.round(hy + 2), 3, 1);
    ctx.restore();
  }

  function drawRoarWaves(ctx, hx, hy, roarT, color) {
    const prog = 1 - clamp(roarT, 0, 1);
    ctx.save();
    ctx.strokeStyle = color || '#ffe169';
    ctx.globalAlpha = Math.max(0, 1 - prog);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx, hy, 10 + prog * 36, 0, TWO_PI);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(hx, hy, 5 + prog * 24, 0, TWO_PI);
    ctx.stroke();
    ctx.restore();
  }

  function drawAlertMark(ctx, hx, hy, sc) {
    ctx.save();
    const x = Math.round(hx);
    const y = Math.round(hy - 12 * sc);
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(x - 3, y - 9, 6, 11);
    ctx.fillRect(x - 3, y + 3, 6, 5);
    ctx.fillStyle = '#ff4a4a';
    ctx.fillRect(x - 2, y - 8, 4, 9);
    ctx.fillRect(x - 2, y + 4, 4, 3);
    ctx.restore();
  }

  const MODEL_ID_ALIASES = {
    t_rex: 'trex',
    trike: 'triceratops',
    dino_trex: 'trex'
  };

  function resolveModelId(speciesId) {
    if (!speciesId) return '';
    if (window.CUSTOM_CREATURE_MODELS[speciesId]) return speciesId;
    const alt = MODEL_ID_ALIASES[speciesId];
    return (alt && window.CUSTOM_CREATURE_MODELS[alt]) ? alt : speciesId;
  }

  // ========= 8. API CHÍNH CHO RENDER.JS & TOUCH/ANCHOR =========
  const Engine = {
    VERSION: ENGINE_VERSION,
    px,
    pxVolumetric: drawVolumetricRect,
    shadeHex,
    mixHex,
    farLimbColor,
    volumetricTones,
    resolvePalette,
    OrganicMotion,
    Shading,
    solveOrganicPose,
    solveChainWave,
    solveFootArc,
    MODEL_ID_ALIASES,
    resolveModelId,
    CUTE_SMALL_SPECIES,
    resolveMorphProfile,
    drawCuteEyeCatchlight,

    clearCache() {
      SHEET_CACHE.clear();
      SHADOW_CACHE.clear();
      SADDLE_CACHE.clear();
    },

    hasModel(speciesId) {
      const mid = resolveModelId(speciesId);
      return !!(mid && window.CUSTOM_CREATURE_MODELS[mid]);
    },

    getModel(speciesId) {
      const mid = resolveModelId(speciesId);
      return mid ? window.CUSTOM_CREATURE_MODELS[mid] : null;
    },

    getTouchRadius(entity, spec) {
      const s = spec || (entity && entity.spec);
      const mid = s && resolveModelId(s.id);
      const model = mid && window.CUSTOM_CREATURE_MODELS[mid];
      const baseR = model ? (model.touchRadius || 32) : 28;
      const normSc = (window.KNG.getSpeciesNormalizedScale && s)
        ? window.KNG.getSpeciesNormalizedScale(s, (model && model.displayH) || 56)
        : ((entity && entity.scale) || 1);
      const eliteMul = entity && entity.isElite ? 1.25 : 1.0;
      const babyMul = entity && entity.isBaby ? 0.72 : 1.0;
      const morph = resolveMorphProfile(s, entity, (entity && entity.dir) || 'right');
      const morphMul = Math.sqrt(morph.aspectX * morph.aspectY);
      return Math.round(baseR * normSc * eliteMul * babyMul * morphMul);
    },

    getAnchor(entity, spec, anchorName, dir) {
      const s = spec || (entity && entity.spec);
      const mid = s && resolveModelId(s.id);
      const model = mid && window.CUSTOM_CREATURE_MODELS[mid];
      const d = dir || (entity && entity.dir) || 'right';
      const normSc = (window.KNG.getSpeciesNormalizedScale && s)
        ? window.KNG.getSpeciesNormalizedScale(s, (model && model.displayH) || 56)
        : ((entity && entity.scale) || 1);
      const propSc = getSpeciesProportionScale(s);
      const sc = normSc * propSc * (entity && entity.isElite ? 1.25 : 1) * (entity && entity.isBaby ? 0.70 : 1);
      const morph = resolveMorphProfile(s, entity, d);
      const map = model && (model[anchorName] || (model.anchors && model.anchors[anchorName]));
      const pt = (map && (map[d] || map.right)) || { x: 0, y: -16 };
      return {
        x: (entity ? entity.x : 0) + pt.x * sc * morph.aspectX,
        y: (entity ? entity.y : 0) + pt.y * sc * morph.aspectY
      };
    },

    /**
     * Tính ma trận biến đổi cơ thể + khóa cứng spineAnchor & Yên cưỡi (Single Source of Truth)
     * Giữ chuẩn Bottom-Center Foot Anchor, tương thích ngược 100% v1.8.9.
     */
    computeBodyTransform(entity, opts) {
      opts = opts || {};
      const spec = opts.spec || (entity && entity.spec);
      const mid = spec && resolveModelId(spec.id);
      if (!spec || !mid || !window.CUSTOM_CREATURE_MODELS[mid]) return null;

      const model = window.CUSTOM_CREATURE_MODELS[mid];
      const t = opts.time || 0;
      const seed = (entity && entity.seed) || ((entity && entity.x ? entity.x * 0.013 : 0));
      const dir = opts.dir || (entity && entity.dir) || ((entity && entity.faceX < 0) ? 'left' : 'right');

      const isCorpse = !!(opts.isCorpse || (entity && (entity.corpse || entity.isCorpse || entity.state === 'corpse')));
      const isKO = !isCorpse && !!(opts.isKO || (entity && (entity.sleeping || entity.hackable || entity.resting || entity.state === 'ko_loop' || entity.state === 'ko_fall')));
      const isWakeUp = !isCorpse && !isKO && !!(entity && entity.wakeUpT > 0);
      const isCrouching = !isCorpse && !isKO && !!(opts.crouching || (entity && entity.crouching));
      const isAttacking = !isCorpse && !isKO && !!(entity && (entity.lungeT > 0 || entity.attackT > 0));
      const isRoaring = !isCorpse && !isKO && !!(entity && entity.roarT > 0);
      const isAlert = !isCorpse && !isKO && !!(entity && entity.alertT > 0);
      const isEating = !isCorpse && !!(entity && entity.eatT > 0);
      const isBaby = !!(entity && entity.isBaby);
      const isElite = !!(entity && entity.isElite);
      const isMecha = !!(spec.mecha || (entity && entity.mecha));
      const isFly = spec.habitat === 'air' && !opts.landed && !isKO && !isCorpse;
      const isMoving = !isKO && !isCorpse && !!(opts.moving || (entity && (entity.moving || entity.fleeTimer > 0 || entity.provoked > 0)));
      const inWater = !!(opts.inWater && !isFly && spec.habitat === 'land');

      const torporRatio = entity && entity.torpor > 0 ? entity.torpor / (entity.maxTorpor || 100) : 0;
      const empRatio = entity && entity.emp > 0 ? entity.emp / 100 : 0;
      const isDizzy = !isCorpse && !isKO && (torporRatio > 0.75 || empRatio > 0.75);

      const baseScale = window.KNG.getSpeciesNormalizedScale
        ? window.KNG.getSpeciesNormalizedScale(spec, model.displayH || 56)
        : ((entity && entity.scale) || 1);
      const propScale = getSpeciesProportionScale(spec);
      const eliteScale = isElite ? 1.25 : 1.0;
      const babyScale = isBaby ? 0.70 : 1.0;
      const totalScale = baseScale * propScale * eliteScale * babyScale;

      // Hình Thái Kép v1.8.9: Nhân đồng bộ aspectX / aspectY vào drawW, drawH, spineAnchor, head/mouthAnchor & Shadow
      const morph = resolveMorphProfile(spec, entity, dir);
      const aspectX = morph.aspectX;
      const aspectY = morph.aspectY;
      const isCuteForm = morph.isCuteForm;
      const isSleekAdult = morph.isSleekAdult;
      const drawW = Math.round((model.displayW || 56) * totalScale * aspectX);
      const drawH = Math.round((model.displayH || 56) * totalScale * aspectY);

      // Giải chuyển động sinh học v1.8.9 (thở lồng ngực, liếc đầu, sóng cột sống/đuôi/cổ, bước chạy lon ton Cute, hitRecoil)
      const organic = solveOrganicPose(entity, spec, model, {
        t, seed, dir, isCorpse, isKO, isMoving, isAttacking, isRoaring, isAlert, isFly, inWater, isCuteForm, isSleekAdult
      });

      const atkTf = Engine.getAnatomicalTransform(entity, spec, totalScale);
      const dropZ = (entity && entity.dropZ) || 0;

      // Single source of truth cho độ nâng bay & độ chìm nước (không áp dụng trùng lặp)
      const totalLiftY = (typeof opts.externalFlyLift === 'number')
        ? opts.externalFlyLift
        : (isFly ? (-32 * totalScale + Math.sin(t * 5.2 + seed) * 6 + organic.gait.wingLiftY * totalScale * 0.35) : 0);
      const waterSinkY = Number(opts.waterSinkY) || 0;
      const hopY = (isBaby && entity && entity.imprintHopT > 0) ? -Math.abs(Math.sin(t * 14)) * 10 : 0;
      const walkBounce = organic.stepBounceY * totalScale;
      const bodyBobY = hopY + walkBounce;

      const baseX = (opts.x !== undefined ? opts.x : (entity ? entity.x : 0));
      const baseY = (opts.y !== undefined ? opts.y : (entity ? entity.y : 0));
      const cx = baseX + atkTf.dx + organic.hitRecoilX * totalScale;
      const cy = baseY + atkTf.dy + organic.hitRecoilY * totalScale;

      let scaleX = 1.0;
      let scaleY = 1.0;
      let rot = 0;
      let shakeX = 0;

      if (!isCorpse && isKO) {
        scaleX = organic.breath.scaleX;
        scaleY = organic.breath.scaleY;
        if (isEating) scaleX += Math.abs(Math.sin(t * 16)) * 0.05;
      } else if (!isCorpse) {
        // Nhịp thở lồng ngực + nén bước chân theo trọng lượng + phản lực trúng đòn
        scaleX = organic.breath.scaleX * organic.stepSquashX * organic.hitSquashX;
        scaleY = organic.breath.scaleY * organic.stepSquashY * organic.hitSquashY;
        rot += organic.stepRoll + organic.glance.tilt + organic.hitRot;

        if (isCrouching) { scaleX *= 1.12; scaleY *= 0.78; }
        if (isDizzy) rot += Math.sin(t * 7.5 + seed) * 0.14;
        if (isRoaring) {
          scaleX *= 1.10;
          scaleY *= 1.10;
          rot += (dir === 'left' ? 0.15 : -0.15);
          shakeX += Math.sin(t * 48) * 1.8;
        }
        if (isWakeUp) shakeX += Math.sin(t * 54) * 2.6;
        if (isEating) scaleY *= 0.94 + Math.abs(Math.sin(t * 16)) * 0.08;
        if (isCuteForm && !isAttacking && !isRoaring) {
          // Nghiêng đầu tò mò sống động cho Thú Non & Thú Nhỏ Đáng Yêu
          const curiousWave = Math.sin(t * 2.2 + seed * 3.7);
          if (Math.abs(curiousWave) > 0.55) {
            rot += (curiousWave > 0 ? 1 : -1) * (Math.abs(curiousWave) - 0.55) * (isBaby ? 0.24 : 0.14);
          }
        }
        scaleX *= atkTf.scaleX;
        scaleY *= atkTf.scaleY;
        rot += atkTf.rot;
      }

      // Chuẩn Bottom-Center Foot Anchor (chân tiếp đất chuẩn tâm bóng, đồng bộ aspectY)
      const pivotX = cx + shakeX;
      const anchorY = cy + 12 * totalScale * aspectY + totalLiftY + waterSinkY + bodyBobY - dropZ;

      // Tra sheet đã bake để lấy footGap & biên sống lưng (O(1) từ LRU cache)
      const basePalette = resolvePalette(spec, entity);
      const isAirModel = !!(spec.habitat === 'air' || model.isFly || model.habitat === 'air');
      const palette = isAirModel
        ? Object.assign({}, basePalette, {
            key: `${basePalette.key}_${isFly ? 'fly' : 'land'}`,
            landed: !isFly,
            isFly: !!isFly
          })
        : basePalette;
      const sheetEntry = getOrBuildSheet(model, palette);
      const isLand = (!spec || !spec.habitat || spec.habitat === 'land') && !isFly;
      const yOff = (inWater ? 6 : 4) * totalScale;
      const dirFootGap = (sheetEntry && sheetEntry.footGap && typeof sheetEntry.footGap[dir] === 'number')
        ? sheetEntry.footGap[dir]
        : 0;
      const footCorr = (isLand && sheetEntry && sheetEntry.fh > 0)
        ? (dirFootGap * drawH / sheetEntry.fh - yOff)
        : 0;

      // Khóa cứng spineAnchor & Yên cưỡi qua ĐÚNG ma trận thân + aspectX/aspectY + footCorr
      const spineMap = model.spineAnchor || model.saddleAnchor || (model.anchors && (model.anchors.spineAnchor || model.anchors.saddleAnchor));
      const rawSpine = (spineMap && (spineMap[dir] || spineMap.right)) || { x: 0, y: -Math.round((model.displayH || 56) * 0.42) };
      const isFrontBack = (dir === 'up' || dir === 'down');
      const localSpineX = isFrontBack ? 0 : (rawSpine.x * totalScale * aspectX);
      let localSpineY;

      if ((dir === 'left' || dir === 'right') && sheetEntry && sheetEntry.topRowByDir && sheetEntry.topRowByDir[dir]) {
        // left/right: lấy hàng đục cao nhất tại cột spine trong sheet để đặt đáy yên chìm 2px vào lưng
        const colTopArr = sheetEntry.topRowByDir[dir];
        const spineCol = clamp(Math.round((0.5 + localSpineX / Math.max(1, drawW)) * sheetEntry.fw), 0, sheetEntry.fw - 1);
        let topRow = colTopArr[spineCol];
        if (topRow < 0) {
          for (let dCol = 1; dCol <= 4 && topRow < 0; dCol++) {
            if (spineCol - dCol >= 0 && colTopArr[spineCol - dCol] >= 0) topRow = colTopArr[spineCol - dCol];
            else if (spineCol + dCol < sheetEntry.fw && colTopArr[spineCol + dCol] >= 0) topRow = colTopArr[spineCol + dCol];
          }
        }
        if (topRow >= 0) {
          localSpineY = -drawH + yOff + (topRow * drawH / sheetEntry.fh) + 2;
        } else {
          localSpineY = (rawSpine.y - 12) * totalScale * aspectY;
        }
      } else if (dir === 'up' && sheetEntry && sheetEntry.dirBounds && sheetEntry.dirBounds.up) {
        // up: đặt yên giữa lưng (50% chiều cao thân), không trượt lên đầu
        const bUp = sheetEntry.dirBounds.up;
        const midBackRow = bUp.topY + (bUp.bottomY - bUp.topY) * 0.50;
        localSpineY = -drawH + yOff + (midBackRow * drawH / sheetEntry.fh);
      } else {
        const downBackShift = dir === 'down' ? (-3 * totalScale * aspectY) : 0;
        localSpineY = (rawSpine.y - 12) * totalScale * aspectY + downBackShift;
      }

      const correctedLocalSpineY = localSpineY + footCorr;
      const sScaledX = localSpineX * scaleX;
      const sScaledY = correctedLocalSpineY * scaleY;
      const cs = Math.cos(rot);
      const sn = Math.sin(rot);
      const spineX = pivotX + (sScaledX * cs - sScaledY * sn);
      const spineY = anchorY + (sScaledX * sn + sScaledY * cs);

      const spineAnchor = {
        x: spineX,
        y: spineY,
        rot,
        localX: localSpineX,
        localY: correctedLocalSpineY
      };

      return {
        model, mid, spec, dir, t, seed,
        isCorpse, isKO, isWakeUp, isCrouching, isAttacking, isRoaring, isAlert, isEating,
        isBaby, isElite, isMecha, isFly, isFlying: !!isFly, landed: !isFly, isMoving, inWater, isDizzy,
        isCuteForm, isSleekAdult, morph, aspectX, aspectY,
        baseScale, totalScale, drawW, drawH,
        displayW: drawW, displayH: drawH, drawX: -drawW / 2, drawY: -drawH + yOff,
        baseX, baseY, cx, cy, pivotX, anchorY,
        totalLiftY, waterSinkY, bodyBobY, hopY, walkBounce, dropZ,
        scaleX, scaleY, rot, shakeX,
        palette, sheetEntry, yOff, footCorr,
        organic,
        atkTf,
        spineAnchor,
        saddle: {
          x: spineX,
          y: spineY,
          rot,
          scaleX: (dir === 'down' ? 0.58 : (dir === 'up' ? 0.62 : 1.0)) * totalScale * aspectX * (dir === 'left' ? -1 : 1),
          scaleY: totalScale * aspectY,
          viewMode: dir === 'down' ? 'front' : (dir === 'up' ? 'back' : 'side'),
          spineAnchor
        }
      };
    },

    /**
     * Z-Order hướng DOWN: Vẽ lớp đầu/cổ/sừng/cánh trước đè lên mũi yên cưỡi tự nhiên
     */
    drawCreatureHeadOverlay(ctx, entity, opts) {
      const tf = (entity && entity._lockedBodyTf) || Engine.computeBodyTransform(entity, opts);
      if (!ctx || !tf || tf.dir !== 'down' || tf.isKO || tf.isCorpse) return false;
      const isAirModel = !!(tf.spec && tf.spec.habitat === 'air') || !!(tf.model && (tf.model.isFly || tf.model.habitat === 'air'));
      let palette = tf.palette || resolvePalette(tf.spec, entity);
      if (isAirModel && (palette.landed !== !tf.isFly || palette.isFly !== !!tf.isFly)) {
        palette = Object.assign({}, palette, { landed: !tf.isFly, isFly: !!tf.isFly });
      }
      const sheetEntry = (tf.sheetEntry && tf.palette === palette)
        ? tf.sheetEntry
        : getOrBuildSheet(tf.model, palette);
      if (!sheetEntry) return false;

      const frameIdx = resolveFrameIndex(sheetEntry, tf);
      const fAlpha = (entity && entity.hitFlash > 0.005) ? Math.min(0.85, (entity.hitFlash / 0.12) * 0.85) : 0;
      const headRatio = (tf.model && typeof tf.model.headOverlayRatio === 'number') ? tf.model.headOverlayRatio : 0.44;

      const yOff = (typeof tf.yOff === 'number') ? tf.yOff : ((tf.inWater ? 6 : 4) * tf.totalScale);
      const corr = (typeof tf.footCorr === 'number') ? tf.footCorr : 0;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(tf.pivotX, tf.anchorY);
      ctx.rotate(tf.rot);
      ctx.scale(tf.scaleX, tf.scaleY);
      if (corr) ctx.translate(0, corr);
      ctx.beginPath();
      ctx.rect(-tf.drawW * 0.55, -tf.drawH + yOff - 2 * tf.totalScale, tf.drawW * 1.1, tf.drawH * headRatio);
      ctx.clip();
      drawSheetCell(ctx, sheetEntry, 'down', frameIdx, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH, fAlpha, false);
      ctx.restore();
      return true;
    },

    /**
     * Z-Order hướng UP: Vẽ lớp đuôi/cánh sau đè lên lưng người cưỡi khi di chuyển lên trên
     */
    drawCreatureTailOverlay(ctx, entity, opts) {
      const tf = (entity && entity._lockedBodyTf) || Engine.computeBodyTransform(entity, opts);
      if (!ctx || !tf || tf.dir !== 'up' || tf.isKO || tf.isCorpse) return false;
      const isAirModel = !!(tf.spec && tf.spec.habitat === 'air') || !!(tf.model && (tf.model.isFly || tf.model.habitat === 'air'));
      let palette = tf.palette || resolvePalette(tf.spec, entity);
      if (isAirModel && (palette.landed !== !tf.isFly || palette.isFly !== !!tf.isFly)) {
        palette = Object.assign({}, palette, { landed: !tf.isFly, isFly: !!tf.isFly });
      }
      const sheetEntry = (tf.sheetEntry && tf.palette === palette)
        ? tf.sheetEntry
        : getOrBuildSheet(tf.model, palette);
      if (!sheetEntry) return false;

      const frameIdx = resolveFrameIndex(sheetEntry, tf);
      const fAlpha = (entity && entity.hitFlash > 0.005) ? Math.min(0.85, (entity.hitFlash / 0.12) * 0.85) : 0;
      const tailRatio = (tf.model && typeof tf.model.tailOverlayRatio === 'number') ? tf.model.tailOverlayRatio : 0.42;

      const yOff = (typeof tf.yOff === 'number') ? tf.yOff : ((tf.inWater ? 6 : 4) * tf.totalScale);
      const corr = (typeof tf.footCorr === 'number') ? tf.footCorr : 0;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(tf.pivotX, tf.anchorY);
      ctx.rotate(tf.rot);
      ctx.scale(tf.scaleX, tf.scaleY);
      if (corr) ctx.translate(0, corr);
      ctx.beginPath();
      ctx.rect(-tf.drawW * 0.55, -tf.drawH * 0.36, tf.drawW * 1.1, tf.drawH * tailRatio);
      ctx.clip();
      drawSheetCell(ctx, sheetEntry, 'up', frameIdx, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH, fAlpha, false);
      ctx.restore();
      return true;
    },

    /**
     * Vẽ Yên cưỡi 2.5D Thể tích khóa cứng vào spineAnchor từ Pre-baked Offscreen Cache (0% shadowBlur)
     */
    drawLockedSaddle(ctx, tf, spec) {
      if (!ctx || !tf || !tf.saddle) return;
      const s = tf.saddle;
      const isM = !!(spec && spec.mecha);
      const spr = getOrBuildSaddleSprite(s.viewMode, isM);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(s.x, s.y);
      if (s.rot) ctx.rotate(s.rot);

      if (s.viewMode === 'front' || s.viewMode === 'back') {
        const scX = Math.max(0.55, Math.abs(s.scaleX || s.scaleY * 0.58) * 1.35);
        const scY = Math.max(0.65, s.scaleY);
        ctx.scale(scX, scY);
        ctx.drawImage(spr.canvas, -spr.ox, -spr.oy);
      } else {
        const flip = s.scaleX < 0 ? -1 : 1;
        const sc = Math.max(0.65, s.scaleY);
        ctx.scale(flip * sc, sc);
        ctx.drawImage(spr.canvas, -spr.ox, -spr.oy);
      }
      ctx.restore();
    },

    render(ctx, entity, opts) {
      const tf = Engine.computeBodyTransform(entity, opts);
      if (!tf) return false;
      if (entity) entity._lockedBodyTf = tf;

      const {
        model, spec, dir, t, seed,
        isCorpse, isKO, isAttacking, isRoaring, isAlert, isEating,
        isElite, isMecha, isFly, inWater, isDizzy,
        isCuteForm, aspectX, aspectY,
        baseScale, totalScale, drawW, drawH,
        cx, cy, baseY, pivotX, anchorY,
        totalLiftY, waterSinkY, hopY, dropZ,
        scaleX, scaleY, rot, organic
      } = tf;
      const q = (opts && opts.quality) || 'high';
      const isBaby = tf.isBaby;
      const aySc = totalScale * aspectY;

      // 1. Bóng đổ 2.5D từ Pre-baked Offscreen Cache (0% shadowBlur, đồng bộ elip theo aspectX/aspectY & Bottom-Center Foot Anchor)
      if (!(opts && opts.skipShadow)) {
        const dropShrink = Math.max(0.55, 1 - dropZ * 0.008);
        const stepPulse = (tf.isMoving && !isFly && !isKO && !isCorpse)
          ? (1 - (organic.stepBounceY / Math.max(1, organic.weight.bodyBob * 2.2)) * 0.08)
          : 1.0;
        const srx = (isKO || isCorpse ? 21 : isFly ? 12 : 17) * totalScale * aspectX * dropShrink * stepPulse;
        const sry = (isKO || isCorpse ? 8 : isFly ? 5 : 7) * totalScale * (dir === 'up' || dir === 'down' ? Math.max(0.95, aspectY) : Math.min(1.04, aspectY)) * dropShrink * stepPulse;
        const sAlpha = isFly ? 0.18 : isCorpse ? 0.22 : 0.32 * dropShrink;
        const sh = getOrBuildShadowSprite(srx, sry, sAlpha);
        ctx.drawImage(sh.canvas, Math.round(cx - sh.cx), Math.round(baseY + 12 * aySc - sh.cy));
      }

      // 2. Chọn Frame cốt lõi từ Lazy Offscreen Sprite Sheet (hoặc hook drawLive cho model v1.8.9 nâng cao)
      const isAirModel = !!(spec && spec.habitat === 'air') || !!(model && (model.isFly || model.habitat === 'air'));
      let palette = tf.palette || resolvePalette(spec, entity);
      if (isAirModel && (palette.landed !== !isFly || palette.isFly !== !!isFly)) {
        palette = Object.assign({}, palette, { landed: !isFly, isFly: !!isFly });
      }
      const sheetEntry = (tf.sheetEntry && tf.palette === palette)
        ? tf.sheetEntry
        : getOrBuildSheet(model, palette);
      const frameIdx = resolveFrameIndex(sheetEntry, tf);
      const fAlpha = (entity && entity.hitFlash > 0.005) ? Math.min(0.85, (entity.hitFlash / 0.12) * 0.85) : 0;
      const yOff = (typeof tf.yOff === 'number') ? tf.yOff : ((inWater ? 6 : 4) * totalScale);
      const corr = (typeof tf.footCorr === 'number') ? tf.footCorr : 0;

      // 3. Vẽ Sprite từ đúng pivotX/anchorY/rot/scaleX/scaleY + footCorr đã khóa cho cả Yên & Người cưỡi
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(pivotX, anchorY);
      ctx.rotate(rot);
      ctx.scale(scaleX, scaleY);
      if (corr) ctx.translate(0, corr);

      if (typeof model.drawLive === 'function') {
        if (inWater) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(-drawW, -drawH, drawW * 2, drawH * 0.68);
          ctx.clip();
          model.drawLive(ctx, tf, palette, Shading, OrganicMotion, fAlpha);
          ctx.restore();
        } else {
          model.drawLive(ctx, tf, palette, Shading, OrganicMotion, fAlpha);
        }
      } else if (inWater) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-drawW, -drawH, drawW * 2, drawH * 0.68);
        ctx.clip();
        drawSheetCell(ctx, sheetEntry, dir, frameIdx, -drawW / 2, -drawH + yOff, drawW, drawH, fAlpha, isCorpse);
        ctx.restore();
      } else {
        drawSheetCell(ctx, sheetEntry, dir, frameIdx, -drawW / 2, -drawH + yOff, drawW, drawH, fAlpha, isCorpse);
      }
      ctx.restore();

      // Vòng gợn sóng trắng quanh bụng khi thú cạn lội nước
      if (inWater) {
        const rip = 1 + Math.sin(t * 5 + seed) * 0.08;
        ctx.save();
        ctx.strokeStyle = 'rgba(235,252,255,0.82)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 4 * totalScale + waterSinkY, 17 * totalScale * rip, 6 * totalScale * rip, 0, 0, TWO_PI);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Hạt Pixel Nguyên tố bám thân + Mắt Tinh Anh rực + Overlay trạng thái (tắt khi Corpse)
      const fxAnchorY = cy + totalLiftY + waterSinkY + hopY;
      if (!isCorpse) {
        const hasPixelStatus = entity && entity.statusEffects && window.KNG && window.KNG.PixelFxVFX &&
          Object.keys(entity.statusEffects).some(k => entity.statusEffects[k] && (typeof entity.statusEffects[k].timer !== 'number' || entity.statusEffects[k].timer > 0));
        if (palette.elemId && q !== 'low' && !hasPixelStatus) {
          drawElementalBodyFX(ctx, cx, fxAnchorY, drawW, drawH, palette.elemId, t, seed, totalScale);
        }
        if (isMecha && entity && entity.emp > 0 && Math.sin(t * 28 + seed * 5) > -0.25) {
          ctx.save();
          ctx.strokeStyle = '#ff3b5c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          const ey0 = fxAnchorY - drawH * 0.45;
          ctx.moveTo(cx - drawW * 0.28, ey0);
          ctx.lineTo(cx - drawW * 0.08, ey0 - 8 * totalScale);
          ctx.lineTo(cx + drawW * 0.08, ey0 + 6 * totalScale);
          ctx.lineTo(cx + drawW * 0.26, ey0 - 4 * totalScale);
          ctx.stroke();
          ctx.restore();
        }
        const headPt = Engine.getAnchor({ x: cx, y: fxAnchorY, scale: baseScale, isElite, isBaby }, spec, 'headAnchor', dir);
        if (isElite && !isKO) {
          drawEliteEyeGlint(ctx, headPt.x, headPt.y, dir, t, totalScale, palette.elemId, organic.blink.isBlinking);
        } else if (isCuteForm && !isKO && !isMecha) {
          drawCuteEyeCatchlight(ctx, headPt.x, headPt.y, dir, t, totalScale, organic.blink.isBlinking, isBaby);
        }
        if (isDizzy) drawDizzyStars(ctx, headPt.x, headPt.y, t, totalScale);
        if (isKO) drawSleepZzz(ctx, headPt.x, headPt.y, t, totalScale, isMecha);
        if (isAlert && !isKO) drawAlertMark(ctx, headPt.x, headPt.y, totalScale);
        if (isRoaring) drawRoarWaves(ctx, headPt.x, headPt.y, entity.roarT, palette.accent);
        if (entity && entity.statusEffects && window.KNG && window.KNG.PixelFxVFX) {
          window.KNG.PixelFxVFX.drawStatusOverlay(ctx, entity, cx, fxAnchorY + 6 * totalScale, t, totalScale);
        }
        if (isEating) {
          const mouthPt = Engine.getAnchor({ x: cx, y: fxAnchorY, scale: baseScale, isElite, isBaby }, spec, 'mouthAnchor', dir);
          drawFeedHearts(ctx, mouthPt.x, mouthPt.y, t, totalScale);
        }
      }

      return true;
    },

    /**
     * Đường cong tấn công sinh học 3 pha:
     * 1) Lấy đà (Anticipation: t trong 0.72..1.0) -> co người kéo lùi
     * 2) Bùng lực (Strike: t trong 0.26..0.72) -> lao mạnh & giãn cơ theo hướng đòn
     * 3) Giật hồi (Recoil: t trong 0.0..0.26) -> giật ngược giảm chấn êm về tư thế cân bằng
     */
    getAnatomicalTransform(entity, spec, totalScale) {
      const sc = totalScale || 1;
      const out = {
        dx: 0,
        dy: 0,
        rot: 0,
        scaleX: 1,
        scaleY: 1,
        phase: 'idle',
        anticipation: 0,
        strike: 0,
        recoil: 0
      };
      if (!entity || !(entity.lungeT > 0)) return out;

      const t = clamp(entity.lungeT, 0, 1);
      const ang = entity.lungeAng || 0;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const fx = ca >= 0 ? 1 : -1;
      const style = entity.attackStyle || (window.KNG.getAttackStyle && window.KNG.getAttackStyle(spec)) || 'bite_crunch';

      // Tách 3 pha chuẩn sinh học (lungeT đếm ngược từ 1.0 về 0.0)
      const isAnticipation = t > 0.72;
      const isStrike = t > 0.26 && t <= 0.72;
      const ant = isAnticipation ? smoothstep((1 - t) / 0.28) : 0;
      const str = isStrike ? Math.sin(((t - 0.26) / 0.46) * Math.PI) : 0;
      const rec = (!isAnticipation && !isStrike) ? Math.sin((t / 0.26) * Math.PI) * (t / 0.26) : 0;

      out.phase = isAnticipation ? 'anticipation' : isStrike ? 'strike' : 'recoil';
      out.anticipation = ant;
      out.strike = str;
      out.recoil = rec;

      if (style === 'bite_crunch') {
        if (isAnticipation) {
          out.dx = -ca * 7 * ant * sc;
          out.dy = -sa * 4.5 * ant * sc;
          out.scaleX = 1 - 0.08 * ant;
          out.scaleY = 1 + 0.07 * ant;
          out.rot = -0.15 * fx * ant;
        } else if (isStrike) {
          out.dx = ca * 21 * str * sc;
          out.dy = sa * 14.5 * str * sc;
          out.scaleX = 1 + 0.14 * str;
          out.scaleY = 1 - 0.06 * str;
          out.rot = 0.09 * fx * str;
        } else {
          // Giật lực hồi về sau cú đớp
          out.dx = -ca * 4.5 * rec * sc;
          out.dy = -sa * 3.0 * rec * sc;
          out.scaleX = 1 - 0.05 * rec;
          out.scaleY = 1 + 0.05 * rec;
          out.rot = -0.06 * fx * rec;
        }
      } else if (style === 'tail_whip') {
        if (isAnticipation) {
          out.rot = -0.24 * fx * ant;
          out.scaleX = 1 - 0.06 * ant;
          out.scaleY = 1 + 0.05 * ant;
        } else if (isStrike) {
          const swing = Math.sin(((t - 0.26) / 0.46) * TWO_PI);
          out.rot = swing * 0.44;
          out.scaleX = 1 + 0.10 * str;
          out.scaleY = 1 - 0.07 * str;
        } else {
          out.rot = 0.10 * fx * rec;
          out.scaleX = 1 - 0.04 * rec;
          out.scaleY = 1 + 0.04 * rec;
        }
      } else if (style === 'horn_ram') {
        if (isAnticipation) {
          out.dx = -ca * 8.5 * ant * sc;
          out.dy = -sa * 5.5 * ant * sc;
          out.scaleX = 1 - 0.10 * ant;
          out.scaleY = 1 + 0.09 * ant;
          out.rot = -0.12 * fx * ant;
        } else if (isStrike) {
          out.dx = ca * 28 * str * sc;
          out.dy = sa * 20 * str * sc;
          out.scaleX = 1 + 0.12 * str;
          out.scaleY = 1 - 0.13 * str;
          out.rot = 0.11 * fx * str;
        } else {
          out.dx = -ca * 5.5 * rec * sc;
          out.dy = -sa * 4.0 * rec * sc;
          out.scaleX = 1 - 0.06 * rec;
          out.scaleY = 1 + 0.06 * rec;
          out.rot = -0.07 * fx * rec;
        }
      } else if (style === 'claw_smash') {
        if (isAnticipation) {
          out.dy = -11 * ant * sc;
          out.scaleY = 1 + 0.18 * ant;
          out.scaleX = 1 - 0.08 * ant;
          out.rot = -0.14 * fx * ant;
        } else if (isStrike) {
          out.dx = ca * 11 * str * sc;
          out.dy = 4.5 * str * sc;
          out.scaleY = 1 - 0.14 * str;
          out.scaleX = 1 + 0.12 * str;
          out.rot = 0.08 * fx * str;
        } else {
          out.dy = -3.0 * rec * sc;
          out.scaleY = 1 + 0.06 * rec;
          out.scaleX = 1 - 0.04 * rec;
        }
      } else if (style === 'sting_peck') {
        if (isAnticipation) {
          out.dx = -ca * 6 * ant * sc;
          out.dy = -sa * 4 * ant * sc;
          out.scaleX = 1 - 0.09 * ant;
          out.scaleY = 1 + 0.06 * ant;
        } else if (isStrike) {
          out.dx = ca * 23 * str * sc;
          out.dy = sa * 16.5 * str * sc;
          out.scaleX = 1 + 0.17 * str;
          out.scaleY = 1 - 0.07 * str;
        } else {
          out.dx = -ca * 4.0 * rec * sc;
          out.dy = -sa * 3.0 * rec * sc;
          out.scaleX = 1 - 0.05 * rec;
          out.scaleY = 1 + 0.04 * rec;
        }
      } else if (style === 'mecha_strike') {
        if (isAnticipation) {
          out.dx = ca * 3.5 * ant * sc;
          out.dy = sa * 2.5 * ant * sc;
          out.scaleX = 1 + 0.04 * ant;
          out.scaleY = 1 - 0.03 * ant;
        } else if (isStrike) {
          // Phản lực giật nòng mạnh khi khai hỏa
          out.dx = -ca * 11 * str * sc;
          out.dy = -sa * 8.5 * str * sc;
          out.scaleX = 1 - 0.08 * str;
          out.scaleY = 1 + 0.06 * str;
        } else {
          out.dx = ca * 2.5 * rec * sc;
          out.dy = sa * 2.0 * rec * sc;
          out.scaleX = 1 + 0.03 * rec;
          out.scaleY = 1 - 0.02 * rec;
        }
      }

      return out;
    },

    getSpeciesProportionScale
  };

  // ========= BẢNG CHUẨN HÓA TỶ LỆ KÍCH THƯỚC TRUNG TÂM (v2.1.5) =========
  const SPECIES_PROPORTION_SCALE = {
    // Nhóm Tí Hon (0.62 - 0.72): nhỏ hơn người chơi rõ rệt
    compy: 0.62,
    dodo: 0.64,
    coelacanth: 0.65,
    lava_beetle: 0.70,
    recon_drone: 0.72,
    // Nhóm Nhỏ (0.88 - 1.05)
    dilo: 0.88,
    pachy: 0.90,
    giant_frog: 0.92,
    swamp_spider: 0.92,
    giant_beaver: 0.92,
    raptor: 0.96,
    electric_ray: 0.96,
    deinonychus: 0.98,
    terror_bird: 0.98,
    chrono_raptor: 1.00,
    cyber_ptera: 1.00,
    sabertooth: 1.02,
    emperor_scorp: 1.02,
    giant_turtle: 1.04,
    parasaur: 1.05,
    // Nhóm Trung Bình (1.05 - 1.18)
    elk: 1.05,
    pteranodon: 1.06,
    unicorn: 1.08,
    doedicurus: 1.08,
    ankylosaurus: 1.10,
    stego: 1.12,
    carno: 1.12,
    kirin: 1.12,
    mecha_stego: 1.14,
    triceratops: 1.14,
    cave_bear: 1.14,
    sarco: 1.14,
    woolly_rhino: 1.14,
    argentavis: 1.14,
    cerberus: 1.15,
    aether_trike: 1.16,
    allosaurus: 1.16,
    griffin: 1.16,
    rock_drake: 1.16,
    crystal_drake: 1.18,
    megalodon: 1.16,
    plesiosaur: 1.16,
    phoenix: 1.16,
    mammoth: 1.18,
    mecha_megalodon: 1.18,
    // Nhóm Đỉnh Săn Mồi & Khổng Lồ (1.18 - 1.30)
    therizinosaurus: 1.20,
    trex: 1.24,
    spinosaurus: 1.26,
    mecha_spino: 1.26,
    fire_drake: 1.26,
    ice_wyvern: 1.26,
    magma_wyvern: 1.30,
    glacier_wyvern: 1.30,
    quetzal: 1.26,
    aether_rex: 1.28,
    roc: 1.28,
    mosasaurus: 1.28,
    tusoteuthis: 1.30,
    // Siêu Khổng Lồ (1.32 - 1.45)
    giganotosaurus: 1.34,
    diplodocus: 1.36,
    brontosaurus: 1.42,
    brachiosaurus: 1.45,
    // 5 Siêu Boss (1.30 - 1.45)
    boss_arachne: 1.30,
    boss_wendigo: 1.34,
    boss_ignis_rex: 1.38,
    boss_leviathan: 1.40,
    boss_chronos_prime: 1.45
  };

  function getSpeciesProportionScale(specOrId) {
    const id = typeof specOrId === 'string'
      ? specOrId
      : (specOrId && (specOrId.id || specOrId.creatureId));
    if (id && SPECIES_PROPORTION_SCALE[id] !== undefined) {
      return SPECIES_PROPORTION_SCALE[id];
    }
    return 1.0;
  }

  Engine.SPECIES_PROPORTION_SCALE = SPECIES_PROPORTION_SCALE;
  window.KNG.ModelEngine = Engine;
  window.KNG.getAnatomicalTransform = Engine.getAnatomicalTransform;
  window.KNG.SPECIES_PROPORTION_SCALE = SPECIES_PROPORTION_SCALE;
  window.KNG.getSpeciesProportionScale = getSpeciesProportionScale;
})();