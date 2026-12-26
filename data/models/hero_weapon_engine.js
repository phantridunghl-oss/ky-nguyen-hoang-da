/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — HERO, MODULAR ARMOR & 360° WEAPON ENGINE (v1.8.9)
 * Đường dẫn: data/models/hero_weapon_engine.js
 * --------------------------------------------------------------------------
 * Chuẩn HD Pixel Art 2.5D Tự Nhiên & Sống Động (120–240FPS+):
 *  - Lưới chuẩn 48x48 (FOOT_X = 24, FOOT_Y = 44, SADDLE_Y = 34)
 *  - Đổ bóng thể tích 3 sắc độ (Base -> Mid-Shadow -> Rim Highlight)
 *  - Tách chi xa tối hơn 20% (Depth Darkening) & viền 1px sắc nét
 *  - 0% ctx.shadowBlur (Offscreen Canvas + Pre-baked Part/Frame Cache)
 *  - Hệ thống Giáp Rời 6 Slot chuẩn ARK (head, chest, hands, legs, feet, offhand)
 *    tương thích ngược 100% với armorId cũ và model_hero_1..4 / model_armors / model_weapons
 *  - Động học 4 vị tướng: nhịp thở, chớp/liếc mắt, tóc/áo bay, bước chạy vòng cung,
 *    và vung chém / bắn giật lực 3 pha (Windup -> Strike/Recoil -> Recovery) xoay 360°
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const HERO_MODELS = (global.CUSTOM_HERO_MODELS = global.CUSTOM_HERO_MODELS || {});
  const ARMOR_MODELS = (global.CUSTOM_ARMOR_MODELS = global.CUSTOM_ARMOR_MODELS || {});
  const WEAPON_MODELS = (global.CUSTOM_WEAPON_MODELS = global.CUSTOM_WEAPON_MODELS || {});

  const VERSION = '1.8.9';
  const GRID = 48;
  const FOOT_X = 24;
  const FOOT_Y = 44;
  const ART_FOOT_Y = 39;
  const SADDLE_Y = 34;
  const MAX_CACHE_ENTRIES = 640;
  const ARMOR_SLOTS = Object.freeze(['head', 'chest', 'hands', 'legs', 'feet', 'offhand']);
  const OUTLINE_RGBA = [16, 14, 24, 255]; // #100e18 sắc nét, tự nhiên hơn đen tuyền

  // ------------------------------------------------------------------------
  // 1. BỘ TIỆN ÍCH MÀU SẮC CÓ CACHE (0 GC TRONG GAME LOOP)
  // ------------------------------------------------------------------------
  const _colorCache = new Map();

  function clamp255(v) {
    return v < 0 ? 0 : v > 255 ? 255 : v | 0;
  }

  function parseHex(hex) {
    if (typeof hex !== 'string' || hex.charCodeAt(0) !== 35) return null;
    let h = hex.slice(1);
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    if (h.length !== 6) return null;
    const n = parseInt(h, 16);
    if (Number.isNaN(n)) return null;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHex(r, g, b) {
    return (
      '#' +
      ((1 << 24) | (clamp255(r) << 16) | (clamp255(g) << 8) | clamp255(b))
        .toString(16)
        .slice(1)
    );
  }

  function shiftHex(hex, mult, add) {
    const key = hex + '|' + mult + '|' + add;
    const cached = _colorCache.get(key);
    if (cached !== undefined) return cached;
    const rgb = parseHex(hex);
    if (!rgb) return hex;
    const out = rgbToHex(
      Math.round(rgb[0] * mult + add),
      Math.round(rgb[1] * mult + add),
      Math.round(rgb[2] * mult + add)
    );
    if (_colorCache.size > 1024) _colorCache.clear();
    _colorCache.set(key, out);
    return out;
  }

  function darkenHex(hex, factor) {
    return shiftHex(hex, factor == null ? 0.8 : factor, 0);
  }

  function lightenHex(hex, amount) {
    const a = amount == null ? 28 : amount;
    return shiftHex(hex, 1, a);
  }

  // Tạo bộ 3 sắc độ chuẩn thể tích: Rim Highlight -> Base -> Mid-Shadow -> Deep Shadow
  function makeToneRamp(baseHex, isFarLimb) {
    const base = isFarLimb ? darkenHex(baseHex, 0.8) : baseHex;
    return {
      rim: lightenHex(base, isFarLimb ? 16 : 30),
      base: base,
      mid: darkenHex(base, 0.78),
      deep: darkenHex(base, 0.58)
    };
  }

  // ------------------------------------------------------------------------
  // 2. BỘ VẼ PIXEL ART HD 2.5D (PX) — 0% shadowBlur, 100% SẮC NÉT
  // ------------------------------------------------------------------------
  const PX = {
    GRID: GRID,
    FOOT_X: FOOT_X,
    FOOT_Y: FOOT_Y,
    ART_FOOT_Y: ART_FOOT_Y,
    SADDLE_Y: SADDLE_Y,
    darkenHex: darkenHex,
    lightenHex: lightenHex,
    makeToneRamp: makeToneRamp,

    // Tách chi xa tối hơn đúng 20%
    farColor: function (hex) {
      return darkenHex(hex, 0.8);
    },

    rect: function (ctx, x, y, w, h, color) {
      if (!color || w <= 0 || h <= 0) return;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    },

    dot: function (ctx, x, y, color) {
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    },

    hline: function (ctx, x, y, len, color) {
      if (!color || len <= 0) return;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(len), 1);
    },

    vline: function (ctx, x, y, len, color) {
      if (!color || len <= 0) return;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), 1, Math.round(len));
    },

    // Khối hộp đổ bóng 3 sắc độ chuẩn tương thích ngược
    shadedBox: function (ctx, x, y, w, h, cLight, cMid, cDark) {
      const rx = Math.round(x);
      const ry = Math.round(y);
      const rw = Math.round(w);
      const rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      ctx.fillStyle = cMid;
      ctx.fillRect(rx, ry, rw, rh);
      if (cLight) {
        ctx.fillStyle = cLight;
        ctx.fillRect(rx, ry, rw, 1);
        if (rh > 2) ctx.fillRect(rx, ry, 1, rh - 1);
      }
      if (cDark) {
        ctx.fillStyle = cDark;
        if (rh > 1) ctx.fillRect(rx, ry + rh - 1, rw, 1);
        if (rw > 1) ctx.fillRect(rx + rw - 1, ry + 1, 1, Math.max(1, rh - 1));
      }
    },

    // Khối bo góc đổ bóng 3 sắc độ + điểm sáng specular
    shadedRound: function (ctx, x, y, w, h, cLight, cMid, cDark, cSpec) {
      const rx = Math.round(x);
      const ry = Math.round(y);
      const rw = Math.round(w);
      const rh = Math.round(h);
      if (rw <= 2 || rh <= 2) {
        this.shadedBox(ctx, rx, ry, rw, rh, cLight, cMid, cDark);
        return;
      }
      ctx.fillStyle = cMid;
      ctx.fillRect(rx + 1, ry, rw - 2, rh);
      ctx.fillRect(rx, ry + 1, rw, rh - 2);
      if (cLight) {
        ctx.fillStyle = cLight;
        ctx.fillRect(rx + 1, ry, rw - 2, 1);
        ctx.fillRect(rx, ry + 1, 1, Math.max(1, rh - 3));
      }
      if (cDark) {
        ctx.fillStyle = cDark;
        ctx.fillRect(rx + 1, ry + rh - 1, rw - 2, 1);
        ctx.fillRect(rx + rw - 1, ry + 2, 1, Math.max(1, rh - 3));
      }
      if (cSpec) {
        ctx.fillStyle = cSpec;
        ctx.fillRect(rx + 1, ry + 1, 1, 1);
      }
    },

    // Khối thể tích v1.8.9: tự động sinh Base -> Mid-Shadow -> Rim Highlight + tùy chọn chi xa (-20%)
    volumetricBox: function (ctx, x, y, w, h, baseHex, opts) {
      const o = opts || {};
      const ramp = makeToneRamp(baseHex, !!o.isFarLimb);
      const rx = Math.round(x);
      const ry = Math.round(y);
      const rw = Math.round(w);
      const rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;

      ctx.fillStyle = ramp.base;
      ctx.fillRect(rx, ry, rw, rh);

      // Mid-Shadow cạnh phải và dưới
      if (rw >= 3) {
        ctx.fillStyle = ramp.mid;
        ctx.fillRect(rx + rw - Math.min(2, rw - 1), ry + 1, Math.min(2, rw - 1), Math.max(1, rh - 1));
      }
      if (rh >= 3) {
        ctx.fillStyle = ramp.mid;
        ctx.fillRect(rx + 1, ry + rh - 2, Math.max(1, rw - 1), 1);
      }
      // Deep shadow viền đáy
      ctx.fillStyle = ramp.deep;
      ctx.fillRect(rx, ry + rh - 1, rw, 1);
      if (rw >= 2) ctx.fillRect(rx + rw - 1, ry + 1, 1, Math.max(1, rh - 1));

      // Rim Highlight phía nguồn sáng (trên-trái)
      if (!o.noRim) {
        ctx.fillStyle = o.rimHex || ramp.rim;
        ctx.fillRect(rx, ry, Math.max(1, rw - 1), 1);
        if (rh >= 3) ctx.fillRect(rx, ry + 1, 1, Math.max(1, rh - 2));
      }
    },

    // Vẽ chi (tay/chân) tự động tối 20% nếu là chi xa
    volumetricLimb: function (ctx, x, y, w, h, baseHex, isFarLimb) {
      this.volumetricBox(ctx, x, y, w, h, baseHex, { isFarLimb: !!isFarLimb });
    },

    // Dither 2x2 nhẹ cho vải, lông thú, chuyển sắc da
    ditherPatch: function (ctx, x, y, w, h, colorA, colorB) {
      const rx = Math.round(x);
      const ry = Math.round(y);
      const rw = Math.round(w);
      const rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      ctx.fillStyle = colorA;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = colorB;
      for (let py = 0; py < rh; py++) {
        for (let px = (py & 1); px < rw; px += 2) {
          ctx.fillRect(rx + px, ry + py, 1, 1);
        }
      }
    },

    // Phát sáng pixel sắc nét (thay thế hoàn toàn ctx.shadowBlur)
    rimGlowPixel: function (ctx, x, y, w, h, coreHex, haloHex) {
      const rx = Math.round(x);
      const ry = Math.round(y);
      const rw = Math.round(w);
      const rh = Math.round(h);
      if (haloHex) {
        ctx.fillStyle = haloHex;
        ctx.fillRect(rx - 1, ry, rw + 2, rh);
        ctx.fillRect(rx, ry - 1, rw, rh + 2);
      }
      ctx.fillStyle = coreHex;
      ctx.fillRect(rx, ry, rw, rh);
    },

    // Mắt sống động: hỗ trợ chớp mắt + liếc mắt theo hướng ngắm/chuyển động
    drawEye: function (ctx, x, y, irisCol, blink, isProfile, glanceX, glanceY) {
      const rx = Math.round(x);
      const ry = Math.round(y);
      if (blink) {
        ctx.fillStyle = '#261a16';
        ctx.fillRect(rx, ry + 1, isProfile ? 2 : 3, 1);
        return;
      }
      const gx = glanceX ? (glanceX > 0 ? 1 : -1) : 0;
      const gy = glanceY ? (glanceY > 0 ? 1 : -1) : 0;
      if (isProfile) {
        ctx.fillStyle = '#f6f8ff';
        ctx.fillRect(rx, ry, 2, 2);
        ctx.fillStyle = irisCol || '#1c2430';
        ctx.fillRect(rx + (gx < 0 ? 0 : 1), ry + (gy < 0 ? 0 : 0), 1, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx, ry, 1, 1);
      } else {
        ctx.fillStyle = '#f6f8ff';
        ctx.fillRect(rx, ry, 3, 2);
        const pupilX = rx + 1 + (gx !== 0 ? gx : 0);
        const clampedX = pupilX < rx ? rx : pupilX > rx + 2 ? rx + 2 : pupilX;
        ctx.fillStyle = irisCol || '#1c2430';
        ctx.fillRect(clampedX, ry + (gy > 0 ? 1 : 0), 1, gy > 0 ? 1 : 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx, ry, 1, 1);
      }
    },

    // Đường thẳng Bresenham sắc nét 1px
    line: function (ctx, x0, y0, x1, y1, color) {
      if (!color) return;
      ctx.fillStyle = color;
      let ix0 = Math.round(x0);
      let iy0 = Math.round(y0);
      const ix1 = Math.round(x1);
      const iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0);
      const dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1;
      const sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;
      while (true) {
        ctx.fillRect(ix0, iy0, 1, 1);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = err << 1;
        if (e2 > -dy) {
          err -= dy;
          ix0 += sx;
        }
        if (e2 < dx) {
          err += dx;
          iy0 += sy;
        }
      }
    }
  };

  // ------------------------------------------------------------------------
  // 3. OFFSCREEN CANVAS & PRE-BAKED OUTLINE PIPELINE (0 ALLOCATION/FRAME)
  // ------------------------------------------------------------------------
  let _rawCanvas = null;
  let _rawCtx = null;
  let _flashCanvas = null;
  let _flashCtx = null;

  function createOffscreenCanvas(w, h) {
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    if (typeof OffscreenCanvas !== 'undefined') {
      return new OffscreenCanvas(w, h);
    }
    return null;
  }

  function ensureRawCanvas() {
    if (!_rawCanvas) {
      _rawCanvas = createOffscreenCanvas(GRID, GRID);
      if (_rawCanvas) {
        _rawCtx = _rawCanvas.getContext('2d', { willReadFrequently: true });
        if (_rawCtx) _rawCtx.imageSmoothingEnabled = false;
      }
    }
    if (_rawCtx) _rawCtx.clearRect(0, 0, GRID, GRID);
    return _rawCtx;
  }

  function ensureFlashCanvas(w, h) {
    if (!_flashCanvas || _flashCanvas.width < w || _flashCanvas.height < h) {
      _flashCanvas = createOffscreenCanvas(Math.max(w, GRID), Math.max(h, GRID));
      if (_flashCanvas) {
        _flashCtx = _flashCanvas.getContext('2d');
        if (_flashCtx) _flashCtx.imageSmoothingEnabled = false;
      }
    }
    if (_flashCtx) _flashCtx.clearRect(0, 0, _flashCanvas.width, _flashCanvas.height);
    return _flashCanvas;
  }

  // Áp viền 1px sắc nét bằng thao tác trực tiếp trên ImageData (nhanh, không dùng shadowBlur)
  function applyCrispOutline(srcCanvas) {
    const outCanvas = createOffscreenCanvas(GRID, GRID);
    if (!outCanvas) return srcCanvas;
    const octx = outCanvas.getContext('2d');
    if (!octx) return srcCanvas;
    octx.imageSmoothingEnabled = false;

    const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!sctx || typeof sctx.getImageData !== 'function') {
      octx.drawImage(srcCanvas, 0, 0);
      return outCanvas;
    }

    const srcData = sctx.getImageData(0, 0, GRID, GRID);
    const s = srcData.data;
    const dstData = octx.createImageData(GRID, GRID);
    const d = dstData.data;

    const oR = OUTLINE_RGBA[0];
    const oG = OUTLINE_RGBA[1];
    const oB = OUTLINE_RGBA[2];
    const oA = OUTLINE_RGBA[3];

    for (let y = 0; y < GRID; y++) {
      const rowOff = y * GRID;
      for (let x = 0; x < GRID; x++) {
        const idx = (rowOff + x) << 2;
        if (s[idx + 3] > 20) {
          d[idx] = s[idx];
          d[idx + 1] = s[idx + 1];
          d[idx + 2] = s[idx + 2];
          d[idx + 3] = s[idx + 3];
        } else {
          // Kiểm tra 4 lân cận (4-neighborhood) cho viền pixel 1px sắc gọn
          let touch = false;
          if (x > 0 && s[idx - 1] > 20) touch = true;
          else if (x < GRID - 1 && s[idx + 7] > 20) touch = true;
          else if (y > 0 && s[idx - (GRID << 2) + 3] > 20) touch = true;
          else if (y < GRID - 1 && s[idx + (GRID << 2) + 3] > 20) touch = true;

          if (touch) {
            d[idx] = oR;
            d[idx + 1] = oG;
            d[idx + 2] = oB;
            d[idx + 3] = oA;
          }
        }
      }
    }

    octx.putImageData(dstData, 0, 0);
    return outCanvas;
  }

  function drawSpriteWithTint(ctx, sprite, dx, dy, dw, dh, tintColor, tintAlpha) {
    if (!sprite) return;
    const fc = ensureFlashCanvas(sprite.width, sprite.height);
    if (!fc || !_flashCtx) {
      ctx.drawImage(sprite, dx, dy, dw, dh);
      return;
    }
    _flashCtx.save();
    _flashCtx.globalCompositeOperation = 'source-over';
    _flashCtx.globalAlpha = 1;
    _flashCtx.clearRect(0, 0, sprite.width, sprite.height);
    _flashCtx.drawImage(sprite, 0, 0);
    _flashCtx.globalCompositeOperation = 'source-atop';
    _flashCtx.fillStyle = tintColor;
    _flashCtx.globalAlpha = tintAlpha == null ? 0.65 : tintAlpha;
    _flashCtx.fillRect(0, 0, sprite.width, sprite.height);
    _flashCtx.restore();

    ctx.drawImage(fc, 0, 0, sprite.width, sprite.height, dx, dy, dw, dh);
  }

  // ------------------------------------------------------------------------
  // 4. HỆ THỐNG GIẢI MÃ GIÁP RỜI 6 SLOT (MODULAR ARMOR LOADOUT — CHUẨN ARK)
  // ------------------------------------------------------------------------
  function normalizeArmorId(id) {
    if (!id || id === 'none' || id === 'null') return null;
    return String(id).replace(/_(head|chest|legs|hands|feet)$/, '');
  }

  // Giải mã từ string armorId cũ HOẶC object equipSlots rời thành loadout chuẩn 6 slot
  function resolveArmorLoadout(armorInput, player) {
    const loadout = {
      head: null,
      chest: null,
      hands: null,
      legs: null,
      feet: null,
      offhand: null,
      legacyFullId: null,
      isModular: false
    };

    // Trường hợp 1: truyền thẳng object 6 slot
    if (armorInput && typeof armorInput === 'object') {
      let anySlot = false;
      for (let i = 0; i < ARMOR_SLOTS.length; i++) {
        const s = ARMOR_SLOTS[i];
        const v = normalizeArmorId(armorInput[s]);
        if (v) {
          loadout[s] = v;
          anySlot = true;
        }
      }
      if (anySlot) {
        loadout.isModular = true;
        return loadout;
      }
    }

    // Trường hợp 2: đọc từ player.equipSlots nếu có mảnh giáp rời
    const slots = player && player.equipSlots;
    if (slots && typeof slots === 'object') {
      let hasModularArmor = false;
      for (let i = 0; i < ARMOR_SLOTS.length; i++) {
        const s = ARMOR_SLOTS[i];
        const rawVal = slots[s];
        const id = normalizeArmorId(rawVal && typeof rawVal === 'object' ? rawVal.id : rawVal);
        if (id && (ARMOR_MODELS[id] || id.indexOf('armor_') === 0 || id === 'diving_suit' || s === 'offhand')) {
          loadout[s] = id;
          hasModularArmor = true;
        }
      }
      if (hasModularArmor) {
        loadout.isModular = true;
        // Nếu người chơi đang mặc armorId full-set cũ nhưng chỉ gắn thêm 1-2 món phụ kiện offhand
        const fallbackFull = normalizeArmorId(typeof armorInput === 'string' ? armorInput : player && player.armorId);
        if (fallbackFull && !loadout.head && !loadout.chest && !loadout.hands && !loadout.legs && !loadout.feet) {
          loadout.head = fallbackFull;
          loadout.chest = fallbackFull;
          loadout.hands = fallbackFull;
          loadout.legs = fallbackFull;
          loadout.feet = fallbackFull;
          loadout.legacyFullId = fallbackFull;
        }
        return loadout;
      }
    }

    // Trường hợp 3: tương thích ngược 100% với armorId dạng chuỗi (v1.8.9)
    const strId = normalizeArmorId(typeof armorInput === 'string' ? armorInput : player && player.armorId);
    if (strId) {
      loadout.head = strId;
      loadout.chest = strId;
      loadout.hands = strId;
      loadout.legs = strId;
      loadout.feet = strId;
      loadout.legacyFullId = strId;
    }
    return loadout;
  }

  function serializeLoadoutKey(loadout) {
    if (!loadout) return 'none';
    if (!loadout.isModular && loadout.legacyFullId) return loadout.legacyFullId;
    if (!loadout.head && !loadout.chest && !loadout.hands && !loadout.legs && !loadout.feet && !loadout.offhand) {
      return 'none';
    }
    return (
      (loadout.head || '-') + ',' +
      (loadout.chest || '-') + ',' +
      (loadout.hands || '-') + ',' +
      (loadout.legs || '-') + ',' +
      (loadout.feet || '-') + ',' +
      (loadout.offhand || '-')
    );
  }

  function loadoutHandlesDiveGear(loadout) {
    if (!loadout) return false;
    const headModel = loadout.head ? ARMOR_MODELS[loadout.head] : null;
    const chestModel = loadout.chest ? ARMOR_MODELS[loadout.chest] : null;
    if (headModel && headModel.handlesDiveGear) return true;
    if (chestModel && chestModel.handlesDiveGear) return true;
    if (loadout.head === 'diving_suit' || loadout.chest === 'diving_suit') return true;
    return false;
  }

  // ------------------------------------------------------------------------
  // 5. ĐỘNG HỌC RIG 4 VỊ TƯỚNG (THỞ, CHỚP/LIẾC MẮT, TÓC/ÁO BAY, BƯỚC VÒNG CUNG)
  // ------------------------------------------------------------------------
  function computeRig(pose, dir, frame, extra) {
    const d = dir || 'down';
    const f = ((frame | 0) % 4 + 4) % 4;
    const isSide = d === 'left' || d === 'right';
    const ex = extra || {};

    const dead = pose === 'dead';
    const diving = pose === 'dive';
    const swimming = pose === 'swim';
    const riding = pose === 'ride_saddle';
    const crouch = pose === 'crouch_walk';
    const running = pose === 'run';
    const walking = pose === 'walk';

    // 1. Nhịp thở (Breathing): 0 -> 0 -> 1 -> 0 ở trạng thái idle/crouch
    const breathCycle = [0, 0, 1, 0][f];
    const chestExpand = pose === 'idle' && f === 2 ? 1 : 0;

    // 2. Chớp mắt & liếc mắt tự nhiên
    const blink = !dead && (ex.forceBlink != null ? !!ex.forceBlink : (pose === 'idle' && f === 3));
    const eyeGlanceX = ex.eyeGlanceX != null ? ex.eyeGlanceX : (pose === 'idle' && f === 1 ? (d === 'left' ? -1 : 1) : 0);
    const eyeGlanceY = ex.eyeGlanceY != null ? ex.eyeGlanceY : 0;

    // 3. Bước chạy vòng cung (Arc Stride) & độ nhún thân
    let torsoBob = 0;
    let leanX = 0;
    let legLX = 0;
    let legRX = 0;
    let legLY = 0;
    let legRY = 0;
    let legArcL = 0;
    let legArcR = 0;
    let armLX = 0;
    let armRX = 0;
    let armLY = 0;
    let armRY = 0;
    let capeSway = 0;
    let capeLift = 0;
    let hairSwayX = 0;
    let hairLiftY = 0;

    if (pose === 'idle') {
      torsoBob = breathCycle;
      capeSway = [0, 1, 0, -1][f];
      hairSwayX = [0, 1, 1, 0][f];
    } else if (walking) {
      // Bước đi vòng cung mềm 4 khung
      torsoBob = [0, -1, 0, -1][f];
      legLX = [-2, 0, 2, 0][f];
      legRX = [2, 0, -2, 0][f];
      legArcL = [0, -1, 0, 0][f];
      legArcR = [0, 0, 0, -1][f];
      legLY = legArcL;
      legRY = legArcR;
      armLX = [1, 0, -1, 0][f];
      armRX = [-1, 0, 1, 0][f];
      armLY = [0, -1, 0, 1][f];
      armRY = [0, 1, 0, -1][f];
      capeSway = [-1, -2, -1, 0][f];
      capeLift = [0, 1, 0, 1][f];
      hairSwayX = [-1, -1, 0, -1][f];
      hairLiftY = [0, -1, 0, -1][f];
    } else if (running) {
      // Bước chạy vòng cung mạnh, thân hơi lao tới trước
      torsoBob = [-1, -2, -1, -2][f];
      leanX = isSide ? (d === 'right' ? 1 : -1) : 0;
      legLX = [-3, 0, 3, 1][f];
      legRX = [3, 1, -3, 0][f];
      legArcL = [-1, -2, 0, 0][f];
      legArcR = [0, 0, -1, -2][f];
      legLY = legArcL;
      legRY = legArcR;
      armLX = [2, 0, -2, -1][f];
      armRX = [-2, -1, 2, 0][f];
      armLY = [-1, 0, 1, 0][f];
      armRY = [1, 0, -1, 0][f];
      capeSway = [-2, -3, -2, -3][f];
      capeLift = [1, 2, 1, 2][f];
      hairSwayX = [-2, -2, -1, -2][f];
      hairLiftY = [-1, -2, -1, -1][f];
    } else if (crouch) {
      torsoBob = 3 + [0, 1, 0, 1][f];
      leanX = isSide ? (d === 'right' ? 1 : -1) : 0;
      legLX = [-1, 0, 1, 0][f];
      legRX = [1, 0, -1, 0][f];
      legLY = [0, -1, 0, 0][f];
      legRY = [0, 0, 0, -1][f];
      armLY = 2;
      armRY = 2;
      capeSway = [-1, 0, -1, 0][f];
      hairSwayX = [-1, 0, -1, 0][f];
    } else if (riding) {
      torsoBob = [0, -1, 0, 1][f];
      legLX = -1;
      legRX = 1;
      legLY = -3;
      legRY = -3;
      armLY = -1;
      armRY = -1;
      capeSway = [-2, -3, -2, -1][f];
      capeLift = [1, 2, 1, 1][f];
      hairSwayX = [-2, -2, -1, -2][f];
    } else if (swimming || diving) {
      torsoBob = [0, 1, 0, -1][f];
      legLX = [-2, 1, 2, -1][f];
      legRX = [2, -1, -2, 1][f];
      legLY = [0, -1, 0, 1][f];
      legRY = [0, 1, 0, -1][f];
      armLX = [-2, 0, 2, 0][f];
      armRX = [2, 0, -2, 0][f];
      armLY = [-2, -1, -2, -1][f];
      armRY = [-1, -2, -1, -2][f];
      capeSway = [-2, -1, -2, -3][f];
      capeLift = [2, 1, 2, 2][f];
      hairSwayX = [-2, -1, -2, -1][f];
      hairLiftY = [-1, -2, -1, -2][f];
    }

    const headW = isSide ? 11 : 12;
    const headH = 11;
    const torsoW = isSide ? 9 : 12;
    const torsoH = crouch ? 10 : 12;

    const baseHeadY = (riding ? 7 : 9) + torsoBob;
    const baseTorsoY = baseHeadY + headH - 1;
    const hipY = baseTorsoY + torsoH;
    const footY = riding ? SADDLE_Y : FOOT_Y;

    const headX = Math.round(FOOT_X - headW / 2) + leanX;
    const torsoX = Math.round(FOOT_X - torsoW / 2) + leanX;

    // Neo tay cầm vũ khí, tay phụ (offhand) và neo đeo vũ khí sau lưng
    let handX = FOOT_X + (isSide ? (d === 'right' ? 5 : -5) : 7) + armRX;
    let handY = baseTorsoY + 7 + armRY;
    let offHandX = FOOT_X + (isSide ? (d === 'right' ? -4 : 4) : -7) + armLX;
    let offHandY = baseTorsoY + 7 + armLY;
    const backX = FOOT_X + leanX;
    const backY = baseTorsoY + 5;

    if (d === 'up') {
      handX = FOOT_X + 7 + armRX;
      handY = baseTorsoY + 5 + armRY;
      offHandX = FOOT_X - 7 + armLX;
      offHandY = baseTorsoY + 5 + armLY;
    }

    // Xác định chi gần / chi xa để tách độ sáng 20%
    const farSide = d === 'right' ? 'L' : d === 'left' ? 'R' : 'none';

    return {
      pose: pose,
      dir: d,
      frame: f,
      isSide: isSide,
      headX: headX,
      headY: baseHeadY,
      headW: headW,
      headH: headH,
      torsoX: torsoX,
      torsoY: baseTorsoY,
      torsoW: torsoW,
      torsoH: torsoH,
      hipY: hipY,
      footY: footY,
      leanX: leanX,
      legLY: legLY,
      legRY: legRY,
      legLX: legLX,
      legRX: legRX,
      legArcL: legArcL,
      legArcR: legArcR,
      armLY: armLY,
      armRY: armRY,
      armLX: armLX,
      armRX: armRX,
      breathCycle: breathCycle,
      chestExpand: chestExpand,
      torsoBob: torsoBob,
      capeSway: capeSway,
      capeLift: capeLift,
      hairSwayX: hairSwayX,
      hairLiftY: hairLiftY,
      blink: blink,
      eyeGlanceX: eyeGlanceX,
      eyeGlanceY: eyeGlanceY,
      farSide: farSide,
      crouch: crouch,
      riding: riding,
      swimming: swimming,
      diving: diving,
      dead: dead,
      handX: handX,
      handY: handY,
      offHandX: offHandX,
      offHandY: offHandY,
      backX: backX,
      backY: backY
    };
  }

  // ------------------------------------------------------------------------
  // 6. ĐỘNG HỌC VUNG CHÉM / BẮN GIẬT LỰC 3 PHA (WINDUP -> STRIKE/RECOIL -> RECOVERY)
  // ------------------------------------------------------------------------
  function isRangedWeapon(weapon, weaponModel) {
    if (weaponModel && weaponModel.kind) {
      return weaponModel.kind === 'ranged' || weaponModel.kind === 'bow' || weaponModel.kind === 'gun';
    }
    if (!weapon) return false;
    const t = weapon.type || weapon.kind || '';
    if (t === 'ranged' || t === 'bow' || t === 'gun' || t === 'rifle' || t === 'crossbow') return true;
    const id = weapon.id || '';
    return /bow|xbow|gun|pistol|rifle|shotgun|sniper|cannon|launcher|blowpipe|tranq|railgun/.test(id);
  }

  function computeAttackPhase(player, weapon, weaponModel, time) {
    const out = {
      active: false,
      phaseName: 'none',
      progress: 0,
      swingAngleOffset: 0,
      recoilPx: 0,
      bodyLeanX: 0,
      muzzleFlash: 0,
      trailAlpha: 0,
      isRanged: isRangedWeapon(weapon, weaponModel)
    };
    if (!player) return out;

    const atkCd = player.atkCd || 0;
    if (atkCd <= 0.001) return out;

    // Ước lượng tổng chu kỳ đòn đánh từ cooldown vũ khí hoặc mặc định 0.36s
    const maxCd = Math.max(
      0.16,
      (weapon && (weapon.cd || weapon.cooldown || (weapon.fireRate ? 1 / weapon.fireRate : 0))) || 0.36
    );
    const p = Math.max(0, Math.min(1, 1 - atkCd / maxCd));
    out.active = true;
    out.progress = p;

    if (out.isRanged) {
      // Súng / Cung: Pha 1 Chuẩn bị & bóp cò (0..0.15) -> Pha 2 Giật lùi & Chớp nòng (0.15..0.50) -> Pha 3 Thu hồi (0.50..1.0)
      if (p < 0.15) {
        const k = p / 0.15;
        out.phaseName = 'windup';
        out.recoilPx = -1.2 * k;
        out.muzzleFlash = k;
        out.bodyLeanX = -0.5 * k;
      } else if (p < 0.5) {
        const k = (p - 0.15) / 0.35;
        const kick = Math.sin(k * Math.PI);
        out.phaseName = 'strike';
        out.recoilPx = 5.5 * kick;
        out.swingAngleOffset = -0.18 * kick;
        out.muzzleFlash = Math.max(0, 1 - k * 2.2);
        out.bodyLeanX = -1.5 * kick;
      } else {
        const k = (p - 0.5) / 0.5;
        out.phaseName = 'recovery';
        out.recoilPx = 1.4 * (1 - k);
        out.swingAngleOffset = -0.05 * (1 - k);
      }
    } else {
      // Cận chiến: Pha 1 Lấy đà Windup (0..0.24) -> Pha 2 Vung chém Strike (0.24..0.58) -> Pha 3 Thu thế Recovery (0.58..1.0)
      if (p < 0.24) {
        const k = p / 0.24;
        const ease = k * k;
        out.phaseName = 'windup';
        out.swingAngleOffset = -1.15 * ease;
        out.recoilPx = -2.0 * ease;
        out.bodyLeanX = -1.2 * ease;
      } else if (p < 0.58) {
        const k = (p - 0.24) / 0.34;
        // Chém quét mượt từ -1.15 rad sang +1.25 rad
        const ease = 1 - Math.pow(1 - k, 3);
        out.phaseName = 'strike';
        out.swingAngleOffset = -1.15 + 2.4 * ease;
        out.recoilPx = 2.5 * Math.sin(k * Math.PI);
        out.bodyLeanX = 2.0 * Math.sin(k * Math.PI);
        out.trailAlpha = Math.sin(k * Math.PI) * 0.78;
      } else {
        const k = (p - 0.58) / 0.42;
        out.phaseName = 'recovery';
        out.swingAngleOffset = 1.25 * (1 - k);
        out.bodyLeanX = 0.6 * (1 - k);
      }
    }
    return out;
  }

  // Vệt chém pixel 2.5D sắc nét (0% shadowBlur)
  function drawMeleeSlashArc(ctx, cx, cy, angle, scale, alpha, weapon) {
    if (alpha <= 0.05) return;
    const radius = Math.round(16 * scale);
    const tint = (weapon && weapon.vfxColor) || '#e8f6ff';
    const edgeTint = (weapon && weapon.edgeColor) || '#7dd3fc';
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    // Vẽ vệt cung bằng các ô pixel bậc thang sắc nét
    const steps = 9;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const a = -0.85 + t * 1.45;
      const rOuter = radius + (i % 2);
      const px = Math.round(Math.cos(a) * rOuter);
      const py = Math.round(Math.sin(a) * rOuter);
      const thick = Math.max(2, Math.round((1 - Math.abs(t - 0.55) * 1.4) * 3.5 * scale));
      ctx.fillStyle = edgeTint;
      ctx.fillRect(px - 1, py - 1, thick + 1, thick + 1);
      ctx.fillStyle = tint;
      ctx.fillRect(px, py, Math.max(1, thick - 1), Math.max(1, thick - 1));
    }
    ctx.restore();
  }

  // ------------------------------------------------------------------------
  // 7. MẶC ĐỊNH ĐỒ LẶN KHI GIÁP KHÔNG TỰ XỬ LÝ
  // ------------------------------------------------------------------------
  function drawDefaultDiveOverlay(ctx, rig, loadout) {
    if (rig.dead) return;
    const hx = rig.headX;
    const hy = rig.headY;
    // Kính lặn pixel sắc nét với phản quang
    if (rig.dir === 'up') {
      PX.hline(ctx, hx + 1, hy + 4, rig.headW - 2, '#1f2937');
      return;
    }
    const gx = rig.isSide ? (rig.dir === 'right' ? hx + 5 : hx + 1) : hx + 2;
    const gw = rig.isSide ? 5 : 8;
    PX.shadedBox(ctx, gx, hy + 3, gw, 4, '#93c5fd', '#38bdf8', '#0284c7');
    PX.dot(ctx, gx + 1, hy + 4, '#ffffff');
    // Ống thở
    const snX = rig.dir === 'left' ? hx + 1 : hx + rig.headW - 2;
    PX.vline(ctx, snX, hy - 2, 6, '#facc15');
    PX.dot(ctx, snX, hy - 2, '#fef08a');
  }

  // ------------------------------------------------------------------------
  // 8. LÕI RENDER TỪNG LỚP GIÁP RỜI (MODULAR + TƯƠNG THÍCH NGƯỢC)
  // ------------------------------------------------------------------------
  function renderArmorLayer(phase, ctx, rig, loadout, heroModel) {
    if (!loadout) return;

    // Nếu là full-set cũ và model giáp chưa tách `parts`, gọi trực tiếp drawBack/drawFront/drawEmissive cũ
    if (!loadout.isModular && loadout.legacyFullId) {
      const legacyModel = ARMOR_MODELS[loadout.legacyFullId];
      if (legacyModel && !legacyModel.parts) {
        if (phase === 'back' && typeof legacyModel.drawBack === 'function') {
          legacyModel.drawBack(ctx, rig, PX, heroModel);
        } else if (phase === 'front' && typeof legacyModel.drawFront === 'function') {
          legacyModel.drawFront(ctx, rig, PX, heroModel);
        } else if (phase === 'emissive' && typeof legacyModel.drawEmissive === 'function') {
          legacyModel.drawEmissive(ctx, rig, PX, heroModel);
        }
        return;
      }
    }

    // Thứ tự vẽ lớp chuẩn 2.5D từ dưới lên trên: feet -> legs -> chest -> hands -> head -> offhand
    const drawOrder = ['feet', 'legs', 'chest', 'hands', 'head', 'offhand'];
    const invokedLegacy = Object.create(null);

    for (let i = 0; i < drawOrder.length; i++) {
      const slot = drawOrder[i];
      const armorId = loadout[slot];
      if (!armorId) continue;

      const model = ARMOR_MODELS[armorId];
      if (!model) continue;

      if (model.parts && model.parts[slot]) {
        const part = model.parts[slot];
        if (phase === 'back' && typeof part.drawBack === 'function') {
          part.drawBack(ctx, rig, PX, heroModel, loadout);
        } else if (phase === 'front' && typeof part.drawFront === 'function') {
          part.drawFront(ctx, rig, PX, heroModel, loadout);
        } else if (phase === 'emissive' && typeof part.drawEmissive === 'function') {
          part.drawEmissive(ctx, rig, PX, heroModel, loadout);
        }
      } else if (!invokedLegacy[armorId]) {
        // Fallback an toàn cho model giáp cũ khi người chơi đang phối đồ hỗn hợp
        invokedLegacy[armorId] = true;
        if (phase === 'back' && typeof model.drawBack === 'function') {
          model.drawBack(ctx, rig, PX, heroModel);
        } else if (phase === 'front' && typeof model.drawFront === 'function') {
          model.drawFront(ctx, rig, PX, heroModel);
        } else if (phase === 'emissive' && typeof model.drawEmissive === 'function') {
          model.drawEmissive(ctx, rig, PX, heroModel);
        }
      }
    }
  }

  // ------------------------------------------------------------------------
  // 9. ENGINE CHÍNH: KNG.HeroEngine / HERO_WEAPON_ENGINE
  // ------------------------------------------------------------------------
  const Engine = {
    VERSION: VERSION,
    GRID: GRID,
    FOOT_X: FOOT_X,
    FOOT_Y: FOOT_Y,
    ART_FOOT_Y: ART_FOOT_Y,
    SADDLE_Y: SADDLE_Y,
    ARMOR_SLOTS: ARMOR_SLOTS,
    PX: PX,

    _cache: new Map(),
    _cacheHits: 0,
    _cacheMisses: 0,

    computeRig: computeRig,
    computeAttackPhase: computeAttackPhase,
    resolveArmorLoadout: resolveArmorLoadout,

    registerHero: function (heroId, modelDef) {
      if (!heroId || !modelDef) return;
      HERO_MODELS[heroId] = modelDef;
      this.invalidateHero(heroId);
    },

    registerArmor: function (armorId, armorDef) {
      if (!armorId || !armorDef) return;
      ARMOR_MODELS[armorId] = armorDef;
      this.clearCache();
    },

    // Đăng ký riêng lẻ từng mảnh giáp rời (head/chest/hands/legs/feet/offhand)
    registerArmorPart: function (armorId, slot, partDef) {
      if (!armorId || !slot || !partDef) return;
      if (ARMOR_SLOTS.indexOf(slot) === -1) return;
      const existing = ARMOR_MODELS[armorId] || { id: armorId, parts: {} };
      existing.parts = existing.parts || {};
      existing.parts[slot] = partDef;
      if (partDef.handlesDiveGear) existing.handlesDiveGear = true;
      ARMOR_MODELS[armorId] = existing;
      this.clearCache();
    },

    registerWeapon: function (weaponId, weaponDef) {
      if (!weaponId || !weaponDef) return;
      WEAPON_MODELS[weaponId] = weaponDef;
    },

    hasHero: function (heroId) {
      return !!(heroId && HERO_MODELS[heroId]);
    },

    invalidateHero: function (heroId) {
      if (!heroId) return;
      const prefix = heroId + '|';
      for (const key of this._cache.keys()) {
        if (key.indexOf(prefix) === 0) {
          this._cache.delete(key);
        }
      }
    },

    clearCache: function () {
      this._cache.clear();
    },

    getCacheStats: function () {
      return {
        version: VERSION,
        size: this._cache.size,
        max: MAX_CACHE_ENTRIES,
        hits: this._cacheHits,
        misses: this._cacheMisses,
        heroes: Object.keys(HERO_MODELS).length,
        armors: Object.keys(ARMOR_MODELS).length,
        weapons: Object.keys(WEAPON_MODELS).length
      };
    },

    getBakedFrame: function (heroId, armorInput, pose, dir, frame, diveGear) {
      const heroModel = HERO_MODELS[heroId];
      if (!heroModel) return null;

      const loadout = resolveArmorLoadout(armorInput, null);
      const armorKey = serializeLoadoutKey(loadout);
      const safePose = pose || 'idle';
      const safeDir = dir || 'down';
      const safeFrame = ((frame | 0) % 4 + 4) % 4;
      const gearFlag = diveGear ? 1 : 0;

      const cacheKey = heroId + '|' + armorKey + '|' + safePose + '|' + safeDir + '|' + safeFrame + '|' + gearFlag;
      const cached = this._cache.get(cacheKey);
      if (cached) {
        this._cacheHits++;
        return cached;
      }

      this._cacheMisses++;
      const rctx = ensureRawCanvas();
      if (!rctx) return null;

      const rig = computeRig(safePose, safeDir, safeFrame);
      const headModel = loadout.head ? ARMOR_MODELS[loadout.head] : null;
      const headPart = headModel && headModel.parts ? headModel.parts.head : null;
      const hidesHair = !!(
        (headPart && headPart.hidesHair) ||
        (headModel && headModel.hidesHair)
      );

      // 1. Lớp sau lưng (áo choàng, bình oxy, cánh, vỏ giáp lưng)
      renderArmorLayer('back', rctx, rig, loadout, heroModel);

      // 2. Cơ thể gốc của Tướng (ô giáp nào trống sẽ tự động lộ đúng cơ thể/tóc gốc)
      const heroDrawMeta = {
        armorId: loadout.legacyFullId || loadout.chest || 'none',
        hasArmor: !!(loadout.head || loadout.chest || loadout.hands || loadout.legs || loadout.feet),
        loadout: loadout,
        hidesHair: hidesHair
      };
      if (typeof heroModel.draw === 'function') {
        heroModel.draw(rctx, rig, PX, heroDrawMeta);
      }

      // 3. Lớp giáp trước theo đúng 6 slot rời (feet -> legs -> chest -> hands -> head -> offhand)
      renderArmorLayer('front', rctx, rig, loadout, heroModel);

      // 4. Kính lặn mặc định khi lặn mà chưa mặc bộ giáp lặn chuyên dụng
      if (gearFlag && !loadoutHandlesDiveGear(loadout)) {
        drawDefaultDiveOverlay(rctx, rig, loadout);
      }

      // 5. Viền 1px sắc nét toàn thân (0% shadowBlur)
      const baked = applyCrispOutline(_rawCanvas);

      // 6. Lớp phát sáng (emissive pixel) vẽ đè lên sau viền để lõi Aether/Tek rực rỡ
      const octx = baked && baked.getContext ? baked.getContext('2d') : null;
      if (octx) {
        octx.imageSmoothingEnabled = false;
        renderArmorLayer('emissive', octx, rig, loadout, heroModel);
        if (typeof heroModel.drawEmissive === 'function') {
          heroModel.drawEmissive(octx, rig, PX, heroDrawMeta);
        }
      }

      // Dọn cache FIFO khi chạm ngưỡng
      if (this._cache.size >= MAX_CACHE_ENTRIES) {
        let removed = 0;
        for (const k of this._cache.keys()) {
          this._cache.delete(k);
          removed++;
          if (removed >= 64) break;
        }
      }
      this._cache.set(cacheKey, baked);
      return baked;
    },

    resolvePose: function (player, state) {
      if (!player) return 'idle';
      if ((player.hp != null && player.hp <= 0) || player.dead) return 'dead';
      if (player.isDiving || (state && state.underwater)) return 'dive';
      if (player.isSwimming || player.inWater) return 'swim';
      if (player.riding || player.mountUid || (state && state.mountedPet)) return 'ride_saddle';

      const vx = player.vx || 0;
      const vy = player.vy || 0;
      const speedSq = vx * vx + vy * vy;
      if (player.crouch || player.isCrouching) {
        return speedSq > 4 ? 'crouch_walk' : 'idle';
      }
      if (speedSq > 22000 || player.isSprinting || (player.speedBuff && speedSq > 12000)) {
        return 'run';
      }
      if (speedSq > 25) return 'walk';
      return 'idle';
    },

    resolveFrame: function (pose, player, state, t) {
      if (pose === 'dead') return 0;
      const time = typeof t === 'number' ? t : (state && state.time) || 0;
      switch (pose) {
        case 'run':
          return Math.floor(time * 11.5) & 3;
        case 'walk':
          return Math.floor(time * 7.8) & 3;
        case 'crouch_walk':
          return Math.floor(time * 5.2) & 3;
        case 'ride_saddle':
          return Math.floor(time * 6.5) & 3;
        case 'swim':
        case 'dive':
          return Math.floor(time * 5.8) & 3;
        case 'idle':
        default: {
          // Chu kỳ thở + chớp mắt tự nhiên (khung 3 chớp mắt thoáng qua)
          const cycle = (time * 1.45) % 8;
          if (cycle > 7.55) return 3; // chớp mắt nhanh
          if (cycle > 4.0 && cycle < 6.0) return 2; // hít vào
          if (cycle > 1.8 && cycle < 3.0) return 1; // liếc nhẹ
          return 0;
        }
      }
    },

    getAnchors: function (anchorX, anchorY, scale, pose, dir, frame) {
      const s = scale || 1;
      const rig = computeRig(pose || 'idle', dir || 'down', frame || 0);
      const originY = rig.riding ? SADDLE_Y : ART_FOOT_Y;
      return {
        handX: anchorX + (rig.handX - FOOT_X) * s,
        handY: anchorY + (rig.handY - originY) * s,
        offHandX: anchorX + (rig.offHandX - FOOT_X) * s,
        offHandY: anchorY + (rig.offHandY - originY) * s,
        backX: anchorX + (rig.backX - FOOT_X) * s,
        backY: anchorY + (rig.backY - originY) * s,
        rig: rig
      };
    },

    // Bóng tiếp đất 2.5D nhiều tầng sắc nét (0% shadowBlur)
    drawGroundShadow: function (ctx, x, y, rx, ry, alpha) {
      const a = alpha == null ? 0.34 : alpha;
      const radX = rx || 13;
      const radY = ry || 5;
      ctx.save();
      ctx.fillStyle = 'rgba(12, 14, 22, ' + (a * 0.55).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y), radX, radY, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(12, 14, 22, ' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y), Math.round(radX * 0.72), Math.round(radY * 0.72), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },

    drawDashAfterimage: function (ctx, ag, scale) {
      if (!ag) return false;
      const heroId = ag.heroId || 'hunter';
      if (!HERO_MODELS[heroId]) return false;
      const s = scale || 1.15;
      const loadout = resolveArmorLoadout(ag.equipSlots || ag.armorId, ag);
      const sprite = this.getBakedFrame(
        heroId,
        loadout,
        ag.pose || 'run',
        ag.dir || 'down',
        ag.frame || 0,
        !!ag.diveGear
      );
      if (!sprite) return false;

      const k = ag.life != null && ag.maxLife ? Math.max(0, Math.min(1, ag.life / ag.maxLife)) : (ag.alpha != null ? ag.alpha : 0.6);
      const dw = Math.round(GRID * s);
      const dh = Math.round(GRID * s);
      const agOriginY = (ag.pose === 'ride_saddle') ? SADDLE_Y : ART_FOOT_Y;
      const dx = Math.round((ag.x || 0) - FOOT_X * s);
      const dy = Math.round((ag.y || 0) - agOriginY * s);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = Math.max(0, Math.min(1, k * 0.45));
      drawSpriteWithTint(ctx, sprite, dx, dy, dw, dh, '#5ef2ff', 0.72);
      ctx.restore();
      return true;
    },

    // Vẽ trọn vẹn Tướng + Giáp Rời 6 Slot + Vũ Khí Xoay 360° & Giật Lực 3 Pha
    drawHero: function (ctx, opts) {
      if (!ctx || !opts) return false;
      const player = opts.player;
      const state = opts.state || null;
      const heroId = (player && player.heroId) || opts.heroId || 'hunter';
      if (!HERO_MODELS[heroId]) return false;

      const x = opts.x != null ? opts.x : (player ? player.x : 0);
      const y = opts.y != null ? opts.y : (player ? player.y : 0);
      const scale = opts.scale || 1.15;
      const pose = opts.pose || this.resolvePose(player, state);
      const dir = opts.dir || (player && player.dir) || 'down';
      const time = (state && state.time) || (typeof performance !== 'undefined' ? performance.now() * 0.001 : 0);
      const frame = opts.frame != null ? opts.frame : this.resolveFrame(pose, player, state, time);
      const diveGear = !!(pose === 'dive' || (player && player.isDiving) || (state && state.underwater));

      const loadout = resolveArmorLoadout(opts.armorId || (player && player.equipSlots) || (player && player.armorId), player);
      const sprite = this.getBakedFrame(heroId, loadout, pose, dir, frame, diveGear);
      if (!sprite) return false;

      const weapon = opts.weapon || null;
      const weaponId = (weapon && weapon.id) || (player && player.weaponId) || 'fists';
      const weaponModel = WEAPON_MODELS[weaponId] || null;
      const aimAngle = (player && typeof player.aimAngle === 'number')
        ? player.aimAngle
        : (dir === 'left' ? Math.PI : dir === 'up' ? -Math.PI / 2 : dir === 'down' ? Math.PI / 2 : 0);

      // Động học giật lực 3 pha
      const atk = computeAttackPhase(player, weapon, weaponModel, time);
      const leanShiftX = Math.round(atk.bodyLeanX * scale);

      const anchors = this.getAnchors(x + leanShiftX, y, scale, pose, dir, frame);
      const originY = anchors.rig.riding ? SADDLE_Y : ART_FOOT_Y;

      // 1. Bóng tiếp đất
      if (!opts.skipShadow && pose !== 'dead' && pose !== 'swim' && pose !== 'dive') {
        const shadowScale = pose === 'run' ? 0.92 : 1.0;
        this.drawGroundShadow(ctx, x, y + 1, Math.round(11 * scale * shadowScale), Math.round(4.2 * scale), 0.34);
      }

      const drawWeaponLayer = (isBehindHero) => {
        if (pose === 'dead' || weaponId === 'fists') return;
        const aimUp = Math.sin(aimAngle) < -0.35 || dir === 'up';
        if (isBehindHero !== aimUp) return;

        // Xoay 360° + độ lệch vung chém/giật nòng 3 pha
        const weaponScale = scale * 0.75;
        const finalAngle = aimAngle + atk.swingAngleOffset * (Math.cos(aimAngle) < 0 ? -1 : 1);
        const recoilX = -Math.cos(aimAngle) * atk.recoilPx * weaponScale;
        const recoilY = -Math.sin(aimAngle) * atk.recoilPx * weaponScale;
        const wx = anchors.handX + recoilX;
        const wy = anchors.handY + recoilY;

        // Vệt chém cận chiến 3 pha
        if (!atk.isRanged && atk.trailAlpha > 0.05) {
          drawMeleeSlashArc(ctx, anchors.handX, anchors.handY, finalAngle, weaponScale, atk.trailAlpha, weapon);
        }

        if (weaponModel && typeof weaponModel.draw === 'function') {
          weaponModel.draw(ctx, {
            x: wx,
            y: wy,
            angle: finalAngle,
            scale: weaponScale,
            dir: dir,
            player: player,
            state: state,
            weapon: weapon,
            time: time,
            attackPhase: atk
          });
        } else if (typeof opts.fallbackDrawWeapon === 'function') {
          opts.fallbackDrawWeapon(ctx, wx, wy, finalAngle);
        }
      };

      const drawHolsterLayer = (isBehindHero) => {
        if (!weaponModel || typeof weaponModel.drawHolster !== 'function') return;
        if (pose !== 'ride_saddle' && pose !== 'swim' && pose !== 'dive') return;
        const showInFront = dir === 'up';
        if (isBehindHero === showInFront) return;
        weaponModel.drawHolster(ctx, {
          x: anchors.backX,
          y: anchors.backY,
          scale: scale * 0.75,
          dir: dir,
          weapon: weapon,
          time: time
        });
      };

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // 2. Lớp vũ khí phía sau thân (khi ngắm lên trên)
      drawHolsterLayer(true);
      drawWeaponLayer(true);

      // 3. Vẽ Sprite Tướng + Giáp Rời đã Pre-bake (có hitFlash không dùng shadowBlur)
      const dw = Math.round(GRID * scale);
      const dh = Math.round(GRID * scale);
      const dx = Math.round(x + leanShiftX - FOOT_X * scale);
      const dy = Math.round(y - originY * scale);

      if (player && player.hitFlash > 0) {
        drawSpriteWithTint(ctx, sprite, dx, dy, dw, dh, '#ffffff', Math.min(0.82, player.hitFlash * 2.5));
      } else {
        ctx.drawImage(sprite, dx, dy, dw, dh);
      }

      // 4. Lớp vũ khí phía trước thân
      drawHolsterLayer(false);
      drawWeaponLayer(false);

      ctx.restore();
      return true;
    },

    // Vẽ chân dung Avatar sắc nét cho HUD / Bảng chọn Tướng
    drawAvatar: function (canvas, heroId, armorInput) {
      if (!canvas || !heroId || !HERO_MODELS[heroId]) return false;
      const ctx = canvas.getContext('2d');
      if (!ctx) return false;

      const sprite = this.getBakedFrame(heroId, armorInput, 'idle', 'down', 0, false);
      if (!sprite) return false;

      const w = canvas.width || 64;
      const h = canvas.height || 64;
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Nền gradient nhẹ nhàng tách nhân vật
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Cắt vùng chân dung (8, 4, 32, 32) từ lưới 48x48
      ctx.drawImage(sprite, 8, 4, 32, 32, 0, 0, w, h);
      ctx.restore();
      return true;
    }
  };

  KNG.HeroEngine = Engine;
  global.HERO_WEAPON_ENGINE = Engine;
})(typeof window !== 'undefined' ? window : globalThis);

