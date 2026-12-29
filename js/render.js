window.KNG = window.KNG || {};
window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

(function() {
  const R = {};
  R.assets = {};
  R.sprites = {};
  R.terrainCache = {};
  R.underwaterCache = {};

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
  // ONLY verified complete tree canopies from TilesetNature.png (all rocks, ores, bushes, logs, ruins use clean Offscreen HD Pixel Art!)
  const NATURE_RECTS = {
    pine: { sx: 32, sy: 0, sw: 32, sh: 32 },
    oak: { sx: 0, sy: 0, sw: 32, sh: 32 },
    autumn: { sx: 144, sy: 288, sw: 48, sh: 48 },
    sakura: { sx: 0, sy: 288, sw: 48, sh: 48 },
    willow: { sx: 96, sy: 0, sw: 32, sh: 32 },
    palm: { sx: 256, sy: 0, sw: 32, sh: 32 },
    big_green: { sx: 48, sy: 288, sw: 48, sh: 48 },
    big_snow: { sx: 96, sy: 288, sw: 48, sh: 48 }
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

  // ========= PRE-BAKED ORGANIC CUMULUS CLOUD SPRITES (5 variants x 5 tones, 120FPS-safe) =========
  const CLOUD_VARIANTS = [
    { w: 208, h: 108, puffs: [[64,62,36],[96,46,38],[132,54,32],[162,64,22],[38,68,20],[108,68,30],[78,68,28],[144,66,20]] },
    { w: 184, h: 96,  puffs: [[54,56,28],[84,42,34],[116,48,29],[144,58,20],[32,62,16],[94,62,24],[126,60,22]] },
    { w: 224, h: 112, puffs: [[52,66,26],[84,50,36],[120,44,40],[156,56,30],[186,66,20],[100,68,28],[140,68,28],[66,68,22],[170,68,18]] },
    { w: 168, h: 92,  puffs: [[48,54,24],[76,40,30],[108,46,26],[132,56,18],[88,58,24],[62,58,20]] },
    { w: 196, h: 100, puffs: [[44,60,22],[74,44,32],[106,40,34],[138,52,26],[164,60,18],[92,62,26],[122,62,24],[58,62,18]] }
  ];
  const CLOUD_TONES = {
    shadow_cool: { fill: 'rgba(35,55,85,1)', core: 'rgba(28,46,74,1)' },
    white:       { fill: 'rgba(255,255,255,1)', core: 'rgba(242,248,255,1)' },
    storm:       { fill: 'rgba(116,138,162,1)', core: 'rgba(84,104,128,1)' },
    volcano_ash: { fill: 'rgba(118,92,82,1)', core: 'rgba(82,62,54,1)' },
    sky_sea:     { fill: 'rgba(222,240,255,1)', core: 'rgba(255,255,255,1)' }
  };
  let _cloudCache = null;
  R.getCloudSprites = function() {
    if (_cloudCache) return _cloudCache;
    _cloudCache = {};
    const snap = 4;
    Object.keys(CLOUD_TONES).forEach(toneKey => {
      const tone = CLOUD_TONES[toneKey];
      _cloudCache[toneKey] = CLOUD_VARIANTS.map(v => {
        const c = document.createElement('canvas');
        c.width = v.w; c.height = v.h;
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = false;
        // Soft pixel-quantized cumulus silhouette built from 6-9 overlapping asymmetric puffs
        g.fillStyle = tone.fill;
        for (let py = 0; py < v.h; py += snap) {
          for (let px = 0; px < v.w; px += snap) {
            const cx = px + snap * 0.5, cy = py + snap * 0.5;
            let hit = false;
            for (let i = 0; i < v.puffs.length; i++) {
              const p = v.puffs[i];
              const dx = (cx - p[0]) / (p[2] * 1.12);
              const dy = (cy - p[1]) / (p[2] * 0.80);
              if (dx * dx + dy * dy <= 1.0) { hit = true; break; }
            }
            if (hit) g.fillRect(px, py, snap, snap);
          }
        }
        // Subtle denser inner core
        g.fillStyle = tone.core;
        for (let py = 0; py < v.h; py += snap) {
          for (let px = 0; px < v.w; px += snap) {
            const cx = px + snap * 0.5, cy = py + snap * 0.5;
            for (let i = 0; i < v.puffs.length; i++) {
              const p = v.puffs[i];
              const dx = (cx - p[0]) / (p[2] * 0.72);
              const dy = (cy - (p[1] - 2)) / (p[2] * 0.50);
              if (dx * dx + dy * dy <= 1.0) { g.fillRect(px, py, snap, snap); break; }
            }
          }
        }
        return c;
      });
    });
    return _cloudCache;
  };

  function drawOrganicCloudLayer(ctx, state, zone, camX, camY, vw, vh, t, q, mode) {
    if (!zone || zone.isCave || state.diving || q === 'low') return;
    const isStormy = state.weather === 'rain' || state.weather === 'storm' || state.weather === 'blizzard';
    const isVolcano = zone.id === 'volcano_ash';
    const windSpd = isStormy ? 1.8 : 1.0;
    const sprites = R.getCloudSprites();

    if (mode === 'ground_shadow') {
      if (zone.isSky) return;
      const cell = 1180;
      const toneKey = isVolcano ? 'volcano_ash' : 'shadow_cool';
      const set = sprites[toneKey];
      const alpha = state.isNight ? 0.04 : isStormy ? 0.11 : 0.088;
      const windX = t * 18 * windSpd, windY = t * 5 * windSpd;
      const left = camX - vw / 2 - 420, top = camY - vh / 2 - 260;
      const right = camX + vw / 2 + 420, bot = camY + vh / 2 + 260;
      const gx0 = Math.floor((left - windX) / cell), gx1 = Math.floor((right - windX) / cell);
      const gy0 = Math.floor((top - windY) / cell), gy1 = Math.floor((bot - windY) / cell);
      ctx.save();
      ctx.globalAlpha = alpha;
      for (let gy = gy0; gy <= gy1; gy++) {
        for (let gx = gx0; gx <= gx1; gx++) {
          const h = hash2(gx, gy, 773);
          if (h < 0.22) continue; // natural sparse gaps
          const sp = set[Math.floor(hash2(gx + 5, gy - 3, 911) * set.length)];
          const sc = 1.6 + hash2(gx - 2, gy + 9, 443) * 1.4;
          const jx = hash2(gx + 11, gy + 4, 211) * (cell - 320);
          const jy = hash2(gx + 3, gy + 17, 617) * (cell - 220);
          const wx = gx * cell + windX + jx;
          const wy = gy * cell + windY + jy;
          ctx.drawImage(sp, Math.round(wx), Math.round(wy), Math.round(sp.width * sc), Math.round(sp.height * sc));
        }
      }
      ctx.restore();
      return;
    }

    // High-altitude parallax cloud wisps (screen space, 1.26x parallax relative to camera!)
    const pxFactor = 1.26;
    const cell = 760;
    const toneKey = isVolcano ? 'volcano_ash' : isStormy ? 'storm' : 'white';
    const set = sprites[toneKey];
    let alpha = state.flying ? 0.26 : 0.12;
    if (isVolcano) alpha = state.flying ? 0.24 : 0.14;
    else if (isStormy) alpha = state.flying ? 0.28 : 0.18;
    if (state.isNight) alpha = Math.min(alpha, 0.05);

    const driftX = t * 24 * windSpd, driftY = t * 7 * windSpd;
    const worldOffX = camX * pxFactor - driftX;
    const worldOffY = camY * pxFactor - driftY;
    const gx0 = Math.floor((worldOffX - 360) / cell), gx1 = Math.floor((worldOffX + vw + 360) / cell);
    const gy0 = Math.floor((worldOffY - 220) / cell), gy1 = Math.floor((worldOffY + vh + 220) / cell);
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const h = hash2(gx, gy, 1301);
        if (h < 0.42) continue; // airy clear sky windows so mobile combat stays unobstructed
        const sp = set[Math.floor(hash2(gx + 7, gy - 5, 509) * set.length)];
        const sc = 1.05 + hash2(gx - 4, gy + 13, 823) * 0.95;
        const jx = hash2(gx + 19, gy + 2, 331) * (cell - 220);
        const jy = hash2(gx + 9, gy + 23, 719) * (cell - 160);
        const sx = gx * cell + jx - worldOffX;
        const sy = gy * cell + jy - worldOffY;
        ctx.drawImage(sp, Math.round(sx), Math.round(sy), Math.round(sp.width * sc), Math.round(sp.height * sc));
      }
    }
    ctx.restore();
  }

  const isImgReady = (img) => !!(img && img.complete && img.naturalWidth > 0);

  R.loadAssets = function() {
    Object.keys(ASSET_LIST).forEach(k => {
      const img = new Image();
      img.onload = () => {
        R.assets[k] = img;
        if (k.startsWith('ts_')) {
          R.terrainCache = {};
  R.underwaterCache = {}; // Re-bake worlds immediately with real hand-drawn tilesets!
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
    const cols = Math.min(168, Math.max(96, Math.round(zone.width / 46)));
    const rows = Math.min(168, Math.max(96, Math.round(zone.height / 46)));
    const cellW = zone.width / cols, cellH = zone.height / rows;
    const elevGrid = new Int8Array(cols * rows);
    const biomeGrid = new Uint8Array(cols * rows); // 0=ground, 1=water/void, 2=sand/shore, 3=path
    const rampGrid = new Uint8Array(cols * rows);  // 1=walkable stepped natural ramp between elevations
    const nb = zone.neighbors || {};
    const closedPx = zone.isCave ? 120 : (window.KNG.CLOSED_EDGE_MARGIN || 140);
    const zoneAltars = (window.KNG.SEAL_GATES || []).filter(g => g.zoneId === zone.id);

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
        const st = zone.terrainStyle || 'valley';
        // Winding sine-warped river curve
        const riverCenterV = 0.52 + Math.sin(u * Math.PI * 2.1 + seed * 0.1) * 0.14 + (fbmNoise(u * 5, 1.3, seed) - 0.5) * 0.12;
        const riverWidth = 0.038 + fbmNoise(u * 7.5, 4.1, seed + 2) * 0.032;
        const inWindingRiver = Math.abs(v - riverCenterV) < riverWidth;
        const keepSafeCenter = rad < 0.10;

        let e = 0;
        const isSteppedMtn = (st === 'mountain' || st === 'snow' || st === 'frost_foothills' || st === 'charred_canyon' || st === 'volcano' || st === 'red_canyon');
        if (isSteppedMtn) {
          // v2.3.7: Địa hình núi phân tầng 2.5D kiểu Minecraft (0 -> +1 -> +2 -> +3 đỉnh cao nguyên rộng)
          const macroN = fbmNoise(wx * 2.35, wy * 2.35, seed + 5);
          const ridgeA = Math.max(0, 1 - Math.hypot((u - 0.34) * 2.2, (v - 0.36) * 2.1));
          const ridgeB = Math.max(0, 1 - Math.hypot((u - 0.70) * 2.1, (v - 0.44) * 2.0));
          const ridgeC = Math.max(0, 1 - Math.hypot((u - 0.52) * 2.4, (v - 0.72) * 2.3));
          const mHeight = macroN * 0.62 + Math.max(ridgeA, ridgeB, ridgeC) * 0.58;
          e = mHeight > 0.78 ? 3 : mHeight > 0.61 ? 2 : mHeight > 0.44 ? 1 : (st === 'snow' || st === 'mountain') ? 0 : (n < 0.24 ? -1 : 0);
        } else if (st === 'canyon' || st === 'ruins') {
          e = n > 0.79 ? 3 : n > 0.67 ? 2 : n > 0.54 ? 1 : n < 0.29 ? -1 : 0;
        } else {
          e = n > 0.82 ? 3 : n > 0.70 ? 2 : n > 0.56 ? 1 : n < 0.29 ? -1 : 0;
        }
        let b = 0;

        if (st === 'camp') {
          e = rad > 0.43 ? 1 : 0;
          b = 0;
        } else if (st === 'coastal_meadow') {
          const warp = (fbmNoise(u * 5.4, v * 5.4, seed + 19) - 0.5) * 0.14;
          const poolN = fbmNoise(u * 7.2 + 3.1, v * 6.5 - 2.4, seed + 27);
          e = (v < 0.36 && n > 0.68) ? 1 : 0;
          b = 0;
          if (v > 0.50 + warp) {
            b = 2; e = 0;
          }
          if (v > 0.58 + warp && v <= 0.84 && Math.abs(u - 0.5) >= 0.16 && poolN < 0.22 && !keepSafeCenter) {
            b = 1; e = -1;
          }
        } else if (st === 'forest_glade') {
          e = (v < 0.42 && n > 0.58) ? 1 : (n > 0.74 ? 1 : 0);
          const streamU = 0.56 + Math.sin(v * Math.PI * 2.0 + seed * 0.1) * 0.16;
          if (Math.abs(u - streamU) < 0.032 && !keepSafeCenter) { b = 1; e = -1; }
          else if (Math.abs(u - streamU) < 0.056) { b = 2; e = 0; }
        } else if (st === 'frost_foothills') {
          e = n > 0.74 ? 2 : n > 0.52 ? 1 : 0;
          b = 0;
        } else if (st === 'charred_canyon') {
          e = n > 0.72 ? 2 : n > 0.50 ? 1 : 0;
          b = 0;
        } else if (st === 'cave') {
          e = n > 0.76 ? 2 : n > 0.62 ? 1 : 0;
          b = (n < 0.28 && !keepSafeCenter) ? 1 : 0;
        } else if (st === 'sky') {
          const islandMask = (fbmNoise(wx * 3.1, wy * 3.1, seed + 11) + (0.36 - rad * 0.72));
          if (islandMask < 0.43 && !keepSafeCenter) { b = 1; e = -2; }
          else { e = islandMask > 0.78 ? 3 : islandMask > 0.64 ? 2 : 1; b = 0; }
        } else if (st === 'coral_coast') {
          const shoreLine = 0.50 + Math.sin(u * Math.PI * 2.2 + 0.4) * 0.08 + (fbmNoise(u * 6, 1.8, seed) - 0.5) * 0.08;
          if (v > shoreLine + 0.20) { b = 1; e = -2; }
          else if (v > shoreLine + 0.03) { b = 1; e = -1; }
          else { b = 2; e = 0; }
        } else if (st === 'river') {
          const rvCenter = 0.50 + Math.sin(u * Math.PI * 2.0 + seed * 0.07) * 0.16;
          const rvWidth = 0.095 + fbmNoise(u * 6.5, 2.2, seed + 4) * 0.03;
          const dRv = Math.abs(v - rvCenter);
          if (dRv < rvWidth && !keepSafeCenter) { b = 1; e = dRv < rvWidth * 0.5 ? -2 : -1; }
          else if (dRv < rvWidth + 0.045) { b = 2; e = 0; }
          else { e = n > 0.78 ? 2 : n > 0.58 ? 1 : 0; b = 0; }
        } else if (st === 'abyssal_ocean') {
          const isl = fbmNoise(wx * 4.5, wy * 4.5, seed + 21) + (0.20 - rad * 0.22);
          if (isl < 0.56 && !keepSafeCenter) { b = 1; e = isl < 0.36 ? -2 : -1; }
          else if (isl < 0.64) { b = 2; e = 0; }
          else { b = 0; e = isl > 0.74 ? 1 : 0; }
        } else if (st === 'desert') {
          const oasisA = Math.hypot((u - 0.36) * 1.1, (v - 0.42) * 1.2);
          const oasisB = Math.hypot((u - 0.68) * 1.15, (v - 0.66) * 1.15);
          if (oasisA < 0.065 || oasisB < 0.055) { b = 1; e = -1; }
          else if (oasisA < 0.11 || oasisB < 0.095) { b = 0; e = 0; }
          else { b = 2; e = n > 0.78 ? 2 : n > 0.64 ? 1 : 0; }
        } else if (st === 'cave_crystal') {
          const poolN = fbmNoise(u * 5.2 + 2.0, v * 5.2 - 1.5, seed + 33);
          e = n > 0.74 ? 2 : n > 0.56 ? 1 : 0;
          b = (poolN < 0.26 && !keepSafeCenter && v < 0.76) ? 1 : 0;
        } else if (st === 'cave_abyss') {
          // Thềm đá khô phía Nam cho cửa hang & Trụ Tín Hiệu; biển ngầm sâu phía Bắc
          if (v > 0.66) { b = 0; e = 0; }
          else if (v > 0.56) { b = 2; e = 0; }
          else { b = 1; e = v < 0.38 ? -2 : -1; }
        } else if (st === 'beach') {
          const shoreLine = 0.56 + Math.sin(u * Math.PI * 2.4 + 0.5) * 0.09 + (fbmNoise(u * 6, 2.2, seed) - 0.5) * 0.1;
          if (v > shoreLine + 0.16) { b = 1; e = -2; }
          else if (v > shoreLine + 0.05) { b = 1; e = -1; }
          else if (v > shoreLine - 0.08) { b = 2; e = 0; }
          else { b = 2; e = 0; }
        } else if (st === 'archipelago') {
          const isl = fbmNoise(wx * 4.2, wy * 4.2, seed) + (0.28 - rad * 0.35);
          if (isl < 0.34 && !keepSafeCenter) { b = 1; e = -2; }
          else if (isl < 0.48 && !keepSafeCenter) { b = 1; e = -1; }
          else if (isl < 0.55) { b = 2; e = 0; }
        } else if (st === 'ocean') {
          const reef = fbmNoise(wx * 5, wy * 5, seed);
          b = reef > 0.79 ? 2 : 1;
          e = reef > 0.79 ? 0 : (reef < 0.42 ? -2 : -1);
        } else if (st === 'lake') {
          const lakeD = Math.hypot((wx - 0.52) * 1.15, (wy - 0.5) * 1.35);
          if (lakeD < 0.16) { b = 1; e = -2; }
          else if (lakeD < 0.27) { b = 1; e = -1; }
          else if (lakeD < 0.32) { b = 2; e = 0; }
        } else if (st === 'swamp') {
          if (n < 0.26 && !keepSafeCenter) { b = 1; e = -2; }
          else if (n < 0.36 && !keepSafeCenter) { b = 1; e = -1; }
          else if (n < 0.41) { b = 2; e = 0; }
        } else if (inWindingRiver && !keepSafeCenter) {
          b = 1; e = Math.abs(v - riverCenterV) < riverWidth * 0.42 ? -2 : -1;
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
        // Flat, dry, lava-free Boss Arena clearing around each SEAL_GATES altar (r = 280px)
        if (zoneAltars.length) {
          for (let ai = 0; ai < zoneAltars.length; ai++) {
            if (Math.hypot(wxPx - zoneAltars[ai].x, wyPx - zoneAltars[ai].y) < 280) {
              b = 0;
              e = 0;
              break;
            }
          }
        }
        // v2.3.7: Đồng bộ dải biên liên thông ~400px giữa mọi cặp khu giáp ranh
        if (!zone.isCave && !zone.isSky) {
          const bandPx = 400;
          const dN = wyPx, dS = zone.height - wyPx, dW = wxPx, dE = zone.width - wxPx;
          const syncEdge = (edgeKey, distPx) => {
            const nbId = nb[edgeKey];
            if (!nbId || distPx >= bandPx) return;
            const zid = zone.id;
            const pairWater = (zid === 'beach' && edgeKey === 'south' && nbId === 'deep_ocean') ||
                              (zid === 'deep_ocean' && edgeKey === 'north' && nbId === 'beach');
            const pairShore = (zid === 'beach' && edgeKey === 'east' && nbId === 'tropical_islands') ||
                              (zid === 'tropical_islands' && edgeKey === 'west' && nbId === 'beach');
            const pairSand = (zid === 'coastal_meadow' && edgeKey === 'south' && nbId === 'beach') ||
                             (zid === 'beach' && edgeKey === 'north' && nbId === 'coastal_meadow');
            if (pairWater) {
              if (distPx < 280) { b = 1; e = -2; }
              else { b = 1; e = -1; }
            } else if (pairShore) {
              const vSplit = 0.56;
              if (v > vSplit + 0.03) { b = 1; e = distPx < 280 ? -2 : -1; }
              else if (v > vSplit - 0.03) { b = 2; e = 0; }
              else { b = 2; e = 0; }
            } else if (pairSand) {
              b = 2; e = 0;
            } else if (distPx < 360) {
              // Biên đất liền: đảm bảo bằng phẳng & khô ráo để đi bộ/cưỡi thú không biến thành nước
              if (b === 1) b = (zone.isOcean ? 2 : 0);
              e = 0;
            }
          };
          syncEdge('north', dN);
          syncEdge('south', dS);
          syncEdge('west', dW);
          syncEdge('east', dE);
        }
        elevGrid[gy * cols + gx] = e;
        biomeGrid[gy * cols + gx] = b;
      }
    }

    // v2.4.1: Khóa nền đất khô an toàn quanh mọi Trụ Tín Hiệu, công trình mặt đất & cửa hang (0 bao giờ chìm nước/vực)
    const dryPads = [];
    (zone.structures || []).forEach(stObj => {
      if (stObj && typeof stObj.x === 'number' && typeof stObj.y === 'number') dryPads.push({ x: stObj.x, y: stObj.y, r: 200 });
    });
    (zone.portals || []).forEach(ptObj => {
      if (ptObj && typeof ptObj.x === 'number' && typeof ptObj.y === 'number') dryPads.push({ x: ptObj.x, y: ptObj.y, r: 210 });
    });
    if (dryPads.length) {
      const dryBiome = zone.isOcean ? 2 : 0;
      for (let gy = 0; gy < rows; gy++) {
        const wyPx = (gy + 0.5) * cellH;
        for (let gx = 0; gx < cols; gx++) {
          const wxPx = (gx + 0.5) * cellW;
          for (let pi = 0; pi < dryPads.length; pi++) {
            const pd = dryPads[pi];
            const d = Math.hypot(wxPx - pd.x, wyPx - pd.y);
            if (d <= pd.r) {
              biomeGrid[gy * cols + gx] = dryBiome;
              elevGrid[gy * cols + gx] = 0;
              break;
            } else if (zone.isOcean && d <= pd.r + 58 && biomeGrid[gy * cols + gx] === 1) {
              elevGrid[gy * cols + gx] = -1;
            }
          }
        }
      }
    }

    // v2.3.7: Terrace Clamping (2 lượt) cho các khu núi phân tầng — đảm bảo không bao giờ nhảy bậc > 1!
    const STEPPED_MOUNTAIN_STYLES = new Set(['snow', 'mountain', 'frost_foothills', 'charred_canyon', 'volcano', 'red_canyon']);
    const isSteppedMtnZone = STEPPED_MOUNTAIN_STYLES.has(zone.terrainStyle);
    if (isSteppedMtnZone) {
      for (let pass = 0; pass < 2; pass++) {
        for (let gy = 1; gy < rows - 1; gy++) {
          for (let gx = 1; gx < cols - 1; gx++) {
            const idx = gy * cols + gx;
            if (biomeGrid[idx] === 1) continue;
            const curE = elevGrid[idx];
            if (curE <= 0) continue;
            const maxNb = Math.max(
              elevGrid[(gy - 1) * cols + gx],
              elevGrid[(gy + 1) * cols + gx],
              elevGrid[gy * cols + (gx - 1)],
              elevGrid[gy * cols + (gx + 1)]
            );
            const minNb = Math.min(
              elevGrid[(gy - 1) * cols + gx],
              elevGrid[(gy + 1) * cols + gx],
              elevGrid[gy * cols + (gx - 1)],
              elevGrid[gy * cols + (gx + 1)]
            );
            if (curE - Math.max(0, minNb) > 1) {
              elevGrid[idx] = Math.max(0, minNb) + 1;
            } else if (maxNb - curE > 1) {
              elevGrid[idx] = Math.min(3, maxNb - 1);
            }
          }
        }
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
    // Carve wide walkable natural ramps & stepped stone staircases (~3-4 cells wide) connecting EVERY elevation tier!
    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const idx = gy * cols + gx;
        const b = biomeGrid[idx], e = elevGrid[idx];
        if (b === 1) continue;
        if (b === 3) { rampGrid[idx] = 1; continue; }
        const onStep = getE(gx, gy - 1) !== e || getE(gx, gy + 1) !== e || getE(gx - 1, gy) !== e || getE(gx + 1, gy) !== e;
        if (onStep) {
          const isPeriodicStair = isSteppedMtnZone
            ? ((gx % 14 >= 0 && gx % 14 <= 2) || (gy % 14 >= 0 && gy % 14 <= 2))
            : (Math.abs(Math.sin(gx * 0.14 + gy * 0.08 + seed * 0.1)) < 0.24);
          if (isPeriodicStair) {
            rampGrid[idx] = 1;
            if (isSteppedMtnZone && gy + 1 < rows && elevGrid[(gy + 1) * cols + gx] < e) {
              rampGrid[(gy + 1) * cols + gx] = 1;
            }
          }
        }
      }
    }
    const isRampCell = (x, y) => rampGrid[Math.max(0, Math.min(rows - 1, y)) * cols + Math.max(0, Math.min(cols - 1, x))] === 1;
    const waterDepthGrid = new Uint8Array(cols * rows);
    let hasDeepWaterTiles = false;
    if (!zone.isSky && !zone.isLava) {
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const idx = gy * cols + gx;
          if (biomeGrid[idx] !== 1) continue;
          const isEdgeD = getB(gx, gy - 1) !== 1 || getB(gx, gy + 1) !== 1 || getB(gx - 1, gy) !== 1 || getB(gx + 1, gy) !== 1;
          if (isEdgeD) {
            waterDepthGrid[idx] = 1;
          } else {
            const ring2D = getB(gx - 2, gy) !== 1 || getB(gx + 2, gy) !== 1 || getB(gx, gy - 2) !== 1 || getB(gx, gy + 2) !== 1 ||
              getB(gx - 1, gy - 1) !== 1 || getB(gx + 1, gy - 1) !== 1 || getB(gx - 1, gy + 1) !== 1 || getB(gx + 1, gy + 1) !== 1;
            waterDepthGrid[idx] = ring2D ? 2 : 3;
            hasDeepWaterTiles = true;
          }
        }
      }
    }
    const lilyPads = [], waterGlints = [];

    const floorKey = (zone.terrainStyle === 'beach' || zone.terrainStyle === 'coral_coast' || zone.terrainStyle === 'desert') ? 'sand'
      : zone.terrainStyle === 'snow' ? 'snow'
      : (zone.terrainStyle === 'canyon' || zone.terrainStyle === 'red_canyon') ? 'sand'
      : (zone.terrainStyle === 'volcano' || zone.terrainStyle === 'ruins' || zone.terrainStyle === 'mountain' || zone.isCave) ? 'stone'
      : (zone.terrainStyle === 'swamp' || zone.terrainStyle === 'valley' || zone.terrainStyle === 'river') ? 'forest'
      : 'meadow';
    const fb = FLOOR_BLOCKS[floorKey];
    const wb = (zone.terrainStyle === 'beach' || zone.terrainStyle === 'coral_coast' || zone.terrainStyle === 'archipelago' || zone.terrainStyle === 'ocean' || zone.terrainStyle === 'abyssal_ocean' || zone.terrainStyle === 'desert') ? WATER_BLOCKS.sand
      : zone.terrainStyle === 'snow' ? WATER_BLOCKS.snow
      : (zone.terrainStyle === 'swamp' || zone.isCave) ? WATER_BLOCKS.swamp
      : WATER_BLOCKS.grass;

    // Subtle biome color glaze so Snow/Volcano/Ruins/Swamp stay distinct while keeping hand-drawn pixel art crisp!
    const glaze = zone.terrainStyle === 'volcano' ? 'rgba(130,38,24,0.38)'
      : zone.terrainStyle === 'ruins' ? 'rgba(42,68,96,0.34)'
      : zone.terrainStyle === 'red_canyon' ? 'rgba(168,62,28,0.28)'
      : zone.terrainStyle === 'canyon' ? 'rgba(182,88,36,0.22)'
      : zone.terrainStyle === 'desert' ? 'rgba(224,182,92,0.18)'
      : zone.terrainStyle === 'cave_crystal' ? 'rgba(42,24,84,0.38)'
      : zone.terrainStyle === 'cave_abyss' ? 'rgba(10,56,78,0.36)'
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
              mctx.fillStyle = rh > 0.5 ? '#e85a1c' : '#d13d14';
              mctx.fillRect(dx, dy, tilePx, tilePx);
              if (rh > 0.78) { mctx.fillStyle = '#ffbe3b'; mctx.fillRect(dx + 3, dy + 6, 8, 3); }
            } else {
              // 8-Neighbor Corner Auto-Tiling + 3-Tier Natural Water Depth
              const lN = getB(gx, gy - 1) !== 1, lS = getB(gx, gy + 1) !== 1;
              const lW = getB(gx - 1, gy) !== 1, lE = getB(gx + 1, gy) !== 1;
              const lNW = getB(gx - 1, gy - 1) !== 1, lNE = getB(gx + 1, gy - 1) !== 1;
              const lSW = getB(gx - 1, gy + 1) !== 1, lSE = getB(gx + 1, gy + 1) !== 1;
              const isEdge = lN || lS || lW || lE;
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
              // Compute smooth 3-tier water depth (1=shallow turquoise, 2=mid cerulean, 3=deep navy)
              let ring2 = false;
              if (!isEdge) {
                ring2 = getB(gx - 2, gy) !== 1 || getB(gx + 2, gy) !== 1 || getB(gx, gy - 2) !== 1 || getB(gx, gy + 2) !== 1 || lNW || lNE || lSW || lSE;
              }
              if (isEdge) {
                mctx.fillStyle = zone.terrainStyle === 'swamp' ? 'rgba(65,165,130,0.22)' : 'rgba(62,225,235,0.20)';
                mctx.fillRect(dx, dy, tilePx, tilePx);
                // Rounded white shoreline foam & wet edge blend
                mctx.fillStyle = 'rgba(232,252,255,0.52)';
                if (lN) mctx.fillRect(dx + 1, dy, tilePx - 2, 2);
                if (lS) mctx.fillRect(dx + 1, dy + tilePx - 2, tilePx - 2, 2);
                if (lW) mctx.fillRect(dx, dy + 1, 2, tilePx - 2);
                if (lE) mctx.fillRect(dx + tilePx - 2, dy + 1, 2, tilePx - 2);
              } else if (ring2) {
                mctx.fillStyle = zone.terrainStyle === 'swamp' ? 'rgba(22,88,82,0.24)' : 'rgba(24,132,178,0.24)';
                mctx.fillRect(dx, dy, tilePx, tilePx);
              } else {
                mctx.fillStyle = zone.terrainStyle === 'swamp' ? 'rgba(12,52,48,0.42)' : 'rgba(12,68,118,0.42)';
                mctx.fillRect(dx, dy, tilePx, tilePx);
              }
              // Inner concave corner rounding dots
              if (!lN && !lW && lNW) { mctx.fillStyle = 'rgba(232,252,255,0.55)'; mctx.fillRect(dx, dy, 3, 3); }
              if (!lN && !lE && lNE) { mctx.fillStyle = 'rgba(232,252,255,0.55)'; mctx.fillRect(dx + tilePx - 3, dy, 3, 3); }
              if (!lS && !lW && lSW) { mctx.fillStyle = 'rgba(232,252,255,0.55)'; mctx.fillRect(dx, dy + tilePx - 3, 3, 3); }
              if (!lS && !lE && lSE) { mctx.fillStyle = 'rgba(232,252,255,0.55)'; mctx.fillRect(dx + tilePx - 3, dy + tilePx - 3, 3, 3); }
              if (!isEdge && !lNW && !lNE && !lSW && !lSE) {
                if (!zone.isOcean && zone.terrainStyle !== 'beach' && zone.terrainStyle !== 'coastal_meadow' && zone.terrainStyle !== 'archipelago' && rh > 0.945) lilyPads.push({ x: wxPx, y: wyPx, r: 8, flower: rh > 0.975 });
                else if (rh < 0.04) waterGlints.push({ x: wxPx, y: wyPx, ph: rh * 180 });
              }
            }
          } else if (b === 2) {
            // Smooth damp sand/earth rim shore (ZERO repeating tile grid!)
            const sDv = Math.round((hash2(gx, gy, seed + 503) - 0.5) * 6);
            const nearWater = getB(gx - 1, gy) === 1 || getB(gx + 1, gy) === 1 || getB(gx, gy - 1) === 1 || getB(gx, gy + 1) === 1;
            const dW = nearWater ? -16 : 0;
            mctx.fillStyle = `rgb(${226 + sDv + dW},${204 + sDv + dW},${148 + sDv + dW})`;
            mctx.fillRect(dx, dy, tilePx, tilePx);
            if (rh > 0.90) {
              const ox = Math.floor(hash2(gx + 5, gy + 2, seed) * 10) + 2;
              const oy = Math.floor(hash2(gx + 9, gy + 6, seed) * 10) + 2;
              mctx.fillStyle = 'rgba(176,142,88,0.42)';
              mctx.fillRect(dx + ox, dy + oy, 2, 1); mctx.fillRect(dx + ox + 3, dy + oy + 2, 2, 1);
            }
          } else if (b === 3) {
            // Smooth seamless dirt path (ZERO repeating grass/grid tile!)
            const pRgb = hexToRgb(zone.pathColor || '#ba9262');
            const pDv = Math.round((hash2(gx, gy, seed + 613) - 0.5) * 6);
            mctx.fillStyle = `rgb(${Math.max(0, Math.min(255, pRgb[0] + pDv))},${Math.max(0, Math.min(255, pRgb[1] + pDv))},${Math.max(0, Math.min(255, pRgb[2] + pDv))})`;
            mctx.fillRect(dx, dy, tilePx, tilePx);
            if (rh > 0.91) {
              const ox = Math.floor(hash2(gx + 2, gy + 8, seed) * 10) + 2;
              const oy = Math.floor(hash2(gx + 7, gy + 3, seed) * 10) + 2;
              mctx.fillStyle = 'rgba(65,48,32,0.22)';
              mctx.fillRect(dx + ox, dy + oy, 2, 2);
            }
          } else {
            // Seamless Smooth Biome Ground: ~90% calm flat tone (±2% micro-variation, ZERO repeating tile grid!), ~10% non-aligned soft details
            const baseRgbMap = {
              snow:   [223, 238, 247],
              sand:   [226, 204, 148],
              stone:  [120, 128, 138],
              meadow: [110, 166, 68],
              forest: [82, 138, 66]
            };
            let baseRgb = baseRgbMap[floorKey] || [110, 166, 68];
            const zSt = zone.terrainStyle;
            if (zSt === 'coastal_meadow' || zSt === 'forest_glade' || zSt === 'frost_foothills' || zSt === 'charred_canyon') {
              const nu = (gx + 0.5) / cols, nv = (gy + 0.5) / rows;
              const nWarp = (hash2(gx >> 1, gy >> 1, seed + 887) - 0.5) * 0.24;
              const mix = (a, b, f) => [
                Math.round(a[0] + (b[0] - a[0]) * f),
                Math.round(a[1] + (b[1] - a[1]) * f),
                Math.round(a[2] + (b[2] - a[2]) * f)
              ];
              if (zSt === 'coastal_meadow') baseRgb = mix([110, 166, 68], [226, 204, 148], Math.max(0, Math.min(1, nv + nWarp)));
              else if (zSt === 'forest_glade') baseRgb = mix([78, 134, 62], [122, 178, 76], Math.max(0, Math.min(1, nv + nWarp)));
              else if (zSt === 'frost_foothills') baseRgb = mix([120, 128, 138], [223, 238, 247], Math.max(0, Math.min(1, nu + nWarp)));
              else if (zSt === 'charred_canyon') baseRgb = mix([74, 58, 54], [176, 102, 56], Math.max(0, Math.min(1, nv + nWarp)));
            }
            const dv = Math.round((hash2(gx, gy, seed + 307) - 0.5) * 6); // subtle ±2% tone shift
            mctx.fillStyle = `rgb(${Math.max(0, Math.min(255, baseRgb[0] + dv))},${Math.max(0, Math.min(255, baseRgb[1] + dv))},${Math.max(0, Math.min(255, baseRgb[2] + dv))})`;
            mctx.fillRect(dx, dy, tilePx, tilePx);
            if (!zone.isCave && !zone.isOcean && rh > 0.90) {
              const ox = Math.floor(hash2(gx + 3, gy + 7, seed) * 10) + 2;
              const oy = Math.floor(hash2(gx + 11, gy + 2, seed) * 10) + 2;
              mctx.save();
              if (floorKey === 'snow') {
                // Soft pale-blue wind snow drift ripple
                mctx.globalAlpha = 0.45;
                mctx.fillStyle = '#c8dff0';
                mctx.fillRect(dx + ox, dy + oy, 5, 1);
                mctx.fillRect(dx + ox + 1, dy + oy + 1, 3, 1);
              } else if (floorKey === 'stone') {
                mctx.globalAlpha = 0.36;
                mctx.fillStyle = '#525a66';
                mctx.fillRect(dx + ox, dy + oy, 2, 2);
                mctx.fillRect(dx + ox + 3, dy + oy + 1, 1, 1);
              } else if (floorKey === 'sand') {
                mctx.globalAlpha = 0.38;
                mctx.fillStyle = '#c9a86c';
                mctx.fillRect(dx + ox, dy + oy, 3, 1);
                mctx.fillRect(dx + ox + 2, dy + oy + 2, 2, 1);
              } else {
                mctx.globalAlpha = 0.40;
                mctx.fillStyle = '#4a7d2b';
                mctx.fillRect(dx + ox, dy + oy, 1, 3);
                mctx.fillRect(dx + ox + 2, dy + oy + 1, 1, 2);
                mctx.fillRect(dx + ox + 4, dy + oy, 1, 3);
              }
              mctx.restore();
            }
            // 2.5D Elevation Cliffs & Stepped Natural Ramps (-2..+3)
            const eN = getE(gx, gy - 1), eS = getE(gx, gy + 1), eW = getE(gx - 1, gy), eE = getE(gx + 1, gy);
            const rHere = isRampCell(gx, gy);
            if (e > 0) {
              // Distinct elevation brightness/tint so tiers (+1, +2, +3) read immediately on grass/snow!
              if (!zone.isCave) {
                const tierAlpha = e === 1 ? 0.05 : e === 2 ? 0.11 : 0.17;
                mctx.fillStyle = (zone.terrainStyle === 'volcano' && e >= 3) ? 'rgba(255,140,80,0.14)' : `rgba(255,252,235,${tierAlpha})`;
                mctx.fillRect(dx, dy, tilePx, tilePx);
              }
              if (eS < e) {
                const drop = Math.max(1, Math.min(3, e - Math.max(0, eS)));
                if (rHere || isRampCell(gx, gy + 1)) {
                  const rCol = floorKey === 'snow' ? '#dcebf5' : floorKey === 'stone' ? '#8b939e' : '#c9a977';
                  const rH = Math.min(11, 5 + drop * 2);
                  mctx.fillStyle = rCol; mctx.fillRect(dx, dy + tilePx - rH, tilePx, rH);
                  mctx.fillStyle = 'rgba(20,16,12,0.28)';
                  for (let ry = tilePx - rH + 2; ry < tilePx; ry += 2) mctx.fillRect(dx, dy + ry, tilePx, 1);
                } else if (drop === 1) {
                  // Smooth 1-tier step-up bank: 2px bright lip + 6px sloped earth/grass bank (freely walkable!)
                  const bankCol = floorKey === 'snow' ? '#9bb9d1' : zone.terrainStyle === 'volcano' ? '#6c4438' : zone.terrainStyle === 'canyon' ? '#a6683a' : floorKey === 'sand' ? '#b8945c' : '#7b6248';
                  mctx.fillStyle = bankCol; mctx.fillRect(dx, dy + tilePx - 6, tilePx, 6);
                  mctx.fillStyle = 'rgba(255,255,245,0.26)'; mctx.fillRect(dx, dy + tilePx - 8, tilePx, 2);
                  mctx.fillStyle = 'rgba(24,18,12,0.18)'; mctx.fillRect(dx, dy + tilePx - 1, tilePx, 1);
                } else {
                  // Sheer 2.5D rock cliff (>= 2 tiers, 14-18px baked = ~28-36px world wall, dark strata + bright rim!)
                  const wallH = Math.min(18, 12 + drop * 2);
                  const cliffCol = floorKey === 'snow' ? '#5e7e99'
                    : zone.terrainStyle === 'volcano' ? '#4a2a22'
                    : zone.terrainStyle === 'canyon' ? '#7a4522'
                    : floorKey === 'sand' ? '#8c6b3d'
                    : floorKey === 'stone' ? '#4e5663'
                    : '#574230';
                  mctx.fillStyle = cliffCol; mctx.fillRect(dx, dy + tilePx - wallH, tilePx, wallH);
                  mctx.fillStyle = 'rgba(255,255,245,0.28)'; mctx.fillRect(dx, dy + tilePx - wallH, tilePx, 1);
                  mctx.fillStyle = 'rgba(24,16,12,0.26)';
                  mctx.fillRect(dx, dy + tilePx - Math.floor(wallH * 0.58), tilePx, 1);
                  mctx.fillRect(dx, dy + tilePx - Math.floor(wallH * 0.30), tilePx, 1);
                  mctx.fillStyle = 'rgba(18,12,8,0.34)'; mctx.fillRect(dx, dy + tilePx - 2, tilePx, 2);
                }
              }
              if (eN < e && !rHere) { mctx.fillStyle = floorKey === 'snow' ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,245,0.22)'; mctx.fillRect(dx, dy, tilePx, 2); }
              const sideBevel = floorKey === 'snow' ? 'rgba(92,126,154,0.16)' : 'rgba(42,30,20,0.16)';
              if (eW < e && !rHere) { mctx.fillStyle = sideBevel; mctx.fillRect(dx, dy, 1.5, tilePx); }
              if (eE < e && !rHere) { mctx.fillStyle = sideBevel; mctx.fillRect(dx + tilePx - 1.5, dy, 1.5, tilePx); }
              // Smooth 45° diagonal pixel bevels on exposed convex cliff corners!
              if (!rHere) {
                const cRgb = baseRgbMap[floorKey] || [110, 166, 68];
                mctx.fillStyle = `rgb(${cRgb[0]},${cRgb[1]},${cRgb[2]})`;
                if (eN < e && eW < e) { mctx.fillRect(dx, dy, 4, 2); mctx.fillRect(dx, dy + 2, 2, 2); }
                if (eN < e && eE < e) { mctx.fillRect(dx + tilePx - 4, dy, 4, 2); mctx.fillRect(dx + tilePx - 2, dy + 2, 2, 2); }
                if (eS < e && eW < e) { mctx.fillRect(dx, dy + tilePx - 2, 4, 2); mctx.fillRect(dx, dy + tilePx - 4, 2, 2); }
                if (eS < e && eE < e) { mctx.fillRect(dx + tilePx - 4, dy + tilePx - 2, 4, 2); mctx.fillRect(dx + tilePx - 2, dy + tilePx - 4, 2, 2); }
              }
            }
            // Drop shadow onto lower ground cell right below a sheer cliff
            if (eN > e && !isRampCell(gx, gy - 1) && !rHere) {
              const sDrop = Math.min(3, eN - e);
              mctx.fillStyle = `rgba(10,12,18,${(0.22 + sDrop * 0.06).toFixed(2)})`;
              mctx.fillRect(dx, dy, tilePx, Math.min(11, 5 + sDrop * 2));
            }
          }
          if (b === 1 && e <= -2 && !zone.isSky && !zone.isLava) {
            mctx.fillStyle = 'rgba(4,20,44,0.34)';
            mctx.fillRect(dx, dy, tilePx, tilePx);
          }
          if (glaze && !(zone.isSky && b === 1) && !(b === 1 && zone.isLava)) {
            mctx.fillStyle = glaze;
            mctx.fillRect(dx, dy, tilePx, tilePx);
          }
          // Smooth Neighbor Biome Color Blending within ~240px of open edges
          if (!zone.isCave && !zone.isSky && b !== 1) {
            const blendCellsX = Math.max(5, Math.round(240 / cellW));
            const blendCellsY = Math.max(5, Math.round(240 / cellH));
            const blendEdge = (dist, maxCells, nbId) => {
              if (!nbId || dist >= maxCells) return;
              const nz = window.KNG.ZONES[nbId];
              if (!nz || !nz.bg) return;
              const nRgb = hexToRgb(nz.bg);
              const al = ((maxCells - dist) / maxCells) * 0.36;
              mctx.fillStyle = `rgba(${nRgb[0]},${nRgb[1]},${nRgb[2]},${al.toFixed(2)})`;
              mctx.fillRect(dx, dy, tilePx, tilePx);
            };
            if (nb.north) blendEdge(gy, blendCellsY, nb.north);
            if (nb.south) blendEdge(rows - 1 - gy, blendCellsY, nb.south);
            if (nb.west) blendEdge(gx, blendCellsX, nb.west);
            if (nb.east) blendEdge(cols - 1 - gx, blendCellsX, nb.east);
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

    // Populate lightweight pre-baked Biome Decorative Props (35-55 non-colliding) & Ambient Wildlife (12-18)
    const decos = [], wildlife = [];
    const decoPool = zone.isCave ? ['stalagmite', 'quartz_cluster']
      : zone.terrainStyle === 'snow' ? ['quartz_cluster']
      : zone.terrainStyle === 'volcano' ? ['geo_vent', 'dino_bones']
      : (zone.terrainStyle === 'canyon' || zone.terrainStyle === 'red_canyon' || zone.terrainStyle === 'desert' || zone.terrainStyle === 'beach' || zone.terrainStyle === 'coral_coast') ? ['dino_bones', 'wildflowers']
      : zone.terrainStyle === 'swamp' ? ['shroom_stump', 'reeds']
      : (zone.terrainStyle === 'camp' || zone.terrainStyle === 'valley' || zone.terrainStyle === 'lake' || zone.terrainStyle === 'river') ? ['wildflowers', 'shroom_stump', 'reeds']
      : zone.terrainStyle === 'ruins' ? ['quartz_cluster', 'geo_vent']
      : ['wildflowers'];
    const decoTarget = zone.isOcean ? 10 : Math.min(54, Math.max(28, Math.round(zone.width / 120)));
    for (let i = 0; i < decoTarget * 3 && decos.length < decoTarget; i++) {
      const rx = hash2(i, 17, seed + 55), ry = hash2(i, 31, seed + 89);
      const wx = 180 + rx * Math.max(200, zone.width - 360);
      const wy = 180 + ry * Math.max(200, zone.height - 360);
      const gx = Math.max(0, Math.min(cols - 1, Math.floor(wx / cellW)));
      const gy = Math.max(0, Math.min(rows - 1, Math.floor(wy / cellH)));
      const b = biomeGrid[gy * cols + gx];
      if (b === 1) continue;
      let kind = decoPool[Math.floor(hash2(i, 47, seed + 13) * decoPool.length)];
      if (kind === 'reeds') {
        const nearW = getB(gx - 1, gy) === 1 || getB(gx + 1, gy) === 1 || getB(gx, gy - 1) === 1 || getB(gx, gy + 1) === 1 || b === 2;
        if (!nearW) kind = zone.terrainStyle === 'swamp' ? 'shroom_stump' : 'wildflowers';
      }
      decos.push({ kind, x: Math.round(wx), y: Math.round(wy), ph: rx * 6.28 });
    }
    if (!zone.isCave && !zone.isOcean && zone.terrainStyle !== 'snow' && zone.terrainStyle !== 'volcano') {
      const wildCount = 15;
      for (let i = 0; i < wildCount; i++) {
        const rx = hash2(i + 7, 73, seed + 313), ry = hash2(i + 13, 97, seed + 419);
        const wx = 260 + rx * Math.max(200, zone.width - 520);
        const wy = 260 + ry * Math.max(200, zone.height - 520);
        const isSwamp = zone.terrainStyle === 'swamp';
        const kind = isSwamp ? 'firefly' : (i % 3 === 0 ? 'bird' : i % 3 === 1 ? 'butterfly' : 'firefly');
        wildlife.push({ kind, x: wx, y: wy, homeX: wx, homeY: wy, ph: rx * 6.28, flyT: 0, flyVx: 0, flyVy: 0, color: i % 2 === 0 ? '#ffe066' : '#ff8be6' });
      }
    }

    const terrain = {
      canvas: mapC, cols, rows, cellW, cellH, elevGrid, biomeGrid, rampGrid, waterDepthGrid, hasDeepWaterTiles, lilyPads, waterGlints, decos, wildlife,
      isWater(wx, wy) {
        if (zone.isSky) return false;
        const gx = Math.max(0, Math.min(cols - 1, Math.floor(wx / cellW)));
        const gy = Math.max(0, Math.min(rows - 1, Math.floor(wy / cellH)));
        return biomeGrid[gy * cols + gx] === 1;
      },
      getWaterDepth(wx, wy) {
        if (zone.isSky || zone.isLava) return 0;
        const gx = Math.max(0, Math.min(cols - 1, Math.floor(wx / cellW)));
        const gy = Math.max(0, Math.min(rows - 1, Math.floor(wy / cellH)));
        return waterDepthGrid[gy * cols + gx] || 0;
      },
      isShallowWater(wx, wy) {
        return terrain.getWaterDepth(wx, wy) === 1;
      },
      isDeepWater(wx, wy) {
        return terrain.getWaterDepth(wx, wy) >= 2;
      },
      findNearestDeepWater(wx, wy, maxR) {
        if (zone.isSky || zone.isLava) return null;
        const mr = maxR || 600;
        const cgx = Math.max(0, Math.min(cols - 1, Math.floor(wx / cellW)));
        const cgy = Math.max(0, Math.min(rows - 1, Math.floor(wy / cellH)));
        const minDepth = hasDeepWaterTiles ? 2 : 1;
        const maxSteps = Math.max(1, Math.ceil(mr / Math.min(cellW, cellH)));
        for (let d = 0; d <= maxSteps; d++) {
          let best = null, bd = Infinity;
          for (let dy = -d; dy <= d; dy++) {
            const gy = cgy + dy; if (gy < 0 || gy >= rows) continue;
            for (let dx = -d; dx <= d; dx++) {
              if (Math.abs(dx) !== d && Math.abs(dy) !== d) continue;
              const gx = cgx + dx; if (gx < 0 || gx >= cols) continue;
              if (waterDepthGrid[gy * cols + gx] >= minDepth) {
                const tx = (gx + 0.5) * cellW, ty = (gy + 0.5) * cellH;
                const dist = Math.hypot(tx - wx, ty - wy);
                if (dist <= mr && dist < bd) { bd = dist; best = { x: tx, y: ty, depth: waterDepthGrid[gy * cols + gx] }; }
              }
            }
          }
          if (best) return best;
        }
        return null;
      },
      findNearestDryShore(wx, wy, maxR) {
        const mr = maxR || 260;
        const cgx = Math.max(0, Math.min(cols - 1, Math.floor(wx / cellW)));
        const cgy = Math.max(0, Math.min(rows - 1, Math.floor(wy / cellH)));
        const maxSteps = Math.max(1, Math.ceil(mr / Math.min(cellW, cellH)));
        for (let d = 0; d <= maxSteps; d++) {
          let best = null, bd = Infinity;
          for (let dy = -d; dy <= d; dy++) {
            const gy = cgy + dy; if (gy < 0 || gy >= rows) continue;
            for (let dx = -d; dx <= d; dx++) {
              if (Math.abs(dx) !== d && Math.abs(dy) !== d) continue;
              const gx = cgx + dx; if (gx < 0 || gx >= cols) continue;
              const b = biomeGrid[gy * cols + gx];
              if (b !== 1) {
                const tx = (gx + 0.5) * cellW, ty = (gy + 0.5) * cellH;
                const dist = Math.hypot(tx - wx, ty - wy);
                if (dist <= mr && dist < bd) { bd = dist; best = { x: tx, y: ty }; }
              }
            }
          }
          if (best) return best;
        }
        return null;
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
      },
      isRamp(wx, wy) {
        const gx = Math.max(0, Math.min(cols - 1, Math.floor(wx / cellW)));
        const gy = Math.max(0, Math.min(rows - 1, Math.floor(wy / cellH)));
        return rampGrid[gy * cols + gx] === 1;
      },
      isCliffBlocked(x0, y0, x1, y1) {
        if (zone.isSky || zone.isCave) return false;
        const gx0 = Math.max(0, Math.min(cols - 1, Math.floor(x0 / cellW)));
        const gy0 = Math.max(0, Math.min(rows - 1, Math.floor(y0 / cellH)));
        const gx1 = Math.max(0, Math.min(cols - 1, Math.floor(x1 / cellW)));
        const gy1 = Math.max(0, Math.min(rows - 1, Math.floor(y1 / cellH)));
        if (gx0 === gx1 && gy0 === gy1) return false;
        const e0 = elevGrid[gy0 * cols + gx0], e1 = elevGrid[gy1 * cols + gx1];
        if (e1 <= e0) return false; // Jumping/walking downhill always allowed (triggers ledgeDrop!)
        if (isSteppedMtnZone) {
          // v2.3.7: Trên 5 khu núi phân tầng, chặn leo vách dựng (kể cả +1 tầng) nếu không có bậc thang đá!
          return rampGrid[gy0 * cols + gx0] === 0 && rampGrid[gy1 * cols + gx1] === 0;
        }
        if (e1 - e0 < 2) return false;
        return rampGrid[gy0 * cols + gx0] === 0 && rampGrid[gy1 * cols + gx1] === 0;
      }
    };
    // v2.3.7: Đặt Vực Lặn Đáy Biển đúng vào vùng nước sâu thực tế (KHÔNG BAO GIỜ trên cát khô!)
    terrain.diveSpot = null;
    if (zone.canDive && !zone.isLava && !zone.isSky) {
      const prefX = zone.id === 'tropical_islands' ? zone.width * 0.28 : zone.width * 0.50;
      const prefY = zone.id === 'beach' ? zone.height * 0.78
        : zone.id === 'tropical_islands' ? zone.height * 0.66
        : zone.id === 'fresh_valley' ? zone.height * 0.50
        : zone.height * 0.52;
      let foundSpot = terrain.findNearestDeepWater(prefX, prefY, Math.max(zone.width, zone.height) * 0.6);
      if (!foundSpot) {
        for (let gy = 0; gy < rows && !foundSpot; gy++) {
          for (let gx = 0; gx < cols && !foundSpot; gx++) {
            if (waterDepthGrid[gy * cols + gx] >= 2) {
              foundSpot = { x: Math.round((gx + 0.5) * cellW), y: Math.round((gy + 0.5) * cellH) };
            }
          }
        }
      }
      if (foundSpot) terrain.diveSpot = { x: Math.round(foundSpot.x), y: Math.round(foundSpot.y) };
    }
    R.terrainCache[zone.id] = terrain;
    return terrain;
  };

  // ========= PRE-BAKED DEEP-SEA UNDERWATER FLOOR (Rippled sand, corals, kelp & abyss fissures) =========
  R.buildUnderwaterTerrain = function(zone) {
    if (R.underwaterCache[zone.id]) return R.underwaterCache[zone.id];
    const seed = (zone.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 19) + 77) & 65535;
    const cw = 640, ch = 640;
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const ctx = c.getContext('2d');
    const isAbyss = zone.id === 'deep_ocean';
    // Base depth gradient
    const g = ctx.createRadialGradient(cw / 2, ch / 2, 40, cw / 2, ch / 2, cw * 0.72);
    g.addColorStop(0, isAbyss ? '#0c3f5e' : '#1b7a9e');
    g.addColorStop(1, isAbyss ? '#041829' : '#0b4466');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    // Rippled sand dunes
    ctx.fillStyle = isAbyss ? 'rgba(30,90,120,0.22)' : 'rgba(138,212,219,0.18)';
    for (let y = 0; y < ch; y += 18) {
      for (let x = 0; x < cw; x += 28) {
        const wave = Math.sin(x * 0.04 + y * 0.02 + seed) * 5;
        ctx.fillRect(x, y + wave, 18, 4);
      }
    }
    // Bioluminescent abyss fissures
    ctx.strokeStyle = isAbyss ? 'rgba(0,247,255,0.42)' : 'rgba(72,219,251,0.24)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      let fx = ((seed * 37 + i * 113) % (cw - 80)) + 40;
      let fy = ((seed * 19 + i * 149) % (ch - 80)) + 40;
      ctx.beginPath(); ctx.moveTo(fx, fy);
      for (let s = 0; s < 5; s++) { fx += (Math.sin(seed + i + s * 2.1) * 32); fy += 24; ctx.lineTo(fx, fy); }
      ctx.stroke();
    }
    // Vibrant coral reefs
    const coralCols = ['#ff6b81', '#ff9f43', '#c56cf0', '#32ff7e', '#18dcff'];
    for (let i = 0; i < 42; i++) {
      const cx = ((seed * 13 + i * 97) % (cw - 40)) + 20;
      const cy = ((seed * 29 + i * 67) % (ch - 40)) + 20;
      ctx.fillStyle = coralCols[i % coralCols.length];
      ctx.fillRect(cx, cy, 8, 8); ctx.fillRect(cx - 4, cy + 4, 6, 6); ctx.fillRect(cx + 6, cy + 2, 5, 7);
    }
    // Kelp forest anchors (world coordinates)
    const kelp = [];
    for (let i = 0; i < 70; i++) {
      const kx = ((seed * 41 + i * 317) % (zone.width - 400)) + 200;
      const ky = ((seed * 53 + i * 251) % (zone.height - 400)) + 200;
      kelp.push({ x: kx, y: ky, h: 46 + (i % 4) * 14, col: i % 2 === 0 ? '#1e8449' : '#27ae60', ph: i * 0.7 });
    }
    const uwDecos = [], fish = [];
    const uwKinds = ['coral_reef', 'anemone', 'ship_debris'];
    for (let i = 0; i < 36; i++) {
      uwDecos.push({
        kind: uwKinds[i % 10 === 0 ? 2 : i % 2],
        x: ((seed * 29 + i * 271) % Math.max(400, zone.width - 440)) + 220,
        y: ((seed * 37 + i * 223) % Math.max(400, zone.height - 440)) + 220,
        ph: i * 0.9
      });
    }
    for (let i = 0; i < 20; i++) {
      fish.push({
        x: ((seed * 19 + i * 293) % Math.max(400, zone.width - 400)) + 200,
        y: ((seed * 43 + i * 241) % Math.max(400, zone.height - 400)) + 200,
        spd: 26 + (i % 4) * 10, dir: i % 2 === 0 ? 1 : -1, ph: i * 0.8,
        col: i % 3 === 0 ? '#ffd24d' : i % 3 === 1 ? '#5ef2ff' : '#ff8a65'
      });
    }
    const out = { canvas: c, kelp, uwDecos, fish };
    R.underwaterCache[zone.id] = out;
    return out;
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
  function makeCanvasSized(sz, fn) {
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; fn(ctx); return applyOutline32(c);
  }
  function px(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  // Reusable white hit-flash scratch canvas (100ms White Hit-Flash)
  const _flashCanvas = document.createElement('canvas');
  _flashCanvas.width = 64; _flashCanvas.height = 64;
  const _flashCtx = _flashCanvas.getContext('2d');
  function drawWithHitFlash(ctx, img, dx, dy, dw, dh, flashAlpha) {
    ctx.drawImage(img, dx, dy, dw, dh);
    if (flashAlpha > 0) {
      const w = img.width || 64, h = img.height || 64;
      if (_flashCanvas.width !== w || _flashCanvas.height !== h) { _flashCanvas.width = w; _flashCanvas.height = h; }
      _flashCtx.globalCompositeOperation = 'source-over';
      _flashCtx.clearRect(0, 0, w, h);
      _flashCtx.drawImage(img, 0, 0, w, h);
      _flashCtx.globalCompositeOperation = 'source-in';
      _flashCtx.fillStyle = '#ffffff';
      _flashCtx.fillRect(0, 0, w, h);
      _flashCtx.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.globalAlpha = Math.min(0.92, flashAlpha); ctx.drawImage(_flashCanvas, dx, dy, dw, dh); ctx.restore();
    }
  }

  R.bakeLooseStone = function() {
    if (R.sprites.loose_stone) return R.sprites.loose_stone;
    return (R.sprites.loose_stone = makeCanvas32(ctx => {
      // Cụm 3 viên cuội xám sáng viền tối sắc nét chuẩn ARK (0% shadowBlur, cache offscreen)
      ctx.imageSmoothingEnabled = false;
      // Bóng tiếp đất rõ gọn dưới cụm đá
      px(ctx, 4, 25, 24, 4, '#242b35');
      px(ctx, 7, 27, 18, 2, '#1b212a');
      // Viên trái (viền #1b212a, thân xám sáng -> trắng đỉnh)
      px(ctx, 5, 18, 10, 9, '#1b212a');
      px(ctx, 6, 19, 8, 7, '#6d7787');
      px(ctx, 6, 19, 7, 5, '#8c96a6');
      px(ctx, 7, 19, 5, 3, '#cfd8e3');
      px(ctx, 8, 19, 3, 2, '#eef4fc');
      // Viên phải (lớn hơn, nổi bật)
      px(ctx, 14, 14, 13, 12, '#1b212a');
      px(ctx, 15, 15, 11, 10, '#6d7787');
      px(ctx, 15, 15, 10, 7, '#8c96a6');
      px(ctx, 16, 15, 8, 5, '#a8b3c4');
      px(ctx, 16, 15, 6, 3, '#cfd8e3');
      px(ctx, 17, 15, 4, 2, '#eef4fc');
      px(ctx, 22, 21, 3, 3, '#576170');
      // Viên nhỏ phía trước
      px(ctx, 10, 21, 9, 7, '#1b212a');
      px(ctx, 11, 22, 7, 5, '#8c96a6');
      px(ctx, 11, 22, 6, 3, '#cfd8e3');
      px(ctx, 12, 22, 3, 1, '#eef4fc');
    }));
  };

  R.bakeTree = function(kind) {
    if (kind === 'loose_stone') return R.bakeLooseStone();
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
        for (const bx of [8, 15, 22]) {
          px(ctx, bx, 6, 3, 24, '#3d8f40'); px(ctx, bx, 6, 1, 24, '#79d962');
          px(ctx, bx, 12, 3, 1, '#265c29'); px(ctx, bx, 19, 3, 1, '#265c29');
          px(ctx, bx - 3, 8, 5, 2, '#6ad15a'); px(ctx, bx + 2, 13, 4, 2, '#57ba4c');
        }
      } else if (kind === 'palm') {
        px(ctx, 14, 14, 4, 16, '#8f6236'); px(ctx, 4, 8, 12, 4, '#2da847'); px(ctx, 16, 7, 12, 4, '#38bf54'); px(ctx, 13, 13, 3, 3, '#6b4223');
      } else if (kind === 'sulfur') {
        // Jagged ochre-amber volcanic sulfur mound
        px(ctx, 5, 21, 22, 7, '#6b5724'); px(ctx, 7, 17, 18, 6, '#9e852c');
        px(ctx, 10, 12, 12, 7, '#ccb035'); px(ctx, 12, 9, 7, 5, '#edd447');
        px(ctx, 14, 10, 3, 3, '#fff59e'); px(ctx, 20, 19, 4, 4, '#edd447'); px(ctx, 9, 20, 4, 3, '#fff59e');
      } else if (kind === 'metal_node') {
        // Dark slate boulder cluster with gleaming bronze/silver iron ore veins
        px(ctx, 4, 21, 9, 7, '#3d4654'); px(ctx, 5, 19, 7, 3, '#586375');
        px(ctx, 9, 15, 15, 13, '#3d4654'); px(ctx, 11, 11, 11, 6, '#586375'); px(ctx, 14, 9, 7, 3, '#6f7c91');
        px(ctx, 20, 20, 8, 8, '#46505e'); px(ctx, 22, 18, 5, 3, '#687587');
        // Diagonal metallic veins
        px(ctx, 12, 14, 3, 2, '#d49b4b'); px(ctx, 14, 16, 3, 2, '#ffd27d'); px(ctx, 16, 18, 3, 2, '#d49b4b');
        px(ctx, 18, 12, 3, 2, '#c8dce8'); px(ctx, 19, 14, 2, 2, '#ffd27d'); px(ctx, 8, 22, 3, 2, '#c8dce8');
        px(ctx, 22, 22, 3, 2, '#ffd27d');
      } else if (kind === 'crystal_node') {
        // Sharp pointed faceted crystal cluster rising from dark stone base
        px(ctx, 6, 22, 20, 6, '#2e3847'); px(ctx, 9, 20, 14, 4, '#435166');
        // Left spire
        px(ctx, 7, 15, 4, 8, '#2384a8'); px(ctx, 8, 12, 3, 5, '#4be0ff'); px(ctx, 9, 10, 1, 3, '#e0fcff');
        // Center main spire
        px(ctx, 13, 10, 6, 13, '#2a6f9e'); px(ctx, 14, 7, 4, 14, '#4be0ff'); px(ctx, 15, 4, 2, 12, '#a8f7ff'); px(ctx, 15, 3, 1, 4, '#ffffff');
        // Right spire
        px(ctx, 20, 14, 4, 9, '#2384a8'); px(ctx, 21, 11, 3, 5, '#4be0ff'); px(ctx, 22, 9, 1, 3, '#e0fcff');
      } else if (kind === 'obsidian_node') {
        // Glossy volcanic black-violet obsidian glass shards
        px(ctx, 6, 22, 20, 6, '#1a1426');
        px(ctx, 7, 15, 5, 9, '#2f2442'); px(ctx, 8, 12, 3, 4, '#58427a');
        px(ctx, 12, 9, 8, 15, '#1a1426'); px(ctx, 13, 7, 5, 13, '#2f2442'); px(ctx, 14, 5, 2, 9, '#58427a'); px(ctx, 15, 5, 1, 5, '#9a7ec9');
        px(ctx, 20, 14, 5, 9, '#2f2442'); px(ctx, 22, 11, 2, 5, '#9a7ec9');
      } else if (kind === 'ruin_scrap' || kind === 'alloy') {
        // Angled rusted ancient steel girder + riveted tech crate + cyan circuit strip
        px(ctx, 5, 19, 22, 9, '#3a4757'); px(ctx, 6, 17, 20, 4, '#495a6e');
        px(ctx, 8, 12, 15, 6, '#6e849e'); px(ctx, 9, 10, 12, 3, '#89a0ba');
        // Rusted I-beam diagonal
        px(ctx, 10, 18, 10, 2, '#7d4329'); px(ctx, 7, 22, 6, 3, '#7d4329'); px(ctx, 19, 19, 5, 4, '#6e3a24');
        // Rivets & glowing circuit strip
        px(ctx, 7, 20, 1, 1, '#b8c7d9'); px(ctx, 24, 20, 1, 1, '#b8c7d9');
        px(ctx, 11, 14, 7, 2, '#132838'); px(ctx, 12, 14, 5, 2, '#2ae8ff');
      } else if (kind === 'bush') {
        // Lush rounded berry & fiber bush
        px(ctx, 6, 17, 20, 10, '#1e5c2c'); px(ctx, 5, 15, 22, 9, '#256e35');
        px(ctx, 7, 11, 18, 9, '#369647'); px(ctx, 10, 9, 12, 6, '#56bd5e');
        px(ctx, 9, 16, 3, 3, '#e83845'); px(ctx, 10, 16, 1, 1, '#ff9aa8');
        px(ctx, 16, 13, 3, 3, '#e83845'); px(ctx, 17, 13, 1, 1, '#ff9aa8');
        px(ctx, 20, 18, 3, 3, '#d6336c'); px(ctx, 13, 20, 2, 2, '#ff758f');
      } else if (kind === 'bush_snow') {
        // Winter pine-teal berry bush dusted with crisp snow caps
        px(ctx, 6, 17, 20, 10, '#1a3e45'); px(ctx, 5, 15, 22, 9, '#255359');
        px(ctx, 7, 11, 18, 9, '#356c70');
        px(ctx, 10, 9, 12, 4, '#dceef7'); px(ctx, 12, 8, 8, 2, '#f4fbff');
        px(ctx, 6, 14, 5, 2, '#dceef7'); px(ctx, 21, 14, 5, 2, '#dceef7');
        px(ctx, 9, 17, 3, 3, '#cf3a4f'); px(ctx, 10, 17, 1, 1, '#ffe8ee');
        px(ctx, 17, 14, 3, 3, '#cf3a4f'); px(ctx, 18, 14, 1, 1, '#ffe8ee');
        px(ctx, 20, 19, 2, 2, '#88dfff');
      } else if (kind === 'moss_log') {
        // Rounded horizontal fallen mossy log w/ end ring
        px(ctx, 3, 18, 26, 9, '#4f331c'); px(ctx, 4, 17, 23, 5, '#6e492c'); px(ctx, 5, 17, 21, 2, '#8a5d3b');
        px(ctx, 24, 19, 4, 6, '#a67953'); px(ctx, 25, 21, 2, 2, '#4a2f1a'); // hollow ring
        px(ctx, 6, 15, 7, 3, '#3da852'); px(ctx, 15, 16, 6, 2, '#54c762');
      } else if (kind === 'glow_shroom') {
        px(ctx, 10, 20, 3, 7, '#e8e0cf'); px(ctx, 7, 15, 9, 5, '#29b8d9'); px(ctx, 8, 14, 7, 3, '#4ee6ff'); px(ctx, 9, 15, 2, 2, '#d6fbff');
        px(ctx, 19, 21, 3, 6, '#e8e0cf'); px(ctx, 17, 17, 7, 4, '#9b4ad9'); px(ctx, 18, 16, 5, 2, '#c46bff'); px(ctx, 19, 17, 2, 2, '#f5d9ff');
      } else if (kind === 'rock' || kind === 'vine_rock') {
        // Natural multi-faceted boulder cluster (3 overlapping stones, cracks, subtle moss at BASE ONLY!)
        px(ctx, 3, 21, 8, 7, '#4f5866'); px(ctx, 4, 19, 6, 3, '#6e798a');
        px(ctx, 9, 15, 15, 13, '#4f5866'); px(ctx, 10, 12, 13, 10, '#6e798a');
        px(ctx, 12, 10, 9, 6, '#929eb0'); px(ctx, 13, 11, 5, 3, '#bcc7d6');
        px(ctx, 21, 20, 8, 8, '#4f5866'); px(ctx, 22, 18, 6, 4, '#6e798a'); px(ctx, 23, 18, 3, 2, '#929eb0');
        // Diagonal fracture crack
        px(ctx, 15, 16, 1, 3, '#383f4a'); px(ctx, 16, 19, 1, 3, '#383f4a'); px(ctx, 17, 21, 2, 1, '#383f4a');
        // Subtle moss flecks ONLY along bottom base (never green spots on top!)
        if (kind === 'vine_rock') {
          px(ctx, 8, 25, 4, 3, '#387d43'); px(ctx, 12, 26, 3, 2, '#4ea358'); px(ctx, 21, 26, 4, 2, '#387d43');
        } else {
          px(ctx, 9, 26, 3, 2, '#3d5940'); px(ctx, 22, 26, 2, 2, '#3d5940');
        }
      } else if (kind === 'tall_grass') {
        px(ctx, 9, 21, 2, 7, '#2f7a3c'); px(ctx, 13, 16, 2, 12, '#3fa34d'); px(ctx, 17, 18, 2, 10, '#4bb858'); px(ctx, 21, 22, 2, 6, '#368c43');
        px(ctx, 12, 15, 2, 2, '#73d970'); px(ctx, 18, 17, 1, 2, '#73d970');
      } else {
        // Fallback natural boulder
        px(ctx, 6, 19, 20, 9, '#4f5866'); px(ctx, 9, 13, 14, 9, '#6e798a'); px(ctx, 11, 12, 8, 5, '#929eb0');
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

  R.bakeHero = function(hero, dir, frame) {
    const d = dir || 'down', f = (frame || 0) % 4;
    const key = `hero_${hero.id}_${d}_${f}`;
    if (R.sprites[key]) return R.sprites[key];
    return (R.sprites[key] = makeCanvas32(ctx => {
      const legA = [0, -2, 0, 2][f], legB = [0, 2, 0, -2][f];
      const cape = hero.capeColor || '#264673', col = hero.color, acc = hero.accent;
      if (d === 'up') {
        px(ctx, 11, 24 + Math.max(0, legA), 4, 5, '#2b2d38'); px(ctx, 17, 24 + Math.max(0, legB), 4, 5, '#2b2d38');
        px(ctx, 10, 14, 12, 11, col);
        px(ctx, 8, 14, 16, 12, cape); // back cape
        px(ctx, 11, 15, 10, 7, '#5a432d'); px(ctx, 12, 16, 8, 2, acc); // backpack
        px(ctx, 10, 5, 12, 10, '#3a2b22'); // back hair/helmet
        px(ctx, 9, 3, 14, 5, acc);
      } else if (d === 'left' || d === 'right') {
        const flip = d === 'left';
        if (flip) { ctx.translate(32, 0); ctx.scale(-1, 1); }
        px(ctx, 10 + legA, 24, 4, 5, '#2b2d38'); px(ctx, 16 + legB, 24, 4, 5, '#2b2d38');
        px(ctx, 8, 14, 5, 10, cape); // trailing cape
        px(ctx, 11, 14, 10, 11, col); px(ctx, 15, 15, 5, 3, acc);
        px(ctx, 11, 5, 11, 10, '#f5d0a9');
        px(ctx, 18, 9, 2, 2, '#14141c');
        px(ctx, 9, 3, 13, 5, acc);
      } else {
        px(ctx, 9, 13, 14, 12, cape);
        px(ctx, 11, 24 + Math.max(0, legA), 4, 5, '#2b2d38'); px(ctx, 17, 24 + Math.max(0, legB), 4, 5, '#2b2d38');
        px(ctx, 10, 14, 12, 11, col); px(ctx, 12, 15, 8, 3, acc);
        px(ctx, 10, 5, 12, 10, '#f5d0a9'); px(ctx, 12, 10, 2, 2, '#14141c'); px(ctx, 18, 10, 2, 2, '#14141c');
        px(ctx, 9, 3, 14, 5, acc);
      }
    }));
  };

  // Multi-frame 4-Direction HD Creature Sprite Generator (48x48 / 64x64 w/ 1px outline & separated limbs)
  function darkenHex(h, f) {
    const rgb = hexToRgb(h);
    return `rgb(${Math.max(0, Math.round(rgb[0] * f))},${Math.max(0, Math.round(rgb[1] * f))},${Math.max(0, Math.round(rgb[2] * f))})`;
  }
  R.bakeCreature4Dir = function(spec, dir, frame) {
    const d = dir || 'right', f = (frame || 0) % 4;
    const isLarge = (spec.sizeTier || 2) >= 3 || spec.shape === 'kraken';
    const sz = isLarge ? 64 : 48;
    const key = `cr4_${spec.id}_${d}_${f}`;
    if (R.sprites[key]) return R.sprites[key];

    const c = makeCanvasSized(sz, ctx => {
      const k = sz / 48; // uniform scale factor (1.0 for 48px, 1.333 for 64px)
      const col = spec.color || '#6ba882', colD = darkenHex(col, 0.72), colL = darkenHex(col, 1.18);
      const acc = spec.accent || '#ffe169', eye = spec.mecha ? '#00f7ff' : '#121218', s = spec.shape;
      const stride = [0, 3, 0, -3][f];
      const wingY = [-7, -2, 6, 1][f];
      const tailWag = [-2, 0, 2, 0][f];
      const flip = d === 'left';
      if (flip) { ctx.translate(sz, 0); ctx.scale(-1, 1); }

      const P = (x, y, w, h, cl) => px(ctx, x * k, y * k, w * k, h * k, cl);

      if (s === 'kraken') {
        // Leviathan Kraken: domed abyssal mantle, glowing eyes, 6 animated undulating tentacles
        for (let i = 0; i < 6; i++) {
          const tx = 8 + i * 5.5;
          const sway = Math.sin((f * Math.PI / 2) + i * 1.1) * 3.5;
          P(tx, 26, 4, 8, colD);
          P(tx + sway * 0.6, 33, 3.5, 7, col);
          P(tx + sway, 39, 2.5, 5, acc);
        }
        P(10, 8, 28, 20, col);
        P(13, 6, 22, 6, colL);
        P(14, 10, 6, 3, acc); P(28, 12, 5, 3, acc); // biolum spots
        if (d !== 'up') {
          P(15, 20, 4, 4, '#081826'); P(16, 21, 2, 2, '#36f5ff');
          P(29, 20, 4, 4, '#081826'); P(30, 21, 2, 2, '#36f5ff');
        }
        return;
      }

      if (d === 'down' || d === 'up') {
        const isUp = d === 'up';
        if (s === 'bird') {
          P(4, 16 + wingY * 0.8, 15, 9, col); P(29, 16 + wingY * 0.8, 15, 9, col);
          P(6, 18 + wingY * 0.8, 11, 3, acc); P(31, 18 + wingY * 0.8, 11, 3, acc);
          P(18, 15, 12, 16, col); P(19, 8, 10, 9, colL);
          if (!isUp) { P(20, 11, 2, 2, eye); P(26, 11, 2, 2, eye); P(22, 14, 4, 3, acc); }
          else { P(21, 29, 6, 6, acc); }
          P(19, 31 + stride * 0.4, 3, 5, colD); P(26, 31 - stride * 0.4, 3, 5, colD);
        } else if (s === 'crab') {
          P(11, 17, 26, 16, col); P(14, 15, 20, 5, colL);
          P(4, 11 + stride * 0.5, 7, 9, acc); P(37, 11 - stride * 0.5, 7, 9, acc);
          P(7, 26, 4, 7, colD); P(37, 26, 4, 7, colD);
          if (!isUp) { P(16, 20, 3, 3, eye); P(29, 20, 3, 3, eye); }
          else { P(21, 30 + tailWag * 0.5, 6, 8, acc); }
        } else if (s === 'aqua') {
          P(14, 12, 20, 22, col); P(17, 14, 14, 16, colL);
          P(6, 20 + stride * 0.4, 8, 6, acc); P(34, 20 - stride * 0.4, 8, 6, acc);
          if (isUp) P(20, 32 + tailWag, 8, 9, colD);
          else { P(17, 15, 3, 3, eye); P(28, 15, 3, 3, eye); P(18, 22, 12, 3, '#fff'); }
        } else {
          // Land Dino/Mammal front/back
          const wide = (s === 'trike' || s === 'mammoth' || s === 'stego' || s === 'rex');
          const bw = wide ? 22 : 16, bx = (48 - bw) / 2;
          P(bx, 17, bw, 16, col);
          P(bx + 2, 16, bw - 4, 5, isUp ? acc : colL);
          // Legs
          P(bx + 1, 31 + Math.max(0, stride), 5, 9, colD);
          P(bx + bw - 6, 31 + Math.max(0, -stride), 5, 9, colD);
          // Head / Tail
          if (isUp) {
            P(21 + tailWag, 29, 6, 12, col);
            P(22 + tailWag, 31, 4, 4, acc);
            if (s === 'stego' || s === 'rex') { P(22, 14, 4, 6, acc); P(22, 21, 4, 5, acc); }
          } else {
            P(bx + 1, 8, bw - 2, 12, col);
            if (s === 'trike') { P(bx - 3, 7, bw + 6, 6, acc); }
            if (s === 'mammoth') { P(bx - 1, 16, 4, 8, acc); P(bx + bw - 3, 16, 4, 8, acc); P(21, 16, 6, 10, colD); }
            P(bx + 4, 12, 3, 3, eye); P(bx + bw - 7, 12, 3, 3, eye);
            if (s === 'rex') { P(bx + 5, 17, bw - 10, 2, '#f5f0e0'); }
          }
        }
        return;
      }

      // Side Profile (right; left is horizontally mirrored)
      if (s === 'rex' || s === 'raptor') {
        const big = s === 'rex';
        // Tail
        P(3, (big ? 22 : 24) + tailWag * 0.6, 13, big ? 7 : 5, colD);
        // Back leg
        P(17 - stride, 30, 5, 11, colD);
        // Torso
        P(14, big ? 16 : 19, big ? 17 : 15, big ? 15 : 12, col);
        P(16, 25, big ? 12 : 10, 4, acc);
        // Spine plates / Mecha trim
        if (spec.mecha || big) { P(17, big ? 13 : 16, 4, 4, acc); P(23, big ? 13 : 16, 4, 4, acc); }
        // Front leg
        P(22 + stride, 30, 5, 11, col);
        // Tiny arms
        P(28, 23, 5, 3, colD);
        // Head + Jaw
        P(big ? 25 : 23, big ? 6 : 10, big ? 17 : 15, big ? 12 : 9, col);
        P(big ? 28 : 26, big ? 14 : 16, big ? 12 : 10, 3, colD);
        P(big ? 33 : 31, big ? 9 : 12, 3, 3, eye);
        P(big ? 33 : 31, big ? 15 : 17, 6, 2, '#fff');
      } else if (s === 'trike' || s === 'stego' || s === 'mammoth') {
        P(4, 24 + tailWag * 0.4, 7, 4, colD);
        P(12 - stride, 31, 6, 10, colD); P(26 + stride, 31, 6, 10, colD);
        P(9, 17, 26, 16, col);
        P(13, 18, 18, 4, colL);
        if (s === 'stego') {
          for (let i = 0; i < 4; i++) P(11 + i * 5.5, 11, 4, 7, acc);
        }
        P(16 + stride, 31, 6, 10, col); P(30 - stride, 31, 6, 10, col);
        P(31, 14, 12, 14, col);
        if (s === 'trike') { P(29, 11, 6, 9, acc); P(40, 15, 6, 3, acc); P(39, 19, 5, 2, acc); }
        if (s === 'mammoth') { P(39, 22, 5, 9, acc); P(35, 24, 5, 12, colD); }
        P(37, 18, 3, 3, eye);
      } else if (s === 'aqua') {
        P(2, 20 + tailWag, 10, 8, colD); P(4, 18 + tailWag, 6, 3, acc);
        P(11, 17, 27, 13, col); P(14, 25, 20, 4, acc);
        P(21, 12, 7, 6, colD); // dorsal fin
        P(18 + stride * 0.4, 28, 7, 5, colD);
        P(33, 20, 3, 3, eye);
      } else if (s === 'crab') {
        P(10, 19, 26, 14, col); P(13, 17, 20, 4, colL);
        P(32, 13 + stride * 0.4, 11, 8, acc); // claw
        P(12 - stride * 0.5, 31, 4, 8, colD); P(20 + stride * 0.5, 31, 4, 8, colD); P(28 - stride * 0.5, 31, 4, 8, colD);
        P(4, 14 + tailWag, 7, 12, acc); // stinger tail
        P(30, 21, 3, 3, eye);
      } else if (s === 'bird') {
        P(6, 20, 10, 6, colD); // tail feathers
        P(15, 18, 16, 12, col); P(17, 25, 11, 4, colL);
        P(13, 14 + wingY, 17, 9, acc); // animated wing flap
        P(15, 12 + wingY, 13, 5, col);
        P(29, 12, 10, 9, col); P(38, 15, 7, 4, acc); // beak
        P(33, 14, 3, 3, eye);
        P(20 + stride * 0.3, 30, 3, 5, colD); P(25 - stride * 0.3, 30, 3, 5, colD);
      } else {
        // Quad mammal (sabertooth, elk, beaver, etc.)
        P(4, 22 + tailWag * 0.6, 8, 4, colD);
        P(12 - stride, 30, 4, 11, colD); P(26 + stride, 30, 4, 11, colD);
        P(10, 20, 22, 12, col); P(13, 28, 15, 3, acc);
        P(16 + stride, 30, 4, 11, col); P(29 - stride, 30, 4, 11, col);
        P(29, 13, 12, 11, col); P(36, 16, 3, 3, eye);
        P(38, 22, 2, 4, acc); // tusk / fang
      }
    });
    return (R.sprites[key] = c);
  };

  R.bakeCreature = function(spec) {
    return R.bakeCreature4Dir(spec, 'right', 0);
  };

  R.drawHeroAvatar = function(canvas, hero) {
    if (!canvas || !hero) return;
    const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height); g.addColorStop(0, hero.color); g.addColorStop(1, '#141a26');
    ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const ext = hero.spriteKey && R.assets[hero.spriteKey];
    if (ext && ext.complete && ext.naturalWidth >= 64) ctx.drawImage(ext, 0, 0, 16, 16, 4, 6, 48, 48);
    else ctx.drawImage(R.bakeHero(hero, 'down', 0), 2, 0, 28, 26, 2, 2, 52, 52);
  };

  // Transparent HD Pixel Art Lily Pad (ZERO solid green square background!)
  R.bakeLilyPad = function(hasFlower) {
    const key = hasFlower ? 'lily_fl' : 'lily_plain';
    if (R.sprites[key]) return R.sprites[key];
    return (R.sprites[key] = makeCanvasSized(24, ctx => {
      // Base pad + V-notch + lighter veins
      ctx.fillStyle = '#2d8f4e';
      ctx.beginPath(); ctx.ellipse(12, 12, 8.5, 6.5, 0, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(12, 12); ctx.closePath(); ctx.fill();
      px(ctx, 8, 9, 6, 3, '#4bc268'); px(ctx, 7, 13, 5, 2, '#1f6e3a');
      if (hasFlower) {
        px(ctx, 9, 7, 6, 5, '#ff8cb8'); px(ctx, 10, 6, 4, 6, '#ffc2dc'); px(ctx, 11, 8, 2, 2, '#ffe545');
      }
    }));
  };

  function drawShadow(ctx, x, y, rx, ry, a) {
    const alpha = a !== undefined ? a : 0.34;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(1, Math.max(0.18, ry / Math.max(1, rx)));
    const g = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
    g.addColorStop(0, `rgba(15,12,20,${alpha})`);
    g.addColorStop(0.65, `rgba(15,12,20,${alpha * 0.55})`);
    g.addColorStop(1, 'rgba(15,12,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  const _decoCache = {};
  R.bakeDeco = function(kind) {
    if (_decoCache[kind]) return _decoCache[kind];
    const c = makeCanvas32(ctx => {
      if (kind === 'wildflowers') {
        px(ctx, 8, 22, 2, 5, '#3b8c3b'); px(ctx, 7, 19, 4, 4, '#ffe066'); px(ctx, 8, 20, 2, 2, '#ff9800');
        px(ctx, 16, 20, 2, 7, '#3b8c3b'); px(ctx, 14, 17, 6, 4, '#ff77aa'); px(ctx, 16, 18, 2, 2, '#fff5a0');
        px(ctx, 23, 23, 2, 4, '#3b8c3b'); px(ctx, 21, 20, 5, 4, '#7cd8ff'); px(ctx, 23, 21, 2, 2, '#ffffff');
      } else if (kind === 'shroom_stump') {
        px(ctx, 8, 18, 16, 9, '#5e3d24'); px(ctx, 9, 16, 14, 4, '#8f623d');
        px(ctx, 6, 15, 6, 4, '#4ee6ff'); px(ctx, 19, 14, 7, 4, '#c46bff'); px(ctx, 12, 22, 4, 3, '#ff6b81');
      } else if (kind === 'reeds') {
        for (const ox of [8, 14, 20, 24]) {
          px(ctx, ox, 9 + (ox % 3) * 2, 2, 18 - (ox % 3) * 2, '#5e8c45');
          px(ctx, ox - 1, 8 + (ox % 3) * 2, 4, 5, '#7a4b2a');
        }
      } else if (kind === 'stalagmite') {
        px(ctx, 11, 10, 10, 18, '#4a4e59'); px(ctx, 13, 6, 6, 18, '#656c7a'); px(ctx, 15, 4, 2, 12, '#8b94a6');
        px(ctx, 6, 19, 6, 9, '#3e424d'); px(ctx, 20, 18, 6, 10, '#3e424d');
      } else if (kind === 'quartz_cluster') {
        px(ctx, 10, 12, 7, 15, '#5ad2f4'); px(ctx, 11, 10, 4, 12, '#b8f5ff');
        px(ctx, 18, 16, 6, 11, '#b16dff'); px(ctx, 19, 14, 3, 8, '#edd6ff');
        px(ctx, 6, 20, 5, 7, '#35a9db');
      } else if (kind === 'dino_bones') {
        px(ctx, 4, 20, 24, 3, '#e8e2d5');
        for (const ox of [7, 12, 17, 22]) { px(ctx, ox, 13, 2, 8, '#dcd4c4'); px(ctx, ox + 1, 12, 2, 2, '#f5f1e6'); }
        px(ctx, 21, 16, 7, 6, '#e8e2d5'); px(ctx, 25, 18, 2, 2, '#3b362e');
      } else if (kind === 'geo_vent') {
        px(ctx, 6, 19, 20, 8, '#362320'); px(ctx, 8, 16, 16, 6, '#4f2f29');
        px(ctx, 11, 17, 10, 4, '#ff5e1a'); px(ctx, 13, 18, 6, 2, '#ffe066');
      } else if (kind === 'ice_spire') {
        px(ctx, 12, 6, 8, 22, '#62c4f0'); px(ctx, 14, 4, 4, 16, '#ccf4ff');
        px(ctx, 7, 16, 6, 12, '#4ea9d6'); px(ctx, 20, 14, 6, 14, '#7fd6ff');
      } else if (kind === 'coral_reef') {
        px(ctx, 8, 15, 7, 12, '#ff6b81'); px(ctx, 6, 12, 5, 8, '#ff9aa8');
        px(ctx, 16, 13, 8, 14, '#ff9f43'); px(ctx, 19, 10, 5, 8, '#ffe066');
        px(ctx, 12, 20, 6, 7, '#c56cf0');
      } else if (kind === 'anemone') {
        px(ctx, 9, 21, 14, 6, '#7b4397');
        for (const ox of [9, 13, 17, 21]) { px(ctx, ox, 13 + (ox % 2) * 2, 2, 9, '#f368e0'); px(ctx, ox, 12 + (ox % 2) * 2, 2, 2, '#ffeaa7'); }
      } else if (kind === 'ship_debris') {
        px(ctx, 4, 20, 24, 6, '#5e422c'); px(ctx, 6, 18, 18, 3, '#78563a');
        px(ctx, 15, 10, 3, 12, '#47301e'); px(ctx, 11, 12, 11, 2, '#99a8b8');
      }
    });
    _decoCache[kind] = c;
    return c;
  };

  // Native 10-tier camp buildings handled directly in drawStructure (prevents Array.prototype.sort monkey-patch!)
  R._campV2HookInstalled = true;
  R._worldRenderWrapped180 = true;

  // Hoisted module-scope lookup sets & zero-allocation Y-sort pool (120-240FPS+ zero GC)
  const _treeKindSet = new Set(['pine','oak','autumn','sakura','willow','bamboo','palm','big_green','big_snow','dead_tree','moss_log']);
  const _bushKindSet = new Set(['bush','tall_grass','glow_shroom']);
  const _mineralTypeMap = {
    rock: 'stone', vine_rock: 'stone', metal_node: 'iron_ore',
    crystal_node: 'crystal', obsidian_node: 'obsidian', sulfur: 'lava_stone',
    ruin_scrap: 'aether', alloy: 'aether'
  };
  const _tallStructSet = new Set(['tent','main_house','forge','workbench','vault','incubator','stone_gate','ancient_arena','crystal_mine','sky_observatory','bio_hatchery','cryo_depot','mecha_foundry','beacon_tower','merchant_shop','abandoned_lab','broken_antenna']);
  const _smallPropSet = new Set(['rock','vine_rock','loose_stone','metal_node','crystal_node','obsidian_node','ruin_scrap','alloy','sulfur','moss_log','glow_shroom','bush','tall_grass']);
  const _swayableSet = new Set(['pine','autumn','sakura','willow','palm','oak','big_green']);
  const _drawPool = [];
  const _mineralScratch = { x: 0, y: 0, kind: '', hp: 0, maxHp: 0, seed: 0, border: false, shakeT: 0, falling: null, regrowAt: 0, type: 'stone' };
  function cmpDrawY(a, b) { return a.y - b.y; }
  function drawEmoteBubble(ctx, x, y, em) {
    if (!em || (em.until && em.until < Date.now())) return;
    const lbl = `${em.icon || ''} ${em.text || ''}`.trim();
    ctx.save();
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    const tw = Math.max(44, ctx.measureText(lbl).width + 14);
    const bx = x - tw / 2, by = y - 24;
    ctx.fillStyle = 'rgba(20,26,38,0.92)'; ctx.strokeStyle = '#ffe169'; ctx.lineWidth = 1.6;
    ctx.fillRect(bx, by, tw, 20); ctx.strokeRect(bx, by, tw, 20);
    ctx.fillStyle = '#fff5cc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lbl, x, by + 10);
    ctx.restore();
  }

  function drawStructure(ctx, st, t, campLevels, state) {
    if (window.KNG.ArkVisualV213 && window.KNG.ArkVisualV213.drawStructure && window.KNG.ArkVisualV213.drawStructure(ctx, st, t, campLevels, state)) {
      return;
    }
    if (window.KNG.CampBuildingModels && window.KNG.CampBuildingModels.has(st.type)) {
      return window.KNG.CampBuildingModels.drawBuilding(ctx, st, t, campLevels, state);
    }
    const x = st.x, y = st.y;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (st.type === 'ancient_arena') {
      drawShadow(ctx, x, y + 24, 118, 44, 0.26);
      ctx.fillStyle = '#a89476'; ctx.beginPath(); ctx.ellipse(x, y, 112, 54, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#c9a675'; ctx.beginPath(); ctx.ellipse(x, y, 86, 38, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const px0 = x + Math.cos(a) * 100, py0 = y + Math.sin(a) * 46; px(ctx, px0 - 8, py0 - 34, 16, 36, '#8f7d63'); px(ctx, px0 - 10, py0 - 38, 20, 6, '#e0cfa6'); }
    } else if (st.type === 'crystal_mine') {
      drawShadow(ctx, x, y + 20, 74, 20, 0.30);
      px(ctx, x - 56, y - 48, 112, 68, '#4a5261'); px(ctx, x - 34, y - 24, 68, 44, '#151922');
      px(ctx, x - 48, y - 42, 14, 62, '#6b4728'); px(ctx, x + 34, y - 42, 14, 62, '#6b4728'); px(ctx, x - 54, y - 50, 108, 12, '#855834');
      const gl = 0.65 + 0.3 * Math.sin(t * 4);
      ctx.fillStyle = `rgba(78,230,255,${gl})`; px(ctx, x - 42, y - 10, 12, 20, '#4ee6ff'); px(ctx, x + 32, y - 14, 12, 22, '#c46bff');
    } else if (st.type === 'sky_observatory') {
      drawShadow(ctx, x, y + 22, 82, 24, 0.25);
      ctx.fillStyle = '#dce8f7'; ctx.beginPath(); ctx.ellipse(x, y + 4, 72, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2.5; ctx.stroke();
      px(ctx, x - 34, y - 54, 68, 56, '#b8cbe3');
      ctx.fillStyle = '#4e9af5'; ctx.beginPath(); ctx.arc(x, y - 54, 34, Math.PI, 0); ctx.fill(); ctx.stroke();
      px(ctx, x + 12, y - 82, 28, 8, '#ffe066');
    } else if (st.type === 'sunken_ship') {
      drawShadow(ctx, x, y + 20, 92, 24, 0.32);
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.14);
      px(ctx, -78, -22, 156, 36, '#5e422c'); px(ctx, -64, -34, 42, 16, '#4a3322');
      px(ctx, -10, -78, 10, 60, '#3d281a'); px(ctx, -38, -62, 64, 8, '#3d281a');
      ctx.fillStyle = 'rgba(180,220,235,0.45)'; ctx.fillRect(-34, -54, 56, 28);
      ctx.restore();
    } else if (st.type === 'sunken_city') {
      drawShadow(ctx, x, y + 24, 110, 28, 0.3);
      for (const ox of [-66, -22, 22, 66]) {
        const hh = ox === -22 || ox === 22 ? 68 : 48;
        px(ctx, x + ox - 14, y - hh, 28, hh + 12, '#3b7380');
        px(ctx, x + ox - 16, y - hh - 8, 32, 10, '#5eaab5');
      }
      ctx.fillStyle = `rgba(0,247,255,${0.3 + 0.2 * Math.sin(t * 3)})`; ctx.fillRect(x - 16, y - 28, 32, 34);
    } else if (st.type === 'abyss_temple') {
      drawShadow(ctx, x, y + 26, 98, 28, 0.38);
      px(ctx, x - 72, y - 62, 144, 78, '#1a3b5c');
      ctx.strokeStyle = '#36f5ff'; ctx.lineWidth = 3; ctx.strokeRect(x - 72, y - 62, 144, 78);
      ctx.fillStyle = `rgba(54,245,255,${0.35 + 0.25 * Math.sin(t * 4)})`;
      ctx.beginPath(); ctx.arc(x, y - 20, 28, 0, Math.PI * 2); ctx.fill();
      px(ctx, x - 12, y - 82, 24, 22, '#ff6b81'); px(ctx, x - 52, y - 74, 14, 16, '#c56cf0'); px(ctx, x + 38, y - 74, 14, 16, '#32ff7e');
    } else if (st.type === 'waypoint') {
      const lit = !!(state && state.activatedWaypoints && state.activatedWaypoints[st.wpId]);
      drawShadow(ctx, x, y + 14, 30, 11, 0.30);
      px(ctx, x - 20, y - 6, 40, 18, '#55606e'); px(ctx, x - 11, y - 54, 22, 50, '#6e7c8f');
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.strokeRect(x - 11, y - 54, 22, 50);
      const bob = Math.sin(t * 4.5) * 3;
      ctx.fillStyle = lit ? '#2ae8ff' : '#4a5568';
      ctx.beginPath(); ctx.moveTo(x, y - 78 + bob); ctx.lineTo(x - 10, y - 62 + bob); ctx.lineTo(x, y - 48 + bob); ctx.lineTo(x + 10, y - 62 + bob); ctx.closePath(); ctx.fill();
      if (lit) {
        const rr = 18 + (t * 20) % 24;
        ctx.strokeStyle = `rgba(42,232,255,${Math.max(0.1, 1 - rr / 42)})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y + 4, rr, rr * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (st.type === 'fossil_skeleton') {
      drawShadow(ctx, x, y + 12, 74, 20, 0.25);
      px(ctx, x - 64, y - 4, 128, 8, '#dfd8c8');
      for (const ox of [-48, -32, -16, 0, 16, 32]) { px(ctx, x + ox, y - 30, 6, 28, '#ede7d9'); px(ctx, x + ox + 4, y - 34, 8, 6, '#f5f1e6'); }
      px(ctx, x + 36, y - 26, 28, 20, '#ede7d9'); px(ctx, x + 52, y - 20, 6, 6, '#2e2924');
    } else if (st.type === 'broken_antenna') {
      drawShadow(ctx, x, y + 14, 42, 12, 0.28);
      px(ctx, x - 18, y - 10, 36, 22, '#3a4659');
      ctx.save(); ctx.translate(x, y - 8); ctx.rotate(0.45);
      px(ctx, -6, -68, 12, 70, '#6a7a91'); px(ctx, -20, -54, 40, 5, '#8c9fb8'); px(ctx, -14, -36, 28, 5, '#8c9fb8');
      ctx.restore();
    } else if (st.type === 'abandoned_lab') {
      drawShadow(ctx, x, y + 16, 52, 15, 0.30);
      px(ctx, x - 40, y - 38, 80, 50, '#445263'); px(ctx, x - 44, y - 44, 88, 10, '#6b7c91');
      px(ctx, x - 16, y - 22, 32, 34, '#242e3b');
      const ready = !(state && state.ruinCrateCd && state.ruinCrateCd[st.ruinId] > Date.now());
      px(ctx, x + 18, y - 8, 18, 14, ready ? '#f5b942' : '#4a5568');
      if (ready) {
        ctx.fillStyle = `rgba(255,224,102,${0.35 + 0.25 * Math.sin(t * 5)})`;
        ctx.beginPath(); ctx.arc(x + 27, y - 2, 14, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.strokeRect(x - 40, y - 38, 80, 50);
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
    const barW = opts.wide ? 48 : 36, ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    const gObj = opts.gender && window.KNG.GENDERS && window.KNG.GENDERS[opts.gender];
    ctx.save(); ctx.font = 'bold 8.5px Consolas, monospace'; ctx.textAlign = 'center';
    const baseLabel = `${opts.prefix ? opts.prefix + ' ' : ''}[${lv}] `;
    const tailLabel = `${name}${opts.mateBoost ? '💗' : ''}${opts.hasPendingPts ? '⬆️' : ''}`;
    if (gObj) {
      const w1 = ctx.measureText(baseLabel).width;
      const wg = ctx.measureText(gObj.symbol + ' ').width;
      const w2 = ctx.measureText(tailLabel).width;
      const startX = x - (w1 + wg + w2) / 2;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#000'; ctx.fillText(baseLabel, startX + 1, y - 9);
      ctx.fillStyle = opts.nameColor || '#fff'; ctx.fillText(baseLabel, startX, y - 10);
      ctx.fillStyle = '#000'; ctx.fillText(gObj.symbol, startX + w1 + 1, y - 9);
      ctx.fillStyle = gObj.color; ctx.fillText(gObj.symbol, startX + w1, y - 10);
      ctx.fillStyle = '#000'; ctx.fillText(tailLabel, startX + w1 + wg + 1, y - 9);
      ctx.fillStyle = opts.nameColor || '#fff'; ctx.fillText(tailLabel, startX + w1 + wg, y - 10);
      ctx.textAlign = 'center';
    } else {
      const label = baseLabel + tailLabel;
      ctx.fillStyle = '#000'; ctx.fillText(label, x + 1, y - 9);
      ctx.fillStyle = opts.nameColor || '#fff'; ctx.fillText(label, x, y - 10);
    }
    ctx.fillStyle = '#0d1017'; ctx.fillRect(x - barW / 2 - 1, y - 7, barW + 2, 5);
    ctx.fillStyle = opts.barColor || (ratio > 0.5 ? '#3dd167' : ratio > 0.25 ? '#f5b942' : '#eb4034');
    ctx.fillRect(x - barW / 2, y - 6, barW * ratio, 3);
    if (opts.torpor > 0) {
      ctx.fillStyle = '#0d1017'; ctx.fillRect(x - barW / 2, y - 1, barW, 2);
      ctx.fillStyle = opts.torporFleeing ? '#e879f9' : '#b96eff';
      ctx.fillRect(x - barW / 2, y - 1, barW * Math.min(1, opts.torpor / (opts.maxTorpor || 100)), 2);
      if (opts.torporFleeing) {
        ctx.fillStyle = '#ffe28a';
        ctx.fillText('💫', x + barW / 2 + 6, y + 1);
      }
    }
    if (opts.emp > 0) {
      ctx.fillStyle = '#0d1017'; ctx.fillRect(x - barW / 2, y - 1, barW, 2);
      ctx.fillStyle = '#2ae8ff'; ctx.fillRect(x - barW / 2, y - 1, barW * Math.min(1, opts.emp / 100), 2);
    }
    if (opts.statusText) { ctx.fillStyle = '#ffe875'; ctx.fillText(opts.statusText, x, y - 19); }
    ctx.restore();
  }

  // ========= 360-DEGREE OUTLINED HANDHELD WEAPON SPRITE =========
  function drawHeldSnareSprite(ctx, state, hx, hy, t) {
    const id = state.equippedSnare;
    if (!id) return;
    const charging = !!state.snareCharging;
    const ch = charging ? Math.max(0, Math.min(1, Number(state.snareCharge) || 0)) : 0;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (id === 'bola') {
      const spin = charging ? t * (10 + ch * 18) : t * 2.2;
      const rad = charging ? 9 + ch * 6 : 6;
      const x1 = hx + Math.cos(spin) * rad, y1 = hy + Math.sin(spin) * rad * 0.72;
      const x2 = hx + Math.cos(spin + Math.PI) * rad, y2 = hy + Math.sin(spin + Math.PI) * rad * 0.72;
      ctx.strokeStyle = ch >= 0.95 ? '#38f9ff' : '#d9b57e';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.fillStyle = '#2d3748';
      ctx.fillRect(Math.round(x1 - 3), Math.round(y1 - 3), 6, 6);
      ctx.fillRect(Math.round(x2 - 3), Math.round(y2 - 3), 6, 6);
      ctx.fillStyle = '#9aa8ba';
      ctx.fillRect(Math.round(x1 - 2), Math.round(y1 - 2), 3, 3);
      ctx.fillRect(Math.round(x2 - 2), Math.round(y2 - 2), 3, 3);
    } else {
      const isLg = id === 'net_large';
      const nw = charging ? 8 + ch * 8 : 7;
      const nh = charging ? 7 + ch * 6 : 6;
      const col = ch >= 0.95 ? '#38f9ff' : (isLg ? '#7ef2ff' : '#dce6f2');
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(Math.round(hx - nw / 2), Math.round(hy - nh / 2), Math.round(nw), Math.round(nh));
      ctx.beginPath();
      ctx.moveTo(hx - nw / 2, hy - nh / 2); ctx.lineTo(hx + nw / 2, hy + nh / 2);
      ctx.moveTo(hx + nw / 2, hy - nh / 2); ctx.lineTo(hx - nw / 2, hy + nh / 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSnareAimOverlay(ctx, state, p, t) {
    const id = state.equippedSnare;
    if (!id) return;
    const charging = !!state.snareCharging;
    const ch = charging ? Math.max(0, Math.min(1, Number(state.snareCharge) || 0)) : 0;
    const ang = p.aimAngle || 0;
    const dist = 260 + ch * 300;
    const sx = p.x, sy = p.y - 8;
    const tx = sx + Math.cos(ang) * dist;
    const ty = sy + Math.sin(ang) * dist;
    const full = ch >= 0.95;
    const mainCol = full ? '#38f9ff' : (charging ? '#ffd859' : 'rgba(255, 224, 102, 0.85)');
    const retR = id === 'bola' ? 14 : 20;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.strokeStyle = mainCol;
    ctx.lineWidth = charging ? 2.4 : 1.8;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -(t * (charging ? 46 : 20));
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = full ? 'rgba(56, 249, 255, 0.16)' : 'rgba(255, 216, 89, 0.14)';
    ctx.beginPath(); ctx.ellipse(tx, ty, retR, retR * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = mainCol;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(tx, ty, retR, retR * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
    const tick = 5;
    ctx.beginPath();
    ctx.moveTo(tx - retR - 3, ty); ctx.lineTo(tx - retR + tick, ty);
    ctx.moveTo(tx + retR - tick, ty); ctx.lineTo(tx + retR + 3, ty);
    ctx.moveTo(tx, ty - retR * 0.72 - 3); ctx.lineTo(tx, ty - retR * 0.72 + tick);
    ctx.moveTo(tx, ty + retR * 0.72 - tick); ctx.lineTo(tx, ty + retR * 0.72 + 3);
    ctx.stroke();

    if (charging) {
      const bw = 38, bh = 5;
      const bx = Math.round(p.x - bw / 2), by = Math.round(p.y + 18);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = full ? '#38f9ff' : '#ffd859';
      ctx.fillRect(bx, by, Math.round(bw * ch), bh);
    }
    ctx.restore();
  }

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
      // 2-Layer Organic Parallax Cloud Sea in Sky Islands (replaces flat ellipses)
      const skySprites = R.getCloudSprites().sky_sea;
      const drawSkyLayer = (spd, alpha, sc, cell, seedOff) => {
        ctx.save(); ctx.globalAlpha = alpha;
        const ox = camX * spd + t * 18 * spd, oy = camY * spd + t * 4 * spd;
        const gx0 = Math.floor((ox - 320) / cell), gx1 = Math.floor((ox + vw + 320) / cell);
        const gy0 = Math.floor((oy - 220) / cell), gy1 = Math.floor((oy + vh + 220) / cell);
        for (let gy = gy0; gy <= gy1; gy++) {
          for (let gx = gx0; gx <= gx1; gx++) {
            const sp = skySprites[Math.floor(hash2(gx, gy, seedOff) * skySprites.length)];
            const jx = hash2(gx + 3, gy - 2, seedOff + 7) * (cell - 180);
            const jy = hash2(gx - 5, gy + 11, seedOff + 13) * (cell - 120);
            ctx.drawImage(sp, Math.round(gx * cell + jx - ox), Math.round(gy * cell + jy - oy), Math.round(sp.width * sc), Math.round(sp.height * sc));
          }
        }
        ctx.restore();
      };
      drawSkyLayer(0.18, 0.30, 1.5, 420, 101);
      drawSkyLayer(0.38, 0.42, 1.05, 360, 207);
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
    const gs = state.giantStepShake;
    const gsK = (gs && gs.life > 0 && gs.maxLife > 0) ? Math.max(0, Math.min(1, gs.life / gs.maxLife)) : 0;
    const gsAmp = gsK > 0 ? (gs.amp || 0) : 0;
    const gsPulse = gsK > 0 ? Math.sin(gsK * Math.PI) : 0;
    const gsX = gsAmp > 0 ? (Math.sin(t * 78) * 0.2 * gsAmp * gsK) : 0;
    const gsY = gsAmp > 0 ? (gsPulse * gsAmp) : 0;
    const shkX = (state.camShake > 0 ? (Math.random() - 0.5) * 14 * Math.min(1, state.camShake * 3) : 0) + gsX;
    const shkY = (state.camShake > 0 ? (Math.random() - 0.5) * 14 * Math.min(1, state.camShake * 3) : 0) + gsY;
    ctx.save();
    ctx.translate(Math.round(vw / 2 + shkX), Math.round(vh / 2 + shkY));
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

    // Draw ONLY visible slice of organic pre-baked terrain canvas (OR deep-sea floor when diving!)
    if (state.diving) {
      const uw = R.buildUnderwaterTerrain(zone);
      ctx.fillStyle = '#041a2e'; ctx.fillRect(-PAD, -PAD, zone.width + PAD * 2, zone.height + PAD * 2);
      const sx = Math.max(0, Math.floor((camX - effVw / 2) / zone.width * uw.canvas.width));
      const sy = Math.max(0, Math.floor((camY - effVh / 2) / zone.height * uw.canvas.height));
      const ex = Math.min(uw.canvas.width, Math.ceil((camX + effVw / 2) / zone.width * uw.canvas.width));
      const ey = Math.min(uw.canvas.height, Math.ceil((camY + effVh / 2) / zone.height * uw.canvas.height));
      if (ex > sx && ey > sy) {
        const dx = sx / uw.canvas.width * zone.width, dy = sy / uw.canvas.height * zone.height;
        const dw = (ex - sx) / uw.canvas.width * zone.width, dh = (ey - sy) / uw.canvas.height * zone.height;
        ctx.drawImage(uw.canvas, sx, sy, ex - sx, ey - sy, dx, dy, dw, dh);
      }
      // Swaying kelp forests, underwater reefs/debris & swimming fish schools
      for (const kp of uw.kelp) {
        if (Math.abs(kp.x - camX) > vw * 0.65 || Math.abs(kp.y - camY) > vh * 0.65) continue;
        const sw = Math.sin(t * 2.2 + kp.ph) * 10;
        ctx.strokeStyle = kp.col; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(kp.x, kp.y); ctx.quadraticCurveTo(kp.x + sw, kp.y - kp.h * 0.5, kp.x + sw * 1.4, kp.y - kp.h); ctx.stroke();
      }
      if (q !== 'low' && uw.uwDecos) {
        for (const dc of uw.uwDecos) {
          if (Math.abs(dc.x - camX) > vw * 0.65 || Math.abs(dc.y - camY) > vh * 0.65) continue;
          ctx.drawImage(R.bakeDeco(dc.kind), Math.round(dc.x - 20), Math.round(dc.y - 34), 40, 40);
        }
      }
      if (q !== 'low' && uw.fish) {
        for (const f of uw.fish) {
          const fx = ((f.x + t * f.spd * f.dir) % zone.width + zone.width) % zone.width;
          const fy = f.y + Math.sin(t * 2.4 + f.ph) * 18;
          if (Math.abs(fx - camX) > vw * 0.65 || Math.abs(fy - camY) > vh * 0.65) continue;
          ctx.fillStyle = f.col; ctx.fillRect(fx - 4, fy - 2, 8, 4);
          ctx.fillRect(fx - f.dir * 6, fy - 3, 2, 6);
        }
      }
    } else {
      const sx = Math.max(0, Math.floor((camX - effVw / 2) / zone.width * terrain.canvas.width));
      const sy = Math.max(0, Math.floor((camY - effVh / 2) / zone.height * terrain.canvas.height));
      const ex = Math.min(terrain.canvas.width, Math.ceil((camX + effVw / 2) / zone.width * terrain.canvas.width));
      const ey = Math.min(terrain.canvas.height, Math.ceil((camY + effVh / 2) / zone.height * terrain.canvas.height));
      if (ex > sx && ey > sy) {
        const dx = sx / terrain.canvas.width * zone.width, dy = sy / terrain.canvas.height * zone.height;
        const dw = (ex - sx) / terrain.canvas.width * zone.width, dh = (ey - sy) / terrain.canvas.height * zone.height;
        ctx.drawImage(terrain.canvas, sx, sy, ex - sx, ey - sy, dx, dy, dw, dh);
      }
    }

    // Animated Transparent HD Pixel Lily Pads (surface only, zero square background!) + Water Sunlight Glints
    if (!state.diving && q !== 'low' && terrain.lilyPads) {
      for (const lp of terrain.lilyPads) {
        if (Math.abs(lp.x - camX) > vw * 0.65 || Math.abs(lp.y - camY) > vh * 0.65) continue;
        const bob = Math.sin(t * 2 + lp.x * 0.03) * 2;
        drawShadow(ctx, lp.x + bob, lp.y + 3, 10, 5, 0.22);
        ctx.drawImage(R.bakeLilyPad(!!lp.flower), Math.round(lp.x - 12 + bob), Math.round(lp.y - 12), 24, 24);
      }
    }
    if (!state.diving && q !== 'low' && terrain.waterGlints) {
      ctx.fillStyle = zone.isLava ? 'rgba(255,235,120,0.6)' : 'rgba(230,252,255,0.68)';
      for (const wg of terrain.waterGlints) {
        if (Math.abs(wg.x - camX) > vw * 0.62 || Math.abs(wg.y - camY) > vh * 0.62) continue;
        const a = Math.sin(t * 3.2 + wg.ph);
        if (a > 0.35) ctx.fillRect(wg.x, wg.y, Math.round(6 * a), 2);
      }
    }

    // Layer 1: Cool sky-blue ground cloud shadows across terrain/water (never dark muddy grey, off in caves & underwater!)
    drawOrganicCloudLayer(ctx, state, zone, camX, camY, effVw, effVh, t, q, 'ground_shadow');

    // Pre-baked Biome Decorative Props (zero collision, gentle breeze sway!)
    if (!state.diving && q !== 'low' && terrain.decos) {
      for (const dc of terrain.decos) {
        if (Math.abs(dc.x - camX) > vw * 0.65 || Math.abs(dc.y - camY) > vh * 0.65) continue;
        const sw = (dc.kind === 'reeds' || dc.kind === 'wildflowers') ? Math.sin(t * 2.2 + dc.ph) * 1.8 : 0;
        ctx.drawImage(R.bakeDeco(dc.kind), Math.round(dc.x - 18 + sw), Math.round(dc.y - 30), 36, 36);
        if (dc.kind === 'geo_vent' && Math.sin(t * 4 + dc.ph) > 0.2) {
          ctx.fillStyle = 'rgba(255,160,60,0.45)'; ctx.fillRect(dc.x - 2 + Math.sin(t * 5 + dc.ph) * 4, dc.y - 26 - ((t * 18 + dc.ph * 10) % 18), 3, 3);
        }
      }
    }
    // Ambient Wildlife: butterflies, startling birds & night fireflies
    if (!state.diving && q !== 'low' && terrain.wildlife) {
      const pRef = state.player;
      for (const w of terrain.wildlife) {
        if (w.kind === 'firefly') {
          if (!state.isNight && zone.terrainStyle !== 'swamp') continue;
          const wx = w.homeX + Math.sin(t * 0.8 + w.ph) * 34;
          const wy = w.homeY + Math.cos(t * 1.1 + w.ph) * 26;
          if (Math.abs(wx - camX) > vw * 0.65 || Math.abs(wy - camY) > vh * 0.65) continue;
          const al = 0.35 + 0.55 * Math.sin(t * 4.5 + w.ph);
          ctx.fillStyle = `rgba(186,255,102,${Math.max(0, al).toFixed(2)})`;
          ctx.fillRect(wx - 2, wy - 2, 4, 4);
        } else if (w.kind === 'butterfly') {
          const wx = w.homeX + Math.sin(t * 1.4 + w.ph) * 42;
          const wy = w.homeY + Math.cos(t * 2.1 + w.ph) * 24 - 12;
          if (Math.abs(wx - camX) > vw * 0.65 || Math.abs(wy - camY) > vh * 0.65) continue;
          const flap = Math.abs(Math.sin(t * 14 + w.ph)) > 0.4 ? 4 : 2;
          ctx.fillStyle = w.color;
          ctx.fillRect(wx - flap, wy, flap, 3); ctx.fillRect(wx + 1, wy, flap, 3);
        } else if (w.kind === 'bird') {
          if (w.flyT > 0) {
            w.x += w.flyVx * 0.016; w.y += w.flyVy * 0.016; w.flyT -= 0.016;
            if (w.flyT <= 0) { w.x = w.homeX; w.y = w.homeY; }
          } else if (Math.hypot(pRef.x - w.x, pRef.y - w.y) < 110) {
            w.flyT = 2.8; w.flyVx = (w.x >= pRef.x ? 1 : -1) * 145; w.flyVy = -180;
          }
          if (Math.abs(w.x - camX) > vw * 0.65 || Math.abs(w.y - camY) > vh * 0.65) continue;
          ctx.fillStyle = '#5c4b3b';
          if (w.flyT > 0) {
            const wf = Math.sin(t * 20) * 5;
            ctx.fillRect(w.x - 6, w.y - wf, 5, 2); ctx.fillRect(w.x + 1, w.y - wf, 5, 2);
          } else {
            ctx.fillRect(w.x - 3, w.y - 4, 6, 4); ctx.fillStyle = '#f5b942'; ctx.fillRect(w.x + 3, w.y - 3, 2, 2);
          }
        }
      }
    }

    // Wildflower clusters swaying in gentle breeze (surface only, viewport-culled)
    if (!state.diving && zone.flowers && q !== 'low') {
      zone.flowers.forEach(f => {
        if (Math.abs(f.x - camX) > vw * 0.65 || Math.abs(f.y - camY) > vh * 0.65) return;
        const sw = Math.sin(t * 2.4 + f.x * 0.05) * 1.6;
        ctx.fillStyle = f.c; ctx.fillRect(f.x + sw, f.y, 4, 4); ctx.fillRect(f.x + 6 + sw * 0.8, f.y + 3, 4, 4);
      });
    }

    // Deep-Sea Dive Trench marker in diveable zones (strictly on verified deep water!)
    if (!state.diving && zone.canDive && terrain && terrain.diveSpot) {
      const tx0 = terrain.diveSpot.x, ty0 = terrain.diveSpot.y;
      if (Math.abs(tx0 - camX) < vw * 0.85 && Math.abs(ty0 - camY) < vh * 0.85) {
        ctx.save();
        const tg = ctx.createRadialGradient(tx0, ty0, 18, tx0, ty0, 118);
        tg.addColorStop(0, 'rgba(3,18,38,0.82)'); tg.addColorStop(0.65, 'rgba(8,52,82,0.52)'); tg.addColorStop(1, 'rgba(8,52,82,0)');
        ctx.fillStyle = tg; ctx.beginPath(); ctx.ellipse(tx0, ty0, 118, 72, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(110,240,255,${0.4 + 0.25 * Math.sin(t * 3)})`; ctx.lineWidth = 2; ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.ellipse(tx0, ty0, 74, 44, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        for (let i = 0; i < 4; i++) {
          const by = ty0 + 18 - ((t * 28 + i * 22) % 44);
          ctx.strokeStyle = 'rgba(200,250,255,0.75)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(tx0 - 24 + i * 16 + Math.sin(t * 3 + i) * 4, by, 3.5, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#000'; ctx.fillText('🤿 [C] Vực Lặn Đáy Biển', tx0 + 1, ty0 + 58);
        ctx.fillStyle = '#7ef2ff'; ctx.fillText('🤿 [C] Vực Lặn Đáy Biển', tx0, ty0 + 57);
        ctx.restore();
      }
    }

    // Ancient Stone Milestone Pillars marking open 4-way zone borders
    if (zone.neighbors && !zone.isCave) {
      const nb = zone.neighbors;
      const drawPillar = (bx, by, label) => {
        if (Math.abs(bx - camX) > vw * 0.7 || Math.abs(by - camY) > vh * 0.7) return;
        drawShadow(ctx, bx, by, 14, 6, 0.3);
        px(ctx, bx - 7, by - 30, 14, 30, '#6e7685'); px(ctx, bx - 9, by - 34, 18, 6, '#9ca6b5');
        ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 1.5; ctx.strokeRect(bx - 7, by - 30, 14, 30);
        px(ctx, bx - 2, by - 22, 4, 8, '#ffe066');
        ctx.font = 'bold 9px Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#000'; ctx.fillText(label, bx + 1, by + 13);
        ctx.fillStyle = '#ffe994'; ctx.fillText(label, bx, by + 12);
      };
      if (nb.north && window.KNG.ZONES[nb.north]) drawPillar(zone.width / 2, 54, '▲ ' + window.KNG.ZONES[nb.north].code);
      if (nb.south && window.KNG.ZONES[nb.south]) drawPillar(zone.width / 2, zone.height - 54, '▼ ' + window.KNG.ZONES[nb.south].code);
      if (nb.west && window.KNG.ZONES[nb.west]) drawPillar(54, zone.height / 2, '◀ ' + window.KNG.ZONES[nb.west].code);
      if (nb.east && window.KNG.ZONES[nb.east]) drawPillar(zone.width - 54, zone.height / 2, window.KNG.ZONES[nb.east].code + ' ▶');
    }

    // 2.5D Cave Mountain Archways (biome-themed!) & Return Portals
    (zone.portals || []).forEach(pt => {
      if (Math.abs(pt.x - camX) > vw * 0.7 || Math.abs(pt.y - camY) > vh * 0.7) return;
      if (pt.cave) {
        const rockCol = zone.id === 'snow_peaks' ? '#6c8aa3' : zone.id === 'volcano_ash' ? '#4a2e28' : zone.id === 'red_canyon' ? '#8c3f23' : zone.id === 'abyssal_ocean' ? '#1c4d66' : zone.id === 'steel_ruins' ? '#3d4c63' : zone.id === 'swamp' ? '#3c5442' : zone.id === 'tropical_islands' ? '#5e6b73' : '#575c63';
        const topCol = zone.id === 'snow_peaks' ? '#dceeff' : zone.id === 'volcano_ash' ? '#ff6a26' : zone.id === 'red_canyon' ? '#e68352' : zone.id === 'abyssal_ocean' ? '#38bdf8' : zone.id === 'steel_ruins' ? '#2ae8ff' : zone.id === 'swamp' ? '#6ea84f' : '#4fa357';
        const flameCol = zone.id === 'snow_peaks' ? '#7ef2ff' : zone.id === 'volcano_ash' ? '#ff8e2b' : zone.id === 'red_canyon' ? '#c084fc' : zone.id === 'abyssal_ocean' ? '#38ffd5' : zone.id === 'steel_ruins' ? '#2ae8ff' : '#ffd24d';
        drawShadow(ctx, pt.x, pt.y + 8, 76, 22, 0.36);
        // Solid mountain flanks
        px(ctx, pt.x - 68, pt.y - 68, 136, 76, rockCol);
        px(ctx, pt.x - 56, pt.y - 84, 112, 22, rockCol);
        px(ctx, pt.x - 68, pt.y - 70, 136, 10, topCol);
        ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.strokeRect(pt.x - 68, pt.y - 68, 136, 76);
        // Dark arched doorway + stone steps
        ctx.fillStyle = '#0b0d14';
        ctx.beginPath(); ctx.arc(pt.x, pt.y - 26, 26, Math.PI, 0); ctx.lineTo(pt.x + 26, pt.y + 8); ctx.lineTo(pt.x - 26, pt.y + 8); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#2d333d'; ctx.lineWidth = 3; ctx.stroke();
        px(ctx, pt.x - 24, pt.y + 6, 48, 8, '#7a828f'); px(ctx, pt.x - 20, pt.y + 12, 40, 6, '#626a75');
        // Flanking glowing torches / crystals
        const fl = 0.72 + 0.28 * Math.sin(t * 9 + pt.x);
        ctx.fillStyle = flameCol; ctx.globalAlpha = fl;
        ctx.beginPath(); ctx.arc(pt.x - 38, pt.y - 24, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(pt.x + 38, pt.y - 24, 6, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#000'; ctx.fillText('[E] ' + pt.label, pt.x + 1, pt.y + 32);
        ctx.fillStyle = '#ffe994'; ctx.fillText('[E] ' + pt.label, pt.x, pt.y + 31);
      } else {
        const col = pt.sky ? '#7ef0ff' : '#ffd24d';
        ctx.fillStyle = col; ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 4);
        ctx.beginPath(); ctx.ellipse(pt.x, pt.y, 40, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
        ctx.font = 'bold 11px Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#000'; ctx.fillText('[E] ' + pt.label, pt.x + 1, pt.y + 36);
        ctx.fillStyle = '#fff'; ctx.fillText('[E] ' + pt.label, pt.x, pt.y + 35);
      }
    });

    // Boss Seal Gates — Carved Stone Altar Pedestal with Glowing Seal Slots
    window.KNG.SEAL_GATES.filter(g => g.zoneId === state.zoneId).forEach(gate => {
      if (window.KNG.ArkVisualV213 && window.KNG.ArkVisualV213.drawSealGate && window.KNG.ArkVisualV213.drawSealGate(ctx, gate, t, state)) return;
      drawShadow(ctx, gate.x, gate.y + 12, 62, 18, 0.36);
      px(ctx, gate.x - 54, gate.y - 10, 108, 22, '#3a4252'); // Altar pedestal base
      px(ctx, gate.x - 46, gate.y - 60, 92, 54, '#242b38');
      ctx.strokeStyle = gate.color; ctx.lineWidth = 3; ctx.strokeRect(gate.x - 46, gate.y - 60, 92, 54);
      // Carved seal rune slots
      for (let i = -1; i <= 1; i++) {
        ctx.fillStyle = gate.color; ctx.globalAlpha = i === 0 ? (0.55 + 0.35 * Math.sin(t * 4)) : 0.38;
        ctx.fillRect(gate.x + i * 24 - 6, gate.y - 44, 12, 18);
      }
      ctx.globalAlpha = 1;
      ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.fillText('[E] ' + gate.name, gate.x + 1, gate.y + 28);
      ctx.fillStyle = '#ffe994'; ctx.fillText('[E] ' + gate.name, gate.x, gate.y + 27);
    });

    // Zero-allocation reusable drawList + pooled slots + strict viewport culling BEFORE Y-sort (120-240FPS+!)
    const drawList = R._drawList || (R._drawList = []);
    let drawCount = 0;
    const cullX = effVw * 0.5 + 120;
    const cullY = effVh * 0.5 + 140;
    const plRef = state.player;
    if (window.KNG.ArkCreatureSkillsV222 && window.KNG.ArkCreatureSkillsV222.renderDomains) {
      window.KNG.ArkCreatureSkillsV222.renderDomains(ctx, state, t);
    }
    const pushDraw = (y, kind, ref) => {
      let slot = _drawPool[drawCount];
      if (!slot) { slot = { y: 0, kind: 0, ref: null }; _drawPool[drawCount] = slot; }
      slot.y = y; slot.kind = kind; slot.ref = ref;
      drawList[drawCount++] = slot;
    };

    const stArr = state.diving ? zone.underwaterStructures : zone.structures;
    if (stArr && stArr.length) {
      for (let i = 0; i < stArr.length; i++) {
        const st = stArr[i];
        if (!st || Math.abs(st.x - camX) > cullX + 80 || Math.abs(st.y - camY) > cullY + 80) continue;
        pushDraw(st.y, 1, st);
      }
    }

    const v213Env = window.KNG.ArkVisualV213;
    if (!state.diving) {
      const propsArr = state.props;
      if (propsArr && propsArr.length) {
        // v2.4.1: Vẽ lớp đạo cụ mặt đất (rong rêu, tảo biển) trước nhân vật/thú với viewport culling
        if (v213Env && v213Env.isGroundProp && v213Env.drawEnvProp) {
          for (let i = 0; i < propsArr.length; i++) {
            const pr = propsArr[i];
            if (!pr || !v213Env.isGroundProp(pr.kind)) continue;
            if (Math.abs(pr.x - camX) > cullX || Math.abs(pr.y - camY) > cullY) continue;
            v213Env.drawEnvProp(ctx, pr, t, zone, state, plRef);
          }
        }
        for (let i = 0; i < propsArr.length; i++) {
          const pr = propsArr[i];
          if (!pr) continue;
          if (v213Env && v213Env.isGroundProp && v213Env.isGroundProp(pr.kind)) continue;
          const isDepleted = pr.hp <= 0 && !pr.falling;
          const extraCullY = pr.kind === 'towering_peak' ? 280 : 0;
          if ((isDepleted && !pr.regrowAt) || Math.abs(pr.x - camX) > cullX + (pr.kind === 'towering_peak' ? 120 : 0) || Math.abs(pr.y - camY) > cullY + extraCullY) continue;
          pushDraw(isDepleted ? pr.y - 6 : pr.y, 2, pr);
        }
      }
    }

    const buildsArr = state.builds[state.zoneId];
    if (buildsArr && buildsArr.length) {
      for (let i = 0; i < buildsArr.length; i++) {
        const b = buildsArr[i];
        if (!b || Math.abs(b.x - camX) > cullX || Math.abs(b.y - camY) > cullY) continue;
        pushDraw(b.y, 3, b);
      }
    }

    if (state.supplyDrop && state.supplyDrop.zoneId === state.zoneId && !state.supplyDrop.opened) {
      const sd = state.supplyDrop;
      if (Math.abs(sd.x - camX) <= cullX && Math.abs(sd.y - camY) <= cullY + 320) {
        pushDraw(sd.y, 4, sd);
      }
    }

    const chestsArr = state.chests;
    if (chestsArr && chestsArr.length) {
      for (let i = 0; i < chestsArr.length; i++) {
        const ch = chestsArr[i];
        if (!ch || ch.zoneId !== state.zoneId || Math.abs(ch.x - camX) > cullX || Math.abs(ch.y - camY) > cullY) continue;
        pushDraw(ch.y, 5, ch);
      }
    }

    const eggsArr = state.eggs;
    if (eggsArr && eggsArr.length) {
      for (let i = 0; i < eggsArr.length; i++) {
        const eg = eggsArr[i];
        if (!eg || eg.zoneId !== state.zoneId || Math.abs(eg.x - camX) > cullX || Math.abs(eg.y - camY) > cullY) continue;
        pushDraw(eg.y, 6, eg);
      }
    }

    // ===== v1.6.8: 2.5D Corpse Entities (rotated 90° on side, darkened 30%, corpseHp bar, decay timer & loot badge) =====
    const corpseArr = state.corpses;
    if (corpseArr && corpseArr.length) {
      for (let i = 0; i < corpseArr.length; i++) {
        const c = corpseArr[i];
        if (!c || c.zoneId !== state.zoneId || Math.abs(c.x - camX) > cullX || Math.abs(c.y - camY) > cullY) continue;
        pushDraw(c.y - 2, 7, c);
      }
    }

    const entsArr = state.entities;
    if (entsArr && entsArr.length) {
      for (let i = 0; i < entsArr.length; i++) {
        const e = entsArr[i];
        if (!e || e.dead || e === state.grabbedEntity || Math.abs(e.x - camX) > cullX || Math.abs(e.y - camY) > cullY) continue;
        if (state.diving && e.habitat !== 'water' && !e.underwaterOnly) continue;
        if (!state.diving && e.underwaterOnly) continue;
        pushDraw(e.y, 8, e);
      }
    }

    // All Tamed Companion Pets in current zone
    const petsArr = state.pets;
    if (petsArr && petsArr.length) {
      for (let i = 0; i < petsArr.length; i++) {
        const pet = petsArr[i];
        if (!pet || pet.zoneId !== state.zoneId) continue;
        if (state.mounted && state.activePet && state.activePet.uid === pet.uid) continue;
        if (Math.abs(pet.x - camX) > cullX || Math.abs(pet.y - camY) > cullY) continue;
        pushDraw(pet.y, 9, pet);
      }
    }

    if (state.peers) {
      const peerKeys = Object.keys(state.peers);
      for (let i = 0; i < peerKeys.length; i++) {
        const peer = state.peers[peerKeys[i]];
        if (!peer || peer.zoneId !== state.zoneId || Math.abs(peer.x - camX) > cullX || Math.abs(peer.y - camY) > cullY) continue;
        pushDraw(peer.flying ? (peer.y + 99990) : peer.y, 10, peer);
      }
    }

    // Player (4-Dir Ninja Adventure sheet columns, Dive horizontal pose, Sit crouch, Roar swell, Swim clip, Fly lift, Eat bob & Hit-Flash!)
    const p = state.player, hero = window.KNG.HEROES.find(h => h.id === p.heroId) || window.KNG.HEROES[0];
    const activeWpn = (window.KNG.WEAPONS || []).find(w => w.id === p.weaponId) || (window.KNG.WEAPONS || [])[0];
    if (state.qAiming && state.qAiming.active) drawQAimingOverlay(ctx, state, hero, t, false);
    // Twin-stick 360° attack aim ray & cone under player while dragging #btn-attack
    if (state.attackAim && state.attackAim.dragged) {
      const aa = state.attackAim.angle;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,226,120,0.85)'; ctx.fillStyle = 'rgba(255,214,90,0.14)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 8);
      ctx.arc(p.x, p.y - 8, 115, aa - 0.34, aa + 0.34);
      ctx.closePath(); ctx.fill();
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 8); ctx.lineTo(p.x + Math.cos(aa) * 210, p.y - 8 + Math.sin(aa) * 210); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    // 360° Mount Special Skill Aim Arrow (Mobile Hold-and-Drag / PC Preview)
    if (state.mountSkillAim && state.mountSkillAim.active && state.mounted) {
      const msa = state.mountSkillAim;
      const aimR = Math.min(340, msa.range || 260);
      const col = msa.color || '#2ae8ff';
      ctx.save();
      ctx.strokeStyle = col; ctx.globalAlpha = 0.85; ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 10);
      ctx.lineTo(p.x + Math.cos(msa.angle) * aimR, p.y - 10 + Math.sin(msa.angle) * aimR);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = col; ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.arc(p.x + Math.cos(msa.angle) * aimR, p.y - 10 + Math.sin(msa.angle) * aimR, 28, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.95; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x + Math.cos(msa.angle) * aimR, p.y - 10 + Math.sin(msa.angle) * aimR, 28, 0, Math.PI * 2); ctx.stroke();
      const ax = p.x + Math.cos(msa.angle) * aimR, ay = p.y - 10 + Math.sin(msa.angle) * aimR;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(ax + Math.cos(msa.angle) * 12, ay + Math.sin(msa.angle) * 12);
      ctx.lineTo(ax + Math.cos(msa.angle + 2.4) * 11, ay + Math.sin(msa.angle + 2.4) * 11);
      ctx.lineTo(ax + Math.cos(msa.angle - 2.4) * 11, ay + Math.sin(msa.angle - 2.4) * 11);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    pushDraw(state.flying ? (p.y + 99999) : p.y, 11, p);

    drawList.length = drawCount;
    drawList.sort(cmpDrawY);
    const overheadList = R._overheadList || (R._overheadList = []);
    overheadList.length = 0;

    for (let _di = 0; _di < drawCount; _di++) {
      const _item = drawList[_di];
      const _kind = _item.kind;
      const _ref = _item.ref;
      ctx.save();
      try {
      if (_kind === 1) {
        const st = _ref;
        if (state.diving) {
          drawStructure(ctx, st, t, state.campLevels, state);
        } else {
          const occ = _tallStructSet.has(st.type) && !state.flying && plRef.y < st.y && plRef.y > st.y - 125 && Math.abs(plRef.x - st.x) < 68;
          if (occ) { ctx.save(); ctx.globalAlpha = 0.45; drawStructure(ctx, st, t, state.campLevels, state); ctx.restore(); }
          else drawStructure(ctx, st, t, state.campLevels, state);
        }
      } else if (_kind === 2) {
        const pr = _ref;
        const isDepleted = pr.hp <= 0 && !pr.falling;
        if (window.KNG.ArkVisualV213 && window.KNG.ArkVisualV213.hasEnvProp && window.KNG.ArkVisualV213.hasEnvProp(pr.kind)) {
          if (!isDepleted) {
            if (pr.falling) {
              ctx.save();
              const fp = Math.min(1, pr.falling.t / (pr.falling.dur || 0.25));
              ctx.globalAlpha = Math.max(0, 1 - fp * 0.85);
              ctx.translate(pr.x, pr.y);
              ctx.rotate((pr.falling.dir || 1) * fp * 1.45);
              ctx.translate(-pr.x, -pr.y);
            }
            window.KNG.ArkVisualV213.drawEnvProp(ctx, pr, t, zone, state, plRef);
            if (pr.falling) ctx.restore();
            if (!pr.border && pr.hp < pr.maxHp) {
              ctx.fillStyle = '#000'; ctx.fillRect(pr.x - 18, pr.y - 54, 36, 5);
              ctx.fillStyle = '#5be068'; ctx.fillRect(pr.x - 17, pr.y - 53, 34 * (pr.hp / pr.maxHp), 3);
            }
            continue;
          }
          continue;
        }
        const isTallTree = _treeKindSet.has(pr.kind);
        const isBush = _bushKindSet.has(pr.kind);
        const mType = _mineralTypeMap[pr.kind];
        const canDrawFlora = isTallTree && typeof R.drawFloraTree === 'function';
        const canDrawBush = isBush && typeof R.drawFloraBush === 'function';
        const canDrawMineral = !!mType && typeof R.drawMineralNode === 'function';
        if (canDrawFlora || canDrawBush || canDrawMineral) {
          let drew = false;
          if (pr.falling) {
            ctx.save();
            const fp = Math.min(1, pr.falling.t / (pr.falling.dur || 0.25));
            ctx.globalAlpha = Math.max(0, 1 - fp * 0.85);
            ctx.translate(pr.x, pr.y);
            ctx.rotate((pr.falling.dir || 1) * fp * 1.45);
            ctx.translate(-pr.x, -pr.y);
          }
          if (canDrawFlora) {
            drew = R.drawFloraTree(ctx, pr, t, state.zoneId, state);
          } else if (canDrawBush && !isDepleted) {
            drew = R.drawFloraBush(ctx, pr, t, state.zoneId);
          } else if (canDrawMineral) {
            _mineralScratch.x = pr.x; _mineralScratch.y = pr.y; _mineralScratch.kind = pr.kind;
            _mineralScratch.hp = pr.hp; _mineralScratch.maxHp = pr.maxHp; _mineralScratch.seed = pr.seed;
            _mineralScratch.border = pr.border; _mineralScratch.shakeT = pr.shakeT; _mineralScratch.falling = pr.falling;
            _mineralScratch.regrowAt = pr.regrowAt; _mineralScratch.type = mType;
            drew = R.drawMineralNode(ctx, _mineralScratch, t, state.zoneId);
          }
          if (pr.falling) ctx.restore();
          if (drew) {
            if (pr.kind === 'glow_shroom' && !isDepleted && q !== 'low') {
              const gl = 0.18 + 0.08 * Math.sin(t * 3 + pr.x * 0.1);
              ctx.fillStyle = `rgba(78,230,255,${gl})`; ctx.beginPath(); ctx.arc(pr.x, pr.y - 2, 22, 0, Math.PI * 2); ctx.fill();
            }
            if (!isDepleted && pr.hp < pr.maxHp && !pr.border) {
              ctx.fillStyle = '#000'; ctx.fillRect(pr.x - 18, pr.y - 54, 36, 5);
              ctx.fillStyle = '#5be068'; ctx.fillRect(pr.x - 17, pr.y - 53, 34 * (pr.hp / pr.maxHp), 3);
            }
            continue;
          }
        }
        if (isDepleted) continue;
        const occ = isTallTree && !state.flying && plRef.y < pr.y && plRef.y > pr.y - 110 && Math.abs(plRef.x - pr.x) < 48;
        ctx.save();
        if (pr.falling) {
          const fp = Math.min(1, pr.falling.t / (pr.falling.dur || 0.25));
          ctx.globalAlpha = Math.max(0, 1 - fp * 0.85);
          ctx.translate(pr.x, pr.y);
          ctx.rotate((pr.falling.dir || 1) * fp * 1.45);
          ctx.translate(-pr.x, -pr.y);
        } else if (occ) {
          ctx.globalAlpha = 0.45;
        }
        const tsNat = R.assets.ts_nature;
        const nr = NATURE_RECTS[pr.kind];
        const shakeX = pr.shakeT > 0 ? Math.sin(t * 58) * 5 * Math.min(1, pr.shakeT * 4) : 0;
        const shakeRot = pr.shakeT > 0 ? Math.sin(t * 48) * 0.08 * Math.min(1, pr.shakeT * 4) : 0;
        if (isImgReady(tsNat) && nr) {
          const isSmallNat = _smallPropSet.has(pr.kind);
          const sc = pr.kind === 'loose_stone' ? 1.5 : pr.kind === 'tall_grass' ? 1.9 : isSmallNat ? (nr.sw >= 48 ? 2.0 : 2.3) : (nr.sw >= 48 ? 3.8 : 4.4);
          const dw = Math.round(nr.sw * sc), dh = Math.round(nr.sh * sc);
          if (pr.kind !== 'tall_grass') drawShadow(ctx, pr.x, pr.y, Math.min(42, dw * 0.36), Math.max(7, dh * 0.10), 0.32);
          const swayable = _swayableSet.has(pr.kind);
          if ((swayable && q !== 'low') || pr.shakeT > 0) {
            const sway = (swayable && q !== 'low' ? Math.sin(t * 2.1 + pr.x * 0.05) * 0.04 : 0) + shakeRot;
            ctx.save();
            ctx.translate(pr.x + shakeX, pr.y);
            ctx.transform(1, 0, sway, 1, 0, 0);
            ctx.drawImage(tsNat, nr.sx, nr.sy, nr.sw, nr.sh, -dw / 2, -dh + 4, dw, dh);
            ctx.restore();
          } else {
            ctx.drawImage(tsNat, nr.sx, nr.sy, nr.sw, nr.sh, Math.round(pr.x + shakeX - dw / 2), Math.round(pr.y - dh + 4), dw, dh);
          }
        } else {
          const isSmall = _smallPropSet.has(pr.kind);
          const sz = pr.kind === 'loose_stone' ? 24 : pr.kind === 'tall_grass' ? 30 : pr.kind === 'bush' ? 34 : isSmall ? 44 : 142;
          if (pr.kind === 'loose_stone') drawShadow(ctx, pr.x, pr.y + 1, 8, 3.5, 0.32);
          else if (pr.kind !== 'tall_grass') drawShadow(ctx, pr.x, pr.y, isSmall ? 16 : 36, isSmall ? 6 : 12, 0.34);
          const sprKind = (pr.kind === 'bush' && zone.terrainStyle === 'snow') ? 'bush_snow' : pr.kind;
          const propImg = pr.kind === 'loose_stone' ? R.bakeLooseStone() : R.bakeTree(sprKind);
          ctx.drawImage(propImg, Math.round(pr.x + shakeX - sz / 2), Math.round(pr.y - sz + 8), sz, sz);
        }
        ctx.restore();
        if (pr.kind === 'glow_shroom' && q !== 'low') {
          const gl = 0.18 + 0.08 * Math.sin(t * 3 + pr.x * 0.1);
          ctx.fillStyle = `rgba(78,230,255,${gl})`; ctx.beginPath(); ctx.arc(pr.x, pr.y - 2, 22, 0, Math.PI * 2); ctx.fill();
        }
        if (pr.hp < pr.maxHp && !pr.border) { ctx.fillStyle = '#000'; ctx.fillRect(pr.x - 18, pr.y - 54, 36, 5); ctx.fillStyle = '#5be068'; ctx.fillRect(pr.x - 17, pr.y - 53, 34 * (pr.hp / pr.maxHp), 3); }
      } else if (_kind === 3) {
        const b = _ref;
        if (b.type === 'campfire') {
          if (window.KNG.CampBuildingModels && window.KNG.CampBuildingModels.has('campfire')) {
            window.KNG.CampBuildingModels.drawBuilding(ctx, b, t, state.campLevels, state);
          } else {
            drawShadow(ctx, b.x, b.y + 8, 22, 9); px(ctx, b.x - 14, b.y - 4, 28, 12, '#6e4728');
            ctx.fillStyle = `rgba(255,120,25,${0.75 + 0.25 * Math.sin(t * 10)})`; ctx.beginPath(); ctx.moveTo(b.x - 10, b.y); ctx.lineTo(b.x, b.y - 24 - Math.sin(t * 12) * 4); ctx.lineTo(b.x + 10, b.y); ctx.closePath(); ctx.fill();
          }
        } else if (b.type === 'dino_gate') {
          drawShadow(ctx, b.x, b.y + 14, 46, 13); px(ctx, b.x - 42, b.y - 44, 16, 58, '#6e4728'); px(ctx, b.x + 26, b.y - 44, 16, 58, '#6e4728'); px(ctx, b.x - 46, b.y - 52, 92, 14, '#59391f');
          ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.strokeRect(b.x - 42, b.y - 44, 16, 58); ctx.strokeRect(b.x + 26, b.y - 44, 16, 58); ctx.strokeRect(b.x - 46, b.y - 52, 92, 14);
        } else if (window.KNG.ArkSurvivalV220 && window.KNG.ArkSurvivalV220.drawDeployable) {
          window.KNG.ArkSurvivalV220.drawDeployable(ctx, b, t, state);
        }
      } else if (_kind === 4) {
        const sd = _ref;
        if (window.KNG.EnvWorldNodes && typeof window.KNG.EnvWorldNodes.drawSupplyDrop === 'function') {
          window.KNG.EnvWorldNodes.drawSupplyDrop(ctx, sd, t);
        } else {
          const bCol = sd.color || '#2ae8ff';
          const rr = 24 + (t * 24) % 26;
          ctx.strokeStyle = bCol; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(sd.x, sd.y + 4, rr, rr * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
          px(ctx, sd.x - 18, sd.y - 26, 36, 28, '#2b4c6e'); ctx.strokeStyle = bCol; ctx.lineWidth = 2.5; ctx.strokeRect(sd.x - 18, sd.y - 26, 36, 28);
        }
        const sdX = sd.x, sdY = sd.y, sdName = sd.rarityName || '';
        overheadList.push(() => {
          ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center';
          ctx.fillStyle = '#0b0d12'; ctx.fillText('[E] Hòm Tiếp Tế ' + sdName, sdX + 1, sdY - 82);
          ctx.fillStyle = '#ffe875'; ctx.fillText('[E] Hòm Tiếp Tế ' + sdName, sdX, sdY - 83);
        });
      } else if (_kind === 5) {
        const ch = _ref;
        drawShadow(ctx, ch.x, ch.y + 12, 18, 7, 0.25);
        const tsEl = R.assets.ts_element;
        if (isImgReady(tsEl)) {
          const sx = ch.opened ? 112 : (ch.tier === 'silver' ? 48 : 96);
          const sy = (!ch.opened && ch.tier === 'silver') ? 16 : 0;
          ctx.drawImage(tsEl, sx, sy, 16, 16, ch.x - 24, ch.y - 32, 48, 48);
        } else {
          ctx.drawImage(R.bakeChest(ch.tier, ch.opened), ch.x - 24, ch.y - 32, 48, 48);
        }
      } else if (_kind === 6) {
        const eg = _ref;
        const isFert = eg.fertilized !== false;
        const wob = isFert ? Math.sin(t * 8 + eg.x) * 0.14 : 0;
        const rx = eg.itemId === 'egg_special' ? 11 : eg.itemId === 'egg_large' ? 10 : eg.itemId === 'egg_small' ? 7 : 8.5;
        const ry = Math.round(rx * 1.28);
        drawShadow(ctx, eg.x, eg.y + 8, rx + 3, 5);
        ctx.save(); ctx.translate(eg.x, eg.y - 4); ctx.rotate(wob);
        if (isFert) {
          if (eg.isWildNest) {
            ctx.fillStyle = 'rgba(138, 98, 48, 0.75)';
            ctx.beginPath(); ctx.ellipse(0, 7, rx + 9, 6.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = `rgba(255, 224, 102, ${(0.55 + 0.25 * Math.sin(t * 4 + eg.x)).toFixed(2)})`;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(0, 7, rx + 11, 8, 0, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.fillStyle = `rgba(255,130,45,${(0.24 + 0.14 * Math.sin(t * 6 + eg.x)).toFixed(2)})`;
          ctx.beginPath(); ctx.arc(0, 0, rx + 7, 0, Math.PI * 2); ctx.fill();
          if (eg.element && window.KNG.ELEMENTS[eg.element]) {
            ctx.fillStyle = window.KNG.ELEMENTS[eg.element].glow;
            ctx.beginPath(); ctx.arc(0, 0, rx + 4, 0, Math.PI * 2); ctx.fill();
          }
          const ph = ((t * 1.6 + eg.x * 0.05) % 1);
          px(ctx, -4, -6 - ph * 16, 2, 2, '#ffaa44');
          px(ctx, 4, -8 - ((ph + 0.5) % 1) * 16, 2, 2, '#ffe066');
        }
        ctx.fillStyle = eg.color || (isFert ? '#ffe4a8' : '#e6dfd0');
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = isFert ? '#ff7b29' : '#0b0d12'; ctx.lineWidth = 2; ctx.stroke();
        if (eg.isWildNest) {
          const spN = window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[eg.creatureId];
          const nx = eg.x, ny = eg.y - ry - 18, nLbl = `🥚 Ổ Trứng ${spN ? spN.name : eg.creatureId} Lv.${eg.eggLevel || 1}`;
          overheadList.push(() => {
            ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center';
            ctx.fillStyle = '#0b0d12'; ctx.fillText(nLbl, nx + 1, ny + 1);
            ctx.fillStyle = '#ffe97d'; ctx.fillText(nLbl, nx, ny);
          });
        }
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-Math.round(rx * 0.45), -Math.round(ry * 0.5), 3, 4);
        ctx.restore();
        if (Math.hypot(eg.x - state.player.x, eg.y - state.player.y) < 110) {
          ctx.font = 'bold 9px Consolas, monospace'; ctx.textAlign = 'center';
          const lbl = isFert ? `[E] Ấp [Lv.${eg.eggLevel || 1}]` : '[E] Nhặt Trứng';
          ctx.fillStyle = '#000'; ctx.fillText(lbl, eg.x + 1, eg.y - ry - 11);
          ctx.fillStyle = isFert ? '#ffb35c' : '#f0ece0'; ctx.fillText(lbl, eg.x, eg.y - ry - 12);
        }
      } else if (_kind === 7) {
        const c = _ref;
        const sp = c.spec || (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[c.creatureId]);
        const drew = sp && typeof R.tryDrawCustomCreature === 'function' && R.tryDrawCustomCreature(ctx, c, {
          spec: sp, x: c.x, y: c.y, time: t, quality: q, dir: c.dir || 'right', isCorpse: true, skipShadow: false
        });
        if (!drew) {
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(Math.PI / 2);
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = c.isPetCorpse ? '#7f3b3b' : '#4f4646';
          ctx.beginPath(); ctx.ellipse(0, 0, 14, 22, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        const hpPct = Math.max(0, Math.min(1, (c.corpseHp || 0) / Math.max(1, c.maxCorpseHp || 100)));
        const remS = Math.max(0, Math.ceil(((c.expiresAt || 0) - Date.now()) / 1000));
        const hasLoot = c.inv && Object.values(c.inv).some(v => v > 0);
        ctx.save();
        ctx.fillStyle = 'rgba(10,12,18,0.78)'; ctx.fillRect(c.x - 24, c.y - 34, 48, 5);
        ctx.fillStyle = '#e06040'; ctx.fillRect(c.x - 23, c.y - 33, Math.round(46 * hpPct), 3);
        ctx.font = 'bold 9px Consolas, monospace'; ctx.textAlign = 'center';
        const tag = hasLoot ? `🎒 Yên/Đồ (${remS}s)` : `☠ ${c.name || 'Xác'} (${remS}s)`;
        ctx.fillStyle = '#000'; ctx.fillText(tag, c.x + 1, c.y - 38);
        ctx.fillStyle = hasLoot ? '#ffe169' : '#d6b8b8'; ctx.fillText(tag, c.x, c.y - 39);
        ctx.restore();
      } else if (_kind === 8) {
        const e = _ref;
        if (e.isDummy) {
          if (window.KNG.CampBuildingModels && window.KNG.CampBuildingModels.drawTrainingDummy) {
            window.KNG.CampBuildingModels.drawTrainingDummy(ctx, e, t, state.campLevels);
          }
          continue;
        }
        const isFly = e.habitat === 'air';
        const bob = isFly ? Math.sin(t * 5.2 + e.x * 0.02) * 7 - 32 : 0;
        const sc = e.scale || 1, sz = Math.round(((e.spec.sizeTier || 2) >= 3 ? 72 : 58) * sc);
        const moving = !!(e.moving || e.fleeTimer > 0 || e.provoked > 0 || isFly);
        const frame = e.sleeping || e.hackable ? 0 : (moving ? Math.floor(t * (isFly ? 8.5 : 6) + (e.seed || 0)) % 4 : Math.floor(t * 1.4 + (e.seed || 0)) % 2);
        const breatheY = e.sleeping ? 0.72 : (1 + Math.sin(t * 3.1 + (e.seed || 0)) * 0.03);
        const eatBob = e.eatT > 0 ? Math.abs(Math.sin(t * 18)) * 5 : 0;
        const atkTf = (window.KNG.getAnatomicalTransform ? window.KNG.getAnatomicalTransform(e, e.spec, sc) : { dx: 0, dy: 0, rot: 0, scaleX: 1, scaleY: 1 });
        const dropZ = e.dropZ || 0;
        const climbOff = e.climbing ? -10 : 0;
        const ex = e.x + atkTf.dx, ey = e.y + atkTf.dy;
        if (isFly && q !== 'low') {
          ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
          const wa = Math.sin(t * 10 + (e.seed || 0)) * 6;
          ctx.beginPath(); ctx.moveTo(ex - sz * 0.42, ey - 20 + bob + wa); ctx.lineTo(ex - sz * 0.62, ey - 16 + bob + wa); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ex + sz * 0.42, ey - 20 + bob + wa); ctx.lineTo(ex + sz * 0.62, ey - 16 + bob + wa); ctx.stroke();
          ctx.restore();
        }
        const inWaterSurf = !state.diving && !isFly && terrain.isWater(ex, ey);
        const P1 = window.KNG.PatchPart1V144 && window.KNG.PatchPart1V144.MountAndWaterRenderer;
        const renderDir = e.roarT > 0 ? (e.faceX < 0 ? 'left' : 'right') : (!moving && !e.sleeping && Math.sin(t * 0.7 + (e.seed || 0) * 3) > 0.75 ? 'down' : (e.dir || (e.faceX < 0 ? 'left' : 'right')));
        const wTf = (P1 && inWaterSurf) ? P1.resolveTransform({
          x: ex, y: e.y + climbOff, scale: sc, dir: renderDir, habitat: e.habitat,
          creatureId: e.creatureId, name: e.name, inWater: true, animTime: t, elevation: terrain.getElev ? terrain.getElev(ex, ey) : -1
        }, { visualHeight: sz }, { inWater: true, waterDepth: (terrain.getElev && terrain.getElev(ex, ey) <= -2) ? 2 : 1 }) : null;
        const stepPulse = moving && !isFly ? (1 + Math.sin(t * 10 + (e.seed || 0)) * 0.07) : 1.0;
        const dropShrink = Math.max(0.55, 1 - dropZ * 0.008);
        if (!inWaterSurf) {
          drawShadow(ctx, ex, e.y, (isFly ? 13 : 19) * sc * stepPulse * dropShrink, (isFly ? 5.5 : 7.5) * sc * stepPulse * dropShrink, (isFly ? 0.22 : 0.34) * dropShrink);
        }
        const eSinkY = wTf ? wTf.waterSinkY : 0;
        const eCutY = (P1 && wTf) ? P1.beginWaterSubmersionClip(ctx, e.y + climbOff, wTf.clipBottomRatio, sz) : null;
        const renderedNew = typeof R.tryDrawCustomCreature === 'function' && R.tryDrawCustomCreature(ctx, e, {
          spec: e.spec, x: e.x, y: e.y + climbOff + eSinkY, time: t, quality: q,
          dir: renderDir, moving, inWater: inWaterSurf, isCorpse: !!(e.corpse || e.isCorpse), skipShadow: true
        });
        if (!renderedNew) {
          const spr = R.bakeCreature4Dir(e.spec, renderDir, frame);
          ctx.save();
          ctx.translate(ex, ey - sz * 0.36 + bob + climbOff + eatBob - dropZ + eSinkY);
          const roarSc = e.roarT > 0 ? 1.12 : 1.0;
          ctx.scale(roarSc * atkTf.scaleX, breatheY * roarSc * atkTf.scaleY);
          if (atkTf.rot) ctx.rotate(atkTf.rot);
          if (e.hitFlash > 0) ctx.rotate((e.faceX || 1) * -0.14);
          else if (e.roarT > 0) ctx.rotate((e.faceX || 1) * -0.16);
          const eFlash = (e.hitFlash > 0.005) ? Math.min(0.85, (e.hitFlash / 0.12) * 0.85) : 0;
          drawWithHitFlash(ctx, spr, -sz / 2, -sz / 2, sz, sz, eFlash);
          ctx.restore();
        }
        if (P1 && wTf && eCutY !== null) {
          P1.endWaterSubmersionAndDrawRipples(ctx, ex, eCutY, sz * 0.72, t, !!(terrain.getElev && terrain.getElev(ex, ey) <= -2));
        }
        if (q !== 'low') {
          if (e.element === 'fire') {
            for (let i = 0; i < 3; i++) {
              const ph = ((t * 2.2 + i * 0.33 + (e.seed || 0)) % 1);
              px(ctx, ex - 12 + i * 11, ey - 10 + bob + climbOff - ph * 34, 3, 3, ph < 0.5 ? '#ff9d2e' : '#ff4d1a');
            }
          } else if (e.element === 'ice') {
            for (let i = 0; i < 3; i++) {
              const ph = ((t * 1.8 + i * 0.37 + (e.seed || 0)) % 1);
              px(ctx, ex - 14 + i * 13, ey - 38 + bob + climbOff + ph * 32, 3, 3, ph < 0.5 ? '#c4f8ff' : '#47e4ff');
            }
          } else if (e.element === 'lightning') {
            if (Math.sin(t * 22 + (e.seed || 0) * 5) > 0.15) {
              ctx.strokeStyle = '#ffe545'; ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(ex - 10, ey - 28 + bob + climbOff);
              ctx.lineTo(ex - 2, ey - 20 + bob + climbOff);
              ctx.lineTo(ex + 6, ey - 26 + bob + climbOff);
              ctx.lineTo(ex + 12, ey - 16 + bob + climbOff);
              ctx.stroke();
            }
          } else if (e.element === 'poison') {
            for (let i = 0; i < 3; i++) {
              const ph = ((t * 1.6 + i * 0.4 + (e.seed || 0)) % 1);
              px(ctx, ex - 10 + i * 10, ey - 12 + bob + climbOff - ph * 26, 3, 3, ph < 0.5 ? '#8aff42' : '#42c96b');
            }
          }
          if (e.isElite) {
            const eyeDir = (e.faceX || 1) >= 0 ? 1 : -1;
            px(ctx, ex + eyeDir * 10 * sc, ey - 30 * sc + bob + climbOff, 3, 3, '#ff3b3b');
            px(ctx, ex + eyeDir * 15 * sc, ey - 30 * sc + bob + climbOff, 3, 3, '#ffe14a');
            const spPh = (t * 2.5 + (e.seed || 0)) % 1;
            px(ctx, ex - 16 * sc, ey - 18 * sc + bob + climbOff - spPh * 20, 3, 3, '#ff6a26');
            px(ctx, ex + 16 * sc, ey - 14 * sc + bob + climbOff - ((spPh + 0.5) % 1) * 20, 3, 3, '#ffd24d');
          }
        }
        if (state.interactCandidate && state.interactCandidate === e) {
          const icX = ex, icY = ey, icSc = sc, icSz = sz, icBob = bob;
          overheadList.push(() => {
            ctx.save();
            ctx.strokeStyle = 'rgba(72,240,255,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
            ctx.beginPath(); ctx.ellipse(icX, icY + 2, 24 * icSc, 10 * icSc, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(10,20,30,0.82)'; ctx.fillRect(icX - 13, icY - icSz * 0.8 + icBob - 38, 26, 13);
            ctx.fillStyle = '#7ef2ff'; ctx.fillText('[E]', icX, icY - icSz * 0.8 + icBob - 28);
            ctx.restore();
          });
        }
        const dotStr = e.statusEffects ? Object.keys(e.statusEffects).map(k => (window.KNG.DOT_DEFS && window.KNG.DOT_DEFS[k] ? window.KNG.DOT_DEFS[k].icon : '')).join('') : '';
        const arkCore = window.KNHD_ARK_CORE || window.KNG.ArkWeightStats;
        const wakeSec = e.sleeping
          ? (e.wakeupSec !== undefined ? e.wakeupSec : (arkCore && arkCore.getTorporWakeupSeconds ? arkCore.getTorporWakeupSeconds(e) : 0))
          : 0;
        const wakeFmt = e.sleeping
          ? ((arkCore && arkCore.formatTorporTime) ? arkCore.formatTorporTime(wakeSec) : `${String(Math.floor(wakeSec / 60)).padStart(2, '0')}:${String(Math.floor(wakeSec % 60)).padStart(2, '0')}`)
          : '';
        if (e.snaredTimer > 0) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const isBola = e.snareKind === 'bola';
          const col = isBola ? '#d9b57e' : (e.snareKind === 'net_large' ? '#7ef2ff' : '#c7d2e0');
          ctx.strokeStyle = col;
          ctx.lineWidth = isBola ? 2.5 : 2;
          if (isBola) {
            ctx.beginPath();
            ctx.ellipse(ex, ey - 8, 18 * sc, 7 * sc, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#5a6370';
            ctx.fillRect(Math.round(ex - 20 * sc), Math.round(ey - 10), 5, 5);
            ctx.fillRect(Math.round(ex + 16 * sc), Math.round(ey - 10), 5, 5);
          } else {
            const nw = Math.round(22 * sc), nh = Math.round(18 * sc);
            ctx.strokeRect(Math.round(ex - nw), Math.round(ey - nh * 1.4), nw * 2, nh * 1.4);
            for (let gx = -1; gx <= 1; gx++) {
              ctx.beginPath();
              ctx.moveTo(ex + gx * nw * 0.55, ey - nh * 1.4);
              ctx.lineTo(ex + gx * nw * 0.55, ey);
              ctx.stroke();
            }
            for (let gy = 1; gy <= 2; gy++) {
              ctx.beginPath();
              ctx.moveTo(ex - nw, ey - gy * nh * 0.46);
              ctx.lineTo(ex + nw, ey - gy * nh * 0.46);
              ctx.stroke();
            }
          }
          ctx.restore();
        }
        if (e.submitting) {
          ctx.save();
          const pulse = 1 + Math.sin(t * 5 + (e.seed || 0)) * 0.06;
          const rg = ctx.createRadialGradient(ex, ey, 6, ex, ey, 36 * sc * pulse);
          rg.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
          rg.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.ellipse(ex, ey, 36 * sc * pulse, 18 * sc * pulse, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(ex, ey, 26 * sc * pulse, 11 * sc * pulse, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        const _tmTag = (!e.sleeping && !e.hackable && !e.submitting && !e.isBaby && !(e.provoked > 0) && (e.tameProg || 0) > 0 && window.KNG.Taming && window.KNG.Taming.getTameMethod && window.KNG.Taming.getTameMethod(e.spec).id === 'passive') ? `🧺 Hòa bình ${Math.round(e.tameProg)}%` : '';
        const stText = (e.snaredTimer > 0 ? `🪢 TRÓI ${Math.ceil(e.snaredTimer)}s ` : '') + (e.submitting ? `👑 Đang Phục Tùng (${Math.ceil(e.submitTimer || 0)}s • E)` : e.trapped > 0 ? '⛩ BỊ BẪY' : e.sleeping ? `💤 Tỉnh: ${wakeFmt}` : e.hackable ? '⚡ EMP (E)' : e.torporFleeing ? '💫 Sắp xỉu!' : e.fleeTimer > 0 ? '🏃 Chạy!' : _tmTag ? _tmTag : e.isBaby ? (e.tameProg > 0 ? `🍼 [Non ${Math.round(e.tameProg)}%]` : '🍼 [Non]') : (e.element ? window.KNG.ELEMENTS[e.element].icon : '')) + (dotStr ? ' ' + dotStr : '');
        const npX = ex, npY = ey - sz * 0.8 + bob, npLv = e.lv, npName = e.name, npHp = e.hp, npMax = e.maxHp;
        const npOpts = {
          prefix: e.isElite ? '★ TINH ANH' : '',
          wide: e.isBoss || e.isElite, gender: e.gender, mateBoost: e.mateBoost,
          nameColor: e.isBoss ? '#ff8a5b' : e.isElite ? '#ffae38' : e.mecha ? '#78f4ff' : '#fff',
          torpor: e.torpor, maxTorpor: e.maxTorpor || 100, emp: e.emp,
          torporFleeing: !!(e.torporFleeing && !e.sleeping),
          statusText: stText.trim()
        };
        overheadList.push(() => drawNameplate(ctx, npX, npY, npLv, npName, npHp, npMax, npOpts));
      } else if (_kind === 9) {
        const pet = _ref;
        const sp = window.KNG.CREATURE_MAP[pet.creatureId]; if (!sp) continue;
        const isFly = sp.habitat === 'air';
        const bob = isFly && !pet.resting ? Math.sin(t * 5 + pet.x * 0.02) * 6 - 24 : 0;
        const dir = pet.resting ? 'down' : (pet.dir || 'right');
        const fr = pet.resting ? 0 : Math.floor(t * (isFly ? 8 : 5) + pet.x * 0.01) % 4;
        const sz = (sp.sizeTier || 2) >= 3 ? 62 : 50;
        const P1Pet = window.KNG.PatchPart1V144 && window.KNG.PatchPart1V144.MountAndWaterRenderer;
        const petInWater = !state.diving && !isFly && terrain.isWater(pet.x, pet.y);
        const pTf144 = P1Pet ? P1Pet.resolveTransform({
          x: pet.x, y: pet.y, scale: (sp.sizeTier || 2) >= 3 ? 1.1 : 0.95, dir, habitat: sp.habitat,
          creatureId: sp.id, name: pet.name, inWater: petInWater, animTime: t,
          isAirborne: isFly && !pet.resting, flyAltitude: (isFly && !pet.resting) ? 18 : 0
        }, { visualHeight: sz, saddleAnchor: { x: 0, y: -Math.round(sz * 0.42) } }, { inWater: petInWater, waterDepth: (terrain.getElev && terrain.getElev(pet.x, pet.y) <= -2) ? 2 : 1 }) : null;
        if (!petInWater) {
          drawShadow(ctx, pet.x, pet.y, pet.resting ? 18 : 15, 6.5, isFly && !pet.resting ? 0.20 : 0.34);
        }
        const petSinkY = (pTf144 && petInWater) ? pTf144.waterSinkY : 0;
        const petStealth = !!(pet._v222 && pet._v222.stealthTimer > 0);
        if (petStealth) { ctx.save(); ctx.globalAlpha = 0.28; }
        const petCutY = (P1Pet && pTf144 && petInWater) ? P1Pet.beginWaterSubmersionClip(ctx, pet.y, pTf144.clipBottomRatio, sz) : null;
        const renderedPet = typeof R.tryDrawCustomCreature === 'function' && R.tryDrawCustomCreature(ctx, pet, {
          spec: sp, x: pet.x, y: pet.y, waterSinkY: petSinkY, time: t, quality: q,
          dir: pet.resting ? 'down' : (pet.dir || 'right'), inWater: petInWater, isKO: !!pet.resting, skipShadow: true
        });
        if (!renderedPet) {
          const pTf = window.KNG.getAnatomicalTransform ? window.KNG.getAnatomicalTransform(pet, sp, 1) : { dx: 0, dy: 0, rot: 0, scaleX: 1, scaleY: 1 };
          const pDropZ = pet.dropZ || 0;
          ctx.save();
          ctx.translate(pet.x + pTf.dx, pet.y + pTf.dy + (pet.resting ? 5 : 0) + bob - pDropZ + petSinkY);
          if (pet.resting) ctx.scale(1.06, 0.72);
          else if (pet.roarT > 0) ctx.scale(1.12, 1.12);
          else ctx.scale(pTf.scaleX, pTf.scaleY);
          if (pTf.rot) ctx.rotate(pTf.rot);
          const pFlash = (pet.hitFlash > 0.005) ? Math.min(0.85, (pet.hitFlash / 0.12) * 0.85) : 0;
          drawWithHitFlash(ctx, R.bakeCreature4Dir(sp, dir, fr), -sz / 2, -sz * 0.78, sz, sz, pFlash);
          ctx.restore();
        }
        if (P1Pet && pTf144 && petCutY !== null) {
          P1Pet.endWaterSubmersionAndDrawRipples(ctx, pet.x, petCutY, sz * 0.68, t, !!(terrain.getElev && terrain.getElev(pet.x, pet.y) <= -2));
        }
        if (pet.saddle && !pet.resting) {
          if (renderedPet && pet._lockedBodyTf && window.KNG.ModelEngine && window.KNG.ModelEngine.drawLockedSaddle) {
            window.KNG.ModelEngine.drawLockedSaddle(ctx, pet._lockedBodyTf, sp);
          } else {
            const isM = !!sp.mecha;
            if (P1Pet && pTf144) {
              const sadTf = Object.assign({}, pTf144.saddle, { x: pet.x, y: pet.y - sz * 0.36 + bob - (pet.dropZ || 0) + petSinkY });
              P1Pet.drawProceduralSaddleFallback(ctx, sadTf, isM ? '#2b3e52' : '#6e4323', isM ? '#2ae8ff' : '#c9974c');
            }
          }
        }
        if (petStealth) ctx.restore();
        if (window.KNG.ArkCreatureSkillsV222 && window.KNG.ArkCreatureSkillsV222.renderPetSkillOverlays) {
          window.KNG.ArkCreatureSkillsV222.renderPetSkillOverlays(ctx, pet, pet.x, pet.y + bob + petSinkY, t);
        }
        if (pet.mutations && pet.mutations.colorHex) {
          ctx.save();
          ctx.strokeStyle = pet.mutations.colorHex;
          ctx.lineWidth = 1.6;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.ellipse(pet.x, pet.y + 3 + bob, 19, 7, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (state.interactCandidate && state.interactCandidate === pet) {
          const picX = pet.x, picY = pet.y, picSz = sz, picBob = bob;
          overheadList.push(() => {
            ctx.save();
            ctx.strokeStyle = 'rgba(255,224,102,0.88)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
            ctx.beginPath(); ctx.ellipse(picX, picY + 2, 22, 9, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(20,16,8,0.82)'; ctx.fillRect(picX - 13, picY - picSz * 0.76 + picBob - 36, 26, 13);
            ctx.fillStyle = '#ffe066'; ctx.fillText('[E]', picX, picY - picSz * 0.76 + picBob - 26);
            ctx.restore();
          });
        }
        const icons = window.KNG.Taming ? window.KNG.Taming.getBehaviorIcons(pet) : '';
        const mutBadge = (pet.mutations && pet.mutations.colorHex) ? '🧬' : '';
        const alphaBadge = pet._isPackAlpha ? '👑' : '';
        const hasPts = ((pet.pendingPts || 0) + (pet.statPts || 0)) > 0;
        const pnpX = pet.x, pnpY = pet.y - sz * 0.76 + bob, pnpLv = pet.lv, pnpName = (pet.imprinted ? '★' : '') + alphaBadge + mutBadge + pet.name, pnpHp = pet.hp, pnpMax = pet.maxHp;
        const pnpOpts = { prefix: icons, gender: pet.gender, mateBoost: pet.mateBoost, hasPendingPts: hasPts, statusText: pet.resting ? '💤' : '', nameColor: (pet.mutations && pet.mutations.colorHex) ? pet.mutations.colorHex : '#7cffb2', barColor: '#42e88a' };
        overheadList.push(() => drawNameplate(ctx, pnpX, pnpY, pnpLv, pnpName, pnpHp, pnpMax, pnpOpts));
      } else if (_kind === 10) {
        const peer = _ref;
        const h = window.KNG.HEROES.find(x => x.id === peer.heroId) || window.KNG.HEROES[0];
        const isAlly = window.KNG.MP && window.KNG.MP.isAlly && window.KNG.MP.isAlly(peer, state);
        let nameY = peer.y - 40;
        if (peer.mounted && peer.mountId && window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[peer.mountId]) {
          const msp = window.KNG.CREATURE_MAP[peer.mountId];
          if (window.KNG.ModelEngine && window.KNG.ModelEngine.hasModel(msp.id)) {
            window.KNG.ModelEngine.render(ctx, { x: peer.x, y: peer.y, scale: 1, gender: peer.mountGender || 'male', element: peer.mountElem || null, spec: msp, dir: peer.dir || 'right', moving: true }, { spec: msp, dir: peer.dir || 'right', x: peer.x, y: peer.y, time: t, quality: 'medium', landed: !peer.flying });
          } else {
            drawShadow(ctx, peer.x, peer.y + 12, 18, 8);
          }
          const seatY = peer.y - 28 - (peer.flying ? 32 : 0);
          ctx.drawImage(R.bakeHero(h, peer.dir || 'down', 0), peer.x - 18, seatY - 22, 36, 36);
          nameY = seatY - 28;
        } else {
          drawShadow(ctx, peer.x, peer.y + 12, 15, 7);
          ctx.drawImage(R.bakeHero(h, peer.dir || 'down', 0), peer.x - 24, peer.y - 40 + (peer.sitting ? 6 : 0), 48, 48);
        }
        drawNameplate(ctx, peer.x, nameY, peer.lv || 1, (peer.isGM ? '[GM] ' : '') + (peer.name || 'Đồng đội'), peer.hp || 100, peer.maxHp || 100, { nameColor: isAlly ? '#7cffb2' : '#75f4ff', barColor: isAlly ? '#42c96b' : '#2ae8ff' });
        drawEmoteBubble(ctx, peer.x, nameY - 12, peer.emote);
      } else if (_kind === 11) {
        const flyOff = state.flying ? -38 - Math.sin(t * 5) * 5 : 0;
        const dropOff = -(p.dropZ || 0);
        const climbOff = state.climbing ? -10 : 0;
        const swimBob = (state.swimming || state.diving) ? Math.sin(t * 6.5) * 3 : 0;
        const eatBob = p.eatT > 0 ? Math.abs(Math.sin(t * 16)) * 4 : 0;
        const sitY = state.sitting ? 6 : 0;
        const moving = Math.hypot(p.vx || 0, p.vy || 0) > 6;
        const pDir = p.dir || (Math.abs(Math.cos(p.aimAngle || 0)) > Math.abs(Math.sin(p.aimAngle || 0)) ? ((p.faceX || 1) < 0 ? 'left' : 'right') : (Math.sin(p.aimAngle || 0) < 0 ? 'up' : 'down'));
        if (p.emote && p.emote.until > Date.now()) drawEmoteBubble(ctx, p.x, p.y - 52 + flyOff + dropOff, p.emote);
        const dirCol = pDir === 'up' ? 1 : pDir === 'left' ? 2 : pDir === 'right' ? 3 : 0;
        const frameRow = (p.swingT > 0.35 || p.recoil > 0.5) ? 4 : (moving ? (Math.floor(t * 9) % 4) : 0);
        let riderX = p.x, riderY = p.y - 16 + flyOff + dropOff + climbOff + swimBob + eatBob + sitY;
        if (state.sitting) {
          ctx.save(); ctx.strokeStyle = 'rgba(130,255,165,0.45)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, 24, 11, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        if (state.swimming) {
          const rr = 18 + (t * 24) % 18;
          ctx.strokeStyle = 'rgba(224,252,255,0.75)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(p.x, p.y - 2, rr, rr * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (!state.diving) {
          const spPulse = moving && !state.flying ? (1 + Math.sin(t * 11) * 0.07) : 1.0;
          const sitWid = state.sitting ? 1.18 : 1.0;
          const dropShrink = Math.max(0.55, 1 - (p.dropZ || 0) * 0.008);
          if (state.mounted && state.activePet) {
            drawShadow(ctx, p.x, p.y, (state.flying ? 18 : 24) * spPulse * dropShrink, (state.flying ? 7 : 10) * spPulse * dropShrink, (state.flying ? 0.22 : 0.34) * dropShrink);
          } else {
            drawShadow(ctx, p.x, p.y, (state.flying ? 11 : 15) * spPulse * sitWid * dropShrink, (state.flying ? 4.5 : 6.5) * spPulse * sitWid * dropShrink, (state.flying ? 0.22 : state.sitting ? 0.40 : 0.34) * dropShrink);
          }
        } else {
          drawShadow(ctx, p.x, p.y + 12, 16, 5.5, 0.22);
        }
        const armObj = window.KNG.ARMORS.find(a => a.id === p.armorId);
        if ((state.swimming || state.diving) && armObj && armObj.diveLight) {
          const lg = ctx.createRadialGradient(p.x, p.y, 14, p.x, p.y, state.diving ? 250 : 175);
          lg.addColorStop(0, 'rgba(130,245,255,0.42)'); lg.addColorStop(1, 'rgba(130,245,255,0)');
          ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(p.x, p.y, state.diving ? 250 : 175, 0, Math.PI * 2); ctx.fill();
        }
        const P1Mt = window.KNG.PatchPart1V144 && window.KNG.PatchPart1V144.MountAndWaterRenderer;
        const mInWater = !!(state.mounted && !state.flying && !state.diving && terrain.isWater(p.x, p.y));
        const mDepth = (mInWater && terrain.getWaterDepth) ? terrain.getWaterDepth(p.x, p.y) : 0;
        const mSpRef = (state.mounted && state.activePet) ? window.KNG.CREATURE_MAP[state.activePet.creatureId] : null;
        const mTf144 = (P1Mt && mSpRef) ? P1Mt.resolveTransform({
          x: p.x, y: p.y, scale: 1.0, dir: pDir, habitat: mSpRef.habitat, creatureId: mSpRef.id,
          inWater: mInWater, isAirborne: !!state.flying, flyAltitude: state.flying ? Math.max(0, -flyOff) : 0,
          animTime: t, isMountedByPlayer: true
        }, { visualHeight: 52, saddleAnchor: { x: 0, y: -22 } }, { inWater: mInWater, waterDepth: mDepth }) : null;
        const mTargetSink = (mTf144 && mInWater) ? mTf144.waterSinkY : 0;
        if (state.activePet) {
          state.activePet._smoothSinkY = (state.activePet._smoothSinkY || 0) + (mTargetSink - (state.activePet._smoothSinkY || 0)) * (mInWater ? 0.25 : 0.35);
          if (!mInWater && Math.abs(state.activePet._smoothSinkY) < 0.2) state.activePet._smoothSinkY = 0;
        }
        const mSinkY = mInWater ? mTargetSink : (state.activePet ? (state.activePet._smoothSinkY || 0) : 0);
        const renderMountSprite = (msp) => {
          state.activePet.x = p.x; state.activePet.y = p.y; state.activePet.dir = pDir;
          const prevDrop = state.activePet.dropZ;
          state.activePet.dropZ = p.dropZ || 0;
          const mtCutY = (P1Mt && mTf144 && mInWater) ? P1Mt.beginWaterSubmersionClip(ctx, p.y, mTf144.clipBottomRatio, 56) : null;
          const renderedMount = typeof R.tryDrawCustomCreature === 'function' && R.tryDrawCustomCreature(ctx, state.activePet, {
            spec: msp, x: p.x, y: p.y + 4 + climbOff, externalFlyLift: flyOff, waterSinkY: mSinkY, time: t, quality: q, dir: pDir,
            moving, crouching: !!state.sitting, landed: !state.flying, inWater: mInWater || !!state.swimming, skipShadow: true
          });
          state.activePet.dropZ = prevDrop;
          if (!renderedMount) {
            const mfr = moving ? Math.floor(t * 8) % 4 : 0;
            const mspr = R.bakeCreature4Dir(msp, pDir, mfr);
            const mTf = window.KNG.getAnatomicalTransform ? window.KNG.getAnatomicalTransform(state.activePet, msp, 1) : { dx: 0, dy: 0, rot: 0, scaleX: 1, scaleY: 1 };
            ctx.save(); ctx.translate(p.x + mTf.dx, p.y - 4 + mTf.dy + flyOff + dropOff + climbOff + swimBob + mSinkY);
            if (state.activePet.roarT > 0) { ctx.scale(1.12, 1.12); ctx.rotate((p.faceX || 1) * -0.14); }
            else { ctx.scale(mTf.scaleX, mTf.scaleY); if (mTf.rot) ctx.rotate(mTf.rot); }
            ctx.drawImage(mspr, -32, -32, 64, 64); ctx.restore();
          }
          if (P1Mt && mTf144 && mtCutY !== null) {
            P1Mt.endWaterSubmersionAndDrawRipples(ctx, p.x, mtCutY, 46, t, !!(terrain.getElev && terrain.getElev(p.x, p.y) <= -2));
          }
          return renderedMount;
        };
        const msp = (state.mounted && state.activePet) ? window.KNG.CREATURE_MAP[state.activePet.creatureId] : null;
        const isLargeFlyerMount = !!(state.mounted && state.activePet && msp && (
          msp.id === 'roc' || msp.id === 'quetzal' || msp.id === 'griffin' || msp.id === 'phoenix' || msp.id === 'argentavis'
        ));
        let lockedMountTf = null;
        if (msp) {
          state.activePet.x = p.x; state.activePet.y = p.y; state.activePet.dir = pDir;
          const prevDrop = state.activePet.dropZ;
          state.activePet.dropZ = p.dropZ || 0;
          if (window.KNG.ModelEngine && window.KNG.ModelEngine.computeBodyTransform) {
            lockedMountTf = window.KNG.ModelEngine.computeBodyTransform(state.activePet, {
              spec: msp, x: p.x, y: p.y + 4 + climbOff, externalFlyLift: flyOff, waterSinkY: mSinkY, time: t, quality: q, dir: pDir,
              moving, crouching: !!state.sitting, landed: !state.flying, inWater: mInWater || !!state.swimming, skipShadow: true
            });
          }
          state.activePet.dropZ = prevDrop;
          if (lockedMountTf && lockedMountTf.saddle && Number.isFinite(lockedMountTf.saddle.x) && Number.isFinite(lockedMountTf.saddle.y)) {
            riderX = lockedMountTf.saddle.x; riderY = lockedMountTf.saddle.y - 6;
          } else {
            riderX = p.x; riderY = p.y - 30 + flyOff + dropOff + climbOff + swimBob + mSinkY;
          }
          renderMountSprite(msp);
          if (window.KNG.ArkCreatureSkillsV222 && window.KNG.ArkCreatureSkillsV222.renderPetSkillOverlays) {
            window.KNG.ArkCreatureSkillsV222.renderPetSkillOverlays(ctx, state.activePet, p.x, p.y + flyOff + dropOff + mSinkY, t);
          }
          if (state.activePet._lockedBodyTf) {
            lockedMountTf = state.activePet._lockedBodyTf;
            if (lockedMountTf.saddle && Number.isFinite(lockedMountTf.saddle.x) && Number.isFinite(lockedMountTf.saddle.y)) {
              riderX = lockedMountTf.saddle.x; riderY = lockedMountTf.saddle.y - 6;
            }
          }
        }
        const riderRot = (lockedMountTf && lockedMountTf.saddle && Number.isFinite(lockedMountTf.saddle.rot)) ? lockedMountTf.saddle.rot : 0;
        const wAng = p.aimAngle || 0;
        const handX = riderX + Math.cos(wAng) * 10;
        const handY = riderY + 4 + Math.sin(wAng) * 6;
        if (msp) {
          ctx.globalAlpha = 1;
          if (lockedMountTf && window.KNG.ModelEngine && window.KNG.ModelEngine.drawLockedSaddle) {
            window.KNG.ModelEngine.drawLockedSaddle(ctx, lockedMountTf, msp);
          } else {
            const mIsM = !!msp.mecha;
            if (P1Mt && mTf144) {
              P1Mt.drawProceduralSaddleFallback(ctx, Object.assign({}, mTf144.saddle, { x: riderX, y: riderY + 6, rot: riderRot }), mIsM ? '#2b3e52' : '#6e4323', mIsM ? '#2ae8ff' : '#c9974c');
            }
          }
        }
        if (pDir === 'up' || Math.sin(wAng) < -0.55) {
          if (state.equippedSnare && !state.mounted) drawHeldSnareSprite(ctx, state, handX, handY, t);
          else drawHeldWeapon(ctx, p, activeWpn, handX, handY);
        }
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.translate(riderX, riderY);
        if (state.mounted && riderRot) ctx.rotate(riderRot);
        if (state.mounted) ctx.scale(0.96, 0.90);
        else if (state.sitting) ctx.scale(1.06, 0.82);
        else if (state.sprinting && moving) ctx.rotate((p.faceX || 1) * 0.10);
        if (state.diving) ctx.rotate((pDir === 'left' ? -1.15 : pDir === 'right' ? 1.15 : pDir === 'up' ? 0 : 0.25) + Math.sin(t * 8) * 0.08);
        const ext = hero.spriteKey && R.assets[hero.spriteKey];
        const heroFlash = (p.hitFlash > 0.005) ? Math.min(0.85, (p.hitFlash / 0.12) * 0.85) : 0;
        if (state.mounted) {
          ctx.save();
          ctx.globalAlpha = 1;
          if (!isLargeFlyerMount) {
            ctx.beginPath(); ctx.rect(-24, -28, 48, 34); ctx.clip();
          }
          if (ext && ext.complete && ext.naturalWidth >= 64) {
            ctx.drawImage(ext, dirCol * 16, frameRow * 16, 16, 16, -24, -26, 48, 48);
          } else {
            drawWithHitFlash(ctx, R.bakeHero(hero, pDir, frameRow % 4), -24, -26, 48, 48, heroFlash);
          }
          ctx.restore();
          if (pDir === 'left' || pDir === 'right') {
            const lx = pDir === 'right' ? 4 : -10;
            px(ctx, lx, 6, 8, 5, '#0b0d12'); px(ctx, lx + 1, 7, 6, 3, '#3b4a66');
            px(ctx, lx + (pDir === 'right' ? 3 : 0), 9, 5, 7, '#0b0d12'); px(ctx, lx + (pDir === 'right' ? 4 : 1), 10, 3, 5, '#593720');
          } else {
            px(ctx, -11, 7, 5, 8, '#0b0d12'); px(ctx, -10, 8, 3, 6, '#3b4a66'); px(ctx, -10, 12, 3, 3, '#593720');
            px(ctx, 6, 7, 5, 8, '#0b0d12'); px(ctx, 7, 8, 3, 6, '#3b4a66'); px(ctx, 7, 12, 3, 3, '#593720');
          }
        } else if (ext && ext.complete && ext.naturalWidth >= 64) {
          ctx.drawImage(ext, dirCol * 16, frameRow * 16, 16, 16, -24, -26, 48, 48);
          if (heroFlash > 0) {
            ctx.fillStyle = `rgba(255,255,255,${(heroFlash * 0.72).toFixed(2)})`;
            ctx.fillRect(-14, -20, 28, 38);
          }
        } else {
          drawWithHitFlash(ctx, R.bakeHero(hero, pDir, frameRow % 4), -24, -26, 48, 48, heroFlash);
        }
        if (state.swimming) {
          ctx.fillStyle = 'rgba(28,145,190,0.42)'; ctx.fillRect(-18, 4, 36, 18);
        }
        ctx.restore();
        if (msp && !isLargeFlyerMount && pDir === 'down' && window.KNG.ModelEngine && window.KNG.ModelEngine.drawCreatureHeadOverlay) {
          window.KNG.ModelEngine.drawCreatureHeadOverlay(ctx, state.activePet, {
            spec: msp, x: p.x, y: p.y + 4 + climbOff, externalFlyLift: flyOff, waterSinkY: mSinkY, time: t, quality: q, dir: pDir,
            moving, crouching: !!state.sitting, landed: !state.flying, inWater: mInWater || !!state.swimming, skipShadow: true
          });
        } else if (msp && !isLargeFlyerMount && pDir === 'up' && window.KNG.ModelEngine && window.KNG.ModelEngine.drawCreatureTailOverlay) {
          window.KNG.ModelEngine.drawCreatureTailOverlay(ctx, state.activePet, {
            spec: msp, x: p.x, y: p.y + 4 + climbOff, externalFlyLift: flyOff, waterSinkY: mSinkY, time: t, quality: q, dir: pDir,
            moving, crouching: !!state.sitting, landed: !state.flying, inWater: mInWater || !!state.swimming, skipShadow: true
          });
        }
        if (pDir !== 'up' && Math.sin(wAng) >= -0.55) {
          if (state.equippedSnare && !state.mounted) drawHeldSnareSprite(ctx, state, handX, handY, t);
          else drawHeldWeapon(ctx, p, activeWpn, handX, handY);
        }
        if (p.respawnShield > 0) {
          const sa = 0.45 + 0.3 * Math.sin(t * 14);
          ctx.save();
          ctx.strokeStyle = `rgba(120,245,255,${sa})`; ctx.lineWidth = 2.2; ctx.setLineDash([6, 4]);
          ctx.beginPath(); ctx.arc(riderX, riderY + 2, 26, t * 2, t * 2 + Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = `rgba(255,230,110,${sa * 0.85})`; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(riderX, riderY + 2, 22, -t * 2.5, -t * 2.5 + Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        const pDots = (p.respawnShield > 0 ? '🛡️ ' : '') + (state.sitting ? '🧘 ' : '') + (state.climbing ? '🧗 ' : '') + (p.statusEffects ? Object.keys(p.statusEffects).map(k => (window.KNG.DOT_DEFS && window.KNG.DOT_DEFS[k] ? window.KNG.DOT_DEFS[k].icon : '')).join('') : '');
        if (p.statusEffects && window.KNG.PixelFxVFX) {
          window.KNG.PixelFxVFX.drawStatusOverlay(ctx, p, riderX, riderY + 10, t, 0.9);
        }
        const plNpX = riderX, plNpY = riderY - 24, plLv = p.lv, plName = (state.isGM ? '[GM] ' : '') + p.name, plHp = p.hp, plMax = p.maxHp;
        const plOpts = { nameColor: state.isGM ? '#ff8e8e' : '#ffe875', barColor: '#42e88a', statusText: pDots.trim() };
        overheadList.push(() => drawNameplate(ctx, plNpX, plNpY, plLv, plName, plHp, plMax, plOpts));
      }
      } catch (_err) {
      } finally {
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    }
    // v2.3.7: Vẽ toàn bộ tên, thanh máu, vòng nhắm & nút [E] LUÔN nổi lên trên tán Đại Cổ Thụ
    for (let _oi = 0; _oi < overheadList.length; _oi++) {
      ctx.save();
      try { overheadList[_oi](); } catch (_e) {}
      ctx.restore();
    }
    if (state.qAiming && state.qAiming.active) drawQAimingOverlay(ctx, state, hero, t, true);
    if (state.equippedSnare && !state.mounted) drawSnareAimOverlay(ctx, state, p, t);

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

    // PixelFxVFX sprite projectiles (fallback to legacy shapes)
    const pfx = window.KNG.PixelFxVFX;
    (state.projectiles || []).forEach(pr => {
      if (pr.snareId) {
        const prog = Math.max(0, Math.min(1, 1 - (pr.life || 0) / Math.max(0.05, pr.maxLife || 1)));
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        if (pr.snareId === 'bola') {
          const rot = t * 20;
          const armR = 11.5;
          ctx.translate(Math.round(pr.x), Math.round(pr.y));
          // Vệt gió xoay tròn bán trong suốt
          ctx.strokeStyle = 'rgba(224, 240, 255, 0.34)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, armR + 2, rot, rot + Math.PI * 0.72);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(245, 220, 170, 0.24)';
          ctx.beginPath();
          ctx.arc(0, 0, armR - 1, rot + Math.PI, rot + Math.PI * 1.65);
          ctx.stroke();
          // 3 dây thừng nối tâm ra 3 góc 120° kèm tạ đá tròn
          for (let i = 0; i < 3; i++) {
            const a = rot + i * (Math.PI * 2 / 3);
            const wx = Math.cos(a) * armR;
            const wy = Math.sin(a) * armR;
            ctx.strokeStyle = '#100e18';
            ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wx, wy); ctx.stroke();
            ctx.strokeStyle = '#d9b57e';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wx, wy); ctx.stroke();
            // Tạ đá tròn có viền tối
            ctx.fillStyle = '#100e18';
            ctx.beginPath(); ctx.arc(wx, wy, 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#5c6878';
            ctx.beginPath(); ctx.arc(wx, wy, 2.8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(Math.round(wx - 1), Math.round(wy - 2), 2, 1);
          }
          // Nút buộc da ở tâm
          ctx.fillStyle = '#100e18';
          ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#5c3a1e';
          ctx.beginPath(); ctx.arc(0, 0, 2.1, 0, Math.PI * 2); ctx.fill();
        } else {
          const isLg = pr.snareId === 'net_large';
          const half = (isLg ? 10 : 8) + prog * (isLg ? 11 : 9);
          const ang = Math.atan2(pr.vy || 0, pr.vx || 1) + Math.PI / 4;
          ctx.translate(Math.round(pr.x), Math.round(pr.y));
          ctx.rotate(ang);
          // Viền tối nhẹ dưới mắt lưới
          ctx.strokeStyle = isLg ? 'rgba(8, 22, 40, 0.55)' : 'rgba(28, 18, 10, 0.45)';
          ctx.lineWidth = 3;
          ctx.strokeRect(-half, -half, half * 2, half * 2);
          // Khung hình thoi & lưới đan chéo 3x3
          ctx.strokeStyle = isLg ? '#38f9ff' : '#d9b57e';
          ctx.lineWidth = 1.8;
          ctx.strokeRect(-half, -half, half * 2, half * 2);
          ctx.strokeStyle = isLg ? '#bae6fd' : '#f3dfc1';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (let g = 1; g <= 2; g++) {
            const pOff = -half + (half * 2 * g) / 3;
            ctx.moveTo(pOff, -half); ctx.lineTo(pOff, half);
            ctx.moveTo(-half, pOff); ctx.lineTo(half, pOff);
          }
          ctx.stroke();
          // 4 góc gắn tạ chì hoặc lõi cyan phát sáng
          const corners = [[-half, -half], [half, -half], [half, half], [-half, half]];
          for (let ci = 0; ci < corners.length; ci++) {
            const cx = corners[ci][0], cy = corners[ci][1];
            if (isLg) {
              ctx.fillStyle = '#0f172a';
              ctx.beginPath(); ctx.arc(cx, cy, 3.8, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#0284c7';
              ctx.beginPath(); ctx.arc(cx, cy, 2.7, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#38f9ff';
              ctx.beginPath(); ctx.arc(cx, cy, 1.8, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(Math.round(cx), Math.round(cy), 1, 1);
            } else {
              ctx.fillStyle = '#100e18';
              ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#64748b';
              ctx.beginPath(); ctx.arc(cx, cy, 2.1, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#cbd5e1';
              ctx.fillRect(Math.round(cx - 1), Math.round(cy - 1), 1, 1);
            }
          }
        }
        ctx.restore();
        return;
      }
      if (pfx && pfx.drawProjectileSprite(ctx, pr, t)) return;
      if (pr.parabolic) {
        const zH = pr.zHeight || 0;
        const shSc = Math.max(0.45, 1 - zH * 0.006);
        ctx.save();
        ctx.fillStyle = `rgba(10,10,18,${(0.38 * shSc).toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(pr.x, pr.y, (pr.radius || 7) * 1.15 * shSc, (pr.radius || 7) * 0.55 * shSc, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f1117';
        ctx.beginPath(); ctx.arc(pr.x, pr.y - zH, (pr.radius || 7) + 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pr.color || '#ff6a26';
        ctx.beginPath(); ctx.arc(pr.x, pr.y - zH, pr.radius || 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath(); ctx.arc(pr.x - 2, pr.y - zH - 2, Math.max(2, (pr.radius || 7) * 0.35), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = pr.color || '#ffe866';
        ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius || 5, 0, Math.PI * 2); ctx.fill();
      }
    });
    // Expanding Cone Breath Streams (suppressed when PixelFxVFX handles combat VFX)
    (state.breathCones || []).forEach(bc => {
      if (pfx && q !== 'low' && bc.usePixelFx !== false) return;
      const k = Math.max(0, bc.timer / bc.maxTimer);
      const prog = 1 - k;
      ctx.save();
      ctx.globalAlpha = 0.28 * k;
      ctx.fillStyle = bc.color || '#ff6a26';
      ctx.beginPath();
      ctx.moveTo(bc.x, bc.y);
      ctx.arc(bc.x, bc.y, bc.range * (0.35 + prog * 0.65), bc.ang - bc.halfAngle, bc.ang + bc.halfAngle);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.78 * k;
      for (let i = 0; i < 12; i++) {
        const frac = ((prog * 2.2 + i * 0.19) % 1);
        const a = bc.ang + Math.sin(t * 24 + i * 3.1) * bc.halfAngle * 0.92;
        const dist = bc.range * frac;
        const sz = 3 + frac * 6;
        ctx.fillStyle = i % 3 === 0 ? '#ffffff' : (bc.color || '#ff6a26');
        ctx.fillRect(bc.x + Math.cos(a) * dist - sz / 2, bc.y + Math.sin(a) * dist - sz / 2, sz, sz);
      }
      ctx.restore();
    });
    (state.fx || []).forEach(fx => {
      const k = Math.max(0, fx.life / fx.maxLife);
      // Zero Double-VFX rule: suppress legacy manual combat/impact/status shapes when PixelFxVFX is active
      if (pfx && q !== 'low') {
        if (fx.kind !== 'barrel_roll' && fx.kind !== 'whistle_wave') return;
      }
      ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = fx.color; ctx.lineWidth = fx.lineW || 4;
      if (fx.line) {
        ctx.beginPath(); ctx.moveTo(fx.x, fx.y); ctx.lineTo(fx.tx, fx.ty); ctx.stroke();
      } else if (fx.kind === 'slash') {
        const ang = fx.ang || 0;
        ctx.strokeStyle = fx.color || '#fff6b8'; ctx.lineWidth = (fx.lineW || 9) * k;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, fx.r || 42, ang - 1.05, ang + 1.05); ctx.stroke();
      } else if (fx.kind === 'tail_arc') {
        const ang = fx.ang || 0;
        ctx.strokeStyle = fx.color || '#f5dfb8'; ctx.lineWidth = (fx.lineW || 11) * k;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, fx.r || 68, ang - 1.4, ang + 1.4); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 * k;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, (fx.r || 68) * 0.85, ang - 1.1, ang + 1.1); ctx.stroke();
      } else if (fx.kind === 'ground_crack') {
        ctx.strokeStyle = '#2d2621'; ctx.lineWidth = 3 * k;
        for (let i = 0; i < 6; i++) {
          const ca = i * (Math.PI / 3) + 0.25;
          ctx.beginPath(); ctx.moveTo(fx.x, fx.y);
          ctx.lineTo(fx.x + Math.cos(ca) * 16, fx.y + Math.sin(ca) * 10);
          ctx.lineTo(fx.x + Math.cos(ca + 0.25) * 32, fx.y + Math.sin(ca + 0.25) * 20);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(218,198,162,0.85)'; ctx.lineWidth = 3 * k;
        ctx.beginPath(); ctx.ellipse(fx.x, fx.y, (fx.r || 46) * (1.2 - k * 0.5), (fx.r || 46) * 0.48 * (1.2 - k * 0.5), 0, 0, Math.PI * 2); ctx.stroke();
      } else if (fx.kind === 'horn_v') {
        const ang = fx.ang || 0, r = (fx.r || 38) * (1.15 - k * 0.3);
        ctx.translate(fx.x, fx.y); ctx.rotate(ang);
        ctx.strokeStyle = fx.color || '#fff3c4'; ctx.lineWidth = 5 * k;
        ctx.beginPath(); ctx.moveTo(-r * 0.65, -r * 0.65); ctx.lineTo(r * 0.45, 0); ctx.lineTo(-r * 0.65, r * 0.65); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5 * k;
        ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.42); ctx.lineTo(r * 0.28, 0); ctx.lineTo(-r * 0.4, r * 0.42); ctx.stroke();
      } else if (fx.kind === 'sting_jab') {
        const ang = fx.ang || 0, len = (fx.r || 44);
        ctx.strokeStyle = fx.color || '#9eff6b'; ctx.lineWidth = 4 * k;
        ctx.beginPath(); ctx.moveTo(fx.x - Math.cos(ang) * 14, fx.y - Math.sin(ang) * 14);
        ctx.lineTo(fx.x + Math.cos(ang) * len, fx.y + Math.sin(ang) * len); ctx.stroke();
        if (fx.venomArc) {
          ctx.strokeStyle = '#b45cff'; ctx.lineWidth = 3.5 * k;
          ctx.beginPath(); ctx.moveTo(fx.x - 6, fx.y - 38);
          ctx.quadraticCurveTo(fx.x + 18, fx.y - 26, fx.x, fx.y); ctx.stroke();
        }
      } else if (fx.kind === 'mecha_spark') {
        const ang = fx.ang || 0;
        ctx.strokeStyle = fx.color || '#00f7ff'; ctx.lineWidth = 5 * k;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, fx.r || 46, ang - 0.9, ang + 0.9); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * k;
        for (let i = 0; i < 6; i++) {
          const sa = ang + (i - 2.5) * 0.45;
          ctx.beginPath(); ctx.moveTo(fx.x, fx.y); ctx.lineTo(fx.x + Math.cos(sa) * (20 + (1 - k) * 18), fx.y + Math.sin(sa) * (20 + (1 - k) * 18)); ctx.stroke();
        }
      } else if (fx.kind === 'claw') {
        ctx.lineWidth = 3.5;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath(); ctx.moveTo(fx.x - 16 + i * 7, fx.y - 14); ctx.lineTo(fx.x + 12 + i * 7, fx.y + 14); ctx.stroke();
        }
      } else if (fx.kind === 'bite') {
        const gap = 12 * k + 1;
        ctx.fillStyle = '#0f1117';
        for (let i = 0; i < 4; i++) {
          const ox = (i - 1.5) * 9;
          ctx.fillRect(fx.x + ox - 3, fx.y - gap - 9, 6, 9);
          ctx.fillRect(fx.x + ox - 3, fx.y + gap, 6, 9);
        }
        ctx.fillStyle = fx.color || '#ffffff';
        for (let i = 0; i < 4; i++) {
          const ox = (i - 1.5) * 9;
          ctx.beginPath(); ctx.moveTo(fx.x + ox - 3, fx.y - gap - 8); ctx.lineTo(fx.x + ox, fx.y - gap + 2); ctx.lineTo(fx.x + ox + 3, fx.y - gap - 8); ctx.fill();
          ctx.beginPath(); ctx.moveTo(fx.x + ox - 3, fx.y + gap + 8); ctx.lineTo(fx.x + ox, fx.y + gap - 2); ctx.lineTo(fx.x + ox + 3, fx.y + gap + 8); ctx.fill();
        }
        if (k < 0.7) {
          ctx.fillStyle = '#ff3b5c';
          ctx.fillRect(fx.x - 12, fx.y - 2, 3, 3); ctx.fillRect(fx.x + 10, fx.y + 1, 3, 3);
        }
      } else if (fx.kind === 'lightning_arc') {
        // Jagged zig-zag arc lightning bolt
        const segs = 7;
        ctx.strokeStyle = fx.color || '#ffe545'; ctx.lineWidth = (fx.lineW || 4) * k;
        ctx.beginPath(); ctx.moveTo(fx.x, fx.y);
        for (let i = 1; i < segs; i++) {
          const f = i / segs;
          const jx = (Math.sin(t * 95 + i * 7.3) * 14);
          const jy = (Math.cos(t * 88 + i * 5.1) * 14);
          ctx.lineTo(fx.x + (fx.tx - fx.x) * f + jx, fx.y + (fx.ty - fx.y) * f + jy);
        }
        ctx.lineTo(fx.tx, fx.ty); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6 * k; ctx.stroke();
      } else if (fx.kind === 'roar') {
        const prog = 1 - k;
        ctx.strokeStyle = fx.color || '#ffe169'; ctx.lineWidth = 4 * k;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, 28 + prog * (fx.r || 190), 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 2.5 * k;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, 12 + prog * (fx.r || 190) * 0.72, 0, Math.PI * 2); ctx.stroke();
      } else if (fx.kind === 'pincer') {
        const ang = fx.ang || 0, r = fx.r || 30, spread = 0.35 + k * 0.65;
        ctx.translate(fx.x, fx.y); ctx.rotate(ang);
        ctx.strokeStyle = '#12151c'; ctx.lineWidth = 7 * k;
        ctx.beginPath(); ctx.arc(-6, -4, r, -spread - 0.5, -spread + 0.5); ctx.stroke();
        ctx.beginPath(); ctx.arc(-6, 4, r, spread - 0.5, spread + 0.5); ctx.stroke();
        ctx.strokeStyle = fx.color || '#ff9457'; ctx.lineWidth = 4 * k;
        ctx.beginPath(); ctx.arc(-6, -4, r, -spread - 0.5, -spread + 0.5); ctx.stroke();
        ctx.beginPath(); ctx.arc(-6, 4, r, spread - 0.5, spread + 0.5); ctx.stroke();
      } else if (fx.kind === 'tongue_whip') {
        const ext = Math.sin(k * Math.PI);
        const ex = fx.x + (fx.tx - fx.x) * ext, ey = fx.y + (fx.ty - fx.y) * ext;
        ctx.strokeStyle = '#3b0e20'; ctx.lineWidth = 7 * k; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(fx.x, fx.y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = fx.color || '#ff6f9a'; ctx.lineWidth = 4 * k;
        ctx.beginPath(); ctx.moveTo(fx.x, fx.y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.fillStyle = '#ffc7dc';
        ctx.beginPath(); ctx.arc(ex, ey, 4.5 * k + 1.5, 0, Math.PI * 2); ctx.fill();
      } else if (fx.kind === 'wing_buffet') {
        const ang = fx.ang || 0, prog = 1 - k;
        for (let i = 0; i < 3; i++) {
          const rr = (fx.r || 48) * (0.45 + prog * 1.15) + i * 16;
          ctx.strokeStyle = i === 1 ? '#ffffff' : (fx.color || '#d8f6ff');
          ctx.lineWidth = (4.5 - i * 1.1) * k;
          ctx.beginPath(); ctx.arc(fx.x, fx.y, rr, ang - 0.95, ang + 0.95); ctx.stroke();
        }
      } else if (fx.kind === 'barrel_roll') {
        const ang = fx.ang || 0, spin = (1 - k) * Math.PI * 4;
        ctx.translate(fx.x, fx.y); ctx.rotate(ang);
        ctx.strokeStyle = fx.color || '#d8f6ff'; ctx.lineWidth = 4 * k;
        ctx.beginPath(); ctx.ellipse(0, 0, (fx.r || 32) * 0.65, (fx.r || 32) * 1.05, 0, spin, spin + Math.PI * 1.45); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5 * k;
        ctx.beginPath(); ctx.ellipse(6, 0, (fx.r || 32) * 0.42, (fx.r || 32) * 0.72, 0, spin + 1.2, spin + Math.PI * 1.3 + 1.2); ctx.stroke();
      } else if (fx.kind === 'death_roll') {
        const spin = (1 - k) * Math.PI * 5;
        ctx.strokeStyle = '#36e3ff'; ctx.lineWidth = 5 * k;
        ctx.beginPath(); ctx.ellipse(fx.x, fx.y, fx.r || 64, (fx.r || 64) * 0.56, 0, spin, spin + Math.PI * 1.35); ctx.stroke();
        ctx.strokeStyle = fx.color || '#ff4a5e'; ctx.lineWidth = 4 * k;
        ctx.beginPath(); ctx.ellipse(fx.x, fx.y, (fx.r || 64) * 0.76, (fx.r || 64) * 0.42, 0, spin + 2.2, spin + 2.2 + Math.PI * 1.3); ctx.stroke();
      } else if (fx.kind === 'earthshaker') {
        const prog = 1 - k, rr = 22 + prog * (fx.r || 150);
        ctx.strokeStyle = fx.color || '#e0b46a'; ctx.lineWidth = 6 * k;
        ctx.beginPath(); ctx.ellipse(fx.x, fx.y, rr, rr * 0.54, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fff0c4'; ctx.lineWidth = 2.5 * k;
        ctx.beginPath(); ctx.ellipse(fx.x, fx.y, rr * 0.74, rr * 0.40, 0, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const sa = i * (Math.PI / 4) + prog * 0.2;
          const sx = fx.x + Math.cos(sa) * rr * 0.85, sy = fx.y + Math.sin(sa) * rr * 0.46;
          ctx.fillStyle = '#d6c19e'; ctx.fillRect(sx - 3, sy - 6 * k, 6, 8 * k);
        }
      } else if (fx.kind === 'whistle_wave') {
        const prog = 1 - k;
        ctx.strokeStyle = fx.color || '#38e88c'; ctx.lineWidth = 3 * k;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, 24 + prog * (fx.r || 190), 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(fx.x, fx.y, fx.r * (1.2 - k * 0.55), 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    });
    // Render Tactical Whistle Markers (ARK green chevron flash ~1.8s & red attack reticle ~2.0s)
    if (window.KNG.ArkCreatureSkillsV222 && window.KNG.ArkCreatureSkillsV222.renderBeamsAndOverlays) {
      window.KNG.ArkCreatureSkillsV222.renderBeamsAndOverlays(ctx, state, t);
    }
    if (state.rallyPoint && state.rallyPoint.zoneId === state.zoneId && state.rallyPoint.until > state.time) {
      const rp = state.rallyPoint;
      const dur = rp.maxDur || 1.8;
      const rem = Math.max(0, Math.min(1, (rp.until - state.time) / dur));
      const bounce = Math.abs(Math.sin(t * 14)) * 10;
      ctx.save();
      ctx.globalAlpha = Math.min(1, rem * 1.4);
      ctx.strokeStyle = '#38e88c';
      ctx.fillStyle = 'rgba(56,232,140,0.16)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, (rp.r || 90) * (0.4 + 0.6 * (1 - rem)), (rp.r || 90) * 0.52 * (0.4 + 0.6 * (1 - rem)), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // ARK-style green downward chevron arrow
      const cy = rp.y - 34 - bounce;
      ctx.fillStyle = '#38e88c';
      ctx.strokeStyle = '#092416';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rp.x - 14, cy - 12);
      ctx.lineTo(rp.x + 14, cy - 12);
      ctx.lineTo(rp.x, cy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#0b0d12'; ctx.fillText('▼ TẬP KẾT', rp.x + 1, cy - 17);
      ctx.fillStyle = '#7cffc4'; ctx.fillText('▼ TẬP KẾT', rp.x, cy - 18);
      ctx.restore();
    }
    if (state.whistleTarget && state.whistleTarget.ref && !state.whistleTarget.ref.dead && !state.whistleTarget.ref.sleeping && !state.whistleTarget.ref.hackable && state.whistleTarget.until > state.time) {
      const wt = state.whistleTarget.ref;
      const dur = state.whistleTarget.maxDur || 2.0;
      const leftSec = Math.max(0, state.whistleTarget.until - state.time);
      const rem = Math.max(0, Math.min(1, leftSec / dur));
      const rad = 26 + Math.sin(t * 14) * 5;
      ctx.save();
      ctx.globalAlpha = state.whistleTarget.locked ? Math.min(1, Math.max(0.18, leftSec / 1.5)) : Math.min(1, rem * 1.45);
      ctx.strokeStyle = '#ff4a4a';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(wt.x, wt.y - 14, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wt.x - rad - 7, wt.y - 14); ctx.lineTo(wt.x - rad + 7, wt.y - 14);
      ctx.moveTo(wt.x + rad - 7, wt.y - 14); ctx.lineTo(wt.x + rad + 7, wt.y - 14);
      ctx.moveTo(wt.x, wt.y - 14 - rad - 7); ctx.lineTo(wt.x, wt.y - 14 - rad + 7);
      ctx.moveTo(wt.x, wt.y - 14 + rad - 7); ctx.lineTo(wt.x, wt.y - 14 + rad + 7);
      ctx.stroke();
      ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#0b0d12'; ctx.fillText('🎯 TẤN CÔNG', wt.x + 1, wt.y - 14 - rad - 9);
      ctx.fillStyle = '#ff8a8a'; ctx.fillText('🎯 TẤN CÔNG', wt.x, wt.y - 14 - rad - 10);
      ctx.restore();
    }
    // Render pooled offscreen-baked PixelFxVFX effects (viewport-culled, zero putImageData)
    if (pfx) pfx.render(ctx, state.camX, state.camY, vw, vh, state.camZoom || 1, (state.settings && state.settings.quality) || 'high');
    // Particles (wood chips, stone sparks, leaves, blood, mecha sparks, food crumbs, shell casings, egg shells, hearts, O2 bubbles)
    (state.particles || []).forEach(pt => {
      const k = Math.max(0, pt.life / pt.maxLife);
      ctx.save(); ctx.globalAlpha = k;
      if (pt.kind === 'heart') {
        ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = '#ff69b4'; ctx.fillText('❤', pt.x, pt.y);
      } else if (pt.kind === 'bubble') {
        ctx.strokeStyle = '#c8f8ff'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size || 3.5, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = pt.color || '#fff';
        ctx.fillRect(pt.x - (pt.size || 3) / 2, pt.y - (pt.size || 3) / 2, pt.size || 3, pt.size || 3);
      }
      ctx.restore();
    });
    // Dash 3-Ghost Afterimage Trail (translucent cyan pixel ghosts!)
    (state.afterimages || []).forEach(ag => {
      const k = Math.max(0, ag.life / ag.maxLife);
      const ah = window.KNG.HEROES.find(h => h.id === ag.heroId) || hero;
      ctx.save(); ctx.globalAlpha = k * 0.45;
      ctx.drawImage(R.bakeHero(ah, ag.dir || 'down', 0), ag.x - 24, ag.y - 40, 48, 48);
      ctx.fillStyle = '#7ef2ff'; ctx.globalCompositeOperation = 'source-atop';
      ctx.fillRect(ag.x - 24, ag.y - 40, 48, 48);
      ctx.restore();
    });
    // Boss 0.55s Red Ground AoE Slam Telegraphs
    (state.bossTelegraphs || []).forEach(bt => {
      const prog = 1 - Math.max(0, bt.timer / bt.maxTimer);
      ctx.save();
      ctx.strokeStyle = `rgba(255,48,48,${0.7 + 0.3 * Math.sin(t * 28)})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bt.x, bt.y, bt.r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,35,35,0.24)';
      ctx.beginPath(); ctx.arc(bt.x, bt.y, bt.r * prog, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    // Railgun 0.35s Charging Core + Targeting Line
    (state.chargeBeams || []).forEach(cb => {
      const prog = 1 - Math.max(0, cb.timer / cb.maxTimer);
      ctx.save();
      ctx.strokeStyle = cb.color || '#00f7ff';
      ctx.globalAlpha = 0.35 + prog * 0.6;
      ctx.lineWidth = 1.5 + prog * 2.5;
      ctx.setLineDash([8, 4]);
      ctx.beginPath(); ctx.moveTo(cb.x, cb.y);
      ctx.lineTo(cb.x + Math.cos(cb.ang) * cb.range, cb.y + Math.sin(cb.ang) * cb.range);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cb.x, cb.y, 4 + prog * 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = cb.color || '#00f7ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cb.x, cb.y, 7 + prog * 13, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    });
    // Lightning strike 1.5s red warning circles in world space
    (state.lightningWarnings || []).forEach(lw => {
      const prog = 1 - Math.max(0, lw.timer / lw.maxTimer);
      ctx.save();
      ctx.strokeStyle = `rgba(255,60,60,${0.6 + 0.35 * Math.sin(t * 22)})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(lw.x, lw.y, lw.r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,50,50,0.22)';
      ctx.beginPath(); ctx.arc(lw.x, lw.y, lw.r * prog, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    // Ground Dropped Loot Bags (300s expiry, [E] pickup label)
    (state.droppedItems || []).forEach(bag => {
      if (!bag || (bag.zoneId && bag.zoneId !== state.zoneId)) return;
      const items = bag.items || {};
      const keys = Object.keys(items).filter(k => items[k] > 0);
      if (keys.length === 0) return;
      const sx = bag.x, sy = bag.y;
      const bob = Math.sin(t * 4 + (bag.x || 0) * 0.1) * 1.5;
      const totalQty = keys.reduce((a, k) => a + items[k], 0);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (bag.isDeathBag) {
        const dp = 0.65 + 0.35 * Math.sin(t * 6);
        ctx.globalAlpha = 0.22 * dp;
        ctx.fillStyle = '#ff4d4d';
        ctx.fillRect(sx - 12, sy - 240, 24, 240);
        ctx.globalAlpha = 0.45 * dp;
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(sx - 4, sy - 240, 8, 240);
        ctx.globalAlpha = 1;
      }
      let drewWorldIcon = false;
      if (keys.length === 1) {
        const dropId = bag.itemId || keys[0];
        if (window.KNG.ItemIcons && typeof window.KNG.ItemIcons.drawWorldDrop === 'function') {
          drewWorldIcon = !!window.KNG.ItemIcons.drawWorldDrop(ctx, dropId, sx, sy - 8, 26, t);
        }
      }
      if (!drewWorldIcon) {
        drawShadow(ctx, sx, sy + 2, 12, 5, 0.3);
        px(ctx, sx - 9, sy - 13 + bob, 18, 14, '#0b0d12');
        px(ctx, sx - 7, sy - 11 + bob, 14, 10, '#9c6b3b');
        px(ctx, sx - 5, sy - 15 + bob, 10, 4, '#c79252');
        px(ctx, sx - 6, sy - 8 + bob, 12, 2, '#ffe169');
      }
      ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#0b0d12'; ctx.fillText(`x${totalQty}`, sx + 1, sy - 18 + bob);
      ctx.fillStyle = '#ffe994'; ctx.fillText(`x${totalQty}`, sx, sy - 19 + bob);
      if (Math.hypot(p.x - sx, p.y - sy) <= 95) {
        const pulse = 0.72 + 0.28 * Math.sin(t * 8);
        ctx.globalAlpha = pulse;
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.fillStyle = '#0b0d12'; ctx.fillText('[E] Nhặt', sx + 1, sy + 18);
        ctx.fillStyle = '#7ef2ff'; ctx.fillText('[E] Nhặt', sx, sy + 17);
      }
      ctx.restore();
    });
    // Tap-to-Move cyan target ring
    if (state.tapMoveTarget) {
      const tm = state.tapMoveTarget;
      const pulse = 0.65 + 0.35 * Math.sin(t * 10);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = '#2ae8ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(tm.x, tm.y, 13 + Math.sin(t * 8) * 2.5, 6.5 + Math.sin(t * 8) * 1.2, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#7ef2ff';
      ctx.fillRect(Math.round(tm.x) - 2, Math.round(tm.y) - 2, 4, 4);
      ctx.restore();
    }
    // Player Reload Progress Bar
    if (state.reloadState && state.reloadState.isReloading) {
      const rx = Math.round(p.x - 20), ry = Math.round(p.y - (state.mounted ? 76 : 56));
      const rp = Math.max(0, Math.min(1, state.reloadState.reloadProg || 0));
      ctx.save();
      px(ctx, rx - 1, ry - 1, 42, 7, '#0b0d12');
      px(ctx, rx, ry, 40, 5, '#1e2738');
      px(ctx, rx, ry, Math.round(40 * rp), 5, '#ffe066');
      ctx.font = 'bold 9px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#0b0d12'; ctx.fillText('🔄 NẠP', p.x + 1, ry - 3);
      ctx.fillStyle = '#ffe994'; ctx.fillText('🔄 NẠP', p.x, ry - 4);
      ctx.restore();
    }
    // Ghost Preview for Hotbar Quick-Deploy (Campfire / Dino Gate)
    if (state.ghostPlaceId) {
      const gx = p.x + Math.cos(p.aimAngle || 0) * 58;
      const gy = p.y + Math.sin(p.aimAngle || 0) * 58;
      const gpFn = (window.KNG.ArkHudOverhaul && window.KNG.ArkHudOverhaul.drawGhostPreview)
        || (window.KNHD_PATCH_V145 && window.KNHD_PATCH_V145.HotbarAndHandHolding && window.KNHD_PATCH_V145.HotbarAndHandHolding.drawGhostPreview);
      if (gpFn) gpFn(ctx, state.ghostPlaceId, gx, gy, true, t);
    }
    // DPS Training Dummy Relocation Ghost Preview
    if (state.relocatingDummy && state.zoneId === 'camp') {
      const gx = (state.mouseWorld && state.mouseWorld.x) || (p.x + Math.cos(p.aimAngle || 0) * 70);
      const gy = (state.mouseWorld && state.mouseWorld.y) || (p.y + Math.sin(p.aimAngle || 0) * 70);
      ctx.save();
      ctx.globalAlpha = 0.65 + 0.2 * Math.sin(t * 10);
      ctx.strokeStyle = '#2ae8ff'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(gx, gy, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      px(ctx, gx - 4, gy - 34, 8, 34, '#2ae8ff');
      px(ctx, gx - 14, gy - 26, 28, 7, '#7ef2ff');
      px(ctx, gx - 7, gy - 46, 14, 14, '#ffe169');
      ctx.font = 'bold 11px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#0b0d12'; ctx.fillText('Nhấn đặt Bù Nhìn (Esc hủy)', gx + 1, gy - 55);
      ctx.fillStyle = '#7ef2ff'; ctx.fillText('Nhấn đặt Bù Nhìn (Esc hủy)', gx, gy - 56);
      ctx.restore();
    }
    const isCompactFloater = (typeof window !== 'undefined' && window.innerWidth <= 900);
    (state.floaters || []).forEach(fl => {
      ctx.save(); ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
      ctx.font = (fl.compact || isCompactFloater) ? 'bold 10px Consolas, monospace' : 'bold 13px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.fillText(fl.text, fl.x + 1, fl.y + 1); ctx.fillStyle = fl.color || '#fff'; ctx.fillText(fl.text, fl.x, fl.y); ctx.restore();
    });
    ctx.restore();

    // Subtle Stealth Vignette when Sneak / Crouch-Walk (Z) is active
    if (state.worldEvent && state.worldEvent.type === 'blood_moon') {
      ctx.save();
      ctx.fillStyle = 'rgba(110, 18, 42, 0.14)';
      ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }
    if (state.sitting) {
      ctx.save();
      const vg = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.32, vw / 2, vh / 2, Math.max(vw, vh) * 0.68);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(6,10,16,0.34)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }

    // Animated Water Caustics & Deep-Sea Tint when diving
    if (state.diving) {
      ctx.save();
      ctx.fillStyle = zone.id === 'deep_ocean' ? 'rgba(6,28,58,0.34)' : 'rgba(12,72,102,0.24)';
      ctx.fillRect(0, 0, vw, vh);
      if (q !== 'low') {
        ctx.strokeStyle = 'rgba(140,245,255,0.16)'; ctx.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          const cx = ((t * 28 + i * 190) % (vw + 240)) - 120;
          ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx - 110, vh); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(210,252,255,0.12)'; ctx.lineWidth = 2;
        for (let y = 20; y < vh; y += 72) {
          ctx.beginPath();
          for (let x = 0; x <= vw; x += 48) {
            const dy = Math.sin(x * 0.025 + t * 2.2 + y * 0.03) * 14;
            if (x === 0) ctx.moveTo(x, y + dy); else ctx.lineTo(x, y + dy);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (!zone.isCave && q !== 'low') {
      // Dynamic Weather: Aurora Borealis (snow_peaks), Blizzard, Toxic Fog, Volcanic Embers, Rain/Storm
      if (zone.id === 'snow_peaks') {
        ctx.save();
        const aurG = ctx.createLinearGradient(0, 0, vw, 130);
        aurG.addColorStop(0, `rgba(62,255,175,${0.14 + 0.06 * Math.sin(t * 1.4)})`);
        aurG.addColorStop(0.5, `rgba(110,160,255,${0.14 + 0.06 * Math.cos(t * 1.1)})`);
        aurG.addColorStop(1, 'rgba(180,80,255,0.10)');
        ctx.fillStyle = aurG; ctx.fillRect(0, 0, vw, 115);
        ctx.fillStyle = 'rgba(240,250,255,0.72)';
        for (let i = 0; i < 42; i++) {
          const sx = ((i * 89 + t * 65) % vw);
          const sy = ((i * 53 + t * 145) % vh);
          ctx.fillRect(sx, sy, 3, 3);
        }
        ctx.restore();
      } else if (zone.id === 'swamp') {
        ctx.save();
        ctx.fillStyle = `rgba(110,190,70,${0.08 + 0.03 * Math.sin(t)})`;
        ctx.fillRect(0, 0, vw, vh);
        ctx.restore();
      } else if (zone.id === 'volcano_ash') {
        ctx.save();
        ctx.fillStyle = 'rgba(255,135,35,0.68)';
        for (let i = 0; i < 26; i++) {
          const ex = ((i * 107 + Math.sin(t + i) * 30) % vw + vw) % vw;
          const ey = vh - ((i * 61 + t * 55) % vh);
          ctx.fillRect(ex, ey, 3, 3);
        }
        ctx.restore();
      }
      if (state.weather === 'rain' || state.weather === 'storm') {
        ctx.save();
        ctx.strokeStyle = 'rgba(185,225,255,0.36)'; ctx.lineWidth = 1.5;
        const cnt = state.weather === 'storm' ? 68 : 40;
        for (let i = 0; i < cnt; i++) {
          const rx = ((i * 73 - t * 240) % vw + vw) % vw;
          const ry = ((i * 59 + t * 520) % vh);
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 18); ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Night & Cave Ambient Lighting (0% shadowBlur)
    if ((state.isNight || zone.isCave) && !state.diving) {
      if (window.KNG.ArkSurvivalV220 && window.KNG.ArkSurvivalV220.drawNightLighting) {
        window.KNG.ArkSurvivalV220.drawNightLighting(ctx, state, zone, camX, camY, vw, vh, t, q);
      } else if (state.isNight && !zone.isCave) {
        ctx.save();
        ctx.fillStyle = (Number(state.flareTimer) || 0) > 0 ? 'rgba(8, 16, 40, 0.14)' : 'rgba(8, 16, 40, 0.32)';
        ctx.fillRect(0, 0, vw, vh);
        ctx.restore();
      }
    } else if ((Number(state.flareTimer) || 0) > 0 && !state.diving && p) {
      const fx = p.x - camX, fy = p.y - 12 - camY;
      const fr = 240;
      ctx.save();
      const fg = ctx.createRadialGradient(fx, fy, 8, fx, fy, fr);
      fg.addColorStop(0, 'rgba(255, 224, 102, 0.14)');
      fg.addColorStop(1, 'rgba(255, 224, 102, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Layer 2: High-altitude parallax organic cloud wisps (1.26x parallax, stronger when flying, off in caves & underwater!)
    drawOrganicCloudLayer(ctx, state, zone, camX, camY, vw, vh, t, q, 'high_wisp');

    // Crisp Pixel Signpost Pills when player walks within 280px of an open border
    if (zone.neighbors) {
      const nb = zone.neighbors;
      const drawHint = (dist, text, x, y, align) => {
        if (dist > 280) return;
        const alpha = Math.max(0.28, Math.min(0.95, (1 - dist / 280) * 1.1));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = 'bold 12px Consolas, monospace';
        const tw = Math.ceil(ctx.measureText(text).width);
        const pw = tw + 18, ph = 24;
        const rx = align === 'center' ? Math.round(x - pw / 2) : (align === 'right' ? Math.round(x - pw) : Math.round(x));
        const ry = Math.round(y - ph / 2);
        ctx.fillStyle = 'rgba(10, 18, 30, 0.86)';
        ctx.fillRect(rx, ry, pw, ph);
        ctx.strokeStyle = 'rgba(255, 211, 92, 0.78)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rx, ry, pw, ph);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#080c12'; ctx.fillText(text, rx + pw / 2 + 1, ry + ph / 2 + 1);
        ctx.fillStyle = '#ffe994'; ctx.fillText(text, rx + pw / 2, ry + ph / 2);
        ctx.restore();
      };
      if (nb.north && window.KNG.ZONES[nb.north]) drawHint(p.y, '⬆ ' + window.KNG.ZONES[nb.north].name, vw / 2, 74, 'center');
      if (nb.south && window.KNG.ZONES[nb.south]) drawHint(zone.height - p.y, '⬇ ' + window.KNG.ZONES[nb.south].name, vw / 2, vh - 30, 'center');
      if (nb.west && window.KNG.ZONES[nb.west]) drawHint(p.x, '⬅ ' + window.KNG.ZONES[nb.west].name, 20, vh / 2, 'left');
      if (nb.east && window.KNG.ZONES[nb.east]) drawHint(zone.width - p.x, window.KNG.ZONES[nb.east].name + ' ➡', vw - 20, vh / 2, 'right');
    }

    // Tap-Aim 360° / Double-Tap Attack Pixel Marker (Screen Space)
    if (state.tapAim && state.worldToScreen && typeof state.tapAim.drawAimMarker === 'function') {
      state.tapAim.drawAimMarker(ctx, state.worldToScreen);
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
    ctx.globalAlpha = 1;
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
    const _flareOnMini = (Number(state.flareTimer) || 0) > 0;
    if (_flareOnMini && state.player) {
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(state.player.x * sx, state.player.y * sy, Math.max(8, 520 * sx), 0, Math.PI * 2);
      ctx.stroke();
    }
    (state.entities || []).forEach(e => {
      if (e.dead || e.isDummy) return;
      if (_flareOnMini && state.player && Math.hypot((e.x || 0) - state.player.x, (e.y || 0) - state.player.y) <= 560) {
        const ex = Math.round(e.x * sx), ey = Math.round(e.y * sy);
        ctx.fillStyle = (e.sleeping || e.hackable) ? '#38f5c8' : '#ffdf4d';
        ctx.fillRect(ex - 2, ey - 2, e.isBoss ? 6 : 4, e.isBoss ? 6 : 4);
        ctx.strokeStyle = '#ff3b3b';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(ex - 2, ey - 2, e.isBoss ? 6 : 4, e.isBoss ? 6 : 4);
      } else {
        ctx.fillStyle = '#ff4a4a';
        ctx.fillRect(e.x * sx - 1, e.y * sy - 1, e.isBoss ? 5 : 2, e.isBoss ? 5 : 2);
      }
    });
    if (state.worldEvent && state.worldEvent.type === 'aether_meteor' && state.worldEvent.zoneId === state.zoneId) {
      ctx.fillStyle = '#2ae8ff'; ctx.fillRect(state.worldEvent.x * sx - 4, state.worldEvent.y * sy - 4, 8, 8);
      ctx.strokeStyle = '#ffe169'; ctx.lineWidth = 1.5; ctx.strokeRect(state.worldEvent.x * sx - 5, state.worldEvent.y * sy - 5, 10, 10);
    }
    Object.values(state.peers || {}).forEach(pr => {
      if (pr.zoneId !== state.zoneId) return;
      ctx.fillStyle = window.KNG.MP && window.KNG.MP.isInParty(pr.name) ? '#5be068' : '#2ae8ff';
      ctx.fillRect(pr.x * sx - 2, pr.y * sy - 2, 5, 5);
    });
    if (state.rallyPoint && state.rallyPoint.zoneId === state.zoneId && state.rallyPoint.until > state.time) {
      ctx.fillStyle = '#38e88c';
      ctx.beginPath(); ctx.arc(state.rallyPoint.x * sx, state.rallyPoint.y * sy, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.stroke();
    }
    // v2.3.7: Chấm xanh ngọc nhỏ gọn cho thú nuôi cùng khu & dấu X đỏ cho vị trí chết gần nhất
    (state.pets || []).forEach(pt => {
      if (!pt || pt.zoneId !== state.zoneId || pt.hp <= 0) return;
      ctx.fillStyle = '#38f5c8';
      ctx.fillRect(Math.round(pt.x * sx) - 1, Math.round(pt.y * sy) - 1, 3, 3);
    });
    if (state.lastDeath && state.lastDeath.zoneId === state.zoneId) {
      const dx = Math.round(state.lastDeath.x * sx), dy = Math.round(state.lastDeath.y * sy);
      ctx.strokeStyle = '#ff4d4d';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(dx - 3, dy - 3); ctx.lineTo(dx + 3, dy + 3); ctx.moveTo(dx + 3, dy - 3); ctx.lineTo(dx - 3, dy + 3); ctx.stroke();
    }
    ctx.fillStyle = '#fff'; ctx.fillRect(state.player.x * sx - 2, state.player.y * sy - 2, 5, 5);
  };

  function getWorldMapNodeColor(z) {
    if (z.id === 'camp') return '#ff9a36';
    if (z.isCave) return '#b86bff';
    if (z.isTransition) return '#2dd4bf';
    if (z.isSky) return '#7ef2ff';
    if (z.terrainStyle === 'snow') return '#cbe8ff';
    if (z.terrainStyle === 'volcano') return '#ff5e3a';
    if (z.terrainStyle === 'desert') return '#e8c26b';
    if (z.terrainStyle === 'red_canyon') return '#d96b38';
    if (z.terrainStyle === 'river') return '#34c48b';
    if (z.terrainStyle === 'coral_coast') return '#32d4d9';
    if (z.terrainStyle === 'abyssal_ocean') return '#1a6fa8';
    if (z.terrainStyle === 'ruins') return '#8ea0b8';
    if (z.isOcean || z.terrainStyle === 'beach' || z.terrainStyle === 'archipelago') return '#29a3d9';
    return '#5be068';
  }

  R.hitTestWorldMap = function(canvas, clientX, clientY) {
    if (!canvas || !window.KNG.ZONES) return null;
    const rect = canvas.getBoundingClientRect();
    const pxX = ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
    const pxY = ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;
    const hitRadius = Math.max(22, Math.round(canvas.width * 0.045));
    let best = null;
    let bestD = hitRadius;
    Object.values(window.KNG.ZONES).forEach(z => {
      if (!z.mapPos) return;
      const d = Math.hypot(z.mapPos.x * canvas.width - pxX, z.mapPos.y * canvas.height - pxY);
      if (d <= bestD) { bestD = d; best = z; }
    });
    return best;
  };

  // Continental World Map (17 Surface Zones + 6 Caves + Interactive Selection!)
  R.renderWorldMap = function(canvas, state, opts) {
    if (!canvas) return;
    const o = opts || {};
    const selId = o.selectedZoneId || null;
    const isInter = !!o.interactive;
    const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0a1626'; ctx.fillRect(0, 0, w, h);
    // Subtle nautical grid lines
    ctx.strokeStyle = 'rgba(148, 179, 214, 0.07)';
    ctx.lineWidth = 1;
    for (let gx = 40; gx < w; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
    for (let gy = 40; gy < h; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

    const zones = Object.values(window.KNG.ZONES);
    // Draw solid links for 4-way neighbors
    ctx.strokeStyle = 'rgba(240, 208, 130, 0.56)';
    ctx.lineWidth = isInter ? 2.2 : 2;
    zones.forEach(z => {
      if (!z.mapPos || !z.neighbors) return;
      Object.values(z.neighbors).forEach(nid => {
        const tz = nid && window.KNG.ZONES[nid];
        if (!tz || !tz.mapPos || z.id > tz.id) return;
        ctx.beginPath(); ctx.moveTo(z.mapPos.x * w, z.mapPos.y * h); ctx.lineTo(tz.mapPos.x * w, tz.mapPos.y * h); ctx.stroke();
      });
    });
    // Draw dashed purple links for cave portals
    ctx.save();
    ctx.strokeStyle = 'rgba(184, 107, 255, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    zones.forEach(z => {
      if (!z.mapPos || !z.portals) return;
      z.portals.forEach(pt => {
        const tz = window.KNG.ZONES[pt.target];
        if (!tz || !tz.mapPos || z.isCave) return;
        ctx.beginPath(); ctx.moveTo(z.mapPos.x * w, z.mapPos.y * h); ctx.lineTo(tz.mapPos.x * w, tz.mapPos.y * h); ctx.stroke();
      });
    });
    ctx.restore();

    // Draw zone nodes
    ctx.font = isInter ? 'bold 10px Consolas, monospace' : 'bold 9px Consolas, monospace';
    ctx.textAlign = 'center';
    zones.forEach(z => {
      if (!z.mapPos) return;
      const x = Math.round(z.mapPos.x * w), y = Math.round(z.mapPos.y * h);
      const isCur = z.id === state.zoneId;
      const isSel = selId === z.id;
      const baseR = isInter ? (z.id === 'camp' ? 11 : z.isCave ? 7 : z.isTransition ? 8 : 9.5) : (z.isCave ? 4.5 : 6.5);
      const r = isCur ? baseR + 1.5 : baseR;

      if (isCur) {
        ctx.strokeStyle = 'rgba(240, 192, 96, 0.65)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.stroke();
      }
      if (isSel) {
        ctx.strokeStyle = '#38d9f5';
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = getWorldMapNodeColor(z);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isCur ? '#f0c060' : '#0b0d12';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      if (isCur) {
        ctx.font = isInter ? '14px sans-serif' : '12px sans-serif';
        ctx.fillText('📍', x, y - r - 3);
        ctx.font = isInter ? 'bold 10px Consolas, monospace' : 'bold 9px Consolas, monospace';
      }
      // v2.3.7: Đánh dấu thú nuôi đang đậu & dấu X đỏ nơi chết gần nhất trên Bản Đồ Thế Giới
      const zPets = (state.pets || []).filter(pt => pt && pt.zoneId === z.id && pt.hp > 0);
      if (zPets.length > 0) {
        const px0 = x + r + 3, py0 = y - r;
        ctx.fillStyle = '#0b1524';
        ctx.beginPath(); ctx.arc(px0, py0, zPets.length > 1 ? 6 : 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#38f5c8';
        ctx.beginPath(); ctx.arc(px0, py0, zPets.length > 1 ? 4.5 : 3, 0, Math.PI * 2); ctx.fill();
        if (zPets.length > 1) {
          ctx.fillStyle = '#07111a'; ctx.font = 'bold 7px Consolas, monospace'; ctx.fillText(String(zPets.length), px0, py0 + 2.5);
          ctx.font = isInter ? 'bold 10px Consolas, monospace' : 'bold 9px Consolas, monospace';
        }
      }
      if (state.lastDeath && state.lastDeath.zoneId === z.id) {
        const mx0 = x - r - 3, my0 = y - r;
        ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(mx0 - 3.5, my0 - 3.5); ctx.lineTo(mx0 + 3.5, my0 + 3.5); ctx.moveTo(mx0 + 3.5, my0 - 3.5); ctx.lineTo(mx0 - 3.5, my0 + 3.5); ctx.stroke();
      }
      // v2.5.1: Đánh dấu khu vực đang diễn ra Sự Kiện Thế Giới trên Bản Đồ (0% shadowBlur)
      if (state.worldEvent && state.worldEvent.endsAt > (state.time || 0) && state.worldEvent.zoneId === z.id) {
        ctx.strokeStyle = state.worldEvent.color || '#facc15';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(x, y, r + 7, 0, Math.PI * 2); ctx.stroke();
        const evIc = state.worldEvent.icon || '⚡';
        ctx.font = isInter ? '12px sans-serif' : '10px sans-serif';
        ctx.fillText(evIc, x - r - 4, y - r - 6);
        ctx.font = isInter ? 'bold 10px Consolas, monospace' : 'bold 9px Consolas, monospace';
      }
      if (!z.isCave || isCur || isSel || isInter) {
        const lblY = y + r + (isInter ? 11 : 10);
        ctx.fillStyle = '#070c14';
        ctx.fillText(z.code, x + 1, lblY + 1);
        ctx.fillStyle = isSel ? '#38d9f5' : (isCur ? '#f0c060' : '#e8f1ff');
        ctx.fillText(z.code, x, lblY);
      }
    });
  };

  // HD Pixel portrait helper for ARK 3-column split pet inventory
  R.drawPetPortrait = function(canvas, pet) {
    if (!canvas || !pet) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#141c2b';
    ctx.fillRect(0, 0, w, h);
    const sp = window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[pet.creatureId];
    if (!sp) return;
    if (window.KNG.ModelEngine && window.KNG.ModelEngine.hasModel(sp.id)) {
      window.KNG.ModelEngine.render(ctx, {
        x: w / 2, y: h * 0.68, scale: Math.min(1.05, 42 / Math.max(38, (window.KNG.ModelEngine.getModel(sp.id) || {}).displayH || 56)),
        gender: pet.gender || 'male', element: pet.element || null, spec: sp, dir: 'right', moving: false
      }, { spec: sp, dir: 'right', x: w / 2, y: h * 0.68, time: 0.4, quality: 'high', landed: true, skipShadow: true });
      return;
    }
    const grd = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    grd.addColorStop(0, sp.accent || '#ffe169'); grd.addColorStop(1, sp.color || '#4c5a75');
    ctx.fillStyle = grd; ctx.fillRect(8, 8, w - 16, h - 16);
    ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sp.icon || '🐾', w / 2, h / 2);
  };

  window.KNG.Render = R;
})();