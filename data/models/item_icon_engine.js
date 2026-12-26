/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — HD PIXEL ART ITEM ICON ENGINE (v1.8.9)
 * Đường dẫn: data/models/item_icon_engine.js
 * --------------------------------------------------------------------------
 * Chuẩn HD Pixel Art 32x32 / 48x48 (120–240FPS+, 0% ctx.shadowBlur):
 *  - Tương thích 100% với ui_world_icons_hook.js, icons_resources_consumables.js,
 *    icons_weapons_armors_ammo.js và ark_hud_crafting_overhaul.js
 *  - Hỗ trợ viền 1px sắc nét (#100e18), đổ bóng 3 sắc độ (Rim -> Base -> Mid -> Deep)
 *  - 5 khung độ hiếm chuẩn data/items.js: common, uncommon, rare, epic, legendary
 *  - Bổ sung getDefaultRarity(id), huy hiệu nguyên tố/trứng thụ tinh,
 *    và vẽ vật phẩm rơi trên bản đồ (`drawWorldDrop`) có bóng tiếp đất sắc nét.
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const CUSTOM_ICONS = (global.CUSTOM_ITEM_ICONS = global.CUSTOM_ITEM_ICONS || {});

  const VERSION = '1.8.9';
  const SIZE = 32;
  const OUTLINE_RGBA = [16, 14, 24, 255];

  const RARITY_STYLES = {
    common: {
      border: '#94a3b8',
      borderHi: '#cbd5e1',
      borderLo: '#475569',
      bgTop: '#242c3a',
      bgBot: '#131822',
      sparkle: null
    },
    uncommon: {
      border: '#22c55e',
      borderHi: '#86efac',
      borderLo: '#14532d',
      bgTop: '#163024',
      bgBot: '#0c1a14',
      sparkle: '#86efac'
    },
    rare: {
      border: '#38bdf8',
      borderHi: '#bae6fd',
      borderLo: '#0c4a6e',
      bgTop: '#142c44',
      bgBot: '#0a1626',
      sparkle: '#7dd3fc'
    },
    epic: {
      border: '#c084fc',
      borderHi: '#f3e8ff',
      borderLo: '#581c87',
      bgTop: '#2c1842',
      bgBot: '#140b21',
      sparkle: '#e9d5ff'
    },
    legendary: {
      border: '#facc15',
      borderHi: '#fef9c3',
      borderLo: '#854d0e',
      bgTop: '#3d2a10',
      bgBot: '#1c1207',
      sparkle: '#fef08a'
    }
  };

  const ELEMENT_COLORS = {
    fire: { core: '#fb923c', hi: '#fef08a' },
    ice: { core: '#38bdf8', hi: '#e0f2fe' },
    volt: { core: '#c084fc', hi: '#fef08a' },
    venom: { core: '#84cc16', hi: '#ecfccb' },
    aether: { core: '#38f9ff', hi: '#ffffff' }
  };

  // ------------------------------------------------------------------------
  // 1. TIỆN ÍCH MÀU SẮC & BỘ VẼ PIXEL ART `DRAW`
  // ------------------------------------------------------------------------
  function clamp255(v) {
    return v < 0 ? 0 : v > 255 ? 255 : v | 0;
  }

  function hexToRgb(hex) {
    if (typeof hex !== 'string' || hex.charCodeAt(0) !== 35) return [180, 180, 180];
    let h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return [180, 180, 180];
    const n = parseInt(h, 16);
    if (Number.isNaN(n)) return [180, 180, 180];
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

  function shade(hex, factor) {
    const rgb = hexToRgb(hex);
    const f = factor == null ? 1 : factor;
    return rgbToHex(Math.round(rgb[0] * f), Math.round(rgb[1] * f), Math.round(rgb[2] * f));
  }

  function mixHex(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const k = Math.max(0, Math.min(1, t == null ? 0.5 : t));
    return rgbToHex(
      Math.round(a[0] + (b[0] - a[0]) * k),
      Math.round(a[1] + (b[1] - a[1]) * k),
      Math.round(a[2] + (b[2] - a[2]) * k)
    );
  }

  function px(ctx, x, y, w, h, color) {
    if (!color || w <= 0 || h <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function dot(ctx, x, y, color) {
    if (!color) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }

  function hline(ctx, x, y, len, color) {
    if (!color || len <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(len), 1);
  }

  function vline(ctx, x, y, len, color) {
    if (!color || len <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), 1, Math.round(len));
  }

  function line(ctx, x0, y0, x1, y1, color, thick) {
    if (!color) return;
    ctx.fillStyle = color;
    const t = Math.max(1, Math.round(thick || 1));
    let ix0 = Math.round(x0), iy0 = Math.round(y0);
    const ix1 = Math.round(x1), iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0), dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1, sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      ctx.fillRect(ix0, iy0, t, t);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = err << 1;
      if (e2 > -dy) { err -= dy; ix0 += sx; }
      if (e2 < dx) { err += dx; iy0 += sy; }
    }
  }

  function oval(ctx, cx, cy, rx, ry, color) {
    if (!color || rx <= 0 || ry <= 0) return;
    ctx.fillStyle = color;
    const irx = Math.ceil(rx), iry = Math.ceil(ry);
    const rx2 = rx * rx, ry2 = ry * ry;
    for (let dy = -iry; dy <= iry; dy++) {
      for (let dx = -irx; dx <= irx; dx++) {
        if ((dx * dx) / rx2 + (dy * dy) / ry2 <= 1.0) {
          ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
        }
      }
    }
  }

  function ring(ctx, cx, cy, rx, ry, color, thickness) {
    if (!color || rx <= 0 || ry <= 0) return;
    ctx.fillStyle = color;
    const th = Math.max(1, thickness || 1.2);
    const irx = Math.ceil(rx), iry = Math.ceil(ry);
    const inRx = Math.max(0.5, rx - th), inRy = Math.max(0.5, ry - th);
    for (let dy = -iry; dy <= iry; dy++) {
      for (let dx = -irx; dx <= irx; dx++) {
        const outer = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        const inner = (dx * dx) / (inRx * inRx) + (dy * dy) / (inRy * inRy);
        if (outer <= 1.0 && inner >= 1.0) {
          ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
        }
      }
    }
  }

  function poly(ctx, pts, color) {
    if (!color || !Array.isArray(pts) || pts.length < 3) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
    }
    ctx.closePath();
    ctx.fill();
  }

  function tri(ctx, x0, y0, x1, y1, x2, y2, color) {
    poly(ctx, [[x0, y0], [x1, y1], [x2, y2]], color);
  }

  function dither(ctx, x, y, w, h, color, phase) {
    if (!color || w <= 0 || h <= 0) return;
    ctx.fillStyle = color;
    const p = phase ? 1 : 0;
    const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
    for (let py = 0; py < rh; py++) {
      for (let px0 = (py + p) & 1; px0 < rw; px0 += 2) {
        ctx.fillRect(rx + px0, ry + py, 1, 1);
      }
    }
  }

  function bevelRect(ctx, x, y, w, h, mid, hi, sh) {
    const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
    if (rw <= 0 || rh <= 0) return;
    ctx.fillStyle = mid;
    ctx.fillRect(rx, ry, rw, rh);
    if (hi) {
      ctx.fillStyle = hi;
      ctx.fillRect(rx, ry, rw, 1);
      if (rh > 1) ctx.fillRect(rx, ry, 1, rh - 1);
    }
    if (sh) {
      ctx.fillStyle = sh;
      if (rh > 1) ctx.fillRect(rx, ry + rh - 1, rw, 1);
      if (rw > 1) ctx.fillRect(rx + rw - 1, ry + 1, 1, rh - 1);
    }
  }

  function volumetricRect(ctx, x, y, w, h, baseHex) {
    const hi = mixHex(baseHex, '#ffffff', 0.34);
    const midSh = shade(baseHex, 0.78);
    const deep = shade(baseHex, 0.56);
    bevelRect(ctx, x, y, w, h, baseHex, hi, deep);
    if (w >= 4 && h >= 4) {
      hline(ctx, x + 1, y + h - 2, w - 2, midSh);
    }
  }

  function sparkle(ctx, cx, cy, color, coreColor) {
    const x = Math.round(cx), y = Math.round(cy);
    ctx.fillStyle = color || '#fef08a';
    ctx.fillRect(x - 2, y, 5, 1);
    ctx.fillRect(x, y - 2, 1, 5);
    ctx.fillStyle = coreColor || '#ffffff';
    ctx.fillRect(x, y, 1, 1);
  }

  function rimGlowPixel(ctx, x, y, w, h, coreHex, haloHex) {
    if (haloHex) {
      px(ctx, x - 1, y, w + 2, h, haloHex);
      px(ctx, x, y - 1, w, h + 2, haloHex);
    }
    px(ctx, x, y, w, h, coreHex);
  }

  const DRAW = {
    hexToRgb: hexToRgb,
    rgbToHex: rgbToHex,
    shade: shade,
    mixHex: mixHex,
    px: px,
    dot: dot,
    hline: hline,
    vline: vline,
    line: line,
    oval: oval,
    ring: ring,
    poly: poly,
    tri: tri,
    dither: dither,
    bevelRect: bevelRect,
    volumetricRect: volumetricRect,
    sparkle: sparkle,
    rimGlowPixel: rimGlowPixel
  };

  // ------------------------------------------------------------------------
  // 2. OFFSCREEN CANVAS, VIỀN 1PX & KHUNG ĐỘ HIẾM (0% shadowBlur)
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

  function applyOutline(srcCanvas, outlineRgba) {
    const w = srcCanvas.width || SIZE;
    const h = srcCanvas.height || SIZE;
    const out = createCanvas(w, h);
    if (!out) return srcCanvas;
    const octx = out.getContext('2d');
    const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!octx || !sctx || typeof sctx.getImageData !== 'function') return srcCanvas;
    octx.imageSmoothingEnabled = false;

    const rgba = outlineRgba || OUTLINE_RGBA;
    const s = sctx.getImageData(0, 0, w, h).data;
    const dstImg = octx.createImageData(w, h);
    const d = dstImg.data;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) << 2;
        if (s[i + 3] > 20) {
          d[i] = s[i];
          d[i + 1] = s[i + 1];
          d[i + 2] = s[i + 2];
          d[i + 3] = s[i + 3];
        } else {
          let touch = false;
          if (x > 0 && s[i - 1] > 20) touch = true;
          else if (x < w - 1 && s[i + 7] > 20) touch = true;
          else if (y > 0 && s[i - (w << 2) + 3] > 20) touch = true;
          else if (y < h - 1 && s[i + (w << 2) + 3] > 20) touch = true;
          if (touch) {
            d[i] = rgba[0];
            d[i + 1] = rgba[1];
            d[i + 2] = rgba[2];
            d[i + 3] = rgba[3];
          }
        }
      }
    }
    octx.putImageData(dstImg, 0, 0);
    return out;
  }

  function composeWithFrame(spriteCanvas, opts) {
    const o = opts || {};
    const scale = Math.max(1, Math.min(3, Math.round(o.scale || 1)));
    const outSize = SIZE * scale;
    const out = createCanvas(outSize, outSize);
    if (!out) return spriteCanvas;
    const ctx = out.getContext('2d');
    if (!ctx) return spriteCanvas;
    ctx.imageSmoothingEnabled = false;

    const rStyle = o.rarity && RARITY_STYLES[o.rarity] ? RARITY_STYLES[o.rarity] : null;
    if (rStyle) {
      const grad = ctx.createLinearGradient(0, 0, 0, outSize);
      grad.addColorStop(0, rStyle.bgTop);
      grad.addColorStop(1, rStyle.bgBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, outSize, outSize);

      // Viền độ hiếm 3 sắc độ sắc nét
      ctx.fillStyle = rStyle.border;
      ctx.fillRect(0, 0, outSize, scale);
      ctx.fillRect(0, outSize - scale, outSize, scale);
      ctx.fillRect(0, 0, scale, outSize);
      ctx.fillRect(outSize - scale, 0, scale, outSize);

      // Highlight góc trên-trái
      ctx.fillStyle = rStyle.borderHi;
      ctx.fillRect(scale, scale, outSize - scale * 2, scale);
      ctx.fillRect(scale, scale, scale, outSize - scale * 2);

      // Bóng viền dưới-phải
      ctx.fillStyle = rStyle.borderLo;
      ctx.fillRect(scale, outSize - scale * 2, outSize - scale * 2, scale);
      ctx.fillRect(outSize - scale * 2, scale, scale, outSize - scale * 2);
    }

    const pad = rStyle ? scale * 2 : 0;
    ctx.drawImage(spriteCanvas, 0, 0, SIZE, SIZE, pad, pad, outSize - pad * 2, outSize - pad * 2);

    // Huy hiệu trứng đã thụ tinh (trái tim phát sáng nhỏ)
    if (o.fertilized) {
      const fx = outSize - 7 * scale;
      const fy = 3 * scale;
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(fx, fy, 4 * scale, 3 * scale);
      ctx.fillRect(fx + scale, fy + 3 * scale, 2 * scale, scale);
      ctx.fillStyle = '#ffe4e6';
      ctx.fillRect(fx + scale, fy + scale, scale, scale);
    }

    // Huy hiệu nguyên tố góc dưới-phải
    if (o.element && ELEMENT_COLORS[o.element]) {
      const ec = ELEMENT_COLORS[o.element];
      const ex = outSize - 6 * scale;
      const ey = outSize - 6 * scale;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ex - scale, ey - scale, 5 * scale, 5 * scale);
      ctx.fillStyle = ec.core;
      ctx.fillRect(ex, ey, 3 * scale, 3 * scale);
      ctx.fillStyle = ec.hi;
      ctx.fillRect(ex, ey, scale, scale);
    }

    // Lấp lánh pixel cho hiếm/sử thi/huyền thoại
    if (rStyle && rStyle.sparkle) {
      ctx.save();
      ctx.scale(scale, scale);
      sparkle(ctx, 6, 6, rStyle.sparkle, '#ffffff');
      if (o.rarity === 'legendary') sparkle(ctx, 25, 25, '#fde047', '#ffffff');
      ctx.restore();
    }

    return out;
  }

  function drawFallbackIcon(ctx, d, id) {
    // Biểu tượng hộp di vật mặc định sắc nét nếu ID chưa đăng ký
    const hash = String(id || 'item').split('').reduce(function (a, ch) {
      return ((a << 5) - a + ch.charCodeAt(0)) | 0;
    }, 0);
    const hues = ['#64748b', '#0ea5e9', '#10b981', '#f59e0b', '#a855f7'];
    const base = hues[Math.abs(hash) % hues.length];
    d.volumetricRect(ctx, 7, 7, 18, 18, base);
    d.hline(ctx, 9, 15, 14, '#f8fafc');
    d.vline(ctx, 15, 9, 14, '#f8fafc');
  }

  // ------------------------------------------------------------------------
  // 3. ENGINE CHÍNH: window.KNG.ItemIcons
  // ------------------------------------------------------------------------
  const Engine = {
    VERSION: VERSION,
    SIZE: SIZE,
    DRAW: DRAW,
    RARITY_STYLES: RARITY_STYLES,
    _registry: CUSTOM_ICONS,
    _canvasCache: new Map(),
    _urlCache: new Map(),

    register: function (id, drawFn, meta) {
      if (!id || typeof drawFn !== 'function') return;
      this._registry[id] = {
        id: id,
        draw: drawFn,
        meta: Object.assign({ rarity: null, glow: null }, meta || {})
      };
      this.clearCache();
    },

    registerBatch: function (map, sharedMeta) {
      if (!map || typeof map !== 'object') return;
      const keys = Object.keys(map);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (typeof map[k] === 'function') {
          this._registry[k] = {
            id: k,
            draw: map[k],
            meta: Object.assign({ rarity: null, glow: null }, sharedMeta || {})
          };
        }
      }
      this.clearCache();
    },

    has: function (id) {
      return !!(id && this._registry[id]);
    },

    list: function () {
      return Object.keys(this._registry);
    },

    getDefaultRarity: function (id) {
      if (!id) return 'common';
      const rec = this._registry[id];
      if (rec && rec.meta && rec.meta.rarity) return rec.meta.rarity;
      const s = String(id);
      if (/^boss_|aether|chronos|arachne|wendigo|leviathan|kibble_exceptional|egg_special|saddle_quantum|super_emp/.test(s)) return 'legendary';
      if (/quantum|plasma|ion_|cryopod|energy_core|element_crystal|black_pearl|kibble_superior|seal_|tribute/.test(s)) return 'epic';
      if (/steel|alloy|chip|crystal|amber|gold_ore|kibble_regular|sniper|shotgun|rifle|tranq|emp_|acid_|diving_suit/.test(s)) return 'rare';
      if (/iron_|chitin|fur|pearl|obsidian|resin|sulfur|venom|kibble_basic|xbow|pistol|harpoon|saddle_/.test(s)) return 'uncommon';
      return 'common';
    },

    _cacheKey: function (id, opts) {
      const o = opts || {};
      return (
        id + '|' +
        (o.rarity || '') + '|' +
        (o.fertilized ? '1' : '0') + '|' +
        (o.element || '') + '|' +
        (o.scale || 1)
      );
    },

    bakeBase: function (id, opts) {
      const raw = createCanvas(SIZE, SIZE);
      if (!raw) return null;
      const ctx = raw.getContext('2d');
      if (!ctx) return null;
      ctx.imageSmoothingEnabled = false;

      const rec = this._registry[id];
      if (rec && typeof rec.draw === 'function') {
        rec.draw(ctx, DRAW, opts || {});
      } else {
        drawFallbackIcon(ctx, DRAW, id);
      }

      const outlined = applyOutline(raw, OUTLINE_RGBA);

      // Hiệu ứng phát sáng pixel sắc nét sau viền nếu meta có `glow`
      if (rec && rec.meta && rec.meta.glow && outlined && outlined.getContext) {
        const octx = outlined.getContext('2d');
        if (octx) {
          octx.imageSmoothingEnabled = false;
          sparkle(octx, 25, 7, rec.meta.glow, '#ffffff');
        }
      }
      return outlined;
    },

    getCanvas: function (id, opts) {
      const o = opts || {};
      const key = this._cacheKey(id, o);
      const cached = this._canvasCache.get(key);
      if (cached) return cached;

      const base = this.bakeBase(id, o);
      if (!base) return null;
      const finalCanvas =
        o.rarity || o.fertilized || o.element || (o.scale && o.scale > 1)
          ? composeWithFrame(base, o)
          : base;

      if (this._canvasCache.size > 1024) this._canvasCache.clear();
      this._canvasCache.set(key, finalCanvas);
      return finalCanvas;
    },

    getDataURL: function (id, opts) {
      const key = this._cacheKey(id, opts);
      const cached = this._urlCache.get(key);
      if (cached) return cached;
      const cv = this.getCanvas(id, opts);
      if (!cv || typeof cv.toDataURL !== 'function') return '';
      const url = cv.toDataURL('image/png');
      if (this._urlCache.size > 1024) this._urlCache.clear();
      this._urlCache.set(key, url);
      return url;
    },

    getImgHTML: function (id, opts) {
      const o = opts || {};
      const url = this.getDataURL(id, o);
      const pxSize = o.px || 32;
      const cls = o.className ? ' class="' + o.className + '"' : '';
      return (
        '<img' + cls +
        ' src="' + url + '"' +
        ' width="' + pxSize + '" height="' + pxSize + '"' +
        ' style="image-rendering:pixelated;vertical-align:middle;" alt="' + id + '" />'
      );
    },

    drawOnCanvas: function (ctx, id, dx, dy, dw, dh, opts) {
      if (!ctx) return false;
      const cv = this.getCanvas(id, opts);
      if (!cv) return false;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(cv, Math.round(dx), Math.round(dy), Math.round(dw || SIZE), Math.round(dh || SIZE));
      ctx.restore();
      return true;
    },

    drawWorldDrop: function (ctx, id, x, y, size, time, opts) {
      if (!ctx) return false;
      const s = size || 28;
      const t = time || 0;
      const bob = Math.round(Math.sin(t * 4.2 + (x + y) * 0.05) * 2.5);
      const cv = this.getCanvas(id, opts);
      if (!cv) return false;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      // Bóng tiếp đất elip 2 tầng sắc nét (0% shadowBlur)
      ctx.fillStyle = 'rgba(10, 14, 24, 0.34)';
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y + s * 0.34), Math.round(s * 0.34), Math.round(s * 0.14), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(cv, Math.round(x - s * 0.5), Math.round(y - s * 0.5 + bob), Math.round(s), Math.round(s));
      ctx.restore();
      return true;
    },

    prewarm: function (ids, opts) {
      if (!Array.isArray(ids)) return;
      for (let i = 0; i < ids.length; i++) {
        this.getCanvas(ids[i], opts);
      }
    },

    clearCache: function () {
      this._canvasCache.clear();
      this._urlCache.clear();
    }
  };

  KNG.ItemIcons = Engine;
})(typeof window !== 'undefined' ? window : globalThis);



