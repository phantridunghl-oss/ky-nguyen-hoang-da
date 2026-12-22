/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Mobile-First HD Pixel Art Creature Model Engine
 * Đặt file tại: data/models/creature_model_engine.js (load TRƯỚC các file model_<id>.js và js/render.js)
 *
 * Kiến trúc tối ưu cho Mobile 16:9 (60FPS, chống tràn RAM Safari/Chrome Mobile):
 * - Lazy Offscreen Sprite Sheet: Chỉ bake canvas khi loài thực sự vào vùng camera.
 * - Chia sẻ 1 Sprite Sheet gốc cho mọi cá thể cùng loài & cùng bảng màu (LRU cache tối đa 20 sheet).
 * - Chỉ bake các frame cốt lõi (idle, walk, attack, ko_down, [fly/swim]), còn trạng thái phụ
 *   (thở, rình mồi crouch, gầm roar, choáng dizzy, nhai ăn, wake_up, corpse tối 30%, hit-flash)
 *   xử lý bằng transform & procedural FX nhẹ -> tiết kiệm ~70% RAM.
 */
(function () {
  'use strict';

  window.KNG = window.KNG || {};
  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const MAX_CACHED_SHEETS = 20; // Giới hạn RAM Mobile (~4-6MB VRAM cho toàn bộ sprite sheet)
  const SHEET_CACHE = new Map();

  // Scratch canvas tái sử dụng cho Hit-Flash trắng (tránh cấp phát bộ nhớ mỗi frame)
  const FLASH_CANVAS = document.createElement('canvas');
  FLASH_CANVAS.width = 64;
  FLASH_CANVAS.height = 64;
  const FLASH_CTX = FLASH_CANVAS.getContext('2d');
  FLASH_CTX.imageSmoothingEnabled = false;

  // ========= TIỆN ÍCH MÀU SẮC & PIXEL ART =========
  function hexToRgb(hex) {
    const clean = (hex || '#8f9ea8').replace('#', '');
    const full = clean.length === 3
      ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
      : clean;
    const v = parseInt(full, 16) || 0x8f9ea8;
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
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
    const k = Math.max(0, Math.min(1, ratio));
    return rgbToHex(
      a[0] + (b[0] - a[0]) * k,
      a[1] + (b[1] - a[1]) * k,
      a[2] + (b[2] - a[2]) * k
    );
  }

  /**
   * Tạo bảng màu động theo biến thể (Tự nhiên / Đột biến / Nguyên tố Hỏa-Băng-Lôi-Độc / Giới tính)
   */
  function resolvePalette(spec, entity) {
    let base = (entity && entity.mutationColor) || (spec && spec.color) || '#8f9ea8';
    let accent = (entity && entity.mutationAccent) || (spec && spec.accent) || '#ffe169';
    const elemId = entity && entity.element;
    const elemDef = elemId && window.KNG.ELEMENTS && window.KNG.ELEMENTS[elemId];

    if (elemDef && elemDef.color) {
      base = mixHex(base, elemDef.color, 0.34);
      accent = mixHex(accent, elemDef.color, 0.52);
    }

    const gender = (entity && entity.gender) || 'none';
    if (gender === 'male') {
      accent = shadeHex(accent, 1.08);
    } else if (gender === 'female') {
      base = shadeHex(base, 0.96);
    }

    return {
      key: `${base}_${accent}_${elemId || 'nat'}_${gender}`,
      base,
      dark: shadeHex(base, 0.72),
      deep: shadeHex(base, 0.52),
      light: shadeHex(base, 1.20),
      belly: mixHex(base, '#f5eedc', 0.58),
      accent,
      accentDark: shadeHex(accent, 0.74),
      accentLight: shadeHex(accent, 1.24),
      outline: '#0b0d12',
      eye: spec && spec.mecha ? '#00f7ff' : '#12141c',
      eyeWhite: '#f8fafc',
      elemColor: elemDef ? elemDef.color : null,
      elemGlow: elemDef ? elemDef.glow : null,
      gender
    };
  }

  /**
   * Viền đen 1px sắc nét (4 hướng trực giao) — tách bạch 100% trên màn hình điện thoại 6 inch
   * Cấm dithering vụn; giữ khối pixel phẳng sạch sẽ.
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

  // Tiện ích vẽ pixel nguyên vẹn (làm tròn tọa độ tránh mờ sub-pixel)
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // ========= LAZY OFFSCREEN SPRITE SHEET CACHE (LRU) =========
  const DIRS = ['down', 'up', 'left', 'right'];

  function getOrBuildSheet(modelDef, palette) {
    const cacheKey = `${modelDef.id}::${palette.key}`;
    if (SHEET_CACHE.has(cacheKey)) {
      const hit = SHEET_CACHE.get(cacheKey);
      // Cập nhật thứ tự LRU
      SHEET_CACHE.delete(cacheKey);
      SHEET_CACHE.set(cacheKey, hit);
      return hit;
    }

    // Dọn sheet cũ nhất nếu vượt ngưỡng RAM Mobile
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

    for (let r = 0; r < DIRS.length; r++) {
      const dir = DIRS[r];
      for (let c = 0; c < frames.length; c++) {
        const frameName = frames[c];
        cctx.clearRect(0, 0, fw, fh);
        cctx.save();
        modelDef.drawFrame(cctx, dir, frameName, palette, px);
        cctx.restore();
        applyCrispOutline(cell, palette.outline);
        sctx.drawImage(cell, c * fw, r * fh);
      }
    }

    const entry = { sheet, fw, fh, frames, dirIndex: { down: 0, up: 1, left: 2, right: 3 } };
    SHEET_CACHE.set(cacheKey, entry);
    return entry;
  }

  // ========= VẼ FRAME + HIT-FLASH / CORPSE DARKEN =========
  function drawSheetCell(ctx, entry, dir, frameIdx, dx, dy, dw, dh, hitFlashAlpha, isCorpse) {
    const row = entry.dirIndex[dir] !== undefined ? entry.dirIndex[dir] : 3;
    const col = Math.max(0, Math.min(entry.frames.length - 1, frameIdx));
    const sx = col * entry.fw;
    const sy = row * entry.fh;

    ctx.drawImage(entry.sheet, sx, sy, entry.fw, entry.fh, dx, dy, dw, dh);

    // Chết hẳn (Corpse): phủ tối 30% tách biệt hoàn toàn khỏi Xỉu (KO)
    if (isCorpse) {
      if (FLASH_CANVAS.width !== entry.fw || FLASH_CANVAS.height !== entry.fh) {
        FLASH_CANVAS.width = entry.fw;
        FLASH_CANVAS.height = entry.fh;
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

    // Hit-Flash trắng khi trúng đòn
    if (hitFlashAlpha > 0) {
      if (FLASH_CANVAS.width !== entry.fw || FLASH_CANVAS.height !== entry.fh) {
        FLASH_CANVAS.width = entry.fw;
        FLASH_CANVAS.height = entry.fh;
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

  // ========= PROCEDURAL FX NHẸ CHO MOBILE (KHÔNG TỐN THÊM FRAME) =========
  function drawDizzyStars(ctx, hx, hy, t, sc) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const ang = t * 5.2 + i * ((Math.PI * 2) / 3);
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
      // Thú Cơ Khí trúng EMP: tia điện đỏ/xanh chớp quanh lõi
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
      // Sinh vật thường đang Xỉu / Ngủ: bong bóng Zzz pixel nảy chậm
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
    const prog = 1 - Math.max(0, Math.min(1, roarT));
    ctx.save();
    ctx.strokeStyle = color || '#ffe169';
    ctx.globalAlpha = Math.max(0, 1 - prog);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx, hy, 10 + prog * 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(hx, hy, 5 + prog * 24, 0, Math.PI * 2);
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

  // ========= API CHÍNH CHO RENDER.JS & TOUCH/ANCHOR =========
  const Engine = {
    px,
    shadeHex,
    mixHex,
    resolvePalette,

    hasModel(speciesId) {
      return !!(speciesId && window.CUSTOM_CREATURE_MODELS[speciesId]);
    },

    getModel(speciesId) {
      return speciesId ? window.CUSTOM_CREATURE_MODELS[speciesId] : null;
    },

    /**
     * Bán kính chạm cảm ứng thân thiện Mobile (lớn hơn thân thú ~20-25%)
     */
    getTouchRadius(entity, spec) {
      const s = spec || (entity && entity.spec);
      const model = s && window.CUSTOM_CREATURE_MODELS[s.id];
      const baseR = model ? (model.touchRadius || 32) : 28;
      const eliteMul = entity && entity.isElite ? 1.35 : 1.0;
      const babyMul = entity && entity.isBaby ? 0.78 : 1.0;
      return Math.round(baseR * (entity && entity.scale ? entity.scale : 1) * eliteMul * babyMul);
    },

    /**
     * Tọa độ world của headAnchor / saddleAnchor / mouthAnchor theo 4 hướng
     */
    getAnchor(entity, spec, anchorName, dir) {
      const s = spec || (entity && entity.spec);
      const model = s && window.CUSTOM_CREATURE_MODELS[s.id];
      const d = dir || (entity && entity.dir) || 'right';
      const sc = (entity && entity.scale ? entity.scale : 1) * (entity && entity.isElite ? 1.35 : 1) * (entity && entity.isBaby ? 0.72 : 1);
      const map = model && model[anchorName];
      const pt = (map && (map[d] || map.right)) || { x: 0, y: -16 };
      return {
        x: (entity ? entity.x : 0) + pt.x * sc,
        y: (entity ? entity.y : 0) + pt.y * sc
      };
    },

    /**
     * Render hoàn chỉnh 1 sinh vật đã nâng cấp. Trả về true nếu đã vẽ, false để fallback hình cũ.
     */
    render(ctx, entity, opts) {
      opts = opts || {};
      const spec = opts.spec || (entity && entity.spec);
      if (!spec || !window.CUSTOM_CREATURE_MODELS[spec.id]) return false;

      const model = window.CUSTOM_CREATURE_MODELS[spec.id];
      const t = opts.time || 0;
      const q = opts.quality || 'high';
      const seed = (entity && entity.seed) || ((entity && entity.x ? entity.x * 0.013 : 0));
      const dir = opts.dir || (entity && entity.dir) || ((entity && entity.faceX < 0) ? 'left' : 'right');

      // Trạng thái sinh vật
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

      // Kiểm tra choáng sắp xỉu (Torpor > 75% hoặc EMP > 75%)
      const torporRatio = entity && entity.torpor > 0 ? entity.torpor / (entity.maxTorpor || 100) : 0;
      const empRatio = entity && entity.emp > 0 ? entity.emp / 100 : 0;
      const isDizzy = !isCorpse && !isKO && (torporRatio > 0.75 || empRatio > 0.75);

      // Tỷ lệ hiển thị (Tinh Anh 1.35x, Con non 0.74x)
      const baseScale = (entity && entity.scale) || 1;
      const eliteScale = isElite ? 1.35 : 1.0;
      const babyScale = isBaby ? 0.74 : 1.0;
      const totalScale = baseScale * eliteScale * babyScale;
      const drawW = Math.round((model.displayW || 56) * totalScale);
      const drawH = Math.round((model.displayH || 56) * totalScale);

      // Tọa độ + Lunge tấn công + Bay lượn + Con non nhảy mừng
      const lungeProg = entity && entity.lungeT > 0 ? Math.sin(entity.lungeT * Math.PI) : 0;
      const lungeX = lungeProg ? Math.cos(entity.lungeAng || 0) * lungeProg * 14 * totalScale : 0;
      const lungeY = lungeProg ? Math.sin(entity.lungeAng || 0) * lungeProg * 10 * totalScale : 0;
      const flyOff = isFly ? -32 * totalScale + Math.sin(t * 5.2 + seed) * 6 : 0;
      const hopY = (isBaby && entity && entity.imprintHopT > 0) ? -Math.abs(Math.sin(t * 14)) * 10 : 0;
      const walkBounce = (isMoving && !isFly && !inWater) ? -Math.abs(Math.sin(t * 10 + seed)) * 2.5 : 0;

      const cx = (opts.x !== undefined ? opts.x : entity.x) + lungeX;
      const cy = (opts.y !== undefined ? opts.y : entity.y) + lungeY;

      // 1. Hào quang [★ TINH ANH]
      if (isElite && !isCorpse) {
        ctx.save();
        ctx.strokeStyle = `rgba(255,90,30,${0.62 + 0.30 * Math.sin(t * 6)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 11 * totalScale, 24 * totalScale, 10 * totalScale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,215,75,0.72)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.ellipse(cx, cy + 11 * totalScale, 29 * totalScale, 12 * totalScale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Bóng đổ 2.5D (thu nhỏ & tách xa khi bay, dẹt rộng khi nằm KO/Corpse)
      if (!opts.skipShadow) {
        const srx = (isKO || isCorpse ? 21 : isFly ? 12 : 17) * totalScale;
        const sry = (isKO || isCorpse ? 8 : isFly ? 5 : 7) * totalScale;
        ctx.fillStyle = `rgba(0,0,0,${isFly ? 0.17 : isCorpse ? 0.22 : 0.30})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 12 * totalScale, srx, sry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Hào quang Nguyên tố (Hỏa / Băng / Lôi / Độc)
      const palette = resolvePalette(spec, entity);
      if (palette.elemGlow && !isCorpse && q !== 'low') {
        ctx.fillStyle = palette.elemGlow;
        ctx.beginPath();
        ctx.arc(cx, cy - 8 * totalScale + flyOff, drawW * 0.46, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Chọn Frame cốt lõi từ Lazy Offscreen Sprite Sheet
      const sheetEntry = getOrBuildSheet(model, palette);
      let frameIdx = 0;
      if (isCorpse || isKO) {
        frameIdx = sheetEntry.frames.indexOf('ko_down');
        if (frameIdx < 0) frameIdx = sheetEntry.frames.length - 1;
      } else if (isAttacking) {
        frameIdx = sheetEntry.frames.indexOf('attack');
        if (frameIdx < 0) frameIdx = 0;
      } else if (isMoving) {
        const step = Math.floor(t * (isCrouching ? 5 : 8.5) + seed) % 2;
        frameIdx = step === 0 ? sheetEntry.frames.indexOf('walk_a') : sheetEntry.frames.indexOf('walk_b');
        if (frameIdx < 0) frameIdx = 0;
      } else {
        // Idle: chớp mắt & phe phẩy đuôi nhịp tự nhiên
        const blink = ((t * 1.15 + seed) % 3.6) > 3.35;
        frameIdx = blink ? 1 : 0;
      }

      // 5. Phép biến đổi Procedural nhẹ (Squash & Stretch, thở, rình mồi, choáng, gầm, wake_up)
      let scaleX = 1.0;
      let scaleY = 1.0;
      let rot = 0;
      let shakeX = 0;

      if (isCorpse) {
        // Bất động 100% — không thở, không rung
        scaleX = 1.0;
        scaleY = 1.0;
      } else if (isKO) {
        // Đang Xỉu: bụng vẫn phập phồng thở chậm rõ nhịp
        const slowBreath = Math.sin(t * 2.1 + seed) * 0.045;
        scaleX = 1.0 + slowBreath * 0.5;
        scaleY = 1.0 - slowBreath;
        if (isEating) {
          // Đút thức ăn/Kibble khi KO: miệng nhấp nháy nhai nhẹ
          scaleX += Math.abs(Math.sin(t * 16)) * 0.05;
        }
      } else {
        // Thở nhịp bình thường
        const breath = Math.sin(t * 3.2 + seed) * 0.032;
        scaleX = 1.0 - breath * 0.45;
        scaleY = 1.0 + breath;

        if (isCrouching) {
          scaleX *= 1.12;
          scaleY *= 0.78;
        }
        if (isDizzy) {
          rot += Math.sin(t * 7.5 + seed) * 0.14;
        }
        if (isRoaring) {
          scaleX *= 1.10;
          scaleY *= 1.10;
          rot += (dir === 'left' ? 0.15 : -0.15);
          shakeX += Math.sin(t * 48) * 1.8;
        }
        if (isWakeUp) {
          shakeX += Math.sin(t * 54) * 2.6;
        }
        if (isEating) {
          scaleY *= 0.94 + Math.abs(Math.sin(t * 16)) * 0.08;
        }
        if (entity && entity.hitFlash > 0) {
          rot += (dir === 'left' ? 0.12 : -0.12);
        }
        if (isBaby) {
          // Con non đầu to thân gọn đáng yêu
          scaleX *= 1.08;
          scaleY *= 0.96;
        }
      }

      // 6. Vẽ Sprite (có cắt clip nửa thân dưới + gợn sóng khi thú cạn xuống nước)
      const anchorY = cy + 12 * totalScale + flyOff + hopY + walkBounce;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(cx + shakeX), Math.round(anchorY));
      ctx.rotate(rot);
      ctx.scale(scaleX, scaleY);

      if (inWater) {
        // Clip phần trên mặt nước
        ctx.save();
        ctx.beginPath();
        ctx.rect(-drawW, -drawH, drawW * 2, drawH * 0.68);
        ctx.clip();
        drawSheetCell(ctx, sheetEntry, dir, frameIdx, -drawW / 2, -drawH + 6 * totalScale, drawW, drawH, entity && entity.hitFlash > 0 ? 0.88 : 0, isCorpse);
        ctx.restore();
      } else {
        drawSheetCell(ctx, sheetEntry, dir, frameIdx, -drawW / 2, -drawH + 4 * totalScale, drawW, drawH, entity && entity.hitFlash > 0 ? 0.88 : 0, isCorpse);
      }
      ctx.restore();

      // Vòng gợn sóng trắng quanh bụng khi thú cạn lội nước
      if (inWater) {
        const rip = 1 + Math.sin(t * 5 + seed) * 0.08;
        ctx.save();
        ctx.strokeStyle = 'rgba(235,252,255,0.82)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 4 * totalScale, 17 * totalScale * rip, 6 * totalScale * rip, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Overlay FX gắn chặt vào headAnchor / mouthAnchor (chỉ vẽ khi không phải Corpse)
      if (!isCorpse) {
        const headPt = Engine.getAnchor({ x: cx, y: cy + flyOff + hopY, scale: baseScale, isElite, isBaby }, spec, 'headAnchor', dir);
        if (isDizzy) drawDizzyStars(ctx, headPt.x, headPt.y, t, totalScale);
        if (isKO) drawSleepZzz(ctx, headPt.x, headPt.y, t, totalScale, isMecha);
        if (isAlert && !isKO) drawAlertMark(ctx, headPt.x, headPt.y, totalScale);
        if (isRoaring) drawRoarWaves(ctx, headPt.x, headPt.y, entity.roarT, palette.accent);
        if (isEating) {
          const mouthPt = Engine.getAnchor({ x: cx, y: cy + flyOff + hopY, scale: baseScale, isElite, isBaby }, spec, 'mouthAnchor', dir);
          drawFeedHearts(ctx, mouthPt.x, mouthPt.y, t, totalScale);
        }
      }

      return true;
    }
  };

  window.KNG.ModelEngine = Engine;
})();