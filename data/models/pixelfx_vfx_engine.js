/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — ULTRA-HD PIXEL ART 2-BUFFER VFX ENGINE (v2.0.0)
 * Đường dẫn: data/models/pixelfx_vfx_engine.js
 * ============================================================================
 * Lấy cảm hứng từ kiến trúc 2-buffer (`color` + `light`) của patch-gg/pixelfx
 * (MIT License), đại tu chuyên biệt cho Kỷ Nguyên Hoang Dã:
 *  - 2-Buffer Software Pixel Rasterizer (`color` + `light` bloom pre-baked):
 *    tạo ánh sáng Hỏa/Băng/Lôi/Độc/Aether #00f7ff rực rỡ sắc nét với 0% ctx.shadowBlur!
 *  - Pre-baked Offscreen Sprite-Sheet Atlas (1 canvas ngang / hiệu ứng + bảng màu),
 *    LRU Cache (tối đa 160 atlas), 0 putImageData trong vòng lặp chơi.
 *  - Object Pooling cố định 160 slot (0 GC/frame), Viewport Culling & giới hạn số
 *    hiệu ứng trùng mục tiêu (Per-Target Deduplication) giữ vững 120–240FPS+.
 *  - Khớp 100% mọi điểm gọi trong js/game.js & js/render.js (Zero Double-VFX).
 * ============================================================================
 */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const VERSION = '2.0.0';
  const TAU = Math.PI * 2;

  // ========================================================================
  // 1. TOÁN HỌC, HÀM LÀM MƯỢT & NHIỄU XÁC ĐỊNH (DETERMINISTIC — 0 GC)
  // ========================================================================
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (t, t0, t1) => clamp((t - t0) / (t1 - t0), 0, 1);
  const smooth = (e0, e1, x) => {
    const t = seg(x, e0, e1);
    return t * t * (3 - 2 * t);
  };
  const bump = (t, t0, t1) => (t <= t0 || t >= t1 ? 0 : Math.sin(Math.PI * seg(t, t0, t1)));
  const easeOut = (t) => 1 - (1 - t) * (1 - t);
  const easeIn = (t) => t * t;

  function hash1(n) {
    let x = (n | 0) ^ 0x9e3779b9;
    x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  // ========================================================================
  // 2. BẢNG MÀU NGUYÊN TỐ & VẬT LIỆU (4 SẮC ĐỘ: CORE -> HI -> MID -> LO)
  // ========================================================================
  function hexToRgb(hex) {
    const h = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function makeRamp(c0, c1, c2, c3, glowHex) {
    return {
      c0: hexToRgb(c0), // Lõi trắng / sáng nhất
      c1: hexToRgb(c1), // Highlight chính
      c2: hexToRgb(c2), // Thân màu chủ đạo
      c3: hexToRgb(c3), // Viền tối / bóng sâu
      glow: hexToRgb(glowHex || c1)
    };
  }

  const ELEMENT_PALETTES = {
    default:   makeRamp('#ffffff', '#fef08a', '#f97316', '#7c2d12', '#fbbf24'),
    fire:      makeRamp('#ffffff', '#fde047', '#f97316', '#991b1b', '#ff6a1a'),
    ice:       makeRamp('#ffffff', '#e0f7ff', '#38bdf8', '#0c4a6e', '#38bdf8'),
    lightning: makeRamp('#ffffff', '#fef9c3', '#38f9ff', '#1d4ed8', '#00f7ff'),
    poison:    makeRamp('#ecfccb', '#a3e635', '#22c55e', '#14532d', '#4ade80'),
    acid:      makeRamp('#f7fee7', '#bef264', '#65a30d', '#1a2e05', '#84cc16'),
    aether:    makeRamp('#ffffff', '#b8ffff', '#00f7ff', '#3730a3', '#00f7ff'),
    shadow:    makeRamp('#f5d0fe', '#c084fc', '#7e22ce', '#1e1b4b', '#a855f7'),
    earth:     makeRamp('#fef3c7', '#d6b485', '#926239', '#3e2723', '#d97706'),
    nature:    makeRamp('#ecfdf5', '#86efac', '#16a34a', '#14532d', '#4ade80'),
    gold:      makeRamp('#ffffff', '#fef08a', '#eab308', '#854d0e', '#facc15'),
    heal:      makeRamp('#ffffff', '#bbf7d0', '#34d399', '#065f46', '#4ade80'),
    blood:     makeRamp('#fecaca', '#f87171', '#dc2626', '#450a0a', '#ef4444'),
    wood:      makeRamp('#fef3c7', '#d9a45c', '#8c5a34', '#3b2313', '#c48a1e'),
    metal:     makeRamp('#ffffff', '#e2e8f0', '#94a3b8', '#1e293b', '#bae6fd')
  };

  const PAL = ELEMENT_PALETTES;

  // ========================================================================
  // 3. LÕI RASTER 2-BUFFER (`color` + `light` PRE-BAKED GLOW, 0% shadowBlur)
  // ========================================================================
  function createFrame(w, h) {
    const size = w * h * 4;
    return {
      w: w,
      h: h,
      color: new Uint8ClampedArray(size),
      light: new Uint8ClampedArray(size)
    };
  }

  function clearFrame(f) {
    f.color.fill(0);
    f.light.fill(0);
  }

  function createFx(f) {
    const w = f.w, h = f.h, col = f.color, lgt = f.light;

    function putPx(x, y, rgb, a) {
      const ix = x | 0, iy = y | 0;
      if (ix < 0 || iy < 0 || ix >= w || iy >= h) return;
      const al = clamp(a === undefined ? 1 : a, 0, 1);
      if (al <= 0.01) return;
      const idx = (iy * w + ix) << 2;
      const dstA = col[idx + 3] / 255;
      const outA = al + dstA * (1 - al);
      if (outA <= 0) return;
      col[idx]     = (rgb[0] * al + col[idx] * dstA * (1 - al)) / outA;
      col[idx + 1] = (rgb[1] * al + col[idx + 1] * dstA * (1 - al)) / outA;
      col[idx + 2] = (rgb[2] * al + col[idx + 2] * dstA * (1 - al)) / outA;
      col[idx + 3] = outA * 255;
    }

    function addLight(x, y, rgb, a) {
      const ix = x | 0, iy = y | 0;
      if (ix < 0 || iy < 0 || ix >= w || iy >= h) return;
      const al = clamp(a === undefined ? 0.6 : a, 0, 1);
      if (al <= 0.01) return;
      const idx = (iy * w + ix) << 2;
      lgt[idx]     = Math.min(255, lgt[idx] + rgb[0] * al);
      lgt[idx + 1] = Math.min(255, lgt[idx + 1] + rgb[1] * al);
      lgt[idx + 2] = Math.min(255, lgt[idx + 2] + rgb[2] * al);
      lgt[idx + 3] = Math.min(255, lgt[idx + 3] + 255 * al);
    }

    function disc(cx, cy, r, rgb, a, glowRgb, glowA) {
      const x0 = Math.max(0, Math.floor(cx - r));
      const x1 = Math.min(w - 1, Math.ceil(cx + r));
      const y0 = Math.max(0, Math.floor(cy - r));
      const y1 = Math.min(h - 1, Math.ceil(cy + r));
      const rSq = r * r;
      for (let py = y0; py <= y1; py++) {
        const dy = py - cy;
        for (let px = x0; px <= x1; px++) {
          const dx = px - cx;
          if (dx * dx + dy * dy <= rSq) {
            putPx(px, py, rgb, a);
            if (glowRgb) addLight(px, py, glowRgb, glowA || 0.45);
          }
        }
      }
    }

    function ring(cx, cy, rOuter, rInner, rgb, a, yScale, glowRgb) {
      const ys = yScale || 1;
      const x0 = Math.max(0, Math.floor(cx - rOuter - 1));
      const x1 = Math.min(w - 1, Math.ceil(cx + rOuter + 1));
      const y0 = Math.max(0, Math.floor(cy - rOuter * ys - 1));
      const y1 = Math.min(h - 1, Math.ceil(cy + rOuter * ys + 1));
      const roSq = rOuter * rOuter, riSq = Math.max(0, rInner) * Math.max(0, rInner);
      for (let py = y0; py <= y1; py++) {
        const dy = (py - cy) / ys;
        for (let px = x0; px <= x1; px++) {
          const dx = px - cx;
          const dSq = dx * dx + dy * dy;
          if (dSq <= roSq && dSq >= riSq) {
            putPx(px, py, rgb, a);
            if (glowRgb) addLight(px, py, glowRgb, a * 0.55);
          }
        }
      }
    }

    function line(x0, y0, x1, y1, thick, rgb, a, glowRgb) {
      const dx = x1 - x0, dy = y1 - y0;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.4));
      const rad = Math.max(0.5, (thick || 1) * 0.5);
      for (let i = 0; i <= steps; i++) {
        const k = i / steps;
        const px = x0 + dx * k, py = y0 + dy * k;
        if (rad <= 0.7) {
          putPx(px, py, rgb, a);
          if (glowRgb) addLight(px, py, glowRgb, a * 0.55);
        } else {
          disc(px, py, rad, rgb, a, glowRgb, a * 0.45);
        }
      }
    }

    function arcFan(cx, cy, rOuter, rInner, aStart, aEnd, rgb, a, glowRgb) {
      const steps = Math.max(14, Math.ceil(Math.abs(aEnd - aStart) * rOuter * 1.3));
      const radSteps = Math.max(2, Math.ceil(rOuter - rInner));
      for (let i = 0; i <= steps; i++) {
        const k = i / steps;
        const ang = lerp(aStart, aEnd, k);
        const taper = Math.sin(k * Math.PI);
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const rInNow = lerp(rOuter, rInner, Math.max(0.15, taper));
        for (let r = 0; r <= radSteps; r++) {
          const rr = lerp(rInNow, rOuter, r / radSteps);
          const px = cx + ca * rr, py = cy + sa * rr;
          putPx(px, py, rgb, a * (0.45 + 0.55 * taper));
          if (glowRgb && r >= radSteps - 2) addLight(px, py, glowRgb, a * 0.55 * taper);
        }
      }
    }

    function spark(cx, cy, len, ang, rgb, a, glowRgb) {
      line(cx, cy, cx + Math.cos(ang) * len, cy + Math.sin(ang) * len, 1, rgb, a, glowRgb);
    }

    function bolt(x0, y0, x1, y1, segs, jitter, seed, rgb, coreRgb, a) {
      let px = x0, py = y0;
      const dx = x1 - x0, dy = y1 - y0;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len, ny = dx / len;
      for (let i = 1; i <= segs; i++) {
        const k = i / segs;
        const j = i === segs ? 0 : (hash1(seed + i * 31) - 0.5) * 2 * jitter;
        const tx = x0 + dx * k + nx * j;
        const ty = y0 + dy * k + ny * j;
        line(px, py, tx, ty, 2.2, rgb, a * 0.85, rgb);
        line(px, py, tx, ty, 1, coreRgb, a, coreRgb);
        px = tx;
        py = ty;
      }
    }

    return { w, h, putPx, addLight, disc, ring, line, arcFan, spark, bolt };
  }

  // Hợp nhất 2-buffer (`color` + `light` blur 3x3 cộng sáng) -> ImageData sắc nét
  function composite(f, outRGBA) {
    const w = f.w, h = f.h, col = f.color, lgt = f.light;
    const dst = outRGBA || new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) << 2;
        // Box-blur 3x3 siêu nhẹ trên buffer `light` tạo hào quang pixel (0% shadowBlur)
        let lr = 0, lg = 0, lb = 0, la = 0, cnt = 0;
        for (let oy = -1; oy <= 1; oy++) {
          const ny = y + oy;
          if (ny < 0 || ny >= h) continue;
          const rowOff = ny * w;
          for (let ox = -1; ox <= 1; ox++) {
            const nx = x + ox;
            if (nx < 0 || nx >= w) continue;
            const li = (rowOff + nx) << 2;
            const wt = (ox === 0 && oy === 0) ? 2 : 1;
            lr += lgt[li] * wt;
            lg += lgt[li + 1] * wt;
            lb += lgt[li + 2] * wt;
            la += lgt[li + 3] * wt;
            cnt += wt;
          }
        }
        const inv = 1 / (cnt || 1);
        const gr = lr * inv * 0.72;
        const gg = lg * inv * 0.72;
        const gb = lb * inv * 0.72;
        const ga = la * inv * 0.52;

        const ca = col[idx + 3];
        if (ca > 10) {
          dst[idx]     = Math.min(255, col[idx] + gr * 0.55);
          dst[idx + 1] = Math.min(255, col[idx + 1] + gg * 0.55);
          dst[idx + 2] = Math.min(255, col[idx + 2] + gb * 0.55);
          dst[idx + 3] = Math.min(255, ca + ga * 0.45);
        } else if (ga > 14) {
          dst[idx]     = Math.min(255, gr * 1.15);
          dst[idx + 1] = Math.min(255, gg * 1.15);
          dst[idx + 2] = Math.min(255, gb * 1.15);
          dst[idx + 3] = Math.min(220, ga);
        } else {
          dst[idx] = dst[idx + 1] = dst[idx + 2] = dst[idx + 3] = 0;
        }
      }
    }
    return dst;
  }

  // ========================================================================
  // 4. DANH MỤC 30 HIỆU ỨNG HD PIXEL ART 2-BUFFER (ĐỦ MỌI CHIÊU & KỸ NĂNG)
  // ========================================================================
  const EFFECTS = {
    // --- A. VŨ KHÍ CẬN CHIẾN & VUỐT THÚ (SẮC LẸM ĐÚNG GÓC QUẠT) ---
    'claw-swipe': {
      w: 64, h: 64, frames: 8, duration: 0.28, ox: -24, oy: -32,
      draw(fx, t, p) {
        const cx = 24, cy = 32;
        const a0 = lerp(-1.35, 0.35, easeOut(t));
        const a1 = lerp(-0.35, 1.35, easeOut(t));
        const fade = bump(t, 0, 1);
        for (let k = -1; k <= 1; k++) {
          const r = 21 + k * 4.5;
          fx.arcFan(cx, cy, r, r - 3.5, a0 - k * 0.08, a1 - k * 0.08, p.c2, fade * 0.9, p.glow);
          fx.arcFan(cx, cy, r, r - 1.8, a0 + 0.15, a1, p.c0, fade, p.glow);
        }
      }
    },
    'double-slash': {
      w: 76, h: 76, frames: 9, duration: 0.32, ox: -28, oy: -38,
      draw(fx, t, p) {
        const cx = 28, cy = 38;
        const t1 = seg(t, 0, 0.62), t2 = seg(t, 0.32, 1);
        if (t1 > 0 && t1 < 1) {
          const f1 = bump(t1, 0, 1);
          fx.arcFan(cx, cy, 31, 22, lerp(-1.45, 0.55, easeOut(t1)), lerp(-0.2, 1.45, easeOut(t1)), p.c2, f1, p.glow);
          fx.arcFan(cx, cy, 31, 27, lerp(-1.1, 0.8, easeOut(t1)), lerp(0.1, 1.45, easeOut(t1)), p.c0, f1, p.glow);
        }
        if (t2 > 0 && t2 < 1) {
          const f2 = bump(t2, 0, 1);
          fx.arcFan(cx, cy, 29, 20, lerp(1.4, -0.5, easeOut(t2)), lerp(0.2, -1.45, easeOut(t2)), p.c1, f2, p.glow);
          fx.arcFan(cx, cy, 29, 26, lerp(1.1, -0.7, easeOut(t2)), lerp(-0.1, -1.45, easeOut(t2)), p.c0, f2, p.glow);
        }
      }
    },
    'heavy-cleave': {
      w: 92, h: 92, frames: 10, duration: 0.42, ox: -34, oy: -46,
      draw(fx, t, p) {
        const cx = 34, cy = 46;
        const prog = easeOut(t);
        const fade = bump(t, 0, 1);
        const aStart = lerp(-1.75, 0.55, prog);
        const aEnd = lerp(-0.3, 1.75, prog);
        fx.arcFan(cx, cy, 41, 24, aStart, aEnd, p.c3, fade * 0.75);
        fx.arcFan(cx, cy, 40, 29, aStart + 0.12, aEnd, p.c2, fade * 0.95, p.glow);
        fx.arcFan(cx, cy, 41, 36, aStart + 0.35, aEnd, p.c0, fade, p.glow);
        // Tia sáng cắt không khí văng ở đầu nhát chém
        for (let i = 0; i < 6; i++) {
          const ang = aEnd - i * 0.14;
          const rr = 34 + (i % 3) * 4;
          fx.spark(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, 6, ang + 0.4, p.c0, fade * 0.9, p.glow);
        }
      }
    },
    'scythe-reap': {
      w: 96, h: 96, frames: 10, duration: 0.40, ox: -36, oy: -48,
      draw(fx, t, p) {
        const cx = 36, cy = 48;
        const prog = easeOut(t), fade = bump(t, 0, 1);
        const a0 = lerp(-2.0, 0.6, prog), a1 = lerp(-0.1, 2.1, prog);
        fx.arcFan(cx, cy, 44, 28, a0, a1, p.c2, fade * 0.9, p.glow);
        fx.arcFan(cx, cy, 44, 38, a0 + 0.25, a1, p.c0, fade, p.glow);
        // Mảnh tinh thể băng / năng lượng rụng theo lưỡi hái
        for (let i = 0; i < 8; i++) {
          const ang = lerp(a0, a1, i / 7);
          const dist = 36 + Math.sin(i * 3) * 5;
          fx.disc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 1.6, p.c1, fade, p.glow, 0.7);
        }
      }
    },
    'hammer-smash': {
      w: 84, h: 84, frames: 9, duration: 0.38, ox: -42, oy: -42,
      draw(fx, t, p) {
        const cx = 42, cy = 42;
        const r = lerp(6, 36, easeOut(t));
        const fade = 1 - easeIn(t);
        fx.ring(cx, cy, r, Math.max(1, r - 6), p.c2, fade * 0.9, 0.58, p.glow);
        fx.ring(cx, cy, r * 0.7, Math.max(0, r * 0.7 - 3), p.c0, fade, 0.58, p.glow);
        for (let i = 0; i < 8; i++) {
          const a = i * (TAU / 8) + 0.3;
          const d = lerp(4, 32, easeOut(t));
          fx.disc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.58 - bump(t, 0, 1) * 14, 2.2, p.c1, fade);
        }
      }
    },
    'dagger-flurry': {
      w: 74, h: 52, frames: 8, duration: 0.26, ox: -16, oy: -26,
      draw(fx, t, p) {
        const fade = bump(t, 0, 1);
        for (let i = 0; i < 4; i++) {
          const lt = seg(t, i * 0.12, 0.58 + i * 0.12);
          if (lt <= 0 || lt >= 1) continue;
          const yOff = (i - 1.5) * 7;
          const x0 = 12 + lt * 18;
          const x1 = x0 + 28 * bump(lt, 0, 1);
          fx.line(x0, 26 + yOff, x1, 26 + yOff, 3, p.c2, fade, p.glow);
          fx.line(x0 + 4, 26 + yOff, x1, 26 + yOff, 1.2, p.c0, fade, p.glow);
        }
      }
    },

    // --- B. ĐÒN DẬM CHÂN AoE (STOMP) & CHẤN ĐỘNG ĐẤT 2.5D ---
    'ground-slam': {
      w: 108, h: 74, frames: 10, duration: 0.48, ox: -54, oy: -42,
      draw(fx, t, p) {
        const cx = 54, cy = 42;
        const p1 = easeOut(t);
        const fade = 1 - easeIn(t);
        const r = lerp(8, 48, p1);
        // Sóng chấn động mặt đất 2.5D (ellipse)
        fx.ring(cx, cy, r, Math.max(1, r - 7), p.c3, fade * 0.85, 0.52);
        fx.ring(cx, cy, r - 1, Math.max(1, r - 4), p.c1, fade * 0.95, 0.52, p.glow);
        // Vết nứt xuyên tâm & mảnh đá văng lên theo parabol
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * TAU + hash1(i * 19) * 0.25;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          fx.line(cx + ca * 6, cy + sa * 3, cx + ca * (r * 0.88), cy + sa * (r * 0.45), 1.4, p.c3, fade * 0.8);
          const jump = bump(t, 0, 0.95) * (14 + (i % 3) * 6);
          const dist = lerp(8, 42, p1);
          fx.disc(cx + ca * dist, cy + sa * dist * 0.5 - jump, 2.3, i % 2 ? p.c2 : p.c1, fade, p.glow, 0.35);
        }
      }
    },
    'earth-spike': {
      w: 84, h: 72, frames: 10, duration: 0.52, ox: -42, oy: -52,
      draw(fx, t, p) {
        const fade = t < 0.75 ? 1 : (1 - seg(t, 0.75, 1));
        const rise = easeOut(seg(t, 0, 0.38));
        const spikes = [[-22, 16, 18], [-8, 22, 28], [8, 20, 26], [22, 16, 17]];
        for (let i = 0; i < spikes.length; i++) {
          const sx = 42 + spikes[i][0], baseY = 52;
          const hNow = spikes[i][2] * rise;
          const wNow = 5;
          for (let py = 0; py < hNow; py++) {
            const frac = 1 - py / Math.max(1, hNow);
            const hw = Math.max(1, Math.round(wNow * frac));
            for (let px = -hw; px <= hw; px++) {
              const col = px < 0 ? p.c1 : (px === 0 ? p.c2 : p.c3);
              fx.putPx(sx + px, baseY - py, col, fade);
            }
          }
          fx.putPx(sx, baseY - hNow, p.c0, fade);
        }
        fx.ring(42, 53, 30 * rise, 24 * rise, p.c2, fade * 0.7, 0.42);
      }
    },

    // --- C. TIA LỬA KIM LOẠI, DĂM GỖ & HIT-FLASH ---
    'hit-flash': {
      w: 44, h: 44, frames: 6, duration: 0.18, ox: -22, oy: -22,
      draw(fx, t, p) {
        const cx = 22, cy = 22;
        const fade = 1 - t;
        const r = lerp(4, 14, easeOut(t));
        fx.disc(cx, cy, Math.max(1, 6 * (1 - t)), p.c0, fade, p.glow, 0.9);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + 0.4;
          fx.line(cx + Math.cos(a) * 3, cy + Math.sin(a) * 3, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.6, i % 2 ? p.c0 : p.c1, fade, p.glow);
        }
      }
    },
    'crit-hit': {
      w: 64, h: 64, frames: 8, duration: 0.26, ox: -32, oy: -32,
      draw(fx, t, p) {
        const cx = 32, cy = 32, fade = 1 - easeIn(t);
        const r = lerp(6, 26, easeOut(t));
        fx.line(cx - r, cy, cx + r, cy, 2.2, p.c0, fade, p.glow);
        fx.line(cx, cy - r, cx, cy + r, 2.2, p.c0, fade, p.glow);
        fx.ring(cx, cy, r * 0.85, Math.max(0, r * 0.85 - 3), p.c1, fade, 1, p.glow);
        for (let i = 0; i < 8; i++) {
          const a = i * (TAU / 8) + 0.39;
          fx.spark(cx + Math.cos(a) * (r * 0.4), cy + Math.sin(a) * (r * 0.4), r * 0.55, a, p.c1, fade, p.glow);
        }
      }
    },
    'metal-sparks': {
      w: 56, h: 56, frames: 8, duration: 0.30, ox: -28, oy: -28,
      draw(fx, t, p) {
        const cx = 28, cy = 28, fade = 1 - easeIn(t);
        for (let i = 0; i < 10; i++) {
          const a = hash1(i * 13) * TAU;
          const spd = 12 + hash1(i * 29) * 16;
          const x = cx + Math.cos(a) * spd * t;
          const y = cy + Math.sin(a) * spd * t + 14 * t * t;
          fx.spark(x, y, 5 * (1 - t * 0.5), a, i % 2 ? p.c0 : p.c1, fade, p.glow);
        }
      }
    },
    'wood-chips': {
      w: 56, h: 56, frames: 8, duration: 0.34, ox: -28, oy: -28,
      draw(fx, t, p) {
        const cx = 28, cy = 28, fade = 1 - easeIn(t);
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI + hash1(i * 17) * Math.PI;
          const spd = 10 + hash1(i * 37) * 16;
          const x = cx + Math.cos(a) * spd * t;
          const y = cy + Math.sin(a) * spd * t + 22 * t * t;
          fx.disc(x, y, i % 3 === 0 ? 2.2 : 1.5, i % 2 ? p.c1 : p.c2, fade);
        }
      }
    },

    // --- D. NGUYÊN TỐ & 5 SIÊU BOSS (HỎA / BĂNG / LÔI / ĐỘC / AETHER) ---
    'fire-ring': {
      w: 112, h: 78, frames: 10, duration: 0.52, ox: -56, oy: -42,
      draw(fx, t, p) {
        const cx = 56, cy = 42, fade = 1 - easeIn(t);
        const r = lerp(10, 49, easeOut(t));
        fx.ring(cx, cy, r, Math.max(1, r - 9), p.c3, fade * 0.85, 0.56);
        fx.ring(cx, cy, r - 1, Math.max(1, r - 6), p.c2, fade, 0.56, p.glow);
        fx.ring(cx, cy, r - 3, Math.max(1, r - 5), p.c0, fade * 0.9, 0.56, p.glow);
        // Lưỡi lửa cuộn nhiều tầng nhiệt quanh vành
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + t * 1.4;
          const lx = cx + Math.cos(a) * (r - 3);
          const ly = cy + Math.sin(a) * (r - 3) * 0.56;
          const fh = 8 + Math.sin(i * 2.3 + t * 8) * 4;
          fx.line(lx, ly, lx, ly - fh, 3, p.c2, fade, p.glow);
          fx.line(lx, ly, lx, ly - fh * 0.55, 1.5, p.c0, fade, p.glow);
        }
      }
    },
    'fire-breath': {
      w: 104, h: 64, frames: 10, duration: 0.48, ox: -14, oy: -32,
      draw(fx, t, p) {
        const fade = bump(t, 0, 1);
        for (let i = 0; i < 16; i++) {
          const k = (i / 16 + t * 1.3) % 1;
          const x = 14 + k * 78;
          const spread = (hash1(i * 41) - 0.5) * 2 * (4 + k * 22);
          const rad = 4 + k * 8;
          fx.disc(x, 32 + spread, rad, k < 0.35 ? p.c0 : k < 0.7 ? p.c1 : p.c2, fade * (1 - k * 0.45), p.glow, 0.55);
        }
      }
    },
    'frost-nova': {
      w: 112, h: 82, frames: 10, duration: 0.54, ox: -56, oy: -44,
      draw(fx, t, p) {
        const cx = 56, cy = 44, p1 = easeOut(t), fade = 1 - easeIn(t);
        const r = lerp(8, 48, p1);
        fx.ring(cx, cy, r, Math.max(1, r - 6), p.c2, fade * 0.9, 0.56, p.glow);
        fx.ring(cx, cy, r, Math.max(1, r - 2), p.c0, fade, 0.56, p.glow);
        // 8 gai băng kết tinh phản quang chéo
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          const x1 = cx + Math.cos(a) * r;
          const y1 = cy + Math.sin(a) * r * 0.56;
          fx.line(cx + Math.cos(a) * 8, cy + Math.sin(a) * 4.5, x1, y1, 3.2, p.c2, fade * 0.9, p.glow);
          fx.line(cx + Math.cos(a) * 10, cy + Math.sin(a) * 5.5, x1, y1, 1.3, p.c0, fade, p.glow);
          fx.disc(x1, y1 - 4 * bump(t, 0, 1), 2.5, p.c0, fade, p.glow, 0.8);
        }
      }
    },
    'frost-breath': {
      w: 104, h: 64, frames: 10, duration: 0.48, ox: -14, oy: -32,
      draw(fx, t, p) {
        const fade = bump(t, 0, 1);
        for (let i = 0; i < 16; i++) {
          const k = (i / 16 + t * 1.2) % 1;
          const x = 14 + k * 78;
          const y = 32 + (hash1(i * 53) - 0.5) * 2 * (4 + k * 21);
          fx.disc(x, y, 3 + k * 6, k < 0.4 ? p.c0 : p.c1, fade * (1 - k * 0.35), p.glow, 0.6);
          if (i % 3 === 0) fx.spark(x, y, 6, hash1(i * 19) * TAU, p.c0, fade, p.glow);
        }
      }
    },
    'emp-blast': {
      w: 108, h: 78, frames: 10, duration: 0.46, ox: -54, oy: -40,
      draw(fx, t, p) {
        const cx = 54, cy = 40, p1 = easeOut(t), fade = 1 - easeIn(t);
        const r = lerp(8, 48, p1);
        fx.ring(cx, cy, r, Math.max(1, r - 5), p.c2, fade, 0.58, p.glow);
        fx.ring(cx, cy, r * 0.62, Math.max(0, r * 0.62 - 2.5), p.c0, fade, 0.58, p.glow);
        // 6 tia sét phân nhánh sắc nét từ tâm xung EMP/Aether
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + t * 2.2;
          fx.bolt(cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.58, 5, 4.5, i * 47 + Math.floor(t * 10), p.c2, p.c0, fade);
        }
      }
    },
    'lightning-strike': {
      w: 64, h: 112, frames: 8, duration: 0.34, ox: -32, oy: -98,
      draw(fx, t, p) {
        const fade = 1 - easeIn(t);
        const seed = Math.floor(t * 12) * 19;
        fx.bolt(32, 4, 32, 98, 9, 8, seed, p.c2, p.c0, fade);
        fx.bolt(32, 34, 48, 66, 4, 5, seed + 101, p.c1, p.c0, fade * 0.75);
        fx.ring(32, 98, lerp(6, 26, easeOut(t)), lerp(2, 20, easeOut(t)), p.c1, fade, 0.48, p.glow);
      }
    },
    'chain-lightning': {
      w: 116, h: 42, frames: 7, duration: 0.24, ox: -4, oy: -21,
      draw(fx, t, p) {
        const fade = 1 - easeIn(t);
        const s = Math.floor(t * 10) * 23;
        fx.bolt(4, 21, 112, 21, 9, 7, s, p.c2, p.c0, fade);
        fx.bolt(4, 21, 112, 21, 7, 11, s + 77, p.c1, p.c0, fade * 0.55);
      }
    },
    'arcane-beam': {
      w: 120, h: 40, frames: 8, duration: 0.30, ox: -4, oy: -20,
      draw(fx, t, p) {
        const fade = bump(t, 0, 1);
        const th = 4 + 8 * fade;
        fx.line(4, 20, 116, 20, th, p.c2, fade * 0.85, p.glow);
        fx.line(4, 20, 116, 20, th * 0.48, p.c0, fade, p.glow);
        // Xung năng lượng chạy dọc tia
        const pulseX = 8 + t * 104;
        fx.disc(pulseX, 20, 6 * fade, p.c0, fade, p.glow, 0.9);
      }
    },
    'poison-cloud': {
      w: 88, h: 72, frames: 10, duration: 0.78, ox: -44, oy: -40,
      draw(fx, t, p) {
        const fade = bump(t, 0, 1);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU + t * 1.1;
          const dist = 10 + (i % 3) * 10;
          const x = 44 + Math.cos(a) * dist;
          const y = 40 + Math.sin(a) * dist * 0.65 - t * 8;
          fx.disc(x, y, 7 + (i % 3) * 3, i % 2 ? p.c2 : p.c3, fade * 0.65, p.glow, 0.35);
          if (i % 2 === 0) fx.disc(x - 1, y - 2, 2, p.c0, fade * 0.85, p.glow, 0.6);
        }
      }
    },
    'acid-splash': {
      w: 72, h: 64, frames: 8, duration: 0.36, ox: -36, oy: -36,
      draw(fx, t, p) {
        const cx = 36, cy = 36, fade = 1 - easeIn(t);
        fx.ring(cx, cy, lerp(6, 28, easeOut(t)), lerp(2, 22, easeOut(t)), p.c2, fade * 0.85, 0.55, p.glow);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU;
          const d = lerp(4, 26, easeOut(t));
          const jump = bump(t, 0, 1) * (10 + (i % 3) * 4);
          fx.disc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.55 - jump, 2.4, i % 2 ? p.c0 : p.c1, fade, p.glow, 0.55);
        }
      }
    },
    'big-explosion': {
      w: 112, h: 112, frames: 12, duration: 0.56, ox: -56, oy: -56,
      draw(fx, t, p) {
        const cx = 56, cy = 56, p1 = easeOut(t), fade = 1 - easeIn(t);
        const r = lerp(10, 48, p1);
        fx.disc(cx, cy, r * 0.72, t < 0.25 ? p.c0 : t < 0.55 ? p.c1 : p.c2, fade * 0.9, p.glow, 0.75);
        fx.ring(cx, cy, r, Math.max(1, r - 7), p.c2, fade, 1, p.glow);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + hash1(i * 11) * 0.3;
          const d = lerp(6, 46, p1);
          fx.disc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 4 + (1 - t) * 4, i % 2 ? p.c1 : p.c3, fade, p.glow, 0.5);
        }
      }
    },
    'dark-explosion': {
      w: 116, h: 116, frames: 12, duration: 0.62, ox: -58, oy: -58,
      draw(fx, t, p) {
        const cx = 58, cy = 58, p1 = easeOut(t), fade = 1 - easeIn(t);
        const r = lerp(8, 52, p1);
        fx.disc(cx, cy, Math.max(2, 22 * (1 - t)), p.c3, fade);
        fx.ring(cx, cy, r, Math.max(1, r - 9), p.c2, fade * 0.95, 1, p.glow);
        fx.ring(cx, cy, r * 0.68, Math.max(1, r * 0.68 - 3), p.c0, fade, 1, p.glow);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + t * 1.8;
          fx.bolt(cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5, 5, i * 29 + Math.floor(t * 10), p.c1, p.c0, fade * 0.85);
        }
      }
    },

    // --- E. ĐẠN DƯỢC & VẬT THỂ BAY (PROJECTILE SPRITES) ---
    'bullet-tracer': {
      w: 40, h: 16, frames: 4, duration: 0.16, ox: -28, oy: -8,
      draw(fx, t, p) {
        fx.line(4, 8, 34, 8, 3.2, p.c2, 0.85, p.glow);
        fx.line(14, 8, 36, 8, 1.8, p.c0, 1, p.glow);
        fx.disc(35, 8, 2.4, p.c0, 1, p.glow, 0.9);
      }
    },
    'arrow': {
      w: 42, h: 16, frames: 4, duration: 0.20, ox: -28, oy: -8,
      draw(fx, t, p) {
        fx.line(6, 8, 34, 8, 1.6, p.c2, 1);
        fx.line(30, 5, 37, 8, 1.4, p.c0, 1, p.glow);
        fx.line(30, 11, 37, 8, 1.4, p.c0, 1, p.glow);
        fx.line(6, 8, 12, 4, 1.2, p.c1, 0.9);
        fx.line(6, 8, 12, 12, 1.2, p.c1, 0.9);
      }
    },
    'ice-lance': {
      w: 48, h: 20, frames: 6, duration: 0.24, ox: -32, oy: -10,
      draw(fx, t, p) {
        fx.line(6, 10, 42, 10, 4, p.c2, 0.9, p.glow);
        fx.line(12, 10, 44, 10, 2, p.c0, 1, p.glow);
        fx.line(28, 6, 44, 10, 1.5, p.c1, 0.95, p.glow);
        fx.line(28, 14, 44, 10, 1.5, p.c1, 0.95, p.glow);
      }
    },
    'cannonball': {
      w: 36, h: 36, frames: 6, duration: 0.24, ox: -18, oy: -18,
      draw(fx, t, p) {
        fx.disc(18, 18, 8, p.c3, 1);
        fx.disc(16, 16, 6, p.c2, 1, p.glow, 0.65);
        fx.disc(14, 14, 3, p.c0, 1, p.glow, 0.9);
        fx.spark(8, 18 + Math.sin(t * TAU) * 3, 6, Math.PI, p.c1, 0.85, p.glow);
      }
    },
    'plasma-ball': {
      w: 38, h: 38, frames: 6, duration: 0.24, ox: -19, oy: -19,
      draw(fx, t, p) {
        const pulse = 1 + Math.sin(t * TAU) * 0.14;
        fx.disc(19, 19, 9 * pulse, p.c2, 0.9, p.glow, 0.8);
        fx.disc(19, 19, 5 * pulse, p.c0, 1, p.glow, 1);
        fx.ring(19, 19, 12 * pulse, 10 * pulse, p.c1, 0.8, 1, p.glow);
      }
    },
    'energy-disc': {
      w: 40, h: 40, frames: 6, duration: 0.22, ox: -20, oy: -20,
      draw(fx, t, p) {
        fx.ring(20, 20, 13, 8, p.c2, 0.95, 1, p.glow);
        fx.ring(20, 20, 12, 10, p.c0, 1, 1, p.glow);
        for (let i = 0; i < 4; i++) {
          const a = t * TAU + i * (TAU / 4);
          fx.spark(20 + Math.cos(a) * 10, 20 + Math.sin(a) * 10, 5, a + 0.6, p.c0, 0.9, p.glow);
        }
      }
    },

    // --- F. SINH TỒN, THUẦN HÓA, HỒI PHỤC, DỊCH CHUYỂN & TRẠNG THÁI ---
    'heal': {
      w: 64, h: 72, frames: 10, duration: 0.62, ox: -32, oy: -52,
      draw(fx, t, p) {
        const fade = bump(t, 0, 1);
        fx.ring(32, 54, lerp(8, 26, easeOut(t)), lerp(5, 22, easeOut(t)), p.c1, fade * 0.85, 0.45, p.glow);
        for (let i = 0; i < 6; i++) {
          const x = 18 + i * 5.5 + Math.sin(t * 6 + i) * 2;
          const y = 56 - ((t * 42 + i * 9) % 44);
          fx.line(x - 2, y, x + 2, y, 1.2, p.c0, fade, p.glow);
          fx.line(x, y - 2, x, y + 2, 1.2, p.c0, fade, p.glow);
        }
      }
    },
    'healing-ring': {
      w: 104, h: 74, frames: 10, duration: 0.68, ox: -52, oy: -40,
      draw(fx, t, p) {
        const cx = 52, cy = 40, fade = bump(t, 0, 1);
        const r = lerp(12, 46, easeOut(t));
        fx.ring(cx, cy, r, Math.max(1, r - 5), p.c1, fade * 0.9, 0.52, p.glow);
        fx.ring(cx, cy, r * 0.72, Math.max(1, r * 0.72 - 2.5), p.c0, fade, 0.52, p.glow);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + t * 2;
          fx.disc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.52 - t * 12, 2, p.c0, fade, p.glow, 0.8);
        }
      }
    },
    'respawn-beam': {
      w: 72, h: 112, frames: 10, duration: 0.68, ox: -36, oy: -96,
      draw(fx, t, p) {
        const fade = bump(t, 0, 1);
        const wBeam = 4 + 14 * fade;
        fx.line(36, 4, 36, 96, wBeam, p.c2, fade * 0.65, p.glow);
        fx.line(36, 4, 36, 96, wBeam * 0.42, p.c0, fade * 0.95, p.glow);
        fx.ring(36, 96, lerp(10, 32, easeOut(t)), lerp(6, 27, easeOut(t)), p.c1, fade, 0.45, p.glow);
      }
    },
    'collect-burst': {
      w: 60, h: 60, frames: 8, duration: 0.42, ox: -30, oy: -30,
      draw(fx, t, p) {
        const cx = 30, cy = 30, fade = 1 - easeIn(t);
        fx.ring(cx, cy, lerp(5, 24, easeOut(t)), lerp(2, 20, easeOut(t)), p.c1, fade * 0.85, 0.7, p.glow);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + t;
          const d = lerp(4, 24, easeOut(t));
          fx.disc(cx + Math.cos(a) * d, cy + Math.sin(a) * d - t * 8, 2, i % 2 ? p.c0 : p.c1, fade, p.glow, 0.8);
        }
      }
    },
    'egg-hatch': {
      w: 76, h: 76, frames: 10, duration: 0.60, ox: -38, oy: -46,
      draw(fx, t, p) {
        const cx = 38, cy = 46, fade = bump(t, 0, 1);
        fx.ring(cx, cy, lerp(8, 34, easeOut(t)), lerp(4, 28, easeOut(t)), p.c1, fade, 0.55, p.glow);
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI + (i / 9) * Math.PI;
          const d = lerp(4, 30, easeOut(t));
          fx.disc(cx + Math.cos(a) * d, cy + Math.sin(a) * d - 6, 2.2, i % 2 ? p.c0 : p.c1, fade, p.glow, 0.8);
        }
      }
    },
    'poof': {
      w: 64, h: 64, frames: 8, duration: 0.42, ox: -32, oy: -32,
      draw(fx, t, p) {
        const cx = 32, cy = 32, fade = 1 - easeIn(t);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          const d = lerp(4, 20, easeOut(t));
          fx.disc(cx + Math.cos(a) * d, cy + Math.sin(a) * d - t * 6, 6 * (1 - t * 0.4), i % 2 ? p.c1 : p.c2, fade * 0.75);
        }
      }
    },
    'burning': {
      w: 48, h: 52, frames: 8, duration: 0.52, ox: -24, oy: -40,
      draw(fx, t, p) {
        for (let i = 0; i < 5; i++) {
          const ph = (t + i * 0.2) % 1;
          const x = 16 + i * 4 + Math.sin(ph * TAU + i) * 3;
          const y = 42 - ph * 28;
          fx.disc(x, y, 4.5 * (1 - ph * 0.6), ph < 0.35 ? p.c0 : ph < 0.7 ? p.c1 : p.c2, 1 - ph, p.glow, 0.65);
        }
      }
    },
    'frozen': {
      w: 52, h: 52, frames: 8, duration: 0.64, ox: -26, oy: -38,
      draw(fx, t, p) {
        const pulse = 0.7 + 0.3 * Math.sin(t * TAU);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          fx.line(26, 30, 26 + Math.cos(a) * 16, 30 + Math.sin(a) * 14, 2, p.c2, 0.75 * pulse, p.glow);
          fx.disc(26 + Math.cos(a) * 14, 30 + Math.sin(a) * 12, 2, p.c0, 0.9 * pulse, p.glow, 0.7);
        }
      }
    },
    'bleeding': {
      w: 48, h: 48, frames: 8, duration: 0.52, ox: -24, oy: -30,
      draw(fx, t, p) {
        for (let i = 0; i < 5; i++) {
          const ph = (t + i * 0.21) % 1;
          const x = 16 + i * 4;
          const y = 14 + ph * 24;
          fx.disc(x, y, 2.2 * (1 - ph * 0.3), i % 2 ? p.c1 : p.c2, 1 - ph * 0.8);
        }
      }
    }
  };

  const ALIASES = {
    'cannon-shot': 'cannonball',
    'stomp': 'ground-slam',
    'tail-whip': 'heavy-cleave',
    'tail_whip': 'heavy-cleave',
    'shockwave': 'emp-blast',
    'chronos-pulse': 'emp-blast',
    'aether-burst': 'emp-blast',
    'teleport': 'respawn-beam',
    'level-up': 'healing-ring',
    'tame-success': 'egg-hatch'
  };

  function resolveEffectId(id) {
    if (!id) return null;
    if (EFFECTS[id]) return id;
    if (ALIASES[id] && EFFECTS[ALIASES[id]]) return ALIASES[id];
    return null;
  }

  // ========================================================================
  // 5. PRE-BAKED OFFSCREEN SPRITE-SHEET ATLAS (LRU CACHE — 0 putImageData)
  // ========================================================================
  const BAKE_CACHE = new Map();
  const MAX_BAKE_ENTRIES = 160;

  function createOffscreen(w, h) {
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    return null;
  }

  function getBakedSequence(effectId, paletteId) {
    const rid = resolveEffectId(effectId);
    if (!rid) return null;
    const palKey = (paletteId && ELEMENT_PALETTES[paletteId]) ? paletteId : 'default';
    const key = rid + '|' + palKey;
    const cached = BAKE_CACHE.get(key);
    if (cached) {
      BAKE_CACHE.delete(key);
      BAKE_CACHE.set(key, cached);
      return cached;
    }

    const def = EFFECTS[rid];
    const pal = ELEMENT_PALETTES[palKey];
    const count = def.frames || 8;
    const w = def.w, h = def.h;

    const atlas = createOffscreen(w * count, h);
    if (!atlas) return null;
    const actx = atlas.getContext('2d');
    if (!actx || typeof actx.createImageData !== 'function') return null;
    actx.imageSmoothingEnabled = false;

    const frameBuf = createFrame(w, h);
    const fx = createFx(frameBuf);
    const imgData = actx.createImageData(w, h);

    for (let fi = 0; fi < count; fi++) {
      clearFrame(frameBuf);
      const t = count > 1 ? (fi / (count - 1)) : 0;
      def.draw(fx, t, pal);
      composite(frameBuf, imgData.data);
      actx.putImageData(imgData, fi * w, 0);
    }

    const seq = {
      id: rid,
      paletteId: palKey,
      atlas: atlas,
      w: w,
      h: h,
      ox: def.ox,
      oy: def.oy,
      frameCount: count,
      duration: def.duration || 0.4,
      // Tương thích ngược nếu caller kiểm tra seq.frames.length
      frames: new Array(count)
    };
    for (let i = 0; i < count; i++) seq.frames[i] = atlas;

    if (BAKE_CACHE.size >= MAX_BAKE_ENTRIES) {
      const oldest = BAKE_CACHE.keys().next().value;
      if (oldest !== undefined) BAKE_CACHE.delete(oldest);
    }
    BAKE_CACHE.set(key, seq);
    return seq;
  }

  // ========================================================================
  // 6. OBJECT POOL 160 SLOT (0 GC) + HIT-STOP + CHỐNG TRÙNG MỤC TIÊU
  // ========================================================================
  const POOL_SIZE = 160;
  const pool = new Array(POOL_SIZE);
  for (let i = 0; i < POOL_SIZE; i++) {
    pool[i] = {
      active: false, id: null, paletteId: 'default',
      x: 0, y: 0, angle: 0, flip: false, scale: 1, alpha: 1,
      age: 0, playbackRate: 1, windup: 0, life: 0.4,
      impactRatio: 0.2, impactFired: false, hitStop: 0, shake: 0,
      stateRef: null, loop: false, seq: null, layer: 'front',
      isBeam: false, tx: 0, ty: 0
    };
  }
  let poolCursor = 0;
  let activeCount = 0;
  let hitStopCooldown = 0;

  function acquireSlot() {
    for (let k = 0; k < POOL_SIZE; k++) {
      const idx = (poolCursor + k) % POOL_SIZE;
      if (!pool[idx].active) {
        poolCursor = (idx + 1) % POOL_SIZE;
        return pool[idx];
      }
    }
    const s = pool[poolCursor];
    poolCursor = (poolCursor + 1) % POOL_SIZE;
    return s;
  }

  function triggerHitStop(state, durationSec, shakeAmt) {
    if (!state) return;
    if (state.settings && state.settings.screenShake !== false && shakeAmt > 0) {
      state.camShake = Math.max(state.camShake || 0, Math.min(0.48, shakeAmt));
    }
    if (durationSec > 0 && hitStopCooldown <= 0) {
      const clamped = clamp(durationSec, 0.03, 0.06);
      state.hitStop = Math.max(state.hitStop || 0, clamped);
      hitStopCooldown = 0.18;
    }
  }

  // ========================================================================
  // 7. PROFILE VŨ KHÍ, SINH VẬT & KỸ NĂNG NGUYÊN TỐ (KHỚP 100% game.js)
  // ========================================================================
  function getWeaponAttackProfile(w, cdMult) {
    if (!w) return { isRanged: false, id: 'claw-swipe', playbackRate: 1.45, scale: 0.8, palette: 'default', windup: 0, hitStop: 0, shake: 0 };
    const wid = String(w.id || '').toLowerCase();
    const elem = w.elem || (
      /plasma|emp|ion|railgun/.test(wid) ? 'aether'
        : wid.includes('acid') ? 'acid'
          : wid.includes('pick') || wid.includes('axe') ? 'metal'
            : 'default'
    );
    if (w.mode !== 'melee') {
      const isBow = wid.includes('bow') || wid.includes('xbow');
      const isHeavyGun = /cannon|launcher|sniper|railgun/.test(wid);
      const vfxId = isBow
        ? (w.elem === 'ice' ? 'ice-lance' : 'arrow')
        : /cannon|launcher/.test(wid) ? 'cannonball'
          : /plasma|emp|ion/.test(wid) ? 'plasma-ball'
            : w.chainLightning ? 'energy-disc'
              : 'bullet-tracer';
      return {
        isRanged: true, id: vfxId, vfxId: vfxId,
        vfxScale: isHeavyGun ? 0.94 : (isBow ? 0.8 : 0.74),
        palette: elem, muzzleId: 'hit-flash',
        muzzleRate: isHeavyGun ? 1.2 : 1.65,
        muzzleScale: isHeavyGun ? 0.76 : 0.54,
        hitStop: isHeavyGun ? 0.04 : 0,
        shake: isHeavyGun ? 0.16 : 0.05
      };
    }

    const effCd = Math.max(0.16, (Number(w.cd) || 0.34) * (cdMult || 1));
    const isHeavy = /club|hammer|axe|pick|scythe|ignis_blade/.test(wid);
    const isFast = /fists|spear|dagger/.test(wid) || effCd <= 0.28;
    if (isHeavy) {
      const id = wid.includes('scythe') ? 'scythe-reap'
        : (/club|hammer/.test(wid) ? 'hammer-smash' : 'heavy-cleave');
      return {
        isRanged: false, id: id,
        playbackRate: wid.includes('boss_') ? 0.8 : 0.9,
        scale: wid.includes('boss_') ? 1.52 : 1.24,
        palette: elem, windup: 0.03, impactRatio: 0.26,
        hitStop: wid.includes('boss_') ? 0.05 : 0.038,
        shake: wid.includes('boss_') ? 0.22 : 0.14
      };
    }
    if (isFast) {
      const id = wid.includes('spear') ? 'dagger-flurry' : (wid.includes('fists') ? 'claw-swipe' : 'double-slash');
      return {
        isRanged: false, id: id,
        playbackRate: wid.includes('plasma') ? 1.6 : 1.45,
        scale: wid.includes('fists') ? 0.78 : 0.92,
        palette: elem, windup: 0, impactRatio: 0.22, hitStop: 0, shake: 0.04
      };
    }
    return {
      isRanged: false, id: wid.includes('sword') ? 'double-slash' : 'heavy-cleave',
      playbackRate: 1.22, scale: 0.98, palette: elem, windup: 0, impactRatio: 0.24, hitStop: 0, shake: 0.06
    };
  }

  function getCreatureAttackProfile(spec, style, elem, isBoss) {
    const tier = (spec && Number(spec.sizeTier)) || 2;
    const isMecha = !!(spec && spec.mecha);
    const pal = elem && ELEMENT_PALETTES[elem] ? elem : (isMecha ? 'aether' : 'default');
    let id = 'claw-swipe';
    if (style === 'tail_whip') id = 'heavy-cleave';
    else if (style === 'horn_ram' || style === 'stomp') id = 'ground-slam';
    else if (style === 'sting_peck') id = (pal === 'poison' || pal === 'acid') ? 'acid-splash' : 'dagger-flurry';
    else if (style === 'mecha_strike') id = 'emp-blast';
    else if (style === 'bite_crunch') id = tier >= 3 ? 'heavy-cleave' : 'claw-swipe';

    if (isBoss || tier >= 3) {
      return {
        id: id, palette: pal,
        playbackRate: isBoss ? 0.78 : 0.86,
        scale: isBoss ? 1.65 : 1.3,
        windup: isBoss ? 0.04 : 0.028,
        impactRatio: 0.28,
        hitStop: isBoss ? 0.052 : 0.04,
        shake: isBoss ? 0.28 : 0.16
      };
    }
    if (tier <= 1) {
      return { id: id, palette: pal, playbackRate: 1.48, scale: 0.76, windup: 0, impactRatio: 0.2, hitStop: 0, shake: 0 };
    }
    return { id: id, palette: pal, playbackRate: 1.14, scale: 0.98, windup: 0, impactRatio: 0.24, hitStop: 0, shake: 0.08 };
  }

  function getElementSkillVfx(elem, pattern, isBoss) {
    const e = String(elem || '').toLowerCase();
    const pat = String(pattern || '').toLowerCase();
    if (e === 'fire' || e === 'lava') {
      return { id: pat.includes('breath') ? 'fire-breath' : 'fire-ring', palette: 'fire', playbackRate: isBoss ? 0.82 : 0.96, scale: isBoss ? 1.55 : 1.16 };
    }
    if (e === 'ice' || e === 'frost') {
      return { id: pat.includes('breath') ? 'frost-breath' : (pat.includes('lance') ? 'ice-lance' : 'frost-nova'), palette: 'ice', playbackRate: isBoss ? 0.82 : 0.96, scale: isBoss ? 1.55 : 1.16 };
    }
    if (e === 'lightning' || e === 'electric' || e === 'volt') {
      return { id: pat.includes('chain') ? 'chain-lightning' : (pat.includes('strike') ? 'lightning-strike' : 'emp-blast'), palette: 'lightning', playbackRate: 1.05, scale: isBoss ? 1.48 : 1.12 };
    }
    if (e === 'mecha' || e === 'aether') {
      return { id: pat.includes('beam') ? 'arcane-beam' : 'emp-blast', palette: 'aether', playbackRate: isBoss ? 0.84 : 1.0, scale: isBoss ? 1.52 : 1.12 };
    }
    if (e === 'poison' || e === 'acid' || e === 'nature') {
      return { id: pat.includes('spike') ? 'earth-spike' : (pat.includes('acid') ? 'acid-splash' : 'poison-cloud'), palette: 'poison', playbackRate: 0.92, scale: isBoss ? 1.45 : 1.1 };
    }
    if (e === 'shadow' || e === 'dark') {
      return { id: 'dark-explosion', palette: 'shadow', playbackRate: isBoss ? 0.8 : 0.94, scale: isBoss ? 1.6 : 1.2 };
    }
    if (pat === 'earthshaker' || pat === 'stomp') {
      return { id: 'ground-slam', palette: 'earth', playbackRate: isBoss ? 0.8 : 0.88, scale: isBoss ? 1.62 : 1.28 };
    }
    return { id: isBoss ? 'big-explosion' : 'ground-slam', palette: isBoss ? 'fire' : 'default', playbackRate: isBoss ? 0.82 : 0.96, scale: isBoss ? 1.5 : 1.15 };
  }

  // ========================================================================
  // 8. SPAWN / UPDATE / RENDER / PROJECTILE / STATUS OVERLAY (120-240FPS+)
  // ========================================================================
  function spawn(effectId, x, y, opts) {
    const rid = resolveEffectId(effectId);
    if (!rid) return null;
    const o = opts || {};
    const seq = getBakedSequence(rid, o.palette || 'default');
    if (!seq) return null;

    const rate = clamp(Number(o.playbackRate) || 1.0, 0.35, 2.5);
    const windup = clamp(Number(o.windup) || 0, 0, 0.08);
    const naturalLife = seq.duration / rate;
    const sx = Number(x) || 0;
    const sy = Number(y) || 0;

    // Giới hạn VFX trùng lặp trên cùng 1 mục tiêu để giao tranh đông quái luôn 120–240FPS+
    const isSingle = /hit-flash|burning|frozen|bleeding|ground-slam|poison-cloud/.test(rid);
    const maxConcurrent = Math.max(1, Number(o.maxConcurrent) || (isSingle ? 1 : 2));
    let matchCount = 0;
    let oldestMatch = null;
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = pool[i];
      if (!p.active || p.id !== rid) continue;
      const dx = p.x - sx, dy = p.y - sy;
      if (dx * dx + dy * dy <= 1024) {
        matchCount++;
        if (!oldestMatch || p.age > oldestMatch.age) oldestMatch = p;
      }
    }

    const inst = (matchCount >= maxConcurrent && oldestMatch) ? oldestMatch : acquireSlot();
    if (!inst.active) activeCount++;
    inst.active = true;
    inst.id = rid;
    inst.paletteId = o.palette || 'default';
    inst.x = sx;
    inst.y = sy;
    inst.angle = Number(o.angle) || 0;
    inst.flip = !!o.flip;
    inst.scale = Number(o.scale) || 1;
    inst.alpha = typeof o.alpha === 'number' ? o.alpha : 1;
    inst.age = 0;
    inst.playbackRate = rate;
    inst.windup = windup;
    inst.life = Math.max(0.08, Number(o.life || o.duration || naturalLife) || 0.36);
    inst.impactRatio = typeof o.impactRatio === 'number' ? o.impactRatio : 0.18;
    inst.impactFired = false;
    inst.hitStop = Number(o.hitStop) || 0;
    inst.shake = Number(o.shake) || 0;
    inst.stateRef = o.state || null;
    inst.loop = !!o.loop;
    inst.seq = seq;
    inst.layer = o.layer || 'front';
    inst.isBeam = false;
    inst.tx = 0;
    inst.ty = 0;

    if (inst.stateRef && (inst.hitStop || inst.shake) && inst.impactRatio <= 0 && windup <= 0) {
      inst.impactFired = true;
      triggerHitStop(inst.stateRef, inst.hitStop, inst.shake);
    }
    return inst;
  }

  function spawnBeam(effectId, x0, y0, x1, y1, opts) {
    const dx = x1 - x0, dy = y1 - y0;
    const dist = Math.max(12, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    const o = opts || {};
    const inst = spawn(effectId || 'arcane-beam', x0, y0, Object.assign({}, o, {
      angle: angle,
      scale: clamp(dist / 112, 0.35, 3.8),
      life: o.life || 0.26,
      playbackRate: o.playbackRate || 1.15
    }));
    if (inst) {
      inst.isBeam = true;
      inst.tx = x1;
      inst.ty = y1;
    }
    return inst;
  }

  function clear() {
    for (let i = 0; i < POOL_SIZE; i++) {
      pool[i].active = false;
      pool[i].stateRef = null;
    }
    activeCount = 0;
  }

  function update(dt, state) {
    const step = Math.max(0, Number(dt) || 0);
    if (hitStopCooldown > 0) hitStopCooldown = Math.max(0, hitStopCooldown - step);
    if (state && state.hitStop > 0) state.hitStop = Math.max(0, state.hitStop - step);
    if (activeCount <= 0) return;

    let alive = 0;
    for (let i = 0; i < POOL_SIZE; i++) {
      const it = pool[i];
      if (!it.active) continue;
      if (it.windup > 0) {
        it.windup = Math.max(0, it.windup - step);
        alive++;
        continue;
      }
      it.age += step;
      if (!it.impactFired && (it.hitStop > 0 || it.shake > 0) && it.stateRef) {
        if ((it.age / Math.max(0.01, it.life)) >= it.impactRatio) {
          it.impactFired = true;
          triggerHitStop(it.stateRef, it.hitStop, it.shake);
        }
      }
      if (it.age >= it.life) {
        it.active = false;
        it.stateRef = null;
      } else {
        alive++;
      }
    }
    activeCount = alive;
  }

  function render(ctx, camX, camY, viewW, viewH, camZoom, quality, layer) {
    if (!ctx || activeCount <= 0) return;
    const z = camZoom || 1;
    const pad = 140;
    const halfW = (viewW * 0.5) / z + pad;
    const halfH = (viewH * 0.5) / z + pad;
    const minX = camX - halfW, maxX = camX + halfW;
    const minY = camY - halfH, maxY = camY + halfH;
    const maxDraw = quality === 'low' ? 36 : POOL_SIZE;
    let drawn = 0;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (let i = 0; i < POOL_SIZE; i++) {
      const it = pool[i];
      if (!it.active || !it.seq) continue;
      if (layer && it.layer !== layer) continue;
      if (it.x < minX || it.x > maxX || it.y < minY || it.y > maxY) {
        if (!it.isBeam) continue;
        if (it.tx < minX || it.tx > maxX || it.ty < minY || it.ty > maxY) continue;
      }
      if (drawn >= maxDraw) break;
      drawn++;

      const seq = it.seq;
      const inWindup = it.windup > 0;
      const u = inWindup
        ? 0
        : clamp(it.loop ? (((it.age * (it.playbackRate || 1)) % seq.duration) / seq.duration) : (it.age / it.life), 0, 0.999);
      const fi = Math.min(seq.frameCount - 1, Math.floor(u * seq.frameCount));

      ctx.save();
      ctx.globalAlpha = inWindup ? (it.alpha * 0.45) : (it.alpha * (it.loop ? 1 : Math.min(1, (1 - u) * 3.0 + 0.15)));
      ctx.translate(Math.round(it.x), Math.round(it.y));
      if (it.angle) ctx.rotate(it.angle);
      if (it.flip) ctx.scale(-1, 1);
      const drawScale = inWindup ? (it.scale * 0.72) : it.scale;
      if (drawScale !== 1) ctx.scale(drawScale, drawScale);
      ctx.drawImage(seq.atlas, fi * seq.w, 0, seq.w, seq.h, seq.ox, seq.oy, seq.w, seq.h);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawProjectileSprite(ctx, pr, timeSec) {
    if (!ctx || !pr) return false;
    const vfxId = pr.vfxId || (
      pr.elem === 'ice' ? 'ice-lance'
        : pr.elem === 'lightning' ? 'energy-disc'
          : (pr.elem === 'fire' && pr.splashR) || pr.parabolic ? 'cannonball'
            : 'bullet-tracer'
    );
    const pal = pr.elem && ELEMENT_PALETTES[pr.elem] ? pr.elem : 'default';
    const seq = getBakedSequence(vfxId, pal);
    if (!seq) return false;

    const spd = Math.hypot(pr.vx || 0, pr.vy || 0);
    const animRate = clamp(spd / 180, 1.8, 5.0);
    const u = ((timeSec || 0) * animRate) % 1;
    const fi = Math.min(seq.frameCount - 1, Math.floor(u * seq.frameCount));

    const ang = typeof pr.angle === 'number' ? pr.angle : Math.atan2(pr.vy || 0, pr.vx || 1);
    const lift = pr.parabolic ? (pr.zHeight || 0) : 0;
    const sc = pr.vfxScale || (vfxId === 'cannonball' ? 0.68 : vfxId === 'ice-lance' ? 0.76 : 0.8);
    const maxL = Math.max(0.05, Number(pr.maxLife) || 0.6);
    const remFrac = pr.parabolic ? (1 - (pr.prog || 0)) : clamp((pr.life || 0) / maxL, 0, 1);
    const alpha = remFrac < 0.12 ? (remFrac / 0.12) : 1;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = alpha;
    if (pr.parabolic) {
      const shSc = Math.max(0.45, 1 - lift * 0.006);
      ctx.fillStyle = 'rgba(10,10,18,' + (0.38 * shSc).toFixed(2) + ')';
      ctx.beginPath();
      ctx.ellipse(pr.x, pr.y, (pr.radius || 7) * 1.15 * shSc, (pr.radius || 7) * 0.55 * shSc, 0, 0, TAU);
      ctx.fill();
    }
    ctx.translate(Math.round(pr.x), Math.round(pr.y - lift));
    ctx.rotate(ang);
    ctx.scale(sc, sc);
    ctx.drawImage(seq.atlas, fi * seq.w, 0, seq.w, seq.h, seq.ox, seq.oy, seq.w, seq.h);
    ctx.restore();
    return true;
  }

  function drawStatusOverlay(ctx, entity, x, y, timeSec, scale) {
    if (!ctx || !entity || !entity.statusEffects) return;
    if (entity.dead || entity.corpse || entity.isCorpse || entity.zoneId === null) return;
    const st = entity.statusEffects;
    const isActive = (k) => st[k] && (typeof st[k].timer !== 'number' || st[k].timer > 0);
    let id = null, pal = 'default';
    if (isActive('burn')) { id = 'burning'; pal = 'fire'; }
    else if (isActive('frost')) { id = 'frozen'; pal = 'ice'; }
    else if (isActive('bleed')) { id = 'bleeding'; pal = 'blood'; }
    else if (isActive('poison') || isActive('acid')) { id = 'poison-cloud'; pal = 'poison'; }
    if (!id) return;

    const sc = (Number(scale) || 1) * 0.92;
    const seq = getBakedSequence(id, pal);
    if (!seq) return;
    const u = (((timeSec || 0) * 0.88) / Math.max(0.4, seq.duration)) % 1;
    const fi = Math.min(seq.frameCount - 1, Math.floor(u * seq.frameCount));

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = id === 'poison-cloud' ? 0.62 : 0.88;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(sc, sc);
    ctx.drawImage(seq.atlas, fi * seq.w, 0, seq.w, seq.h, seq.ox, seq.oy, seq.w, seq.h);
    ctx.restore();
  }

  const API = {
    version: VERSION,
    core: { createFrame: createFrame, clearFrame: clearFrame, createFx: createFx, composite: composite, PAL: PAL },
    ELEMENT_PALETTES: ELEMENT_PALETTES,
    hasEffect: function (id) { return !!resolveEffectId(id); },
    listEffects: function () { return Object.keys(EFFECTS).concat(Object.keys(ALIASES)); },
    getWeaponAttackProfile: getWeaponAttackProfile,
    getCreatureAttackProfile: getCreatureAttackProfile,
    getElementSkillVfx: getElementSkillVfx,
    spawn: spawn,
    spawnBeam: spawnBeam,
    triggerHitStop: triggerHitStop,
    clear: clear,
    update: update,
    render: render,
    drawProjectileSprite: drawProjectileSprite,
    drawStatusOverlay: drawStatusOverlay,
    getBakedSequence: getBakedSequence,
    bakeStats: function () {
      return {
        bakedSequences: BAKE_CACHE.size,
        maxBakeEntries: MAX_BAKE_ENTRIES,
        poolSize: POOL_SIZE,
        activeInstances: activeCount
      };
    }
  };

  KNG.PixelFxVFX = API;
  global.PixelFxVFX = API;
})(typeof window !== 'undefined' ? window : globalThis);