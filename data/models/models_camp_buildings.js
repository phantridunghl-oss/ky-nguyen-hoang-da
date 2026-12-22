/* ============================================================================
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP
 * models_camp_buildings.js — Kiến Trúc 2.5D HD Pixel Art Công Trình Doanh Trại
 * ----------------------------------------------------------------------------
 * - 14 Công trình Doanh Trại & Căn Cứ (khớp 100% type trong js/render.js):
 *     tent, main_house, forge, workbench, enhancer, incubator, bio_hatchery,
 *     vault, cryo_depot, mecha_foundry, teleporter, beacon_tower,
 *     hero_pedestal, stone_gate, campfire
 * - Tiến hóa ngoại hình 3 Bậc theo cấp nâng cấp (Lv.1 -> Lv.10):
 *     * Tier 1 (Lv.1–3): Thô Sơ (Gỗ, Rơm, Da thú, Đá cuội)
 *     * Tier 2 (Lv.4–7): Kiên Cố Sắt Thép (Thép đinh tán, Gạch đá, Ống đồng)
 *     * Tier 3 (Lv.8–10): Công Nghệ Aether (Hợp kim Vàng-Titan, Mạch Cyan phát sáng)
 * - Pre-baked Offscreen HD Pixel Art (imageSmoothingEnabled = false, viền 1px)
 *   + Lớp VFX động 60-240FPS (khói lò rèn, tia lửa bàn +15, trứng bồng bềnh
 *     trong lồng kính Lò Ấp Sinh Học, sương lạnh Kho Cryo, tia hàn Xưởng Cơ Khí,
 *     vòng dịch chuyển 12 Khu xoay sáng).
 * ============================================================================ */

window.KNG = window.KNG || {};
window.CUSTOM_BUILDING_MODELS = window.CUSTOM_BUILDING_MODELS || {};

(function () {
  'use strict';

  const OUTLINE = [11, 13, 19, 255];

  // ========= TIER PALETTES (Lv.1-3 Thô sơ -> Lv.4-7 Sắt thép -> Lv.8-10 Aether) =========
  const TIER_PAL = {
    1: {
      wallD: '#59371e', wallM: '#8c5a32', wallL: '#bd834d',
      roofD: '#7a5a24', roofM: '#b88e3b', roofL: '#e6be63',
      trim: '#d9b57e', metal: '#6d7887', accent: '#ff9d2e', glow: null
    },
    2: {
      wallD: '#3c4654', wallM: '#66758a', wallL: '#98a9bf',
      roofD: '#2a374a', roofM: '#475c78', roofL: '#7a95b8',
      trim: '#d99e32', metal: '#b8cde0', accent: '#ffae2b', glow: 'rgba(255,174,43,0.22)'
    },
    3: {
      wallD: '#1e2738', wallM: '#364866', wallL: '#6e89b3',
      roofD: '#13243b', roofM: '#244b73', roofL: '#4eb8e6',
      trim: '#ffd24d', metal: '#dceeff', accent: '#00f7ff', glow: 'rgba(0,247,255,0.34)'
    }
  };

  function getTier(lv) {
    const n = Number(lv) || 1;
    if (n >= 8) return 3;
    if (n >= 4) return 2;
    return 1;
  }

  // ========= PIXEL DRAWING HELPERS =========
  function px(ctx, x, y, w, h, c) {
    if (c) ctx.fillStyle = c;
    const rw = Math.round(w), rh = Math.round(h);
    if (rw > 0 && rh > 0) ctx.fillRect(Math.round(x), Math.round(y), rw, rh);
  }
  function hline(ctx, x, y, w, c) { px(ctx, x, y, w, 1, c); }
  function vline(ctx, x, y, h, c) { px(ctx, x, y, 1, h, c); }
  function bevel(ctx, x, y, w, h, mid, hi, sh) {
    px(ctx, x, y, w, h, mid);
    if (hi) { hline(ctx, x, y, w, hi); vline(ctx, x, y, h, hi); }
    if (sh) { hline(ctx, x, y + h - 1, w, sh); vline(ctx, x + w - 1, y, h, sh); }
  }
  function poly(ctx, pts, c, maxW, maxH) {
    if (c) ctx.fillStyle = c;
    let minY = 999, maxY = -999;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i][1] < minY) minY = pts[i][1];
      if (pts[i][1] > maxY) maxY = pts[i][1];
    }
    minY = Math.max(0, Math.floor(minY));
    maxY = Math.min((maxH || 96) - 1, Math.ceil(maxY));
    for (let y = minY; y <= maxY; y++) {
      const py = y + 0.5;
      const xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const yi = pts[i][1], yj = pts[j][1];
        if ((yi <= py && yj > py) || (yj <= py && yi > py)) {
          xs.push(pts[i][0] + ((py - yi) / (yj - yi)) * (pts[j][0] - pts[i][0]));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k < xs.length - 1; k += 2) {
        const x0 = Math.max(0, Math.floor(xs[k] + 0.25));
        const x1 = Math.min((maxW || 96) - 1, Math.floor(xs[k + 1] - 0.25));
        if (x1 >= x0) ctx.fillRect(x0, y, x1 - x0 + 1, 1);
      }
    }
  }
  function oval(ctx, cx, cy, rx, ry, c) {
    if (c) ctx.fillStyle = c;
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    const rx2 = Math.max(0.25, rx * rx), ry2 = Math.max(0.25, ry * ry);
    for (let y = y0; y <= y1; y++) {
      const dy = (y + 0.5 - cy);
      if ((dy * dy) / ry2 > 1) continue;
      for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5 - cx);
        if ((dx * dx) / rx2 + (dy * dy) / ry2 <= 1) ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function applyOutline(src) {
    const w = src.width, h = src.height;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = false;
    const sdata = src.getContext('2d').getImageData(0, 0, w, h).data;
    const oimg = octx.createImageData(w, h), od = oimg.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (sdata[i + 3] > 32) {
          od[i] = sdata[i]; od[i + 1] = sdata[i + 1]; od[i + 2] = sdata[i + 2]; od[i + 3] = sdata[i + 3];
        } else {
          const hit =
            (x > 0 && sdata[i - 4 + 3] > 32) ||
            (x < w - 1 && sdata[i + 4 + 3] > 32) ||
            (y > 0 && sdata[i - w * 4 + 3] > 32) ||
            (y < h - 1 && sdata[i + w * 4 + 3] > 32);
          if (hit) {
            od[i] = OUTLINE[0]; od[i + 1] = OUTLINE[1]; od[i + 2] = OUTLINE[2]; od[i + 3] = OUTLINE[3];
          }
        }
      }
    }
    octx.putImageData(oimg, 0, 0);
    return out;
  }

  function drawShadow(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(1, Math.max(0.2, ry / Math.max(1, rx)));
    const g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    g.addColorStop(0, `rgba(10,12,20,${alpha || 0.32})`);
    g.addColorStop(0.7, `rgba(10,12,20,${(alpha || 0.32) * 0.5})`);
    g.addColorStop(1, 'rgba(10,12,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ========= 14 BUILDING DEFINITIONS (64x56 VIRTUAL GRID, DRAWN AT 2x = 128x112) =========
  const BUILDINGS = {
    // 1. LỀU THỢ SĂN / NHÀ CHÍNH (tent & main_house)
    tent: {
      w: 64, h: 56, scale: 2, footY: 49, shadowRx: 52, shadowRy: 16,
      bake(ctx, tier, p) {
        if (tier === 1) {
          // Primitive Hide & Canvas Hunter Tent with wooden poles
          px(ctx, 10, 44, 44, 5, '#59422c');
          poly(ctx, [[32, 10], [8, 46], [56, 46]], '#b89b6e', 64, 56);
          poly(ctx, [[32, 10], [8, 46], [30, 46]], '#e0c79b', 64, 56);
          poly(ctx, [[32, 10], [32, 46], [56, 46]], '#8f744c', 64, 56);
          // Wooden crossed apex poles
          px(ctx, 29, 7, 2, 7, '#6e4523'); px(ctx, 33, 7, 2, 7, '#6e4523');
          // Dark open tent flap + warm lantern interior
          poly(ctx, [[32, 24], [24, 46], [40, 46]], '#1c1816', 64, 56);
          px(ctx, 30, 36, 4, 5, '#ffae2b');
          px(ctx, 14, 34, 6, 4, '#a36434'); // hide patch
        } else if (tier === 2) {
          // Fortified Timber-Steel Hunter Cabin with iron chimney
          bevel(ctx, 10, 26, 44, 22, p.wallM, p.wallL, p.wallD);
          // Stone foundation
          px(ctx, 9, 44, 46, 5, '#4c5461');
          // Iron chimney
          bevel(ctx, 44, 9, 7, 16, '#434d5e', '#7a8a9e', '#262d38');
          // Pitched steel-plated roof
          poly(ctx, [[32, 9], [6, 28], [58, 28]], p.roofM, 64, 56);
          poly(ctx, [[32, 9], [6, 28], [32, 28]], p.roofL, 64, 56);
          hline(ctx, 7, 27, 50, p.trim);
          // Reinforced door + glowing amber windows
          bevel(ctx, 27, 32, 10, 15, '#5c381c', '#8c5a32', '#331d0d');
          px(ctx, 14, 33, 8, 7, '#ffbe3b'); px(ctx, 17, 33, 2, 7, '#3c4654');
          px(ctx, 42, 33, 8, 7, '#ffbe3b'); px(ctx, 45, 33, 2, 7, '#3c4654');
        } else {
          // Aether Command HQ with glass dome & glowing cyan conduits
          bevel(ctx, 9, 25, 46, 23, p.wallM, p.wallL, p.wallD);
          px(ctx, 8, 45, 48, 4, '#182438');
          // Aether curved glass dome roof
          oval(ctx, 32, 24, 22, 13, '#17486e');
          oval(ctx, 32, 23, 19, 10, '#2aa8d9');
          oval(ctx, 28, 19, 10, 5, '#8ef2ff');
          // Gold-titanium framing ribs
          px(ctx, 8, 24, 48, 3, p.trim);
          vline(ctx, 32, 11, 14, p.trim);
          // Glowing holographic entryway + twin Aether pylons
          px(ctx, 26, 32, 12, 15, '#0d2b45');
          px(ctx, 28, 34, 8, 13, '#00f7ff');
          px(ctx, 30, 35, 4, 11, '#d6ffff');
          bevel(ctx, 11, 14, 4, 32, '#475e80', '#9cb8d9', '#1e2b40');
          bevel(ctx, 49, 14, 4, 32, '#475e80', '#9cb8d9', '#1e2b40');
          px(ctx, 12, 12, 2, 4, '#00f7ff'); px(ctx, 50, 12, 2, 4, '#00f7ff');
        }
      },
      vfx(ctx, x, y, t, tier) {
        if (tier === 2) {
          // Chimney smoke puffs
          for (let i = 0; i < 3; i++) {
            const ph = (t * 0.65 + i * 0.33) % 1;
            ctx.fillStyle = `rgba(210,220,232,${(0.45 * (1 - ph)).toFixed(2)})`;
            ctx.fillRect(Math.round(x + 28 + Math.sin(t * 2 + i) * 5), Math.round(y - 84 - ph * 26), 8, 6);
          }
        } else if (tier === 3) {
          // Pulsing cyan Aether beacon at top of command dome
          const r = 10 + (t * 16) % 22;
          ctx.strokeStyle = `rgba(0,247,255,${Math.max(0.08, 0.7 - r / 34).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x, y - 78, r, 0, Math.PI * 2); ctx.stroke();
        }
      }
    },

    // 2. LÒ RÈN (forge) — Khói lò rèn + than hồng / lò plasma
    forge: {
      w: 64, h: 56, scale: 2, footY: 49, shadowRx: 48, shadowRy: 15,
      bake(ctx, tier, p) {
        // Stone/Steel base plinth
        bevel(ctx, 10, 42, 44, 7, p.wallD, p.wallM, '#1b1f29');
        // Furnace body + chimney stack
        bevel(ctx, 14, 22, 26, 22, p.wallM, p.wallL, p.wallD);
        bevel(ctx, 20, 7, 12, 16, p.wallD, p.wallM, '#1e222b');
        hline(ctx, 19, 7, 14, p.trim);
        // Glowing furnace hearth arch
        px(ctx, 19, 30, 16, 13, '#1a0c0a');
        px(ctx, 21, 33, 12, 10, tier === 3 ? '#00d4ff' : '#ff5514');
        px(ctx, 23, 36, 8, 6, tier === 3 ? '#d6ffff' : '#ffe066');
        // Heavy blacksmith anvil on right
        px(ctx, 42, 40, 12, 4, '#2b323d');
        px(ctx, 44, 34, 8, 6, '#4c5769');
        px(ctx, 40, 31, 15, 4, tier === 3 ? '#8cd8ff' : '#8594a8');
        hline(ctx, 41, 31, 13, '#dce8f5');
        if (tier >= 2) {
          // Iron bellows & steel bands
          hline(ctx, 14, 26, 26, p.trim);
          px(ctx, 10, 32, 4, 10, '#5c381c');
        }
        if (tier === 3) {
          // Aether plasma conduits on chimney
          vline(ctx, 25, 10, 12, '#00f7ff');
          px(ctx, 15, 23, 24, 2, '#00f7ff');
        }
      },
      vfx(ctx, x, y, t, tier) {
        // Rising forge smoke puffs
        for (let i = 0; i < 4; i++) {
          const ph = (t * 0.8 + i * 0.25) % 1;
          const sx = x - 12 + Math.sin(t * 2.5 + i * 2) * 7 + ph * 10;
          const sy = y - 84 - ph * 34;
          const sz = 6 + ph * 10;
          ctx.fillStyle = tier === 3
            ? `rgba(110,235,255,${(0.42 * (1 - ph)).toFixed(2)})`
            : `rgba(165,172,184,${(0.50 * (1 - ph)).toFixed(2)})`;
          ctx.fillRect(Math.round(sx - sz / 2), Math.round(sy - sz / 2), Math.round(sz), Math.round(sz * 0.8));
        }
        // Pulsing furnace glow + rising embers
        const pulse = 0.32 + 0.18 * Math.sin(t * 8.5);
        ctx.fillStyle = tier === 3
          ? `rgba(0,247,255,${pulse.toFixed(2)})`
          : `rgba(255,115,28,${pulse.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(x - 10, y - 22, 16, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 3; i++) {
          const ph = (t * 1.9 + i * 0.37) % 1;
          ctx.fillStyle = tier === 3 ? '#9ef8ff' : '#ffe066';
          ctx.fillRect(Math.round(x - 16 + i * 7 + Math.sin(t * 9 + i) * 3), Math.round(y - 24 - ph * 22), 3, 3);
        }
      }
    },

    // 3. BÀN CHẾ TẠO (workbench)
    workbench: {
      w: 64, h: 52, scale: 2, footY: 46, shadowRx: 46, shadowRy: 14,
      bake(ctx, tier, p) {
        // Legs & lower shelf
        px(ctx, 11, 29, 5, 17, p.wallD);
        px(ctx, 48, 29, 5, 17, p.wallD);
        px(ctx, 14, 38, 36, 4, p.wallM);
        // Thick worktop slab
        bevel(ctx, 8, 23, 48, 8, p.wallM, p.wallL, p.wallD);
        // Tool rack backplate
        bevel(ctx, 12, 10, 40, 14, p.roofD, p.roofM, '#1c2029');
        // Tools hanging (hammer, saw, blueprint)
        px(ctx, 16, 13, 2, 8, '#8c5a32'); px(ctx, 14, 12, 6, 3, p.metal); // hammer
        px(ctx, 24, 13, 12, 8, tier === 3 ? '#0e344d' : '#f0e6cc'); // blueprint scroll
        hline(ctx, 26, 15, 8, tier === 3 ? '#00f7ff' : '#3b6ea5');
        hline(ctx, 26, 18, 6, tier === 3 ? '#5eff9e' : '#3b6ea5');
        px(ctx, 41, 13, 5, 8, p.metal); // wrench/plate
        // Vice clamp on right
        px(ctx, 46, 19, 6, 5, p.trim);
        if (tier === 3) {
          hline(ctx, 9, 24, 46, '#00f7ff');
          px(ctx, 26, 7, 12, 3, '#00f7ff');
        }
      },
      vfx(ctx, x, y, t, tier) {
        if (tier === 3) {
          // Holographic 3D laser fabricator scan beam
          const scanY = y - 56 + Math.sin(t * 4.5) * 10;
          ctx.fillStyle = 'rgba(0,247,255,0.28)';
          ctx.fillRect(Math.round(x - 20), Math.round(scanY), 40, 3);
        }
      }
    },

    // 4. BÀN CƯỜNG HÓA +15 (enhancer) — Tia lửa nâng cấp + tinh thể xoay
    enhancer: {
      w: 64, h: 60, scale: 2, footY: 53, shadowRx: 44, shadowRy: 14,
      bake(ctx, tier, p) {
        // Stepped rune pedestal
        bevel(ctx, 10, 44, 44, 8, p.wallD, p.wallM, '#151822');
        bevel(ctx, 15, 34, 34, 11, tier === 1 ? '#4a3d66' : tier === 2 ? '#3b335c' : '#222042', '#6f5c99', '#1e1933');
        // Golden anvil / focus plate on top
        bevel(ctx, 18, 29, 28, 6, '#b87a14', '#ffe066', '#6e4208');
        // Flanking energy pillars (grow taller at Tier 2 & 3)
        const ph = tier === 1 ? 14 : tier === 2 ? 22 : 28;
        bevel(ctx, 11, 44 - ph, 6, ph, p.wallM, p.wallL, p.wallD);
        bevel(ctx, 47, 44 - ph, 6, ph, p.wallM, p.wallL, p.wallD);
        px(ctx, 12, 42 - ph, 4, 3, tier === 3 ? '#00f7ff' : '#ffae2b');
        px(ctx, 48, 42 - ph, 4, 3, tier === 3 ? '#00f7ff' : '#ffae2b');
        // Rune inscription strips
        hline(ctx, 20, 38, 24, tier === 3 ? '#00f7ff' : '#c46bff');
      },
      vfx(ctx, x, y, t, tier) {
        // Floating Upgrade Crystal bobbing above anvil
        const bob = Math.sin(t * 5) * 5;
        const cy = y - 62 + bob;
        ctx.fillStyle = tier === 3 ? '#00f7ff' : tier === 2 ? '#c46bff' : '#4ee6ff';
        ctx.beginPath();
        ctx.moveTo(x, cy - 14); ctx.lineTo(x - 10, cy); ctx.lineTo(x, cy + 14); ctx.lineTo(x + 10, cy);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(x - 2), Math.round(cy - 6), 4, 6);
        // +15 Forging Sparks popping outward
        const sparkCount = tier === 3 ? 6 : 4;
        for (let i = 0; i < sparkCount; i++) {
          const ph = (t * 2.4 + i / sparkCount) % 1;
          const ang = i * (Math.PI * 2 / sparkCount) + t * 1.4;
          const dist = 10 + ph * 26;
          ctx.fillStyle = i % 2 === 0 ? '#ffe066' : (tier === 3 ? '#00f7ff' : '#ff8a3d');
          ctx.fillRect(Math.round(x + Math.cos(ang) * dist), Math.round(cy + 8 + Math.sin(ang) * dist * 0.55 - ph * 12), 3, 3);
        }
      }
    },

    // 5. LÒ ẤP TRỨNG (incubator)
    incubator: {
      w: 56, h: 56, scale: 2, footY: 49, shadowRx: 40, shadowRy: 13,
      bake(ctx, tier, p) {
        bevel(ctx, 10, 38, 36, 11, p.wallM, p.wallL, p.wallD);
        // Glass / Heat chamber
        bevel(ctx, 13, 14, 30, 25, '#17384d', '#6eb8d4', '#0d2230');
        px(ctx, 15, 16, 26, 21, tier === 3 ? '#155473' : '#264d59');
        // Warm straw/coil nest at bottom of chamber
        px(ctx, 17, 32, 22, 4, tier === 3 ? '#00f7ff' : '#e6a832');
        // Top cap & heat vents
        bevel(ctx, 11, 9, 34, 6, p.roofM, p.roofL, p.roofD);
        px(ctx, 22, 41, 12, 4, tier === 3 ? '#00f7ff' : '#ff9d2e'); // temp dial
      },
      vfx(ctx, x, y, t, tier) {
        // Bobbing dino egg inside glass chamber + warm aura
        const bob = Math.sin(t * 4.5) * 3;
        ctx.fillStyle = tier === 3 ? 'rgba(0,247,255,0.28)' : 'rgba(255,165,55,0.28)';
        ctx.beginPath(); ctx.arc(x, y - 44 + bob, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f5ebd6';
        ctx.beginPath(); ctx.ellipse(x, y - 44 + bob, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0c0e14'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#ff9436'; ctx.fillRect(Math.round(x + 2), Math.round(y - 46 + bob), 3, 3);
      }
    },

    // 6. LÒ ẤP SINH HỌC (bio_hatchery) — Lồng kính sinh học có bọt khí & trứng nổi
    bio_hatchery: {
      w: 64, h: 60, scale: 2, footY: 53, shadowRx: 48, shadowRy: 15,
      bake(ctx, tier, p) {
        // Bio-reactor base platform
        bevel(ctx, 8, 42, 48, 10, '#1f4239', '#4fd1a5', '#102620');
        // Twin flanking fluid pipes
        px(ctx, 10, 18, 5, 25, p.metal);
        px(ctx, 49, 18, 5, 25, p.metal);
        // Large cylindrical bio-glass dome
        bevel(ctx, 16, 13, 32, 30, '#123d35', '#7ef5cb', '#0a2621');
        px(ctx, 18, 15, 28, 26, '#1f7a65');
        vline(ctx, 20, 17, 20, '#9effde'); // glass specular highlight
        // Roof dome cap + bio-status LEDs
        bevel(ctx, 12, 7, 40, 7, tier === 3 ? '#244b73' : '#2d594e', tier === 3 ? '#00f7ff' : '#7ef5cb', '#142e27');
        px(ctx, 20, 45, 24, 4, '#0c2620');
        px(ctx, 22, 46, 8, 2, '#5eff9e');
        px(ctx, 32, 46, 10, 2, tier === 3 ? '#00f7ff' : '#ffe066');
      },
      vfx(ctx, x, y, t, tier) {
        // Floating egg inside bio-chamber + rising oxygen bubbles
        const bob = Math.sin(t * 3.8) * 4;
        ctx.fillStyle = 'rgba(125,255,190,0.26)';
        ctx.fillRect(Math.round(x - 26), Math.round(y - 74), 52, 48);
        ctx.fillStyle = '#fff3d6';
        ctx.beginPath(); ctx.ellipse(x, y - 50 + bob, 10, 13, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0c0e14'; ctx.lineWidth = 2; ctx.stroke();
        // Rising bubbles
        for (let i = 0; i < 4; i++) {
          const ph = (t * 1.1 + i * 0.25) % 1;
          ctx.fillStyle = tier === 3 ? '#a8f7ff' : '#b8ffe2';
          ctx.fillRect(Math.round(x - 18 + i * 12), Math.round(y - 30 - ph * 42), 3, 3);
        }
      }
    },

    // 7. KHO CHỨA / KÉT SẮT (vault)
    vault: {
      w: 56, h: 54, scale: 2, footY: 47, shadowRx: 42, shadowRy: 14,
      bake(ctx, tier, p) {
        bevel(ctx, 10, 12, 36, 35, p.wallM, p.wallL, p.wallD);
        // Heavy vaulted door frame
        bevel(ctx, 15, 17, 26, 26, p.roofD, p.metal, '#161b24');
        // Central circular combination wheel
        oval(ctx, 28, 30, 7, 7, p.trim);
        oval(ctx, 28, 30, 4, 4, p.roofD);
        hline(ctx, 22, 30, 12, p.trim);
        vline(ctx, 28, 24, 12, p.trim);
        // Corner rivets
        px(ctx, 12, 14, 2, 2, p.trim); px(ctx, 42, 14, 2, 2, p.trim);
        px(ctx, 12, 43, 2, 2, p.trim); px(ctx, 42, 43, 2, 2, p.trim);
        if (tier === 3) {
          oval(ctx, 28, 30, 2.5, 2.5, '#00f7ff');
          hline(ctx, 14, 13, 28, '#00f7ff');
        }
      },
      vfx(ctx, x, y, t, tier) {
        if (tier === 3) {
          const al = 0.4 + 0.35 * Math.sin(t * 5);
          ctx.fillStyle = `rgba(0,247,255,${al.toFixed(2)})`;
          ctx.fillRect(Math.round(x - 3), Math.round(y - 37), 6, 6);
        }
      }
    },

    // 8. KHO CRYO (cryo_depot) — Sương lạnh xanh băng & ngăn chứa Cryopod
    cryo_depot: {
      w: 64, h: 58, scale: 2, footY: 51, shadowRx: 46, shadowRy: 15,
      bake(ctx, tier, p) {
        // Frost-armored chiller casing
        bevel(ctx, 9, 14, 46, 36, '#1c4066', '#69b8e6', '#0e2238');
        bevel(ctx, 7, 9, 50, 7, '#7ec8f2', '#e0f8ff', '#2d6e99');
        // 3 illuminated Cryopod storage bays
        for (let i = 0; i < 3; i++) {
          const bx = 13 + i * 13;
          bevel(ctx, bx, 20, 10, 22, '#0c2740', '#5be8ff', '#071726');
          px(ctx, bx + 2, 23, 6, 16, '#26a8db');
          px(ctx, bx + 3, 25, 3, 12, '#aef5ff');
        }
        if (tier >= 2) {
          px(ctx, 14, 44, 36, 4, p.trim);
        }
        if (tier === 3) {
          px(ctx, 26, 4, 12, 5, '#00f7ff');
        }
      },
      vfx(ctx, x, y, t, tier) {
        // Drifting frosty cryo mist particles
        for (let i = 0; i < 5; i++) {
          const ph = (t * 0.9 + i * 0.2) % 1;
          const mx = x - 32 + i * 16 + Math.sin(t * 2 + i) * 4;
          const my = y - 16 + ph * 14;
          ctx.fillStyle = `rgba(175,245,255,${(0.55 * (1 - ph)).toFixed(2)})`;
          ctx.fillRect(Math.round(mx), Math.round(my), 5, 4);
        }
        if (tier === 3) {
          const a = 0.25 + 0.2 * Math.sin(t * 4);
          ctx.fillStyle = `rgba(0,247,255,${a.toFixed(2)})`;
          ctx.fillRect(Math.round(x - 36), Math.round(y - 62), 72, 42);
        }
      }
    },

    // 9. XƯỞNG CƠ KHÍ MECHA (mecha_foundry) — Cần cẩu lắp ráp & tia hàn điện
    mecha_foundry: {
      w: 68, h: 62, scale: 2, footY: 55, shadowRx: 50, shadowRy: 16,
      bake(ctx, tier, p) {
        // Heavy industrial gantry platform
        bevel(ctx, 8, 44, 52, 10, '#262e3d', '#5c6e8a', '#131821');
        // Hazard yellow-black warning stripes
        for (let sx = 10; sx < 56; sx += 8) px(ctx, sx, 49, 4, 3, '#f5b942');
        // Twin gantry crane towers + overhead girder
        bevel(ctx, 10, 14, 8, 32, p.wallM, p.wallL, p.wallD);
        bevel(ctx, 50, 14, 8, 32, p.wallM, p.wallL, p.wallD);
        bevel(ctx, 8, 9, 52, 7, '#b87a14', '#ffe066', '#664008');
        // Central Mecha chassis assembly silhouette on bay
        bevel(ctx, 25, 23, 18, 21, '#344763', '#7ea3cc', '#1b2636');
        px(ctx, 29, 27, 10, 6, tier === 3 ? '#00f7ff' : '#38c7db');
        px(ctx, 32, 29, 4, 2, '#ffffff');
        // Robotic welding arm descending from girder
        px(ctx, 33, 16, 3, 7, '#9cb0c9');
      },
      vfx(ctx, x, y, t, tier) {
        // Intermittent electric welding sparks & plasma arc
        const weldOn = Math.sin(t * 17) > 0.15;
        if (weldOn) {
          ctx.fillStyle = tier === 3 ? '#00f7ff' : '#ffe866';
          ctx.beginPath(); ctx.arc(x, y - 56, 6, 0, Math.PI * 2); ctx.fill();
          for (let i = 0; i < 4; i++) {
            const ph = (t * 4.5 + i * 0.25) % 1;
            ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#ffae2b';
            ctx.fillRect(Math.round(x + (i - 1.5) * 14 * ph), Math.round(y - 56 + ph * 22), 3, 3);
          }
        }
      }
    },

    // 10. ĐÀI DỊCH CHUYỂN 12 KHU (teleporter)
    teleporter: {
      w: 64, h: 60, scale: 2, footY: 48, shadowRx: 46, shadowRy: 18,
      bake(ctx, tier, p) {
        // Circular/octagonal teleporter pad
        oval(ctx, 32, 42, 24, 11, p.wallD);
        oval(ctx, 32, 40, 21, 9, p.wallM);
        oval(ctx, 32, 40, 15, 6.5, '#0e2c47');
        oval(ctx, 32, 40, 12, 5, '#00b8e6');
        oval(ctx, 32, 40, 7, 3, '#a8f8ff');
        // 4 Energy pylons around ring (grow taller with tier)
        const ph = tier === 1 ? 14 : tier === 2 ? 22 : 28;
        const pts = [[12, 38], [50, 38], [18, 32], [44, 32]];
        pts.forEach(([px0, py0]) => {
          bevel(ctx, px0 - 2, py0 - ph, 5, ph, p.roofM, p.metal, p.wallD);
          px(ctx, px0 - 1, py0 - ph - 2, 3, 3, tier === 3 ? '#00f7ff' : '#4ee6ff');
        });
      },
      vfx(ctx, x, y, t, tier) {
        // Rotating portal rings + rising teleportation light beam
        const rr = 18 + (t * 22) % 24;
        ctx.strokeStyle = `rgba(42,232,255,${Math.max(0.1, 0.85 - rr / 44).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(x, y - 14, rr, rr * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
        // Vertical Aether light column
        const beamH = tier === 3 ? 88 : tier === 2 ? 64 : 44;
        const g = ctx.createLinearGradient(x, y - 14 - beamH, x, y - 14);
        g.addColorStop(0, 'rgba(0,247,255,0)');
        g.addColorStop(1, tier === 3 ? 'rgba(0,247,255,0.42)' : 'rgba(69,184,255,0.28)');
        ctx.fillStyle = g;
        ctx.fillRect(Math.round(x - 18), Math.round(y - 14 - beamH), 36, beamH);
      }
    },

    // 11. THÁP TÍN HIỆU / RADAR (beacon_tower)
    beacon_tower: {
      w: 56, h: 68, scale: 2, footY: 61, shadowRx: 38, shadowRy: 13,
      bake(ctx, tier, p) {
        bevel(ctx, 12, 50, 32, 11, p.wallM, p.wallL, p.wallD);
        // Tapered tower spire
        bevel(ctx, 20, 18, 16, 33, p.roofM, p.metal, p.wallD);
        hline(ctx, 18, 32, 20, p.trim);
        // Top emitter dish / crystal crown
        bevel(ctx, 15, 13, 26, 6, p.trim, '#fff099', '#8c5a10');
        oval(ctx, 28, 9, 5, 5, '#00e5ff');
        oval(ctx, 28, 8, 2.5, 2.5, '#ffffff');
      },
      vfx(ctx, x, y, t) {
        const r = 10 + (t * 30) % 38;
        ctx.strokeStyle = `rgba(42,232,255,${Math.max(0.08, 0.9 - r / 48).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y - 104, r, 0, Math.PI * 2); ctx.stroke();
      }
    },

    // 12. ĐÀI ANH HÙNG (hero_pedestal)
    hero_pedestal: {
      w: 52, h: 52, scale: 2, footY: 44, shadowRx: 32, shadowRy: 12,
      bake(ctx, tier, p) {
        oval(ctx, 26, 40, 18, 8, p.wallD);
        oval(ctx, 26, 37, 16, 7, p.wallM);
        oval(ctx, 26, 35, 12, 5, p.wallL);
        hline(ctx, 16, 35, 20, p.trim);
      },
      vfx(ctx, x, y, t, tier) {
        const bob = Math.sin(t * 4) * 4;
        ctx.fillStyle = tier === 3 ? '#00f7ff' : '#ffd866';
        ctx.beginPath(); ctx.arc(x, y - 34 + bob, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(x - 3), Math.round(y - 38 + bob), 4, 4);
      }
    },

    // 13. CỔNG DOANH TRẠI (stone_gate)
    stone_gate: {
      w: 76, h: 64, scale: 2, footY: 56, shadowRx: 68, shadowRy: 18,
      bake(ctx, tier, p) {
        // Left & Right massive gate towers
        bevel(ctx, 6, 16, 18, 40, p.wallM, p.wallL, p.wallD);
        bevel(ctx, 52, 16, 18, 40, p.wallM, p.wallL, p.wallD);
        // Overhead lintel arch
        bevel(ctx, 4, 8, 68, 12, p.roofM, p.roofL, p.roofD);
        hline(ctx, 6, 18, 64, p.trim);
        // Battlement crenellations
        for (let bx = 6; bx <= 62; bx += 10) px(ctx, bx, 5, 6, 4, p.wallL);
        if (tier === 3) {
          px(ctx, 12, 24, 4, 24, '#00f7ff');
          px(ctx, 60, 24, 4, 24, '#00f7ff');
        }
      },
      vfx(ctx, x, y, t, tier) {
        if (tier === 3) {
          // Faint shimmering Aether security field across gateway
          const al = 0.14 + 0.08 * Math.sin(t * 5);
          ctx.fillStyle = `rgba(0,247,255,${al.toFixed(2)})`;
          ctx.fillRect(Math.round(x - 28), Math.round(y - 72), 56, 72);
        }
      }
    },

    // 14. LỬA TRẠI (campfire)
    campfire: {
      w: 40, h: 40, scale: 2, footY: 32, shadowRx: 24, shadowRy: 9,
      bake(ctx, tier) {
        // Ring of river stones
        oval(ctx, 20, 28, 13, 6, '#525b69');
        oval(ctx, 20, 27, 10, 4.5, '#2b2420');
        // Crossed firewood logs
        px(ctx, 11, 24, 18, 4, '#6e4523');
        px(ctx, 14, 22, 12, 4, '#8f5d32');
        if (tier >= 2) {
          // Iron cooking spit frame
          vline(ctx, 10, 14, 14, '#7d8a9e');
          vline(ctx, 30, 14, 14, '#7d8a9e');
          hline(ctx, 10, 14, 21, '#b8c7d9');
        }
      },
      vfx(ctx, x, y, t) {
        const flick = Math.sin(t * 13) * 4;
        ctx.fillStyle = 'rgba(255,110,20,0.85)';
        ctx.beginPath();
        ctx.moveTo(x - 11, y - 8); ctx.lineTo(x, y - 34 + flick); ctx.lineTo(x + 11, y - 8);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.moveTo(x - 6, y - 8); ctx.lineTo(x, y - 24 + flick * 0.6); ctx.lineTo(x + 6, y - 8);
        ctx.closePath(); ctx.fill();
      }
    }
  };

  // Alias main_house -> tent architecture
  BUILDINGS.main_house = BUILDINGS.tent;

  // ========= CACHE & PUBLIC API =========
  const spriteCache = Object.create(null);

  function getBakedSprite(type, tier) {
    const def = BUILDINGS[type];
    if (!def) return null;
    const key = type + '_t' + tier;
    if (spriteCache[key]) return spriteCache[key];

    const raw = document.createElement('canvas');
    raw.width = def.w;
    raw.height = def.h;
    const ctx = raw.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    def.bake(ctx, tier, TIER_PAL[tier] || TIER_PAL[1]);
    const outlined = applyOutline(raw);
    spriteCache[key] = outlined;
    return outlined;
  }

  const Engine = {
    BUILDINGS: BUILDINGS,
    getTier: getTier,

    has(type) {
      return !!BUILDINGS[type];
    },

    list() {
      return Object.keys(BUILDINGS);
    },

    drawBuilding(ctx, st, t, campLevels, state) {
      const def = BUILDINGS[st.type];
      if (!def) return false;
      const lv = (st.campId && campLevels && campLevels[st.campId]) || st.lv || 1;
      const tier = getTier(lv);
      const spr = getBakedSprite(st.type, tier);
      if (!spr) return false;

      const x = st.x, y = st.y;
      const sc = def.scale || 2;
      const dw = def.w * sc, dh = def.h * sc;
      const dx = Math.round(x - dw / 2);
      const dy = Math.round(y - def.footY * sc + 16);

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Ground contact shadow
      drawShadow(ctx, x, y + 14, def.shadowRx || dw * 0.42, def.shadowRy || 14, 0.30);

      // Subtle Tier 3 Aether ground glow
      const glow = TIER_PAL[tier] && TIER_PAL[tier].glow;
      if (glow && tier === 3) {
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.ellipse(x, y + 10, (def.shadowRx || 42) * 0.9, 14, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Crisp pre-baked 2.5D Pixel Art building
      ctx.drawImage(spr, dx, dy, dw, dh);

      // Live animated VFX overlay
      if (def.vfx) {
        def.vfx(ctx, x, y + 16, t || 0, tier, st, state);
      }

      // Label + Level badge (exact style matching js/render.js)
      if (st.label) {
        const lvTxt = st.campId && campLevels && campLevels[st.campId] ? ` [Lv.${campLevels[st.campId]}]` : '';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText(st.label + lvTxt, x + 1, y + 36);
        ctx.fillStyle = tier === 3 ? '#7ef2ff' : (st.interact ? '#ffe680' : '#f2f2f2');
        ctx.fillText(st.label + lvTxt, x, y + 35);
      }

      ctx.restore();
      return true;
    },

    clearCache() {
      Object.keys(spriteCache).forEach((k) => delete spriteCache[k]);
    }
  };

  window.KNG.CampBuildingModels = Engine;
  Object.keys(BUILDINGS).forEach((k) => {
    window.CUSTOM_BUILDING_MODELS[k] = BUILDINGS[k];
  });
})();