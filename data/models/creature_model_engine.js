/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Mobile-First HD Pixel Art Creature Model Engine (v2)
 * Đặt file tại: data/models/creature_model_engine.js (load TRƯỚC các file model_<id>.js và js/render.js)
 *
 * Kiến trúc tối ưu cho Mobile 16:9 (60FPS, chống tràn RAM Safari/Chrome Mobile):
 * - Lazy Offscreen Sprite Sheet: Chỉ bake canvas khi loài thực sự vào vùng camera.
 * - Chia sẻ 1 Sprite Sheet gốc cho mọi cá thể cùng loài & cùng bảng màu (LRU cache tối đa 20 sheet).
 * - Chỉ bake các frame cốt lõi (idle, walk, attack, ko_down, [fly/swim]), còn trạng thái phụ
 *   (thở, rình mồi crouch, gầm roar, choáng dizzy, nhai ăn, wake_up, corpse tối 30%, hit-flash)
 *   xử lý bằng transform & procedural FX nhẹ -> tiết kiệm ~70% RAM.
 *
 * Cập nhật đồ họa HD Pixel Art (Bỏ hoàn toàn vòng hào quang tròn aura):
 * - Nguyên tố: Bảng màu vằn cơ thể đặc trưng + 2-4 hạt Pixel sắc nét bám trên thân
 *   (Hỏa: vân dung nham + tàn lửa bay lên; Băng: vảy sương + hạt băng rơi;
 *    Lôi: tia sét zíc-zắc 1px chớp dọc lưng; Độc: đốm dạ quang + giọt/bong bóng độc).
 * - Tinh Anh [★]: Tỷ lệ to 1.35x + mắt phát sáng rực (không vẽ vòng tròn dưới chân).
 */
(function () {
  'use strict';

  window.KNG = window.KNG || {};
  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const MAX_CACHED_SHEETS = 20; // Giới hạn RAM Mobile (~4-6MB VRAM cho toàn bộ sprite sheet)
  const SHEET_CACHE = new Map();

  // Scratch canvas tái sử dụng cho Hit-Flash trắng / Corpse tối 30% (tránh cấp phát mỗi frame)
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
   * Tạo bảng màu động theo biến thể (Tự nhiên / Đột biến / Nguyên tố Hỏa-Băng-Lôi-Độc / Tinh Anh / Giới tính)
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

    // Bảng màu vằn cơ thể đặc trưng cho 4 hệ Nguyên tố (thay thế hoàn toàn vòng aura tròn)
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

    // Mắt phát sáng rực cho Tinh Anh (hoặc lõi xanh cho Mecha)
    const eyeCol = isElite
      ? (elemId === 'ice' ? '#7ef7ff' : elemId === 'poison' ? '#8aff42' : '#ff3b30')
      : (spec && spec.mecha ? '#00f7ff' : '#12141c');

    return {
      key: `${base}_${accent}_${elemId || 'nat'}_${isElite ? 'el' : 'nm'}_${gender}`,
      base,
      dark,
      deep,
      light,
      belly,
      accent,
      accentDark: shadeHex(accent, 0.74),
      accentLight: shadeHex(accent, 1.24),
      outline: '#0b0d12',
      eye: eyeCol,
      eyeWhite: isElite ? '#fff2a6' : '#f8fafc',
      elemId,
      isElite,
      gender
    };
  }

  /**
   * Phủ vân/đốm nguyên tố sắc nét lên thân pixel (chỉ vẽ đè lên pixel thân có sẵn, không lem ra ngoài)
   */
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
        // Chỉ tác động lên pixel nội thất thân (không phải nền trong suốt)
        if (d[i + 3] < 200) continue;
        // Giữ nguyên mắt & chi tiết trắng sáng
        if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) continue;

        let hit = false;
        if (elemId === 'fire') {
          // Vân nứt dung nham chéo nhẹ trên lưng/thân
          hit = ((x + y) % 9 === 0) && (y > 14 && y < 34) && ((x * 3 + y) % 5 < 2);
        } else if (elemId === 'ice') {
          // Vảy sương giá sắc nét dọc rìa trên cơ thể
          const aboveEmpty = d[((y - 1) * w + x) * 4 + 3] < 20;
          hit = aboveEmpty && (x % 3 !== 0);
        } else if (elemId === 'lightning') {
          // Vệt mạch điện mảnh 1px dọc sống lưng
          hit = ((x * 2 - y) % 11 === 0) && (y > 12 && y < 32);
        } else if (elemId === 'poison') {
          // Đốm dạ quang 2px rải đều trên lưng/hông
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
   * Viền đen 1px sắc nét (4 hướng trực giao) — tách bạch 100% trên màn hình điện thoại 6 inch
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

    for (let r = 0; r < DIRS.length; r++) {
      const dir = DIRS[r];
      for (let c = 0; c < frames.length; c++) {
        const frameName = frames[c];
        cctx.clearRect(0, 0, fw, fh);
        cctx.save();
        modelDef.drawFrame(cctx, dir, frameName, palette, px);
        cctx.restore();
        if (palette.elemId) applyElementalBodyMarkings(cell, palette);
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

  // ========= 2-4 HẠT PIXEL NGUYÊN TỐ BÁM THÂN & MẮT TINH ANH (KHÔNG AURA TRÒN) =========
  function drawElementalBodyFX(ctx, cx, cy, drawW, drawH, elemId, t, seed, sc) {
    if (!elemId) return;
    ctx.save();
    const bodyY = cy - drawH * 0.32;
    const spreadX = drawW * 0.28;

    if (elemId === 'fire') {
      // Hỏa: 3-4 tàn lửa pixel sắc nét bay lên từ thân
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
      // Băng: 3-4 hạt tinh thể băng/tuyết pixel rơi chậm bám quanh thân
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.95 + seed * 1.3 + i * 0.26) % 1;
        const ix = cx + Math.cos(i * 2.1 + seed + ph * 2.5) * spreadX;
        const iy = bodyY - drawH * 0.28 + ph * (drawH * 0.56);
        const rx = Math.round(ix);
        const ry = Math.round(iy);
        ctx.fillStyle = i % 2 === 0 ? '#e8fcff' : '#47e4ff';
        ctx.fillRect(rx, ry, 2, 2);
        if (i === 0) {
          // Tinh thể chữ thập 1px nhỏ
          ctx.fillRect(rx - 1, ry, 4, 1);
          ctx.fillRect(rx, ry - 1, 1, 4);
        }
      }
    } else if (elemId === 'lightning') {
      // Lôi: 1-2 tia sét zíc-zắc 1px chớp dọc sống lưng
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
        // 2 hạt tia điện 2px lóe trắng ở đầu tia
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(boltX + step * 2), Math.round(boltY + step * 0.3), 2, 2);
        ctx.fillRect(Math.round(boltX + step * 3.1), Math.round(boltY - step * 0.7), 2, 2);
      }
    } else if (elemId === 'poison') {
      // Độc: 3-4 giọt/bong bóng độc dạ quang nổi lên bám thân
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

  function drawEliteEyeGlint(ctx, hx, hy, dir, t, sc, elemId) {
    if (dir === 'up') return; // Quay lưng không thấy mắt
    ctx.save();
    const pulse = 0.72 + 0.28 * Math.sin(t * 9);
    const col = elemId === 'ice' ? '#7ef7ff' : elemId === 'poison' ? '#8aff42' : '#ff3b30';
    const core = '#fff7c2';
    const ex = Math.round(hx + (dir === 'left' ? -2 * sc : dir === 'right' ? 2 * sc : 0));
    const ey = Math.round(hy + 5 * sc);

    ctx.globalAlpha = pulse;
    if (dir === 'down') {
      // Hai tia mắt rực đối xứng khi nhìn chính diện
      for (const ox of [-4 * sc, 4 * sc]) {
        const x = Math.round(ex + ox);
        ctx.fillStyle = col;
        ctx.fillRect(x - 2, ey, 5, 1);
        ctx.fillRect(x, ey - 1, 1, 3);
        ctx.fillStyle = core;
        ctx.fillRect(x, ey, 1, 1);
      }
    } else {
      // Tia lóe mắt sắc 1px khi nhìn ngang
      ctx.fillStyle = col;
      ctx.fillRect(ex - 3, ey, 7, 1);
      ctx.fillRect(ex, ey - 2, 1, 5);
      ctx.fillStyle = core;
      ctx.fillRect(ex, ey, 2, 1);
    }
    ctx.restore();
  }

  // ========= PROCEDURAL FX TRẠNG THÁI (CHOÁNG, XỈU, ĂN, GẦM, CẢNH BÁO) =========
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

  // ========= API CHÍNH CHO RENDER.JS & TOUCH/ANCHOR =========
  const Engine = {
    px,
    shadeHex,
    mixHex,
    resolvePalette,
    MODEL_ID_ALIASES,
    resolveModelId,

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
      const normSc = (window.KNG.getSpeciesNormalizedScale && s) ? window.KNG.getSpeciesNormalizedScale(s, (model && model.displayH) || 56) : ((entity && entity.scale) || 1);
      const eliteMul = entity && entity.isElite ? 1.25 : 1.0;
      const babyMul = entity && entity.isBaby ? 0.72 : 1.0;
      return Math.round(baseR * normSc * eliteMul * babyMul);
    },

    getAnchor(entity, spec, anchorName, dir) {
      const s = spec || (entity && entity.spec);
      const mid = s && resolveModelId(s.id);
      const model = mid && window.CUSTOM_CREATURE_MODELS[mid];
      const d = dir || (entity && entity.dir) || 'right';
      const normSc = (window.KNG.getSpeciesNormalizedScale && s) ? window.KNG.getSpeciesNormalizedScale(s, (model && model.displayH) || 56) : ((entity && entity.scale) || 1);
      const sc = normSc * (entity && entity.isElite ? 1.25 : 1) * (entity && entity.isBaby ? 0.72 : 1);
      const map = model && model[anchorName];
      const pt = (map && (map[d] || map.right)) || { x: 0, y: -16 };
      return {
        x: (entity ? entity.x : 0) + pt.x * sc,
        y: (entity ? entity.y : 0) + pt.y * sc
      };
    },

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

      const baseScale = window.KNG.getSpeciesNormalizedScale ? window.KNG.getSpeciesNormalizedScale(spec, model.displayH || 56) : ((entity && entity.scale) || 1);
      const eliteScale = isElite ? 1.25 : 1.0;
      const babyScale = isBaby ? 0.70 : 1.0;
      const totalScale = baseScale * eliteScale * babyScale;
      const drawW = Math.round((model.displayW || 56) * totalScale);
      const drawH = Math.round((model.displayH || 56) * totalScale);

      const atkTf = Engine.getAnatomicalTransform(entity, spec, totalScale);
      const dropZ = (entity && entity.dropZ) || 0;
      // Single source of truth for flying lift & water sink (never double-apply!)
      const totalLiftY = (typeof opts.externalFlyLift === 'number')
        ? opts.externalFlyLift
        : (isFly ? (-32 * totalScale + Math.sin(t * 5.2 + seed) * 6) : 0);
      const waterSinkY = Number(opts.waterSinkY) || 0;
      const hopY = (isBaby && entity && entity.imprintHopT > 0) ? -Math.abs(Math.sin(t * 14)) * 10 : 0;
      const walkBounce = (isMoving && !isFly && !inWater && !opts.inWater) ? -Math.abs(Math.sin(t * 10 + seed)) * 2.5 : 0;
      const bodyBobY = hopY + walkBounce;

      const baseX = (opts.x !== undefined ? opts.x : (entity ? entity.x : 0));
      const baseY = (opts.y !== undefined ? opts.y : (entity ? entity.y : 0));
      const cx = baseX + atkTf.dx;
      const cy = baseY + atkTf.dy;

      let scaleX = 1.0;
      let scaleY = 1.0;
      let rot = 0;
      let shakeX = 0;

      if (!isCorpse && isKO) {
        const slowBreath = Math.sin(t * 2.1 + seed) * 0.045;
        scaleX = 1.0 + slowBreath * 0.5;
        scaleY = 1.0 - slowBreath;
        if (isEating) scaleX += Math.abs(Math.sin(t * 16)) * 0.05;
      } else if (!isCorpse) {
        const breath = Math.sin(t * 3.2 + seed) * 0.032;
        scaleX = 1.0 - breath * 0.45;
        scaleY = 1.0 + breath;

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
        if (entity && entity.hitFlash > 0) rot += (dir === 'left' ? 0.12 : -0.12);
        if (isBaby) { scaleX *= 1.08; scaleY *= 0.96; }
        scaleX *= atkTf.scaleX;
        scaleY *= atkTf.scaleY;
        rot += atkTf.rot;
      }

      const pivotX = cx + shakeX;
      const anchorY = cy + 12 * totalScale + totalLiftY + waterSinkY + bodyBobY - dropZ;

      // Exact spine-locked saddle transform derived through the SAME body matrix (no wobble, no lag!)
      const sadMap = model.saddleAnchor || model.anchors && model.anchors.saddleAnchor;
      const rawSad = (sadMap && (sadMap[dir] || sadMap.right)) || { x: 0, y: -Math.round((model.displayH || 56) * 0.42) };
      const isFrontBack = (dir === 'up' || dir === 'down');
      const localSadX = isFrontBack ? 0 : (rawSad.x * totalScale);
      const downBackShift = dir === 'down' ? (-3 * totalScale) : 0;
      const localSadY = (rawSad.y - 12) * totalScale + downBackShift;
      const sScaledX = localSadX * scaleX;
      const sScaledY = localSadY * scaleY;
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const saddleX = pivotX + (sScaledX * cs - sScaledY * sn);
      const saddleY = anchorY + (sScaledX * sn + sScaledY * cs);

      return {
        model, mid, spec, dir, t, seed,
        isCorpse, isKO, isWakeUp, isCrouching, isAttacking, isRoaring, isAlert, isEating,
        isBaby, isElite, isMecha, isFly, isMoving, inWater, isDizzy,
        baseScale, totalScale, drawW, drawH,
        baseX, baseY, cx, cy, pivotX, anchorY,
        totalLiftY, waterSinkY, bodyBobY, hopY, walkBounce, dropZ,
        scaleX, scaleY, rot, shakeX,
        saddle: {
          x: saddleX,
          y: saddleY,
          rot,
          scaleX: (dir === 'down' ? 0.58 : (dir === 'up' ? 0.62 : 1.0)) * totalScale * (dir === 'left' ? -1 : 1),
          scaleY: totalScale,
          viewMode: dir === 'down' ? 'front' : (dir === 'up' ? 'back' : 'side')
        }
      };
    },

    drawCreatureHeadOverlay(ctx, entity, opts) {
      const tf = (entity && entity._lockedBodyTf) || Engine.computeBodyTransform(entity, opts);
      if (!ctx || !tf || tf.dir !== 'down' || tf.isKO || tf.isCorpse) return false;
      const palette = resolvePalette(tf.spec, entity);
      const sheetEntry = getOrBuildSheet(tf.model, palette);
      if (!sheetEntry) return false;
      let frameIdx = 0;
      if (tf.isAttacking) {
        frameIdx = sheetEntry.frames.indexOf('attack');
        if (frameIdx < 0) frameIdx = 0;
      } else if (tf.isMoving) {
        const step = Math.floor(tf.t * (tf.isCrouching ? 5 : 8.5) + tf.seed) % 2;
        frameIdx = step === 0 ? sheetEntry.frames.indexOf('walk_a') : sheetEntry.frames.indexOf('walk_b');
        if (frameIdx < 0) frameIdx = 0;
      }
      const fAlpha = (entity && entity.hitFlash > 0.005) ? Math.min(0.85, (entity.hitFlash / 0.12) * 0.85) : 0;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(tf.pivotX, tf.anchorY);
      ctx.rotate(tf.rot);
      ctx.scale(tf.scaleX, tf.scaleY);
      // Clip ONLY top front head/neck/crest/horns band so head overlaps front of saddle naturally
      ctx.beginPath();
      ctx.rect(-tf.drawW * 0.55, -tf.drawH + 2 * tf.totalScale, tf.drawW * 1.1, tf.drawH * 0.44);
      ctx.clip();
      drawSheetCell(ctx, sheetEntry, 'down', frameIdx, -tf.drawW / 2, -tf.drawH + 4 * tf.totalScale, tf.drawW, tf.drawH, fAlpha, false);
      ctx.restore();
      return true;
    },

    drawCreatureTailOverlay(ctx, entity, opts) {
      const tf = (entity && entity._lockedBodyTf) || Engine.computeBodyTransform(entity, opts);
      if (!ctx || !tf || tf.dir !== 'up' || tf.isKO || tf.isCorpse) return false;
      const palette = resolvePalette(tf.spec, entity);
      const sheetEntry = getOrBuildSheet(tf.model, palette);
      if (!sheetEntry) return false;
      let frameIdx = 0;
      if (tf.isAttacking) {
        frameIdx = sheetEntry.frames.indexOf('attack');
        if (frameIdx < 0) frameIdx = 0;
      } else if (tf.isMoving) {
        const step = Math.floor(tf.t * (tf.isCrouching ? 5 : 8.5) + tf.seed) % 2;
        frameIdx = step === 0 ? sheetEntry.frames.indexOf('walk_a') : sheetEntry.frames.indexOf('walk_b');
        if (frameIdx < 0) frameIdx = 0;
      }
      const fAlpha = (entity && entity.hitFlash > 0.005) ? Math.min(0.85, (entity.hitFlash / 0.12) * 0.85) : 0;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(tf.pivotX, tf.anchorY);
      ctx.rotate(tf.rot);
      ctx.scale(tf.scaleX, tf.scaleY);
      // Clip rear tail / raised wing band so it renders cleanly behind the rider when moving UP
      ctx.beginPath();
      ctx.rect(-tf.drawW * 0.55, -tf.drawH * 0.36, tf.drawW * 1.1, tf.drawH * 0.42);
      ctx.clip();
      drawSheetCell(ctx, sheetEntry, 'up', frameIdx, -tf.drawW / 2, -tf.drawH + 4 * tf.totalScale, tf.drawW, tf.drawH, fAlpha, false);
      ctx.restore();
      return true;
    },

    drawLockedSaddle(ctx, tf, spec) {
      if (!ctx || !tf || !tf.saddle) return;
      const s = tf.saddle;
      const isM = !!(spec && spec.mecha);
      const saddleColor = isM ? '#2b3e52' : '#6e4323';
      const trimColor = isM ? '#2ae8ff' : '#c9974c';
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(s.x, s.y);
      if (s.rot) ctx.rotate(s.rot);
      if (s.viewMode === 'front' || s.viewMode === 'back') {
        const hw = Math.max(5, Math.round(13 * Math.abs(s.scaleX || s.scaleY * 0.58)));
        const hh = Math.max(4, Math.round(6 * s.scaleY));
        ctx.fillStyle = '#0b0d12';
        ctx.fillRect(-hw - 1, -hh, (hw + 1) * 2, hh + 3);
        ctx.fillStyle = saddleColor;
        ctx.fillRect(-hw, -hh + 1, hw * 2, hh + 1);
        ctx.fillStyle = trimColor;
        if (s.viewMode === 'back') ctx.fillRect(-hw + 2, -hh - 1, (hw - 2) * 2, 2);
        else ctx.fillRect(-3, -hh + 1, 6, 2);
      } else {
        const flip = s.scaleX < 0 ? -1 : 1;
        ctx.scale(flip, 1);
        const sc = s.scaleY;
        ctx.fillStyle = '#0b0d12';
        ctx.fillRect(Math.round(-11 * sc), Math.round(-6 * sc), Math.round(22 * sc), Math.round(9 * sc));
        ctx.fillStyle = saddleColor;
        ctx.fillRect(Math.round(-9 * sc), Math.round(-5 * sc), Math.round(18 * sc), Math.round(6 * sc));
        ctx.fillStyle = trimColor;
        ctx.fillRect(Math.round(-10 * sc), Math.round(-7 * sc), Math.round(4 * sc), Math.round(3 * sc));
        ctx.fillRect(Math.round(6 * sc), Math.round(-6 * sc), Math.round(3 * sc), Math.round(3 * sc));
      }
      ctx.restore();
    },

    render(ctx, entity, opts) {
      const tf = Engine.computeBodyTransform(entity, opts);
      if (!tf) return false;
      if (entity) entity._lockedBodyTf = tf;

      const { model, spec, dir, t, seed, isCorpse, isKO, isAttacking, isRoaring, isAlert, isEating, isElite, isMecha, isFly, isMoving, inWater, isDizzy, baseScale, totalScale, drawW, drawH, cx, cy, baseY, pivotX, anchorY, totalLiftY, waterSinkY, hopY, dropZ, scaleX, scaleY, rot } = tf;
      const q = (opts && opts.quality) || 'high';
      const isBaby = tf.isBaby;

      // 1. Bóng đổ 2.5D (giữ nguyên trên mặt đất khi dropZ > 0)
      if (!(opts && opts.skipShadow)) {
        const dropShrink = Math.max(0.55, 1 - dropZ * 0.008);
        const srx = (isKO || isCorpse ? 21 : isFly ? 12 : 17) * totalScale * dropShrink;
        const sry = (isKO || isCorpse ? 8 : isFly ? 5 : 7) * totalScale * dropShrink;
        ctx.fillStyle = `rgba(0,0,0,${isFly ? 0.17 : isCorpse ? 0.22 : 0.30 * dropShrink})`;
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 12 * totalScale, srx, sry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Chọn Frame cốt lõi từ Lazy Offscreen Sprite Sheet (kèm bảng màu & vân nguyên tố)
      const palette = resolvePalette(spec, entity);
      const sheetEntry = getOrBuildSheet(model, palette);
      let frameIdx = 0;
      if (isCorpse || isKO) {
        frameIdx = sheetEntry.frames.indexOf('ko_down');
        if (frameIdx < 0) frameIdx = sheetEntry.frames.length - 1;
      } else if (isAttacking) {
        frameIdx = sheetEntry.frames.indexOf('attack');
        if (frameIdx < 0) frameIdx = 0;
      } else if (isMoving) {
        const step = Math.floor(t * (tf.isCrouching ? 5 : 8.5) + seed) % 2;
        frameIdx = step === 0 ? sheetEntry.frames.indexOf('walk_a') : sheetEntry.frames.indexOf('walk_b');
        if (frameIdx < 0) frameIdx = 0;
      } else {
        const blink = ((t * 1.15 + seed) % 3.6) > 3.35;
        frameIdx = blink ? 1 : 0;
      }

      // 3. Vẽ Sprite từ đúng pivotX/anchorY/rot/scaleX/scaleY đã khóa cho cả Yên & Người
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(pivotX, anchorY);
      ctx.rotate(rot);
      ctx.scale(scaleX, scaleY);

      const fAlpha = (entity && entity.hitFlash > 0.005) ? Math.min(0.85, (entity.hitFlash / 0.12) * 0.85) : 0;
      if (inWater) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-drawW, -drawH, drawW * 2, drawH * 0.68);
        ctx.clip();
        drawSheetCell(ctx, sheetEntry, dir, frameIdx, -drawW / 2, -drawH + 6 * totalScale, drawW, drawH, fAlpha, isCorpse);
        ctx.restore();
      } else {
        drawSheetCell(ctx, sheetEntry, dir, frameIdx, -drawW / 2, -drawH + 4 * totalScale, drawW, drawH, fAlpha, isCorpse);
      }
      ctx.restore();

      // Vòng gợn sóng trắng quanh bụng khi thú cạn lội nước
      if (inWater) {
        const rip = 1 + Math.sin(t * 5 + seed) * 0.08;
        ctx.save();
        ctx.strokeStyle = 'rgba(235,252,255,0.82)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 4 * totalScale + waterSinkY, 17 * totalScale * rip, 6 * totalScale * rip, 0, 0, Math.PI * 2);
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
          drawEliteEyeGlint(ctx, headPt.x, headPt.y, dir, t, totalScale, palette.elemId);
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

    getAnatomicalTransform(entity, spec, totalScale) {
      const sc = totalScale || 1;
      const out = { dx: 0, dy: 0, rot: 0, scaleX: 1, scaleY: 1 };
      if (!entity || !(entity.lungeT > 0)) return out;
      const t = Math.max(0, Math.min(1, entity.lungeT));
      const ang = entity.lungeAng || 0;
      const fx = Math.cos(ang) >= 0 ? 1 : -1;
      const style = entity.attackStyle || (window.KNG.getAttackStyle && window.KNG.getAttackStyle(spec)) || 'bite_crunch';
      if (style === 'bite_crunch') {
        if (t > 0.72) {
          const w = (1 - t) / 0.28;
          out.dx = -Math.cos(ang) * 6 * w * sc;
          out.dy = -Math.sin(ang) * 4 * w * sc;
          out.rot = -0.14 * fx * w;
        } else {
          const p = Math.sin((t / 0.72) * Math.PI);
          out.dx = Math.cos(ang) * 20 * p * sc;
          out.dy = Math.sin(ang) * 14 * p * sc;
          out.scaleX = 1 + 0.12 * p;
          out.scaleY = 1 - 0.04 * p;
          out.rot = 0.08 * fx * p;
        }
      } else if (style === 'tail_whip') {
        const s = Math.sin(t * Math.PI * 2);
        const env = Math.sin(t * Math.PI);
        out.rot = s * 0.42;
        out.scaleX = 1 + 0.08 * env;
        out.scaleY = 1 - 0.06 * env;
      } else if (style === 'horn_ram') {
        const p = Math.sin(t * Math.PI);
        out.dx = Math.cos(ang) * 28 * p * sc;
        out.dy = Math.sin(ang) * 20 * p * sc;
        out.scaleY = 1 - 0.12 * p;
        out.scaleX = 1 + 0.10 * p;
        out.rot = 0.10 * fx * p;
      } else if (style === 'claw_smash') {
        if (t > 0.55) {
          const r = (1 - t) / 0.45;
          out.dy = -10 * r * sc;
          out.scaleY = 1 + 0.18 * r;
          out.scaleX = 1 - 0.06 * r;
          out.rot = -0.12 * fx * r;
        } else {
          const p = Math.sin((t / 0.55) * Math.PI);
          out.dx = Math.cos(ang) * 10 * p * sc;
          out.dy = 4 * p * sc;
          out.scaleY = 1 - 0.12 * p;
          out.scaleX = 1 + 0.10 * p;
        }
      } else if (style === 'sting_peck') {
        const p = Math.sin(t * Math.PI);
        out.dx = Math.cos(ang) * 22 * p * sc;
        out.dy = Math.sin(ang) * 16 * p * sc;
        out.scaleX = 1 + 0.16 * p;
        out.scaleY = 1 - 0.06 * p;
      } else if (style === 'mecha_strike') {
        const p = Math.sin(t * Math.PI);
        out.dx = -Math.cos(ang) * 10 * p * sc;
        out.dy = -Math.sin(ang) * 8 * p * sc;
        out.scaleX = 1 - 0.06 * p;
        out.scaleY = 1 + 0.04 * p;
      }
      return out;
    }
  };

  window.KNG.ModelEngine = Engine;
  window.KNG.getAnatomicalTransform = Engine.getAnatomicalTransform;
})();