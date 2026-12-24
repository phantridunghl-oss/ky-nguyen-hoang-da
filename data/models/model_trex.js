/**
 * Đường dẫn lưu file: data/models/model_trex.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #21 (Mở đầu Đợt 5 — Đỉnh Cao & Thủy Sinh)
 * Loài: T-Rex (id: 'trex') — Hệ Cạn | Tier 3 King Apex (HP 530, ATK 48, Bạo Chúa Kỷ Phấn Trắng, Hàm Nghiền Xương)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Lưới 56x56 (Tier 3 King Apex), weightClass 'colossal', limbCount 2, Pre-baked Sheet (6 frame cốt lõi)
 *   + drawLive siêu tốc qua Offscreen Scratch Canvas 56x56 tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur).
 * - Góc ngang (right / left): thấy rõ cả hai chân, chân xa tối hơn 20% và lệch 5px so với chân gần;
 *   thân vòm và đuôi 2 đốt thon dần mượt mà bằng các bậc pixel chéo (không dùng khối chữ nhật lớn);
 *   đổ khối 4 sắc độ rõ ràng (bóng sâu deep, bóng vừa midShadow, nền base, viền sáng phía trên rimHighlight).
 * - Góc down / up: tách lớp chiều sâu 2.5D giữa đầu, thân, chân và đuôi thon dần theo bậc pixel chéo.
 * - Khác biệt giới tính: Con Đực (♂) gờ xương mày vàng kim dựng dày uy quyền + vảy gai gáy nổi đậm;
 *   Con Cái (♀) dáng thân săn chắc đẫy đà với gờ mày gọn sắc nét.
 * - Giữ nguyên toàn bộ id, tên anchor (headAnchor, spineAnchor, saddleAnchor, mouthAnchor, muzzleAnchor),
 *   touchRadius (54px) và API drawFrame / drawLive; cập nhật spineAnchor & saddleAnchor khớp hình mới.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 56x56 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 56;
  const CELL_H = 56;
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

  /**
   * Làm tối màu hex theo tỷ lệ (mặc định 20%) dùng làm fallback chuẩn khi không có Shading.farLimbColor
   */
  function darkenHex(hex, ratio) {
    if (typeof hex !== 'string' || hex.charAt(0) !== '#') return hex || '#1a1a22';
    let h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const num = parseInt(h, 16);
    if (Number.isNaN(num)) return hex;
    const f = Math.max(0, Math.min(1, 1 - (ratio || 0.20)));
    const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * f)));
    const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * f)));
    const b = Math.max(0, Math.min(255, Math.round((num & 255) * f)));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  function lightenHex(hex, ratio) {
    if (typeof hex !== 'string' || hex.charAt(0) !== '#') return hex || '#f0e0d0';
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
   * Vẽ khối giải phẫu theo từng cột bậc pixel chéo [dx, yTop, yBot] với đúng 4 sắc độ:
   * - viền sáng phía trên (rimHighlight)
   * - nền thân (base)
   * - bóng vừa (midShadow)
   * - bóng sâu phía dưới (deep)
   * Khi opts.far = true, tự động chuyển sang bộ 4 sắc độ tối hơn 20%.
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
   * với 4 sắc độ (viền sáng đỉnh, nền, bóng vừa rìa bên, bóng sâu chân/góc khuất).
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

      // Lớp nền theo độ sâu dọc
      ctx.fillStyle = isBotDeep ? cDeep : (isBotMid ? cMid : cBase);
      ctx.fillRect(x0, y, w, 1);

      // Bo bóng vừa và bóng sâu ở 2 cạnh hông tạo khối trụ 2.5D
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

      // Viền sáng phía trên (rimHighlight)
      if (isTopBand) {
        const inset = w >= 6 ? 1 : 0;
        ctx.fillStyle = cRim;
        ctx.fillRect(x0 + inset, y, Math.max(1, w - inset * 2), 1);
      } else if (ridgeCenter && w >= 4 && !isBotDeep) {
        // Sống lưng / sống đuôi nổi sáng chạy dọc trục giữa
        const rw = w >= 10 ? 4 : (w >= 6 ? 2 : 1);
        const rxMid = x0 + Math.floor((w - rw) / 2);
        ctx.fillStyle = cRim;
        ctx.fillRect(rxMid, y, rw, 1);
      }
    }
  }

  // ========= BẢNG HÌNH KHỐI BẬC PIXEL CHÉO (CỐ ĐỊNH, 0 CẤP PHÁT MỖI FRAME) =========

  // Góc ngang (right): Đuôi 2 đốt thon dần mượt mà bằng bậc pixel chéo (x = 1..18)
  const SIDE_TAIL_TIP_COLS = [
    [1, 28, 29],
    [2, 27, 29],
    [3, 27, 30],
    [4, 26, 30],
    [5, 26, 30],
    [6, 25, 30],
    [7, 25, 31],
    [8, 24, 31]
  ];
  const SIDE_TAIL_BASE_COLS = [
    [9, 24, 31],
    [10, 23, 31],
    [11, 23, 31],
    [12, 22, 31],
    [13, 22, 31],
    [14, 21, 31],
    [15, 21, 31],
    [16, 20, 31],
    [17, 20, 31],
    [18, 20, 31]
  ];

  // Góc ngang (right): Thân vòm săn chắc thon dần về hông và vai (x = 17..35)
  const SIDE_TORSO_COLS = [
    [17, 21, 31],
    [18, 20, 32],
    [19, 20, 32],
    [20, 19, 33],
    [21, 19, 33],
    [22, 19, 34],
    [23, 18, 34],
    [24, 18, 34],
    [25, 18, 34],
    [26, 18, 34],
    [27, 18, 34],
    [28, 18, 33],
    [29, 18, 33],
    [30, 19, 33],
    [31, 19, 32],
    [32, 20, 32],
    [33, 21, 31],
    [34, 22, 30],
    [35, 24, 29]
  ];

  // Góc ngang (right): Bụng kem bám theo đường cong dưới ngực-bụng
  const SIDE_BELLY_COLS = [
    [20, 31, 33],
    [21, 31, 33],
    [22, 31, 34],
    [23, 31, 34],
    [24, 31, 34],
    [25, 31, 34],
    [26, 31, 34],
    [27, 31, 34],
    [28, 30, 33],
    [29, 30, 33],
    [30, 30, 33],
    [31, 29, 32],
    [32, 29, 32],
    [33, 29, 31]
  ];

  // Góc ngang (right): Đùi xa & cẳng chân xa (dạng bậc chéo, lệch +5px so với chân gần)
  const SIDE_FAR_THIGH_COLS = [
    [0, 30, 36],
    [1, 29, 38],
    [2, 28, 39],
    [3, 28, 40],
    [4, 28, 40],
    [5, 29, 41],
    [6, 30, 41],
    [7, 32, 40],
    [8, 34, 39]
  ];
  const SIDE_FAR_SHIN_COLS = [
    [0, 40, 46],
    [1, 39, 47],
    [2, 39, 47],
    [3, 40, 47],
    [4, 41, 47],
    [5, 44, 47]
  ];

  // Góc ngang (right): Đùi gần & cẳng chân gần (cơ đùi đồ sộ bậc chéo)
  const SIDE_NEAR_THIGH_COLS = [
    [0, 29, 36],
    [1, 27, 38],
    [2, 26, 39],
    [3, 26, 40],
    [4, 26, 40],
    [5, 26, 41],
    [6, 27, 41],
    [7, 28, 41],
    [8, 30, 40],
    [9, 32, 39]
  ];
  const SIDE_NEAR_SHIN_COLS = [
    [0, 40, 46],
    [1, 39, 47],
    [2, 39, 47],
    [3, 39, 47],
    [4, 40, 47],
    [5, 42, 47]
  ];

  // Góc ngang (right): Cổ bò cơ bắp nối xiên từ vai lên hộp sọ
  const SIDE_NECK_COLS = [
    [0, 19, 27],
    [1, 17, 27],
    [2, 16, 27],
    [3, 15, 27],
    [4, 14, 27],
    [5, 13, 26],
    [6, 12, 25],
    [7, 12, 24],
    [8, 12, 23],
    [9, 13, 22]
  ];

  // Góc ngang (right): Hộp sọ Bạo Chúa điêu khắc bậc chéo (không phải hộp vuông thô)
  const SIDE_SKULL_COLS = [
    [0, 3, 11],
    [1, 2, 12],
    [2, 1, 12],
    [3, 1, 12],
    [4, 0, 12],
    [5, 0, 12],
    [6, 0, 12],
    [7, 1, 12],
    [8, 1, 12],
    [9, 2, 12],
    [10, 2, 12],
    [11, 2, 12],
    [12, 3, 12],
    [13, 3, 12],
    [14, 3, 12],
    [15, 4, 12],
    [16, 4, 12],
    [17, 5, 11],
    [18, 6, 10]
  ];

  // Góc ngang (right): Hàm dưới điêu khắc thon về mũi
  const SIDE_JAW_COLS = [
    [0, 0, 3],
    [1, 0, 3],
    [2, 0, 3],
    [3, 0, 3],
    [4, 0, 3],
    [5, 0, 3],
    [6, 0, 3],
    [7, 0, 3],
    [8, 0, 3],
    [9, 0, 3],
    [10, 0, 2],
    [11, 0, 2],
    [12, 0, 2],
    [13, 0, 2],
    [14, 0, 1]
  ];

  // Góc chính diện (down): Khối thân ngực rộng thuôn bậc chéo
  const DOWN_TORSO_ROWS = [
    [20, 20, 35],
    [21, 19, 36],
    [22, 18, 37],
    [23, 17, 38],
    [24, 16, 39],
    [25, 16, 39],
    [26, 16, 39],
    [27, 16, 39],
    [28, 16, 39],
    [29, 17, 38],
    [30, 17, 38],
    [31, 18, 37],
    [32, 18, 37],
    [33, 19, 36],
    [34, 20, 35],
    [35, 21, 34],
    [36, 22, 33],
    [37, 23, 32]
  ];

  // Góc chính diện (down): Hộp sọ điêu khắc 2.5D (đỉnh sọ thon -> gò má rộng -> mõm vuông khỏe)
  const DOWN_SKULL_ROWS = [
    [6, 22, 33],
    [7, 20, 35],
    [8, 19, 36],
    [9, 18, 37],
    [10, 17, 38],
    [11, 17, 38],
    [12, 17, 38],
    [13, 17, 38],
    [14, 17, 38],
    [15, 17, 38],
    [16, 18, 37],
    [17, 18, 37],
    [18, 18, 37],
    [19, 18, 37],
    [20, 19, 36],
    [21, 19, 36],
    [22, 20, 35]
  ];

  // Góc chính diện (down): Đùi hai bên điêu khắc bậc chéo
  const DOWN_LEFT_THIGH_ROWS = [
    [0, 3, 9],
    [1, 2, 10],
    [2, 1, 10],
    [3, 1, 10],
    [4, 0, 10],
    [5, 0, 10],
    [6, 0, 9],
    [7, 1, 9],
    [8, 1, 9],
    [9, 2, 9],
    [10, 2, 8],
    [11, 3, 8]
  ];
  const DOWN_RIGHT_THIGH_ROWS = [
    [0, 1, 7],
    [1, 0, 8],
    [2, 0, 9],
    [3, 0, 9],
    [4, 0, 10],
    [5, 0, 10],
    [6, 1, 10],
    [7, 1, 9],
    [8, 1, 9],
    [9, 1, 8],
    [10, 2, 8],
    [11, 2, 7]
  ];

  // Góc lưng (up): Đỉnh sọ & gáy có chiều sâu thu xa phía trước
  const UP_HEAD_ROWS = [
    [6, 22, 33],
    [7, 20, 35],
    [8, 19, 36],
    [9, 18, 37],
    [10, 18, 37],
    [11, 18, 37],
    [12, 19, 36],
    [13, 19, 36],
    [14, 20, 35],
    [15, 21, 34],
    [16, 21, 34],
    [17, 20, 35]
  ];

  // Góc lưng (up): Thân lưng vòm rộng thon dần về cổ & hông
  const UP_TORSO_ROWS = [
    [18, 19, 36],
    [19, 18, 37],
    [20, 17, 38],
    [21, 16, 39],
    [22, 16, 39],
    [23, 16, 39],
    [24, 15, 40],
    [25, 15, 40],
    [26, 15, 40],
    [27, 16, 39],
    [28, 16, 39],
    [29, 16, 39],
    [30, 17, 38],
    [31, 17, 38],
    [32, 18, 37],
    [33, 19, 36],
    [34, 20, 35],
    [35, 21, 34]
  ];

  // Góc lưng (up): Đuôi 2 đốt thon dần mượt mà từ hông xuống chóp đuôi (tiền cảnh nổi khối)
  const UP_TAIL_BASE_ROWS = [
    [0, -6, 5],
    [1, -6, 5],
    [2, -5, 4],
    [3, -5, 4],
    [4, -5, 4],
    [5, -4, 3],
    [6, -4, 3],
    [7, -4, 3]
  ];
  const UP_TAIL_TIP_ROWS = [
    [0, -3, 3],
    [1, -3, 2],
    [2, -3, 2],
    [3, -2, 2],
    [4, -2, 1],
    [5, -2, 1],
    [6, -1, 1],
    [7, -1, 0],
    [8, -1, 0]
  ];

  // KO_DOWN: Đuôi duỗi thon dần, thân đổ nghiêng bậc chéo và đầu gục
  const KO_TAIL_COLS = [
    [1, 37, 38],
    [2, 36, 38],
    [3, 36, 39],
    [4, 35, 39],
    [5, 35, 39],
    [6, 34, 39],
    [7, 34, 40],
    [8, 33, 40],
    [9, 33, 40],
    [10, 32, 40],
    [11, 32, 40],
    [12, 31, 40],
    [13, 31, 40]
  ];
  const KO_TORSO_COLS = [
    [13, 28, 39],
    [14, 27, 40],
    [15, 26, 40],
    [16, 25, 40],
    [17, 24, 41],
    [18, 24, 41],
    [19, 24, 41],
    [20, 23, 41],
    [21, 23, 41],
    [22, 23, 41],
    [23, 24, 41],
    [24, 24, 41],
    [25, 24, 40],
    [26, 25, 40],
    [27, 25, 40],
    [28, 26, 39],
    [29, 27, 39],
    [30, 28, 38],
    [31, 29, 37]
  ];

  /**
   * Chuẩn hóa bảng 4 sắc độ (bóng sâu, bóng vừa, nền, viền sáng phía trên) + phiên bản chi xa tối hơn 20%
   */
  function buildTrexTones(pal, shading) {
    const farColor = (shading && shading.farLimbColor)
      ? shading.farLimbColor
      : (hex, ratio) => darkenHex(hex, ratio !== undefined ? ratio : 0.20);

    const base = pal.base || '#b83b32';
    const midShadow = pal.midShadow || pal.dark || darkenHex(base, 0.24);
    const deep = pal.deep || darkenHex(midShadow, 0.28);
    const rimHighlight = pal.rimHighlight || pal.light || lightenHex(base, 0.24);

    const hideTones = {
      base,
      midShadow,
      deep,
      rimHighlight,
      farBase: pal.farBase || farColor(base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(midShadow, 0.20),
      farDeep: pal.farDeep || farColor(deep, 0.20),
      farRim: pal.farRim || farColor(rimHighlight, 0.20)
    };

    const goldBase = pal.accent || '#ffd659';
    const goldMid = pal.accentDark || farColor(goldBase, 0.22);
    const goldDeep = farColor(goldMid, 0.24);
    const goldTones = {
      base: goldBase,
      midShadow: goldMid,
      deep: goldDeep,
      rimHighlight: '#fff6cc',
      farBase: farColor(goldBase, 0.20),
      farMidShadow: farColor(goldMid, 0.20),
      farDeep: farColor(goldDeep, 0.20),
      farRim: farColor('#fff6cc', 0.20)
    };

    const belly = pal.belly || '#e3c79e';
    const bellyShadow = farColor(belly, 0.18);
    const claw = '#241e22';
    const clawFar = farColor(claw, 0.20);

    return { hideTones, goldTones, goldBase, belly, bellyShadow, claw, clawFar };
  }

  /**
   * Dựng hình giải phẫu T-Rex HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+, 0% shadowBlur)
   */
  function renderTrexPose(ctx, dir, pose, pal, shading) {
    const { hideTones, goldTones, goldBase, belly, bellyShadow, claw, clawFar } = buildTrexTones(pal, shading);

    const fang = '#ffffff';
    const mouthIn = '#6e1624';
    const mouthDeep = '#420b15';
    const isMale = pal.gender !== 'female';
    const elemId = pal.elemId || null;

    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = pose.breathY || 0;
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const n0 = pose.neck0 || { dx: 0, dy: 0 };
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    const bitePhase = isAtk && str > 0.20;

    const drawElemCrownGlow = (gx, gy, gw, gh) => {
      if (!elemId) return;
      const c = elemId === 'fire' ? '#ff9426'
        : elemId === 'ice' ? '#a6f4ff'
        : elemId === 'electric' ? '#fff066'
        : elemId === 'shadow' ? '#bf78ff'
        : fang;
      px(ctx, gx, gy, gw, gh, c);
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Đuôi thon dần bằng bậc pixel chéo bên trái
      drawSteppedCols(ctx, 0, 0, KO_TAIL_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
      px(ctx, 6, 35, 2, 3, hideTones.deep);
      px(ctx, 10, 33, 2, 4, hideTones.deep);

      // Chân sau xa gục phía sau (tối hơn 20%, lệch sang phải 4px)
      px(ctx, 18, 38, 12, 4, hideTones.farBase);
      px(ctx, 18, 41, 12, 2, hideTones.farDeep);
      px(ctx, 29, 40, 6, 3, hideTones.farMidShadow);
      px(ctx, 34, 41, 3, 2, clawFar);

      // Thân vạm vỡ nằm nghiêng bậc pixel chéo + vằn hổ + bụng kem
      drawSteppedCols(ctx, 0, 0, KO_TORSO_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
      px(ctx, 16, 26, 2, 6, hideTones.deep);
      px(ctx, 21, 25, 2, 7, hideTones.deep);
      px(ctx, 26, 26, 2, 6, hideTones.deep);
      px(ctx, 18, 24, 2, 2, goldBase);
      px(ctx, 23, 24, 2, 2, goldBase);
      px(ctx, 16, 37, 13, 3, belly);
      px(ctx, 17, 40, 11, 1, bellyShadow);

      // Chân sau gần duỗi bệt phía trước (4 sắc độ)
      px(ctx, 13, 39, 13, 1, hideTones.rimHighlight);
      px(ctx, 13, 40, 13, 2, hideTones.base);
      px(ctx, 13, 42, 13, 2, hideTones.midShadow);
      px(ctx, 14, 44, 12, 1, hideTones.deep);
      px(ctx, 24, 42, 7, 3, hideTones.midShadow);
      px(ctx, 24, 44, 7, 1, hideTones.deep);
      px(ctx, 30, 42, 4, 3, claw);

      // Tay trước 2 ngón tí hon buông thõng
      px(ctx, 29, 34, 4, 2, hideTones.midShadow);
      px(ctx, 32, 35, 2, 2, claw);

      // Cổ bò & hộp sọ Bạo Chúa gục sang phải (bậc chéo 4 sắc độ)
      drawSteppedCols(ctx, 29, 11, SIDE_NECK_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
      drawSteppedCols(ctx, 34, 21, SIDE_SKULL_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
      px(ctx, 38, 20, isMale ? 6 : 4, 1, goldTones.rimHighlight);
      px(ctx, 38, 21, isMale ? 6 : 4, 1, goldTones.base);
      px(ctx, 38, 22, isMale ? 6 : 4, 1, goldTones.midShadow);

      // Hàm hé mở lộ nanh trắng cỡ lớn
      px(ctx, 40, 32, 11, 4, mouthIn);
      px(ctx, 40, 32, 11, 1, mouthDeep);
      drawSteppedCols(ctx, 37, 35, SIDE_JAW_COLS, hideTones, { rimTop: false, deepThick: 1 });
      px(ctx, 42, 32, 2, 3, fang);
      px(ctx, 46, 32, 2, 3, fang);
      px(ctx, 49, 32, 2, 2, fang);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 38, 25, 2, 1, '#12141c');
      px(ctx, 40, 26, 1, 1, '#12141c');
      px(ctx, 38, 27, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN — CHIỀU SÂU ĐUÔI -> CHÂN -> THÂN -> ĐẦU) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.75 - str * 1.4 + ant * 1.2);
      const lungeY = Math.round(str * 3.4 - ant * 1.3 + rec * 0.8);
      const headX = Math.round(glanceX * 1.4 + n0.dx * 0.5);
      const headY = Math.round(bobY + lungeY + glanceY * 0.9 + n0.dy * 0.4);

      // Lớp 1 (Xa nhất): Đuôi lớn lấp ló phía sau hông (tối hơn 20% tạo chiều sâu)
      const tailShiftX = Math.round(t1.dx * 0.9);
      const downTailRows = [
        [36, 24, 31],
        [37, 23, 32],
        [38, 23, 32],
        [39, 24, 31],
        [40, 24, 31],
        [41, 25, 30],
        [42, 26, 29]
      ];
      drawSteppedRows(ctx, tailShiftX, bobY, downTailRows, hideTones, { far: true, rimTop: false });

      // Lớp 2 (Trung cảnh sau): Cặp đùi cơ bắp & chân trụ 3 móng điêu khắc 4 sắc độ
      const legLY = Math.round(legNear.y * 0.85);
      const legRY = Math.round(legFar.y * 0.85);

      // Chân trái
      drawSteppedRows(ctx, 11, 28 + bobY + Math.round(legLY * 0.45), DOWN_LEFT_THIGH_ROWS, hideTones, { rimTop: true, rimRows: 2 });
      px(ctx, 19, 30 + bobY + Math.round(legLY * 0.45), 2, 9, hideTones.deep); // Bóng háng tách chiều sâu
      // Cẳng chân & bàn chân 3 móng trái (đáy chân y=49)
      px(ctx, 13, 39 + bobY + legLY, 7, 1, hideTones.base);
      px(ctx, 13, 40 + bobY + legLY, 7, 4, hideTones.base);
      px(ctx, 13, 44 + bobY + legLY, 7, 2, hideTones.midShadow);
      px(ctx, 18, 40 + bobY + legLY, 2, 6, hideTones.deep);
      px(ctx, 12, 46 + bobY + legLY, 9, 2, hideTones.deep);
      px(ctx, 11, 47 + bobY + legLY, 2, 3, claw);
      px(ctx, 15, 47 + bobY + legLY, 3, 3, claw);
      px(ctx, 19, 47 + bobY + legLY, 2, 3, claw);

      // Chân phải
      drawSteppedRows(ctx, 34, 28 + bobY + Math.round(legRY * 0.45), DOWN_RIGHT_THIGH_ROWS, hideTones, { rimTop: true, rimRows: 2 });
      px(ctx, 35, 30 + bobY + Math.round(legRY * 0.45), 2, 9, hideTones.deep); // Bóng háng tách chiều sâu
      // Cẳng chân & bàn chân 3 móng phải (đáy chân y=49)
      px(ctx, 36, 39 + bobY + legRY, 7, 1, hideTones.base);
      px(ctx, 36, 40 + bobY + legRY, 7, 4, hideTones.base);
      px(ctx, 36, 44 + bobY + legRY, 7, 2, hideTones.midShadow);
      px(ctx, 36, 40 + bobY + legRY, 2, 6, hideTones.deep);
      px(ctx, 35, 46 + bobY + legRY, 9, 2, hideTones.deep);
      px(ctx, 35, 47 + bobY + legRY, 2, 3, claw);
      px(ctx, 38, 47 + bobY + legRY, 3, 3, claw);
      px(ctx, 43, 47 + bobY + legRY, 2, 3, claw);

      // Lớp 3 (Trung cảnh): Thân ngực rộng thuôn bậc chéo + bóng đổ cổ + bụng kem
      drawSteppedRows(ctx, 0, bobY, DOWN_TORSO_ROWS, hideTones, { rimTop: true, rimRows: 2 });
      // Vằn hông hai bên ngực
      px(ctx, 17, 25 + bobY, 3, 2, hideTones.deep);
      px(ctx, 36, 25 + bobY, 3, 2, hideTones.deep);
      // Bụng kem điêu khắc thon dần xuống dưới
      px(ctx, 21, 24 + bobY, 14, 10, belly);
      px(ctx, 22, 34 + bobY, 12, 2, belly);
      px(ctx, 21, 34 + bobY, 1, 2, bellyShadow);
      px(ctx, 34, 34 + bobY, 1, 2, bellyShadow);
      px(ctx, 23, 36 + bobY, 10, 1, bellyShadow);
      // Bóng đổ chiều sâu từ hộp sọ & hàm đè lên ngực
      px(ctx, 19, 23 + bobY, 18, 2, hideTones.deep);

      // Cặp tay trước 2 ngón tí hon cụp trước ngực
      px(ctx, 15, 27 + bobY, 4, 2, hideTones.base);
      px(ctx, 15, 29 + bobY, 4, 2, hideTones.midShadow);
      px(ctx, 16, 31 + bobY, 1, 2, claw);
      px(ctx, 18, 31 + bobY, 1, 2, claw);

      px(ctx, 37, 27 + bobY, 4, 2, hideTones.base);
      px(ctx, 37, 29 + bobY, 4, 2, hideTones.midShadow);
      px(ctx, 37, 31 + bobY, 1, 2, claw);
      px(ctx, 39, 31 + bobY, 1, 2, claw);

      // Lớp 4 (Tiền cảnh gần nhất): HỘP SỌ BẠO CHÚA ĐIÊU KHẮC 4 SẮC ĐỘ
      drawSteppedRows(ctx, headX, headY, DOWN_SKULL_ROWS, hideTones, { rimTop: true, rimRows: 2, ridgeCenter: true });
      // Sống mũi & lỗ mũi tạo khối tiền cảnh rõ rệt
      px(ctx, 24 + headX, 14 + headY, 8, 5, hideTones.base);
      px(ctx, 25 + headX, 13 + headY, 6, 2, hideTones.rimHighlight);
      px(ctx, 23 + headX, 18 + headY, 2, 2, hideTones.deep);
      px(ctx, 31 + headX, 18 + headY, 2, 2, hideTones.deep);

      // Gờ xương chân mày vàng kim dữ tợn hai bên trán (4 sắc độ)
      const browH = isMale ? 4 : 3;
      px(ctx, 16 + headX, 9 + headY, 6, 1, goldTones.rimHighlight);
      px(ctx, 16 + headX, 10 + headY, 6, Math.max(1, browH - 2), goldTones.base);
      px(ctx, 16 + headX, 9 + browH - 1 + headY, 6, 1, goldTones.midShadow);
      px(ctx, 34 + headX, 9 + headY, 6, 1, goldTones.rimHighlight);
      px(ctx, 34 + headX, 10 + headY, 6, Math.max(1, browH - 2), goldTones.base);
      px(ctx, 34 + headX, 9 + browH - 1 + headY, 6, 1, goldTones.midShadow);
      drawElemCrownGlow(17 + headX, 10 + headY, 4, 2);
      drawElemCrownGlow(35 + headX, 10 + headY, 4, 2);
      // Bóng sâu hốc mày
      px(ctx, 17 + headX, 13 + headY, 22, 1, hideTones.deep);

      // Mắt Bạo Chúa sắc lạnh + 1px specular glint
      if (isBlink) {
        px(ctx, 18 + headX, 15 + headY, 4, 1, pal.eye);
        px(ctx, 34 + headX, 15 + headY, 4, 1, pal.eye);
      } else {
        px(ctx, 18 + headX, 14 + headY, 4, 3, pal.eyeWhite);
        px(ctx, 19 + headX, 15 + headY, 2, 2, pal.eye);
        px(ctx, 19 + headX, 14 + headY, 1, 1, '#ffffff');
        px(ctx, 34 + headX, 14 + headY, 4, 3, pal.eyeWhite);
        px(ctx, 35 + headX, 15 + headY, 2, 2, pal.eye);
        px(ctx, 36 + headX, 14 + headY, 1, 1, '#ffffff');
      }

      // Bộ hàm nghiền xương khổng lồ & 2 hàng nanh trắng
      if (bitePhase || ant > 0.55) {
        const jawH = bitePhase ? 10 : 6;
        px(ctx, 19 + headX, 20 + headY, 18, jawH, mouthIn);
        px(ctx, 20 + headX, 20 + headY, 16, 2, mouthDeep);
        // Hàm dưới bậc chéo 3 sắc độ
        px(ctx, 18 + headX, 19 + jawH + headY, 20, 2, hideTones.base);
        px(ctx, 19 + headX, 21 + jawH + headY, 18, 1, hideTones.midShadow);
        px(ctx, 20 + headX, 22 + jawH + headY, 16, 1, hideTones.deep);
        px(ctx, 20 + headX, 20 + headY, 2, 4, fang);
        px(ctx, 25 + headX, 20 + headY, 2, 4, fang);
        px(ctx, 29 + headX, 20 + headY, 2, 4, fang);
        px(ctx, 34 + headX, 20 + headY, 2, 4, fang);
        if (bitePhase) {
          px(ctx, 22 + headX, 26 + headY, 2, 3, fang);
          px(ctx, 27 + headX, 26 + headY, 2, 3, fang);
          px(ctx, 32 + headX, 26 + headY, 2, 3, fang);
        }
      } else {
        px(ctx, 19 + headX, 21 + headY, 18, 1, hideTones.deep);
        px(ctx, 19 + headX, 22 + headY, 18, 2, hideTones.midShadow);
        px(ctx, 20 + headX, 24 + headY, 16, 1, hideTones.deep);
        px(ctx, 20 + headX, 22 + headY, 2, 3, fang);
        px(ctx, 25 + headX, 22 + headY, 2, 3, fang);
        px(ctx, 29 + headX, 22 + headY, 2, 3, fang);
        px(ctx, 34 + headX, 22 + headY, 2, 3, fang);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP — CHIỀU SÂU ĐẦU XA -> CHÂN & LƯNG -> ĐUÔI TIỀN CẢNH) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.7 - str * 1.4 + ant * 1.0);
      const tailWag0 = Math.round(t0.dx * 1.0);
      const tailWag1 = Math.round(t1.dx * 1.5);
      const headLungeY = Math.round(-str * 2.2 + ant * 1.2);

      // Lớp 1 (Xa nhất phía trước): Hộp sọ & gáy có chiều sâu tối nhẹ ở mũi, sáng ở gáy
      drawSteppedRows(ctx, 0, bobY + headLungeY, UP_HEAD_ROWS, hideTones, { far: true, rimTop: true, rimRows: 2 });
      // Đỉnh gáy gần hơn bắt sáng nhẹ phân lớp đầu và cổ
      px(ctx, 22, 12 + bobY + headLungeY, 12, 3, hideTones.base);
      px(ctx, 24, 11 + bobY + headLungeY, 8, 1, hideTones.rimHighlight);
      // Gờ xương mày vàng kim nhô 2 bên trán
      const browW = isMale ? 4 : 3;
      px(ctx, 19 - browW, 9 + bobY + headLungeY, browW, 1, goldTones.rimHighlight);
      px(ctx, 19 - browW, 10 + bobY + headLungeY, browW, 2, goldTones.base);
      px(ctx, 37, 9 + bobY + headLungeY, browW, 1, goldTones.rimHighlight);
      px(ctx, 37, 10 + bobY + headLungeY, browW, 2, goldTones.base);
      drawElemCrownGlow(17, 9 + bobY + headLungeY, 2, 2);
      drawElemCrownGlow(37, 9 + bobY + headLungeY, 2, 2);
      // Bóng phân tách cổ-vai
      px(ctx, 21, 17 + bobY + headLungeY, 14, 1, hideTones.deep);

      // Lớp 2 (Trung cảnh): Cặp đùi & chân trụ 2 bên
      const legLY = Math.round(legNear.y * 0.85);
      const legRY = Math.round(legFar.y * 0.85);

      drawSteppedRows(ctx, 11, 27 + bobY + Math.round(legLY * 0.45), DOWN_LEFT_THIGH_ROWS, hideTones, { rimTop: true, rimRows: 2 });
      px(ctx, 13, 39 + bobY + legLY, 7, 5, hideTones.base);
      px(ctx, 13, 44 + bobY + legLY, 7, 2, hideTones.midShadow);
      px(ctx, 18, 39 + bobY + legLY, 2, 7, hideTones.deep);
      px(ctx, 12, 46 + bobY + legLY, 9, 2, hideTones.deep);
      px(ctx, 12, 47 + bobY + legLY, 2, 3, claw);
      px(ctx, 15, 47 + bobY + legLY, 3, 3, claw);
      px(ctx, 19, 47 + bobY + legLY, 2, 3, claw);

      drawSteppedRows(ctx, 34, 27 + bobY + Math.round(legRY * 0.45), DOWN_RIGHT_THIGH_ROWS, hideTones, { rimTop: true, rimRows: 2 });
      px(ctx, 36, 39 + bobY + legRY, 7, 5, hideTones.base);
      px(ctx, 36, 44 + bobY + legRY, 7, 2, hideTones.midShadow);
      px(ctx, 36, 39 + bobY + legRY, 2, 7, hideTones.deep);
      px(ctx, 35, 46 + bobY + legRY, 9, 2, hideTones.deep);
      px(ctx, 35, 47 + bobY + legRY, 2, 3, claw);
      px(ctx, 38, 47 + bobY + legRY, 3, 3, claw);
      px(ctx, 42, 47 + bobY + legRY, 2, 3, claw);

      // Thân lưng rộng đồ sộ bậc chéo 4 sắc độ + vằn hổ cong + sống vảy vàng kim
      drawSteppedRows(ctx, 0, bobY, UP_TORSO_ROWS, hideTones, { rimTop: true, rimRows: 2, ridgeCenter: true });
      // Vằn hổ lưng uốn theo độ cong thân
      px(ctx, 18, 22 + bobY, 20, 2, hideTones.deep);
      px(ctx, 17, 23 + bobY, 2, 2, hideTones.deep);
      px(ctx, 37, 23 + bobY, 2, 2, hideTones.deep);
      px(ctx, 18, 29 + bobY, 20, 2, hideTones.deep);
      px(ctx, 17, 30 + bobY, 2, 2, hideTones.deep);
      px(ctx, 37, 30 + bobY, 2, 2, hideTones.deep);
      // Hàng vảy sống lưng vàng kim có viền sáng
      for (let gy = 16; gy <= 33; gy += 5) {
        px(ctx, 26, gy + bobY, 4, 1, goldTones.rimHighlight);
        px(ctx, 26, gy + 1 + bobY, 4, 2, goldBase);
      }

      // Lớp 3 (Tiền cảnh gần nhất): Đuôi 2 đốt thon dần mượt mà bằng bậc pixel chéo (Z-order đè lưng)
      drawSteppedRows(ctx, 28 + tailWag0, 34 + bobY, UP_TAIL_BASE_ROWS, hideTones, { rimTop: true, rimRows: 1, ridgeCenter: true });
      px(ctx, 25 + tailWag0, 38 + bobY, 6, 2, hideTones.deep);
      drawSteppedRows(ctx, 28 + tailWag1, 42 + bobY, UP_TAIL_TIP_ROWS, hideTones, { rimTop: false, ridgeCenter: true });
      px(ctx, 26 + tailWag1, 45 + bobY, 4, 1, hideTones.deep);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.75 - str * 1.4 + ant * 1.2);
    // 3 pha Hàm Nghiền Xương AOE:
    // Anticipation: thu cổ & đầu về sau (-2.2), hạ thấp trọng tâm (+1.6) nạp lực
    // Strike: lao đầu mạnh về trước (+4.0), há ngoác bộ hàm 2 hàng nanh cỡ lớn kèm vệt cắn trắng
    // Recoil: giữ đà (+0.8) rồi khép hàm thu về
    const atkX = Math.round(str * 4.0 - ant * 2.2 + rec * 0.8);
    const atkY = Math.round(str * 3.2 + ant * 1.6 + rec * 0.6);
    const glanceOffX = Math.round(glanceX * 0.9 + n0.dx * 0.5);
    const glanceOffY = Math.round(glanceY * 0.9 + n0.dy * 0.45);
    const tailLift0 = Math.round(t0.dy * 0.75 - str * 2.0 + ant * 1.0);
    const tailLift1 = Math.round(t1.dy * 1.1 - str * 2.6 + ant * 1.4);

    // 4a. CHÂN SAU BÊN XA — TỐI HƠN 20% VÀ LỆCH +5PX SO VỚI CHÂN GẦN (THẤY RÕ CẢ HAI CHÂN!)
    const farHipX = Math.round(22 + legFar.x * 0.65);
    const farFootX = Math.round(23 + legFar.x * 0.95);
    const farFootY = Math.round(legFar.y * 0.9);
    const farKneeY = bobY + Math.round(farFootY * 0.4);
    drawSteppedCols(ctx, farHipX, farKneeY, SIDE_FAR_THIGH_COLS, hideTones, { far: true, rimTop: true, rimThick: 1, deepThick: 1 });
    drawSteppedCols(ctx, farFootX, bobY + farFootY, SIDE_FAR_SHIN_COLS, hideTones, { far: true, rimTop: false, deepThick: 1 });
    // Bàn chân xa 3 ngón + móng vuốt tối hơn 20% (đáy chân y = 49)
    px(ctx, farFootX, 47 + bobY + farFootY, 7, 2, hideTones.farDeep);
    px(ctx, farFootX - 1, 48 + bobY + farFootY, 2, 2, clawFar);
    px(ctx, farFootX + 3, 47 + bobY + farFootY, 3, 3, clawFar);
    px(ctx, farFootX + 6, 48 + bobY + farFootY, 3, 2, clawFar);

    // 4b. ĐUÔI CƠ BẮP 2 ĐỐT THON DẦN BẰNG BẬC PIXEL CHÉO (4 SẮC ĐỘ)
    drawSteppedCols(ctx, 0, bobY + tailLift1, SIDE_TAIL_TIP_COLS, hideTones, { rimTop: true, rimThick: 1, deepThick: 1 });
    drawSteppedCols(ctx, 0, bobY + tailLift0, SIDE_TAIL_BASE_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
    // Vằn chéo trên đuôi
    px(ctx, 5, 27 + bobY + tailLift1, 2, 2, hideTones.deep);
    px(ctx, 10, 24 + bobY + tailLift0, 2, 4, hideTones.deep);
    px(ctx, 14, 22 + bobY + tailLift0, 2, 5, hideTones.deep);

    // 4c. THÂN BẠO CHÚA VÒM SĂN CHẮC BẰNG BẬC PIXEL CHÉO (4 SẮC ĐỘ, KHÔNG KHỐI CHỮ NHẬT LỚN)
    drawSteppedCols(ctx, 0, bobY, SIDE_TORSO_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
    // Bụng kem uốn theo đường cong xương sườn + bóng đáy bụng
    for (let i = 0; i < SIDE_BELLY_COLS.length; i++) {
      const bc = SIDE_BELLY_COLS[i];
      const bh = bc[2] - bc[1] + 1;
      px(ctx, bc[0], bc[1] + bobY, 1, Math.max(1, bh - 1), belly);
      px(ctx, bc[0], bc[2] + bobY, 1, 1, bellyShadow);
    }
    // 3 vằn hổ chéo đậm bám theo khối lưng
    px(ctx, 19, 21 + bobY, 2, 4, hideTones.deep);
    px(ctx, 20, 24 + bobY, 2, 4, hideTones.deep);
    px(ctx, 24, 20 + bobY, 2, 4, hideTones.deep);
    px(ctx, 25, 23 + bobY, 2, 4, hideTones.deep);
    px(ctx, 29, 20 + bobY, 2, 4, hideTones.deep);
    px(ctx, 30, 23 + bobY, 2, 3, hideTones.deep);
    // Vảy điểm nhấn vàng kim dọc sống lưng
    px(ctx, 21, 18 + bobY, 3, 1, goldTones.rimHighlight);
    px(ctx, 21, 19 + bobY, 3, 1, goldBase);
    px(ctx, 26, 18 + bobY, 3, 1, goldTones.rimHighlight);
    px(ctx, 26, 19 + bobY, 3, 1, goldBase);

    // 4d. TAY TRƯỚC XA (TỐI HƠN 20%, LỆCH +2PX)
    px(ctx, 35, 29 + bobY, 4, 2, hideTones.farMidShadow);
    px(ctx, 38, 30 + bobY, 2, 2, clawFar);

    // 4e. CHÂN SAU BÊN GẦN (CƠ ĐÙI KHỔNG LỒ BẬC CHÉO 4 SẮC ĐỘ, LỆCH -5PX SO VỚI CHÂN XA)
    const nearHipX = Math.round(17 + legNear.x * 0.65);
    const nearFootX = Math.round(18 + legNear.x * 0.95);
    const nearFootY = Math.round(legNear.y * 0.9);
    const nearKneeY = bobY + Math.round(nearFootY * 0.4);
    drawSteppedCols(ctx, nearHipX, nearKneeY, SIDE_NEAR_THIGH_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
    // Mảng cơ đùi bắt sáng phía trên tạo độ nổi 2.5D rõ rệt
    px(ctx, nearHipX + 2, 28 + nearKneeY, 4, 3, hideTones.rimHighlight);
    px(ctx, nearHipX + 1, 35 + nearKneeY, 2, 3, hideTones.deep);
    drawSteppedCols(ctx, nearFootX, bobY + nearFootY, SIDE_NEAR_SHIN_COLS, hideTones, { rimTop: false, deepThick: 1 });
    // Bàn chân gần 3 ngón + móng vuốt sắc (đáy chân y = 49)
    px(ctx, nearFootX, 47 + bobY + nearFootY, 8, 2, hideTones.midShadow);
    px(ctx, nearFootX, 48 + bobY + nearFootY, 8, 1, hideTones.deep);
    px(ctx, nearFootX - 1, 48 + bobY + nearFootY, 2, 2, claw);
    px(ctx, nearFootX + 3, 47 + bobY + nearFootY, 3, 3, claw);
    px(ctx, nearFootX + 7, 48 + bobY + nearFootY, 3, 2, claw);

    // 4f. TAY TRƯỚC GẦN 2 NGÓN TÍ HON KINH ĐIỂN CỦA T-REX
    px(ctx, 31, 29 + bobY, 4, 1, hideTones.rimHighlight);
    px(ctx, 31, 30 + bobY, 5, 2, hideTones.base);
    px(ctx, 32, 32 + bobY, 4, 1, hideTones.midShadow);
    px(ctx, 35, 31 + bobY, 2, 1, claw);
    px(ctx, 36, 32 + bobY, 2, 2, claw);

    // 4g. CỔ BÒ VẠM VỠ ĐIÊU KHẮC BẬC CHÉO 4 SẮC ĐỘ NỐI LIỀN HỘP SỌ
    const neckX = Math.round(28 + atkX * 0.45 + glanceOffX * 0.45);
    const neckY = Math.round(bobY + atkY * 0.6 + glanceOffY * 0.45);
    drawSteppedCols(ctx, neckX, neckY, SIDE_NECK_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
    // Cổ họng kem uốn chéo
    px(ctx, neckX + 3, neckY + 22, 4, 4, belly);
    px(ctx, neckX + 5, neckY + 20, 3, 3, belly);
    px(ctx, neckX + 6, neckY + 24, 2, 2, bellyShadow);
    if (isMale) {
      // Vảy gai gáy vàng kim của T-Rex Đực (4 sắc độ)
      px(ctx, neckX + 1, neckY + 14, 3, 1, goldTones.rimHighlight);
      px(ctx, neckX + 1, neckY + 15, 3, 2, goldTones.base);
      px(ctx, neckX + 3, neckY + 11, 3, 1, goldTones.rimHighlight);
      px(ctx, neckX + 3, neckY + 12, 3, 2, goldTones.base);
    }

    // 4h. HỘP SỌ BẠO CHÚA KHỔNG LỒ ĐIÊU KHẮC BẬC CHÉO 4 SẮC ĐỘ
    const hx = Math.round(33 + atkX + glanceOffX);
    const hy = Math.round(7 + bobY + atkY + glanceOffY);
    drawSteppedCols(ctx, hx, hy, SIDE_SKULL_COLS, hideTones, { rimTop: true, rimThick: 2, deepThick: 2 });
    // Sống mũi & lỗ mũi đặc trưng T-Rex
    px(ctx, hx + 14, hy + 5, 2, 2, hideTones.deep);
    px(ctx, hx + 9, hy + 3, 5, 1, hideTones.rimHighlight);

    // Gờ xương chân mày vàng kim (gờ xa tối hơn 20% + gờ gần nổi khối 4 sắc độ)
    const browLen = isMale ? 6 : 4;
    px(ctx, hx + 6, hy - 1, browLen, 1, goldTones.farRim);
    px(ctx, hx + 6, hy, browLen, 2, goldTones.farBase);
    px(ctx, hx + 4, hy - 1, browLen, 1, goldTones.rimHighlight);
    px(ctx, hx + 4, hy, browLen, 1, goldTones.base);
    px(ctx, hx + 4, hy + 1, browLen, 1, goldTones.midShadow);
    drawElemCrownGlow(hx + 5, hy - 1, 3, 2);

    // Mắt Bạo Chúa hung tợn + 1px specular glint
    if (isBlink) {
      px(ctx, hx + 5, hy + 5, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 5, hy + 4, 4, 3, pal.eyeWhite);
      px(ctx, hx + 6, hy + 5, 2, 2, pal.eye);
      px(ctx, hx + 6, hy + 4, 1, 1, '#ffffff');
    }

    // Bộ hàm nghiền xương & 2 hàng nanh cỡ lớn trắng sắc
    if (bitePhase || ant > 0.55) {
      const jawH = bitePhase ? 8 : 4;
      px(ctx, hx + 5, hy + 11, 13, jawH, mouthIn);
      px(ctx, hx + 5, hy + 11, 12, 2, mouthDeep);
      drawSteppedCols(ctx, hx + 3, hy + 10 + jawH, SIDE_JAW_COLS, hideTones, { rimTop: false, deepThick: 1 });
      px(ctx, hx + 7, hy + 11, 2, 4, fang);
      px(ctx, hx + 11, hy + 11, 2, 4, fang);
      px(ctx, hx + 15, hy + 11, 2, 4, fang);
      if (bitePhase) {
        px(ctx, hx + 9, hy + 15, 2, 3, fang);
        px(ctx, hx + 13, hy + 15, 2, 3, fang);
        // Vệt sáng đớp hàm nghiền xương!
        px(ctx, hx + 18, hy + 11, 2, 6, fang);
      }
    } else {
      px(ctx, hx + 5, hy + 11, 13, 1, hideTones.deep);
      drawSteppedCols(ctx, hx + 4, hy + 12, SIDE_JAW_COLS, hideTones, { rimTop: false, deepThick: 1 });
      px(ctx, hx + 7, hy + 11, 2, 3, fang);
      px(ctx, hx + 11, hy + 11, 2, 3, fang);
      px(ctx, hx + 15, hy + 11, 2, 3, fang);
    }
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 56x56 tái sử dụng
   * (Tuyệt đối không dùng ctx.shadowBlur hay getImageData)
   */
  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = pal.outline || '#0e1118';
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.globalCompositeOperation = 'source-over';
    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    // Hit-flash trắng hoặc tint xác thú (isCorpse) sạch sắc nét không lem bóng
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

    const yOff = (tf.inWater ? 6 : 4) * tf.totalScale;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH);
  }

  const TREX_MODEL = {
    id: 'trex',
    name: 'T-Rex',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 88,
    displayH: 88,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Bạo Chúa thân đồ sộ nhất hệ cạn, bán kính chạm rộng ~24%)
    touchRadius: 54,

    // Tỷ lệ cắt Z-Order 4 hướng (down: hộp sọ điêu khắc đè mũi yên; up: đuôi thon đè lưng người cưỡi)
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ nguyên tên anchor, cập nhật spineAnchor & saddleAnchor khớp sống lưng mới)
    headAnchor: {
      down:  { x: 0,   y: -46 },
      up:    { x: 0,   y: -46 },
      left:  { x: -24, y: -44 },
      right: { x: 24,  y: -44 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -36 },
      up:    { x: 0,  y: -32 },
      left:  { x: 5,  y: -39 },
      right: { x: -5, y: -39 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -36 },
      up:    { x: 0,  y: -32 },
      left:  { x: 5,  y: -39 },
      right: { x: -5, y: -39 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -39 },
      left:  { x: -34, y: -32 },
      right: { x: 34,  y: -32 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng Bạo Chúa
    muzzleAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -41 },
      left:  { x: -36, y: -32 },
      right: { x: 36,  y: -32 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
      const stride = isWalkA ? 4 : isWalkB ? -4 : 0;

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -1 : (isBlink ? 0.8 : 0),
        glanceX: 0,
        glanceY: 0,
        neck0: { dx: 0, dy: 0 },
        tail0: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : (isBlink ? 0.8 : 0), dy: isWalkA ? -0.8 : isWalkB ? 0.8 : 0 },
        tail1: { dx: isWalkA ? -1.8 : isWalkB ? 1.8 : (isBlink ? 1.0 : 0), dy: isWalkA ? -1.0 : isWalkB ? 1.0 : 0 },
        legFar:  { x: -stride * 0.8, y: isWalkB ? -2.5 : 0 },
        legNear: { x: stride * 0.8,  y: isWalkA ? -2.5 : 0 }
      };
      renderTrexPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với hộp sọ Bạo Chúa 2.5D, dáng bước nặng 2 chân & đòn hàm nghiền xương 3 pha (0% shadowBlur)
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
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 },
        legFar:  limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderTrexPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[TREX_MODEL.id] = TREX_MODEL;
})();

