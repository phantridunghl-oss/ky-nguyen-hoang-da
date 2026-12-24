/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — ENV ROCKS, MINERALS & WORLD NODES 2.5D (v1.8.6 HD)
 * Đường dẫn: data/models/models_env_nodes_world.js
 * --------------------------------------------------------------------------
 * Chuẩn HD Pixel Art 2.5D Tự Nhiên & Sống Động (120–240FPS+, 0% shadowBlur):
 *  - 6 dáng đá tự nhiên theo 12 vùng sinh thái + 6 hang động:
 *      + Đá cuội sông bo tròn (`river_pebble`)
 *      + Đá tảng rêu phong (`moss_boulder`)
 *      + Vách sa thạch xếp lớp (`sandstone`)
 *      + Đá phủ băng tuyết (`ice_rock`)
 *      + Đá bazan cột nứt mạch dung nham (`basalt`)
 *      + Măng đá hang ngầm nhọn dựng đứng (`stalagmite`)
 *  - Khoáng sản cao cấp vát mặt 2.5D:
 *      + Quặng Sắt ánh kim (`iron`, `iron_ore`), Quặng Vàng (`gold`, `gold_ore`)
 *      + Tinh Thể đa diện phản quang (`crystal`, `red_crystal`, `blue_crystal`, `ice_crystal`)
 *      + Obsidian sắc cạnh (`obsidian`, `lava_stone`)
 *      + Mạch Lõi Aether `#00f7ff` đập sáng (`aether`, `aether_core`)
 *  - 5 bậc kích thước tự nhiên (0.65x -> 0.85x -> 1.0x -> 1.35x -> 1.75x) +
 *    `flipX` + lệch nhẹ sắc độ (-1/0/+1) theo seed từng node
 *  - Đồng bộ bán kính va chạm (`getCollisionRadius`) theo bậc kích thước
 *  - Vết nứt 4 bậc theo % độ bền (`getCrackStage`), rung nảy khi đập & đế đá vỡ
 *    (`bakeRubble`) khi khai thác xong
 *  - Giữ nguyên trọn vẹn Hòm Tiếp Tế (`bakeChest` / `drawChest`), Trụ Waypoint,
 *    Túi Đồ Rơi & Gợn sóng mặt nước / nham thạch (`drawWaterRipple`).
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const VERSION = '1.8.6';
  const OUTLINE = [14, 16, 24, 255];

  const _nodeCache = new Map();
  const _rubbleCache = new Map();
  const _chestCache = new Map();

  // ------------------------------------------------------------------------
  // 1. 5 BẬC KÍCH THƯỚC TỰ NHIÊN & BÁN KÍNH VA CHẠM ĐÁ/KHOÁNG SẢN
  // ------------------------------------------------------------------------
  const SIZE_TIERS = [
    { id: 'small',   scale: 0.65, radius: 10 },
    { id: 'compact', scale: 0.85, radius: 13 },
    { id: 'medium',  scale: 1.00, radius: 16 },
    { id: 'large',   scale: 1.35, radius: 21 },
    { id: 'giant',   scale: 1.75, radius: 27 }
  ];
  const TIER_WEIGHTS = [0, 1, 1, 2, 2, 2, 3, 3, 4];

  // Ánh xạ vùng sinh thái -> dáng đá tự nhiên mặc định cho đá thường (`stone`/`rock`)
  const BIOME_ROCK_STYLE = {
    camp: 'moss_boulder',
    forest: 'moss_boulder',
    fresh_valley: 'river_pebble',
    swamp: 'moss_boulder',
    redwood_steppe: 'sandstone',
    desert: 'sandstone',
    rocky_mountains: 'sandstone',
    beach: 'river_pebble',
    tropical_islands: 'river_pebble',
    deep_ocean: 'stalagmite',
    snow_peaks: 'ice_rock',
    volcano_ash: 'basalt',
    steel_ruins: 'basalt',
    sky_islands: 'ice_rock',
    cave_moss: 'moss_boulder',
    cave_poison: 'stalagmite',
    cave_mountain: 'stalagmite',
    cave_coral: 'stalagmite',
    cave_ice: 'ice_rock',
    cave_core: 'basalt'
  };

  // ------------------------------------------------------------------------
  // 2. BẢNG VẬT LIỆU ĐÁ & KHOÁNG SẢN 2.5D
  // ------------------------------------------------------------------------
  const MINERAL_SPECS = {
    stone:        { shape: 'biome_rock',   hi: '#cbd5e1', mid: '#64748b', lo: '#334155', accent: '#4ade80', vein: null,      glow: null },
    rock:         { shape: 'biome_rock',   hi: '#cbd5e1', mid: '#64748b', lo: '#334155', accent: '#4ade80', vein: null,      glow: null },
    river_pebble: { shape: 'river_pebble', hi: '#e2e8f0', mid: '#94a3b8', lo: '#475569', accent: '#bae6fd', vein: null,      glow: null },
    moss_boulder: { shape: 'moss_boulder', hi: '#cbd5e1', mid: '#64748b', lo: '#334155', accent: '#4ade80', vein: null,      glow: null },
    sandstone:    { shape: 'sandstone',    hi: '#fde68a', mid: '#d97706', lo: '#78350f', accent: '#fef3c7', vein: null,      glow: null },
    ice_rock:     { shape: 'ice_rock',     hi: '#f0f9ff', mid: '#64748b', lo: '#1e3a5f', accent: '#bae6fd', vein: '#e0f2fe', glow: '#bae6fd' },
    basalt:       { shape: 'basalt',       hi: '#57534e', mid: '#292524', lo: '#0c0a09', accent: '#fb923c', vein: '#ea580c', glow: '#fb923c' },
    stalagmite:   { shape: 'stalagmite',   hi: '#a8a29e', mid: '#57534e', lo: '#292524', accent: '#d6d3d1', vein: null,      glow: null },
    iron:         { shape: 'ore_cluster',  hi: '#e2e8f0', mid: '#475569', lo: '#1e293b', accent: '#94a3b8', vein: '#fb923c', glow: '#f8fafc' },
    iron_ore:     { shape: 'ore_cluster',  hi: '#e2e8f0', mid: '#475569', lo: '#1e293b', accent: '#94a3b8', vein: '#fb923c', glow: '#f8fafc' },
    gold:         { shape: 'ore_cluster',  hi: '#94a3b8', mid: '#475569', lo: '#1e293b', accent: '#fef08a', vein: '#facc15', glow: '#fef08a' },
    gold_ore:     { shape: 'ore_cluster',  hi: '#94a3b8', mid: '#475569', lo: '#1e293b', accent: '#fef08a', vein: '#facc15', glow: '#fef08a' },
    crystal:      { shape: 'crystal',      hi: '#f0f9ff', mid: '#38bdf8', lo: '#0369a1', accent: '#ffffff', vein: '#ffffff', glow: '#bae6fd' },
    red_crystal:  { shape: 'crystal',      hi: '#fecaca', mid: '#ef4444', lo: '#991b1b', accent: '#fff1f2', vein: '#fff1f2', glow: '#fca5a5' },
    blue_crystal: { shape: 'crystal',      hi: '#bae6fd', mid: '#0ea5e9', lo: '#0c4a6e', accent: '#ffffff', vein: '#ffffff', glow: '#7dd3fc' },
    ice_crystal:  { shape: 'crystal',      hi: '#ffffff', mid: '#7dd3fc', lo: '#0284c7', accent: '#f0f9ff', vein: '#f0f9ff', glow: '#e0f2fe' },
    obsidian:     { shape: 'shard',        hi: '#8b5cf6', mid: '#2e1065', lo: '#090514', accent: '#ddd6fe', vein: '#c4b5fd', glow: '#a78bfa' },
    lava_stone:   { shape: 'basalt',       hi: '#fb923c', mid: '#44403c', lo: '#1c1917', accent: '#fde047', vein: '#fde047', glow: '#fb923c' },
    aether:       { shape: 'aether',       hi: '#fef08a', mid: '#312e81', lo: '#0f172a', accent: '#00f7ff', vein: '#00f7ff', glow: '#00f7ff' },
    aether_core:  { shape: 'aether',       hi: '#fef08a', mid: '#312e81', lo: '#0f172a', accent: '#00f7ff', vein: '#00f7ff', glow: '#00f7ff' }
  };

  const CHEST_PALS = {
    common:    { woodHi: '#b08968', woodMid: '#7f5539', woodLo: '#4a2e19', trim: '#94a3b8', glow: null },
    uncommon:  { woodHi: '#86efac', woodMid: '#15803d', woodLo: '#14532d', trim: '#cbd5e1', glow: '#4ade80' },
    rare:      { woodHi: '#7dd3fc', woodMid: '#0369a1', woodLo: '#0c4a6e', trim: '#facc15', glow: '#38bdf8' },
    epic:      { woodHi: '#d8b4fe', woodMid: '#6b21a8', woodLo: '#3b0764', trim: '#facc15', glow: '#c084fc' },
    legendary: { woodHi: '#fef08a', woodMid: '#b45309', woodLo: '#451a03', trim: '#00f7ff', glow: '#fde047' },
    mythic:    { woodHi: '#a5f3fc', woodMid: '#4338ca', woodLo: '#1e1b4b', trim: '#00f7ff', glow: '#00f7ff' }
  };

  // ------------------------------------------------------------------------
  // 3. HASH SEED, SẮC ĐỘ & CANVAS PIXEL ART 0% SHADOWBLUR
  // ------------------------------------------------------------------------
  function hashInt(n) {
    let x = (Math.floor(n) | 0) ^ 0x27d4eb2d;
    x = Math.imul(x ^ (x >>> 15), 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return (x ^ (x >>> 16)) >>> 0;
  }

  function resolveSeed(node) {
    if (!node) return 31;
    if (typeof node.seed === 'number' && !isNaN(node.seed)) return node.seed;
    return hashInt(Math.round((node.x || 0) * 17) ^ (Math.round((node.y || 0) * 29) << 2));
  }

  function resolveNodeTraits(node, zoneId) {
    const h = hashInt(resolveSeed(node));
    let tierIdx;
    if (node && typeof node.sizeTier === 'number') {
      tierIdx = Math.max(0, Math.min(SIZE_TIERS.length - 1, Math.floor(node.sizeTier)));
    } else if (node && typeof node.sizeTier === 'string') {
      const idx = SIZE_TIERS.findIndex(function (t) { return t.id === node.sizeTier; });
      tierIdx = idx >= 0 ? idx : TIER_WEIGHTS[h % TIER_WEIGHTS.length];
    } else {
      tierIdx = TIER_WEIGHTS[h % TIER_WEIGHTS.length];
    }
    const tier = SIZE_TIERS[tierIdx];
    const variant = (node && typeof node.variant === 'number')
      ? (Math.abs(Math.floor(node.variant)) % 4)
      : ((h >>> 4) & 3);
    const flipX = (node && typeof node.flipX === 'boolean')
      ? node.flipX
      : (((h >>> 8) & 1) === 1);
    const shadeShift = (node && typeof node.shadeShift === 'number')
      ? Math.max(-1, Math.min(1, Math.round(node.shadeShift)))
      : (((h >>> 10) % 3) - 1);
    const extraScale = (node && typeof node.scale === 'number' && node.scale > 0)
      ? node.scale
      : 1.0;

    return {
      hash: h,
      tierIdx: tierIdx,
      tier: tier,
      scale: tier.scale * extraScale,
      variant: variant,
      flipX: flipX,
      shadeShift: shadeShift,
      zoneId: zoneId || (node && node.zoneId) || 'forest'
    };
  }

  function shiftHex(hex, step) {
    if (!step || !hex || hex[0] !== '#' || hex.length !== 7) return hex;
    const delta = step * 14;
    const r = Math.max(0, Math.min(255, parseInt(hex.slice(1, 3), 16) + delta));
    const g = Math.max(0, Math.min(255, parseInt(hex.slice(3, 5), 16) + delta));
    const b = Math.max(0, Math.min(255, parseInt(hex.slice(5, 7), 16) + Math.round(delta * 0.8)));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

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

  function poly(ctx, pts, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
    ctx.closePath();
    ctx.fill();
  }

  function rect(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // ------------------------------------------------------------------------
  // 4. VẾT NỨT 4 BẬC THEO % ĐỘ BỀN (HP / MAXHP)
  // ------------------------------------------------------------------------
  function getCrackStage(hpRatio) {
    if (hpRatio == null || isNaN(hpRatio) || hpRatio >= 0.75) return 0;
    if (hpRatio >= 0.50) return 1;
    if (hpRatio >= 0.25) return 2;
    return 3;
  }

  function drawCracks(ctx, stage) {
    if (stage <= 0) return;
    // Bậc 1 (50–74%)
    rect(ctx, 21, 18, 2, 7, '#090b10');
    rect(ctx, 22, 24, 5, 2, '#090b10');
    if (stage >= 2) {
      // Bậc 2 (25–49%)
      rect(ctx, 15, 23, 6, 2, '#090b10');
      rect(ctx, 26, 25, 2, 8, '#090b10');
      rect(ctx, 17, 25, 2, 6, '#090b10');
    }
    if (stage >= 3) {
      // Bậc 3 (<25% — nứt vỡ sâu chuẩn bị vỡ)
      rect(ctx, 12, 28, 6, 2, '#090b10');
      rect(ctx, 28, 20, 5, 2, '#090b10');
      rect(ctx, 22, 30, 3, 6, '#090b10');
      rect(ctx, 23, 21, 1, 5, '#e2e8f0');
    }
  }

  // ------------------------------------------------------------------------
  // 5. BAKE 6 DÁNG ĐÁ TỰ NHIÊN & 5 LOẠI KHOÁNG SẢN 2.5D (48x44)
  // ------------------------------------------------------------------------
  function bakeMineral(type, crackStage, variant, zoneId, shadeShift) {
    const rawKey = (type || 'stone').toLowerCase();
    const spec = MINERAL_SPECS[rawKey] || MINERAL_SPECS.stone;
    let shape = spec.shape;
    if (shape === 'biome_rock') {
      shape = BIOME_ROCK_STYLE[zoneId || 'forest'] || 'moss_boulder';
    }
    const stage = Math.max(0, Math.min(3, crackStage || 0));
    const v = (variant || 0) % 4;
    const sh = shadeShift || 0;
    const key = rawKey + '|' + shape + '|' + stage + '|' + v + '|' + sh;
    if (_nodeCache.has(key)) return _nodeCache.get(key);

    const w = 48, h = 44;
    const src = createCanvas(w, h);
    if (!src) return null;
    const ctx = src.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const hi = shiftHex(spec.hi, sh);
    const mid = shiftHex(spec.mid, sh);
    const lo = shiftHex(spec.lo, sh);
    const acc = spec.accent || hi;

    if (shape === 'river_pebble') {
      // Đá cuội sông bo tròn xếp 3 viên tự nhiên
      ctx.fillStyle = lo;
      ctx.beginPath(); ctx.ellipse(22, 31, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = mid;
      ctx.beginPath(); ctx.ellipse(21, 29, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hi;
      ctx.beginPath(); ctx.ellipse(17, 25, 8, 4, -0.2, 0, Math.PI * 2); ctx.fill();
      // Viên cuội phụ bên phải
      ctx.fillStyle = lo;
      ctx.beginPath(); ctx.ellipse(35, 34, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = mid;
      ctx.beginPath(); ctx.ellipse(34, 33, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hi;
      ctx.beginPath(); ctx.ellipse(32, 31, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
      // Ánh ướt ven đá sông
      rect(ctx, 14, 24, 5, 1, '#f8fafc');
    } else if (shape === 'moss_boulder') {
      // Đá tảng rêu phong vát mặt + mảng rêu xanh phủ đỉnh
      poly(ctx, [[7, 36], [10, 20], [18, 13], [32, 14], [40, 23], [41, 36], [24, 40]], mid);
      poly(ctx, [[10, 20], [18, 13], [27, 15], [22, 26], [11, 28]], hi);
      poly(ctx, [[27, 15], [32, 14], [40, 23], [41, 36], [24, 40], [22, 26]], lo);
      // Mảng rêu phong 2 sắc độ
      poly(ctx, [[12, 19], [19, 12], [30, 13], [33, 19], [23, 21], [15, 22]], '#15803d');
      poly(ctx, [[14, 17], [20, 12], [28, 13], [25, 17], [17, 18]], acc);
      rect(ctx, 11, 24, 4, 3, '#166534');
    } else if (shape === 'sandstone') {
      // Vách sa thạch xếp lớp trầm tích ngang
      const sHi = rawKey === 'stone' || rawKey === 'rock' ? shiftHex('#fcd34d', sh) : hi;
      const sMid = rawKey === 'stone' || rawKey === 'rock' ? shiftHex('#c2782e', sh) : mid;
      const sLo = rawKey === 'stone' || rawKey === 'rock' ? shiftHex('#78350f', sh) : lo;
      poly(ctx, [[6, 37], [9, 26], [39, 26], [42, 37]], sLo);
      poly(ctx, [[8, 28], [11, 18], [37, 18], [39, 28]], sMid);
      poly(ctx, [[12, 19], [16, 11], [33, 11], [36, 19]], sHi);
      // Đường vân trầm tích ngang
      rect(ctx, 10, 22, 27, 2, sLo);
      rect(ctx, 8, 30, 31, 2, '#451a03');
      rect(ctx, 14, 14, 16, 2, '#fef3c7');
    } else if (shape === 'ice_rock') {
      // Đá phủ băng tuyết sắc cạnh
      poly(ctx, [[7, 36], [11, 18], [21, 11], [34, 15], [41, 26], [39, 37], [22, 40]], mid);
      poly(ctx, [[24, 14], [34, 15], [41, 26], [39, 37], [22, 40], [23, 26]], lo);
      // Mũ băng tuyết sáng phủ trên
      poly(ctx, [[11, 19], [21, 10], [33, 14], [35, 21], [24, 22], [15, 23]], '#bae6fd');
      poly(ctx, [[15, 16], [22, 10], [30, 14], [25, 18]], '#ffffff');
      rect(ctx, 14, 22, 2, 5, '#e0f2fe');
      rect(ctx, 29, 20, 2, 6, '#7dd3fc');
    } else if (shape === 'basalt') {
      // Đá bazan cột lục giác nứt khe dung nham
      rect(ctx, 9, 22, 9, 16, lo);
      rect(ctx, 9, 22, 4, 15, mid);
      rect(ctx, 10, 21, 7, 3, hi);
      rect(ctx, 18, 12, 12, 27, mid);
      rect(ctx, 18, 12, 4, 26, hi);
      rect(ctx, 26, 12, 4, 27, lo);
      rect(ctx, 19, 10, 10, 3, hi);
      rect(ctx, 30, 19, 9, 19, lo);
      rect(ctx, 30, 19, 4, 18, mid);
      rect(ctx, 31, 18, 7, 3, hi);
      // Khe dung nham sáng rực giữa các cột bazan
      rect(ctx, 17, 23, 2, 13, '#ea580c');
      rect(ctx, 17, 26, 1, 7, '#fde047');
      rect(ctx, 29, 21, 2, 14, '#fb923c');
    } else if (shape === 'stalagmite') {
      // Măng đá hang ngầm 3 chóp nhọn dựng đứng
      poly(ctx, [[14, 38], [8, 36], [13, 15], [19, 36]], lo);
      poly(ctx, [[13, 15], [10, 35], [14, 35]], mid);
      poly(ctx, [[31, 38], [26, 36], [33, 18], [39, 37]], lo);
      poly(ctx, [[33, 18], [29, 36], [33, 36]], hi);
      // Chóp chính giữa
      poly(ctx, [[15, 39], [23, 7], [33, 39]], mid);
      poly(ctx, [[23, 7], [15, 39], [23, 39]], hi);
      poly(ctx, [[23, 7], [28, 39], [33, 39]], lo);
    } else if (shape === 'ore_cluster') {
      // Cụm Quặng Sắt ánh kim / Quặng Vàng nhô khối sắc nét
      poly(ctx, [[8, 36], [11, 19], [20, 12], [33, 14], [40, 24], [39, 37], [22, 40]], mid);
      poly(ctx, [[11, 19], [20, 12], [27, 15], [22, 27], [12, 28]], hi);
      poly(ctx, [[27, 15], [33, 14], [40, 24], [39, 37], [22, 40], [22, 27]], lo);
      // Các cục quặng kim loại trồi lên mặt đá
      const chunks = [[13, 22, 7, 5], [25, 17, 8, 6], [28, 28, 7, 5], [17, 30, 6, 4]];
      for (let i = 0; i < chunks.length; i++) {
        const c = chunks[i];
        rect(ctx, c[0], c[1], c[2], c[3], spec.vein);
        rect(ctx, c[0], c[1], c[2] - 2, 2, acc);
        rect(ctx, c[0] + 1, c[1], 2, 1, '#ffffff');
      }
    } else if (shape === 'crystal') {
      // Cụm Tinh Thể đa diện phản quang 4 mũi
      poly(ctx, [[15, 38], [6, 20], [11, 14], [20, 36]], lo);
      poly(ctx, [[11, 14], [6, 20], [13, 34]], mid);
      poly(ctx, [[31, 38], [36, 14], [42, 20], [34, 37]], lo);
      poly(ctx, [[36, 14], [33, 34], [39, 20]], hi);
      // Mũi tinh thể trung tâm lớn
      poly(ctx, [[16, 39], [21, 7], [28, 6], [34, 38]], mid);
      poly(ctx, [[21, 7], [25, 38], [16, 39]], hi);
      poly(ctx, [[28, 6], [34, 38], [26, 38]], lo);
      // Cạnh phản quang sắc trắng
      rect(ctx, 22, 10, 2, 18, '#ffffff');
      rect(ctx, 10, 17, 1, 9, '#ffffff');
      rect(ctx, 35, 17, 1, 8, '#ffffff');
    } else if (shape === 'shard') {
      // Obsidian sắc cạnh góc nghiêng sắc lẹm
      poly(ctx, [[12, 38], [5, 22], [13, 12], [22, 37]], lo);
      poly(ctx, [[13, 12], [8, 24], [15, 36]], mid);
      poly(ctx, [[17, 39], [25, 6], [38, 17], [35, 39]], lo);
      poly(ctx, [[25, 6], [28, 38], [17, 39]], mid);
      poly(ctx, [[25, 6], [23, 28], [19, 25]], hi);
      rect(ctx, 24, 9, 2, 12, acc);
      rect(ctx, 12, 15, 1, 7, acc);
    } else if (shape === 'aether') {
      // Mạch Lõi Aether #00f7ff khảm trong khối đá cổ
      poly(ctx, [[8, 37], [13, 17], [24, 10], [36, 17], [40, 37], [24, 41]], lo);
      poly(ctx, [[13, 17], [24, 10], [25, 28], [11, 31]], mid);
      poly(ctx, [[24, 10], [36, 17], [38, 35], [25, 28]], lo);
      // Mạch năng lượng #00f7ff chạy dọc
      poly(ctx, [[24, 11], [31, 24], [24, 36], [17, 24]], '#00f7ff');
      poly(ctx, [[24, 15], [28, 24], [24, 32], [20, 24]], '#ffffff');
      rect(ctx, 12, 24, 6, 2, '#00f7ff');
      rect(ctx, 30, 24, 6, 2, '#00f7ff');
      rect(ctx, 23, 7, 2, 4, '#fef08a');
    }

    drawCracks(ctx, stage);
    const outlined = applyOutline(src, w, h);
    _nodeCache.set(key, outlined);
    return outlined;
  }

  // ------------------------------------------------------------------------
  // 6. BAKE ĐẾ ĐÁ VỠ / ĐỐNG MẢNH ĐÁ (40x22) KHI KHAI THÁC XONG
  // ------------------------------------------------------------------------
  function bakeRubble(type, zoneId, shadeShift) {
    const rawKey = (type || 'stone').toLowerCase();
    const spec = MINERAL_SPECS[rawKey] || MINERAL_SPECS.stone;
    const key = rawKey + '|rubble|' + (zoneId || 'forest') + '|' + (shadeShift || 0);
    if (_rubbleCache.has(key)) return _rubbleCache.get(key);

    const w = 40, h = 22;
    const src = createCanvas(w, h);
    if (!src) return null;
    const ctx = src.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const hi = shiftHex(spec.hi, shadeShift || 0);
    const mid = shiftHex(spec.mid, shadeShift || 0);
    const lo = shiftHex(spec.lo, shadeShift || 0);

    // Đế đá bị vỡ phẳng ở giữa + các mảnh vụn văng xung quanh
    poly(ctx, [[8, 19], [12, 12], [28, 12], [32, 19], [20, 21]], lo);
    poly(ctx, [[11, 17], [15, 11], [25, 11], [28, 17]], mid);
    rect(ctx, 15, 12, 8, 2, hi);
    // Mảnh vỡ nhỏ 2 bên
    poly(ctx, [[4, 18], [7, 14], [10, 18]], mid);
    poly(ctx, [[30, 18], [34, 13], [37, 18]], lo);
    if (spec.vein) {
      rect(ctx, 18, 14, 3, 2, spec.vein);
      rect(ctx, 32, 16, 2, 2, spec.vein);
    }

    const outlined = applyOutline(src, w, h);
    _rubbleCache.set(key, outlined);
    return outlined;
  }

  // ------------------------------------------------------------------------
  // 7. HÒM TIẾP TẾ 2.5D (bakeChest / drawChest) — GIỮ NGUYÊN CHUẨN v1.8.6
  // ------------------------------------------------------------------------
  function bakeChest(rarity, opened) {
    const r = (rarity || 'common').toLowerCase();
    const key = r + '|' + (opened ? '1' : '0');
    if (_chestCache.has(key)) return _chestCache.get(key);

    const pal = CHEST_PALS[r] || CHEST_PALS.common;
    const w = 36, h = 32;
    const src = createCanvas(w, h);
    if (!src) return null;
    const ctx = src.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Thân hòm dưới
    rect(ctx, 5, 16, 26, 13, pal.woodMid);
    rect(ctx, 5, 16, 5, 13, pal.woodHi);
    rect(ctx, 26, 16, 5, 13, pal.woodLo);
    rect(ctx, 5, 26, 26, 3, pal.woodLo);
    rect(ctx, 5, 16, 26, 2, pal.trim);
    rect(ctx, 5, 27, 26, 2, pal.trim);
    rect(ctx, 8, 16, 3, 13, pal.trim);
    rect(ctx, 25, 16, 3, 13, pal.trim);

    if (opened) {
      rect(ctx, 5, 5, 26, 9, pal.woodLo);
      rect(ctx, 5, 5, 26, 2, pal.trim);
      rect(ctx, 7, 14, 22, 3, '#0f172a');
      if (pal.glow) rect(ctx, 10, 14, 16, 2, pal.glow);
    } else {
      rect(ctx, 5, 9, 26, 7, pal.woodHi);
      rect(ctx, 6, 7, 24, 3, pal.woodHi);
      rect(ctx, 26, 9, 5, 7, pal.woodLo);
      rect(ctx, 8, 7, 3, 9, pal.trim);
      rect(ctx, 25, 7, 3, 9, pal.trim);
      rect(ctx, 15, 14, 6, 6, pal.trim);
      rect(ctx, 17, 16, 2, 2, pal.glow || '#0f172a');
    }

    const outlined = applyOutline(src, w, h);
    _chestCache.set(key, outlined);
    return outlined;
  }

  // ------------------------------------------------------------------------
  // 8. PUBLIC API — KNG.EnvWorldNodes (v1.8.6)
  // ------------------------------------------------------------------------
  const EnvWorldNodes = {
    VERSION: VERSION,
    SIZE_TIERS: SIZE_TIERS,
    BIOME_ROCK_STYLE: BIOME_ROCK_STYLE,
    MINERAL_SPECS: MINERAL_SPECS,
    getCrackStage: getCrackStage,

    getNodeTraits: function (node, zoneId) {
      return resolveNodeTraits(node, zoneId);
    },

    // Đồng bộ bán kính va chạm đá/khoáng sản theo bậc kích thước
    getCollisionRadius: function (node, zoneId) {
      const tr = resolveNodeTraits(node, zoneId);
      const mult = (node && typeof node.scale === 'number' && node.scale > 0) ? node.scale : 1.0;
      return Math.max(8, Math.round(tr.tier.radius * mult));
    },

    bakeMineral: bakeMineral,
    bakeRubble: bakeRubble,
    bakeChest: bakeChest,

    // Hỗ trợ cả signature object (ctx, node, t, zoneId) lẫn positional (ctx, x, y, type, hp, maxHp, seed, t, shake)
    drawMineralNode: function (ctx, nodeOrX, tOrY, zoneOrType, hpArg, maxHpArg, seedArg, tArg, shakeArg) {
      if (!ctx || nodeOrX == null) return false;
      let node, time, zId;
      if (typeof nodeOrX === 'object') {
        node = nodeOrX;
        time = tOrY || 0;
        zId = zoneOrType || node.zoneId || 'forest';
      } else {
        node = {
          x: nodeOrX,
          y: tOrY,
          type: zoneOrType || 'stone',
          hp: hpArg,
          maxHp: maxHpArg,
          seed: seedArg,
          shakeT: shakeArg || 0
        };
        time = tArg || 0;
        zId = 'forest';
      }

      const type = (node.type || node.kind || 'stone').toLowerCase();
      const traits = resolveNodeTraits(node, zId);
      const scale = traits.scale;
      const x = Math.round(node.x || 0);
      const y = Math.round(node.y || 0);

      // Nếu đã khai thác hết (hp <= 0 hoặc depleted) -> vẽ đế đá vỡ / rubble
      const isDepleted = !!(node.depleted || (typeof node.hp === 'number' && node.hp <= 0));
      if (isDepleted) {
        const rubble = bakeRubble(type, zId, traits.shadeShift);
        if (!rubble) return false;
        const rw = Math.round(40 * scale);
        const rh = Math.round(22 * scale);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = 'rgba(10, 14, 22, 0.22)';
        ctx.beginPath();
        ctx.ellipse(x, y + 2, Math.round(16 * scale), Math.round(5 * scale), 0, 0, Math.PI * 2);
        ctx.fill();
        if (traits.flipX) {
          ctx.translate(x, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(rubble, -Math.round(rw / 2), Math.round(y - rh + 4 * scale), rw, rh);
        } else {
          ctx.drawImage(rubble, Math.round(x - rw / 2), Math.round(y - rh + 4 * scale), rw, rh);
        }
        ctx.restore();
        return true;
      }

      const hpRatio = (typeof node.hp === 'number' && typeof node.maxHp === 'number' && node.maxHp > 0)
        ? (node.hp / node.maxHp)
        : 1;
      const stage = getCrackStage(hpRatio);
      const spr = bakeMineral(type, stage, traits.variant, zId, traits.shadeShift);
      if (!spr) return false;

      const shake = node.shakeT > 0 ? Math.sin(time * 62) * Math.min(1, node.shakeT * 5) * 3.8 : 0;
      const sx = Math.round(x + shake);
      const dw = Math.round(48 * scale);
      const dh = Math.round(44 * scale);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = 'rgba(10, 14, 22, 0.30)';
      ctx.beginPath();
      ctx.ellipse(x, y + 3, Math.round(20 * scale), Math.round(7 * scale), 0, 0, Math.PI * 2);
      ctx.fill();

      if (traits.flipX) {
        ctx.translate(sx, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(spr, -Math.round(24 * scale), Math.round(y - 36 * scale), dw, dh);
      } else {
        ctx.drawImage(spr, Math.round(sx - 24 * scale), Math.round(y - 36 * scale), dw, dh);
      }

      // Lấp lánh pixel / Mạch Lõi Aether #00f7ff đập sáng (0% shadowBlur)
      const spec = MINERAL_SPECS[type];
      if (spec && spec.glow) {
        const pulse = Math.sin(time * 4.2 + (traits.hash % 100) * 0.1);
        if (spec.shape === 'aether') {
          const alpha = (0.35 + (pulse + 1) * 0.32).toFixed(2);
          ctx.fillStyle = 'rgba(0, 247, 255, ' + alpha + ')';
          ctx.fillRect(Math.round(sx - 3 * scale), Math.round(y - 22 * scale), Math.round(6 * scale), Math.round(8 * scale));
          if (pulse > 0.3) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.round(sx - 1), Math.round(y - 20 * scale), 2, 4);
          }
        } else if (pulse > 0.38) {
          ctx.fillStyle = '#ffffff';
          const px = Math.round(sx - 5 * scale);
          const py = Math.round(y - 24 * scale);
          ctx.fillRect(px - 2, py, 5, 1);
          ctx.fillRect(px, py - 2, 1, 5);
        }
      }
      ctx.restore();
      return true;
    },

    drawChest: function (ctx, chestOrX, tOrY, tierArg, openedArg, tArg) {
      if (!ctx || chestOrX == null) return false;
      let chest, time;
      if (typeof chestOrX === 'object') {
        chest = chestOrX;
        time = tOrY || 0;
      } else {
        chest = { x: chestOrX, y: tOrY, rarity: tierArg || 'common', opened: !!openedArg };
        time = tArg || 0;
      }
      const r = (chest.rarity || chest.tier || 'common').toLowerCase();
      const opened = !!chest.opened;
      const spr = bakeChest(r, opened);
      if (!spr) return false;

      const scale = chest.scale || 1.15;
      const x = Math.round(chest.x || 0);
      const y = Math.round(chest.y || 0);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = 'rgba(10, 14, 22, 0.30)';
      ctx.beginPath();
      ctx.ellipse(x, y + 3, Math.round(16 * scale), Math.round(5 * scale), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(spr, Math.round(x - 18 * scale), Math.round(y - 26 * scale), Math.round(36 * scale), Math.round(32 * scale));

      const pal = CHEST_PALS[r];
      if (!opened && pal && pal.glow && Math.sin(time * 4 + x) > 0.25) {
        ctx.fillStyle = pal.glow;
        ctx.fillRect(x - 1, Math.round(y - 28 * scale), 2, 2);
      }
      ctx.restore();
      return true;
    },

    drawWaypoint: function (ctx, wpOrX, tOrY, activeArg, tArg) {
      if (!ctx || wpOrX == null) return false;
      let wp, time;
      if (typeof wpOrX === 'object') {
        wp = wpOrX;
        time = tOrY || 0;
      } else {
        wp = { x: wpOrX, y: tOrY, activated: !!activeArg };
        time = tArg || 0;
      }
      const x = Math.round(wp.x || 0);
      const y = Math.round(wp.y || 0);
      const active = !!(wp.activated || wp.unlocked);
      const floatY = active ? Math.round(Math.sin(time * 3.5) * 3) : 0;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = 'rgba(10, 14, 22, 0.34)';
      ctx.beginPath();
      ctx.ellipse(x, y + 3, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      if (active) {
        ctx.strokeStyle = 'rgba(0, 247, 255, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y + 3, 24, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      rect(ctx, x - 12, y - 6, 24, 8, '#334155');
      rect(ctx, x - 12, y - 6, 24, 2, '#94a3b8');
      rect(ctx, x - 6, y - 34, 12, 28, '#475569');
      rect(ctx, x - 6, y - 34, 3, 28, '#cbd5e1');
      rect(ctx, x - 2, y - 28, 4, 18, active ? '#00f7ff' : '#1e293b');

      poly(ctx, [[x, y - 48 + floatY], [x + 6, y - 40 + floatY], [x, y - 34 + floatY], [x - 6, y - 40 + floatY]], active ? '#00f7ff' : '#64748b');
      if (active) rect(ctx, x - 1, y - 42 + floatY, 2, 4, '#ffffff');
      ctx.restore();
      return true;
    },

    drawLootBag: function (ctx, bagOrX, tOrY, rarityArg, tArg) {
      if (!ctx || bagOrX == null) return false;
      let bag, time;
      if (typeof bagOrX === 'object') {
        bag = bagOrX;
        time = tOrY || 0;
      } else {
        bag = { x: bagOrX, y: tOrY, rarity: rarityArg || 'common', isRare: rarityArg && rarityArg !== 'common' };
        time = tArg || 0;
      }
      const x = Math.round(bag.x || 0);
      const y = Math.round(bag.y || 0);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = 'rgba(10, 14, 22, 0.28)';
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      rect(ctx, x - 7, y - 9, 14, 10, '#8c562c');
      rect(ctx, x - 7, y - 9, 14, 2, '#b87d4b');
      rect(ctx, x - 4, y - 12, 8, 3, '#6e472c');
      rect(ctx, x - 5, y - 9, 10, 2, '#facc15');
      if ((bag.isRare || (bag.rarity && bag.rarity !== 'common')) && Math.sin(time * 5 + x) > 0.2) {
        rect(ctx, x + 5, y - 13, 3, 1, '#fef08a');
        rect(ctx, x + 6, y - 14, 1, 3, '#ffffff');
      }
      ctx.restore();
      return true;
    },

    drawWaterRipple: function (ctx, xOrObj, yOrT, tOrKind, seedArg, isLavaArg) {
      if (!ctx) return;
      let x, y, time, seed, isLava, isSwamp;
      if (typeof xOrObj === 'object' && xOrObj) {
        x = xOrObj.x || 0;
        y = xOrObj.y || 0;
        time = yOrT || 0;
        seed = xOrObj.seed || 0;
        isLava = xOrObj.kind === 'lava' || !!xOrObj.isLava;
        isSwamp = xOrObj.kind === 'swamp';
      } else {
        x = xOrObj || 0;
        y = yOrT || 0;
        if (typeof tOrKind === 'string') {
          isLava = tOrKind === 'lava';
          isSwamp = tOrKind === 'swamp';
          time = seedArg || 0;
          seed = isLavaArg || 0;
        } else {
          time = tOrKind || 0;
          seed = seedArg || 0;
          isLava = !!isLavaArg;
          isSwamp = false;
        }
      }
      const phase = (time * 1.6 + seed) % 1;
      const rx = Math.round(4 + phase * 12);
      const alpha = ((1 - phase) * 0.45).toFixed(2);
      ctx.save();
      ctx.strokeStyle = isLava
        ? 'rgba(253, 224, 71, ' + alpha + ')'
        : (isSwamp ? 'rgba(190, 242, 100, ' + alpha + ')' : 'rgba(224, 242, 254, ' + alpha + ')');
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y), rx, Math.max(2, Math.round(rx * 0.36)), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    },

    clearCache: function () {
      _nodeCache.clear();
      _rubbleCache.clear();
      _chestCache.clear();
    }
  };

  KNG.EnvWorldNodes = EnvWorldNodes;
})(typeof window !== 'undefined' ? window : globalThis);

