/**
 * Đường dẫn lưu file: data/models/model_brachiosaurus.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #52 (Đợt Thú Mới #51 -> #64)
 * Loài: Brachiosaurus (id: 'brachiosaurus') — Hệ Cạn | Tier 4 Towering Titan Sauropod (HP 2650, Weight 1900, Gỗ/Rơm 5★, Dậm Chân Chấn Động)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung đứng đại cảnh 88x84 (displayW: 168, displayH: 160 — tỷ lệ pixel vuông 1:1 sắc nét, tầm vóc cao vút vượt trội Brontosaurus),
 *   weightClass 'colossal', limbCount 4, Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas 88x84
 *   tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur, imageSmoothingEnabled = false).
 * - Giải phẫu chuẩn Brachiosaurus (Khác biệt hoàn toàn Brontosaurus):
 *   + Vai cao đồ sộ với cặp chân trước cột trụ cực dài & vững chãi, sống lưng dốc thoai thoải từ vai cao xuống hông sau thấp hơn.
 *   + Cổ vươn gần như thẳng đứng 3 đốt thanh thoát, đỉnh đầu mang vòm mào mũi (nasal crest) đặc trưng dễ nhận diện tức thì.
 *   + Đuôi đối trọng dày vừa, xuôi dốc tự nhiên sau hông; đòn Dậm Chân Chấn Động (attack) nhấc bổng 2 chân trước rồi giáng mạnh tạo bụi đá sắc nét.
 *   + Góc ngang (right / left): thấy rõ cả 4 chân, 2 chân phía xa tối hơn 21% và đặt lệch bước 5px so với 2 chân gần;
 *     đáy 4 bàn chân chạm sát đáy khung vẽ (y = 82, viền 1px tại y = 83 -> 0px bay lơ lửng).
 *   + Hoa văn độc bản: đốm hươu cao cổ / vỏ cây gỗ đỏ màu vàng cát-hổ phách trên nền rêu gỗ đỏ, bụng & ức countershading kem vàng;
 *     Con Đực (♂) vòm mào mũi vàng hổ phách lớn uy quyền + mảng đốm vai rực rõ; Con Cái (♀) mào mũi thanh gọn;
 *     Thú Non (isBaby) mắt to long lanh 2 đốm sáng & má ửng dễ thương.
 * - Khóa cứng anchor 4 hướng (headAnchor, spineAnchor, saddleAnchor, mouthAnchor, muzzleAnchor), headOverlayRatio 0.54
 *   (hướng down: cổ dựng cao & đầu có mào mũi đè trước mũi yên), tailOverlayRatio 0.34 (hướng up: đuôi đè sau lưng người cưỡi).
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 88x84 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 88;
  const CELL_H = 84;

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
    if (typeof hex !== 'string' || hex.charAt(0) !== '#') return hex || '#1f261b';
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
    if (typeof hex !== 'string' || hex.charAt(0) !== '#') return hex || '#ebe2c5';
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
        const rw = w >= 14 ? 4 : (w >= 8 ? 2 : 1);
        const rxMid = x0 + Math.floor((w - rw) / 2);
        ctx.fillStyle = cRim;
        ctx.fillRect(rxMid, y, rw, 1);
      }
    }
  }

  // ========= BẢNG HÌNH KHỐI BẬC PIXEL CHÉO CỐ ĐỊNH (88x84, 0 CẤP PHÁT MỖI FRAME) =========

  // --- GÓC NGANG (RIGHT): ĐUÔI ĐỐI TRỌNG DỐC XUÔI 3 ĐỐT (x = 3..28, y = 46..63) ---
  const SIDE_TAIL_TIP_COLS = [
    [3, 61, 62], [4, 60, 62], [5, 59, 62], [6, 58, 62],
    [7, 57, 62], [8, 56, 62], [9, 55, 62]
  ];
  const SIDE_TAIL_MID_COLS = [
    [10, 54, 61], [11, 53, 61], [12, 52, 61], [13, 51, 61],
    [14, 50, 60], [15, 49, 60], [16, 49, 60], [17, 48, 60], [18, 48, 60]
  ];
  const SIDE_TAIL_BASE_COLS = [
    [19, 47, 59], [20, 47, 59], [21, 46, 59], [22, 46, 59],
    [23, 46, 59], [24, 45, 59], [25, 45, 59], [26, 45, 60], [27, 44, 60]
  ];

  // --- GÓC NGANG (RIGHT): THÂN DỐC ĐẶC TRƯNG HƯƠU CAO CỔ (VAI CAO y=35 -> HÔNG THẤP y=45) ---
  const SIDE_TORSO_COLS = [
    [27, 44, 60], [28, 44, 61], [29, 43, 61], [30, 43, 62],
    [31, 42, 62], [32, 42, 62], [33, 41, 62], [34, 41, 62],
    [35, 40, 62], [36, 40, 62], [37, 39, 62], [38, 39, 62],
    [39, 39, 62], [40, 38, 61], [41, 38, 61], [42, 38, 61],
    [43, 37, 61], [44, 37, 61], [45, 37, 60], [46, 36, 60],
    [47, 36, 60], [48, 36, 59], [49, 35, 59], [50, 35, 58],
    [51, 35, 58], [52, 35, 57], [53, 35, 57], [54, 35, 56],
    [55, 35, 56], [56, 36, 55], [57, 36, 54], [58, 37, 53],
    [59, 38, 51]
  ];

  // Bụng & ức countershading kem vàng uốn dốc lên theo ngực cao
  const SIDE_BELLY_COLS = [
    [32, 59, 62], [33, 59, 62], [34, 58, 62], [35, 58, 62],
    [36, 58, 62], [37, 58, 62], [38, 57, 62], [39, 57, 62],
    [40, 57, 61], [41, 56, 61], [42, 56, 61], [43, 56, 61],
    [44, 55, 61], [45, 55, 60], [46, 54, 60], [47, 54, 60],
    [48, 53, 59], [49, 53, 59], [50, 52, 58], [51, 52, 58],
    [52, 51, 57], [53, 50, 57], [54, 49, 56], [55, 48, 56],
    [56, 47, 55], [57, 46, 54], [58, 45, 53]
  ];

  // --- GÓC NGANG (RIGHT): 4 CHÂN CỘT TRỤ (CHÂN TRƯỚC CỰC DÀI, ĐÁY CHẠM SÁT y = 82) ---
  // Chân sau gần (ngắn hơn chân trước, x = 27..35)
  const SIDE_REAR_THIGH_COLS = [
    [0, 52, 65], [1, 51, 66], [2, 50, 67], [3, 50, 68],
    [4, 50, 68], [5, 51, 68], [6, 52, 67], [7, 53, 66], [8, 55, 64]
  ];
  const SIDE_REAR_SHIN_COLS = [
    [0, 66, 81], [1, 65, 82], [2, 65, 82], [3, 65, 82],
    [4, 65, 82], [5, 66, 82], [6, 68, 82]
  ];

  // Chân sau xa (tối hơn 21%, lệch +5px)
  const SIDE_FAR_REAR_THIGH_COLS = [
    [0, 53, 65], [1, 52, 66], [2, 52, 67], [3, 52, 67],
    [4, 53, 67], [5, 54, 66], [6, 55, 64]
  ];
  const SIDE_FAR_REAR_SHIN_COLS = [
    [0, 66, 81], [1, 66, 82], [2, 66, 82], [3, 66, 82],
    [4, 66, 82], [5, 68, 82]
  ];

  // Chân trước gần (VAI CAO + CỘT CHÂN CỰC DÀI ĐẶC TRƯNG BRACHIOSAURUS, y = 46..82)
  const SIDE_FRONT_SHOULDER_COLS = [
    [0, 47, 62], [1, 46, 63], [2, 45, 64], [3, 45, 65],
    [4, 45, 65], [5, 45, 65], [6, 46, 64], [7, 47, 63], [8, 49, 61]
  ];
  const SIDE_FRONT_SHIN_COLS = [
    [0, 62, 81], [1, 61, 82], [2, 61, 82], [3, 61, 82],
    [4, 61, 82], [5, 61, 82], [6, 62, 82], [7, 64, 82]
  ];

  // Chân trước xa (tối hơn 21%, lệch +5px)
  const SIDE_FAR_FRONT_SHOULDER_COLS = [
    [0, 48, 62], [1, 47, 63], [2, 46, 64], [3, 46, 64],
    [4, 47, 64], [5, 48, 63], [6, 49, 61]
  ];
  const SIDE_FAR_FRONT_SHIN_COLS = [
    [0, 62, 81], [1, 62, 82], [2, 62, 82], [3, 62, 82],
    [4, 62, 82], [5, 64, 82]
  ];

  // --- GÓC NGANG (RIGHT): CỔ DỰNG CAO VÚT 3 ĐỐT (~68 ĐỘ, x = 52..72, y = 8..50) ---
  const SIDE_NECK_BASE_COLS = [
    [0, 35, 50], [1, 33, 50], [2, 31, 49], [3, 29, 48],
    [4, 27, 47], [5, 25, 45], [6, 24, 43], [7, 23, 41],
    [8, 22, 39], [9, 21, 36]
  ];
  const SIDE_NECK_MID_COLS = [
    [0, 22, 36], [1, 20, 34], [2, 18, 32], [3, 17, 30],
    [4, 16, 28], [5, 15, 26], [6, 14, 24], [7, 13, 22]
  ];
  const SIDE_NECK_TOP_COLS = [
    [0, 14, 23], [1, 12, 21], [2, 10, 19], [3, 9, 17],
    [4, 8, 16], [5, 8, 15], [6, 8, 14]
  ];

  // --- GÓC NGANG (RIGHT): ĐẦU BRACHIOSAURUS CÓ VÒM MÀO MŨI CAO ĐẶC TRƯNG (14x12) ---
  const SIDE_HEAD_COLS = [
    [0, 5, 11], [1, 4, 11], [2, 3, 11], [3, 2, 11],
    [4, 1, 11], [5, 1, 11], [6, 1, 11], [7, 2, 11],
    [8, 4, 11], [9, 6, 11], [10, 6, 11], [11, 7, 11],
    [12, 7, 11], [13, 8, 10]
  ];

  // --- GÓC NHÌN TRƯỚC (DOWN) & SAU (UP) — TÁCH LỚP CHIỀU SÂU 2.5D (TÂM x = 44) ---
  const FRONT_BACK_DOME_ROWS = [
    [34, 34, 54], [35, 31, 57], [36, 29, 59], [37, 27, 61],
    [38, 26, 62], [39, 25, 63], [40, 24, 64], [41, 23, 65],
    [42, 23, 65], [43, 22, 66], [44, 22, 66], [45, 22, 66],
    [46, 22, 66], [47, 22, 66], [48, 23, 65], [49, 23, 65],
    [50, 24, 64], [51, 25, 63], [52, 26, 62], [53, 27, 61],
    [54, 28, 60], [55, 29, 59], [56, 31, 57], [57, 33, 55],
    [58, 35, 53], [59, 37, 51], [60, 39, 49]
  ];

  // Cổ dựng cực cao nhìn thẳng (y = 14..45, tâm x = 44)
  const FRONT_NECK_ROWS = [
    [14, 41, 47], [15, 41, 47], [16, 41, 47], [17, 40, 48],
    [18, 40, 48], [19, 40, 48], [20, 40, 48], [21, 40, 48],
    [22, 39, 49], [23, 39, 49], [24, 39, 49], [25, 39, 49],
    [26, 39, 49], [27, 38, 50], [28, 38, 50], [29, 38, 50],
    [30, 38, 50], [31, 37, 51], [32, 37, 51], [33, 37, 51],
    [34, 37, 51], [35, 36, 52], [36, 36, 52], [37, 36, 52],
    [38, 36, 52], [39, 35, 53], [40, 35, 53], [41, 35, 53],
    [42, 36, 52], [43, 37, 51], [44, 38, 50], [45, 39, 49]
  ];

  // Đầu có vòm mào mũi nhìn thẳng (down, y = 3..15, tâm x = 44)
  const FRONT_HEAD_ROWS = [
    [3, 42, 46],  [4, 41, 47],  [5, 40, 48],  [6, 39, 49],
    [7, 38, 50],  [8, 38, 50],  [9, 38, 50],  [10, 39, 49],
    [11, 39, 49], [12, 40, 48], [13, 40, 48], [14, 41, 47],
    [15, 42, 46]
  ];

  // Đầu nhìn từ sau (up, y = 3..14, tâm x = 44)
  const BACK_HEAD_ROWS = [
    [3, 42, 46],  [4, 41, 47],  [5, 40, 48],  [6, 40, 48],
    [7, 39, 49],  [8, 39, 49],  [9, 40, 48],  [10, 40, 48],
    [11, 40, 48], [12, 41, 47], [13, 41, 47]
  ];

  // Chân trụ nhìn thẳng (chân gần dài chạm đáy y = 82; chân xa gọn hơn 2px)
  const FRONT_NEAR_LEG_ROWS = [
    [52, 0, 10], [53, 0, 10], [54, 0, 10], [55, 0, 10],
    [56, 0, 10], [57, 1, 9],  [58, 1, 9],  [59, 1, 9],
    [60, 1, 9],  [61, 1, 9],  [62, 1, 9],  [63, 1, 9],
    [64, 1, 9],  [65, 1, 9],  [66, 1, 9],  [67, 1, 9],
    [68, 1, 9],  [69, 1, 9],  [70, 1, 9],  [71, 1, 9],
    [72, 1, 9],  [73, 1, 9],  [74, 1, 9],  [75, 1, 9],
    [76, 0, 10], [77, 0, 10], [78, 0, 10], [79, 0, 10],
    [80, 0, 10], [81, 0, 10], [82, 1, 9]
  ];

  const FRONT_FAR_LEG_ROWS = [
    [54, 0, 8], [55, 0, 8], [56, 0, 8], [57, 0, 8],
    [58, 1, 7], [59, 1, 7], [60, 1, 7], [61, 1, 7],
    [62, 1, 7], [63, 1, 7], [64, 1, 7], [65, 1, 7],
    [66, 1, 7], [67, 1, 7], [68, 1, 7], [69, 1, 7],
    [70, 1, 7], [71, 1, 7], [72, 1, 7], [73, 1, 7],
    [74, 1, 7], [75, 1, 7], [76, 0, 8], [77, 0, 8],
    [78, 0, 8], [79, 0, 8], [80, 1, 7]
  ];

  // Đuôi đối trọng nhìn từ sau (up: gốc ở hông y = 52..62, thu gọn xuống y = 76)
  const BACK_TAIL_ROWS = [
    [52, 39, 49], [53, 39, 49], [54, 39, 49], [55, 40, 48],
    [56, 40, 48], [57, 40, 48], [58, 41, 47], [59, 41, 47],
    [60, 41, 47], [61, 42, 47], [62, 42, 47], [63, 42, 47],
    [64, 43, 47], [65, 43, 47], [66, 44, 48], [67, 44, 48],
    [68, 45, 48], [69, 45, 48], [70, 45, 48], [71, 46, 48],
    [72, 46, 48], [73, 47, 49], [74, 47, 49], [75, 48, 49]
  ];

  // --- DÁNG NGỦ / BẤT TỈNH (KO_DOWN) GÓC NGANG (y = 52..82) ---
  const KO_TORSO_COLS = [
    [22, 65, 78], [23, 64, 79], [24, 63, 80], [25, 62, 80],
    [26, 61, 81], [27, 60, 81], [28, 59, 81], [29, 58, 82],
    [30, 58, 82], [31, 57, 82], [32, 56, 82], [33, 56, 82],
    [34, 55, 82], [35, 55, 82], [36, 54, 82], [37, 54, 82],
    [38, 53, 82], [39, 53, 82], [40, 53, 82], [41, 52, 82],
    [42, 52, 82], [43, 52, 82], [44, 52, 82], [45, 52, 82],
    [46, 53, 82], [47, 53, 82], [48, 53, 82], [49, 54, 82],
    [50, 54, 82], [51, 55, 82], [52, 56, 82], [53, 57, 82],
    [54, 58, 82], [55, 59, 82], [56, 61, 81], [57, 63, 81]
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
   * Vẽ trọn vẹn tư thế Brachiosaurus cho cả Pre-baked Sheet (drawFrame) và Live 120-240FPS+ (drawLive)
   */
  function renderBrachiosaurusPose(ctx, dir, pose, pal, shading) {
    const farFn = (shading && typeof shading.farLimbColor === 'function')
      ? (c) => shading.farLimbColor(c, 0.21)
      : (c) => darkenHex(c, 0.21);

    const hideTones = buildFourTones(
      pal.base || '#6b7d5c',
      pal.midShadow || pal.dark || '#48573d',
      pal.deepShadow || pal.deep || '#2b3625',
      pal.rimHighlight || pal.light || '#9db086',
      shading
    );

    const accentBase = pal.accent || '#e6c98a';
    const spotTones = buildFourTones(
      accentBase,
      pal.accentDark || darkenHex(accentBase, 0.26),
      darkenHex(accentBase, 0.45),
      pal.accentLight || lightenHex(accentBase, 0.24),
      shading
    );

    const belly = pal.belly || '#efe5c8';
    const bellyShadow = darkenHex(belly, 0.22);
    const nail = '#e5ddc7';
    const nailShadow = '#a89f87';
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

      // Đuôi đối trọng duỗi nghỉ chạm đất (x = 5..23)
      for (let i = 0; i < 18; i++) {
        const tx = 5 + i;
        const h = Math.max(2, Math.round(2 + (i / 18) * 8));
        const ty = 82 - h;
        px(ctx, tx, ty, 1, 1, hideTones.rimHighlight);
        px(ctx, tx, ty + 1, 1, Math.max(1, h - 2), hideTones.base);
        px(ctx, tx, 81, 1, 1, hideTones.deep);
      }

      // Thân vòm lớn nằm nghỉ chạm đáy y = 82
      drawSteppedCols(ctx, 0, br, KO_TORSO_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
      px(ctx, 32, 58 + br, 5, 4, spotTones.midShadow);
      px(ctx, 33, 58 + br, 3, 3, spotTones.base);
      px(ctx, 42, 55 + br, 6, 4, spotTones.midShadow);
      px(ctx, 43, 55 + br, 4, 3, spotTones.base);

      // Chân trước & sau gập gọn chạm đáy y = 82
      px(ctx, 27, 75, 9, 7, hideTones.midShadow);
      px(ctx, 27, 75, 8, 2, hideTones.base);
      px(ctx, 27, 81, 9, 1, hideTones.deep);
      px(ctx, 34, 79, 3, 3, nail);

      px(ctx, 45, 73, 11, 9, hideTones.midShadow);
      px(ctx, 45, 73, 10, 2, hideTones.base);
      px(ctx, 45, 81, 11, 1, hideTones.deep);
      px(ctx, 54, 79, 3, 3, nail);

      // Cổ dài đặt êm sát mặt đất về trước (x = 55..75)
      for (let i = 0; i < 20; i++) {
        const nx = 55 + i;
        const ny = Math.round(69 + Math.sin((i / 19) * Math.PI) * 3) + br;
        const nh = Math.max(5, Math.round(10 - (i / 19) * 4));
        px(ctx, nx, ny, 1, 1, hideTones.rimHighlight);
        px(ctx, nx, ny + 1, 1, Math.max(1, nh - 3), hideTones.base);
        px(ctx, nx, ny + nh - 2, 1, 1, hideTones.midShadow);
        px(ctx, nx, ny + nh - 1, 1, 1, belly);
      }

      // Đầu có vòm mào mũi đặt sát đất (y = 70..81), mắt nhắm
      drawSteppedCols(ctx, 72, 70 + br, SIDE_HEAD_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
      px(ctx, 76, 71 + br, 3, 2, spotTones.base);
      px(ctx, 76, 76 + br, 3, 1, pal.outline || '#0b0d12');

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

    // Đòn Dậm Chân Chấn Động (claw_smash): nhấc vai & 2 chân trước lúc lấy đà (ant), giáng mạnh lúc strike (str)
    const rearUpY = Math.round(-ant * 5.0 + str * 1.5);
    const stompLift = Math.round(-ant * 6.0);

    // 2. GÓC NHÌN THẲNG TỪ TRƯỚC (DOWN)
    if (dir === 'down') {
      const swayX = Math.round(n0.dx * 0.45);
      const stepFL = Math.min(0, Math.round(legFL.y * 0.75) + stompLift);
      const stepFR = Math.min(0, Math.round(legFR.y * 0.75) + stompLift);
      const rearStepL = Math.min(0, Math.round(legBL.y * 0.65));
      const rearStepR = Math.min(0, Math.round(legBR.y * 0.65));

      // 2a. Chân sau bên xa (tối hơn 21%)
      drawSteppedRows(ctx, 21, bobY + rearStepL, FRONT_FAR_LEG_ROWS, hideTones, { far: true, rimTop: false });
      px(ctx, 22, 78 + bobY + rearStepL, 2, 2, nailFar);
      px(ctx, 25, 78 + bobY + rearStepL, 2, 2, nailFar);

      drawSteppedRows(ctx, 59, bobY + rearStepR, FRONT_FAR_LEG_ROWS, hideTones, { far: true, rimTop: false });
      px(ctx, 61, 78 + bobY + rearStepR, 2, 2, nailFar);
      px(ctx, 64, 78 + bobY + rearStepR, 2, 2, nailFar);

      // 2b. Vòm ngực vai cao đồ sộ
      drawSteppedRows(ctx, 0, bobY + Math.round(rearUpY * 0.5), FRONT_BACK_DOME_ROWS, hideTones, { rimTop: true, rimRows: 3, ridgeCenter: true });
      // Đốm hươu cao cổ vai hai bên
      px(ctx, 27, 40 + bobY, 5, 4, spotTones.midShadow);
      px(ctx, 28, 40 + bobY, 3, 3, spotTones.base);
      px(ctx, 56, 40 + bobY, 5, 4, spotTones.midShadow);
      px(ctx, 57, 40 + bobY, 3, 3, spotTones.base);
      // Ức ngực countershading kem vàng
      px(ctx, 35, 48 + bobY, 18, 10, belly);
      px(ctx, 37, 57 + bobY, 14, 3, bellyShadow);
      px(ctx, 36, 48 + bobY, 16, 2, lightenHex(belly, 0.14));

      // 2c. Hai chân trước cực dài cột trụ (đáy chạm sát y = 82)
      drawSteppedRows(ctx, 26, stepFL, FRONT_NEAR_LEG_ROWS, hideTones, { rimTop: false });
      px(ctx, 27, 79 + stepFL, 2, 3, nail);
      px(ctx, 30, 79 + stepFL, 3, 3, nail);
      px(ctx, 34, 79 + stepFL, 2, 3, nail);
      px(ctx, 27, 81 + stepFL, 9, 1, nailShadow);

      drawSteppedRows(ctx, 51, stepFR, FRONT_NEAR_LEG_ROWS, hideTones, { rimTop: false });
      px(ctx, 52, 79 + stepFR, 2, 3, nail);
      px(ctx, 55, 79 + stepFR, 3, 3, nail);
      px(ctx, 59, 79 + stepFR, 2, 3, nail);
      px(ctx, 52, 81 + stepFR, 9, 1, nailShadow);

      // Sóng bụi dậm đất khi strike (0% shadowBlur)
      if (str > 0.35) {
        px(ctx, 21, 80, 5, 2, spotTones.rimHighlight);
        px(ctx, 62, 80, 5, 2, spotTones.rimHighlight);
        px(ctx, 39, 81, 10, 1, spotTones.base);
      }

      // 2d. Cổ dựng cao vút ở tiền cảnh (đè trước mũi yên với headOverlayRatio = 0.54)
      const neckOffX = Math.round(swayX + glanceX * 0.6);
      const neckOffY = Math.max(-2, Math.round(bobY + rearUpY * 0.6 + n1.dy * 0.45));
      drawSteppedRows(ctx, neckOffX, neckOffY, FRONT_NECK_ROWS, hideTones, { rimTop: false, ridgeCenter: false });
      for (let ny = 16; ny <= 43; ny++) {
        const hw = ny < 24 ? 1 : (ny < 34 ? 2 : 3);
        px(ctx, 44 - hw + neckOffX, ny + neckOffY, hw * 2 + 1, 1, ny > 40 ? bellyShadow : belly);
      }
      // Đốm hổ phách dọc hai bên cổ
      px(ctx, 39 + neckOffX, 24 + neckOffY, 2, 3, spotTones.base);
      px(ctx, 48 + neckOffX, 31 + neckOffY, 2, 3, spotTones.base);

      // 2e. Đầu có vòm mào mũi nhìn thẳng
      const headOffX = Math.round(neckOffX + glanceX * 0.9 + n2.dx * 0.5);
      const headOffY = Math.max(-2, Math.round(neckOffY + glanceY * 0.5));
      drawSteppedRows(ctx, headOffX, headOffY, FRONT_HEAD_ROWS, hideTones, { rimTop: true, rimRows: 2 });
      // Vòm mào mũi vàng cát nổi bật
      const crestW = isMale ? 5 : 3;
      px(ctx, 44 - Math.floor(crestW / 2) + headOffX, 3 + headOffY, crestW, 3, spotTones.base);
      px(ctx, 44 - Math.floor(crestW / 2) + headOffX, 3 + headOffY, crestW, 1, elemGlow || spotTones.rimHighlight);

      if (isBlink) {
        px(ctx, 39 + headOffX, 9 + headOffY, 3, 1, pal.outline || '#0b0d12');
        px(ctx, 47 + headOffX, 9 + headOffY, 3, 1, pal.outline || '#0b0d12');
      } else if (isCute) {
        px(ctx, 39 + headOffX, 7 + headOffY, 3, 3, pal.eye || '#12141c');
        px(ctx, 39 + headOffX, 7 + headOffY, 1, 1, '#ffffff');
        px(ctx, 41 + headOffX, 9 + headOffY, 1, 1, '#dff4ff');
        px(ctx, 47 + headOffX, 7 + headOffY, 3, 3, pal.eye || '#12141c');
        px(ctx, 49 + headOffX, 7 + headOffY, 1, 1, '#ffffff');
        px(ctx, 47 + headOffX, 9 + headOffY, 1, 1, '#dff4ff');
      } else {
        px(ctx, 39 + headOffX, 8 + headOffY, 3, 2, pal.eyeWhite || '#f8fafc');
        px(ctx, 40 + headOffX, 8 + headOffY, 2, 2, pal.eye || '#12141c');
        px(ctx, 40 + headOffX, 8 + headOffY, 1, 1, '#ffffff');
        px(ctx, 47 + headOffX, 8 + headOffY, 3, 2, pal.eyeWhite || '#f8fafc');
        px(ctx, 47 + headOffX, 8 + headOffY, 2, 2, pal.eye || '#12141c');
        px(ctx, 48 + headOffX, 8 + headOffY, 1, 1, '#ffffff');
      }
      px(ctx, 42 + headOffX, 11 + headOffY, 1, 1, hideTones.deep);
      px(ctx, 46 + headOffX, 11 + headOffY, 1, 1, hideTones.deep);
      px(ctx, 41 + headOffX, 14 + headOffY, 7, 1, hideTones.midShadow);
      return;
    }

    // 3. GÓC NHÌN TỪ SAU (UP)
    if (dir === 'up') {
      const swayX = Math.round(n0.dx * 0.45);
      const tailSwayX = Math.round(t1.dx * 1.1);
      const stepFL = Math.min(0, Math.round(legFL.y * 0.65) + stompLift);
      const stepFR = Math.min(0, Math.round(legFR.y * 0.65) + stompLift);
      const stepBL = Math.min(0, Math.round(legBL.y * 0.75));
      const stepBR = Math.min(0, Math.round(legBR.y * 0.75));

      // 3a. Cổ dựng cao vút & gáy vươn phía trước (hậu cảnh)
      const neckOffX = Math.round(swayX + glanceX * 0.5);
      const neckOffY = Math.max(-2, Math.round(bobY + rearUpY * 0.5 + n1.dy * 0.45));
      drawSteppedRows(ctx, neckOffX, neckOffY, FRONT_NECK_ROWS, hideTones, { rimTop: true, rimRows: 2, ridgeCenter: true });
      drawSteppedRows(ctx, neckOffX, neckOffY, BACK_HEAD_ROWS, hideTones, { rimTop: true, rimRows: 2 });
      px(ctx, 43 + neckOffX, 3 + neckOffY, 3, 2, elemGlow || spotTones.rimHighlight);
      // Đốm hổ phách dọc sống gáy
      for (let sy = 15; sy <= 33; sy += 6) {
        const sw = isMale ? 4 : 2;
        px(ctx, 44 - Math.floor(sw / 2) + neckOffX, sy + neckOffY, sw, 3, spotTones.base);
        px(ctx, 44 - Math.floor(sw / 2) + neckOffX, sy + neckOffY, sw, 1, elemGlow || spotTones.rimHighlight);
      }

      // 3b. Hai chân trước lấp ló hai bên vai (xa hơn -> tối 21%)
      drawSteppedRows(ctx, 21, bobY + stepFL, FRONT_FAR_LEG_ROWS, hideTones, { far: true, rimTop: false });
      drawSteppedRows(ctx, 59, bobY + stepFR, FRONT_FAR_LEG_ROWS, hideTones, { far: true, rimTop: false });

      // 3c. Vòm lưng rộng dốc đều (tâm lưng y = 43 -> vị trí yên cưỡi chuẩn giữa lưng, không đội lên cổ)
      drawSteppedRows(ctx, 0, bobY, FRONT_BACK_DOME_ROWS, hideTones, { rimTop: true, rimRows: 3, ridgeCenter: true });
      px(ctx, 28, 39 + bobY, 5, 4, spotTones.midShadow);
      px(ctx, 29, 39 + bobY, 3, 3, spotTones.base);
      px(ctx, 55, 39 + bobY, 5, 4, spotTones.midShadow);
      px(ctx, 56, 39 + bobY, 3, 3, spotTones.base);
      px(ctx, 32, 48 + bobY, 4, 3, hideTones.deep);
      px(ctx, 52, 48 + bobY, 4, 3, hideTones.deep);

      // 3d. Hai chân sau cột trụ (đáy chạm sát y = 82)
      drawSteppedRows(ctx, 26, stepBL, FRONT_NEAR_LEG_ROWS, hideTones, { rimTop: false });
      px(ctx, 27, 80 + stepBL, 9, 2, hideTones.deep);
      drawSteppedRows(ctx, 51, stepBR, FRONT_NEAR_LEG_ROWS, hideTones, { rimTop: false });
      px(ctx, 52, 80 + stepBR, 9, 2, hideTones.deep);

      // 3e. Đuôi đối trọng buông mềm mại ở tiền cảnh (khớp tailOverlayRatio 0.34)
      for (let i = 0; i < BACK_TAIL_ROWS.length; i++) {
        const row = BACK_TAIL_ROWS[i];
        const ratio = i / BACK_TAIL_ROWS.length;
        const shiftX = Math.round(tailSwayX * ratio * ratio);
        const y = row[0] + bobY;
        const x0 = row[1] + shiftX;
        const x1 = row[2] + shiftX;
        const w = x1 - x0 + 1;
        px(ctx, x0, y, w, 1, i > 17 ? hideTones.midShadow : hideTones.base);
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

    const tailLift0 = Math.round(t0.dy * 0.55 + ant * 1.5);
    const tailLift1 = Math.round(t1.dy * 0.85 + ant * 2.5);
    const tailLift2 = Math.round(t2.dy * 1.15 + ant * 3.5);

    const neckShiftX = Math.round(n0.dx * 0.45 + glanceX * 0.4 - ant * 1.5 + str * 1.0);
    const neckShiftY = Math.max(-3, Math.round(bobY + rearUpY * 0.7 + n0.dy * 0.45 + glanceY * 0.35));
    const midNeckX = Math.round(neckShiftX + n1.dx * 0.55 + glanceX * 0.5);
    const midNeckY = Math.max(-3, Math.round(neckShiftY + n1.dy * 0.55 + glanceY * 0.45));
    const topNeckX = Math.max(-3, Math.min(2, Math.round(midNeckX + n2.dx * 0.65 + glanceX * 0.7)));
    const topNeckY = Math.max(-2, Math.min(4, Math.round(midNeckY + n2.dy * 0.65 + glanceY * 0.5)));

    // 4a. HAI CHÂN BÊN XA (TỐI HƠN 21% VÀ ĐẶT LỆCH +5PX SO VỚI HAI CHÂN GẦN)
    const farRearHipX = Math.round(32 + legBL.x * 0.5);
    const farRearFootX = Math.round(33 + legBL.x * 0.8);
    const farRearLiftY = Math.min(0, Math.round(legBL.y * 0.85));
    const farRearKneeY = bobY + Math.round(farRearLiftY * 0.45);
    drawSteppedCols(ctx, farRearHipX, farRearKneeY, SIDE_FAR_REAR_THIGH_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    drawSteppedCols(ctx, farRearFootX, farRearLiftY, SIDE_FAR_REAR_SHIN_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    px(ctx, farRearFootX + 4, 80 + farRearLiftY, 2, 2, nailFar);
    px(ctx, farRearFootX + 2, 81 + farRearLiftY, 2, 1, nailFar);

    const farFrontShX = Math.round(54 + legFL.x * 0.5 - rec * 0.5);
    const farFrontFootX = Math.round(55 + legFL.x * 0.8);
    const farFrontLiftY = Math.min(0, Math.round(legFL.y * 0.85) + stompLift);
    const farFrontKneeY = bobY + Math.round(rearUpY * 0.5) + Math.round(farFrontLiftY * 0.45);
    drawSteppedCols(ctx, farFrontShX, farFrontKneeY, SIDE_FAR_FRONT_SHOULDER_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    drawSteppedCols(ctx, farFrontFootX, farFrontLiftY, SIDE_FAR_FRONT_SHIN_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    px(ctx, farFrontFootX + 4, 80 + farFrontLiftY, 2, 2, nailFar);
    px(ctx, farFrontFootX + 2, 81 + farFrontLiftY, 2, 1, nailFar);

    // 4b. ĐUÔI ĐỐI TRỌNG DỐC XUÔI 3 ĐỐT (4 SẮC ĐỘ, BẬC PIXEL CHÉO)
    drawSteppedCols(ctx, 0, bobY + tailLift2, SIDE_TAIL_TIP_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
    drawSteppedCols(ctx, 0, bobY + tailLift1, SIDE_TAIL_MID_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 2 });
    drawSteppedCols(ctx, 0, bobY + tailLift0, SIDE_TAIL_BASE_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
    px(ctx, 19, 58 + bobY + tailLift0, 7, 1, bellyShadow);
    px(ctx, 21, 49 + bobY + tailLift0, 3, 2, spotTones.midShadow);

    // 4c. THÂN DỐC HƯƠU CAO CỔ (VAI CAO, LƯNG DỐC XUÔI VỀ HÔNG, 4 SẮC ĐỘ & ĐỐM GỖ ĐỎ ĐỘC BẢN)
    const torsoOffY = bobY + Math.round(rearUpY * 0.45);
    drawSteppedCols(ctx, 0, torsoOffY, SIDE_TORSO_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });

    // Bụng & ức kem vàng countershading
    for (let i = 0; i < SIDE_BELLY_COLS.length; i++) {
      const bc = SIDE_BELLY_COLS[i];
      const bh = bc[2] - bc[1] + 1;
      px(ctx, bc[0], bc[1] + torsoOffY, 1, Math.max(1, bh - 1), belly);
      px(ctx, bc[0], bc[2] + torsoOffY, 1, 1, bellyShadow);
    }

    // Hoa văn đốm hươu cao cổ / vỏ cây gỗ đỏ đặc trưng của Brachiosaurus
    px(ctx, 32, 45 + torsoOffY, 5, 4, spotTones.midShadow);
    px(ctx, 33, 45 + torsoOffY, 3, 3, spotTones.base);
    px(ctx, 40, 41 + torsoOffY, 6, 4, spotTones.midShadow);
    px(ctx, 41, 41 + torsoOffY, 4, 3, spotTones.base);
    px(ctx, 48, 38 + torsoOffY, 6, 5, spotTones.midShadow);
    px(ctx, 49, 38 + torsoOffY, 4, 4, isMale ? spotTones.rimHighlight : spotTones.base);
    px(ctx, 36, 52 + torsoOffY, 4, 3, hideTones.deep);
    px(ctx, 45, 48 + torsoOffY, 4, 3, hideTones.deep);

    // Điểm sáng nguyên tố dọc sống vai (nếu có)
    if (elemGlow) {
      px(ctx, 35, 40 + torsoOffY, 3, 1, elemGlow);
      px(ctx, 43, 37 + torsoOffY, 3, 1, elemGlow);
      px(ctx, 51, 35 + torsoOffY, 3, 1, elemGlow);
    }

    // 4d. CỔ DỰNG CAO VÚT 3 ĐỐT (~68 ĐỘ, NỐI LIỀN VAI CAO LÊN ĐỈNH KHUNG)
    drawSteppedCols(ctx, 52 + neckShiftX, neckShiftY, SIDE_NECK_BASE_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
    drawSteppedCols(ctx, 59 + midNeckX, midNeckY, SIDE_NECK_MID_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 1 });
    drawSteppedCols(ctx, 64 + topNeckX, topNeckY, SIDE_NECK_TOP_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });

    // Cổ họng kem vàng mượt dọc cạnh trước cổ cao
    for (let i = 0; i < 8; i++) {
      px(ctx, 56 + Math.round(i * 0.75) + neckShiftX, 47 - Math.round(i * 1.5) + neckShiftY, 2, 2, belly);
    }
    for (let i = 0; i < 7; i++) {
      px(ctx, 62 + Math.round(i * 0.7) + midNeckX, 33 - Math.round(i * 1.7) + midNeckY, 2, 2, belly);
    }
    for (let i = 0; i < 5; i++) {
      px(ctx, 66 + Math.round(i * 0.7) + topNeckX, 20 - Math.round(i * 1.3) + topNeckY, 2, 1, belly);
    }

    // Đốm hổ phách đặc trưng chạy dọc sống cổ cao
    px(ctx, 55 + neckShiftX, 31 + neckShiftY, 3, 3, spotTones.base);
    px(ctx, 60 + midNeckX, 21 + midNeckY, 3, 3, spotTones.base);
    px(ctx, 64 + topNeckX, 13 + topNeckY, 2, 2, elemGlow || spotTones.rimHighlight);

    // 4e. ĐẦU BRACHIOSAURUS CÓ VÒM MÀO MŨI CAO ĐẶC TRƯNG (x <= 86, y >= 2, KHÔNG TRÀN VIỀN 88x84)
    const hx = Math.min(73, 69 + topNeckX);
    const hy = Math.max(2, 3 + topNeckY);
    drawSteppedCols(ctx, hx, hy, SIDE_HEAD_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 1 });

    // Vòm mào mũi (nasal crest) đặc trưng nổi bật — Con Đực cao & rực vàng hơn
    const crestBoost = isMale ? 1 : 0;
    px(ctx, hx + 4, hy + 1 - crestBoost, 3, 2 + crestBoost, spotTones.base);
    px(ctx, hx + 4, hy + 1 - crestBoost, 3, 1, elemGlow || spotTones.rimHighlight);
    px(ctx, hx + 6, hy + 3, 2, 1, hideTones.deep); // Lỗ mũi nằm cao trên vòm mào mũi!
    px(ctx, hx + 5, hy + 10, 7, 1, belly); // Cằm kem vàng
    px(ctx, hx + 8, hy + 9, 5, 1, hideTones.deep); // Đường miệng hiền hòa

    // Mắt Brachiosaurus (Thú Non to long lanh 2 đốm sáng, Trưởng Thành hiền hòa điềm tĩnh)
    if (isBlink) {
      px(ctx, hx + 4, hy + 6, 3, 1, pal.outline || '#0b0d12');
    } else if (isCute) {
      px(ctx, hx + 4, hy + 5, 3, 3, pal.eye || '#12141c');
      px(ctx, hx + 4, hy + 5, 1, 1, '#ffffff');
      px(ctx, hx + 6, hy + 7, 1, 1, '#dff4ff');
      px(ctx, hx + 3, hy + 8, 2, 1, '#e89ca0');
    } else {
      px(ctx, hx + 4, hy + 5, 3, 2, pal.eyeWhite || '#f8fafc');
      px(ctx, hx + 5, hy + 5, 2, 2, pal.eye || '#12141c');
      px(ctx, hx + 5, hy + 5, 1, 1, '#ffffff');
      px(ctx, hx + 3, hy + 4, 4, 1, hideTones.rimHighlight);
    }

    // 4f. HAI CHÂN BÊN GẦN (CHÂN TRƯỚC CỘT TRỤ DÀI VƯỢT TRỘI, ĐÁY CHẠM SÁT y = 82)
    // Chân sau gần (BR) tại x = 27..35
    const nearRearHipX = Math.round(27 + legBR.x * 0.5);
    const nearRearFootX = Math.round(28 + legBR.x * 0.8);
    const nearRearLiftY = Math.min(0, Math.round(legBR.y * 0.85));
    const nearRearKneeY = bobY + Math.round(nearRearLiftY * 0.45);
    drawSteppedCols(ctx, nearRearHipX, nearRearKneeY, SIDE_REAR_THIGH_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 2 });
    px(ctx, nearRearHipX + 2, 54 + nearRearKneeY, 3, 3, hideTones.rimHighlight);
    drawSteppedCols(ctx, nearRearFootX, nearRearLiftY, SIDE_REAR_SHIN_COLS, hideTones, { rimTop: false, deepThick: 1 });
    px(ctx, nearRearFootX + 1, 80 + nearRearLiftY, 2, 2, nail);
    px(ctx, nearRearFootX + 4, 80 + nearRearLiftY, 2, 2, nail);
    px(ctx, nearRearFootX + 6, 80 + nearRearLiftY, 2, 2, nail);
    px(ctx, nearRearFootX + 1, 82 + nearRearLiftY, 7, 1, nailShadow);

    // Chân trước gần (FR) cực dài tại x = 49..58
    const nearFrontShX = Math.round(49 + legFR.x * 0.5);
    const nearFrontFootX = Math.round(50 + legFR.x * 0.8);
    const nearFrontLiftY = Math.min(0, Math.round(legFR.y * 0.85) + stompLift);
    const nearFrontKneeY = torsoOffY + Math.round(nearFrontLiftY * 0.45);
    drawSteppedCols(ctx, nearFrontShX, nearFrontKneeY, SIDE_FRONT_SHOULDER_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
    px(ctx, nearFrontShX + 2, 49 + nearFrontKneeY, 4, 3, hideTones.rimHighlight);
    px(ctx, nearFrontShX + 1, 58 + nearFrontKneeY, 2, 3, hideTones.deep);
    drawSteppedCols(ctx, nearFrontFootX, nearFrontLiftY, SIDE_FRONT_SHIN_COLS, hideTones, { rimTop: false, deepThick: 1 });
    px(ctx, nearFrontFootX + 2, 80 + nearFrontLiftY, 2, 2, nail);
    px(ctx, nearFrontFootX + 5, 80 + nearFrontLiftY, 2, 2, nail);
    px(ctx, nearFrontFootX + 7, 80 + nearFrontLiftY, 2, 2, nail);
    px(ctx, nearFrontFootX + 2, 82 + nearFrontLiftY, 7, 1, nailShadow);

    // Hiệu ứng bụi đất dậm chân khi strike (0% shadowBlur)
    if (str > 0.35) {
      px(ctx, nearFrontFootX - 3, 81, 4, 2, spotTones.rimHighlight);
      px(ctx, nearFrontFootX + 9, 80, 5, 2, spotTones.rimHighlight);
      px(ctx, nearFrontFootX + 12, 78, 3, 2, spotTones.base);
    }

    if (dir === 'left') ctx.restore();
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 88x84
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

  const BRACHIOSAURUS_MODEL = {
    id: 'brachiosaurus',
    name: 'Brachiosaurus',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 168,
    displayH: 160,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile cho Titan cổ đứng Tier 4
    touchRadius: 76,

    // Z-Order 4 hướng: down -> cổ dựng cao & mào mũi đè trước mũi yên; up -> đuôi đè sau lưng người cưỡi
    headOverlayRatio: 0.54,
    tailOverlayRatio: 0.34,

    // Điểm neo chuẩn 4 hướng đồng bộ tuyệt đối với lưới 88x84 -> 168x160
    headAnchor: {
      down:  { x: 0,   y: -131 },
      up:    { x: 0,   y: -133 },
      left:  { x: -57, y: -131 },
      right: { x: 57,  y: -131 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -68 },
      up:    { x: 0,  y: -66 },
      left:  { x: 2,  y: -72 },
      right: { x: -2, y: -72 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -68 },
      up:    { x: 0,  y: -66 },
      left:  { x: 2,  y: -72 },
      right: { x: -2, y: -72 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -121 },
      up:    { x: 0,   y: -137 },
      left:  { x: -73, y: -125 },
      right: { x: 73,  y: -125 }
    },
    muzzleAnchor: {
      down:  { x: 0,   y: -118 },
      up:    { x: 0,   y: -140 },
      left:  { x: -76, y: -125 },
      right: { x: 76,  y: -125 }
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
      const stride = isWalkA ? 3.0 : isWalkB ? -3.0 : 0;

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
        neck0: { dx: isWalkA ? 0.5 : isWalkB ? -0.5 : 0, dy: isBlink ? 0.4 : 0 },
        neck1: { dx: isWalkA ? 0.7 : isWalkB ? -0.7 : 0, dy: isBlink ? 0.5 : 0 },
        neck2: { dx: isWalkA ? 0.9 : isWalkB ? -0.9 : 0, dy: isBlink ? 0.6 : 0 },
        tail0: { dx: isWalkA ? -0.7 : isWalkB ? 0.7 : 0, dy: isWalkA ? -0.5 : isWalkB ? 0.5 : 0 },
        tail1: { dx: isWalkA ? -1.0 : isWalkB ? 1.0 : 0, dy: isWalkA ? -0.8 : isWalkB ? 0.8 : 0 },
        tail2: { dx: isWalkA ? -1.3 : isWalkB ? 1.3 : 0, dy: isWalkA ? -1.1 : isWalkB ? 1.1 : 0 },
        legFL: { x: -stride * 0.8, y: isWalkB ? -2.2 : 0 },
        legBR: { x: -stride * 0.8, y: isWalkB ? -2.0 : 0 },
        legFR: { x: stride * 0.8,  y: isWalkA ? -2.2 : 0 },
        legBL: { x: stride * 0.8,  y: isWalkA ? -2.0 : 0 }
      };
      renderBrachiosaurusPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với cổ dựng cao 3 đốt, đòn Dậm Chân Chấn Động & dáng bước 4 chân cột trụ (0% shadowBlur)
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
        legFL: limbs[0] || { x: 0, y: 0 },
        legBR: limbs[1] || { x: 0, y: 0 },
        legFR: limbs[2] || { x: 0, y: 0 },
        legBL: limbs[3] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderBrachiosaurusPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[BRACHIOSAURUS_MODEL.id] = BRACHIOSAURUS_MODEL;
})();
