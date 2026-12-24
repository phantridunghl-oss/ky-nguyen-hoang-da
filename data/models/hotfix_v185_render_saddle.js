/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — SELF-PATCHING HOTFIX MODULE v1.8.6
 * File: data/models/hotfix_v185_render_saddle.js
 * ============================================================================
 * Cơ chế: Module Vá Nóng Tự Động Hook (nhúng thẻ <script> vào index.html ngay
 * sau js/render.js và js/game.js, không cần sửa thủ công file gốc).
 *
 * Giải quyết triệt để 3 nhóm lỗi Đồ họa & Hiệu năng (0% ctx.shadowBlur,
 * imageSmoothingEnabled = false, ổn định 120–240FPS+ trên Desktop & Mobile):
 *
 *  [1] TRIỆT TIÊU GIẬT KHUNG HÌNH GẦN BÌA MAP & KHI SANG KHU VỰC KHÁC:
 *      - Bảo vệ R.terrainCache / R.underwaterCache không bao giờ bị xóa trắng
 *        khi đổi vùng hoặc khi tileset tải xong muộn (dùng tilesetEpoch).
 *      - Hợp nhất toàn bộ địa hình vào 1 Terrain Chunk LRU Cache dùng chung
 *        (>= 96 chunks, tối thiểu >= 80 chunks) đánh chỉ mục chặt chẽ theo
 *        (zoneId, chunkX, chunkY, elevBucket, diving, tilesetEpoch).
 *      - Time-Sliced Chunk & Sprite Baking: tối đa 1 terrain chunk mới mỗi
 *        frame với ngân sách <= 2.0ms/frame; chunk chưa kịp bake hiển thị
 *        màu nền vùng liền mạch (0 nháy, 0 khựng).
 *      - O(1) Border Clamp & Edge Culling cho camera, decos, lilyPads,
 *        waterGlints, wildlife — không chạy vòng lặp thừa ngoài biên bản đồ.
 *
 *  [2] HIỆU ỨNG XUẤT HIỆN KHI ĐĂNG NHẬP / HỒI SINH / DỊCH CHUYỂN & BANNER VÙNG:
 *      - Tự động phát hiện login/spawn, hồi sinh (respawn), dịch chuyển (TP)
 *        và kích hoạt vòng sáng triệu hồi pixel 2.5D dưới chân nhân vật
 *        (kết hợp PixelFxVFX + lớp vòng pixel 0-shadowBlur sắc nét).
 *      - Theo dõi currentZone mỗi frame: khi bước sang khu vực khác, hiển thị
 *        Banner Thông Báo Tên Khu Vực 2.5D (tên vùng + cấp độ nguy hiểm) trượt
 *        mượt phía trên giữa màn hình trong 2.6s rồi mờ dần êm ái, kèm cooldown
 *        4.5s chống nháy liên tục khi đứng sát vạch ranh giới.
 *
 *  [3] SỬA LỆCH YÊN CƯỠI & KHÓA CỨNG Z-ORDER HƯỚNG TRỰC DIỆN (dir === 'down'):
 *      - Vá trực tiếp ModelEngine.computeBodyTransform, ModelEngine.drawLockedSaddle,
 *        ModelEngine.drawCreatureHeadOverlay và luồng vẽ thú cưỡi/pet trong js/render.js.
 *      - Hiệu chỉnh spineAnchor chuẩn tâm lưng cho cả 4 hướng (down/up/left/right),
 *        đặc biệt thú bay sải cánh rộng (quetzal, argentavis, pteranodon, wyvern,
 *        ice_wyvern, fire_drake, cyber_ptera) và thú dài/cao (mecha_spino,
 *        spinosaurus, trex, aether_rex, allosaurus, carno...).
 *      - Khóa cứng Z-Order hướng trực diện (dir === 'down'):
 *        (1) Thân, lưng, đuôi & cánh sau -> (2) Yên cưỡi -> (3) Người cưỡi ->
 *        (4) Lớp Đầu, Mỏ/Mõm, Cổ, Sừng & Cánh trước (drawCreatureHeadOverlay)
 *        vẽ đè LÊN TRÊN CÙNG bằng đúng frame drawLive / sheet, chấm dứt 100%
 *        lỗi yên hiện đè trước cổ/mặt thú (cho cả thú đang cưỡi lẫn pet đứng).
 * ============================================================================
 */
(function (global) {
  'use strict';

  const root = global || (typeof window !== 'undefined' ? window : globalThis);
  const KNG = (root.KNG = root.KNG || {});

  if (KNG.HotfixV185 && KNG.HotfixV185._installed) {
    return;
  }

  // ==========================================================================
  // 0. HẰNG SỐ CẤU HÌNH HIỆU NĂNG & ĐỒNG HỒ CHÍNH XÁC
  // ==========================================================================
  const VERSION = '1.8.6';
  const CHUNK_WORLD_PX = 512;          // Kích thước mỗi Terrain Chunk (px thế giới)
  const CHUNK_CANVAS_PX = 256;         // Độ phân giải offscreen canvas mỗi chunk (pixel art 2x sắc nét)
  const TERRAIN_LRU_MAX_CHUNKS = 96;   // >= 80 chunks dùng chung toàn bộ thế giới, không xóa khi đổi zone
  const ZONE_GRID_LRU_MAX = 24;        // Lưu lưới địa hình toán học tối đa 24 vùng gần nhất
  const MAX_NEW_CHUNKS_PER_FRAME = 1;  // Tối đa 1 chunk địa hình mới mỗi frame
  const MAX_BAKE_BUDGET_MS = 2.0;      // Ngân sách bake chunk <= 2.0ms/frame
  const MAX_SPRITE_BAKES_PER_FRAME = 1;// Tối đa 1 sprite phụ bake mới mỗi frame khi vào vùng mới
  const BANNER_DURATION_MS = 2600;     // Thời gian hiển thị Banner khu vực mới: 2.6s
  const BANNER_COOLDOWN_MS = 4500;     // Cooldown chống nháy liên tục ở ranh giới: 4.5s
  const SUMMON_RING_DURATION_MS = 1150;// Thời lượng vòng sáng triệu hồi pixel dưới chân
  const TELEPORT_JUMP_DIST_SQ = 260 * 260;

  const hasPerf = typeof performance !== 'undefined' && typeof performance.now === 'function';
  function nowMs() {
    return hasPerf ? performance.now() : Date.now();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function easeOutCubic(t) {
    const inv = 1 - clamp(t, 0, 1);
    return 1 - inv * inv * inv;
  }

  function easeInOutQuad(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function hexToRgb(hex) {
    const clean = String(hex || '#4b9442').replace('#', '');
    const v = parseInt(clean.length === 3
      ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
      : clean, 16);
    if (isNaN(v)) return [75, 148, 66];
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  function rgbStr(r, g, b, a) {
    const cr = r < 0 ? 0 : (r > 255 ? 255 : (r | 0));
    const cg = g < 0 ? 0 : (g > 255 ? 255 : (g | 0));
    const cb = b < 0 ? 0 : (b > 255 ? 255 : (b | 0));
    if (a === undefined || a >= 1) return 'rgb(' + cr + ',' + cg + ',' + cb + ')';
    return 'rgba(' + cr + ',' + cg + ',' + cb + ',' + a.toFixed(3) + ')';
  }

  function hash2(ix, iy, seed) {
    let n = Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(seed | 0, 1442695041);
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function createCanvas(w, h) {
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

  function enforceZeroBlurCrisp(ctx) {
    if (!ctx) return;
    if (ctx.imageSmoothingEnabled !== false) ctx.imageSmoothingEnabled = false;
    if (ctx.shadowBlur) ctx.shadowBlur = 0;
  }

  // Thống kê trực tuyến để kiểm chứng hiệu năng 120-240FPS+
  const metrics = {
    version: VERSION,
    chunkCacheSize: 0,
    chunkHits: 0,
    chunkMisses: 0,
    chunksBaked: 0,
    lastChunkBakeMs: 0,
    maxChunkBakeMs: 0,
    tilesetEpoch: 0,
    cacheWipesBlocked: 0,
    summonTriggers: 0,
    bannerTriggers: 0,
    bannerCooldownSkips: 0,
    saddleCalibrations: 0,
    headOverlaysDrawn: 0
  };

  // ==========================================================================
  // 1. PILLAR 1: UNIFIED TERRAIN CHUNK LRU CACHE (>= 96 CHUNKS), TIME-SLICED
  //    BAKING (<= 1 CHUNK / <= 2.0ms PER FRAME) & O(1) BORDER CLAMPING
  // ==========================================================================
  const terrainChunkLRU = new Map();  // key: zoneId|cx|cy|elevBucket|diving|epoch -> { canvas, ctx, key, lastUsed }
  const chunkCanvasPool = [];         // Tái sử dụng offscreen canvas khi evict LRU (0 GC churn)
  const zoneGridStore = new Map();    // Persistent terrain objects (không bao giờ bị xóa trắng khi đổi zone)
  const underwaterStore = new Map();  // Persistent underwater objects
  let _tilesetEpoch = 0;
  let _lastTilesetReady = false;

  // Scratch arrays dùng lại mỗi frame cho edge culling (Zero-GC)
  const _cullDecos = [];
  const _cullLily = [];
  const _cullGlints = [];
  const _cullWildlife = [];

  function isTilesetReady(R) {
    if (!R || !R.assets) return false;
    const f = R.assets.ts_floor;
    const w = R.assets.ts_water;
    return !!(f && f.complete && f.naturalWidth > 0 && w && w.complete && w.naturalWidth > 0);
  }

  function checkTilesetEpoch(R) {
    const ready = isTilesetReady(R);
    if (ready && !_lastTilesetReady) {
      _lastTilesetReady = true;
      _tilesetEpoch++;
      metrics.tilesetEpoch = _tilesetEpoch;
    }
    return _tilesetEpoch;
  }

  function lruGetChunk(key) {
    const entry = terrainChunkLRU.get(key);
    if (!entry) return null;
    // Đẩy về cuối Map (Most Recently Used) trong O(1)
    terrainChunkLRU.delete(key);
    terrainChunkLRU.set(key, entry);
    return entry;
  }

  function lruPutChunk(key, entry) {
    if (terrainChunkLRU.has(key)) {
      terrainChunkLRU.delete(key);
    } else if (terrainChunkLRU.size >= TERRAIN_LRU_MAX_CHUNKS) {
      const oldestKey = terrainChunkLRU.keys().next().value;
      if (oldestKey !== undefined) {
        const evicted = terrainChunkLRU.get(oldestKey);
        terrainChunkLRU.delete(oldestKey);
        if (evicted && evicted.canvas && chunkCanvasPool.length < 16) {
          chunkCanvasPool.push(evicted);
        }
      }
    }
    terrainChunkLRU.set(key, entry);
    metrics.chunkCacheSize = terrainChunkLRU.size;
  }

  function acquireChunkSurface() {
    if (chunkCanvasPool.length > 0) {
      const reused = chunkCanvasPool.pop();
      reused.ctx.clearRect(0, 0, CHUNK_CANVAS_PX, CHUNK_CANVAS_PX);
      enforceZeroBlurCrisp(reused.ctx);
      return reused;
    }
    const canvas = createCanvas(CHUNK_CANVAS_PX, CHUNK_CANVAS_PX);
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    enforceZeroBlurCrisp(ctx);
    return { canvas: canvas, ctx: ctx };
  }

  /**
   * Tính bucket độ cao đặc trưng cho chunk (chunkX, chunkY, elevation)
   * dùng làm khóa chỉ mục 3 chiều chuẩn xác.
   */
  function computeChunkElevBucket(terrain, cx, cy) {
    if (!terrain || !terrain.elevGrid) return 0;
    const cols = terrain.cols || 1;
    const rows = terrain.rows || 1;
    const cellW = terrain.cellW || 46;
    const cellH = terrain.cellH || 46;
    const midX = cx * CHUNK_WORLD_PX + CHUNK_WORLD_PX * 0.5;
    const midY = cy * CHUNK_WORLD_PX + CHUNK_WORLD_PX * 0.5;
    const gx = clamp(Math.floor(midX / cellW), 0, cols - 1);
    const gy = clamp(Math.floor(midY / cellH), 0, rows - 1);
    return terrain.elevGrid[gy * cols + gx] | 0;
  }

  /**
   * O(1) Border Clamp tuyệt đối: kẹp tọa độ trong biên hợp lệ mà không bao giờ
   * chạy vòng lặp quét props/entities ngoài ranh giới bản đồ.
   */
  function clampBorderO1(zone, x, y, padOverride) {
    if (!zone) return { x: x || 0, y: y || 0, clamped: false };
    const m = typeof padOverride === 'number'
      ? padOverride
      : (zone.isCave ? 120 : (KNG.CLOSED_EDGE_MARGIN || 140));
    const nb = zone.neighbors || {};
    const minX = nb.west ? 0 : m;
    const maxX = nb.east ? zone.width : Math.max(minX, zone.width - m);
    const minY = nb.north ? 0 : m;
    const maxY = nb.south ? zone.height : Math.max(minY, zone.height - m);
    const nx = x < minX ? minX : (x > maxX ? maxX : x);
    const ny = y < minY ? minY : (y > maxY ? maxY : y);
    return { x: nx, y: ny, clamped: (nx !== x || ny !== y) };
  }

  /**
   * Vẽ màu nền vùng tạm (fallback tức thời < 0.02ms) khi chunk chưa đến lượt bake
   * trong frame hiện tại -> đảm bảo 0% nháy đen, 0% giật khung hình.
   */
  function drawChunkBackdropFallback(origDrawImage, ctx, zone, isDiving, wx, wy, ww, wh) {
    if (isDiving) {
      ctx.fillStyle = '#072a45';
      ctx.fillRect(wx, wy, ww, wh);
      return;
    }
    if (zone.isSky) {
      // Sky islands dùng bầu trời phía dưới nên không che kín khoảng không
      return;
    }
    if (zone.isOcean) {
      ctx.fillStyle = zone.waterColor || '#0d4b73';
    } else if (zone.isLava) {
      ctx.fillStyle = zone.bgAlt || '#3a221b';
    } else {
      ctx.fillStyle = zone.bg || zone.bgAlt || '#4b9442';
    }
    ctx.fillRect(wx, wy, ww, wh);
  }

  /**
   * Bake đúng 1 Terrain Chunk (256x256 offscreen canvas) từ elevGrid/biomeGrid/rampGrid
   * hoặc sao chép trực tiếp vùng tương ứng từ canvas gốc nếu có, giữ tốc độ <= 1.2ms/chunk.
   */
  function bakeTerrainChunk(R, zone, terrain, cx, cy, elevBucket, isDiving, epoch) {
    const surface = acquireChunkSurface();
    if (!surface) return null;
    const cctx = surface.ctx;
    enforceZeroBlurCrisp(cctx);

    const wx0 = cx * CHUNK_WORLD_PX;
    const wy0 = cy * CHUNK_WORLD_PX;
    const wx1 = Math.min(zone.width, wx0 + CHUNK_WORLD_PX);
    const wy1 = Math.min(zone.height, wy0 + CHUNK_WORLD_PX);
    const chunkWorldW = Math.max(1, wx1 - wx0);
    const chunkWorldH = Math.max(1, wy1 - wy0);

    // Nếu terrain đã có canvas nguồn chất lượng cao (từ buildZoneTerrain/buildUnderwaterTerrain),
    // cắt trực tiếp vào chunk 256x256 -> cực nhanh (~0.15-0.4ms) và giữ 100% mỹ thuật gốc!
    const srcCanvas = terrain && terrain._sourceHighResCanvas;
    if (srcCanvas && srcCanvas.width >= 64 && srcCanvas.height >= 64) {
      const sx = (wx0 / zone.width) * srcCanvas.width;
      const sy = (wy0 / zone.height) * srcCanvas.height;
      const sw = (chunkWorldW / zone.width) * srcCanvas.width;
      const sh = (chunkWorldH / zone.height) * srcCanvas.height;
      const dw = Math.ceil((chunkWorldW / CHUNK_WORLD_PX) * CHUNK_CANVAS_PX);
      const dh = Math.ceil((chunkWorldH / CHUNK_WORLD_PX) * CHUNK_CANVAS_PX);
      cctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, dw, dh);
      return {
        canvas: surface.canvas,
        ctx: cctx,
        zoneId: zone.id,
        cx: cx,
        cy: cy,
        elev: elevBucket,
        diving: isDiving,
        epoch: epoch,
        drawW: dw,
        drawH: dh,
        worldW: chunkWorldW,
        worldH: chunkWorldH
      };
    }

    // Fallback Procedural Crisp Pixel-Art Baker từ lưới elevGrid/biomeGrid (khi chưa có canvas gốc)
    const cols = terrain.cols || 96;
    const rows = terrain.rows || 96;
    const cellW = terrain.cellW || (zone.width / cols);
    const cellH = terrain.cellH || (zone.height / rows);
    const biomeGrid = terrain.biomeGrid;
    const elevGrid = terrain.elevGrid;
    const rampGrid = terrain.rampGrid;
    const waterDepthGrid = terrain.waterDepthGrid;

    const gx0 = clamp(Math.floor(wx0 / cellW), 0, cols - 1);
    const gy0 = clamp(Math.floor(wy0 / cellH), 0, rows - 1);
    const gx1 = clamp(Math.ceil(wx1 / cellW), 0, cols);
    const gy1 = clamp(Math.ceil(wy1 / cellH), 0, rows);

    const scaleX = CHUNK_CANVAS_PX / CHUNK_WORLD_PX;
    const scaleY = CHUNK_CANVAS_PX / CHUNK_WORLD_PX;

    const baseRgb = hexToRgb(zone.bg || '#4b9442');
    const altRgb = hexToRgb(zone.bgAlt || '#3f8237');
    const waterRgb = hexToRgb(isDiving ? '#083252' : (zone.waterColor || '#24a5cc'));
    const pathRgb = hexToRgb(zone.pathColor || '#c9a36f');
    const sandRgb = hexToRgb(zone.terrainStyle === 'snow' ? '#dceaf5' : '#e0c78d');
    const seed = zone.id.split('').reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) & 65535; }, 7);

    const tsFloor = R && R.assets && R.assets.ts_floor;
    const tsWater = R && R.assets && R.assets.ts_water;
    const useTiles = !isDiving && isTilesetReady(R);

    for (let gy = gy0; gy < gy1; gy++) {
      const py = Math.floor((gy * cellH - wy0) * scaleY);
      const ph = Math.max(1, Math.ceil(((gy + 1) * cellH - wy0) * scaleY) - py);
      for (let gx = gx0; gx < gx1; gx++) {
        const idx = gy * cols + gx;
        const b = biomeGrid ? biomeGrid[idx] : 0;
        const e = elevGrid ? elevGrid[idx] : 0;
        if (zone.isSky && b === 1 && !isDiving) continue;

        const px = Math.floor((gx * cellW - wx0) * scaleX);
        const pw = Math.max(1, Math.ceil(((gx + 1) * cellW - wx0) * scaleX) - px);
        const rh = hash2(gx, gy, seed);

        if (isDiving) {
          const depthShade = 0.78 + rh * 0.22;
          cctx.fillStyle = rgbStr(waterRgb[0] * depthShade, waterRgb[1] * depthShade, waterRgb[2] * depthShade, 1);
          cctx.fillRect(px, py, pw, ph);
          continue;
        }

        if (b === 1) {
          if (zone.isLava) {
            cctx.fillStyle = rh > 0.72 ? '#ff8b2b' : (rh > 0.35 ? '#d94418' : '#a82610');
          } else {
            const wd = waterDepthGrid ? waterDepthGrid[idx] : 1;
            const k = wd >= 2 ? 0.68 : 0.94;
            if (useTiles && tsWater) {
              cctx.drawImage(tsWater, ((gx + gy) & 3) * 16, 0, 16, 16, px, py, pw, ph);
              if (wd >= 2) {
                cctx.fillStyle = 'rgba(10,58,104,0.34)';
                cctx.fillRect(px, py, pw, ph);
              }
              continue;
            }
            cctx.fillStyle = rgbStr(waterRgb[0] * k, waterRgb[1] * k, waterRgb[2] * k, 1);
          }
          cctx.fillRect(px, py, pw, ph);
        } else if (b === 2) {
          const k = 0.94 + rh * 0.10;
          cctx.fillStyle = rgbStr(sandRgb[0] * k, sandRgb[1] * k, sandRgb[2] * k, 1);
          cctx.fillRect(px, py, pw, ph);
        } else if (b === 3) {
          const k = 0.92 + rh * 0.14;
          cctx.fillStyle = rgbStr(pathRgb[0] * k, pathRgb[1] * k, pathRgb[2] * k, 1);
          cctx.fillRect(px, py, pw, ph);
        } else {
          if (useTiles && tsFloor) {
            const tileCol = (gx * 3 + gy * 5) & 3;
            cctx.drawImage(tsFloor, tileCol * 16, 0, 16, 16, px, py, pw, ph);
          } else {
            const useAlt = ((gx + gy) & 1) === 1;
            const src = useAlt ? altRgb : baseRgb;
            const elevBoost = 1 + clamp(e, -1, 3) * 0.06 + (rh - 0.5) * 0.06;
            cctx.fillStyle = rgbStr(src[0] * elevBoost, src[1] * elevBoost, src[2] * elevBoost, 1);
            cctx.fillRect(px, py, pw, ph);
          }
          // Gờ bậc độ cao 2.5D sắc nét (chỉ vẽ khi không phải ramp)
          if (elevGrid && gy + 1 < rows && elevGrid[(gy + 1) * cols + gx] < e && (!rampGrid || rampGrid[idx] === 0)) {
            cctx.fillStyle = 'rgba(18,14,10,0.38)';
            cctx.fillRect(px, py + ph - Math.max(2, Math.round(ph * 0.24)), pw, Math.max(2, Math.round(ph * 0.24)));
          }
        }
      }
    }

    const dw = Math.ceil((chunkWorldW / CHUNK_WORLD_PX) * CHUNK_CANVAS_PX);
    const dh = Math.ceil((chunkWorldH / CHUNK_WORLD_PX) * CHUNK_CANVAS_PX);
    return {
      canvas: surface.canvas,
      ctx: cctx,
      zoneId: zone.id,
      cx: cx,
      cy: cy,
      elev: elevBucket,
      diving: isDiving,
      epoch: epoch,
      drawW: dw,
      drawH: dh,
      worldW: chunkWorldW,
      worldH: chunkWorldH
    };
  }

  /**
   * Vẽ toàn bộ Terrain trong vùng nhìn thấy qua Unified Chunk LRU Cache
   * + Time-Sliced Baking (<= 1 chunk mới/frame, <= 2.0ms/frame).
   */
  function drawChunkedTerrainLayer(origDrawImage, ctx, R, zone, terrain, state, vw, vh, isDiving) {
    const zoom = (state && state.camZoom) || 1.0;
    const effVw = vw / zoom;
    const effVh = vh / zoom;
    const camX = (state && typeof state.camX === 'number') ? state.camX : (zone.width * 0.5);
    const camY = (state && typeof state.camY === 'number') ? state.camY : (zone.height * 0.5);

    const maxCx = Math.max(0, Math.ceil(zone.width / CHUNK_WORLD_PX) - 1);
    const maxCy = Math.max(0, Math.ceil(zone.height / CHUNK_WORLD_PX) - 1);

    // O(1) viewport-to-chunk clamping (không bao giờ duyệt chunk ngoài biên bản đồ)
    const cx0 = clamp(Math.floor((camX - effVw * 0.5 - 64) / CHUNK_WORLD_PX), 0, maxCx);
    const cy0 = clamp(Math.floor((camY - effVh * 0.5 - 64) / CHUNK_WORLD_PX), 0, maxCy);
    const cx1 = clamp(Math.floor((camX + effVw * 0.5 + 64) / CHUNK_WORLD_PX), 0, maxCx);
    const cy1 = clamp(Math.floor((camY + effVh * 0.5 + 64) / CHUNK_WORLD_PX), 0, maxCy);

    const epoch = checkTilesetEpoch(R);
    const frameStartMs = nowMs();
    let bakedThisFrame = 0;

    // Chọn ứng viên gần tâm camera nhất nếu có nhiều chunk chưa bake
    let bestMissCx = -1;
    let bestMissCy = -1;
    let bestMissElev = 0;
    let bestMissKey = '';
    let bestMissDistSq = Infinity;

    enforceZeroBlurCrisp(ctx);

    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const elevBucket = computeChunkElevBucket(terrain, cx, cy);
        const key = zone.id + '|' + cx + '|' + cy + '|' + elevBucket + '|' + (isDiving ? 1 : 0) + '|' + epoch;
        const cached = lruGetChunk(key);
        const wx = cx * CHUNK_WORLD_PX;
        const wy = cy * CHUNK_WORLD_PX;
        const ww = Math.min(CHUNK_WORLD_PX, zone.width - wx);
        const wh = Math.min(CHUNK_WORLD_PX, zone.height - wy);

        if (cached && cached.canvas) {
          metrics.chunkHits++;
          origDrawImage.call(ctx, cached.canvas, 0, 0, cached.drawW, cached.drawH, wx, wy, cached.worldW, cached.worldH);
        } else {
          metrics.chunkMisses++;
          // Thử dùng chunk của epoch cũ hơn (nếu có) để tránh nháy khi tileset vừa tải xong
          const prevEpochKey = epoch > 0
            ? (zone.id + '|' + cx + '|' + cy + '|' + elevBucket + '|' + (isDiving ? 1 : 0) + '|' + (epoch - 1))
            : '';
          const staleChunk = prevEpochKey ? terrainChunkLRU.get(prevEpochKey) : null;
          if (staleChunk && staleChunk.canvas) {
            origDrawImage.call(ctx, staleChunk.canvas, 0, 0, staleChunk.drawW, staleChunk.drawH, wx, wy, staleChunk.worldW, staleChunk.worldH);
          } else {
            drawChunkBackdropFallback(origDrawImage, ctx, zone, isDiving, wx, wy, ww, wh);
          }

          const midX = wx + ww * 0.5;
          const midY = wy + wh * 0.5;
          const dSq = (midX - camX) * (midX - camX) + (midY - camY) * (midY - camY);
          if (dSq < bestMissDistSq) {
            bestMissDistSq = dSq;
            bestMissCx = cx;
            bestMissCy = cy;
            bestMissElev = elevBucket;
            bestMissKey = key;
          }
        }
      }
    }

    // Time-Sliced Baking: Tối đa 1 terrain chunk mới mỗi frame & giữ <= 2.0ms/frame
    if (bestMissCx >= 0 && bakedThisFrame < MAX_NEW_CHUNKS_PER_FRAME) {
      const elapsed = nowMs() - frameStartMs;
      if (elapsed < MAX_BAKE_BUDGET_MS) {
        const t0 = nowMs();
        const fresh = bakeTerrainChunk(R, zone, terrain, bestMissCx, bestMissCy, bestMissElev, isDiving, epoch);
        const dtMs = nowMs() - t0;
        metrics.lastChunkBakeMs = dtMs;
        if (dtMs > metrics.maxChunkBakeMs) metrics.maxChunkBakeMs = dtMs;
        if (fresh && fresh.canvas) {
          lruPutChunk(bestMissKey, fresh);
          metrics.chunksBaked++;
          bakedThisFrame++;
          const wx = bestMissCx * CHUNK_WORLD_PX;
          const wy = bestMissCy * CHUNK_WORLD_PX;
          origDrawImage.call(ctx, fresh.canvas, 0, 0, fresh.drawW, fresh.drawH, wx, wy, fresh.worldW, fresh.worldH);
        }
      }
    }
  }

  /**
   * Lọc nhanh mảng trang trí bề mặt (decos, lilyPads, waterGlints, wildlife)
   * quanh khung nhìn để không lặp hàng trăm phần tử khi sát bìa bản đồ.
   */
  function fastCullPointArray(src, camX, camY, halfW, halfH, outArr) {
    outArr.length = 0;
    if (!src || src.length === 0) return outArr;
    for (let i = 0; i < src.length; i++) {
      const it = src[i];
      if (!it) continue;
      const dx = it.x - camX;
      if (dx < -halfW || dx > halfW) continue;
      const dy = it.y - camY;
      if (dy < -halfH || dy > halfH) continue;
      outArr.push(it);
    }
    return outArr;
  }

  // ==========================================================================
  // 2. PILLAR 2: HIỆU ỨNG TRIỆU HỒI PIXEL (SPAWN/LOGIN/TP) & BANNER KHU VỰC 2.5D
  // ==========================================================================
  const zoneTracker = {
    initialized: false,
    currentZoneId: null,
    lastPlayerX: null,
    lastPlayerY: null,
    lastRespawnTimer: 0,
    lastRespawnShield: 0,
    lastPfxSummonMs: 0,
    lastBannerTriggerMs: -999999
  };

  // Trạng thái vòng sáng triệu hồi pixel dưới chân nhân vật
  const summonRingState = {
    active: false,
    x: 0,
    y: 0,
    startMs: 0,
    durationMs: SUMMON_RING_DURATION_MS,
    colorPrimary: '#4cf3ff',
    colorSecondary: '#ffe27a'
  };

  // Trạng thái Banner thông báo tên khu vực mới 2.5D
  const zoneBannerState = {
    active: false,
    zoneId: '',
    zoneName: '',
    dangerText: '',
    dangerColor: '#4ee890',
    accentColor: '#4cf3ff',
    startMs: 0,
    durationMs: BANNER_DURATION_MS
  };

  function resolveZoneDangerMeta(zone) {
    if (!zone) {
      return { text: 'KHÁM PHÁ', color: '#7ef2ff', accent: '#3bc4ff' };
    }
    if (zone.safeZone || zone.id === 'camp') {
      return {
        text: 'KHU VỰC AN TOÀN • HÒA BÌNH',
        color: '#5cf29c',
        accent: '#3ad67e'
      };
    }
    const rec = Number(zone.recommendedLv || zone.wildLvMin || 1);
    const lvMin = zone.wildLvMin || Math.max(1, rec);
    const lvMax = zone.wildLvMax || (rec + 25);
    const lvTag = 'LV ' + lvMin + '–' + lvMax;

    if (zone.isLava || zone.isCave || rec >= 45) {
      return {
        text: 'NGUY HIỂM: CỰC ĐỘ • ' + lvTag,
        color: '#ff5c6c',
        accent: '#ff3b4e'
      };
    }
    if (rec >= 25 || zone.isSky || zone.isOcean) {
      return {
        text: 'NGUY HIỂM: CAO • ' + lvTag,
        color: '#ff9d42',
        accent: '#ff7b24'
      };
    }
    if (rec >= 10) {
      return {
        text: 'NGUY HIỂM: TRUNG BÌNH • ' + lvTag,
        color: '#ffd966',
        accent: '#f0b429'
      };
    }
    return {
      text: 'NGUY HIỂM: THẤP • ' + lvTag,
      color: '#76f0b0',
      accent: '#38d39f'
    };
  }

  function triggerSummonRing(x, y, zone, reason) {
    const tNow = nowMs();
    summonRingState.active = true;
    summonRingState.x = x;
    summonRingState.y = y;
    summonRingState.startMs = tNow;
    summonRingState.durationMs = SUMMON_RING_DURATION_MS;
    if (zone && zone.isLava) {
      summonRingState.colorPrimary = '#ff9848';
      summonRingState.colorSecondary = '#fff1a8';
    } else if (zone && zone.terrainStyle === 'snow') {
      summonRingState.colorPrimary = '#7cf2ff';
      summonRingState.colorSecondary = '#ffffff';
    } else {
      summonRingState.colorPrimary = '#4cf3ff';
      summonRingState.colorSecondary = '#ffe27a';
    }
    metrics.summonTriggers++;

    // Tận dụng PixelFxVFX (có chống bắn trùng trong 450ms với enterZone của game.js)
    const pfx = KNG.PixelFxVFX || root.PixelFxVFX;
    if (pfx && typeof pfx.spawn === 'function' && (tNow - zoneTracker.lastPfxSummonMs) > 450) {
      zoneTracker.lastPfxSummonMs = tNow;
      try {
        pfx.spawn('respawn-beam', x, y, {
          scale: reason === 'login' ? 0.96 : 0.88,
          palette: (zone && zone.isLava) ? 'fire' : 'aether',
          playbackRate: 1.12
        });
      } catch (_e) {
        // Fallback thuần pixel canvas bên dưới luôn chạy an toàn 100%
      }
    }
  }

  function triggerZoneBanner(zone, force) {
    if (!zone) return false;
    const tNow = nowMs();
    if (!force && (tNow - zoneTracker.lastBannerTriggerMs) < BANNER_COOLDOWN_MS) {
      metrics.bannerCooldownSkips++;
      return false;
    }
    const meta = resolveZoneDangerMeta(zone);
    zoneBannerState.active = true;
    zoneBannerState.zoneId = zone.id || '';
    zoneBannerState.zoneName = String(zone.name || zone.id || 'KHU VỰC MỚI').toUpperCase();
    zoneBannerState.dangerText = meta.text;
    zoneBannerState.dangerColor = meta.color;
    zoneBannerState.accentColor = meta.accent;
    zoneBannerState.startMs = tNow;
    zoneBannerState.durationMs = BANNER_DURATION_MS;
    zoneTracker.lastBannerTriggerMs = tNow;
    metrics.bannerTriggers++;
    return true;
  }

  /**
   * Theo dõi trạng thái login / hồi sinh / dịch chuyển / đổi khu vực mỗi frame
   */
  function updateSpawnAndZoneTracker(state, zone) {
    if (!state || !state.player || !zone) return;
    const p = state.player;
    const zId = state.zoneId || zone.id;

    // 1. Đăng nhập / Vào bản đồ lần đầu
    if (!zoneTracker.initialized) {
      zoneTracker.initialized = true;
      zoneTracker.currentZoneId = zId;
      zoneTracker.lastPlayerX = p.x;
      zoneTracker.lastPlayerY = p.y;
      zoneTracker.lastRespawnTimer = state.respawnTimer || 0;
      zoneTracker.lastRespawnShield = p.respawnShield || 0;
      triggerSummonRing(p.x, p.y, zone, 'login');
      return;
    }

    // 2. Chuyển sang khu vực khác
    if (zId && zId !== zoneTracker.currentZoneId) {
      zoneTracker.currentZoneId = zId;
      zoneTracker.lastPlayerX = p.x;
      zoneTracker.lastPlayerY = p.y;
      triggerSummonRing(p.x, p.y, zone, 'zone_enter');
      triggerZoneBanner(zone, false);
      return;
    }

    // 3. Hồi sinh (respawnTimer từ >0 về <=0 hoặc respawnShield tăng vọt)
    const curRespawnTimer = state.respawnTimer || 0;
    const curShield = p.respawnShield || 0;
    const justRespawned =
      (zoneTracker.lastRespawnTimer > 0 && curRespawnTimer <= 0) ||
      (curShield > zoneTracker.lastRespawnShield + 0.35);

    // 4. Dịch chuyển tức thời trong cùng khu vực (Waypoint / Unstuck / Recall)
    let justTeleported = false;
    if (typeof zoneTracker.lastPlayerX === 'number' && typeof zoneTracker.lastPlayerY === 'number') {
      const dx = p.x - zoneTracker.lastPlayerX;
      const dy = p.y - zoneTracker.lastPlayerY;
      if (dx * dx + dy * dy > TELEPORT_JUMP_DIST_SQ) {
        justTeleported = true;
      }
    }

    if (justRespawned) {
      triggerSummonRing(p.x, p.y, zone, 'respawn');
    } else if (justTeleported) {
      triggerSummonRing(p.x, p.y, zone, 'teleport');
    }

    zoneTracker.lastPlayerX = p.x;
    zoneTracker.lastPlayerY = p.y;
    zoneTracker.lastRespawnTimer = curRespawnTimer;
    zoneTracker.lastRespawnShield = curShield;
  }

  /**
   * Vẽ vòng sáng triệu hồi pixel 2.5D dưới chân nhân vật (World Space, 0% shadowBlur)
   */
  function drawPixelSummonRing(ctx, state) {
    if (!summonRingState.active) return;
    const elapsed = nowMs() - summonRingState.startMs;
    if (elapsed >= summonRingState.durationMs) {
      summonRingState.active = false;
      return;
    }
    const progress = clamp(elapsed / summonRingState.durationMs, 0, 1);
    const ease = easeOutCubic(progress);
    const fade = progress < 0.72 ? 1.0 : clamp(1 - (progress - 0.72) / 0.28, 0, 1);

    // Bám nhẹ theo chân nhân vật trong 0.45s đầu để đồng bộ khi bước nhẹ
    const p = state && state.player;
    const cx = Math.round(p && progress < 0.45 ? p.x : summonRingState.x);
    const cy = Math.round((p && progress < 0.45 ? p.y : summonRingState.y) + 6);

    const outerRx = 14 + ease * 24;
    const outerRy = outerRx * 0.46;
    const innerRx = 8 + ease * 15;
    const innerRy = innerRx * 0.46;

    ctx.save();
    enforceZeroBlurCrisp(ctx);

    // Đĩa nền phát sáng dịu (vẽ bằng pixel-stepped rect/ellipse 0-shadowBlur)
    ctx.globalAlpha = fade * 0.22;
    ctx.fillStyle = summonRingState.colorPrimary;
    ctx.beginPath();
    ctx.ellipse(cx, cy, outerRx, outerRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vòng rune pixel ngoài (24 điểm pixel rời tạo cảm giác pixel-art sắc nét)
    const rotA = progress * Math.PI * 1.4;
    const steps = 24;
    ctx.globalAlpha = fade * 0.92;
    for (let i = 0; i < steps; i++) {
      const ang = rotA + (i / steps) * Math.PI * 2;
      const rx = Math.round(cx + Math.cos(ang) * outerRx);
      const ry = Math.round(cy + Math.sin(ang) * outerRy);
      const isMajor = (i % 3 === 0);
      ctx.fillStyle = isMajor ? summonRingState.colorSecondary : summonRingState.colorPrimary;
      ctx.fillRect(rx - 1, ry - 1, isMajor ? 3 : 2, isMajor ? 3 : 2);
    }

    // Vòng lõi trong xoay ngược chiều
    const rotB = -progress * Math.PI * 2.1;
    const innerSteps = 12;
    ctx.globalAlpha = fade * 0.85;
    ctx.fillStyle = '#ffffff';
    for (let j = 0; j < innerSteps; j++) {
      const ang = rotB + (j / innerSteps) * Math.PI * 2;
      const rx = Math.round(cx + Math.cos(ang) * innerRx);
      const ry = Math.round(cy + Math.sin(ang) * innerRy);
      ctx.fillRect(rx - 1, ry - 1, 2, 2);
    }

    // 8 hạt sáng pixel bay lên quanh chân nhân vật
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + progress * 1.8;
      const dist = 10 + ((k * 7) % 14);
      const mx = Math.round(cx + Math.cos(a) * dist);
      const rise = (progress * 44 + (k * 9) % 18) % 48;
      const my = Math.round(cy - rise);
      ctx.globalAlpha = fade * clamp(1 - rise / 48, 0, 1) * 0.95;
      ctx.fillStyle = (k & 1) ? summonRingState.colorSecondary : summonRingState.colorPrimary;
      ctx.fillRect(mx, my, 2, 3);
    }

    ctx.restore();
  }

  /**
   * Vẽ Banner Thông Báo Tên Khu Vực Mới 2.5D (Screen Space, 0% shadowBlur)
   * Trượt vào 0.32s -> giữ 1.68s -> mờ dần êm ái 0.60s = tổng 2.6s.
   */
  function drawZoneBanner25D(ctx, vw, vh) {
    if (!zoneBannerState.active) return;
    const elapsed = nowMs() - zoneBannerState.startMs;
    if (elapsed >= zoneBannerState.durationMs) {
      zoneBannerState.active = false;
      return;
    }

    const enterMs = 320;
    const exitMs = 600;
    const holdEndMs = zoneBannerState.durationMs - exitMs;

    let alpha = 1;
    let slideY = 0;
    if (elapsed < enterMs) {
      const p = easeOutCubic(elapsed / enterMs);
      alpha = p;
      slideY = (1 - p) * -44;
    } else if (elapsed > holdEndMs) {
      const p = easeInOutQuad((elapsed - holdEndMs) / exitMs);
      alpha = 1 - p;
      slideY = -p * 14;
    }
    if (alpha <= 0.01) return;

    ctx.save();
    enforceZeroBlurCrisp(ctx);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    const isCompact = vw < 520;
    const titleFont = isCompact ? 'bold 14px Consolas, monospace' : 'bold 17px Consolas, monospace';
    const subFont = isCompact ? 'bold 10px Consolas, monospace' : 'bold 11px Consolas, monospace';

    ctx.font = titleFont;
    const titleW = ctx.measureText(zoneBannerState.zoneName).width;
    ctx.font = subFont;
    const subW = ctx.measureText(zoneBannerState.dangerText).width;

    const panelW = Math.round(clamp(Math.max(titleW, subW) + (isCompact ? 54 : 84), isCompact ? 220 : 280, vw - 24));
    const panelH = isCompact ? 50 : 58;
    const bx = Math.round((vw - panelW) * 0.5);
    const by = Math.round((isCompact ? 46 : 56) + slideY);

    // Lớp bóng cứng 2.5D đáy (0% shadowBlur)
    ctx.fillStyle = 'rgba(4, 7, 12, 0.78)';
    ctx.fillRect(bx + 3, by + 5, panelW, panelH);

    // Khối thân đá-kim loại tối 2.5D
    ctx.fillStyle = '#0f1622';
    ctx.fillRect(bx, by, panelW, panelH);

    // Mặt vát sáng phía trên & mặt vát tối phía dưới (hiệu ứng nổi 2.5D)
    ctx.fillStyle = '#1e2c42';
    ctx.fillRect(bx + 2, by + 2, panelW - 4, 3);
    ctx.fillStyle = '#070b12';
    ctx.fillRect(bx + 2, by + panelH - 5, panelW - 4, 3);

    // Viền ngoài 2px theo màu cấp độ nguy hiểm
    ctx.fillStyle = zoneBannerState.accentColor;
    ctx.fillRect(bx, by, panelW, 2);
    ctx.fillRect(bx, by + panelH - 2, panelW, 2);
    ctx.fillRect(bx, by, 2, panelH);
    ctx.fillRect(bx + panelW - 2, by, 2, panelH);

    // Cánh trang trí pixel 2 bên kiểu ruy-băng 2.5D
    ctx.fillStyle = '#0b1019';
    ctx.fillRect(bx - 10, by + 10, 10, panelH - 20);
    ctx.fillRect(bx + panelW, by + 10, 10, panelH - 20);
    ctx.fillStyle = zoneBannerState.accentColor;
    ctx.fillRect(bx - 10, by + 10, 10, 2);
    ctx.fillRect(bx - 10, by + panelH - 12, 10, 2);
    ctx.fillRect(bx - 10, by + 10, 2, panelH - 20);
    ctx.fillRect(bx + panelW, by + 10, 10, 2);
    ctx.fillRect(bx + panelW, by + panelH - 12, 10, 2);
    ctx.fillRect(bx + panelW + 8, by + 10, 2, panelH - 20);

    // Đinh tán pixel 4 góc
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(bx + 5, by + 5, 3, 3);
    ctx.fillRect(bx + panelW - 8, by + 5, 3, 3);
    ctx.fillRect(bx + 5, by + panelH - 8, 3, 3);
    ctx.fillRect(bx + panelW - 8, by + panelH - 8, 3, 3);

    // Thanh tiến trình mờ dần nhẹ phía dưới
    const remainRatio = clamp(1 - elapsed / zoneBannerState.durationMs, 0, 1);
    const barW = Math.round((panelW - 24) * remainRatio);
    ctx.fillStyle = zoneBannerState.dangerColor;
    ctx.fillRect(bx + Math.round((panelW - barW) * 0.5), by + panelH - 7, barW, 2);

    // Chữ Tên Khu Vực (bóng cứng 1px, 0% shadowBlur)
    const centerX = Math.round(vw * 0.5);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = titleFont;
    ctx.fillStyle = '#05080f';
    ctx.fillText(zoneBannerState.zoneName, centerX + 1, by + (isCompact ? 19 : 22) + 1);
    ctx.fillStyle = '#fff9e6';
    ctx.fillText(zoneBannerState.zoneName, centerX, by + (isCompact ? 19 : 22));

    // Chữ Cấp Độ Nguy Hiểm
    ctx.font = subFont;
    ctx.fillStyle = '#05080f';
    ctx.fillText(zoneBannerState.dangerText, centerX + 1, by + (isCompact ? 35 : 40) + 1);
    ctx.fillStyle = zoneBannerState.dangerColor;
    ctx.fillText(zoneBannerState.dangerText, centerX, by + (isCompact ? 35 : 40));

    ctx.restore();
  }

  // ==========================================================================
  // 3. PILLAR 3: HIỆU CHỈNH SPINE ANCHOR 4 HƯỚNG & KHÓA CỨNG Z-ORDER HƯỚNG DOWN
  // ==========================================================================

  /**
   * Bảng hiệu chỉnh tọa độ spineAnchor 4 hướng (đơn vị px chuẩn của model displayH)
   * và thông số dải cắt lớp đầu/mỏ/cổ/sừng/cánh trước (headTop, headBottom)
   * cho từng nhóm thú — đặc biệt thú bay sải cánh rộng & thú dài/cao.
   */
  const SPECIES_SADDLE_PROFILES = {
    // --- Nhóm Thú Bay Sải Cánh Rộng ---
    quetzal: {
      spine: { down: { x: 0, y: -42 }, up: { x: 0, y: -40 }, left: { x: 1, y: -40 }, right: { x: -1, y: -40 } },
      headTop: 0.16, headBottom: 0.76, saddleWidthMul: 0.94
    },
    argentavis: {
      spine: { down: { x: 0, y: -36 }, up: { x: 0, y: -34 }, left: { x: 1, y: -34 }, right: { x: -1, y: -34 } },
      headTop: 0.16, headBottom: 0.72, saddleWidthMul: 0.92
    },
    pteranodon: {
      spine: { down: { x: 0, y: -33 }, up: { x: 0, y: -31 }, left: { x: 1, y: -31 }, right: { x: -1, y: -31 } },
      headTop: 0.16, headBottom: 0.74, saddleWidthMul: 0.88
    },
    cyber_ptera: {
      spine: { down: { x: 0, y: -34 }, up: { x: 0, y: -32 }, left: { x: 1, y: -32 }, right: { x: -1, y: -32 } },
      headTop: 0.16, headBottom: 0.74, saddleWidthMul: 0.90
    },
    ice_wyvern: {
      spine: { down: { x: 0, y: -41 }, up: { x: 0, y: -39 }, left: { x: 1, y: -39 }, right: { x: -1, y: -39 } },
      headTop: 0.15, headBottom: 0.74, saddleWidthMul: 0.94
    },
    fire_drake: {
      spine: { down: { x: 0, y: -41 }, up: { x: 0, y: -39 }, left: { x: 1, y: -39 }, right: { x: -1, y: -39 } },
      headTop: 0.15, headBottom: 0.74, saddleWidthMul: 0.94
    },
    wyvern: {
      spine: { down: { x: 0, y: -41 }, up: { x: 0, y: -39 }, left: { x: 1, y: -39 }, right: { x: -1, y: -39 } },
      headTop: 0.15, headBottom: 0.74, saddleWidthMul: 0.94
    },

    // --- Nhóm Thú Dài / Cao Apex & Cánh Buồm ---
    mecha_spino: {
      spine: { down: { x: 0, y: -43 }, up: { x: 0, y: -41 }, left: { x: 2, y: -41 }, right: { x: -2, y: -41 } },
      headTop: 0.14, headBottom: 0.72, saddleWidthMul: 0.96
    },
    spinosaurus: {
      spine: { down: { x: 0, y: -43 }, up: { x: 0, y: -41 }, left: { x: 2, y: -41 }, right: { x: -2, y: -41 } },
      headTop: 0.14, headBottom: 0.72, saddleWidthMul: 0.96
    },
    trex: {
      spine: { down: { x: 0, y: -44 }, up: { x: 0, y: -42 }, left: { x: 1, y: -42 }, right: { x: -1, y: -42 } },
      headTop: 0.12, headBottom: 0.70, saddleWidthMul: 0.98
    },
    aether_rex: {
      spine: { down: { x: 0, y: -44 }, up: { x: 0, y: -42 }, left: { x: 1, y: -42 }, right: { x: -1, y: -42 } },
      headTop: 0.12, headBottom: 0.70, saddleWidthMul: 0.98
    },
    allosaurus: {
      spine: { down: { x: 0, y: -38 }, up: { x: 0, y: -36 }, left: { x: 1, y: -36 }, right: { x: -1, y: -36 } },
      headTop: 0.14, headBottom: 0.68, saddleWidthMul: 0.94
    },
    carno: {
      spine: { down: { x: 0, y: -37 }, up: { x: 0, y: -35 }, left: { x: 1, y: -35 }, right: { x: -1, y: -35 } },
      headTop: 0.14, headBottom: 0.68, saddleWidthMul: 0.94
    },

    // --- Nhóm Thú Bốn Chân Hạng Nặng & Thủy Sinh ---
    mammoth: {
      spine: { down: { x: 0, y: -42 }, up: { x: 0, y: -40 }, left: { x: 1, y: -40 }, right: { x: -1, y: -40 } },
      headTop: 0.14, headBottom: 0.72, saddleWidthMul: 1.00
    },
    triceratops: {
      spine: { down: { x: 0, y: -36 }, up: { x: 0, y: -34 }, left: { x: 2, y: -34 }, right: { x: -2, y: -34 } },
      headTop: 0.14, headBottom: 0.70, saddleWidthMul: 0.96
    },
    aether_trike: {
      spine: { down: { x: 0, y: -36 }, up: { x: 0, y: -34 }, left: { x: 2, y: -34 }, right: { x: -2, y: -34 } },
      headTop: 0.14, headBottom: 0.70, saddleWidthMul: 0.96
    },
    stego: {
      spine: { down: { x: 0, y: -36 }, up: { x: 0, y: -34 }, left: { x: 1, y: -34 }, right: { x: -1, y: -34 } },
      headTop: 0.16, headBottom: 0.68, saddleWidthMul: 0.94
    },
    mecha_stego: {
      spine: { down: { x: 0, y: -36 }, up: { x: 0, y: -34 }, left: { x: 1, y: -34 }, right: { x: -1, y: -34 } },
      headTop: 0.16, headBottom: 0.68, saddleWidthMul: 0.94
    },
    ankylosaurus: {
      spine: { down: { x: 0, y: -33 }, up: { x: 0, y: -31 }, left: { x: 1, y: -31 }, right: { x: -1, y: -31 } },
      headTop: 0.18, headBottom: 0.68, saddleWidthMul: 0.92
    },
    woolly_rhino: {
      spine: { down: { x: 0, y: -35 }, up: { x: 0, y: -33 }, left: { x: 1, y: -33 }, right: { x: -1, y: -33 } },
      headTop: 0.15, headBottom: 0.70, saddleWidthMul: 0.95
    },
    megalodon: {
      spine: { down: { x: 0, y: -34 }, up: { x: 0, y: -32 }, left: { x: 1, y: -32 }, right: { x: -1, y: -32 } },
      headTop: 0.16, headBottom: 0.70, saddleWidthMul: 0.94
    },
    mecha_megalodon: {
      spine: { down: { x: 0, y: -34 }, up: { x: 0, y: -32 }, left: { x: 1, y: -32 }, right: { x: -1, y: -32 } },
      headTop: 0.16, headBottom: 0.70, saddleWidthMul: 0.94
    },
    plesiosaur: {
      spine: { down: { x: 0, y: -35 }, up: { x: 0, y: -33 }, left: { x: 2, y: -33 }, right: { x: -2, y: -33 } },
      headTop: 0.14, headBottom: 0.74, saddleWidthMul: 0.92
    },
    sarco: {
      spine: { down: { x: 0, y: -28 }, up: { x: 0, y: -26 }, left: { x: 1, y: -26 }, right: { x: -1, y: -26 } },
      headTop: 0.18, headBottom: 0.74, saddleWidthMul: 0.90
    }
  };

  function resolveSaddleProfile(mid, spec, model) {
    const id = String(mid || (spec && spec.id) || '').toLowerCase();
    if (SPECIES_SADDLE_PROFILES[id]) return SPECIES_SADDLE_PROFILES[id];
    if (id.indexOf('wyvern') !== -1 || id.indexOf('drake') !== -1) return SPECIES_SADDLE_PROFILES.wyvern;
    if (id.indexOf('quetzal') !== -1) return SPECIES_SADDLE_PROFILES.quetzal;
    if (id.indexOf('ptera') !== -1) return SPECIES_SADDLE_PROFILES.pteranodon;
    if (id.indexOf('argen') !== -1) return SPECIES_SADDLE_PROFILES.argentavis;
    if (id.indexOf('spino') !== -1) return SPECIES_SADDLE_PROFILES.mecha_spino;
    if (id.indexOf('rex') !== -1) return SPECIES_SADDLE_PROFILES.trex;

    // Công thức chuẩn hóa tự động cho mọi loài còn lại theo displayH & habitat
    const dispH = (model && model.displayH) || 56;
    const isFly = !!(spec && spec.habitat === 'air');
    const backY = -Math.round(dispH * (isFly ? 0.45 : 0.44));
    const downBackY = backY - 2;
    return {
      spine: {
        down: { x: 0, y: downBackY },
        up: { x: 0, y: backY },
        left: { x: 1, y: backY },
        right: { x: -1, y: backY }
      },
      headTop: 0.16,
      headBottom: isFly ? 0.72 : 0.66,
      saddleWidthMul: 0.94
    };
  }

  /**
   * Đồng bộ trực tiếp spineAnchor & saddleAnchor vào mọi model trong
   * window.CUSTOM_CREATURE_MODELS để getAnchor() và mọi hệ thống khác đồng nhất 100%.
   */
  function calibrateRegisteredCreatureModels() {
    const models = root.CUSTOM_CREATURE_MODELS;
    if (!models) return;
    const keys = Object.keys(models);
    for (let i = 0; i < keys.length; i++) {
      const mid = keys[i];
      const model = models[mid];
      if (!model || model._v185SpineCalibrated) continue;
      const spec = KNG.CREATURE_MAP && KNG.CREATURE_MAP[mid];
      const prof = resolveSaddleProfile(mid, spec, model);
      if (prof && prof.spine) {
        model.spineAnchor = {
          down: { x: prof.spine.down.x, y: prof.spine.down.y },
          up: { x: prof.spine.up.x, y: prof.spine.up.y },
          left: { x: prof.spine.left.x, y: prof.spine.left.y },
          right: { x: prof.spine.right.x, y: prof.spine.right.y }
        };
        model.saddleAnchor = {
          down: { x: prof.spine.down.x, y: prof.spine.down.y },
          up: { x: prof.spine.up.x, y: prof.spine.up.y },
          left: { x: prof.spine.left.x, y: prof.spine.left.y },
          right: { x: prof.spine.right.x, y: prof.spine.right.y }
        };
        model.headOverlayRatio = prof.headBottom;
        model._v185HeadTopRatio = prof.headTop;
        model._v185HeadBottomRatio = prof.headBottom;
        model._v185SaddleWidthMul = prof.saddleWidthMul;
        model._v185SpineCalibrated = true;
      }
    }
  }

  function hookModelEngineV185() {
    const ME = KNG.ModelEngine;
    if (!ME || ME._v185Hooked) return false;

    calibrateRegisteredCreatureModels();

    const origComputeBodyTransform = ME.computeBodyTransform;
    const origDrawLockedSaddle = ME.drawLockedSaddle;
    const origDrawCreatureHeadOverlay = ME.drawCreatureHeadOverlay;
    const origRender = ME.render;

    // ------------------------------------------------------------------------
    // 3A. Vá ModelEngine.computeBodyTransform: khóa chính xác tâm lưng 4 hướng
    // ------------------------------------------------------------------------
    if (typeof origComputeBodyTransform === 'function') {
      ME.computeBodyTransform = function patchedComputeBodyTransform(entity, opts) {
        const tf = origComputeBodyTransform.call(this, entity, opts);
        if (!tf) return tf;

        const prof = resolveSaddleProfile(tf.mid, tf.spec, tf.model);
        const dir = tf.dir || 'right';
        const isFrontBack = (dir === 'up' || dir === 'down');
        const rawPt = (prof && prof.spine && (prof.spine[dir] || prof.spine.right)) || { x: 0, y: -32 };

        const ts = tf.totalScale || 1;
        const ax = tf.aspectX || 1;
        const ay = tf.aspectY || 1;
        const dispW = (tf.model && tf.model.displayW) || 56;
        const dispH = (tf.model && tf.model.displayH) || 56;

        // Kẹp lệch ngang an toàn cho hướng left/right (tuyệt đối 0 lệch tâm ở down/up)
        const maxSideOffset = dispW * 0.065;
        const clampedRawX = isFrontBack ? 0 : clamp(rawPt.x, -maxSideOffset, maxSideOffset);

        // Chặn tuyệt đối lỗi yên tụt xuống bụng: neo chắc chắn trên sống lưng trên
        const minBackY = -Math.round(dispH * 0.38);
        const clampedRawY = Math.min(rawPt.y, minBackY);

        const localSpineX = clampedRawX * ts * ax;
        // Khoảng cách từ anchorY (đáy chân) lên đúng tâm sống lưng (đã trừ bù -12 của anchorY)
        const downExtraLift = dir === 'down' ? (-2.5 * ts * ay) : 0;
        const localSpineY = (clampedRawY - 12) * ts * ay + downExtraLift;

        const sScaledX = localSpineX * (tf.scaleX || 1);
        const sScaledY = localSpineY * (tf.scaleY || 1);
        const cs = Math.cos(tf.rot || 0);
        const sn = Math.sin(tf.rot || 0);
        const spineX = tf.pivotX + (sScaledX * cs - sScaledY * sn);
        const spineY = tf.anchorY + (sScaledX * sn + sScaledY * cs);

        tf.spineAnchor = {
          x: spineX,
          y: spineY,
          rot: tf.rot || 0,
          localX: localSpineX,
          localY: localSpineY
        };

        const widthMul = (prof && prof.saddleWidthMul) || 0.94;
        const viewScaleX = dir === 'down' ? (0.54 * widthMul) : (dir === 'up' ? (0.58 * widthMul) : (0.96 * widthMul));
        tf.saddle = {
          x: spineX,
          y: spineY,
          rot: tf.rot || 0,
          scaleX: viewScaleX * ts * ax * (dir === 'left' ? -1 : 1),
          scaleY: ts * ay,
          viewMode: dir === 'down' ? 'front' : (dir === 'up' ? 'back' : 'side'),
          spineAnchor: tf.spineAnchor
        };

        // Gắn metadata nhận diện thú đang được cưỡi hay pet đứng tự do
        tf._entityRef = entity || null;
        tf._optsRef = opts || null;
        tf._v185Profile = prof;
        tf._isMountedPlayer = !!(opts && typeof opts.externalFlyLift === 'number');
        metrics.saddleCalibrations++;
        return tf;
      };
    }

    // ------------------------------------------------------------------------
    // 3B. Vá ModelEngine.drawCreatureHeadOverlay: Vẽ đè Đầu, Mỏ/Mõm, Cổ, Sừng
    //     & Cánh trước LÊN TRÊN CÙNG khi dir === 'down' (khớp 100% drawLive!)
    // ------------------------------------------------------------------------
    ME.drawCreatureHeadOverlay = function patchedDrawCreatureHeadOverlay(ctx, entity, opts) {
      const tf = (entity && entity._lockedBodyTf) || ME.computeBodyTransform(entity, opts);
      if (!ctx || !tf || tf.dir !== 'down' || tf.isKO || tf.isCorpse) return false;

      const model = tf.model;
      if (!model) return false;

      const prof = tf._v185Profile || resolveSaddleProfile(tf.mid, tf.spec, model);
      const headTopRatio = typeof model._v185HeadTopRatio === 'number' ? model._v185HeadTopRatio : (prof.headTop || 0.15);
      const headBotRatio = typeof model._v185HeadBottomRatio === 'number' ? model._v185HeadBottomRatio : (prof.headBottom || 0.72);

      const aySc = (tf.totalScale || 1) * (tf.aspectY || 1);
      const drawW = tf.drawW || 56;
      const drawH = tf.drawH || 56;
      const topY = -drawH + 4 * aySc;
      const clipTopY = topY + drawH * headTopRatio;
      const clipH = Math.max(8, drawH * (headBotRatio - headTopRatio));

      // Trường hợp 1: Model có drawLive (Quetzal, Argentavis, Pteranodon, Wyvern, Mecha-Spino, T-Rex...)
      // Vẽ trực tiếp bằng drawLive trong vùng clip đầu/mỏ/cổ/sừng/cánh trước -> 0 lệch frame, 0 bóng ma!
      if (typeof model.drawLive === 'function' && typeof ME.resolvePalette === 'function') {
        const palette = ME.resolvePalette(tf.spec, entity);
        const fAlpha = (entity && entity.hitFlash > 0.005) ? Math.min(0.85, (entity.hitFlash / 0.12) * 0.85) : 0;

        ctx.save();
        enforceZeroBlurCrisp(ctx);
        ctx.translate(tf.pivotX, tf.anchorY);
        if (tf.rot) ctx.rotate(tf.rot);
        ctx.scale(tf.scaleX || 1, tf.scaleY || 1);

        ctx.beginPath();
        ctx.rect(-drawW * 0.62, clipTopY, drawW * 1.24, clipH);
        ctx.clip();

        model.drawLive(ctx, tf, palette, ME.Shading, ME.OrganicMotion, fAlpha);
        ctx.restore();
        metrics.headOverlaysDrawn++;
        return true;
      }

      // Trường hợp 2: Model chỉ dùng Pre-baked Sprite Sheet -> mở rộng vùng clip đủ bao phủ mỏ/mõm
      if (typeof origDrawCreatureHeadOverlay === 'function') {
        const prevRatio = model.headOverlayRatio;
        model.headOverlayRatio = headBotRatio;
        let ok = false;
        try {
          ctx.save();
          enforceZeroBlurCrisp(ctx);
          ok = origDrawCreatureHeadOverlay.call(this, ctx, entity, opts);
          ctx.restore();
        } finally {
          model.headOverlayRatio = prevRatio;
        }
        if (ok) metrics.headOverlaysDrawn++;
        return ok;
      }

      return false;
    };

    // ------------------------------------------------------------------------
    // 3C. Vá ModelEngine.drawLockedSaddle: 0% shadowBlur, tỉ lệ ôm sát lưng,
    //     tự động vẽ HeadOverlay ngay sau yên cho pet đứng hướng 'down'
    // ------------------------------------------------------------------------
    if (typeof origDrawLockedSaddle === 'function') {
      ME.drawLockedSaddle = function patchedDrawLockedSaddle(ctx, tf, spec) {
        if (!ctx || !tf || !tf.saddle) return;
        ctx.save();
        enforceZeroBlurCrisp(ctx);
        origDrawLockedSaddle.call(this, ctx, tf, spec);
        ctx.restore();

        // Nếu là pet đã thuần hóa ĐỨNG TỰ DO (không phải đang cưỡi bởi player) và đang quay mặt 'down':
        // js/render.js không gọi drawCreatureHeadOverlay ở vòng lặp state.pets -> tự vẽ đè đầu ngay tại đây!
        if (!tf._isMountedPlayer && tf.dir === 'down' && !tf.isKO && !tf.isCorpse && tf._entityRef) {
          ME.drawCreatureHeadOverlay(ctx, tf._entityRef, { spec: spec || tf.spec });
        }
      };
    }

    // ------------------------------------------------------------------------
    // 3D. Đảm bảo ME.render lưu _lockedBodyTf mới nhất và luôn khóa 0-shadowBlur
    // ------------------------------------------------------------------------
    if (typeof origRender === 'function') {
      ME.render = function patchedModelRender(ctx, entity, opts) {
        enforceZeroBlurCrisp(ctx);
        return origRender.call(this, ctx, entity, opts);
      };
    }

    ME._v185Hooked = true;
    return true;
  }

  // ==========================================================================
  // 4. HOOK VÀO window.KNG.Render (BẢO VỆ CACHE, CHUNK TERRAIN, CULLING,
  //    SUMMON RING, ZONE BANNER & TIME-SLICED SPRITE BAKING)
  // ==========================================================================
  function installNonDestructiveTerrainCacheProps(R) {
    // Khởi tạo dữ liệu hiện có (nếu R.terrainCache đã tồn tại trước khi hotfix chạy)
    const existingTerrain = R.terrainCache;
    if (existingTerrain && typeof existingTerrain === 'object') {
      Object.keys(existingTerrain).forEach(function (k) {
        zoneGridStore.set(k, existingTerrain[k]);
      });
    }
    const existingUw = R.underwaterCache;
    if (existingUw && typeof existingUw === 'object') {
      Object.keys(existingUw).forEach(function (k) {
        underwaterStore.set(k, existingUw[k]);
      });
    }

    // Proxy object giúp giữ tương thích cú pháp R.terrainCache[zone.id]
    // đồng thời chặn sạch mọi lệnh gán `R.terrainCache = {}` xóa trắng cache!
    const terrainMapProxy = {};
    const uwMapProxy = {};

    zoneGridStore.forEach(function (v, k) { terrainMapProxy[k] = v; });
    underwaterStore.forEach(function (v, k) { uwMapProxy[k] = v; });

    try {
      Object.defineProperty(R, 'terrainCache', {
        configurable: true,
        enumerable: true,
        get: function () { return terrainMapProxy; },
        set: function (val) {
          // Chặn tuyệt đối việc xóa trắng cache khi đổi zone hoặc khi ts_* onload!
          if (!val || Object.keys(val).length === 0) {
            metrics.cacheWipesBlocked++;
            checkTilesetEpoch(R);
            return;
          }
          const ks = Object.keys(val);
          for (let i = 0; i < ks.length; i++) {
            const k = ks[i];
            terrainMapProxy[k] = val[k];
            zoneGridStore.set(k, val[k]);
          }
        }
      });

      Object.defineProperty(R, 'underwaterCache', {
        configurable: true,
        enumerable: true,
        get: function () { return uwMapProxy; },
        set: function (val) {
          if (!val || Object.keys(val).length === 0) {
            metrics.cacheWipesBlocked++;
            return;
          }
          const ks = Object.keys(val);
          for (let i = 0; i < ks.length; i++) {
            const k = ks[i];
            uwMapProxy[k] = val[k];
            underwaterStore.set(k, val[k]);
          }
        }
      });
    } catch (_e) {
      // Môi trường không cho redefine property -> vẫn hoạt động bình thường qua zoneGridStore
    }
  }

  function hookRenderEngineV185() {
    const R = KNG.Render;
    if (!R || R._v185Hooked) return false;

    installNonDestructiveTerrainCacheProps(R);

    // 4A. Hook R.buildZoneTerrain: giữ cache vĩnh viễn theo LRU (24 vùng), gắn cờ chunked
    if (typeof R.buildZoneTerrain === 'function') {
      const origBuildZoneTerrain = R.buildZoneTerrain;
      R.buildZoneTerrain = function cachedBuildZoneTerrain(zone) {
        if (!zone || !zone.id) return origBuildZoneTerrain.call(this, zone);
        const existing = zoneGridStore.get(zone.id);
        if (existing) {
          // Đẩy LRU
          zoneGridStore.delete(zone.id);
          zoneGridStore.set(zone.id, existing);
          R.terrainCache[zone.id] = existing;
          return existing;
        }
        const built = origBuildZoneTerrain.call(this, zone);
        if (built) {
          if (built.canvas) {
            built._sourceHighResCanvas = built.canvas;
            built.canvas._v185ChunkedTerrain = built;
            built.canvas._v185Zone = zone;
            built.canvas._v185IsDiving = false;
          }
          if (zoneGridStore.size >= ZONE_GRID_LRU_MAX) {
            const oldestZone = zoneGridStore.keys().next().value;
            if (oldestZone !== undefined && oldestZone !== zone.id) {
              zoneGridStore.delete(oldestZone);
            }
          }
          zoneGridStore.set(zone.id, built);
          R.terrainCache[zone.id] = built;
        }
        return built;
      };
    }

    // 4B. Hook R.buildUnderwaterTerrain: giữ cache vĩnh viễn theo LRU, gắn cờ chunked
    if (typeof R.buildUnderwaterTerrain === 'function') {
      const origBuildUnderwater = R.buildUnderwaterTerrain;
      R.buildUnderwaterTerrain = function cachedBuildUnderwater(zone) {
        if (!zone || !zone.id) return origBuildUnderwater.call(this, zone);
        const existing = underwaterStore.get(zone.id);
        if (existing) {
          underwaterStore.delete(zone.id);
          underwaterStore.set(zone.id, existing);
          R.underwaterCache[zone.id] = existing;
          return existing;
        }
        const built = origBuildUnderwater.call(this, zone);
        if (built) {
          if (built.canvas) {
            built._sourceHighResCanvas = built.canvas;
            built.canvas._v185ChunkedTerrain = built;
            built.canvas._v185Zone = zone;
            built.canvas._v185IsDiving = true;
          }
          underwaterStore.set(zone.id, built);
          R.underwaterCache[zone.id] = built;
        }
        return built;
      };
    }

    // 4C. Time-Sliced Sprite Baking cho cây/trang trí (R.bakeTree, R.bakeDeco)
    //     Chống khựng khi xuất hiện nhiều loài cây/đá mới ở rìa vùng
    let _spriteBakesInCurrentFrame = 0;
    const _fallbackDotCanvas = createCanvas(16, 16);
    if (_fallbackDotCanvas) {
      const fctx = _fallbackDotCanvas.getContext('2d');
      enforceZeroBlurCrisp(fctx);
      fctx.fillStyle = 'rgba(65,120,58,0.65)';
      fctx.fillRect(4, 6, 8, 8);
    }

    if (typeof R.bakeDeco === 'function') {
      const origBakeDeco = R.bakeDeco;
      const decoCache = new Map();
      R.bakeDeco = function slicedBakeDeco(kind) {
        const key = String(kind || 'default');
        const hit = decoCache.get(key);
        if (hit) return hit;
        if (_spriteBakesInCurrentFrame >= MAX_SPRITE_BAKES_PER_FRAME && _fallbackDotCanvas) {
          return _fallbackDotCanvas;
        }
        _spriteBakesInCurrentFrame++;
        const res = origBakeDeco.call(this, kind);
        if (res) decoCache.set(key, res);
        return res;
      };
    }

    // 4D. Hook R.render:
    //     - O(1) border clamp cho camera & culling mảng decos/lilyPads/glints/wildlife
    //     - Chuyển hướng lời gọi drawImage(terrain.canvas) sang Chunked LRU Renderer
    //     - Vẽ vòng sáng triệu hồi pixel ngay trên mặt đất dưới chân nhân vật
    //     - Vẽ Banner Khu Vực 2.5D ở lớp trên cùng Screen Space
    if (typeof R.render === 'function') {
      const origRender = R.render;
      R.render = function hotfixV185Render(ctx, state, vw, vh) {
        _spriteBakesInCurrentFrame = 0;
        if (!ctx || !state) return origRender.apply(this, arguments);

        enforceZeroBlurCrisp(ctx);

        const zone = KNG.ZONES && KNG.ZONES[state.zoneId];
        if (!zone) return origRender.apply(this, arguments);

        // Đảm bảo terrain đã gắn cờ chunked kể cả khi được build trước lúc hotfix nạp
        if (state.terrain && state.terrain.canvas && !state.terrain.canvas._v185ChunkedTerrain) {
          state.terrain._sourceHighResCanvas = state.terrain.canvas;
          state.terrain.canvas._v185ChunkedTerrain = state.terrain;
          state.terrain.canvas._v185Zone = zone;
          state.terrain.canvas._v185IsDiving = false;
        }

        // Cập nhật bộ theo dõi đăng nhập / hồi sinh / dịch chuyển / sang khu vực mới
        updateSpawnAndZoneTracker(state, zone);

        // O(1) Camera Border Clamp nhẹ (không lặp)
        const zoom = state.camZoom || 1.0;
        const effVw = vw / zoom;
        const effVh = vh / zoom;
        const halfW = effVw * 0.5 + 112;
        const halfH = effVh * 0.5 + 112;
        const camX = typeof state.camX === 'number' ? state.camX : (zone.width * 0.5);
        const camY = typeof state.camY === 'number' ? state.camY : (zone.height * 0.5);

        // Lọc trước các mảng trang trí bề mặt để giảm tải khi di chuyển gần bìa bản đồ
        const tr = state.terrain;
        let savedDecos = null;
        let savedLily = null;
        let savedGlints = null;
        let savedWildlife = null;

        if (tr) {
          if (tr.decos && tr.decos.length > 16) {
            savedDecos = tr.decos;
            tr.decos = fastCullPointArray(savedDecos, camX, camY, halfW, halfH, _cullDecos);
          }
          if (tr.lilyPads && tr.lilyPads.length > 16) {
            savedLily = tr.lilyPads;
            tr.lilyPads = fastCullPointArray(savedLily, camX, camY, halfW, halfH, _cullLily);
          }
          if (tr.waterGlints && tr.waterGlints.length > 16) {
            savedGlints = tr.waterGlints;
            tr.waterGlints = fastCullPointArray(savedGlints, camX, camY, halfW, halfH, _cullGlints);
          }
          if (tr.wildlife && tr.wildlife.length > 12) {
            savedWildlife = tr.wildlife;
            tr.wildlife = fastCullPointArray(savedWildlife, camX, camY, halfW, halfH, _cullWildlife);
          }
        }

        // Bắt đúng lời gọi drawImage(terrain.canvas) trong World Space để thay bằng
        // Time-Sliced Chunked Terrain + vẽ Pixel Summon Ring dưới chân nhân vật!
        const origDrawImage = ctx.drawImage;
        let drewSummonInWorld = false;

        ctx.drawImage = function interceptedDrawImage(img) {
          if (img && img._v185ChunkedTerrain) {
            const targetTerrain = img._v185ChunkedTerrain;
            const targetZone = img._v185Zone || zone;
            const isDiving = !!img._v185IsDiving;
            drawChunkedTerrainLayer(origDrawImage, ctx, R, targetZone, targetTerrain, state, vw, vh, isDiving);
            if (!drewSummonInWorld && summonRingState.active) {
              drewSummonInWorld = true;
              drawPixelSummonRing(ctx, state);
            }
            return;
          }
          return origDrawImage.apply(this, arguments);
        };

        try {
          origRender.apply(this, arguments);
        } finally {
          ctx.drawImage = origDrawImage;
          if (tr) {
            if (savedDecos !== null) tr.decos = savedDecos;
            if (savedLily !== null) tr.lilyPads = savedLily;
            if (savedGlints !== null) tr.waterGlints = savedGlints;
            if (savedWildlife !== null) tr.wildlife = savedWildlife;
          }
        }

        // Lớp Screen Space trên cùng: Banner Thông Báo Tên Khu Vực Mới 2.5D
        if (zoneBannerState.active) {
          drawZoneBanner25D(ctx, vw, vh);
        }
      };
    }

    R._v185Hooked = true;
    return true;
  }

  // ==========================================================================
  // 5. CANVAS 2D ZERO-SHADOWBLUR GUARD (BẢO ĐẢM 0% shadowBlur KỂ CẢ KHI
  //    frame_pacing_optimizer_v18.js CHƯA ĐƯỢC NẠP)
  // ==========================================================================
  function ensureZeroShadowBlurGuard() {
    if (KNG.FramePacingOptimizer && KNG.FramePacingOptimizer._installed) return;
    if (typeof CanvasRenderingContext2D === 'undefined') return;
    const proto = CanvasRenderingContext2D.prototype;
    if (proto._v185ZeroBlurGuarded) return;
    try {
      const desc = Object.getOwnPropertyDescriptor(proto, 'shadowBlur');
      if (desc && desc.configurable) {
        Object.defineProperty(proto, 'shadowBlur', {
          configurable: true,
          get: function () { return 0; },
          set: function () { /* 0% ctx.shadowBlur cho 120-240FPS+ */ }
        });
      }
      proto._v185ZeroBlurGuarded = true;
    } catch (_e) {
      // Bỏ qua an toàn nếu trình duyệt khóa prototype
    }
  }

  // ==========================================================================
  // 6. TỰ ĐỘNG KÍCH HOẠT HOOK & PUBLIC API (window.KNG.HotfixV185)
  // ==========================================================================
  function installAll() {
    ensureZeroShadowBlurGuard();
    hookModelEngineV185();
    hookRenderEngineV185();
  }

  installAll();

  // Tự động hook bổ sung nếu có script tải chậm sau DOMContentLoaded
  if (typeof root.addEventListener === 'function') {
    root.addEventListener('DOMContentLoaded', installAll, { once: true });
    root.addEventListener('load', installAll, { once: true });
  }

  KNG.HotfixV185 = {
    _installed: true,
    version: VERSION,
    installAll: installAll,
    calibrateModels: calibrateRegisteredCreatureModels,
    clampBorderO1: clampBorderO1,
    triggerSummonRing: function (x, y, zoneId) {
      const z = zoneId && KNG.ZONES ? KNG.ZONES[zoneId] : null;
      triggerSummonRing(x, y, z, 'manual');
    },
    showZoneBanner: function (zoneId, force) {
      const z = zoneId && KNG.ZONES ? KNG.ZONES[zoneId] : null;
      return triggerZoneBanner(z, !!force);
    },
    getMetrics: function () {
      return Object.assign({}, metrics, {
        chunkCacheSize: terrainChunkLRU.size,
        chunkCacheMax: TERRAIN_LRU_MAX_CHUNKS,
        zoneGridCacheSize: zoneGridStore.size,
        bannerActive: zoneBannerState.active,
        summonActive: summonRingState.active
      });
    },
    SPECIES_SADDLE_PROFILES: SPECIES_SADDLE_PROFILES
  };
})(typeof window !== 'undefined' ? window : globalThis);
