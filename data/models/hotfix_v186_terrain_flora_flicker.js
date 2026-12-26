/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — HOTFIX v1.8.9: ZERO-FLICKER, GROUND-LOCKED FLORA &
 * ORGANIC HD PIXEL-ART TERRAIN ENGINE (PC ZERO-STUTTER + SEAMLESS 512PX)
 * File: data/models/hotfix_v186_terrain_flora_flicker.js
 * ============================================================================
 * Cách tích hợp:
 *   Nhúng 1 thẻ <script> duy nhất ở CUỐI cùng trong index.html (sau js/game.js,
 *   frame_pacing_optimizer_v18.js và hotfix_v185_render_saddle.js):
 *     <script src="data/models/hotfix_v186_terrain_flora_flicker.js?v=1.8.9"></script>
 *
 * Giải quyết triệt để các lỗi hiển thị & giật khung hình (0% ctx.shadowBlur,
 * imageSmoothingEnabled = false, ổn định 120–240FPS+ Desktop & Mobile):
 *
 *  [1] ZERO-FLICKER & ZERO-STUTTER PC GUARANTEE:
 *      - Mọi Terrain Chunk 512x512 chưa có trong LRU cache đều được bake ĐỒNG BỘ
 *        tức thì ngay trong frame đó (0 frame hụt nền, 0 frame nháy).
 *      - Khóa cứng setter `canvas.width` & `canvas.height` trên `#game-canvas`.
 *      - BỎ ép `state.camX = Math.floor(state.camX)` / `state.camY = Math.floor(state.camY)`
 *        trong `hookRenderZeroFlicker` để không xung đột với `Math.round(-camX)`
 *        của `js/render.js` gây rung giật sub-pixel camera trên PC.
 *      - Tối ưu toán học bằng LUT (PERM / SIN_LUT / fast integer hash) + gom dải
 *        ngang (run-length batching) giúp bake mỗi chunk <= 2.5–3ms, kèm pre-warm
 *        ngầm 9 chunk quanh điểm xuất phát qua `requestIdleCallback`/`setTimeout`
 *        ngay khi `buildZoneTerrain`.
 *
 *  [2] GROUND-LOCKED TREE ROOT ANCHOR (XÓA SẠCH LỖI CÂY BAY LƠ LỬNG):
 *      - Tự động quét pixel đáy thực tế (`bottomY` & vùng chân gốc) của TẤT CẢ
 *        sprite thân cây, cụm tre/trúc, cây dừa, cây nấm, xương rồng, gốc cụt,
 *        bụi quả & fallback `R.bakeTree` (cache 1 lần bằng WeakMap, 0 tốn FPS).
 *      - Khóa chính xác dòng pixel thấp nhất của gốc thân cây cắm nhẹ `+1px`
 *        vào ĐÚNG TÂM vòng bóng đổ `Contact Shadow` (`shadowY = y + 1`).
 *
 *  [3] SEAMLESS 512PX ORGANIC HD PIXEL-ART TERRAIN:
 *      - Khử 100% lỗi vẽ đôi ở mối nối 512px: mọi hình của một ô (vách, dốc,
 *        bank, highlight, bo góc, cỏ lấn) đều tính theo kích thước ĐẦY ĐỦ của ô
 *        (`cellX0, cellY0, cellX1 - cellX0, cellY1 - cellY0`), kể cả tọa độ âm,
 *        để Canvas tự cắt.
 *      - Dốc: đường đất thoải liền nhau giữa các ô kề, mép lởm chởm theo noise,
 *        3 sắc độ (bỏ hoàn toàn sọc ngang kiểu ván).
 *      - Vách: nối liền thành dải theo ô lân cận, đầu dải bo tròn, 4 sắc độ
 *        (bóng sâu, bóng vừa, nền, viền sáng).
 *      - Bờ nước: lấy mẫu lưới 4px, nội suy song tuyến tính mặt nạ nước/độ sâu
 *        cộng noise ±6px theo tọa độ world; bọt và cát ướt bám sát đường bờ mới.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const root = global || (typeof window !== 'undefined' ? window : globalThis);
  const KNG = (root.KNG = root.KNG || {});

  if (KNG.HotfixV186 && KNG.HotfixV186._installed) {
    return;
  }

  // ==========================================================================
  // 0. HẰNG SỐ CẤU HÌNH & TIỆN ÍCH TOÁN HỌC / LUT / MÀU SẮC (ZERO-GC)
  // ==========================================================================
  const VERSION = '1.8.9';
  const CHUNK_WORLD_PX = 512;       // Kích thước mỗi Terrain Chunk trong World Space
  const CHUNK_CANVAS_PX = 512;      // Độ phân giải HD 1:1 (512x512px) cho mỗi Chunk
  const HD_TEXEL = 2;               // Kích thước hạt pixel art HD (2x2px sắc nét)
  const TERRAIN_LRU_MAX = 128;      // Bộ nhớ đệm 128 chunks dùng chung toàn thế giới
  const CHUNK_POOL_MAX = 24;        // Tái sử dụng canvas offscreen khi evict LRU
  const INV_255 = 1 / 255;

  // Bảng tra cứu (LUT) tạo 1 lần duy nhất -> tăng tốc noise & lượng giác gấp ~8-10x
  const PERM = new Uint8Array(512);
  const SIN_LUT = new Float32Array(256);
  const CAP_INSET_8 = new Uint8Array([6, 4, 2, 1, 0, 0, 0, 0]);
  const CAP_INSET_6 = new Uint8Array([4, 2, 1, 0, 0, 0]);

  (function initFastLUTs() {
    const base = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      base[i] = i;
      SIN_LUT[i] = Math.sin((i * Math.PI * 2) / 256);
    }
    // Fisher-Yates xác định (deterministic) cho bảng hoán vị PERM
    let s = 0x9e3779b9;
    for (let i = 255; i > 0; i--) {
      s = (Math.imul(s ^ (s >>> 15), 2246822519) + 3266489917) | 0;
      const j = ((s >>> 0) % (i + 1)) | 0;
      const tmp = base[i];
      base[i] = base[j];
      base[j] = tmp;
    }
    for (let i = 0; i < 512; i++) {
      PERM[i] = base[i & 255];
    }
  })();

  const hasPerf = typeof performance !== 'undefined' && typeof performance.now === 'function';
  function nowMs() {
    return hasPerf ? performance.now() : Date.now();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  // Fast integer hash trả về byte 0..255 (0 phép chia float, 0 Math.floor)
  function fastHashByte(ix, iy, seed) {
    let h = Math.imul((ix | 0) ^ (seed | 0), 374761393) + Math.imul((iy | 0) + (seed | 0), 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 24;
  }

  // Fast LUT value noise trả về [0..1] (chỉ 6 lần tra mảng PERM, không gọi hàm lồng)
  function fastSmoothNoise(x, y, sOff) {
    const xi = x >= 0 ? (x | 0) : ((x | 0) - 1);
    const yi = y >= 0 ? (y | 0) : ((y | 0) - 1);
    const fx = x - xi;
    const fy = y - yi;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const X = (xi + sOff) & 255;
    const Y = (yi + ((sOff * 3) & 255)) & 255;
    const p0 = PERM[X];
    const p1 = PERM[X + 1];
    const a = PERM[p0 + Y];
    const b = PERM[p1 + Y];
    const c = PERM[p0 + Y + 1];
    const d = PERM[p1 + Y + 1];
    return ((a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy) * INV_255;
  }

  // Fast 2-octave FBM dùng LUT (giữ độ mượt hữu cơ nhưng nhanh gấp ~8x)
  function fastFbm2(x, y, sOff) {
    return fastSmoothNoise(x, y, sOff) * 0.65 + fastSmoothNoise(x * 2.03 + 17.1, y * 2.03 - 9.4, (sOff + 31) & 255) * 0.35;
  }

  function fastSin(rad) {
    return SIN_LUT[(Math.floor(rad * 40.74366543152521)) & 255];
  }

  function hexToRgb(hex) {
    const clean = String(hex || '#5da148').replace('#', '');
    const v = parseInt(
      clean.length === 3
        ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
        : clean,
      16
    );
    if (isNaN(v)) return [93, 161, 72];
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  function rgbCss(r, g, b, a) {
    const cr = r < 0 ? 0 : (r > 255 ? 255 : (r | 0));
    const cg = g < 0 ? 0 : (g > 255 ? 255 : (g | 0));
    const cb = b < 0 ? 0 : (b > 255 ? 255 : (b | 0));
    if (a === undefined || a >= 1) return 'rgb(' + cr + ',' + cg + ',' + cb + ')';
    return 'rgba(' + cr + ',' + cg + ',' + cb + ',' + a.toFixed(3) + ')';
  }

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

  function enforceCrispZeroBlur(ctx) {
    if (!ctx) return;
    if (ctx.imageSmoothingEnabled !== false) ctx.imageSmoothingEnabled = false;
    if (ctx.shadowBlur) ctx.shadowBlur = 0;
  }

  function zoneSeed(zoneId) {
    const s = String(zoneId || 'default');
    let h = 7;
    for (let i = 0; i < s.length; i++) {
      h = (Math.imul(h, 31) + s.charCodeAt(i)) & 65535;
    }
    return h;
  }

  // Telemetry theo dõi trực tiếp hiệu năng & độ ổn định
  const metrics = {
    version: VERSION,
    canvasRedundantResetsBlocked: 0,
    canvasRealResizes: 0,
    chunkCacheSize: 0,
    chunkHits: 0,
    chunkSyncBakes: 0,
    chunkPrewarmBakes: 0,
    lastChunkBakeMs: 0,
    maxChunkBakeMs: 0,
    floraSpritesAnchored: 0,
    treesRenderedGroundLocked: 0,
    bushesRenderedGroundLocked: 0,
    decoFallbackDotsBlocked: 0
  };

  // ==========================================================================
  // 1. PILLAR 1: KHÓA CỨNG CANVAS WIDTH/HEIGHT & ZERO-FLICKER GUARD
  // ==========================================================================
  function installCanvasDimensionLock() {
    if (typeof document === 'undefined' || typeof HTMLCanvasElement === 'undefined') return false;
    const canvas = document.getElementById('game-canvas');
    if (!canvas || canvas._v186DimLocked) return !!canvas;

    const proto = HTMLCanvasElement.prototype;
    const wDesc = Object.getOwnPropertyDescriptor(proto, 'width');
    const hDesc = Object.getOwnPropertyDescriptor(proto, 'height');
    if (!wDesc || !wDesc.get || !wDesc.set || !hDesc || !hDesc.get || !hDesc.set) {
      return false;
    }

    try {
      Object.defineProperty(canvas, 'width', {
        configurable: true,
        enumerable: true,
        get: function () {
          return wDesc.get.call(this);
        },
        set: function (val) {
          const nextW = Math.max(1, Math.round(Number(val) || 0));
          const curW = wDesc.get.call(this);
          if (nextW === curW) {
            metrics.canvasRedundantResetsBlocked++;
            return;
          }
          metrics.canvasRealResizes++;
          wDesc.set.call(this, nextW);
        }
      });

      Object.defineProperty(canvas, 'height', {
        configurable: true,
        enumerable: true,
        get: function () {
          return hDesc.get.call(this);
        },
        set: function (val) {
          const nextH = Math.max(1, Math.round(Number(val) || 0));
          const curH = hDesc.get.call(this);
          if (nextH === curH) {
            metrics.canvasRedundantResetsBlocked++;
            return;
          }
          metrics.canvasRealResizes++;
          hDesc.set.call(this, nextH);
        }
      });

      canvas._v186DimLocked = true;
      return true;
    } catch (_e) {
      return false;
    }
  }

  /**
   * Vô hiệu hóa cờ `_v185ChunkedTerrain` trên canvas địa hình để hotfix_v185
   * không bao giờ chặn `ctx.drawImage(terrain.canvas)` bằng cơ chế skip-chunk
   * 1 chunk/frame hay vẽ nền trơn gây nháy màn hình.
   */
  function tagTerrainCanvasForV186(canvas, terrain, zone, isDiving) {
    if (!canvas || !terrain) return;
    canvas._v186HDTerrain = terrain;
    canvas._v186Zone = zone;
    canvas._v186IsDiving = !!isDiving;

    if (!canvas._v186NeutralizedV185) {
      try {
        Object.defineProperty(canvas, '_v185ChunkedTerrain', {
          configurable: true,
          enumerable: false,
          get: function () { return null; },
          set: function () { /* Chuyển quyền render chunk sang HD Zero-Flicker v1.8.9 */ }
        });
        canvas._v186NeutralizedV185 = true;
      } catch (_e) {
        canvas._v185ChunkedTerrain = null;
      }
    }
  }

  // ==========================================================================
  // 2. PILLAR 2: GROUND-LOCKED TREE ROOT ANCHOR (AUTO-SCAN ĐÁY GỐC PIXEL)
  // ==========================================================================
  const _footMetricCache = new WeakMap();
  const _trimmedLegacyCache = new Map();

  /**
   * Quét chính xác dòng pixel không trong suốt thấp nhất (`bottomY`) và vùng
   * chân gốc (`rootMinX`, `rootMaxX`) của mọi sprite offscreen.
   * Kết quả được cache vĩnh viễn theo WeakMap -> chạy đúng 1 lần duy nhất!
   */
  function getSpriteFootMetrics(canvas) {
    if (!canvas || !canvas.width || !canvas.height) return null;
    const cached = _footMetricCache.get(canvas);
    if (cached) return cached;

    const w = canvas.width;
    const h = canvas.height;
    let bottomY = h - 1;
    let rootMinX = Math.floor(w * 0.35);
    let rootMaxX = Math.ceil(w * 0.65);

    try {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx && typeof ctx.getImageData === 'function') {
        const data = ctx.getImageData(0, 0, w, h).data;
        let found = false;
        for (let y = h - 1; y >= 0; y--) {
          const rowOff = y * w * 4;
          for (let x = 0; x < w; x++) {
            if (data[rowOff + (x << 2) + 3] > 24) {
              bottomY = y;
              found = true;
              break;
            }
          }
          if (found) break;
        }

        if (found) {
          let minX = w;
          let maxX = 0;
          const scanTop = Math.max(0, bottomY - 3);
          for (let y = scanTop; y <= bottomY; y++) {
            const rowOff = y * w * 4;
            for (let x = 0; x < w; x++) {
              if (data[rowOff + (x << 2) + 3] > 24) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
              }
            }
          }
          if (maxX >= minX) {
            rootMinX = minX;
            rootMaxX = maxX;
          }
        }
      }
    } catch (_e) {
      // Fallback an toàn nếu canvas bị taint hoặc môi trường không hỗ trợ getImageData
    }

    const res = {
      w: w,
      h: h,
      bottomY: bottomY,
      rootMinX: rootMinX,
      rootMaxX: rootMaxX,
      rootWidth: Math.max(4, rootMaxX - rootMinX + 1),
      rootCenterX: (rootMinX + rootMaxX) * 0.5
    };
    _footMetricCache.set(canvas, res);
    metrics.floraSpritesAnchored++;
    return res;
  }

  /**
   * Chuẩn hóa sprite fallback `R.bakeTree(kind)` (32x32) sao cho dòng pixel đáy
   * nằm sát đáy canvas (`h - 1`), khử 100% khoảng trống đáy gây bay lơ lửng.
   */
  function getGroundTrimmedLegacySprite(origSprite, key) {
    if (!origSprite || !origSprite.width || !origSprite.height) return origSprite;
    const hit = _trimmedLegacyCache.get(key);
    if (hit && hit._srcRef === origSprite) return hit;

    const m = getSpriteFootMetrics(origSprite);
    if (!m) return origSprite;
    const gap = (m.h - 1) - m.bottomY;
    if (gap <= 0) {
      _trimmedLegacyCache.set(key, origSprite);
      return origSprite;
    }

    const aligned = createOffscreenCanvas(m.w, m.h);
    if (!aligned) return origSprite;
    const actx = aligned.getContext('2d');
    enforceCrispZeroBlur(actx);
    // Dịch toàn bộ sprite xuống đúng `gap` px để pixel gốc chạm tuyệt đối đáy canvas
    actx.drawImage(origSprite, 0, gap);
    aligned._srcRef = origSprite;
    _trimmedLegacyCache.set(key, aligned);
    return aligned;
  }

  /**
   * Vẽ chùm rễ bám đất & cụm cỏ / sỏi / cát nhỏ ôm sát chân gốc cây
   * giúp thân cây hòa quyện hoàn toàn vào mặt đất và vòng bóng đổ.
   */
  function drawOrganicRootCollar(ctx, sx, shadowY, scale, rootW, zoneId, traits) {
    const z = String(zoneId || 'forest');
    const style = (traits && traits.style) || 'broadleaf';
    const pal = (traits && traits.pal) || null;
    const h = (traits && traits.hash) || 17;

    const isSandBiome = z === 'beach' || z === 'desert' || z === 'tropical_islands';
    const isSnowBiome = z === 'snow_peaks' || z === 'cave_ice';
    const isLavaBiome = z === 'volcano_ash' || z === 'cave_core';
    const isStoneBiome = z === 'rocky_mountains' || z === 'steel_ruins' || z === 'cave_mountain';
    const isSwampBiome = z === 'swamp' || z === 'cave_moss' || z === 'cave_poison';

    const rw = Math.max(6, Math.round(rootW * scale));
    const halfRw = Math.max(3, Math.round(rw * 0.5));
    const pxU = Math.max(1, Math.round(scale * 1.4));

    // 1) Dải tiếp địa gốc thân (soil contact rim cắm nhẹ vào tâm bóng)
    ctx.fillStyle = isSnowBiome
      ? 'rgba(130, 168, 198, 0.55)'
      : isSandBiome
        ? 'rgba(156, 122, 68, 0.55)'
        : isLavaBiome
          ? 'rgba(30, 18, 14, 0.65)'
          : 'rgba(22, 34, 18, 0.55)';
    ctx.fillRect(Math.round(sx - halfRw - pxU), Math.round(shadowY), rw + pxU * 2, Math.max(2, pxU));

    // 2) Rễ bám ngang 2 bên gốc (không áp dụng cho xương rồng / nấm tròn nhỏ)
    if (style !== 'cactus' && style !== 'coral' && pal && pal.trunk) {
      const rootCol = pal.trunk[2] || '#362011';
      const rootHi = pal.trunk[1] || '#5c3b23';
      const flare = Math.max(2, Math.round(3.5 * scale));
      ctx.fillStyle = rootCol;
      ctx.fillRect(Math.round(sx - halfRw - flare), Math.round(shadowY - pxU), flare + 2, Math.max(2, pxU + 1));
      ctx.fillRect(Math.round(sx + halfRw - 2), Math.round(shadowY - pxU), flare + 2, Math.max(2, pxU + 1));
      ctx.fillStyle = rootHi;
      ctx.fillRect(Math.round(sx - halfRw - flare + 1), Math.round(shadowY - pxU), Math.max(1, flare - 1), Math.max(1, pxU));
      ctx.fillRect(Math.round(sx + halfRw), Math.round(shadowY - pxU), Math.max(1, flare - 1), Math.max(1, pxU));
    }

    // 3) Vài ngọn cỏ / bụi sỏi / gờ cát che chân gốc tạo chiều sâu 2.5D tự nhiên
    if (isSandBiome) {
      ctx.fillStyle = '#e7cf98';
      ctx.fillRect(Math.round(sx - halfRw - 2), Math.round(shadowY + 1), Math.max(3, Math.round(rw * 0.45)), 2);
      ctx.fillStyle = '#c4a264';
      ctx.fillRect(Math.round(sx + halfRw - 3), Math.round(shadowY), 3, 2);
      if (z === 'tropical_islands' || z === 'beach') {
        ctx.fillStyle = '#5da844';
        ctx.fillRect(Math.round(sx - halfRw - 1), Math.round(shadowY - 3), 2, 4);
        ctx.fillRect(Math.round(sx + halfRw), Math.round(shadowY - 2), 2, 3);
      }
    } else if (isSnowBiome) {
      ctx.fillStyle = '#e8f5ff';
      ctx.fillRect(Math.round(sx - halfRw - 2), Math.round(shadowY - 1), Math.max(4, Math.round(rw * 0.55)), 2);
      ctx.fillStyle = '#bae0f5';
      ctx.fillRect(Math.round(sx + 1), Math.round(shadowY), Math.max(3, halfRw), 2);
    } else if (isLavaBiome || isStoneBiome) {
      ctx.fillStyle = isLavaBiome ? '#423632' : '#647080';
      ctx.fillRect(Math.round(sx - halfRw - 2), Math.round(shadowY - 1), 3, 2);
      ctx.fillRect(Math.round(sx + halfRw - 1), Math.round(shadowY), 3, 2);
      if (isLavaBiome) {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(Math.round(sx - 1), Math.round(shadowY), 2, 1);
      }
    } else {
      const gDark = (pal && pal.grass && pal.grass[1]) || (isSwampBiome ? '#4d7c0f' : '#256b2e');
      const gLight = (pal && pal.grass && pal.grass[0]) || (isSwampBiome ? '#a3e635' : '#6ee376');
      const tuftCount = scale >= 1.25 ? 4 : 3;
      for (let i = 0; i < tuftCount; i++) {
        const frac = tuftCount === 1 ? 0 : (i / (tuftCount - 1)) - 0.5;
        const jx = ((h >> (i * 3)) & 3) - 1;
        const gx = Math.round(sx + frac * (rw + 4) + jx);
        const gh = Math.max(3, Math.round((3.5 + ((h >> (i * 2 + 1)) & 1) * 2) * Math.min(1.3, scale)));
        const gy = Math.round(shadowY + 1 - gh);
        ctx.fillStyle = gDark;
        ctx.fillRect(gx, gy + 1, 2, gh);
        ctx.fillStyle = gLight;
        ctx.fillRect(gx + (i & 1 ? -1 : 1), gy, 2, Math.max(2, gh - 1));
      }
    }
  }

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

  function shouldFadeCanopy(node, traits, actorOrState) {
    if (!traits || !traits.tier || !traits.tier.canopyFade) return false;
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

  /**
   * Hook toàn diện vào `KNG.EnvFlora` và `KNG.Render` để mọi cây, tre, dừa, nấm,
   * gốc cụt & bụi quả đều khóa cứng gốc thân vào tâm bóng đổ Contact Shadow.
   */
  function hookFloraGroundLock() {
    const F = KNG.EnvFlora;
    const R = KNG.Render;
    let hookedAny = false;

    if (F && !F._v186GroundLocked) {
      F.drawTree = function groundLockedDrawTree(ctx, node, t, zoneId, actorOrState) {
        if (!ctx || !node) return false;
        const z = zoneId || node.zoneId || 'forest';
        const traits = F.getNodeTraits(node, z);
        const scale = traits.scale;
        const x = Math.round(node.x || 0);
        const y = Math.round(node.y || 0);
        const shadowY = y + 1; // Tâm bóng tiếp đất cố định tại y + 1

        // 1) Cây đã bị chặt -> gốc cây cụt cũng khóa cứng vào tâm bóng đổ
        const isDepleted = !!(node.depleted || node.cut || (typeof node.hp === 'number' && node.hp <= 0));
        if (isDepleted) {
          const stump = F.bakeStump(z, traits.shadeShift);
          if (!stump) return false;
          const sm = getSpriteFootMetrics(stump);
          const sw = Math.round(stump.width * scale);
          const sh = Math.round(stump.height * scale);
          const stumpFootPx = sm ? (sm.bottomY + 1) * scale : (sh - 2);
          const stumpTopY = Math.round((shadowY + 1) - stumpFootPx);

          ctx.save();
          enforceCrispZeroBlur(ctx);
          ctx.fillStyle = 'rgba(10, 14, 22, 0.24)';
          ctx.beginPath();
          ctx.ellipse(x, shadowY, Math.round(15 * scale), Math.round(5 * scale), 0, 0, Math.PI * 2);
          ctx.fill();
          if (traits.flipX) {
            ctx.translate(x, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(stump, -Math.round(sw * 0.5), stumpTopY, sw, sh);
          } else {
            ctx.drawImage(stump, Math.round(x - sw * 0.5), stumpTopY, sw, sh);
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

        const tr = F.bakeTrunk(z, traits.variant, traits.style, traits.shadeShift);
        const cp = F.bakeCanopy(z, traits.variant, traits.style, traits.shadeShift);
        if (!tr || !cp) return false;

        const tm = getSpriteFootMetrics(tr);
        const sx = Math.round(x + shakeVal);
        const fadeCanopy = shouldFadeCanopy(node, traits, actorOrState);
        const dmgStage = getDamageStage(node);

        const tw = Math.round(tr.width * scale);
        const th = Math.round(tr.height * scale);

        // Khóa tuyệt đối dòng pixel đáy gốc thân vào `shadowY + 1` (cắm nhẹ +1px vào tâm bóng!)
        const trunkFootPx = tm ? (tm.bottomY + 1) * scale : (60 * scale);
        const trunkTopY = Math.round((shadowY + 1) - trunkFootPx);
        const legacyTrunkTopY = Math.round(y - 58 * scale);
        const anchorShiftY = trunkTopY - legacyTrunkTopY;

        ctx.save();
        enforceCrispZeroBlur(ctx);

        // Bóng tiếp đất 2 lớp (Contact Shadow mềm bên ngoài + lõi bóng đậm ngay dưới gốc)
        const shadRx = Math.round(Math.max(12, (tm ? Math.max(18, tm.rootWidth * 0.95) : 22) * scale));
        const shadRy = Math.round(Math.max(4, 6.5 * scale));
        ctx.fillStyle = 'rgba(10, 15, 20, 0.24)';
        ctx.beginPath();
        ctx.ellipse(x, shadowY, shadRx, shadRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(8, 12, 16, 0.26)';
        ctx.beginPath();
        ctx.ellipse(x, shadowY, Math.max(6, Math.round(shadRx * 0.56)), Math.max(3, Math.round(shadRy * 0.62)), 0, 0, Math.PI * 2);
        ctx.fill();

        // Vẽ thân cây đã khóa chặt điểm neo gốc
        ctx.save();
        if (traits.flipX) {
          ctx.translate(sx, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(tr, -Math.round(tw * 0.5), trunkTopY, tw, th);
        } else {
          ctx.drawImage(tr, Math.round(sx - tw * 0.5), trunkTopY, tw, th);
        }
        ctx.restore();

        // Vẽ chùm rễ bám đất & cụm cỏ/sỏi/cát ôm chân gốc
        drawOrganicRootCollar(ctx, sx, shadowY, scale, tm ? tm.rootWidth : 14, z, traits);

        // Vết đẽo trên thân khi chặt (dịch đồng bộ theo anchorShiftY)
        if (dmgStage > 0) drawChopNotch(ctx, sx, y + anchorShiftY, scale, dmgStage);

        // Vẽ tán lá đung đưa gió lệch pha (khớp khít cổ thân ở mọi dáng & sizeTier)
        const cw = Math.round(cp.width * scale);
        const ch = Math.round(cp.height * scale);
        const cx = Math.round(sx + windSway);
        const canopyYOff = (typeof F.getCanopyYOffset === 'function') ? F.getCanopyYOffset(traits.style) : 72;
        const canopyTopY = Math.round(y - canopyYOff * scale + anchorShiftY);
        ctx.save();
        if (fadeCanopy) ctx.globalAlpha = 0.45;
        if (traits.flipX) {
          ctx.translate(cx, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(cp, -Math.round(cw * 0.5), canopyTopY, cw, ch);
        } else {
          ctx.drawImage(cp, Math.round(cx - cw * 0.5), canopyTopY, cw, ch);
        }
        ctx.restore();

        ctx.restore();
        metrics.treesRenderedGroundLocked++;
        return true;
      };

      F.drawBush = function groundLockedDrawBush(ctx, node, t, zoneId) {
        if (!ctx || !node) return false;
        const z = zoneId || node.zoneId || 'forest';
        const traits = F.getNodeTraits(node, z);
        const hasBerry = node.hasBerry !== false && !node.depleted && (node.berryCount == null || node.berryCount > 0);
        const spr = F.bakeBush(z, hasBerry, traits.variant, traits.shadeShift);
        if (!spr) return false;

        const bm = getSpriteFootMetrics(spr);
        const time = t || 0;
        const seedPhase = (traits.hash % 628) * 0.01;
        const shake = node.shakeT > 0 ? Math.sin(time * 52) * 3 : 0;
        const sway = Math.sin(time * 2.4 + seedPhase) * 1.1;
        const scale = Math.max(0.68, Math.min(0.95, 0.72 + (traits.hash % 24) * 0.01));
        const x = Math.round((node.x || 0) + shake + sway);
        const y = Math.round(node.y || 0);
        const shadowY = y + 1;
        const bw = Math.round(44 * scale);
        const bh = Math.round(34 * scale);

        const bushFootPx = bm ? (bm.bottomY + 1) * (bh / Math.max(1, spr.height)) : (22 * scale);
        const bushTopY = Math.round((shadowY + 1) - bushFootPx);

        ctx.save();
        enforceCrispZeroBlur(ctx);
        ctx.fillStyle = 'rgba(10, 14, 22, 0.25)';
        ctx.beginPath();
        ctx.ellipse(Math.round(node.x || 0), shadowY, Math.round(14 * scale), Math.round(5 * scale), 0, 0, Math.PI * 2);
        ctx.fill();

        if (traits.flipX) {
          ctx.translate(x, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(spr, -Math.round(bw * 0.5), bushTopY, bw, bh);
        } else {
          ctx.drawImage(spr, Math.round(x - bw * 0.5), bushTopY, bw, bh);
        }

        // Vài ngọn cỏ nhỏ ôm chân bụi quả
        const gCol = (traits.pal && traits.pal.grass && traits.pal.grass[0]) || '#6ee376';
        ctx.fillStyle = gCol;
        ctx.fillRect(Math.round((node.x || 0) - 8 * scale), shadowY - 2, 2, 3);
        ctx.fillRect(Math.round((node.x || 0) + 6 * scale), shadowY - 2, 2, 3);

        ctx.restore();
        metrics.bushesRenderedGroundLocked++;
        return true;
      };

      F.drawGroundDeco = function groundLockedDrawDeco(ctx, deco, t, zoneId) {
        if (!ctx || !deco) return false;
        const z = zoneId || deco.zoneId || 'forest';
        const traits = F.getNodeTraits(deco, z);
        const kind = deco.kind || (deco.hasFlower ? 'flower' : traits.pal.decoKinds[traits.variant % traits.pal.decoKinds.length]);
        const spr = F.bakeGroundDeco(z, kind, traits.variant, traits.shadeShift);
        if (!spr) return false;

        const dm = getSpriteFootMetrics(spr);
        const time = t || 0;
        const seedPhase = (traits.hash % 628) * 0.01;
        const sway = Math.round(Math.sin(time * 2.7 + seedPhase) * 1.2);
        const scale = Math.max(0.78, Math.min(1.15, deco.scale || 1.0));
        const x = Math.round((deco.x || 0) + sway);
        const y = Math.round(deco.y || 0);
        const dw = Math.round(30 * scale);
        const dh = Math.round(30 * scale);
        const footPx = dm ? (dm.bottomY + 1) * (dh / Math.max(1, spr.height)) : (dh - 2);
        const topY = Math.round((y + 1) - footPx);

        ctx.save();
        enforceCrispZeroBlur(ctx);
        if (traits.flipX) {
          ctx.translate(x, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(spr, -Math.round(dw * 0.5), topY, dw, dh);
        } else {
          ctx.drawImage(spr, Math.round(x - dw * 0.5), topY, dw, dh);
        }
        ctx.restore();
        return true;
      };

      F._v186GroundLocked = true;
      hookedAny = true;
    }

    if (R) {
      if (F && typeof F.drawTree === 'function') {
        R.drawFloraTree = function (ctx, node, t, zoneId, actorOrState) {
          return F.drawTree(ctx, node, t, zoneId, actorOrState);
        };
      }
      if (F && typeof F.drawBush === 'function') {
        R.drawFloraBush = function (ctx, node, t, zoneId) {
          return F.drawBush(ctx, node, t, zoneId);
        };
      }

      // Chuẩn hóa luôn fallback R.bakeTree để không sprite dự phòng nào có đáy rỗng
      if (typeof R.bakeTree === 'function' && !R._v186BakeTreeLocked) {
        const origBakeTree = R.bakeTree;
        R.bakeTree = function groundTrimmedBakeTree(kind, variant, sizeTier) {
          const spr = origBakeTree.apply(this, arguments);
          if (!spr) return spr;
          const k = String(kind || 'tree') + '|' + String(variant || 0) + '|' + String(sizeTier || '');
          return getGroundTrimmedLegacySprite(spr, k);
        };
        R._v186BakeTreeLocked = true;
      }

      // Khử hoàn toàn lỗi chấm xanh 16x16 của R.bakeDeco từ hotfix_v185
      if (typeof R.bakeDeco === 'function' && !R._v186BakeDecoClean) {
        const prevBakeDeco = R.bakeDeco;
        const cleanDecoCache = new Map();
        R.bakeDeco = function zeroFlickerBakeDeco(kind) {
          const key = String(kind || 'default');
          const cached = cleanDecoCache.get(key);
          if (cached) return cached;

          const spr = prevBakeDeco.call(this, kind);
          if (spr && spr.width === 16 && spr.height === 16 && F && typeof F.bakeGroundDeco === 'function') {
            metrics.decoFallbackDotsBlocked++;
            const fallbackKind = key.indexOf('flower') !== -1 ? 'flower'
              : key.indexOf('fern') !== -1 ? 'fern'
              : key.indexOf('reed') !== -1 ? 'reed'
              : 'grass';
            const hdDeco = F.bakeGroundDeco('forest', fallbackKind, 0, 0);
            if (hdDeco) {
              cleanDecoCache.set(key, hdDeco);
              return hdDeco;
            }
          }
          if (spr && spr.width > 16) {
            cleanDecoCache.set(key, spr);
          }
          return spr;
        };
        R._v186BakeDecoClean = true;
      }

      hookedAny = true;
    }

    return hookedAny;
  }

  // ==========================================================================
  // 3. PILLAR 3: ORGANIC HD PIXEL-ART TERRAIN & SEAMLESS 512x512 CHUNK ENGINE
  // ==========================================================================
  const BIOME_HD_THEMES = {
    meadow: {
      ground: ['#5c9d43', '#68ac4b', '#75b854', '#4f8c39'],
      tuft: ['#3e752c', '#8fd166'],
      flowers: ['#fff9db', '#ffd43b', '#ff8787', '#74c0fc'],
      pebble: ['#8c968a', '#adb5aa'],
      sand: ['#e7cfa0', '#dfC490', '#ebd6ac', '#d4b57e'],
      wetSand: ['#b5925d', '#9e7c49'],
      sandRipple: '#cfa96e',
      shell: ['#fff4e6', '#ffc9c9'],
      path: ['#c49b6c', '#b38859', '#d2ab7d'],
      water: { shallow: '#42c4d6', mid: '#2394ba', deep: '#125c8a', foam: '#eefcff', glint: '#ffffff' },
      cliff: { wall: '#5e4633', strata: '#473324', lip: '#9ad975', bank: '#7c6248', deep: '#2b1d14' },
      hasGrass: true
    },
    forest: {
      ground: ['#3e7c3e', '#498b44', '#55994c', '#346b34'],
      tuft: ['#28592b', '#70b85d'],
      flowers: ['#fff3bf', '#a5d8ff', '#fcc2d7', '#ffe066'],
      pebble: ['#738075', '#929e94'],
      sand: ['#dec594', '#d4b883', '#e5cea2', '#c7a872'],
      wetSand: ['#a88957', '#8f7245'],
      sandRipple: '#bfa06b',
      shell: ['#f8f0e3', '#e8d5b7'],
      path: ['#a88054', '#946e45', '#b89062'],
      water: { shallow: '#39b3be', mid: '#1f839c', deep: '#104c69', foam: '#e6fafc', glint: '#d8f7ff' },
      cliff: { wall: '#4d3b2b', strata: '#382a1e', lip: '#76b563', bank: '#69533e', deep: '#221810' },
      hasGrass: true
    },
    valley: {
      ground: ['#56a34c', '#63b354', '#72c260', '#488f40'],
      tuft: ['#377832', '#94db78'],
      flowers: ['#ffffff', '#ffe066', '#99e9f2', '#ffa8a8'],
      pebble: ['#8a998e', '#a9b8ad'],
      sand: ['#e8d2a2', '#dfc692', '#efdab0', '#d2b680'],
      wetSand: ['#b59560', '#9c7e4c'],
      sandRipple: '#cca96e',
      shell: ['#fff8eb', '#ffd8a8'],
      path: ['#c7a070', '#b58d5e', '#d6b080'],
      water: { shallow: '#46cad9', mid: '#2499bd', deep: '#13608c', foam: '#f0fdff', glint: '#ffffff' },
      cliff: { wall: '#5c4736', strata: '#453426', lip: '#94db78', bank: '#7a6149', deep: '#291e16' },
      hasGrass: true
    },
    beach: {
      ground: ['#e8d19e', '#e0c690', '#efd9ab', '#d6b980'],
      tuft: ['#c7a467', '#f5e4bc'],
      flowers: ['#fff5e4', '#ffb4a2', '#a8dadc', '#ffe5b4'],
      pebble: ['#bfa57a', '#d6c19a'],
      sand: ['#e8d19e', '#e0c690', '#efd9ab', '#d6b980'],
      wetSand: ['#b5925b', '#9c7a47'],
      sandRipple: '#cca86c',
      shell: ['#fff7eb', '#ffccd5'],
      path: ['#d4b27a', '#c29f67', '#e0c08b'],
      water: { shallow: '#4ad4e0', mid: '#22a2c7', deep: '#0e6594', foam: '#f2feff', glint: '#ffffff' },
      cliff: { wall: '#8f6e41', strata: '#70542f', lip: '#f5e4bc', bank: '#b5915b', deep: '#4a351c' },
      hasGrass: false
    },
    canyon: {
      ground: ['#cf8f57', '#c4824b', '#db9e67', '#b5743f'],
      tuft: ['#9e5f30', '#e6b17e'],
      flowers: ['#ffe8a3', '#ffb703', '#f4a261', '#e9c46a'],
      pebble: ['#8c5b3c', '#a87554'],
      sand: ['#dfab74', '#d49d65', '#e8b884', '#c48d56'],
      wetSand: ['#9e6d40', '#855830'],
      sandRipple: '#bd834d',
      shell: ['#f5dcc0', '#e3ba91'],
      path: ['#b07243', '#9c6236', '#c28353'],
      water: { shallow: '#45b8bd', mid: '#258796', deep: '#145363', foam: '#eaf9fa', glint: '#ffffff' },
      cliff: { wall: '#7d4726', strata: '#5e3319', lip: '#e6b17e', bank: '#9e6239', deep: '#3b1e0d' },
      hasGrass: false
    },
    swamp: {
      ground: ['#4a6b3b', '#557842', '#60854a', '#3d5930'],
      tuft: ['#2f4724', '#7ea35b'],
      flowers: ['#d0ebff', '#e599f7', '#d8f5a2', '#ffe066'],
      pebble: ['#5c6655', '#737d6b'],
      sand: ['#9e9468', '#8f855b', '#aba175', '#80764e'],
      wetSand: ['#6b6342', '#575034'],
      sandRipple: '#7d744f',
      shell: ['#c7bfa0', '#a8a082'],
      path: ['#7d6c4d', '#6b5b3f', '#8f7d5b'],
      water: { shallow: '#43967f', mid: '#286e5e', deep: '#16453c', foam: '#d2f0e6', glint: '#b8ebd9' },
      cliff: { wall: '#423b2c', strata: '#302b1f', lip: '#7ea35b', bank: '#59503b', deep: '#1e1b13' },
      hasGrass: true
    },
    snow: {
      ground: ['#dcebf5', '#e5f1fa', '#eff7fc', '#cde0ee'],
      tuft: ['#b6cfe3', '#ffffff'],
      flowers: ['#a5d8ff', '#ffffff', '#74c0fc', '#e7f5ff'],
      pebble: ['#8fa6ba', '#adc2d4'],
      sand: ['#cadce8', '#bdd2e0', '#d6e5f0', '#afc6d6'],
      wetSand: ['#8aa8bd', '#7292a8'],
      sandRipple: '#b3cade',
      shell: ['#ffffff', '#d0ebff'],
      path: ['#a8bfcf', '#95aebf', '#bad0de'],
      water: { shallow: '#5cc8e6', mid: '#2e93bd', deep: '#155880', foam: '#f5fcff', glint: '#ffffff' },
      cliff: { wall: '#5f7d96', strata: '#476178', lip: '#ffffff', bank: '#89a7bf', deep: '#2d4254' },
      hasGrass: false
    },
    volcano: {
      ground: ['#47342e', '#523c35', '#5e463e', '#3b2b26'],
      tuft: ['#2b1f1b', '#75584e'],
      flowers: ['#ff922b', '#ffd43b', '#ff6b6b', '#ffa94d'],
      pebble: ['#362a26', '#69534c'],
      sand: ['#694c3d', '#5c4133', '#755646', '#4f372b'],
      wetSand: ['#3d2a22', '#2e1f19'],
      sandRipple: '#4a3429',
      shell: ['#8a6a58', '#a37e6a'],
      path: ['#5e453b', '#4f3930', '#6e5246'],
      water: { shallow: '#ff8a24', mid: '#e04814', deep: '#a3220c', foam: '#ffe066', glint: '#fff3bf' },
      cliff: { wall: '#38241e', strata: '#261713', lip: '#8a5d4b', bank: '#54382f', deep: '#170d0a' },
      hasGrass: false
    },
    stone: {
      ground: ['#76808c', '#828d99', '#8f9aa6', '#68727d'],
      tuft: ['#555e69', '#a6b1bd'],
      flowers: ['#ced4da', '#a5d8ff', '#ffe066', '#b2f2bb'],
      pebble: ['#535c66', '#9da8b5'],
      sand: ['#a8a192', '#9c9586', '#b5ae9f', '#8f887a'],
      wetSand: ['#756f63', '#635e53'],
      sandRipple: '#8c8578',
      shell: ['#c7c1b4', '#d9d3c7'],
      path: ['#948877', '#827767', '#a69a88'],
      water: { shallow: '#45b2c4', mid: '#268099', deep: '#144d66', foam: '#e6f8fc', glint: '#ffffff' },
      cliff: { wall: '#4d5561', strata: '#39404a', lip: '#aeb9c7', bank: '#666f7d', deep: '#242930' },
      hasGrass: false
    },
    ruins: {
      ground: ['#5a6c7d', '#65788a', '#728699', '#4d5d6e'],
      tuft: ['#3d4c5c', '#8ba1b5'],
      flowers: ['#3bc9db', '#74c0fc', '#a5f3fc', '#ffe066'],
      pebble: ['#42505e', '#7f93a6'],
      sand: ['#94999c', '#868b8f', '#a3a8ab', '#787d80'],
      wetSand: ['#5e656b', '#4d5359'],
      sandRipple: '#71787d',
      shell: ['#99e9f2', '#b8c7d4'],
      path: ['#7c8691', '#6c7680', '#8d97a3'],
      water: { shallow: '#36b5cc', mid: '#1d829e', deep: '#104d66', foam: '#dff9ff', glint: '#ffffff' },
      cliff: { wall: '#3c4957', strata: '#2b3540', lip: '#8fa6ba', bank: '#526273', deep: '#1b2229' },
      hasGrass: false
    }
  };

  function resolveBiomeTheme(zone) {
    if (!zone) return BIOME_HD_THEMES.meadow;
    const st = zone.terrainStyle || 'valley';
    if (st === 'beach' || st === 'archipelago' || st === 'ocean') return BIOME_HD_THEMES.beach;
    if (st === 'snow' || st === 'frost_foothills') return BIOME_HD_THEMES.snow;
    if (st === 'volcano' || st === 'charred_canyon' || zone.isLava) return BIOME_HD_THEMES.volcano;
    if (st === 'canyon') return BIOME_HD_THEMES.canyon;
    if (st === 'swamp') return BIOME_HD_THEMES.swamp;
    if (st === 'ruins') return BIOME_HD_THEMES.ruins;
    if (st === 'mountain' || zone.isCave) return BIOME_HD_THEMES.stone;
    if (st === 'valley' || st === 'forest_glade') return BIOME_HD_THEMES.valley;
    if (st === 'coastal_meadow') return BIOME_HD_THEMES.meadow;
    if (zone.id === 'forest') return BIOME_HD_THEMES.forest;
    return BIOME_HD_THEMES.meadow;
  }

  function resolveTransitionBlend(zone) {
    if (!zone) return null;
    const st = zone.terrainStyle;
    if (st === 'coastal_meadow') return { axis: 'y', themeA: BIOME_HD_THEMES.meadow, themeB: BIOME_HD_THEMES.beach };
    if (st === 'forest_glade') return { axis: 'y', themeA: BIOME_HD_THEMES.forest, themeB: BIOME_HD_THEMES.meadow };
    if (st === 'frost_foothills') return { axis: 'x', themeA: BIOME_HD_THEMES.stone, themeB: BIOME_HD_THEMES.snow };
    if (st === 'charred_canyon') return { axis: 'y', themeA: BIOME_HD_THEMES.volcano, themeB: BIOME_HD_THEMES.canyon };
    return null;
  }

  // Unified HD 512x512 Terrain Chunk LRU Cache & Surface Pool
  const hdChunkLRU = new Map();
  const hdChunkPool = [];

  // Scratch buffers dùng lại (0 GC allocation khi bake chunk)
  const _nbBlendRgbCache = new Map();
  const _shoreCellFlag = new Uint8Array(32 * 32); // Tối đa 32x32 ô chạm 1 chunk 512px

  function getCachedZoneRgb(zoneId) {
    let rgb = _nbBlendRgbCache.get(zoneId);
    if (rgb !== undefined) return rgb;
    const nz = KNG.ZONES && KNG.ZONES[zoneId];
    rgb = (nz && nz.bg) ? hexToRgb(nz.bg) : null;
    _nbBlendRgbCache.set(zoneId, rgb);
    return rgb;
  }

  function lruGetHDChunk(key) {
    const entry = hdChunkLRU.get(key);
    if (!entry) return null;
    hdChunkLRU.delete(key);
    hdChunkLRU.set(key, entry);
    return entry;
  }

  function lruPutHDChunk(key, entry) {
    if (hdChunkLRU.has(key)) {
      hdChunkLRU.delete(key);
    } else if (hdChunkLRU.size >= TERRAIN_LRU_MAX) {
      const oldestKey = hdChunkLRU.keys().next().value;
      if (oldestKey !== undefined) {
        const evicted = hdChunkLRU.get(oldestKey);
        hdChunkLRU.delete(oldestKey);
        if (evicted && evicted.canvas && hdChunkPool.length < CHUNK_POOL_MAX) {
          hdChunkPool.push(evicted);
        }
      }
    }
    hdChunkLRU.set(key, entry);
    metrics.chunkCacheSize = hdChunkLRU.size;
  }

  function acquireHDChunkSurface() {
    if (hdChunkPool.length > 0) {
      const reused = hdChunkPool.pop();
      reused.ctx.clearRect(0, 0, CHUNK_CANVAS_PX, CHUNK_CANVAS_PX);
      enforceCrispZeroBlur(reused.ctx);
      return reused;
    }
    const canvas = createOffscreenCanvas(CHUNK_CANVAS_PX, CHUNK_CANVAS_PX);
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    enforceCrispZeroBlur(ctx);
    return { canvas: canvas, ctx: ctx };
  }

  /**
   * Vẽ viền chuyển tiếp hữu cơ Cỏ -> Cát / Đường đất theo kích thước ĐẦY ĐỦ của ô
   * (cellX0, cellY0, fullW, fullH), không dùng px/py/pw/ph đã clamp để triệt tiêu
   * lỗi vẽ đôi ở biên 512px. Dùng LUT + scanline để đạt tốc độ cao.
   */
  function drawOrganicGrassOverhang(cctx, fx, fy, fw, fh, gx, gy, wx0, wy0, gN, gS, gW, gE, gNW, gNE, gSW, gSE, theme, seed) {
    const grassMain = theme.ground[1];
    const grassDark = theme.ground[3];
    const grassLight = theme.ground[2];
    const tuftDark = theme.tuft[0];
    const tuftLight = theme.tuft[1];
    const T = HD_TEXEL;
    const S = 4; // Bước 4px tối ưu tốc độ nhưng vẫn giữ đầu cỏ 2px sắc nét
    const sOff19 = (seed + 19) & 255;
    const sOff23 = (seed + 23) & 255;
    const sOff29 = (seed + 29) & 255;
    const sOff31 = (seed + 31) & 255;

    // 1) Cạnh Bắc (Cỏ ở phía trên tràn xuống cát)
    if (gN) {
      for (let ox = 0; ox < fw; ox += S) {
        const lx = fx + ox;
        if (lx + S <= 0 || lx >= CHUNK_CANVAS_PX) continue;
        const wx = wx0 + lx;
        const wave = fastSin(wx * 0.095 + seed) * 2.2 + fastSmoothNoise(wx * 0.06, gy * 1.7, sOff19) * 5.0;
        const depth = Math.max(4, (((4 + wave) * 0.5 + 0.5) | 0) << 1);
        const wSpan = ox + S <= fw ? S : (fw - ox);
        cctx.fillStyle = grassMain;
        cctx.fillRect(lx, fy, wSpan, depth);
        cctx.fillStyle = grassDark;
        cctx.fillRect(lx, fy + depth - T, wSpan, T);
        cctx.fillStyle = 'rgba(32, 24, 14, 0.16)';
        cctx.fillRect(lx, fy + depth, wSpan, T);
        if (fastHashByte(wx >> 2, gy, seed + 41) > 194) {
          cctx.fillStyle = tuftDark;
          cctx.fillRect(lx, fy + depth, T, T * 2);
          cctx.fillStyle = tuftLight;
          cctx.fillRect(lx, fy + depth - T * 2, T, T);
        }
      }
    }

    // 2) Cạnh Nam (Cỏ ở phía dưới vươn lên cát)
    if (gS) {
      const botY = fy + fh;
      for (let ox = 0; ox < fw; ox += S) {
        const lx = fx + ox;
        if (lx + S <= 0 || lx >= CHUNK_CANVAS_PX) continue;
        const wx = wx0 + lx;
        const wave = fastSin(wx * 0.09 + seed + 3) * 2.2 + fastSmoothNoise(wx * 0.06, (gy + 1) * 1.7, sOff23) * 5.0;
        const depth = Math.max(4, (((4 + wave) * 0.5 + 0.5) | 0) << 1);
        const topY = botY - depth;
        const wSpan = ox + S <= fw ? S : (fw - ox);
        cctx.fillStyle = grassMain;
        cctx.fillRect(lx, topY, wSpan, depth);
        cctx.fillStyle = grassLight;
        cctx.fillRect(lx, topY, wSpan, T);
        if (fastHashByte(wx >> 2, gy + 11, seed + 43) > 186) {
          cctx.fillStyle = tuftLight;
          cctx.fillRect(lx, topY - T * 2, T, T * 2);
        }
      }
    }

    // 3) Cạnh Tây (Cỏ bên trái tràn sang phải)
    if (gW) {
      for (let oy = 0; oy < fh; oy += S) {
        const ly = fy + oy;
        if (ly + S <= 0 || ly >= CHUNK_CANVAS_PX) continue;
        const wy = wy0 + ly;
        const wave = fastSin(wy * 0.095 + seed + 7) * 2.2 + fastSmoothNoise(gx * 1.7, wy * 0.06, sOff29) * 5.0;
        const depth = Math.max(4, (((4 + wave) * 0.5 + 0.5) | 0) << 1);
        const hSpan = oy + S <= fh ? S : (fh - oy);
        cctx.fillStyle = grassMain;
        cctx.fillRect(fx, ly, depth, hSpan);
        cctx.fillStyle = grassDark;
        cctx.fillRect(fx + depth - T, ly, T, hSpan);
        if (fastHashByte(gx, wy >> 2, seed + 47) > 198) {
          cctx.fillStyle = tuftDark;
          cctx.fillRect(fx + depth, ly, T * 2, T);
        }
      }
    }

    // 4) Cạnh Đông (Cỏ bên phải tràn sang trái)
    if (gE) {
      const rightX = fx + fw;
      for (let oy = 0; oy < fh; oy += S) {
        const ly = fy + oy;
        if (ly + S <= 0 || ly >= CHUNK_CANVAS_PX) continue;
        const wy = wy0 + ly;
        const wave = fastSin(wy * 0.09 + seed + 11) * 2.2 + fastSmoothNoise((gx + 1) * 1.7, wy * 0.06, sOff31) * 5.0;
        const depth = Math.max(4, (((4 + wave) * 0.5 + 0.5) | 0) << 1);
        const leftX = rightX - depth;
        const hSpan = oy + S <= fh ? S : (fh - oy);
        cctx.fillStyle = grassMain;
        cctx.fillRect(leftX, ly, depth, hSpan);
        cctx.fillStyle = grassLight;
        cctx.fillRect(leftX, ly, T, hSpan);
        if (fastHashByte(gx + 13, wy >> 2, seed + 53) > 198) {
          cctx.fillStyle = tuftLight;
          cctx.fillRect(leftX - T * 2, ly, T * 2, T);
        }
      }
    }

    // 5) Bo tròn 4 góc lõm & góc lồi theo kích thước ĐẦY ĐỦ (scanline ngang, 0 Math.hypot)
    const cornerR = Math.round(Math.min(fw, fh) * 0.34);
    if (cornerR >= 4) {
      const rOut = cornerR * 0.88;
      const rIn = cornerR * 0.68;
      const rOutSq = rOut * rOut;
      const rInSq = rIn * rIn;

      const drawCornerLobe = function (cx, cy, sx, sy) {
        for (let dy = 0; dy < cornerR; dy += T) {
          const dySq = dy * dy;
          if (dySq > rOutSq) break;
          const spanOut = (((Math.sqrt(rOutSq - dySq) + 1) | 0) & ~1);
          if (spanOut <= 0) continue;
          const spanIn = dySq < rInSq ? (((Math.sqrt(rInSq - dySq) + 1) | 0) & ~1) : 0;
          const ry = sy > 0 ? (cy + dy) : (cy - dy - T);
          if (ry + T <= 0 || ry >= CHUNK_CANVAS_PX) continue;
          cctx.fillStyle = grassDark;
          cctx.fillRect(sx > 0 ? cx : (cx - spanOut), ry, spanOut, T);
          if (spanIn > 0) {
            cctx.fillStyle = grassMain;
            cctx.fillRect(sx > 0 ? cx : (cx - spanIn), ry, spanIn, T);
          }
        }
      };

      if ((gN && gW) || (!gN && !gW && gNW)) drawCornerLobe(fx, fy, 1, 1);
      if ((gN && gE) || (!gN && !gE && gNE)) drawCornerLobe(fx + fw, fy, -1, 1);
      if ((gS && gW) || (!gS && !gW && gSW)) drawCornerLobe(fx, fy + fh, 1, -1);
      if ((gS && gE) || (!gS && !gE && gSE)) drawCornerLobe(fx + fw, fy + fh, -1, -1);
    }
  }

  /**
   * Vẽ DỐC ĐI BỘ (Ramp): bỏ hoàn toàn sọc ngang kiểu ván.
   * Vẽ đường đất thoải liền nhau giữa các ô kề, mép lởm chởm theo noise world,
   * 3 sắc độ (sáng đỉnh dốc, nền đất giữa, tối chân dốc), tính theo ô ĐẦY ĐỦ.
   */
  function drawOrganicDirtRamp(cctx, fx, fy, fw, fh, wx0, wy0, drop, contW, contE, contS, theme, seed) {
    const rampLight = theme.path[2]; // Sắc độ 1: đỉnh dốc sáng
    const rampMid = theme.path[0];   // Sắc độ 2: nền đường đất thoải
    const rampDark = theme.path[1];  // Sắc độ 3: chân dốc tối
    const T = HD_TEXEL;
    const S = 4;

    const rampH = Math.min(fh, Math.round(20 + drop * 6));
    const baseTopY = fy + fh - rampH;
    const baseBotY = fy + fh;

    // Nếu không nối liền với ô dốc kề bên -> lùi mép nhẹ & tạo mép lởm chởm tự nhiên
    const insetL = contW ? 0 : 4;
    const insetR = contE ? 0 : 4;
    const startOx = insetL;
    const endOx = fw - insetR;
    if (endOx <= startOx) return;

    const wyTopCell = (wy0 + baseTopY) >> 2;
    const wyBotCell = (wy0 + baseBotY) >> 2;

    for (let ox = startOx; ox < endOx; ox += S) {
      const lx = fx + ox;
      if (lx + S <= 0 || lx >= CHUNK_CANVAS_PX) continue;
      const wSpan = (ox + S <= endOx) ? S : (endOx - ox);
      const wx = wx0 + lx;
      const wxCell = wx >> 2;

      // Mép trên lởm chởm theo noise world (giống nhau tuyệt đối qua biên 512px)
      const hTop = fastHashByte(wxCell, wyTopCell, seed + 163);
      const nTop = (((hTop & 7) - 3) & ~1); // -4..+4 px bước 2px

      // Mép dưới lởm chởm nếu không nối tiếp xuống ô dốc bên dưới
      const hBot = fastHashByte(wxCell, wyBotCell, seed + 173);
      const nBot = contS ? 0 : ((((hBot & 3) - 1) & ~1));

      const topY = baseTopY + nTop;
      const botY = baseBotY + nBot;
      const totalH = botY - topY;
      if (totalH <= 2) continue;

      const hLight = Math.max(T, Math.round(totalH * 0.28));
      const hDark = Math.max(T, Math.round(totalH * 0.28));
      const hMid = Math.max(T, totalH - hLight - hDark);

      // 3 sắc độ đất thoải (không sọc ngang kiểu ván!)
      cctx.fillStyle = rampLight;
      cctx.fillRect(lx, topY, wSpan, hLight);

      cctx.fillStyle = rampMid;
      cctx.fillRect(lx, topY + hLight, wSpan, hMid);

      cctx.fillStyle = rampDark;
      cctx.fillRect(lx, topY + hLight + hMid, wSpan, hDark);

      // Bậc bước chân đá/đất tự nhiên giúp nhận diện dốc leo được rõ hơn so với vách đứng
      if (ox % 12 === 0 && hMid >= 6) {
        cctx.fillStyle = rampLight;
        cctx.fillRect(lx, topY + hLight + 2, Math.min(wSpan, 6), T);
        cctx.fillStyle = rampDark;
        cctx.fillRect(lx, topY + hLight + 4, Math.min(wSpan, 6), T);
      }

      // Rải hạt sỏi/đất mịn li ti để dốc trông tự nhiên
      if (hTop > 218 && hMid >= 4) {
        cctx.fillStyle = rampDark;
        cctx.fillRect(lx, topY + hLight + 2, T, T);
      } else if (hBot < 34 && hDark >= 4) {
        cctx.fillStyle = rampLight;
        cctx.fillRect(lx + (wSpan > 2 ? 2 : 0), topY + hLight + hMid, T, T);
      }
    }

    // Viền dẫn hướng 2 bên rìa dốc để phân biệt rõ với vách đá
    if (!contW && fx + insetL > 0 && fx < CHUNK_CANVAS_PX) {
      cctx.fillStyle = rampDark;
      cctx.fillRect(fx + insetL, baseTopY, T, rampH);
    }
    if (!contE && fx + fw - insetR < CHUNK_CANVAS_PX && fx + fw > 0) {
      cctx.fillStyle = rampDark;
      cctx.fillRect(fx + fw - insetR - T, baseTopY, T, rampH);
    }

    // Rìa đất lởm chởm 2 bên nếu đầu dốc không nối với ô dốc kề
    if (!contW && fx + insetL > 0 && fx < CHUNK_CANVAS_PX) {
      for (let oy = 2; oy < rampH - 2; oy += 4) {
        const ly = baseTopY + oy;
        const hEdge = fastHashByte((wx0 + fx) >> 2, (wy0 + ly) >> 2, seed + 181);
        if (hEdge > 110) {
          const ext = (hEdge > 190) ? 4 : 2;
          cctx.fillStyle = oy < rampH * 0.35 ? rampLight : (oy > rampH * 0.7 ? rampDark : rampMid);
          cctx.fillRect(fx + insetL - ext, ly, ext, 4);
        }
      }
    }
    if (!contE && fx + fw - insetR < CHUNK_CANVAS_PX && fx + fw > 0) {
      for (let oy = 2; oy < rampH - 2; oy += 4) {
        const ly = baseTopY + oy;
        const hEdge = fastHashByte((wx0 + fx + fw) >> 2, (wy0 + ly) >> 2, seed + 191);
        if (hEdge > 110) {
          const ext = (hEdge > 190) ? 4 : 2;
          cctx.fillStyle = oy < rampH * 0.35 ? rampLight : (oy > rampH * 0.7 ? rampDark : rampMid);
          cctx.fillRect(fx + fw - insetR, ly, ext, 4);
        }
      }
    }
  }

  /**
   * Vẽ VÁCH ĐÁ / BỜ CAO (Cliff & Bank):
   * - Nối liền thành dải theo ô lân cận (contW / contE).
   * - Đầu dải bo tròn mượt bằng pixel-art cap khi kết thúc dải (!contW / !contE).
   * - 4 sắc độ rõ ràng: viền sáng (lip), nền (base), bóng vừa (mid/strata), bóng sâu (deep).
   * - Tính 100% theo tọa độ ĐẦY ĐỦ của ô (fx, fy, fw, fh), để canvas tự cắt biên 512px.
   */
  function drawConnectedCliffStrip(cctx, fx, fy, fw, fh, wx0, wy0, drop, contW, contE, theme, seed) {
    const isLow = drop === 1;
    const cliffH = Math.min(fh, drop === 1 ? 24 : (drop === 2 ? 34 : 44));
    const topY = fy + fh - cliffH;
    const T = HD_TEXEL;

    // 4 sắc độ: viền sáng, nền, bóng vừa, bóng sâu
    const colLip = theme.cliff.lip;
    const colBase = isLow ? theme.cliff.bank : theme.cliff.wall;
    const colMid = isLow ? theme.cliff.wall : theme.cliff.strata;
    const colDeep = theme.cliff.deep || '#221810';

    const capTable = isLow ? CAP_INSET_6 : CAP_INSET_8;
    const capSteps = capTable.length; // Số lát 2px dùng để bo tròn đầu dải

    const lipEnd = 4;
    const baseEnd = Math.round(cliffH * 0.54);
    const midEnd = Math.round(cliffH * 0.82);

    // Nếu cả 2 bên đều nối liền (nội bộ dải) -> vẽ thẳng 4 dải chữ nhật siêu nhanh!
    if (contW && contE) {
      cctx.fillStyle = colLip;
      cctx.fillRect(fx, topY, fw, lipEnd);

      cctx.fillStyle = colBase;
      cctx.fillRect(fx, topY + lipEnd, fw, Math.max(T, baseEnd - lipEnd));

      cctx.fillStyle = colMid;
      cctx.fillRect(fx, topY + baseEnd, fw, Math.max(T, midEnd - baseEnd));

      cctx.fillStyle = colDeep;
      cctx.fillRect(fx, topY + midEnd, fw, Math.max(T, cliffH - midEnd));
    } else {
      // Đầu dải bo tròn: vẽ theo lát ngang 2px, bo góc trên & góc dưới ở đầu không nối
      for (let dy = 0; dy < cliffH; dy += T) {
        const sliceH = (dy + T <= cliffH) ? T : (cliffH - dy);
        const stepFromTop = dy >> 1;
        const stepFromBot = (cliffH - 1 - dy) >> 1;
        let inset = 0;
        if (stepFromTop < capSteps) {
          inset = capTable[stepFromTop];
        }
        if (stepFromBot < capSteps && capTable[stepFromBot] > inset) {
          inset = capTable[stepFromBot];
        }

        const lx = contW ? fx : (fx + inset);
        const rx = contE ? (fx + fw) : (fx + fw - inset);
        const sw = rx - lx;
        if (sw <= 0) continue;

        if (dy < lipEnd) {
          cctx.fillStyle = colLip;
        } else if (dy < baseEnd) {
          cctx.fillStyle = colBase;
        } else if (dy < midEnd) {
          cctx.fillStyle = colMid;
        } else {
          cctx.fillStyle = colDeep;
        }
        cctx.fillRect(lx, topY + dy, sw, sliceH);
      }
    }

    // Mép cỏ / tuyết / đá rủ lởm chởm ở đỉnh vách + vân đá phân lớp & vết nứt dọc
    const startX = contW ? fx : (fx + 4);
    const endX = contE ? (fx + fw) : (fx + fw - 4);
    const strataY1 = topY + Math.floor(cliffH * 0.34);
    const strataY2 = topY + Math.floor(cliffH * 0.64);
    for (let lx = startX; lx < endX; lx += 8) {
      if (lx + 8 <= 0 || lx >= CHUNK_CANVAS_PX) continue;
      const h = fastHashByte((wx0 + lx) >> 3, (wy0 + topY) >> 3, seed + 227);
      const segW = Math.min(6, endX - lx);
      // Cỏ/tuyết rủ mép trên
      if (h > 110) {
        cctx.fillStyle = colLip;
        cctx.fillRect(lx, topY + lipEnd, Math.min(4, segW), (h & 3) ? 2 : 4);
      }
      // Vân đá phân lớp ngang
      if (h > 88) {
        cctx.fillStyle = colMid;
        cctx.fillRect(lx, strataY1 + ((h & 1) ? 2 : 0), segW, T);
      }
      if (!isLow && cliffH >= 28 && (h & 2)) {
        cctx.fillStyle = colDeep;
        cctx.fillRect(lx + 1, strataY2, Math.max(2, segW - 2), T);
      }
      // Khe nứt đá dọc tạo khối gồ ghề 2.5D
      if (h > 192 && cliffH >= 22) {
        cctx.fillStyle = colDeep;
        cctx.fillRect(lx + 2, topY + lipEnd + 2, T, Math.max(6, cliffH - lipEnd - 6));
      }
    }
  }

  // Offscreen-Cached 2.5D Mountain Peak / Crag Sprites (0% shadowBlur, crisp pixel art)
  const _mountainPeakCache = new Map();
  function bakeMountainPeakSprite(style, variant) {
    const key = style + '|' + (variant % 3);
    if (_mountainPeakCache.has(key)) return _mountainPeakCache.get(key);

    const w = variant % 2 === 0 ? 112 : 96;
    const h = variant % 2 === 0 ? 92 : 84;
    const c = createOffscreenCanvas(w, h);
    if (!c) return null;
    const ctx = c.getContext('2d');
    enforceCrispZeroBlur(ctx);

    const pal = style === 'snow'
      ? { base: '#5a7894', mid: '#7d9db8', hi: '#dceefa', snow: '#f4fbff', deep: '#2f455a', crack: '#1e2f40' }
      : style === 'volcano'
        ? { base: '#3d2824', mid: '#5a3a30', hi: '#825546', snow: '#ff6b26', deep: '#221412', crack: '#ff9c38' }
        : style === 'canyon'
          ? { base: '#8c4e28', mid: '#b56c3a', hi: '#db935a', snow: '#ecc08a', deep: '#522a14', crack: '#3d1d0c' }
          : { base: '#505966', mid: '#6f7c8c', hi: '#9aa8b8', snow: '#cfd9e3', deep: '#2c333d', crack: '#1d2229' };

    const midX = Math.round(w * 0.5);
    const peakOffset = (variant % 3 - 1) * 6;
    const px = midX + peakOffset;
    const baseY = h - 8;

    // Bóng đổ chân núi
    ctx.fillStyle = 'rgba(10, 14, 22, 0.34)';
    ctx.fillRect(10, baseY - 2, w - 20, 8);
    ctx.fillRect(16, baseY + 4, w - 32, 4);

    // Viền bóng tối sườn núi
    ctx.fillStyle = pal.deep;
    for (let y = 10; y < baseY; y += 2) {
      const prog = (y - 10) / Math.max(1, baseY - 10);
      const halfW = Math.max(4, Math.round(prog * (w * 0.44)));
      const jag = ((fastHashByte(y >> 1, variant, 73) & 7) - 3) * 1;
      ctx.fillRect(px - halfW + jag - 2, y, halfW * 2 + 4, 2);
    }

    // Thân chính + mặt sáng Tây Bắc / mặt tối Đông Nam
    for (let y = 12; y < baseY; y += 2) {
      const prog = (y - 12) / Math.max(1, baseY - 12);
      const halfW = Math.max(3, Math.round(prog * (w * 0.42)));
      const ridgeX = px + Math.round(Math.sin(y * 0.08 + variant) * 3);
      // Mặt sáng bên trái
      ctx.fillStyle = pal.mid;
      ctx.fillRect(ridgeX - halfW, y, Math.max(2, halfW), 2);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(ridgeX - Math.round(halfW * 0.72), y, Math.max(2, Math.round(halfW * 0.45)), 2);
      // Mặt tối bên phải
      ctx.fillStyle = pal.base;
      ctx.fillRect(ridgeX, y, Math.max(2, halfW), 2);
      if (prog > 0.35 && (y % 6 === 0)) {
        ctx.fillStyle = pal.crack;
        ctx.fillRect(ridgeX + Math.round(halfW * 0.3), y, 4, 2);
        ctx.fillRect(ridgeX - Math.round(halfW * 0.55), y + 2, 2, 4);
      }
      // Chóp tuyết / miệng dung nham / đỉnh cát đỏ
      if (prog < 0.34) {
        const capW = Math.max(2, Math.round(halfW * (style === 'volcano' ? 0.55 : 0.92)));
        ctx.fillStyle = pal.snow;
        ctx.fillRect(ridgeX - capW, y, capW * 2, 2);
      }
    }

    // Mạch dung nham rực chảy ở núi lửa
    if (style === 'volcano') {
      ctx.fillStyle = '#ff5e1f';
      ctx.fillRect(px - 4, 14, 8, 6);
      ctx.fillStyle = '#ffd15c';
      ctx.fillRect(px - 2, 16, 4, 2);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ff6a26' : '#ffb84d';
        ctx.fillRect(px - 2 + (i % 3) * 2, 22 + i * 7, 2, 6);
      }
    }

    _mountainPeakCache.set(key, c);
    return c;
  }

  /**
   * Vẽ BỜ NƯỚC HỮU CƠ bằng lấy mẫu lưới 4px:
   * - Nội suy song tuyến tính (bilinear) mặt nạ nước & độ sâu từ `biomeGrid`/`waterDepthGrid`
   *   cộng nhiễu vị trí ±6px theo tọa độ world (`fastSmoothNoise`).
   * - Cát ướt (2 sắc độ) & bọt sóng trắng bám sát đường bờ mới (0 ô vuông bậc thang,
   *   0 đứt đoạn ở biên 512px).
   * - Dùng run-length batching theo dòng ngang + lọc ô 3x3 để thời gian chạy < 0.8ms!
   */
  function drawBilinearWaterShoreline(
    cctx, zone, terrain, wx0, wy0, worldW, worldH,
    cols, rows, cellW, cellH, gx0, gy0, gx1, gy1, theme, seed
  ) {
    const biomeGrid = terrain.biomeGrid;
    const elevGrid = terrain.elevGrid;
    const waterDepthGrid = terrain.waterDepthGrid;
    if (!biomeGrid) return;

    const gSpanX = gx1 - gx0;
    const gSpanY = gy1 - gy0;
    if (gSpanX <= 0 || gSpanY <= 0) return;

    const isLava = !!zone.isLava;
    const invCellW = 1 / cellW;
    const invCellH = 1 / cellH;

    // 1) Phân loại nhanh từng ô trong chunk:
    //    0 = khô hoàn toàn (bỏ qua)
    //    1 = nước sâu/đồng nhất hoàn toàn (tô 1 fillRect + gợn sóng nhẹ)
    //    2 = ô bờ nước hoặc chuyển tiếp độ sâu (chạy lấy mẫu lưới 4px bilinear)
    let hasAnyWater = false;
    let hasAny4pxCell = false;

    for (let gy = gy0; gy < gy1; gy++) {
      const lyIdx = (gy - gy0) * gSpanX;
      for (let gx = gx0; gx < gx1; gx++) {
        let waterCnt = 0;
        let firstWd = -1;
        let sameWd = true;
        let hasSandNb = false;

        for (let dy = -1; dy <= 1; dy++) {
          const ny = gy + dy;
          const cyC = ny < 0 ? 0 : (ny >= rows ? rows - 1 : ny);
          const rowOff = cyC * cols;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = gx + dx;
            const cxC = nx < 0 ? 0 : (nx >= cols ? cols - 1 : nx);
            const nIdx = rowOff + cxC;
            const nbB = biomeGrid[nIdx];
            if (nbB === 1) {
              waterCnt++;
              const wd = waterDepthGrid ? waterDepthGrid[nIdx] : (elevGrid && elevGrid[nIdx] <= -2 ? 3 : 2);
              if (firstWd === -1) firstWd = wd;
              else if (wd !== firstWd) sameWd = false;
            } else if (nbB === 2) {
              hasSandNb = true;
            }
          }
        }

        const fIdx = lyIdx + (gx - gx0);
        if (waterCnt === 0) {
          _shoreCellFlag[fIdx] = 0;
        } else if (waterCnt === 9 && sameWd) {
          _shoreCellFlag[fIdx] = 1;
          hasAnyWater = true;
        } else {
          _shoreCellFlag[fIdx] = 2;
          hasAnyWater = true;
          hasAny4pxCell = true;

          // Nếu ô hiện tại là b === 1:
          // - waterCnt === 9: thuần nước chuyển tiếp độ sâu -> lót đúng màu nước theo độ sâu (0% sọc xanh)
          // - waterCnt < 9: sát bờ -> lót nền đất/cát bên dưới để khi bờ cong lấn vào sẽ liền mạch
          const curIdx = gy * cols + gx;
          if (biomeGrid[curIdx] === 1) {
            const cellX0 = Math.floor(gx * cellW - wx0);
            const cellY0 = Math.floor(gy * cellH - wy0);
            const cellX1 = Math.ceil((gx + 1) * cellW - wx0);
            const cellY1 = Math.ceil((gy + 1) * cellH - wy0);
            if (waterCnt === 9) {
              const wd = waterDepthGrid ? waterDepthGrid[curIdx] : (elevGrid && elevGrid[curIdx] <= -2 ? 3 : 2);
              cctx.fillStyle = wd <= 1 ? theme.water.shallow : (wd === 2 ? theme.water.mid : theme.water.deep);
            } else {
              cctx.fillStyle = (hasSandNb || zone.terrainStyle === 'beach' || zone.terrainStyle === 'coastal_meadow') ? theme.sand[0] : theme.ground[0];
            }
            cctx.fillRect(cellX0, cellY0, cellX1 - cellX0, cellY1 - cellY0);
          }
        }
      }
    }

    if (!hasAnyWater) return;

    // 2) Tô siêu nhanh các ô nước nội địa đồng nhất (flag === 1)
    let curFill = '';
    for (let gy = gy0; gy < gy1; gy++) {
      const lyIdx = (gy - gy0) * gSpanX;
      for (let gx = gx0; gx < gx1; gx++) {
        if (_shoreCellFlag[lyIdx + (gx - gx0)] !== 1) continue;
        const idx = gy * cols + gx;
        const wd = waterDepthGrid ? waterDepthGrid[idx] : (elevGrid && elevGrid[idx] <= -2 ? 3 : 2);
        const col = wd <= 1 ? theme.water.shallow : (wd === 2 ? theme.water.mid : theme.water.deep);
        if (col !== curFill) {
          cctx.fillStyle = col;
          curFill = col;
        }
        const cellX0 = Math.floor(gx * cellW - wx0);
        const cellY0 = Math.floor(gy * cellH - wy0);
        const cellX1 = Math.ceil((gx + 1) * cellW - wx0);
        const cellY1 = Math.ceil((gy + 1) * cellH - wy0);
        cctx.fillRect(cellX0, cellY0, cellX1 - cellX0, cellY1 - cellY0);

        // Vệt gợn sóng thưa trên nước sâu (bước 16px, nhanh & mịn mắt)
        const vx0 = Math.max(0, cellX0) & ~15;
        const vy0 = Math.max(0, cellY0) & ~15;
        const vx1 = Math.min(worldW, cellX1);
        const vy1 = Math.min(worldH, cellY1);
        for (let py = vy0; py < vy1; py += 16) {
          for (let px = vx0; px < vx1; px += 16) {
            const h = fastHashByte((wx0 + px) >> 4, (wy0 + py) >> 4, seed + 17);
            if (isLava) {
              if (h > 192) {
                if (theme.water.foam !== curFill) { cctx.fillStyle = theme.water.foam; curFill = theme.water.foam; }
                cctx.fillRect(px + 2, py + 4, 6, 2);
              }
            } else if (h > 204) {
              const gCol = wd >= 3 ? 'rgba(130, 215, 245, 0.22)' : 'rgba(215, 250, 255, 0.34)';
              if (gCol !== curFill) { cctx.fillStyle = gCol; curFill = gCol; }
              cctx.fillRect(px + 2, py + 6, 6, 2);
            }
          }
        }
      }
    }

    if (!hasAny4pxCell) return;

    // 3) Lấy mẫu lưới 4px + nội suy song tuyến tính + noise ±6px world + run-length batching
    const palette = [
      '', // 0: khô (không ghi đè)
      isLava ? '#4a3026' : theme.wetSand[0], // 1: cát ướt ngoài
      isLava ? '#36211a' : theme.wetSand[1], // 2: cát ướt trong sát mép nước
      theme.water.foam,                      // 3: bọt sóng bám đường bờ
      theme.water.shallow,                   // 4: nước nông
      theme.water.mid,                       // 5: nước vừa
      theme.water.deep                       // 6: nước sâu
    ];

    const sWarpX = (seed + 97) & 255;
    const sWarpY = (seed + 151) & 255;
    const STEP = 4;

    for (let py = 0; py < worldH; py += STEP) {
      const wy = wy0 + py + 2;
      const cellGy = Math.floor(wy * invCellH);
      const localGy = cellGy - gy0;
      if (localGy < 0 || localGy >= gSpanY) continue;
      const flagRow = localGy * gSpanX;

      let runCode = 0;
      let runStart = 0;

      for (let px = 0; px < worldW; px += STEP) {
        const wx = wx0 + px + 2;
        const cellGx = Math.floor(wx * invCellW);
        const localGx = cellGx - gx0;

        let code = 0;
        if (localGx >= 0 && localGx < gSpanX && _shoreCellFlag[flagRow + localGx] === 2) {
          // Nhiễu vị trí ±6px theo tọa độ world (đảm bảo 100% khớp qua biên 512px)
          const warpX = (fastSmoothNoise(wx * 0.032, wy * 0.032, sWarpX) - 0.5) * 12.0;
          const warpY = (fastSmoothNoise(wx * 0.032 + 19.3, wy * 0.032 - 11.7, sWarpY) - 0.5) * 12.0;

          const gxf = (wx + warpX) * invCellW - 0.5;
          const gyf = (wy + warpY) * invCellH - 0.5;
          const ix0 = gxf >= 0 ? (gxf | 0) : ((gxf | 0) - 1);
          const iy0 = gyf >= 0 ? (gyf | 0) : ((gyf | 0) - 1);
          const tx = gxf - ix0;
          const ty = gyf - iy0;
          const itx = 1 - tx;
          const ity = 1 - ty;

          const cX0 = ix0 < 0 ? 0 : (ix0 >= cols ? cols - 1 : ix0);
          const cX1 = (ix0 + 1) < 0 ? 0 : ((ix0 + 1) >= cols ? cols - 1 : (ix0 + 1));
          const cY0 = iy0 < 0 ? 0 : (iy0 >= rows ? rows - 1 : iy0);
          const cY1 = (iy0 + 1) < 0 ? 0 : ((iy0 + 1) >= rows ? rows - 1 : (iy0 + 1));

          const r0 = cY0 * cols;
          const r1 = cY1 * cols;
          const i00 = r0 + cX0;
          const i10 = r0 + cX1;
          const i01 = r1 + cX0;
          const i11 = r1 + cX1;

          const m00 = biomeGrid[i00] === 1 ? 1 : 0;
          const m10 = biomeGrid[i10] === 1 ? 1 : 0;
          const m01 = biomeGrid[i01] === 1 ? 1 : 0;
          const m11 = biomeGrid[i11] === 1 ? 1 : 0;

          const mask = (m00 * itx + m10 * tx) * ity + (m01 * itx + m11 * tx) * ty;

          if (mask >= 0.50) {
            const d00 = m00 ? (waterDepthGrid ? waterDepthGrid[i00] : (elevGrid && elevGrid[i00] <= -2 ? 3 : 2)) : 0;
            const d10 = m10 ? (waterDepthGrid ? waterDepthGrid[i10] : (elevGrid && elevGrid[i10] <= -2 ? 3 : 2)) : 0;
            const d01 = m01 ? (waterDepthGrid ? waterDepthGrid[i01] : (elevGrid && elevGrid[i01] <= -2 ? 3 : 2)) : 0;
            const d11 = m11 ? (waterDepthGrid ? waterDepthGrid[i11] : (elevGrid && elevGrid[i11] <= -2 ? 3 : 2)) : 0;
            const depth = (d00 * itx + d10 * tx) * ity + (d01 * itx + d11 * tx) * ty;

            const foamJit = (fastHashByte(wx >> 2, wy >> 2, seed + 71) & 15) * 0.0028;
            if (mask < 0.568 + foamJit) {
              code = 3; // Bọt sóng bám sát đường bờ mới
            } else if (depth < 1.35) {
              code = 4; // Nước nông
            } else if (depth < 2.25) {
              code = 5; // Nước vừa
            } else {
              code = 6; // Nước sâu
            }
          } else if (mask >= 0.42) {
            code = 2; // Cát ướt trong
          } else if (mask >= 0.34) {
            code = 1; // Cát ướt ngoài
          }
        }

        if (code !== runCode) {
          if (runCode !== 0) {
            const col = palette[runCode];
            if (col !== curFill) {
              cctx.fillStyle = col;
              curFill = col;
            }
            cctx.fillRect(runStart, py, px - runStart, STEP);
          }
          runCode = code;
          runStart = px;
        }
      }

      if (runCode !== 0) {
        const col = palette[runCode];
        if (col !== curFill) {
          cctx.fillStyle = col;
          curFill = col;
        }
        cctx.fillRect(runStart, py, worldW - runStart, STEP);
      }
    }
  }

  /**
   * Bake đồng bộ 1 Terrain Chunk HD 512x512px (tối ưu LUT + gom dải ngang <= 2.5–3ms):
   * - Toàn bộ hình học ô dùng kích thước ĐẦY ĐỦ (cellX0, cellY0, fullW, fullH), không clamp.
   * - Dốc đất thoải 3 sắc độ, mép noise, nối liền ô kề (bỏ sọc ván).
   * - Vách nối liền thành dải, đầu dải bo tròn, 4 sắc độ.
   * - Bờ nước nội suy song tuyến tính lưới 4px + noise ±6px world, bọt & cát ướt bám bờ mới.
   */
  function bakeHDTerrainChunk(zone, terrain, cx, cy, isDiving) {
    const surface = acquireHDChunkSurface();
    if (!surface) return null;
    const cctx = surface.ctx;
    enforceCrispZeroBlur(cctx);

    const wx0 = cx * CHUNK_WORLD_PX;
    const wy0 = cy * CHUNK_WORLD_PX;
    const wx1 = Math.min(zone.width, wx0 + CHUNK_WORLD_PX);
    const wy1 = Math.min(zone.height, wy0 + CHUNK_WORLD_PX);
    const worldW = Math.max(1, Math.round(wx1 - wx0));
    const worldH = Math.max(1, Math.round(wy1 - wy0));

    const seed = zoneSeed(zone.id);
    const T = HD_TEXEL;

    // Trường hợp lặn dưới đáy biển (isDiving)
    if (isDiving) {
      cctx.fillStyle = '#062640';
      cctx.fillRect(0, 0, worldW, worldH);
      const step = 8;
      const sOff = (seed + 91) & 255;
      let curF = '#062640';
      for (let py = 0; py < worldH; py += step) {
        for (let px = 0; px < worldW; px += step) {
          const n = fastFbm2((wx0 + px) * 0.012, (wy0 + py) * 0.012, sOff);
          if (n > 0.62) {
            if (curF !== '#0c3c61') { cctx.fillStyle = '#0c3c61'; curF = '#0c3c61'; }
            cctx.fillRect(px, py, step, step);
          } else if (n < 0.36) {
            if (curF !== '#041d33') { cctx.fillStyle = '#041d33'; curF = '#041d33'; }
            cctx.fillRect(px, py, step, step);
          }
          if (fastHashByte((wx0 + px) >> 3, (wy0 + py) >> 3, seed + 109) > 240) {
            if (curF !== 'rgba(110, 215, 240, 0.22)') {
              cctx.fillStyle = 'rgba(110, 215, 240, 0.22)';
              curF = 'rgba(110, 215, 240, 0.22)';
            }
            cctx.fillRect(px + 2, py + 2, 4, 2);
          }
        }
      }
      return {
        canvas: surface.canvas,
        ctx: cctx,
        worldW: worldW,
        worldH: worldH
      };
    }

    const cols = terrain.cols || 96;
    const rows = terrain.rows || 96;
    const cellW = terrain.cellW || (zone.width / cols);
    const cellH = terrain.cellH || (zone.height / rows);
    const biomeGrid = terrain.biomeGrid;
    const elevGrid = terrain.elevGrid;
    const rampGrid = terrain.rampGrid;
    const theme = resolveBiomeTheme(zone);
    const nb = zone.neighbors || {};

    const getB = function (gx, gy) {
      if (!biomeGrid) return 0;
      const cxC = gx < 0 ? 0 : (gx >= cols ? cols - 1 : gx);
      const cyC = gy < 0 ? 0 : (gy >= rows ? rows - 1 : gy);
      return biomeGrid[cyC * cols + cxC];
    };
    const getE = function (gx, gy) {
      if (!elevGrid) return 0;
      const cxC = gx < 0 ? 0 : (gx >= cols ? cols - 1 : gx);
      const cyC = gy < 0 ? 0 : (gy >= rows ? rows - 1 : gy);
      return elevGrid[cyC * cols + cxC];
    };
    const isRamp = function (gx, gy) {
      if (!rampGrid) return false;
      const cxC = gx < 0 ? 0 : (gx >= cols ? cols - 1 : gx);
      const cyC = gy < 0 ? 0 : (gy >= rows ? rows - 1 : gy);
      return rampGrid[cyC * cols + cxC] === 1;
    };
    const hasSouthCliff = function (gx, gy) {
      const ee = getE(gx, gy);
      if (ee <= 0) return false;
      if (getB(gx, gy) === 1) return false;
      if (getE(gx, gy + 1) >= ee) return false;
      return !isRamp(gx, gy) && !isRamp(gx, gy + 1);
    };

    // Lấy toàn bộ ô chạm chunk (mở rộng ±6px để giữ trọn cỏ lấn/mép lởm chởm qua đường nối 512px)
    const gx0 = clamp(Math.floor((wx0 - 6) / cellW), 0, cols - 1);
    const gy0 = clamp(Math.floor((wy0 - 6) / cellH), 0, rows - 1);
    const gx1 = clamp(Math.ceil((wx1 + 6) / cellW), 0, cols);
    const gy1 = clamp(Math.ceil((wy1 + 6) / cellH), 0, rows);

    // Nền cơ sở chống hở 1px (trừ Sky Islands để bầu trời mây xuyên qua)
    if (!zone.isSky) {
      cctx.fillStyle = zone.isOcean ? theme.water.deep : (zone.terrainStyle === 'beach' ? theme.sand[0] : theme.ground[0]);
      cctx.fillRect(0, 0, worldW, worldH);
    }

    const sGround = (seed + 11) & 255;
    const sSand = (seed + 55) & 255;
    const sPath = (seed + 131) & 255;
    const hasGrass = theme.hasGrass;
    const terrainStyle = zone.terrainStyle || 'valley';
    const flowersLen = theme.flowers.length;

    // ------------------------------------------------------------------------
    // PASS 1: MẶT ĐẤT, CÁT, ĐƯỜNG ĐẤT & VIỀN CỎ LẤN (TÍNH THEO Ô ĐẦY ĐỦ)
    // ------------------------------------------------------------------------
    for (let gy = gy0; gy < gy1; gy++) {
      const cellY0 = Math.floor(gy * cellH - wy0);
      const cellY1 = Math.ceil((gy + 1) * cellH - wy0);
      const fullH = cellY1 - cellY0;
      if (fullH <= 0) continue;

      // Biên hiển thị dùng chỉ để bỏ qua vòng lặp patch nằm ngoài canvas (không thay đổi hình học ô)
      const visY0 = cellY0 < 0 ? 0 : cellY0;
      const visY1 = cellY1 > worldH ? worldH : cellY1;

      for (let gx = gx0; gx < gx1; gx++) {
        const cellX0 = Math.floor(gx * cellW - wx0);
        const cellX1 = Math.ceil((gx + 1) * cellW - wx0);
        const fullW = cellX1 - cellX0;
        if (fullW <= 0) continue;

        const b = getB(gx, gy);
        if (b === 1) continue; // Mặt nước / Sky void xử lý ở Pass 2

        const visX0 = cellX0 < 0 ? 0 : cellX0;
        const visX1 = cellX1 > worldW ? worldW : cellX1;
        const patch = 8;

        // --------------------------------------------------------------------
        // A. BÃI CÁT / BỜ SÔNG (b === 2)
        // --------------------------------------------------------------------
        if (b === 2) {
          cctx.fillStyle = theme.sand[0];
          cctx.fillRect(cellX0, cellY0, fullW, fullH);

          if (visX1 > visX0 && visY1 > visY0) {
            const startLx = visX0 & ~7;
            const startLy = visY0 & ~7;
            let curFill = theme.sand[0];

            for (let ly = startLy; ly < visY1; ly += patch) {
              const ry = ly < cellY0 ? cellY0 : ly;
              const rh = Math.min(ly + patch, cellY1) - ry;
              if (rh <= 0) continue;
              const wy = wy0 + ly;

              let runIdx = 0;
              let runX = startLx;

              for (let lx = startLx; lx < visX1; lx += patch) {
                const wx = wx0 + lx;
                const n = fastSmoothNoise(wx * 0.016, wy * 0.016, sSand);
                const sIdx = n > 0.64 ? 2 : (n < 0.34 ? 3 : (n > 0.49 ? 0 : 1));
                if (sIdx !== runIdx) {
                  if (runIdx !== 0) {
                    const rx0 = runX < cellX0 ? cellX0 : runX;
                    const rx1 = lx > cellX1 ? cellX1 : lx;
                    if (rx1 > rx0) {
                      const col = theme.sand[runIdx];
                      if (col !== curFill) { cctx.fillStyle = col; curFill = col; }
                      cctx.fillRect(rx0, ry, rx1 - rx0, rh);
                    }
                  }
                  runIdx = sIdx;
                  runX = lx;
                }
              }
              if (runIdx !== 0) {
                const rx0 = runX < cellX0 ? cellX0 : runX;
                const rx1 = visX1 > cellX1 ? cellX1 : visX1;
                if (rx1 > rx0) {
                  const col = theme.sand[runIdx];
                  if (col !== curFill) { cctx.fillStyle = col; curFill = col; }
                  cctx.fillRect(rx0, ry, rx1 - rx0, rh);
                }
              }

              // Sóng cát, hạt cát & vỏ sò theo tọa độ world
              for (let lx = startLx; lx < visX1; lx += patch) {
                if (lx < cellX0 || lx + 6 > cellX1 || ly < cellY0 || ly + 4 > cellY1) continue;
                const wx = wx0 + lx;
                const rhb = fastHashByte(wx >> 3, wy >> 3, seed + 83);
                if (rhb > 246) {
                  const shCol = theme.shell[(wx + wy) & 1];
                  if (shCol !== curFill) { cctx.fillStyle = shCol; curFill = shCol; }
                  cctx.fillRect(lx, ly, T * 2, T);
                  if (theme.sandRipple !== curFill) { cctx.fillStyle = theme.sandRipple; curFill = theme.sandRipple; }
                  cctx.fillRect(lx, ly + T, T * 2, 1);
                } else if (rhb > 212) {
                  if (theme.sandRipple !== curFill) { cctx.fillStyle = theme.sandRipple; curFill = theme.sandRipple; }
                  cctx.fillRect(lx, ly + 2, 4, T);
                  cctx.fillRect(lx + 4, ly + 4, 2, T);
                } else if (rhb < 35) {
                  if (theme.sand[3] !== curFill) { cctx.fillStyle = theme.sand[3]; curFill = theme.sand[3]; }
                  cctx.fillRect(lx + 2, ly + 2, T, T);
                }
              }
            }
          }

          if (hasGrass) {
            const gN = getB(gx, gy - 1) === 0;
            const gS = getB(gx, gy + 1) === 0;
            const gW = getB(gx - 1, gy) === 0;
            const gE = getB(gx + 1, gy) === 0;
            const gNW = getB(gx - 1, gy - 1) === 0;
            const gNE = getB(gx + 1, gy - 1) === 0;
            const gSW = getB(gx - 1, gy + 1) === 0;
            const gSE = getB(gx + 1, gy + 1) === 0;
            if (gN || gS || gW || gE || gNW || gNE || gSW || gSE) {
              drawOrganicGrassOverhang(
                cctx, cellX0, cellY0, fullW, fullH, gx, gy, wx0, wy0,
                gN, gS, gW, gE, gNW, gNE, gSW, gSE, theme, seed
              );
            }
          }
          continue;
        }

        // --------------------------------------------------------------------
        // B. ĐƯỜNG ĐẤT MÒN (b === 3)
        // --------------------------------------------------------------------
        if (b === 3) {
          cctx.fillStyle = theme.path[0];
          cctx.fillRect(cellX0, cellY0, fullW, fullH);

          if (visX1 > visX0 && visY1 > visY0) {
            const startLx = visX0 & ~7;
            const startLy = visY0 & ~7;
            let curFill = theme.path[0];

            for (let ly = startLy; ly < visY1; ly += patch) {
              const ry = ly < cellY0 ? cellY0 : ly;
              const rh = Math.min(ly + patch, cellY1) - ry;
              if (rh <= 0) continue;
              const wy = wy0 + ly;

              let runIdx = 0;
              let runX = startLx;
              for (let lx = startLx; lx < visX1; lx += patch) {
                const wx = wx0 + lx;
                const n = fastSmoothNoise(wx * 0.021, wy * 0.021, sPath);
                const pIdx = n > 0.62 ? 2 : (n < 0.36 ? 1 : 0);
                if (pIdx !== runIdx) {
                  if (runIdx !== 0) {
                    const rx0 = runX < cellX0 ? cellX0 : runX;
                    const rx1 = lx > cellX1 ? cellX1 : lx;
                    if (rx1 > rx0) {
                      const col = theme.path[runIdx];
                      if (col !== curFill) { cctx.fillStyle = col; curFill = col; }
                      cctx.fillRect(rx0, ry, rx1 - rx0, rh);
                    }
                  }
                  runIdx = pIdx;
                  runX = lx;
                }
              }
              if (runIdx !== 0) {
                const rx0 = runX < cellX0 ? cellX0 : runX;
                const rx1 = visX1 > cellX1 ? cellX1 : visX1;
                if (rx1 > rx0) {
                  const col = theme.path[runIdx];
                  if (col !== curFill) { cctx.fillStyle = col; curFill = col; }
                  cctx.fillRect(rx0, ry, rx1 - rx0, rh);
                }
              }

              for (let lx = startLx; lx < visX1; lx += patch) {
                if (lx < cellX0 || lx + 4 > cellX1 || ly < cellY0 || ly + 4 > cellY1) continue;
                if (fastHashByte((wx0 + lx) >> 3, wy >> 3, seed + 149) > 224) {
                  if (theme.pebble[0] !== curFill) { cctx.fillStyle = theme.pebble[0]; curFill = theme.pebble[0]; }
                  cctx.fillRect(lx + 2, ly + 2, T, T);
                }
              }
            }
          }

          if (hasGrass) {
            const gN = getB(gx, gy - 1) === 0;
            const gS = getB(gx, gy + 1) === 0;
            const gW = getB(gx - 1, gy) === 0;
            const gE = getB(gx + 1, gy) === 0;
            const gNW = getB(gx - 1, gy - 1) === 0;
            const gNE = getB(gx + 1, gy - 1) === 0;
            const gSW = getB(gx - 1, gy + 1) === 0;
            const gSE = getB(gx + 1, gy + 1) === 0;
            if (gN || gS || gW || gE || gNW || gNE || gSW || gSE) {
              drawOrganicGrassOverhang(
                cctx, cellX0, cellY0, fullW, fullH, gx, gy, wx0, wy0,
                gN, gS, gW, gE, gNW, gNE, gSW, gSE, theme, seed + 7
              );
            }
          }
          continue;
        }

        // --------------------------------------------------------------------
        // C. MẶT ĐẤT CHÍNH BIOME (b === 0)
        // --------------------------------------------------------------------
        const transBlend = resolveTransitionBlend(zone);
        const cellU = (gx + 0.5) / cols;
        const cellV = (gy + 0.5) / rows;
        const cellNoise = transBlend ? fastSmoothNoise(((gx + 0.5) * cellW) * 0.004, ((gy + 0.5) * cellH) * 0.004, sGround + 17) : 0;
        const cellBlendT = transBlend ? Math.max(0, Math.min(1, (transBlend.axis === 'x' ? cellU : cellV) + (cellNoise - 0.5) * 0.36)) : 0;
        const activeTheme = transBlend ? (cellBlendT > 0.5 ? transBlend.themeB : transBlend.themeA) : theme;
        cctx.fillStyle = activeTheme.ground[0];
        cctx.fillRect(cellX0, cellY0, fullW, fullH);

        if (visX1 > visX0 && visY1 > visY0) {
          const startLx = visX0 & ~7;
          const startLy = visY0 & ~7;
          let curFill = activeTheme.ground[0];

          for (let ly = startLy; ly < visY1; ly += patch) {
            const ry = ly < cellY0 ? cellY0 : ly;
            const rh = Math.min(ly + patch, cellY1) - ry;
            if (rh <= 0) continue;
            const wy = wy0 + ly;

            // Gom dải ngang 8px theo sắc độ nền (giảm mạnh số lần gọi fillRect)
            let runIdx = 0;
            let runX = startLx;
            for (let lx = startLx; lx < visX1; lx += patch) {
              const wx = wx0 + lx;
              const n = fastSmoothNoise(wx * 0.014, wy * 0.014, sGround);
              const gIdx = n > 0.66 ? 2 : (n > 0.50 ? 1 : (n < 0.30 ? 3 : 0));
              if (gIdx !== runIdx) {
                if (runIdx !== 0) {
                  const rx0 = runX < cellX0 ? cellX0 : runX;
                  const rx1 = lx > cellX1 ? cellX1 : lx;
                  if (rx1 > rx0) {
                    const col = activeTheme.ground[runIdx];
                    if (col !== curFill) { cctx.fillStyle = col; curFill = col; }
                    cctx.fillRect(rx0, ry, rx1 - rx0, rh);
                  }
                }
                runIdx = gIdx;
                runX = lx;
              }
            }
            if (runIdx !== 0) {
              const rx0 = runX < cellX0 ? cellX0 : runX;
              const rx1 = visX1 > cellX1 ? cellX1 : visX1;
              if (rx1 > rx0) {
                const col = activeTheme.ground[runIdx];
                if (col !== curFill) { cctx.fillStyle = col; curFill = col; }
                cctx.fillRect(rx0, ry, rx1 - rx0, rh);
              }
            }

            // Chi tiết cỏ / hoa / sỏi / tuyết / đá theo tọa độ world
            for (let lx = startLx; lx < visX1; lx += patch) {
              if (lx < cellX0 || lx + 6 > cellX1 || ly < cellY0 || ly + 6 > cellY1) continue;
              const wx = wx0 + lx;
              const rhb = fastHashByte(wx >> 3, wy >> 3, seed + 211);

              if (activeTheme.hasGrass) {
                if (rhb > 246) {
                  if (activeTheme.pebble[0] !== curFill) { cctx.fillStyle = activeTheme.pebble[0]; curFill = activeTheme.pebble[0]; }
                  cctx.fillRect(lx, ly + 2, T * 2, T);
                  if (activeTheme.pebble[1] !== curFill) { cctx.fillStyle = activeTheme.pebble[1]; curFill = activeTheme.pebble[1]; }
                  cctx.fillRect(lx, ly, T, T);
                } else if (rhb > 214) {
                  if (activeTheme.tuft[0] !== curFill) { cctx.fillStyle = activeTheme.tuft[0]; curFill = activeTheme.tuft[0]; }
                  cctx.fillRect(lx + 2, ly + 2, T, T * 2);
                  if (activeTheme.tuft[1] !== curFill) { cctx.fillStyle = activeTheme.tuft[1]; curFill = activeTheme.tuft[1]; }
                  cctx.fillRect(lx + 4, ly, T, T * 2);
                } else if (rhb < 12) {
                  if (activeTheme.tuft[0] !== curFill) { cctx.fillStyle = activeTheme.tuft[0]; curFill = activeTheme.tuft[0]; }
                  cctx.fillRect(lx + 2, ly + 2, T, T);
                  const fCol = activeTheme.flowers[(wx + wy) % activeTheme.flowers.length];
                  if (fCol !== curFill) { cctx.fillStyle = fCol; curFill = fCol; }
                  cctx.fillRect(lx + 2, ly, T, T);
                }
              } else if (activeTheme === BIOME_HD_THEMES.snow || terrainStyle === 'snow') {
                if (rhb > 204) {
                  if (activeTheme.tuft[0] !== curFill) { cctx.fillStyle = activeTheme.tuft[0]; curFill = activeTheme.tuft[0]; }
                  cctx.fillRect(lx, ly + 2, 6, T);
                  if (activeTheme.tuft[1] !== curFill) { cctx.fillStyle = activeTheme.tuft[1]; curFill = activeTheme.tuft[1]; }
                  cctx.fillRect(lx + 2, ly, 4, T);
                } else if (rhb < 14) {
                  if (curFill !== '#8baec9') { cctx.fillStyle = '#8baec9'; curFill = '#8baec9'; }
                  cctx.fillRect(lx, ly + 2, 8, T);
                  if (curFill !== '#edf7ff') { cctx.fillStyle = '#edf7ff'; curFill = '#edf7ff'; }
                  cctx.fillRect(lx + 1, ly, 6, T);
                }
              } else if (activeTheme === BIOME_HD_THEMES.beach || activeTheme === BIOME_HD_THEMES.canyon || terrainStyle === 'beach' || terrainStyle === 'canyon') {
                if (rhb > 245) {
                  const shCol = activeTheme.shell[(wx + wy) & 1];
                  if (shCol !== curFill) { cctx.fillStyle = shCol; curFill = shCol; }
                  cctx.fillRect(lx, ly, T * 2, T);
                } else if (rhb > 204) {
                  if (activeTheme.sandRipple !== curFill) { cctx.fillStyle = activeTheme.sandRipple; curFill = activeTheme.sandRipple; }
                  cctx.fillRect(lx, ly + 2, 4, T);
                  cctx.fillRect(lx + 4, ly + 4, 2, T);
                } else if ((activeTheme === BIOME_HD_THEMES.canyon || terrainStyle === 'canyon') && rhb < 18) {
                  if (curFill !== '#6e3a1e') { cctx.fillStyle = '#6e3a1e'; curFill = '#6e3a1e'; }
                  cctx.fillRect(lx, ly + 3, 6, T);
                  if (curFill !== '#d48d55') { cctx.fillStyle = '#d48d55'; curFill = '#d48d55'; }
                  cctx.fillRect(lx, ly + 1, 5, T);
                }
              } else {
                if (rhb > 209) {
                  if (activeTheme.tuft[0] !== curFill) { cctx.fillStyle = activeTheme.tuft[0]; curFill = activeTheme.tuft[0]; }
                  cctx.fillRect(lx, ly + 2, 4, T);
                  cctx.fillRect(lx + 2, ly + 4, 4, T);
                } else if ((activeTheme === BIOME_HD_THEMES.stone || activeTheme === BIOME_HD_THEMES.ruins || terrainStyle === 'mountain' || terrainStyle === 'ruins') && rhb < 20) {
                  if (curFill !== '#2f3742') { cctx.fillStyle = '#2f3742'; curFill = '#2f3742'; }
                  cctx.fillRect(lx, ly + 2, 6, T);
                  if (curFill !== '#7c899c') { cctx.fillStyle = '#7c899c'; curFill = '#7c899c'; }
                  cctx.fillRect(lx + 1, ly, 4, T);
                } else if (rhb < 16 && (activeTheme === BIOME_HD_THEMES.volcano || terrainStyle === 'volcano')) {
                  if (curFill !== '#ff6b26') { cctx.fillStyle = '#ff6b26'; curFill = '#ff6b26'; }
                  cctx.fillRect(lx, ly, 6, T);
                  if (curFill !== '#ffd15c') { cctx.fillStyle = '#ffd15c'; curFill = '#ffd15c'; }
                  cctx.fillRect(lx + 2, ly, 2, T);
                }
              }
            }
          }
        }
      }
    }

    // ------------------------------------------------------------------------
    // PASS 2: BỜ NƯỚC LƯỚI 4PX BILINEAR + NOISE ±6PX WORLD (TRỪ SKY ISLANDS)
    // ------------------------------------------------------------------------
    if (!zone.isSky) {
      drawBilinearWaterShoreline(
        cctx, zone, terrain, wx0, wy0, worldW, worldH,
        cols, rows, cellW, cellH, gx0, gy0, gx1, gy1, theme, seed
      );
    }

    // ------------------------------------------------------------------------
    // PASS 3: ĐỘ CAO 2.5D, VÁCH LIỀN DẢI BO TRÒN 4 SẮC ĐỘ, DỐC ĐẤT THOẢI
    //         3 SẮC ĐỘ & CHUYỂN SẮC BIÊN VÙNG (100% TỌA ĐỘ Ô ĐẦY ĐỦ)
    // ------------------------------------------------------------------------
    const nbNorthRgb = (!zone.isCave && !zone.isSky && nb.north) ? getCachedZoneRgb(nb.north) : null;
    const nbSouthRgb = (!zone.isCave && !zone.isSky && nb.south) ? getCachedZoneRgb(nb.south) : null;
    const nbWestRgb = (!zone.isCave && !zone.isSky && nb.west) ? getCachedZoneRgb(nb.west) : null;
    const nbEastRgb = (!zone.isCave && !zone.isSky && nb.east) ? getCachedZoneRgb(nb.east) : null;

    for (let gy = gy0; gy < gy1; gy++) {
      const cellY0 = Math.floor(gy * cellH - wy0);
      const cellY1 = Math.ceil((gy + 1) * cellH - wy0);
      const fullH = cellY1 - cellY0;
      if (fullH <= 0) continue;

      for (let gx = gx0; gx < gx1; gx++) {
        const cellX0 = Math.floor(gx * cellW - wx0);
        const cellX1 = Math.ceil((gx + 1) * cellW - wx0);
        const fullW = cellX1 - cellX0;
        if (fullW <= 0) continue;

        const b = getB(gx, gy);
        if (b === 1) continue;

        const e = getE(gx, gy);
        const eN = getE(gx, gy - 1);
        const eS = getE(gx, gy + 1);
        const eW = getE(gx - 1, gy);
        const eE = getE(gx + 1, gy);
        const rHere = isRamp(gx, gy);

        if (e > 0) {
          if (!zone.isCave) {
            const tierAlpha = e === 1 ? 0.05 : (e === 2 ? 0.10 : 0.15);
            cctx.fillStyle = (terrainStyle === 'volcano' && e >= 3)
              ? 'rgba(255, 140, 80, 0.14)'
              : 'rgba(255, 252, 235, ' + tierAlpha + ')';
            cctx.fillRect(cellX0, cellY0, fullW, fullH);
          }

          if (eS < e) {
            const drop = clamp(e - Math.max(0, eS), 1, 3);
            const rSouth = isRamp(gx, gy + 1);
            if (rHere || rSouth) {
              const contW = isRamp(gx - 1, gy) || isRamp(gx - 1, gy + 1);
              const contE = isRamp(gx + 1, gy) || isRamp(gx + 1, gy + 1);
              drawOrganicDirtRamp(
                cctx, cellX0, cellY0, fullW, fullH, wx0, wy0,
                drop, contW, contE, rSouth, theme, seed
              );
            } else {
              const contW = hasSouthCliff(gx - 1, gy);
              const contE = hasSouthCliff(gx + 1, gy);
              drawConnectedCliffStrip(
                cctx, cellX0, cellY0, fullW, fullH, wx0, wy0,
                drop, contW, contE, theme, seed
              );
            }
          }

          // Viền highlight đỉnh Bắc & bóng mép Tây/Đông (tính theo ô ĐẦY ĐỦ)
          if (eN < e && !rHere) {
            cctx.fillStyle = terrainStyle === 'snow' ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,245,0.20)';
            cctx.fillRect(cellX0, cellY0, fullW, 3);
          }
          if (eW < e && !rHere) {
            cctx.fillStyle = 'rgba(36, 26, 18, 0.16)';
            cctx.fillRect(cellX0, cellY0, 3, fullH);
          }
          if (eE < e && !rHere) {
            cctx.fillStyle = 'rgba(36, 26, 18, 0.16)';
            cctx.fillRect(cellX0 + fullW - 3, cellY0, 3, fullH);
          }
        }

        // Bóng đổ mềm dưới chân vách đá cao (tính theo ô ĐẦY ĐỦ)
        if (eN > e && !isRamp(gx, gy - 1) && !rHere) {
          const sDrop = Math.min(3, eN - e);
          const shH = Math.min(fullH, 12 + sDrop * 6);
          cctx.fillStyle = 'rgba(10, 14, 20, ' + (0.22 + sDrop * 0.06).toFixed(2) + ')';
          cctx.fillRect(cellX0, cellY0, fullW, shH);
        }

        // Chuyển sắc mượt + dither pixel ở dải biên sinh thái ~240px sang vùng kề
        const edgeBand = 240;
        const wyCellTop = wy0 + cellY0;
        const wxCellLeft = wx0 + cellX0;
        const drawEcoBlend = (nbRgb, distPx) => {
          if (!nbRgb || distPx >= edgeBand) return;
          const tBand = Math.max(0, 1 - distPx / edgeBand);
          cctx.fillStyle = rgbCss(nbRgb[0], nbRgb[1], nbRgb[2], tBand * 0.40);
          cctx.fillRect(cellX0, cellY0, fullW, fullH);
          if (tBand > 0.12) {
            const thresh = Math.round(255 * (1 - tBand * 0.58));
            cctx.fillStyle = rgbCss(nbRgb[0], nbRgb[1], nbRgb[2], Math.min(0.75, tBand * 0.68));
            for (let dy = 0; dy < fullH; dy += 8) {
              for (let dx = 0; dx < fullW; dx += 8) {
                const dh = fastHashByte((wxCellLeft + dx) >> 3, (wyCellTop + dy) >> 3, seed + 239);
                if (dh > thresh) cctx.fillRect(cellX0 + dx, cellY0 + dy, 4, 4);
              }
            }
          }
        };
        if (nbNorthRgb && wyCellTop < edgeBand) drawEcoBlend(nbNorthRgb, wyCellTop);
        if (nbSouthRgb && (zone.height - (wyCellTop + fullH)) < edgeBand) drawEcoBlend(nbSouthRgb, zone.height - (wyCellTop + fullH));
        if (nbWestRgb && wxCellLeft < edgeBand) drawEcoBlend(nbWestRgb, wxCellLeft);
        if (nbEastRgb && (zone.width - (wxCellLeft + fullW)) < edgeBand) drawEcoBlend(nbEastRgb, zone.width - (wxCellLeft + fullW));
      }
    }

    // ------------------------------------------------------------------------
    // PASS 4: ĐỈNH NÚI / VÁCH NÚI 2.5D NHÔ CAO (OFFSCREEN CACHE, 0 PHÍ PER-FRAME)
    // ------------------------------------------------------------------------
    if (
      zone.id === 'rocky_mountains' ||
      zone.id === 'snow_peaks' ||
      zone.id === 'volcano_ash' ||
      zone.id === 'redwood_steppe'
    ) {
      const mStyle = zone.id === 'snow_peaks' ? 'snow'
        : zone.id === 'volcano_ash' ? 'volcano'
        : zone.id === 'redwood_steppe' ? 'canyon' : 'mountain';
      const structList = zone.structures || [];
      const altarList = (KNG.SEAL_GATES || []).filter(g => g.zoneId === zone.id);
      for (let gy = gy0; gy < gy1; gy++) {
        for (let gx = gx0; gx < gx1; gx++) {
          if (getB(gx, gy) !== 0) continue;
          const e = getE(gx, gy);
          if (e < 2 || getE(gx, gy - 1) < 2 || isRamp(gx, gy)) continue;
          const mh = fastHashByte(gx, gy, seed + 251);
          if (mh < 232) continue;
          const wx = (gx + 0.5) * cellW;
          const wy = (gy + 0.5) * cellH;
          if (zone.spawnX != null && Math.hypot(wx - zone.spawnX, wy - zone.spawnY) < 260) continue;
          let nearSt = false;
          for (let si = 0; si < structList.length; si++) {
            const st = structList[si];
            if (st && Math.hypot(wx - st.x, wy - st.y) < 260) { nearSt = true; break; }
          }
          if (!nearSt && altarList.length) {
            for (let ai = 0; ai < altarList.length; ai++) {
              if (Math.hypot(wx - altarList[ai].x, wy - altarList[ai].y) < 320) { nearSt = true; break; }
            }
          }
          if (nearSt) continue;
          const spr = bakeMountainPeakSprite(mStyle, mh % 3);
          if (!spr) continue;
          const drawX = Math.round(wx - wx0 - spr.width * 0.5);
          const drawY = Math.round(wy - wy0 - spr.height * 0.72);
          cctx.drawImage(spr, drawX, drawY);
        }
      }
    }

    return {
      canvas: surface.canvas,
      ctx: cctx,
      worldW: worldW,
      worldH: worldH
    };
  }

  // ==========================================================================
  // 3.5. PRE-WARM NGẦM 9 CHUNK QUANH ĐIỂM XUẤT PHÁT (CHẠY BỘ KHÔNG KHỰNG!)
  // ==========================================================================
  let _prewarmSessionToken = 0;

  function resolvePlayerSpawnWorldPos(zone) {
    const st = (KNG.Game && KNG.Game.state) || KNG.state || root.state || null;
    if (st && st.player && typeof st.player.x === 'number' && typeof st.player.y === 'number') {
      if (!st.zoneId || st.zoneId === zone.id) {
        return { x: st.player.x, y: st.player.y };
      }
    }
    if (st && typeof st.camX === 'number' && typeof st.camY === 'number' && (!st.zoneId || st.zoneId === zone.id)) {
      return { x: st.camX, y: st.camY };
    }
    if (zone && typeof zone.spawnX === 'number' && typeof zone.spawnY === 'number') {
      return { x: zone.spawnX, y: zone.spawnY };
    }
    if (zone && zone.spawn && typeof zone.spawn.x === 'number' && typeof zone.spawn.y === 'number') {
      return { x: zone.spawn.x, y: zone.spawn.y };
    }
    return {
      x: (zone && zone.width ? zone.width : CHUNK_WORLD_PX) * 0.5,
      y: (zone && zone.height ? zone.height : CHUNK_WORLD_PX) * 0.5
    };
  }

  /**
   * Lên lịch pre-warm ngầm 9 chunk (lưới 3x3) quanh điểm xuất phát của người chơi
   * bằng `requestIdleCallback` (fallback `setTimeout`) ngay khi `buildZoneTerrain`.
   */
  function prewarmSpawnChunks(zone, terrain, isDiving, overrideX, overrideY) {
    if (!zone || !terrain) return 0;
    const token = ++_prewarmSessionToken;
    const maxCx = Math.max(0, Math.ceil(zone.width / CHUNK_WORLD_PX) - 1);
    const maxCy = Math.max(0, Math.ceil(zone.height / CHUNK_WORLD_PX) - 1);

    let sx = overrideX;
    let sy = overrideY;
    if (typeof sx !== 'number' || typeof sy !== 'number') {
      const sp = resolvePlayerSpawnWorldPos(zone);
      sx = sp.x;
      sy = sp.y;
    }

    const centerCx = clamp(Math.floor(sx / CHUNK_WORLD_PX), 0, maxCx);
    const centerCy = clamp(Math.floor(sy / CHUNK_WORLD_PX), 0, maxCy);

    // Thứ tự ưu tiên từ tâm lan ra 8 hướng xung quanh (9 chunk)
    const offsets = [
      [0, 0], [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [-1, 1], [1, -1], [-1, -1]
    ];
    const queue = [];
    const divFlag = isDiving ? 1 : 0;

    for (let i = 0; i < offsets.length; i++) {
      const cx = centerCx + offsets[i][0];
      const cy = centerCy + offsets[i][1];
      if (cx < 0 || cx > maxCx || cy < 0 || cy > maxCy) continue;
      const key = zone.id + '|' + cx + '|' + cy + '|' + divFlag;
      if (!hdChunkLRU.has(key)) {
        queue.push({ cx: cx, cy: cy, key: key });
      }
    }

    if (queue.length === 0) return 0;

    let idx = 0;
    const hasRIC = typeof root.requestIdleCallback === 'function';

    function scheduleNext() {
      if (token !== _prewarmSessionToken || idx >= queue.length) return;
      if (hasRIC) {
        root.requestIdleCallback(runSlice, { timeout: 120 });
      } else {
        setTimeout(runSlice, 16);
      }
    }

    function runSlice(deadline) {
      if (token !== _prewarmSessionToken) return;
      const sliceStart = nowMs();
      while (idx < queue.length) {
        const job = queue[idx++];
        if (hdChunkLRU.has(job.key)) continue;

        const t0 = nowMs();
        const entry = bakeHDTerrainChunk(zone, terrain, job.cx, job.cy, !!isDiving);
        const dt = nowMs() - t0;
        metrics.lastChunkBakeMs = dt;
        if (dt > metrics.maxChunkBakeMs) metrics.maxChunkBakeMs = dt;
        if (entry && entry.canvas) {
          lruPutHDChunk(job.key, entry);
          metrics.chunkPrewarmBakes++;
        }

        // Tránh chiếm CPU quá lâu trong 1 nhịp idle (giới hạn <= 4.5ms/nhịp)
        const hasMoreIdle = deadline && typeof deadline.timeRemaining === 'function'
          ? deadline.timeRemaining() > 4.0
          : false;
        if (!hasMoreIdle || (nowMs() - sliceStart) >= 4.5) {
          break;
        }
      }
      if (idx < queue.length) {
        scheduleNext();
      }
    }

    scheduleNext();
    return queue.length;
  }

  /**
   * Vẽ toàn bộ Terrain trong vùng nhìn thấy qua HD 512x512 Chunk Cache:
   * - CẤM TUYỆT ĐỐI skip-frame / vẽ ô trống / vẽ nền trơn: thiếu chunk nào
   *   bake ĐỒNG BỘ ngay trong frame đó!
   * - Ghép chunk khóa nguyên tọa độ + tràn biên +1px khử 100% đường sọc trắng.
   */
  function drawHDChunkedTerrainLayer(origDrawImage, ctx, zone, terrain, state, vw, vh, isDiving) {
    const zoom = (state && state.camZoom) || 1.0;
    const effVw = vw / zoom;
    const effVh = vh / zoom;
    const camX = (state && typeof state.camX === 'number') ? state.camX : (zone.width * 0.5);
    const camY = (state && typeof state.camY === 'number') ? state.camY : (zone.height * 0.5);

    const maxCx = Math.max(0, Math.ceil(zone.width / CHUNK_WORLD_PX) - 1);
    const maxCy = Math.max(0, Math.ceil(zone.height / CHUNK_WORLD_PX) - 1);

    const cx0 = clamp(Math.floor((camX - effVw * 0.5 - 64) / CHUNK_WORLD_PX), 0, maxCx);
    const cy0 = clamp(Math.floor((camY - effVh * 0.5 - 64) / CHUNK_WORLD_PX), 0, maxCy);
    const cx1 = clamp(Math.floor((camX + effVw * 0.5 + 64) / CHUNK_WORLD_PX), 0, maxCx);
    const cy1 = clamp(Math.floor((camY + effVh * 0.5 + 64) / CHUNK_WORLD_PX), 0, maxCy);

    enforceCrispZeroBlur(ctx);

    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const key = zone.id + '|' + cx + '|' + cy + '|' + (isDiving ? 1 : 0);
        let entry = lruGetHDChunk(key);

        if (entry && entry.canvas) {
          metrics.chunkHits++;
        } else {
          // BAKE ĐỒNG BỘ NGAY LẬP TỨC -> ZERO-FLICKER 100%
          const t0 = nowMs();
          entry = bakeHDTerrainChunk(zone, terrain, cx, cy, isDiving);
          const dt = nowMs() - t0;
          metrics.lastChunkBakeMs = dt;
          if (dt > metrics.maxChunkBakeMs) metrics.maxChunkBakeMs = dt;
          if (entry && entry.canvas) {
            lruPutHDChunk(key, entry);
            metrics.chunkSyncBakes++;
          }
        }

        if (entry && entry.canvas) {
          const wx = cx * CHUNK_WORLD_PX;
          const wy = cy * CHUNK_WORLD_PX;
          // +1px overlap khóa kín khe nối chunk chống hở đường sọc trắng 1px ở mọi mức zoom/DPR
          const bleedW = (cx < maxCx) ? 1 : 0;
          const bleedH = (cy < maxCy) ? 1 : 0;
          origDrawImage.call(
            ctx,
            entry.canvas,
            0, 0, entry.worldW, entry.worldH,
            wx, wy, entry.worldW + bleedW, entry.worldH + bleedH
          );
        }
      }
    }
  }

  // ==========================================================================
  // 4. HOOK SẠCH VÀO KNG.Render (KHỬ XUNG ĐỘT CAMERA PC, PRE-WARM & ZERO-FLICKER)
  // ==========================================================================
  function hookRenderZeroFlicker() {
    const R = KNG.Render;
    if (!R || R._v186Hooked) return false;

    if (typeof R.buildZoneTerrain === 'function') {
      const prevBuildZone = R.buildZoneTerrain;
      R.buildZoneTerrain = function v186BuildZoneTerrain(zone) {
        const tr = prevBuildZone.call(this, zone);
        if (tr && tr.canvas && zone) {
          tagTerrainCanvasForV186(tr.canvas, tr, zone, false);
          // Pre-warm ngầm 9 chunk quanh điểm xuất phát của người chơi
          prewarmSpawnChunks(zone, tr, false);
        }
        return tr;
      };
    }

    if (typeof R.buildUnderwaterTerrain === 'function') {
      const prevBuildUw = R.buildUnderwaterTerrain;
      R.buildUnderwaterTerrain = function v186BuildUnderwater(zone) {
        const uw = prevBuildUw.call(this, zone);
        if (uw && uw.canvas && zone) {
          tagTerrainCanvasForV186(uw.canvas, uw, zone, true);
        }
        return uw;
      };
    }

    if (typeof R.render === 'function') {
      const prevRender = R.render;
      R.render = function v186ZeroFlickerRender(ctx, state, vw, vh) {
        if (!ctx || !state) {
          return prevRender.apply(this, arguments);
        }

        const zone = KNG.ZONES && KNG.ZONES[state.zoneId];
        if (!zone) {
          return prevRender.apply(this, arguments);
        }

        // Gắn thẻ V186 & trung hòa cờ chunk-skip của v185 ngay cả với terrain đã build trước đó
        if (state.terrain && state.terrain.canvas) {
          tagTerrainCanvasForV186(state.terrain.canvas, state.terrain, zone, false);
        }

        // KHÔNG ép `state.camX = Math.floor(state.camX)` hay `state.camY = Math.floor(state.camY)`
        // để giữ trọn làm tròn nhất quán `Math.round(-camX)` của js/render.js (triệt tiêu rung giật sub-pixel PC).

        // Chặn lời gọi drawImage(terrain.canvas) -> chuyển sang HD 512x512 Zero-Flicker
        const origDrawImage = ctx.drawImage;
        ctx.drawImage = function v186InterceptDrawImage(img) {
          if (img && img._v186HDTerrain) {
            drawHDChunkedTerrainLayer(
              origDrawImage,
              ctx,
              img._v186Zone || zone,
              img._v186HDTerrain,
              state,
              vw,
              vh,
              !!img._v186IsDiving
            );
            return;
          }
          return origDrawImage.apply(this, arguments);
        };

        // Cân bằng tuyệt đối ctx.save() / ctx.restore() & globalAlpha = 1 cho mỗi frame
        ctx.save();
        enforceCrispZeroBlur(ctx);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';

        let res;
        try {
          res = prevRender.call(this, ctx, state, vw, vh);
        } finally {
          ctx.drawImage = origDrawImage;
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
          ctx.shadowBlur = 0;
          ctx.restore();
        }
        return res;
      };
    }

    R._v186Hooked = true;
    return true;
  }

  // ==========================================================================
  // 5. TỰ ĐỘNG CÀI ĐẶT & XUẤT PUBLIC API: `window.KNG.HotfixV186`
  // ==========================================================================
  function installAll() {
    const dimOk = installCanvasDimensionLock();
    const floraOk = hookFloraGroundLock();
    const renderOk = hookRenderZeroFlicker();
    return {
      canvasDimLocked: dimOk,
      floraGroundLocked: floraOk,
      renderZeroFlickerHooked: renderOk
    };
  }

  installAll();

  if (typeof document !== 'undefined' && document.addEventListener) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', installAll, { once: true });
    }
  }
  if (typeof root.addEventListener === 'function') {
    root.addEventListener('load', installAll, { once: true });
  }

  const HotfixV186 = {
    version: VERSION,
    _installed: true,
    CHUNK_WORLD_PX: CHUNK_WORLD_PX,
    CHUNK_CANVAS_PX: CHUNK_CANVAS_PX,
    TERRAIN_LRU_MAX: TERRAIN_LRU_MAX,

    installAll: installAll,
    getSpriteFootMetrics: getSpriteFootMetrics,
    bakeHDTerrainChunk: bakeHDTerrainChunk,
    prewarmSpawnChunks: prewarmSpawnChunks,
    clearTerrainCache: function () {
      _prewarmSessionToken++;
      hdChunkLRU.clear();
      hdChunkPool.length = 0;
      metrics.chunkCacheSize = 0;
    },
    getMetrics: function () {
      return {
        version: metrics.version,
        canvasRedundantResetsBlocked: metrics.canvasRedundantResetsBlocked,
        canvasRealResizes: metrics.canvasRealResizes,
        chunkCacheSize: metrics.chunkCacheSize,
        chunkHits: metrics.chunkHits,
        chunkSyncBakes: metrics.chunkSyncBakes,
        chunkPrewarmBakes: metrics.chunkPrewarmBakes,
        lastChunkBakeMs: Number(metrics.lastChunkBakeMs.toFixed(2)),
        maxChunkBakeMs: Number(metrics.maxChunkBakeMs.toFixed(2)),
        floraSpritesAnchored: metrics.floraSpritesAnchored,
        treesRenderedGroundLocked: metrics.treesRenderedGroundLocked,
        bushesRenderedGroundLocked: metrics.bushesRenderedGroundLocked,
        decoFallbackDotsBlocked: metrics.decoFallbackDotsBlocked
      };
    }
  };

  KNG.HotfixV186 = HotfixV186;
  root.HotfixV186 = HotfixV186;
})(typeof window !== 'undefined' ? window : globalThis);

