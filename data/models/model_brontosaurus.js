/**
 * Đường dẫn lưu file: data/models/model_brontosaurus.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #51 (Mở đầu Đợt Thú Mới #51 -> #64)
 * Loài: Brontosaurus (id: 'brontosaurus') — Hệ Cạn | Tier 4 Colossal Sauropod (HP 2200, Weight 1600, Thu Hoạch Quả/Rơm 5★)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung đại cảnh chữ nhật 96x76 (displayW: 184, displayH: 146 — tỷ lệ pixel vuông 1:1 sắc nét, tầm vóc khổng lồ chuẩn ARK),
 *   weightClass 'colossal', limbCount 4, Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas 96x76
 *   tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur, imageSmoothingEnabled = false).
 * - Giải phẫu chuẩn Sauropod Brontosaurus:
 *   + Thân vòm đồ sộ như ngọn núi, hông cao vững chãi, bụng countershading kem cát uốn cong mượt theo xương sườn.
 *   + Cổ chữ S vươn dài thanh thoát 3 đốt có nếp yếm cổ mềm mại & đầu nhỏ tròn hiền hòa; đuôi roi 4 đốt vuốt thon nhọn
 *     cân đối vung mạnh khi tung đòn Quét Đuôi Thu Hoạch / Địa Chấn.
 *   + Góc ngang (right / left): thấy rõ cả 4 chân cột trụ voi, 2 chân phía xa tối hơn 20–22% và đặt lệch bước 5px so với 2 chân gần;
 *     đáy 4 bàn chân chạm sát đáy khung vẽ (y = 74, viền 1px tại y = 75 -> 0px bay lơ lửng).
 *   + Hoa văn độc bản: mảng đốm địa y / vằn lưng rêu-cát tự nhiên + hàng u vảy sống cổ-lưng bo tròn;
 *     Con Đực (♂) nổi rõ u vảy gáy màu cát vàng dày & yếm cổ rộng uy nghi; Con Cái (♀) dáng cổ mảnh mượt;
 *     Thú Non (isBaby) mắt to long lanh 2 đốm sáng & má bầu bĩnh dễ thương.
 * - Khóa cứng anchor 4 hướng (headAnchor, spineAnchor, saddleAnchor, mouthAnchor, muzzleAnchor), headOverlayRatio 0.48
 *   (hướng down: cổ dài & đầu đè lên trước mũi yên), tailOverlayRatio 0.36 (hướng up: đuôi roi đè sau lưng người cưỡi).
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 96x76 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 96;
  const CELL_H = 76;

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
    if (typeof hex !== 'string' || hex.charAt(0) !== '#') return hex || '#1a241e';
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
    if (typeof hex !== 'string' || hex.charAt(0) !== '#') return hex || '#dfe8d5';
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
        const rw = w >= 14 ? 4 : (w >= 8 ? 2 : 1);
        const rxMid = x0 + Math.floor((w - rw) / 2);
        ctx.fillStyle = cRim;
        ctx.fillRect(rxMid, y, rw, 1);
      }
    }
  }

  // ========= BẢNG HÌNH KHỐI BẬC PIXEL CHÉO CỐ ĐỊNH (96x76, 0 CẤP PHÁT MỖI FRAME) =========

  // --- GÓC NGANG (RIGHT): ĐUÔI ROI 4 ĐỐT VUỐT THON DẦN MƯỢT MÀ (x = 1..30) ---
  const SIDE_TAIL_TIP_COLS = [
    [1, 44, 45], [2, 43, 45], [3, 43, 45], [4, 42, 45],
    [5, 42, 45], [6, 41, 45], [7, 41, 45]
  ];
  const SIDE_TAIL_MID2_COLS = [
    [8, 40, 45], [9, 40, 45], [10, 39, 45], [11, 39, 45],
    [12, 38, 45], [13, 38, 45], [14, 37, 45]
  ];
  const SIDE_TAIL_MID1_COLS = [
    [15, 37, 45], [16, 36, 45], [17, 36, 46], [18, 35, 46],
    [19, 35, 46], [20, 34, 46], [21, 34, 46], [22, 33, 46]
  ];
  const SIDE_TAIL_BASE_COLS = [
    [23, 33, 46], [24, 32, 47], [25, 32, 47], [26, 31, 47],
    [27, 31, 48], [28, 30, 48], [29, 30, 48], [30, 29, 49]
  ];

  // --- GÓC NGANG (RIGHT): THÂN VÒM KHỔNG LỒ NHƯ NGỌN NÚI (x = 29..63, y = 26..53) ---
  const SIDE_TORSO_COLS = [
    [29, 30, 48], [30, 29, 49], [31, 29, 50], [32, 28, 51],
    [33, 28, 51], [34, 27, 52], [35, 27, 52], [36, 27, 52],
    [37, 26, 53], [38, 26, 53], [39, 26, 53], [40, 26, 53],
    [41, 26, 53], [42, 26, 53], [43, 26, 53], [44, 26, 53],
    [45, 26, 53], [46, 26, 53], [47, 26, 53], [48, 26, 53],
    [49, 27, 53], [50, 27, 53], [51, 27, 53], [52, 27, 52],
    [53, 28, 52], [54, 28, 52], [55, 28, 52], [56, 29, 51],
    [57, 29, 51], [58, 29, 50], [59, 30, 50], [60, 30, 49],
    [61, 31, 48], [62, 32, 47], [63, 33, 45]
  ];

  // Đường bụng countershading kem cát uốn theo khung sườn (x = 34..61)
  const SIDE_BELLY_COLS = [
    [34, 49, 52], [35, 49, 52], [36, 48, 52], [37, 48, 53],
    [38, 48, 53], [39, 48, 53], [40, 47, 53], [41, 47, 53],
    [42, 47, 53], [43, 47, 53], [44, 47, 53], [45, 47, 53],
    [46, 47, 53], [47, 47, 53], [48, 47, 53], [49, 48, 53],
    [50, 48, 53], [51, 48, 53], [52, 48, 52], [53, 48, 52],
    [54, 48, 52], [55, 48, 52], [56, 47, 51], [57, 47, 51],
    [58, 46, 50], [59, 45, 50], [60, 45, 49], [61, 44, 48]
  ];

  // --- GÓC NGANG (RIGHT): 4 CHÂN CỘT TRỤ VOI (ĐÁY BÀN CHÂN CHẠM SÁT y = 74) ---
  const SIDE_REAR_THIGH_COLS = [
    [0, 42, 54], [1, 41, 56], [2, 40, 58], [3, 40, 59],
    [4, 40, 60], [5, 40, 60], [6, 41, 59], [7, 42, 58],
    [8, 43, 56], [9, 45, 54]
  ];
  const SIDE_REAR_SHIN_COLS = [
    [0, 57, 73], [1, 56, 74], [2, 56, 74], [3, 56, 74],
    [4, 56, 74], [5, 57, 74], [6, 58, 74], [7, 60, 74]
  ];

  const SIDE_FAR_REAR_THIGH_COLS = [
    [0, 44, 55], [1, 43, 57], [2, 42, 58], [3, 42, 59],
    [4, 43, 59], [5, 43, 58], [6, 44, 57], [7, 46, 55]
  ];
  const SIDE_FAR_REAR_SHIN_COLS = [
    [0, 57, 73], [1, 57, 74], [2, 57, 74], [3, 57, 74],
    [4, 57, 74], [5, 58, 74], [6, 60, 74]
  ];

  const SIDE_FRONT_SHOULDER_COLS = [
    [0, 43, 56], [1, 41, 58], [2, 40, 59], [3, 40, 60],
    [4, 40, 60], [5, 41, 59], [6, 42, 58], [7, 44, 56]
  ];
  const SIDE_FRONT_SHIN_COLS = [
    [0, 58, 73], [1, 57, 74], [2, 57, 74], [3, 57, 74],
    [4, 57, 74], [5, 58, 74], [6, 60, 74]
  ];

  const SIDE_FAR_FRONT_SHOULDER_COLS = [
    [0, 44, 56], [1, 43, 58], [2, 42, 59], [3, 42, 59],
    [4, 43, 58], [5, 44, 57], [6, 45, 55]
  ];
  const SIDE_FAR_FRONT_SHIN_COLS = [
    [0, 58, 73], [1, 57, 74], [2, 57, 74], [3, 57, 74],
    [4, 58, 74], [5, 59, 74]
  ];

  // --- GÓC NGANG (RIGHT): CỔ CHỮ S VƯƠN DÀI 3 ĐỐT THANH THOÁT (x = 59..84, y = 7..45) ---
  const SIDE_NECK_BASE_COLS = [
    [0, 31, 45], [1, 30, 45], [2, 29, 44], [3, 28, 43],
    [4, 27, 42], [5, 26, 41], [6, 25, 39], [7, 24, 38],
    [8, 23, 36], [9, 22, 35], [10, 21, 33], [11, 20, 32]
  ];
  const SIDE_NECK_MID_COLS = [
    [0, 20, 31], [1, 19, 30], [2, 18, 28], [3, 17, 27],
    [4, 16, 25], [5, 15, 24], [6, 14, 22], [7, 13, 21],
    [8, 12, 19], [9, 11, 18]
  ];
  const SIDE_NECK_TOP_COLS = [
    [0, 11, 18], [1, 10, 17], [2, 9, 16], [3, 8, 15],
    [4, 8, 14], [5, 7, 14], [6, 7, 13], [7, 7, 13]
  ];

  // --- GÓC NGANG (RIGHT): ĐẦU SAUROPOD GỌN HIỀN HÒA CÓ VÒM MŨI NHẸ (13x11) ---
  const SIDE_HEAD_COLS = [
    [0, 3, 9], [1, 2, 10], [2, 1, 10], [3, 1, 10],
    [4, 1, 10], [5, 1, 10], [6, 2, 10], [7, 2, 10],
    [8, 3, 10], [9, 4, 10], [10, 5, 10], [11, 6, 10],
    [12, 7, 9]
  ];

  // --- GÓC NHÌN TRƯỚC (DOWN) & SAU (UP) — TÁCH LỚP CHIỀU SÂU 2.5D ---
  const FRONT_BACK_DOME_ROWS = [
    [24, 39, 57], [25, 36, 60], [26, 34, 62], [27, 32, 64],
    [28, 30, 66], [29, 29, 67], [30, 28, 68], [31, 27, 69],
    [32, 26, 70], [33, 26, 70], [34, 25, 71], [35, 25, 71],
    [36, 25, 71], [37, 25, 71], [38, 25, 71], [39, 25, 71],
    [40, 26, 70], [41, 26, 70], [42, 27, 69], [43, 27, 69],
    [44, 28, 68], [45, 29, 67], [46, 30, 66], [47, 31, 65],
    [48, 32, 64], [49, 34, 62], [50, 36, 60], [51, 38, 58],
    [52, 40, 56], [53, 42, 54]
  ];

  const FRONT_NECK_ROWS = [
    [14, 44, 52], [15, 44, 52], [16, 44, 52], [17, 43, 53],
    [18, 43, 53], [19, 43, 53], [20, 43, 53], [21, 42, 54],
    [22, 42, 54], [23, 42, 54], [24, 42, 54], [25, 41, 55],
    [26, 41, 55], [27, 41, 55], [28, 40, 56], [29, 40, 56],
    [30, 40, 56], [31, 39, 57], [32, 39, 57], [33, 39, 57],
    [34, 38, 58], [35, 38, 58], [36, 39, 57], [37, 40, 56],
    [38, 41, 55], [39, 42, 54]
  ];

  const FRONT_HEAD_ROWS = [
    [4, 45, 51], [5, 43, 53], [6, 42, 54], [7, 41, 55],
    [8, 41, 55], [9, 41, 55], [10, 42, 54], [11, 42, 54],
    [12, 43, 53], [13, 43, 53], [14, 44, 52], [15, 45, 51]
  ];

  const BACK_HEAD_ROWS = [
    [4, 45, 51], [5, 44, 52], [6, 43, 53], [7, 43, 53],
    [8, 43, 53], [9, 43, 53], [10, 44, 52], [11, 44, 52],
    [12, 44, 52], [13, 44, 52]
  ];

  const FRONT_NEAR_LEG_ROWS = [
    [48, 0, 10], [49, 0, 10], [50, 0, 10], [51, 0, 10],
    [52, 0, 10], [53, 1, 9],  [54, 1, 9],  [55, 1, 9],
    [56, 1, 9],  [57, 1, 9],  [58, 1, 9],  [59, 1, 9],
    [60, 1, 9],  [61, 1, 9],  [62, 1, 9],  [63, 1, 9],
    [64, 1, 9],  [65, 1, 9],  [66, 1, 9],  [67, 1, 9],
    [68, 0, 10], [69, 0, 10], [70, 0, 10], [71, 0, 10],
    [72, 0, 10], [73, 0, 10], [74, 1, 9]
  ];

  const FRONT_FAR_LEG_ROWS = [
    [49, 0, 8], [50, 0, 8], [51, 0, 8], [52, 0, 8],
    [53, 1, 7], [54, 1, 7], [55, 1, 7], [56, 1, 7],
    [57, 1, 7], [58, 1, 7], [59, 1, 7], [60, 1, 7],
    [61, 1, 7], [62, 1, 7], [63, 1, 7], [64, 1, 7],
    [65, 1, 7], [66, 1, 7], [67, 1, 7], [68, 0, 8],
    [69, 0, 8], [70, 0, 8], [71, 0, 8], [72, 1, 7]
  ];

  const BACK_TAIL_ROWS = [
    [45, 42, 54], [46, 42, 54], [47, 43, 53], [48, 43, 53],
    [49, 43, 53], [50, 44, 52], [51, 44, 52], [52, 44, 52],
    [53, 45, 51], [54, 45, 51], [55, 45, 51], [56, 46, 51],
    [57, 46, 51], [58, 47, 51], [59, 47, 52], [60, 48, 52],
    [61, 48, 52], [62, 49, 53], [63, 49, 53], [64, 50, 53],
    [65, 50, 53], [66, 51, 54], [67, 51, 54], [68, 52, 54],
    [69, 52, 54], [70, 53, 54], [71, 53, 54], [72, 54, 55]
  ];

  // --- DÁNG NGỦ / BẤT TỈNH (KO_DOWN) GÓC NGANG (y = 46..74) ---
  const KO_TORSO_COLS = [
    [24, 56, 70], [25, 55, 71], [26, 54, 72], [27, 53, 72],
    [28, 52, 73], [29, 51, 73], [30, 50, 73], [31, 49, 73],
    [32, 48, 74], [33, 48, 74], [34, 47, 74], [35, 47, 74],
    [36, 47, 74], [37, 46, 74], [38, 46, 74], [39, 46, 74],
    [40, 46, 74], [41, 46, 74], [42, 46, 74], [43, 46, 74],
    [44, 46, 74], [45, 47, 74], [46, 47, 74], [47, 47, 74],
    [48, 48, 74], [49, 48, 74], [50, 49, 74], [51, 49, 74],
    [52, 50, 74], [53, 51, 74], [54, 51, 74], [55, 52, 74],
    [56, 53, 74], [57, 54, 74], [58, 55, 74], [59, 56, 73],
    [60, 58, 73], [61, 60, 72]
  ];

  /**
   * Tạo bộ 4 sắc độ thể tích + bộ chi xa tối hơn 21%
   */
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
   * Vẽ trọn vẹn tư thế Brontosaurus cho cả Pre-baked Sheet (drawFrame) và Live 120-240FPS+ (drawLive)
   */
  function renderBrontosaurusPose(ctx, dir, pose, pal, shading) {
    const farFn = (shading && typeof shading.farLimbColor === 'function')
      ? (c) => shading.farLimbColor(c, 0.21)
      : (c) => darkenHex(c, 0.21);

    const hideTones = buildFourTones(
      pal.base || '#5d7c66',
      pal.midShadow || pal.dark || '#3d5446',
      pal.deepShadow || pal.deep || '#23332b',
      pal.rimHighlight || pal.light || '#8db092',
      shading
    );

    const accentBase = pal.accent || '#d8c593';
    const scuteTones = buildFourTones(
      accentBase,
      pal.accentDark || darkenHex(accentBase, 0.26),
      darkenHex(accentBase, 0.46),
      pal.accentLight || lightenHex(accentBase, 0.26),
      shading
    );

    const belly = pal.belly || '#e6dec4';
    const bellyShadow = darkenHex(belly, 0.22);
    const nail = '#dfd8c3';
    const nailShadow = '#a69d88';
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

      // Đuôi roi duỗi nghỉ sát mặt đất (x = 3..25)
      for (let i = 0; i < 22; i++) {
        const tx = 3 + i;
        const h = Math.max(2, Math.round(2 + (i / 22) * 8));
        const ty = 74 - h;
        px(ctx, tx, ty, 1, 1, hideTones.rimHighlight);
        px(ctx, tx, ty + 1, 1, Math.max(1, h - 2), hideTones.base);
        px(ctx, tx, 73, 1, 1, hideTones.deep);
      }

      // Thân vòm khổng lồ nằm nghỉ chạm đất y = 74
      drawSteppedCols(ctx, 0, br, KO_TORSO_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
      px(ctx, 35, 50 + br, 5, 3, scuteTones.midShadow);
      px(ctx, 36, 50 + br, 3, 2, scuteTones.base);
      px(ctx, 44, 49 + br, 6, 3, scuteTones.midShadow);
      px(ctx, 45, 49 + br, 4, 2, scuteTones.base);
      px(ctx, 51, 54 + br, 4, 3, hideTones.deep);

      // Chân trước & sau gập gọn chạm đáy y = 74
      px(ctx, 31, 67, 10, 7, hideTones.midShadow);
      px(ctx, 31, 67, 9, 2, hideTones.base);
      px(ctx, 31, 73, 10, 1, hideTones.deep);
      px(ctx, 39, 71, 3, 3, nail);

      px(ctx, 50, 66, 10, 8, hideTones.midShadow);
      px(ctx, 50, 66, 9, 2, hideTones.base);
      px(ctx, 50, 73, 10, 1, hideTones.deep);
      px(ctx, 58, 71, 3, 3, nail);

      // Cổ dài uốn nằm sát đất về phía trước (x = 59..81)
      for (let i = 0; i < 23; i++) {
        const nx = 59 + i;
        const ny = Math.round(62 + Math.sin((i / 22) * Math.PI) * 3) + br;
        const nh = Math.max(5, Math.round(10 - (i / 22) * 4));
        px(ctx, nx, ny, 1, 1, hideTones.rimHighlight);
        px(ctx, nx, ny + 1, 1, Math.max(1, nh - 3), hideTones.base);
        px(ctx, nx, ny + nh - 2, 1, 1, hideTones.midShadow);
        px(ctx, nx, ny + nh - 1, 1, 1, belly);
      }

      // Đầu đặt êm trên mặt đất (y = 64..74), mắt nhắm ngủ
      drawSteppedCols(ctx, 80, 63 + br, SIDE_HEAD_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
      px(ctx, 84, 68 + br, 3, 1, pal.outline || '#0b0d12');
      px(ctx, 90, 69 + br, 1, 1, hideTones.deep);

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
      const swayX = Math.round(n0.dx * 0.45 + (str - ant) * 1.5);
      const stepL = Math.round(legFL.y * 0.75);
      const stepR = Math.round(legFR.y * 0.75);
      const rearStepL = Math.round(legBL.y * 0.65);
      const rearStepR = Math.round(legBR.y * 0.65);

      // 2a. Chân sau bên xa (lùi nhẹ sau hông, tối hơn 21%)
      drawSteppedRows(ctx, 24, bobY + rearStepL, FRONT_FAR_LEG_ROWS, hideTones, { far: true, rimTop: false });
      px(ctx, 25, 70 + bobY + rearStepL, 2, 2, nailFar);
      px(ctx, 28, 70 + bobY + rearStepL, 2, 2, nailFar);

      drawSteppedRows(ctx, 64, bobY + rearStepR, FRONT_FAR_LEG_ROWS, hideTones, { far: true, rimTop: false });
      px(ctx, 66, 70 + bobY + rearStepR, 2, 2, nailFar);
      px(ctx, 69, 70 + bobY + rearStepR, 2, 2, nailFar);

      // 2b. Vòm thân khổng lồ nhìn trực diện
      drawSteppedRows(ctx, 0, bobY, FRONT_BACK_DOME_ROWS, hideTones, { rimTop: true, rimRows: 3, ridgeCenter: true });
      px(ctx, 31, 29 + bobY, 5, 3, scuteTones.midShadow);
      px(ctx, 32, 29 + bobY, 3, 2, scuteTones.base);
      px(ctx, 60, 29 + bobY, 5, 3, scuteTones.midShadow);
      px(ctx, 61, 29 + bobY, 3, 2, scuteTones.base);
      px(ctx, 38, 41 + bobY, 20, 10, belly);
      px(ctx, 40, 50 + bobY, 16, 3, bellyShadow);
      px(ctx, 39, 41 + bobY, 18, 2, lightenHex(belly, 0.14));

      // 2c. Hai chân trước cột trụ voi (đáy bàn chân chạm sát y = 74)
      const flY = Math.min(0, stepL);
      const frY = Math.min(0, stepR);
      drawSteppedRows(ctx, 30, flY, FRONT_NEAR_LEG_ROWS, hideTones, { rimTop: false });
      px(ctx, 31, 71 + flY, 2, 3, nail);
      px(ctx, 34, 71 + flY, 3, 3, nail);
      px(ctx, 38, 71 + flY, 2, 3, nail);
      px(ctx, 31, 73 + flY, 9, 1, nailShadow);

      drawSteppedRows(ctx, 55, frY, FRONT_NEAR_LEG_ROWS, hideTones, { rimTop: false });
      px(ctx, 56, 71 + frY, 2, 3, nail);
      px(ctx, 59, 71 + frY, 3, 3, nail);
      px(ctx, 63, 71 + frY, 2, 3, nail);
      px(ctx, 56, 73 + frY, 9, 1, nailShadow);

      // 2d. Cổ dài vươn thẳng ở tiền cảnh (đè trước mũi yên khi headOverlayRatio = 0.48)
      const neckOffX = Math.round(swayX + glanceX * 0.6);
      const neckOffY = Math.round(bobY + n1.dy * 0.5 + (str ? 2 : 0));
      drawSteppedRows(ctx, neckOffX, neckOffY, FRONT_NECK_ROWS, hideTones, { rimTop: false, ridgeCenter: false });
      for (let ny = 16; ny <= 37; ny++) {
        const hw = ny < 22 ? 2 : (ny < 30 ? 3 : 4);
        px(ctx, 48 - hw + neckOffX, ny + neckOffY, hw * 2 + 1, 1, ny > 34 ? bellyShadow : belly);
      }
      if (isMale) {
        px(ctx, 43 + neckOffX, 24 + neckOffY, 1, 8, scuteTones.base);
        px(ctx, 53 + neckOffX, 24 + neckOffY, 1, 8, scuteTones.base);
      }

      // 2e. Đầu Sauropod nhìn thẳng
      const headOffX = Math.round(neckOffX + glanceX * 0.9 + n2.dx * 0.5);
      const headOffY = Math.round(neckOffY + glanceY * 0.5 + (str ? 1 : 0));
      drawSteppedRows(ctx, headOffX, headOffY, FRONT_HEAD_ROWS, hideTones, { rimTop: true, rimRows: 2 });
      px(ctx, 46 + headOffX, 4 + headOffY, 5, 2, scuteTones.rimHighlight);
      if (elemGlow) px(ctx, 47 + headOffX, 4 + headOffY, 3, 1, elemGlow);

      if (isBlink) {
        px(ctx, 42 + headOffX, 9 + headOffY, 3, 1, pal.outline || '#0b0d12');
        px(ctx, 52 + headOffX, 9 + headOffY, 3, 1, pal.outline || '#0b0d12');
      } else if (isCute) {
        px(ctx, 42 + headOffX, 7 + headOffY, 3, 3, pal.eye || '#12141c');
        px(ctx, 42 + headOffX, 7 + headOffY, 1, 1, '#ffffff');
        px(ctx, 44 + headOffX, 9 + headOffY, 1, 1, '#dff4ff');
        px(ctx, 52 + headOffX, 7 + headOffY, 3, 3, pal.eye || '#12141c');
        px(ctx, 54 + headOffX, 7 + headOffY, 1, 1, '#ffffff');
        px(ctx, 52 + headOffX, 9 + headOffY, 1, 1, '#dff4ff');
      } else {
        px(ctx, 42 + headOffX, 8 + headOffY, 3, 2, pal.eyeWhite || '#f8fafc');
        px(ctx, 43 + headOffX, 8 + headOffY, 2, 2, pal.eye || '#12141c');
        px(ctx, 43 + headOffX, 8 + headOffY, 1, 1, '#ffffff');
        px(ctx, 52 + headOffX, 8 + headOffY, 3, 2, pal.eyeWhite || '#f8fafc');
        px(ctx, 52 + headOffX, 8 + headOffY, 2, 2, pal.eye || '#12141c');
        px(ctx, 53 + headOffX, 8 + headOffY, 1, 1, '#ffffff');
      }
      px(ctx, 45 + headOffX, 11 + headOffY, 2, 1, hideTones.deep);
      px(ctx, 50 + headOffX, 11 + headOffY, 2, 1, hideTones.deep);
      px(ctx, 45 + headOffX, 14 + headOffY, 7, 1, hideTones.midShadow);
      return;
    }

    // 3. GÓC NHÌN TỪ SAU (UP)
    if (dir === 'up') {
      const swayX = Math.round(n0.dx * 0.45);
      const tailWhipX = Math.round((t2.dx * 1.4) + (str * 8 - ant * 6));
      const stepFL = Math.round(legFL.y * 0.65);
      const stepFR = Math.round(legFR.y * 0.65);
      const stepBL = Math.min(0, Math.round(legBL.y * 0.75));
      const stepBR = Math.min(0, Math.round(legBR.y * 0.75));

      // 3a. Cổ & gáy vươn cao phía trước (hậu cảnh)
      const neckOffX = Math.round(swayX + glanceX * 0.5);
      const neckOffY = Math.round(bobY + n1.dy * 0.5);
      drawSteppedRows(ctx, neckOffX, neckOffY, FRONT_NECK_ROWS, hideTones, { rimTop: true, rimRows: 2, ridgeCenter: true });
      drawSteppedRows(ctx, neckOffX, neckOffY, BACK_HEAD_ROWS, hideTones, { rimTop: true, rimRows: 2 });
      for (let sy = 9; sy <= 25; sy += 4) {
        const sw = isMale ? 4 : 2;
        px(ctx, 48 - Math.floor(sw / 2) + neckOffX, sy + neckOffY, sw, 2, scuteTones.base);
        px(ctx, 48 - Math.floor(sw / 2) + neckOffX, sy + neckOffY, sw, 1, elemGlow || scuteTones.rimHighlight);
      }

      // 3b. Hai chân trước lấp ló hai bên vai (xa hơn -> tối 21%)
      drawSteppedRows(ctx, 24, bobY + stepFL, FRONT_FAR_LEG_ROWS, hideTones, { far: true, rimTop: false });
      drawSteppedRows(ctx, 64, bobY + stepFR, FRONT_FAR_LEG_ROWS, hideTones, { far: true, rimTop: false });

      // 3c. Vòm lưng khổng lồ nhìn từ sau (tâm lưng y = 39 — vị trí yên cưỡi chuẩn, tuyệt đối không đội lên cổ)
      drawSteppedRows(ctx, 0, bobY, FRONT_BACK_DOME_ROWS, hideTones, { rimTop: true, rimRows: 3, ridgeCenter: true });
      px(ctx, 32, 31 + bobY, 5, 4, scuteTones.midShadow);
      px(ctx, 33, 31 + bobY, 3, 2, scuteTones.base);
      px(ctx, 59, 31 + bobY, 5, 4, scuteTones.midShadow);
      px(ctx, 60, 31 + bobY, 3, 2, scuteTones.base);
      px(ctx, 35, 41 + bobY, 4, 3, hideTones.deep);
      px(ctx, 57, 41 + bobY, 4, 3, hideTones.deep);
      for (let by = 28; by <= 44; by += 5) {
        px(ctx, 47, by + bobY, 3, 2, scuteTones.base);
        px(ctx, 47, by + bobY, 3, 1, elemGlow || scuteTones.rimHighlight);
      }

      // 3d. Hai chân sau cột trụ voi (gần camera, đáy chạm sát y = 74)
      drawSteppedRows(ctx, 30, stepBL, FRONT_NEAR_LEG_ROWS, hideTones, { rimTop: false });
      px(ctx, 31, 72 + stepBL, 9, 2, hideTones.deep);
      drawSteppedRows(ctx, 55, stepBR, FRONT_NEAR_LEG_ROWS, hideTones, { rimTop: false });
      px(ctx, 56, 72 + stepBR, 9, 2, hideTones.deep);

      // 3e. Đuôi roi vung mềm mại ở tiền cảnh (khớp tailOverlayRatio 0.36)
      for (let i = 0; i < BACK_TAIL_ROWS.length; i++) {
        const row = BACK_TAIL_ROWS[i];
        const ratio = i / BACK_TAIL_ROWS.length;
        const shiftX = Math.round(tailWhipX * ratio * ratio);
        const y = row[0] + bobY;
        const x0 = row[1] + shiftX;
        const x1 = row[2] + shiftX;
        const w = x1 - x0 + 1;
        px(ctx, x0, y, w, 1, i > 20 ? hideTones.midShadow : hideTones.base);
        if (w >= 4) {
          px(ctx, x0, y, 1, 1, hideTones.deep);
          px(ctx, x1, y, 1, 1, hideTones.deep);
          px(ctx, x0 + Math.floor(w / 2), y, 1, 1, hideTones.rimHighlight);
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

    const whipLift0 = Math.round(t0.dy * 0.55 - ant * 2.5 + str * 2.0);
    const whipLift1 = Math.round(t1.dy * 0.85 - ant * 4.5 + str * 3.2);
    const whipLift2 = Math.round(t2.dy * 1.15 - ant * 7.0 + str * 4.5);
    const whipLift3 = Math.round(t3.dy * 1.45 - ant * 9.5 + str * 5.5);
    const whipShiftX = Math.max(0, Math.round(str * 3.0 - ant * 1.5 - rec * 1.0));

    const neckShiftX = Math.round(n0.dx * 0.5 + glanceX * 0.5 + str * 1.2 - ant * 1.2);
    const neckShiftY = Math.round(bobY + n0.dy * 0.55 + glanceY * 0.4 - ant * 1.2 + str * 1.0);
    const midNeckX = Math.round(neckShiftX + n1.dx * 0.65 + glanceX * 0.6);
    const midNeckY = Math.round(neckShiftY + n1.dy * 0.65 + glanceY * 0.5);
    const topNeckX = Math.max(-3, Math.min(2, Math.round(midNeckX + n2.dx * 0.75 + glanceX * 0.8)));
    const topNeckY = Math.max(-2, Math.min(4, Math.round(midNeckY + n2.dy * 0.75 + glanceY * 0.6)));

    // 4a. HAI CHÂN BÊN XA (TỐI HƠN 21% VÀ ĐẶT LỆCH +5PX SO VỚI HAI CHÂN GẦN)
    const farRearHipX = Math.round(37 + legBL.x * 0.55);
    const farRearFootX = Math.round(38 + legBL.x * 0.85);
    const farRearLiftY = Math.min(0, Math.round(legBL.y * 0.85));
    const farRearKneeY = bobY + Math.round(farRearLiftY * 0.45);
    drawSteppedCols(ctx, farRearHipX, farRearKneeY, SIDE_FAR_REAR_THIGH_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    drawSteppedCols(ctx, farRearFootX, farRearLiftY, SIDE_FAR_REAR_SHIN_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    px(ctx, farRearFootX + 5, 72 + farRearLiftY, 2, 2, nailFar);
    px(ctx, farRearFootX + 3, 73 + farRearLiftY, 2, 1, nailFar);

    const farFrontShX = Math.round(57 + legFL.x * 0.55);
    const farFrontFootX = Math.round(58 + legFL.x * 0.85);
    const farFrontLiftY = Math.min(0, Math.round(legFL.y * 0.85));
    const farFrontKneeY = bobY + Math.round(farFrontLiftY * 0.45);
    drawSteppedCols(ctx, farFrontShX, farFrontKneeY, SIDE_FAR_FRONT_SHOULDER_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    drawSteppedCols(ctx, farFrontFootX, farFrontLiftY, SIDE_FAR_FRONT_SHIN_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    px(ctx, farFrontFootX + 4, 72 + farFrontLiftY, 2, 2, nailFar);
    px(ctx, farFrontFootX + 2, 73 + farFrontLiftY, 2, 1, nailFar);

    // 4b. ĐUÔI ROI 4 ĐỐT VUỐT THON NHỌN CÂN ĐỐI (4 SẮC ĐỘ, BẬC PIXEL CHÉO)
    drawSteppedCols(ctx, whipShiftX, bobY + whipLift3, SIDE_TAIL_TIP_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
    drawSteppedCols(ctx, Math.round(whipShiftX * 0.75), bobY + whipLift2, SIDE_TAIL_MID2_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
    drawSteppedCols(ctx, Math.round(whipShiftX * 0.45), bobY + whipLift1, SIDE_TAIL_MID1_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 2 });
    drawSteppedCols(ctx, Math.round(whipShiftX * 0.2), bobY + whipLift0, SIDE_TAIL_BASE_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });

    px(ctx, 18 + Math.round(whipShiftX * 0.45), 45 + bobY + whipLift1, 5, 1, bellyShadow);
    px(ctx, 23 + Math.round(whipShiftX * 0.2), 46 + bobY + whipLift0, 7, 2, belly);
    px(ctx, 25 + Math.round(whipShiftX * 0.2), 34 + bobY + whipLift0, 3, 2, scuteTones.midShadow);
    px(ctx, 17 + Math.round(whipShiftX * 0.45), 38 + bobY + whipLift1, 3, 2, hideTones.deep);
    if (str > 0.35) {
      px(ctx, 1, 38 + bobY + whipLift3, 6, 1, '#fff5d6');
      px(ctx, 3, 36 + bobY + whipLift3, 7, 1, scuteTones.rimHighlight);
    }

    // 4c. THÂN VÒM KHỔNG LỒ NHƯ NGỌN NÚI (4 SẮC ĐỘ, COUNTERSHADING & ĐỐM ĐỊA Y ĐỘC BẢN)
    drawSteppedCols(ctx, 0, bobY, SIDE_TORSO_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });

    for (let i = 0; i < SIDE_BELLY_COLS.length; i++) {
      const bc = SIDE_BELLY_COLS[i];
      const bh = bc[2] - bc[1] + 1;
      px(ctx, bc[0], bc[1] + bobY, 1, Math.max(1, bh - 1), belly);
      px(ctx, bc[0], bc[2] + bobY, 1, 1, bellyShadow);
    }

    px(ctx, 35, 30 + bobY, 5, 3, scuteTones.midShadow);
    px(ctx, 36, 30 + bobY, 3, 2, scuteTones.base);
    px(ctx, 43, 29 + bobY, 6, 3, scuteTones.midShadow);
    px(ctx, 44, 29 + bobY, 4, 2, scuteTones.base);
    px(ctx, 52, 31 + bobY, 5, 3, scuteTones.midShadow);
    px(ctx, 53, 31 + bobY, 3, 2, scuteTones.base);
    px(ctx, 38, 36 + bobY, 2, 6, hideTones.midShadow);
    px(ctx, 47, 35 + bobY, 2, 7, hideTones.midShadow);
    px(ctx, 55, 36 + bobY, 2, 6, hideTones.midShadow);
    for (let sx = 33; sx <= 55; sx += 5) {
      const sy = sx < 38 ? 27 : (sx < 49 ? 26 : 27);
      px(ctx, sx, sy - 1 + bobY, 3, 1, elemGlow || scuteTones.rimHighlight);
      px(ctx, sx, sy + bobY, 3, 1, scuteTones.base);
    }

    // 4d. CỔ CHỮ S VƯƠN DÀI 3 ĐỐT THANH THOÁT (NỐI MƯỢT TỪ VAI LÊN ĐẦU)
    drawSteppedCols(ctx, 59 + neckShiftX, neckShiftY, SIDE_NECK_BASE_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
    drawSteppedCols(ctx, 69 + midNeckX, midNeckY, SIDE_NECK_MID_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 1 });
    drawSteppedCols(ctx, 77 + topNeckX, topNeckY, SIDE_NECK_TOP_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });

    for (let i = 0; i < 10; i++) {
      px(ctx, 61 + i + neckShiftX, 43 - i + neckShiftY, 2, 2, belly);
    }
    for (let i = 0; i < 8; i++) {
      px(ctx, 70 + i + midNeckX, 29 - Math.round(i * 1.4) + midNeckY, 2, 2, belly);
    }
    for (let i = 0; i < 6; i++) {
      px(ctx, 78 + i + topNeckX, 17 - Math.round(i * 0.7) + topNeckY, 2, 1, belly);
    }

    const crestH = isMale ? 2 : 1;
    px(ctx, 63 + neckShiftX, 26 - crestH + neckShiftY, 3, crestH, scuteTones.base);
    px(ctx, 63 + neckShiftX, 26 - crestH + neckShiftY, 3, 1, elemGlow || scuteTones.rimHighlight);
    px(ctx, 70 + midNeckX, 17 - crestH + midNeckY, 3, crestH, scuteTones.base);
    px(ctx, 70 + midNeckX, 17 - crestH + midNeckY, 3, 1, elemGlow || scuteTones.rimHighlight);
    px(ctx, 76 + midNeckX, 11 - crestH + midNeckY, 3, crestH, scuteTones.base);
    px(ctx, 76 + midNeckX, 11 - crestH + midNeckY, 3, 1, elemGlow || scuteTones.rimHighlight);
    if (isMale) {
      px(ctx, 67 + neckShiftX, 37 + neckShiftY, 3, 3, bellyShadow);
      px(ctx, 74 + midNeckX, 24 + midNeckY, 2, 3, bellyShadow);
    }

    // 4e. ĐẦU SAUROPOD NHỎ GỌN HIỀN HÒA (x <= 94 đảm bảo viền 1px không tràn khung 96x76)
    const hx = Math.min(82, 80 + topNeckX);
    const hy = Math.max(2, 4 + topNeckY);
    drawSteppedCols(ctx, hx, hy, SIDE_HEAD_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 1 });
    px(ctx, hx + 3, hy, 3, 1, scuteTones.rimHighlight);
    px(ctx, hx + 9, hy + 5, 2, 1, hideTones.deep);
    px(ctx, hx + 4, hy + 9, 7, 1, belly);
    px(ctx, hx + 7, hy + 8, 5, 1, hideTones.deep);

    if (isBlink) {
      px(ctx, hx + 4, hy + 4, 3, 1, pal.outline || '#0b0d12');
    } else if (isCute) {
      px(ctx, hx + 4, hy + 3, 3, 3, pal.eye || '#12141c');
      px(ctx, hx + 4, hy + 3, 1, 1, '#ffffff');
      px(ctx, hx + 6, hy + 5, 1, 1, '#dff4ff');
      px(ctx, hx + 3, hy + 6, 2, 1, '#e89ca0');
    } else {
      px(ctx, hx + 4, hy + 3, 3, 2, pal.eyeWhite || '#f8fafc');
      px(ctx, hx + 5, hy + 3, 2, 2, pal.eye || '#12141c');
      px(ctx, hx + 5, hy + 3, 1, 1, '#ffffff');
      px(ctx, hx + 3, hy + 2, 4, 1, hideTones.rimHighlight);
    }

    // 4f. HAI CHÂN BÊN GẦN (CỘT TRỤ VOI VỮNG CHÃI, ĐÁY BÀN CHÂN CHẠM SÁT y = 74)
    const nearRearHipX = Math.round(31 + legBR.x * 0.55);
    const nearRearFootX = Math.round(32 + legBR.x * 0.85);
    const nearRearLiftY = Math.min(0, Math.round(legBR.y * 0.85));
    const nearRearKneeY = bobY + Math.round(nearRearLiftY * 0.45);
    drawSteppedCols(ctx, nearRearHipX, nearRearKneeY, SIDE_REAR_THIGH_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 2 });
    px(ctx, nearRearHipX + 2, 44 + nearRearKneeY, 4, 3, hideTones.rimHighlight);
    px(ctx, nearRearHipX + 1, 52 + nearRearKneeY, 2, 3, hideTones.deep);
    drawSteppedCols(ctx, nearRearFootX, nearRearLiftY, SIDE_REAR_SHIN_COLS, hideTones, { rimTop: false, deepThick: 1 });
    px(ctx, nearRearFootX + 2, 72 + nearRearLiftY, 2, 2, nail);
    px(ctx, nearRearFootX + 5, 72 + nearRearLiftY, 2, 2, nail);
    px(ctx, nearRearFootX + 7, 72 + nearRearLiftY, 2, 2, nail);
    px(ctx, nearRearFootX + 2, 74 + nearRearLiftY, 7, 1, nailShadow);

    const nearFrontShX = Math.round(51 + legFR.x * 0.55);
    const nearFrontFootX = Math.round(52 + legFR.x * 0.85);
    const nearFrontLiftY = Math.min(0, Math.round(legFR.y * 0.85));
    const nearFrontKneeY = bobY + Math.round(nearFrontLiftY * 0.45);
    drawSteppedCols(ctx, nearFrontShX, nearFrontKneeY, SIDE_FRONT_SHOULDER_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 2 });
    px(ctx, nearFrontShX + 2, 44 + nearFrontKneeY, 3, 3, hideTones.rimHighlight);
    drawSteppedCols(ctx, nearFrontFootX, nearFrontLiftY, SIDE_FRONT_SHIN_COLS, hideTones, { rimTop: false, deepThick: 1 });
    px(ctx, nearFrontFootX + 1, 72 + nearFrontLiftY, 2, 2, nail);
    px(ctx, nearFrontFootX + 4, 72 + nearFrontLiftY, 2, 2, nail);
    px(ctx, nearFrontFootX + 6, 72 + nearFrontLiftY, 2, 2, nail);
    px(ctx, nearFrontFootX + 1, 74 + nearFrontLiftY, 7, 1, nailShadow);

    if (dir === 'left') ctx.restore();
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 96x76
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

  const BRONTOSAURUS_MODEL = {
    id: 'brontosaurus',
    name: 'Brontosaurus',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 184,
    displayH: 146,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile cho khủng long cổ dài siêu trọng Tier 4
    touchRadius: 72,

    // Z-Order 4 hướng: down -> cổ dài & đầu đè trước mũi yên; up -> đuôi roi đè sau lưng người cưỡi
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với lưới 96x76 -> 184x146
    headAnchor: {
      down:  { x: 0,   y: -115 },
      up:    { x: 0,   y: -117 },
      left:  { x: -71, y: -117 },
      right: { x: 71,  y: -117 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -76 },
      up:    { x: 0,  y: -59 },
      left:  { x: 4,  y: -82 },
      right: { x: -4, y: -82 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -76 },
      up:    { x: 0,  y: -59 },
      left:  { x: 4,  y: -82 },
      right: { x: -4, y: -82 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -105 },
      up:    { x: 0,   y: -121 },
      left:  { x: -84, y: -109 },
      right: { x: 84,  y: -109 }
    },
    muzzleAnchor: {
      down:  { x: 0,   y: -102 },
      up:    { x: 0,   y: -124 },
      left:  { x: -87, y: -109 },
      right: { x: 87,  y: -109 }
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
      const stride = isWalkA ? 3.2 : isWalkB ? -3.2 : 0;

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        isBaby: !!(pal && pal.formKey === 'juv'),
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -0.8 : (isBlink ? 0.8 : 0),
        glanceX: 0,
        glanceY: 0,
        neck0: { dx: isWalkA ? 0.6 : isWalkB ? -0.6 : 0, dy: isBlink ? 0.5 : 0 },
        neck1: { dx: isWalkA ? 0.8 : isWalkB ? -0.8 : 0, dy: isBlink ? 0.6 : 0 },
        neck2: { dx: isWalkA ? 1.0 : isWalkB ? -1.0 : 0, dy: isBlink ? 0.7 : 0 },
        tail0: { dx: isWalkA ? -0.8 : isWalkB ? 0.8 : 0, dy: isWalkA ? -0.6 : isWalkB ? 0.6 : 0 },
        tail1: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : 0, dy: isWalkA ? -0.9 : isWalkB ? 0.9 : 0 },
        tail2: { dx: isWalkA ? -1.6 : isWalkB ? 1.6 : 0, dy: isWalkA ? -1.2 : isWalkB ? 1.2 : 0 },
        tail3: { dx: isWalkA ? -2.0 : isWalkB ? 2.0 : 0, dy: isWalkA ? -1.5 : isWalkB ? 1.5 : 0 },
        legFL: { x: -stride * 0.8, y: isWalkB ? -2.2 : 0 },
        legBR: { x: -stride * 0.8, y: isWalkB ? -2.0 : 0 },
        legFR: { x: stride * 0.8,  y: isWalkA ? -2.2 : 0 },
        legBL: { x: stride * 0.8,  y: isWalkA ? -2.0 : 0 }
      };
      renderBrontosaurusPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với sóng cổ 3 đốt, đuôi roi 4 đốt quét diện rộng & nước bước 4 chân cột trụ (0% shadowBlur)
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
      renderBrontosaurusPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[BRONTOSAURUS_MODEL.id] = BRONTOSAURUS_MODEL;
})();
