/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — HD 32x32 ITEM ICONS (1/2): 88 ITEMS + 5 BIẾN THỂ
 * Đường dẫn: data/models/icons_resources_consumables.js (v1.8.9)
 * --------------------------------------------------------------------------
 * Phủ 100% toàn bộ 88 ID trong data/items.js (ITEMS) + 5 biến thể đặc biệt:
 *  - 41 Tài nguyên & Khoáng sản
 *  - 14 Thực phẩm, Trứng, Kibble (+ 4 biến thể trứng thụ tinh `egg_*_fert`)
 *  - 16 Thuốc & Vật phẩm tiện ích (+ `cryopod_filled`)
 *  -  6 Đạn dược & Bình năng lượng
 *  -  4 Yên cưỡi (`saddle_*`)
 *  -  7 Ấn cổ (`seal_*`) & `boss_tribute`
 * Chuẩn HD Pixel Art 32x32, 3 sắc độ thể tích, viền 1px, 0% ctx.shadowBlur.
 * ========================================================================== */
(function (global) {
  'use strict';

  const E = global.KNG && global.KNG.ItemIcons;
  if (!E) {
    console.warn('[icons_resources_consumables] Load item_icon_engine.js first!');
    return;
  }

  // ------------------------------------------------------------------------
  // 1. CÁC MẪU VẼ PIXEL ART 32x32 THEO NHÓM VẬT PHẨM
  // ------------------------------------------------------------------------
  function makeLog(cHi, cMid, cLo, ringCol, hasMoss) {
    return function (ctx, d) {
      d.bevelRect(ctx, 5, 11, 20, 11, cMid, cHi, cLo);
      d.hline(ctx, 7, 14, 14, cLo);
      d.hline(ctx, 8, 18, 13, cHi);
      // Mặt cắt vân gỗ bên phải
      d.oval(ctx, 24, 16, 4, 5, ringCol);
      d.oval(ctx, 24, 16, 2, 3, cMid);
      d.dot(ctx, 24, 16, cLo);
      if (hasMoss) {
        d.px(ctx, 8, 10, 6, 2, '#4ade80');
        d.px(ctx, 11, 9, 3, 2, '#86efac');
      }
    };
  }

  function makeRock(cHi, cMid, cLo, speckCol, shape) {
    return function (ctx, d) {
      if (shape === 'sharp') {
        d.poly(ctx, [[6, 23], [9, 10], [17, 6], [25, 13], [26, 23], [16, 26]], cMid);
        d.poly(ctx, [[9, 10], [17, 6], [21, 13], [13, 15]], cHi);
        d.poly(ctx, [[16, 26], [26, 23], [22, 16], [14, 21]], cLo);
      } else {
        d.oval(ctx, 16, 17, 10, 8, cMid);
        d.oval(ctx, 14, 14, 7, 5, cHi);
        d.oval(ctx, 19, 20, 7, 4, cLo);
      }
      if (speckCol) {
        d.px(ctx, 11, 14, 3, 2, speckCol);
        d.px(ctx, 18, 12, 3, 3, speckCol);
        d.px(ctx, 15, 20, 4, 2, speckCol);
        d.dot(ctx, 19, 13, '#ffffff');
      }
    };
  }

  function makeCrystal(cHi, cMid, cLo, core) {
    return function (ctx, d) {
      // Khối tinh thể chính ở giữa
      d.poly(ctx, [[16, 4], [22, 12], [20, 26], [12, 26], [10, 12]], cMid);
      d.poly(ctx, [[16, 4], [16, 26], [12, 26], [10, 12]], cHi);
      d.poly(ctx, [[16, 4], [22, 12], [20, 26], [16, 26]], cLo);
      // Nhánh phụ trái & phải
      d.poly(ctx, [[7, 13], [11, 18], [11, 25], [6, 24]], cMid);
      d.poly(ctx, [[25, 12], [27, 23], [21, 25], [21, 17]], cLo);
      d.vline(ctx, 15, 7, 14, core || '#ffffff');
      d.sparkle(ctx, 15, 8, cHi, '#ffffff');
    };
  }

  function makeIngot(cHi, cMid, cLo, sheen) {
    return function (ctx, d) {
      d.poly(ctx, [[5, 20], [10, 10], [24, 10], [27, 20]], cMid);
      d.poly(ctx, [[10, 10], [24, 10], [21, 14], [9, 14]], cHi);
      d.poly(ctx, [[5, 20], [27, 20], [25, 24], [7, 24]], cLo);
      d.line(ctx, 12, 11, 16, 13, sheen || '#ffffff', 1);
    };
  }

  function makeHide(cHi, cMid, cLo, isFur) {
    return function (ctx, d) {
      d.poly(ctx, [[7, 7], [16, 9], [25, 7], [23, 16], [26, 25], [16, 23], [6, 25], [9, 16]], cMid);
      d.oval(ctx, 15, 14, 6, 5, cHi);
      d.hline(ctx, 9, 22, 14, cLo);
      if (isFur) {
        d.dither(ctx, 8, 9, 16, 14, cHi, 0);
        d.dither(ctx, 10, 15, 12, 8, cLo, 1);
      }
    };
  }

  function makeEgg(cHi, cMid, cLo, spotCol, isFertDefault) {
    return function (ctx, d, opts) {
      const fert = isFertDefault || !!(opts && opts.fertilized);
      d.oval(ctx, 16, 17, 8, 10, cMid);
      d.oval(ctx, 14, 14, 5, 7, cHi);
      d.oval(ctx, 18, 21, 6, 5, cLo);
      if (spotCol) {
        d.oval(ctx, 13, 18, 2, 2, spotCol);
        d.oval(ctx, 19, 14, 2, 1, spotCol);
        d.dot(ctx, 17, 22, spotCol);
      }
      d.dot(ctx, 13, 11, '#ffffff');
      if (fert) {
        d.ring(ctx, 16, 17, 10, 12, '#fb7185', 1);
        d.sparkle(ctx, 23, 8, '#fda4af', '#ffffff');
      }
    };
  }

  function makeKibble(bowlCol, fillHi, fillMid, fillLo, gemCol) {
    return function (ctx, d) {
      // Bát đựng kibble
      d.oval(ctx, 16, 22, 10, 5, d.shade(bowlCol, 0.72));
      d.bevelRect(ctx, 6, 17, 20, 6, bowlCol, d.mixHex(bowlCol, '#ffffff', 0.25), d.shade(bowlCol, 0.55));
      // Viên kibble xếp đầy
      d.oval(ctx, 16, 15, 8, 5, fillMid);
      d.oval(ctx, 13, 13, 3, 2, fillHi);
      d.oval(ctx, 18, 14, 3, 2, fillHi);
      d.oval(ctx, 15, 16, 4, 2, fillLo);
      if (gemCol) d.sparkle(ctx, 16, 9, gemCol, '#ffffff');
    };
  }

  function makePotion(liqHi, liqMid, liqLo, bottleStyle) {
    return function (ctx, d) {
      // Nút gỗ & cổ lọ
      d.bevelRect(ctx, 13, 4, 6, 3, '#a47148', '#d4a373', '#5c3b21');
      d.bevelRect(ctx, 12, 7, 8, 4, '#cbd5e1', '#f8fafc', '#64748b');
      // Thân lọ thủy tinh
      if (bottleStyle === 'square') {
        d.bevelRect(ctx, 8, 11, 16, 15, liqMid, liqHi, liqLo);
      } else {
        d.oval(ctx, 16, 19, 9, 8, liqMid);
        d.oval(ctx, 14, 17, 5, 5, liqHi);
        d.oval(ctx, 18, 22, 6, 4, liqLo);
      }
      // Phản quang thủy tinh
      d.vline(ctx, 11, 15, 6, '#ffffff');
      d.dot(ctx, 12, 14, '#e0f2fe');
    };
  }

  function makeCell(bodyCol, coreHi, coreMid) {
    return function (ctx, d) {
      d.bevelRect(ctx, 9, 5, 14, 22, bodyCol, d.mixHex(bodyCol, '#ffffff', 0.28), d.shade(bodyCol, 0.55));
      d.bevelRect(ctx, 12, 3, 8, 3, '#cbd5e1', '#f8fafc', '#475569');
      d.bevelRect(ctx, 11, 9, 10, 14, coreMid, coreHi, d.shade(coreMid, 0.6));
      d.vline(ctx, 15, 10, 12, '#ffffff');
      d.hline(ctx, 9, 15, 14, '#1e293b');
    };
  }

  function makeSaddle(cHi, cMid, cLo, trimCol, badgeType) {
    return function (ctx, d) {
      d.poly(ctx, [[5, 18], [9, 10], [23, 10], [27, 18], [24, 25], [8, 25]], cMid);
      d.poly(ctx, [[9, 10], [23, 10], [21, 15], [11, 15]], cHi);
      d.hline(ctx, 8, 23, 16, cLo);
      d.bevelRect(ctx, 11, 13, 10, 6, trimCol, d.mixHex(trimCol, '#ffffff', 0.3), d.shade(trimCol, 0.6));
      // Bàn đạp yên
      d.vline(ctx, 16, 19, 6, '#94a3b8');
      d.hline(ctx, 14, 25, 5, '#cbd5e1');
      if (badgeType === 'wing') {
        d.poly(ctx, [[3, 12], [9, 10], [8, 16]], '#e0f2fe');
        d.poly(ctx, [[29, 12], [23, 10], [24, 16]], '#e0f2fe');
      } else if (badgeType === 'fin') {
        d.poly(ctx, [[16, 5], [20, 11], [12, 11]], '#38bdf8');
      } else if (badgeType === 'tek') {
        d.sparkle(ctx, 16, 15, '#38f9ff', '#ffffff');
      }
    };
  }

  function makeSeal(ringCol, coreHi, coreMid, coreLo) {
    return function (ctx, d) {
      d.oval(ctx, 16, 16, 12, 12, d.shade(ringCol, 0.65));
      d.oval(ctx, 16, 16, 10, 10, ringCol);
      d.oval(ctx, 16, 16, 7, 7, coreLo);
      d.oval(ctx, 16, 16, 5, 5, coreMid);
      d.oval(ctx, 15, 15, 3, 3, coreHi);
      d.sparkle(ctx, 16, 16, coreHi, '#ffffff');
    };
  }

  // ------------------------------------------------------------------------
  // 2. BẢNG ĐĂNG KÝ ĐẦY ĐỦ 88 ITEMS + 5 BIẾN THỂ
  // ------------------------------------------------------------------------
  const ICONS = {
    // --- 41 TÀI NGUYÊN & KHOÁNG SẢN ---
    wood: makeLog('#b08968', '#7f5539', '#4a2e19', '#e6ccb2', false),
    ancient_wood: makeLog('#7c4d3a', '#4a2518', '#29120b', '#c49a6c', true),
    bamboo: function (ctx, d) {
      for (let i = 0; i < 3; i++) {
        const x = 8 + i * 6;
        d.bevelRect(ctx, x, 5 + (i % 2), 4, 21, '#65a30d', '#bef264', '#365314');
        d.hline(ctx, x, 12, 4, '#ecfccb');
        d.hline(ctx, x, 19, 4, '#ecfccb');
      }
    },
    fiber: function (ctx, d) {
      d.line(ctx, 7, 23, 24, 9, '#84cc16', 2);
      d.line(ctx, 8, 19, 25, 13, '#4ade80', 2);
      d.line(ctx, 9, 25, 22, 18, '#22c55e', 2);
      d.bevelRect(ctx, 13, 14, 5, 5, '#d97706', '#fde047', '#78350f');
    },
    thatch: function (ctx, d) {
      d.line(ctx, 6, 22, 24, 10, '#eab308', 2);
      d.line(ctx, 8, 25, 26, 14, '#ca8a04', 2);
      d.line(ctx, 7, 16, 25, 19, '#fde047', 2);
      d.bevelRect(ctx, 13, 14, 5, 4, '#92400e', '#d97706', '#451a03');
    },
    seed: function (ctx, d) {
      d.oval(ctx, 12, 18, 4, 5, '#a16207');
      d.oval(ctx, 20, 15, 4, 5, '#ca8a04');
      d.oval(ctx, 16, 22, 4, 4, '#854d0e');
      d.dot(ctx, 11, 16, '#fef08a');
      d.dot(ctx, 19, 13, '#fef08a');
    },
    resin: function (ctx, d) {
      d.poly(ctx, [[16, 5], [23, 16], [22, 24], [16, 27], [10, 24], [9, 16]], '#f59e0b');
      d.oval(ctx, 15, 18, 5, 6, '#fbbf24');
      d.oval(ctx, 13, 15, 2, 3, '#fef9c3');
    },
    stone: makeRock('#cbd5e1', '#64748b', '#334155', null, 'round'),
    flint: makeRock('#94a3b8', '#475569', '#1e293b', '#e2e8f0', 'sharp'),
    limestone: makeRock('#f1f5f9', '#cbd5e1', '#94a3b8', '#ffffff', 'round'),
    granite: makeRock('#a8a29e', '#57534e', '#292524', '#fca5a5', 'sharp'),
    obsidian: makeRock('#6d28d9', '#1e1b4b', '#090714', '#c4b5fd', 'sharp'),
    iron_ore: makeRock('#94a3b8', '#475569', '#1e293b', '#fdba74', 'round'),
    iron_ingot: makeIngot('#f1f5f9', '#94a3b8', '#475569', '#ffffff'),
    gold_ore: makeRock('#94a3b8', '#475569', '#1e293b', '#facc15', 'round'),
    crystal: makeCrystal('#e0f2fe', '#7dd3fc', '#0284c7', '#ffffff'),
    red_crystal: makeCrystal('#fecaca', '#f87171', '#b91c1c', '#fff1f2'),
    blue_crystal: makeCrystal('#bae6fd', '#38bdf8', '#0369a1', '#f0f9ff'),
    amber: function (ctx, d) {
      d.oval(ctx, 16, 16, 9, 11, '#d97706');
      d.oval(ctx, 14, 13, 6, 7, '#fbbf24');
      d.px(ctx, 15, 15, 3, 4, '#451a03'); // Hóa thạch nhỏ bên trong
      d.dot(ctx, 12, 10, '#fef9c3');
    },
    hide: makeHide('#c68b59', '#8c562c', '#4f2d14', false),
    fur: makeHide('#e7e5e4', '#a8a29e', '#57534e', true),
    feather: function (ctx, d) {
      d.line(ctx, 7, 25, 25, 7, '#f8fafc', 1);
      d.poly(ctx, [[10, 20], [16, 8], [24, 7], [22, 16], [13, 22]], '#38bdf8');
      d.poly(ctx, [[12, 18], [16, 9], [23, 8], [18, 15]], '#bae6fd');
    },
    bone: function (ctx, d) {
      d.line(ctx, 9, 23, 23, 9, '#f5efe1', 4);
      d.oval(ctx, 8, 22, 3, 3, '#e0d6bf');
      d.oval(ctx, 10, 24, 3, 3, '#f5efe1');
      d.oval(ctx, 22, 8, 3, 3, '#e0d6bf');
      d.oval(ctx, 24, 10, 3, 3, '#f5efe1');
    },
    ancient_horn: function (ctx, d) {
      d.poly(ctx, [[7, 24], [12, 14], [22, 6], [26, 7], [19, 18], [11, 26]], '#e5d5b5');
      d.poly(ctx, [[12, 14], [22, 6], [24, 8], [15, 16]], '#fffbeb');
      d.hline(ctx, 9, 21, 5, '#a89f8c');
      d.hline(ctx, 12, 17, 5, '#a89f8c');
    },
    chitin: function (ctx, d) {
      d.oval(ctx, 16, 17, 10, 9, '#1f756b');
      d.oval(ctx, 15, 14, 7, 5, '#3da89c');
      d.hline(ctx, 8, 17, 16, '#10453f');
      d.hline(ctx, 9, 21, 14, '#10453f');
      d.dot(ctx, 12, 12, '#99f6e4');
    },
    pearl: function (ctx, d) {
      d.oval(ctx, 16, 16, 9, 9, '#e2e8f0');
      d.oval(ctx, 14, 13, 6, 6, '#f8fafc');
      d.oval(ctx, 12, 11, 2, 2, '#ffffff');
    },
    black_pearl: function (ctx, d) {
      d.oval(ctx, 16, 16, 9, 9, '#1e1b4b');
      d.oval(ctx, 14, 13, 6, 6, '#4338ca');
      d.oval(ctx, 12, 11, 2, 2, '#c4b5fd');
    },
    shell: function (ctx, d) {
      d.oval(ctx, 16, 18, 10, 8, '#fda4af');
      d.oval(ctx, 16, 15, 8, 6, '#ffe4e6');
      d.vline(ctx, 12, 11, 12, '#fb7185');
      d.vline(ctx, 16, 10, 14, '#fb7185');
      d.vline(ctx, 20, 11, 12, '#fb7185');
    },
    ice_crystal: makeCrystal('#f0f9ff', '#38bdf8', '#0284c7', '#ffffff'),
    lava_stone: makeRock('#fb923c', '#44403c', '#1c1917', '#fde047', 'sharp'),
    sulfur: makeRock('#fef08a', '#eab308', '#a16207', '#fef9c3', 'round'),
    venom: makePotion('#bef264', '#65a30d', '#365314', 'round'),
    venom_fang: function (ctx, d) {
      d.poly(ctx, [[10, 6], [19, 6], [22, 16], [14, 27], [12, 17]], '#f5efe1');
      d.poly(ctx, [[14, 27], [17, 19], [13, 19]], '#84cc16');
      d.dot(ctx, 14, 25, '#bef264');
    },
    acid_gland: function (ctx, d) {
      d.oval(ctx, 16, 17, 9, 8, '#4d7c0f');
      d.oval(ctx, 14, 14, 6, 5, '#a3e635');
      d.oval(ctx, 19, 19, 3, 3, '#ecfccb');
    },
    oil: function (ctx, d) {
      d.poly(ctx, [[16, 5], [24, 17], [22, 25], [16, 27], [10, 25], [8, 17]], '#1e293b');
      d.oval(ctx, 14, 17, 4, 5, '#334155');
      d.vline(ctx, 12, 14, 5, '#94a3b8');
    },
    alloy: makeIngot('#bae6fd', '#64748b', '#1e293b', '#38bdf8'),
    chip: function (ctx, d) {
      d.bevelRect(ctx, 7, 7, 18, 18, '#065f46', '#10b981', '#022c22');
      d.bevelRect(ctx, 11, 11, 10, 10, '#1e293b', '#475569', '#0f172a');
      for (let i = 0; i < 4; i++) {
        d.px(ctx, 9 + i * 4, 4, 2, 3, '#facc15');
        d.px(ctx, 9 + i * 4, 25, 2, 3, '#facc15');
      }
      d.dot(ctx, 15, 15, '#38f9ff');
    },
    optic_wire: function (ctx, d) {
      d.ring(ctx, 16, 16, 9, 9, '#0284c7', 3);
      d.ring(ctx, 16, 16, 8, 8, '#38f9ff', 1);
      d.px(ctx, 22, 20, 5, 4, '#facc15');
    },
    energy_core: function (ctx, d) {
      d.oval(ctx, 16, 16, 10, 10, '#1e1b4b');
      d.ring(ctx, 16, 16, 10, 10, '#94a3b8', 2);
      d.oval(ctx, 16, 16, 6, 6, '#0284c7');
      d.oval(ctx, 16, 16, 4, 4, '#38f9ff');
      d.sparkle(ctx, 16, 16, '#ffffff', '#ffffff');
    },
    element_crystal: makeCrystal('#f5d0fe', '#c084fc', '#581c87', '#38f9ff'),
    tech_scrap: function (ctx, d) {
      d.bevelRect(ctx, 6, 10, 14, 12, '#64748b', '#cbd5e1', '#334155');
      d.ring(ctx, 20, 17, 6, 6, '#94a3b8', 2);
      d.dot(ctx, 10, 14, '#facc15');
    },
    charcoal: function (ctx, d) {
      d.poly(ctx, [[7, 22], [9, 10], [18, 7], [25, 13], [24, 24], [14, 26]], '#1e2028');
      d.poly(ctx, [[9, 10], [18, 7], [20, 14], [12, 16]], '#383d4d');
      d.poly(ctx, [[14, 26], [24, 24], [21, 17], [13, 21]], '#11131a');
      d.px(ctx, 11, 21, 4, 2, '#ea580c');
      d.dot(ctx, 12, 21, '#fdba74');
      d.dot(ctx, 18, 12, '#64748b');
    },
    glass: function (ctx, d) {
      d.bevelRect(ctx, 6, 6, 20, 20, '#0284c7', '#bae6fd', '#0369a1');
      d.px(ctx, 8, 8, 16, 16, '#38bdf8');
      d.px(ctx, 9, 9, 14, 14, '#7dd3fc');
      d.line(ctx, 9, 20, 20, 9, '#e0f2fe', 2);
      d.line(ctx, 11, 23, 23, 11, '#ffffff', 1);
      d.dot(ctx, 10, 10, '#ffffff');
    },
    gasoline: function (ctx, d) {
      d.bevelRect(ctx, 8, 9, 16, 18, '#b91c1c', '#ef4444', '#7f1d1d');
      d.bevelRect(ctx, 19, 5, 5, 5, '#ca8a04', '#facc15', '#713f12');
      d.px(ctx, 9, 6, 7, 3, '#991b1b');
      d.px(ctx, 11, 8, 3, 2, '#1f2937');
      d.line(ctx, 12, 14, 20, 22, '#7f1d1d', 1);
      d.line(ctx, 20, 14, 12, 22, '#7f1d1d', 1);
      d.vline(ctx, 10, 12, 10, '#fca5a5');
    },
    gunpowder: function (ctx, d) {
      d.poly(ctx, [[5, 25], [10, 14], [16, 9], [22, 14], [27, 25]], '#334155');
      d.poly(ctx, [[10, 14], [16, 9], [16, 25], [5, 25]], '#475569');
      d.poly(ctx, [[16, 9], [22, 14], [27, 25], [16, 25]], '#1e293b');
      d.dot(ctx, 13, 18, '#facc15');
      d.dot(ctx, 18, 16, '#fde047');
      d.dot(ctx, 21, 22, '#eab308');
      d.dot(ctx, 10, 22, '#94a3b8');
      d.dot(ctx, 16, 13, '#cbd5e1');
    },
    field_smelter: function (ctx, d) {
      d.bevelRect(ctx, 6, 14, 16, 14, '#475569', '#94a3b8', '#1e293b');
      d.bevelRect(ctx, 18, 5, 7, 13, '#475569', '#94a3b8', '#1e293b');
      d.px(ctx, 17, 4, 9, 2, '#334155');
      d.px(ctx, 10, 19, 8, 8, '#1a0a04');
      d.px(ctx, 11, 21, 6, 6, '#ea580c');
      d.px(ctx, 12, 23, 4, 4, '#facc15');
      d.px(ctx, 20, 2, 3, 2, '#94a3b8');
    },
    field_workbench: function (ctx, d) {
      d.bevelRect(ctx, 4, 14, 24, 5, '#7f5539', '#b08968', '#4a2e19');
      d.px(ctx, 6, 19, 4, 9, '#5c3820');
      d.px(ctx, 22, 19, 4, 9, '#5c3820');
      d.px(ctx, 8, 9, 8, 5, '#cbd5e1');
      d.px(ctx, 10, 11, 4, 3, '#64748b');
      d.line(ctx, 19, 8, 25, 13, '#e2e8f0', 2);
      d.px(ctx, 24, 7, 3, 3, '#92400e');
    },
    field_mortar: function (ctx, d) {
      d.oval(ctx, 14, 20, 9, 6, '#475569');
      d.oval(ctx, 14, 16, 8, 4, '#64748b');
      d.oval(ctx, 14, 16, 5, 2, '#1e293b');
      d.line(ctx, 14, 16, 20, 7, '#a47148', 3);
      d.dot(ctx, 20, 7, '#d4a373');
      d.oval(ctx, 24, 21, 4, 4, '#22c55e');
      d.dot(ctx, 23, 19, '#bbf7d0');
    },

    // --- 14 THỰC PHẨM, TRỨNG & KIBBLE (+ 4 TRỨNG THỤ TINH) ---
    berry: function (ctx, d) {
      d.oval(ctx, 12, 19, 5, 5, '#be123c');
      d.oval(ctx, 20, 19, 5, 5, '#e11d48');
      d.oval(ctx, 16, 14, 5, 5, '#f43f5e');
      d.dot(ctx, 14, 12, '#ffe4e6');
      d.px(ctx, 14, 7, 5, 3, '#22c55e');
    },
    meat: function (ctx, d) {
      d.oval(ctx, 16, 17, 10, 8, '#dc2626');
      d.oval(ctx, 15, 15, 7, 5, '#f87171');
      d.oval(ctx, 14, 17, 3, 2, '#f5efe1');
    },
    fish: function (ctx, d) {
      d.oval(ctx, 15, 16, 9, 5, '#38bdf8');
      d.oval(ctx, 14, 14, 6, 3, '#bae6fd');
      d.poly(ctx, [[23, 16], [28, 10], [28, 22]], '#0284c7');
      d.dot(ctx, 9, 15, '#0f172a');
    },
    cooked_meat: function (ctx, d) {
      d.oval(ctx, 16, 17, 10, 8, '#9a3412');
      d.oval(ctx, 15, 15, 7, 5, '#c2410c');
      d.hline(ctx, 10, 15, 11, '#431407');
      d.hline(ctx, 11, 19, 10, '#431407');
      d.oval(ctx, 14, 17, 2, 2, '#fef3c7');
    },
    prime_meat: function (ctx, d) {
      d.oval(ctx, 16, 17, 11, 9, '#b91c1c');
      d.oval(ctx, 15, 15, 8, 6, '#fb7185');
      d.line(ctx, 10, 14, 21, 20, '#fef2f2', 1);
      d.oval(ctx, 13, 17, 3, 2, '#ffffff');
    },
    cooked_prime: function (ctx, d) {
      // Hai đầu khúc xương trắng ngà
      d.line(ctx, 5, 17, 27, 17, '#e2d7c2', 3);
      d.oval(ctx, 5, 15, 2, 2, '#f5efe1');
      d.oval(ctx, 5, 19, 2, 2, '#e2d7c2');
      d.oval(ctx, 27, 15, 2, 2, '#f5efe1');
      d.oval(ctx, 27, 19, 2, 2, '#e2d7c2');
      // Đùi thịt nướng vàng ruộm 3 sắc độ
      d.oval(ctx, 16, 16, 9, 7, '#92400e');
      d.oval(ctx, 16, 15, 8, 6, '#d97706');
      d.oval(ctx, 15, 13, 6, 4, '#f59e0b');
      // Vệt nướng cháy cạnh
      d.hline(ctx, 10, 16, 12, '#7c2d12');
      d.hline(ctx, 11, 19, 10, '#7c2d12');
      // Ánh mỡ bóng sáng
      d.oval(ctx, 13, 12, 2, 1, '#fef3c7');
      d.dot(ctx, 12, 12, '#ffffff');
      d.dot(ctx, 18, 13, '#fef3c7');
    },
    kibble: makeKibble('#78716c', '#fde68a', '#d97706', '#92400e', null),
    egg_small: makeEgg('#fef9c3', '#fde047', '#ca8a04', '#a16207', false),
    egg_med: makeEgg('#bbf7d0', '#4ade80', '#15803d', '#166534', false),
    egg_large: makeEgg('#bae6fd', '#38bdf8', '#0369a1', '#0c4a6e', false),
    egg_special: makeEgg('#f5d0fe', '#c084fc', '#6b21a8', '#fde047', false),
    egg_small_fert: makeEgg('#fef9c3', '#fde047', '#ca8a04', '#a16207', true),
    egg_med_fert: makeEgg('#bbf7d0', '#4ade80', '#15803d', '#166534', true),
    egg_large_fert: makeEgg('#bae6fd', '#38bdf8', '#0369a1', '#0c4a6e', true),
    egg_special_fert: makeEgg('#f5d0fe', '#c084fc', '#6b21a8', '#fde047', true),
    kibble_basic: makeKibble('#a8a29e', '#fef3c7', '#eab308', '#854d0e', null),
    kibble_regular: makeKibble('#38bdf8', '#bae6fd', '#0284c7', '#0c4a6e', '#7dd3fc'),
    kibble_superior: makeKibble('#a855f7', '#e9d5ff', '#9333ea', '#581c87', '#e9d5ff'),
    kibble_exceptional: makeKibble('#facc15', '#fef9c3', '#f59e0b', '#92400e', '#fef08a'),

    // --- 16 THUỐC & TIỆN ÍCH (+ cryopod_filled) ---
    heal_potion: makePotion('#fca5a5', '#ef4444', '#991b1b', 'round'),
    mindwipe_tonic: makePotion('#e9d5ff', '#a855f7', '#581c87', 'square'),
    protect_charm: function (ctx, d) {
      d.poly(ctx, [[16, 4], [25, 10], [22, 24], [16, 28], [10, 24], [7, 10]], '#facc15');
      d.poly(ctx, [[16, 7], [22, 11], [20, 22], [16, 25], [12, 22], [10, 11]], '#fef08a');
      d.oval(ctx, 16, 15, 3, 3, '#38bdf8');
    },
    tame_booster: makePotion('#99f6e4', '#14b8a6', '#115e59', 'square'),
    pet_exp_potion: makePotion('#fef08a', '#eab308', '#854d0e', 'round'),
    awakening_elixir: makePotion('#bae6fd', '#38bdf8', '#1d4ed8', 'square'),
    flare: function (ctx, d) {
      d.bevelRect(ctx, 13, 12, 6, 15, '#dc2626', '#f87171', '#7f1d1d');
      d.hline(ctx, 13, 18, 6, '#fef08a');
      d.sparkle(ctx, 16, 8, '#fb923c', '#ffffff');
    },
    narcotic: makePotion('#86efac', '#16a34a', '#14532d', 'round'),
    capsule: function (ctx, d) {
      d.oval(ctx, 16, 16, 10, 10, '#e2e8f0');
      d.px(ctx, 6, 6, 20, 10, '#ef4444');
      d.hline(ctx, 6, 15, 20, '#0f172a');
      d.oval(ctx, 16, 16, 3, 3, '#38bdf8');
    },
    cryopod: function (ctx, d) {
      d.bevelRect(ctx, 8, 5, 16, 22, '#334155', '#94a3b8', '#0f172a');
      d.bevelRect(ctx, 10, 8, 12, 16, '#0284c7', '#bae6fd', '#082f49');
      d.vline(ctx, 12, 10, 11, '#e0f2fe');
      d.hline(ctx, 8, 5, 16, '#38f9ff');
    },
    cryopod_filled: function (ctx, d) {
      ICONS.cryopod(ctx, d);
      d.oval(ctx, 16, 16, 4, 4, '#facc15');
      d.sparkle(ctx, 16, 16, '#fef08a', '#ffffff');
    },
    smoke_bomb: function (ctx, d) {
      d.oval(ctx, 16, 18, 8, 8, '#475569');
      d.oval(ctx, 14, 15, 4, 4, '#94a3b8');
      d.bevelRect(ctx, 14, 8, 4, 3, '#cbd5e1', '#f8fafc', '#334155');
      d.sparkle(ctx, 18, 6, '#e2e8f0', '#ffffff');
    },
    stun_grenade: function (ctx, d) {
      d.bevelRect(ctx, 10, 9, 12, 17, '#334155', '#64748b', '#0f172a');
      d.hline(ctx, 10, 14, 12, '#38bdf8');
      d.hline(ctx, 10, 20, 12, '#facc15');
      d.bevelRect(ctx, 13, 5, 6, 4, '#94a3b8', '#e2e8f0', '#475569');
    },
    spyglass: function (ctx, d) {
      d.line(ctx, 7, 23, 23, 9, '#d9a441', 5);
      d.line(ctx, 15, 16, 23, 9, '#b45309', 6);
      d.oval(ctx, 24, 8, 3, 3, '#38bdf8');
      d.dot(ctx, 23, 7, '#ffffff');
    },
    flippers: function (ctx, d) {
      d.poly(ctx, [[7, 8], [13, 8], [15, 25], [5, 25]], '#eab308');
      d.poly(ctx, [[19, 8], [25, 8], [27, 25], [17, 25]], '#ca8a04');
      d.hline(ctx, 8, 12, 5, '#1e293b');
      d.hline(ctx, 20, 12, 5, '#1e293b');
    },
    grappling_hook: function (ctx, d) {
      d.line(ctx, 8, 24, 22, 10, '#94a3b8', 2);
      d.line(ctx, 15, 9, 23, 9, '#e2e8f0', 2);
      d.line(ctx, 23, 9, 23, 17, '#e2e8f0', 2);
      d.ring(ctx, 9, 23, 3, 3, '#d97706', 1);
    },
    hacker_tool: function (ctx, d) {
      d.bevelRect(ctx, 6, 8, 20, 16, '#1e293b', '#64748b', '#090d16');
      d.px(ctx, 9, 11, 14, 7, '#064e3b');
      d.hline(ctx, 10, 13, 10, '#4ade80');
      d.hline(ctx, 10, 15, 7, '#38f9ff');
      d.vline(ctx, 23, 3, 6, '#94a3b8');
      d.dot(ctx, 23, 3, '#f43f5e');
    },

    // --- 6 ĐẠN DƯỢC ---
    ammo: function (ctx, d) {
      for (let i = 0; i < 3; i++) {
        const x = 8 + i * 6;
        d.bevelRect(ctx, x, 13, 4, 12, '#ca8a04', '#fef08a', '#713f12');
        d.poly(ctx, [[x, 13], [x + 2, 7], [x + 4, 13]], '#d97706');
      }
    },
    tranq_dart: function (ctx, d) {
      d.line(ctx, 6, 24, 24, 8, '#cbd5e1', 2);
      d.line(ctx, 10, 20, 19, 12, '#4ade80', 3);
      d.px(ctx, 5, 22, 4, 4, '#ef4444');
    },
    emp_cell: makeCell('#334155', '#bae6fd', '#0284c7'),
    super_emp_cell: makeCell('#1e1b4b', '#f5d0fe', '#7e22ce'),
    plasma_cell: makeCell('#0c4a6e', '#99f6e4', '#06b6d4'),
    acid_flask: makePotion('#ecfccb', '#84cc16', '#3f6212', 'round'),

    // --- 4 YÊN CƯỠI ---
    saddle_land: makeSaddle('#b87d4b', '#8c562c', '#472a15', '#d97706', null),
    saddle_water: makeSaddle('#38bdf8', '#0c4a6e', '#082f49', '#2dd4bf', 'fin'),
    saddle_air: makeSaddle('#e2e8f0', '#64748b', '#334155', '#f59e0b', 'wing'),
    saddle_quantum: makeSaddle('#c4b5fd', '#312e81', '#1e1b4b', '#38f9ff', 'tek'),
    saddle_sauropod: function (ctx, d) {
      // Khung bệ gỗ-da cỡ đại cho thú cổ dài
      d.bevelRect(ctx, 5, 10, 22, 11, '#8c562c', '#b87d4b', '#5c3518');
      d.hline(ctx, 5, 10, 22, '#cbd5e1');
      d.hline(ctx, 5, 20, 22, '#475569');
      // Lan can & trụ sắt gia cố trên bệ đứng
      d.vline(ctx, 6, 5, 6, '#64748b');
      d.vline(ctx, 15, 5, 6, '#64748b');
      d.vline(ctx, 25, 5, 6, '#64748b');
      d.hline(ctx, 6, 5, 20, '#94a3b8');
      d.hline(ctx, 6, 8, 20, '#64748b');
      // Dây đai da & khóa kim loại
      d.px(ctx, 10, 21, 3, 7, '#5c3518');
      d.px(ctx, 19, 21, 3, 7, '#5c3518');
      d.px(ctx, 10, 24, 3, 2, '#cbd5e1');
      d.px(ctx, 19, 24, 3, 2, '#cbd5e1');
      // Đinh tán khung sắt
      d.dot(ctx, 8, 15, '#e2e8f0');
      d.dot(ctx, 16, 15, '#e2e8f0');
      d.dot(ctx, 23, 15, '#e2e8f0');
    },
    saddle_mythic: function (ctx, d) {
      // Thân yên chiến giáp Aether xanh tím đậm
      d.bevelRect(ctx, 6, 11, 20, 12, '#312e81', '#6366f1', '#1e1b4b');
      // Cánh giáp vàng kim hai bên
      d.poly(ctx, [[3, 12], [7, 8], [8, 18], [4, 20]], '#d97706');
      d.poly(ctx, [[4, 12], [7, 9], [7, 15]], '#facc15');
      d.poly(ctx, [[29, 12], [25, 8], [24, 18], [28, 20]], '#d97706');
      d.poly(ctx, [[28, 12], [25, 9], [25, 15]], '#facc15');
      // Viền vòm vàng kim
      d.hline(ctx, 8, 9, 16, '#facc15');
      d.hline(ctx, 7, 10, 18, '#d97706');
      d.hline(ctx, 8, 22, 16, '#78350f');
      // Dây đai vàng-chàm
      d.px(ctx, 10, 23, 3, 5, '#1e1b4b');
      d.px(ctx, 19, 23, 3, 5, '#1e1b4b');
      d.dot(ctx, 11, 25, '#facc15');
      d.dot(ctx, 20, 25, '#facc15');
      // Lõi tinh thể xanh cyan phát sáng
      d.oval(ctx, 16, 16, 4, 4, '#0284c7');
      d.oval(ctx, 16, 16, 3, 3, '#38f9ff');
      d.sparkle(ctx, 16, 16, '#bae6fd', '#ffffff');
    },

    // --- 7 PHONG ẤN & TRIỆU HỒI BOSS ---
    seal_moc: makeSeal('#15803d', '#bbf7d0', '#22c55e', '#14532d'),
    seal_doc: makeSeal('#6b21a8', '#e9d5ff', '#a855f7', '#3b0764'),
    seal_nham: makeSeal('#78716c', '#fde68a', '#d97706', '#44403c'),
    seal_hai: makeSeal('#0369a1', '#bae6fd', '#0ea5e9', '#082f49'),
    seal_bang: makeSeal('#0284c7', '#f0f9ff', '#7dd3fc', '#0c4a6e'),
    seal_hoa: makeSeal('#b91c1c', '#fef08a', '#f97316', '#7c2d12'),
    boss_tribute: function (ctx, d) {
      d.poly(ctx, [[16, 4], [26, 13], [22, 26], [10, 26], [6, 13]], '#facc15');
      d.poly(ctx, [[16, 8], [22, 14], [19, 23], [13, 23], [10, 14]], '#312e81');
      d.oval(ctx, 16, 16, 4, 4, '#38f9ff');
      d.sparkle(ctx, 16, 16, '#ffffff', '#ffffff');
    }
  };

  E.registerBatch(ICONS);

  // Gắn ánh sáng phát quang pixel cho các vật phẩm năng lượng/huyền thoại
  const GLOW_META = {
    crystal: '#7dd3fc',
    red_crystal: '#f87171',
    blue_crystal: '#38bdf8',
    ice_crystal: '#e0f2fe',
    energy_core: '#38f9ff',
    element_crystal: '#e879f9',
    cryopod: '#38f9ff',
    cryopod_filled: '#fde047',
    emp_cell: '#38bdf8',
    super_emp_cell: '#c084fc',
    plasma_cell: '#5eead4',
    saddle_quantum: '#38f9ff',
    saddle_mythic: '#38f9ff',
    seal_moc: '#4ade80',
    seal_doc: '#c084fc',
    seal_nham: '#fbbf24',
    seal_hai: '#38bdf8',
    seal_bang: '#bae6fd',
    seal_hoa: '#fb923c',
    boss_tribute: '#fde047'
  };
  const gKeys = Object.keys(GLOW_META);
  for (let i = 0; i < gKeys.length; i++) {
    const id = gKeys[i];
    if (E._registry[id]) E._registry[id].meta.glow = GLOW_META[id];
  }
})(typeof window !== 'undefined' ? window : globalThis);



