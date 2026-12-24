/**
 * Đường dẫn lưu file: data/models/model_diplodocus.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #53 (Đợt Thú Mới #51 -> #64)
 * Loài: Diplodocus (id: 'diplodocus') — Hệ Cạn | Tier 3 Agile Whip-Tail Sauropod (HP 1450, SPD 112, Quật Đuôi Roi Đẩy Lùi)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung trường mình siêu ngang 96x64 (displayW: 174, displayH: 116 — tỷ lệ pixel vuông 1:1 sắc nét, dáng cầu treo thanh thoát),
 *   weightClass 'heavy', limbCount 4, Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas 96x64
 *   tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur, imageSmoothingEnabled = false).
 * - Giải phẫu chuẩn Diplodocus (Khác biệt rõ rệt với Brontosaurus & Brachiosaurus):
 *   + Thân thon linh hoạt kiểu cầu treo, hông sau hơi cao hơn vai trước; 4 chân mảnh khỏe bước sải dài tốc độ cao.
 *   + Cổ vươn dài thấp về phía trước (~18-22°) nối liền hộp sọ thon dài kiểu đầu ngựa; đuôi roi 4 đốt siêu dài mảnh
 *     vung quật tạo vệt xé gió sắc nét khi tấn công (Quật Đuôi Roi Đẩy Lùi).
 *   + Hàng gai sừng tam giác nhỏ màu bạc hà-kem (#cfe5d8) chạy liên tục dọc sống cổ, sống lưng tới giữa đuôi roi;
 *     hoa văn sọc sóng biển chéo độc bản trên nền xanh xám đại dương (#5a828c) & bụng countershading kem mát.
 *   + Góc ngang (right / left): thấy rõ cả 4 chân, 2 chân phía xa tối hơn 21% và đặt lệch bước 5px so với 2 chân gần;
 *     đáy 4 bàn chân chạm sát đáy khung vẽ (y = 62, viền 1px tại y = 63 -> 0px bay lơ lửng).
 *   + Con Đực (♂) hàng gai lưng sắc nổi & viền cổ đậm uy phong; Con Cái (♀) dáng thon mềm mại;
 *     Thú Non (isBaby) mắt to long lanh 2 đốm sáng & má ửng dễ thương.
 * - Khóa cứng anchor 4 hướng (headAnchor, spineAnchor, saddleAnchor, mouthAnchor, muzzleAnchor), headOverlayRatio 0.52
 *   (hướng down: cổ dài vươn trước & đầu đè trước mũi yên), tailOverlayRatio 0.38 (hướng up: đuôi roi đè sau lưng người cưỡi).
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 96x64 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 96;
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
    if (typeof hex !== 'string' || hex.charAt(0) !== '#') return hex || '#1a282e';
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
    if (typeof hex !== 'string' || hex.charAt(0) !== '#') return hex || '#dff2ec';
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
   * viền sáng lưng (rimHighlight) -> nền (base) -> bóng vừa (midShadow) -> bóng sâu (deep).
   * Khi opts.far = true, tự động chuyển sang bộ 4 sắc độ chi xa tối hơn 21%.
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
   * với 4 sắc độ thể tích (bo trụ 2.5D rõ chiều sâu hai bên hông + sống lưng nổi sáng).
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

  // ========= BẢNG HÌNH KHỐI BẬC PIXEL CHÉO CỐ ĐỊNH (96x64, 0 CẤP PHÁT MỖI FRAME) =========

  // --- GÓC NGANG (RIGHT): ĐUÔI ROI SIÊU DÀI 4 ĐỐT MẢNH NHƯ ROI DA (x = 1..34, y = 26..37) ---
  const SIDE_TAIL_TIP_COLS = [
    [1, 34, 34], [2, 33, 34], [3, 33, 34], [4, 33, 35],
    [5, 32, 35], [6, 32, 35], [7, 32, 35], [8, 31, 35]
  ];
  const SIDE_TAIL_MID2_COLS = [
    [9, 31, 35], [10, 31, 35], [11, 30, 35], [12, 30, 35],
    [13, 30, 35], [14, 29, 35], [15, 29, 36], [16, 29, 36]
  ];
  const SIDE_TAIL_MID1_COLS = [
    [17, 28, 36], [18, 28, 36], [19, 28, 36], [20, 27, 36],
    [21, 27, 36], [22, 27, 36], [23, 26, 36], [24, 26, 37]
  ];
  const SIDE_TAIL_BASE_COLS = [
    [25, 26, 37], [26, 25, 37], [27, 25, 37], [28, 25, 38],
    [29, 24, 38], [30, 24, 38], [31, 24, 39], [32, 23, 39],
    [33, 23, 40], [34, 23, 40]
  ];

  // --- GÓC NGANG (RIGHT): THÂN CẦU TREO THON KHỎE (HÔNG HƠI CAO HƠN VAI, x = 33..60, y = 22..44) ---
  const SIDE_TORSO_COLS = [
    [33, 23, 40], [34, 23, 41], [35, 23, 41], [36, 22, 42],
    [37, 22, 42], [38, 22, 43], [39, 22, 43], [40, 22, 43],
    [41, 22, 43], [42, 23, 44], [43, 23, 44], [44, 23, 44],
    [45, 23, 44], [46, 24, 44], [47, 24, 44], [48, 24, 44],
    [49, 24, 44], [50, 25, 44], [51, 25, 44], [52, 25, 43],
    [53, 25, 43], [54, 26, 43], [55, 26, 42], [56, 26, 42],
    [57, 27, 41], [58, 27, 40], [59, 28, 39], [60, 28, 38]
  ];

  // Bụng countershading kem bạc hà uốn mảnh theo thân thon
  const SIDE_BELLY_COLS = [
    [37, 40, 42], [38, 40, 43], [39, 40, 43], [40, 40, 43],
    [41, 40, 43], [42, 40, 44], [43, 40, 44], [44, 40, 44],
    [45, 40, 44], [46, 40, 44], [47, 40, 44], [48, 40, 44],
    [49, 40, 44], [50, 40, 44], [51, 40, 44], [52, 40, 43],
    [53, 40, 43], [54, 39, 43], [55, 39, 42], [56, 38, 42],
    [57, 37, 41], [58, 36, 40], [59, 35, 39]
  ];

  // --- GÓC NGANG (RIGHT): 4 CHÂN THANH KHỎE SẢI DÀI (ĐÁY CHẠM SÁT y = 62) ---
  const SIDE_REAR_THIGH_COLS = [
    [0, 34, 46], [1, 33, 48], [2, 32, 49], [3, 32, 50],
    [4, 32, 50], [5, 33, 49], [6, 34, 48], [7, 36, 46]
  ];
  const SIDE_REAR_SHIN_COLS = [
    [0, 48, 61], [1, 47, 62], [2, 47, 62], [3, 47, 62],
    [4, 47, 62], [5, 48, 62], [6, 51, 62]
  ];

  const SIDE_FAR_REAR_THIGH_COLS = [
    [0, 35, 46], [1, 34, 48], [2, 34, 49], [3, 34, 49],
    [4, 35, 48], [5, 36, 46]
  ];
  const SIDE_FAR_REAR_SHIN_COLS = [
    [0, 48, 61], [1, 48, 62], [2, 48, 62], [3, 48, 62],
    [4, 49, 62], [5, 51, 62]
  ];

  const SIDE_FRONT_SHOULDER_COLS = [
    [0, 36, 47], [1, 35, 49], [2, 35, 50], [3, 35, 50],
    [4, 35, 50], [5, 36, 49], [6, 37, 47]
  ];
  const SIDE_FRONT_SHIN_COLS = [
    [0, 49, 61], [1, 48, 62], [2, 48, 62], [3, 48, 62],
    [4, 48, 62], [5, 50, 62]
  ];

  const SIDE_FAR_FRONT_SHOULDER_COLS = [
    [0, 37, 47], [1, 36, 49], [2, 36, 49], [3, 36, 49],
    [4, 37, 48], [5, 38, 46]
  ];
  const SIDE_FAR_FRONT_SHIN_COLS = [
    [0, 49, 61], [1, 49, 62], [2, 49, 62], [3, 49, 62],
    [4, 50, 62]
  ];

  // --- GÓC NGANG (RIGHT): CỔ VƯƠN DÀI THẤP VỀ TRƯỚC 3 ĐỐT (~20°, x = 58..84, y = 16..39) ---
  const SIDE_NECK_BASE_COLS = [
    [0, 27, 38], [1, 26, 38], [2, 26, 37], [3, 25, 36],
    [4, 25, 36], [5, 24, 35], [6, 24, 34], [7, 23, 34],
    [8, 23, 33], [9, 22, 32]
  ];
  const SIDE_NECK_MID_COLS = [
    [0, 22, 32], [1, 21, 31], [2, 21, 30], [3, 20, 29],
    [4, 20, 29], [5, 19, 28], [6, 19, 27], [7, 18, 26],
    [8, 18, 26], [9, 17, 25]
  ];
  const SIDE_NECK_TOP_COLS = [
    [0, 17, 25], [1, 17, 24], [2, 16, 23], [3, 16, 23],
    [4, 16, 22], [5, 15, 22], [6, 15, 21], [7, 15, 21]
  ];

  // --- GÓC NGANG (RIGHT): ĐẦU DIPLODOCUS THON DÀI MÕM DẸT KIỂU ĐẦU NGỰA (13x9) ---
  const SIDE_HEAD_COLS = [
    [0, 1, 7], [1, 1, 7], [2, 0, 8], [3, 0, 8],
    [4, 0, 8], [5, 1, 8], [6, 2, 8], [7, 2, 8],
    [8, 3, 8], [9, 3, 8], [10, 4, 8], [11, 4, 8],
    [12, 5, 7]
  ];

  // --- GÓC NHÌN TRƯỚC (DOWN) & SAU (UP) — TÁCH LỚP CHIỀU SÂU 2.5D (TÂM x = 48) ---
  const FRONT_BACK_DOME_ROWS = [
    [22, 41, 55], [23, 38, 58], [24, 36, 60], [25, 34, 62],
    [26, 33, 63], [27, 32, 64], [28, 31, 65], [29, 30, 66],
    [30, 30, 66], [31, 29, 67], [32, 29, 67], [33, 29, 67],
    [34, 29, 67], [35, 30, 66], [36, 30, 66], [37, 31, 65],
    [38, 32, 64], [39, 33, 63], [40, 34, 62], [41, 35, 61],
    [42, 37, 59], [43, 39, 57], [44, 41, 55], [45, 43, 53]
  ];

  // Cổ thon vươn thẳng (down: tiền cảnh đè mũi yên; up: hậu cảnh sau vai)
  const FRONT_NECK_ROWS = [
    [17, 45, 51], [18, 45, 51], [19, 44, 52], [20, 44, 52],
    [21, 44, 52], [22, 43, 53], [23, 43, 53], [24, 43, 53],
    [25, 42, 54], [26, 42, 54], [27, 42, 54], [28, 42, 54],
    [29, 41, 55], [30, 41, 55], [31, 41, 55], [32, 42, 54],
    [33, 43, 53], [34, 44, 52]
  ];

  // Đầu nhìn thẳng (down, y = 9..19, tâm x = 48)
  const FRONT_HEAD_ROWS = [
    [9, 45, 51],  [10, 44, 52], [11, 43, 53], [12, 42, 54],
    [13, 42, 54], [14, 43, 53], [15, 43, 53], [16, 44, 52],
    [17, 44, 52], [18, 45, 51]
  ];

  // Đầu nhìn từ sau (up, y = 8..17, tâm x = 48)
  const BACK_HEAD_ROWS = [
    [8, 45, 51],  [9, 44, 52],  [10, 44, 52], [11, 43, 53],
    [12, 43, 53], [13, 44, 52], [14, 44, 52], [15, 45, 51],
    [16, 45, 51]
  ];

  // Chân thanh khỏe nhìn thẳng (chân gần chạm đáy y = 62; chân xa gọn hơn 2px)
  const FRONT_NEAR_LEG_ROWS = [
    [40, 0, 8], [41, 0, 8], [42, 0, 8], [43, 0, 8],
    [44, 1, 7], [45, 1, 7], [46, 1, 7], [47, 1, 7],
    [48, 1, 7], [49, 1, 7], [50, 1, 7], [51, 1, 7],
    [52, 1, 7], [53, 1, 7], [54, 1, 7], [55, 1, 7],
    [56, 1, 7], [57, 0, 8], [58, 0, 8], [59, 0, 8],
    [60, 0, 8], [61, 0, 8], [62, 1, 7]
  ];

  const FRONT_FAR_LEG_ROWS = [
    [41, 0, 6], [42, 0, 6], [43, 0, 6], [44, 1, 5],
    [45, 1, 5], [46, 1, 5], [47, 1, 5], [48, 1, 5],
    [49, 1, 5], [50, 1, 5], [51, 1, 5], [52, 1, 5],
    [53, 1, 5], [54, 1, 5], [55, 1, 5], [56, 1, 5],
    [57, 0, 6], [58, 0, 6], [59, 0, 6], [60, 1, 5]
  ];

  // Đuôi roi nhìn từ sau (up: gốc hông y = 39..47, vuốt cong mảnh dài xuống y = 61)
  const BACK_TAIL_ROWS = [
    [39, 43, 53], [40, 43, 53], [41, 44, 52], [42, 44, 52],
    [43, 44, 52], [44, 45, 51], [45, 45, 51], [46, 45, 51],
    [47, 46, 51], [48, 46, 51], [49, 47, 51], [50, 47, 51],
    [51, 48, 52], [52, 48, 52], [53, 49, 52], [54, 49, 52],
    [55, 50, 53], [56, 51, 53], [57, 51, 53], [58, 52, 54],
    [59, 53, 54], [60, 54, 55], [61, 55, 55]
  ];

  // --- DÁNG NGỦ / BẤT TỈNH (KO_DOWN) GÓC NGANG (y = 40..62) ---
  const KO_TORSO_COLS = [
    [28, 47, 59], [29, 46, 60], [30, 45, 61], [31, 44, 61],
    [32, 43, 62], [33, 42, 62], [34, 42, 62], [35, 41, 62],
    [36, 41, 62], [37, 41, 62], [38, 40, 62], [39, 40, 62],
    [40, 40, 62], [41, 40, 62], [42, 40, 62], [43, 41, 62],
    [44, 41, 62], [45, 41, 62], [46, 42, 62], [47, 42, 62],
    [48, 43, 62], [49, 43, 62], [50, 44, 62], [51, 45, 62],
    [52, 46, 62], [53, 47, 62], [54, 48, 62], [55, 49, 61],
    [56, 51, 61], [57, 53, 60]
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
   * Vẽ trọn vẹn tư thế Diplodocus cho cả Pre-baked Sheet (drawFrame) và Live 120-240FPS+ (drawLive)
   */
  function renderDiplodocusPose(ctx, dir, pose, pal, shading) {
    const farFn = (shading && typeof shading.farLimbColor === 'function')
      ? (c) => shading.farLimbColor(c, 0.21)
      : (c) => darkenHex(c, 0.21);

    const hideTones = buildFourTones(
      pal.base || '#5a828c',
      pal.midShadow || pal.dark || '#3b5963',
      pal.deepShadow || pal.deep || '#22363e',
      pal.rimHighlight || pal.light || '#8cb5bf',
      shading
    );

    const accentBase = pal.accent || '#cfe5d8';
    const spineTones = buildFourTones(
      accentBase,
      pal.accentDark || darkenHex(accentBase, 0.26),
      darkenHex(accentBase, 0.45),
      pal.accentLight || lightenHex(accentBase, 0.22),
      shading
    );

    const belly = pal.belly || '#e3f0ea';
    const bellyShadow = darkenHex(belly, 0.22);
    const nail = '#dce6e1';
    const nailShadow = '#99a8a3';
    const nailFar = farFn(nail);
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

      // Đuôi roi mảnh duỗi sát đất (x = 2..29)
      for (let i = 0; i < 27; i++) {
        const tx = 2 + i;
        const h = Math.max(1, Math.round(1 + (i / 27) * 7));
        const ty = 62 - h;
        px(ctx, tx, ty, 1, 1, hideTones.rimHighlight);
        if (h > 2) px(ctx, tx, ty + 1, 1, h - 2, hideTones.base);
        px(ctx, tx, 61, 1, 1, hideTones.deep);
      }

      // Thân cầu treo nằm nghỉ chạm đáy y = 62
      drawSteppedCols(ctx, 0, br, KO_TORSO_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
      // Sọc sóng biển chéo trên thân
      px(ctx, 35, 44 + br, 2, 6, hideTones.deep);
      px(ctx, 37, 45 + br, 2, 5, spineTones.base);
      px(ctx, 43, 43 + br, 2, 6, hideTones.deep);
      px(ctx, 45, 44 + br, 2, 5, spineTones.base);

      // Chân gập gọn chạm đáy y = 62
      px(ctx, 33, 56, 8, 6, hideTones.midShadow);
      px(ctx, 33, 56, 7, 2, hideTones.base);
      px(ctx, 39, 59, 3, 3, nail);

      px(ctx, 48, 55, 8, 7, hideTones.midShadow);
      px(ctx, 48, 55, 7, 2, hideTones.base);
      px(ctx, 54, 59, 3, 3, nail);

      // Cổ thon duỗi sát mặt đất về trước (x = 56..81)
      for (let i = 0; i < 25; i++) {
        const nx = 56 + i;
        const ny = Math.round(52 + Math.sin((i / 24) * Math.PI) * 3) + br;
        const nh = Math.max(4, Math.round(8 - (i / 24) * 3));
        px(ctx, nx, ny, 1, 1, hideTones.rimHighlight);
        px(ctx, nx, ny + 1, 1, Math.max(1, nh - 3), hideTones.base);
        px(ctx, nx, ny + nh - 2, 1, 1, hideTones.midShadow);
        px(ctx, nx, ny + nh - 1, 1, 1, belly);
      }

      // Đầu thon đặt trên đất (y = 54..62), mắt nhắm
      drawSteppedCols(ctx, 80, 54 + br, SIDE_HEAD_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
      px(ctx, 84, 57 + br, 3, 1, pal.outline || '#0b0d12');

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

    // 4 chân: FL (far front), BR (near rear), FR (near front), BL (far rear)
    const legFL = pose.legFL || { x: 0, y: 0 };
    const legBR = pose.legBR || { x: 0, y: 0 };
    const legFR = pose.legFR || { x: 0, y: 0 };
    const legBL = pose.legBL || { x: 0, y: 0 };

    const n0 = pose.neck0 || { dx: 0, dy: 0 };
    const n1 = pose.neck1 || { dx: 0, dy: 0 };
    const n2 = pose.neck2 || { dx: 0, dy: 0 };
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const t2 = pose.tail2 || { dx: 0, dy: 0 };
    const t3 = pose.tail3 || { dx: 0, dy: 0 };

    // 2. GÓC NHÌN THẲNG TỪ TRƯỚC (DOWN)
    if (dir === 'down') {
      const swayX = Math.round(n0.dx * 0.5 + (str - ant) * 1.5);
      const stepFL = Math.min(0, Math.round(legFL.y * 0.8));
      const stepFR = Math.min(0, Math.round(legFR.y * 0.8));
      const rearStepL = Math.min(0, Math.round(legBL.y * 0.7));
      const rearStepR = Math.min(0, Math.round(legBR.y * 0.7));

      // 2a. Chân sau bên xa (tối hơn 21%)
      drawSteppedRows(ctx, 29, bobY + rearStepL, FRONT_FAR_LEG_ROWS, hideTones, { far: true, rimTop: false });
      px(ctx, 30, 58 + bobY + rearStepL, 2, 2, nailFar);
      px(ctx, 33, 58 + bobY + rearStepL, 2, 2, nailFar);

      drawSteppedRows(ctx, 61, bobY + rearStepR, FRONT_FAR_LEG_ROWS, hideTones, { far: true, rimTop: false });
      px(ctx, 62, 58 + bobY + rearStepR, 2, 2, nailFar);
      px(ctx, 65, 58 + bobY + rearStepR, 2, 2, nailFar);

      // 2b. Thân thon khỏe nhìn trực diện
      drawSteppedRows(ctx, 0, bobY, FRONT_BACK_DOME_ROWS, hideTones, { rimTop: true, rimRows: 2, ridgeCenter: true });
      // Sọc sóng biển hai bên vai
      px(ctx, 33, 27 + bobY, 3, 4, spineTones.base);
      px(ctx, 60, 27 + bobY, 3, 4, spineTones.base);
      // Ức ngực countershading kem bạc hà
      px(ctx, 40, 35 + bobY, 16, 8, belly);
      px(ctx, 42, 42 + bobY, 12, 2, bellyShadow);

      // 2c. Hai chân trước thanh khỏe (đáy chạm sát y = 62)
      drawSteppedRows(ctx, 34, stepFL, FRONT_NEAR_LEG_ROWS, hideTones, { rimTop: false });
      px(ctx, 35, 60 + stepFL, 2, 2, nail);
      px(ctx, 38, 60 + stepFL, 2, 2, nail);
      px(ctx, 40, 60 + stepFL, 2, 2, nail);
      px(ctx, 35, 62 + stepFL, 7, 1, nailShadow);

      drawSteppedRows(ctx, 54, stepFR, FRONT_NEAR_LEG_ROWS, hideTones, { rimTop: false });
      px(ctx, 55, 60 + stepFR, 2, 2, nail);
      px(ctx, 58, 60 + stepFR, 2, 2, nail);
      px(ctx, 60, 60 + stepFR, 2, 2, nail);
      px(ctx, 55, 62 + stepFR, 7, 1, nailShadow);

      // 2d. Cổ thon vươn ra trước (đè mũi yên khi headOverlayRatio = 0.52)
      const neckOffX = Math.round(swayX + glanceX * 0.6);
      const neckOffY = Math.round(bobY + n1.dy * 0.5 + (str ? 2 : 0));
      drawSteppedRows(ctx, neckOffX, neckOffY, FRONT_NECK_ROWS, hideTones, { rimTop: false, ridgeCenter: false });
      for (let ny = 18; ny <= 32; ny++) {
        const hw = ny < 24 ? 1 : 2;
        px(ctx, 48 - hw + neckOffX, ny + neckOffY, hw * 2 + 1, 1, ny > 30 ? bellyShadow : belly);
      }

      // 2e. Đầu thon nhìn thẳng
      const headOffX = Math.round(neckOffX + glanceX * 0.9 + n2.dx * 0.5);
      const headOffY = Math.round(neckOffY + glanceY * 0.5 + (str ? 1 : 0));
      drawSteppedRows(ctx, headOffX, headOffY, FRONT_HEAD_ROWS, hideTones, { rimTop: true, rimRows: 2 });
      // Mào gai mảnh giữa trán
      px(ctx, 47 + headOffX, 8 + headOffY, 3, 2, elemGlow || spineTones.rimHighlight);

      if (isBlink) {
        px(ctx, 43 + headOffX, 13 + headOffY, 3, 1, pal.outline || '#0b0d12');
        px(ctx, 51 + headOffX, 13 + headOffY, 3, 1, pal.outline || '#0b0d12');
      } else if (isCute) {
        px(ctx, 43 + headOffX, 11 + headOffY, 3, 3, pal.eye || '#12141c');
        px(ctx, 43 + headOffX, 11 + headOffY, 1, 1, '#ffffff');
        px(ctx, 45 + headOffX, 13 + headOffY, 1, 1, '#dff4ff');
        px(ctx, 51 + headOffX, 11 + headOffY, 3, 3, pal.eye || '#12141c');
        px(ctx, 53 + headOffX, 11 + headOffY, 1, 1, '#ffffff');
        px(ctx, 51 + headOffX, 13 + headOffY, 1, 1, '#dff4ff');
      } else {
        px(ctx, 43 + headOffX, 12 + headOffY, 3, 2, pal.eyeWhite || '#f8fafc');
        px(ctx, 44 + headOffX, 12 + headOffY, 2, 2, pal.eye || '#12141c');
        px(ctx, 44 + headOffX, 12 + headOffY, 1, 1, '#ffffff');
        px(ctx, 51 + headOffX, 12 + headOffY, 3, 2, pal.eyeWhite || '#f8fafc');
        px(ctx, 51 + headOffX, 12 + headOffY, 2, 2, pal.eye || '#12141c');
        px(ctx, 52 + headOffX, 12 + headOffY, 1, 1, '#ffffff');
      }
      px(ctx, 46 + headOffX, 15 + headOffY, 1, 1, hideTones.deep);
      px(ctx, 50 + headOffX, 15 + headOffY, 1, 1, hideTones.deep);
      px(ctx, 45 + headOffX, 17 + headOffY, 7, 1, hideTones.midShadow);
      return;
    }

    // 3. GÓC NHÌN TỪ SAU (UP)
    if (dir === 'up') {
      const swayX = Math.round(n0.dx * 0.45);
      const tailWhipX = Math.round((t2.dx * 1.5) + (str * 10 - ant * 7));
      const stepFL = Math.min(0, Math.round(legFL.y * 0.7));
      const stepFR = Math.min(0, Math.round(legFR.y * 0.7));
      const stepBL = Math.min(0, Math.round(legBL.y * 0.8));
      const stepBR = Math.min(0, Math.round(legBR.y * 0.8));

      // 3a. Cổ & gáy vươn phía trước (hậu cảnh)
      const neckOffX = Math.round(swayX + glanceX * 0.5);
      const neckOffY = Math.round(bobY + n1.dy * 0.5);
      drawSteppedRows(ctx, neckOffX, neckOffY, FRONT_NECK_ROWS, hideTones, { rimTop: true, rimRows: 2, ridgeCenter: true });
      drawSteppedRows(ctx, neckOffX, neckOffY, BACK_HEAD_ROWS, hideTones, { rimTop: true, rimRows: 2 });
      // Hàng gai tam giác bạc hà chạy dọc sống gáy
      for (let sy = 11; sy <= 23; sy += 3) {
        const sw = isMale ? 3 : 2;
        px(ctx, 48 - Math.floor(sw / 2) + neckOffX, sy + neckOffY, sw, 2, spineTones.base);
        px(ctx, 48 - Math.floor(sw / 2) + neckOffX, sy + neckOffY, sw, 1, elemGlow || spineTones.rimHighlight);
      }

      // 3b. Hai chân trước bên xa (tối hơn 21%)
      drawSteppedRows(ctx, 29, bobY + stepFL, FRONT_FAR_LEG_ROWS, hideTones, { far: true, rimTop: false });
      drawSteppedRows(ctx, 61, bobY + stepFR, FRONT_FAR_LEG_ROWS, hideTones, { far: true, rimTop: false });

      // 3c. Vòm lưng thon nhìn từ sau (tâm lưng y = 35 -> vị trí yên cưỡi chuẩn giữa lưng, không đội lên cổ)
      drawSteppedRows(ctx, 0, bobY, FRONT_BACK_DOME_ROWS, hideTones, { rimTop: true, rimRows: 2, ridgeCenter: true });
      px(ctx, 34, 28 + bobY, 4, 3, spineTones.midShadow);
      px(ctx, 58, 28 + bobY, 4, 3, spineTones.midShadow);
      px(ctx, 36, 35 + bobY, 3, 3, hideTones.deep);
      px(ctx, 57, 35 + bobY, 3, 3, hideTones.deep);
      for (let by = 25; by <= 38; by += 4) {
        px(ctx, 47, by + bobY, 3, 2, spineTones.base);
        px(ctx, 47, by + bobY, 3, 1, elemGlow || spineTones.rimHighlight);
      }

      // 3d. Hai chân sau gần (đáy chạm sát y = 62)
      drawSteppedRows(ctx, 34, stepBL, FRONT_NEAR_LEG_ROWS, hideTones, { rimTop: false });
      px(ctx, 35, 60 + stepBL, 7, 2, hideTones.deep);
      drawSteppedRows(ctx, 54, stepBR, FRONT_NEAR_LEG_ROWS, hideTones, { rimTop: false });
      px(ctx, 55, 60 + stepBR, 7, 2, hideTones.deep);

      // 3e. Đuôi roi siêu mảnh vung mạnh ở tiền cảnh (khớp tailOverlayRatio 0.38)
      for (let i = 0; i < BACK_TAIL_ROWS.length; i++) {
        const row = BACK_TAIL_ROWS[i];
        const ratio = i / BACK_TAIL_ROWS.length;
        const shiftX = Math.round(tailWhipX * ratio * ratio);
        const y = row[0] + bobY;
        const x0 = Math.max(2, Math.min(93, row[1] + shiftX));
        const x1 = Math.max(x0, Math.min(94, row[2] + shiftX));
        const w = x1 - x0 + 1;
        px(ctx, x0, y, w, 1, i > 16 ? hideTones.midShadow : hideTones.base);
        if (w >= 4) {
          px(ctx, x0, y, 1, 1, hideTones.deep);
          px(ctx, x1, y, 1, 1, hideTones.deep);
          px(ctx, x0 + Math.floor(w / 2), y, 1, 1, spineTones.rimHighlight);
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

    // Biên độ quật đuôi roi cực mạnh & uyển chuyển khi đánh (tail_whip)
    const whipLift0 = Math.round(t0.dy * 0.65 - ant * 2.5 + str * 2.2);
    const whipLift1 = Math.round(t1.dy * 1.0 - ant * 5.0 + str * 3.8);
    const whipLift2 = Math.round(t2.dy * 1.35 - ant * 8.0 + str * 5.5);
    const whipLift3 = Math.round(t3.dy * 1.7 - ant * 11.0 + str * 7.0);
    const whipShiftX = Math.max(0, Math.round(str * 3.5 - ant * 1.5 - rec * 1.0));

    const neckShiftX = Math.round(n0.dx * 0.5 + glanceX * 0.5 + str * 1.5 - ant * 1.2);
    const neckShiftY = Math.round(bobY + n0.dy * 0.5 + glanceY * 0.4 - ant * 1.0 + str * 1.0);
    const midNeckX = Math.round(neckShiftX + n1.dx * 0.65 + glanceX * 0.6);
    const midNeckY = Math.round(neckShiftY + n1.dy * 0.65 + glanceY * 0.5);
    const topNeckX = Math.max(-3, Math.min(2, Math.round(midNeckX + n2.dx * 0.75 + glanceX * 0.8)));
    const topNeckY = Math.max(-2, Math.min(4, Math.round(midNeckY + n2.dy * 0.75 + glanceY * 0.5)));

    // 4a. HAI CHÂN BÊN XA (TỐI HƠN 21% VÀ ĐẶT LỆCH +5PX SO VỚI HAI CHÂN GẦN)
    const farRearHipX = Math.round(41 + legBL.x * 0.6);
    const farRearFootX = Math.round(42 + legBL.x * 0.9);
    const farRearLiftY = Math.min(0, Math.round(legBL.y * 0.9));
    const farRearKneeY = bobY + Math.round(farRearLiftY * 0.45);
    drawSteppedCols(ctx, farRearHipX, farRearKneeY, SIDE_FAR_REAR_THIGH_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    drawSteppedCols(ctx, farRearFootX, farRearLiftY, SIDE_FAR_REAR_SHIN_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    px(ctx, farRearFootX + 4, 60 + farRearLiftY, 2, 2, nailFar);
    px(ctx, farRearFootX + 2, 61 + farRearLiftY, 2, 1, nailFar);

    const farFrontShX = Math.round(57 + legFL.x * 0.6);
    const farFrontFootX = Math.round(58 + legFL.x * 0.9);
    const farFrontLiftY = Math.min(0, Math.round(legFL.y * 0.9));
    const farFrontKneeY = bobY + Math.round(farFrontLiftY * 0.45);
    drawSteppedCols(ctx, farFrontShX, farFrontKneeY, SIDE_FAR_FRONT_SHOULDER_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    drawSteppedCols(ctx, farFrontFootX, farFrontLiftY, SIDE_FAR_FRONT_SHIN_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    px(ctx, farFrontFootX + 3, 60 + farFrontLiftY, 2, 2, nailFar);
    px(ctx, farFrontFootX + 1, 61 + farFrontLiftY, 2, 1, nailFar);

    // 4b. ĐUÔI ROI SIÊU DÀI 4 ĐỐT VUỐT MẢNH SẮC NÉT (4 SẮC ĐỘ)
    drawSteppedCols(ctx, whipShiftX, bobY + whipLift3, SIDE_TAIL_TIP_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
    drawSteppedCols(ctx, Math.round(whipShiftX * 0.75), bobY + whipLift2, SIDE_TAIL_MID2_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
    drawSteppedCols(ctx, Math.round(whipShiftX * 0.45), bobY + whipLift1, SIDE_TAIL_MID1_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
    drawSteppedCols(ctx, Math.round(whipShiftX * 0.2), bobY + whipLift0, SIDE_TAIL_BASE_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 2 });

    // Hàng gai tam giác nhỏ chạy dọc sống gốc đuôi roi
    const spineH = isMale ? 2 : 1;
    px(ctx, 21 + Math.round(whipShiftX * 0.45), 26 - spineH + bobY + whipLift1, 2, spineH, spineTones.base);
    px(ctx, 26 + Math.round(whipShiftX * 0.2), 24 - spineH + bobY + whipLift0, 2, spineH, spineTones.base);
    px(ctx, 30 + Math.round(whipShiftX * 0.2), 23 - spineH + bobY + whipLift0, 2, spineH, elemGlow || spineTones.rimHighlight);
    px(ctx, 25 + Math.round(whipShiftX * 0.2), 37 + bobY + whipLift0, 8, 1, bellyShadow);

    // Vệt xé gió siêu thanh khi Quật Đuôi Roi (0% shadowBlur)
    if (str > 0.35) {
      px(ctx, 1, 29 + bobY + whipLift3, 7, 1, '#ffffff');
      px(ctx, 2, 27 + bobY + whipLift3, 9, 1, spineTones.rimHighlight);
      px(ctx, 4, 31 + bobY + whipLift3, 6, 1, spineTones.base);
    }

    // 4c. THÂN CẦU TREO THON KHỎE (HÔNG CAO HƠN VAI, SỌC SÓNG BIỂN & HÀNG GAI LƯNG ĐỘC BẢN)
    drawSteppedCols(ctx, 0, bobY, SIDE_TORSO_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });

    for (let i = 0; i < SIDE_BELLY_COLS.length; i++) {
      const bc = SIDE_BELLY_COLS[i];
      const bh = bc[2] - bc[1] + 1;
      px(ctx, bc[0], bc[1] + bobY, 1, Math.max(1, bh - 1), belly);
      px(ctx, bc[0], bc[2] + bobY, 1, 1, bellyShadow);
    }

    // Hoa văn độc bản Diplodocus: sọc sóng biển chéo màu xanh thẫm + viền bạc hà
    px(ctx, 37, 26 + bobY, 2, 7, hideTones.deep);
    px(ctx, 39, 27 + bobY, 2, 6, spineTones.midShadow);
    px(ctx, 44, 26 + bobY, 2, 8, hideTones.deep);
    px(ctx, 46, 27 + bobY, 2, 7, spineTones.midShadow);
    px(ctx, 51, 28 + bobY, 2, 7, hideTones.deep);
    px(ctx, 53, 29 + bobY, 2, 6, spineTones.midShadow);

    // Hàng gai tam giác nhỏ màu bạc hà-kem chạy liên tục dọc sống lưng
    for (let sx = 35; sx <= 55; sx += 4) {
      const sy = sx < 42 ? 22 : (sx < 49 ? 23 : 25);
      px(ctx, sx, sy - spineH + bobY, 2, spineH, spineTones.base);
      px(ctx, sx, sy - spineH + bobY, 2, 1, elemGlow || spineTones.rimHighlight);
    }

    // 4d. CỔ VƯƠN DÀI THẤP VỀ TRƯỚC 3 ĐỐT THANH THOÁT
    drawSteppedCols(ctx, 58 + neckShiftX, neckShiftY, SIDE_NECK_BASE_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 2 });
    drawSteppedCols(ctx, 67 + midNeckX, midNeckY, SIDE_NECK_MID_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
    drawSteppedCols(ctx, 76 + topNeckX, topNeckY, SIDE_NECK_TOP_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });

    // Cổ họng countershading kem bạc hà mượt chạy dưới cổ dài
    for (let i = 0; i < 9; i++) {
      px(ctx, 59 + i + neckShiftX, 37 - Math.round(i * 0.65) + neckShiftY, 2, 2, belly);
    }
    for (let i = 0; i < 9; i++) {
      px(ctx, 68 + i + midNeckX, 30 - Math.round(i * 0.65) + midNeckY, 2, 1, belly);
    }
    for (let i = 0; i < 6; i++) {
      px(ctx, 77 + i + topNeckX, 23 - Math.round(i * 0.5) + topNeckY, 2, 1, belly);
    }

    // Gai sống cổ mảnh liên tục (Con Đực sắc nổi bật hơn)
    px(ctx, 61 + neckShiftX, 25 - spineH + neckShiftY, 2, spineH, spineTones.base);
    px(ctx, 65 + neckShiftX, 23 - spineH + neckShiftY, 2, spineH, elemGlow || spineTones.rimHighlight);
    px(ctx, 70 + midNeckX, 20 - spineH + midNeckY, 2, spineH, spineTones.base);
    px(ctx, 74 + midNeckX, 18 - spineH + midNeckY, 2, spineH, elemGlow || spineTones.rimHighlight);
    px(ctx, 79 + topNeckX, 15 - spineH + topNeckY, 2, spineH, spineTones.base);

    // 4e. ĐẦU DIPLODOCUS THON DÀI KIỂU ĐẦU NGỰA (x <= 94 đảm bảo không tràn viền 96x64)
    const hx = Math.min(82, 81 + topNeckX);
    const hy = Math.max(2, 14 + topNeckY);
    drawSteppedCols(ctx, hx, hy, SIDE_HEAD_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
    px(ctx, hx + 3, hy, 3, 1, spineTones.rimHighlight);
    px(ctx, hx + 10, hy + 4, 2, 1, hideTones.deep); // Lỗ mũi
    px(ctx, hx + 4, hy + 7, 8, 1, belly); // Cằm mảnh
    px(ctx, hx + 7, hy + 6, 5, 1, hideTones.deep); // Miệng thon hiền hòa

    if (isBlink) {
      px(ctx, hx + 3, hy + 3, 3, 1, pal.outline || '#0b0d12');
    } else if (isCute) {
      px(ctx, hx + 3, hy + 2, 3, 3, pal.eye || '#12141c');
      px(ctx, hx + 3, hy + 2, 1, 1, '#ffffff');
      px(ctx, hx + 5, hy + 4, 1, 1, '#dff4ff');
      px(ctx, hx + 2, hy + 5, 2, 1, '#e89ca0');
    } else {
      px(ctx, hx + 3, hy + 2, 3, 2, pal.eyeWhite || '#f8fafc');
      px(ctx, hx + 4, hy + 2, 2, 2, pal.eye || '#12141c');
      px(ctx, hx + 4, hy + 2, 1, 1, '#ffffff');
    }

    // 4f. HAI CHÂN BÊN GẦN (THANH KHỎE SẢI DÀI, ĐÁY CHẠM SÁT y = 62)
    const nearRearHipX = Math.round(36 + legBR.x * 0.6);
    const nearRearFootX = Math.round(37 + legBR.x * 0.9);
    const nearRearLiftY = Math.min(0, Math.round(legBR.y * 0.9));
    const nearRearKneeY = bobY + Math.round(nearRearLiftY * 0.45);
    drawSteppedCols(ctx, nearRearHipX, nearRearKneeY, SIDE_REAR_THIGH_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 2 });
    px(ctx, nearRearHipX + 2, 36 + nearRearKneeY, 3, 3, hideTones.rimHighlight);
    drawSteppedCols(ctx, nearRearFootX, nearRearLiftY, SIDE_REAR_SHIN_COLS, hideTones, { rimTop: false, deepThick: 1 });
    px(ctx, nearRearFootX + 1, 60 + nearRearLiftY, 2, 2, nail);
    px(ctx, nearRearFootX + 4, 60 + nearRearLiftY, 2, 2, nail);
    px(ctx, nearRearFootX + 6, 60 + nearRearLiftY, 2, 2, nail);
    px(ctx, nearRearFootX + 1, 62 + nearRearLiftY, 7, 1, nailShadow);

    const nearFrontShX = Math.round(52 + legFR.x * 0.6);
    const nearFrontFootX = Math.round(53 + legFR.x * 0.9);
    const nearFrontLiftY = Math.min(0, Math.round(legFR.y * 0.9));
    const nearFrontKneeY = bobY + Math.round(nearFrontLiftY * 0.45);
    drawSteppedCols(ctx, nearFrontShX, nearFrontKneeY, SIDE_FRONT_SHOULDER_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 2 });
    px(ctx, nearFrontShX + 2, 38 + nearFrontKneeY, 3, 2, hideTones.rimHighlight);
    drawSteppedCols(ctx, nearFrontFootX, nearFrontLiftY, SIDE_FRONT_SHIN_COLS, hideTones, { rimTop: false, deepThick: 1 });
    px(ctx, nearFrontFootX + 1, 60 + nearFrontLiftY, 2, 2, nail);
    px(ctx, nearFrontFootX + 3, 60 + nearFrontLiftY, 2, 2, nail);
    px(ctx, nearFrontFootX + 5, 60 + nearFrontLiftY, 2, 2, nail);
    px(ctx, nearFrontFootX + 1, 62 + nearFrontLiftY, 6, 1, nailShadow);

    if (dir === 'left') ctx.restore();
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 96x64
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

  const DIPLODOCUS_MODEL = {
    id: 'diplodocus',
    name: 'Diplodocus',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 174,
    displayH: 116,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile cho cổ dài đuôi roi Tier 3
    touchRadius: 62,

    // Z-Order 4 hướng: down -> cổ dài vươn trước & đầu đè mũi yên; up -> đuôi roi đè sau lưng người cưỡi
    headOverlayRatio: 0.52,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với lưới 96x64 -> 174x116
    headAnchor: {
      down:  { x: 0,   y: -79 },
      up:    { x: 0,   y: -82 },
      left:  { x: -67, y: -71 },
      right: { x: 67,  y: -71 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -57 },
      up:    { x: 0,  y: -41 },
      left:  { x: 2,  y: -59 },
      right: { x: -2, y: -59 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -57 },
      up:    { x: 0,  y: -41 },
      left:  { x: 2,  y: -59 },
      right: { x: -2, y: -59 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -70 },
      up:    { x: 0,   y: -86 },
      left:  { x: -82, y: -64 },
      right: { x: 82,  y: -64 }
    },
    muzzleAnchor: {
      down:  { x: 0,   y: -67 },
      up:    { x: 0,   y: -89 },
      left:  { x: -85, y: -64 },
      right: { x: 85,  y: -64 }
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
      const stride = isWalkA ? 3.8 : isWalkB ? -3.8 : 0;

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        isBaby: !!(pal && pal.formKey === 'juv'),
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -0.8 : (isBlink ? 0.7 : 0),
        glanceX: 0,
        glanceY: 0,
        neck0: { dx: isWalkA ? 0.7 : isWalkB ? -0.7 : 0, dy: isBlink ? 0.4 : 0 },
        neck1: { dx: isWalkA ? 0.9 : isWalkB ? -0.9 : 0, dy: isBlink ? 0.5 : 0 },
        neck2: { dx: isWalkA ? 1.1 : isWalkB ? -1.1 : 0, dy: isBlink ? 0.6 : 0 },
        tail0: { dx: isWalkA ? -0.9 : isWalkB ? 0.9 : 0, dy: isWalkA ? -0.7 : isWalkB ? 0.7 : 0 },
        tail1: { dx: isWalkA ? -1.3 : isWalkB ? 1.3 : 0, dy: isWalkA ? -1.0 : isWalkB ? 1.0 : 0 },
        tail2: { dx: isWalkA ? -1.8 : isWalkB ? 1.8 : 0, dy: isWalkA ? -1.4 : isWalkB ? 1.4 : 0 },
        tail3: { dx: isWalkA ? -2.2 : isWalkB ? 2.2 : 0, dy: isWalkA ? -1.8 : isWalkB ? 1.8 : 0 },
        legFL: { x: -stride * 0.85, y: isWalkB ? -2.5 : 0 },
        legBR: { x: -stride * 0.85, y: isWalkB ? -2.3 : 0 },
        legFR: { x: stride * 0.85,  y: isWalkA ? -2.5 : 0 },
        legBL: { x: stride * 0.85,  y: isWalkA ? -2.3 : 0 }
      };
      renderDiplodocusPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với sóng cổ vươn dài 3 đốt, đuôi roi siêu thanh 4 đốt & sải bước nhanh (0% shadowBlur)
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
        neck1: neckSegs[1] || neckSegs[0] || { dx: 0, dy: 0 },
        neck2: neckSegs[2] || neckSegs[1] || neckSegs[0] || { dx: 0, dy: 0 },
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 },
        tail2: tailSegs[2] || tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 },
        tail3: tailSegs[3] || tailSegs[2] || tailSegs[1] || { dx: 0, dy: 0 },
        legFL: limbs[0] || { x: 0, y: 0 },
        legBR: limbs[1] || { x: 0, y: 0 },
        legFR: limbs[2] || { x: 0, y: 0 },
        legBL: limbs[3] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderDiplodocusPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[DIPLODOCUS_MODEL.id] = DIPLODOCUS_MODEL;
})();
