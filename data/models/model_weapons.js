/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — 360° WEAPON ENGINE & WEAPONS (1/2) — v1.8.9 HD 2.5D
 * Đường dẫn: data/models/model_weapons.js
 * --------------------------------------------------------------------------
 * Lõi cache Offscreen Canvas cho toàn bộ 34 vũ khí & công cụ xoay 360°:
 *  - Pre-baked Sprite + viền 1px sắc nét (#100e18), 0% ctx.shadowBlur
 *  - Tự động lật trục Y khi ngắm sang trái để búa/rìu/nỏ không bị ngược
 *  - Tương thích 3 pha vung chém/giật lực từ KNG.HeroEngine v1.8.9
 *  - Đeo chéo sau lưng (`drawHolster`) khi cưỡi thú, bơi, lặn
 *
 * Đăng ký 16 mục Cận Chiến, Công Cụ & Cung/Nỏ (khớp 100% data/items.js):
 *   fists, stone_axe, stone_pick, bone_spear, spiked_club, bow, blowpipe,
 *   iron_axe, iron_pick, iron_sword, repeat_xbow, harpoon_gun,
 *   fire_xbow, ice_xbow, volt_xbow, spyglass
 * Xuất kèm KNG.WeaponSpriteBuilder để model_weapons_ranged_boss.js (#B07) dùng chung.
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const Engine = KNG.HeroEngine;
  if (!Engine) return;

  const PX = Engine.PX;
  const _spriteCache = new Map();
  const OUTLINE = [16, 14, 24, 255];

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
    const dstImg = octx.createImageData(w, h);
    const d = dstImg.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) << 2;
        if (s[i + 3] > 20) {
          d[i] = s[i];
          d[i + 1] = s[i + 1];
          d[i + 2] = s[i + 2];
          d[i + 3] = s[i + 3];
        } else {
          let touch = false;
          if (x > 0 && s[i - 1] > 20) touch = true;
          else if (x < w - 1 && s[i + 7] > 20) touch = true;
          else if (y > 0 && s[i - (w << 2) + 3] > 20) touch = true;
          else if (y < h - 1 && s[i + (w << 2) + 3] > 20) touch = true;
          if (touch) {
            d[i] = OUTLINE[0];
            d[i + 1] = OUTLINE[1];
            d[i + 2] = OUTLINE[2];
            d[i + 3] = OUTLINE[3];
          }
        }
      }
    }
    octx.putImageData(dstImg, 0, 0);
    return out;
  }

  // Lazy-bake vũ khí hướng phải (+X) với tâm cầm tại (gripX, gripY)
  function bakeWeapon(spec) {
    const key = spec.id;
    const cached = _spriteCache.get(key);
    if (cached) return cached;

    const w = spec.w || 32;
    const h = spec.h || 18;
    const raw = createCanvas(w, h);
    if (!raw) return null;
    const rctx = raw.getContext('2d');
    if (!rctx) return null;
    rctx.imageSmoothingEnabled = false;

    if (typeof spec.bake === 'function') {
      spec.bake(rctx, PX, w, h, spec.pal || {});
    }

    const outlined = applyOutline(raw, w, h);
    _spriteCache.set(key, outlined);
    return outlined;
  }

  // Chớp lửa / năng lượng pixel sắc nét tại đầu nòng (0% shadowBlur)
  function drawMuzzleSpark(ctx, dist, color, coreColor) {
    const x = Math.round(dist);
    ctx.fillStyle = color || '#fde047';
    ctx.fillRect(x, -2, 6, 4);
    ctx.fillRect(x + 2, -4, 2, 8);
    ctx.fillStyle = coreColor || '#ffffff';
    ctx.fillRect(x + 1, -1, 3, 2);
  }

  function registerWeaponSpec(spec) {
    const gripX = spec.gripX != null ? spec.gripX : 6;
    const gripY = spec.gripY != null ? spec.gripY : Math.floor((spec.h || 18) / 2);
    const muzzleDist = spec.muzzleDist != null ? spec.muzzleDist : (spec.w || 32) - gripX;
    const w = spec.w || 32;
    const h = spec.h || 18;

    Engine.registerWeapon(spec.id, {
      id: spec.id,
      name: spec.name,
      kind: spec.kind || 'melee',
      draw: function (ctx, opts) {
        if (spec.id === 'fists') return;
        const spr = bakeWeapon(spec);
        if (!spr) return;
        const s = opts.scale || 1.15;
        const ang = opts.angle || 0;
        const flipY = Math.cos(ang) < 0;

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(opts.x), Math.round(opts.y));
        ctx.rotate(ang);
        if (flipY) ctx.scale(1, -1);

        ctx.drawImage(
          spr,
          Math.round(-gripX * s),
          Math.round(-gripY * s),
          Math.round(w * s),
          Math.round(h * s)
        );

        // Chớp đầu nòng khi bắn vũ khí tầm xa
        const atk = opts.attackPhase;
        if (spec.kind === 'ranged' && atk && atk.muzzleFlash > 0.15) {
          ctx.globalAlpha = Math.min(1, atk.muzzleFlash);
          drawMuzzleSpark(ctx, muzzleDist * s, spec.flashColor || '#fbbf24', '#ffffff');
        }
        ctx.restore();
      },
      drawHolster: function (ctx, opts) {
        if (spec.id === 'fists' || spec.id === 'spyglass') return;
        const spr = bakeWeapon(spec);
        if (!spr) return;
        const s = (opts.scale || 1.15) * 0.85;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(opts.x), Math.round(opts.y));
        ctx.rotate(opts.dir === 'left' ? -2.35 : -0.78);
        ctx.drawImage(
          spr,
          Math.round(-w * 0.5 * s),
          Math.round(-h * 0.5 * s),
          Math.round(w * s),
          Math.round(h * s)
        );
        ctx.restore();
      }
    });
  }

  KNG.WeaponSpriteBuilder = {
    registerWeaponSpec: registerWeaponSpec,
    clearCache: function () { _spriteCache.clear(); }
  };

  // ------------------------------------------------------------------------
  // HELPER VẼ DÁNG CƠ BẢN (RÌU, CUỐC, KIẾM, GIÁO, CUNG, NỎ)
  // ------------------------------------------------------------------------
  function bakeAxe(ctx, px, p) {
    // Cán gỗ
    px.shadedBox(ctx, 4, 8, 17, 3, '#a47148', '#7f5539', '#4a2e19');
    // Lưỡi rìu 3 sắc độ
    px.shadedRound(ctx, 16, 2, 7, 13, p.light, p.base, p.dark, p.spec);
    px.vline(ctx, 22, 4, 9, p.edge || p.spec);
    // Dây buộc
    px.vline(ctx, 17, 7, 5, p.wrap || '#e6ccb2');
  }

  function bakePick(ctx, px, p) {
    px.shadedBox(ctx, 4, 8, 18, 3, '#a47148', '#7f5539', '#4a2e19');
    // Đầu cuốc cong nhọn 2 phía
    px.shadedBox(ctx, 18, 3, 4, 12, p.light, p.base, p.dark);
    px.rect(ctx, 21, 2, 3, 3, p.light);
    px.rect(ctx, 23, 1, 2, 2, p.spec);
    px.rect(ctx, 21, 13, 3, 3, p.dark);
    px.rect(ctx, 23, 15, 2, 2, p.edge || p.spec);
    px.vline(ctx, 18, 7, 5, p.wrap || '#e6ccb2');
  }

  function bakeCrossbow(ctx, px, p) {
    // Báng & thân nỏ
    px.shadedBox(ctx, 2, 8, 22, 4, '#9c6644', '#6f4518', '#42280d');
    // Thanh ray kim loại
    px.hline(ctx, 8, 7, 17, p.railLight || '#cbd5e1');
    // Cánh nỏ cong
    px.shadedBox(ctx, 18, 2, 3, 16, p.light, p.base, p.dark);
    // Dây nỏ & mũi tên nguyên tố
    px.line(ctx, 18, 2, 11, 9, '#e2e8f0');
    px.line(ctx, 18, 17, 11, 9, '#e2e8f0');
    px.hline(ctx, 11, 8, 16, p.bolt || '#f8fafc');
    if (p.glow) {
      px.rect(ctx, 25, 7, 4, 3, p.glow);
      px.dot(ctx, 28, 8, '#ffffff');
    } else {
      px.rect(ctx, 26, 7, 3, 3, '#cbd5e1');
    }
  }

  // ------------------------------------------------------------------------
  // ĐĂNG KÝ 16 VŨ KHÍ & CÔNG CỤ (PHẦN 1/2)
  // ------------------------------------------------------------------------
  const SPECS = [
    { id: 'fists', name: 'Tay Không', kind: 'melee', bake: function () {} },

    {
      id: 'stone_axe',
      name: 'Rìu Đá',
      kind: 'melee',
      w: 28, h: 18, gripX: 6, gripY: 9,
      pal: { light: '#94a3b8', base: '#64748b', dark: '#334155', spec: '#cbd5e1', edge: '#e2e8f0', wrap: '#d6c3a5' },
      bake: function (ctx, px, w, h, p) { bakeAxe(ctx, px, p); }
    },
    {
      id: 'stone_pick',
      name: 'Cuốc Đá',
      kind: 'melee',
      w: 28, h: 18, gripX: 6, gripY: 9,
      pal: { light: '#94a3b8', base: '#64748b', dark: '#334155', spec: '#cbd5e1', wrap: '#d6c3a5' },
      bake: function (ctx, px, w, h, p) { bakePick(ctx, px, p); }
    },
    {
      id: 'bone_spear',
      name: 'Giáo Xương',
      kind: 'melee',
      w: 36, h: 14, gripX: 11, gripY: 7,
      bake: function (ctx, px) {
        px.shadedBox(ctx, 2, 6, 24, 2, '#b08968', '#7f5539', '#4a2e19');
        px.vline(ctx, 25, 5, 4, '#d94848');
        px.shadedBox(ctx, 26, 4, 5, 6, '#f5efe1', '#e0d6bf', '#a89f8c');
        px.rect(ctx, 31, 5, 4, 4, '#f5efe1');
        px.dot(ctx, 34, 6, '#ffffff');
      }
    },
    {
      id: 'spiked_club',
      name: 'Chùy Gai',
      kind: 'melee',
      w: 30, h: 18, gripX: 6, gripY: 9,
      bake: function (ctx, px) {
        px.shadedBox(ctx, 3, 7, 10, 4, '#9c6644', '#6f4518', '#42280d');
        px.shadedRound(ctx, 11, 4, 15, 10, '#8d6e63', '#5d4037', '#3e2723', '#a1887f');
        // Gai sắt nhọn
        px.dot(ctx, 14, 3, '#cbd5e1');
        px.dot(ctx, 20, 3, '#cbd5e1');
        px.dot(ctx, 16, 14, '#94a3b8');
        px.dot(ctx, 22, 14, '#94a3b8');
        px.dot(ctx, 26, 8, '#f8fafc');
      }
    },
    {
      id: 'bow',
      name: 'Cung Gỗ',
      kind: 'ranged',
      w: 26, h: 24, gripX: 9, gripY: 12, muzzleDist: 16, flashColor: '#fef08a',
      bake: function (ctx, px) {
        px.shadedBox(ctx, 8, 2, 3, 20, '#b08968', '#7f5539', '#4a2e19');
        px.line(ctx, 9, 2, 5, 12, '#e2e8f0');
        px.line(ctx, 9, 21, 5, 12, '#e2e8f0');
        // Mũi tên
        px.hline(ctx, 5, 11, 17, '#d6b48a');
        px.rect(ctx, 21, 10, 3, 3, '#cbd5e1');
      }
    },
    {
      id: 'blowpipe',
      name: 'Ống Thổi Độc',
      kind: 'ranged',
      w: 30, h: 10, gripX: 6, gripY: 5, muzzleDist: 23, flashColor: '#a3e635',
      bake: function (ctx, px) {
        px.shadedBox(ctx, 2, 3, 25, 4, '#a3b18a', '#588157', '#344e41');
        px.vline(ctx, 8, 3, 4, '#d6b48a');
        px.vline(ctx, 18, 3, 4, '#d6b48a');
        px.dot(ctx, 27, 4, '#bef264');
      }
    },
    {
      id: 'iron_axe',
      name: 'Rìu Sắt',
      kind: 'melee',
      w: 30, h: 18, gripX: 6, gripY: 9,
      pal: { light: '#e2e8f0', base: '#94a3b8', dark: '#475569', spec: '#ffffff', edge: '#f8fafc', wrap: '#b45309' },
      bake: function (ctx, px, w, h, p) { bakeAxe(ctx, px, p); }
    },
    {
      id: 'iron_pick',
      name: 'Cuốc Sắt',
      kind: 'melee',
      w: 30, h: 18, gripX: 6, gripY: 9,
      pal: { light: '#e2e8f0', base: '#94a3b8', dark: '#475569', spec: '#ffffff', wrap: '#b45309' },
      bake: function (ctx, px, w, h, p) { bakePick(ctx, px, p); }
    },
    {
      id: 'iron_sword',
      name: 'Kiếm Sắt',
      kind: 'melee',
      w: 34, h: 14, gripX: 6, gripY: 7,
      bake: function (ctx, px) {
        px.shadedBox(ctx, 2, 6, 5, 2, '#92400e', '#78350f', '#451a03');
        px.shadedBox(ctx, 7, 3, 2, 8, '#facc15', '#ca8a04', '#713f12');
        px.shadedBox(ctx, 9, 5, 20, 4, '#f1f5f9', '#94a3b8', '#475569');
        px.rect(ctx, 29, 6, 3, 2, '#ffffff');
      }
    },
    {
      id: 'repeat_xbow',
      name: 'Nỏ Liên Thanh',
      kind: 'ranged',
      w: 32, h: 20, gripX: 8, gripY: 10, muzzleDist: 23, flashColor: '#fde047',
      pal: { light: '#cbd5e1', base: '#64748b', dark: '#334155', railLight: '#f1f5f9' },
      bake: function (ctx, px, w, h, p) {
        bakeCrossbow(ctx, px, p);
        // Hộp tiếp tên phía trên
        px.shadedBox(ctx, 11, 4, 6, 4, '#94a3b8', '#475569', '#1e293b');
      }
    },
    {
      id: 'harpoon_gun',
      name: 'Súng Lao Móc',
      kind: 'ranged',
      w: 34, h: 16, gripX: 8, gripY: 9, muzzleDist: 25, flashColor: '#7dd3fc',
      bake: function (ctx, px) {
        px.shadedBox(ctx, 2, 7, 18, 5, '#64748b', '#334155', '#0f172a');
        px.hline(ctx, 8, 6, 18, '#facc15');
        px.hline(ctx, 12, 8, 19, '#e2e8f0');
        px.rect(ctx, 29, 6, 3, 5, '#38bdf8');
      }
    },
    {
      id: 'fire_xbow',
      name: 'Nỏ Hỏa Long',
      kind: 'ranged',
      w: 32, h: 20, gripX: 8, gripY: 10, muzzleDist: 23, flashColor: '#fb923c',
      pal: { light: '#fb923c', base: '#ea580c', dark: '#7c2d12', railLight: '#fed7aa', glow: '#fde047' },
      bake: function (ctx, px, w, h, p) { bakeCrossbow(ctx, px, p); }
    },
    {
      id: 'ice_xbow',
      name: 'Nỏ Băng Giá',
      kind: 'ranged',
      w: 32, h: 20, gripX: 8, gripY: 10, muzzleDist: 23, flashColor: '#7dd3fc',
      pal: { light: '#bae6fd', base: '#0284c7', dark: '#0c4a6e', railLight: '#e0f2fe', glow: '#5ef2ff' },
      bake: function (ctx, px, w, h, p) { bakeCrossbow(ctx, px, p); }
    },
    {
      id: 'volt_xbow',
      name: 'Nỏ Lôi Điện',
      kind: 'ranged',
      w: 32, h: 20, gripX: 8, gripY: 10, muzzleDist: 23, flashColor: '#c084fc',
      pal: { light: '#e9d5ff', base: '#7e22ce', dark: '#3b0764', railLight: '#f3e8ff', glow: '#fde047' },
      bake: function (ctx, px, w, h, p) { bakeCrossbow(ctx, px, p); }
    },
    {
      id: 'spyglass',
      name: 'Ống Nhòm',
      kind: 'tool',
      w: 22, h: 12, gripX: 6, gripY: 6,
      bake: function (ctx, px) {
        px.shadedBox(ctx, 2, 4, 8, 4, '#f5ce73', '#d9a441', '#8c641c');
        px.shadedBox(ctx, 10, 3, 9, 6, '#fcd34d', '#b45309', '#78350f');
        px.vline(ctx, 19, 4, 4, '#38bdf8');
      }
    }
  ];

  for (let i = 0; i < SPECS.length; i++) {
    registerWeaponSpec(SPECS[i]);
  }
})(typeof window !== 'undefined' ? window : globalThis);



