/**
 * ============================================================================
 *  KỶ NGUYÊN HOANG DÃ — FRAME PACING & 240FPS+ OPTIMIZER (v1.8.9)
 *  File: data/models/frame_pacing_optimizer_v18.js
 * ============================================================================
 *  Module tối ưu hiệu năng độc lập — tự động hook/patch sạch vào:
 *    - window.KNG.ModelEngine  (L2 Offscreen Cache >= 128 + drawLive Ring-Buffer)
 *    - window.KNG.PixelFxVFX   (Adaptive Frame Budget <= 9ms, ưu tiên đòn đánh chính)
 *    - window.KNG.Render       (Strict Viewport Culling +96px, Zero-GC Y-Sort, Minimap 15Hz)
 *    - DOM HUD Nodes           (Dirty-Check + 18Hz Throttle, 0 chạm DOM 240 lần/giây)
 *    - Canvas2D Guard          (Khóa DPR <= 1.5 Mobile, 0% shadowBlur & ctx.filter)
 *    - Time-Sliced Pre-Warmer  (Idle Frame Baker <= 2.5ms/frame chống khựng chuyển vùng)
 * ============================================================================
 */
(function (global) {
  'use strict';

  const root = global || (typeof window !== 'undefined' ? window : globalThis);
  if (!root.KNG) root.KNG = {};
  const KNG = root.KNG;

  // Chống nạp trùng
  if (KNG.FramePacingOptimizer && KNG.FramePacingOptimizer._installed && KNG.FramePacingOptimizer.version === '1.8.9') {
    return;
  }

  // ==========================================================================
  // 1. CẤU HÌNH HIỆU NĂNG 120-240FPS+
  // ==========================================================================
  const VERSION = '1.8.9';
  const CULL_MARGIN_PX = 240;         // Biên an toàn Viewport Culling (>= 220px cho sải cánh lớn roc/quetzal/brontosaurus)
  const MAX_DT_SEC = 0.05;            // Kẹp cứng dt tối đa 50ms chống nhảy vọt vị trí
  const EMA_DT_ALPHA = 0.16;          // Hệ số làm mượt EMA Delta-Time
  const IDLE_BAKE_BUDGET_MS = 2.5;    // Trần thời gian mỗi lát cắt Idle Frame Baker
  const MINIMAP_INTERVAL_MS = 64;     // ~15.6Hz cho Minimap Canvas
  const HUD_THROTTLE_MS = 55;         // ~18Hz cho DOM HUD text/bar
  const FRAME_BUDGET_WARN_MS = 7.5;   // Ngưỡng bắt đầu tiết chế nhẹ hạt phụ
  const FRAME_BUDGET_HIGH_MS = 9.0;   // Ngưỡng Adaptive Frame Budget giảm hạt trang trí
  const L2_MAX_ENTRIES = 128;         // Trần L2 Offscreen Cache >= 96 (đủ mọi loài/biến thể trong vùng)
  const RING_POSE_SLOTS = 4;          // 4 khe khung hình lượng tử hóa cho drawLive Ring-Buffer
  const MOBILE_MAX_DPR = 1.5;

  // Danh sách hiệu ứng chiến đấu CHÍNH (KHÔNG BAO GIỜ bị cắt bởi Adaptive Budget)
  const CRITICAL_COMBAT_VFX = new Set([
    'claw-swipe', 'double-slash', 'heavy-cleave', 'scythe-reap', 'hammer-smash', 'dagger-flurry',
    'ground-slam', 'stomp', 'earth-spike', 'shockwave', 'tail-whip', 'tail_whip',
    'hit-flash', 'crit-hit', 'fire-ring', 'fire-breath', 'frost-nova', 'frost-breath',
    'emp-blast', 'lightning-strike', 'chain-lightning', 'arcane-beam', 'poison-cloud',
    'acid-splash', 'big-explosion', 'dark-explosion', 'chronos-pulse', 'aether-burst',
    'heal', 'healing-ring', 'respawn-beam', 'level-up', 'tame-success', 'egg-hatch'
  ]);

  // Danh sách VFX phụ trang trí có thể giảm mật độ khi frame > 9ms
  const DECORATIVE_VFX = new Set([
    'poof', 'collect-burst', 'wood-chips', 'metal-sparks'
  ]);

  // Danh sách ID DOM HUD cập nhật tần suất cao trong game.js -> gắn Dirty-Check + Throttle 18Hz
  const HOT_HUD_DOM_IDS = [
    'hud-hp-bar', 'hud-hp-fill', 'hud-hp-text', 'hud-hp',
    'hud-sta-bar', 'hud-sta-fill', 'hud-sta-text', 'hud-sta',
    'hud-exp-bar', 'hud-exp-fill', 'hud-exp-text', 'hud-exp',
    'hud-food-bar', 'hud-food-fill', 'hud-food-text', 'hud-food',
    'hud-water-bar', 'hud-water-fill', 'hud-o2-bar', 'hud-o2-fill',
    'hud-lv', 'hud-fps', 'hud-coords', 'hud-time', 'hud-weight',
    'txt-hp', 'txt-sta', 'txt-exp', 'txt-food', 'txt-oxy', 'txt-owner-hp',
    'hud-hero-name', 'hud-hero-realm', 'hud-zone-name', 'hud-elev',
    'mount-atk2-cd-sec', 'mount-skill-cd-sec', 'mount-skill2-cd-sec',
    'skill-q-cd', 'mount-hp-bar', 'mount-hp-fill', 'mount-sta-bar', 'mount-sta-fill',
    'mount-skill-cd', 'mount-atk2-cd', 'hud-pet-hp', 'hud-pet-sta'
  ];

  // ==========================================================================
  // 2. BỘ ĐO FRAME PACING, EMA DT & TELEMETRY (ZERO ALLOCATION)
  // ==========================================================================
  function nowMs() {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  }

  const stats = {
    version: VERSION,
    fps: 120,
    emaDt: 1 / 120,
    emaFrameMs: 4.0,
    lastRenderMs: 0,
    budgetTier: 0,           // 0: Full HD | 1: Mild (>7.5ms) | 2: Adaptive Trim (>9.0ms)
    culledEntities: 0,
    visibleEntities: 0,
    culledProps: 0,
    visibleProps: 0,
    l2CacheSize: 0,
    l2Hits: 0,
    l2Misses: 0,
    prewarmCompleted: 0,
    prewarmPending: 0,
    minimapSkips: 0,
    domSkips: 0,
    vfxThrottled: 0,
    shadowBlurBlocked: 0
  };

  let _fpsFrames = 0;
  let _fpsLastSample = nowMs();
  let _lastZoneId = null;
  let _inGameRender = false;

  /**
   * Kẹp cứng dt <= 0.05s + làm mượt EMA chống giật cục camera khi 1 frame trễ nhẹ.
   */
  function smoothDeltaTime(rawDt) {
    const clamped = rawDt > MAX_DT_SEC ? MAX_DT_SEC : (rawDt < 0.0005 ? 0.0005 : rawDt);
    stats.emaDt = stats.emaDt * (1 - EMA_DT_ALPHA) + clamped * EMA_DT_ALPHA;
    return stats.emaDt;
  }

  function updateFrameBudget(renderDurationMs) {
    stats.lastRenderMs = renderDurationMs;
    stats.emaFrameMs = stats.emaFrameMs * 0.88 + renderDurationMs * 0.12;
    if (stats.emaFrameMs > FRAME_BUDGET_HIGH_MS) {
      stats.budgetTier = 2;
    } else if (stats.emaFrameMs > FRAME_BUDGET_WARN_MS) {
      stats.budgetTier = 1;
    } else {
      stats.budgetTier = 0;
    }

    _fpsFrames++;
    const now = nowMs();
    if (now - _fpsLastSample >= 500) {
      stats.fps = Math.round((_fpsFrames * 1000) / Math.max(1, now - _fpsLastSample));
      _fpsFrames = 0;
      _fpsLastSample = now;
    }
  }

  // ==========================================================================
  // 3. ZERO-ALLOCATION STRICT VIEWPORT CULLING TRƯỚC KHI Y-SORT
  // ==========================================================================
  const _visEntities = [];
  const _visProps = [];
  const _visDropped = [];
  const _visParticles = [];
  const _visStructures = [];

  function cullArrayByViewport(src, camX, camY, halfW, halfH, outArr, maxCap) {
    outArr.length = 0;
    if (!src || !src.length) return 0;
    let culled = 0;
    const len = src.length;
    const cap = maxCap > 0 ? maxCap : 100000;
    for (let i = 0; i < len; i++) {
      const item = src[i];
      if (!item) continue;
      const ix = item.x;
      const iy = item.y;
      if (ix !== undefined && iy !== undefined) {
        if (Math.abs(ix - camX) > halfW || Math.abs(iy - camY) > halfH) {
          culled++;
          continue;
        }
      }
      if (outArr.length < cap) {
        outArr.push(item);
      } else {
        culled++;
      }
    }
    return culled;
  }

  // ==========================================================================
  // 4. L2 OFFSCREEN CACHE (>= 128 SLOTS) & DRAWLIVE FRAME RING-BUFFER
  // ==========================================================================
  const L2_LIVE_CACHE = new Map();

  function makeOffscreen(w, h) {
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    return null;
  }

  function l2Get(key) {
    const entry = L2_LIVE_CACHE.get(key);
    if (!entry) return null;
    // Đẩy lên cuối Map (chuẩn O(1) LRU)
    L2_LIVE_CACHE.delete(key);
    L2_LIVE_CACHE.set(key, entry);
    return entry;
  }

  function l2Set(key, entry) {
    if (L2_LIVE_CACHE.has(key)) L2_LIVE_CACHE.delete(key);
    L2_LIVE_CACHE.set(key, entry);
    if (L2_LIVE_CACHE.size > L2_MAX_ENTRIES) {
      const oldestKey = L2_LIVE_CACHE.keys().next().value;
      L2_LIVE_CACHE.delete(oldestKey);
    }
    stats.l2CacheSize = L2_LIVE_CACHE.size;
  }

  /**
   * Tự động bake kết quả các model có `drawLive` phức tạp vào Offscreen Frame Ring-Buffer (4 khe/hướng).
   * Khi đông thực thể trên màn hình (>= 6 thú) hoặc frame budget > 7.5ms, vẽ trực tiếp bằng 1 lệnh drawImage!
   */
  /**
   * Trích xuất đúng khe pha animation (0..RING_POSE_SLOTS-1) khớp với dữ liệu organic lúc bake.
   * Trả về -1 nếu không xác định được pha (khi đó bỏ cache và gọi drawLive trực tiếp).
   */
  function resolveLivePoseSlot(tf) {
    if (!tf) return -1;
    if (tf.isKO || tf.isCorpse) return 0;

    const org = tf.organic;
    if (!org) return -1;

    let normPhase = NaN;
    if (tf.isMoving || tf.isFly) {
      const cycle = org.gait && org.gait.cycle;
      if (typeof cycle === 'number' && Number.isFinite(cycle)) {
        normPhase = ((cycle % 1) + 1) % 1;
      }
    } else {
      const spinePhase = org.spineSegments && org.spineSegments[0] && org.spineSegments[0].phase;
      const tailPhase = org.tailSegments && org.tailSegments[0] && org.tailSegments[0].phase;
      const rad = (typeof spinePhase === 'number' && Number.isFinite(spinePhase))
        ? spinePhase
        : ((typeof tailPhase === 'number' && Number.isFinite(tailPhase)) ? tailPhase : NaN);
      if (Number.isFinite(rad)) {
        const turns = rad / (Math.PI * 2);
        normPhase = ((turns % 1) + 1) % 1;
      }
    }

    if (!Number.isFinite(normPhase)) return -1;
    const slot = Math.floor(normPhase * RING_POSE_SLOTS);
    return slot >= RING_POSE_SLOTS ? (RING_POSE_SLOTS - 1) : (slot < 0 ? 0 : slot);
  }

  function drawLiveViaRingBuffer(ctx, model, tf, palette, Shading, OrganicMotion, fAlpha) {
    if (!tf || !(tf.drawW > 0) || !(tf.drawH > 0)) return false;

    const poseSlot = resolveLivePoseSlot(tf);
    if (poseSlot < 0) return false;

    const totalScale = tf.totalScale || 1;
    const pad = Math.max(16, Math.ceil(16 * totalScale));
    // Không kẹp trần 256px để thú lớn/Boss không bao giờ bị cắt cụt đầu/đuôi/chân
    const cw = Math.max(32, Math.ceil(tf.drawW + pad * 2));
    const ch = Math.max(32, Math.ceil(tf.drawH + pad * 2));
    const yOff = (typeof tf.yOff === 'number' && Number.isFinite(tf.yOff))
      ? tf.yOff
      : ((tf.inWater ? 6 : 4) * totalScale);

    const stateFlags =
      (tf.isKO ? 'k' : (tf.isCorpse ? 'c' : 'a')) +
      (tf.isMoving ? 'M' : 'm') +
      (tf.isRoaring ? 'R' : 'r') +
      (tf.isEating ? 'E' : 'e') +
      (tf.isAlert ? 'A' : 'a') +
      (tf.isBaby ? 'B' : 'b') +
      (tf.inWater ? 'W' : 'w');

    const key = (tf.mid || 'm') + '|' + tf.dir + '|' + ((palette && palette.key) || 'p') + '|' + cw + 'x' + ch + '|' + poseSlot + '|' + stateFlags;

    let entry = l2Get(key);
    if (entry) {
      stats.l2Hits++;
      ctx.drawImage(entry.canvas, -entry.anchorOffX, -entry.anchorOffY);
      return true;
    }

    stats.l2Misses++;
    const off = makeOffscreen(cw, ch);
    if (!off) return false;
    const octx = off.getContext('2d');
    if (!octx) return false;

    const anchorOffX = Math.round(cw * 0.5);
    const anchorOffY = Math.round(ch - pad - yOff);
    octx.imageSmoothingEnabled = false;
    octx.save();
    octx.translate(anchorOffX, anchorOffY);
    model.drawLive(octx, tf, palette, Shading, OrganicMotion, 0);
    octx.restore();

    entry = { canvas: off, cw, ch, anchorOffX, anchorOffY, poseSlot };
    l2Set(key, entry);
    ctx.drawImage(off, -anchorOffX, -anchorOffY);
    return true;
  }

  // ==========================================================================
  // 5. TIME-SLICED ASYNC PRE-WARMING (IDLE FRAME BAKER <= 2.5ms/FRAME)
  // ==========================================================================
  const _prewarmQueue = [];
  const _prewarmSeen = new Set();
  let _prewarmScheduled = false;

  function enqueuePrewarm(key, fn) {
    if (_prewarmSeen.has(key)) return;
    _prewarmSeen.add(key);
    _prewarmQueue.push(fn);
    stats.prewarmPending = _prewarmQueue.length;
    scheduleIdleBake();
  }

  function runIdleBakeSlice(deadline) {
    _prewarmScheduled = false;
    const start = nowMs();
    while (_prewarmQueue.length > 0) {
      const spent = nowMs() - start;
      if (spent >= IDLE_BAKE_BUDGET_MS) break;
      if (deadline && typeof deadline.timeRemaining === 'function' && deadline.timeRemaining() < 2.0) break;
      const task = _prewarmQueue.shift();
      try {
        if (typeof task === 'function') task();
      } catch (_) {}
      stats.prewarmCompleted++;
    }
    stats.prewarmPending = _prewarmQueue.length;
    if (_prewarmQueue.length > 0) {
      scheduleIdleBake();
    }
  }

  function scheduleIdleBake() {
    if (_prewarmScheduled || _prewarmQueue.length === 0) return;
    _prewarmScheduled = true;
    if (typeof root.requestIdleCallback === 'function') {
      root.requestIdleCallback(runIdleBakeSlice, { timeout: 120 });
    } else if (typeof setTimeout === 'function') {
      setTimeout(function () { runIdleBakeSlice(null); }, 16);
    } else {
      runIdleBakeSlice(null);
    }
  }

  /**
   * Đẩy toàn bộ sinh vật, cây cối, công trình & VFX cốt lõi của vùng mới vào hàng đợi pre-bake
   * chạy ngầm <= 2.5ms/frame -> chấm dứt 100% khựng hình khi sang vùng mới hoặc gặp quái mới!
   */
  function prewarmZoneAssets(state) {
    if (!state) return;
    const zoneId = state.zoneId || 'default';
    const zone = KNG.ZONES && KNG.ZONES[zoneId];
    const ME = KNG.ModelEngine;
    const pfx = KNG.PixelFxVFX || root.PixelFxVFX;
    const R = KNG.Render;

    // 1) Pre-warm các loài thú đang có mặt & spawn list trong vùng
    if (ME && typeof ME.render === 'function' && KNG.CREATURE_MAP) {
      const dummyC = makeOffscreen(64, 64);
      const dummyCtx = dummyC ? dummyC.getContext('2d') : null;
      const speciesToWarm = new Set();

      if (state.entities) {
        for (let i = 0; i < state.entities.length; i++) {
          const e = state.entities[i];
          if (e && e.spec && e.spec.id) speciesToWarm.add(e.spec.id);
        }
      }
      if (zone && Array.isArray(zone.spawns)) {
        for (let i = 0; i < zone.spawns.length; i++) {
          const sp = zone.spawns[i];
          const sid = typeof sp === 'string' ? sp : (sp && (sp.id || sp.creatureId));
          if (sid) speciesToWarm.add(sid);
        }
      }
      if (state.activePet && state.activePet.creatureId) {
        speciesToWarm.add(state.activePet.creatureId);
      }

      speciesToWarm.forEach(function (sid) {
        const spec = KNG.CREATURE_MAP[sid];
        if (!spec || !ME.hasModel || !ME.hasModel(sid) || !dummyCtx) return;
        enqueuePrewarm('mob:' + sid, function () {
          ME.render(dummyCtx, { x: 32, y: 48, dir: 'right', scale: 1, isBaby: false }, { spec: spec, time: 0, skipShadow: true, quality: 'medium' });
        });
      });
    }

    // 2) Pre-warm các công trình doanh trại nếu đang ở Camp
    const cbMod = KNG.CampBuildingModels || KNG.CampBuildings;
    if (zoneId === 'camp' && cbMod && (typeof cbMod.getBakedSprite === 'function' || typeof cbMod.getBaked === 'function')) {
      const levels = state.campLevels || {};
      const stList = (zone && zone.structures) || [];
      for (let i = 0; i < stList.length; i++) {
        const st = stList[i];
        if (!st || !st.type) continue;
        const lv = levels[st.type] || 1;
        enqueuePrewarm('bldg:' + st.type + ':' + lv, function () {
          if (typeof cbMod.getBakedSprite === 'function') cbMod.getBakedSprite(st.type, lv);
          else if (typeof cbMod.getBaked === 'function') cbMod.getBaked(st.type, lv);
        });
      }
    }

    // 3) Pre-warm cây cối / khoáng sản đặc trưng của vùng
    if (R && typeof R.bakeTree === 'function' && state.props) {
      const kinds = new Set();
      for (let i = 0; i < state.props.length && kinds.size < 10; i++) {
        if (state.props[i] && state.props[i].kind) kinds.add(state.props[i].kind);
      }
      kinds.forEach(function (k) {
        enqueuePrewarm('prop:' + zoneId + ':' + k, function () {
          if (typeof R.bakeTree === 'function') R.bakeTree(k);
        });
      });
    }

    // 4) Pre-warm Top 12 VFX chiến đấu cốt lõi vào Offscreen Atlas
    if (pfx && typeof pfx.getBakedSequence === 'function') {
      const coreVfx = [
        'claw-swipe', 'heavy-cleave', 'ground-slam', 'hit-flash', 'crit-hit',
        'fire-ring', 'frost-nova', 'chain-lightning', 'arcane-beam', 'heal', 'tail-whip', 'stomp'
      ];
      for (let i = 0; i < coreVfx.length; i++) {
        const vid = coreVfx[i];
        enqueuePrewarm('vfx:' + vid, function () {
          if (!pfx.hasEffect || pfx.hasEffect(vid)) {
            pfx.getBakedSequence(vid, 'default');
          }
        });
      }
    }
  }

  // ==========================================================================
  // 6. CANVAS2D ZERO-SHADOWBLUR / ZERO-FILTER GUARD & MOBILE DPR <= 1.5 LOCK
  // ==========================================================================
  let _ctxGuardInstalled = false;

  function installCanvasGpuGuard() {
    if (_ctxGuardInstalled || typeof CanvasRenderingContext2D === 'undefined') return;
    _ctxGuardInstalled = true;
    try {
      const proto = CanvasRenderingContext2D.prototype;
      const sbDesc = Object.getOwnPropertyDescriptor(proto, 'shadowBlur');
      if (sbDesc && sbDesc.set && sbDesc.configurable) {
        Object.defineProperty(proto, 'shadowBlur', {
          configurable: true,
          get: sbDesc.get,
          set: function (val) {
            if (_inGameRender && val > 0) {
              stats.shadowBlurBlocked++;
              return sbDesc.set.call(this, 0);
            }
            return sbDesc.set.call(this, val);
          }
        });
      }
      const fltDesc = Object.getOwnPropertyDescriptor(proto, 'filter');
      if (fltDesc && fltDesc.set && fltDesc.configurable) {
        Object.defineProperty(proto, 'filter', {
          configurable: true,
          get: fltDesc.get,
          set: function (val) {
            if (_inGameRender && val && val !== 'none') {
              return fltDesc.set.call(this, 'none');
            }
            return fltDesc.set.call(this, val);
          }
        });
      }
    } catch (_) {}
  }

  function enforceMobileDprCap() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test((typeof navigator !== 'undefined' && navigator.userAgent) || '') ||
                     (window.innerWidth <= 960 && ('ontouchstart' in window));
    if (!isMobile) return;
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, MOBILE_MAX_DPR);
    const maxW = Math.round(window.innerWidth * dpr);
    const maxH = Math.round(window.innerHeight * dpr);
    if (canvas.width > maxW + 2 || canvas.height > maxH + 2) {
      canvas.width = maxW;
      canvas.height = maxH;
    }
  }

  // ==========================================================================
  // 7. DOM HUD DIRTY-CHECK & THROTTLE (18Hz — 0 CHẠM DOM 240 LẦN/GIÂY)
  // ==========================================================================
  let _domThrottleBound = false;
  const _hudDirtyMap = new Map();

  function installHudDomThrottle() {
    if (_domThrottleBound || typeof document === 'undefined') return;
    _domThrottleBound = true;

    const textDesc = (typeof Node !== 'undefined') ? Object.getOwnPropertyDescriptor(Node.prototype, 'textContent') : null;

    for (let i = 0; i < HOT_HUD_DOM_IDS.length; i++) {
      const id = HOT_HUD_DOM_IDS[i];
      const el = document.getElementById(id);
      if (!el || el._hudDirtyWrapped) continue;
      el._hudDirtyWrapped = true;

      const rec = { lastText: el.textContent, lastTextAt: 0, lastWidth: el.style ? el.style.width : '', lastWidthAt: 0 };
      _hudDirtyMap.set(id, rec);

      if (textDesc && textDesc.set && textDesc.get) {
        try {
          Object.defineProperty(el, 'textContent', {
            configurable: true,
            get: function () { return textDesc.get.call(this); },
            set: function (val) {
              const str = String(val);
              if (str === rec.lastText) {
                stats.domSkips++;
                return;
              }
              const tNow = nowMs();
              if (tNow - rec.lastTextAt < HUD_THROTTLE_MS) {
                stats.domSkips++;
                return;
              }
              rec.lastText = str;
              rec.lastTextAt = tNow;
              textDesc.set.call(this, str);
            }
          });
        } catch (_) {}
      }
    }
  }

  /**
   * Helper API cho các module khác cập nhật DOM an toàn kèm dirty-check.
   */
  function setHudTextDirty(id, text) {
    if (typeof document === 'undefined') return false;
    const str = String(text);
    let rec = _hudDirtyMap.get(id);
    if (!rec) {
      rec = { lastText: null, lastTextAt: 0 };
      _hudDirtyMap.set(id, rec);
    }
    if (rec.lastText === str) {
      stats.domSkips++;
      return false;
    }
    const tNow = nowMs();
    if (tNow - rec.lastTextAt < HUD_THROTTLE_MS) {
      stats.domSkips++;
      return false;
    }
    const el = document.getElementById(id);
    if (!el) return false;
    rec.lastText = str;
    rec.lastTextAt = tNow;
    el.textContent = str;
    return true;
  }

  // ==========================================================================
  // 8. HOOK SẠCH VÀO RENDER, MINIMAP, MODELENGINE & PIXELFXVFX
  // ==========================================================================
  let _lastMinimapAt = 0;
  let _lastMinimapSig = '';

  function hookRenderAndMinimap() {
    const R = KNG.Render;
    if (!R || R._framePacingHooked) return false;

    // 1) Hook Render.render: Strict Viewport Culling (+96px) + Zero-ShadowBlur Guard + Frame Budget Measurement
    if (typeof R.render === 'function') {
      const origRender = R.render;
      R.render = function optimizedRender(ctx, state, vw, vh) {
        const t0 = nowMs();
        if (state && state.zoneId && state.zoneId !== _lastZoneId) {
          _lastZoneId = state.zoneId;
          prewarmZoneAssets(state);
        }

        if (!state || !ctx) {
          return origRender.call(this, ctx, state, vw, vh);
        }

        const rawZoom = state.camZoom;
        const zoom = (typeof rawZoom === 'number' && Number.isFinite(rawZoom) && rawZoom > 0) ? rawZoom : 1.0;
        const camX = state.camX || 0;
        const camY = state.camY || 0;
        const halfW = ((vw || 1280) / zoom) * 0.5 + CULL_MARGIN_PX;
        const halfH = ((vh || 720) / zoom) * 0.5 + CULL_MARGIN_PX;

        // Strict Viewport Culling trước khi render.js đưa vào drawList & Y-Sort (0 GC)
        const origEnts = state.entities;
        const origProps = state.props;
        const origDrops = state.droppedItems;
        const origParts = state.particles;

        if (Array.isArray(origEnts)) {
          stats.culledEntities = cullArrayByViewport(origEnts, camX, camY, halfW, halfH, _visEntities, 0);
          if (state.mounted && state.activePet) {
            const activePet = state.activePet;
            let inVis = false;
            for (let i = 0; i < _visEntities.length; i++) {
              if (_visEntities[i] === activePet || (activePet.uid && _visEntities[i] && _visEntities[i].uid === activePet.uid)) {
                inVis = true;
                break;
              }
            }
            if (!inVis) {
              for (let i = 0; i < origEnts.length; i++) {
                if (origEnts[i] === activePet || (activePet.uid && origEnts[i] && origEnts[i].uid === activePet.uid)) {
                  _visEntities.push(origEnts[i]);
                  if (stats.culledEntities > 0) stats.culledEntities--;
                  break;
                }
              }
            }
          }
          stats.visibleEntities = _visEntities.length;
          state.entities = _visEntities;
        }
        if (Array.isArray(origProps)) {
          stats.culledProps = cullArrayByViewport(origProps, camX, camY, halfW + 40, halfH + 40, _visProps, 0);
          stats.visibleProps = _visProps.length;
          state.props = _visProps;
        }
        if (Array.isArray(origDrops)) {
          cullArrayByViewport(origDrops, camX, camY, halfW, halfH, _visDropped, 0);
          state.droppedItems = _visDropped;
        }
        if (Array.isArray(origParts)) {
          // Adaptive Frame Budget: giảm giới hạn hạt môi trường phụ khi frame > 9ms
          const partCap = stats.budgetTier >= 2 ? 24 : (stats.budgetTier === 1 ? 56 : 120);
          cullArrayByViewport(origParts, camX, camY, halfW, halfH, _visParticles, partCap);
          state.particles = _visParticles;
        }

        _inGameRender = true;
        ctx.imageSmoothingEnabled = false;
        if (ctx.shadowBlur) ctx.shadowBlur = 0;

        let res;
        try {
          res = origRender.call(this, ctx, state, vw, vh);
        } finally {
          _inGameRender = false;
          // Khôi phục nguyên vẹn tham chiếu mảng gốc của state (không làm mất bất kỳ thực thể nào ngoài camera)
          if (origEnts !== undefined) state.entities = origEnts;
          if (origProps !== undefined) state.props = origProps;
          if (origDrops !== undefined) state.droppedItems = origDrops;
          if (origParts !== undefined) state.particles = origParts;
          updateFrameBudget(nowMs() - t0);
        }
        return res;
      };
    }

    // 2) Hook Render.renderMinimap: Throttle 15Hz + Dirty-Check vị trí (chấm dứt vẽ minimap 240 lần/giây)
    if (typeof R.renderMinimap === 'function') {
      const origMini = R.renderMinimap;
      R.renderMinimap = function throttledMinimap(canvas, state) {
        const now = nowMs();
        if (now - _lastMinimapAt < MINIMAP_INTERVAL_MS) {
          stats.minimapSkips++;
          return;
        }
        const p = state && state.player;
        const sig = (state ? state.zoneId : '') + '|' +
                    (p ? Math.round(p.x / 6) : 0) + ',' + (p ? Math.round(p.y / 6) : 0) + '|' +
                    (state && state.entities ? state.entities.length : 0);
        if (sig === _lastMinimapSig && (now - _lastMinimapAt < 250)) {
          stats.minimapSkips++;
          return;
        }
        _lastMinimapAt = now;
        _lastMinimapSig = sig;
        return origMini.call(this, canvas, state);
      };
    }

    R._framePacingHooked = true;
    return true;
  }

  function hookModelEngine() {
    const ME = KNG.ModelEngine;
    if (!ME || ME._framePacingHooked) return false;

    // Bọc các model có drawLive phức tạp qua L2 Offscreen Ring-Buffer khi đông thú hoặc frame > 7.5ms
    if (typeof ME.render === 'function') {
      const origRender = ME.render;
      ME.render = function cachedModelRender(ctx, entity, opts) {
        const spec = (opts && opts.spec) || (entity && entity.spec);
        const model = (spec && ME.getModel) ? ME.getModel(spec.id) : null;

        // Nếu model dùng drawLive phức tạp & cảnh đang đông (>= 6 thú) hoặc budgetTier >= 1
        if (model && typeof model.drawLive === 'function' && !model._l2Wrapped) {
          const origDrawLive = model.drawLive;
          model.drawLive = function pooledDrawLive(c, tf, pal, Sh, OM, fAlpha) {
            const crowded = stats.visibleEntities >= 6 || stats.budgetTier >= 1;
            if (crowded && !tf.isAttacking && fAlpha <= 0.01) {
              const selfModel = this;
              if (drawLiveViaRingBuffer(c, { drawLive: function (oc, t, p, S, O, fa) { return origDrawLive.call(selfModel, oc, t, p, S, O, fa); } }, tf, pal, Sh, OM, fAlpha)) {
                return;
              }
            }
            return origDrawLive.call(this, c, tf, pal, Sh, OM, fAlpha);
          };
          model._l2Wrapped = true;
        }

        return origRender.call(this, ctx, entity, opts);
      };
    }

    if (typeof ME.clearCache === 'function') {
      const origClear = ME.clearCache;
      ME.clearCache = function () {
        L2_LIVE_CACHE.clear();
        stats.l2CacheSize = 0;
        return origClear.call(this);
      };
    }

    ME._framePacingHooked = true;
    return true;
  }

  function hookPixelFxVFX() {
    const pfx = KNG.PixelFxVFX || root.PixelFxVFX;
    if (!pfx || pfx._framePacingHooked) return false;

    if (typeof pfx.spawn === 'function') {
      const origSpawn = pfx.spawn;
      let decoCounter = 0;
      pfx.spawn = function adaptiveSpawn(effectId, x, y, opts) {
        // Luôn giữ 100% hiệu ứng đòn đánh chính & Boss sắc nét
        if (stats.budgetTier > 0 && !CRITICAL_COMBAT_VFX.has(effectId)) {
          decoCounter++;
          if (DECORATIVE_VFX.has(effectId)) {
            if (stats.budgetTier >= 2 && (decoCounter % 3 !== 0)) {
              stats.vfxThrottled++;
              return null;
            }
            if (stats.budgetTier === 1 && (decoCounter % 2 === 0)) {
              stats.vfxThrottled++;
              return null;
            }
          }
        }
        return origSpawn.call(this, effectId, x, y, opts);
      };
    }

    pfx._framePacingHooked = true;
    return true;
  }

  function installAll() {
    installCanvasGpuGuard();
    enforceMobileDprCap();
    installHudDomThrottle();
    const rOk = hookRenderAndMinimap();
    const mOk = hookModelEngine();
    const vOk = hookPixelFxVFX();
    return { renderHooked: rOk, modelHooked: mOk, vfxHooked: vOk };
  }

  installAll();
  if (typeof document !== 'undefined' && document.addEventListener) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', installAll, { once: true });
    }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('load', installAll, { once: true });
      window.addEventListener('resize', enforceMobileDprCap, { passive: true });
    }
  }

  // ==========================================================================
  // 9. XUẤT PUBLIC API: `window.KNG.FramePacingOptimizer`
  // ==========================================================================
  const FramePacingOptimizer = {
    version: VERSION,
    _installed: true,
    CULL_MARGIN_PX: CULL_MARGIN_PX,
    IDLE_BAKE_BUDGET_MS: IDLE_BAKE_BUDGET_MS,
    L2_MAX_ENTRIES: L2_MAX_ENTRIES,
    MINIMAP_INTERVAL_MS: MINIMAP_INTERVAL_MS,
    HUD_THROTTLE_MS: HUD_THROTTLE_MS,

    smoothDeltaTime: smoothDeltaTime,
    cullArrayByViewport: cullArrayByViewport,
    prewarmZoneAssets: prewarmZoneAssets,
    enqueuePrewarm: enqueuePrewarm,
    setHudTextDirty: setHudTextDirty,
    enforceMobileDprCap: enforceMobileDprCap,
    installAll: installAll,
    clearL2Cache: function () {
      L2_LIVE_CACHE.clear();
      _prewarmSeen.clear();
      stats.l2CacheSize = 0;
    },
    getStats: function () {
      return {
        version: stats.version,
        fps: stats.fps,
        emaDt: Number(stats.emaDt.toFixed(5)),
        emaFrameMs: Number(stats.emaFrameMs.toFixed(2)),
        lastRenderMs: Number(stats.lastRenderMs.toFixed(2)),
        budgetTier: stats.budgetTier,
        visibleEntities: stats.visibleEntities,
        culledEntities: stats.culledEntities,
        visibleProps: stats.visibleProps,
        culledProps: stats.culledProps,
        l2CacheSize: stats.l2CacheSize,
        l2Hits: stats.l2Hits,
        l2Misses: stats.l2Misses,
        prewarmCompleted: stats.prewarmCompleted,
        prewarmPending: stats.prewarmPending,
        minimapSkips: stats.minimapSkips,
        domSkips: stats.domSkips,
        vfxThrottled: stats.vfxThrottled,
        shadowBlurBlocked: stats.shadowBlurBlocked
      };
    }
  };

  KNG.FramePacingOptimizer = FramePacingOptimizer;
  root.FramePacingOptimizer = FramePacingOptimizer;
})(typeof window !== 'undefined' ? window : globalThis);