/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — ENV FLORA & TREES 2.5D (12 BIOMES + CAMP + 6 HANG ĐỘNG)
 * Đường dẫn: data/models/models_env_flora.js (v1.8.9 HD 2.5D)
 * --------------------------------------------------------------------------
 * Chuẩn HD Pixel Art 2.5D Tự Nhiên & Sống Động (120–240FPS+, 0% shadowBlur):
 *  - Đa dạng dáng cây theo đúng 12 vùng sinh thái + Camp + 6 hang động:
 *      + Cổ thụ tán rộng rễ chùm (camp, forest, cave_mountain)
 *      + Tre trúc nhiều đốt (fresh_valley)
 *      + Đước rễ chùm & liễu rủ (swamp)
 *      + Cây gỗ đỏ, bao báp & xương rồng sa mạc (redwood_steppe / desert)
 *      + Thông đá núi cao & thông tuyết nhiều tầng (rocky_mountains, snow_peaks)
 *      + Dừa / cọ bờ biển có buồng quả (beach, tropical_islands)
 *      + San hô quạt & tảo bẹ biển sâu (deep_ocean, cave_coral)
 *      + Cây cháy mạch than dung nham (volcano_ash, cave_core)
 *      + Cây mạng tinh thể cơ khí & cây Aether đảo bay (steel_ruins, sky_islands)
 *      + Nấm khổng lồ phát quang hang ngầm (cave_moss, cave_poison)
 *  - 5 bậc kích thước tự nhiên theo seed:
 *      0: Small (0.65x), 1: Compact (0.85x), 2: Medium (1.00x),
 *      3: Large (1.35x), 4: Giant/Colossal (1.75x)
 *  - Lật ngang flipX & lệch nhẹ sắc độ (-1/0/+1) theo seed từng node
 *  - Đồng bộ bán kính gốc va chạm theo kích thước (chỉ chặn gốc thân, không chặn tán)
 *  - Tự động làm mờ tán cây (alpha = 0.45) khi người chơi / thú cưỡi đi khuất sau tán Large/Giant
 *  - Đung đưa gió lệch pha theo seed, rung nảy khi chặt, vết đẽo theo % HP & gốc cây cụt khi chặt xong
 *  - Bụi quả Berry 4 màu (đỏ/xanh/vàng/tím — ẩn hạt khi vừa hái) + dương xỉ, lau sậy, tre nhỏ, cỏ hoa
 *  - Offscreen Canvas Cache theo (zoneId | style | variant | shadeShift), 0% ctx.shadowBlur
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const VERSION = '1.8.9';
  const OUTLINE = [15, 20, 18, 255];

  const _canopyCache = new Map();
  const _trunkCache = new Map();
  const _stumpCache = new Map();
  const _bushCache = new Map();
  const _decoCache = new Map();

  // ------------------------------------------------------------------------
  // 1. 5 BẬC KÍCH THƯỚC TỰ NHIÊN & ĐỒNG BỘ BÁN KÍNH VA CHẠM GỐC THÂN
  // ------------------------------------------------------------------------
  const SIZE_TIERS = [
    { id: 'small',   scale: 0.65, trunkR: 7,  canopyFade: false },
    { id: 'compact', scale: 0.85, trunkR: 9,  canopyFade: false },
    { id: 'medium',  scale: 1.00, trunkR: 11, canopyFade: false },
    { id: 'large',   scale: 1.35, trunkR: 15, canopyFade: true  },
    { id: 'giant',   scale: 1.75, trunkR: 19, canopyFade: true  }
  ];

  // Phân bố tự nhiên: Medium phổ biến nhất, Small/Large vừa, Giant hiếm nổi bật
  const TIER_WEIGHTS = [0, 1, 1, 2, 2, 2, 3, 3, 4];

  // ------------------------------------------------------------------------
  // 2. BẢNG MÀU & CHỦNG LOẠI THỰC VẬT CHO CAMP + 12 BIOMES + 6 HANG ĐỘNG
  // ------------------------------------------------------------------------
  const BIOME_PALETTES = {
    camp: {
      styles: ['ancient_oak', 'broadleaf', 'ancient_oak', 'broadleaf'],
      trunk: ['#9c6b43', '#6e472b', '#422917'],
      leaf: ['#74c668', '#3c8d40', '#1f5426'],
      berryColors: ['#f43f5e', '#fbbf24', '#38bdf8', '#c084fc'],
      grass: ['#86efac', '#22c55e'],
      decoKinds: ['grass', 'flower', 'fern', 'grass']
    },
    forest: {
      styles: ['ancient_oak', 'broadleaf', 'pine', 'ancient_oak'],
      trunk: ['#8c5f3c', '#5c3b23', '#362011'],
      leaf: ['#6bc962', '#2e7d32', '#17421c'],
      berryColors: ['#e11d48', '#38bdf8', '#facc15', '#a855f7'],
      grass: ['#4ade80', '#166534'],
      decoKinds: ['fern', 'grass', 'flower', 'fern']
    },
    fresh_valley: {
      styles: ['bamboo', 'bamboo', 'broadleaf', 'willow'],
      trunk: ['#a3e635', '#65a30d', '#365314'],
      leaf: ['#bbf7d0', '#4ade80', '#15803d'],
      berryColors: ['#38bdf8', '#f43f5e', '#fde047', '#c084fc'],
      grass: ['#86efac', '#16a34a'],
      decoKinds: ['bamboo_shoot', 'reed', 'flower', 'fern']
    },
    swamp: {
      styles: ['mangrove', 'willow', 'mangrove', 'willow'],
      trunk: ['#6e604b', '#473e30', '#29231a'],
      leaf: ['#a3b15e', '#657a34', '#39471b'],
      berryColors: ['#c084fc', '#a3e635', '#f43f5e', '#38bdf8'],
      grass: ['#bef264', '#4d7c0f'],
      decoKinds: ['reed', 'fern', 'reed', 'grass']
    },
    redwood_steppe: {
      styles: ['redwood', 'baobab', 'cactus', 'redwood'],
      trunk: ['#b85c38', '#80381e', '#4a1d0d'],
      leaf: ['#86b049', '#4f7328', '#2a4014'],
      berryColors: ['#fb923c', '#facc15', '#f43f5e', '#c084fc'],
      grass: ['#d9f99d', '#65a30d'],
      decoKinds: ['grass', 'flower', 'reed', 'grass']
    },
    desert: {
      styles: ['cactus', 'baobab', 'cactus', 'palm'],
      trunk: ['#c28e5c', '#8c5d32', '#523318'],
      leaf: ['#84cc16', '#4d7c0f', '#274207'],
      berryColors: ['#facc15', '#fb7185', '#fb923c', '#c084fc'],
      grass: ['#fde68a', '#ca8a04'],
      decoKinds: ['grass', 'flower', 'grass', 'reed']
    },
    rocky_mountains: {
      styles: ['pine', 'pine', 'ancient_oak', 'pine'],
      trunk: ['#826854', '#574436', '#33271e'],
      leaf: ['#709e8f', '#3d695b', '#203d34'],
      berryColors: ['#facc15', '#38bdf8', '#f43f5e', '#a855f7'],
      grass: ['#a8a29e', '#57534e'],
      decoKinds: ['fern', 'grass', 'flower', 'grass']
    },
    beach: {
      styles: ['palm', 'palm', 'palm', 'broadleaf'],
      trunk: ['#d4a373', '#a6764c', '#69472b'],
      leaf: ['#84cc16', '#4d7c0f', '#274207'],
      berryColors: ['#fbbf24', '#fb7185', '#38bdf8', '#c084fc'],
      grass: ['#fde68a', '#84cc16'],
      decoKinds: ['reed', 'grass', 'flower', 'fern']
    },
    tropical_islands: {
      styles: ['palm', 'palm', 'ancient_oak', 'bamboo'],
      trunk: ['#c68f5e', '#946238', '#5c391c'],
      leaf: ['#4ade80', '#16a34a', '#0c5928'],
      berryColors: ['#fb7185', '#facc15', '#38bdf8', '#c084fc'],
      grass: ['#86efac', '#15803d'],
      decoKinds: ['fern', 'flower', 'bamboo_shoot', 'reed']
    },
    deep_ocean: {
      styles: ['coral', 'kelp', 'coral', 'kelp'],
      trunk: ['#2dd4bf', '#0d9488', '#042f2e'],
      leaf: ['#5eead4', '#0891b2', '#083344'],
      berryColors: ['#f472b6', '#38bdf8', '#fde047', '#c084fc'],
      grass: ['#67e8f9', '#0e7490'],
      decoKinds: ['reed', 'fern', 'flower', 'reed']
    },
    snow_peaks: {
      styles: ['snow_pine', 'snow_pine', 'snow_pine', 'pine'],
      trunk: ['#7a6152', '#4f3c31', '#2e221b'],
      leaf: ['#f0f9ff', '#7dd3fc', '#1e4e6e'],
      berryColors: ['#60a5fa', '#e0f2fe', '#c084fc', '#f43f5e'],
      grass: ['#e0f2fe', '#94a3b8'],
      decoKinds: ['fern', 'grass', 'flower', 'grass']
    },
    volcano_ash: {
      styles: ['charred', 'charred', 'charred', 'baobab'],
      trunk: ['#57534e', '#292524', '#141211'],
      leaf: ['#fb923c', '#9a3412', '#431407'],
      berryColors: ['#fde047', '#fb923c', '#f43f5e', '#c084fc'],
      grass: ['#78716c', '#ea580c'],
      decoKinds: ['grass', 'fern', 'grass', 'reed']
    },
    steel_ruins: {
      styles: ['cyber', 'cyber', 'charred', 'cyber'],
      trunk: ['#94a3b8', '#475569', '#1e293b'],
      leaf: ['#5ef2ff', '#0284c7', '#082f49'],
      berryColors: ['#00f7ff', '#facc15', '#c084fc', '#f43f5e'],
      grass: ['#64748b', '#0ea5e9'],
      decoKinds: ['grass', 'reed', 'flower', 'grass']
    },
    sky_islands: {
      styles: ['aether', 'aether', 'ancient_oak', 'aether'],
      trunk: ['#fef08a', '#b45309', '#5e2a07'],
      leaf: ['#e0e7ff', '#818cf8', '#312e81'],
      berryColors: ['#00f7ff', '#f5d0fe', '#fde047', '#38bdf8'],
      grass: ['#c7d2fe', '#6366f1'],
      decoKinds: ['flower', 'fern', 'grass', 'flower']
    },
    // 6 Hang động
    cave_moss: {
      styles: ['mushroom', 'mushroom', 'willow', 'mushroom'],
      trunk: ['#d6d3d1', '#a8a29e', '#57534e'],
      leaf: ['#4ade80', '#16a34a', '#064e3b'],
      berryColors: ['#86efac', '#38bdf8', '#fde047', '#c084fc'],
      grass: ['#4ade80', '#065f46'],
      decoKinds: ['fern', 'grass', 'flower', 'fern']
    },
    cave_poison: {
      styles: ['mushroom', 'mushroom', 'mangrove', 'mushroom'],
      trunk: ['#a8a29e', '#78716c', '#44403c'],
      leaf: ['#d8b4fe', '#9333ea', '#3b0764'],
      berryColors: ['#a3e635', '#c084fc', '#38bdf8', '#f43f5e'],
      grass: ['#c084fc', '#4d7c0f'],
      decoKinds: ['fern', 'reed', 'flower', 'fern']
    },
    cave_mountain: {
      styles: ['mushroom', 'pine', 'ancient_oak', 'mushroom'],
      trunk: ['#78716c', '#44403c', '#1c1917'],
      leaf: ['#94a3b8', '#475569', '#1e293b'],
      berryColors: ['#facc15', '#38bdf8', '#fb923c', '#c084fc'],
      grass: ['#94a3b8', '#334155'],
      decoKinds: ['fern', 'grass', 'grass', 'fern']
    },
    cave_coral: {
      styles: ['coral', 'mushroom', 'kelp', 'coral'],
      trunk: ['#f9a8d4', '#db2777', '#831843'],
      leaf: ['#67e8f9', '#0284c7', '#0c4a6e'],
      berryColors: ['#f472b6', '#38bdf8', '#fde047', '#c084fc'],
      grass: ['#f472b6', '#0e7490'],
      decoKinds: ['fern', 'flower', 'reed', 'fern']
    },
    cave_ice: {
      styles: ['snow_pine', 'mushroom', 'snow_pine', 'mushroom'],
      trunk: ['#bae6fd', '#0284c7', '#0c4a6e'],
      leaf: ['#ffffff', '#38bdf8', '#0369a1'],
      berryColors: ['#e0f2fe', '#38bdf8', '#c084fc', '#facc15'],
      grass: ['#bae6fd', '#0369a1'],
      decoKinds: ['fern', 'grass', 'flower', 'grass']
    },
    cave_core: {
      styles: ['charred', 'mushroom', 'charred', 'cyber'],
      trunk: ['#57534e', '#292524', '#0c0a09'],
      leaf: ['#fde047', '#ea580c', '#7c2d12'],
      berryColors: ['#fde047', '#00f7ff', '#fb923c', '#f43f5e'],
      grass: ['#fb923c', '#7c2d12'],
      decoKinds: ['grass', 'fern', 'grass', 'reed']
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
    const style = (node && node.treeStyle) || pal.styles[variant % pal.styles.length];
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

  // ------------------------------------------------------------------------
  // 4. BAKE THÂN CÂY (48x64) — ĐA DẠNG RỄ CHÙM, DỪA CONG, BAO BÁP, XƯƠNG RỒNG, ĐƯỚC, TRE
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
      for (let i = 0; i < 11; i++) {
        const py = 58 - i * 4;
        const px = 21 + Math.round(Math.sin(i * 0.34) * 6 * lean);
        const bw = Math.max(5, 9 - Math.floor(i * 0.28));
        rect(ctx, px, py, bw, 5, tr[1]);
        rect(ctx, px, py, 2, 4, tr[0]);
        rect(ctx, px + bw - 2, py, 2, 5, tr[2]);
        rect(ctx, px, py + 4, bw, 1, tr[2]);
      }
      // Gốc rễ dừa bám cát
      poly(ctx, [[16, 61], [23, 55], [32, 61]], tr[2]);
    } else if (style === 'baobab') {
      // Thân bao báp phình to, vỏ nứt ngang + rễ bạnh
      poly(ctx, [[11, 61], [15, 48], [16, 26], [32, 26], [33, 48], [37, 61]], tr[1]);
      poly(ctx, [[15, 58], [17, 26], [23, 26], [21, 58]], tr[0]);
      poly(ctx, [[27, 26], [32, 26], [36, 61], [29, 61]], tr[2]);
      // Cành tỏa chữ V đặc trưng
      poly(ctx, [[18, 28], [11, 16], [15, 16], [21, 26]], tr[1]);
      poly(ctx, [[29, 28], [36, 16], [32, 16], [26, 26]], tr[2]);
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
      // Đước đầm lầy: rễ chống chằng chịt nhô khỏi mặt bùn
      rect(ctx, 19, 24, 10, 24, tr[1]);
      rect(ctx, 20, 24, 3, 22, tr[0]);
      rect(ctx, 26, 24, 3, 24, tr[2]);
      // 4 chân rễ chống
      poly(ctx, [[19, 44], [9, 61], [13, 61], [21, 48]], tr[1]);
      poly(ctx, [[22, 46], [17, 62], [20, 62], [24, 48]], tr[0]);
      poly(ctx, [[26, 46], [29, 62], [32, 62], [27, 48]], tr[2]);
      poly(ctx, [[28, 44], [38, 61], [35, 61], [26, 48]], tr[2]);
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
    } else if (style === 'mushroom') {
      poly(ctx, [[16, 60], [19, 34], [29, 34], [32, 60]], tr[1]);
      poly(ctx, [[18, 59], [20, 34], [24, 34], [23, 59]], tr[0]);
      poly(ctx, [[26, 34], [29, 34], [32, 60], [28, 60]], tr[2]);
      // Vòng bào tử trên thân nấm
      rect(ctx, 18, 44, 12, 2, tr[2]);
      rect(ctx, 19, 43, 10, 1, tr[0]);
    } else if (style === 'ancient_oak') {
      // Cây cổ thụ thân rộng + rễ chùm lan rộng hai bên
      poly(ctx, [[8, 61], [15, 50], [17, 22], [31, 22], [33, 50], [40, 61]], tr[1]);
      poly(ctx, [[11, 61], [17, 50], [18, 22], [23, 22], [21, 56], [15, 61]], tr[0]);
      poly(ctx, [[27, 22], [31, 22], [34, 51], [40, 61], [32, 61], [28, 50]], tr[2]);
      // Rễ giữa nhô lên
      poly(ctx, [[21, 53], [24, 62], [27, 62], [26, 53]], tr[2]);
      rect(ctx, 22, 53, 2, 7, tr[0]);
      // Rãnh vỏ cây
      rect(ctx, 21, 30, 1, 14, tr[2]);
      rect(ctx, 26, 34, 1, 12, tr[2]);
    } else if (style === 'charred') {
      // Thân cháy đen có khe mạch than dung nham phát sáng
      poly(ctx, [[13, 60], [18, 48], [19, 20], [29, 20], [30, 48], [35, 60]], tr[1]);
      rect(ctx, 20, 22, 3, 34, tr[0]);
      rect(ctx, 26, 22, 3, 36, tr[2]);
      // Mạch than đỏ cam (0% shadowBlur)
      rect(ctx, 23, 30, 2, 16, '#fb923c');
      rect(ctx, 23, 34, 1, 8, '#fde047');
      rect(ctx, 19, 44, 4, 2, '#ea580c');
    } else {
      // Thân chuẩn (broadleaf, redwood, pine, snow_pine, willow, cyber, aether)
      const isThick = style === 'redwood' || style === 'aether';
      const tw = isThick ? 14 : 10;
      const tx = Math.round(24 - tw / 2);
      rect(ctx, tx, 22, tw, 36, tr[1]);
      rect(ctx, tx, 22, 3, 35, tr[0]);
      rect(ctx, tx + tw - 3, 22, 3, 36, tr[2]);
      poly(ctx, [[tx - 5, 60], [tx + 1, 51], [tx + 4, 60]], tr[1]);
      poly(ctx, [[tx + tw + 5, 60], [tx + tw - 1, 51], [tx + tw - 4, 60]], tr[2]);
      rect(ctx, tx + 4, 34, 1, 10, tr[2]);
      if (style === 'cyber') {
        rect(ctx, 23, 26, 2, 26, '#00f7ff');
      }
    }

    const outlined = applyOutline(src, w, h);
    _trunkCache.set(key, outlined);
    return outlined;
  }

  // ------------------------------------------------------------------------
  // 5. BAKE TÁN LÁ XẾP TẦNG 3 SẮC ĐỘ (64x56) — TÁCH RIÊNG ĐỂ ĐUNG ĐƯA & FADE 0.45
  // ------------------------------------------------------------------------
  function bakeCanopy(zoneId, style, variant, shadeShift) {
    const key = zoneId + '|cp|' + style + '|' + (variant % 4) + '|' + (shadeShift || 0);
    if (_canopyCache.has(key)) return _canopyCache.get(key);

    const w = 64, h = 56;
    const src = createCanvas(w, h);
    if (!src) return null;
    const ctx = src.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const pal = getPalette(zoneId);
    const lf = shiftTriple(pal.leaf, shadeShift || 0);
    const v = variant % 4;
    const berryCol = pal.berryColors[v % pal.berryColors.length];

    if (style === 'pine' || style === 'snow_pine') {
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
    } else if (style === 'mushroom') {
      // Mũ nấm khổng lồ phát quang + viền mang nấm + đốm sáng
      ctx.fillStyle = lf[2];
      ctx.beginPath();
      ctx.ellipse(32, 34, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lf[1];
      ctx.beginPath();
      ctx.ellipse(32, 27, 25, 16, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = lf[0];
      ctx.beginPath();
      ctx.ellipse(25, 22, 13, 8, 0, Math.PI, 0);
      ctx.fill();
      // Đốm phát quang trên mũ nấm
      rect(ctx, 16, 20, 4, 3, '#ffffff');
      rect(ctx, 29, 14, 5, 3, '#ffffff');
      rect(ctx, 41, 21, 4, 3, '#e0f2fe');
      rect(ctx, 23, 27, 3, 2, berryCol);
      rect(ctx, 38, 28, 3, 2, berryCol);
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
      // Tán cổ thụ siêu rộng 5 cụm xếp tầng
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

    const outlined = applyOutline(src, w, h);
    _canopyCache.set(key, outlined);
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
    _stumpCache.set(key, outlined);
    return outlined;
  }

  // ------------------------------------------------------------------------
  // 7. BAKE BỤI QUẢ BERRY (36x28) — 4 MÀU QUẢ, ẨN HẠT KHI VỪA HÁI
  // ------------------------------------------------------------------------
  function bakeBush(zoneId, hasBerry, variant, shadeShift) {
    const v = (variant || 0) % 4;
    const key = zoneId + '|bush|' + (hasBerry ? '1' : '0') + '|' + v + '|' + (shadeShift || 0);
    if (_bushCache.has(key)) return _bushCache.get(key);

    const w = 36, h = 28;
    const src = createCanvas(w, h);
    if (!src) return null;
    const ctx = src.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const pal = getPalette(zoneId);
    const lf = shiftTriple(pal.leaf, shadeShift || 0);
    const berryCol = pal.berryColors[v % pal.berryColors.length];

    puff(ctx, 11, 18, 8, 6, lf);
    puff(ctx, 25, 18, 8, 6, lf);
    puff(ctx, 18, 13, 10, 7, lf);
    if (v === 2) puff(ctx, 18, 9, 6, 4, lf);

    if (hasBerry) {
      const spots = [[10, 15], [16, 10], [23, 14], [14, 19], [20, 18], [26, 18]];
      for (let i = 0; i < spots.length; i++) {
        const sp = spots[i];
        rect(ctx, sp[0], sp[1], 3, 3, berryCol);
        rect(ctx, sp[0], sp[1], 1, 1, '#ffffff');
      }
    }

    const outlined = applyOutline(src, w, h);
    _bushCache.set(key, outlined);
    return outlined;
  }

  // ------------------------------------------------------------------------
  // 8. BAKE THẢM CỎ, DƯƠNG XỈ, LAU SẬY, TRE NHỎ & CỎ HOA (24x24)
  // ------------------------------------------------------------------------
  function bakeGroundDeco(zoneId, kind, variant, shadeShift) {
    const v = (variant || 0) % 4;
    const key = zoneId + '|deco|' + kind + '|' + v + '|' + (shadeShift || 0);
    if (_decoCache.has(key)) return _decoCache.get(key);

    const w = 24, h = 24;
    const src = createCanvas(w, h);
    if (!src) return null;
    const ctx = src.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const pal = getPalette(zoneId);
    const g0 = shiftHex(pal.grass[0], shadeShift || 0);
    const g1 = shiftHex(pal.grass[1], shadeShift || 0);
    const flowerCol = pal.berryColors[v % pal.berryColors.length];

    if (kind === 'fern') {
      // Dương xỉ tỏa lá đối xứng
      poly(ctx, [[12, 20], [3, 11], [7, 10], [12, 17]], g1);
      poly(ctx, [[12, 20], [21, 11], [17, 10], [12, 17]], g1);
      poly(ctx, [[12, 20], [6, 7], [10, 7], [12, 16]], g0);
      poly(ctx, [[12, 20], [18, 7], [14, 7], [12, 16]], g0);
      rect(ctx, 11, 9, 2, 11, g0);
    } else if (kind === 'reed') {
      // Lau sậy cao có bông nâu
      rect(ctx, 8, 8, 2, 13, g1);
      rect(ctx, 12, 5, 2, 16, g0);
      rect(ctx, 16, 10, 2, 11, g1);
      rect(ctx, 11, 3, 4, 4, '#92400e');
      rect(ctx, 12, 3, 1, 3, '#d97706');
    } else if (kind === 'bamboo_shoot') {
      // Cụm măng/trúc nhỏ ven bờ
      rect(ctx, 9, 10, 3, 11, g1);
      rect(ctx, 9, 10, 1, 11, g0);
      rect(ctx, 14, 7, 3, 14, g1);
      rect(ctx, 14, 7, 1, 14, g0);
      rect(ctx, 8, 15, 5, 1, '#365314');
      rect(ctx, 13, 12, 5, 1, '#365314');
      rect(ctx, 17, 8, 4, 2, g0);
    } else if (kind === 'flower') {
      rect(ctx, 7, 14, 2, 7, g1);
      rect(ctx, 12, 11, 2, 10, g0);
      rect(ctx, 16, 15, 2, 6, g1);
      rect(ctx, 6, 12, 4, 3, flowerCol);
      rect(ctx, 11, 9, 4, 3, flowerCol);
      rect(ctx, 12, 10, 2, 1, '#ffffff');
      rect(ctx, 15, 13, 3, 3, '#fde047');
    } else {
      // Bụi cỏ mặt đất
      rect(ctx, 7, 15, 2, 6, g1);
      rect(ctx, 10, 12, 2, 9, g0);
      rect(ctx, 13, 14, 2, 7, g1);
      rect(ctx, 16, 16, 2, 5, g0);
    }

    const outlined = applyOutline(src, w, h);
    _decoCache.set(key, outlined);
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

  // Kiểm tra người chơi / thú cưỡi có đi khuất phía sau tán cây lớn không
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
  // 10. PUBLIC API — KNG.EnvFlora (v1.8.9)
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
      const windAmp = (traits.style === 'cactus' || traits.style === 'baobab') ? 0.6 : (2.4 * Math.min(1.4, scale));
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

      // Vẽ tán lá đung đưa gió lệch pha theo seed (làm mờ alpha 0.45 khi bị khuất)
      const cw = Math.round(64 * scale);
      const ch = Math.round(56 * scale);
      const cx = Math.round(sx + windSway);
      ctx.save();
      if (fadeCanopy) ctx.globalAlpha = 0.45;
      if (traits.flipX) {
        ctx.translate(cx, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(cp, -Math.round(32 * scale), Math.round(y - 84 * scale), cw, ch);
      } else {
        ctx.drawImage(cp, Math.round(cx - 32 * scale), Math.round(y - 84 * scale), cw, ch);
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
      const scale = Math.max(0.75, Math.min(1.45, traits.scale * 1.05));
      const x = Math.round((node.x || 0) + shake + sway);
      const y = Math.round(node.y || 0);
      const bw = Math.round(36 * scale);
      const bh = Math.round(28 * scale);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = 'rgba(10, 14, 22, 0.24)';
      ctx.beginPath();
      ctx.ellipse(Math.round(node.x || 0), y + 2, Math.round(14 * scale), Math.round(5 * scale), 0, 0, Math.PI * 2);
      ctx.fill();
      if (traits.flipX) {
        ctx.translate(x, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(spr, -Math.round(bw / 2), Math.round(y - 24 * scale), bw, bh);
      } else {
        ctx.drawImage(spr, Math.round(x - bw / 2), Math.round(y - 24 * scale), bw, bh);
      }
      ctx.restore();
      return true;
    },

    drawGroundDeco: function (ctx, deco, t, zoneId) {
      if (!ctx || !deco) return false;
      const z = zoneId || deco.zoneId || 'forest';
      const traits = resolveNodeTraits(deco, z);
      const kind = deco.kind || (deco.hasFlower ? 'flower' : traits.pal.decoKinds[traits.variant % traits.pal.decoKinds.length]);
      const spr = bakeGroundDeco(z, kind, traits.variant, traits.shadeShift);
      if (!spr) return false;

      const time = t || 0;
      const seedPhase = (traits.hash % 628) * 0.01;
      const sway = Math.round(Math.sin(time * 2.7 + seedPhase) * 1.4);
      const scale = Math.max(0.75, Math.min(1.35, deco.scale || 1.0));
      const x = Math.round((deco.x || 0) + sway);
      const y = Math.round(deco.y || 0);
      const dw = Math.round(24 * scale);
      const dh = Math.round(24 * scale);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (traits.flipX) {
        ctx.translate(x, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(spr, -Math.round(dw / 2), Math.round(y - dh + 3), dw, dh);
      } else {
        ctx.drawImage(spr, Math.round(x - dw / 2), Math.round(y - dh + 3), dw, dh);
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
    }
  };

  KNG.EnvFlora = EnvFlora;
})(typeof window !== 'undefined' ? window : globalThis);


