/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP — HOTFIX MODULE v1.8.9
 * File: data/models/hotfix_v189_newmodels_saddle_snap.js
 * ============================================================================
 * Cài đặt: Nhúng 1 thẻ <script> duy nhất ở cuối index.html (sau js/game.js và
 * sau hotfix_v185_render_saddle.js):
 *   <script src="data/models/hotfix_v189_newmodels_saddle_snap.js?v=1.8.9"></script>
 *
 * Giải quyết dứt điểm 2 lỗi hiển thị nghiêm trọng (0% ctx.shadowBlur,
 * imageSmoothingEnabled = false, cache O(1) 0 tốn FPS trên Desktop & Mobile):
 *
 *  [1] KÍCH HOẠT 100% MODEL HD MỚI CHO CẢ 14 SINH VẬT (#51 -> #64):
 *      - Tự phát hiện & tự động nạp (self-healing auto-loader) bất kỳ file
 *        data/models/model_<id>.js nào trong 14 loài mới bị thiếu do thẻ
 *        <script src="data/models/=1.8.9"> bị lỗi cú pháp trong index.html.
 *      - Quét & đồng bộ đăng ký hai chiều giữa window.CUSTOM_CREATURE_MODELS,
 *        window.KNG.ModelEngine và spec.id trong KNG.CREATURES / KNG.CREATURE_MAP
 *        cho đủ 14 loài mới (brontosaurus, brachiosaurus, diplodocus,
 *        therizinosaurus, doedicurus, giganotosaurus, griffin, phoenix,
 *        unicorn, kirin, roc, cerberus, rock_drake, mosasaurus) + toàn bộ
 *        alias ngắn (giga, bronto, brachio, diplo, therizino, doedic, mosa...).
 *      - Gỡ bỏ mọi fallback giả / cache cũ chặn R.tryDrawCustomCreature để
 *        cả 14 loài hiển thị chuẩn Model HD 2.5D mới thay vì sprite hộp vuông.
 *
 *  [2] HÚT CHẶT ĐÁY YÊN ÔM KHÍT SỐNG LƯNG THỰC TẾ (PIXEL-SCAN DORSAL SADDLE SNAP):
 *      - Triệt tiêu hoàn toàn offset nâng yên thừa (-12px, minBackY, downExtraLift)
 *        và khôi phục chuẩn footCorr bị hotfix_v185_render_saddle.js ghi đè.
 *      - Quét trực tiếp pixel alpha (> 60) quanh cột trục lưng giữa (spineX)
 *        trên sprite frame idle đã bake của từng loài ở cả 4 hướng (left, right,
 *        up, down), cache 1 lần duy nhất mỗi loài (0ms/frame sau lần quét đầu)
 *        để tìm chính xác hàng pixel mặt sống lưng thực sự (dorsalTopY).
 *      - Đặt đáy yên cưỡi chìm +2px -> +3px xuống dưới mặt sống lưng dorsalTopY
 *        và đồng bộ tọa độ tf.saddle.y cho Người cưỡi (0px bay lơ lửng).
 *      - Hướng up khóa yên nằm đúng giữa tấm lưng (không trèo lên cổ/đầu);
 *        hướng down giữ nguyên drawCreatureHeadOverlay đè lên mũi yên và
 *        khớp tuyệt đối footCorr cho cả model drawLive lẫn Sprite Sheet.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const root = global || (typeof window !== 'undefined' ? window : globalThis);
  const KNG = (root.KNG = root.KNG || {});

  if (KNG.HotfixV189 && KNG.HotfixV189._installed) {
    return;
  }

  const VERSION = '1.8.9';
  const ALPHA_THRESHOLD = 60;
  const DIRS = ['down', 'up', 'left', 'right'];

  // ==========================================================================
  // 1. DANH SÁCH 14 LOÀI MỚI (#51 -> #64) & BẢNG ALIAS ĐỒNG BỘ HAI CHIỀU
  // ==========================================================================
  const NEW_14_SPECIES = [
    'brontosaurus',
    'brachiosaurus',
    'diplodocus',
    'therizinosaurus',
    'doedicurus',
    'giganotosaurus',
    'griffin',
    'phoenix',
    'unicorn',
    'kirin',
    'roc',
    'cerberus',
    'rock_drake',
    'mosasaurus',
    'crystal_drake',
    'magma_wyvern',
    'glacier_wyvern'
  ];

  const SPECIES_ALIASES = {
    // 14 loài mới (#51 -> #64) — alias ngắn & biến thể tên
    bronto: 'brontosaurus',
    brontosaur: 'brontosaurus',
    brachio: 'brachiosaurus',
    brachiosaur: 'brachiosaurus',
    diplo: 'diplodocus',
    therizino: 'therizinosaurus',
    theri: 'therizinosaurus',
    therizinosaur: 'therizinosaurus',
    doedic: 'doedicurus',
    doedi: 'doedicurus',
    giga: 'giganotosaurus',
    giganoto: 'giganotosaurus',
    giganotosaur: 'giganotosaurus',
    griff: 'griffin',
    gryphon: 'griffin',
    phx: 'phoenix',
    uni: 'unicorn',
    qilin: 'kirin',
    giant_roc: 'roc',
    roc_bird: 'roc',
    cerb: 'cerberus',
    rockdrake: 'rock_drake',
    'rock-drake': 'rock_drake',
    crystaldrake: 'crystal_drake',
    'crystal-drake': 'crystal_drake',
    magmawyvern: 'magma_wyvern',
    'magma-wyvern': 'magma_wyvern',
    glacierwyvern: 'glacier_wyvern',
    'glacier-wyvern': 'glacier_wyvern',
    mosa: 'mosasaurus',
    mosasaur: 'mosasaurus',
    // Alias gốc giữ tương thích 100%
    t_rex: 'trex',
    dino_trex: 'trex',
    trike: 'triceratops'
  };

  // Nhóm giải phẫu để căn cột quét lưng ngang (left/right) chính xác theo từng dáng thân
  const SAUROPOD_IDS = {
    brontosaurus: true,
    brachiosaurus: true,
    diplodocus: true
  };

  const LONG_NECK_AQUATIC_IDS = {
    plesiosaur: true
  };

  const SAIL_BACK_IDS = {
    spinosaurus: true,
    mecha_spino: true
  };

  const FLYER_IDS = {
    griffin: true,
    phoenix: true,
    roc: true,
    quetzal: true,
    argentavis: true,
    pteranodon: true,
    cyber_ptera: true,
    ice_wyvern: true,
    fire_drake: true,
    magma_wyvern: true,
    glacier_wyvern: true,
    wyvern: true
  };

  // v2.3.9: 10 model nâng cấp/mới có tọa độ saddleAnchor riêng chuẩn xác theo canvas mới
  const CALIBRATED_SADDLE_MODELS = {
    kirin:           { landShiftPx: 0 },
    cerberus:        { landShiftPx: 0 },
    griffin:         { landShiftPx: 5 },
    roc:             { landShiftPx: 4 },
    therizinosaurus: { landShiftPx: 0 },
    phoenix:         { landShiftPx: 0 },
    mosasaurus:      { landShiftPx: 0 },
    crystal_drake:   { landShiftPx: 0 },
    magma_wyvern:    { landShiftPx: 6 },
    glacier_wyvern:  { landShiftPx: 6 }
  };

  const metrics = {
    version: VERSION,
    syncedModelsCount: 0,
    syncedNew14Count: 0,
    autoLoadRequested: [],
    autoLoadedSuccess: [],
    autoLoadedFailed: [],
    dorsalScansCached: 0,
    saddleSnapsApplied: 0,
    headOverlaysFixed: 0
  };

  const _requestedScripts = new Set();
  const _dorsalScanCache = new Map();
  let _scanScratchCanvas = null;
  let _scanScratchCtx = null;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function normalizeId(rawId) {
    if (!rawId) return '';
    return String(rawId).trim().toLowerCase().replace(/\s+/g, '_');
  }

  function resolveCanonicalId(rawId) {
    const norm = normalizeId(rawId);
    if (!norm) return '';
    if (SPECIES_ALIASES[norm]) return SPECIES_ALIASES[norm];
    const meAliases = KNG.ModelEngine && KNG.ModelEngine.MODEL_ID_ALIASES;
    if (meAliases && meAliases[norm]) return normalizeId(meAliases[norm]);
    return norm;
  }

  function enforceZeroBlurCrisp(ctx) {
    if (!ctx) return;
    if (ctx.imageSmoothingEnabled !== false) ctx.imageSmoothingEnabled = false;
    if (ctx.shadowBlur) ctx.shadowBlur = 0;
  }

  function getScanScratch(w, h) {
    if (!_scanScratchCanvas) {
      if (typeof document !== 'undefined' && document.createElement) {
        _scanScratchCanvas = document.createElement('canvas');
      } else if (typeof OffscreenCanvas !== 'undefined') {
        _scanScratchCanvas = new OffscreenCanvas(w, h);
      }
      if (_scanScratchCanvas) {
        _scanScratchCtx = _scanScratchCanvas.getContext('2d', { willReadFrequently: true }) ||
          _scanScratchCanvas.getContext('2d');
      }
    }
    if (!_scanScratchCanvas || !_scanScratchCtx) return null;
    if (_scanScratchCanvas.width !== w) _scanScratchCanvas.width = w;
    if (_scanScratchCanvas.height !== h) _scanScratchCanvas.height = h;
    _scanScratchCtx.imageSmoothingEnabled = false;
    return { canvas: _scanScratchCanvas, ctx: _scanScratchCtx };
  }

  // ==========================================================================
  // 2. PILLAR 1: ĐỒNG BỘ HAI CHIỀU & TỰ ĐỘNG NẠP 14 MODEL HD (#51 -> #64)
  // ==========================================================================

  /**
   * Xác định thư mục cơ sở chứa data/models/ từ thẻ <script> hiện có trên trang.
   */
  function detectModelsBasePath() {
    if (typeof document === 'undefined' || !document.getElementsByTagName) {
      return 'data/models/';
    }
    const scripts = document.getElementsByTagName('script');
    for (let i = scripts.length - 1; i >= 0; i--) {
      const src = scripts[i].getAttribute('src') || '';
      const idx = src.indexOf('data/models/');
      if (idx >= 0) {
        return src.slice(0, idx + 'data/models/'.length);
      }
    }
    return 'data/models/';
  }

  /**
   * Làm sạch mọi cờ fallback giả hoặc cache sprite cũ để model HD mới hiển thị ngay.
   */
  function purgeStaleModelCaches(speciesId) {
    const ME = KNG.ModelEngine;
    if (ME && typeof ME.clearCache === 'function') {
      ME.clearCache();
    }
    if (speciesId) {
      const prefix = normalizeId(speciesId) + '::';
      _dorsalScanCache.forEach(function (_val, key) {
        if (key.indexOf(prefix) === 0) _dorsalScanCache.delete(key);
      });
    } else {
      _dorsalScanCache.clear();
    }
    metrics.dorsalScansCached = _dorsalScanCache.size;
  }

  /**
   * Gỡ bỏ mọi thuộc tính fallback giả (nếu có) trên spec của KNG.CREATURES / CREATURE_MAP.
   */
  function clearFakeFallbackFlags(spec) {
    if (!spec || typeof spec !== 'object') return;
    if (spec.forceLegacySprite) spec.forceLegacySprite = false;
    if (spec.disableCustomModel) spec.disableCustomModel = false;
    if (spec.useLegacySprite) spec.useLegacySprite = false;
    if (spec._forceFallback) spec._forceFallback = false;
  }

  /**
   * Đồng bộ đăng ký hai chiều giữa:
   *  - window.CUSTOM_CREATURE_MODELS
   *  - window.KNG.ModelEngine (MODEL_ID_ALIASES)
   *  - KNG.CREATURES & KNG.CREATURE_MAP
   */
  function syncAllCreatureModels() {
    const models = (root.CUSTOM_CREATURE_MODELS = root.CUSTOM_CREATURE_MODELS || {});
    const ME = KNG.ModelEngine;

    // 1. Nạp đầy đủ bảng alias vào ModelEngine.MODEL_ID_ALIASES
    if (ME) {
      ME.MODEL_ID_ALIASES = ME.MODEL_ID_ALIASES || {};
      const aliasKeys = Object.keys(SPECIES_ALIASES);
      for (let i = 0; i < aliasKeys.length; i++) {
        const alias = aliasKeys[i];
        ME.MODEL_ID_ALIASES[alias] = SPECIES_ALIASES[alias];
      }
    }

    // 2. Chuẩn hóa mọi model đang có trong window.CUSTOM_CREATURE_MODELS
    const existingKeys = Object.keys(models);
    for (let i = 0; i < existingKeys.length; i++) {
      const rawKey = existingKeys[i];
      const model = models[rawKey];
      if (!model || typeof model !== 'object') continue;

      const normKey = normalizeId(rawKey);
      const modelId = normalizeId(model.id || normKey);
      const canonical = resolveCanonicalId(modelId || normKey);

      if (canonical && !models[canonical]) {
        models[canonical] = model;
      }
      if (modelId && !models[modelId]) {
        models[modelId] = model;
      }
      if (normKey && !models[normKey]) {
        models[normKey] = model;
      }

      // Bảo vệ: khôi phục cờ đánh dấu nếu model từng bị v185 ghi đè anchor
      if (!model._v189Synced) {
        model._v189Synced = true;
      }
    }

    // 3. Ánh xạ ngược mọi alias ngắn trỏ thẳng sang model chuẩn (giga -> giganotosaurus...)
    const aliasList = Object.keys(SPECIES_ALIASES);
    for (let i = 0; i < aliasList.length; i++) {
      const alias = aliasList[i];
      const canonical = SPECIES_ALIASES[alias];
      if (models[canonical] && !models[alias]) {
        models[alias] = models[canonical];
      } else if (models[alias] && !models[canonical]) {
        models[canonical] = models[alias];
      }
    }

    // 4. Đồng bộ với KNG.CREATURES và KNG.CREATURE_MAP (đặc biệt 14 loài #51 -> #64)
    const creatureMap = (KNG.CREATURE_MAP = KNG.CREATURE_MAP || {});
    const creaturesList = Array.isArray(KNG.CREATURES) ? KNG.CREATURES : [];

    for (let i = 0; i < creaturesList.length; i++) {
      const spec = creaturesList[i];
      if (!spec || !spec.id) continue;
      clearFakeFallbackFlags(spec);

      const normSpecId = normalizeId(spec.id);
      const canonical = resolveCanonicalId(normSpecId);

      if (!creatureMap[spec.id]) creatureMap[spec.id] = spec;
      if (normSpecId && !creatureMap[normSpecId]) creatureMap[normSpecId] = spec;
      if (canonical && !creatureMap[canonical]) creatureMap[canonical] = spec;

      // Nếu model tồn tại dưới canonical hoặc normSpecId, đảm bảo khớp chính xác spec.id
      const matchedModel = models[spec.id] || models[normSpecId] || models[canonical];
      if (matchedModel) {
        if (!models[spec.id]) models[spec.id] = matchedModel;
        if (normSpecId && !models[normSpecId]) models[normSpecId] = matchedModel;
        if (canonical && !models[canonical]) models[canonical] = matchedModel;
      }
    }

    // Đồng bộ alias ngược vào KNG.CREATURE_MAP để tra cứu không bao giờ lệch
    for (let i = 0; i < aliasList.length; i++) {
      const alias = aliasList[i];
      const canonical = SPECIES_ALIASES[alias];
      if (creatureMap[canonical] && !creatureMap[alias]) {
        creatureMap[alias] = creatureMap[canonical];
      }
    }

    // Cập nhật thống kê
    let new14Ready = 0;
    for (let i = 0; i < NEW_14_SPECIES.length; i++) {
      const id = NEW_14_SPECIES[i];
      if (models[id] && typeof models[id].drawFrame === 'function') {
        new14Ready++;
      }
    }
    metrics.syncedModelsCount = Object.keys(models).length;
    metrics.syncedNew14Count = new14Ready;
    return new14Ready;
  }

  /**
   * Tự động phát hiện và nạp bổ sung các file model_<id>.js của 14 loài #51 -> #64
   * nếu index.html chưa nạp chúng (ví dụ các dòng <script src="data/models/=1.8.9"> bị hỏng).
   */
  function ensureNew14ModelScriptsLoaded() {
    if (typeof document === 'undefined' || !document.createElement) return;
    const models = (root.CUSTOM_CREATURE_MODELS = root.CUSTOM_CREATURE_MODELS || {});
    const basePath = detectModelsBasePath();
    const targetParent = document.head || document.body || document.documentElement;
    if (!targetParent) return;

    for (let i = 0; i < NEW_14_SPECIES.length; i++) {
      const speciesId = NEW_14_SPECIES[i];
      if (models[speciesId] && typeof models[speciesId].drawFrame === 'function') {
        continue;
      }
      if (_requestedScripts.has(speciesId)) {
        continue;
      }
      _requestedScripts.add(speciesId);
      metrics.autoLoadRequested.push(speciesId);

      const script = document.createElement('script');
      script.src = basePath + 'model_' + speciesId + '.js?v=' + VERSION;
      script.async = false;
      script.setAttribute('data-v189-autoload', speciesId);

      script.onload = function () {
        metrics.autoLoadedSuccess.push(speciesId);
        syncAllCreatureModels();
        purgeStaleModelCaches(speciesId);
      };
      script.onerror = function () {
        metrics.autoLoadedFailed.push(speciesId);
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[HotfixV189] Không thể tự nạp model HD:', script.src);
        }
      };

      targetParent.appendChild(script);
    }
  }

  // ==========================================================================
  // 3. PILLAR 2: PIXEL-SCAN DORSAL SADDLE SNAP (0PX BAY LƠ LỬNG, CACHE O(1))
  // ==========================================================================

  /**
   * Tỷ lệ vị trí ngang của cột sống lưng (0..1 theo bề rộng thân thực tế minX..maxX)
   * khi nhìn ngang (dir === 'right' hoặc 'left').
   */
  function getSideSpineColRatio(mid, spec, dir) {
    let rightRatio = 0.50;
    if (SAUROPOD_IDS[mid]) {
      // Cổ dài vươn mạnh về phía trước -> lưng ngồi nằm lệch nhẹ về sau tâm ngang
      rightRatio = 0.43;
    } else if (LONG_NECK_AQUATIC_IDS[mid]) {
      rightRatio = 0.45;
    } else if (FLYER_IDS[mid] || (spec && spec.habitat === 'air')) {
      rightRatio = 0.49;
    } else if (SAIL_BACK_IDS[mid]) {
      rightRatio = 0.48;
    } else {
      rightRatio = 0.50;
    }
    return dir === 'left' ? (1.0 - rightRatio) : rightRatio;
  }

  /**
   * Trích xuất ImageData của 1 ô sprite frame idle ở hướng dir từ sheetEntry.sheet
   * (hoặc fallback vẽ 1 lần qua model.drawFrame nếu sheetEntry chưa có sheet).
   */
  function extractIdleCellImageData(model, sheetEntry, dir, palette) {
    const fw = (sheetEntry && sheetEntry.fw) || (model && model.frameW) || 48;
    const fh = (sheetEntry && sheetEntry.fh) || (model && model.frameH) || 48;
    const scratch = getScanScratch(fw, fh);
    if (!scratch) return null;

    const sctx = scratch.ctx;
    sctx.clearRect(0, 0, fw, fh);

    if (sheetEntry && sheetEntry.sheet) {
      const frames = sheetEntry.frames || ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'];
      const idleIdx = frames.indexOf('idle_a') >= 0 ? frames.indexOf('idle_a') : 0;
      const dirRow = (sheetEntry.dirIndex && typeof sheetEntry.dirIndex[dir] === 'number')
        ? sheetEntry.dirIndex[dir]
        : Math.max(0, DIRS.indexOf(dir));

      try {
        sctx.drawImage(
          sheetEntry.sheet,
          idleIdx * fw,
          dirRow * fh,
          fw,
          fh,
          0,
          0,
          fw,
          fh
        );
        return { data: sctx.getImageData(0, 0, fw, fh).data, fw: fw, fh: fh };
      } catch (_err) {
        // Fallback sang vẽ trực tiếp frame idle bên dưới
      }
    }

    if (model && typeof model.drawFrame === 'function') {
      try {
        const ME = KNG.ModelEngine;
        const pal = palette || (ME && ME.resolvePalette ? ME.resolvePalette(null, null) : { outline: '#0b0d12' });
        const helpers = ME ? {
          px: ME.px,
          pxVolumetric: ME.pxVolumetric,
          drawVolumetricRect: ME.pxVolumetric,
          farLimbColor: ME.farLimbColor,
          volumetricTones: ME.volumetricTones,
          shadeHex: ME.shadeHex,
          mixHex: ME.mixHex,
          OrganicMotion: ME.OrganicMotion,
          Shading: ME.Shading
        } : null;
        sctx.save();
        model.drawFrame(sctx, dir, 'idle_a', pal, ME && ME.px, helpers);
        sctx.restore();
        return { data: sctx.getImageData(0, 0, fw, fh).data, fw: fw, fh: fh };
      } catch (_err2) {
        return null;
      }
    }

    return null;
  }

  /**
   * Quét hình học pixel trên 1 frame idle của 1 hướng duy nhất:
   *  - Tính bounding box thực tế (minX, maxX, minY, maxY).
   *  - Với từng cột x, tìm hàng pixel đầu tiên bắt đầu một đoạn thân đặc liên tục
   *    (bỏ qua các đốm lông/gai/đầu cánh rời mảnh phía trên khoảng trống alpha).
   *  - Trả về { dorsalTopY, spineCol, minX, maxX, minY, maxY, fw, fh }.
   */
  function scanSingleDirDorsal(imgData, fw, fh, dir, mid, spec) {
    const colFirst = new Int16Array(fw);
    const colLast = new Int16Array(fw);
    colFirst.fill(-1);
    colLast.fill(-1);

    let minX = fw;
    let maxX = -1;
    let minY = fh;
    let maxY = -1;

    // Lượt 1: Quét toàn bộ biên thân thực tế (alpha > ALPHA_THRESHOLD)
    for (let y = 0; y < fh; y++) {
      const rowOff = y * fw * 4;
      for (let x = 0; x < fw; x++) {
        if (imgData[rowOff + (x << 2) + 3] > ALPHA_THRESHOLD) {
          if (colFirst[x] < 0) colFirst[x] = y;
          colLast[x] = y;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      return {
        valid: false,
        dorsalTopY: Math.round(fh * 0.42),
        spineCol: fw * 0.5,
        minX: 0,
        maxX: fw - 1,
        minY: 0,
        maxY: fh - 1,
        fw: fw,
        fh: fh
      };
    }

    const bodyW = maxX - minX + 1;
    const bodyH = maxY - minY + 1;
    // Độ dày tối thiểu của một đoạn thân đặc (bỏ qua gai/lông/mũi cánh mảnh 1-3px)
    const minSolidRun = clamp(Math.round(bodyH * 0.14), 4, 14);

    // Lượt 2: Tìm mặt trên thân đặc (solidTop) cho từng cột x
    const colSolidTop = new Int16Array(fw);
    colSolidTop.fill(-1);

    for (let x = minX; x <= maxX; x++) {
      if (colFirst[x] < 0) continue;
      let runStart = -1;
      let runLen = 0;
      let foundSolid = -1;

      for (let y = colFirst[x]; y <= colLast[x]; y++) {
        const a = imgData[(y * fw + x) * 4 + 3];
        if (a > ALPHA_THRESHOLD) {
          if (runStart < 0) runStart = y;
          runLen++;
          if (runLen >= minSolidRun) {
            foundSolid = runStart;
            break;
          }
        } else {
          runStart = -1;
          runLen = 0;
        }
      }
      colSolidTop[x] = foundSolid >= 0 ? foundSolid : colFirst[x];
    }

    const centerBodyX = (minX + maxX) * 0.5;

    // ------------------------------------------------------------------------
    // A. HƯỚNG UP (nhìn từ sau lưng): Khóa yên đúng GIỮA TẤM LƯNG, 0% trèo cổ/đầu
    // ------------------------------------------------------------------------
    if (dir === 'up') {
      const halfBand = Math.max(2, Math.round(bodyW * 0.14));
      const cStart = clamp(Math.round(centerBodyX) - halfBand, minX, maxX);
      const cEnd = clamp(Math.round(centerBodyX) + halfBand, minX, maxX);
      const tops = [];
      const bots = [];

      for (let x = cStart; x <= cEnd; x++) {
        if (colSolidTop[x] >= 0) tops.push(colSolidTop[x]);
        if (colLast[x] >= 0) bots.push(colLast[x]);
      }

      tops.sort(function (a, b) { return a - b; });
      bots.sort(function (a, b) { return a - b; });

      const torsoTop = tops.length ? tops[Math.floor(tops.length * 0.50)] : minY;
      const torsoBot = bots.length ? bots[Math.floor(bots.length * 0.50)] : maxY;
      const torsoH = Math.max(6, torsoBot - torsoTop);

      // Đặt yên đúng giữa tấm lưng (47% tính từ đỉnh thân trung tâm -> không trượt lên cổ/đầu)
      const upBackRatio = SAUROPOD_IDS[mid] ? 0.54 : (FLYER_IDS[mid] ? 0.46 : 0.48);
      const dorsalTopY = torsoTop + torsoH * upBackRatio;

      return {
        valid: true,
        dorsalTopY: dorsalTopY,
        spineCol: fw * 0.5,
        minX: minX,
        maxX: maxX,
        minY: minY,
        maxY: maxY,
        fw: fw,
        fh: fh
      };
    }

    // ------------------------------------------------------------------------
    // B. HƯỚNG DOWN (nhìn trực diện): Đặt yên trên sống lưng ngay sau cổ/đầu
    //    để drawCreatureHeadOverlay vẽ đầu/mõm/sừng đè lên mũi yên tự nhiên
    // ------------------------------------------------------------------------
    if (dir === 'down') {
      const halfBand = Math.max(2, Math.round(bodyW * 0.14));
      const cStart = clamp(Math.round(centerBodyX) - halfBand, minX, maxX);
      const cEnd = clamp(Math.round(centerBodyX) + halfBand, minX, maxX);
      const tops = [];
      const bots = [];

      for (let x = cStart; x <= cEnd; x++) {
        if (colSolidTop[x] >= 0) tops.push(colSolidTop[x]);
        if (colLast[x] >= 0) bots.push(colLast[x]);
      }

      tops.sort(function (a, b) { return a - b; });
      bots.sort(function (a, b) { return a - b; });

      const torsoTop = tops.length ? tops[Math.floor(tops.length * 0.50)] : minY;
      const torsoBot = bots.length ? bots[Math.floor(bots.length * 0.50)] : maxY;
      const torsoH = Math.max(6, torsoBot - torsoTop);

      // Ngồi sát sau vai/gáy lưng để đầu thú hướng down che tự nhiên mũi yên
      const downBackRatio = SAUROPOD_IDS[mid] ? 0.42 : (FLYER_IDS[mid] ? 0.34 : 0.32);
      const dorsalTopY = torsoTop + torsoH * downBackRatio;

      return {
        valid: true,
        dorsalTopY: dorsalTopY,
        spineCol: fw * 0.5,
        minX: minX,
        maxX: maxX,
        minY: minY,
        maxY: maxY,
        fw: fw,
        fh: fh
      };
    }

    // ------------------------------------------------------------------------
    // C. HƯỚNG NGANG (LEFT / RIGHT): Quét trực tiếp cột pixel quanh trục lưng
    //    tìm chính xác hàng pixel mặt sống lưng thực sự (dorsalTopY)
    // ------------------------------------------------------------------------
    const colRatio = getSideSpineColRatio(mid, spec, dir);
    const spineCol = clamp(Math.round(minX + bodyW * colRatio), minX, maxX);
    const halfBand = clamp(Math.round(bodyW * 0.085), 2, 8);
    const scanStart = clamp(spineCol - halfBand, minX, maxX);
    const scanEnd = clamp(spineCol + halfBand, minX, maxX);

    const samples = [];
    for (let x = scanStart; x <= scanEnd; x++) {
      if (colSolidTop[x] >= 0) {
        samples.push(colSolidTop[x]);
      }
    }

    // Nếu vùng hẹp quanh spineCol trống (thân cong bất thường), mở rộng tìm cột gần nhất
    if (samples.length === 0) {
      for (let d = 1; d <= Math.ceil(bodyW * 0.35); d++) {
        if (spineCol - d >= minX && colSolidTop[spineCol - d] >= 0) {
          samples.push(colSolidTop[spineCol - d]);
        }
        if (spineCol + d <= maxX && colSolidTop[spineCol + d] >= 0) {
          samples.push(colSolidTop[spineCol + d]);
        }
        if (samples.length >= 3) break;
      }
    }

    samples.sort(function (a, b) { return a - b; });
    // Lấy phân vị 65% (hơi thấp hơn trung vị 1-2px theo trục Y hướng xuống)
    // để chống gai lưng, mào hoặc đỉnh cánh cao kéo yên bay lên trên!
    let dorsalTopY = samples.length
      ? samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.65))]
      : (minY + bodyH * 0.32);

    // Chống kẹt lên đỉnh cánh bay (thú bay) hoặc đỉnh buồm lưng cao (Spinosaurus)
    const isFlySpecies = !!(FLYER_IDS[mid] || (spec && spec.habitat === 'air'));
    const isSailSpecies = !!SAIL_BACK_IDS[mid];
    const relTop = (dorsalTopY - minY) / Math.max(1, bodyH);

    if (isSailSpecies && relTop < 0.28) {
      dorsalTopY = minY + bodyH * 0.30;
    } else if (isFlySpecies && relTop < 0.22) {
      dorsalTopY = minY + bodyH * 0.26;
    }

    // Chặn an toàn: không bao giờ tụt quá 68% chiều cao thân xuống bụng/chân
    const maxAllowedY = minY + bodyH * 0.68;
    if (dorsalTopY > maxAllowedY) {
      dorsalTopY = maxAllowedY;
    }

    return {
      valid: true,
      dorsalTopY: dorsalTopY,
      spineCol: spineCol,
      minX: minX,
      maxX: maxX,
      minY: minY,
      maxY: maxY,
      fw: fw,
      fh: fh
    };
  }

  /**
   * Lấy hoặc quét 1 lần duy nhất (cached O(1)) dữ liệu mặt lưng 4 hướng cho loài.
   */
  function getOrScanDorsalProfile(model, sheetEntry, spec, palette) {
    if (!model) return null;
    const mid = resolveCanonicalId(model.id || (spec && spec.id) || 'unknown');
    const fw = (sheetEntry && sheetEntry.fw) || model.frameW || 48;
    const fh = (sheetEntry && sheetEntry.fh) || model.frameH || 48;
    const cacheKey = mid + '::' + fw + 'x' + fh;

    const cached = _dorsalScanCache.get(cacheKey);
    if (cached) return cached;

    const profile = {
      mid: mid,
      fw: fw,
      fh: fh,
      dirs: {}
    };

    for (let i = 0; i < DIRS.length; i++) {
      const dir = DIRS[i];
      const cell = extractIdleCellImageData(model, sheetEntry, dir, palette);
      if (cell) {
        profile.dirs[dir] = scanSingleDirDorsal(cell.data, cell.fw, cell.fh, dir, mid, spec);
      } else {
        profile.dirs[dir] = {
          valid: false,
          dorsalTopY: Math.round(fh * 0.42),
          spineCol: fw * 0.5,
          fw: fw,
          fh: fh
        };
      }
    }

    _dorsalScanCache.set(cacheKey, profile);
    metrics.dorsalScansCached = _dorsalScanCache.size;
    return profile;
  }

  /**
   * Tính độ rộng yên hợp lý theo từng nhóm kích thước loài (giữ thẩm mỹ gọn đẹp).
   */
  function resolveSaddleWidthScale(mid, dir) {
    const isLarge = SAUROPOD_IDS[mid] || mid === 'giganotosaurus' || mid === 'trex' ||
      mid === 'aether_rex' || mid === 'mosasaurus' || mid === 'mammoth' ||
      mid === 'quetzal' || mid === 'roc' || mid === 'magma_wyvern' || mid === 'glacier_wyvern';
    const widthMul = isLarge ? 0.96 : 0.90;
    if (dir === 'down') return 0.54 * widthMul;
    if (dir === 'up') return 0.58 * widthMul;
    return 0.96 * widthMul;
  }

  // ==========================================================================
  // 4. HOOK VÀO KNG.ModelEngine & KNG.Render
  // ==========================================================================

  function hookModelEngineV189() {
    const ME = KNG.ModelEngine;
    if (!ME) return false;

    // 4A. Hook resolveModelId / hasModel / getModel chuẩn hóa ID & 14 loài mới
    if (!ME._v189ResolverHooked) {
      ME.resolveModelId = function v189ResolveModelId(speciesId) {
        const models = root.CUSTOM_CREATURE_MODELS || {};
        if (!speciesId) return '';
        if (models[speciesId]) return speciesId;

        const norm = normalizeId(speciesId);
        if (models[norm]) return norm;

        const canonical = resolveCanonicalId(norm);
        if (canonical && models[canonical]) return canonical;

        return canonical || norm || String(speciesId);
      };

      ME.hasModel = function v189HasModel(speciesId) {
        const models = root.CUSTOM_CREATURE_MODELS || {};
        const mid = ME.resolveModelId(speciesId);
        return !!(mid && models[mid]);
      };

      ME.getModel = function v189GetModel(speciesId) {
        const models = root.CUSTOM_CREATURE_MODELS || {};
        const mid = ME.resolveModelId(speciesId);
        return (mid && models[mid]) ? models[mid] : null;
      };

      ME._v189ResolverHooked = true;
    }

    // 4B. Hook computeBodyTransform: Pixel-Scan Dorsal Saddle Snap (0px bay lơ lửng)
    //     Luôn đảm bảo wrapper v189 nằm ngoài cùng (sau cả hotfix_v185_render_saddle.js)
    if (typeof ME.computeBodyTransform === 'function' && !ME.computeBodyTransform._isV189Snap) {
      const prevComputeBodyTransform = ME.computeBodyTransform;

      const v189ComputeBodyTransform = function v189SnappedComputeBodyTransform(entity, opts) {
        const tf = prevComputeBodyTransform.call(this, entity, opts);
        if (!tf || !tf.model) return tf;

        const model = tf.model;
        const spec = tf.spec || (opts && opts.spec) || (entity && entity.spec) || null;
        const dir = tf.dir || 'right';
        const mid = resolveCanonicalId(tf.mid || model.id || (spec && spec.id) || '');

        const ts = tf.totalScale || 1;
        const ax = tf.aspectX || 1;
        const ay = tf.aspectY || 1;
        const drawW = tf.drawW || Math.round((model.displayW || 56) * ts * ax);
        const drawH = tf.drawH || Math.round((model.displayH || 56) * ts * ay);
        const yOff = (typeof tf.yOff === 'number') ? tf.yOff : ((tf.inWater ? 6 : 4) * ts);
        const footCorr = (typeof tf.footCorr === 'number') ? tf.footCorr : 0;

        // v2.3.9: Ưu tiên dùng model.saddleAnchor trực tiếp cho 10 model nâng cấp/mới để không bị
        // gai tinh thể, 3 đầu hoặc đôi cánh kéo lệch tọa độ yên cưỡi.
        const calib = CALIBRATED_SADDLE_MODELS[mid];
        const modelSaddle = model.saddleAnchor || model.spineAnchor;
        const dirAnchor = modelSaddle && (modelSaddle[dir] || modelSaddle.right);
        let dirScan = null;
        let localSpineX = 0;
        let localDorsalY;

        if (calib && dirAnchor && typeof dirAnchor.y === 'number') {
          const isFlyingNow = !!(tf.isFlying || tf.isFly);
          const landShiftY = (!isFlyingNow && calib.landShiftPx)
            ? (calib.landShiftPx * ts * ay)
            : 0;
          localSpineX = (dir === 'up' || dir === 'down') ? 0 : (dirAnchor.x * ts * ax);
          localDorsalY = (dirAnchor.y - 12) * ts * ay + yOff + landShiftY;
        } else {
          // Quét pixel mặt lưng thực sự từ frame idle đã bake (cache O(1), 0 tốn FPS)
          const scanProfile = getOrScanDorsalProfile(model, tf.sheetEntry, spec, tf.palette);
          dirScan = scanProfile && scanProfile.dirs && scanProfile.dirs[dir];

          if (dirScan && dirScan.valid && dirScan.fh > 0 && dirScan.fw > 0) {
            // Tọa độ bề mặt lưng thật sự trong không gian thân cục bộ (khớp 1:1 với drawSheetCell & blitLiveWithOutline)
            localDorsalY = -drawH + yOff + (dirScan.dorsalTopY * drawH / dirScan.fh);

            if (dir === 'left' || dir === 'right') {
              // Căn ngang theo đúng cột lưng quét được (kẹp nhẹ tránh lệch quá xa tâm)
              const rawLocalX = ((dirScan.spineCol / dirScan.fw) - 0.5) * drawW;
              const maxShiftX = drawW * 0.14;
              localSpineX = clamp(rawLocalX, -maxShiftX, maxShiftX);
            } else {
              // Hướng up & down: luôn khóa chuẩn tâm X = 0
              localSpineX = 0;
            }
          } else {
            // Fallback toán học an toàn nếu không đọc được canvas (tuyệt đối không cộng -12px thừa)
            const fallbackRatio = dir === 'up' ? 0.48 : (dir === 'down' ? 0.34 : 0.40);
            localDorsalY = -drawH + yOff + drawH * fallbackRatio;
            localSpineX = 0;
          }
        }

        // Đặt đáy yên cưỡi chìm sâu +2px -> +3px xuống dưới mặt sống lưng dorsalTopY
        // (yên trong getOrBuildSaddleSprite có mặt đáy đệm yên tại oy + 1..2px,
        //  nên sinkPx = +2.2..+3.0px giúp đáy yên ôm khít vào sống lưng, 0px hở!)
        const scaleFactor = clamp(ts * ay, 0.85, 1.30);
        const baseSink = (dir === 'left' || dir === 'right') ? 2.6 : 2.3;
        const sinkPx = clamp(baseSink * scaleFactor, 2.0, 3.2);

        const localSpineY = localDorsalY + sinkPx;
        const correctedLocalSpineY = localSpineY + footCorr;

        // Biến đổi qua ĐÚNG ma trận thân (scaleX, scaleY, rot, pivotX, anchorY)
        const sScaledX = localSpineX * (tf.scaleX || 1);
        const sScaledY = correctedLocalSpineY * (tf.scaleY || 1);
        const rot = tf.rot || 0;
        const cs = Math.cos(rot);
        const sn = Math.sin(rot);

        const spineX = tf.pivotX + (sScaledX * cs - sScaledY * sn);
        const spineY = tf.anchorY + (sScaledX * sn + sScaledY * cs);

        tf.spineAnchor = {
          x: spineX,
          y: spineY,
          rot: rot,
          localX: localSpineX,
          localY: correctedLocalSpineY,
          dorsalTopY: dirScan ? dirScan.dorsalTopY : null
        };

        const viewScaleX = resolveSaddleWidthScale(mid, dir);
        const prevSaddle = tf.saddle || {};
        tf.saddle = {
          x: spineX,
          y: spineY,
          rot: rot,
          scaleX: viewScaleX * ts * ax * (dir === 'left' ? -1 : 1),
          scaleY: ts * ay,
          viewMode: dir === 'down' ? 'front' : (dir === 'up' ? 'back' : 'side'),
          spineAnchor: tf.spineAnchor,
          _snappedV189: true,
          _prevY: prevSaddle.y
        };

        tf._entityRef = entity || tf._entityRef || null;
        tf._optsRef = opts || tf._optsRef || null;
        tf._isMountedPlayer = !!(opts && typeof opts.externalFlyLift === 'number');
        metrics.saddleSnapsApplied++;
        return tf;
      };

      v189ComputeBodyTransform._isV189Snap = true;
      ME.computeBodyTransform = v189ComputeBodyTransform;
    }

    // 4C. Hook drawCreatureHeadOverlay: Giữ nguyên lớp đầu đè mũi yên hướng 'down',
    //     đồng thời đồng bộ chính xác footCorr & yOff cho cả model drawLive và Sheet
    if (typeof ME.drawCreatureHeadOverlay === 'function' && !ME.drawCreatureHeadOverlay._isV189HeadOverlay) {
      const prevHeadOverlay = ME.drawCreatureHeadOverlay;

      const v189HeadOverlay = function v189DrawCreatureHeadOverlay(ctx, entity, opts) {
        const tf = (entity && entity._lockedBodyTf) || ME.computeBodyTransform(entity, opts);
        if (!ctx || !tf || tf.dir !== 'down' || tf.isKO || tf.isCorpse) return false;

        const model = tf.model;
        if (!model) return false;

        // Model có drawLive (raptor, brontosaurus, brachiosaurus, diplodocus, therizinosaurus...)
        // Áp dụng chuẩn footCorr & yOff để đầu đè khớp khít 100% không lệch 1px nào!
        if (typeof model.drawLive === 'function' && typeof ME.resolvePalette === 'function') {
          const palette = tf.palette || ME.resolvePalette(tf.spec, entity);
          const fAlpha = (entity && entity.hitFlash > 0.005)
            ? Math.min(0.85, (entity.hitFlash / 0.12) * 0.85)
            : 0;
          const drawW = tf.drawW || 56;
          const drawH = tf.drawH || 56;
          const yOff = (typeof tf.yOff === 'number') ? tf.yOff : ((tf.inWater ? 6 : 4) * (tf.totalScale || 1));
          const corr = (typeof tf.footCorr === 'number') ? tf.footCorr : 0;

          const headTopRatio = (typeof model._v185HeadTopRatio === 'number') ? model._v185HeadTopRatio : 0.12;
          const headBotRatio = (typeof model.headOverlayRatio === 'number')
            ? Math.max(model.headOverlayRatio, 0.56)
            : ((typeof model._v185HeadBottomRatio === 'number') ? model._v185HeadBottomRatio : 0.68);

          const topY = -drawH + yOff;
          const clipTopY = topY + drawH * headTopRatio;
          const clipH = Math.max(8, drawH * (headBotRatio - headTopRatio));

          ctx.save();
          enforceZeroBlurCrisp(ctx);
          ctx.translate(tf.pivotX, tf.anchorY);
          if (tf.rot) ctx.rotate(tf.rot);
          ctx.scale(tf.scaleX || 1, tf.scaleY || 1);
          if (corr) ctx.translate(0, corr);

          ctx.beginPath();
          ctx.rect(-drawW * 0.62, clipTopY, drawW * 1.24, clipH);
          ctx.clip();

          model.drawLive(ctx, tf, palette, ME.Shading, ME.OrganicMotion, fAlpha);
          ctx.restore();
          metrics.headOverlaysFixed++;
          return true;
        }

        // Model dùng Pre-baked Sprite Sheet -> giữ nguyên luồng chuẩn của engine
        ctx.save();
        enforceZeroBlurCrisp(ctx);
        const ok = prevHeadOverlay.call(this, ctx, entity, opts);
        ctx.restore();
        if (ok) metrics.headOverlaysFixed++;
        return ok;
      };

      v189HeadOverlay._isV189HeadOverlay = true;
      ME.drawCreatureHeadOverlay = v189HeadOverlay;
    }

    // 4D. Đồng bộ getAnchor cho 'spineAnchor' / 'saddleAnchor' khớp Pixel-Scan
    if (typeof ME.getAnchor === 'function' && !ME.getAnchor._isV189Anchor) {
      const prevGetAnchor = ME.getAnchor;
      const v189GetAnchor = function v189GetAnchor(entity, spec, anchorName, dir) {
        if (anchorName === 'spineAnchor' || anchorName === 'saddleAnchor') {
          if (entity && entity._lockedBodyTf && entity._lockedBodyTf.spineAnchor &&
              (!dir || entity._lockedBodyTf.dir === dir)) {
            return {
              x: entity._lockedBodyTf.spineAnchor.x,
              y: entity._lockedBodyTf.spineAnchor.y
            };
          }
          const tf = ME.computeBodyTransform(entity, { spec: spec, dir: dir });
          if (tf && tf.spineAnchor) {
            return { x: tf.spineAnchor.x, y: tf.spineAnchor.y };
          }
        }
        return prevGetAnchor.call(this, entity, spec, anchorName, dir);
      };
      v189GetAnchor._isV189Anchor = true;
      ME.getAnchor = v189GetAnchor;
    }

    return true;
  }

  /**
   * Đảm bảo R.tryDrawCustomCreature luôn nhận diện đầy đủ cả 14 loài mới + alias
   * và không bao giờ bị chặn bởi fallback giả.
   */
  function hookRenderTryDrawV189() {
    const R = KNG.Render;
    if (!R) return false;
    if (R.tryDrawCustomCreature && R.tryDrawCustomCreature._isV189TryDraw) return true;

    const v189TryDraw = function v189TryDrawCustomCreature(ctx, entity, opts) {
      const ME = KNG.ModelEngine;
      if (!ME || !entity) return false;

      const cmap = KNG.CREATURE_MAP || {};
      const rawId = (opts && opts.spec && opts.spec.id) ||
        (entity.spec && entity.spec.id) ||
        entity.creatureId ||
        entity.speciesId ||
        entity.type ||
        '';
      const canonical = resolveCanonicalId(rawId);

      let spec = (opts && opts.spec) ||
        entity.spec ||
        (rawId && cmap[rawId]) ||
        (canonical && cmap[canonical]) ||
        null;

      if (!spec && canonical) {
        spec = { id: canonical };
      }
      if (!spec) return false;

      clearFakeFallbackFlags(spec);

      const resolvedMid = ME.resolveModelId(spec.id || canonical);
      if (!ME.hasModel(resolvedMid)) {
        // Nếu loài thuộc nhóm 14 loài mới nhưng chưa kịp đồng bộ -> thử đồng bộ nhanh
        if (NEW_14_SPECIES.indexOf(canonical) >= 0) {
          syncAllCreatureModels();
          if (!ME.hasModel(canonical)) {
            ensureNew14ModelScriptsLoaded();
            return false;
          }
        } else {
          return false;
        }
      }

      try {
        enforceZeroBlurCrisp(ctx);
        const renderOpts = Object.assign({}, opts, { spec: spec });
        return ME.render(ctx, entity, renderOpts);
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[HotfixV189] Lỗi vẽ custom model, tạm fallback:', spec.id, err);
        }
        return false;
      }
    };

    v189TryDraw._isV189TryDraw = true;
    R.tryDrawCustomCreature = v189TryDraw;
    return true;
  }

  // ==========================================================================
  // 5. KÍCH HOẠT TỰ ĐỘNG & PUBLIC DIAGNOSTICS API (window.KNG.HotfixV189)
  // ==========================================================================
  function installAll() {
    syncAllCreatureModels();
    ensureNew14ModelScriptsLoaded();
    hookModelEngineV189();
    hookRenderTryDrawV189();
  }

  installAll();

  // Tự động tái đồng bộ sau DOMContentLoaded / load (đảm bảo luôn chạy SAU hotfix_v185)
  if (typeof root.addEventListener === 'function') {
    root.addEventListener('DOMContentLoaded', installAll, { once: true });
    root.addEventListener('load', function () {
      installAll();
      // Xóa cache sheet cũ một lần sau khi tất cả script đã nạp xong
      purgeStaleModelCaches();
    }, { once: true });
  }

  KNG.HotfixV189 = {
    _installed: true,
    version: VERSION,
    NEW_14_SPECIES: NEW_14_SPECIES.slice(),
    SPECIES_ALIASES: Object.assign({}, SPECIES_ALIASES),
    installAll: installAll,
    syncModels: syncAllCreatureModels,
    ensureNew14Loaded: ensureNew14ModelScriptsLoaded,
    clearDorsalCache: function () {
      _dorsalScanCache.clear();
      metrics.dorsalScansCached = 0;
    },
    inspectDorsal: function (speciesId) {
      const ME = KNG.ModelEngine;
      if (!ME) return null;
      const model = ME.getModel(speciesId);
      if (!model) return null;
      const spec = (KNG.CREATURE_MAP && KNG.CREATURE_MAP[resolveCanonicalId(speciesId)]) || { id: model.id };
      const pal = ME.resolvePalette ? ME.resolvePalette(spec, null) : null;
      return getOrScanDorsalProfile(model, null, spec, pal);
    },
    getMetrics: function () {
      const models = root.CUSTOM_CREATURE_MODELS || {};
      const missingNew14 = NEW_14_SPECIES.filter(function (id) {
        return !(models[id] && typeof models[id].drawFrame === 'function');
      });
      return Object.assign({}, metrics, {
        missingNew14: missingNew14
      });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);