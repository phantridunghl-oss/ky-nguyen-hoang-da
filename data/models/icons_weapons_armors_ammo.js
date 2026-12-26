/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — HD 32x32 ITEM ICONS (2/2): VŨ KHÍ & GIÁP RỜI 6 SLOT
 * Đường dẫn: data/models/icons_weapons_armors_ammo.js (v1.8.9)
 * --------------------------------------------------------------------------
 * Phủ 100% ID trong data/items.js:
 *  - 33 Vũ Khí (`WEAPONS`: Đồ Đá, Kim Khí, Hỏa Lực, Quang Tử, Di Vật Boss)
 *  - 11 Bộ Giáp (`ARMORS`) + 66 Icon Mảnh Giáp Rời theo 6 slot:
 *      `<armorId>_head`, `_chest`, `_hands`, `_legs`, `_feet`, `_offhand`
 * Tổng 110 Icon HD 32x32 Pixel Art, đổ bóng 3 sắc độ, viền 1px, 0% shadowBlur.
 * ========================================================================== */
(function (global) {
  'use strict';

  const E = global.KNG && global.KNG.ItemIcons;
  if (!E) {
    console.warn('[icons_weapons_armors_ammo] Load item_icon_engine.js first!');
    return;
  }

  // ------------------------------------------------------------------------
  // 1. MẪU VẼ VŨ KHÍ HD 32x32 (CHÉO 45° SẮC NÉT TRONG Ô HOTBAR)
  // ------------------------------------------------------------------------
  function makeAxeIcon(hi, mid, lo, wrap) {
    return function (ctx, d) {
      d.line(ctx, 7, 25, 22, 10, '#7f5539', 3);
      d.line(ctx, 7, 24, 21, 10, '#b08968', 1);
      d.poly(ctx, [[15, 7], [25, 6], [26, 17], [17, 15]], mid);
      d.poly(ctx, [[15, 7], [25, 6], [23, 10], [16, 10]], hi);
      d.poly(ctx, [[24, 9], [26, 17], [19, 15]], lo);
      d.px(ctx, 16, 12, 4, 3, wrap || '#d6c3a5');
    };
  }

  function makePickIcon(hi, mid, lo, wrap) {
    return function (ctx, d) {
      d.line(ctx, 7, 25, 22, 10, '#7f5539', 3);
      d.poly(ctx, [[11, 6], [21, 8], [26, 19], [23, 20], [18, 12], [10, 9]], mid);
      d.line(ctx, 11, 6, 21, 8, hi, 2);
      d.line(ctx, 21, 8, 25, 18, lo, 2);
      d.px(ctx, 17, 10, 4, 3, wrap || '#d6c3a5');
    };
  }

  function makeSwordIcon(bladeHi, bladeMid, bladeLo, guardCol, glow) {
    return function (ctx, d) {
      d.line(ctx, 6, 26, 12, 20, '#78350f', 3);
      d.line(ctx, 9, 17, 15, 23, guardCol, 3);
      d.line(ctx, 13, 19, 26, 6, bladeMid, 4);
      d.line(ctx, 13, 18, 25, 6, bladeHi, 2);
      d.line(ctx, 15, 20, 26, 9, bladeLo, 1);
      if (glow) d.sparkle(ctx, 24, 8, glow, '#ffffff');
    };
  }

  function makeCrossbowIcon(hi, mid, lo, boltCol, glow) {
    return function (ctx, d) {
      d.line(ctx, 6, 24, 24, 8, '#7f5539', 3);
      d.line(ctx, 10, 7, 25, 22, mid, 3);
      d.line(ctx, 10, 7, 22, 19, hi, 1);
      d.line(ctx, 10, 7, 11, 19, '#e2e8f0', 1);
      d.line(ctx, 25, 22, 11, 19, '#e2e8f0', 1);
      d.line(ctx, 12, 19, 26, 6, boltCol || '#f8fafc', 2);
      if (glow) d.sparkle(ctx, 25, 7, glow, '#ffffff');
    };
  }

  function makeGunIcon(bodyHi, bodyMid, bodyLo, stockCol, accent, hasScope, glow) {
    return function (ctx, d) {
      d.bevelRect(ctx, 4, 16, 7, 5, stockCol || '#6f4518', d.mixHex(stockCol || '#6f4518', '#ffffff', 0.25), '#2b1808');
      d.bevelRect(ctx, 9, 17, 4, 7, bodyLo, bodyMid, '#0f172a');
      d.bevelRect(ctx, 9, 12, 13, 6, bodyMid, bodyHi, bodyLo);
      d.bevelRect(ctx, 21, 13, 8, 3, bodyLo, '#cbd5e1', '#0f172a');
      if (accent) d.hline(ctx, 11, 14, 9, accent);
      if (hasScope) {
        d.bevelRect(ctx, 12, 8, 9, 3, '#475569', '#cbd5e1', '#0f172a');
        d.dot(ctx, 20, 9, '#38bdf8');
      }
      if (glow) d.sparkle(ctx, 26, 14, glow, '#ffffff');
    };
  }

  // ------------------------------------------------------------------------
  // 2. ĐĂNG KÝ ĐỦ 33 VŨ KHÍ (WEAPONS)
  // ------------------------------------------------------------------------
  const WEAPON_ICONS = {
    fists: function (ctx, d) {
      d.oval(ctx, 16, 17, 9, 8, '#e7b992');
      d.bevelRect(ctx, 8, 12, 16, 10, '#e7b992', '#f7d8bc', '#b8825a');
      d.vline(ctx, 12, 12, 5, '#b8825a');
      d.vline(ctx, 16, 12, 5, '#b8825a');
      d.vline(ctx, 20, 12, 5, '#b8825a');
      d.bevelRect(ctx, 10, 22, 12, 4, '#6d472c', '#946642', '#3d2514');
    },
    stone_axe: makeAxeIcon('#cbd5e1', '#64748b', '#334155', '#d6c3a5'),
    stone_pick: makePickIcon('#cbd5e1', '#64748b', '#334155', '#d6c3a5'),
    bone_spear: function (ctx, d) {
      d.line(ctx, 5, 27, 21, 11, '#7f5539', 3);
      d.poly(ctx, [[19, 13], [27, 5], [22, 15], [17, 10]], '#f5efe1');
      d.px(ctx, 17, 12, 3, 3, '#dc2626');
    },
    spiked_club: function (ctx, d) {
      d.line(ctx, 6, 26, 16, 16, '#7f5539', 3);
      d.oval(ctx, 20, 12, 6, 6, '#5d4037');
      d.oval(ctx, 19, 11, 4, 4, '#8d6e63');
      d.dot(ctx, 16, 6, '#e2e8f0');
      d.dot(ctx, 25, 8, '#e2e8f0');
      d.dot(ctx, 26, 15, '#cbd5e1');
      d.dot(ctx, 21, 18, '#cbd5e1');
    },
    bow: function (ctx, d) {
      d.ring(ctx, 18, 16, 10, 11, '#7f5539', 2);
      d.px(ctx, 4, 4, 14, 24, '#00000000');
      d.line(ctx, 17, 5, 17, 27, '#e2e8f0', 1);
      d.line(ctx, 8, 16, 26, 16, '#d6b48a', 2);
      d.poly(ctx, [[24, 13], [29, 16], [24, 19]], '#cbd5e1');
    },
    blowpipe: function (ctx, d) {
      d.line(ctx, 6, 25, 25, 6, '#588157', 4);
      d.line(ctx, 6, 24, 24, 6, '#a3b18a', 1);
      d.px(ctx, 12, 17, 3, 3, '#d6b48a');
      d.px(ctx, 19, 10, 3, 3, '#d6b48a');
      d.dot(ctx, 26, 6, '#a3e635');
    },
    iron_axe: makeAxeIcon('#f8fafc', '#94a3b8', '#475569', '#b45309'),
    iron_pick: makePickIcon('#f8fafc', '#94a3b8', '#475569', '#b45309'),
    iron_sword: makeSwordIcon('#f8fafc', '#94a3b8', '#475569', '#facc15', null),
    repeat_xbow: makeCrossbowIcon('#e2e8f0', '#64748b', '#334155', '#f8fafc', null),
    harpoon_gun: makeGunIcon('#94a3b8', '#475569', '#1e293b', '#334155', '#facc15', false, '#38bdf8'),
    pistol: function (ctx, d) {
      d.bevelRect(ctx, 9, 16, 5, 9, '#78350f', '#b45309', '#451a03');
      d.bevelRect(ctx, 8, 10, 17, 6, '#64748b', '#cbd5e1', '#334155');
      d.hline(ctx, 10, 12, 13, '#e2e8f0');
    },
    fire_xbow: makeCrossbowIcon('#fdba74', '#ea580c', '#7c2d12', '#fde047', '#fb923c'),
    ice_xbow: makeCrossbowIcon('#e0f2fe', '#0284c7', '#0c4a6e', '#bae6fd', '#5ef2ff'),
    volt_xbow: makeCrossbowIcon('#e9d5ff', '#7e22ce', '#3b0764', '#fef08a', '#c084fc'),
    rifle: makeGunIcon('#94a3b8', '#475569', '#1e293b', '#6f4518', '#cbd5e1', false, null),
    shotgun: makeGunIcon('#cbd5e1', '#64748b', '#334155', '#8c562c', '#b87d4b', false, null),
    sniper: makeGunIcon('#64748b', '#334155', '#0f172a', '#1e293b', '#94a3b8', true, null),
    grenade_launcher: function (ctx, d) {
      d.bevelRect(ctx, 4, 16, 6, 4, '#475569', '#94a3b8', '#1e293b');
      d.oval(ctx, 15, 16, 6, 6, '#475569');
      d.oval(ctx, 14, 15, 3, 3, '#94a3b8');
      d.bevelRect(ctx, 20, 12, 9, 6, '#334155', '#64748b', '#0f172a');
      d.hline(ctx, 21, 14, 7, '#facc15');
    },
    air_tranq: makeGunIcon('#86efac', '#16a34a', '#14532d', '#334155', '#bbf7d0', false, '#4ade80'),
    tranq_rifle: makeGunIcon('#a7f3d0', '#059669', '#064e3b', '#1e293b', '#5eead4', true, '#5eead4'),
    acid_gun: function (ctx, d) {
      makeGunIcon('#bef264', '#65a30d', '#365314', '#1e293b', '#ecfccb', false, '#a3e635')(ctx, d);
      d.oval(ctx, 15, 10, 4, 3, '#a3e635');
      d.dot(ctx, 14, 9, '#ecfccb');
    },
    emp_gun: makeGunIcon('#bae6fd', '#0284c7', '#0c4a6e', '#0f172a', '#5ef2ff', false, '#38bdf8'),
    plasma_sword: makeSwordIcon('#ffffff', '#38bdf8', '#0284c7', '#cbd5e1', '#5ef2ff'),
    plasma_rifle: makeGunIcon('#e0f2fe', '#0369a1', '#082f49', '#0f172a', '#5ef2ff', true, '#5ef2ff'),
    ion_cannon: function (ctx, d) {
      d.bevelRect(ctx, 5, 10, 17, 11, '#7e22ce', '#e9d5ff', '#3b0764');
      d.bevelRect(ctx, 21, 12, 8, 7, '#6b21a8', '#d8b4fe', '#2e1065');
      d.px(ctx, 9, 13, 10, 4, '#5ef2ff');
      d.sparkle(ctx, 26, 15, '#c084fc', '#ffffff');
    },
    boss_arachne_bow: function (ctx, d) {
      d.line(ctx, 12, 5, 22, 16, '#581c87', 3);
      d.line(ctx, 22, 16, 12, 27, '#581c87', 3);
      d.line(ctx, 12, 5, 12, 27, '#f43f5e', 1);
      d.line(ctx, 7, 16, 27, 16, '#fda4af', 2);
      d.sparkle(ctx, 26, 16, '#ff4d8d', '#ffffff');
    },
    boss_wendigo_scythe: function (ctx, d) {
      d.line(ctx, 6, 27, 23, 8, '#64748b', 3);
      d.poly(ctx, [[10, 6], [24, 6], [27, 14], [20, 10], [11, 11]], '#7dd3fc');
      d.hline(ctx, 11, 6, 13, '#ffffff');
      d.sparkle(ctx, 23, 8, '#bae6fd', '#ffffff');
    },
    boss_ignis_cannon: function (ctx, d) {
      d.bevelRect(ctx, 5, 10, 17, 11, '#c2410c', '#fdba74', '#431407');
      d.bevelRect(ctx, 21, 12, 8, 7, '#9a3412', '#fb923c', '#2b0d04');
      d.px(ctx, 9, 14, 11, 3, '#fde047');
      d.sparkle(ctx, 26, 15, '#fb923c', '#ffffff');
    },
    boss_ignis_blade: makeSwordIcon('#fef08a', '#ea580c', '#7c2d12', '#facc15', '#fb923c'),
    boss_leviathan_trident: function (ctx, d) {
      d.line(ctx, 6, 26, 21, 11, '#0284c7', 3);
      d.line(ctx, 16, 9, 25, 5, '#5eead4', 2);
      d.line(ctx, 19, 13, 27, 7, '#ffffff', 2);
      d.line(ctx, 22, 16, 27, 11, '#5eead4', 2);
      d.sparkle(ctx, 25, 7, '#5eead4', '#ffffff');
    },
    boss_aether_railgun: function (ctx, d) {
      d.bevelRect(ctx, 4, 12, 12, 8, '#312e81', '#fef08a', '#1e1b4b');
      d.bevelRect(ctx, 15, 10, 14, 3, '#4f46e5', '#fde047', '#1e1b4b');
      d.bevelRect(ctx, 15, 18, 14, 3, '#4f46e5', '#fde047', '#1e1b4b');
      d.hline(ctx, 14, 15, 15, '#38f9ff');
      d.sparkle(ctx, 27, 15, '#38f9ff', '#ffffff');
    }
  };

  // Sửa bow không dùng màu trong suốt #00000000
  WEAPON_ICONS.bow = function (ctx, d) {
    d.line(ctx, 13, 5, 22, 11, '#7f5539', 3);
    d.line(ctx, 22, 11, 22, 21, '#7f5539', 3);
    d.line(ctx, 22, 21, 13, 27, '#7f5539', 3);
    d.line(ctx, 13, 5, 13, 27, '#e2e8f0', 1);
    d.line(ctx, 7, 16, 26, 16, '#d6b48a', 2);
    d.poly(ctx, [[24, 13], [29, 16], [24, 19]], '#cbd5e1');
  };

  // ------------------------------------------------------------------------
  // 3. 11 BỘ GIÁP + 66 ICON MẢNH GIÁP RỜI (head, chest, hands, legs, feet, offhand)
  // ------------------------------------------------------------------------
  const ARMOR_PALS = {
    armor_cloth:     { hi: '#f3e5c8', mid: '#d4be96', lo: '#9e8760', trim: '#b8965d', glow: null },
    armor_hide:      { hi: '#b87d4b', mid: '#8c562c', lo: '#573318', trim: '#e6dcc5', glow: null },
    armor_fur:       { hi: '#e7e2d8', mid: '#8f8274', lo: '#574e45', trim: '#f7f3eb', glow: null },
    armor_chitin:    { hi: '#3da89c', mid: '#1f756b', lo: '#10453f', trim: '#9de8d8', glow: '#5ef2c8' },
    diving_suit:     { hi: '#64748b', mid: '#334155', lo: '#1e293b', trim: '#facc15', glow: '#38bdf8' },
    armor_steel:     { hi: '#cbd5e1', mid: '#8391a1', lo: '#475569', trim: '#dc2626', glow: null },
    armor_quantum:   { hi: '#cbd5e1', mid: '#475569', lo: '#1e293b', trim: '#38bdf8', glow: '#5ef2ff' },
    armor_arachne:   { hi: '#6d28d9', mid: '#3b0764', lo: '#1e0333', trim: '#f43f5e', glow: '#ff4d8d' },
    armor_wendigo:   { hi: '#e0f2fe', mid: '#64748b', lo: '#1e293b', trim: '#f1f5f9', glow: '#7dd3fc' },
    armor_leviathan: { hi: '#38bdf8', mid: '#0c4a6e', lo: '#082f49', trim: '#2dd4bf', glow: '#5eead4' },
    armor_aether:    { hi: '#fef08a', mid: '#312e81', lo: '#1e1b4b', trim: '#facc15', glow: '#38f9ff' }
  };

  function drawSlotHead(p) {
    return function (ctx, d) {
      d.oval(ctx, 16, 16, 10, 9, p.mid);
      d.oval(ctx, 15, 13, 8, 6, p.hi);
      d.bevelRect(ctx, 7, 17, 18, 7, p.mid, p.hi, p.lo);
      d.px(ctx, 10, 16, 12, 4, '#0f172a');
      d.hline(ctx, 11, 17, 10, p.glow || p.trim);
      d.hline(ctx, 9, 11, 14, p.trim);
      if (p.glow) d.sparkle(ctx, 16, 9, p.glow, '#ffffff');
    };
  }

  function drawSlotChest(p) {
    return function (ctx, d) {
      // Đệm vai & thân giáp ngực
      d.bevelRect(ctx, 5, 8, 6, 7, p.mid, p.hi, p.lo);
      d.bevelRect(ctx, 21, 8, 6, 7, p.mid, p.hi, p.lo);
      d.bevelRect(ctx, 9, 7, 14, 18, p.mid, p.hi, p.lo);
      d.hline(ctx, 10, 12, 12, p.trim);
      d.hline(ctx, 9, 21, 14, p.lo);
      if (p.glow) {
        d.px(ctx, 14, 13, 4, 5, p.glow);
        d.sparkle(ctx, 16, 15, p.glow, '#ffffff');
      } else {
        d.px(ctx, 14, 20, 4, 3, p.trim);
      }
    };
  }

  function drawSlotHands(p) {
    return function (ctx, d) {
      d.bevelRect(ctx, 7, 10, 8, 14, p.mid, p.hi, p.lo);
      d.bevelRect(ctx, 17, 10, 8, 14, p.mid, p.hi, p.lo);
      d.hline(ctx, 7, 19, 8, p.trim);
      d.hline(ctx, 17, 19, 8, p.trim);
      if (p.glow) {
        d.dot(ctx, 10, 14, p.glow);
        d.dot(ctx, 20, 14, p.glow);
      }
    };
  }

  function drawSlotLegs(p) {
    return function (ctx, d) {
      d.bevelRect(ctx, 8, 7, 16, 5, p.trim, p.hi, p.lo);
      d.bevelRect(ctx, 8, 12, 7, 14, p.mid, p.hi, p.lo);
      d.bevelRect(ctx, 17, 12, 7, 14, p.mid, p.hi, p.lo);
      d.hline(ctx, 9, 17, 5, p.hi);
      d.hline(ctx, 18, 17, 5, p.hi);
      if (p.glow) {
        d.dot(ctx, 11, 18, p.glow);
        d.dot(ctx, 20, 18, p.glow);
      }
    };
  }

  function drawSlotFeet(p) {
    return function (ctx, d) {
      d.bevelRect(ctx, 6, 10, 7, 13, p.mid, p.hi, p.lo);
      d.bevelRect(ctx, 6, 20, 10, 5, p.lo, p.mid, '#0f172a');
      d.bevelRect(ctx, 17, 10, 7, 13, p.mid, p.hi, p.lo);
      d.bevelRect(ctx, 17, 20, 10, 5, p.lo, p.mid, '#0f172a');
      d.hline(ctx, 6, 12, 7, p.trim);
      d.hline(ctx, 17, 12, 7, p.trim);
    };
  }

  function drawSlotOffhand(p) {
    return function (ctx, d) {
      d.poly(ctx, [[16, 5], [26, 9], [24, 21], [16, 27], [8, 21], [6, 9]], p.mid);
      d.poly(ctx, [[16, 5], [16, 27], [8, 21], [6, 9]], p.hi);
      d.poly(ctx, [[16, 8], [22, 11], [20, 19], [16, 23], [12, 19], [10, 11]], p.lo);
      d.vline(ctx, 16, 9, 13, p.glow || p.trim);
      d.hline(ctx, 11, 14, 10, p.trim);
      if (p.glow) d.sparkle(ctx, 16, 14, p.glow, '#ffffff');
    };
  }

  const ARMOR_ICONS = {};
  const armorIds = Object.keys(ARMOR_PALS);
  for (let i = 0; i < armorIds.length; i++) {
    const id = armorIds[i];
    const p = ARMOR_PALS[id];
    // Icon đại diện cả bộ giáp (tương thích 100% chế tạo & UI cũ)
    ARMOR_ICONS[id] = drawSlotChest(p);
    // 6 Icon mảnh giáp rời độc lập chuẩn ARK
    ARMOR_ICONS[id + '_head'] = drawSlotHead(p);
    ARMOR_ICONS[id + '_chest'] = drawSlotChest(p);
    ARMOR_ICONS[id + '_hands'] = drawSlotHands(p);
    ARMOR_ICONS[id + '_legs'] = drawSlotLegs(p);
    ARMOR_ICONS[id + '_feet'] = drawSlotFeet(p);
    ARMOR_ICONS[id + '_offhand'] = drawSlotOffhand(p);
  }

  E.registerBatch(WEAPON_ICONS);
  E.registerBatch(ARMOR_ICONS);

  // 3 Icon bẫy/trói HD Pixel Art (v2.2.14)
  E.register('bola', function (ctx, d) {
    // 3 dây thừng xoắn nối từ nút buộc trung tâm ra 3 góc
    d.line(ctx, 16, 16, 16, 7, '#8f6234', 2);
    d.line(ctx, 16, 16, 16, 7, '#d9b57e', 1);
    d.line(ctx, 16, 16, 7, 23, '#8f6234', 2);
    d.line(ctx, 16, 16, 7, 23, '#e8c896', 1);
    d.line(ctx, 16, 16, 25, 23, '#8f6234', 2);
    d.line(ctx, 16, 16, 25, 23, '#d9b57e', 1);
    // Nút buộc da ở tâm
    d.oval(ctx, 16, 16, 3, 3, '#5c3a1e');
    d.dot(ctx, 15, 15, '#c99c63');
    // 3 quả tạ đá tròn xám đậm
    [[16, 6], [7, 24], [25, 24]].forEach(function (pt) {
      d.oval(ctx, pt[0], pt[1], 4, 4, '#334155');
      d.oval(ctx, pt[0], pt[1] - 1, 3, 3, '#64748b');
      d.dot(ctx, pt[0] - 1, pt[1] - 2, '#cbd5e1');
    });
  });

  E.register('net_medium', function (ctx, d) {
    // Khung hình thoi dây sợi đay
    d.line(ctx, 16, 4, 28, 16, '#a17a45', 2);
    d.line(ctx, 28, 16, 16, 28, '#a17a45', 2);
    d.line(ctx, 16, 28, 4, 16, '#a17a45', 2);
    d.line(ctx, 4, 16, 16, 4, '#a17a45', 2);
    // Lưới mắt cáo đan chéo
    d.line(ctx, 12, 8, 24, 20, '#d6b27c', 1);
    d.line(ctx, 8, 12, 20, 24, '#d6b27c', 1);
    d.line(ctx, 20, 8, 8, 20, '#d6b27c', 1);
    d.line(ctx, 24, 12, 12, 24, '#d6b27c', 1);
    d.line(ctx, 16, 6, 16, 26, '#e8c896', 1);
    d.line(ctx, 6, 16, 26, 16, '#e8c896', 1);
    // 4 quả nặng chì ở 4 góc
    [[16, 4], [28, 16], [16, 28], [4, 16]].forEach(function (pt) {
      d.oval(ctx, pt[0], pt[1], 2.4, 2.4, '#334155');
      d.dot(ctx, pt[0] - 1, pt[1] - 1, '#94a3b8');
    });
  });

  E.register('net_large', function (ctx, d) {
    // Khung lưới cáp hợp kim ánh cyan
    d.line(ctx, 16, 4, 28, 16, '#0284c7', 2);
    d.line(ctx, 28, 16, 16, 28, '#0284c7', 2);
    d.line(ctx, 16, 28, 4, 16, '#0284c7', 2);
    d.line(ctx, 4, 16, 16, 4, '#0284c7', 2);
    // Mắt lưới năng lượng cyan đan chéo
    d.line(ctx, 12, 8, 24, 20, '#38f9ff', 1);
    d.line(ctx, 8, 12, 20, 24, '#38f9ff', 1);
    d.line(ctx, 20, 8, 8, 20, '#38f9ff', 1);
    d.line(ctx, 24, 12, 12, 24, '#38f9ff', 1);
    d.line(ctx, 16, 6, 16, 26, '#bae6fd', 1);
    d.line(ctx, 6, 16, 26, 16, '#bae6fd', 1);
    // 4 lõi khóa năng lượng ở 4 góc
    [[16, 4], [28, 16], [16, 28], [4, 16]].forEach(function (pt) {
      d.oval(ctx, pt[0], pt[1], 2.6, 2.6, '#1e293b');
      d.oval(ctx, pt[0], pt[1], 1.6, 1.6, '#38f9ff');
      d.dot(ctx, pt[0], pt[1], '#ffffff');
    });
    d.sparkle(ctx, 16, 16, '#38f9ff', '#ffffff');
  }, { glow: '#38f9ff' });

  // Gắn ánh sáng phát quang pixel cho vũ khí & giáp năng lượng/boss
  const GLOW_IDS = [
    'fire_xbow', 'ice_xbow', 'volt_xbow', 'emp_gun', 'plasma_sword', 'plasma_rifle', 'ion_cannon',
    'boss_arachne_bow', 'boss_wendigo_scythe', 'boss_ignis_cannon', 'boss_ignis_blade',
    'boss_leviathan_trident', 'boss_aether_railgun',
    'armor_quantum', 'armor_arachne', 'armor_wendigo', 'armor_leviathan', 'armor_aether',
    'net_large'
  ];
  const GLOW_ARMOR_SETS = ['armor_quantum', 'armor_arachne', 'armor_wendigo', 'armor_leviathan', 'armor_aether'];
  for (let i = 0; i < GLOW_ARMOR_SETS.length; i++) {
    const sid = GLOW_ARMOR_SETS[i];
    ['head', 'chest', 'legs', 'hands', 'feet'].forEach(function (sl) {
      GLOW_IDS.push(sid + '_' + sl);
    });
  }
  for (let i = 0; i < GLOW_IDS.length; i++) {
    const id = GLOW_IDS[i];
    const baseSetId = id.replace(/_(head|chest|legs|hands|feet)$/, '');
    if (E._registry[id]) {
      E._registry[id].meta.glow = (ARMOR_PALS[baseSetId] && ARMOR_PALS[baseSetId].glow) || '#38f9ff';
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);



