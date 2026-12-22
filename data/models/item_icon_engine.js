/* ============================================================================
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP
 * item_icon_engine.js — 32x32 HD Pixel Art Item Icon Baking & Caching Engine
 * ----------------------------------------------------------------------------
 * - Crisp 32x32 pixel-art rasterization (imageSmoothingEnabled = false)
 * - Automatic 1px dark silhouette outline + optional outer elemental/rarity glow
 * - 3-4 layer shading primitives (pixel-quantized ovals, triangles, polygons,
 *   Bresenham lines, Bayer dither, beveled blocks)
 * - Dual-mode cache: HTMLCanvasElement (World drops / Canvas UI) + DataURL PNG
 *   (<img class="kng-item-icon"> for 3-column Backpack / Pet Inv / Tech Tree)
 * - Full rarity frame support (common -> uncommon -> rare -> epic -> legendary)
 * ============================================================================ */

window.KNG = window.KNG || {};
window.CUSTOM_ITEM_ICONS = window.CUSTOM_ITEM_ICONS || {};

(function () {
  'use strict';

  const ICON_SIZE = 32;
  const DEFAULT_OUTLINE = [11, 13, 19, 255]; // Deep obsidian-navy 1px outline

  // Rarity visual palettes (synced with window.KNG.RARITIES)
  const RARITY_STYLES = {
    common:    { border: '#cfd6e0', hi: '#ffffff', bgA: '#1d222c', bgB: '#12151c', glow: 'rgba(230,232,236,0.18)' },
    uncommon:  { border: '#5be068', hi: '#b8ffbe', bgA: '#162b1c', bgB: '#0d1a11', glow: 'rgba(91,224,104,0.28)' },
    rare:      { border: '#45b8ff', hi: '#b5e4ff', bgA: '#13273b', bgB: '#0b1624', glow: 'rgba(69,184,255,0.32)' },
    epic:      { border: '#c46bff', hi: '#ecc7ff', bgA: '#27173b', bgB: '#150c22', glow: 'rgba(196,107,255,0.36)' },
    legendary: { border: '#ffae2b', hi: '#fff1a8', bgA: '#3b2410', bgB: '#1f1207', glow: 'rgba(255,174,43,0.45)' },
    boss:      { border: '#ff5a36', hi: '#ffd670', bgA: '#3d1515', bgB: '#1c090c', glow: 'rgba(255,90,54,0.48)' }
  };

  // ========= COLOR HELPERS =========
  function hexToRgb(hex) {
    if (!hex) return [200, 200, 200];
    if (Array.isArray(hex)) return hex;
    let s = String(hex).replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const v = parseInt(s, 16);
    if (isNaN(v)) return [200, 200, 200];
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  function rgbToHex(r, g, b) {
    const cl = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return '#' + cl(r) + cl(g) + cl(b);
  }

  function shade(hex, factor) {
    const [r, g, b] = hexToRgb(hex);
    return rgbToHex(r * factor, g * factor, b * factor);
  }

  function mixHex(hexA, hexB, t) {
    const a = hexToRgb(hexA), b = hexToRgb(hexB);
    const k = Math.max(0, Math.min(1, t));
    return rgbToHex(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
  }

  // ========= CRISP PIXEL-ART PRIMITIVES (ZERO ANTI-ALIASING) =========
  function px(ctx, x, y, w, h, color) {
    if (color) ctx.fillStyle = color;
    const rx = Math.round(x), ry = Math.round(y);
    const rw = Math.round(w), rh = Math.round(h);
    if (rw <= 0 || rh <= 0) return;
    ctx.fillRect(rx, ry, rw, rh);
  }

  function dot(ctx, x, y, color) {
    if (color) ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }

  function hline(ctx, x, y, len, color) {
    if (color) ctx.fillStyle = color;
    if (len > 0) ctx.fillRect(Math.round(x), Math.round(y), Math.round(len), 1);
  }

  function vline(ctx, x, y, len, color) {
    if (color) ctx.fillStyle = color;
    if (len > 0) ctx.fillRect(Math.round(x), Math.round(y), 1, Math.round(len));
  }

  // Bresenham pixel-perfect line
  function line(ctx, x0, y0, x1, y1, color, thick) {
    if (color) ctx.fillStyle = color;
    let ix0 = Math.round(x0), iy0 = Math.round(y0);
    const ix1 = Math.round(x1), iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0), sx = ix0 < ix1 ? 1 : -1;
    const dy = -Math.abs(iy1 - iy0), sy = iy0 < iy1 ? 1 : -1;
    let err = dx + dy;
    const t = Math.max(1, Math.round(thick || 1));
    const off = Math.floor(t / 2);
    while (true) {
      ctx.fillRect(ix0 - off, iy0 - off, t, t);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; ix0 += sx; }
      if (e2 <= dx) { err += dx; iy0 += sy; }
    }
  }

  // Pixel-quantized filled ellipse (crisp edges, zero blurry AA)
  function oval(ctx, cx, cy, rx, ry, color) {
    if (color) ctx.fillStyle = color;
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    const rx2 = Math.max(0.25, rx * rx), ry2 = Math.max(0.25, ry * ry);
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - cy;
      const dy2 = (dy * dy) / ry2;
      if (dy2 > 1.0) continue;
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - cx;
        if ((dx * dx) / rx2 + dy2 <= 1.0) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  // Pixel-quantized hollow ellipse ring
  function ring(ctx, cx, cy, rx, ry, color, thickness) {
    if (color) ctx.fillStyle = color;
    const th = thickness || 1.25;
    const x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1);
    const y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
    const irx = Math.max(0.2, rx - th), iry = Math.max(0.2, ry - th);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        const outD = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        const inD = (dx * dx) / (irx * irx) + (dy * dy) / (iry * iry);
        if (outD <= 1.0 && inD >= 1.0) ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // Pixel-quantized polygon fill via scanline
  function poly(ctx, pts, color) {
    if (!pts || pts.length < 3) return;
    if (color) ctx.fillStyle = color;
    let minY = 999, maxY = -999;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i][1] < minY) minY = pts[i][1];
      if (pts[i][1] > maxY) maxY = pts[i][1];
    }
    minY = Math.max(0, Math.floor(minY));
    maxY = Math.min(ICON_SIZE - 1, Math.ceil(maxY));
    for (let y = minY; y <= maxY; y++) {
      const py = y + 0.5;
      const xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const yi = pts[i][1], yj = pts[j][1];
        if ((yi <= py && yj > py) || (yj <= py && yi > py)) {
          const xi = pts[i][0], xj = pts[j][0];
          xs.push(xi + ((py - yi) / (yj - yi)) * (xj - xi));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k < xs.length - 1; k += 2) {
        const xStart = Math.max(0, Math.floor(xs[k] + 0.25));
        const xEnd = Math.min(ICON_SIZE - 1, Math.floor(xs[k + 1] - 0.25));
        if (xEnd >= xStart) ctx.fillRect(xStart, y, xEnd - xStart + 1, 1);
      }
    }
  }

  function tri(ctx, x0, y0, x1, y1, x2, y2, color) {
    poly(ctx, [[x0, y0], [x1, y1], [x2, y2]], color);
  }

  // Checkerboard / ordered dither fill for organic shading
  function dither(ctx, x, y, w, h, color, phase) {
    if (color) ctx.fillStyle = color;
    const x0 = Math.round(x), y0 = Math.round(y);
    const x1 = x0 + Math.round(w), y1 = y0 + Math.round(h);
    const p = phase ? 1 : 0;
    for (let py = y0; py < y1; py++) {
      for (let px0 = x0; px0 < x1; px0++) {
        if (((px0 + py) & 1) === p) ctx.fillRect(px0, py, 1, 1);
      }
    }
  }

  // 3-tone beveled block (top-left lit, bottom-right shaded)
  function bevelRect(ctx, x, y, w, h, mid, hi, sh) {
    px(ctx, x, y, w, h, mid);
    if (hi) {
      hline(ctx, x, y, w, hi);
      vline(ctx, x, y, h, hi);
    }
    if (sh) {
      hline(ctx, x, y + h - 1, w, sh);
      vline(ctx, x + w - 1, y, h, sh);
    }
  }

  // 4-point star specular sparkle
  function sparkle(ctx, cx, cy, color, coreColor) {
    dot(ctx, cx, cy, coreColor || '#ffffff');
    dot(ctx, cx - 1, cy, color || '#fff7cc');
    dot(ctx, cx + 1, cy, color || '#fff7cc');
    dot(ctx, cx, cy - 1, color || '#fff7cc');
    dot(ctx, cx, cy + 1, color || '#fff7cc');
  }

  const DRAW = {
    px, dot, hline, vline, line, oval, ring, poly, tri, dither, bevelRect, sparkle,
    shade, mixHex, hexToRgb, size: ICON_SIZE
  };

  // ========= 1PX CRISP PIXEL OUTLINE PASS =========
  function applyOutline(srcCanvas, outlineRgba) {
    const w = srcCanvas.width, h = srcCanvas.height;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = false;
    const sdata = srcCanvas.getContext('2d').getImageData(0, 0, w, h).data;
    const oimg = octx.createImageData(w, h);
    const od = oimg.data;
    const ol = outlineRgba || DEFAULT_OUTLINE;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (sdata[i + 3] > 32) {
          od[i] = sdata[i];
          od[i + 1] = sdata[i + 1];
          od[i + 2] = sdata[i + 2];
          od[i + 3] = sdata[i + 3];
        } else {
          const hit =
            (x > 0 && sdata[i - 4 + 3] > 32) ||
            (x < w - 1 && sdata[i + 4 + 3] > 32) ||
            (y > 0 && sdata[i - w * 4 + 3] > 32) ||
            (y < h - 1 && sdata[i + w * 4 + 3] > 32);
          if (hit) {
            od[i] = ol[0];
            od[i + 1] = ol[1];
            od[i + 2] = ol[2];
            od[i + 3] = ol[3];
          }
        }
      }
    }
    octx.putImageData(oimg, 0, 0);
    return out;
  }

  // ========= OPTIONAL RARITY FRAME & GLOW COMPOSITOR =========
  function composeWithFrame(spriteCanvas, opts) {
    const rarity = opts && opts.rarity;
    const glowColor = opts && opts.glow;
    const scale = Math.max(1, Math.round((opts && opts.scale) || 1));
    const w = ICON_SIZE * scale, h = ICON_SIZE * scale;

    if (!rarity && !glowColor && scale === 1) return spriteCanvas;

    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const rs = rarity && RARITY_STYLES[rarity];
    if (rs) {
      // Dark slot gradient backing
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, rs.bgA);
      g.addColorStop(1, rs.bgB);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Soft inner rarity aura behind icon
      const rg = ctx.createRadialGradient(w / 2, h / 2, w * 0.08, w / 2, h / 2, w * 0.52);
      rg.addColorStop(0, rs.glow);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    } else if (glowColor) {
      const rg = ctx.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.48);
      rg.addColorStop(0, glowColor);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }

    // Crisp integer-scaled icon draw
    ctx.drawImage(spriteCanvas, 0, 0, ICON_SIZE, ICON_SIZE, 0, 0, w, h);

    if (rs) {
      // Pixel-crisp 1px rarity border + corner gleam
      const b = Math.max(1, scale);
      ctx.fillStyle = rs.border;
      ctx.fillRect(0, 0, w, b);
      ctx.fillRect(0, h - b, w, b);
      ctx.fillRect(0, 0, b, h);
      ctx.fillRect(w - b, 0, b, h);

      // Corner highlight accents for Epic / Legendary / Boss
      if (rarity === 'epic' || rarity === 'legendary' || rarity === 'boss') {
        const c = b * 2;
        ctx.fillStyle = rs.hi;
        ctx.fillRect(0, 0, c, b); ctx.fillRect(0, 0, b, c);
        ctx.fillRect(w - c, 0, c, b); ctx.fillRect(w - b, 0, b, c);
        ctx.fillRect(0, h - b, c, b); ctx.fillRect(0, h - c, b, c);
        ctx.fillRect(w - c, h - b, c, b); ctx.fillRect(w - b, h - c, b, c);
      }
    }
    return out;
  }

  // ========= FALLBACK ICON (FOR ANY UNREGISTERED ID) =========
  function drawFallbackIcon(ctx, d, id) {
    // Neat pixel-art wooden crate with question emblem
    d.bevelRect(ctx, 6, 6, 20, 20, '#8f5e34', '#c98e55', '#52341b');
    d.px(ctx, 8, 8, 16, 16, '#754b27');
    d.line(ctx, 8, 8, 23, 23, '#52341b');
    d.line(ctx, 23, 8, 8, 23, '#52341b');
    d.px(ctx, 13, 10, 6, 2, '#ffe066');
    d.px(ctx, 17, 12, 2, 3, '#ffe066');
    d.px(ctx, 15, 15, 2, 2, '#ffe066');
    d.px(ctx, 15, 19, 2, 2, '#ffe066');
  }

  // ========= ENGINE CORE =========
  const Engine = {
    SIZE: ICON_SIZE,
    DRAW: DRAW,
    RARITY_STYLES: RARITY_STYLES,
    _registry: window.CUSTOM_ITEM_ICONS,
    _canvasCache: Object.create(null),
    _urlCache: Object.create(null),

    register(id, drawFn, meta) {
      if (!id || typeof drawFn !== 'function') return;
      this._registry[id] = { fn: drawFn, meta: meta || {} };
      // Invalidate any cached entries for this id
      const prefix = id + '|';
      Object.keys(this._canvasCache).forEach((k) => {
        if (k.indexOf(prefix) === 0) delete this._canvasCache[k];
      });
      Object.keys(this._urlCache).forEach((k) => {
        if (k.indexOf(prefix) === 0) delete this._urlCache[k];
      });
    },

    registerBatch(map, sharedMeta) {
      if (!map) return;
      Object.keys(map).forEach((id) => {
        const entry = map[id];
        if (typeof entry === 'function') {
          this.register(id, entry, sharedMeta);
        } else if (entry && typeof entry.draw === 'function') {
          this.register(id, entry.draw, Object.assign({}, sharedMeta, entry.meta));
        }
      });
    },

    has(id) {
      return !!this._registry[id];
    },

    list() {
      return Object.keys(this._registry);
    },

    _cacheKey(id, opts) {
      if (!opts) return id + '|raw';
      return [
        id,
        opts.rarity || '',
        opts.scale || 1,
        opts.glow || '',
        opts.fertilized ? 'F' : '',
        opts.element || '',
        opts.color || '',
        opts.outline || ''
      ].join('|');
    },

    bakeBase(id, opts) {
      const entry = this._registry[id];
      const raw = document.createElement('canvas');
      raw.width = ICON_SIZE;
      raw.height = ICON_SIZE;
      const ctx = raw.getContext('2d');
      ctx.imageSmoothingEnabled = false;

      if (entry && entry.fn) {
        entry.fn(ctx, DRAW, opts || {});
      } else {
        drawFallbackIcon(ctx, DRAW, id);
      }

      const meta = (entry && entry.meta) || {};
      let ol = DEFAULT_OUTLINE;
      if (opts && opts.outline) {
        const rgb = hexToRgb(opts.outline);
        ol = [rgb[0], rgb[1], rgb[2], 255];
      } else if (meta.outline) {
        const rgb = hexToRgb(meta.outline);
        ol = [rgb[0], rgb[1], rgb[2], 255];
      }
      return applyOutline(raw, ol);
    },

    getCanvas(id, opts) {
      const key = this._cacheKey(id, opts);
      if (this._canvasCache[key]) return this._canvasCache[key];

      const entry = this._registry[id];
      const meta = (entry && entry.meta) || {};
      const mergedOpts = Object.assign({}, opts);
      if (!mergedOpts.glow && meta.glow) mergedOpts.glow = meta.glow;

      const base = this.bakeBase(id, mergedOpts);
      const finalCanvas = composeWithFrame(base, mergedOpts);
      this._canvasCache[key] = finalCanvas;
      return finalCanvas;
    },

    getDataURL(id, opts) {
      const key = this._cacheKey(id, opts);
      if (this._urlCache[key]) return this._urlCache[key];
      const c = this.getCanvas(id, opts);
      const url = c.toDataURL('image/png');
      this._urlCache[key] = url;
      return url;
    },

    // Ready-to-use <img> HTML string for Backpack / Pet Inventory / Crafting / Tech Tree
    getImgHTML(id, opts) {
      opts = opts || {};
      const pxSize = opts.px || 28;
      const cls = opts.className ? 'kng-item-icon ' + opts.className : 'kng-item-icon';
      const title = opts.title || (window.KNG.ITEMS && window.KNG.ITEMS[id] ? window.KNG.ITEMS[id].name : id);
      if (!this.has(id) && opts.fallbackEmoji) {
        return `<span class="${cls}" title="${title}">${opts.fallbackEmoji}</span>`;
      }
      const src = this.getDataURL(id, opts);
      return `<img src="${src}" alt="${title}" width="${pxSize}" height="${pxSize}" class="${cls}" style="width:${pxSize}px;height:${pxSize}px;image-rendering:pixelated;image-rendering:crisp-edges;vertical-align:middle;object-fit:contain;pointer-events:none;" />`;
    },

    // Direct draw onto any Canvas 2D context (UI panels or HUD)
    drawOnCanvas(ctx, id, dx, dy, dw, dh, opts) {
      const c = this.getCanvas(id, opts);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(c, Math.round(dx), Math.round(dy), Math.round(dw || ICON_SIZE), Math.round(dh || ICON_SIZE));
      ctx.restore();
    },

    // Draw item dropped on the world ground (with shadow, gentle hover bob & rarity/fertilized aura)
    drawWorldDrop(ctx, id, x, y, size, time, opts) {
      opts = opts || {};
      const sz = size || 28;
      const t = time || 0;
      const bob = Math.sin(t * 4.2 + x * 0.05) * 2.5;
      const rs = opts.rarity && RARITY_STYLES[opts.rarity];
      const c = this.getCanvas(id, Object.assign({}, opts, { rarity: null }));

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Ground contact shadow
      ctx.fillStyle = 'rgba(10, 12, 18, 0.34)';
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y + sz * 0.32), sz * 0.34, sz * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Optional rarity or fertilized ground aura
      if (rs && opts.rarity !== 'common') {
        const pulse = 0.65 + 0.35 * Math.sin(t * 5.5 + x);
        ctx.fillStyle = rs.glow;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(x, y - 2 + bob, sz * 0.56, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (opts.fertilized) {
        const pulse = 0.32 + 0.18 * Math.sin(t * 6 + x);
        ctx.fillStyle = `rgba(255, 138, 43, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y - 2 + bob, sz * 0.58, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.drawImage(c, Math.round(x - sz / 2), Math.round(y - sz * 0.62 + bob), sz, sz);
      ctx.restore();
    },

    prewarm(ids, opts) {
      const list = ids || this.list();
      for (let i = 0; i < list.length; i++) {
        this.getDataURL(list[i], opts);
      }
    },

    clearCache() {
      this._canvasCache = Object.create(null);
      this._urlCache = Object.create(null);
    }
  };

  window.KNG.ItemIcons = Engine;
})();