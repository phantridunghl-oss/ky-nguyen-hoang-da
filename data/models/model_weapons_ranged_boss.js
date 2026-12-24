/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — 360° WEAPONS (2/2): HỎA LỰC, QUANG TỬ & DI VẬT BOSS
 * Đường dẫn: data/models/model_weapons_ranged_boss.js (v1.8.9 HD 2.5D)
 * --------------------------------------------------------------------------
 * Tái sử dụng KNG.WeaponSpriteBuilder từ model_weapons.js (#B06).
 * Đăng ký đủ 18 mục còn lại (tổng 34/34 khớp 100% data/items.js):
 *   pistol, rifle, shotgun, sniper, grenade_launcher, air_tranq, tranq_rifle,
 *   acid_gun, emp_gun, plasma_sword, plasma_rifle, ion_cannon,
 *   boss_arachne_bow, boss_wendigo_scythe, boss_ignis_cannon,
 *   boss_ignis_blade, boss_leviathan_trident, boss_aether_railgun
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const Builder = KNG.WeaponSpriteBuilder;
  if (!Builder || typeof Builder.registerWeaponSpec !== 'function') return;

  function bakeGunBase(ctx, px, bodyW, barrelW, pal) {
    // Báng & tay cầm
    px.shadedBox(ctx, 2, 7, 7, 4, pal.stockLight || '#8d6e63', pal.stock || '#5d4037', pal.stockDark || '#3e2723');
    px.shadedBox(ctx, 9, 9, 3, 5, pal.dark || '#334155', pal.base || '#475569', '#0f172a');
    // Thân súng
    px.shadedBox(ctx, 8, 5, bodyW, 5, pal.light, pal.base, pal.dark);
    // Nòng súng
    px.shadedBox(ctx, 8 + bodyW, 6, barrelW, 3, pal.barrelLight || '#cbd5e1', pal.barrel || '#64748b', '#1e293b');
    if (pal.accent) px.hline(ctx, 9, 6, Math.max(2, bodyW - 2), pal.accent);
    if (pal.glow) px.rect(ctx, 10 + bodyW - 4, 6, 3, 2, pal.glow);
  }

  const SPECS = [
    // --- HỎA LỰC (8) ---
    {
      id: 'pistol', name: 'Súng Lục', kind: 'ranged', w: 24, h: 16, gripX: 7, gripY: 10, muzzleDist: 16, flashColor: '#fde047',
      bake: function (ctx, px) {
        px.shadedBox(ctx, 5, 8, 4, 6, '#78350f', '#451a03', '#1c0a00');
        px.shadedBox(ctx, 5, 4, 15, 5, '#cbd5e1', '#64748b', '#334155');
        px.hline(ctx, 6, 5, 13, '#e2e8f0');
        px.dot(ctx, 19, 5, '#1e293b');
      }
    },
    {
      id: 'rifle', name: 'Súng Trường', kind: 'ranged', w: 34, h: 16, gripX: 9, gripY: 10, muzzleDist: 24, flashColor: '#fbbf24',
      bake: function (ctx, px) {
        bakeGunBase(ctx, px, 13, 10, { light: '#94a3b8', base: '#475569', dark: '#1e293b', accent: '#cbd5e1' });
        px.shadedBox(ctx, 15, 10, 3, 4, '#64748b', '#334155', '#0f172a');
      }
    },
    {
      id: 'shotgun', name: 'Súng Hoa Cải', kind: 'ranged', w: 34, h: 16, gripX: 9, gripY: 10, muzzleDist: 24, flashColor: '#fb923c',
      bake: function (ctx, px) {
        bakeGunBase(ctx, px, 12, 11, { light: '#cbd5e1', base: '#64748b', dark: '#334155', stock: '#8c562c', stockLight: '#b87d4b' });
        px.shadedBox(ctx, 18, 9, 6, 2, '#b87d4b', '#8c562c', '#472a15');
      }
    },
    {
      id: 'sniper', name: 'Súng Bắn Tỉa', kind: 'ranged', w: 42, h: 16, gripX: 10, gripY: 10, muzzleDist: 31, flashColor: '#fef08a',
      bake: function (ctx, px) {
        bakeGunBase(ctx, px, 15, 16, { light: '#64748b', base: '#334155', dark: '#0f172a', accent: '#94a3b8' });
        // Ống ngắm dài phía trên
        px.shadedBox(ctx, 12, 2, 11, 3, '#cbd5e1', '#475569', '#0f172a');
        px.dot(ctx, 22, 3, '#38bdf8');
      }
    },
    {
      id: 'grenade_launcher', name: 'Súng Phóng Lựu', kind: 'ranged', w: 34, h: 18, gripX: 9, gripY: 11, muzzleDist: 24, flashColor: '#fb923c',
      bake: function (ctx, px) {
        px.shadedBox(ctx, 2, 8, 7, 4, '#64748b', '#334155', '#0f172a');
        px.shadedRound(ctx, 9, 5, 12, 9, '#94a3b8', '#475569', '#1e293b', '#e2e8f0');
        px.shadedBox(ctx, 21, 6, 10, 6, '#64748b', '#334155', '#0f172a');
        px.hline(ctx, 22, 7, 8, '#facc15');
      }
    },
    {
      id: 'air_tranq', name: 'Súng Hơi Gây Mê', kind: 'ranged', w: 34, h: 16, gripX: 9, gripY: 10, muzzleDist: 24, flashColor: '#86efac',
      bake: function (ctx, px) {
        bakeGunBase(ctx, px, 13, 10, { light: '#86efac', base: '#16a34a', dark: '#14532d', glow: '#bbf7d0' });
        // Bình khí nén
        px.shadedBox(ctx, 14, 10, 6, 3, '#cbd5e1', '#64748b', '#334155');
      }
    },
    {
      id: 'tranq_rifle', name: 'Súng Trường Gây Mê', kind: 'ranged', w: 38, h: 16, gripX: 10, gripY: 10, muzzleDist: 27, flashColor: '#4ade80',
      bake: function (ctx, px) {
        bakeGunBase(ctx, px, 14, 13, { light: '#a7f3d0', base: '#059669', dark: '#064e3b', glow: '#5eead4' });
        px.shadedBox(ctx, 13, 2, 9, 3, '#6ee7b7', '#047857', '#022c22');
      }
    },
    {
      id: 'acid_gun', name: 'Súng Axit', kind: 'ranged', w: 34, h: 18, gripX: 9, gripY: 11, muzzleDist: 24, flashColor: '#a3e635',
      bake: function (ctx, px) {
        bakeGunBase(ctx, px, 13, 10, { light: '#bef264', base: '#65a30d', dark: '#365314', glow: '#ecfccb' });
        // Bình chứa axit xanh chanh phát sáng
        px.shadedRound(ctx, 12, 2, 8, 4, '#ecfccb', '#a3e635', '#4d7c0f', '#ffffff');
      }
    },

    // --- QUANG TỬ (4) ---
    {
      id: 'emp_gun', name: 'Súng Xung Điện EMP', kind: 'ranged', w: 34, h: 16, gripX: 9, gripY: 10, muzzleDist: 24, flashColor: '#38bdf8',
      bake: function (ctx, px) {
        bakeGunBase(ctx, px, 13, 10, { light: '#bae6fd', base: '#0284c7', dark: '#0c4a6e', glow: '#5ef2ff' });
        px.vline(ctx, 25, 4, 7, '#5ef2ff');
        px.vline(ctx, 28, 5, 5, '#e0f2fe');
      }
    },
    {
      id: 'plasma_sword', name: 'Kiếm Plasma', kind: 'melee', w: 38, h: 14, gripX: 6, gripY: 7,
      bake: function (ctx, px) {
        px.shadedBox(ctx, 2, 5, 7, 4, '#cbd5e1', '#475569', '#0f172a');
        px.dot(ctx, 6, 6, '#5ef2ff');
        px.shadedBox(ctx, 9, 4, 24, 6, '#bae6fd', '#38bdf8', '#0284c7');
        px.hline(ctx, 10, 6, 22, '#ffffff');
        px.rect(ctx, 33, 5, 3, 4, '#e0f2fe');
      }
    },
    {
      id: 'plasma_rifle', name: 'Súng Trường Plasma', kind: 'ranged', w: 38, h: 16, gripX: 10, gripY: 10, muzzleDist: 27, flashColor: '#5ef2ff',
      bake: function (ctx, px) {
        bakeGunBase(ctx, px, 15, 12, { light: '#e0f2fe', base: '#0369a1', dark: '#082f49', glow: '#5ef2ff', accent: '#38bdf8' });
        px.hline(ctx, 22, 6, 10, '#5ef2ff');
      }
    },
    {
      id: 'ion_cannon', name: 'Pháo Ion', kind: 'ranged', w: 40, h: 20, gripX: 10, gripY: 12, muzzleDist: 29, flashColor: '#c084fc',
      bake: function (ctx, px) {
        px.shadedRound(ctx, 4, 5, 22, 11, '#e9d5ff', '#7e22ce', '#3b0764', '#ffffff');
        px.shadedBox(ctx, 26, 7, 11, 7, '#d8b4fe', '#6b21a8', '#2e1065');
        px.rect(ctx, 10, 8, 12, 4, '#5ef2ff');
        px.hline(ctx, 11, 9, 10, '#ffffff');
      }
    },

    // --- DI VẬT BOSS (6) ---
    {
      id: 'boss_arachne_bow', name: 'Cung Nhện Chúa Arachne', kind: 'ranged', w: 30, h: 26, gripX: 10, gripY: 13, muzzleDist: 19, flashColor: '#f43f5e',
      bake: function (ctx, px) {
        px.shadedBox(ctx, 8, 2, 4, 22, '#a855f7', '#581c87', '#1e0333');
        px.line(ctx, 9, 2, 5, 13, '#f43f5e');
        px.line(ctx, 9, 23, 5, 13, '#f43f5e');
        px.hline(ctx, 5, 12, 20, '#fda4af');
        px.rect(ctx, 23, 11, 4, 3, '#ff4d8d');
      }
    },
    {
      id: 'boss_wendigo_scythe', name: 'Lưỡi Hái Băng Hồn Wendigo', kind: 'melee', w: 38, h: 24, gripX: 8, gripY: 15,
      bake: function (ctx, px) {
        px.shadedBox(ctx, 2, 13, 28, 3, '#cbd5e1', '#64748b', '#1e293b');
        // Lưỡi hái băng lớn cong
        px.shadedRound(ctx, 20, 2, 15, 12, '#ffffff', '#7dd3fc', '#0284c7', '#e0f2fe');
        if (typeof ctx.clearRect === 'function') ctx.clearRect(20, 7, 10, 7);
        px.hline(ctx, 21, 3, 12, '#ffffff');
        px.dot(ctx, 32, 12, '#bae6fd');
      }
    },
    {
      id: 'boss_ignis_cannon', name: 'Đại Bác Dung Nham Ignis', kind: 'ranged', w: 40, h: 20, gripX: 10, gripY: 12, muzzleDist: 29, flashColor: '#fb923c',
      bake: function (ctx, px) {
        px.shadedRound(ctx, 4, 5, 22, 11, '#fdba74', '#c2410c', '#431407', '#fef08a');
        px.shadedBox(ctx, 26, 7, 11, 7, '#fb923c', '#9a3412', '#2b0d04');
        px.rect(ctx, 10, 9, 14, 3, '#fde047');
        px.dot(ctx, 35, 9, '#fef08a');
      }
    },
    {
      id: 'boss_ignis_blade', name: 'Trọng Kiếm Dung Nham Ignis', kind: 'melee', w: 40, h: 16, gripX: 7, gripY: 8,
      bake: function (ctx, px) {
        px.shadedBox(ctx, 2, 6, 5, 4, '#7c2d12', '#431407', '#1c0702');
        px.shadedBox(ctx, 7, 3, 3, 10, '#facc15', '#ea580c', '#7c2d12');
        px.shadedBox(ctx, 10, 4, 24, 8, '#fde047', '#ea580c', '#7c2d12');
        px.hline(ctx, 11, 7, 22, '#fef08a');
        px.rect(ctx, 34, 6, 4, 4, '#fb923c');
      }
    },
    {
      id: 'boss_leviathan_trident', name: 'Đinh Ba Thủy Thần Leviathan', kind: 'melee', w: 42, h: 18, gripX: 11, gripY: 9,
      bake: function (ctx, px) {
        px.shadedBox(ctx, 2, 8, 26, 3, '#38bdf8', '#0284c7', '#082f49');
        px.shadedBox(ctx, 27, 3, 4, 13, '#5eead4', '#0d9488', '#042f2e');
        px.hline(ctx, 31, 3, 8, '#99f6e4');
        px.hline(ctx, 31, 8, 10, '#ffffff');
        px.hline(ctx, 31, 13, 8, '#99f6e4');
      }
    },
    {
      id: 'boss_aether_railgun', name: 'Pháo Từ Trường Aether', kind: 'ranged', w: 44, h: 18, gripX: 10, gripY: 11, muzzleDist: 33, flashColor: '#38f9ff',
      bake: function (ctx, px) {
        px.shadedRound(ctx, 3, 6, 18, 9, '#fef08a', '#312e81', '#1e1b4b', '#ffffff');
        // Hai thanh ray song song phát sáng Aether
        px.shadedBox(ctx, 21, 5, 20, 3, '#fde047', '#4f46e5', '#1e1b4b');
        px.shadedBox(ctx, 21, 11, 20, 3, '#fde047', '#4f46e5', '#1e1b4b');
        px.hline(ctx, 18, 9, 23, '#38f9ff');
        px.hline(ctx, 20, 9, 18, '#ffffff');
      }
    }
  ];

  for (let i = 0; i < SPECS.length; i++) {
    Builder.registerWeaponSpec(SPECS[i]);
  }
})(typeof window !== 'undefined' ? window : globalThis);



