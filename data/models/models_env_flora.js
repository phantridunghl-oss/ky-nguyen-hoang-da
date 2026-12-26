/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — ENV FLORA & TREES 2.5D (12 BIOMES + CAMP + 6 HANG ĐỘNG)
 * Đường dẫn: data/models/models_env_flora.js (v1.9.0 HD 2.5D — ARK Scale)
 * --------------------------------------------------------------------------
 * Chuẩn HD Pixel Art 2.5D Tự Nhiên & Sống Động (120–240FPS+, 0% shadowBlur):
 *  - Đa dạng dáng cây theo đúng 12 vùng sinh thái + Camp + 6 hang động:
 *      + Cổ thụ tán rộng rễ chùm & cây Đa cổ thụ rễ buông (camp, forest, swamp, tropical_islands)
 *      + Anh Đào tán hồng nhiều tầng (camp, forest, sky_islands)
 *      + Cây Phong lá đỏ cam / vàng rực mùa thu (camp, forest, rocky_mountains)
 *      + Tre trúc nhiều đốt (fresh_valley)
 *      + Đước rễ chùm & liễu rủ (swamp)
 *      + Cây Gỗ Đỏ khổng lồ vỏ sọc, bao báp & xương rồng (redwood_steppe, desert, rocky_mountains)
 *      + Thông đá núi cao & thông tuyết nhiều tầng (rocky_mountains, snow_peaks)
 *      + Dừa / cọ bờ biển có buồng quả (beach, tropical_islands)
 *      + San hô quạt & tảo bẹ biển sâu (deep_ocean, cave_coral)
 *      + Cây cháy mạch than dung nham (volcano_ash, cave_core)
 *      + Cây mạng cơ khí, cây Aether & cây Tinh Thể pha lê (steel_ruins, sky_islands, cave_core, cave_ice)
 *      + Nấm khổng lồ phát quang hang ngầm (cave_moss, cave_poison)
 *  - 5 bậc kích thước chuẩn tỷ lệ sinh tồn ARK theo seed:
 *      0: Small (0.95x), 1: Compact (1.20x), 2: Medium (1.48x),
 *      3: Large (1.88x), 4: Giant/Colossal (2.40x)
 *  - Lật ngang flipX & lệch nhẹ sắc độ (-1/0/+1) theo seed từng node
 *  - Đồng bộ bán kính gốc va chạm theo kích thước (chỉ chặn gốc thân, không chặn tán)
 *  - Tự động làm mờ tán cây (alpha = 0.42) khi người chơi / thú cưỡi đi khuất sau tán Medium/Large/Giant
 *  - Đung đưa gió lệch pha theo seed, rung nảy khi chặt, vết đẽo theo % HP & gốc cây cụt khi chặt xong
 *  - Bụi quả Berry 48x38 dày 3 lớp, 4 màu quả nổi bật (ẩn hạt khi vừa hái)
 *  - Thảm thực vật mặt đất 34x34: dương xỉ lớn, cụm hoa dại, cụm nấm nhỏ, bụi rêu/cỏ rậm, lau sậy, tre nhỏ
 *  - Offscreen Canvas Cache có giới hạn sạch theo (zoneId | style | variant | shadeShift), 0% ctx.shadowBlur
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const VERSION = '1.9.0';
  const OUTLINE = [15, 20, 18, 255];

  const MAX_CACHE_TREE = 512;
  const MAX_CACHE_SMALL = 384;

  const _canopyCache = new Map();
  const _trunkCache = new Map();
  const _stumpCache = new Map();
  const _bushCache = new Map();
  const _decoCache = new Map();

  function setCacheBounded(cache, key, value, limit) {
    if (cache.size >= limit) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey !== undefined) cache.delete(oldestKey);
    }
    cache.set(key, value);
  }

  // ------------------------------------------------------------------------
  // 1. 5 BẬC KÍCH THƯỚC CHUẨN TỶ LỆ SINH TỒN ARK & BÁN KÍNH VA CHẠM GỐC THÂN
  // ------------------------------------------------------------------------
  const SIZE_TIERS = [
    { id: 'small',    scale: 1.55, trunkR: 11, canopyFade: true },
    { id: 'compact',  scale: 1.78, trunkR: 13, canopyFade: true },
    { id: 'medium',   scale: 2.02, trunkR: 16, canopyFade: true },
    { id: 'large',    scale: 2.32, trunkR: 19, canopyFade: true },
    { id: 'giant',    scale: 2.68, trunkR: 22, canopyFade: true },
    // v2.3.7: Đại Cổ Thụ tiền sử (tán rộng ~280–400px, cao ~370–510px)
    { id: 'colossal', scale: 3.45, trunkR: 26, canopyFade: true }
  ];

  // Phân bố tự nhiên: ~15% Đại Cổ Thụ ở ngoài doanh trại (camp kẹp tối đa 'large')
  const TIER_WEIGHTS = [0, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5];

  // ------------------------------------------------------------------------
  // 2. BẢNG MÀU & CHỦNG LOẠI THỰC VẬT CHO CAMP + 12 BIOMES + 6 HANG ĐỘNG
  // ------------------------------------------------------------------------
  const BIOME_PALETTES = {
    camp: {
      styles: ['ancient_oak', 'broadleaf', 'sakura', 'autumn_maple', 'ancient_oak'],
      trunk: ['#9c6b43', '#6e472b', '#422917'],
      leaf: ['#74c668', '#3c8d40', '#1f5426'],
      berryColors: ['#f43f5e', '#fbbf24', '#38bdf8', '#c084fc'],
      grass: ['#86efac', '#22c55e'],
      decoKinds: ['grass', 'wildflower_patch', 'giant_fern', 'flower', 'moss_shrub']
    },
    forest: {
      styles: ['sequoia', 'ancient_oak', 'giant_fern_tree', 'pine', 'sakura', 'autumn_maple', 'banyan'],
      trunk: ['#8c5f3c', '#5c3b23', '#362011'],
      leaf: ['#6bc962', '#2e7d32', '#17421c'],
      berryColors: ['#e11d48', '#38bdf8', '#facc15', '#a855f7'],
      grass: ['#4ade80', '#166534'],
      decoKinds: ['giant_fern', 'tall_grass', 'wildflower_patch', 'mushroom_cluster', 'moss_rock', 'moss_shrub']
    },
    fresh_valley: {
      styles: ['bamboo', 'giant_fern_tree', 'broadleaf', 'willow', 'banyan'],
      trunk: ['#a3e635', '#65a30d', '#365314'],
      leaf: ['#bbf7d0', '#4ade80', '#15803d'],
      berryColors: ['#38bdf8', '#f43f5e', '#fde047', '#c084fc'],
      grass: ['#86efac', '#16a34a'],
      decoKinds: ['bamboo_shoot', 'reed', 'tall_grass', 'wildflower_patch', 'giant_fern', 'moss_rock']
    },
    swamp: {
      styles: ['giant_mushroom', 'mangrove', 'willow', 'banyan', 'giant_fern_tree'],
      trunk: ['#6e604b', '#473e30', '#29231a'],
      leaf: ['#a3b15e', '#657a34', '#39471b'],
      berryColors: ['#c084fc', '#a3e635', '#f43f5e', '#38bdf8'],
      grass: ['#bef264', '#4d7c0f'],
      decoKinds: ['reed', 'giant_fern', 'mushroom_cluster', 'moss_rock', 'tall_grass']
    },
    redwood_steppe: {
      styles: ['sequoia', 'giant_redwood', 'baobab', 'sequoia', 'cactus'],
      trunk: ['#b85c38', '#80381e', '#4a1d0d'],
      leaf: ['#86b049', '#4f7328', '#2a4014'],
      berryColors: ['#fb923c', '#facc15', '#f43f5e', '#c084fc'],
      grass: ['#d9f99d', '#65a30d'],
      decoKinds: ['tall_grass', 'wildflower_patch', 'giant_fern', 'reed', 'moss_rock']
    },
    coastal_meadow: {
      styles: ['palm', 'broadleaf', 'pine', 'palm', 'bamboo'],
      trunk: ['#c68f5e', '#8e623a', '#593a20'],
      leaf: ['#86efac', '#22c55e', '#15803d'],
      berryColors: ['#fbbf24', '#fb7185', '#38bdf8', '#c084fc'],
      grass: ['#d9f99d', '#4ade80'],
      decoKinds: ['reed', 'grass', 'wildflower_patch', 'flower']
    },
    forest_glade: {
      styles: ['broadleaf', 'pine', 'sakura', 'autumn_maple', 'bamboo'],
      trunk: ['#9c754d', '#6b4c2f', '#3d2a18'],
      leaf: ['#bbf7d0', '#4ade80', '#16a34a'],
      berryColors: ['#f43f5e', '#38bdf8', '#fde047', '#c084fc'],
      grass: ['#86efac', '#16a34a'],
      decoKinds: ['wildflower_patch', 'moss_shrub', 'giant_fern', 'flower', 'grass']
    },
    frost_foothills: {
      styles: ['pine', 'snow_pine', 'snow_pine', 'pine'],
      trunk: ['#7a6152', '#4f3c31', '#2e221b'],
      leaf: ['#e0f2fe', '#7dd3fc', '#2a627d'],
      berryColors: ['#60a5fa', '#e0f2fe', '#c084fc', '#f43f5e'],
      grass: ['#cbd5e1', '#64748b'],
      decoKinds: ['fern', 'moss_shrub', 'grass', 'mushroom_cluster']
    },
    charred_canyon: {
      styles: ['giant_redwood', 'charred', 'charred', 'baobab'],
      trunk: ['#734836', '#4a2b20', '#241410'],
      leaf: ['#fb923c', '#b45309', '#451a03'],
      berryColors: ['#fde047', '#fb923c', '#f43f5e', '#c084fc'],
      grass: ['#a8a29e', '#b45309'],
      decoKinds: ['grass', 'fern', 'moss_shrub', 'reed']
    },
    desert: {
      styles: ['cactus', 'baobab', 'cactus', 'palm'],
      trunk: ['#c28e5c', '#8c5d32', '#523318'],
      leaf: ['#84cc16', '#4d7c0f', '#274207'],
      berryColors: ['#facc15', '#fb7185', '#fb923c', '#c084fc'],
      grass: ['#fde68a', '#ca8a04'],
      decoKinds: ['grass', 'flower', 'wildflower_patch', 'reed']
    },
    rocky_mountains: {
      styles: ['pine', 'giant_redwood', 'autumn_maple', 'pine', 'ancient_oak'],
      trunk: ['#826854', '#574436', '#33271e'],
      leaf: ['#709e8f', '#3d695b', '#203d34'],
      berryColors: ['#facc15', '#38bdf8', '#f43f5e', '#a855f7'],
      grass: ['#a8a29e', '#57534e'],
      decoKinds: ['giant_fern', 'moss_shrub', 'wildflower_patch', 'mushroom_cluster', 'grass']
    },
    beach: {
      styles: ['palm', 'palm', 'palm', 'broadleaf'],
      trunk: ['#d4a373', '#a6764c', '#69472b'],
      leaf: ['#84cc16', '#4d7c0f', '#274207'],
      berryColors: ['#fbbf24', '#fb7185', '#38bdf8', '#c084fc'],
      grass: ['#fde68a', '#84cc16'],
      decoKinds: ['reed', 'grass', 'wildflower_patch', 'giant_fern', 'flower']
    },
    tropical_islands: {
      styles: ['palm', 'palm', 'banyan', 'ancient_oak', 'bamboo'],
      trunk: ['#c68f5e', '#946238', '#5c391c'],
      leaf: ['#4ade80', '#16a34a', '#0c5928'],
      berryColors: ['#fb7185', '#facc15', '#38bdf8', '#c084fc'],
      grass: ['#86efac', '#15803d'],
      decoKinds: ['giant_fern', 'wildflower_patch', 'bamboo_shoot', 'moss_shrub', 'reed', 'flower']
    },
    deep_ocean: {
      styles: ['coral', 'kelp', 'coral', 'kelp'],
      trunk: ['#2dd4bf', '#0d9488', '#042f2e'],
      leaf: ['#5eead4', '#0891b2', '#083344'],
      berryColors: ['#f472b6', '#38bdf8', '#fde047', '#c084fc'],
      grass: ['#67e8f9', '#0e7490'],
      decoKinds: ['reed', 'giant_fern', 'moss_shrub', 'flower', 'fern']
    },
    snow_peaks: {
      styles: ['snow_pine', 'snow_pine', 'snow_pine', 'pine'],
      trunk: ['#7a6152', '#4f3c31', '#2e221b'],
      leaf: ['#f0f9ff', '#7dd3fc', '#1e4e6e'],
      berryColors: ['#60a5fa', '#e0f2fe', '#c084fc', '#f43f5e'],
      grass: ['#e0f2fe', '#94a3b8'],
      decoKinds: ['fern', 'moss_shrub', 'grass', 'wildflower_patch', 'mushroom_cluster']
    },
    volcano_ash: {
      styles: ['charred', 'charred', 'charred', 'baobab'],
      trunk: ['#57534e', '#292524', '#141211'],
      leaf: ['#fb923c', '#9a3412', '#431407'],
      berryColors: ['#fde047', '#fb923c', '#f43f5e', '#c084fc'],
      grass: ['#78716c', '#ea580c'],
      decoKinds: ['grass', 'fern', 'mushroom_cluster', 'moss_shrub', 'reed']
    },
    steel_ruins: {
      styles: ['cyber', 'crystal_tree', 'cyber', 'charred'],
      trunk: ['#94a3b8', '#475569', '#1e293b'],
      leaf: ['#5ef2ff', '#0284c7', '#082f49'],
      berryColors: ['#00f7ff', '#facc15', '#c084fc', '#f43f5e'],
      grass: ['#64748b', '#0ea5e9'],
      decoKinds: ['grass', 'reed', 'moss_shrub', 'wildflower_patch', 'fern']
    },
    sky_islands: {
      styles: ['aether', 'crystal_tree', 'sakura', 'aether', 'ancient_oak'],
      trunk: ['#fef08a', '#b45309', '#5e2a07'],
      leaf: ['#e0e7ff', '#818cf8', '#312e81'],
      berryColors: ['#00f7ff', '#f5d0fe', '#fde047', '#38bdf8'],
      grass: ['#c7d2fe', '#6366f1'],
      decoKinds: ['wildflower_patch', 'giant_fern', 'flower', 'moss_shrub', 'grass']
    },
    // 6 Hang động
    cave_moss: {
      styles: ['mushroom', 'mushroom', 'willow', 'mushroom'],
      trunk: ['#d6d3d1', '#a8a29e', '#57534e'],
      leaf: ['#4ade80', '#16a34a', '#064e3b'],
      berryColors: ['#86efac', '#38bdf8', '#fde047', '#c084fc'],
      grass: ['#4ade80', '#065f46'],
      decoKinds: ['mushroom_cluster', 'moss_shrub', 'giant_fern', 'fern', 'flower']
    },
    cave_poison: {
      styles: ['mushroom', 'mushroom', 'mangrove', 'mushroom'],
      trunk: ['#a8a29e', '#78716c', '#44403c'],
      leaf: ['#d8b4fe', '#9333ea', '#3b0764'],
      berryColors: ['#a3e635', '#c084fc', '#38bdf8', '#f43f5e'],
      grass: ['#c084fc', '#4d7c0f'],
      decoKinds: ['mushroom_cluster', 'giant_fern', 'moss_shrub', 'reed', 'flower']
    },
    cave_mountain: {
      styles: ['mushroom', 'pine', 'ancient_oak', 'mushroom'],
      trunk: ['#78716c', '#44403c', '#1c1917'],
      leaf: ['#94a3b8', '#475569', '#1e293b'],
      berryColors: ['#facc15', '#38bdf8', '#fb923c', '#c084fc'],
      grass: ['#94a3b8', '#334155'],
      decoKinds: ['mushroom_cluster', 'moss_shrub', 'fern', 'grass']
    },
    cave_coral: {
      styles: ['coral', 'mushroom', 'kelp', 'coral'],
      trunk: ['#f9a8d4', '#db2777', '#831843'],
      leaf: ['#67e8f9', '#0284c7', '#0c4a6e'],
      berryColors: ['#f472b6', '#38bdf8', '#fde047', '#c084fc'],
      grass: ['#f472b6', '#0e7490'],
      decoKinds: ['giant_fern', 'mushroom_cluster', 'wildflower_patch', 'moss_shrub', 'reed']
    },
    cave_ice: {
      styles: ['snow_pine', 'crystal_tree', 'mushroom', 'snow_pine'],
      trunk: ['#bae6fd', '#0284c7', '#0c4a6e'],
      leaf: ['#ffffff', '#38bdf8', '#0369a1'],
      berryColors: ['#e0f2fe', '#38bdf8', '#c084fc', '#facc15'],
      grass: ['#bae6fd', '#0369a1'],
      decoKinds: ['moss_shrub', 'mushroom_cluster', 'fern', 'grass', 'flower']
    },
    cave_core: {
      styles: ['charred', 'crystal_tree', 'mushroom', 'cyber'],
      trunk: ['#57534e', '#292524', '#0c0a09'],
      leaf: ['#fde047', '#ea580c', '#7c2d12'],
      berryColors: ['#fde047', '#00f7ff', '#fb923c', '#f43f5e'],
      grass: ['#fb923c', '#7c2d12'],
      decoKinds: ['mushroom_cluster', 'moss_shrub', 'grass', 'fern', 'reed']
    }
  };

  function getPalette(zoneId) {
    return BIOME_PALETTES[zoneId] || BIOME_PALETTES.forest;
  }

  // ------------------------------------------------------------------------
  // 3. TIỆN ÍCH HASH SEED, CHỈNH SẮC ĐỘ & CANVAS PIXEL ART 0% SHADOWBLUR
  // ------------------------------------------------------------------------
  function hashInt(n) {
    let x = (Math.floor(n) | 0) ^ 0x5bf03635;
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return (x ^ (x >>> 16)) >>> 0;
  }

  function resolveSeed(node) {
    if (!node) return 17;
    if (typeof node.seed === 'number' && !isNaN(node.seed)) return node.seed;
    const x = Math.round((node.x || 0) * 13);
    const y = Math.round((node.y || 0) * 31);
    return hashInt(x ^ (y << 3));
  }

  function resolveNodeTraits(node, zoneId) {
    const h = hashInt(resolveSeed(node));
    const pal = getPalette(zoneId || (node && node.zoneId) || 'forest');

    let tierIdx;
    if (node && typeof node.sizeTier === 'number') {
      tierIdx = Math.max(0, Math.min(SIZE_TIERS.length - 1, Math.floor(node.sizeTier)));
    } else if (node && typeof node.sizeTier === 'string') {
      const found = SIZE_TIERS.findIndex(function (t) { return t.id === node.sizeTier; });
      tierIdx = found >= 0 ? found : TIER_WEIGHTS[h % TIER_WEIGHTS.length];
    } else {
      tierIdx = TIER_WEIGHTS[h % TIER_WEIGHTS.length];
    }
    const resolvedZid = zoneId || (node && node.zoneId) || 'forest';
    if (resolvedZid === 'camp' && tierIdx > 3) tierIdx = 3; // Tránh Đại Cổ Thụ che công trình Doanh Trại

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
    const styleIdx = (node && typeof node.variant === 'number')
      ? (Math.abs(Math.floor(node.variant)) % pal.styles.length)
      : ((h >>> 4) % pal.styles.length);
    const style = (node && node.treeStyle) || pal.styles[styleIdx];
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
      style: style,
      pal: pal
    };
  }

  function shiftHex(hex, step) {
    if (!step || !hex || hex[0] !== '#' || hex.length !== 7) return hex;
    const delta = step * 16;
    const r = Math.max(0, Math.min(255, parseInt(hex.slice(1, 3), 16) + delta));
    const g = Math.max(0, Math.min(255, parseInt(hex.slice(3, 5), 16) + Math.round(delta * 0.85)));
    const b = Math.max(0, Math.min(255, parseInt(hex.slice(5, 7), 16) - Math.round(delta * 0.4)));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function shiftTriple(arr, step) {
    if (!step) return arr;
    return [shiftHex(arr[0], step), shiftHex(arr[1], step), shiftHex(arr[2], step)];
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

  function rect(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function poly(ctx, pts, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
    ctx.closePath();
    ctx.fill();
  }

  function puff(ctx, cx, cy, rx, ry, cols) {
    ctx.fillStyle = cols[2];
    ctx.beginPath();
    ctx.ellipse(Math.round(cx), Math.round(cy + 2), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cols[1];
    ctx.beginPath();
    ctx.ellipse(Math.round(cx), Math.round(cy), Math.max(2, rx - 1), Math.max(2, ry - 1), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cols[0];
    ctx.beginPath();
    ctx.ellipse(Math.round(cx - rx * 0.25), Math.round(cy - ry * 0.28), Math.max(2, Math.round(rx * 0.52)), Math.max(2, Math.round(ry * 0.45)), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function getCrystalColors(zoneId, shadeShift) {
    if (zoneId === 'cave_core') {
      return shiftTriple(['#fef08a', '#fb923c', '#9a3412'], shadeShift || 0);
    }
    if (zoneId === 'cave_ice') {
      return shiftTriple(['#ffffff', '#7dd3fc', '#0284c7'], shadeShift || 0);
    }
    if (zoneId === 'steel_ruins') {
      return shiftTriple(['#a5f3fc', '#06b6d4', '#155e75'], shadeShift || 0);
    }
    return shiftTriple(['#f5d0fe', '#a855f7', '#581c87'], shadeShift || 0);
  }

  // ------------------------------------------------------------------------
  // 4. BAKE THÂN CÂY (48x64) — ĐA DẠNG RỄ CHÙM, ANH ĐÀO, PHONG, ĐA, GỖ ĐỎ, TINH THỂ
  // ------------------------------------------------------------------------
  function bakeTrunk(zoneId, style, variant, shadeShift) {
    const key = zoneId + '|tr|' + style + '|' + (variant % 4) + '|' + (shadeShift || 0);
    if (_trunkCache.has(key)) return _trunkCache.get(key);

    const w = 48, h = 64;
    const src = createCanvas(w, h);
    if (!src) return null;
    const ctx = src.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const pal = getPalette(zoneId);
    const tr = shiftTriple(pal.trunk, shadeShift || 0);
    const lf = shiftTriple(pal.leaf, shadeShift || 0);
    const v = variant % 4;

    if (style === 'bamboo') {
      const stalks = [[17, 60, 4, 42], [23, 62, 5, 48], [30, 59, 4, 40]];
      for (let i = 0; i < stalks.length; i++) {
        const s = stalks[i];
        rect(ctx, s[0], s[1] - s[3], s[2], s[3], tr[1]);
        rect(ctx, s[0], s[1] - s[3], 2, s[3], tr[0]);
        rect(ctx, s[0] + s[2] - 1, s[1] - s[3], 1, s[3], tr[2]);
        for (let ny = s[1] - 8; ny > s[1] - s[3] + 4; ny -= 8) {
          rect(ctx, s[0] - 1, ny, s[2] + 2, 2, tr[2]);
          rect(ctx, s[0], ny - 1, s[2], 1, tr[0]);
        }
      }
    } else if (style === 'palm') {
      const lean = v % 2 === 0 ? -1 : 1;
      for (let i = 0; i < 13; i++) {
        const py = 58 - i * 4;
        const px = 21 + Math.round(Math.sin(i * 0.30) * 5 * lean);
        const bw = Math.max(5, 9 - Math.floor(i * 0.25));
        rect(ctx, px, py, bw, 5, tr[1]);
        rect(ctx, px, py, 2, 4, tr[0]);
        rect(ctx, px + bw - 2, py, 2, 5, tr[2]);
        rect(ctx, px, py + 4, bw, 1, tr[2]);
      }
      // Gốc rễ dừa bám cát
      poly(ctx, [[16, 61], [23, 55], [32, 61]], tr[2]);
    } else if (style === 'baobab') {
      // Thân bao báp phình to, vỏ nứt ngang + rễ bạnh (cắm sâu vào tán lá)
      poly(ctx, [[11, 61], [15, 48], [16, 16], [32, 16], [33, 48], [37, 61]], tr[1]);
      poly(ctx, [[15, 58], [17, 16], [23, 16], [21, 58]], tr[0]);
      poly(ctx, [[27, 16], [32, 16], [36, 61], [29, 61]], tr[2]);
      // Cành tỏa chữ V đặc trưng
      poly(ctx, [[18, 26], [11, 12], [15, 12], [21, 24]], tr[1]);
      poly(ctx, [[29, 26], [36, 12], [32, 12], [26, 24]], tr[2]);
      rect(ctx, 20, 38, 2, 12, tr[2]);
      rect(ctx, 26, 42, 2, 10, tr[2]);
    } else if (style === 'cactus') {
      // Xương rồng Saguaro nhiều nhánh & gân sọc
      rect(ctx, 20, 18, 8, 42, lf[1]);
      rect(ctx, 21, 17, 6, 43, lf[1]);
      rect(ctx, 21, 18, 2, 41, lf[0]);
      rect(ctx, 26, 18, 2, 41, lf[2]);
      // Nhánh trái
      rect(ctx, 11, 30, 9, 5, lf[1]);
      rect(ctx, 11, 20, 5, 13, lf[1]);
      rect(ctx, 12, 20, 2, 11, lf[0]);
      // Nhánh phải
      rect(ctx, 28, 36, 9, 5, lf[2]);
      rect(ctx, 32, 24, 5, 15, lf[1]);
      rect(ctx, 33, 24, 2, 12, lf[0]);
      // Gai pixel nhỏ
      rect(ctx, 19, 24, 1, 1, '#fef08a');
      rect(ctx, 28, 28, 1, 1, '#fef08a');
      rect(ctx, 10, 23, 1, 1, '#fef08a');
      rect(ctx, 37, 27, 1, 1, '#fef08a');
    } else if (style === 'mangrove') {
      // Đước đầm lầy: rễ chống chằng chịt nhô khỏi mặt bùn (cắm sâu vào tán)
      rect(ctx, 19, 16, 10, 32, tr[1]);
      rect(ctx, 20, 16, 3, 30, tr[0]);
      rect(ctx, 26, 16, 3, 32, tr[2]);
      // 4 chân rễ chống
      poly(ctx, [[19, 44], [9, 61], [13, 61], [21, 48]], tr[1]);
      poly(ctx, [[22, 46], [17, 62], [20, 62], [24, 48]], tr[0]);
      poly(ctx, [[26, 46], [29, 62], [32, 62], [27, 48]], tr[2]);
      poly(ctx, [[28, 44], [38, 61], [35, 61], [26, 48]], tr[2]);
    } else if (style === 'banyan') {
      // Cây Đa Cổ Thụ thân rộng đồ sộ + rễ phụ buông rủ từ tán xuống chạm đất
      poly(ctx, [[7, 62], [14, 48], [15, 12], [33, 12], [34, 48], [41, 62]], tr[1]);
      poly(ctx, [[10, 62], [16, 48], [17, 12], [23, 12], [21, 56], [15, 62]], tr[0]);
      poly(ctx, [[27, 12], [33, 12], [35, 49], [41, 62], [32, 62], [28, 50]], tr[2]);
      // Cành lớn vươn ngang đỡ tán
      poly(ctx, [[16, 22], [5, 14], [8, 11], [19, 18]], tr[1]);
      poly(ctx, [[32, 22], [43, 14], [40, 11], [29, 18]], tr[2]);
      // Rễ phụ buông rủ từ cành xuống đất (đặc trưng cây Đa)
      rect(ctx, 8, 17, 2, 43, tr[2]);
      rect(ctx, 8, 17, 1, 39, tr[0]);
      rect(ctx, 12, 20, 2, 41, tr[1]);
      rect(ctx, 35, 20, 2, 41, tr[2]);
      rect(ctx, 39, 17, 2, 43, tr[1]);
      rect(ctx, 39, 17, 1, 38, tr[0]);
      // Gân vỏ & hốc rễ giữa
      rect(ctx, 22, 30, 2, 20, tr[2]);
      rect(ctx, 27, 36, 1, 16, tr[2]);
    } else if (style === 'giant_redwood' || style === 'sequoia') {
      // Cây Gỗ Đỏ / Đại Cổ Thụ Sequoia siêu cao đồ sộ, vỏ sọc dọc đỏ nâu
      const rw = shiftTriple(style === 'sequoia' ? ['#d47448', '#964222', '#4f1f0e'] : ['#c86a42', '#8f3f21', '#4d1e0d'], shadeShift || 0);
      poly(ctx, [[5, 62], [12, 48], [14, 8], [34, 8], [36, 48], [43, 62]], rw[1]);
      poly(ctx, [[8, 62], [14, 48], [15, 8], [22, 8], [21, 58], [14, 62]], rw[0]);
      poly(ctx, [[28, 8], [34, 8], [37, 49], [43, 62], [33, 62], [29, 50]], rw[2]);
      rect(ctx, 18, 12, 1, 46, rw[2]);
      rect(ctx, 22, 10, 2, 48, rw[2]);
      rect(ctx, 27, 13, 1, 45, rw[0]);
      rect(ctx, 31, 14, 1, 44, rw[2]);
      poly(ctx, [[20, 50], [24, 62], [28, 62], [27, 50]], rw[2]);
      rect(ctx, 22, 52, 2, 8, rw[0]);
    } else if (style === 'giant_fern_tree') {
      // Thân Dương Xỉ Cổ Đại có vân đốt lá rụng
      const ft = shiftTriple(['#a37d52', '#6e4e2e', '#3c2815'], shadeShift || 0);
      poly(ctx, [[16, 61], [19, 44], [20, 14], [28, 14], [29, 44], [32, 61]], ft[1]);
      rect(ctx, 20, 14, 3, 45, ft[0]);
      rect(ctx, 26, 14, 3, 46, ft[2]);
      for (let fy = 18; fy < 56; fy += 5) {
        rect(ctx, 19, fy, 10, 2, ft[2]);
        rect(ctx, 20, fy + 1, 5, 1, ft[0]);
      }
    } else if (style === 'sakura') {
      // Thân Anh Đào nâu sẫm uốn duyên dáng + cành vươn mềm mại (cắm sâu vào tán)
      const sk = shiftTriple(['#8c6252', '#5c3c31', '#36211b'], shadeShift || 0);
      const lean = v % 2 === 0 ? -1 : 1;
      poly(ctx, [[15, 61], [19, 46], [20 + lean, 14], [28 + lean, 14], [29, 46], [33, 61]], sk[1]);
      poly(ctx, [[17, 60], [20, 45], [21 + lean, 14], [24 + lean, 14], [23, 56]], sk[0]);
      poly(ctx, [[26 + lean, 14], [28 + lean, 14], [30, 47], [33, 61], [27, 61]], sk[2]);
      // Cành chia nhánh tỏa
      poly(ctx, [[21 + lean, 26], [11, 16], [14, 14], [23 + lean, 22]], sk[1]);
      poly(ctx, [[27 + lean, 25], [37, 15], [34, 13], [25 + lean, 21]], sk[2]);
      // Vài cánh hoa anh đào rơi quanh gốc
      rect(ctx, 10, 59, 2, 2, '#f9a8d4');
      rect(ctx, 35, 58, 2, 2, '#fbcfe8');
      rect(ctx, 22, 60, 2, 1, '#f472b6');
    } else if (style === 'autumn_maple') {
      // Thân cây Phong vỏ nâu xám thẳng khỏe, rễ nổi (cắm sâu vào tán)
      const mp = shiftTriple(['#8c725e', '#5e493b', '#382a21'], shadeShift || 0);
      poly(ctx, [[12, 61], [17, 49], [18, 14], [30, 14], [31, 49], [36, 61]], mp[1]);
      poly(ctx, [[14, 61], [18, 49], [19, 14], [23, 14], [22, 58]], mp[0]);
      poly(ctx, [[27, 14], [30, 14], [32, 50], [36, 61], [29, 61]], mp[2]);
      poly(ctx, [[19, 24], [11, 15], [14, 14], [21, 21]], mp[1]);
      poly(ctx, [[29, 24], [37, 15], [34, 14], [27, 21]], mp[2]);
      rect(ctx, 23, 30, 1, 18, mp[2]);
      // Lá phong rụng dưới gốc
      rect(ctx, 9, 59, 3, 2, '#ea580c');
      rect(ctx, 36, 58, 3, 2, '#f59e0b');
    } else if (style === 'crystal_tree') {
      // Thân Tinh Thể Aether / Pha Lê góc cạnh phát sáng bằng pixel màu (cắm sâu vào tán)
      const cr = getCrystalColors(zoneId, shadeShift || 0);
      poly(ctx, [[14, 61], [18, 46], [19, 12], [29, 12], [30, 46], [34, 61]], cr[2]);
      poly(ctx, [[17, 60], [20, 45], [20, 12], [25, 12], [24, 58]], cr[1]);
      poly(ctx, [[21, 56], [22, 14], [24, 14], [23, 56]], cr[0]);
      // Nhánh pha lê góc cạnh đâm chéo
      poly(ctx, [[19, 38], [10, 26], [13, 24], [20, 34]], cr[1]);
      poly(ctx, [[29, 36], [38, 24], [35, 22], [28, 32]], cr[2]);
      // Chóp tinh thể nhỏ ở chân gốc
      poly(ctx, [[10, 61], [13, 50], [16, 61]], cr[1]);
      poly(ctx, [[32, 61], [35, 51], [38, 61]], cr[0]);
      rect(ctx, 23, 28, 2, 16, '#ffffff');
    } else if (style === 'coral') {
      // Đế san hô đá vôi phân nhánh
      poly(ctx, [[16, 61], [20, 44], [28, 44], [32, 61]], tr[2]);
      poly(ctx, [[20, 46], [12, 26], [17, 26], [23, 44]], tr[1]);
      poly(ctx, [[25, 46], [35, 24], [31, 24], [24, 44]], tr[0]);
      rect(ctx, 22, 26, 4, 24, tr[1]);
    } else if (style === 'kelp') {
      for (let i = 0; i < 12; i++) {
        const py = 58 - i * 4;
        const px = 21 + Math.round(Math.sin(i * 0.7 + v) * 3);
        rect(ctx, px, py, 5, 5, tr[1]);
        rect(ctx, px, py, 2, 4, tr[0]);
      }
    } else if (style === 'mushroom' || style === 'giant_mushroom') {
      const mW = style === 'giant_mushroom' ? 18 : 14;
      poly(ctx, [[24 - Math.round(mW * 0.65), 60], [24 - Math.round(mW * 0.4), 24], [24 + Math.round(mW * 0.4), 24], [24 + Math.round(mW * 0.65), 60]], tr[1]);
      poly(ctx, [[24 - Math.round(mW * 0.48), 59], [24 - Math.round(mW * 0.32), 24], [24, 24], [23, 59]], tr[0]);
      poly(ctx, [[26, 24], [24 + Math.round(mW * 0.4), 24], [24 + Math.round(mW * 0.65), 60], [28, 60]], tr[2]);
      // Vòng bào tử trên thân nấm
      rect(ctx, 24 - Math.round(mW * 0.45), 42, Math.round(mW * 0.9), 2, tr[2]);
      rect(ctx, 24 - Math.round(mW * 0.38), 41, Math.round(mW * 0.76), 1, tr[0]);
    } else if (style === 'ancient_oak') {
      // Cây cổ thụ thân rộng + rễ chùm lan rộng hai bên (cắm sâu vào tán)
      poly(ctx, [[8, 61], [15, 50], [17, 14], [31, 14], [33, 50], [40, 61]], tr[1]);
      poly(ctx, [[11, 61], [17, 50], [18, 14], [23, 14], [21, 56], [15, 61]], tr[0]);
      poly(ctx, [[27, 14], [31, 14], [34, 51], [40, 61], [32, 61], [28, 50]], tr[2]);
      // Rễ giữa nhô lên
      poly(ctx, [[21, 53], [24, 62], [27, 62], [26, 53]], tr[2]);
      rect(ctx, 22, 53, 2, 7, tr[0]);
      // Rãnh vỏ cây
      rect(ctx, 21, 30, 1, 14, tr[2]);
      rect(ctx, 26, 34, 1, 12, tr[2]);
    } else if (style === 'charred') {
      // Thân cháy đen có khe mạch than dung nham phát sáng (cắm sâu vào tán)
      poly(ctx, [[13, 60], [18, 48], [19, 14], [29, 14], [30, 48], [35, 60]], tr[1]);
      rect(ctx, 20, 16, 3, 40, tr[0]);
      rect(ctx, 26, 16, 3, 42, tr[2]);
      // Mạch than đỏ cam (0% shadowBlur)
      rect(ctx, 23, 30, 2, 16, '#fb923c');
      rect(ctx, 23, 34, 1, 8, '#fde047');
      rect(ctx, 19, 44, 4, 2, '#ea580c');
    } else {
      // Thân chuẩn (broadleaf, redwood, pine, snow_pine, willow, cyber, aether)
      const isThick = style === 'redwood' || style === 'aether';
      const tw = isThick ? 14 : 10;
      const tx = Math.round(24 - tw / 2);
      rect(ctx, tx, 14, tw, 44, tr[1]);
      rect(ctx, tx, 14, 3, 43, tr[0]);
      rect(ctx, tx + tw - 3, 14, 3, 44, tr[2]);
      poly(ctx, [[tx - 5, 60], [tx + 1, 51], [tx + 4, 60]], tr[1]);
      poly(ctx, [[tx + tw + 5, 60], [tx + tw - 1, 51], [tx + tw - 4, 60]], tr[2]);
      rect(ctx, tx + 4, 34, 1, 10, tr[2]);
      if (style === 'cyber') {
        rect(ctx, 23, 20, 2, 32, '#00f7ff');
      }
    }

    const outlined = applyOutline(src, w, h);
    setCacheBounded(_trunkCache, key, outlined, MAX_CACHE_TREE);
    return outlined;
  }

  // ------------------------------------------------------------------------
  // 5. BAKE TÁN LÁ XẾP TẦNG 3 SẮC ĐỘ (64x56) — TÁCH RIÊNG ĐỂ ĐUNG ĐƯA & FADE 0.42
  // ------------------------------------------------------------------------
  function bakeCanopy(zoneId, style, variant, shadeShift) {
    const key = zoneId + '|cp|' + style + '|' + (variant % 4) + '|' + (shadeShift || 0);
    if (_canopyCache.has(key)) return _canopyCache.get(key);

    const w = (style === 'sequoia' || style === 'giant_mushroom' || style === 'banyan') ? 80 : 64;
    const h = (style === 'sequoia') ? 68 : 56;
    const ox = (w - 64) / 2;
    const oy = h - 56;
    const src = createCanvas(w, h);
    if (!src) return null;
    const ctx = src.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.translate(ox, oy);

    const pal = getPalette(zoneId);
    const lf = shiftTriple(pal.leaf, shadeShift || 0);
    const tr = shiftTriple(pal.trunk, shadeShift || 0);
    const v = variant % 4;
    const berryCol = pal.berryColors[v % pal.berryColors.length];

    if (style === 'sequoia') {
      // Đại Cổ Thụ Sequoia tán siêu rộng 6 tầng sắc nét
      const sqLeaf = shiftTriple(['#86c754', '#3f7d29', '#193b14'], shadeShift || 0);
      const tiers = [
        { y: 52, halfW: 38, th: 16 },
        { y: 40, halfW: 35, th: 16 },
        { y: 28, halfW: 30, th: 16 },
        { y: 16, halfW: 24, th: 15 },
        { y: 6,  halfW: 17, th: 13 },
        { y: -2, halfW: 10, th: 10 }
      ];
      for (let i = 0; i < tiers.length; i++) {
        const ti = tiers[i];
        poly(ctx, [[32, ti.y - ti.th], [32 + ti.halfW, ti.y], [32 - ti.halfW, ti.y]], sqLeaf[2]);
        poly(ctx, [[32, ti.y - ti.th], [32 + ti.halfW - 5, ti.y - 2], [32 - ti.halfW + 3, ti.y - 1]], sqLeaf[1]);
        poly(ctx, [[32, ti.y - ti.th], [32 - ti.halfW + 4, ti.y - 2], [31, ti.y - 3]], sqLeaf[0]);
      }
    } else if (style === 'giant_fern_tree') {
      // Tán Dương Xỉ Cổ Đại 9 tàu lá xòe rộng kiểu Kỷ Jura
      const fnLeaf = shiftTriple(['#a3e635', '#4d9a2a', '#1b4714'], shadeShift || 0);
      const fronds = [
        [[32, 30], [6, 18], [2, 28], [22, 28]],
        [[32, 30], [58, 18], [62, 28], [42, 28]],
        [[32, 30], [10, 8], [4, 16], [24, 24]],
        [[32, 30], [54, 8], [60, 16], [40, 24]],
        [[32, 30], [18, 2], [26, 2], [30, 20]],
        [[32, 30], [46, 2], [38, 2], [34, 20]],
        [[32, 30], [10, 38], [4, 48], [24, 38]],
        [[32, 30], [54, 38], [60, 48], [40, 38]],
        [[32, 30], [26, 42], [32, 48], [38, 42]]
      ];
      for (let i = 0; i < fronds.length; i++) {
        poly(ctx, fronds[i], i % 2 === 0 ? fnLeaf[1] : fnLeaf[2]);
        poly(ctx, [fronds[i][0], fronds[i][1], fronds[i][3]], fnLeaf[0]);
      }
      rect(ctx, 29, 26, 6, 6, '#365314');
    } else if (style === 'pine' || style === 'snow_pine') {
      // Thông nhiều tầng (4 tầng sắc nét)
      const tiers = [
        { y: 48, halfW: 25, th: 16 },
        { y: 37, halfW: 21, th: 15 },
        { y: 26, halfW: 16, th: 14 },
        { y: 15, halfW: 10, th: 12 }
      ];
      for (let i = 0; i < tiers.length; i++) {
        const ti = tiers[i];
        poly(ctx, [[32, ti.y - ti.th], [32 + ti.halfW, ti.y], [32 - ti.halfW, ti.y]], lf[2]);
        poly(ctx, [[32, ti.y - ti.th], [32 + ti.halfW - 4, ti.y - 2], [32 - ti.halfW + 2, ti.y - 1]], lf[1]);
        poly(ctx, [[32, ti.y - ti.th], [32 - ti.halfW + 3, ti.y - 2], [31, ti.y - 3]], lf[0]);
        if (style === 'snow_pine') {
          poly(ctx, [[32, ti.y - ti.th], [32 + Math.round(ti.halfW * 0.55), ti.y - Math.round(ti.th * 0.35)], [32 - Math.round(ti.halfW * 0.65), ti.y - Math.round(ti.th * 0.32)]], '#f8fafc');
        }
      }
    } else if (style === 'giant_redwood') {
      // Tán thông chóp 5 tầng siêu cao & rậm cho cây Gỗ Đỏ khổng lồ
      const rwLeaf = shiftTriple(['#7ab34b', '#3f6d26', '#1e3a12'], shadeShift || 0);
      const tiers = [
        { y: 52, halfW: 27, th: 14 },
        { y: 42, halfW: 24, th: 14 },
        { y: 32, halfW: 20, th: 14 },
        { y: 22, halfW: 15, th: 13 },
        { y: 12, halfW: 9,  th: 10 }
      ];
      for (let i = 0; i < tiers.length; i++) {
        const ti = tiers[i];
        poly(ctx, [[32, ti.y - ti.th], [32 + ti.halfW, ti.y], [32 - ti.halfW, ti.y]], rwLeaf[2]);
        poly(ctx, [[32, ti.y - ti.th], [32 + ti.halfW - 4, ti.y - 2], [32 - ti.halfW + 2, ti.y - 1]], rwLeaf[1]);
        poly(ctx, [[32, ti.y - ti.th], [32 - ti.halfW + 3, ti.y - 2], [31, ti.y - 3]], rwLeaf[0]);
      }
    } else if (style === 'sakura') {
      // Cây Anh Đào tán hồng nhiều tầng, điểm cánh hoa sáng
      const skLeaf = shiftTriple(['#fbcfe8', '#f472b6', '#be185d'], shadeShift || 0);
      const shiftX = (v - 1.5) * 1.5;
      puff(ctx, 14 + shiftX, 32, 13, 10, skLeaf);
      puff(ctx, 50 + shiftX, 31, 13, 10, skLeaf);
      puff(ctx, 32, 34, 17, 11, skLeaf);
      puff(ctx, 21 + shiftX, 20, 14, 10, skLeaf);
      puff(ctx, 43 + shiftX, 20, 14, 10, skLeaf);
      puff(ctx, 32, 13, 13, 9, skLeaf);
      // Điểm cụm cánh hoa sáng & cánh rơi nhẹ
      const petals = [[15, 26], [24, 15], [34, 10], [44, 17], [49, 28], [29, 27], [19, 34], [40, 32]];
      for (let i = 0; i < petals.length; i++) {
        rect(ctx, petals[i][0], petals[i][1], 2, 2, i % 2 === 0 ? '#ffffff' : '#fff1f2');
      }
      rect(ctx, 11, 44, 2, 2, '#fbcfe8');
      rect(ctx, 51, 43, 2, 2, '#f9a8d4');
      rect(ctx, 26, 47, 2, 1, '#fff1f2');
    } else if (style === 'autumn_maple') {
      // Cây Phong lá đỏ cam / vàng rực nhiều tầng
      const mpLeaf = (v % 2 === 0)
        ? shiftTriple(['#fdba74', '#ea580c', '#9a3412'], shadeShift || 0)
        : shiftTriple(['#fef08a', '#f59e0b', '#b45309'], shadeShift || 0);
      const accent = (v % 2 === 0) ? '#fde047' : '#ef4444';
      puff(ctx, 14, 33, 13, 10, mpLeaf);
      puff(ctx, 50, 33, 13, 10, mpLeaf);
      puff(ctx, 32, 35, 16, 11, mpLeaf);
      puff(ctx, 22, 21, 14, 10, mpLeaf);
      puff(ctx, 42, 21, 14, 10, mpLeaf);
      puff(ctx, 32, 13, 13, 9, mpLeaf);
      // Chóp lá phong sáng nổi bật
      rect(ctx, 18, 17, 3, 2, accent);
      rect(ctx, 32, 9, 3, 2, accent);
      rect(ctx, 45, 22, 3, 2, accent);
      rect(ctx, 26, 28, 3, 2, accent);
      rect(ctx, 13, 31, 2, 2, '#fef08a');
      rect(ctx, 48, 34, 2, 2, '#fef08a');
    } else if (style === 'banyan') {
      // Tán Đa Cổ Thụ cực rộng nhiều tầng + rễ phụ buông rủ dưới mép tán
      // Vẽ rễ phụ buông xuống trước để nằm ngay dưới mép tán
      const roots = [[10, 36, 16], [16, 38, 15], [46, 38, 15], [52, 36, 16]];
      for (let i = 0; i < roots.length; i++) {
        rect(ctx, roots[i][0], roots[i][1], 2, roots[i][2], tr[2]);
        rect(ctx, roots[i][0], roots[i][1], 1, roots[i][2] - 2, tr[0]);
      }
      puff(ctx, 12, 31, 13, 10, lf);
      puff(ctx, 52, 31, 13, 10, lf);
      puff(ctx, 24, 34, 15, 11, lf);
      puff(ctx, 40, 34, 15, 11, lf);
      puff(ctx, 20, 20, 15, 11, lf);
      puff(ctx, 44, 20, 15, 11, lf);
      puff(ctx, 32, 14, 16, 10, lf);
    } else if (style === 'crystal_tree') {
      // Tán Tinh Thể Aether / Pha Lê phân nhánh phát sáng nhẹ bằng pixel màu (0% shadowBlur)
      const cr = getCrystalColors(zoneId, shadeShift || 0);
      // Cụm tinh thể trái, phải, giữa & 2 nhánh phụ
      poly(ctx, [[32, 42], [6, 22], [16, 14], [30, 30]], cr[2]);
      poly(ctx, [[32, 42], [58, 22], [48, 14], [34, 30]], cr[2]);
      poly(ctx, [[32, 44], [14, 16], [24, 8], [32, 28]], cr[1]);
      poly(ctx, [[32, 44], [50, 16], [40, 8], [32, 28]], cr[1]);
      poly(ctx, [[32, 44], [24, 22], [32, 4], [40, 22]], cr[0]);
      // Mặt vát sáng lõi pha lê
      poly(ctx, [[32, 36], [28, 22], [32, 8], [35, 22]], '#ffffff');
      rect(ctx, 14, 18, 3, 3, '#ffffff');
      rect(ctx, 47, 18, 3, 3, '#ffffff');
      rect(ctx, 22, 12, 2, 2, '#e0f2fe');
      rect(ctx, 40, 12, 2, 2, '#e0f2fe');
      rect(ctx, 31, 5, 2, 3, '#ffffff');
    } else if (style === 'palm') {
      // Tán dừa/cọ 7 tàu lá cong tỏa + chùm quả dừa dưới tán
      const fronds = [
        [[32, 28], [10, 14], [4, 24], [24, 26]],
        [[32, 28], [54, 14], [60, 24], [40, 26]],
        [[32, 28], [14, 6], [8, 14], [26, 22]],
        [[32, 28], [50, 6], [56, 14], [38, 22]],
        [[32, 28], [24, 4], [32, 2], [40, 4]],
        [[32, 28], [14, 34], [8, 44], [26, 36]],
        [[32, 28], [50, 34], [56, 44], [38, 36]]
      ];
      for (let i = 0; i < fronds.length; i++) {
        poly(ctx, fronds[i], i % 2 === 0 ? lf[1] : lf[2]);
        poly(ctx, [fronds[i][0], fronds[i][1], fronds[i][3]], lf[0]);
      }
      // Chùm dừa 3 trái
      rect(ctx, 27, 29, 4, 4, '#78350f');
      rect(ctx, 32, 30, 4, 4, '#92400e');
      rect(ctx, 29, 32, 4, 4, '#451a03');
      rect(ctx, 28, 30, 1, 1, '#d97706');
    } else if (style === 'cactus') {
      // Hoa xương rồng đỉnh ngọn (vì thân đã vẽ phần xương rồng)
      rect(ctx, 29, 32, 6, 4, '#f43f5e');
      rect(ctx, 30, 31, 4, 2, '#fde047');
      rect(ctx, 18, 36, 4, 3, '#fb923c');
      rect(ctx, 41, 39, 4, 3, '#fb923c');
    } else if (style === 'baobab') {
      // Tán bao báp dẹt rộng đặc trưng vùng thảo nguyên/sa mạc
      puff(ctx, 16, 28, 12, 8, lf);
      puff(ctx, 48, 28, 12, 8, lf);
      puff(ctx, 32, 24, 18, 10, lf);
      puff(ctx, 24, 20, 10, 6, lf);
      puff(ctx, 40, 20, 10, 6, lf);
    } else if (style === 'willow' || style === 'mangrove') {
      puff(ctx, 32, 18, 23, 13, lf);
      puff(ctx, 18, 22, 13, 10, lf);
      puff(ctx, 46, 22, 13, 10, lf);
      // Các dải lá liễu rủ xuống
      const drops = style === 'willow' ? 9 : 5;
      for (let i = 0; i < drops; i++) {
        const lx = 11 + i * Math.floor(42 / Math.max(1, drops - 1));
        const len = 14 + ((i * 7 + v * 3) % 14);
        rect(ctx, lx, 26, 2, len, i % 2 === 0 ? lf[1] : lf[2]);
        rect(ctx, lx, 26, 1, Math.round(len * 0.6), lf[0]);
      }
    } else if (style === 'mushroom' || style === 'giant_mushroom') {
      // Mũ nấm khổng lồ phát quang + viền mang nấm + đốm sáng
      const capR = style === 'giant_mushroom' ? 34 : 25;
      ctx.fillStyle = lf[2];
      ctx.beginPath();
      ctx.ellipse(32, 34, capR + 1, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lf[1];
      ctx.beginPath();
      ctx.ellipse(32, 27, capR, 17, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = lf[0];
      ctx.beginPath();
      ctx.ellipse(24, 21, Math.round(capR * 0.54), 9, 0, Math.PI, 0);
      ctx.fill();
      rect(ctx, 14, 20, 4, 3, '#ffffff');
      rect(ctx, 29, 13, 5, 3, '#ffffff');
      rect(ctx, 43, 21, 4, 3, '#e0f2fe');
      rect(ctx, 23, 27, 3, 2, berryCol);
      rect(ctx, 38, 28, 3, 2, berryCol);
      if (style === 'giant_mushroom') {
        rect(ctx, 5, 25, 3, 2, '#d8b4fe');
        rect(ctx, 54, 24, 3, 2, '#86efac');
      }
    } else if (style === 'coral') {
      // San hô quạt phân nhánh nhiều tầng
      puff(ctx, 18, 28, 11, 10, lf);
      puff(ctx, 46, 26, 11, 10, lf);
      puff(ctx, 32, 18, 13, 12, lf);
      rect(ctx, 20, 24, 3, 3, '#f472b6');
      rect(ctx, 31, 14, 3, 3, '#fde047');
      rect(ctx, 44, 22, 3, 3, '#f472b6');
    } else if (style === 'kelp') {
      for (let i = 0; i < 6; i++) {
        const y = 8 + i * 7;
        const dx = (i % 2 === 0 ? -1 : 1) * 10;
        poly(ctx, [[32, y + 4], [32 + dx * 1.7, y], [32 + dx, y + 7]], i % 2 === 0 ? lf[0] : lf[1]);
      }
    } else if (style === 'charred') {
      // Cành khô gãy góc cạnh + tàn tro & đốm lửa nhỏ
      poly(ctx, [[32, 46], [10, 24], [14, 22], [32, 40]], '#292524');
      poly(ctx, [[32, 44], [54, 20], [50, 18], [32, 38]], '#1c1917');
      poly(ctx, [[22, 32], [18, 14], [21, 14], [25, 30]], '#44403c');
      poly(ctx, [[42, 30], [46, 12], [43, 12], [39, 28]], '#292524');
      rect(ctx, 11, 22, 3, 3, '#fb923c');
      rect(ctx, 51, 18, 3, 3, '#fde047');
      rect(ctx, 19, 13, 2, 2, '#ea580c');
      rect(ctx, 44, 11, 2, 2, '#fb923c');
    } else if (style === 'cyber') {
      // Khung tán hình học phát sáng #00f7ff
      poly(ctx, [[32, 6], [56, 22], [48, 42], [16, 42], [8, 22]], lf[2]);
      poly(ctx, [[32, 10], [50, 23], [44, 38], [20, 38], [14, 23]], lf[1]);
      poly(ctx, [[32, 14], [42, 23], [32, 32], [22, 23]], '#00f7ff');
      rect(ctx, 30, 21, 4, 4, '#ffffff');
    } else if (style === 'bamboo') {
      puff(ctx, 22, 26, 13, 8, lf);
      puff(ctx, 42, 24, 13, 8, lf);
      puff(ctx, 32, 16, 14, 9, lf);
      rect(ctx, 12, 22, 5, 2, lf[0]);
      rect(ctx, 47, 20, 5, 2, lf[0]);
    } else if (style === 'ancient_oak') {
      // Tán cổ thụ siêu rộng 6 cụm xếp tầng
      puff(ctx, 14, 32, 14, 11, lf);
      puff(ctx, 50, 32, 14, 11, lf);
      puff(ctx, 32, 34, 17, 12, lf);
      puff(ctx, 22, 20, 15, 11, lf);
      puff(ctx, 42, 20, 15, 11, lf);
      puff(ctx, 32, 14, 14, 10, lf);
    } else {
      // Broadleaf / Redwood / Aether
      const shiftX = (v - 1.5) * 2;
      puff(ctx, 18 + shiftX, 31, 14, 11, lf);
      puff(ctx, 46 + shiftX, 31, 14, 11, lf);
      puff(ctx, 32, 34, 16, 12, lf);
      puff(ctx, 24 + shiftX, 20, 13, 10, lf);
      puff(ctx, 40 + shiftX, 20, 13, 10, lf);
      puff(ctx, 32, 15, 13, 9, lf);
      if (style === 'aether') {
        rect(ctx, 20, 20, 2, 2, '#00f7ff');
        rect(ctx, 42, 18, 2, 2, '#fde047');
        rect(ctx, 32, 12, 3, 2, '#ffffff');
      }
    }

    ctx.restore();
    const outlined = applyOutline(src, w, h);
    setCacheBounded(_canopyCache, key, outlined, MAX_CACHE_TREE);
    return outlined;
  }

  // ------------------------------------------------------------------------
  // 6. BAKE GỐC CÂY CỤT (40x24) KHI KHAI THÁC XONG
  // ------------------------------------------------------------------------
  function bakeStump(zoneId, shadeShift) {
    const key = zoneId + '|stump|' + (shadeShift || 0);
    if (_stumpCache.has(key)) return _stumpCache.get(key);

    const w = 40, h = 24;
    const src = createCanvas(w, h);
    if (!src) return null;
    const ctx = src.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const pal = getPalette(zoneId);
    const tr = shiftTriple(pal.trunk, shadeShift || 0);

    // Thân gốc cụt & rễ xòe
    poly(ctx, [[7, 21], [13, 13], [14, 7], [26, 7], [27, 13], [33, 21]], tr[1]);
    poly(ctx, [[10, 21], [14, 13], [15, 7], [19, 7], [18, 21]], tr[0]);
    poly(ctx, [[23, 7], [26, 7], [28, 14], [33, 21], [25, 21]], tr[2]);

    // Mặt cắt gỗ sáng có vân tròn
    ctx.fillStyle = '#e7c8a0';
    ctx.beginPath();
    ctx.ellipse(20, 7, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b6895b';
    ctx.beginPath();
    ctx.ellipse(20, 7, 3, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vài mảnh dăm gỗ rơi quanh gốc
    rect(ctx, 5, 19, 3, 2, '#e7c8a0');
    rect(ctx, 32, 18, 3, 2, '#c89b6e');

    const outlined = applyOutline(src, w, h);
    setCacheBounded(_stumpCache, key, outlined, MAX_CACHE_SMALL);
    return outlined;
  }

  // ------------------------------------------------------------------------
  // 7. BAKE BỤI QUẢ BERRY (48x38) — TÁN DÀY 3 LỚP, 4 MÀU QUẢ NỔI BẬT
  // ------------------------------------------------------------------------
  function bakeBush(zoneId, hasBerry, variant, shadeShift) {
    const v = (variant || 0) % 4;
    const key = zoneId + '|bush|' + (hasBerry ? '1' : '0') + '|' + v + '|' + (shadeShift || 0);
    if (_bushCache.has(key)) return _bushCache.get(key);

    const w = 48, h = 38;
    const src = createCanvas(w, h);
    if (!src) return null;
    const ctx = src.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const pal = getPalette(zoneId);
    const lf = shiftTriple(pal.leaf, shadeShift || 0);
    const berryCol = pal.berryColors[v % pal.berryColors.length];
    const berryAlt = pal.berryColors[(v + 1) % pal.berryColors.length];

    // Lớp 1 (đáy rộng tạo khối chiều sâu)
    puff(ctx, 13, 26, 11, 8, lf);
    puff(ctx, 35, 26, 11, 8, lf);
    puff(ctx, 24, 28, 13, 7, lf);
    // Lớp 2 (thân tán dày dặn)
    puff(ctx, 16, 20, 10, 8, lf);
    puff(ctx, 32, 20, 10, 8, lf);
    puff(ctx, 24, 19, 13, 9, lf);
    // Lớp 3 (chỏm lá sáng trên đỉnh)
    puff(ctx, 24, 12, 9, 6, lf);
    if (v === 1) puff(ctx, 17, 14, 7, 5, lf);
    else if (v === 2) puff(ctx, 24, 9, 7, 5, lf);
    else if (v === 3) puff(ctx, 31, 14, 7, 5, lf);

    if (hasBerry) {
      const spots = [
        [10, 22], [17, 15], [23, 11], [30, 16],
        [36, 22], [14, 27], [22, 23], [29, 26]
      ];
      for (let i = 0; i < spots.length; i++) {
        const sp = spots[i];
        const col = (i % 3 === 0) ? berryAlt : berryCol;
        rect(ctx, sp[0] - 1, sp[1], 4, 4, lf[2]);
        rect(ctx, sp[0], sp[1], 3, 3, col);
        rect(ctx, sp[0], sp[1], 1, 1, '#ffffff');
      }
    }

    const outlined = applyOutline(src, w, h);
    setCacheBounded(_bushCache, key, outlined, MAX_CACHE_SMALL);
    return outlined;
  }

  // ------------------------------------------------------------------------
  // 8. BAKE THẢM CỎ, DƯƠNG XỈ LỚN, HOA DẠI, CỤM NẤM, BỤI RÊU & LAU SẬY (34x34)
  // ------------------------------------------------------------------------
  function bakeGroundDeco(zoneId, kind, variant, shadeShift) {
    const v = (variant || 0) % 4;
    const key = zoneId + '|deco|' + kind + '|' + v + '|' + (shadeShift || 0);
    if (_decoCache.has(key)) return _decoCache.get(key);

    const w = 34, h = 34;
    const src = createCanvas(w, h);
    if (!src) return null;
    const ctx = src.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const pal = getPalette(zoneId);
    const lf = shiftTriple(pal.leaf, shadeShift || 0);
    const g0 = shiftHex(pal.grass[0], shadeShift || 0);
    const g1 = shiftHex(pal.grass[1], shadeShift || 0);
    const flowerCol = pal.berryColors[v % pal.berryColors.length];
    const flowerCol2 = pal.berryColors[(v + 1) % pal.berryColors.length];
    const flowerCol3 = pal.berryColors[(v + 2) % pal.berryColors.length];

    if (kind === 'giant_fern') {
      // Bụi dương xỉ tán xòe lớn nhiều tầng lá
      poly(ctx, [[17, 30], [2, 18], [7, 15], [17, 25]], g1);
      poly(ctx, [[17, 30], [32, 18], [27, 15], [17, 25]], g1);
      poly(ctx, [[17, 30], [4, 11], [10, 10], [17, 23]], g1);
      poly(ctx, [[17, 30], [30, 11], [24, 10], [17, 23]], g1);
      poly(ctx, [[17, 29], [9, 6], [14, 6], [17, 21]], g0);
      poly(ctx, [[17, 29], [25, 6], [20, 6], [17, 21]], g0);
      poly(ctx, [[17, 29], [15, 4], [19, 4], [17, 22]], g0);
      // Gân sáng giữa các tàu dương xỉ
      rect(ctx, 16, 10, 2, 18, lf[0]);
      rect(ctx, 10, 15, 2, 2, lf[0]);
      rect(ctx, 22, 15, 2, 2, lf[0]);
    } else if (kind === 'wildflower_patch') {
      // Cụm hoa dại nhiều màu sắc trên thảm lá dày
      rect(ctx, 7, 21, 2, 9, g1);
      rect(ctx, 11, 17, 2, 13, g0);
      rect(ctx, 16, 14, 2, 16, g1);
      rect(ctx, 21, 18, 2, 12, g0);
      rect(ctx, 25, 20, 2, 10, g1);
      rect(ctx, 9, 25, 16, 5, g1);
      // 5 bông hoa 3 màu rực rỡ
      const blooms = [
        [5, 18, flowerCol],
        [10, 14, flowerCol2],
        [15, 10, flowerCol3],
        [20, 15, flowerCol],
        [24, 18, flowerCol2]
      ];
      for (let i = 0; i < blooms.length; i++) {
        const b = blooms[i];
        rect(ctx, b[0], b[1], 5, 4, b[2]);
        rect(ctx, b[0] + 1, b[1] - 1, 3, 6, b[2]);
        rect(ctx, b[0] + 2, b[1] + 1, 1, 2, '#ffffff');
      }
    } else if (kind === 'mushroom_cluster') {
      // Cụm nấm nhỏ 3–4 mũ nhiều cỡ
      const capMain = flowerCol;
      const capSub = flowerCol2;
      const stem0 = '#f5f5f4';
      const stem1 = '#a8a29e';
      // Nấm lớn giữa
      rect(ctx, 15, 18, 4, 12, stem1);
      rect(ctx, 15, 18, 2, 11, stem0);
      ctx.fillStyle = capMain;
      ctx.beginPath();
      ctx.ellipse(17, 17, 8, 5, 0, Math.PI, 0);
      ctx.fill();
      rect(ctx, 10, 17, 14, 2, capMain);
      rect(ctx, 14, 14, 2, 2, '#ffffff');
      rect(ctx, 19, 15, 2, 1, '#ffffff');
      // Nấm vừa bên trái
      rect(ctx, 7, 23, 3, 7, stem1);
      rect(ctx, 7, 23, 1, 6, stem0);
      ctx.fillStyle = capSub;
      ctx.beginPath();
      ctx.ellipse(8, 22, 5, 3.5, 0, Math.PI, 0);
      ctx.fill();
      rect(ctx, 4, 22, 9, 2, capSub);
      rect(ctx, 7, 20, 2, 1, '#ffffff');
      // Nấm vừa bên phải
      rect(ctx, 23, 21, 3, 9, stem1);
      rect(ctx, 23, 21, 1, 8, stem0);
      ctx.fillStyle = capMain;
      ctx.beginPath();
      ctx.ellipse(24, 21, 6, 4, 0, Math.PI, 0);
      ctx.fill();
      rect(ctx, 19, 21, 11, 2, capMain);
      rect(ctx, 24, 19, 2, 1, '#ffffff');
      // Nấm nhỏ chân gốc
      rect(ctx, 19, 26, 2, 4, stem0);
      rect(ctx, 17, 25, 6, 2, capSub);
    } else if (kind === 'moss_shrub') {
      // Bụi rêu / cỏ rậm thấp nhiều lớp tròn mềm
      puff(ctx, 10, 24, 7, 5, lf);
      puff(ctx, 24, 24, 7, 5, lf);
      puff(ctx, 17, 22, 9, 6, lf);
      puff(ctx, 14, 18, 6, 4, lf);
      puff(ctx, 21, 19, 5, 4, lf);
      // Chồi rêu sáng ở đỉnh
      rect(ctx, 11, 16, 2, 2, g0);
      rect(ctx, 17, 15, 2, 2, g0);
      rect(ctx, 23, 18, 2, 2, g0);
    } else if (kind === 'fern') {
      // Dương xỉ tỏa lá đối xứng
      poly(ctx, [[17, 30], [4, 17], [9, 15], [17, 25]], g1);
      poly(ctx, [[17, 30], [30, 17], [25, 15], [17, 25]], g1);
      poly(ctx, [[17, 30], [8, 10], [13, 10], [17, 23]], g0);
      poly(ctx, [[17, 30], [26, 10], [21, 10], [17, 23]], g0);
      rect(ctx, 16, 12, 2, 17, g0);
    } else if (kind === 'reed') {
      // Lau sậy cao có bông nâu
      rect(ctx, 10, 12, 2, 19, g1);
      rect(ctx, 15, 8, 3, 23, g0);
      rect(ctx, 21, 13, 2, 18, g1);
      rect(ctx, 25, 17, 2, 14, g0);
      rect(ctx, 14, 4, 5, 6, '#92400e');
      rect(ctx, 15, 4, 2, 4, '#d97706');
      rect(ctx, 9, 9, 4, 4, '#78350f');
    } else if (kind === 'bamboo_shoot') {
      // Cụm măng/trúc nhỏ ven bờ
      rect(ctx, 11, 14, 4, 16, g1);
      rect(ctx, 11, 14, 2, 16, g0);
      rect(ctx, 18, 9, 4, 21, g1);
      rect(ctx, 18, 9, 2, 21, g0);
      rect(ctx, 10, 21, 6, 2, '#365314');
      rect(ctx, 17, 16, 6, 2, '#365314');
      rect(ctx, 17, 23, 6, 2, '#365314');
      rect(ctx, 22, 11, 6, 3, g0);
      rect(ctx, 6, 16, 5, 2, g0);
    } else if (kind === 'flower') {
      rect(ctx, 9, 20, 2, 10, g1);
      rect(ctx, 16, 15, 2, 15, g0);
      rect(ctx, 23, 21, 2, 9, g1);
      rect(ctx, 7, 17, 6, 4, flowerCol);
      rect(ctx, 14, 12, 6, 4, flowerCol);
      rect(ctx, 16, 13, 2, 2, '#ffffff');
      rect(ctx, 21, 18, 5, 4, '#fde047');
      rect(ctx, 23, 19, 1, 2, '#ffffff');
    } else if (kind === 'tall_grass') {
      // Cụm cỏ cao tiền sử mềm mại
      poly(ctx, [[7, 30], [3, 10], [8, 12], [11, 30]], g1);
      poly(ctx, [[12, 30], [11, 6], [15, 7], [16, 30]], g0);
      poly(ctx, [[18, 30], [21, 5], [24, 7], [22, 30]], g1);
      poly(ctx, [[23, 30], [28, 11], [31, 13], [27, 30]], g0);
      rect(ctx, 9, 25, 16, 5, g1);
    } else if (kind === 'moss_rock') {
      // Đá cuội phủ rêu xanh
      poly(ctx, [[5, 29], [8, 19], [16, 15], [26, 18], [29, 29]], '#525e66');
      poly(ctx, [[8, 29], [10, 20], [16, 17], [21, 20], [20, 29]], '#6e7e88');
      poly(ctx, [[8, 21], [11, 15], [20, 14], [26, 19], [23, 23], [14, 21]], g1);
      rect(ctx, 11, 15, 7, 3, g0);
      rect(ctx, 20, 17, 4, 2, g0);
    } else {
      // Bụi cỏ mặt đất dày dặn
      rect(ctx, 8, 21, 2, 9, g1);
      rect(ctx, 12, 16, 3, 14, g0);
      rect(ctx, 16, 19, 3, 11, g1);
      rect(ctx, 20, 15, 3, 15, g0);
      rect(ctx, 24, 21, 2, 9, g1);
    }

    const outlined = applyOutline(src, w, h);
    setCacheBounded(_decoCache, key, outlined, MAX_CACHE_SMALL);
    return outlined;
  }

  // ------------------------------------------------------------------------
  // 9. VẾT ĐẼO TRÊN THÂN CÂY THEO % HP
  // ------------------------------------------------------------------------
  function getDamageStage(node) {
    if (!node || typeof node.hp !== 'number' || typeof node.maxHp !== 'number' || node.maxHp <= 0) return 0;
    const ratio = node.hp / node.maxHp;
    if (ratio >= 0.75) return 0;
    if (ratio >= 0.50) return 1;
    if (ratio >= 0.25) return 2;
    return 3;
  }

  function drawChopNotch(ctx, x, y, scale, stage) {
    if (stage <= 0) return;
    const ny = Math.round(y - 14 * scale);
    const nw = Math.max(3, Math.round((3 + stage * 2) * scale));
    const nh = Math.max(2, Math.round((2 + stage) * scale));
    ctx.fillStyle = '#29170b';
    ctx.fillRect(Math.round(x - nw * 0.6), ny, nw, nh);
    ctx.fillStyle = '#e7c8a0';
    ctx.fillRect(Math.round(x - nw * 0.5), ny + 1, Math.max(2, nw - 2), Math.max(1, nh - 2));
  }

  // Kiểm tra người chơi / thú cưỡi có đi khuất phía sau tán cây từ bậc medium trở lên không
  function shouldFadeCanopy(node, traits, actorOrState) {
    if (!traits.tier.canopyFade) return false;
    if (!actorOrState) return false;
    const actor = actorOrState.player || actorOrState;
    if (!actor || typeof actor.x !== 'number' || typeof actor.y !== 'number') return false;
    if (actorOrState.flying) return false;
    const halfW = Math.round(30 * traits.scale);
    const topH = Math.round(88 * traits.scale);
    return (
      actor.y < node.y - 2 &&
      actor.y > node.y - topH &&
      Math.abs(actor.x - node.x) < halfW
    );
  }

  // ------------------------------------------------------------------------
  // 10. PUBLIC API — KNG.EnvFlora (v1.9.0)
  // ------------------------------------------------------------------------
  const EnvFlora = {
    VERSION: VERSION,
    SIZE_TIERS: SIZE_TIERS,
    BIOME_PALETTES: BIOME_PALETTES,
    getPalette: getPalette,

    getNodeTraits: function (node, zoneId) {
      return resolveNodeTraits(node, zoneId);
    },

    // Bán kính va chạm đồng bộ theo bậc kích thước (chỉ chặn gốc thân, không chặn tán)
    getCollisionRadius: function (node, zoneId) {
      const tr = resolveNodeTraits(node, zoneId);
      const base = tr.tier.trunkR;
      const mult = (node && typeof node.scale === 'number' && node.scale > 0) ? node.scale : 1.0;
      return Math.max(6, Math.round(base * mult));
    },

    bakeTrunk: function (zoneId, variant, style, shadeShift) {
      const pal = getPalette(zoneId || 'forest');
      const st = style || pal.styles[(variant || 0) % pal.styles.length];
      return bakeTrunk(zoneId || 'forest', st, variant || 0, shadeShift || 0);
    },

    bakeCanopy: function (zoneId, variant, style, shadeShift) {
      const pal = getPalette(zoneId || 'forest');
      const st = style || pal.styles[(variant || 0) % pal.styles.length];
      return bakeCanopy(zoneId || 'forest', st, variant || 0, shadeShift || 0);
    },

    bakeStump: bakeStump,
    bakeBush: bakeBush,
    bakeGroundDeco: bakeGroundDeco,

    // Tương thích ngược 100% với R.bakeTree(zoneId, variant) của js/render.js
    bakeTree: function (zoneId, variant, sizeTier) {
      const z = zoneId || 'forest';
      const v = variant || 0;
      const pal = getPalette(z);
      const st = pal.styles[v % pal.styles.length];
      const out = createCanvas(64, 88);
      if (!out) return null;
      const ctx = out.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const tr = bakeTrunk(z, st, v, 0);
      const cp = bakeCanopy(z, st, v, 0);
      if (tr) ctx.drawImage(tr, 8, 24);
      if (cp) ctx.drawImage(cp, 0, 0);
      return out;
    },

    drawTree: function (ctx, node, t, zoneId, actorOrState) {
      if (!ctx || !node) return false;
      const z = zoneId || node.zoneId || 'forest';
      const traits = resolveNodeTraits(node, z);
      const scale = traits.scale;
      const x = Math.round(node.x || 0);
      const y = Math.round(node.y || 0);

      // Nếu đã chặt xong (hp <= 0 hoặc depleted/cut) -> vẽ gốc cây cụt
      const isDepleted = !!(node.depleted || node.cut || (typeof node.hp === 'number' && node.hp <= 0));
      if (isDepleted) {
        const stump = bakeStump(z, traits.shadeShift);
        if (!stump) return false;
        const sw = Math.round(40 * scale);
        const sh = Math.round(24 * scale);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = 'rgba(10, 14, 22, 0.22)';
        ctx.beginPath();
        ctx.ellipse(x, y + 2, Math.round(16 * scale), Math.round(5 * scale), 0, 0, Math.PI * 2);
        ctx.fill();
        if (traits.flipX) {
          ctx.translate(x, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(stump, -Math.round(sw / 2), Math.round(y - sh + 4 * scale), sw, sh);
        } else {
          ctx.drawImage(stump, Math.round(x - sw / 2), Math.round(y - sh + 4 * scale), sw, sh);
        }
        ctx.restore();
        return true;
      }

      const time = t || 0;
      const seedPhase = (traits.hash % 628) * 0.01;
      const shakeVal = node.shakeT > 0 ? Math.sin(time * 58) * Math.min(1, node.shakeT * 5) * 4.2 : 0;
      const windAmp = (traits.style === 'cactus' || traits.style === 'baobab' || traits.style === 'crystal_tree')
        ? 0.35
        : ((traits.style === 'giant_redwood' || traits.style === 'banyan')
          ? 0.85 * Math.min(1.25, scale)
          : 1.15 * Math.min(1.25, scale));
      const windSway = Math.sin(time * 1.85 + seedPhase) * windAmp;

      const tr = bakeTrunk(z, traits.style, traits.variant, traits.shadeShift);
      const cp = bakeCanopy(z, traits.style, traits.variant, traits.shadeShift);
      if (!tr || !cp) return false;

      const sx = Math.round(x + shakeVal);
      const fadeCanopy = shouldFadeCanopy(node, traits, actorOrState);
      const dmgStage = getDamageStage(node);

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Bóng tiếp đất sắc nét tỷ lệ theo sizeTier
      ctx.fillStyle = 'rgba(10, 14, 22, 0.28)';
      ctx.beginPath();
      ctx.ellipse(x, y + 2, Math.round(22 * scale), Math.round(7 * scale), 0, 0, Math.PI * 2);
      ctx.fill();

      // Vẽ thân cố định (có hỗ trợ flipX)
      const tw = Math.round(48 * scale);
      const th = Math.round(64 * scale);
      ctx.save();
      if (traits.flipX) {
        ctx.translate(sx, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(tr, -Math.round(24 * scale), Math.round(y - 58 * scale), tw, th);
      } else {
        ctx.drawImage(tr, Math.round(sx - 24 * scale), Math.round(y - 58 * scale), tw, th);
      }
      ctx.restore();

      // Vết đẽo khi bị chặt theo % HP
      if (dmgStage > 0) drawChopNotch(ctx, sx, y, scale, dmgStage);

      // Vẽ tán lá đung đưa gió lệch pha theo seed (khớp khít cổ thân ở MỌI dáng & sizeTier)
      const cw = Math.round(64 * scale);
      const ch = Math.round(56 * scale);
      const cx = Math.round(sx + windSway);
      const canopyYOff = getCanopyYOffset(traits.style);
      ctx.save();
      if (fadeCanopy) ctx.globalAlpha = 0.42;
      if (traits.flipX) {
        ctx.translate(cx, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(cp, -Math.round(32 * scale), Math.round(y - canopyYOff * scale), cw, ch);
      } else {
        ctx.drawImage(cp, Math.round(cx - 32 * scale), Math.round(y - canopyYOff * scale), cw, ch);
      }
      ctx.restore();

      ctx.restore();
      return true;
    },

    drawBush: function (ctx, node, t, zoneId) {
      if (!ctx || !node) return false;
      const z = zoneId || node.zoneId || 'forest';
      const traits = resolveNodeTraits(node, z);
      const hasBerry = node.hasBerry !== false && !node.depleted && (node.berryCount == null || node.berryCount > 0);
      const spr = bakeBush(z, hasBerry, traits.variant, traits.shadeShift);
      if (!spr) return false;

      const time = t || 0;
      const seedPhase = (traits.hash % 628) * 0.01;
      const shake = node.shakeT > 0 ? Math.sin(time * 52) * 3 : 0;
      const sway = Math.sin(time * 2.4 + seedPhase) * 1.2;
      const scale = Math.max(0.68, Math.min(0.95, 0.72 + (traits.hash % 24) * 0.01));
      const x = Math.round((node.x || 0) + shake + sway);
      const y = Math.round(node.y || 0);
      const bw = Math.round(44 * scale);
      const bh = Math.round(34 * scale);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = 'rgba(10, 14, 22, 0.24)';
      ctx.beginPath();
      ctx.ellipse(Math.round(node.x || 0), y + 2, Math.round(19 * scale), Math.round(6.5 * scale), 0, 0, Math.PI * 2);
      ctx.fill();
      if (traits.flipX) {
        ctx.translate(x, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(spr, -Math.round(bw / 2), Math.round(y - 32 * scale), bw, bh);
      } else {
        ctx.drawImage(spr, Math.round(x - bw / 2), Math.round(y - 32 * scale), bw, bh);
      }
      ctx.restore();
      return true;
    },

    drawGroundDeco: function (ctx, deco, t, zoneId) {
      if (!ctx || !deco) return false;
      const z = zoneId || deco.zoneId || 'forest';
      const traits = resolveNodeTraits(deco, z);
      const decoIdx = (typeof deco.variant === 'number')
        ? (Math.abs(Math.floor(deco.variant)) % traits.pal.decoKinds.length)
        : ((traits.hash >>> 6) % traits.pal.decoKinds.length);
      const kind = deco.kind || (deco.hasFlower ? 'flower' : traits.pal.decoKinds[decoIdx]);
      const spr = bakeGroundDeco(z, kind, traits.variant, traits.shadeShift);
      if (!spr) return false;

      const time = t || 0;
      const seedPhase = (traits.hash % 628) * 0.01;
      const sway = Math.round(Math.sin(time * 2.7 + seedPhase) * 1.4);
      const baseScale = (typeof deco.scale === 'number' && deco.scale > 0)
        ? deco.scale
        : (0.95 + ((traits.hash >>> 12) % 55) * 0.01);
      const scale = Math.max(0.80, Math.min(1.18, baseScale));
      const x = Math.round((deco.x || 0) + sway);
      const y = Math.round(deco.y || 0);
      const dw = Math.round(30 * scale);
      const dh = Math.round(30 * scale);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (traits.flipX) {
        ctx.translate(x, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(spr, -Math.round(dw / 2), Math.round(y - dh + 4), dw, dh);
      } else {
        ctx.drawImage(spr, Math.round(x - dw / 2), Math.round(y - dh + 4), dw, dh);
      }
      ctx.restore();
      return true;
    },

    clearCache: function () {
      _canopyCache.clear();
      _trunkCache.clear();
      _stumpCache.clear();
      _bushCache.clear();
      _decoCache.clear();
    },

    getCanopyYOffset: getCanopyYOffset
  };

  var CANOPY_Y_OFFSET = {
    sequoia: 84,
    giant_redwood: 74,
    giant_fern_tree: 72,
    giant_mushroom: 66,
    banyan: 72,
    pine: 72,
    snow_pine: 72,
    redwood: 72,
    sakura: 70,
    autumn_maple: 70,
    ancient_oak: 70,
    broadleaf: 70,
    willow: 70,
    mangrove: 70,
    charred: 70,
    cyber: 70,
    aether: 70,
    bamboo: 70,
    crystal_tree: 68,
    palm: 66,
    coral: 66,
    kelp: 66,
    baobab: 64,
    mushroom: 62,
    cactus: 58
  };

  function getCanopyYOffset(style) {
    return (style && CANOPY_Y_OFFSET[style]) || 72;
  }

  KNG.EnvFlora = EnvFlora;
})(typeof window !== 'undefined' ? window : globalThis);