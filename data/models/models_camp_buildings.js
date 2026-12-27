/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — CAMP BUILDINGS ULTRA-HD PIXEL ART 2.5D (v2.0.0)
 * Đường dẫn: data/models/models_camp_buildings.js
 * --------------------------------------------------------------------------
 * Phủ kín 100% 16 công trình doanh trại tiến hóa đủ 10 cấp (Lv.1 -> Lv.10)
 * qua 5 Kỷ Nguyên vật liệu sắc nét:
 *   Era 1 (Lv.1–2): Gỗ thô buộc dây, ván gỗ thớ sắc, mái tranh / da thú
 *   Era 2 (Lv.3–4): Đá tảng đẽo kẽ vữa, ngói nung, ống đồng & lò than rực
 *   Era 3 (Lv.5–6): Thép công nghiệp đinh tán (rivets), bánh răng, ống đồng & kính dày
 *   Era 4 (Lv.7–8): Hợp kim Titan / Polymer trắng-xám hiện đại, LED & màn hình Hologram
 *   Era 5 (Lv.9–10): Hắc Diện Thạch viền Vàng Kim, hoa văn cổ & lõi Aether #00f7ff xoay
 *
 * 16 Công trình phủ kín 100%:
 *   tent, main_house, incubator, bio_hatchery, workbench, vault, forge,
 *   cryo_depot, mecha_foundry, beacon_tower, hero_pedestal, teleporter,
 *   enhancer, campfire, stone_gate, training_dummy (alias: dummy)
 *
 * KỶ LUẬT HIỆU NĂNG 120–240FPS+ (PC & Mobile):
 *   - 0% ctx.shadowBlur, imageSmoothingEnabled = false tuyệt đối
 *   - Pre-baked 1 lần vào Offscreen Canvas LRU Cache (tối đa 220 sprite)
 *   - Vòng lặp render() chỉ gọi drawImage từ cache + tối đa 2–4 chi tiết động nhẹ
 *   - Object Pooling & Viewport Culling tích hợp thẳng vào KNG.Render.render (0 GC/frame)
 *   - Khóa phiên bản v2 để các tệp legacy _tech/_aether tải sau không ghi đè mất chi tiết
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const CUSTOM_BUILDINGS = (global.CUSTOM_BUILDING_MODELS = global.CUSTOM_BUILDING_MODELS || {});

  const VERSION = '2.0.0';
  const OUTLINE_RGBA = [9, 11, 16, 255];
  const MAX_CACHE_ENTRIES = 220;

  const _spriteCache = new Map();
  const _labelWidthCache = new Map();
  const BUILDINGS = {};

  // ------------------------------------------------------------------------
  // 1. BẢNG VẬT LIỆU 5 KỶ NGUYÊN (4-5 SẮC ĐỘ THỂ TÍCH: DEEP -> LO -> MID -> HI -> RIM)
  // ------------------------------------------------------------------------
  const ERA_PALS = {
    1: {
      name: 'Gỗ Tranh & Da Thú',
      deep: '#24140a', wallLo: '#4a2b16', wallMid: '#7c4d2b', wallHi: '#ad7648', rim: '#dcb182',
      roofDeep: '#4d2e06', roofLo: '#855310', roofMid: '#c48a1e', roofHi: '#eab949', roofRim: '#fef08a',
      trim: '#d6bfa0', trimLo: '#8a7356', metal: '#6b6560', metalHi: '#9e9790',
      copper: '#9a5b32', copperHi: '#c98856',
      glow: '#f97316', glowHi: '#fef08a', aether: '#00f7ff',
      baseHi: '#9e6c42', baseMid: '#684124', baseLo: '#362011',
      glassLo: '#1f2937', glassMid: '#3b4c63', glassHi: '#93c5fd',
      led: '#fb923c'
    },
    2: {
      name: 'Đá Tảng & Lò Than',
      deep: '#1b2029', wallLo: '#414b5c', wallMid: '#6e7c91', wallHi: '#9eacbf', rim: '#d5dfeb',
      roofDeep: '#3b150a', roofLo: '#702914', roofMid: '#a84420', roofHi: '#d46b3b', roofRim: '#f7a572',
      trim: '#cbd5e1', trimLo: '#64748b', metal: '#525f70', metalHi: '#94a3b8',
      copper: '#a85d2a', copperHi: '#e09858',
      glow: '#f59e0b', glowHi: '#fef3c7', aether: '#00f7ff',
      baseHi: '#94a3b8', baseMid: '#5c697d', baseLo: '#2b3442',
      glassLo: '#172536', glassMid: '#2b5478', glassHi: '#bae6fd',
      led: '#f59e0b'
    },
    3: {
      name: 'Thép Công Nghiệp & Đồng',
      deep: '#111722', wallLo: '#293545', wallMid: '#4c5e75', wallHi: '#7b90ab', rim: '#c0cfe0',
      roofDeep: '#161f2b', roofLo: '#2d3b4e', roofMid: '#475970', roofHi: '#6e839e', roofRim: '#a9bdd4',
      trim: '#eab308', trimLo: '#854d0e', metal: '#94a3b8', metalHi: '#e2e8f0',
      copper: '#b86228', copperHi: '#f0a660',
      glow: '#fbbf24', glowHi: '#fef9c3', aether: '#00f7ff',
      baseHi: '#6c7e96', baseMid: '#3d4c61', baseLo: '#19222e',
      glassLo: '#0c2d42', glassMid: '#0284c7', glassHi: '#e0f2fe',
      led: '#facc15'
    },
    4: {
      name: 'Hợp Kim Titan & Polymer',
      deep: '#141e2e', wallLo: '#475569', wallMid: '#94a3b8', wallHi: '#d8e2ed', rim: '#ffffff',
      roofDeep: '#092238', roofLo: '#0c4a6e', roofMid: '#0284c7', roofHi: '#38bdf8', roofRim: '#bae6fd',
      trim: '#38bdf8', trimLo: '#0369a1', metal: '#e2e8f0', metalHi: '#ffffff',
      copper: '#38bdf8', copperHi: '#bae6fd',
      glow: '#00d9ff', glowHi: '#e0fbff', aether: '#00f7ff',
      baseHi: '#cbd5e1', baseMid: '#64748b', baseLo: '#1e293b',
      glassLo: '#06263d', glassMid: '#0ea5e9', glassHi: '#e0f7ff',
      led: '#00f7ff'
    },
    5: {
      name: 'Hắc Diện Thạch & Aether',
      deep: '#07060d', wallLo: '#161326', wallMid: '#282342', wallHi: '#423a69', rim: '#7368a8',
      roofDeep: '#1a122e', roofLo: '#302454', roofMid: '#4a387d', roofHi: '#745cc2', roofRim: '#c4b5fd',
      trim: '#eab308', trimLo: '#8c5d08', metal: '#fde047', metalHi: '#fef9c3',
      copper: '#ca8a04', copperHi: '#fef08a',
      glow: '#00f7ff', glowHi: '#e0ffff', aether: '#00f7ff',
      baseHi: '#514680', baseMid: '#241e3d', baseLo: '#0c0a17',
      glassLo: '#042f3d', glassMid: '#00b4cc', glassHi: '#ccfcff',
      led: '#00f7ff'
    }
  };

  function clampLevel(lv) {
    const n = Math.floor(lv || 1);
    return n < 1 ? 1 : n > 10 ? 10 : n;
  }

  function getEra(lv) {
    return Math.ceil(clampLevel(lv) / 2);
  }

  function getTier(lv) {
    const c = clampLevel(lv);
    return c <= 3 ? 1 : c <= 7 ? 2 : 3;
  }

  // ------------------------------------------------------------------------
  // 2. BỘ VẼ HD PIXEL ART 2.5D SIÊU CHI TIẾT (CHỈ CHẠY KHI BAKE 1 LẦN)
  // ------------------------------------------------------------------------
  const PX = {
    rect: function (ctx, x, y, w, h, c) {
      if (!c || w <= 0 || h <= 0) return;
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    },
    dot: function (ctx, x, y, c) {
      if (!c) return;
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    },
    hline: function (ctx, x, y, len, c) {
      if (!c || len <= 0) return;
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(len), 1);
    },
    vline: function (ctx, x, y, len, c) {
      if (!c || len <= 0) return;
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), 1, Math.round(len));
    },
    bevelBox: function (ctx, x, y, w, h, hi, mid, lo, rim) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      ctx.fillStyle = mid;
      ctx.fillRect(rx, ry, rw, rh);
      if (hi) {
        ctx.fillStyle = hi;
        ctx.fillRect(rx, ry, rw, 1);
        if (rh > 1) ctx.fillRect(rx, ry, 1, rh - 1);
      }
      if (rim && rw > 2 && rh > 2) {
        ctx.fillStyle = rim;
        ctx.fillRect(rx + 1, ry, Math.min(rw - 2, Math.max(2, rw >> 1)), 1);
      }
      if (lo) {
        ctx.fillStyle = lo;
        if (rh > 1) ctx.fillRect(rx, ry + rh - 1, rw, 1);
        if (rw > 1) ctx.fillRect(rx + rw - 1, ry + 1, 1, rh - 1);
      }
    },
    poly: function (ctx, pts, c) {
      if (!c || !pts || pts.length < 3) return;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
      ctx.closePath();
      ctx.fill();
    },
    oval: function (ctx, cx, cy, rx, ry, c) {
      if (!c || rx <= 0 || ry <= 0) return;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(Math.round(cx), Math.round(cy), rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    dither: function (ctx, x, y, w, h, c, step) {
      if (!c || w <= 0 || h <= 0) return;
      ctx.fillStyle = c;
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      const s = step || 2;
      for (let py = 0; py < rh; py++) {
        for (let px0 = (py & 1); px0 < rw; px0 += s) {
          ctx.fillRect(rx + px0, ry + py, 1, 1);
        }
      }
    },

    // --- KẾT CẤU VẬT LIỆU 5 KỶ NGUYÊN SIÊU CHI TIẾT ---

    // Era 1: Ván gỗ thô có thớ gỗ, mắt gỗ & dây buộc
    woodPlanks: function (ctx, x, y, w, h, pal, horiz) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      this.bevelBox(ctx, rx, ry, rw, rh, pal.wallHi, pal.wallMid, pal.wallLo, pal.rim);
      if (horiz) {
        for (let py = 3; py < rh - 1; py += 4) {
          this.hline(ctx, rx + 1, ry + py, rw - 2, pal.deep);
          if (py + 1 < rh - 1) this.hline(ctx, rx + 1, ry + py + 1, rw - 2, pal.wallHi);
        }
        // Dọc thớ & đinh gỗ
        for (let py = 1; py < rh - 2; py += 4) {
          const seam = ((py * 7) % Math.max(4, rw - 4)) + 2;
          this.vline(ctx, rx + seam, ry + py, 3, pal.wallLo);
          this.dot(ctx, rx + 2, ry + py + 1, pal.deep);
          this.dot(ctx, rx + rw - 3, ry + py + 1, pal.deep);
        }
      } else {
        for (let px0 = 3; px0 < rw - 1; px0 += 4) {
          this.vline(ctx, rx + px0, ry + 1, rh - 2, pal.deep);
          if (px0 + 1 < rw - 1) this.vline(ctx, rx + px0 + 1, ry + 1, rh - 2, pal.wallHi);
        }
        // Thanh ngang buộc dây
        if (rh >= 10) {
          this.hline(ctx, rx + 1, ry + 3, rw - 2, pal.trimLo);
          this.hline(ctx, rx + 1, ry + rh - 4, rw - 2, pal.trimLo);
        }
      }
      this.dither(ctx, rx + 1, ry + Math.max(1, rh - 4), rw - 2, Math.min(3, rh - 2), pal.wallLo, 2);
    },

    // Era 1: Mái tranh / da thú xếp lớp có dither
    thatchBand: function (ctx, x, y, w, h, pal) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      this.bevelBox(ctx, rx, ry, rw, rh, pal.roofHi, pal.roofMid, pal.roofLo, pal.roofRim);
      for (let py = 2; py < rh - 1; py += 3) {
        this.hline(ctx, rx + 1, ry + py, rw - 2, pal.roofLo);
      }
      for (let px0 = 2; px0 < rw - 1; px0 += 3) {
        this.vline(ctx, rx + px0, ry + 1, rh - 2, (px0 % 6 === 0) ? pal.roofHi : pal.roofLo);
      }
      // Diềm tranh răng cưa
      for (let px0 = 0; px0 < rw; px0 += 2) {
        this.dot(ctx, rx + px0, ry + rh, pal.roofLo);
      }
    },

    // Era 2: Tường đá tảng đẽo so le, kẽ vữa & ánh cạnh
    stoneMasonry: function (ctx, x, y, w, h, pal) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      this.bevelBox(ctx, rx, ry, rw, rh, pal.wallHi, pal.wallMid, pal.wallLo, pal.rim);
      const rowH = 5;
      for (let row = 0, py = 0; py < rh - 1; row++, py += rowH) {
        const bh = Math.min(rowH, rh - py);
        if (py > 0) this.hline(ctx, rx + 1, ry + py, rw - 2, pal.deep);
        const offset = (row & 1) ? 4 : 0;
        for (let px0 = offset; px0 < rw - 2; px0 += 8) {
          if (px0 > 1) this.vline(ctx, rx + px0, ry + py + 1, bh - 1, pal.deep);
          if (px0 + 1 < rw - 2 && py + 1 < rh - 1) {
            this.hline(ctx, rx + px0 + 1, ry + py + 1, Math.min(5, rw - px0 - 2), pal.wallHi);
          }
          if (((row + px0) % 3) === 0 && px0 + 3 < rw - 2 && py + 2 < rh - 1) {
            this.rect(ctx, rx + px0 + 2, ry + py + 2, 3, Math.max(1, bh - 3), pal.wallLo);
          }
        }
      }
      this.dither(ctx, rx + 1, ry + Math.max(1, rh - 4), rw - 2, Math.min(3, rh - 2), pal.deep, 2);
    },

    // Era 3: Thép công nghiệp đinh tán (rivets), đường ghép tấm & sọc vàng-đen
    rivetedSteel: function (ctx, x, y, w, h, pal, hazardBottom) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      this.bevelBox(ctx, rx, ry, rw, rh, pal.wallHi, pal.wallMid, pal.wallLo, pal.rim);
      // Đường ghép tấm thép
      if (rw >= 14) {
        const midX = rx + (rw >> 1);
        this.vline(ctx, midX, ry + 1, rh - 2, pal.deep);
        this.vline(ctx, midX + 1, ry + 1, rh - 2, pal.wallHi);
      }
      if (rh >= 12) {
        const midY = ry + (rh >> 1);
        this.hline(ctx, rx + 1, midY, rw - 2, pal.deep);
        this.hline(ctx, rx + 1, midY + 1, rw - 2, pal.wallHi);
      }
      // Đinh tán (rivets) sắc nét quanh viền
      for (let px0 = 2; px0 < rw - 2; px0 += 5) {
        this.dot(ctx, rx + px0, ry + 2, pal.rim);
        this.dot(ctx, rx + px0, ry + 3, pal.deep);
        if (rh > 6) {
          this.dot(ctx, rx + px0, ry + rh - 3, pal.rim);
          this.dot(ctx, rx + px0, ry + rh - 2, pal.deep);
        }
      }
      if (hazardBottom && rh >= 8) {
        const hy = ry + rh - 4;
        for (let px0 = 1; px0 < rw - 1; px0 += 2) {
          this.rect(ctx, rx + px0, hy, 2, 3, ((px0 >> 1) & 1) ? '#111827' : '#eab308');
        }
      }
    },

    // Era 4: Hợp kim Titan trắng xám góc cạnh + khe tản nhiệt Polymer + dải LED
    titanPanel: function (ctx, x, y, w, h, pal) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      this.bevelBox(ctx, rx, ry, rw, rh, pal.rim, pal.wallHi, pal.wallLo, '#ffffff');
      // Khối polymer âm ở giữa dưới
      if (rw >= 10 && rh >= 8) {
        this.rect(ctx, rx + 2, ry + rh - 5, rw - 4, 3, pal.deep);
        // Khe tản nhiệt
        for (let px0 = 4; px0 < rw - 4; px0 += 3) {
          this.vline(ctx, rx + px0, ry + rh - 5, 3, pal.wallLo);
        }
      }
      // Đường cắt chéo công nghệ & dải LED
      this.hline(ctx, rx + 2, ry + 2, rw - 4, '#ffffff');
      if (rh >= 10) {
        this.hline(ctx, rx + 3, ry + 4, Math.max(2, rw - 6), pal.led);
      }
      if (rw >= 16) {
        this.vline(ctx, rx + 4, ry + 2, rh - 4, pal.wallMid);
        this.vline(ctx, rx + rw - 5, ry + 2, rh - 4, pal.wallMid);
      }
    },

    // Era 5: Hắc Diện Thạch viền Vàng Kim & khe năng lượng Aether #00f7ff
    obsidianGold: function (ctx, x, y, w, h, pal) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      this.bevelBox(ctx, rx, ry, rw, rh, pal.wallHi, pal.wallMid, pal.deep, pal.rim);
      // Khung viền Vàng Kim
      this.hline(ctx, rx + 1, ry + 1, rw - 2, pal.trim);
      this.hline(ctx, rx + 1, ry + rh - 2, rw - 2, pal.trimLo);
      this.vline(ctx, rx + 1, ry + 1, rh - 2, pal.trim);
      this.vline(ctx, rx + rw - 2, ry + 1, rh - 2, pal.trimLo);
      // Dither ánh tím hắc diện thạch
      this.dither(ctx, rx + 3, ry + 3, Math.max(1, rw - 6), Math.max(1, rh - 6), pal.wallLo, 2);
      // Khe năng lượng Aether #00f7ff ở trục giữa
      if (rw >= 12 && rh >= 10) {
        const cx = rx + (rw >> 1);
        this.vline(ctx, cx, ry + 3, rh - 6, '#00f7ff');
        this.dot(ctx, cx, ry + (rh >> 1), '#ffffff');
        if (rw >= 22) {
          this.hline(ctx, rx + 4, ry + (rh >> 1), rw - 8, '#00b4cc');
          this.hline(ctx, cx - 3, ry + (rh >> 1), 7, '#00f7ff');
        }
      }
    },

    // Tự động chọn kết cấu tường theo kỷ nguyên
    facade: function (ctx, x, y, w, h, pal, era, opts) {
      if (era === 1) this.woodPlanks(ctx, x, y, w, h, pal, !!(opts && opts.horiz));
      else if (era === 2) this.stoneMasonry(ctx, x, y, w, h, pal);
      else if (era === 3) this.rivetedSteel(ctx, x, y, w, h, pal, !!(opts && opts.hazard));
      else if (era === 4) this.titanPanel(ctx, x, y, w, h, pal);
      else this.obsidianGold(ctx, x, y, w, h, pal);
    },

    // Kính phản quang chéo 2.5D sắc nét
    glassWindow: function (ctx, x, y, w, h, pal, tint) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      if (rw < 3 || rh < 3) return;
      this.bevelBox(ctx, rx, ry, rw, rh, pal.trim, pal.deep, pal.wallLo);
      const gx = rx + 1, gy = ry + 1, gw = rw - 2, gh = rh - 2;
      this.rect(ctx, gx, gy, gw, gh, tint || pal.glassLo);
      this.rect(ctx, gx, gy, gw, Math.max(1, gh >> 1), pal.glassMid);
      // Vệt phản quang chéo
      for (let i = 0; i < Math.min(gw, gh); i++) {
        this.dot(ctx, gx + gw - 1 - i, gy + i, pal.glassHi);
        if (i + 2 < gw && i < gh) this.dot(ctx, gx + gw - 3 - i, gy + i, '#ffffff');
      }
    },

    // Ống dẫn đồng / nhiệt 3 sắc độ có khớp nối
    copperPipe: function (ctx, x, y, w, h, pal, vertical) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      if (vertical) {
        this.rect(ctx, rx, ry, rw, rh, pal.copper);
        this.vline(ctx, rx, ry, rh, pal.deep);
        this.vline(ctx, rx + 1, ry, rh, pal.copperHi);
        if (rw >= 4) this.vline(ctx, rx + rw - 1, ry, rh, pal.deep);
        for (let py = 3; py < rh - 2; py += 6) {
          this.rect(ctx, rx - 1, ry + py, rw + 2, 2, pal.metalHi);
          this.hline(ctx, rx - 1, ry + py + 1, rw + 2, pal.deep);
        }
      } else {
        this.rect(ctx, rx, ry, rw, rh, pal.copper);
        this.hline(ctx, rx, ry, rw, pal.copperHi);
        this.hline(ctx, rx, ry + rh - 1, rw, pal.deep);
        for (let px0 = 3; px0 < rw - 2; px0 += 6) {
          this.rect(ctx, rx + px0, ry - 1, 2, rh + 2, pal.metalHi);
          this.vline(ctx, rx + px0 + 1, ry - 1, rh + 2, pal.deep);
        }
      }
    },

    // Bánh răng cơ khí pixel sắc nét
    gear: function (ctx, cx, cy, r, pal) {
      const x0 = Math.round(cx), y0 = Math.round(cy), rr = Math.max(3, Math.round(r));
      this.oval(ctx, x0, y0, rr, rr, pal.deep);
      this.oval(ctx, x0, y0, rr - 1, rr - 1, pal.metal);
      // 8 răng xung quanh
      for (let i = 0; i < 8; i++) {
        const a = i * (Math.PI / 4);
        const tx = Math.round(x0 + Math.cos(a) * rr);
        const ty = Math.round(y0 + Math.sin(a) * rr);
        this.rect(ctx, tx - 1, ty - 1, 2, 2, pal.metalHi);
      }
      this.oval(ctx, x0, y0, Math.max(1, rr - 3), Math.max(1, rr - 3), pal.deep);
      this.dot(ctx, x0, y0, pal.trim);
    },

    // Màn hình Hologram / bảng mạch LED
    holoScreen: function (ctx, x, y, w, h, pal) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      if (rw < 6 || rh < 5) return;
      this.bevelBox(ctx, rx, ry, rw, rh, pal.metalHi, '#071826', '#030a12');
      this.rect(ctx, rx + 1, ry + 1, rw - 2, rh - 2, '#06263a');
      for (let py = 2; py < rh - 2; py += 2) {
        const barW = Math.max(2, ((py * 5 + rw) % Math.max(3, rw - 4)));
        this.hline(ctx, rx + 2, ry + py, barW, (py === 2) ? '#ffffff' : '#00f7ff');
      }
      this.dot(ctx, rx + rw - 3, ry + 2, '#4ade80');
    },

    // Hoa văn cổ đại Vàng Kim / Aether
    runeBand: function (ctx, x, y, w, col, bg) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w);
      if (bg) this.rect(ctx, rx, ry, rw, 3, bg);
      for (let px0 = 1; px0 < rw - 2; px0 += 4) {
        this.hline(ctx, rx + px0, ry, 2, col);
        this.dot(ctx, rx + px0 + 1, ry + 1, col);
        this.hline(ctx, rx + px0, ry + 2, 2, col);
      }
    },

    // Bệ nền 2.5D có bậc thang, trụ góc & khe năng lượng
    drawPlatform: function (ctx, x, y, w, h, pal, era, isEven) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      this.bevelBox(ctx, rx, ry, rw, rh, pal.baseHi, pal.baseMid, pal.baseLo, pal.rim);
      // Mép đá / thép chia khối trên mặt bệ
      if (era === 1) {
        for (let px0 = 4; px0 < rw - 3; px0 += 6) this.vline(ctx, rx + px0, ry + 1, rh - 2, pal.deep);
      } else if (era === 2) {
        for (let px0 = 5; px0 < rw - 4; px0 += 7) {
          this.vline(ctx, rx + px0, ry + 1, rh - 2, pal.deep);
          this.dot(ctx, rx + px0 + 1, ry + 1, pal.rim);
        }
      } else if (era === 3) {
        this.hline(ctx, rx + 2, ry + 1, rw - 4, pal.trim);
        for (let px0 = 3; px0 < rw - 3; px0 += 6) this.dot(ctx, rx + px0, ry + rh - 2, pal.metalHi);
      } else if (era === 4) {
        this.hline(ctx, rx + 2, ry + 1, rw - 4, '#ffffff');
        this.hline(ctx, rx + 4, ry + rh - 2, rw - 8, '#00f7ff');
      } else {
        this.hline(ctx, rx + 2, ry + 1, rw - 4, pal.trim);
        this.hline(ctx, rx + 5, ry + rh - 2, rw - 10, '#00f7ff');
        this.runeBand(ctx, rx + 6, ry + 2, Math.max(4, rw - 12), pal.trimLo);
      }
      if (isEven) {
        // Đế góc gia cố nổi bậc ở cấp chẵn (Lv.2, 4, 6, 8, 10)
        this.bevelBox(ctx, rx - 1, ry - 2, 5, rh + 2, pal.rim, pal.trim, pal.deep);
        this.bevelBox(ctx, rx + rw - 4, ry - 2, 5, rh + 2, pal.rim, pal.trim, pal.deep);
        if (era >= 4) {
          this.dot(ctx, rx + 1, ry, '#00f7ff');
          this.dot(ctx, rx + rw - 2, ry, '#00f7ff');
        }
      }
    },

    // Cột trụ kiến trúc 2.5D có đế & đầu cột
    drawPillar: function (ctx, x, y, w, h, pal, era) {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      this.bevelBox(ctx, rx, ry, rw, rh, pal.wallHi, pal.wallMid, pal.wallLo, pal.rim);
      // Đầu & chân cột
      this.bevelBox(ctx, rx - 1, ry, rw + 2, 2, pal.rim, pal.trim, pal.deep);
      this.bevelBox(ctx, rx - 1, ry + rh - 2, rw + 2, 2, pal.wallHi, pal.trimLo, pal.deep);
      if (era === 1) {
        // Dây thừng quấn cột gỗ
        this.hline(ctx, rx, ry + (rh >> 1), rw, pal.trim);
      } else if (era === 2) {
        for (let py = 4; py < rh - 3; py += 5) this.hline(ctx, rx + 1, ry + py, rw - 2, pal.deep);
      } else if (era === 3) {
        for (let py = 3; py < rh - 3; py += 5) {
          this.dot(ctx, rx + 1, ry + py, pal.rim);
          if (rw > 4) this.dot(ctx, rx + rw - 2, ry + py, pal.rim);
        }
      } else if (era === 4) {
        this.vline(ctx, rx + (rw >> 1), ry + 3, Math.max(1, rh - 6), '#00f7ff');
      } else {
        this.vline(ctx, rx + (rw >> 1), ry + 3, Math.max(1, rh - 6), '#00f7ff');
        this.hline(ctx, rx, ry + (rh >> 1), rw, pal.trim);
      }
    },

    // Tinh thể / Lõi Aether sắc nét 4 sắc độ (0% shadowBlur)
    drawAetherCrystal: function (ctx, cx, cy, r, pal) {
      const x0 = Math.round(cx), y0 = Math.round(cy), rr = Math.max(2, Math.round(r));
      this.poly(ctx, [[x0, y0 - rr - 2], [x0 + rr, y0], [x0, y0 + rr + 2], [x0 - rr, y0]], '#00a8bd');
      this.poly(ctx, [[x0, y0 - rr - 2], [x0 + rr - 1, y0], [x0, y0 + rr + 1], [x0 - rr + 1, y0]], '#00f7ff');
      this.poly(ctx, [[x0, y0 - rr - 2], [x0, y0 + rr + 1], [x0 - rr + 1, y0]], '#b8ffff');
      this.vline(ctx, x0, y0 - rr, rr, '#ffffff');
    },

    // Đốm lửa / năng lượng pixel động nhẹ
    drawFlamePixel: function (ctx, cx, cy, size, t, cOuter, cMid, cInner) {
      const f = Math.sin(t * 10 + cx * 0.13) * 1.8;
      const h = Math.max(4, Math.round(size + f));
      const w = Math.max(4, Math.round(size * 0.85));
      const rx = Math.round(cx), ry = Math.round(cy);
      this.rect(ctx, rx - (w >> 1), ry - h, w, h, cOuter);
      this.rect(ctx, rx - (w >> 1) + 1, ry - h - 2, Math.max(2, w - 2), 2, cOuter);
      if (cMid) {
        const mw = Math.max(2, w - 2), mh = Math.max(3, h - 2);
        this.rect(ctx, rx - (mw >> 1), ry - mh, mw, mh, cMid);
      }
      const iw = Math.max(2, w >> 1), ih = Math.max(2, h >> 1);
      this.rect(ctx, rx - (iw >> 1), ry - ih, iw, ih, cInner || '#ffffff');
    }
  };

  // ------------------------------------------------------------------------
  // 3. OFFSCREEN CANVAS LRU CACHE & VIỀN 1PX SẮC NÉT
  // ------------------------------------------------------------------------
  function createCanvas(w, h) {
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    return null;
  }

  function applyOutline(src, w, h) {
    const out = createCanvas(w, h);
    if (!out) return src;
    const octx = out.getContext('2d');
    const sctx = src.getContext('2d', { willReadFrequently: true });
    if (!octx || !sctx || typeof sctx.getImageData !== 'function') return src;
    octx.imageSmoothingEnabled = false;
    const s = sctx.getImageData(0, 0, w, h).data;
    const dst = octx.createImageData(w, h);
    const d = dst.data;
    const rowBytes = w << 2;
    for (let y = 0; y < h; y++) {
      const yOff = y * rowBytes;
      for (let x = 0; x < w; x++) {
        const i = yOff + (x << 2);
        if (s[i + 3] > 24) {
          d[i] = s[i];
          d[i + 1] = s[i + 1];
          d[i + 2] = s[i + 2];
          d[i + 3] = s[i + 3];
        } else {
          let touch = false;
          if (x > 0 && s[i - 1] > 24) touch = true;
          else if (x < w - 1 && s[i + 7] > 24) touch = true;
          else if (y > 0 && s[i - rowBytes + 3] > 24) touch = true;
          else if (y < h - 1 && s[i + rowBytes + 3] > 24) touch = true;
          if (touch) {
            d[i] = OUTLINE_RGBA[0];
            d[i + 1] = OUTLINE_RGBA[1];
            d[i + 2] = OUTLINE_RGBA[2];
            d[i + 3] = OUTLINE_RGBA[3];
          }
        }
      }
    }
    octx.putImageData(dst, 0, 0);
    return out;
  }

  function getBakedSprite(type, lv) {
    const def = BUILDINGS[type];
    if (!def) return null;
    const cLv = clampLevel(lv);
    const key = type + '|lv' + cLv;
    const cached = _spriteCache.get(key);
    if (cached) {
      // LRU refresh nhẹ: đẩy mục mới dùng xuống cuối Map
      _spriteCache.delete(key);
      _spriteCache.set(key, cached);
      return cached;
    }

    const w = def.w || 76;
    const h = def.h || 72;
    const raw = createCanvas(w, h);
    if (!raw) return null;
    const rctx = raw.getContext('2d');
    if (!rctx) return null;
    rctx.imageSmoothingEnabled = false;

    const era = getEra(cLv);
    const pal = ERA_PALS[era];
    const isEven = (cLv & 1) === 0;
    def.bake(rctx, PX, pal, { lv: cLv, era: era, isEven: isEven, w: w, h: h });

    const outlined = applyOutline(raw, w, h);
    if (_spriteCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = _spriteCache.keys().next().value;
      if (oldestKey !== undefined) _spriteCache.delete(oldestKey);
    }
    _spriteCache.set(key, outlined);
    return outlined;
  }

  // Hiệu ứng vòng từ trường + lõi Aether lơ lửng quay mượt cho Lv.9–10 (0% shadowBlur, 0 GC)
  function drawAetherCrownVfx(ctx, x, y, topOffset, t, lv) {
    if (lv < 9) return;
    const floatY = Math.round(Math.sin(t * 3.2) * 3);
    const cx = Math.round(x);
    const cy = Math.round(y - topOffset + floatY);

    // Vòng từ trường nghiêng 2.5D
    ctx.strokeStyle = lv === 10 ? 'rgba(0, 247, 255, 0.72)' : 'rgba(0, 247, 255, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, lv === 10 ? 15 : 11, lv === 10 ? 4.5 : 3.5, Math.sin(t * 1.4) * 0.12, 0, Math.PI * 2);
    ctx.stroke();

    // Lõi tinh thể Aether trung tâm
    PX.drawAetherCrystal(ctx, cx, cy, lv === 10 ? 5 : 4, ERA_PALS[5]);

    if (lv === 10) {
      // 2 vệ tinh vàng kim & Aether quay đồng bộ
      const ox = Math.round(Math.cos(t * 2.8) * 16);
      const oy = Math.round(Math.sin(t * 2.8) * 5);
      PX.rect(ctx, cx + ox - 1, cy + oy - 1, 3, 3, '#eab308');
      PX.dot(ctx, cx + ox, cy + oy, '#fef9c3');
      PX.rect(ctx, cx - ox - 1, cy - oy - 1, 3, 3, '#00f7ff');
      PX.dot(ctx, cx - ox, cy - oy, '#ffffff');
    }
  }

  // ------------------------------------------------------------------------
  // 4. ĐĂNG KÝ ĐẦY ĐỦ 16 CÔNG TRÌNH DOANH TRẠI (KHÓA BẢN V2 CHỐNG GHI ĐÈ)
  // ------------------------------------------------------------------------
  function register(type, def, opts) {
    if (!type || !def) return;
    const existing = BUILDINGS[type];
    if (existing && existing._v2Locked && !(opts && opts.force)) {
      return;
    }
    const copy = Object.assign({}, def);
    if (opts && opts.lockV2) copy._v2Locked = true;
    BUILDINGS[type] = copy;
    CUSTOM_BUILDINGS[type] = copy;
  }

  function regV2(type, def) {
    register(type, def, { lockV2: true, force: true });
  }

  // ------------------------------------------------------------------------
  // [01] tent — Lều Chỉ Huy (Lều Da Thú -> Nhà Đá -> Trạm Thép -> HQ Titan -> Điện Hắc Diện)
  // ------------------------------------------------------------------------
  regV2('tent', {
    w: 76, h: 72, scale: 1.38, footY: 66, shadowRx: 38, shadowRy: 13,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 8, 58, 60, 8, pal, era, isEven);
      if (era === 1) {
        // Cọc gỗ chữ A + dây néo
        px.vline(ctx, 10, 44, 15, pal.wallLo);
        px.vline(ctx, 66, 44, 15, pal.wallLo);
        // Mái lều da thú / vải thô 3 sắc độ
        px.poly(ctx, [[10, 58], [38, 18], [66, 58]], pal.roofLo);
        px.poly(ctx, [[12, 58], [38, 18], [52, 58]], pal.roofMid);
        px.poly(ctx, [[12, 58], [38, 18], [38, 58]], pal.roofHi);
        // Nếp khâu da & dither
        px.dither(ctx, 39, 32, 16, 24, pal.roofDeep, 2);
        px.hline(ctx, 20, 44, 36, pal.trimLo);
        px.hline(ctx, 24, 36, 28, pal.trim);
        // Cửa lều cuốn rèm da
        px.poly(ctx, [[27, 58], [38, 34], [49, 58]], '#160d07');
        px.poly(ctx, [[27, 58], [34, 42], [31, 58]], pal.trim);
        px.poly(ctx, [[49, 58], [42, 42], [45, 58]], pal.trimLo);
        // Cọc đỉnh & cờ hiệu Lv.2
        px.vline(ctx, 38, 10, 10, pal.wallLo);
        px.dot(ctx, 38, 10, pal.rim);
        if (isEven) {
          px.rect(ctx, 39, 11, 11, 6, '#b91c1c');
          px.hline(ctx, 39, 11, 11, '#f87171');
          px.rect(ctx, 41, 13, 4, 2, '#fde047');
          // Khiên gỗ treo trước lều Lv.2
          px.oval(ctx, 22, 51, 4, 4, pal.wallMid);
          px.dot(ctx, 22, 51, pal.metalHi);
        }
      } else if (era === 2) {
        // Pháo đài đá nhỏ mái ngói nung
        px.facade(ctx, 13, 32, 50, 26, pal, era);
        px.drawPillar(ctx, 12, 31, 6, 27, pal, era);
        px.drawPillar(ctx, 58, 31, 6, 27, pal, era);
        // Mái ngói đỏ xếp lớp
        px.poly(ctx, [[8, 34], [38, 14], [68, 34]], pal.roofLo);
        px.poly(ctx, [[10, 34], [38, 14], [38, 34]], pal.roofHi);
        for (let py = 20; py <= 32; py += 4) {
          const span = Math.round((py - 14) * 2.6);
          px.hline(ctx, 38 - span, py, span * 2, pal.roofDeep);
        }
        // Cổng vòm gỗ nẹp sắt
        px.bevelBox(ctx, 30, 41, 16, 17, pal.metalHi, '#451a03', '#1c0a00');
        px.hline(ctx, 31, 46, 14, pal.metal);
        px.hline(ctx, 31, 52, 14, pal.metal);
        // Cửa sổ hắt sáng
        px.glassWindow(ctx, 19, 41, 8, 8, pal, '#7c2d12');
        px.glassWindow(ctx, 49, 41, 8, 8, pal, '#7c2d12');
        if (isEven) {
          // Ống khói đá + đuốc đồng
          px.stoneMasonry(ctx, 52, 12, 8, 16, pal);
          px.rect(ctx, 27, 44, 2, 5, pal.copper);
          px.rect(ctx, 47, 44, 2, 5, pal.copper);
        }
      } else {
        // Era 3 (Thép), 4 (Titan), 5 (Hắc Diện Thạch Vàng Kim)
        px.facade(ctx, 12, 28, 52, 30, pal, era, { hazard: era === 3 });
        px.drawPillar(ctx, 11, 26, 6, 32, pal, era);
        px.drawPillar(ctx, 59, 26, 6, 32, pal, era);
        // Mái tầng chỉ huy góc cạnh
        px.bevelBox(ctx, 9, 21, 58, 8, pal.roofHi, pal.roofMid, pal.roofLo, pal.roofRim);
        px.bevelBox(ctx, 18, 14, 40, 7, pal.wallHi, pal.wallMid, pal.wallLo, pal.rim);
        // Kính quan sát phản quang chéo
        px.glassWindow(ctx, 21, 16, 34, 4, pal);
        px.glassWindow(ctx, 19, 36, 9, 9, pal);
        px.glassWindow(ctx, 48, 36, 9, 9, pal);
        // Cửa trượt tự động
        px.bevelBox(ctx, 31, 39, 14, 19, pal.trim, '#0f172a', '#020617');
        px.vline(ctx, 38, 40, 17, pal.deep);
        px.hline(ctx, 32, 40, 12, pal.glow);
        if (era === 3) {
          px.copperPipe(ctx, 64, 30, 4, 26, pal, true);
          px.gear(ctx, 14, 24, 4, pal);
        }
        if (isEven) {
          // Ăng-ten / cột phát tín hiệu chỉ huy
          px.vline(ctx, 38, 4, 10, pal.metalHi);
          px.hline(ctx, 34, 7, 9, pal.trim);
          px.rect(ctx, 36, 4, 5, 3, pal.glow);
        }
        if (era === 5) {
          px.runeBand(ctx, 18, 23, 40, pal.trim);
          px.drawAetherCrystal(ctx, 14, 18, 3, pal);
          px.drawAetherCrystal(ctx, 62, 18, 3, pal);
        }
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const era = getEra(lv);
      if (era >= 3 && Math.sin(t * 5) > 0) {
        PX.rect(ctx, Math.round(x) - 1, Math.round(y - 79), 3, 3, era >= 4 ? '#00f7ff' : '#facc15');
      }
      drawAetherCrownVfx(ctx, x, y, 88, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [02] main_house — Nhà Chính Doanh Trại (Đại Sảnh Chỉ Huy 2 Tầng)
  // ------------------------------------------------------------------------
  regV2('main_house', {
    w: 96, h: 86, scale: 1.45, footY: 80, shadowRx: 50, shadowRy: 16,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 6, 70, 84, 10, pal, era, isEven);
      // Tầng 1 đồ sộ
      px.facade(ctx, 12, 42, 72, 28, pal, era, { hazard: era === 3 });
      px.drawPillar(ctx, 11, 40, 7, 30, pal, era);
      px.drawPillar(ctx, 78, 40, 7, 30, pal, era);
      px.drawPillar(ctx, 34, 42, 5, 28, pal, era);
      px.drawPillar(ctx, 57, 42, 5, 28, pal, era);
      // Cổng lớn trung tâm
      px.bevelBox(ctx, 39, 49, 18, 21, pal.trim, '#181414', '#09090b');
      px.hline(ctx, 41, 51, 14, pal.glow);
      px.vline(ctx, 48, 52, 17, pal.trimLo);
      // Cửa sổ 2 cánh tầng 1
      px.glassWindow(ctx, 21, 49, 10, 10, pal);
      px.glassWindow(ctx, 65, 49, 10, 10, pal);

      // Tầng 2 (từ Lv.2 mở rộng hoành tráng)
      if (info.lv >= 2) {
        px.facade(ctx, 22, 23, 52, 19, pal, era);
        px.glassWindow(ctx, 40, 27, 16, 9, pal);
        px.glassWindow(ctx, 27, 28, 8, 7, pal);
        px.glassWindow(ctx, 61, 28, 8, 7, pal);
      }
      // Mái đại sảnh theo kỷ nguyên
      if (era <= 2) {
        px.poly(ctx, [[6, 42], [48, 8], [90, 42]], pal.roofLo);
        px.poly(ctx, [[10, 42], [48, 8], [48, 42]], pal.roofHi);
        if (era === 1) px.thatchBand(ctx, 16, 35, 64, 6, pal);
        if (isEven) px.stoneMasonry(ctx, 66, 12, 8, 18, pal);
      } else {
        px.bevelBox(ctx, 8, 37, 80, 6, pal.roofHi, pal.roofMid, pal.roofLo, pal.roofRim);
        px.bevelBox(ctx, 18, 17, 60, 7, pal.roofHi, pal.roofMid, pal.roofLo, pal.roofRim);
        if (era === 3) {
          px.copperPipe(ctx, 84, 34, 4, 34, pal, true);
          px.gear(ctx, 48, 20, 4, pal);
        }
        if (isEven) {
          px.drawPillar(ctx, 24, 6, 5, 11, pal, era);
          px.drawPillar(ctx, 67, 6, 5, 11, pal, era);
        }
        if (era === 5) {
          px.runeBand(ctx, 22, 19, 52, pal.trim);
          px.drawAetherCrystal(ctx, 48, 10, 4, pal);
        }
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      drawAetherCrownVfx(ctx, x, y, 116, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [03] incubator — Lồng Ấp Trứng (Ổ Rơm -> Lò Gạch Ấm -> Nồi Hơi Kính -> Buồng Titan -> Lồng Aether)
  // ------------------------------------------------------------------------
  regV2('incubator', {
    w: 72, h: 68, scale: 1.38, footY: 62, shadowRx: 34, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 8, 54, 56, 8, pal, era, isEven);
      if (era === 1) {
        // Giàn gỗ mái tranh che ổ rơm
        px.drawPillar(ctx, 11, 22, 5, 32, pal, era);
        px.drawPillar(ctx, 56, 22, 5, 32, pal, era);
        px.thatchBand(ctx, 8, 16, 56, 8, pal);
        // Ổ rơm đan nhiều sắc độ
        px.oval(ctx, 36, 49, 20, 8, pal.roofLo);
        px.oval(ctx, 36, 47, 17, 6, pal.roofMid);
        px.oval(ctx, 36, 46, 13, 4, pal.roofHi);
        // 3 quả trứng đốm sắc nét
        px.oval(ctx, 26, 43, 4, 6, '#fef3c7'); px.dot(ctx, 25, 41, '#d97706'); px.dot(ctx, 27, 44, '#d97706');
        px.oval(ctx, 36, 42, 5, 6, '#d9f99d'); px.dot(ctx, 35, 40, '#15803d'); px.dot(ctx, 38, 43, '#15803d');
        px.oval(ctx, 46, 43, 4, 6, '#fed7aa'); px.dot(ctx, 45, 42, '#c2410c');
        // Đèn dầu sưởi treo
        px.vline(ctx, 36, 24, 6, pal.metal);
        px.rect(ctx, 34, 30, 5, 5, pal.glow);
        px.dot(ctx, 36, 32, '#ffffff');
      } else {
        // Thân buồng ấp tiến hóa
        px.facade(ctx, 13, 24, 46, 30, pal, era);
        px.bevelBox(ctx, 10, 18, 52, 7, pal.roofHi, pal.roofMid, pal.roofLo, pal.roofRim);
        // Khoang kính quan sát trứng phản quang chéo
        px.glassWindow(ctx, 19, 28, 34, 21, pal, era >= 4 ? '#082f49' : '#2a180a');
        // Đệm sưởi & 3 quả trứng phát quang nhẹ
        px.rect(ctx, 20, 44, 32, 4, era >= 4 ? '#0284c7' : '#b45309');
        px.oval(ctx, 27, 40, 4, 6, '#fde047'); px.dot(ctx, 26, 38, '#ffffff');
        px.oval(ctx, 36, 39, 5, 6, '#7dd3fc'); px.dot(ctx, 35, 37, '#ffffff');
        px.oval(ctx, 45, 40, 4, 6, '#fda4af'); px.dot(ctx, 44, 38, '#ffffff');
        // Vệt phản quang kính phủ lên
        px.vline(ctx, 21, 30, 12, '#e0f2fe');
        if (era === 3) {
          px.copperPipe(ctx, 8, 28, 5, 24, pal, true);
          px.copperPipe(ctx, 59, 28, 5, 24, pal, true);
        } else if (era === 4) {
          px.holoScreen(ctx, 26, 10, 20, 8, pal);
        } else if (era === 5) {
          px.runeBand(ctx, 16, 20, 40, pal.trim);
          px.drawAetherCrystal(ctx, 14, 15, 3, pal);
          px.drawAetherCrystal(ctx, 58, 15, 3, pal);
        }
        if (isEven) {
          px.bevelBox(ctx, 15, 12, 7, 6, pal.rim, pal.trim, pal.deep);
          px.bevelBox(ctx, 50, 12, 7, 6, pal.rim, pal.trim, pal.deep);
          px.dot(ctx, 18, 14, pal.led);
          px.dot(ctx, 53, 14, pal.led);
        }
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const pulse = Math.sin(t * 4);
      if (pulse > 0) {
        PX.rect(ctx, Math.round(x - 11), Math.round(y - 34), 2, 2, '#fde047');
        PX.rect(ctx, Math.round(x + 9), Math.round(y - 36), 2, 2, '#00f7ff');
      }
      drawAetherCrownVfx(ctx, x, y, 84, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [04] bio_hatchery — Lò Ấp Sinh Học (Vòm Tre -> Nhà Kính Đá -> Vòm Thép Đồng -> Lab Titan -> Xoắn Ốc Aether)
  // ------------------------------------------------------------------------
  regV2('bio_hatchery', {
    w: 84, h: 74, scale: 1.4, footY: 68, shadowRx: 42, shadowRy: 14,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 6, 60, 72, 8, pal, era, isEven);
      // Chân tường nhà kính
      px.facade(ctx, 12, 40, 60, 20, pal, era);
      // Vòm sinh quyển 3 lớp thể tích
      const domeLo = era >= 5 ? '#0e7490' : era >= 4 ? '#0369a1' : '#166534';
      const domeMid = era >= 5 ? '#06b6d4' : era >= 4 ? '#0ea5e9' : '#22c55e';
      const domeHi = era >= 5 ? '#67e8f9' : era >= 4 ? '#7dd3fc' : '#86efac';
      px.oval(ctx, 42, 38, 28, 20, pal.deep);
      px.oval(ctx, 42, 37, 26, 18, domeLo);
      px.oval(ctx, 40, 34, 21, 14, domeMid);
      px.oval(ctx, 36, 30, 12, 7, domeHi);
      px.oval(ctx, 33, 27, 5, 3, '#f0fdf4');
      // Khung xương vòm kiến trúc
      px.vline(ctx, 26, 23, 18, pal.trim);
      px.vline(ctx, 42, 19, 22, pal.trim);
      px.vline(ctx, 58, 23, 18, pal.trim);
      px.hline(ctx, 16, 38, 52, pal.trimLo);
      // Lõi ươm DNA / trứng khổng lồ bên trong vòm
      px.oval(ctx, 42, 34, 6, 8, '#fef9c3');
      px.hline(ctx, 39, 32, 6, '#4ade80');
      px.hline(ctx, 39, 36, 6, '#00f7ff');
      // Cửa cách ly sinh học
      px.bevelBox(ctx, 34, 44, 16, 16, pal.trim, '#0f172a', '#020617');
      px.hline(ctx, 36, 46, 12, '#4ade80');
      px.glassWindow(ctx, 18, 46, 11, 8, pal);
      px.glassWindow(ctx, 55, 46, 11, 8, pal);
      // Bồn dung dịch dinh dưỡng 2 bên
      if (isEven || era >= 3) {
        px.copperPipe(ctx, 6, 42, 6, 18, pal, true);
        px.copperPipe(ctx, 72, 42, 6, 18, pal, true);
        px.rect(ctx, 8, 45, 2, 10, '#4ade80');
        px.rect(ctx, 74, 45, 2, 10, '#4ade80');
      }
      if (era === 5) {
        px.drawAetherCrystal(ctx, 42, 14, 4, pal);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      // Bọt khí sinh học bay lên nhẹ
      const r1 = Math.round((t * 14) % 16);
      const r2 = Math.round(((t * 14) + 8) % 16);
      PX.rect(ctx, Math.round(x - 8 + Math.sin(t * 2.5) * 3), Math.round(y - 44 - r1), 2, 2, '#86efac');
      PX.rect(ctx, Math.round(x + 7 + Math.cos(t * 2.8) * 3), Math.round(y - 42 - r2), 2, 2, '#00f7ff');
      drawAetherCrownVfx(ctx, x, y, 92, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [05] workbench — Bàn Chế Tạo (Bàn Gỗ -> Bàn Đá -> Máy Tiện Thép Bánh Răng -> Holo Titan -> Đài Phân Tử Aether)
  // ------------------------------------------------------------------------
  regV2('workbench', {
    w: 76, h: 64, scale: 1.38, footY: 58, shadowRx: 36, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 6, 50, 64, 8, pal, era, isEven);
      // 2 chân bàn kiên cố & kệ dụng cụ dưới gầm
      px.drawPillar(ctx, 10, 32, 8, 19, pal, era);
      px.drawPillar(ctx, 58, 32, 8, 19, pal, era);
      px.facade(ctx, 18, 41, 40, 9, pal, era, { horiz: true });
      // Mặt bàn rộng 3 sắc độ
      px.bevelBox(ctx, 6, 27, 64, 7, pal.wallHi, pal.wallMid, pal.wallLo, pal.rim);
      px.hline(ctx, 8, 29, 60, pal.trim);

      if (era <= 2) {
        // Bản vẽ cuộn giấy, đe rèn mini + búa & cưa tay dựng cạnh bàn
        px.bevelBox(ctx, 11, 21, 16, 6, '#fefce8', '#e7dec3', '#a89f8c');
        px.hline(ctx, 13, 23, 9, '#3b82f6');
        px.hline(ctx, 13, 25, 11, '#64748b');
        // Đe rèn mini + búa
        px.bevelBox(ctx, 32, 19, 13, 8, pal.metalHi, pal.metal, pal.deep);
        px.bevelBox(ctx, 30, 18, 17, 3, '#f8fafc', pal.metalHi, pal.wallLo);
        px.rect(ctx, 36, 13, 2, 5, '#7c4d2b');
        px.rect(ctx, 34, 12, 6, 2, pal.metalHi);
        // Cưa tay răng thép dựng cạnh bàn
        px.rect(ctx, 51, 16, 3, 12, '#cbd5e1');
        px.vline(ctx, 51, 16, 12, '#64748b');
        px.rect(ctx, 50, 12, 5, 5, '#92400e');
        px.rect(ctx, 51, 13, 3, 2, '#f59e0b');
        // Hộp dụng cụ
        px.bevelBox(ctx, 57, 20, 10, 7, pal.copperHi, pal.copper, pal.deep);
      } else if (era === 3) {
        // Giàn máy tiện thép + bánh răng + ống dẫn đồng
        px.rivetedSteel(ctx, 14, 12, 48, 15, pal, false);
        px.gear(ctx, 23, 19, 5, pal);
        px.gear(ctx, 34, 19, 4, pal);
        px.copperPipe(ctx, 44, 15, 14, 4, pal, false);
        px.glassWindow(ctx, 46, 20, 12, 5, pal);
      } else if (era === 4) {
        // Giá tay robot laser + màn hình Hologram
        px.titanPanel(ctx, 14, 10, 48, 17, pal);
        px.holoScreen(ctx, 20, 13, 36, 11, pal);
      } else {
        // Đài chế tác Aether Hắc Diện Thạch Vàng Kim
        px.obsidianGold(ctx, 12, 10, 52, 17, pal);
        px.holoScreen(ctx, 20, 13, 36, 10, pal);
        px.drawAetherCrystal(ctx, 16, 18, 3, pal);
        px.drawAetherCrystal(ctx, 60, 18, 3, pal);
      }
      if (isEven) {
        // Đèn chiếu sáng / cần trục kẹp phôi cấp chẵn
        px.vline(ctx, 64, 12, 16, pal.trim);
        px.bevelBox(ctx, 59, 10, 8, 4, pal.rim, pal.trim, pal.deep);
        px.hline(ctx, 60, 14, 6, pal.glow);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      if (lv >= 7) {
        const scanX = Math.round(x - 16 + ((t * 26) % 32));
        PX.vline(ctx, scanX, Math.round(y - 52), 11, lv >= 9 ? '#00f7ff' : '#38bdf8');
      }
      drawAetherCrownVfx(ctx, x, y, 78, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [06] vault — Rương Tổng (Rương Gỗ Đai Sắt -> Két Đá -> Két Thép Bánh Răng -> Két Sinh Trắc Titan -> Kho Không Gian Aether)
  // ------------------------------------------------------------------------
  regV2('vault', {
    w: 74, h: 72, scale: 1.4, footY: 66, shadowRx: 36, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 7, 58, 60, 8, pal, era, isEven);
      // Khối két sắt kiên cố
      px.facade(ctx, 11, 20, 52, 38, pal, era, { hazard: era === 3 });
      px.bevelBox(ctx, 8, 14, 58, 7, pal.roofHi, pal.roofMid, pal.roofLo, pal.roofRim);
      // Cửa két dày âm sâu
      px.bevelBox(ctx, 19, 25, 36, 30, pal.metalHi, pal.wallLo, pal.deep);
      px.bevelBox(ctx, 21, 27, 32, 26, pal.wallHi, pal.wallMid, pal.deep);
      // Bánh xoay khóa cơ học / khóa số Aether
      if (era <= 3) {
        px.gear(ctx, 37, 40, 8, pal);
        px.oval(ctx, 37, 40, 4, 4, pal.trim);
        px.dot(ctx, 37, 40, pal.deep);
      } else {
        px.oval(ctx, 37, 40, 9, 9, pal.trim);
        px.oval(ctx, 37, 40, 6, 6, '#06263a');
        px.oval(ctx, 37, 40, 3, 3, '#00f7ff');
        px.hline(ctx, 29, 40, 16, pal.metalHi);
        px.vline(ctx, 37, 32, 16, pal.metalHi);
      }
      // Bản lề nặng bên trái & chốt khóa bên phải
      px.bevelBox(ctx, 16, 30, 5, 6, pal.rim, pal.trim, pal.deep);
      px.bevelBox(ctx, 16, 44, 5, 6, pal.rim, pal.trim, pal.deep);
      px.rect(ctx, 54, 34, 4, 3, pal.metalHi);
      px.rect(ctx, 54, 43, 4, 3, pal.metalHi);
      if (isEven) {
        // Gia cường 4 góc & đèn trạng thái
        px.rect(ctx, 12, 21, 4, 4, pal.trim);
        px.rect(ctx, 58, 21, 4, 4, pal.trim);
        px.rect(ctx, 12, 52, 4, 4, pal.trim);
        px.rect(ctx, 58, 52, 4, 4, pal.trim);
        px.rect(ctx, 33, 16, 8, 3, pal.led);
      }
      if (era === 5) {
        px.runeBand(ctx, 14, 16, 46, pal.trim);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      if (lv >= 5 && Math.sin(t * 4.5) > 0.2) {
        PX.rect(ctx, Math.round(x) - 2, Math.round(y - 36), 4, 4, lv >= 9 ? '#00f7ff' : '#4ade80');
      }
      drawAetherCrownVfx(ctx, x, y, 88, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [07b] smelter — Lò Nung Nguyên Liệu (Ống khói cao lệch phải, buồng nung lửa cam, khuôn đúc thỏi & đống than)
  // ------------------------------------------------------------------------
  regV2('smelter', {
    w: 82, h: 86, scale: 1.4, footY: 80, shadowRx: 40, shadowRy: 13,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 6, 71, 70, 9, pal, era, isEven);
      // Ống khói cao lệch phải
      px.facade(ctx, 48, 12, 18, 36, pal, era);
      px.bevelBox(ctx, 45, 9, 24, 5, pal.roofHi, pal.roofMid, pal.roofLo, pal.roofRim);
      px.hline(ctx, 49, 11, 16, '#1a0c06');
      // Đống than / củi nạp bên trái
      px.oval(ctx, 14, 65, 8, 6, '#1e2028');
      px.rect(ctx, 9, 60, 5, 4, '#334155');
      px.rect(ctx, 14, 58, 5, 4, '#475569');
      px.dot(ctx, 15, 62, '#ea580c');
      // Thân lò nung vòm rộng
      px.facade(ctx, 18, 34, 48, 37, pal, era, { hazard: era === 3 });
      px.bevelBox(ctx, 15, 29, 54, 6, pal.roofHi, pal.roofMid, pal.roofLo, pal.roofRim);
      // Buồng nung lửa cam rực 3 sắc độ
      px.bevelBox(ctx, 24, 41, 30, 21, pal.trim, '#1a0702', '#09090b');
      px.rect(ctx, 26, 44, 26, 16, '#9a3412');
      px.rect(ctx, 28, 47, 22, 12, '#ea580c');
      px.rect(ctx, 31, 50, 16, 8, '#fb923c');
      px.rect(ctx, 34, 53, 10, 5, '#fef08a');
      // Máng rót kim loại nóng chảy & khuôn thỏi mặt trước
      px.bevelBox(ctx, 31, 62, 16, 8, pal.metalHi, pal.metal, pal.deep);
      px.rect(ctx, 34, 64, 10, 4, '#f97316');
      px.hline(ctx, 35, 65, 8, '#fef08a');
      // Ống dẫn nhiệt / đồng bên hông
      if (era >= 2) {
        px.copperPipe(ctx, 13, 35, 5, 24, pal, true);
        px.copperPipe(ctx, 66, 36, 5, 34, pal, true);
      }
      if (era >= 4) {
        px.holoScreen(ctx, 22, 21, 20, 8, pal);
      }
      if (era === 5) {
        px.runeBand(ctx, 20, 31, 44, pal.trim);
        px.drawAetherCrystal(ctx, 57, 22, 3, pal);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      // Lửa cam rung nhẹ tại họng lò & khói/tia lửa từ ống khói lệch phải
      PX.drawFlamePixel(ctx, Math.round(x - 2), Math.round(y - 24), 7, t, '#ea580c', '#fb923c', '#fef08a');
      const r1 = Math.round((t * 18) % 24);
      const r2 = Math.round(((t * 18) + 12) % 24);
      PX.rect(ctx, Math.round(x + 22 + Math.sin(t * 3.5) * 4), Math.round(y - 102 - r1), 5, 4, 'rgba(71, 85, 105, 0.72)');
      PX.rect(ctx, Math.round(x + 26 + Math.cos(t * 4.2) * 3), Math.round(y - 104 - r2), 3, 3, '#fb923c');
      drawAetherCrownVfx(ctx, x, y, 118, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [07c] alchemy_table — Bàn Giả Kim & Cối Chày (Cối chày đá, giá bình thuốc 3 màu, cuộn công thức)
  // ------------------------------------------------------------------------
  regV2('alchemy_table', {
    w: 78, h: 68, scale: 1.38, footY: 62, shadowRx: 37, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 6, 54, 66, 8, pal, era, isEven);
      // Chân bàn & kệ lọ thảo dược dưới gầm
      px.drawPillar(ctx, 10, 35, 7, 19, pal, era);
      px.drawPillar(ctx, 61, 35, 7, 19, pal, era);
      px.facade(ctx, 17, 43, 44, 10, pal, era, { horiz: true });
      // Mặt bàn rộng
      px.bevelBox(ctx, 6, 30, 66, 7, pal.wallHi, pal.wallMid, pal.wallLo, pal.rim);
      px.hline(ctx, 8, 32, 62, pal.trim);
      // Cối đá & chày giã (bên trái)
      px.oval(ctx, 20, 26, 8, 5, '#475569');
      px.oval(ctx, 20, 23, 7, 3, '#94a3b8');
      px.oval(ctx, 20, 23, 4, 2, '#1e293b');
      px.rect(ctx, 22, 13, 3, 11, '#b45309');
      px.rect(ctx, 23, 13, 1, 10, '#f59e0b');
      // Giá kệ sau lưng với 3 bình thuốc màu sắc rõ ràng
      px.bevelBox(ctx, 32, 13, 32, 17, pal.wallHi, pal.wallLo, pal.deep);
      px.hline(ctx, 33, 21, 30, pal.trim);
      // Bình xanh lục (thuốc hồi máu / độc)
      px.oval(ctx, 38, 26, 4, 4, '#22c55e'); px.dot(ctx, 37, 24, '#bbf7d0'); px.rect(ctx, 37, 20, 2, 3, '#e2e8f0');
      // Bình xanh cyan (thuốc mê / tinh chất)
      px.oval(ctx, 48, 25, 4, 5, '#06b6d4'); px.dot(ctx, 47, 23, '#cffafe'); px.rect(ctx, 47, 19, 2, 3, '#e2e8f0');
      // Bình tím (thuốc thức tỉnh / đột biến)
      px.oval(ctx, 58, 26, 4, 4, '#a855f7'); px.dot(ctx, 57, 24, '#e9d5ff'); px.rect(ctx, 57, 20, 2, 3, '#e2e8f0');
      // Lọ trên tầng kệ trên + bó thảo dược
      px.rect(ctx, 36, 15, 4, 5, '#f59e0b');
      px.rect(ctx, 45, 14, 5, 6, '#ec4899');
      px.rect(ctx, 55, 15, 6, 5, '#4ade80');
      // Đèn cồn nhỏ dưới bình
      px.rect(ctx, 46, 28, 4, 3, '#f97316');
      if (isEven) {
        px.bevelBox(ctx, 10, 44, 6, 8, '#a855f7', '#c084fc', '#581c87');
        px.bevelBox(ctx, 62, 44, 6, 8, '#22c55e', '#4ade80', '#14532d');
      }
      if (era >= 5) {
        px.drawAetherCrystal(ctx, 48, 8, 3, pal);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const b1 = Math.round((t * 15) % 18);
      const b2 = Math.round(((t * 15) + 9) % 18);
      PX.rect(ctx, Math.round(x - 10 + Math.sin(t * 3.1) * 3), Math.round(y - 44 - b1), 2, 2, '#4ade80');
      PX.rect(ctx, Math.round(x + 12 + Math.cos(t * 2.9) * 3), Math.round(y - 42 - b2), 2, 2, '#c084fc');
      drawAetherCrownVfx(ctx, x, y, 86, t, lv);
    }
  });
  // ------------------------------------------------------------------------
  // [07] forge — Lò Rèn Cổ (giữ tương thích legacy)
  // ------------------------------------------------------------------------
  regV2('forge', {
    w: 78, h: 78, scale: 1.4, footY: 72, shadowRx: 38, shadowRy: 13,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 6, 63, 66, 9, pal, era, isEven);
      // Thân lò chính & tháp ống khói cao
      px.facade(ctx, 13, 33, 42, 30, pal, era, { hazard: era === 3 });
      px.facade(ctx, 22, 11, 24, 23, pal, era);
      px.bevelBox(ctx, 19, 8, 30, 5, pal.roofHi, pal.roofMid, pal.roofLo, pal.roofRim);
      // Họng lò vòm rực cháy 3 tầng nhiệt
      px.bevelBox(ctx, 21, 41, 26, 19, pal.trim, '#1a0802', '#09090b');
      px.rect(ctx, 23, 44, 22, 14, era >= 4 ? '#0369a1' : '#c2410c');
      px.rect(ctx, 25, 47, 18, 10, era >= 4 ? '#00d9ff' : '#f97316');
      px.rect(ctx, 28, 50, 12, 6, pal.glowHi);
      // Song sắt chắn họng lò
      for (let gx = 26; gx <= 42; gx += 4) px.vline(ctx, gx, 44, 14, pal.deep);
      // Đe rèn 2.5D bên phải + búa
      px.bevelBox(ctx, 56, 53, 14, 10, pal.metalHi, pal.metal, pal.deep);
      px.bevelBox(ctx, 54, 51, 18, 4, '#f8fafc', pal.metalHi, pal.wallLo);
      px.rect(ctx, 60, 46, 3, 6, '#7c4d2b'); // Cán búa
      px.rect(ctx, 58, 44, 7, 3, pal.metalHi); // Đầu búa
      // Ống thổi khí / ống đồng dẫn nhiệt bên trái
      if (era >= 3) {
        px.copperPipe(ctx, 7, 30, 6, 31, pal, true);
        px.copperPipe(ctx, 13, 34, 9, 4, pal, false);
        px.gear(ctx, 50, 38, 4, pal);
      } else if (isEven) {
        // Ống bễ da thổi gió
        px.bevelBox(ctx, 7, 42, 7, 18, pal.wallHi, pal.wallMid, pal.deep);
        px.hline(ctx, 8, 47, 5, pal.trim);
        px.hline(ctx, 8, 53, 5, pal.trim);
      }
      if (era === 5) {
        px.runeBand(ctx, 22, 16, 24, pal.trim);
        px.drawAetherCrystal(ctx, 34, 24, 3, pal);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const era = getEra(lv);
      // Tia lửa bốc lên từ ống khói
      const rise1 = Math.round((t * 22) % 18);
      const rise2 = Math.round(((t * 22) + 9) % 18);
      const col = era >= 4 ? '#00f7ff' : '#fbbf24';
      PX.rect(ctx, Math.round(x - 6 + Math.sin(t * 5) * 4), Math.round(y - 84 - rise1), 3, 3, col);
      PX.rect(ctx, Math.round(x - 2 + Math.cos(t * 6) * 4), Math.round(y - 84 - rise2), 2, 2, '#ffffff');
      drawAetherCrownVfx(ctx, x, y, 102, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [08] cryo_depot — Kho Đông Lạnh Cryo (Hầm Đá Băng -> Tháp Nén Thép Đồng -> Tủ Cryopod Titan -> Trụ Ngưng Đọng Aether)
  // ------------------------------------------------------------------------
  regV2('cryo_depot', {
    w: 74, h: 76, scale: 1.4, footY: 70, shadowRx: 35, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 7, 61, 60, 9, pal, era, isEven);
      px.facade(ctx, 13, 18, 48, 43, pal, era, { hazard: era === 3 });
      px.bevelBox(ctx, 10, 12, 54, 7, pal.roofHi, pal.roofMid, pal.roofLo, pal.roofRim);
      // 3 khoang Cryopod kính dày phản quang chéo phát sáng xanh băng
      for (let i = 0; i < 3; i++) {
        const sx = 17 + i * 14;
        px.bevelBox(ctx, sx, 23, 11, 31, pal.metalHi, '#082f49', pal.deep);
        px.rect(ctx, sx + 1, 24, 9, 29, '#0369a1');
        px.rect(ctx, sx + 2, 26, 7, 24, '#38bdf8');
        // Phản quang kính chéo
        px.vline(ctx, sx + 3, 27, 19, '#e0f2fe');
        px.dot(ctx, sx + 4, 27, '#ffffff');
        // Viên nang Cryo bên trong
        px.bevelBox(ctx, sx + 3, 34, 5, 9, '#ffffff', era >= 5 ? '#00f7ff' : '#bae6fd', '#0284c7');
      }
      // Ống dẫn khí lạnh 2 bên
      if (isEven || era >= 3) {
        px.copperPipe(ctx, 7, 24, 6, 35, pal, true);
        px.copperPipe(ctx, 61, 24, 6, 35, pal, true);
        px.vline(ctx, 9, 26, 30, '#bae6fd');
        px.vline(ctx, 63, 26, 30, '#bae6fd');
      }
      if (era >= 4) {
        px.holoScreen(ctx, 25, 4, 24, 8, pal);
      }
      if (era === 5) {
        px.runeBand(ctx, 14, 14, 46, pal.trim);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      // Hơi lạnh pixel rơi từ đỉnh xuống
      const d1 = Math.round((t * 16) % 18);
      const d2 = Math.round(((t * 16) + 9) % 18);
      PX.rect(ctx, Math.round(x - 16), Math.round(y - 52 + d1), 2, 2, '#e0f2fe');
      PX.rect(ctx, Math.round(x + 14), Math.round(y - 48 + d2), 2, 2, '#7dd3fc');
      drawAetherCrownVfx(ctx, x, y, 96, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [09] mecha_foundry — Xưởng Lõi Aether / Mecha (Giàn Cần Cẩu Gỗ -> Đá -> Xưởng Thép Bánh Răng -> Bay Titan -> Điện Cơ Khí Aether)
  // ------------------------------------------------------------------------
  regV2('mecha_foundry', {
    w: 90, h: 82, scale: 1.42, footY: 76, shadowRx: 46, shadowRy: 15,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 5, 66, 80, 10, pal, era, isEven);
      // 2 trụ giàn giáo cần cẩu nặng
      px.drawPillar(ctx, 9, 16, 9, 50, pal, era);
      px.drawPillar(ctx, 72, 16, 9, 50, pal, era);
      // Xà cầu trục lớn phía trên
      px.facade(ctx, 7, 10, 76, 9, pal, era, { hazard: era === 3 });
      // Khung Mecha đang lắp ráp giữa xưởng
      px.bevelBox(ctx, 31, 30, 28, 26, pal.metalHi, pal.wallMid, pal.deep);
      px.bevelBox(ctx, 37, 22, 16, 9, pal.rim, pal.metal, pal.deep);
      px.hline(ctx, 40, 26, 10, '#00f7ff'); // Visor mắt Mecha
      // Lõi lò phản ứng Aether ở ngực Mecha
      px.bevelBox(ctx, 40, 37, 10, 10, pal.trim, '#06263a', pal.deep);
      px.rect(ctx, 42, 39, 6, 6, '#00f7ff');
      px.rect(ctx, 44, 41, 2, 2, '#ffffff');
      // 2 chân cơ khí vững chắc
      px.bevelBox(ctx, 33, 56, 8, 10, pal.metal, pal.wallLo, pal.deep);
      px.bevelBox(ctx, 49, 56, 8, 10, pal.metal, pal.wallLo, pal.deep);
      // Cánh tay robot hàn 2 bên
      px.bevelBox(ctx, 18, 29, 12, 5, pal.trim, pal.metal, pal.deep);
      px.bevelBox(ctx, 60, 29, 12, 5, pal.trim, pal.metal, pal.deep);
      if (era >= 3) {
        px.gear(ctx, 13, 14, 4, pal);
        px.gear(ctx, 76, 14, 4, pal);
      }
      if (era >= 4) {
        px.holoScreen(ctx, 35, 3, 20, 7, pal);
      }
      if (isEven) {
        px.rect(ctx, 11, 6, 5, 4, pal.led);
        px.rect(ctx, 74, 6, 5, 4, pal.led);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      // Tia hàn điện sắc nét nhấp nháy
      if (Math.sin(t * 15) > 0.3) {
        const side = Math.sin(t * 4.2) > 0 ? 15 : -15;
        PX.rect(ctx, Math.round(x + side - 1), Math.round(y - 52), 4, 4, '#fef08a');
        PX.rect(ctx, Math.round(x + side), Math.round(y - 51), 2, 2, '#ffffff');
      }
      drawAetherCrownVfx(ctx, x, y, 108, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [10] beacon_tower — Tháp Radar & Dịch Chuyển (Chòi Canh Gỗ -> Hải Đăng Đá -> Tháp Radio Thép -> Tháp Radar Titan -> Tháp Obelisk Aether)
  // ------------------------------------------------------------------------
  regV2('beacon_tower', {
    w: 66, h: 98, scale: 1.42, footY: 92, shadowRx: 32, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 9, 82, 48, 10, pal, era, isEven);
      // Chân tháp thuôn 2 tầng
      px.facade(ctx, 15, 52, 36, 30, pal, era, { hazard: era === 3 });
      px.facade(ctx, 20, 26, 26, 26, pal, era);
      px.bevelBox(ctx, 16, 49, 34, 4, pal.rim, pal.trim, pal.deep);
      // Cửa sổ quan sát dọc thân tháp
      px.glassWindow(ctx, 28, 58, 10, 12, pal);
      px.glassWindow(ctx, 29, 33, 8, 10, pal);
      // Buồng đèn / đầu phát Radar trên đỉnh
      px.bevelBox(ctx, 16, 20, 34, 6, pal.roofHi, pal.roofMid, pal.roofLo, pal.roofRim);
      px.glassWindow(ctx, 22, 9, 22, 11, pal, '#06263a');
      px.rect(ctx, 28, 11, 10, 7, pal.glow);
      px.rect(ctx, 31, 13, 4, 3, '#ffffff');
      // Mái chóp + ăng-ten
      px.poly(ctx, [[18, 10], [33, 2], [48, 10]], pal.roofMid);
      px.poly(ctx, [[18, 10], [33, 2], [33, 10]], pal.roofHi);
      if (era >= 3) {
        // Chảo radar bên hông
        px.copperPipe(ctx, 46, 30, 8, 3, pal, false);
        px.oval(ctx, 55, 31, 4, 6, pal.metalHi);
        px.oval(ctx, 54, 31, 2, 4, pal.wallLo);
      }
      if (isEven) {
        px.vline(ctx, 12, 54, 28, pal.trim);
        px.vline(ctx, 53, 54, 28, pal.trim);
        px.rect(ctx, 11, 52, 3, 3, pal.led);
        px.rect(ctx, 52, 52, 3, 3, pal.led);
      }
      if (era === 5) {
        px.runeBand(ctx, 20, 49, 26, pal.trim);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const era = getEra(lv);
      // Vòng sóng radar mở rộng nhẹ (0% shadowBlur)
      const rad = 10 + ((t * 26) % 28);
      const alpha = Math.max(0.08, 0.55 * (1 - rad / 38));
      ctx.strokeStyle = era >= 4 ? ('rgba(0, 247, 255, ' + alpha.toFixed(2) + ')') : ('rgba(250, 204, 21, ' + alpha.toFixed(2) + ')');
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(Math.round(x), Math.round(y - 110), rad, 0, Math.PI * 2);
      ctx.stroke();
      drawAetherCrownVfx(ctx, x, y, 134, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [11] hero_pedestal — Đài Chuyển Linh Tướng (Bệ Totem Gỗ -> Đài Đá Đuốc -> Đài Vinh Danh Thép -> Bệ Holo Titan -> Đền Thăng Hoa Aether)
  // ------------------------------------------------------------------------
  regV2('hero_pedestal', {
    w: 74, h: 74, scale: 1.4, footY: 68, shadowRx: 36, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 6, 58, 62, 10, pal, era, isEven);
      px.bevelBox(ctx, 14, 50, 46, 9, pal.baseHi, pal.wallMid, pal.deep, pal.rim);
      // Bệ tượng trung tâm
      px.facade(ctx, 24, 30, 26, 20, pal, era);
      px.bevelBox(ctx, 21, 26, 32, 5, pal.rim, pal.trim, pal.deep);
      // Biểu tượng Thanh Kiếm & Khiên Anh Hùng sắc nét
      px.bevelBox(ctx, 34, 8, 6, 18, '#ffffff', pal.glow, pal.wallLo);
      px.vline(ctx, 36, 9, 15, '#ffffff');
      px.bevelBox(ctx, 28, 18, 18, 4, pal.rim, '#eab308', '#713f12');
      px.dot(ctx, 37, 20, '#00f7ff');
      // 2 trụ đuốc / trụ cộng hưởng 2 bên
      px.drawPillar(ctx, 10, 34, 7, 24, pal, era);
      px.drawPillar(ctx, 57, 34, 7, 24, pal, era);
      px.bevelBox(ctx, 9, 31, 9, 4, pal.rim, pal.trim, pal.deep);
      px.bevelBox(ctx, 56, 31, 9, 4, pal.rim, pal.trim, pal.deep);
      if (isEven) {
        px.runeBand(ctx, 26, 38, 22, pal.glow);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const era = getEra(lv);
      const cOut = era >= 4 ? '#0284c7' : '#ea580c';
      const cMid = era >= 4 ? '#00f7ff' : '#facc15';
      PX.drawFlamePixel(ctx, Math.round(x - 32), Math.round(y - 46), 6, t, cOut, cMid, '#ffffff');
      PX.drawFlamePixel(ctx, Math.round(x + 32), Math.round(y - 46), 6, t + 1.4, cOut, cMid, '#ffffff');
      drawAetherCrownVfx(ctx, x, y, 94, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [12] teleporter — Trạm Dịch Chuyển (Vòng Cổ Ngữ Gỗ -> Cổng Đá Khắc -> Vòng Cuộn Thép -> Cổng Lượng Tử Titan -> Cổng Stargate Aether)
  // ------------------------------------------------------------------------
  regV2('teleporter', {
    w: 78, h: 78, scale: 1.42, footY: 72, shadowRx: 38, shadowRy: 13,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 6, 62, 66, 10, pal, era, isEven);
      px.bevelBox(ctx, 14, 56, 50, 7, pal.baseHi, pal.wallMid, pal.deep, pal.rim);
      // Vòng cổng dịch chuyển dày 4 sắc độ
      px.oval(ctx, 39, 34, 25, 25, pal.deep);
      px.oval(ctx, 39, 34, 23, 23, pal.wallLo);
      px.oval(ctx, 39, 33, 21, 21, pal.wallHi);
      px.oval(ctx, 39, 34, 17, 17, '#061a2e');
      // Màn năng lượng xoáy bên trong
      px.oval(ctx, 39, 34, 14, 14, era >= 4 ? '#0284c7' : '#3730a3');
      px.oval(ctx, 39, 34, 10, 10, '#00c4d9');
      px.oval(ctx, 39, 34, 6, 6, '#00f7ff');
      px.oval(ctx, 39, 34, 3, 3, '#ffffff');
      // 6 chốt khóa rune quanh vành cổng
      const pts = [[39, 10], [18, 22], [60, 22], [18, 46], [60, 46], [39, 57]];
      for (let i = 0; i < pts.length; i++) {
        px.bevelBox(ctx, pts[i][0] - 3, pts[i][1] - 3, 6, 6, pal.rim, pal.trim, pal.deep);
        px.dot(ctx, pts[i][0], pts[i][1], '#00f7ff');
      }
      if (era === 3) {
        px.copperPipe(ctx, 8, 44, 8, 18, pal, true);
        px.copperPipe(ctx, 62, 44, 8, 18, pal, true);
      }
      if (isEven) {
        px.drawAetherCrystal(ctx, 11, 52, 3, pal);
        px.drawAetherCrystal(ctx, 67, 52, 3, pal);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      // 4 hạt dịch chuyển quay đều trong tâm cổng
      for (let i = 0; i < 4; i++) {
        const a = t * 3.6 + i * (Math.PI * 0.5);
        const px0 = Math.round(x + Math.cos(a) * 14);
        const py0 = Math.round(y - 50 + Math.sin(a) * 14);
        PX.rect(ctx, px0 - 1, py0 - 1, 3, 3, i & 1 ? '#ffffff' : '#00f7ff');
      }
      drawAetherCrownVfx(ctx, x, y, 102, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [13] enhancer — Đài Nâng Cấp Chỉ Số (Bàn Bùa Gỗ -> Đe Rune Đá -> Trạm Hiệu Chuẩn Thép -> Đài Nano Titan -> Tế Đàn Cộng Hưởng Aether)
  // ------------------------------------------------------------------------
  regV2('enhancer', {
    w: 72, h: 72, scale: 1.4, footY: 66, shadowRx: 34, shadowRy: 12,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 8, 57, 56, 9, pal, era, isEven);
      // Bệ trung tâm & 2 trụ cộng hưởng vươn cao theo kỷ nguyên
      px.facade(ctx, 22, 38, 28, 19, pal, era);
      const pilH = 26 + era * 2;
      px.drawPillar(ctx, 11, 57 - pilH, 7, pilH, pal, era);
      px.drawPillar(ctx, 54, 57 - pilH, 7, pilH, pal, era);
      // Mặt bàn rune phát sáng
      px.bevelBox(ctx, 19, 34, 34, 5, pal.roofHi, pal.roofMid, pal.roofLo, pal.roofRim);
      px.holoScreen(ctx, 26, 42, 20, 9, pal);
      // Tinh thể tụ lực trung tâm
      px.drawAetherCrystal(ctx, 36, 23 - Math.min(4, era), 4 + (era >= 4 ? 1 : 0), pal);
      if (isEven) {
        px.rect(ctx, 13, 54 - pilH, 3, 3, pal.glow);
        px.rect(ctx, 56, 54 - pilH, 3, 3, pal.glow);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const bob = Math.round(Math.sin(t * 4.4) * 3);
      const cy = Math.round(y - 58 + bob);
      // Tinh thể phù phép lớn màu tím-vàng-cyan + vòng rune
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(Math.round(x), cy + 6, 14, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      PX.poly(ctx, [[x, cy - 8], [x + 6, cy], [x, cy + 8], [x - 6, cy]], '#7e22ce');
      PX.poly(ctx, [[x, cy - 6], [x + 4, cy], [x, cy + 6], [x - 4, cy]], lv >= 7 ? '#00f7ff' : '#c084fc');
      PX.rect(ctx, Math.round(x) - 1, cy - 3, 2, 5, '#fef08a');
      drawAetherCrownVfx(ctx, x, y, 88, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [14] campfire — Lửa Trại Chính (Củi Xếp -> Vòng Đá -> Lò Gang Công Nghiệp -> Lò Nhiệt Titan -> Lõi Hỏa Aether)
  // ------------------------------------------------------------------------
  regV2('campfire', {
    w: 54, h: 52, scale: 1.32, footY: 46, shadowRx: 24, shadowRy: 9,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      if (era === 1) {
        // Nền tro & củi xếp chéo
        px.oval(ctx, 27, 40, 17, 7, '#291b14');
        px.woodPlanks(ctx, 12, 35, 30, 6, pal, true);
        px.woodPlanks(ctx, 16, 31, 22, 5, pal, true);
        // Vòng đá cuội giữ lửa
        const stones = isEven ? 7 : 5;
        for (let i = 0; i < stones; i++) {
          const a = (i / stones) * Math.PI * 2;
          const sx = Math.round(27 + Math.cos(a) * 16);
          const sy = Math.round(39 + Math.sin(a) * 6);
          px.bevelBox(ctx, sx - 3, sy - 2, 6, 5, '#cbd5e1', '#64748b', '#1e293b');
        }
      } else {
        px.drawPlatform(ctx, 8, 37, 38, 9, pal, era, isEven);
        px.facade(ctx, 13, 27, 28, 11, pal, era);
        px.rect(ctx, 16, 28, 22, 6, era >= 4 ? '#06263a' : '#431407');
        px.hline(ctx, 18, 29, 18, pal.glow);
        if (isEven && era >= 3) {
          px.drawPillar(ctx, 9, 22, 4, 15, pal, era);
          px.drawPillar(ctx, 41, 22, 4, 15, pal, era);
        }
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      const era = getEra(lv);
      const cOut = era === 5 ? '#0284c7' : era === 4 ? '#0ea5e9' : '#ea580c';
      const cMid = era >= 4 ? '#00f7ff' : '#f97316';
      const cIn = era >= 4 ? '#ffffff' : '#fef08a';
      PX.drawFlamePixel(ctx, Math.round(x), Math.round(y - 16), 11 + era * 1.4, t, cOut, cMid, cIn);
      drawAetherCrownVfx(ctx, x, y, 56, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [15] stone_gate — Cổng Thành Doanh Trại (Cổng Cọc Gỗ -> Cổng Thành Đá -> Cổng Thép Bánh Răng -> Cổng Titan -> Cổng Laser Aether)
  // ------------------------------------------------------------------------
  regV2('stone_gate', {
    w: 102, h: 82, scale: 1.45, footY: 76, shadowRx: 52, shadowRy: 14,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      px.drawPlatform(ctx, 4, 66, 28, 10, pal, era, isEven);
      px.drawPlatform(ctx, 70, 66, 28, 10, pal, era, isEven);
      // Hai tháp trụ cổng đồ sộ
      px.facade(ctx, 8, 20, 20, 48, pal, era, { hazard: era === 3 });
      px.facade(ctx, 74, 20, 20, 48, pal, era, { hazard: era === 3 });
      // Xà cổng thành kiên cố phía trên
      px.facade(ctx, 6, 12, 90, 12, pal, era);
      px.hline(ctx, 10, 17, 82, pal.trim);
      // Huy hiệu trung tâm cổng
      px.bevelBox(ctx, 43, 9, 16, 16, pal.rim, pal.trim, pal.deep);
      px.rect(ctx, 47, 13, 8, 8, pal.glow);
      px.dot(ctx, 51, 16, '#ffffff');
      // Cánh cổng thép / gỗ mở 2 bên
      px.bevelBox(ctx, 28, 26, 7, 42, pal.metalHi, pal.wallLo, pal.deep);
      px.bevelBox(ctx, 67, 26, 7, 42, pal.metalHi, pal.wallLo, pal.deep);
      if (era === 3) {
        px.gear(ctx, 18, 26, 5, pal);
        px.gear(ctx, 84, 26, 5, pal);
      }
      if (isEven) {
        // Tháp canh nhỏ đỉnh cổng ở cấp chẵn
        px.facade(ctx, 10, 5, 16, 8, pal, era);
        px.facade(ctx, 76, 5, 16, 8, pal, era);
        px.rect(ctx, 16, 7, 4, 3, pal.led);
        px.rect(ctx, 82, 7, 4, 3, pal.led);
      }
      if (era === 5) {
        px.hline(ctx, 35, 30, 32, '#00f7ff');
        px.hline(ctx, 35, 42, 32, '#00f7ff');
        px.drawAetherCrystal(ctx, 18, 12, 3, pal);
        px.drawAetherCrystal(ctx, 84, 12, 3, pal);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      if (lv >= 9 && Math.sin(t * 6) > -0.1) {
        PX.hline(ctx, Math.round(x - 24), Math.round(y - 44), 48, 'rgba(0, 247, 255, 0.65)');
      }
      drawAetherCrownVfx(ctx, x, y, 108, t, lv);
    }
  });

  // ------------------------------------------------------------------------
  // [16] training_dummy (alias: dummy) — Bù Nhìn DPS Tiến Hóa 10 Cấp
  // ------------------------------------------------------------------------
  const DUMMY_DEF = {
    w: 56, h: 68, scale: 1.28, footY: 62, shadowRx: 20, shadowRy: 8,
    bake: function (ctx, px, pal, info) {
      const era = info.era, isEven = info.isEven;
      // Đế trụ cân bằng
      px.drawPlatform(ctx, 14, 54, 28, 8, pal, era, isEven);
      // Trụ cột chính & xà ngang tay bù nhìn
      px.drawPillar(ctx, 25, 18, 6, 37, pal, era);
      px.bevelBox(ctx, 10, 25, 36, 5, pal.wallHi, pal.wallMid, pal.deep);
      // Thân hình nộm + giáp ngực tiến hóa
      if (era === 1) {
        px.bevelBox(ctx, 18, 23, 20, 22, '#eab949', '#c48a1e', '#7c4d2b');
        px.dither(ctx, 20, 26, 16, 16, '#855310', 2);
      } else {
        px.facade(ctx, 18, 23, 20, 22, pal, era);
      }
      // Tấm bia hồng tâm 3 vòng sắc nét
      px.oval(ctx, 28, 34, 7, 7, '#dc2626');
      px.oval(ctx, 28, 34, 4, 4, '#ffffff');
      px.oval(ctx, 28, 34, 2, 2, era >= 5 ? '#00f7ff' : '#dc2626');
      // Đầu & mũ giáp theo kỷ nguyên
      px.bevelBox(ctx, 21, 9, 14, 13, era === 1 ? '#f3ce5a' : pal.wallHi, era === 1 ? '#d49d2a' : pal.wallMid, pal.deep);
      px.bevelBox(ctx, 19, 7, 18, 5, pal.rim, pal.trim, pal.deep);
      if (era >= 4) {
        px.hline(ctx, 23, 14, 10, '#00f7ff'); // Khe mắt cảm biến DPS
      } else {
        px.dot(ctx, 25, 14, '#111827');
        px.dot(ctx, 31, 14, '#111827');
      }
      if (isEven) {
        // Khiên vai 2 bên ở cấp chẵn
        px.bevelBox(ctx, 10, 23, 6, 8, pal.rim, pal.metal, pal.deep);
        px.bevelBox(ctx, 40, 23, 6, 8, pal.rim, pal.metal, pal.deep);
      }
    },
    vfx: function (ctx, x, y, t, lv) {
      drawAetherCrownVfx(ctx, x, y, 80, t, lv);
    }
  };
  regV2('training_dummy', DUMMY_DEF);
  regV2('dummy', DUMMY_DEF);

  // ------------------------------------------------------------------------
  // 5. ENGINE CHÍNH: window.KNG.CampBuildingModels (ZERO-GC & VIEWPORT CULL)
  // ------------------------------------------------------------------------
  function resolveBuildingLevel(st, campLevels) {
    if (!st) return 1;
    if (st.campId && campLevels && campLevels[st.campId]) return clampLevel(campLevels[st.campId]);
    if (typeof st.lv === 'number' && st.lv >= 1) return clampLevel(st.lv);
    if (campLevels) {
      if (st.type === 'teleporter' && campLevels.beacon_tower) return clampLevel(campLevels.beacon_tower);
      if (st.type === 'smelter' && campLevels.forge) return clampLevel(campLevels.forge);
      if (st.type === 'alchemy_table' && campLevels.alchemy_table) return clampLevel(campLevels.alchemy_table);
      if (st.type === 'enhancer' && (campLevels.workbench || campLevels.forge)) {
        return clampLevel(Math.max(campLevels.workbench || 1, campLevels.forge || 1));
      }
      if (st.type === 'campfire' && (campLevels.tent || campLevels.forge)) {
        return clampLevel(Math.max(campLevels.tent || 1, campLevels.forge || 1));
      }
      if (campLevels.tent) return clampLevel(campLevels.tent);
    }
    return 1;
  }

  function getCachedLabelWidth(ctx, text) {
    let w = _labelWidthCache.get(text);
    if (w !== undefined) return w;
    w = (ctx && typeof ctx.measureText === 'function') ? Math.ceil(ctx.measureText(text).width) + 12 : text.length * 7 + 12;
    if (_labelWidthCache.size > 256) _labelWidthCache.clear();
    _labelWidthCache.set(text, w);
    return w;
  }

  const Engine = {
    VERSION: VERSION,
    BUILDINGS: BUILDINGS,
    ERA_PALS: ERA_PALS,
    PX: PX,
    clampLevel: clampLevel,
    getEra: getEra,
    getTier: getTier,
    register: register,
    drawAetherCrownVfx: drawAetherCrownVfx,
    getBakedSprite: getBakedSprite,

    has: function (type) {
      return !!(type && BUILDINGS[type]);
    },

    list: function () {
      return Object.keys(BUILDINGS);
    },

    drawBuilding: function (ctx, st, t, campLevels, state) {
      if (!ctx || !st || !BUILDINGS[st.type]) return false;
      const def = BUILDINGS[st.type];
      const lv = resolveBuildingLevel(st, campLevels);
      const spr = getBakedSprite(st.type, lv);
      if (!spr) return false;

      const x = Math.round(st.x || 0);
      const y = Math.round(st.y || 0);
      const scale = def.scale || 1.4;
      const dw = Math.round((def.w || 76) * scale);
      const dh = Math.round((def.h || 72) * scale);
      const dx = Math.round(x - dw * 0.5);
      const dy = Math.round(y + 16 - (def.footY || (def.h - 6)) * scale);

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Bóng tiếp đất 2 tầng sắc nét (0% shadowBlur)
      ctx.fillStyle = 'rgba(8, 11, 18, 0.34)';
      ctx.beginPath();
      ctx.ellipse(x, y + 14, def.shadowRx || 34, def.shadowRy || 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vòng năng lượng nền cho Era 5 (Lv.9–10)
      if (lv >= 9) {
        ctx.strokeStyle = lv === 10 ? 'rgba(0, 247, 255, 0.62)' : 'rgba(234, 179, 8, 0.52)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y + 14, (def.shadowRx || 34) + 5, (def.shadowRy || 12) + 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.drawImage(spr, dx, dy, dw, dh);

      if (typeof def.vfx === 'function') {
        def.vfx(ctx, x, y + 16, t || 0, lv, st, state);
      }

      // Nhãn công trình + cấp độ (cache độ rộng, 0 measureText thừa)
      if (st.label) {
        const tag = st.campId ? (st.label + ' [Lv.' + lv + ']') : st.label;
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        const tw = getCachedLabelWidth(ctx, tag);
        ctx.fillStyle = 'rgba(9, 12, 20, 0.82)';
        ctx.fillRect(Math.round(x - tw * 0.5), dy - 16, tw, 15);
        ctx.fillStyle = lv >= 9 ? '#00f7ff' : lv >= 7 ? '#bae6fd' : '#ffe680';
        ctx.fillText(tag, x, dy - 5);
      }

      ctx.restore();
      return true;
    },

    drawTrainingDummy: function (ctx, e, t, campLevels) {
      if (!ctx || !e) return false;
      const lv = clampLevel((campLevels && campLevels.tent) || 1);
      const spr = getBakedSprite('training_dummy', lv);
      if (!spr) return false;

      const def = DUMMY_DEF;
      const x = Math.round(e.x || 0);
      const y = Math.round(e.y || 0);
      const scale = def.scale || 1.28;
      const dw = Math.round(def.w * scale);
      const dh = Math.round(def.h * scale);
      const wob = e.hitFlash > 0 ? Math.sin((t || 0) * 52) * 0.14 : 0;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = 'rgba(8, 11, 18, 0.34)';
      ctx.beginPath();
      ctx.ellipse(x, y + 4, def.shadowRx, def.shadowRy, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(x, y + 4);
      if (wob !== 0) ctx.rotate(wob);
      ctx.drawImage(spr, Math.round(-dw * 0.5), Math.round(-def.footY * scale), dw, dh);
      ctx.restore();

      if (lv >= 9) {
        drawAetherCrownVfx(ctx, x, y + 4, 80, t || 0, lv);
      }

      // Bảng chỉ số DPS trực tiếp
      ctx.save();
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 14, 22, 0.84)';
      ctx.fillRect(x - 44, y - 78, 88, 16);
      ctx.fillStyle = lv >= 9 ? '#00f7ff' : '#ffe066';
      ctx.fillText('DPS: ' + (e.liveDps || 0), x, y - 66);
      ctx.restore();
      return true;
    },

    clearCache: function () {
      _spriteCache.clear();
      _labelWidthCache.clear();
    }
  };

  KNG.CampBuildingModels = Engine;

  // ------------------------------------------------------------------------
  // 6. ĐĂNG KÝ TRỰC TIẾP HÀM VẼ CÔNG TRÌNH CHO KNG.Render (KHÔNG PATCH sort / render)
  // ------------------------------------------------------------------------
  function installCampRenderHook() {
    const R = KNG.Render;
    if (!R || R._campV2HookInstalled) return false;
    R._campV2HookInstalled = true;
    // Khóa wrapper cũ trong ui_world_icons_hook.js để tránh bọc chồng 2 lớp
    R._worldRenderWrapped180 = true;

    // Chỉ giữ R.drawCampBuilding (cùng KNG.CampBuildingModels.drawTrainingDummy)
    // để js/render.js vẽ trực tiếp trong Y-sort chuẩn mà không bao giờ làm lệch drawCount.
    R.drawCampBuilding = function (ctx, st, t, campLevels, state) {
      return Engine.drawBuilding(ctx, st, t, campLevels, state);
    };
    return true;
  }

  Engine.installRenderHook = installCampRenderHook;
  if (KNG.Render) installCampRenderHook();
})(typeof window !== 'undefined' ? window : globalThis);