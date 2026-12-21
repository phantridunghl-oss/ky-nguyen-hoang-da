window.KNG = window.KNG || {};

(function() {
  const R = {};
  R.assets = {};
  R.sprites = {};
  R.terrainCache = {};

  const ASSET_LIST = {
    samurai_blue: 'assets/character_samurai_blue_sprite.png',
    samurai_green: 'assets/character_samurai_green_samurai_green.png',
    ninja_blue: 'assets/character_ninja_blue_sprite.png',
    pig: 'assets/character_pig_pig.png',
    shadow: 'assets/character_Shadow.png',
    ts_floor: 'assets/world/TilesetFloor.png',
    ts_detail: 'assets/world/TilesetFloorDetail.png',
    ts_water: 'assets/world/TilesetWater.png',
    ts_nature: 'assets/world/TilesetNature.png',
    ts_house: 'assets/world/TilesetHouse.png',
    ts_element: 'assets/world/TilesetElement.png',
    ts_wall: 'assets/world/TilesetWallSimple.png'
  };

  // Verified 16x16 grid block origins in TilesetFloor.png (352x417)
  const FLOOR_BLOCKS = {
    sand: { bx: 0, by: 0 },
    peach: { bx: 11, by: 0 },
    meadow: { bx: 0, by: 7 },
    forest: { bx: 11, by: 7 },
    snow: { bx: 0, by: 14 },
    stone: { bx: 11, by: 14 }
  };

  // Verified 16x16 water bank origins in TilesetWater.png (448x272)
  const WATER_BLOCKS = {
    sand: { wx: 0, wy: 0 },
    snow: { wx: 13, wy: 0 },
    grass: { wx: 0, wy: 6 },
    swamp: { wx: 13, wy: 6 }
  };

  // Verified hand-drawn sprite rects in TilesetNature.png (384x336)
  const NATURE_RECTS = {
    pine: { sx: 32, sy: 0, sw: 32, sh: 32 },
    oak: { sx: 0, sy: 0, sw: 32, sh: 32 },
    autumn: { sx: 144, sy: 288, sw: 48, sh: 48 },
    sakura: { sx: 0, sy: 288, sw: 48, sh: 48 },
    willow: { sx: 96, sy: 0, sw: 32, sh: 32 },
    bamboo: { sx: 176, sy: 112, sw: 16, sh: 48 },
    palm: { sx: 256, sy: 0, sw: 32, sh: 32 },
    rock: { sx: 288, sy: 224, sw: 32, sh: 32 },
    vine_rock: { sx: 192, sy: 128, sw: 32, sh: 32 },
    sulfur: { sx: 0, sy: 224, sw: 16, sh: 16 },
    alloy: { sx: 16, sy: 224, sw: 16, sh: 16 },
    moss_log: { sx: 64, sy: 112, sw: 32, sh: 16 },
    glow_shroom: { sx: 32, sy: 224, sw: 16, sh: 16 },
    tall_grass: { sx: 0, sy: 144, sw: 16, sh: 16 },
    big_green: { sx: 48, sy: 288, sw: 48, sh: 48 },
    big_snow: { sx: 96, sy: 288, sw: 48, sh: 48 },
    dead_tree: { sx: 64, sy: 0, sw: 32, sh: 32 }
  };

  // Verified hand-drawn buildings in TilesetHouse.png (528x368)
  const HOUSE_RECTS = {
    tent: { sx: 0, sy: 112, sw: 48, sh: 48 },
    workbench: { sx: 128, sy: 0, sw: 64, sh: 48 },
    forge: { sx: 304, sy: 0, sw: 64, sh: 48 },
    vault: { sx: 256, sy: 0, sw: 48, sh: 48 },
    incubator: { sx: 368, sy: 0, sw: 48, sh: 48 },
    stone_gate: { sx: 464, sy: 304, sw: 64, sh: 64 },
    main_house: { sx: 0, sy: 0, sw: 64, sh: 48 }
  };

  const isImgReady = (img) => !!(img && img.complete && img.naturalWidth > 0);

  R.loadAssets = function() {
    Object.keys(ASSET_LIST).forEach(k => {
      const img = new Image();
      img.onload = () => {
        R.assets[k] = img;
        if (k.startsWith('ts_')) {
          R.terrainCache = {}; // Re-bake worlds immediately with real hand-drawn tilesets!
        }
      };
      img.onerror = () => { R.assets[k] = null; };
      img.src = ASSET_LIST[k];
    });
  };

  // ========= 2D VALUE/GRADIENT FRACTAL NOISE (fBM + DOMAIN WARPING) =========
  function hash2(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function smoothstep(t) { return t * t * (3 - 2 * t); }
  function noise2(x, y, seed) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = smoothstep(x - ix), fy = smoothstep(y - iy);
    const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbmNoise(x, y, seed) {
    return noise2(x, y, seed) * 0.54 + noise2(x * 2.03 + 11.4, y * 2.03 - 7.1, seed + 17) * 0.30 + noise2(x * 4.1 - 3.2, y * 4.1 + 5.7, seed + 53) * 0.16;
  }
  R.fbmNoise = fbmNoise;

  function hexToRgb(h) {
    const v = parseInt((h || '#4b9442').replace('#', ''), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  function tint(rgb, f) {
    return [Math.max(0, Math.min(255, rgb[0] * f)) | 0, Math.max(0, Math.min(255, rgb[1] * f)) | 0, Math.max(0, Math.min(255, rgb[2] * f)) | 0];
  }

  // ========= ORGANIC 100%-CURVED TERRAIN GENERATOR (3-TIER WATER + NEIGHBOR BLENDING + ZERO BLACK!) =========
  function lerpRgb(a, b, t) {
    const k = Math.max(0, Math.min(1, t));
    return [(a[0] + (b[0] - a[0]) * k) | 0, (a[1] + (b[1] - a[1]) * k) | 0, (a[2] + (b[2] - a[2]) * k) | 0];
  }

  R.buildZoneTerrain = function(zone) {
    if (R.terrainCache[zone.id]) return R.terrainCache[zone.id];
    const seed = zone.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) & 65535;
    const cols = 128, rows = 128;
    const cellW = zone.width / cols, cellH = zone.height / rows;
    const elevGrid = new Int8Array(cols * rows);
    const biomeGrid = new Uint8Array(cols * rows); // 0=ground, 1=water/void, 2=sand/shore, 3=path
    const nb = zone.neighbors || {};
    const closedPx = zone.isCave ? 120 : (window.KNG.CLOSED_EDGE_MARGIN || 140);

    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const u = gx / cols, v = gy / rows;
        const wxPx = (gx + 0.5) * cellW, wyPx = (gy + 0.5) * cellH;
        // Domain Warping for silky organic contours
        const wx = u + (fbmNoise(u * 4.2, v * 4.2, seed + 3) - 0.5) * 0.22;
        const wy = v + (fbmNoise(u * 4.2 + 8, v * 4.2 - 5, seed + 9) - 0.5) * 0.22;
        const n = fbmNoise(wx * 4.6, wy * 4.6, seed);
        const dx = u - 0.5, dy = v - 0.5;
        const rad = Math.hypot(dx, dy);
        // Winding sine-warped river curve
        const riverCenterV = 0.52 + Math.sin(u * Math.PI * 2.1 + seed * 0.1) * 0.14 + (fbmNoise(u * 5, 1.3, seed) - 0.5) * 0.12;
        const riverWidth = 0.038 + fbmNoise(u * 7.5, 4.1, seed + 2) * 0.032;
        const inWindingRiver = Math.abs(v - riverCenterV) < riverWidth;
        const keepSafeCenter = rad < 0.10;

        let e = n > 0.72 ? 2 : n > 0.57 ? 1 : n < 0.29 ? -1 : 0;
        let b = 0;
        const st = zone.terrainStyle || 'valley';

        if (st === 'camp') {
          e = rad > 0.43 ? 1 : 0;
          b = 0;
        } else if (st === 'cave') {
          e = n > 0.66 ? 1 : 0;
          b = (n < 0.28 && !keepSafeCenter) ? 1 : 0;
        } else if (st === 'sky') {
          const islandMask = (fbmNoise(wx * 3.1, wy * 3.1, seed + 11) + (0.36 - rad * 0.72));
          if (islandMask < 0.43 && !keepSafeCenter) { b = 1; e = -1; } else { e = islandMask > 0.68 ? 2 : 1; b = 0; }
        } else if (st === 'beach') {
          const shoreLine = 0.56 + Math.sin(u * Math.PI * 2.4 + 0.5) * 0.09 + (fbmNoise(u * 6, 2.2, seed) - 0.5) * 0.1;
          if (v > shoreLine + 0.05) { b = 1; e = -1; }
          else if (v > shoreLine - 0.08) { b = 2; e = 0; }
        } else if (st === 'archipelago') {
          const isl = fbmNoise(wx * 4.2, wy * 4.2, seed) + (0.28 - rad * 0.35);
          if (isl < 0.48 && !keepSafeCenter) { b = 1; e = -1; }
          else if (isl < 0.55) { b = 2; e = 0; }
        } else if (st === 'ocean') {
          const reef = fbmNoise(wx * 5, wy * 5, seed);
          b = reef > 0.79 ? 2 : 1;
          e = reef > 0.79 ? 0 : -1;
        } else if (st === 'lake') {
          const lakeD = Math.hypot((wx - 0.52) * 1.15, (wy - 0.5) * 1.35);
          if (lakeD < 0.27) { b = 1; e = -1; }
          else if (lakeD < 0.32) { b = 2; e = 0; }
        } else if (st === 'swamp') {
          if (n < 0.36 && !keepSafeCenter) { b = 1; e = -1; }
          else if (n < 0.41) { b = 2; e = 0; }
        } else if (inWindingRiver && !keepSafeCenter) {
          b = 1; e = -1;
        } else if (Math.abs(v - riverCenterV) < riverWidth + 0.024 && st !== 'volcano') {
          b = 2;
        }

        // Organic winding meadow paths with noisy grass encroachment
        if (b === 0 && !zone.isOcean && st !== 'sky') {
          const pathJitter = (fbmNoise(u * 14, v * 14, seed + 77) - 0.5) * 0.014;
          const pathH = Math.abs(v - (0.5 + Math.sin(u * 5.2) * 0.04)) < 0.017 + pathJitter;
          const pathV = Math.abs(u - (0.5 + Math.cos(v * 5.0) * 0.04)) < 0.017 + pathJitter;
          if (pathH || pathV) b = 3;
        }

        // Closed continent-end edges ONLY (edges WITH neighbors stay open & walkable end-to-end!)
        const closedDist = (d, hasNb) => !hasNb && d < closedPx + (fbmNoise(u * 10, v * 10, seed + 41) - 0.5) * 55;
        const onClosedRim = zone.isCave
          ? Math.min(wxPx, zone.width - wxPx, wyPx, zone.height - wyPx) < closedPx + (fbmNoise(u * 8, v * 8, seed + 29) - 0.5) * 45
          : (!zone.isSky && (
              closedDist(wyPx, !!nb.north) ||
              closedDist(zone.height - wyPx, !!nb.south) ||
              closedDist(wxPx, !!nb.west) ||
              closedDist(zone.width - wxPx, !!nb.east)
            ));
        if (onClosedRim) {
          if (zone.isOcean) { b = 1; e = -1; }
          else { b = 0; e = 2; }
        }
        elevGrid[gy * cols + gx] = e;
        biomeGrid[gy * cols + gx] = b;
      }
    }

    // Bake terrain into crisp hand-drawn Tileset canvas (ZERO noisy procedural dithering!)
    const tsFloor = R.assets.ts_floor;
    const tsDetail = R.assets.ts_detail;
    const tsWater = R.assets.ts_water;
    const hasTiles = isImgReady(tsFloor) && isImgReady(tsWater);

    const tilePx = hasTiles ? 16 : 4;
    const mapC = document.createElement('canvas');
    mapC.width = cols * tilePx; mapC.height = rows * tilePx;
    const mctx = mapC.getContext('2d');
    mctx.imageSmoothingEnabled = false;

    const getB = (x, y) => biomeGrid[Math.max(0, Math.min(rows - 1, y)) * cols + Math.max(0, Math.min(cols - 1, x))];
    const getE = (x, y) => elevGrid[Math.max(0, Math.min(rows - 1, y)) * cols + Math.max(0, Math.min(cols - 1, x))];
    const lilyPads = [], waterGlints = [];

    const floorKey = zone.terrainStyle === 'beach' ? 'sand'
      : zone.terrainStyle === 'snow' ? 'snow'
      : zone.terrainStyle === 'canyon' ? 'sand'
      : (zone.terrainStyle === 'volcano' || zone.terrainStyle === 'ruins' || zone.terrainStyle === 'mountain' || zone.isCave) ? 'stone'
      : (zone.terrainStyle === 'swamp' || zone.terrainStyle === 'valley') ? 'forest'
      : 'meadow';
    const fb = FLOOR_BLOCKS[floorKey];
    const wb = zone.terrainStyle === 'beach' || zone.terrainStyle === 'archipelago' || zone.terrainStyle === 'ocean' ? WATER_BLOCKS.sand
      : zone.terrainStyle === 'snow' ? WATER_BLOCKS.snow
      : (zone.terrainStyle === 'swamp' || zone.isCave) ? WATER_BLOCKS.swamp
      : WATER_BLOCKS.grass;

    // Subtle biome color glaze so Snow/Volcano/Ruins/Swamp stay distinct while keeping hand-drawn pixel art crisp!
    const glaze = zone.terrainStyle === 'volcano' ? 'rgba(130,38,24,0.38)'
      : zone.terrainStyle === 'ruins' ? 'rgba(42,68,96,0.34)'
      : zone.terrainStyle === 'canyon' ? 'rgba(182,88,36,0.22)'
      : zone.terrainStyle === 'swamp' ? 'rgba(28,74,52,0.24)'
      : zone.isCave ? 'rgba(18,16,22,0.42)'
      : zone.isOcean ? 'rgba(12,68,108,0.22)'
      : null;

    if (hasTiles) {
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const b = getB(gx, gy), e = getE(gx, gy);
          const wxPx = (gx + 0.5) * cellW, wyPx = (gy + 0.5) * cellH;
          const dx = gx * tilePx, dy = gy * tilePx;
          const rh = hash2(gx, gy, seed + 123);

          // Sky void transparent so parallax cloud sea shows through
          if (zone.isSky && b === 1) continue;

          if (b === 1) {
            if (zone.isLava) {
              // Volcanic magma river from TilesetFloor lava section tinted warm orange
              mctx.fillStyle = rh > 0.5 ? '#e85a1c' : '#d13d14';
              mctx.fillRect(dx, dy, tilePx, tilePx);
              if (rh > 0.78) { mctx.fillStyle = '#ffbe3b'; mctx.fillRect(dx + 3, dy + 6, 8, 3); }
            } else {
              // 9-slice auto-tiled shoreline from real TilesetWater.png!
              const lN = getB(gx, gy - 1) !== 1;
              const lS = getB(gx, gy + 1) !== 1;
              const lW = getB(gx - 1, gy) !== 1;
              const lE = getB(gx + 1, gy) !== 1;
              let wcx = wb.wx + 1, wcy = wb.wy + 1;
              if (lN && lW) { wcx = wb.wx; wcy = wb.wy; }
              else if (lN && lE) { wcx = wb.wx + 2; wcy = wb.wy; }
              else if (lS && lW) { wcx = wb.wx; wcy = wb.wy + 2; }
              else if (lS && lE) { wcx = wb.wx + 2; wcy = wb.wy + 2; }
              else if (lN) { wcx = wb.wx + 1; wcy = wb.wy; }
              else if (lS) { wcx = wb.wx + 1; wcy = wb.wy + 2; }
              else if (lW) { wcx = wb.wx; wcy = wb.wy + 1; }
              else if (lE) { wcx = wb.wx + 2; wcy = wb.wy + 1; }
              mctx.drawImage(tsWater, wcx * 16, wcy * 16, 16, 16, dx, dy, tilePx, tilePx);
              if (!lN && !lS && !lW && !lE) {
                if (!zone.isOcean && rh > 0.94) lilyPads.push({ x: wxPx, y: wyPx, r: 8, flower: rh > 0.975 });
                else if (rh < 0.04) waterGlints.push({ x: wxPx, y: wyPx, ph: rh * 180 });
              }
            }
          } else if (b === 2) {
            // Smooth warm sand shore from TilesetFloor sand block
            const sb = FLOOR_BLOCKS.sand;
            mctx.drawImage(tsFloor, (sb.bx + (rh > 0.85 ? 2 : 1)) * 16, (sb.by + 5) * 16, 16, 16, dx, dy, tilePx, tilePx);
          } else if (b === 3) {
            // Clean hand-drawn dirt path center tile
            mctx.drawImage(tsFloor, (fb.bx + 6) * 16, (fb.by + 1) * 16, 16, 16, dx, dy, tilePx, tilePx);
          } else {
            // Clean, calm base grass/ground tile (90% flat restful surface, only ~10% subtle flower/tuft detail!)
            const tileCol = fb.bx + (rh > 0.92 ? 2 : 1);
            mctx.drawImage(tsFloor, tileCol * 16, (fb.by + 5) * 16, 16, 16, dx, dy, tilePx, tilePx);
            if (isImgReady(tsDetail) && !zone.isCave && !zone.isOcean && rh > 0.90) {
              const dr = zone.terrainStyle === 'snow' ? 3 : 2;
              const dc = Math.floor(hash2(gx + 5, gy + 9, seed) * 6);
              mctx.drawImage(tsDetail, dc * 16, dr * 16, 16, 16, dx, dy, tilePx, tilePx);
            }
            // Gentle elevation cliff shading along south ledges (keeps 2.5D readability without noise!)
            if (getE(gx, gy + 1) < e && e > 0) {
              mctx.fillStyle = 'rgba(0,0,0,0.22)';
              mctx.fillRect(dx, dy + tilePx - 4, tilePx, 4);
            } else if (e === 2 && !zone.isCave) {
              mctx.fillStyle = 'rgba(255,255,255,0.10)';
              mctx.fillRect(dx, dy, tilePx, tilePx);
            }
          }
          if (glaze && !(zone.isSky && b === 1) && !(b === 1 && zone.isLava)) {
            mctx.fillStyle = glaze;
            mctx.fillRect(dx, dy, tilePx, tilePx);
          }
        }
      }
    } else {
      // Clean flat solid fallback before tilesets finish loading (~first 50ms)
      const cBg = zone.bg || '#74a334', cW = zone.waterColor || '#71ddee', cS = '#e6cf95', cP = zone.pathColor || '#bd7959';
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const b = getB(gx, gy);
          if (zone.isSky && b === 1) continue;
          mctx.fillStyle = b === 1 ? cW : b === 2 ? cS : b === 3 ? cP : cBg;
          mctx.fillRect(gx * tilePx, gy * tilePx, tilePx, tilePx);
        }
      }
    }

    const terrain = {
      canvas: mapC, cols, rows, cellW, cellH, elevGrid, biomeGrid, lilyPads, waterGlints,
      isWater(wx, wy) {
        if (zone.isSky) return false;
        const gx = Math.max(0, Math.min(cols - 1, Math.floor(wx / cellW)));
        const gy = Math.max(0, Math.min(rows - 1, Math.floor(wy / cellH)));
        return biomeGrid[gy * cols + gx] === 1;
      },
      isSkyVoid(wx, wy) {
        if (!zone.isSky) return false;
        const gx = Math.max(0, Math.min(cols - 1, Math.floor(wx / cellW)));
        const gy = Math.max(0, Math.min(rows - 1, Math.floor(wy / cellH)));
        return biomeGrid[gy * cols + gx] === 1;
      },
      isSand(wx, wy) {
        const gx = Math.max(0, Math.min(cols - 1, Math.floor(wx / cellW)));
        const gy = Math.max(0, Math.min(rows - 1, Math.floor(wy / cellH)));
        return biomeGrid[gy * cols + gx] === 2;
      },
      getElev(wx, wy) {
        const gx = Math.max(0, Math.min(cols - 1, Math.floor(wx / cellW)));
        const gy = Math.max(0, Math.min(rows - 1, Math.floor(wy / cellH)));
        return elevGrid[gy * cols + gx];
      }
    };
    R.terrainCache[zone.id] = terrain;
    return terrain;
  };

  // ========= 32x32 OUTLINED HD PIXEL SPRITES =========
  function applyOutline32(srcCanvas) {
    const w = srcCanvas.width, h = srcCanvas.height;
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const octx = out.getContext('2d'), sdata = srcCanvas.getContext('2d').getImageData(0, 0, w, h).data;
    const oimg = octx.createImageData(w, h), od = oimg.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (sdata[i + 3] > 20) { od[i] = sdata[i]; od[i + 1] = sdata[i + 1]; od[i + 2] = sdata[i + 2]; od[i + 3] = 255; }
        else if ((x > 0 && sdata[i - 4 + 3] > 20) || (x < w - 1 && sdata[i + 4 + 3] > 20) || (y > 0 && sdata[i - w * 4 + 3] > 20) || (y < h - 1 && sdata[i + w * 4 + 3] > 20)) {
          od[i] = 11; od[i + 1] = 13; od[i + 2] = 18; od[i + 3] = 255;
        }
      }
    }
    octx.putImageData(oimg, 0, 0); return out;
  }
  function makeCanvas32(fn) {
    const c = document.createElement('canvas'); c.width = 32; c.height = 32;
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; fn(ctx); return applyOutline32(c);
  }
  function px(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  R.bakeTree = function(kind) {
    const key = 'tree_' + kind; if (R.sprites[key]) return R.sprites[key];
    return (R.sprites[key] = makeCanvas32(ctx => {
      if (kind === 'pine') {
        px(ctx, 13, 21, 6, 9, '#6e4728'); px(ctx, 14, 21, 2, 9, '#8c5d37');
        px(ctx, 5, 16, 22, 7, '#1d5c33'); px(ctx, 7, 11, 18, 7, '#267841'); px(ctx, 10, 6, 12, 7, '#349952'); px(ctx, 13, 3, 6, 4, '#56c76b');
      } else if (kind === 'autumn') {
        px(ctx, 13, 20, 6, 10, '#5e3c25'); px(ctx, 4, 10, 24, 11, '#b83b1d'); px(ctx, 6, 6, 20, 10, '#e66422'); px(ctx, 9, 4, 14, 7, '#ff9d2e');
      } else if (kind === 'sakura') {
        px(ctx, 13, 20, 6, 10, '#69433a'); px(ctx, 4, 10, 24, 11, '#d95f8f'); px(ctx, 6, 6, 20, 11, '#f78ab8'); px(ctx, 9, 4, 14, 7, '#ffc2dc');
      } else if (kind === 'willow') {
        px(ctx, 13, 18, 6, 12, '#614229'); px(ctx, 5, 6, 22, 10, '#449e5e'); px(ctx, 8, 4, 16, 6, '#75d47b');
        for (let x = 6; x <= 24; x += 3) px(ctx, x, 13, 2, x % 2 === 0 ? 11 : 14, x % 2 === 0 ? '#5ab86e' : '#3d8f52');
      } else if (kind === 'bamboo') {
        for (const bx of [8, 15, 22]) { px(ctx, bx, 6, 3, 24, '#47a347'); px(ctx, bx, 6, 1, 24, '#79d962'); px(ctx, bx - 3, 8, 5, 2, '#6ad15a'); }
      } else if (kind === 'palm') {
        px(ctx, 14, 14, 4, 16, '#8f6236'); px(ctx, 4, 8, 12, 4, '#2da847'); px(ctx, 16, 7, 12, 4, '#38bf54'); px(ctx, 13, 13, 3, 3, '#6b4223');
      } else if (kind === 'sulfur') {
        px(ctx, 6, 16, 20, 12, '#8a7a38'); px(ctx, 9, 10, 14, 8, '#d9c23b'); px(ctx, 11, 11, 6, 4, '#fff078');
      } else if (kind === 'alloy') {
        px(ctx, 6, 15, 20, 13, '#4e637a'); px(ctx, 9, 10, 14, 8, '#7593b3'); px(ctx, 11, 12, 4, 4, '#2ae8ff'); px(ctx, 18, 16, 4, 4, '#2ae8ff');
      } else if (kind === 'moss_log') {
        px(ctx, 4, 18, 24, 9, '#6b472a'); px(ctx, 5, 19, 22, 3, '#8a5d3b');
        px(ctx, 6, 16, 9, 4, '#3da852'); px(ctx, 17, 17, 7, 3, '#54c762');
      } else if (kind === 'glow_shroom') {
        px(ctx, 10, 20, 3, 7, '#e8e0cf'); px(ctx, 7, 16, 9, 5, '#4ee6ff'); px(ctx, 9, 17, 2, 2, '#d6fbff');
        px(ctx, 19, 21, 3, 6, '#e8e0cf'); px(ctx, 17, 18, 7, 4, '#c46bff'); px(ctx, 19, 19, 2, 2, '#f5d9ff');
      } else if (kind === 'vine_rock') {
        px(ctx, 6, 15, 20, 13, '#697485'); px(ctx, 9, 11, 14, 8, '#8a96a8');
        px(ctx, 8, 13, 4, 10, '#369948'); px(ctx, 11, 12, 7, 3, '#52c462'); px(ctx, 18, 14, 4, 9, '#2f8540');
      } else if (kind === 'tall_grass') {
        px(ctx, 8, 18, 3, 10, '#338c42'); px(ctx, 13, 14, 3, 14, '#46b554'); px(ctx, 18, 17, 3, 11, '#3da14a'); px(ctx, 22, 20, 3, 8, '#66d46c');
      } else {
        px(ctx, 6, 16, 20, 12, '#697485'); px(ctx, 9, 11, 14, 8, '#8a96a8'); px(ctx, 11, 12, 8, 4, '#b8c3d4');
      }
    }));
  };

  R.bakeChest = function(tier, opened) {
    const key = `chest_${tier}_${opened ? 1 : 0}`; if (R.sprites[key]) return R.sprites[key];
    const pal = tier === 'gold' ? { b: '#c48914', h: '#ffe066', g: '#2ae8ff' } : tier === 'silver' ? { b: '#7c8ca3', h: '#d6e4f5', g: '#b86bff' } : { b: '#8f5932', h: '#c98855', g: '#ffd24d' };
    return (R.sprites[key] = makeCanvas32(ctx => {
      px(ctx, 6, opened ? 12 : 13, 20, opened ? 14 : 13, pal.b); px(ctx, 7, 13, 18, 4, pal.h);
      px(ctx, 14, 17, 4, 5, pal.h); px(ctx, 15, 18, 2, 3, opened ? '#111' : pal.g);
    }));
  };

  R.bakeHero = function(hero) {
    const key = 'hero_' + hero.id; if (R.sprites[key]) return R.sprites[key];
    return (R.sprites[key] = makeCanvas32(ctx => {
      px(ctx, 9, 13, 14, 12, hero.capeColor || '#264673'); px(ctx, 11, 24, 4, 5, '#2b2d38'); px(ctx, 17, 24, 4, 5, '#2b2d38');
      px(ctx, 10, 14, 12, 11, hero.color); px(ctx, 12, 15, 8, 3, hero.accent);
      px(ctx, 10, 5, 12, 10, '#f5d0a9'); px(ctx, 12, 10, 2, 2, '#14141c'); px(ctx, 18, 10, 2, 2, '#14141c');
      px(ctx, 9, 3, 14, 5, hero.accent);
    }));
  };

  R.bakeCreature = function(spec) {
    const key = 'cr_' + spec.id; if (R.sprites[key]) return R.sprites[key];
    return (R.sprites[key] = makeCanvas32(ctx => {
      const col = spec.color, acc = spec.accent, eye = spec.mecha ? '#00f7ff' : '#121218', s = spec.shape;
      if (s === 'rex' || s === 'raptor') {
        const big = s === 'rex';
        px(ctx, 3, big ? 17 : 18, 9, big ? 5 : 3, col); px(ctx, 9, big ? 12 : 14, big ? 12 : 10, big ? 11 : 8, col);
        px(ctx, 11, 18, big ? 8 : 6, 4, acc); px(ctx, big ? 17 : 16, big ? 5 : 8, big ? 11 : 10, big ? 9 : 7, col);
        px(ctx, big ? 22 : 21, big ? 7 : 10, 2, 2, eye); px(ctx, 11, 22, 4, 7, col); px(ctx, 17, 22, 4, 7, col);
      } else if (s === 'trike' || s === 'stego' || s === 'mammoth') {
        px(ctx, 6, 12, 18, 11, col); px(ctx, 8, 22, 4, 6, col); px(ctx, 18, 22, 4, 6, col);
        px(ctx, 20, 10, 8, 10, col); px(ctx, 24, 13, 2, 2, eye);
        if (s === 'trike') { px(ctx, 26, 9, 4, 2, acc); px(ctx, 19, 8, 4, 5, acc); }
        else if (s === 'mammoth') { px(ctx, 25, 16, 4, 6, acc); px(ctx, 22, 19, 3, 7, col); }
      } else if (s === 'aqua') {
        px(ctx, 3, 14, 6, 6, col); px(ctx, 7, 12, 18, 9, col); px(ctx, 10, 18, 13, 3, acc); px(ctx, 22, 14, 2, 2, eye);
      } else if (s === 'crab') {
        px(ctx, 8, 13, 16, 10, col); px(ctx, 4, 9, 5, 6, acc); px(ctx, 23, 9, 5, 6, acc); px(ctx, 12, 15, 2, 2, eye); px(ctx, 18, 15, 2, 2, eye);
      } else if (s === 'bird') {
        px(ctx, 2, 8, 11, 7, col); px(ctx, 19, 8, 11, 7, col); px(ctx, 12, 10, 8, 12, col); px(ctx, 13, 5, 6, 6, col); px(ctx, 15, 6, 2, 2, eye);
      } else {
        px(ctx, 4, 16, 6, 3, col); px(ctx, 8, 14, 15, 8, col); px(ctx, 19, 9, 8, 8, col); px(ctx, 24, 11, 2, 2, eye); px(ctx, 9, 22, 3, 6, col); px(ctx, 19, 22, 3, 6, col);
      }
    }));
  };

  R.drawHeroAvatar = function(canvas, hero) {
    if (!canvas || !hero) return;
    const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height); g.addColorStop(0, hero.color); g.addColorStop(1, '#141a26');
    ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const ext = hero.spriteKey && R.assets[hero.spriteKey];
    if (ext && ext.complete && ext.naturalWidth >= 64) ctx.drawImage(ext, 0, 0, 16, 16, 4, 6, 48, 48);
    else ctx.drawImage(R.bakeHero(hero), 2, 0, 28, 26, 2, 2, 52, 52);
  };

  function drawShadow(ctx, x, y, rx, ry, a) {
    ctx.fillStyle = `rgba(0,0,0,${a || 0.25})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawStructure(ctx, st, t, campLevels) {
    const x = st.x, y = st.y;
    const tsHouse = R.assets.ts_house;
    const tsElem = R.assets.ts_element;
    const sc = 3; // Crisp uniform Pixel Art scale = 3
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (isImgReady(tsHouse) && HOUSE_RECTS[st.type]) {
      const hr = HOUSE_RECTS[st.type];
      const dw = hr.sw * sc, dh = hr.sh * sc;
      drawShadow(ctx, x, y + 18, dw * 0.44, 14, 0.25);
      ctx.drawImage(tsHouse, hr.sx, hr.sy, hr.sw, hr.sh, Math.round(x - dw / 2), Math.round(y - dh + 26), dw, dh);
      if (st.type === 'forge') {
        ctx.fillStyle = `rgba(255,130,30,${0.45 + 0.25 * Math.sin(t * 7)})`;
        ctx.beginPath(); ctx.arc(x, y - 4, 16, 0, Math.PI * 2); ctx.fill();
      } else if (st.type === 'incubator') {
        ctx.fillStyle = `rgba(74,240,255,${0.4 + 0.2 * Math.sin(t * 5)})`;
        ctx.beginPath(); ctx.ellipse(x, y - 2, 12, 14, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (st.type === 'campfire') {
      drawShadow(ctx, x, y + 8, 22, 9, 0.25);
      if (isImgReady(tsElem)) ctx.drawImage(tsElem, 64, 16, 16, 16, x - 24, y - 28, 48, 48);
      else px(ctx, x - 14, y - 4, 28, 12, '#6e4728');
      ctx.fillStyle = `rgba(255,130,28,${0.78 + 0.22 * Math.sin(t * 10)})`;
      ctx.beginPath(); ctx.moveTo(x - 10, y - 2); ctx.lineTo(x, y - 28 - Math.sin(t * 12) * 4); ctx.lineTo(x + 10, y - 2); ctx.closePath(); ctx.fill();
    } else if (st.type === 'stone_gate') {
      drawShadow(ctx, x, y + 20, 74, 18, 0.25); px(ctx, x - 64, y - 62, 28, 82, '#7d8896'); px(ctx, x + 36, y - 62, 28, 82, '#7d8896'); px(ctx, x - 72, y - 78, 144, 22, '#626d7d');
    } else if (st.type === 'tent') {
      drawShadow(ctx, x, y + 18, 44, 14, 0.25); ctx.fillStyle = '#e0cfa6';
      ctx.beginPath(); ctx.moveTo(x, y - 48); ctx.lineTo(x - 42, y + 16); ctx.lineTo(x + 42, y + 16); ctx.closePath(); ctx.fill();
    } else if (st.type === 'forge') {
      drawShadow(ctx, x, y + 14, 34, 12, 0.25); px(ctx, x - 28, y - 24, 56, 36, '#555e6e');
    } else if (st.type === 'workbench') {
      drawShadow(ctx, x, y + 14, 34, 11, 0.25); px(ctx, x - 28, y - 20, 56, 28, '#8f5e34');
    } else if (st.type === 'vault') {
      drawShadow(ctx, x, y + 14, 32, 11, 0.25); px(ctx, x - 24, y - 24, 48, 34, '#475c7a');
    } else if (st.type === 'incubator') {
      drawShadow(ctx, x, y + 14, 28, 10, 0.25); px(ctx, x - 22, y - 24, 44, 34, '#364d66');
    } else if (st.type === 'hero_pedestal') {
      drawShadow(ctx, x, y + 12, 26, 10, 0.25); ctx.fillStyle = '#8b99ab'; ctx.beginPath(); ctx.ellipse(x, y, 24, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#ffd866'; ctx.beginPath(); ctx.arc(x, y - 16 + Math.sin(t * 4) * 3, 9, 0, Math.PI * 2); ctx.fill();
    } else if (st.type === 'teleporter') {
      drawShadow(ctx, x, y + 12, 28, 11, 0.25); ctx.fillStyle = '#2d4766'; ctx.beginPath(); ctx.ellipse(x, y, 26, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2ae8ff'; ctx.lineWidth = 2.5; ctx.stroke();
    } else if (st.type === 'enhancer') {
      drawShadow(ctx, x, y + 14, 34, 12, 0.25); px(ctx, x - 26, y - 18, 52, 28, '#3b335c'); px(ctx, x - 22, y - 22, 44, 8, '#f5b942');
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.strokeRect(x - 26, y - 18, 52, 28);
      const bob = Math.sin(t * 5) * 3; ctx.fillStyle = '#2ae8ff'; ctx.beginPath(); ctx.moveTo(x, y - 44 + bob); ctx.lineTo(x - 10, y - 30 + bob); ctx.lineTo(x, y - 18 + bob); ctx.lineTo(x + 10, y - 30 + bob); ctx.closePath(); ctx.fill();
    }
    if (st.label) {
      const lvTxt = st.campId && campLevels && campLevels[st.campId] ? ` [Lv.${campLevels[st.campId]}]` : '';
      ctx.font = 'bold 11px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.fillText(st.label + lvTxt, x + 1, y + 36);
      ctx.fillStyle = st.interact ? '#ffe680' : '#f2f2f2'; ctx.fillText(st.label + lvTxt, x, y + 35);
    }
    ctx.restore();
  }

  function drawNameplate(ctx, x, y, lv, name, hp, maxHp, opts) {
    opts = opts || {};
    const barW = opts.wide ? 70 : 52, ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    const gObj = opts.gender && window.KNG.GENDERS && window.KNG.GENDERS[opts.gender];
    ctx.save(); ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center';
    const baseLabel = `${opts.prefix ? opts.prefix + ' ' : ''}[Lv.${lv}] `;
    const tailLabel = `${name}${opts.mateBoost ? ' 💗' : ''}`;
    if (gObj) {
      const w1 = ctx.measureText(baseLabel).width;
      const wg = ctx.measureText(gObj.symbol + ' ').width;
      const w2 = ctx.measureText(tailLabel).width;
      const startX = x - (w1 + wg + w2) / 2;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#000'; ctx.fillText(baseLabel, startX + 1, y - 11);
      ctx.fillStyle = opts.nameColor || '#fff'; ctx.fillText(baseLabel, startX, y - 12);
      ctx.fillStyle = '#000'; ctx.fillText(gObj.symbol, startX + w1 + 1, y - 11);
      ctx.fillStyle = gObj.color; ctx.fillText(gObj.symbol, startX + w1, y - 12);
      ctx.fillStyle = '#000'; ctx.fillText(tailLabel, startX + w1 + wg + 1, y - 11);
      ctx.fillStyle = opts.nameColor || '#fff'; ctx.fillText(tailLabel, startX + w1 + wg, y - 12);
      ctx.textAlign = 'center';
    } else {
      const label = baseLabel + tailLabel;
      ctx.fillStyle = '#000'; ctx.fillText(label, x + 1, y - 11);
      ctx.fillStyle = opts.nameColor || '#fff'; ctx.fillText(label, x, y - 12);
    }
    ctx.fillStyle = '#0d1017'; ctx.fillRect(x - barW / 2 - 1, y - 8, barW + 2, 6);
    ctx.fillStyle = opts.barColor || (ratio > 0.5 ? '#3dd167' : ratio > 0.25 ? '#f5b942' : '#eb4034');
    ctx.fillRect(x - barW / 2, y - 7, barW * ratio, 4);
    if (opts.torpor > 0) {
      ctx.fillStyle = '#0d1017'; ctx.fillRect(x - barW / 2, y - 1, barW, 3);
      ctx.fillStyle = '#b96eff'; ctx.fillRect(x - barW / 2, y - 1, barW * Math.min(1, opts.torpor / (opts.maxTorpor || 100)), 3);
    }
    if (opts.emp > 0) {
      ctx.fillStyle = '#0d1017'; ctx.fillRect(x - barW / 2, y - 1, barW, 3);
      ctx.fillStyle = '#2ae8ff'; ctx.fillRect(x - barW / 2, y - 1, barW * Math.min(1, opts.emp / 100), 3);
    }
    if (opts.statusText) { ctx.fillStyle = '#ffe875'; ctx.fillText(opts.statusText, x, y - 23); }
    ctx.restore();
  }

  // ========= 360-DEGREE OUTLINED HANDHELD WEAPON SPRITE =========
  function drawHeldWeapon(ctx, p, w, handX, handY) {
    if (!w) return;
    const ang = p.aimAngle || 0;
    const flipY = Math.abs(ang) > Math.PI / 2;
    const swingT = p.swingT || 0;
    const recoil = p.recoil || 0;
    const id = w.id || 'fists';
    const col = w.color || '#ffe899';

    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(ang);
    if (flipY) ctx.scale(1, -1);

    // Melee swing arc sweep
    if (w.mode === 'melee' && swingT > 0) {
      const sweep = (0.5 - swingT) * 2.1;
      ctx.save();
      ctx.globalAlpha = Math.min(0.8, swingT * 0.85);
      ctx.strokeStyle = col;
      ctx.lineWidth = id === 'plasma_sword' ? 6 : 4;
      ctx.beginPath();
      ctx.arc(4, 0, Math.min(54, Math.max(26, (w.range || 60) * 0.65)), -0.95, 0.95);
      ctx.stroke();
      ctx.restore();
      ctx.rotate(sweep);
    }

    // Ranged recoil kickback
    const kick = w.mode !== 'melee' ? -recoil * 7 : 0;
    ctx.translate(kick, 0);
    ctx.strokeStyle = '#0b0d12';
    ctx.lineWidth = 1.5;

    const outlinedRect = (x, y, rw, rh, c) => {
      ctx.fillStyle = c; ctx.fillRect(x, y, rw, rh);
      ctx.strokeRect(x, y, rw, rh);
    };

    if (id === 'fists') {
      if (swingT > 0.05) outlinedRect(6 + swingT * 8, -4, 9, 8, '#f5d0a9');
      else outlinedRect(4, -3, 7, 6, '#f5d0a9');
    } else if (id === 'stone_axe' || id === 'iron_axe') {
      outlinedRect(0, -2, 22, 4, '#7d5230');
      outlinedRect(15, -9, 8, 9, col);
      px(ctx, 16, -8, 2, 7, '#ffffff');
    } else if (id === 'stone_pick' || id === 'iron_pick') {
      outlinedRect(0, -2, 22, 4, '#7d5230');
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(15, -10); ctx.lineTo(24, -4); ctx.lineTo(22, 0); ctx.lineTo(15, -6);
      ctx.lineTo(15, 6); ctx.lineTo(22, 0); ctx.lineTo(24, 4); ctx.lineTo(15, 10); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (id === 'bone_spear') {
      outlinedRect(-4, -1.5, 30, 3, '#8f6236');
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(26, -4.5); ctx.lineTo(35, 0); ctx.lineTo(26, 4.5); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (id === 'spiked_club') {
      outlinedRect(0, -2.5, 10, 5, '#6e4728');
      outlinedRect(9, -4.5, 15, 9, col);
      px(ctx, 13, -7, 3, 3, '#f0e8d0'); px(ctx, 19, -7, 3, 3, '#f0e8d0');
      px(ctx, 16, 4, 3, 3, '#f0e8d0');
    } else if (id === 'iron_sword' || id === 'plasma_sword') {
      outlinedRect(-2, -2, 8, 4, '#6e4728');
      outlinedRect(5, -6, 3, 12, '#f5b942');
      if (id === 'plasma_sword') {
        ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#00f2ff'; ctx.fillRect(7, -5, 25, 10); ctx.restore();
      }
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(8, -2.5); ctx.lineTo(28, -2.5); ctx.lineTo(33, 0); ctx.lineTo(28, 2.5); ctx.lineTo(8, 2.5); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (id === 'bow') {
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(4, 0, 12, -1.15, 1.15); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(4, 0, 12, -1.15, 1.15); ctx.stroke();
      ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(9, -11); ctx.lineTo(9, 11); ctx.stroke();
      outlinedRect(2, -1, 17, 2, '#f0e8d0');
    } else if (id === 'repeat_xbow' || id === 'fire_xbow' || id === 'ice_xbow' || id === 'volt_xbow') {
      outlinedRect(-2, -2, 20, 4, '#6e4728');
      outlinedRect(10, -10, 4, 20, '#8f6236');
      ctx.strokeStyle = col; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(4, 0); ctx.lineTo(12, 10); ctx.stroke();
      outlinedRect(12, -1.5, 11, 3, col);
    } else if (id === 'blowpipe') {
      outlinedRect(0, -1.5, 24, 3, '#5ab86e');
      outlinedRect(18, -2, 4, 4, col);
    } else if (id === 'harpoon_gun') {
      outlinedRect(-2, -2, 20, 5, '#475c7a');
      outlinedRect(14, -1.5, 14, 3, col);
      ctx.fillStyle = '#d9ebff';
      ctx.beginPath(); ctx.moveTo(26, -4); ctx.lineTo(32, 0); ctx.lineTo(26, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      // Firearms / Tranq / EMP / Plasma / Ion / Acid
      const isLong = ['rifle','sniper','tranq_rifle','plasma_rifle','ion_cannon','grenade_launcher','shotgun'].includes(id);
      const bodyCol = id.includes('plasma') || id === 'ion_cannon' ? '#2c4866'
        : id === 'emp_gun' ? '#243c54'
        : id === 'acid_gun' ? '#3d4f38'
        : id.includes('tranq') ? '#385745' : '#3a4252';
      outlinedRect(-2, -2, 7, 7, '#5a3d28'); // grip
      outlinedRect(1, -3.5, isLong ? 22 : 14, isLong ? 6 : 5, bodyCol);
      outlinedRect(isLong ? 12 : 8, -2.5, isLong ? 12 : 7, 3.5, col);
      if (id === 'sniper') outlinedRect(7, -6.5, 9, 3, '#222b38');
      if (id === 'ion_cannon' || id === 'grenade_launcher') outlinedRect(18, -5, 8, 9, col);
    }

    // Muzzle flash on ranged fire
    if (w.mode !== 'melee' && recoil > 0.45) {
      const mx = (['rifle','sniper','tranq_rifle','plasma_rifle','ion_cannon','grenade_launcher','shotgun'].includes(id) ? 26 : 19);
      ctx.save();
      ctx.globalAlpha = recoil;
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.arc(mx, -0.5, 6 * recoil, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(mx, -8 * recoil); ctx.lineTo(mx + 12 * recoil, -0.5); ctx.lineTo(mx, 7 * recoil);
      ctx.lineTo(mx - 3 * recoil, -0.5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // ========= MOBA-STYLE HOLD-Q SKILL TARGETING OVERLAY =========
  function drawQAimingOverlay(ctx, state, hero, t, isBracketsPass) {
    const qa = state.qAiming;
    if (!qa || !qa.active || !hero) return;
    const p = state.player;
    const range = 280;
    const st = hero.skillType;
    const hCol = hero.color || '#2ae8ff';
    const isDrop = st === 'deploy_turret' || st === 'beast_aura' || st === 'jet_shield';
    const dropR = st === 'deploy_turret' ? 62 : st === 'beast_aura' ? 135 : 145;
    const tx = st === 'deploy_turret' ? qa.x : p.x;
    const ty = st === 'deploy_turret' ? qa.y : p.y;

    const inArea = (e) => {
      if (st === 'arrow_fan') {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d > range + 22 * (e.scale || 1)) return false;
        let da = Math.atan2(e.y - p.y, e.x - p.x) - qa.angle;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        return Math.abs(da) <= 0.52;
      }
      return Math.hypot(e.x - tx, e.y - ty) <= dropR + 20 * (e.scale || 1);
    };

    if (!isBracketsPass) {
      ctx.save();
      // Dashed range circle around player
      ctx.strokeStyle = hCol;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(p.x, p.y, range, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      if (st === 'arrow_fan') {
        // Directional translucent fan wedge + central arrow
        ctx.fillStyle = hCol; ctx.globalAlpha = 0.18;
        ctx.beginPath(); ctx.moveTo(p.x, p.y);
        ctx.arc(p.x, p.y, range, qa.angle - 0.50, qa.angle + 0.50); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.9; ctx.strokeStyle = hCol; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(p.x, p.y);
        ctx.arc(p.x, p.y, range, qa.angle - 0.50, qa.angle + 0.50); ctx.closePath(); ctx.stroke();
        const ax = p.x + Math.cos(qa.angle) * (range - 10), ay = p.y + Math.sin(qa.angle) * (range - 10);
        ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(ax, ay); ctx.stroke();
        ctx.fillStyle = '#fff5c2';
        ctx.beginPath();
        ctx.moveTo(ax + Math.cos(qa.angle) * 14, ay + Math.sin(qa.angle) * 14);
        ctx.lineTo(ax + Math.cos(qa.angle + 2.4) * 14, ay + Math.sin(qa.angle + 2.4) * 14);
        ctx.lineTo(ax + Math.cos(qa.angle - 2.4) * 14, ay + Math.sin(qa.angle - 2.4) * 14);
        ctx.closePath(); ctx.fill();
      } else if (isDrop) {
        if (st === 'deploy_turret') {
          ctx.strokeStyle = hCol; ctx.globalAlpha = 0.65; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
        }
        const pulse = 1 + Math.sin(t * 8) * 0.04;
        ctx.fillStyle = hCol; ctx.globalAlpha = 0.16;
        ctx.beginPath(); ctx.arc(tx, ty, dropR * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.95; ctx.strokeStyle = '#fff5c2'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(tx, ty, dropR * pulse, 0, Math.PI * 2); ctx.stroke();
        // Pixel crosshair at drop point
        ctx.strokeStyle = hCol; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx - 14, ty); ctx.lineTo(tx + 14, ty);
        ctx.moveTo(tx, ty - 14); ctx.lineTo(tx, ty + 14);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Lock-on corner brackets around enemies inside targeting area
      const pulse = Math.sin(t * 10) * 2.5;
      ctx.save();
      ctx.strokeStyle = '#ffe14a';
      ctx.lineWidth = 2.5;
      (state.entities || []).forEach(e => {
        if (e.dead || !inArea(e)) return;
        const sc = e.scale || 1;
        const half = Math.round(24 * sc + pulse);
        const cx = e.x, cy = e.y - 14 * sc;
        const bl = 9;
        ctx.beginPath();
        // top-left
        ctx.moveTo(cx - half, cy - half + bl); ctx.lineTo(cx - half, cy - half); ctx.lineTo(cx - half + bl, cy - half);
        // top-right
        ctx.moveTo(cx + half - bl, cy - half); ctx.lineTo(cx + half, cy - half); ctx.lineTo(cx + half, cy - half + bl);
        // bottom-left
        ctx.moveTo(cx - half, cy + half - bl); ctx.lineTo(cx - half, cy + half); ctx.lineTo(cx - half + bl, cy + half);
        // bottom-right
        ctx.moveTo(cx + half - bl, cy + half); ctx.lineTo(cx + half, cy + half); ctx.lineTo(cx + half, cy + half - bl);
        ctx.stroke();
      });
      ctx.restore();
    }
  }

  R.render = function(ctx, state, vw, vh) {
    const zone = window.KNG.ZONES[state.zoneId]; if (!zone) return;
    if (!state.terrain || R.terrainCache[zone.id] !== state.terrain) state.terrain = R.buildZoneTerrain(zone);
    const terrain = state.terrain;
    const t = state.time, q = state.settings.quality || 'high';
    // Exact Camera Clamping (center map when viewport exceeds small zone like Caves)
    const camLeft = zone.width <= vw ? (zone.width - vw) / 2 : Math.max(0, Math.min(state.camX - vw / 2, zone.width - vw));
    const camTop = zone.height <= vh ? (zone.height - vh) / 2 : Math.max(0, Math.min(state.camY - vh / 2, zone.height - vh));
    const camX = camLeft + vw / 2;
    const camY = camTop + vh / 2;
    state.camX = camX;
    state.camY = camY;

    ctx.imageSmoothingEnabled = false;
    // Full-canvas biome backdrop (ZERO black void outdoors!)
    if (zone.isSky) {
      const skyG = ctx.createLinearGradient(0, 0, 0, vh);
      skyG.addColorStop(0, '#2b6fd6'); skyG.addColorStop(1, '#5da9f5');
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, vw, vh);
      // 2-Layer Parallax Cloud Sea in Sky Islands
      const layer = (spd, alpha, sc, yo, col) => {
        ctx.fillStyle = col; ctx.globalAlpha = alpha;
        const st = 280 * sc, ox = ((-camX * spd - t * 18 * spd) % st + st) % st, oy = ((-camY * spd) % st + st) % st;
        for (let y = -st + oy; y < vh + st; y += st) for (let x = -st + ox; x < vw + st; x += st) {
          ctx.beginPath(); ctx.ellipse(x + yo, y + 60, 110 * sc, 42 * sc, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      };
      layer(0.18, 0.28, 1.35, 40, '#d9ecff'); layer(0.38, 0.38, 0.9, 110, '#ffffff');
    } else if (zone.isOcean) {
      ctx.fillStyle = zone.waterColor || '#0d4b73';
      ctx.fillRect(0, 0, vw, vh);
      ctx.strokeStyle = 'rgba(188,245,255,0.22)'; ctx.lineWidth = 2;
      const wStep = 48, ox = ((-camX * 0.6 + t * 20) % 120 + 120) % 120, oy = ((-camY * 0.6) % wStep + wStep) % wStep;
      for (let y = -wStep + oy; y < vh + wStep; y += wStep) {
        for (let x = -120 + ox; x < vw + 120; x += 120) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 28, y - 5, x + 56, y); ctx.stroke();
        }
      }
    } else if (zone.isCave) {
      // Seamless tiled cavern stone wall backdrop around small cave maps
      ctx.fillStyle = zone.ditherB || zone.bgAlt || '#1f1c18';
      ctx.fillRect(0, 0, vw, vh);
      const bs = 48, ox = ((-camX) % bs + bs) % bs, oy = ((-camY) % bs + bs) % bs;
      for (let y = -bs + oy; y < vh + bs; y += bs) {
        for (let x = -bs + ox; x < vw + bs; x += bs) {
          ctx.fillStyle = zone.bgAlt || '#29251f';
          ctx.fillRect(x + 2, y + 2, bs - 4, bs - 4);
          ctx.strokeStyle = 'rgba(0,0,0,0.38)'; ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, bs - 2, bs - 2);
          ctx.fillStyle = 'rgba(255,255,255,0.04)';
          ctx.fillRect(x + 4, y + 4, bs - 10, 4);
        }
      }
    } else {
      ctx.fillStyle = zone.ditherB || zone.bgAlt || '#2f5e2a';
      ctx.fillRect(0, 0, vw, vh);
    }

    const zoom = state.camZoom || 1.0;
    const effVw = vw / zoom, effVh = vh / zoom;
    ctx.save();
    ctx.translate(Math.round(vw / 2), Math.round(vh / 2));
    if (zoom !== 1.0) ctx.scale(zoom, zoom);
    ctx.translate(Math.round(-camX), Math.round(-camY));

    // 400px Seamless Overdraw Padding extending outside all 4 bounds of the map
    const PAD = 400;
    if (!zone.isSky) {
      if (zone.isOcean) {
        ctx.fillStyle = zone.waterColor || '#0d4b73';
        ctx.fillRect(-PAD, -PAD, zone.width + PAD * 2, zone.height + PAD * 2);
      } else if (!zone.isCave) {
        ctx.fillStyle = zone.bgAlt || '#3a7033';
        ctx.fillRect(-PAD, -PAD, zone.width + PAD * 2, zone.height + PAD * 2);
      }
    }

    // Draw ONLY visible slice of organic pre-baked fractal-noise terrain canvas!
    const sx = Math.max(0, Math.floor((camX - effVw / 2) / zone.width * terrain.canvas.width));
    const sy = Math.max(0, Math.floor((camY - effVh / 2) / zone.height * terrain.canvas.height));
    const ex = Math.min(terrain.canvas.width, Math.ceil((camX + effVw / 2) / zone.width * terrain.canvas.width));
    const ey = Math.min(terrain.canvas.height, Math.ceil((camY + effVh / 2) / zone.height * terrain.canvas.height));
    if (ex > sx && ey > sy) {
      const dx = sx / terrain.canvas.width * zone.width, dy = sy / terrain.canvas.height * zone.height;
      const dw = (ex - sx) / terrain.canvas.width * zone.width, dh = (ey - sy) / terrain.canvas.height * zone.height;
      ctx.drawImage(terrain.canvas, sx, sy, ex - sx, ey - sy, dx, dy, dw, dh);
    }

    // Animated Lily Pads from real TilesetWater.png (or clean fallback) + Water Sunlight Glints
    if (q !== 'low' && terrain.lilyPads) {
      const tsWater = R.assets.ts_water;
      for (const lp of terrain.lilyPads) {
        if (Math.abs(lp.x - camX) > vw * 0.65 || Math.abs(lp.y - camY) > vh * 0.65) continue;
        const bob = Math.sin(t * 2 + lp.x * 0.03) * 2;
        if (isImgReady(tsWater)) {
          ctx.drawImage(tsWater, 11 * 16, 3 * 16, 16, 16, lp.x - 16 + bob, lp.y - 16, 32, 32);
        } else {
          ctx.fillStyle = '#2d8f4e';
          ctx.beginPath(); ctx.arc(lp.x + bob, lp.y, lp.r, 0.25, Math.PI * 2 - 0.25); ctx.lineTo(lp.x + bob, lp.y); ctx.fill();
        }
      }
    }
    if (q !== 'low' && terrain.waterGlints) {
      ctx.fillStyle = zone.isLava ? 'rgba(255,235,120,0.6)' : 'rgba(230,252,255,0.68)';
      for (const wg of terrain.waterGlints) {
        if (Math.abs(wg.x - camX) > vw * 0.62 || Math.abs(wg.y - camY) > vh * 0.62) continue;
        const a = Math.sin(t * 3.2 + wg.ph);
        if (a > 0.35) ctx.fillRect(wg.x, wg.y, Math.round(6 * a), 2);
      }
    }

    // Wildflower clusters swaying in gentle breeze (viewport-culled)
    if (zone.flowers && q !== 'low') {
      zone.flowers.forEach(f => {
        if (Math.abs(f.x - camX) > vw * 0.65 || Math.abs(f.y - camY) > vh * 0.65) return;
        const sw = Math.sin(t * 2.4 + f.x * 0.05) * 1.6;
        ctx.fillStyle = f.c; ctx.fillRect(f.x + sw, f.y, 4, 4); ctx.fillRect(f.x + 6 + sw * 0.8, f.y + 3, 4, 4);
      });
    }

    // Portals
    (zone.portals || []).forEach(pt => {
      if (Math.abs(pt.x - camX) > vw * 0.65 || Math.abs(pt.y - camY) > vh * 0.65) return;
      const col = pt.sky ? '#7ef0ff' : pt.cave ? '#d18cff' : '#ffd24d';
      ctx.fillStyle = col; ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 4);
      ctx.beginPath(); ctx.ellipse(pt.x, pt.y, 40, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
      ctx.font = 'bold 11px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.fillText(pt.label, pt.x + 1, pt.y + 36);
      ctx.fillStyle = '#fff'; ctx.fillText(pt.label, pt.x, pt.y + 35);
    });

    // Seal Gates
    window.KNG.SEAL_GATES.filter(g => g.zoneId === state.zoneId).forEach(gate => {
      drawShadow(ctx, gate.x, gate.y + 18, 56, 16); px(ctx, gate.x - 48, gate.y - 52, 96, 66, '#2b3242');
      ctx.strokeStyle = gate.color; ctx.lineWidth = 3; ctx.strokeRect(gate.x - 48, gate.y - 52, 96, 66);
      ctx.fillStyle = gate.color; ctx.globalAlpha = 0.4 + 0.25 * Math.sin(t * 3.5); ctx.fillRect(gate.x - 28, gate.y - 36, 56, 44); ctx.globalAlpha = 1;
      ctx.font = 'bold 11px Consolas, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe994'; ctx.fillText('[E] ' + gate.name, gate.x, gate.y + 30);
    });

    const drawList = [];
    (zone.structures || []).forEach(st => drawList.push({ y: st.y, fn: () => drawStructure(ctx, st, t, state.campLevels) }));

    (state.props || []).forEach(p => {
      if (p.hp <= 0 || Math.abs(p.x - camX) > vw * 0.68 || Math.abs(p.y - camY) > vh * 0.68) return;
      drawList.push({
        y: p.y,
        fn: () => {
          const tsNat = R.assets.ts_nature;
          const nr = NATURE_RECTS[p.kind];
          if (isImgReady(tsNat) && nr) {
            const sc = nr.sw >= 48 ? 2.4 : 3.0;
            const dw = Math.round(nr.sw * sc), dh = Math.round(nr.sh * sc);
            if (p.kind !== 'tall_grass') drawShadow(ctx, p.x, p.y + 12, Math.min(44, dw * 0.36), Math.max(7, dh * 0.09), 0.25);
            const swayable = ['pine','autumn','sakura','willow','bamboo','palm','tall_grass','oak','big_green'].includes(p.kind);
            if (swayable && q !== 'low') {
              const sway = Math.sin(t * 2.1 + p.x * 0.05) * (p.kind === 'tall_grass' ? 0.14 : 0.04);
              ctx.save();
              ctx.translate(p.x, p.y + 14);
              ctx.transform(1, 0, sway, 1, 0, 0);
              ctx.drawImage(tsNat, nr.sx, nr.sy, nr.sw, nr.sh, -dw / 2, -dh + 4, dw, dh);
              ctx.restore();
            } else {
              ctx.drawImage(tsNat, nr.sx, nr.sy, nr.sw, nr.sh, Math.round(p.x - dw / 2), Math.round(p.y - dh + 18), dw, dh);
            }
          } else {
            const isSmall = ['rock','alloy','sulfur','moss_log','glow_shroom','vine_rock','tall_grass'].includes(p.kind);
            const sz = isSmall ? (p.kind === 'tall_grass' ? 40 : 48) : 72;
            if (p.kind !== 'tall_grass') drawShadow(ctx, p.x, p.y + 14, isSmall ? 17 : 20, 7, 0.25);
            ctx.drawImage(R.bakeTree(p.kind), p.x - sz / 2, p.y - sz + 24, sz, sz);
          }
          if (p.kind === 'glow_shroom' && q !== 'low') {
            const gl = 0.18 + 0.08 * Math.sin(t * 3 + p.x * 0.1);
            ctx.fillStyle = `rgba(78,230,255,${gl})`; ctx.beginPath(); ctx.arc(p.x, p.y - 2, 22, 0, Math.PI * 2); ctx.fill();
          }
          if (p.hp < p.maxHp && !p.border) { ctx.fillStyle = '#000'; ctx.fillRect(p.x - 18, p.y - 54, 36, 5); ctx.fillStyle = '#5be068'; ctx.fillRect(p.x - 17, p.y - 53, 34 * (p.hp / p.maxHp), 3); }
        }
      });
    });

    (state.builds[state.zoneId] || []).forEach(b => {
      drawList.push({
        y: b.y,
        fn: () => {
          if (b.type === 'campfire') {
            drawShadow(ctx, b.x, b.y + 8, 22, 9); px(ctx, b.x - 14, b.y - 4, 28, 12, '#6e4728');
            ctx.fillStyle = `rgba(255,120,25,${0.75 + 0.25 * Math.sin(t * 10)})`; ctx.beginPath(); ctx.moveTo(b.x - 10, b.y); ctx.lineTo(b.x, b.y - 24 - Math.sin(t * 12) * 4); ctx.lineTo(b.x + 10, b.y); ctx.closePath(); ctx.fill();
          } else if (b.type === 'dino_gate') {
            drawShadow(ctx, b.x, b.y + 14, 46, 13); px(ctx, b.x - 42, b.y - 44, 16, 58, '#6e4728'); px(ctx, b.x + 26, b.y - 44, 16, 58, '#6e4728'); px(ctx, b.x - 46, b.y - 52, 92, 14, '#59391f');
            ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.strokeRect(b.x - 42, b.y - 44, 16, 58); ctx.strokeRect(b.x + 26, b.y - 44, 16, 58); ctx.strokeRect(b.x - 46, b.y - 52, 92, 14);
          }
        }
      });
    });

    if (state.supplyDrop && state.supplyDrop.zoneId === state.zoneId && !state.supplyDrop.opened) {
      const sd = state.supplyDrop;
      drawList.push({
        y: sd.y,
        fn: () => {
          const grad = ctx.createLinearGradient(sd.x, sd.y - 360, sd.x, sd.y);
          grad.addColorStop(0, 'rgba(255,220,80,0)'); grad.addColorStop(1, sd.color || '#2ae8ff');
          ctx.fillStyle = grad; ctx.fillRect(sd.x - 16, sd.y - 360, 32, 360);
          px(ctx, sd.x - 18, sd.y - 26, 36, 28, '#2b4c6e'); ctx.strokeStyle = sd.color || '#2ae8ff'; ctx.lineWidth = 2.5; ctx.strokeRect(sd.x - 18, sd.y - 26, 36, 28);
          ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe875'; ctx.fillText('[E] Hòm Tiếp Tế ' + sd.rarityName, sd.x, sd.y - 34);
        }
      });
    }

    (state.chests || []).forEach(ch => {
      if (ch.zoneId !== state.zoneId || Math.abs(ch.x - camX) > vw * 0.65 || Math.abs(ch.y - camY) > vh * 0.65) return;
      drawList.push({
        y: ch.y,
        fn: () => {
          drawShadow(ctx, ch.x, ch.y + 12, 18, 7, 0.25);
          const tsEl = R.assets.ts_element;
          if (isImgReady(tsEl)) {
            const sx = ch.opened ? 112 : (ch.tier === 'silver' ? 48 : ch.tier === 'gold' ? 96 : 96);
            const sy = (!ch.opened && ch.tier === 'silver') ? 16 : 0;
            ctx.drawImage(tsEl, sx, sy, 16, 16, ch.x - 24, ch.y - 32, 48, 48);
          } else {
            ctx.drawImage(R.bakeChest(ch.tier, ch.opened), ch.x - 24, ch.y - 32, 48, 48);
          }
        }
      });
    });
    (state.eggs || []).forEach(eg => {
      if (eg.zoneId !== state.zoneId) return;
      drawList.push({ y: eg.y, fn: () => { drawShadow(ctx, eg.x, eg.y + 8, 12, 5); ctx.fillStyle = eg.color || '#ffe9b8'; ctx.beginPath(); ctx.ellipse(eg.x, eg.y - 4, 9, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.stroke(); } });
    });

    (state.entities || []).forEach(e => {
      if (e.dead || e === state.grabbedEntity || Math.abs(e.x - camX) > vw * 0.65 || Math.abs(e.y - camY) > vh * 0.65) return;
      drawList.push({
        y: e.y,
        fn: () => {
          const bob = e.habitat === 'air' ? Math.sin(t * 5 + e.x * 0.02) * 8 - 18 : 0;
          const sc = e.scale || 1, sz = Math.round(54 * sc);
          drawShadow(ctx, e.x, e.y + 14 * sc, 20 * sc, 8 * sc, e.habitat === 'air' ? 0.2 : 0.35);
          if (e.element && window.KNG.ELEMENTS[e.element] && q !== 'low') {
            ctx.fillStyle = window.KNG.ELEMENTS[e.element].glow; ctx.beginPath(); ctx.arc(e.x, e.y - 8 + bob, sz * 0.52, 0, Math.PI * 2); ctx.fill();
          }
          ctx.save(); ctx.translate(e.x, e.y - sz * 0.42 + bob); if (e.faceX < 0) ctx.scale(-1, 1);
          ctx.drawImage(R.bakeCreature(e.spec), -sz / 2, -sz / 2, sz, sz); ctx.restore();
          const stText = e.trapped > 0 ? '⛩ BỊ BẪY' : e.sleeping ? '💤 NGỦ (E)' : e.hackable ? '⚡ EMP (E)' : e.fleeTimer > 0 ? '🏃 Chạy!' : e.isBaby ? '🍼 [Non]' : (e.element ? window.KNG.ELEMENTS[e.element].icon : '');
          drawNameplate(ctx, e.x, e.y - sz * 0.8 + bob, e.lv, e.name, e.hp, e.maxHp, { wide: e.isBoss, gender: e.gender, mateBoost: e.mateBoost, nameColor: e.isBoss ? '#ff8a5b' : e.mecha ? '#78f4ff' : '#fff', torpor: e.torpor, maxTorpor: e.maxTorpor || 100, emp: e.emp, statusText: stText });
        }
      });
    });

    // All Tamed Companion Pets in current zone (respects Stay/Wander zoneId persistence!)
    (state.pets || []).forEach(pet => {
      if (pet.zoneId !== state.zoneId) return;
      if (state.mounted && state.activePet && state.activePet.uid === pet.uid) return;
      if (Math.abs(pet.x - camX) > vw * 0.65 || Math.abs(pet.y - camY) > vh * 0.65) return;
      drawList.push({
        y: pet.y,
        fn: () => {
          const sp = window.KNG.CREATURE_MAP[pet.creatureId]; if (!sp) return;
          drawShadow(ctx, pet.x, pet.y + 12, 16, 7);
          ctx.drawImage(R.bakeCreature(sp), pet.x - 24, pet.y - 38, 48, 48);
          const icons = window.KNG.Taming ? window.KNG.Taming.getBehaviorIcons(pet) : '';
          drawNameplate(ctx, pet.x, pet.y - 38, pet.lv, (pet.imprinted ? '★ ' : '') + pet.name, pet.hp, pet.maxHp, { prefix: icons, gender: pet.gender, mateBoost: pet.mateBoost, nameColor: '#7cffb2', barColor: '#42e88a' });
        }
      });
    });

    Object.values(state.peers || {}).forEach(peer => {
      if (peer.zoneId !== state.zoneId) return;
      drawList.push({ y: peer.y, fn: () => { const h = window.KNG.HEROES.find(x => x.id === peer.heroId) || window.KNG.HEROES[0]; drawShadow(ctx, peer.x, peer.y + 12, 15, 7); ctx.drawImage(R.bakeHero(h), peer.x - 24, peer.y - 40, 48, 48); drawNameplate(ctx, peer.x, peer.y - 40, peer.lv || 1, peer.name || 'Đồng đội', peer.hp || 100, peer.maxHp || 100, { nameColor: '#75f4ff', barColor: '#2ae8ff' }); } });
    });

    // Player (with Swimming ripples + Deep-Sea Headlamp Glow + Flight elevation + 360° Handheld Weapon)
    const p = state.player, hero = window.KNG.HEROES.find(h => h.id === p.heroId) || window.KNG.HEROES[0];
    const activeWpn = (window.KNG.WEAPONS || []).find(w => w.id === p.weaponId) || (window.KNG.WEAPONS || [])[0];
    if (state.qAiming && state.qAiming.active) drawQAimingOverlay(ctx, state, hero, t, false);
    drawList.push({
      y: p.y,
      fn: () => {
        const flyOff = state.flying ? -38 - Math.sin(t * 5) * 5 : 0;
        const swimBob = state.swimming ? Math.sin(t * 7) * 3 : 0;
        const mountOff = state.mounted ? -14 : 0;
        if (state.swimming) {
          const rr = 22 + (t * 28) % 24;
          ctx.strokeStyle = 'rgba(200,248,255,0.65)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, rr, rr * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
        } else {
          drawShadow(ctx, p.x, p.y + 12, state.flying ? 20 : 15, state.flying ? 8 : 7, state.flying ? 0.2 : 0.36);
        }
        const armObj = window.KNG.ARMORS.find(a => a.id === p.armorId);
        if (state.swimming && armObj && armObj.diveLight) {
          const lg = ctx.createRadialGradient(p.x, p.y, 12, p.x, p.y, 175);
          lg.addColorStop(0, 'rgba(130,240,255,0.35)'); lg.addColorStop(1, 'rgba(130,240,255,0)');
          ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(p.x, p.y, 175, 0, Math.PI * 2); ctx.fill();
        }
        if (state.mounted && state.activePet) {
          const msp = window.KNG.CREATURE_MAP[state.activePet.creatureId];
          if (msp) { ctx.save(); ctx.translate(p.x, p.y - 6 + flyOff + swimBob); if (p.faceX < 0) ctx.scale(-1, 1); ctx.drawImage(R.bakeCreature(msp), -30, -28, 60, 60); ctx.restore(); }
        }
        const wAng = p.aimAngle || 0;
        const handX = p.x + Math.cos(wAng) * 10;
        const handY = p.y - 12 + flyOff + swimBob + mountOff + Math.sin(wAng) * 6;
        // Draw weapon behind hero when aiming upward (upper hemisphere)
        if (wAng < 0) drawHeldWeapon(ctx, p, activeWpn, handX, handY);
        ctx.save(); ctx.translate(p.x, p.y - 16 + flyOff + swimBob + mountOff);
        if (p.faceX < 0) ctx.scale(-1, 1);
        const ext = hero.spriteKey && R.assets[hero.spriteKey];
        if (ext && ext.complete && ext.naturalWidth >= 64) {
          const frameRow = (Math.abs(p.vx) > 5 || Math.abs(p.vy) > 5) ? (Math.floor(t * 8) % 4) : 0;
          ctx.drawImage(ext, 0, frameRow * 16, 16, 16, -24, -26, 48, 48);
        } else ctx.drawImage(R.bakeHero(hero), -24, -26, 48, 48);
        ctx.restore();
        // Draw weapon in front of hero when aiming downward (lower hemisphere)
        if (wAng >= 0) drawHeldWeapon(ctx, p, activeWpn, handX, handY);
        drawNameplate(ctx, p.x, p.y - 42 + flyOff + swimBob + mountOff, p.lv, (state.isGM ? '[GM] ' : '') + p.name, p.hp, p.maxHp, { nameColor: state.isGM ? '#ff8e8e' : '#ffe875', barColor: '#42e88a' });
      }
    });

    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach(item => item.fn());
    if (state.qAiming && state.qAiming.active) drawQAimingOverlay(ctx, state, hero, t, true);

    // Spyglass locked target ring in world space
    const spy = state.spyglass;
    let spyScreenTarget = null;
    if (spy && spy.active && spy.target && spy.target.ref) {
      const ref = spy.target.ref;
      const rx = ref.x, ry = ref.y - 10;
      const rad = 30 + Math.sin(t * 7) * 3;
      ctx.save();
      ctx.strokeStyle = '#2ae8ff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(rx, ry, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 2;
      const h = rad + 6;
      ctx.beginPath();
      ctx.moveTo(rx - h, ry - h + 9); ctx.lineTo(rx - h, ry - h); ctx.lineTo(rx - h + 9, ry - h);
      ctx.moveTo(rx + h - 9, ry - h); ctx.lineTo(rx + h, ry - h); ctx.lineTo(rx + h, ry - h + 9);
      ctx.moveTo(rx - h, ry + h - 9); ctx.lineTo(rx - h, ry + h); ctx.lineTo(rx - h + 9, ry + h);
      ctx.moveTo(rx + h - 9, ry + h); ctx.lineTo(rx + h, ry + h); ctx.lineTo(rx + h, ry + h - 9);
      ctx.stroke();
      ctx.restore();
      spyScreenTarget = {
        x: vw / 2 + (rx - camX) * zoom,
        y: vh / 2 + (ry - camY) * zoom,
        distM: Math.round(Math.hypot(ref.x - p.x, ref.y - p.y) / 18)
      };
    }

    (state.projectiles || []).forEach(pr => { ctx.fillStyle = pr.color || '#ffe866'; ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius || 5, 0, Math.PI * 2); ctx.fill(); });
    (state.fx || []).forEach(fx => {
      ctx.save(); ctx.globalAlpha = Math.max(0, fx.life / fx.maxLife); ctx.strokeStyle = fx.color; ctx.lineWidth = fx.lineW || 4;
      if (fx.line) { ctx.beginPath(); ctx.moveTo(fx.x, fx.y); ctx.lineTo(fx.tx, fx.ty); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(fx.x, fx.y, fx.r * (1.2 - fx.life / fx.maxLife * 0.55), 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    });
    (state.floaters || []).forEach(fl => {
      ctx.save(); ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife); ctx.font = 'bold 13px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.fillText(fl.text, fl.x + 1, fl.y + 1); ctx.fillStyle = fl.color || '#fff'; ctx.fillText(fl.text, fl.x, fl.y); ctx.restore();
    });
    ctx.restore();

    // Slow drifting cloud shadows across outdoor zones (screen space)
    if (!zone.isCave && !zone.isSky && q !== 'low') {
      ctx.save();
      ctx.fillStyle = 'rgba(10, 20, 32, 0.08)';
      const cs = 520, ox = ((-camX * 0.35 + t * 14) % cs + cs) % cs, oy = ((-camY * 0.35 + t * 5) % cs + cs) % cs;
      for (let y = -cs + oy; y < vh + cs; y += cs) {
        for (let x = -cs + ox; x < vw + cs; x += cs) {
          ctx.beginPath(); ctx.ellipse(x + 120, y + 120, 150, 72, -0.15, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }

    // Subtle Edge Zone-Transition Hints when player walks within 250px of an open border
    if (zone.neighbors) {
      const nb = zone.neighbors;
      const drawHint = (dist, text, x, y, align) => {
        if (dist > 250) return;
        const alpha = Math.max(0.2, Math.min(0.92, (1 - dist / 250) * 0.95));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = 'bold 13px Consolas, monospace';
        ctx.textAlign = align;
        ctx.fillStyle = '#0b0d12'; ctx.fillText(text, x + 1, y + 1);
        ctx.fillStyle = '#ffe994'; ctx.fillText(text, x, y);
        ctx.restore();
      };
      if (nb.north && window.KNG.ZONES[nb.north]) drawHint(p.y, '▲ ' + window.KNG.ZONES[nb.north].name, vw / 2, 74, 'center');
      if (nb.south && window.KNG.ZONES[nb.south]) drawHint(zone.height - p.y, '▼ ' + window.KNG.ZONES[nb.south].name, vw / 2, vh - 26, 'center');
      if (nb.west && window.KNG.ZONES[nb.west]) drawHint(p.x, '◀ ' + window.KNG.ZONES[nb.west].name, 22, vh / 2, 'left');
      if (nb.east && window.KNG.ZONES[nb.east]) drawHint(zone.width - p.x, window.KNG.ZONES[nb.east].name + ' ▶', vw - 22, vh / 2, 'right');
    }

    // HD Pixel Binocular Scope Overlay (Screen Space)
    if (spy && spy.active) {
      ctx.save();
      // Subtle 4-corner lens vignette
      const vg = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.34, vw / 2, vh / 2, Math.max(vw, vh) * 0.62);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(0.75, 'rgba(4,12,20,0.34)');
      vg.addColorStop(1, 'rgba(4,10,18,0.82)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, vw, vh);
      // Thin cyan scope ring + center reticle
      ctx.strokeStyle = 'rgba(42,232,255,0.52)'; ctx.lineWidth = 2;
      const sr = Math.min(vw, vh) * 0.39;
      ctx.beginPath(); ctx.arc(vw / 2, vh / 2, sr, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(vw / 2 - 22, vh / 2); ctx.lineTo(vw / 2 + 22, vh / 2);
      ctx.moveTo(vw / 2, vh / 2 - 22); ctx.lineTo(vw / 2, vh / 2 + 22);
      ctx.stroke();
      // Scanline + distance readout to locked target
      if (spyScreenTarget) {
        ctx.strokeStyle = 'rgba(42,232,255,0.65)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(vw / 2, vh / 2); ctx.lineTo(spyScreenTarget.x, spyScreenTarget.y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = 'bold 11px Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#0b0d12'; ctx.fillText(`Khoảng cách: ${spyScreenTarget.distM}m`, spyScreenTarget.x + 1, spyScreenTarget.y + 46);
        ctx.fillStyle = '#7ef2ff'; ctx.fillText(`Khoảng cách: ${spyScreenTarget.distM}m`, spyScreenTarget.x, spyScreenTarget.y + 45);
      }
      ctx.restore();
    }
  };

  R.renderMinimap = function(canvas, state) {
    if (!canvas) return;
    const zone = window.KNG.ZONES[state.zoneId]; if (!zone) return;
    const terrain = state.terrain || R.buildZoneTerrain(zone);
    const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = zone.isSky ? '#2458a8' : '#0b0e14'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(terrain.canvas, 0, 0, w, h);
    const sx = w / zone.width, sy = h / zone.height;
    ctx.fillStyle = '#ffe44a'; (zone.portals || []).forEach(p => ctx.fillRect(p.x * sx - 2, p.y * sy - 2, 5, 5));
    ctx.fillStyle = '#ff4a4a'; (state.entities || []).forEach(e => { if (!e.dead) ctx.fillRect(e.x * sx - 1, e.y * sy - 1, e.isBoss ? 5 : 2, e.isBoss ? 5 : 2); });
    Object.values(state.peers || {}).forEach(pr => {
      if (pr.zoneId !== state.zoneId) return;
      ctx.fillStyle = window.KNG.MP && window.KNG.MP.isInParty(pr.name) ? '#5be068' : '#2ae8ff';
      ctx.fillRect(pr.x * sx - 2, pr.y * sy - 2, 5, 5);
    });
    ctx.fillStyle = '#fff'; ctx.fillRect(state.player.x * sx - 2, state.player.y * sy - 2, 5, 5);
  };

  // Continental World Map (13 Zones + 6 Caves + Geographic Links!)
  R.renderWorldMap = function(canvas, state) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0d2236'; ctx.fillRect(0, 0, w, h);
    const zones = Object.values(window.KNG.ZONES);
    // Draw connection lines from both 4-way neighbors AND cave portals
    ctx.strokeStyle = 'rgba(255,226,138,0.52)'; ctx.lineWidth = 2;
    zones.forEach(z => {
      if (!z.mapPos) return;
      if (z.neighbors) {
        Object.values(z.neighbors).forEach(nid => {
          const tz = nid && window.KNG.ZONES[nid];
          if (!tz || !tz.mapPos) return;
          ctx.beginPath(); ctx.moveTo(z.mapPos.x * w, z.mapPos.y * h); ctx.lineTo(tz.mapPos.x * w, tz.mapPos.y * h); ctx.stroke();
        });
      }
      (z.portals || []).forEach(pt => {
        const tz = window.KNG.ZONES[pt.target];
        if (!tz || !tz.mapPos) return;
        ctx.beginPath(); ctx.moveTo(z.mapPos.x * w, z.mapPos.y * h); ctx.lineTo(tz.mapPos.x * w, tz.mapPos.y * h); ctx.stroke();
      });
    });
    // Draw zone nodes
    ctx.font = 'bold 9px Consolas, monospace'; ctx.textAlign = 'center';
    zones.forEach(z => {
      if (!z.mapPos) return;
      const x = z.mapPos.x * w, y = z.mapPos.y * h;
      const active = z.id === state.zoneId;
      ctx.fillStyle = active ? '#ffe14a' : z.isCave ? '#b86bff' : z.isSky ? '#7ef2ff' : z.isOcean ? '#29a3d9' : z.id === 'camp' ? '#ff9a36' : '#5be068';
      ctx.beginPath(); ctx.arc(x, y, active ? 9 : z.isCave ? 4.5 : 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 1.5; ctx.stroke();
      if (!z.isCave || active) {
        ctx.fillStyle = '#000'; ctx.fillText(z.code, x + 1, y + 16);
        ctx.fillStyle = active ? '#ffe14a' : '#e8f1ff'; ctx.fillText(z.code, x, y + 15);
      }
    });
  };

  window.KNG.Render = R;
})();
