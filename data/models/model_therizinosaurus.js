/**
 * Đường dẫn lưu file: data/models/model_therizinosaurus.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #54 (Đợt Thú Mới #51 -> #64)
 * Loài: Therizinosaurus (id: 'therizinosaurus') — Hệ Cạn | Tier 3 Apex Scythe-Claw (HP 980, ATK 64, Móng Liềm Xuyên Giáp 5★)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 76x64 (displayW: 114, displayH: 96 — tỷ lệ pixel vuông 1:1 sắc nét, tầm vóc đỉnh cao 2 chân),
 *   weightClass 'heavy', limbCount 2, Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas 76x64
 *   tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur, imageSmoothingEnabled = false).
 * - Giải phẫu chuẩn Therizinosaurus (ARK / Path of Titans):
 *   + Dáng đứng 2 chân bụng tròn vững chãi phủ lớp lông vũ rậm xếp lớp bậc pixel chéo, đuôi ngắn xòe quạt lông vàng hổ phách.
 *   + Cổ chữ S vươn cao phủ bờm lông, đầu mỏ sừng sắc sảo có mào lông vàng rực uy phong.
 *   + Đôi tay dài cơ bắp mang 3 móng vuốt liềm khổng lồ cong vút sắc lẹm mỗi bên (tay xa tối hơn 21% đặt lệch pha rõ chiều sâu 2.5D),
 *     vung chém tạo 3 vệt lưỡi liềm ánh vàng-trắng khi tấn công (Loạn Trảm Móng Liềm).
 *   + Góc ngang (right / left): thấy rõ cả 2 chân và cả 2 tay móng liềm, chi phía xa tối hơn 21% và đặt lệch bước 5px;
 *     đáy bàn chân 3 ngón chạm sát đáy khung vẽ (y = 62, viền 1px tại y = 63 -> 0px bay lơ lửng).
 *   + Con Đực (♂) mào lông đỉnh đầu & chùm lông vai vàng hổ phách rậm oai vệ; Con Cái (♀) bộ lông thanh gọn mượt mà;
 *     Thú Non (isBaby) mắt to long lanh 2 đốm sáng, má ửng & chùm lông tơ bầu bĩnh dễ thương.
 * - Khóa cứng anchor 4 hướng (headAnchor, spineAnchor, saddleAnchor, mouthAnchor, muzzleAnchor), headOverlayRatio 0.46
 *   (hướng down: cổ lông & đầu mỏ đè trước mũi yên), tailOverlayRatio 0.34 (hướng up: quạt lông đuôi đè sau lưng người cưỡi).
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 76x64 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 76;
  const CELL_H = 64;

  const LIVE_CELL = document.createElement('canvas');
  LIVE_CELL.width = CELL_W;
  LIVE_CELL.height = CELL_H;
  const LIVE_CELL_CTX = LIVE_CELL.getContext('2d');
  if (LIVE_CELL_CTX) LIVE_CELL_CTX.imageSmoothingEnabled = false;

  const LIVE_MASK = document.createElement('canvas');
  LIVE_MASK.width = CELL_W;
  LIVE_MASK.height = CELL_H;
  const LIVE_MASK_CTX = LIVE_MASK.getContext('2d');
  if (LIVE_MASK_CTX) LIVE_MASK_CTX.imageSmoothingEnabled = false;

  const LIVE_OUT = document.createElement('canvas');
  LIVE_OUT.width = CELL_W;
  LIVE_OUT.height = CELL_H;
  const LIVE_OUT_CTX = LIVE_OUT.getContext('2d');
  if (LIVE_OUT_CTX) LIVE_OUT_CTX.imageSmoothingEnabled = false;

  function px(ctx, x, y, w, h, color) {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function darkenHex(hex, ratio) {
    if (typeof hex !== 'string' || hex.charAt(0) !== '#') return hex || '#16281e';
    let h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const num = parseInt(h, 16);
    if (Number.isNaN(num)) return hex;
    const f = Math.max(0, Math.min(1, 1 - (ratio || 0.21)));
    const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * f)));
    const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * f)));
    const b = Math.max(0, Math.min(255, Math.round((num & 255) * f)));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  function lightenHex(hex, ratio) {
    if (typeof hex !== 'string' || hex.charAt(0) !== '#') return hex || '#e8f0d8';
    let h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const num = parseInt(h, 16);
    if (Number.isNaN(num)) return hex;
    const f = Math.max(0, Math.min(1, ratio || 0.22));
    const r = Math.min(255, Math.round(((num >> 16) & 255) + (255 - ((num >> 16) & 255)) * f));
    const g = Math.min(255, Math.round(((num >> 8) & 255) + (255 - ((num >> 8) & 255)) * f));
    const b = Math.min(255, Math.round((num & 255) + (255 - (num & 255)) * f));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  /**
   * Vẽ khối giải phẫu theo từng cột bậc pixel chéo [dx, yTop, yBot] với 4 sắc độ thể tích:
   * viền sáng trên (rimHighlight) -> nền (base) -> bóng vừa (midShadow) -> bóng sâu (deep).
   */
  function drawSteppedCols(ctx, ox, oy, cols, tones, opts) {
    const isFar = !!(opts && opts.far);
    const rimTop = !(opts && opts.rimTop === false);
    const rimThick = (opts && opts.rimThick) || 1;
    const deepThick = (opts && opts.deepThick) || 1;

    const cRim = isFar ? tones.farRim : tones.rimHighlight;
    const cBase = isFar ? tones.farBase : tones.base;
    const cMid = isFar ? tones.farMidShadow : tones.midShadow;
    const cDeep = isFar ? tones.farDeep : tones.deep;

    const rx = Math.round(ox);
    const ry = Math.round(oy);

    for (let i = 0; i < cols.length; i++) {
      const col = cols[i];
      const x = rx + col[0];
      const y0 = ry + col[1];
      const y1 = ry + col[2];
      const h = y1 - y0 + 1;
      if (h <= 0) continue;

      if (h === 1) {
        ctx.fillStyle = rimTop ? cRim : cMid;
        ctx.fillRect(x, y0, 1, 1);
      } else if (h === 2) {
        ctx.fillStyle = rimTop ? cRim : cBase;
        ctx.fillRect(x, y0, 1, 1);
        ctx.fillStyle = cDeep;
        ctx.fillRect(x, y0 + 1, 1, 1);
      } else if (h === 3) {
        ctx.fillStyle = rimTop ? cRim : cBase;
        ctx.fillRect(x, y0, 1, 1);
        ctx.fillStyle = cBase;
        ctx.fillRect(x, y0 + 1, 1, 1);
        ctx.fillStyle = cDeep;
        ctx.fillRect(x, y0 + 2, 1, 1);
      } else {
        const topH = rimTop ? Math.min(rimThick, h >= 7 ? rimThick : 1) : 0;
        const botDeep = Math.min(deepThick, h >= 8 ? deepThick : 1);
        const midH = Math.max(1, Math.floor((h - topH - botDeep) * 0.34));
        const baseH = Math.max(1, h - topH - midH - botDeep);

        let cy = y0;
        if (topH > 0) {
          ctx.fillStyle = cRim;
          ctx.fillRect(x, cy, 1, topH);
          cy += topH;
        }
        ctx.fillStyle = cBase;
        ctx.fillRect(x, cy, 1, baseH);
        cy += baseH;
        ctx.fillStyle = cMid;
        ctx.fillRect(x, cy, 1, midH);
        cy += midH;
        const rem = y1 - cy + 1;
        if (rem > 0) {
          ctx.fillStyle = cDeep;
          ctx.fillRect(x, cy, 1, rem);
        }
      }
    }
  }

  /**
   * Vẽ khối giải phẫu theo từng hàng bậc pixel chéo [dy, xLeft, xRight] cho góc nhìn down/up
   */
  function drawSteppedRows(ctx, ox, oy, rows, tones, opts) {
    const isFar = !!(opts && opts.far);
    const rimTop = !(opts && opts.rimTop === false);
    const rimRows = (opts && opts.rimRows) || 2;
    const ridgeCenter = !!(opts && opts.ridgeCenter);

    const cRim = isFar ? tones.farRim : tones.rimHighlight;
    const cBase = isFar ? tones.farBase : tones.base;
    const cMid = isFar ? tones.farMidShadow : tones.midShadow;
    const cDeep = isFar ? tones.farDeep : tones.deep;

    const rx = Math.round(ox);
    const ry = Math.round(oy);
    const count = rows.length;

    for (let i = 0; i < count; i++) {
      const row = rows[i];
      const y = ry + row[0];
      const x0 = rx + row[1];
      const x1 = rx + row[2];
      const w = x1 - x0 + 1;
      if (w <= 0) continue;

      const isTopBand = rimTop && i < rimRows;
      const isBotDeep = i >= count - 2;
      const isBotMid = !isBotDeep && i >= count - Math.max(3, Math.floor(count * 0.28));

      ctx.fillStyle = isBotDeep ? cDeep : (isBotMid ? cMid : cBase);
      ctx.fillRect(x0, y, w, 1);

      if (w >= 4) {
        ctx.fillStyle = cDeep;
        ctx.fillRect(x0, y, 1, 1);
        ctx.fillRect(x1, y, 1, 1);
      }
      if (w >= 6 && !isBotDeep) {
        ctx.fillStyle = cMid;
        ctx.fillRect(x0 + 1, y, 1, 1);
        ctx.fillRect(x1 - 1, y, 1, 1);
      }
      if (w >= 12 && !isBotDeep) {
        ctx.fillStyle = cMid;
        ctx.fillRect(x0 + 2, y, 1, 1);
        ctx.fillRect(x1 - 2, y, 1, 1);
      }

      if (isTopBand) {
        const inset = w >= 6 ? 1 : 0;
        ctx.fillStyle = cRim;
        ctx.fillRect(x0 + inset, y, Math.max(1, w - inset * 2), 1);
      } else if (ridgeCenter && w >= 4 && !isBotDeep) {
        const rw = w >= 12 ? 3 : (w >= 6 ? 2 : 1);
        const rxMid = x0 + Math.floor((w - rw) / 2);
        ctx.fillStyle = cRim;
        ctx.fillRect(rxMid, y, rw, 1);
      }
    }
  }

  /**
   * Vẽ 3 móng vuốt liềm cong vút sắc lẹm đặc trưng của Therizinosaurus (bậc pixel chéo, không khối thô)
   */
  function drawScytheClawsSide(ctx, wx, wy, spreadY, isFar, clawEdge, clawBody, clawShadow, clawBase) {
    const rx = Math.round(wx);
    const ry = Math.round(wy);
    // 3 lưỡi liềm xòe rẽ quạt: trên, giữa (dài nhất), dưới
    const blades = [
      { dy: -3 - spreadY, len: 12, curve: 3 },
      { dy: 0,            len: 14, curve: 4 },
      { dy: 3 + spreadY,  len: 11, curve: 4 }
    ];
    for (let b = 0; b < blades.length; b++) {
      const bl = blades[b];
      const by0 = ry + bl.dy;
      // Gốc móng màu vàng sừng
      px(ctx, rx, by0, 3, 2, clawBase);
      // Thân lưỡi liềm cong xuống sắc nét
      for (let i = 0; i < bl.len; i++) {
        const t = i / bl.len;
        const cx = rx + 2 + i;
        const cy = by0 + Math.round(t * t * bl.curve);
        const thick = i < bl.len - 4 ? 2 : 1;
        px(ctx, cx, cy, 1, 1, isFar ? clawBody : clawEdge);
        if (thick > 1) {
          px(ctx, cx, cy + 1, 1, 1, isFar ? clawShadow : clawBody);
        }
      }
    }
  }

  // ========= BẢNG HÌNH KHỐI BẬC PIXEL CHÉO CỐ ĐỊNH (76x64, 0 CẤP PHÁT MỖI FRAME) =========

  // --- GÓC NGANG (RIGHT): ĐUÔI NGẮN LÔNG VŨ + QUẠT LÔNG ĐUÔI (x = 4..24) ---
  const SIDE_TAIL_FAN_COLS = [
    [4, 34, 38], [5, 33, 39], [6, 32, 40], [7, 32, 41],
    [8, 32, 41], [9, 33, 41], [10, 33, 41], [11, 34, 41]
  ];
  const SIDE_TAIL_BASE_COLS = [
    [12, 34, 41], [13, 34, 42], [14, 33, 42], [15, 33, 43],
    [16, 32, 43], [17, 31, 44], [18, 31, 44], [19, 30, 45],
    [20, 29, 46], [21, 28, 46], [22, 27, 47], [23, 26, 47]
  ];

  // --- GÓC NGANG (RIGHT): THÂN ĐỨNG BỤNG TRÒN PHỦ LÔNG VŨ (x = 22..46, y = 22..49) ---
  const SIDE_TORSO_COLS = [
    [22, 28, 46], [23, 27, 47], [24, 26, 48], [25, 25, 48],
    [26, 25, 49], [27, 24, 49], [28, 24, 49], [29, 23, 49],
    [30, 23, 49], [31, 23, 49], [32, 22, 49], [33, 22, 49],
    [34, 22, 49], [35, 22, 48], [36, 22, 48], [37, 22, 48],
    [38, 23, 47], [39, 23, 47], [40, 24, 46], [41, 25, 45],
    [42, 26, 44], [43, 28, 43], [44, 30, 41], [45, 32, 39]
  ];

  // Bụng tròn countershading kem ấm (x = 29..44)
  const SIDE_BELLY_COLS = [
    [29, 45, 49], [30, 44, 49], [31, 44, 49], [32, 43, 49],
    [33, 43, 49], [34, 42, 48], [35, 42, 48], [36, 41, 48],
    [37, 40, 48], [38, 39, 47], [39, 38, 47], [40, 37, 46],
    [41, 36, 45], [42, 35, 44], [43, 34, 43], [44, 34, 41]
  ];

  // --- GÓC NGANG (RIGHT): 2 CHÂN CƠ BẮP 2 BÊN (ĐÁY CHẠM SÁT y = 62) ---
  const SIDE_NEAR_THIGH_COLS = [
    [0, 39, 50], [1, 38, 52], [2, 37, 53], [3, 37, 54],
    [4, 37, 54], [5, 38, 53], [6, 39, 52], [7, 41, 50]
  ];
  const SIDE_NEAR_SHIN_COLS = [
    [0, 52, 61], [1, 51, 62], [2, 51, 62], [3, 51, 62],
    [4, 52, 62], [5, 55, 62]
  ];

  const SIDE_FAR_THIGH_COLS = [
    [0, 40, 50], [1, 39, 52], [2, 39, 53], [3, 39, 53],
    [4, 40, 52], [5, 41, 50]
  ];
  const SIDE_FAR_SHIN_COLS = [
    [0, 52, 61], [1, 52, 62], [2, 52, 62], [3, 52, 62],
    [4, 54, 62]
  ];

  // --- GÓC NGANG (RIGHT): CỔ CHỮ S PHỦ BỜM LÔNG (x = 36..49, y = 10..33) ---
  const SIDE_NECK_COLS = [
    [0, 22, 32], [1, 20, 31], [2, 18, 30], [3, 16, 29],
    [4, 14, 28], [5, 12, 26], [6, 11, 25], [7, 10, 23],
    [8, 10, 21], [9, 10, 19], [10, 10, 17], [11, 11, 16]
  ];

  // --- GÓC NGANG (RIGHT): ĐẦU NHỎ SẮC SẢO CÓ MỎ SỪNG (12x9) ---
  const SIDE_HEAD_COLS = [
    [0, 2, 7], [1, 1, 8], [2, 1, 8], [3, 1, 8],
    [4, 1, 8], [5, 2, 8], [6, 2, 8], [7, 3, 8],
    [8, 4, 8], [9, 4, 8], [10, 5, 7], [11, 6, 7]
  ];

  // --- GÓC NHÌN TRƯỚC (DOWN) & SAU (UP) — TÂM x = 38 ---
  const FRONT_BACK_BODY_ROWS = [
    [22, 31, 45], [23, 29, 47], [24, 27, 49], [25, 26, 50],
    [26, 25, 51], [27, 24, 52], [28, 24, 52], [29, 23, 53],
    [30, 23, 53], [31, 22, 54], [32, 22, 54], [33, 22, 54],
    [34, 22, 54], [35, 22, 54], [36, 22, 54], [37, 23, 53],
    [38, 23, 53], [39, 24, 52], [40, 24, 52], [41, 25, 51],
    [42, 26, 50], [43, 27, 49], [44, 28, 48], [45, 30, 46],
    [46, 32, 44], [47, 34, 42]
  ];

  const FRONT_NECK_ROWS = [
    [13, 35, 41], [14, 35, 41], [15, 34, 42], [16, 34, 42],
    [17, 34, 42], [18, 33, 43], [19, 33, 43], [20, 33, 43],
    [21, 32, 44], [22, 32, 44], [23, 32, 44], [24, 33, 43],
    [25, 34, 42], [26, 35, 41]
  ];

  const FRONT_HEAD_ROWS = [
    [5, 35, 41],  [6, 34, 42],  [7, 33, 43],  [8, 33, 43],
    [9, 33, 43],  [10, 34, 42], [11, 34, 42], [12, 35, 41],
    [13, 36, 40], [14, 36, 40]
  ];

  const FRONT_LEG_ROWS = [
    [45, 0, 7], [46, 0, 7], [47, 0, 7], [48, 1, 6],
    [49, 1, 6], [50, 1, 6], [51, 1, 6], [52, 1, 6],
    [53, 1, 6], [54, 1, 6], [55, 1, 6], [56, 1, 6],
    [57, 1, 6], [58, 0, 7], [59, 0, 7], [60, 0, 7],
    [61, 0, 7], [62, 1, 6]
  ];

  const BACK_TAIL_ROWS = [
    [40, 33, 43], [41, 33, 43], [42, 34, 42], [43, 34, 42],
    [44, 34, 42], [45, 34, 42], [46, 33, 43], [47, 32, 44],
    [48, 31, 45], [49, 31, 45], [50, 31, 45], [51, 32, 44],
    [52, 33, 43], [53, 34, 42], [54, 35, 41]
  ];

  // --- DÁNG NGỦ / BẤT TỈNH (KO_DOWN) GÓC NGANG (y = 43..62) ---
  const KO_BODY_COLS = [
    [18, 52, 60], [19, 50, 61], [20, 49, 61], [21, 48, 62],
    [22, 47, 62], [23, 46, 62], [24, 45, 62], [25, 45, 62],
    [26, 44, 62], [27, 44, 62], [28, 43, 62], [29, 43, 62],
    [30, 43, 62], [31, 43, 62], [32, 43, 62], [33, 44, 62],
    [34, 44, 62], [35, 44, 62], [36, 45, 62], [37, 45, 62],
    [38, 46, 62], [39, 47, 62], [40, 48, 62], [41, 49, 62],
    [42, 51, 61], [43, 53, 61]
  ];

  function buildFourTones(baseHex, midHex, deepHex, rimHex, shading) {
    const farFn = (shading && typeof shading.farLimbColor === 'function')
      ? (c) => shading.farLimbColor(c, 0.21)
      : (c) => darkenHex(c, 0.21);
    return {
      rimHighlight: rimHex,
      base: baseHex,
      midShadow: midHex,
      deep: deepHex,
      farRim: farFn(rimHex),
      farBase: farFn(baseHex),
      farMidShadow: farFn(midHex),
      farDeep: farFn(deepHex)
    };
  }

  /**
   * Vẽ trọn vẹn tư thế Therizinosaurus cho cả Pre-baked Sheet (drawFrame) và Live 120-240FPS+ (drawLive)
   */
  function renderTherizinoPose(ctx, dir, pose, pal, shading) {
    const farFn = (shading && typeof shading.farLimbColor === 'function')
      ? (c) => shading.farLimbColor(c, 0.21)
      : (c) => darkenHex(c, 0.21);

    const plumTones = buildFourTones(
      pal.base || '#3f6e52',
      pal.midShadow || pal.dark || '#284a37',
      pal.deepShadow || pal.deep || '#162b20',
      pal.rimHighlight || pal.light || '#6da37d',
      shading
    );

    const accentBase = pal.accent || '#f2b84b';
    const goldTones = buildFourTones(
      accentBase,
      pal.accentDark || darkenHex(accentBase, 0.26),
      darkenHex(accentBase, 0.48),
      pal.accentLight || lightenHex(accentBase, 0.24),
      shading
    );

    const belly = pal.belly || '#e8dfc2';
    const bellyShadow = darkenHex(belly, 0.22);
    const beakCol = '#d8b46c';
    const beakDark = '#94743c';
    const clawEdge = '#ffffff';
    const clawBody = '#ebe4d2';
    const clawShadow = '#9e9582';
    const clawFarEdge = farFn(clawBody);
    const clawFarBody = farFn(clawShadow);
    const clawFarShadow = farFn('#6e6758');
    const isMale = pal.gender === 'male';
    const isCute = !!(pal.isCuteForm || pose.isBaby);
    const elemId = pal.elemId || null;

    const elemGlow = elemId === 'fire' ? '#ff7b26'
      : elemId === 'ice' ? '#63f0ff'
      : elemId === 'lightning' ? '#ffe84d'
      : elemId === 'poison' ? '#7dff42'
      : null;

    // 1. TRẠNG THÁI NGỦ / BẤT TỈNH (KO_DOWN)
    if (pose.isKO) {
      const br = Math.round((pose.breathY || 0) * 0.5);
      if (dir === 'left') {
        ctx.save();
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Quạt lông đuôi nghỉ sát đất
      px(ctx, 8, 56, 10, 6, goldTones.midShadow);
      px(ctx, 9, 55, 8, 4, goldTones.base);
      px(ctx, 11, 55, 5, 2, goldTones.rimHighlight);

      // Thân lông vũ nằm nghỉ chạm đáy y = 62
      drawSteppedCols(ctx, 0, br, KO_BODY_COLS, plumTones, { rimTop: true, rimThick: 2, deepThick: 2 });
      px(ctx, 25, 47 + br, 6, 3, goldTones.base);
      px(ctx, 33, 48 + br, 5, 3, goldTones.midShadow);

      // Chân gập dưới bụng chạm y = 62
      px(ctx, 26, 57, 9, 5, plumTones.midShadow);
      px(ctx, 33, 59, 4, 3, clawBody);

      // Tay & 3 móng liềm duỗi nghỉ sát đất
      px(ctx, 39, 55, 11, 4, plumTones.base);
      px(ctx, 40, 55, 8, 1, goldTones.rimHighlight);
      drawScytheClawsSide(ctx, 49, 56, 0, false, clawEdge, clawBody, clawShadow, goldTones.base);

      // Cổ & đầu hạ sát đất, mắt nhắm
      px(ctx, 42, 49 + br, 10, 6, plumTones.base);
      drawSteppedCols(ctx, 49, 46 + br, SIDE_HEAD_COLS, plumTones, { rimTop: true, rimThick: 1, deepThick: 1 });
      px(ctx, 51, 45 + br, 5, 2, goldTones.base);
      px(ctx, 52, 49 + br, 3, 1, pal.outline || '#0b0d12');
      px(ctx, 59, 50 + br, 3, 2, beakCol);

      if (dir === 'left') ctx.restore();
      return;
    }

    const bobY = Math.round((pose.breathY || 0) * 0.65);
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const isBlink = !!pose.isBlink;
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;

    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };
    const n0 = pose.neck0 || { dx: 0, dy: 0 };
    const t0 = pose.tail0 || { dx: 0, dy: 0 };

    // 2. GÓC NHÌN THẲNG TỪ TRƯỚC (DOWN)
    if (dir === 'down') {
      const swayX = Math.round(n0.dx * 0.45);
      const stepL = Math.min(0, Math.round(legFar.y * 0.8));
      const stepR = Math.min(0, Math.round(legNear.y * 0.8));
      const slashY = Math.round(-ant * 4 + str * 5);

      // 2a. Thân lông vũ bụng tròn
      drawSteppedRows(ctx, 0, bobY, FRONT_BACK_BODY_ROWS, plumTones, { rimTop: true, rimRows: 2, ridgeCenter: true });
      // Mảng lông vai vàng hổ phách
      px(ctx, 25, 26 + bobY, 5, 4, goldTones.base);
      px(ctx, 26, 26 + bobY, 3, 1, goldTones.rimHighlight);
      px(ctx, 46, 26 + bobY, 5, 4, goldTones.base);
      px(ctx, 47, 26 + bobY, 3, 1, goldTones.rimHighlight);
      // Bụng kem ấm countershading
      px(ctx, 31, 32 + bobY, 14, 12, belly);
      px(ctx, 33, 43 + bobY, 10, 3, bellyShadow);

      // 2b. Hai chân cơ bắp chạm sát đáy y = 62
      drawSteppedRows(ctx, 27, stepL, FRONT_LEG_ROWS, plumTones, { rimTop: false });
      px(ctx, 27, 60 + stepL, 2, 3, clawBody);
      px(ctx, 30, 60 + stepL, 2, 3, clawEdge);
      px(ctx, 33, 60 + stepL, 2, 3, clawBody);

      drawSteppedRows(ctx, 42, stepR, FRONT_LEG_ROWS, plumTones, { rimTop: false });
      px(ctx, 42, 60 + stepR, 2, 3, clawBody);
      px(ctx, 45, 60 + stepR, 2, 3, clawEdge);
      px(ctx, 48, 60 + stepR, 2, 3, clawBody);

      // 2c. Đôi tay dài & 3 móng vuốt liềm xòe rộng hai bên sườn!
      // Tay trái
      px(ctx, 17, 29 + bobY + slashY, 8, 5, plumTones.base);
      px(ctx, 18, 29 + bobY + slashY, 6, 1, plumTones.rimHighlight);
      px(ctx, 16, 33 + bobY + slashY, 5, 4, goldTones.base); // Chùm lông khuỷu tay
      // 3 móng liềm bên trái vươn xuống sắc lẹm
      for (let k = 0; k < 3; k++) {
        const cx = 12 + k * 3;
        const cy = 36 + bobY + slashY;
        px(ctx, cx, cy, 2, 3, goldTones.base);
        px(ctx, cx - 1, cy + 3, 2, 5, clawBody);
        px(ctx, cx - 2, cy + 8, 2, 5, clawEdge);
      }

      // Tay phải
      px(ctx, 51, 29 + bobY + slashY, 8, 5, plumTones.base);
      px(ctx, 52, 29 + bobY + slashY, 6, 1, plumTones.rimHighlight);
      px(ctx, 55, 33 + bobY + slashY, 5, 4, goldTones.base);
      // 3 móng liềm bên phải vươn xuống sắc lẹm
      for (let k = 0; k < 3; k++) {
        const cx = 56 + k * 3;
        const cy = 36 + bobY + slashY;
        px(ctx, cx, cy, 2, 3, goldTones.base);
        px(ctx, cx + 1, cy + 3, 2, 5, clawBody);
        px(ctx, cx + 2, cy + 8, 2, 5, clawEdge);
      }

      // Vệt chém chữ X khi tung đòn Loạn Trảm Móng Liềm (0% shadowBlur)
      if (str > 0.35) {
        px(ctx, 15, 45, 16, 1, '#ffffff');
        px(ctx, 45, 45, 16, 1, '#ffffff');
        px(ctx, 19, 48, 38, 1, goldTones.rimHighlight);
      }

      // 2d. Cổ lông & đầu mỏ sừng ở tiền cảnh (khớp headOverlayRatio = 0.46)
      const neckOffX = Math.round(swayX + glanceX * 0.6);
      const neckOffY = Math.round(bobY + n0.dy * 0.45);
      drawSteppedRows(ctx, neckOffX, neckOffY, FRONT_NECK_ROWS, plumTones, { rimTop: false });
      px(ctx, 36 + neckOffX, 16 + neckOffY, 5, 10, belly);

      const headOffX = Math.round(neckOffX + glanceX * 0.9);
      const headOffY = Math.round(neckOffY + glanceY * 0.45);
      drawSteppedRows(ctx, headOffX, headOffY, FRONT_HEAD_ROWS, plumTones, { rimTop: true, rimRows: 2 });
      // Mào lông đỉnh đầu vàng rực
      const crestH = isMale ? 4 : 2;
      const crestY = Math.max(1, 5 - crestH + headOffY);
      px(ctx, 36 + headOffX, crestY, 5, crestH, goldTones.base);
      px(ctx, 37 + headOffX, crestY, 3, 1, elemGlow || goldTones.rimHighlight);

      if (isBlink) {
        px(ctx, 34 + headOffX, 9 + headOffY, 3, 1, pal.outline || '#0b0d12');
        px(ctx, 40 + headOffX, 9 + headOffY, 3, 1, pal.outline || '#0b0d12');
      } else if (isCute) {
        px(ctx, 34 + headOffX, 7 + headOffY, 3, 3, pal.eye || '#12141c');
        px(ctx, 34 + headOffX, 7 + headOffY, 1, 1, '#ffffff');
        px(ctx, 36 + headOffX, 9 + headOffY, 1, 1, '#dff4ff');
        px(ctx, 40 + headOffX, 7 + headOffY, 3, 3, pal.eye || '#12141c');
        px(ctx, 42 + headOffX, 7 + headOffY, 1, 1, '#ffffff');
        px(ctx, 40 + headOffX, 9 + headOffY, 1, 1, '#dff4ff');
      } else {
        px(ctx, 34 + headOffX, 8 + headOffY, 3, 2, '#ffe066');
        px(ctx, 35 + headOffX, 8 + headOffY, 1, 2, pal.eye || '#12141c');
        px(ctx, 40 + headOffX, 8 + headOffY, 3, 2, '#ffe066');
        px(ctx, 41 + headOffX, 8 + headOffY, 1, 2, pal.eye || '#12141c');
      }
      // Mỏ sừng sắc nét ở giữa
      px(ctx, 36 + headOffX, 11 + headOffY, 5, 3, beakCol);
      px(ctx, 37 + headOffX, 14 + headOffY, 3, 1, beakDark);
      return;
    }

    // 3. GÓC NHÌN TỪ SAU (UP)
    if (dir === 'up') {
      const swayX = Math.round(n0.dx * 0.45);
      const tailSwayX = Math.round(t0.dx * 1.1);
      const stepL = Math.min(0, Math.round(legFar.y * 0.8));
      const stepR = Math.min(0, Math.round(legNear.y * 0.8));

      // 3a. Móng liềm hai bên vươn ra ngoài vai
      px(ctx, 16, 30 + bobY, 7, 5, plumTones.farBase);
      px(ctx, 11, 35 + bobY, 4, 10, clawFarEdge);
      px(ctx, 14, 37 + bobY, 3, 9, clawFarBody);

      px(ctx, 53, 30 + bobY, 7, 5, plumTones.farBase);
      px(ctx, 61, 35 + bobY, 4, 10, clawFarEdge);
      px(ctx, 59, 37 + bobY, 3, 9, clawFarBody);

      // 3b. Cổ & đỉnh đầu mang mào lông (hậu cảnh)
      const neckOffX = Math.round(swayX + glanceX * 0.4);
      const neckOffY = Math.round(bobY + n0.dy * 0.4);
      drawSteppedRows(ctx, neckOffX, neckOffY, FRONT_NECK_ROWS, plumTones, { rimTop: true, rimRows: 2, ridgeCenter: true });
      drawSteppedRows(ctx, neckOffX, neckOffY, FRONT_HEAD_ROWS, plumTones, { rimTop: true, rimRows: 2 });
      const crestH = isMale ? 4 : 2;
      const crestY = Math.max(1, 5 - crestH + neckOffY);
      px(ctx, 36 + neckOffX, crestY, 5, crestH + 2, goldTones.base);
      px(ctx, 37 + neckOffX, crestY, 3, 1, elemGlow || goldTones.rimHighlight);

      // 3c. Lưng rộng phủ lông vũ (tâm lưng y = 33 -> yên cưỡi khóa giữa lưng, không trượt lên cổ)
      drawSteppedRows(ctx, 0, bobY, FRONT_BACK_BODY_ROWS, plumTones, { rimTop: true, rimRows: 3, ridgeCenter: true });
      px(ctx, 26, 27 + bobY, 5, 4, goldTones.base);
      px(ctx, 45, 27 + bobY, 5, 4, goldTones.base);
      px(ctx, 35, 25 + bobY, 6, 3, elemGlow || goldTones.rimHighlight);

      // 3d. Hai chân sau chạm sát đáy y = 62
      drawSteppedRows(ctx, 27, stepL, FRONT_LEG_ROWS, plumTones, { rimTop: false });
      px(ctx, 28, 60 + stepL, 6, 2, plumTones.deep);
      drawSteppedRows(ctx, 42, stepR, FRONT_LEG_ROWS, plumTones, { rimTop: false });
      px(ctx, 43, 60 + stepR, 6, 2, plumTones.deep);

      // 3e. Quạt lông đuôi vàng hổ phách ở tiền cảnh (khớp tailOverlayRatio = 0.34)
      for (let i = 0; i < BACK_TAIL_ROWS.length; i++) {
        const row = BACK_TAIL_ROWS[i];
        const y = row[0] + bobY;
        const x0 = row[1] + Math.round(tailSwayX * (i / BACK_TAIL_ROWS.length));
        const x1 = row[2] + Math.round(tailSwayX * (i / BACK_TAIL_ROWS.length));
        const w = x1 - x0 + 1;
        const isFan = i >= 6;
        px(ctx, x0, y, w, 1, isFan ? goldTones.base : plumTones.base);
        if (isFan && w >= 5) {
          px(ctx, x0 + 1, y, w - 2, 1, i >= 10 ? goldTones.rimHighlight : goldTones.base);
          px(ctx, x0, y, 1, 1, goldTones.midShadow);
          px(ctx, x1, y, 1, 1, goldTones.midShadow);
        }
      }
      return;
    }

    // 4. GÓC NGANG (RIGHT & LEFT — LEFT ĐỐI XỨNG GƯƠNG CHUẨN TỪ RIGHT)
    if (dir === 'left') {
      ctx.save();
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const tailLift = Math.round(t0.dy * 0.7 - str * 1.5);
    const atkX = Math.round(str * 4.5 - ant * 3.0 - rec * 1.5);
    const atkY = Math.round(-ant * 3.5 + str * 2.5);
    const neckOffX = Math.round(n0.dx * 0.5 + glanceX * 0.5 + atkX * 0.35);
    const neckOffY = Math.round(bobY + n0.dy * 0.5 + glanceY * 0.4 + atkY * 0.35);

    // 4a. CHÂN XA (TỐI HƠN 21%, LỆCH +5PX SO VỚI CHÂN GẦN — ĐÁY CHẠM y = 62)
    const farHipX = Math.round(34 + legFar.x * 0.65);
    const farFootX = Math.round(35 + legFar.x * 0.95);
    const farLiftY = Math.min(0, Math.round(legFar.y * 0.9));
    const farKneeY = bobY + Math.round(farLiftY * 0.45);
    drawSteppedCols(ctx, farHipX, farKneeY, SIDE_FAR_THIGH_COLS, plumTones, { far: true, rimTop: false, deepThick: 1 });
    drawSteppedCols(ctx, farFootX, farLiftY, SIDE_FAR_SHIN_COLS, plumTones, { far: true, rimTop: false, deepThick: 1 });
    px(ctx, farFootX, 60 + farLiftY, 6, 2, plumTones.farDeep);
    px(ctx, farFootX + 5, 60 + farLiftY, 3, 2, clawFarBody);
    px(ctx, farFootX + 3, 61 + farLiftY, 3, 1, clawFarEdge);

    // 4b. TAY XA + 3 MÓNG LIỀM XA (TỐI HƠN 21%, VƯƠN RA TRƯỚC LỆCH +5PX TẠO CHIỀU SÂU 2.5D)
    const farArmX = Math.min(46, 44 + Math.round(atkX * 0.7));
    const farArmY = 27 + bobY + Math.round(atkY * 0.9);
    px(ctx, farArmX, farArmY, 8, 4, plumTones.farBase);
    px(ctx, farArmX + 6, farArmY + 2, 6, 3, plumTones.farMidShadow);
    px(ctx, farArmX + 2, farArmY + 3, 5, 2, goldTones.farBase); // Lông khuỷu tay xa
    drawScytheClawsSide(ctx, farArmX + 11, farArmY + 3, str > 0.3 ? 1 : 0, true, clawFarEdge, clawFarBody, clawFarShadow, goldTones.farBase);

    // 4c. ĐUÔI NGẮN LÔNG VŨ + QUẠT LÔNG VÀNG HỔ PHÁCH
    drawSteppedCols(ctx, 0, bobY + tailLift, SIDE_TAIL_FAN_COLS, goldTones, { rimTop: true, rimThick: 2, deepThick: 1 });
    // Tỉa khía lông quạt đuôi
    px(ctx, 5, 36 + bobY + tailLift, 4, 1, goldTones.deep);
    px(ctx, 6, 39 + bobY + tailLift, 4, 1, goldTones.deep);
    drawSteppedCols(ctx, 0, bobY + Math.round(tailLift * 0.6), SIDE_TAIL_BASE_COLS, plumTones, { rimTop: true, rimThick: 1, deepThick: 2 });

    // 4d. THÂN ĐỨNG BỤNG TRÒN PHỦ LÔNG VŨ (4 SẮC ĐỘ & BỤNG COUNTERSHADING KEM ẤM)
    drawSteppedCols(ctx, 0, bobY, SIDE_TORSO_COLS, plumTones, { rimTop: true, rimThick: 2, deepThick: 2 });
    for (let i = 0; i < SIDE_BELLY_COLS.length; i++) {
      const bc = SIDE_BELLY_COLS[i];
      const bh = bc[2] - bc[1] + 1;
      px(ctx, bc[0], bc[1] + bobY, 1, Math.max(1, bh - 1), belly);
      px(ctx, bc[0], bc[2] + bobY, 1, 1, bellyShadow);
    }
    // Hoa văn lông vũ vai & hông vàng hổ phách đặc trưng
    px(ctx, 27, 26 + bobY, 5, 3, goldTones.midShadow);
    px(ctx, 28, 26 + bobY, 3, 2, goldTones.base);
    px(ctx, 34, 24 + bobY, 6, 3, goldTones.midShadow);
    px(ctx, 35, 24 + bobY, 4, 2, isMale ? goldTones.rimHighlight : goldTones.base);
    // Lớp lông xếp bậc trên sườn
    px(ctx, 25, 32 + bobY, 4, 2, plumTones.deep);
    px(ctx, 31, 31 + bobY, 4, 2, plumTones.deep);
    px(ctx, 37, 30 + bobY, 3, 2, plumTones.deep);
    if (elemGlow) {
      px(ctx, 29, 23 + bobY, 3, 1, elemGlow);
      px(ctx, 35, 22 + bobY, 3, 1, elemGlow);
    }

    // 4e. CHÂN GẦN CƠ BẮP (LỆCH -5PX SO VỚI CHÂN XA, ĐÁY CHẠM SÁT y = 62)
    const nearHipX = Math.round(28 + legNear.x * 0.65);
    const nearFootX = Math.round(29 + legNear.x * 0.95);
    const nearLiftY = Math.min(0, Math.round(legNear.y * 0.9));
    const nearKneeY = bobY + Math.round(nearLiftY * 0.45);
    drawSteppedCols(ctx, nearHipX, nearKneeY, SIDE_NEAR_THIGH_COLS, plumTones, { rimTop: true, rimThick: 2, deepThick: 2 });
    px(ctx, nearHipX + 2, 40 + nearKneeY, 3, 3, plumTones.rimHighlight);
    drawSteppedCols(ctx, nearFootX, nearLiftY, SIDE_NEAR_SHIN_COLS, plumTones, { rimTop: false, deepThick: 1 });
    // Bàn chân 3 ngón lớn + móng vuốt sắc chạm đáy y = 62
    px(ctx, nearFootX, 60 + nearLiftY, 7, 2, plumTones.midShadow);
    px(ctx, nearFootX, 61 + nearLiftY, 7, 1, plumTones.deep);
    px(ctx, nearFootX - 1, 61 + nearLiftY, 2, 1, clawBody);
    px(ctx, nearFootX + 4, 60 + nearLiftY, 3, 2, clawBody);
    px(ctx, nearFootX + 6, 60 + nearLiftY, 3, 2, clawEdge);

    // 4f. CỔ CHỮ S PHỦ BỜM LÔNG & ĐẦU MỎ SỪNG CÓ MÀO VÀNG RỰC
    drawSteppedCols(ctx, 36 + neckOffX, neckOffY, SIDE_NECK_COLS, plumTones, { rimTop: true, rimThick: 2, deepThick: 1 });
    // Cổ họng kem ấm
    for (let i = 0; i < 8; i++) {
      px(ctx, 40 + Math.round(i * 0.8) + neckOffX, 29 - Math.round(i * 1.5) + neckOffY, 2, 2, belly);
    }
    // Bờm lông gáy vàng hổ phách (Con Đực rậm nổi bật)
    const maneW = isMale ? 3 : 2;
    px(ctx, 37 + neckOffX, 17 + neckOffY, maneW, 3, goldTones.base);
    px(ctx, 39 + neckOffX, 13 + neckOffY, maneW, 3, elemGlow || goldTones.rimHighlight);

    // Đầu Therizinosaurus
    const hx = 45 + neckOffX;
    const hy = 5 + neckOffY;
    drawSteppedCols(ctx, hx, hy, SIDE_HEAD_COLS, plumTones, { rimTop: true, rimThick: 1, deepThick: 1 });
    // Mào lông đỉnh đầu vàng rực vươn ngược ra sau
    const crestLen = isMale ? 7 : 5;
    px(ctx, hx - 1, hy - 1, crestLen, 2, goldTones.base);
    px(ctx, hx, hy - 2, crestLen - 2, 1, elemGlow || goldTones.rimHighlight);
    // Mỏ sừng sắc gọn phía đầu mõm
    px(ctx, hx + 8, hy + 4, 4, 3, beakCol);
    px(ctx, hx + 9, hy + 6, 3, 1, beakDark);
    px(ctx, hx + 9, hy + 4, 1, 1, plumTones.deep); // Lỗ mũi

    if (isBlink) {
      px(ctx, hx + 4, hy + 4, 3, 1, pal.outline || '#0b0d12');
    } else if (isCute) {
      px(ctx, hx + 3, hy + 3, 3, 3, pal.eye || '#12141c');
      px(ctx, hx + 3, hy + 3, 1, 1, '#ffffff');
      px(ctx, hx + 5, hy + 5, 1, 1, '#dff4ff');
      px(ctx, hx + 2, hy + 6, 2, 1, '#e89ca0');
    } else {
      px(ctx, hx + 4, hy + 3, 3, 2, '#ffe066');
      px(ctx, hx + 5, hy + 3, 1, 2, pal.eye || '#12141c');
      px(ctx, hx + 4, hy + 3, 1, 1, '#ffffff');
      px(ctx, hx + 3, hy + 2, 4, 1, plumTones.rimHighlight);
    }

    // 4g. TAY GẦN CƠ BẮP + CHÙM LÔNG KHUỶU TAY + 3 MÓNG VUỐT LIỀM KHỔNG LỒ SẮC LẸM!
    const nearArmX = Math.min(45, 40 + Math.round(atkX * 0.85));
    const nearArmY = 29 + bobY + atkY;
    // Cánh tay trên & cẳng tay
    px(ctx, nearArmX, nearArmY, 9, 4, plumTones.base);
    px(ctx, nearArmX, nearArmY, 8, 1, plumTones.rimHighlight);
    px(ctx, nearArmX + 1, nearArmY + 3, 8, 1, plumTones.midShadow);
    // Chùm lông khuỷu tay vàng hổ phách rủ xuống
    px(ctx, nearArmX + 2, nearArmY + 4, 6, 3, goldTones.base);
    px(ctx, nearArmX + 3, nearArmY + 6, 4, 2, goldTones.midShadow);
    // Cổ tay nối sang 3 móng vuốt liềm
    px(ctx, nearArmX + 7, nearArmY + 2, 6, 4, plumTones.base);
    px(ctx, nearArmX + 8, nearArmY + 2, 5, 1, plumTones.rimHighlight);
    drawScytheClawsSide(ctx, nearArmX + 12, nearArmY + 3, str > 0.3 ? 1 : 0, false, clawEdge, clawBody, clawShadow, goldTones.base);

    // 3 vệt chém ánh liềm rực sắc khi strike (0% shadowBlur)
    if (str > 0.35) {
      const sx = Math.min(69, nearArmX + 21);
      px(ctx, sx, nearArmY - 2, 4, 1, '#ffffff');
      px(ctx, sx + 1, nearArmY + 2, 5, 1, '#ffffff');
      px(ctx, sx, nearArmY + 6, 4, 1, goldTones.rimHighlight);
    }

    if (dir === 'left') ctx.restore();
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 76x64
   * (Tuyệt đối không dùng ctx.shadowBlur hay getImageData mỗi frame)
   */
  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = pal.outline || '#0b0d12';
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.globalCompositeOperation = 'source-over';
    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    if (fAlpha > 0.01 || tf.isCorpse) {
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.drawImage(LIVE_OUT, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = tf.isCorpse ? '#090b10' : '#ffffff';
      LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

      LIVE_OUT_CTX.save();
      LIVE_OUT_CTX.globalAlpha = tf.isCorpse ? 0.34 : Math.min(0.90, fAlpha);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 0);
      LIVE_OUT_CTX.restore();
    }

    const yOff = (typeof tf.yOff === 'number') ? tf.yOff : ((tf.inWater ? 6 : 4) * tf.totalScale);
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH);
  }

  const THERIZINOSAURUS_MODEL = {
    id: 'therizinosaurus',
    name: 'Therizinosaurus',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 114,
    displayH: 96,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile cho khủng long móng liềm Tier 3
    touchRadius: 52,

    // Z-Order 4 hướng: down -> cổ lông & đầu mỏ đè trước mũi yên; up -> quạt lông đuôi đè sau lưng người cưỡi
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.34,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với lưới 76x64 -> 114x96
    headAnchor: {
      down:  { x: 0,   y: -71 },
      up:    { x: 0,   y: -71 },
      left:  { x: -15, y: -71 },
      right: { x: 15,  y: -71 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -42 },
      up:    { x: 0,  y: -35 },
      left:  { x: 8,  y: -44 },
      right: { x: -8, y: -44 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -42 },
      up:    { x: 0,  y: -35 },
      left:  { x: 8,  y: -44 },
      right: { x: -8, y: -44 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -63 },
      up:    { x: 0,   y: -74 },
      left:  { x: -27, y: -66 },
      right: { x: 27,  y: -66 }
    },
    muzzleAnchor: {
      down:  { x: 0,   y: -60 },
      up:    { x: 0,   y: -77 },
      left:  { x: -30, y: -66 },
      right: { x: 30,  y: -66 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay, footGap & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
      const stride = isWalkA ? 3.5 : isWalkB ? -3.5 : 0;

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        isBaby: !!(pal && pal.formKey === 'juv'),
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -0.9 : (isBlink ? 0.8 : 0),
        glanceX: 0,
        glanceY: 0,
        neck0: { dx: isWalkA ? 0.6 : isWalkB ? -0.6 : 0, dy: isBlink ? 0.5 : 0 },
        tail0: { dx: isWalkA ? -1.0 : isWalkB ? 1.0 : 0, dy: isWalkA ? -0.8 : isWalkB ? 0.8 : 0 },
        legFar:  { x: -stride * 0.85, y: isWalkB ? -2.6 : 0 },
        legNear: { x: stride * 0.85,  y: isWalkA ? -2.6 : 0 }
      };
      renderTherizinoPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với đôi tay 3 móng liềm chém xé gió & nhịp bước 2 chân (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const neckSegs = org.neckSegments || [];
      const tailSegs = org.tailSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const pose = {
        isKO: tf.isKO || tf.isCorpse,
        isBlink: !!(org.blink && org.blink.isBlinking),
        isAtk: tf.isAttacking,
        isBaby: !!tf.isBaby,
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        legFar:  limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderTherizinoPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[THERIZINOSAURUS_MODEL.id] = THERIZINOSAURUS_MODEL;
})();
