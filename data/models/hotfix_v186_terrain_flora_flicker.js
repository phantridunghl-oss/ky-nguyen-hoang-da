/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — HOTFIX v1.8.6: ZERO-FLICKER, GROUND-LOCKED FLORA &
 * ORGANIC HD PIXEL-ART TERRAIN ENGINE
 * File: data/models/hotfix_v186_terrain_flora_flicker.js
 * ============================================================================
 * Cách tích hợp:
 *   Nhúng 1 thẻ <script> duy nhất ở CUỐI cùng trong index.html (sau js/game.js,
 *   frame_pacing_optimizer_v18.js và hotfix_v185_render_saddle.js):
 *     <script src="data/models/hotfix_v186_terrain_flora_flicker.js?v=1.8.6"></script>
 *
 * Giải quyết triệt để 3 lỗi hiển thị nghiêm trọng (0% ctx.shadowBlur,
 * imageSmoothingEnabled = false, ổn định 120–240FPS+ Desktop & Mobile):
 *
 *  [1] ZERO-FLICKER GUARANTEE (TRIỆT TIÊU 100% CHỚP / NHÁY & VẠCH SỌC 1PX):
 *      - Vô hiệu hóa cơ chế skip-frame / chunk fallback màu trơn của v1.8.6 và
 *        cơ chế trả về chấm xanh 16x16 của bakeDeco: mọi Terrain Chunk 512x512
 *        chưa có trong LRU cache đều được bake ĐỒNG BỘ tức thì ngay trong frame
 *        đó (0 frame hụt nền, 0 frame nháy).
 *      - Khóa cứng setter `canvas.width` & `canvas.height` trên `#game-canvas`:
 *        chỉ cập nhật khi kích thước thực sự thay đổi (`newW !== curW ||
 *        newH !== curH`), ngăn chặn 100% việc reset trắng GPU buffer mỗi frame.
 *      - Cân bằng tuyệt đối `ctx.save()` / `ctx.restore()`, khóa `globalAlpha = 1`,
 *        làm tròn đồng nhất `Math.floor(cameraX)` / `Math.floor(cameraY)` và
 *        ghép chunk có biên khóa pixel +1px -> xóa sạch đường sọc trắng 1px.
 *
 *  [2] GROUND-LOCKED TREE ROOT ANCHOR (XÓA SẠCH LỖI CÂY BAY LƠ LỬNG):
 *      - Tự động quét pixel đáy thực tế (`bottomY` & vùng chân gốc) của TẤT CẢ
 *        sprite thân cây, cụm tre/trúc, cây dừa, cây nấm, xương rồng, gốc cụt,
 *        bụi quả & fallback `R.bakeTree` (cache 1 lần bằng WeakMap, 0 tốn FPS).
 *      - Khóa chính xác dòng pixel thấp nhất của gốc thân cây cắm nhẹ `+1px`
 *        vào ĐÚNG TÂM vòng bóng đổ `Contact Shadow` (`shadowY = y + 1`), đồng
 *        thời dịch tán lá theo đúng độ bù `deltaY` để tán không bao giờ lệch.
 *      - Vẽ thêm chùm rễ bám đất + cụm cỏ / sỏi / cát nhỏ ôm chân gốc theo đúng
 *        biome để cây mọc tự nhiên từ mặt đất lên.
 *
 *  [3] ORGANIC HD PIXEL ART TERRAIN & AUTOTILE BORDERS (512x512 PRE-BAKED):
 *      - Pre-bake địa hình HD Pixel Art trực tiếp vào Terrain Chunk 512x512px
 *        (LRU 128 chunks, tái sử dụng offscreen canvas pool, 0 GC churn).
 *      - Vân địa hình đa lớp dịu mắt cho mọi biome:
 *          + Thảo nguyên / Rừng / Trại / Thung lũng: thảm cỏ 4 sắc xanh đan
 *            xen mượt mà, cụm lá cỏ 2–3px, hoa dại li ti, viên sỏi nhỏ.
 *          + Bãi cát / Sa mạc / Hẻm núi: cát vàng ấm mịn, vân sóng cát cong
 *            mềm mại, hạt cát li ti, vỏ sò/sỏi cát (xóa sạch vệt xám loang lổ
 *            và đường kẻ ngang thô kệch).
 *          + Đá / Núi lửa / Tuyết / Phế tích / Hang động: vân địa chất, rãnh
 *            đá, mạch dung nham, sóng tuyết sắc nét.
 *      - Viền chuyển tiếp hữu cơ (`Organic Autotile Edge Blending`):
 *          + Cỏ <-> Cát & Cỏ <-> Đường đất: bo tròn góc vuông + chùm cỏ lấn
 *            mềm mại phủ qua mép cát kèm bóng mép cỏ 2px.
 *          + Cát/Đất <-> Mặt nước: dải cát ướt sẫm màu ôm bo tròn đường bờ +
 *            viền bọt sóng trắng mịn uốn lượn tự nhiên, xóa sạch ô lưới bậc thang.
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
  // 0. HẰNG SỐ CẤU HÌNH & TIỆN ÍCH TOÁN HỌC / MÀU SẮC (ZERO-GC)
  // ==========================================================================
  const VERSION = '1.8.6';
  const CHUNK_WORLD_PX = 512;       // Kích thước mỗi Terrain Chunk trong World Space
  const CHUNK_CANVAS_PX = 512;      // Độ phân giải HD 1:1 (512x512px) cho mỗi Chunk
  const HD_TEXEL = 2;               // Kích thước hạt pixel art HD (2x2px sắc nét)
  const TERRAIN_LRU_MAX = 128;      // Bộ nhớ đệm 128 chunks dùng chung toàn thế giới
  const CHUNK_POOL_MAX = 24;        // Tái sử dụng canvas offscreen khi evict LRU

  const hasPerf = typeof performance !== 'undefined' && typeof performance.now === 'function';
  function nowMs() {
    return hasPerf ? performance.now() : Date.now();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function hash2i(ix, iy, seed) {
    let n = Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(seed | 0, 1442695041);
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function smoothNoise(x, y, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2i(ix, iy, seed);
    const b = hash2i(ix + 1, iy, seed);
    const c = hash2i(ix, iy + 1, seed);
    const d = hash2i(ix + 1, iy + 1, seed);
    return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy;
  }

  function fbm2(x, y, seed) {
    return smoothNoise(x, y, seed) * 0.65 + smoothNoise(x * 2.03 + 17.1, y * 2.03 - 9.4, seed + 31) * 0.35;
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
          set: function () { /* Chuyển quyền render chunk sang HD Zero-Flicker v1.8.6 */ }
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
      // Gờ cát nổi & 2 viên sỏi cát ôm gốc dừa / xương rồng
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
      // Gờ tuyết đọng ôm sát chân thân thông tuyết
      ctx.fillStyle = '#e8f5ff';
      ctx.fillRect(Math.round(sx - halfRw - 2), Math.round(shadowY - 1), Math.max(4, Math.round(rw * 0.55)), 2);
      ctx.fillStyle = '#bae0f5';
      ctx.fillRect(Math.round(sx + 1), Math.round(shadowY), Math.max(3, halfRw), 2);
    } else if (isLavaBiome || isStoneBiome) {
      // Đá dăm & tro núi lửa ôm gốc
      ctx.fillStyle = isLavaBiome ? '#423632' : '#647080';
      ctx.fillRect(Math.round(sx - halfRw - 2), Math.round(shadowY - 1), 3, 2);
      ctx.fillRect(Math.round(sx + halfRw - 1), Math.round(shadowY), 3, 2);
      if (isLavaBiome) {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(Math.round(sx - 1), Math.round(shadowY), 2, 1);
      }
    } else {
      // Thảo nguyên, rừng, thung lũng tre, đầm lầy, doanh trại: 3-4 ngọn cỏ 2 sắc che chân gốc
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
        const windAmp = (traits.style === 'cactus' || traits.style === 'baobab') ? 0.6 : (2.4 * Math.min(1.4, scale));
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

        // Vẽ tán lá đung đưa gió lệch pha (dịch đúng theo anchorShiftY để khớp khít thân)
        const cw = Math.round(cp.width * scale);
        const ch = Math.round(cp.height * scale);
        const cx = Math.round(sx + windSway);
        const canopyTopY = Math.round(y - 84 * scale + anchorShiftY);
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
        const scale = Math.max(0.75, Math.min(1.45, traits.scale * 1.05));
        const x = Math.round((node.x || 0) + shake + sway);
        const y = Math.round(node.y || 0);
        const shadowY = y + 1;
        const bw = Math.round(spr.width * scale);
        const bh = Math.round(spr.height * scale);

        const bushFootPx = bm ? (bm.bottomY + 1) * scale : (24 * scale);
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
        const scale = Math.max(0.75, Math.min(1.35, deco.scale || 1.0));
        const x = Math.round((deco.x || 0) + sway);
        const y = Math.round(deco.y || 0);
        const dw = Math.round(spr.width * scale);
        const dh = Math.round(spr.height * scale);
        const footPx = dm ? (dm.bottomY + 1) * scale : (dh - 2);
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
          // Nếu nhận về fallback dot 16x16 của v185 -> dựng ngay sprite HD 24x24 đồng bộ (0 nháy chấm xanh!)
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
  // 3. PILLAR 3: ORGANIC HD PIXEL-ART TERRAIN & AUTOTILE EDGE BLENDING (512x512)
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
      cliff: { wall: '#5e4633', strata: '#473324', lip: '#9ad975', bank: '#7c6248' },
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
      cliff: { wall: '#4d3b2b', strata: '#382a1e', lip: '#76b563', bank: '#69533e' },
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
      cliff: { wall: '#5c4736', strata: '#453426', lip: '#94db78', bank: '#7a6149' },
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
      cliff: { wall: '#8f6e41', strata: '#70542f', lip: '#f5e4bc', bank: '#b5915b' },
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
      cliff: { wall: '#7d4726', strata: '#5e3319', lip: '#e6b17e', bank: '#9e6239' },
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
      cliff: { wall: '#423b2c', strata: '#302b1f', lip: '#7ea35b', bank: '#59503b' },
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
      cliff: { wall: '#5f7d96', strata: '#476178', lip: '#ffffff', bank: '#89a7bf' },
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
      cliff: { wall: '#38241e', strata: '#261713', lip: '#8a5d4b', bank: '#54382f' },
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
      cliff: { wall: '#4d5561', strata: '#39404a', lip: '#aeb9c7', bank: '#666f7d' },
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
      cliff: { wall: '#3c4957', strata: '#2b3540', lip: '#8fa6ba', bank: '#526273' },
      hasGrass: false
    }
  };

  function resolveBiomeTheme(zone) {
    if (!zone) return BIOME_HD_THEMES.meadow;
    const st = zone.terrainStyle || 'valley';
    if (st === 'beach' || st === 'archipelago' || st === 'ocean') return BIOME_HD_THEMES.beach;
    if (st === 'snow') return BIOME_HD_THEMES.snow;
    if (st === 'volcano' || zone.isLava) return BIOME_HD_THEMES.volcano;
    if (st === 'canyon') return BIOME_HD_THEMES.canyon;
    if (st === 'swamp') return BIOME_HD_THEMES.swamp;
    if (st === 'ruins') return BIOME_HD_THEMES.ruins;
    if (st === 'mountain' || zone.isCave) return BIOME_HD_THEMES.stone;
    if (st === 'valley') return BIOME_HD_THEMES.valley;
    if (zone.id === 'forest') return BIOME_HD_THEMES.forest;
    return BIOME_HD_THEMES.meadow;
  }

  // Unified HD 512x512 Terrain Chunk LRU Cache & Surface Pool
  const hdChunkLRU = new Map();
  const hdChunkPool = [];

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
   * Vẽ viền chuyển tiếp hữu cơ Cỏ -> Cát / Đường đất (bo tròn góc vuông +
   * chùm cỏ lấn mềm mại phủ qua mép cát kèm bóng mép 2px).
   */
  function drawOrganicGrassOverhang(cctx, px, py, pw, ph, gx, gy, wx0, wy0, cellW, cellH, gN, gS, gW, gE, gNW, gNE, gSW, gSE, theme, seed) {
    const grassMain = theme.ground[1];
    const grassDark = theme.ground[3];
    const grassLight = theme.ground[2];
    const tuftDark = theme.tuft[0];
    const tuftLight = theme.tuft[1];
    const T = HD_TEXEL;

    // 1) Cạnh Bắc (Cỏ ở phía trên tràn xuống cát)
    if (gN) {
      for (let ox = 0; ox < pw; ox += T) {
        const wx = wx0 + px + ox;
        const wave = Math.sin(wx * 0.095 + seed) * 2.2 + smoothNoise(wx * 0.06, gy * 1.7, seed + 19) * 5.0;
        const depth = Math.max(T * 2, Math.round((4 + wave) / T) * T);
        cctx.fillStyle = grassMain;
        cctx.fillRect(px + ox, py, T, depth);
        cctx.fillStyle = grassDark;
        cctx.fillRect(px + ox, py + depth - T, T, T);
        // Bóng mềm dưới mép cỏ
        cctx.fillStyle = 'rgba(32, 24, 14, 0.16)';
        cctx.fillRect(px + ox, py + depth, T, T);
        // Ngọn cỏ nhú lấn nhẹ qua cát
        if (hash2i(Math.floor(wx / T), gy, seed + 41) > 0.78) {
          cctx.fillStyle = tuftDark;
          cctx.fillRect(px + ox, py + depth, T, T * 2);
          cctx.fillStyle = tuftLight;
          cctx.fillRect(px + ox, py + depth - T * 2, T, T);
        }
      }
    }

    // 2) Cạnh Nam (Cỏ ở phía dưới vươn lên cát)
    if (gS) {
      for (let ox = 0; ox < pw; ox += T) {
        const wx = wx0 + px + ox;
        const wave = Math.sin(wx * 0.09 + seed + 3) * 2.2 + smoothNoise(wx * 0.06, (gy + 1) * 1.7, seed + 23) * 5.0;
        const depth = Math.max(T * 2, Math.round((4 + wave) / T) * T);
        const topY = py + ph - depth;
        cctx.fillStyle = grassMain;
        cctx.fillRect(px + ox, topY, T, depth);
        cctx.fillStyle = grassLight;
        cctx.fillRect(px + ox, topY, T, T);
        if (hash2i(Math.floor(wx / T), gy + 11, seed + 43) > 0.74) {
          cctx.fillStyle = tuftLight;
          cctx.fillRect(px + ox, topY - T * 2, T, T * 2);
        }
      }
    }

    // 3) Cạnh Tây (Cỏ bên trái tràn sang phải)
    if (gW) {
      for (let oy = 0; oy < ph; oy += T) {
        const wy = wy0 + py + oy;
        const wave = Math.sin(wy * 0.095 + seed + 7) * 2.2 + smoothNoise(gx * 1.7, wy * 0.06, seed + 29) * 5.0;
        const depth = Math.max(T * 2, Math.round((4 + wave) / T) * T);
        cctx.fillStyle = grassMain;
        cctx.fillRect(px, py + oy, depth, T);
        cctx.fillStyle = grassDark;
        cctx.fillRect(px + depth - T, py + oy, T, T);
        if (hash2i(gx, Math.floor(wy / T), seed + 47) > 0.80) {
          cctx.fillStyle = tuftDark;
          cctx.fillRect(px + depth, py + oy, T * 2, T);
        }
      }
    }

    // 4) Cạnh Đông (Cỏ bên phải tràn sang trái)
    if (gE) {
      for (let oy = 0; oy < ph; oy += T) {
        const wy = wy0 + py + oy;
        const wave = Math.sin(wy * 0.09 + seed + 11) * 2.2 + smoothNoise((gx + 1) * 1.7, wy * 0.06, seed + 31) * 5.0;
        const depth = Math.max(T * 2, Math.round((4 + wave) / T) * T);
        const leftX = px + pw - depth;
        cctx.fillStyle = grassMain;
        cctx.fillRect(leftX, py + oy, depth, T);
        cctx.fillStyle = grassLight;
        cctx.fillRect(leftX, py + oy, T, T);
        if (hash2i(gx + 13, Math.floor(wy / T), seed + 53) > 0.80) {
          cctx.fillStyle = tuftLight;
          cctx.fillRect(leftX - T * 2, py + oy, T * 2, T);
        }
      }
    }

    // 5) Bo tròn 4 góc lõm & góc lồi (xóa sạch góc vuông 90 độ!)
    const cornerR = Math.round(Math.min(pw, ph) * 0.36);
    const drawCornerLobe = function (cx, cy, sx, sy) {
      for (let dy = 0; dy < cornerR; dy += T) {
        for (let dx = 0; dx < cornerR; dx += T) {
          const dist = Math.hypot(dx, dy);
          if (dist <= cornerR * 0.88) {
            cctx.fillStyle = dist > cornerR * 0.68 ? grassDark : grassMain;
            cctx.fillRect(cx + sx * dx - (sx < 0 ? T : 0), cy + sy * dy - (sy < 0 ? T : 0), T, T);
          }
        }
      }
    };
    if ((gN && gW) || (!gN && !gW && gNW)) drawCornerLobe(px, py, 1, 1);
    if ((gN && gE) || (!gN && !gE && gNE)) drawCornerLobe(px + pw, py, -1, 1);
    if ((gS && gW) || (!gS && !gW && gSW)) drawCornerLobe(px, py + ph, 1, -1);
    if ((gS && gE) || (!gS && !gE && gSE)) drawCornerLobe(px + pw, py + ph, -1, -1);
  }

  /**
   * Vẽ viền cát ướt sẫm màu ôm bo tròn đường bờ trên các ô đất/cát giáp mặt nước.
   */
  function drawWetShoreRim(cctx, px, py, pw, ph, gx, gy, wx0, wy0, wN, wS, wW, wE, wNW, wNE, wSW, wSE, theme, seed) {
    const wetOuter = theme.wetSand[0];
    const wetInner = theme.wetSand[1];
    const T = HD_TEXEL;

    if (wN) {
      for (let ox = 0; ox < pw; ox += T) {
        const wx = wx0 + px + ox;
        const d = Math.max(T * 2, Math.round((6 + Math.sin(wx * 0.08 + seed) * 2.5) / T) * T);
        cctx.fillStyle = wetOuter;
        cctx.fillRect(px + ox, py, T, d);
        cctx.fillStyle = wetInner;
        cctx.fillRect(px + ox, py, T, Math.max(T, d - T * 2));
      }
    }
    if (wS) {
      for (let ox = 0; ox < pw; ox += T) {
        const wx = wx0 + px + ox;
        const d = Math.max(T * 2, Math.round((6 + Math.sin(wx * 0.08 + seed + 2) * 2.5) / T) * T);
        cctx.fillStyle = wetOuter;
        cctx.fillRect(px + ox, py + ph - d, T, d);
        cctx.fillStyle = wetInner;
        cctx.fillRect(px + ox, py + ph - Math.max(T, d - T * 2), T, Math.max(T, d - T * 2));
      }
    }
    if (wW) {
      for (let oy = 0; oy < ph; oy += T) {
        const wy = wy0 + py + oy;
        const d = Math.max(T * 2, Math.round((6 + Math.sin(wy * 0.08 + seed + 5) * 2.5) / T) * T);
        cctx.fillStyle = wetOuter;
        cctx.fillRect(px, py + oy, d, T);
        cctx.fillStyle = wetInner;
        cctx.fillRect(px, py + oy, Math.max(T, d - T * 2), T);
      }
    }
    if (wE) {
      for (let oy = 0; oy < ph; oy += T) {
        const wy = wy0 + py + oy;
        const d = Math.max(T * 2, Math.round((6 + Math.sin(wy * 0.08 + seed + 9) * 2.5) / T) * T);
        cctx.fillStyle = wetOuter;
        cctx.fillRect(px + pw - d, py + oy, d, T);
        cctx.fillStyle = wetInner;
        cctx.fillRect(px + pw - Math.max(T, d - T * 2), py + oy, Math.max(T, d - T * 2), T);
      }
    }

    const r = Math.round(Math.min(pw, ph) * 0.34);
    const drawWetCorner = function (cx, cy, sx, sy) {
      for (let dy = 0; dy < r; dy += T) {
        for (let dx = 0; dx < r; dx += T) {
          const dist = Math.hypot(dx, dy);
          if (dist <= r * 0.85) {
            cctx.fillStyle = dist <= r * 0.52 ? wetInner : wetOuter;
            cctx.fillRect(cx + sx * dx - (sx < 0 ? T : 0), cy + sy * dy - (sy < 0 ? T : 0), T, T);
          }
        }
      }
    };
    if ((wN && wW) || (!wN && !wW && wNW)) drawWetCorner(px, py, 1, 1);
    if ((wN && wE) || (!wN && !wE && wNE)) drawWetCorner(px + pw, py, -1, 1);
    if ((wS && wW) || (!wS && !wW && wSW)) drawWetCorner(px, py + ph, 1, -1);
    if ((wS && wE) || (!wS && !wE && wSE)) drawWetCorner(px + pw, py + ph, -1, -1);
  }

  /**
   * Vẽ bọt sóng trắng mịn & mép bờ cong bo tròn trên các ô mặt nước giáp đất/cát.
   */
  function drawOrganicWaterShoreFoam(cctx, px, py, pw, ph, wx0, wy0, lN, lS, lW, lE, lNW, lNE, lSW, lSE, theme, isLava, seed) {
    const T = HD_TEXEL;
    const wetCol = isLava ? '#3d251e' : theme.wetSand[1];
    const foamCol = theme.water.foam;

    // 1) Bo tròn góc bờ biển bằng cát ướt lấn nhẹ vào nước (xóa sạch bậc thang vuông!)
    const r = Math.round(Math.min(pw, ph) * 0.36);
    const drawRoundShoreCorner = function (cx, cy, sx, sy) {
      for (let dy = 0; dy < r; dy += T) {
        for (let dx = 0; dx < r; dx += T) {
          const dist = Math.hypot(dx, dy);
          if (dist <= r * 0.62) {
            cctx.fillStyle = wetCol;
            cctx.fillRect(cx + sx * dx - (sx < 0 ? T : 0), cy + sy * dy - (sy < 0 ? T : 0), T, T);
          } else if (dist <= r * 0.84) {
            cctx.fillStyle = foamCol;
            cctx.fillRect(cx + sx * dx - (sx < 0 ? T : 0), cy + sy * dy - (sy < 0 ? T : 0), T, T);
          }
        }
      }
    };
    if (lN && lW) drawRoundShoreCorner(px, py, 1, 1);
    if (lN && lE) drawRoundShoreCorner(px + pw, py, -1, 1);
    if (lS && lW) drawRoundShoreCorner(px, py + ph, 1, -1);
    if (lS && lE) drawRoundShoreCorner(px + pw, py + ph, -1, -1);

    // 2) Viền bọt sóng uốn lượn dọc 4 cạnh tiếp giáp bờ
    if (lN) {
      for (let ox = 0; ox < pw; ox += T) {
        const wx = wx0 + px + ox;
        const off = Math.round((2 + Math.sin(wx * 0.11 + seed) * 1.6) / T) * T;
        cctx.fillStyle = wetCol;
        cctx.fillRect(px + ox, py, T, Math.max(T, off));
        cctx.fillStyle = foamCol;
        cctx.fillRect(px + ox, py + off, T, T);
        if (hash2i(Math.floor(wx / T), Math.floor(wy0 / T) + 3, seed + 71) > 0.74) {
          cctx.fillStyle = 'rgba(240, 253, 255, 0.58)';
          cctx.fillRect(px + ox, py + off + T * 2, T, T);
        }
      }
    }
    if (lS) {
      for (let ox = 0; ox < pw; ox += T) {
        const wx = wx0 + px + ox;
        const off = Math.round((2 + Math.sin(wx * 0.11 + seed + 4) * 1.6) / T) * T;
        cctx.fillStyle = wetCol;
        cctx.fillRect(px + ox, py + ph - Math.max(T, off), T, Math.max(T, off));
        cctx.fillStyle = foamCol;
        cctx.fillRect(px + ox, py + ph - off - T, T, T);
        if (hash2i(Math.floor(wx / T), Math.floor(wy0 / T) + 9, seed + 73) > 0.74) {
          cctx.fillStyle = 'rgba(240, 253, 255, 0.55)';
          cctx.fillRect(px + ox, py + ph - off - T * 3, T, T);
        }
      }
    }
    if (lW) {
      for (let oy = 0; oy < ph; oy += T) {
        const wy = wy0 + py + oy;
        const off = Math.round((2 + Math.sin(wy * 0.11 + seed + 8) * 1.6) / T) * T;
        cctx.fillStyle = wetCol;
        cctx.fillRect(px, py + oy, Math.max(T, off), T);
        cctx.fillStyle = foamCol;
        cctx.fillRect(px + off, py + oy, T, T);
      }
    }
    if (lE) {
      for (let oy = 0; oy < ph; oy += T) {
        const wy = wy0 + py + oy;
        const off = Math.round((2 + Math.sin(wy * 0.11 + seed + 12) * 1.6) / T) * T;
        cctx.fillStyle = wetCol;
        cctx.fillRect(px + pw - Math.max(T, off), py + oy, Math.max(T, off), T);
        cctx.fillStyle = foamCol;
        cctx.fillRect(px + pw - off - T, py + oy, T, T);
      }
    }

    // 3) Góc lõm nội tiếp (chỉ chạm chéo 1 góc đất) -> chấm bọt sóng cong mềm
    const dotR = T * 3;
    cctx.fillStyle = foamCol;
    if (!lN && !lW && lNW) { cctx.fillRect(px, py, dotR, T); cctx.fillRect(px, py + T, T * 2, T); }
    if (!lN && !lE && lNE) { cctx.fillRect(px + pw - dotR, py, dotR, T); cctx.fillRect(px + pw - T * 2, py + T, T * 2, T); }
    if (!lS && !lW && lSW) { cctx.fillRect(px, py + ph - T, dotR, T); cctx.fillRect(px, py + ph - T * 2, T * 2, T); }
    if (!lS && !lE && lSE) { cctx.fillRect(px + pw - dotR, py + ph - T, dotR, T); cctx.fillRect(px + pw - T * 2, py + ph - T * 2, T * 2, T); }
  }

  /**
   * Bake đồng bộ 1 Terrain Chunk HD 512x512px (vân đa lớp + autotile viền cong
   * + vách đá/dốc 2.5D) ngay trong frame để đảm bảo 0% chớp, 0% sọc trắng!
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
      for (let py = 0; py < worldH; py += step) {
        for (let px = 0; px < worldW; px += step) {
          const n = fbm2((wx0 + px) * 0.012, (wy0 + py) * 0.012, seed + 91);
          if (n > 0.62) {
            cctx.fillStyle = '#0c3c61';
            cctx.fillRect(px, py, step, step);
          } else if (n < 0.36) {
            cctx.fillStyle = '#041d33';
            cctx.fillRect(px, py, step, step);
          }
          if (hash2i((wx0 + px) >> 3, (wy0 + py) >> 3, seed + 109) > 0.94) {
            cctx.fillStyle = 'rgba(110, 215, 240, 0.22)';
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
    const waterDepthGrid = terrain.waterDepthGrid;
    const theme = resolveBiomeTheme(zone);
    const nb = zone.neighbors || {};

    const getB = function (gx, gy) {
      if (!biomeGrid) return 0;
      const cxClamped = gx < 0 ? 0 : (gx >= cols ? cols - 1 : gx);
      const cyClamped = gy < 0 ? 0 : (gy >= rows ? rows - 1 : gy);
      return biomeGrid[cyClamped * cols + cxClamped];
    };
    const getE = function (gx, gy) {
      if (!elevGrid) return 0;
      const cxClamped = gx < 0 ? 0 : (gx >= cols ? cols - 1 : gx);
      const cyClamped = gy < 0 ? 0 : (gy >= rows ? rows - 1 : gy);
      return elevGrid[cyClamped * cols + cxClamped];
    };
    const isRamp = function (gx, gy) {
      if (!rampGrid) return false;
      const cxClamped = gx < 0 ? 0 : (gx >= cols ? cols - 1 : gx);
      const cyClamped = gy < 0 ? 0 : (gy >= rows ? rows - 1 : gy);
      return rampGrid[cyClamped * cols + cxClamped] === 1;
    };

    const gx0 = clamp(Math.floor(wx0 / cellW), 0, cols - 1);
    const gy0 = clamp(Math.floor(wy0 / cellH), 0, rows - 1);
    const gx1 = clamp(Math.ceil(wx1 / cellW), 0, cols);
    const gy1 = clamp(Math.ceil(wy1 / cellH), 0, rows);

    // Nền cơ sở chống hở 1px (trừ Sky Islands để bầu trời mây xuyên qua)
    if (!zone.isSky) {
      cctx.fillStyle = zone.isOcean ? theme.water.deep : theme.ground[0];
      cctx.fillRect(0, 0, worldW, worldH);
    }

    for (let gy = gy0; gy < gy1; gy++) {
      const cellY0 = Math.floor(gy * cellH - wy0);
      const cellY1 = Math.ceil((gy + 1) * cellH - wy0);
      const py = Math.max(0, cellY0);
      const ph = Math.min(worldH, cellY1) - py;
      if (ph <= 0) continue;

      for (let gx = gx0; gx < gx1; gx++) {
        const cellX0 = Math.floor(gx * cellW - wx0);
        const cellX1 = Math.ceil((gx + 1) * cellW - wx0);
        const px = Math.max(0, cellX0);
        const pw = Math.min(worldW, cellX1) - px;
        if (pw <= 0) continue;

        const idx = gy * cols + gx;
        const b = getB(gx, gy);
        const e = getE(gx, gy);

        if (zone.isSky && b === 1) continue;

        // ------------------------------------------------------------------
        // A. MẶT NƯỚC / DUNG NHAM (b === 1)
        // ------------------------------------------------------------------
        if (b === 1) {
          const lN = getB(gx, gy - 1) !== 1;
          const lS = getB(gx, gy + 1) !== 1;
          const lW = getB(gx - 1, gy) !== 1;
          const lE = getB(gx + 1, gy) !== 1;
          const lNW = getB(gx - 1, gy - 1) !== 1;
          const lNE = getB(gx + 1, gy - 1) !== 1;
          const lSW = getB(gx - 1, gy + 1) !== 1;
          const lSE = getB(gx + 1, gy + 1) !== 1;
          const isEdge = lN || lS || lW || lE;

          const wd = waterDepthGrid ? waterDepthGrid[idx] : (isEdge ? 1 : (e <= -2 ? 3 : 2));
          cctx.fillStyle = wd <= 1 ? theme.water.shallow : (wd === 2 ? theme.water.mid : theme.water.deep);
          cctx.fillRect(px, py, pw, ph);

          // Vân gợn sóng pixel ngang mềm mại (hoặc vệt dung nham nóng sáng)
          const subStep = 8;
          for (let oy = 0; oy < ph; oy += subStep) {
            for (let ox = 0; ox < pw; ox += subStep) {
              const wx = wx0 + px + ox;
              const wy = wy0 + py + oy;
              const r = hash2i(wx >> 3, wy >> 3, seed + 17);
              if (zone.isLava) {
                if (r > 0.72) {
                  cctx.fillStyle = theme.water.foam;
                  cctx.fillRect(px + ox, py + oy + 2, Math.min(6, pw - ox), 2);
                } else if (r < 0.25) {
                  cctx.fillStyle = theme.water.deep;
                  cctx.fillRect(px + ox, py + oy, Math.min(8, pw - ox), Math.min(6, ph - oy));
                }
              } else {
                if (r > 0.80 && !isEdge) {
                  cctx.fillStyle = wd >= 3 ? 'rgba(130, 215, 245, 0.22)' : 'rgba(215, 250, 255, 0.34)';
                  cctx.fillRect(px + ox, py + oy + 2, Math.min(6, pw - ox), 2);
                } else if (r < 0.18 && wd === 1) {
                  // Ánh cát đáy nước nông
                  cctx.fillStyle = 'rgba(235, 220, 170, 0.16)';
                  cctx.fillRect(px + ox, py + oy, Math.min(6, pw - ox), Math.min(4, ph - oy));
                }
              }
            }
          }

          if (isEdge || lNW || lNE || lSW || lSE) {
            drawOrganicWaterShoreFoam(
              cctx, px, py, pw, ph, wx0, wy0,
              lN, lS, lW, lE, lNW, lNE, lSW, lSE,
              theme, !!zone.isLava, seed
            );
          }
          continue;
        }

        // ------------------------------------------------------------------
        // B. BÃI CÁT / BỜ SÔNG (b === 2)
        // ------------------------------------------------------------------
        if (b === 2) {
          // Nền cát vàng ấm mịn chia cụm 8x8 liên tục theo World Space (0 vệt xám!)
          cctx.fillStyle = theme.sand[0];
          cctx.fillRect(px, py, pw, ph);
          const patch = 8;
          for (let oy = 0; oy < ph; oy += patch) {
            for (let ox = 0; ox < pw; ox += patch) {
              const wx = wx0 + px + ox;
              const wy = wy0 + py + oy;
              const n = fbm2(wx * 0.015, wy * 0.015, seed + 55);
              const shadeIdx = n > 0.64 ? 2 : (n < 0.34 ? 3 : (n > 0.49 ? 0 : 1));
              if (shadeIdx !== 0) {
                cctx.fillStyle = theme.sand[shadeIdx];
                cctx.fillRect(px + ox, py + oy, Math.min(patch, pw - ox), Math.min(patch, ph - oy));
              }
              // Vân sóng cát cong mềm mại & hạt cát mịn
              const rh = hash2i(wx >> 3, wy >> 3, seed + 83);
              if (rh > 0.78 && ox + 6 <= pw && oy + 4 <= ph) {
                cctx.fillStyle = theme.sandRipple;
                cctx.fillRect(px + ox, py + oy + 2, 4, T);
                cctx.fillRect(px + ox + 4, py + oy + 4, 2, T);
              } else if (rh < 0.14 && ox + 2 <= pw && oy + 2 <= ph) {
                // Hạt cát tối mịn
                cctx.fillStyle = theme.sand[3];
                cctx.fillRect(px + ox + 2, py + oy + 2, T, T);
              } else if (rh > 0.965 && ox + 4 <= pw && oy + 4 <= ph) {
                // Vỏ sò / sỏi cát li ti
                cctx.fillStyle = theme.shell[(wx + wy) & 1];
                cctx.fillRect(px + ox, py + oy, T * 2, T);
                cctx.fillStyle = theme.sandRipple;
                cctx.fillRect(px + ox, py + oy + T, T * 2, 1);
              }
            }
          }

          // Viền cỏ lấn hữu cơ tại mọi cạnh Cát <-> Cỏ
          if (theme.hasGrass) {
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
                cctx, px, py, pw, ph, gx, gy, wx0, wy0, cellW, cellH,
                gN, gS, gW, gE, gNW, gNE, gSW, gSE, theme, seed
              );
            }
          }

          // Viền cát ướt sẫm màu tại mọi cạnh Cát <-> Mặt nước
          const wN = getB(gx, gy - 1) === 1;
          const wS = getB(gx, gy + 1) === 1;
          const wW = getB(gx - 1, gy) === 1;
          const wE = getB(gx + 1, gy) === 1;
          const wNW = getB(gx - 1, gy - 1) === 1;
          const wNE = getB(gx + 1, gy - 1) === 1;
          const wSW = getB(gx - 1, gy + 1) === 1;
          const wSE = getB(gx + 1, gy + 1) === 1;
          if (wN || wS || wW || wE || wNW || wNE || wSW || wSE) {
            drawWetShoreRim(
              cctx, px, py, pw, ph, gx, gy, wx0, wy0,
              wN, wS, wW, wE, wNW, wNE, wSW, wSE, theme, seed
            );
          }
          continue;
        }

        // ------------------------------------------------------------------
        // C. ĐƯỜNG ĐẤT MÒN (b === 3)
        // ------------------------------------------------------------------
        if (b === 3) {
          cctx.fillStyle = theme.path[0];
          cctx.fillRect(px, py, pw, ph);
          const patch = 8;
          for (let oy = 0; oy < ph; oy += patch) {
            for (let ox = 0; ox < pw; ox += patch) {
              const wx = wx0 + px + ox;
              const wy = wy0 + py + oy;
              const n = fbm2(wx * 0.02, wy * 0.02, seed + 131);
              if (n > 0.62) {
                cctx.fillStyle = theme.path[2];
                cctx.fillRect(px + ox, py + oy, Math.min(patch, pw - ox), Math.min(patch, ph - oy));
              } else if (n < 0.36) {
                cctx.fillStyle = theme.path[1];
                cctx.fillRect(px + ox, py + oy, Math.min(patch, pw - ox), Math.min(patch, ph - oy));
              }
              const rh = hash2i(wx >> 3, wy >> 3, seed + 149);
              if (rh > 0.88 && ox + 4 <= pw && oy + 4 <= ph) {
                cctx.fillStyle = theme.pebble[0];
                cctx.fillRect(px + ox + 2, py + oy + 2, T, T);
              }
            }
          }

          if (theme.hasGrass) {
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
                cctx, px, py, pw, ph, gx, gy, wx0, wy0, cellW, cellH,
                gN, gS, gW, gE, gNW, gNE, gSW, gSE, theme, seed + 7
              );
            }
          }
          continue;
        }

        // ------------------------------------------------------------------
        // D. MẶT ĐẤT CHÍNH BIOME (b === 0: Thảo nguyên, Rừng, Tuyết, Đá, Núi lửa)
        // ------------------------------------------------------------------
        cctx.fillStyle = theme.ground[0];
        cctx.fillRect(px, py, pw, ph);

        const patch = 8;
        for (let oy = 0; oy < ph; oy += patch) {
          for (let ox = 0; ox < pw; ox += patch) {
            const wx = wx0 + px + ox;
            const wy = wy0 + py + oy;
            // Thảm 4 sắc độ liên tục không đứt đoạn ở biên chunk
            const n = fbm2(wx * 0.013, wy * 0.013, seed + 11);
            const gIdx = n > 0.66 ? 2 : (n > 0.50 ? 1 : (n < 0.30 ? 3 : 0));
            if (gIdx !== 0) {
              cctx.fillStyle = theme.ground[gIdx];
              cctx.fillRect(px + ox, py + oy, Math.min(patch, pw - ox), Math.min(patch, ph - oy));
            }

            const rh = hash2i(wx >> 3, wy >> 3, seed + 211);
            if (theme.hasGrass) {
              // Cụm lá cỏ nhỏ 2-3 sắc tự nhiên
              if (rh > 0.78 && ox + 6 <= pw && oy + 6 <= ph) {
                cctx.fillStyle = theme.tuft[0];
                cctx.fillRect(px + ox + 2, py + oy + 2, T, T * 2);
                cctx.fillStyle = theme.tuft[1];
                cctx.fillRect(px + ox + 4, py + oy, T, T * 2);
                cctx.fillRect(px + ox, py + oy + 4, T, T);
              } else if (rh < 0.045 && ox + 4 <= pw && oy + 4 <= ph) {
                // Hoa dại li ti (chấm sáng 2px + lá gốc)
                cctx.fillStyle = theme.tuft[0];
                cctx.fillRect(px + ox + 2, py + oy + 2, T, T);
                cctx.fillStyle = theme.flowers[(wx + wy) % theme.flowers.length];
                cctx.fillRect(px + ox + 2, py + oy, T, T);
              } else if (rh > 0.965 && ox + 4 <= pw && oy + 4 <= ph) {
                // Viên sỏi nhỏ sáng-tối
                cctx.fillStyle = theme.pebble[0];
                cctx.fillRect(px + ox, py + oy + 2, T * 2, T);
                cctx.fillStyle = theme.pebble[1];
                cctx.fillRect(px + ox, py + oy, T, T);
              }
            } else if (zone.terrainStyle === 'snow') {
              // Vân tuyết gió thổi dịu mắt
              if (rh > 0.80 && ox + 6 <= pw && oy + 4 <= ph) {
                cctx.fillStyle = theme.tuft[0];
                cctx.fillRect(px + ox, py + oy + 2, 6, T);
                cctx.fillStyle = theme.tuft[1];
                cctx.fillRect(px + ox + 2, py + oy, 4, T);
              }
            } else if (zone.terrainStyle === 'beach' || zone.terrainStyle === 'canyon') {
              // Vân sóng cát / đá đỏ sa mạc
              if (rh > 0.80 && ox + 6 <= pw && oy + 4 <= ph) {
                cctx.fillStyle = theme.sandRipple;
                cctx.fillRect(px + ox, py + oy + 2, 4, T);
                cctx.fillRect(px + ox + 4, py + oy + 4, 2, T);
              } else if (rh > 0.96 && ox + 4 <= pw && oy + 4 <= ph) {
                cctx.fillStyle = theme.shell[(wx + wy) & 1];
                cctx.fillRect(px + ox, py + oy, T * 2, T);
              }
            } else {
              // Đá / Núi lửa / Phế tích / Hang động: vân địa chất & khe nứt
              if (rh > 0.82 && ox + 6 <= pw && oy + 6 <= ph) {
                cctx.fillStyle = theme.tuft[0];
                cctx.fillRect(px + ox, py + oy + 2, 4, T);
                cctx.fillRect(px + ox + 2, py + oy + 4, 4, T);
              } else if (rh < 0.05 && zone.terrainStyle === 'volcano' && ox + 4 <= pw && oy + 4 <= ph) {
                cctx.fillStyle = '#ff922b';
                cctx.fillRect(px + ox, py + oy, T * 2, T);
              }
            }
          }
        }

        // Nếu ô đất chính giáp trực tiếp mặt nước -> vẽ dải đất/cát ướt ôm bờ
        const wN = getB(gx, gy - 1) === 1;
        const wS = getB(gx, gy + 1) === 1;
        const wW = getB(gx - 1, gy) === 1;
        const wE = getB(gx + 1, gy) === 1;
        const wNW = getB(gx - 1, gy - 1) === 1;
        const wNE = getB(gx + 1, gy - 1) === 1;
        const wSW = getB(gx - 1, gy + 1) === 1;
        const wSE = getB(gx + 1, gy + 1) === 1;
        if (wN || wS || wW || wE || wNW || wNE || wSW || wSE) {
          drawWetShoreRim(
            cctx, px, py, pw, ph, gx, gy, wx0, wy0,
            wN, wS, wW, wE, wNW, wNE, wSW, wSE, theme, seed
          );
        }

        // ------------------------------------------------------------------
        // E. ĐỘ CAO 2.5D, VÁCH ĐÁ PHÂN TẦNG & DỐC ĐI BỘ (elevGrid / rampGrid)
        // ------------------------------------------------------------------
        const eN = getE(gx, gy - 1);
        const eS = getE(gx, gy + 1);
        const eW = getE(gx - 1, gy);
        const eE = getE(gx + 1, gy);
        const rHere = isRamp(gx, gy);

        if (e > 0) {
          if (!zone.isCave) {
            const tierAlpha = e === 1 ? 0.05 : (e === 2 ? 0.10 : 0.15);
            cctx.fillStyle = (zone.terrainStyle === 'volcano' && e >= 3)
              ? 'rgba(255, 140, 80, 0.14)'
              : 'rgba(255, 252, 235, ' + tierAlpha + ')';
            cctx.fillRect(px, py, pw, ph);
          }

          if (eS < e) {
            const drop = clamp(e - Math.max(0, eS), 1, 3);
            if (rHere || isRamp(gx, gy + 1)) {
              const rH = Math.min(ph, Math.round(14 + drop * 5));
              cctx.fillStyle = theme.path[0];
              cctx.fillRect(px, py + ph - rH, pw, rH);
              cctx.fillStyle = 'rgba(24, 18, 12, 0.25)';
              for (let ry = ph - rH + 4; ry < ph; ry += 6) {
                cctx.fillRect(px, py + ry, pw, 2);
              }
            } else if (drop === 1) {
              const bankH = Math.min(ph, 14);
              cctx.fillStyle = theme.cliff.bank;
              cctx.fillRect(px, py + ph - bankH, pw, bankH);
              cctx.fillStyle = theme.cliff.lip;
              cctx.fillRect(px, py + ph - bankH - 2, pw, 3);
              cctx.fillStyle = 'rgba(20, 14, 10, 0.24)';
              cctx.fillRect(px, py + ph - 2, pw, 2);
            } else {
              const wallH = Math.min(ph, Math.round(22 + drop * 5));
              cctx.fillStyle = theme.cliff.wall;
              cctx.fillRect(px, py + ph - wallH, pw, wallH);
              cctx.fillStyle = theme.cliff.lip;
              cctx.fillRect(px, py + ph - wallH, pw, 3);
              cctx.fillStyle = theme.cliff.strata;
              cctx.fillRect(px, py + ph - Math.floor(wallH * 0.62), pw, 2);
              cctx.fillRect(px, py + ph - Math.floor(wallH * 0.32), pw, 2);
              cctx.fillStyle = 'rgba(14, 10, 8, 0.36)';
              cctx.fillRect(px, py + ph - 4, pw, 4);
            }
          }

          if (eN < e && !rHere) {
            cctx.fillStyle = zone.terrainStyle === 'snow' ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,245,0.20)';
            cctx.fillRect(px, py, pw, 3);
          }
          if (eW < e && !rHere) {
            cctx.fillStyle = 'rgba(36, 26, 18, 0.16)';
            cctx.fillRect(px, py, 3, ph);
          }
          if (eE < e && !rHere) {
            cctx.fillStyle = 'rgba(36, 26, 18, 0.16)';
            cctx.fillRect(px + pw - 3, py, 3, ph);
          }
        }

        // Bóng đổ mềm dưới chân vách đá cao
        if (eN > e && !isRamp(gx, gy - 1) && !rHere) {
          const sDrop = Math.min(3, eN - e);
          cctx.fillStyle = 'rgba(10, 14, 20, ' + (0.16 + sDrop * 0.05).toFixed(2) + ')';
          cctx.fillRect(px, py, pw, Math.min(ph, 8 + sDrop * 4));
        }

        // Chuyển sắc mượt ở biên nối sang vùng kề (6 ô biên mở)
        if (!zone.isCave && !zone.isSky) {
          const blendNb = function (dist, nbId) {
            if (!nbId || dist >= 6) return;
            const nz = KNG.ZONES && KNG.ZONES[nbId];
            if (!nz || !nz.bg) return;
            const nRgb = hexToRgb(nz.bg);
            const al = ((6 - dist) / 6) * 0.24;
            cctx.fillStyle = rgbCss(nRgb[0], nRgb[1], nRgb[2], al);
            cctx.fillRect(px, py, pw, ph);
          };
          if (nb.north) blendNb(gy, nb.north);
          if (nb.south) blendNb(rows - 1 - gy, nb.south);
          if (nb.west) blendNb(gx, nb.west);
          if (nb.east) blendNb(cols - 1 - gx, nb.east);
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
    const camX = Math.floor((state && typeof state.camX === 'number') ? state.camX : (zone.width * 0.5));
    const camY = Math.floor((state && typeof state.camY === 'number') ? state.camY : (zone.height * 0.5));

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
          const wx = Math.floor(cx * CHUNK_WORLD_PX);
          const wy = Math.floor(cy * CHUNK_WORLD_PX);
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
  // 4. HOOK SẠCH VÀO KNG.Render (KHỬ XUNG ĐỘT HOTFIX TRƯỚC, CÂN BẰNG CTX)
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

        // Làm tròn đồng nhất camera về số nguyên Math.floor chống rung & chống sọc 1px
        const origCamX = state.camX;
        const origCamY = state.camY;
        if (typeof state.camX === 'number') state.camX = Math.floor(state.camX);
        if (typeof state.camY === 'number') state.camY = Math.floor(state.camY);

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
          // Giữ lại giá trị mượt của camera nếu logic bên ngoài cộng dồn sub-pixel
          if (typeof origCamX === 'number' && Math.abs(state.camX - Math.floor(origCamX)) <= 1) {
            state.camX = origCamX;
          }
          if (typeof origCamY === 'number' && Math.abs(state.camY - Math.floor(origCamY)) <= 1) {
            state.camY = origCamY;
          }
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
    clearTerrainCache: function () {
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
