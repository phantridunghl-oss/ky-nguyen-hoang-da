/* ============================================================================
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP
 * icons_weapons_armors_ammo.js — Đợt 2: 58 HD 32x32 Pixel Art Icons
 * ----------------------------------------------------------------------------
 * Bao phủ 100% ID còn lại trong data/items.js:
 *  - 4 Công cụ & Đồ lặn (spyglass, flippers, grappling_hook, hacker_tool)
 *  - 6 Đạn dược (ammo, tranq_dart, emp_cell, super_emp_cell, plasma_cell, acid_flask)
 *  - 4 Yên cưỡi (saddle_land, saddle_water, saddle_air, saddle_quantum)
 *  - 33 Vũ khí (27 vũ khí 4 thời đại + 6 Vũ khí Bản Vẽ Siêu Boss)
 *  - 11 Bộ Giáp (7 giáp thường + 4 Giáp Bản Vẽ Siêu Boss)
 * Kèm bảng ánh xạ phẩm chất mặc định (common -> uncommon -> rare -> epic -> legendary/boss)
 * để UI Balo / Kho thú / Cây Học Thức tự đổ nền & viền phẩm chất sắc nét!
 * ============================================================================ */

(function () {
  'use strict';

  const E = window.KNG && window.KNG.ItemIcons;
  if (!E) {
    console.warn('[icons_weapons_armors_ammo] Load item_icon_engine.js first!');
    return;
  }

  // ========= REUSABLE SUB-RENDERERS =========

  // Shared Chestplate / Armor silhouette builder
  function drawArmorBase(ctx, d, pal) {
    // Shoulders (pauldrons)
    d.poly(ctx, [[5, 9], [11, 7], [12, 14], [6, 15]], pal.dark);
    d.poly(ctx, [[6, 9], [11, 8], [11, 13], [7, 13]], pal.mid);
    d.hline(ctx, 7, 8, 4, pal.hi);

    d.poly(ctx, [[27, 9], [21, 7], [20, 14], [26, 15]], pal.dark);
    d.poly(ctx, [[26, 9], [21, 8], [21, 13], [25, 13]], pal.mid);
    d.hline(ctx, 21, 8, 4, pal.hi);

    // Torso breastplate
    d.poly(ctx, [[10, 7], [13, 7], [16, 10], [19, 7], [22, 7], [23, 18], [21, 26], [11, 26], [9, 18]], pal.dark);
    d.poly(ctx, [[11, 8], [13, 8], [16, 11], [19, 8], [21, 8], [22, 18], [20, 25], [12, 25], [10, 18]], pal.mid);
    // Chest top-left specular plate
    d.poly(ctx, [[11, 9], [15, 12], [15, 18], [11, 17]], pal.hi);
    // Waist belt
    d.px(ctx, 10, 19, 12, 3, pal.beltDark || '#3d2a1c');
    d.hline(ctx, 11, 19, 10, pal.beltHi || '#7a5436');
    d.px(ctx, 15, 19, 2, 3, pal.buckle || '#f0c040');
    // Tasset / lower hem
    d.vline(ctx, 16, 22, 4, pal.dark);
  }

  // Shared Saddle silhouette builder
  function drawSaddleBase(ctx, d, pal) {
    // Saddle blanket underneath
    d.poly(ctx, [[6, 15], [26, 15], [24, 24], [8, 24]], pal.padDark);
    d.poly(ctx, [[7, 16], [25, 16], [23, 22], [9, 22]], pal.padMid);
    // Curved saddle seat (pommel left, cantle right)
    d.poly(ctx, [[6, 11], [10, 9], [13, 14], [20, 14], [24, 10], [26, 12], [24, 19], [8, 19]], pal.dark);
    d.poly(ctx, [[7, 11], [10, 10], [13, 15], [20, 15], [23, 11], [24, 17], [9, 17]], pal.mid);
    d.hline(ctx, 8, 10, 3, pal.hi);
    d.hline(ctx, 22, 11, 3, pal.hi);
    d.hline(ctx, 13, 15, 7, pal.hi);
    // Stirrup strap & metal stirrup
    d.vline(ctx, 15, 18, 7, pal.strap || '#3b2414');
    d.vline(ctx, 16, 18, 7, pal.strapHi || '#6e4526');
    d.ring(ctx, 16, 25, 2.5, 2.2, pal.metal || '#cfd6e0', 1.1);
  }

  // Shared Crossbow base (for Repeat / Fire / Ice / Volt Xbow)
  function drawCrossbow(ctx, d, pal) {
    // Curved bow prod (diagonal perpendicular to stock)
    d.line(ctx, 10, 7, 24, 21, pal.prodDark || '#4a301b', 3);
    d.line(ctx, 11, 7, 24, 20, pal.prodMid || '#7d5230', 1);
    // Bowstring pulled back to trigger
    d.line(ctx, 10, 8, 12, 19, '#d8e0eb', 1);
    d.line(ctx, 23, 21, 12, 19, '#d8e0eb', 1);
    // Stock & barrel (bottom-left to top-right)
    d.line(ctx, 6, 25, 21, 10, pal.stockDark || '#52341c', 4);
    d.line(ctx, 7, 24, 20, 11, pal.stockMid || '#8c5a32', 2);
    // Loaded elemental/steel bolt
    d.line(ctx, 14, 17, 26, 5, pal.boltCol || '#d9ebff', 2);
    d.poly(ctx, [[23, 5], [27, 4], [26, 8]], pal.tipCol || '#ffffff');
    if (pal.glow) {
      d.dot(ctx, 26, 5, '#ffffff');
      d.sparkle(ctx, 25, 6, pal.glow, '#ffffff');
    }
  }

  // ============================================================================
  // BATCH 2 ICON DEFINITIONS (58 ICONS)
  // ============================================================================
  const ICONS = {
    // ==================== 4 TOOLS & GEAR ====================
    spyglass(ctx, d) {
      // Telescoping brass & leather spyglass with crystal lens
      d.line(ctx, 7, 24, 15, 16, '#6e411d', 6);
      d.line(ctx, 8, 23, 15, 16, '#a36434', 4);
      // Brass collars
      d.line(ctx, 12, 16, 16, 20, '#d99e26', 2);
      d.line(ctx, 14, 17, 22, 9, '#b87d14', 5);
      d.line(ctx, 15, 16, 22, 9, '#f0be42', 3);
      d.line(ctx, 16, 14, 21, 9, '#fff099', 1);
      // Crystal objective lens
      d.oval(ctx, 23, 8, 3.6, 3.6, '#226994');
      d.oval(ctx, 23, 8, 2.5, 2.5, '#5be8ff');
      d.dot(ctx, 22, 7, '#ffffff');
      // Eyepiece rim
      d.line(ctx, 5, 22, 9, 26, '#e8b030', 2);
    },

    flippers(ctx, d) {
      // Pair of aquatic fish-hide swim flippers
      // Back flipper
      d.poly(ctx, [[12, 7], [20, 7], [23, 18], [14, 18]], '#165e73');
      d.poly(ctx, [[13, 8], [19, 8], [21, 16], [15, 16]], '#29a3b8');
      // Front flipper (prominent)
      d.poly(ctx, [[7, 13], [17, 10], [24, 23], [12, 26]], '#1a758c');
      d.poly(ctx, [[9, 14], [16, 12], [22, 22], [13, 24]], '#38c7db');
      // Webbing ribs
      d.line(ctx, 11, 15, 16, 24, '#145566');
      d.line(ctx, 14, 14, 19, 23, '#145566');
      d.line(ctx, 10, 14, 15, 12, '#9ef5ff');
      // Leather foot pocket
      d.oval(ctx, 11, 14, 4, 3.2, '#6e4323');
      d.px(ctx, 9, 13, 3, 2, '#a3683b');
    },

    grappling_hook(ctx, d) {
      // Coiled climbing rope + 3-prong forged steel grappling hook
      // Rope coil at bottom-left
      d.ring(ctx, 11, 22, 5.5, 4, '#6e4c26', 2.4);
      d.ring(ctx, 11, 22, 5, 3.5, '#b8894a', 1.2);
      d.line(ctx, 14, 19, 18, 15, '#cfa05e', 2);
      // Forged steel shank & 3 curved prongs
      d.line(ctx, 17, 16, 23, 10, '#78899e', 3);
      d.line(ctx, 18, 15, 23, 10, '#d8e6f5', 1);
      // Center prong
      d.poly(ctx, [[22, 9], [27, 5], [25, 11]], '#b8cce0');
      d.dot(ctx, 26, 6, '#ffffff');
      // Side barbed prongs
      d.poly(ctx, [[19, 10], [16, 6], [22, 8]], '#95a8bd');
      d.poly(ctx, [[23, 13], [27, 16], [25, 10]], '#95a8bd');
      d.dot(ctx, 16, 6, '#e8f4ff');
      d.dot(ctx, 27, 16, '#e8f4ff');
    },

    hacker_tool(ctx, d) {
      // Handheld cybernetic Mecha-Decoder device with antenna & glowing screen
      // Antenna
      d.vline(ctx, 21, 4, 6, '#8c9eb5');
      d.px(ctx, 20, 4, 3, 2, '#2ae8ff');
      // Rugged tech casing
      d.bevelRect(ctx, 8, 9, 16, 18, '#303b4d', '#5d708c', '#1a212e');
      // Cyan holographic terminal screen
      d.px(ctx, 10, 11, 12, 8, '#0c2738');
      d.hline(ctx, 11, 13, 7, '#2ae8ff');
      d.hline(ctx, 11, 15, 10, '#5eff9e');
      d.hline(ctx, 11, 17, 5, '#2ae8ff');
      // Keypad buttons
      d.px(ctx, 10, 21, 3, 2, '#ffae2b');
      d.px(ctx, 14, 21, 3, 2, '#6d829e');
      d.px(ctx, 18, 21, 3, 2, '#6d829e');
      d.px(ctx, 10, 24, 7, 2, '#4c5f78');
      d.px(ctx, 18, 24, 3, 2, '#ff4d5e');
    },

    // ==================== 6 AMMO ====================
    ammo(ctx, d) {
      // 3 brass cartridge rounds standing angled
      const xs = [8, 14, 20];
      xs.forEach((x, idx) => {
        const y = 11 + (idx === 1 ? -2 : idx === 2 ? 1 : 0);
        // Brass casing
        d.bevelRect(ctx, x, y + 6, 5, 10, '#c98e24', '#ffe066', '#7d520c');
        // Copper pointed bullet tip
        d.poly(ctx, [[x, y + 6], [x + 2.5, y], [x + 5, y + 6]], '#b8562c');
        d.line(ctx, x + 1, y + 5, x + 2, y + 1, '#ff9c66');
        d.dot(ctx, x + 2, y + 1, '#fff0c4');
      });
    },

    tranq_dart(ctx, d) {
      // Narcotic tranquilizer dart with feathered fletching & neon green-purple serum vial
      // Needle tip (top-right)
      d.line(ctx, 21, 11, 27, 5, '#d9ebff', 1);
      d.dot(ctx, 27, 5, '#ffffff');
      // Glass serum chamber
      d.line(ctx, 12, 20, 21, 11, '#3d1f5c', 4);
      d.line(ctx, 13, 19, 20, 12, '#7dff42', 2);
      d.dot(ctx, 17, 14, '#e6ffcc');
      // Bright purple stabilizer fletching (bottom-left)
      d.poly(ctx, [[5, 23], [11, 19], [13, 21], [9, 27]], '#8c3dff');
      d.line(ctx, 6, 23, 11, 20, '#d89eff');
    },

    emp_cell(ctx, d) {
      // Electromagnetic pulse capacitor cell with electric cyan bolt
      d.bevelRect(ctx, 10, 6, 12, 4, '#475a73', '#96b0cc', '#243040');
      d.bevelRect(ctx, 10, 22, 12, 4, '#475a73', '#96b0cc', '#243040');
      d.px(ctx, 10, 10, 12, 12, '#102b47');
      d.px(ctx, 11, 11, 10, 10, '#1e69a8');
      // Lightning bolt emblem
      d.line(ctx, 17, 10, 13, 16, '#2ae8ff', 2);
      d.line(ctx, 13, 16, 18, 16, '#9ef8ff', 1);
      d.line(ctx, 18, 16, 14, 21, '#2ae8ff', 2);
      d.dot(ctx, 16, 15, '#ffffff');
    },

    super_emp_cell(ctx, d) {
      // Chronos Boss Super EMP Cell (Gold-armored dual-coil overcharged capacitor)
      d.bevelRect(ctx, 9, 5, 14, 4, '#b87a14', '#ffe066', '#694008');
      d.bevelRect(ctx, 9, 23, 14, 4, '#b87a14', '#ffe066', '#694008');
      d.px(ctx, 9, 9, 14, 14, '#0c233b');
      d.px(ctx, 10, 10, 12, 12, '#00b8e6');
      // Glowing white-gold high voltage core
      d.line(ctx, 18, 9, 13, 16, '#ffe44a', 2);
      d.line(ctx, 13, 16, 19, 16, '#ffffff', 2);
      d.line(ctx, 19, 16, 14, 22, '#ffe44a', 2);
      // Side arc coils
      d.vline(ctx, 7, 11, 10, '#2ae8ff');
      d.vline(ctx, 24, 11, 10, '#2ae8ff');
      d.sparkle(ctx, 25, 7, '#00f7ff', '#ffffff');
    },

    plasma_cell(ctx, d) {
      // Cylindrical glowing plasma battery cartridge
      d.bevelRect(ctx, 11, 5, 10, 3, '#3c4d63', '#8ca4bf', '#1f2936');
      d.bevelRect(ctx, 11, 24, 10, 3, '#3c4d63', '#8ca4bf', '#1f2936');
      d.px(ctx, 11, 8, 10, 16, '#0d364d');
      d.px(ctx, 12, 9, 8, 14, '#18a8d9');
      d.px(ctx, 13, 10, 5, 12, '#5ef5ff');
      d.vline(ctx, 14, 10, 12, '#e6ffff');
      // Ribbed containment rings
      d.hline(ctx, 10, 13, 12, '#475a73');
      d.hline(ctx, 10, 19, 12, '#475a73');
    },

    acid_flask(ctx, d) {
      // Round throwing flask filled with bubbling corrosive lime acid
      d.px(ctx, 14, 5, 4, 3, '#7d5230');
      d.px(ctx, 13, 8, 6, 3, '#9ec4d4');
      d.oval(ctx, 16, 19, 8.5, 8, '#588294');
      d.oval(ctx, 16, 19, 7, 6.5, '#2b6e19');
      d.oval(ctx, 16, 20, 6.5, 5.5, '#64d929');
      d.hline(ctx, 11, 16, 10, '#b8ff5c');
      d.px(ctx, 11, 16, 2, 4, '#ffffff');
      // Acid vapor bubbles
      d.dot(ctx, 18, 21, '#e8ffbd');
      d.oval(ctx, 21, 9, 2, 2, '#7dff42');
      d.dot(ctx, 21, 9, '#ffffff');
    },

    // ==================== 4 SADDLES ====================
    saddle_land(ctx, d) {
      drawSaddleBase(ctx, d, {
        padDark: '#59361c', padMid: '#8a562e',
        dark: '#6e3f1d', mid: '#a86532', hi: '#d99559',
        metal: '#d9a441'
      });
    },

    saddle_water(ctx, d) {
      drawSaddleBase(ctx, d, {
        padDark: '#16455c', padMid: '#297ca3',
        dark: '#35485e', mid: '#6884a3', hi: '#b5d0eb',
        strap: '#1c2b3d', strapHi: '#3d5878', metal: '#5be8ff'
      });
      // Twin pressurized dive tanks on flank
      d.px(ctx, 9, 19, 10, 3, '#38c7db');
      d.hline(ctx, 10, 19, 8, '#b5f7ff');
    },

    saddle_air(ctx, d) {
      drawSaddleBase(ctx, d, {
        padDark: '#4a2b1c', padMid: '#8c5230',
        dark: '#475569', mid: '#7d92ab', hi: '#cfe0f2',
        metal: '#ffe066'
      });
      // Wing emblem attached to pommel/side
      d.poly(ctx, [[18, 12], [27, 6], [26, 12], [21, 15]], '#e8f4ff');
      d.line(ctx, 20, 12, 26, 7, '#ffffff');
      d.line(ctx, 19, 14, 25, 11, '#8cc8e8');
    },

    saddle_quantum(ctx, d) {
      drawSaddleBase(ctx, d, {
        padDark: '#12263b', padMid: '#1f4970',
        dark: '#232e40', mid: '#4b5e7a', hi: '#9cb5d4',
        strap: '#0f1c2e', strapHi: '#2ae8ff', metal: '#00f7ff'
      });
      // Glowing Quantum core in center
      d.px(ctx, 14, 15, 5, 3, '#00f7ff');
      d.px(ctx, 15, 16, 3, 1, '#ffffff');
      d.sparkle(ctx, 24, 8, '#38f9ff', '#ffffff');
    },

    // ==================== 27 REGULAR WEAPONS ====================
    fists(ctx, d) {
      // Wrapped fighter's clenched gauntlet fist
      d.oval(ctx, 16, 16, 8, 7.5, '#b87d56');
      d.oval(ctx, 15.5, 15, 7, 6.5, '#f0ba92');
      // Knuckles
      d.px(ctx, 9, 11, 14, 4, '#ffd4b3');
      d.vline(ctx, 12, 11, 5, '#b87d56');
      d.vline(ctx, 16, 11, 5, '#b87d56');
      d.vline(ctx, 20, 11, 5, '#b87d56');
      // Thumb tucked across
      d.px(ctx, 11, 16, 8, 4, '#e6a87e');
      // Cloth hand-wrap around wrist
      d.px(ctx, 11, 21, 10, 5, '#cfc6b4');
      d.hline(ctx, 11, 22, 10, '#f5efe0');
      d.hline(ctx, 11, 24, 10, '#9e9582');
    },

    stone_axe(ctx, d) {
      // Wooden handle diagonal
      d.line(ctx, 7, 25, 22, 10, '#59361c', 3);
      d.line(ctx, 8, 24, 22, 10, '#8f5b30', 1);
      // Chipped stone axe head
      d.poly(ctx, [[15, 9], [23, 6], [26, 15], [19, 18], [14, 13]], '#4f5866');
      d.poly(ctx, [[16, 9], [22, 7], [25, 14], [19, 16]], '#8490a3');
      d.line(ctx, 22, 7, 25, 14, '#c7d2e0');
      // Vine/leather lashing
      d.line(ctx, 16, 13, 20, 17, '#cfa05e', 2);
    },

    stone_pick(ctx, d) {
      // Wooden handle
      d.line(ctx, 7, 25, 21, 11, '#59361c', 3);
      d.line(ctx, 8, 24, 21, 11, '#8f5b30', 1);
      // Curved twin-point stone pickaxe head
      d.poly(ctx, [[11, 7], [20, 8], [26, 15], [25, 21], [21, 14], [16, 11]], '#4f5866');
      d.poly(ctx, [[12, 7], [20, 9], [25, 15], [24, 19], [19, 12]], '#8793a6');
      d.dot(ctx, 11, 7, '#d8e2f0');
      d.dot(ctx, 25, 20, '#d8e2f0');
      // Lashing
      d.px(ctx, 17, 10, 4, 4, '#b8894a');
    },

    bone_spear(ctx, d) {
      // Long wooden shaft
      d.line(ctx, 6, 26, 20, 12, '#694120', 3);
      d.line(ctx, 7, 25, 20, 12, '#9e6738', 1);
      // Jagged prehistoric bone spearhead
      d.poly(ctx, [[17, 11], [27, 5], [21, 15]], '#bfb59f');
      d.poly(ctx, [[18, 11], [26, 6], [21, 13]], '#f5efe0');
      d.dot(ctx, 26, 6, '#ffffff');
      // Binding cord + feather tuft
      d.line(ctx, 17, 12, 20, 15, '#c93838', 2);
      d.px(ctx, 16, 15, 2, 3, '#e6dcc8');
    },

    spiked_club(ctx, d) {
      // Heavy tapered wooden club studded with bone spikes
      d.line(ctx, 7, 25, 14, 18, '#59361c', 3);
      d.poly(ctx, [[12, 16], [21, 7], [26, 12], [17, 21]], '#6e4323');
      d.poly(ctx, [[13, 16], [21, 8], [24, 11], [16, 19]], '#a3683b');
      d.line(ctx, 14, 15, 21, 8, '#c98b59');
      // Bone spikes
      d.tri(ctx, 16, 11, 15, 6, 19, 9, '#f0e8d0');
      d.tri(ctx, 22, 8, 26, 6, 25, 11, '#f0e8d0');
      d.tri(ctx, 21, 16, 26, 18, 23, 13, '#d9d0bc');
      d.dot(ctx, 15, 7, '#ffffff');
    },

    bow(ctx, d) {
      // Curved hunting bow + string + nocked arrow
      d.line(ctx, 8, 7, 17, 7, '#6e4323', 2);
      d.line(ctx, 17, 7, 24, 14, '#8f5b30', 3);
      d.line(ctx, 24, 14, 24, 23, '#6e4323', 2);
      d.line(ctx, 16, 7, 23, 14, '#c7884e', 1);
      // Bowstring
      d.line(ctx, 9, 8, 23, 22, '#e3e8f0', 1);
      // Diagonal nocked arrow
      d.line(ctx, 8, 24, 24, 8, '#d9b06c', 1);
      d.poly(ctx, [[22, 7], [26, 6], [25, 10]], '#cfd6e0');
      d.px(ctx, 7, 22, 3, 3, '#e84545');
    },

    blowpipe(ctx, d) {
      // Bamboo tranquilizer blowgun with dart at muzzle
      d.line(ctx, 6, 25, 23, 8, '#265c29', 4);
      d.line(ctx, 7, 24, 23, 8, '#52b84c', 2);
      d.line(ctx, 7, 23, 22, 8, '#8ae874', 1);
      // Bamboo node rings
      d.line(ctx, 11, 18, 14, 21, '#1c421e', 1);
      d.line(ctx, 16, 13, 19, 16, '#1c421e', 1);
      // Emerging neon green tranq dart
      d.line(ctx, 23, 8, 27, 4, '#9eff78', 2);
      d.dot(ctx, 27, 4, '#ffffff');
      // Red mouthpiece wrap
      d.line(ctx, 5, 24, 8, 27, '#c93838', 2);
    },

    iron_axe(ctx, d) {
      // Forged steel battle/wood axe
      d.line(ctx, 7, 25, 22, 10, '#59361c', 3);
      d.line(ctx, 8, 24, 22, 10, '#8f5b30', 1);
      // Gleaming curved steel blade
      d.poly(ctx, [[15, 8], [24, 5], [27, 15], [20, 19], [16, 13]], '#4e637a');
      d.poly(ctx, [[17, 9], [23, 6], [26, 14], [20, 17]], '#9ec4e0');
      d.line(ctx, 23, 6, 26, 14, '#eef8ff', 2);
      d.dot(ctx, 24, 7, '#ffffff');
      // Iron socket collar
      d.px(ctx, 17, 11, 4, 4, '#6d8299');
    },

    iron_pick(ctx, d) {
      // Forged steel twin-prong pickaxe
      d.line(ctx, 7, 25, 21, 11, '#59361c', 3);
      d.line(ctx, 8, 24, 21, 11, '#8f5b30', 1);
      d.poly(ctx, [[10, 7], [20, 8], [26, 15], [25, 22], [21, 14], [16, 11]], '#4b6178');
      d.poly(ctx, [[11, 7], [20, 9], [25, 15], [24, 20], [19, 11]], '#98bdd9');
      d.line(ctx, 11, 7, 20, 9, '#e6f5ff');
      d.dot(ctx, 10, 7, '#ffffff');
      d.dot(ctx, 25, 21, '#ffffff');
    },

    iron_sword(ctx, d) {
      // Classic knight/hunter steel broadsword
      // Pommel & grip
      d.px(ctx, 6, 23, 3, 3, '#f0b835');
      d.line(ctx, 8, 24, 12, 20, '#59361c', 3);
      // Golden crossguard
      d.line(ctx, 9, 16, 16, 23, '#c78c1c', 3);
      d.line(ctx, 10, 16, 15, 21, '#ffe066', 1);
      // Steel blade
      d.poly(ctx, [[12, 17], [24, 5], [27, 5], [27, 8], [15, 20]], '#6d8299');
      d.poly(ctx, [[13, 17], [25, 5], [26, 6], [14, 18]], '#d9ebff');
      d.line(ctx, 14, 16, 26, 5, '#ffffff');
    },

    repeat_xbow(ctx, d) {
      drawCrossbow(ctx, d, {
        prodDark: '#475569', prodMid: '#94a8bf',
        stockDark: '#59361c', stockMid: '#9c6334',
        boltCol: '#e6c27a', tipCol: '#ffffff'
      });
      // Top repeating magazine box
      d.bevelRect(ctx, 11, 11, 7, 5, '#6e4526', '#a87042', '#3d2412');
    },

    harpoon_gun(ctx, d) {
      // Heavy nautical harpoon launcher with barbed spear
      d.line(ctx, 6, 22, 12, 18, '#59361c', 4); // stock
      d.line(ctx, 10, 19, 22, 11, '#2b4a66', 5); // barrel
      d.line(ctx, 11, 18, 21, 11, '#5c8cb5', 2);
      // Barbed harpoon spear protruding
      d.line(ctx, 19, 13, 27, 5, '#8ad4e8', 2);
      d.poly(ctx, [[23, 6], [28, 4], [26, 9]], '#e6faff');
      d.dot(ctx, 22, 10, '#8ad4e8');
      // Reel spool under barrel
      d.oval(ctx, 15, 20, 2.8, 2.8, '#d49a35');
      d.dot(ctx, 15, 20, '#362210');
    },

    pistol(ctx, d) {
      // Compact semi-auto steel pistol
      // Grip
      d.poly(ctx, [[7, 17], [13, 17], [11, 25], [6, 25]], '#5c3a1e');
      d.line(ctx, 8, 18, 7, 24, '#8f5d34');
      // Trigger guard
      d.ring(ctx, 14, 19, 2.2, 2.2, '#475569', 1);
      // Slide & barrel
      d.bevelRect(ctx, 7, 11, 19, 6, '#525f73', '#9db0c7', '#2d3542');
      d.px(ctx, 25, 12, 2, 3, '#2d3542');
      d.px(ctx, 9, 10, 2, 1, '#ffe899'); // sight
      d.px(ctx, 23, 10, 2, 1, '#ffe899');
    },

    fire_xbow(ctx, d) {
      drawCrossbow(ctx, d, {
        prodDark: '#591c12', prodMid: '#b83d1c',
        stockDark: '#3d221c', stockMid: '#733b29',
        boltCol: '#ff6d2e', tipCol: '#ffe866', glow: '#ff6d2e'
      });
    },

    ice_xbow(ctx, d) {
      drawCrossbow(ctx, d, {
        prodDark: '#1b4f73', prodMid: '#45a8d9',
        stockDark: '#233b4d', stockMid: '#4c7894',
        boltCol: '#4ee6ff', tipCol: '#ffffff', glow: '#7ef2ff'
      });
    },

    volt_xbow(ctx, d) {
      drawCrossbow(ctx, d, {
        prodDark: '#4a3d14', prodMid: '#c9a326',
        stockDark: '#2c3342', stockMid: '#52607a',
        boltCol: '#ffe44a', tipCol: '#ffffff', glow: '#ffe44a'
      });
    },

    rifle(ctx, d) {
      // Tactical assault / hunting rifle diagonal
      d.line(ctx, 5, 24, 12, 19, '#59361c', 4); // stock
      d.line(ctx, 10, 20, 22, 10, '#36404f', 5); // receiver
      d.line(ctx, 11, 19, 21, 11, '#687991', 2);
      d.line(ctx, 20, 12, 27, 6, '#4c596b', 2); // barrel
      d.line(ctx, 14, 19, 16, 24, '#2b323d', 3); // magazine
      d.dot(ctx, 26, 6, '#ffd966');
    },

    shotgun(ctx, d) {
      // Heavy pump-action shotgun
      d.line(ctx, 5, 24, 12, 19, '#6e3d1e', 5); // wooden buttstock
      d.line(ctx, 11, 19, 26, 7, '#303845', 4); // heavy barrel
      d.line(ctx, 12, 18, 25, 7, '#75859c', 1);
      // Wooden pump forend under barrel
      d.line(ctx, 16, 17, 22, 12, '#9e5c2c', 3);
      d.dot(ctx, 26, 6, '#ffae42');
    },

    sniper(ctx, d) {
      // Long-range precision sniper rifle with elevated scope
      d.line(ctx, 4, 25, 11, 20, '#2b3542', 4);
      d.line(ctx, 10, 20, 21, 11, '#3d4b5e', 4);
      d.line(ctx, 20, 12, 28, 5, '#687b94', 2); // extra-long barrel
      // Elevated optical scope
      d.line(ctx, 11, 15, 18, 9, '#1f2836', 3);
      d.dot(ctx, 18, 9, '#4ee6ff'); // lens gleam
      d.dot(ctx, 11, 15, '#fff3a1');
      // Bipod legs
      d.line(ctx, 20, 14, 21, 19, '#526075', 1);
    },

    grenade_launcher(ctx, d) {
      // Rotary drum grenade launcher
      d.line(ctx, 5, 23, 11, 19, '#3a4252', 4); // stock
      // Large rotary 6-round drum cylinder
      d.oval(ctx, 15, 17, 4.8, 4.8, '#4a5568');
      d.oval(ctx, 15, 17, 3.2, 3.2, '#7d8ca3');
      d.dot(ctx, 14, 16, '#ff8a3d');
      d.dot(ctx, 16, 18, '#ff8a3d');
      // Wide launcher barrel
      d.line(ctx, 17, 15, 26, 8, '#3a4252', 5);
      d.line(ctx, 18, 14, 25, 8, '#8596ad', 2);
      d.px(ctx, 24, 6, 3, 3, '#ff8a3d');
    },

    air_tranq(ctx, d) {
      // Pneumatic air-powered tranquilizer rifle with green pressure tank
      d.line(ctx, 5, 24, 12, 19, '#5c3e26', 4);
      d.line(ctx, 11, 19, 25, 8, '#4a5d6e', 3);
      d.line(ctx, 12, 18, 24, 8, '#90adc4', 1);
      // Underslung compressed-air canister & serum vial
      d.line(ctx, 14, 19, 21, 13, '#2d7a47', 3);
      d.line(ctx, 15, 18, 20, 14, '#8dff75', 1);
      d.dot(ctx, 26, 7, '#8dff75');
    },

    tranq_rifle(ctx, d) {
      // High-tech electromagnetic tranquilizer rifle with glowing emerald rails
      d.line(ctx, 5, 24, 12, 19, '#233830', 4);
      d.line(ctx, 10, 20, 25, 7, '#2d4a40', 5);
      d.line(ctx, 12, 18, 25, 7, '#5eff9e', 2);
      d.dot(ctx, 26, 6, '#ffffff');
      d.line(ctx, 12, 14, 17, 10, '#42705e', 2); // scope
      d.sparkle(ctx, 24, 8, '#5eff9e', '#ffffff');
    },

    acid_gun(ctx, d) {
      // Bio-chemical acid sprayer with pressurized toxic vat on top
      d.line(ctx, 6, 23, 12, 19, '#334230', 4);
      d.line(ctx, 11, 19, 24, 10, '#455940', 5);
      // Glowing green acid tank mounted on top
      d.oval(ctx, 16, 12, 4, 3, '#46a825');
      d.px(ctx, 14, 11, 3, 2, '#9eff5c');
      // Nozzle + acid drip
      d.px(ctx, 23, 8, 4, 3, '#6dff45');
      d.dot(ctx, 26, 12, '#a8ff75');
    },

    emp_gun(ctx, d) {
      // Futuristic Tesla-coil EMP disruptor rifle
      d.line(ctx, 6, 24, 12, 19, '#1f3247', 4);
      d.line(ctx, 10, 20, 23, 9, '#2b4766', 5);
      // Copper/cyan induction rings along barrel
      d.line(ctx, 16, 11, 20, 15, '#2ae8ff', 2);
      d.line(ctx, 20, 8, 24, 12, '#2ae8ff', 2);
      d.oval(ctx, 25, 7, 2.5, 2.5, '#7ef5ff');
      d.dot(ctx, 25, 7, '#ffffff');
      d.sparkle(ctx, 24, 7, '#2ae8ff', '#ffffff');
    },

    plasma_sword(ctx, d) {
      // Quantum energy katana/blade with glowing cyan edge
      d.line(ctx, 6, 25, 11, 20, '#2a374a', 3);
      d.line(ctx, 9, 17, 15, 23, '#4e6885', 3);
      d.dot(ctx, 12, 20, '#00f2ff');
      // Outer plasma glow sheath + white-hot core
      d.line(ctx, 13, 19, 26, 6, '#00b8e6', 5);
      d.line(ctx, 13, 19, 26, 6, '#4ef5ff', 3);
      d.line(ctx, 14, 18, 26, 6, '#ffffff', 1);
      d.sparkle(ctx, 25, 7, '#00f2ff', '#ffffff');
    },

    plasma_rifle(ctx, d) {
      // Sleek white-slate Quantum Plasma Assault Rifle
      d.line(ctx, 5, 24, 11, 19, '#24354a', 4);
      d.line(ctx, 9, 20, 25, 8, '#36506e', 5);
      d.line(ctx, 11, 18, 24, 8, '#8cb4d9', 2);
      // Glowing cyan plasma rail slit
      d.line(ctx, 13, 17, 24, 9, '#38f9ff', 1);
      d.px(ctx, 24, 6, 3, 3, '#38f9ff');
      d.dot(ctx, 25, 7, '#ffffff');
    },

    ion_cannon(ctx, d) {
      // Massive two-handed Ion Heavy Cannon with glowing accelerator core
      d.line(ctx, 5, 24, 11, 19, '#1f2c40', 5);
      d.line(ctx, 9, 20, 24, 8, '#2d4563', 7);
      d.line(ctx, 11, 18, 23, 8, '#6c91b8', 3);
      // Glowing ion core & wide muzzle
      d.oval(ctx, 16, 15, 3, 3, '#38f9ff');
      d.dot(ctx, 16, 15, '#ffffff');
      d.line(ctx, 22, 6, 27, 11, '#a8fbff', 3);
      d.sparkle(ctx, 25, 7, '#a8fbff', '#ffffff');
    },

    // ==================== 6 LEGENDARY BOSS WEAPONS ====================
    boss_arachne_bow(ctx, d) {
      // Twin-limbed chitinous venom bow of Queen Arachne
      d.line(ctx, 7, 8, 17, 6, '#381d52', 3);
      d.line(ctx, 17, 6, 25, 14, '#592c85', 4);
      d.line(ctx, 25, 14, 24, 24, '#381d52', 3);
      // Venomous fang tips & glowing green silk string
      d.dot(ctx, 7, 8, '#7dff42');
      d.dot(ctx, 24, 24, '#7dff42');
      d.line(ctx, 8, 9, 23, 23, '#a8ff75', 1);
      // Acid-tipped arrow
      d.line(ctx, 7, 24, 24, 7, '#64e835', 2);
      d.poly(ctx, [[22, 6], [27, 5], [26, 10]], '#b8ff7a');
      d.sparkle(ctx, 25, 6, '#7dff42', '#ffffff');
    },

    boss_wendigo_scythe(ctx, d) {
      // Colossal Frost Scythe of Wendigo Titan
      d.line(ctx, 7, 26, 22, 8, '#3b4f66', 3);
      d.line(ctx, 8, 25, 22, 8, '#8ab2d4', 1);
      // Sweeping jagged glacial ice scythe blade
      d.poly(ctx, [[19, 7], [11, 5], [5, 10], [8, 15], [14, 11], [22, 11]], '#1c7db3');
      d.poly(ctx, [[19, 7], [12, 6], [7, 10], [10, 12], [18, 9]], '#5be8ff');
      d.line(ctx, 12, 6, 7, 10, '#e6fcff');
      // Frost crystal pommel
      d.px(ctx, 6, 24, 3, 3, '#5be8ff');
      d.sparkle(ctx, 11, 6, '#7ef2ff', '#ffffff');
    },

    boss_ignis_cannon(ctx, d) {
      // Volcanic Dragon-maw Magma Cannon of Ignis Rex
      d.line(ctx, 5, 24, 11, 19, '#331712', 5);
      d.line(ctx, 9, 20, 23, 8, '#4a1d14', 8);
      d.line(ctx, 10, 19, 22, 9, '#8c2d19', 4);
      // Glowing lava core veins along barrel
      d.line(ctx, 12, 18, 22, 10, '#ff6a26', 2);
      d.line(ctx, 14, 16, 20, 11, '#ffe066', 1);
      // Blazing dragon-maw muzzle
      d.oval(ctx, 24, 8, 3.8, 3.8, '#ff4d14');
      d.oval(ctx, 24, 8, 2.2, 2.2, '#ffe866');
      d.sparkle(ctx, 25, 7, '#ff9436', '#ffffff');
    },

    boss_ignis_blade(ctx, d) {
      // Colossal Molten Greatsword of Ignis Rex
      d.line(ctx, 6, 25, 11, 20, '#3b1c12', 3);
      d.line(ctx, 8, 16, 16, 24, '#c77a14', 3);
      d.dot(ctx, 12, 20, '#ffe066');
      // Jagged volcanic magma greatsword blade
      d.poly(ctx, [[11, 17], [23, 5], [27, 5], [27, 9], [15, 21]], '#7a1c10');
      d.poly(ctx, [[13, 17], [24, 6], [26, 8], [15, 19]], '#ff5e1a');
      d.line(ctx, 14, 16, 25, 6, '#ffe066', 2);
      d.dot(ctx, 25, 6, '#ffffff');
      d.sparkle(ctx, 24, 6, '#ff9436', '#ffffff');
    },

    boss_leviathan_trident(ctx, d) {
      // Abyssal Storm Trident of Leviathan Kraken
      d.line(ctx, 6, 26, 20, 12, '#164566', 3);
      d.line(ctx, 7, 25, 20, 12, '#3896cc', 1);
      // Golden-coral trident head crossbar
      d.line(ctx, 16, 9, 23, 16, '#f0b835', 2);
      // 3 razor-sharp storm prongs
      d.line(ctx, 19, 13, 27, 5, '#36f5ff', 2);
      d.line(ctx, 16, 10, 22, 4, '#7ef8ff', 2);
      d.line(ctx, 22, 16, 28, 10, '#7ef8ff', 2);
      d.dot(ctx, 27, 5, '#ffffff');
      d.sparkle(ctx, 24, 7, '#36f5ff', '#ffffff');
    },

    boss_aether_railgun(ctx, d) {
      // Chronos Prime Electromagnetic Aether Railgun (dual parallel rails + core)
      d.line(ctx, 4, 25, 11, 20, '#1c2436', 4);
      // Twin golden-titanium magnetic rails with glowing cyan gap
      d.line(ctx, 9, 18, 25, 4, '#d99e26', 2);
      d.line(ctx, 12, 21, 28, 7, '#d99e26', 2);
      d.line(ctx, 11, 19, 26, 6, '#00f7ff', 2);
      d.line(ctx, 13, 17, 25, 6, '#ffffff', 1);
      // Reactor core housing
      d.oval(ctx, 13, 18, 3.2, 3.2, '#2a3a54');
      d.dot(ctx, 13, 18, '#00f7ff');
      d.sparkle(ctx, 26, 5, '#00f7ff', '#ffffff');
    },

    // ==================== 7 REGULAR ARMORS ====================
    armor_cloth(ctx, d) {
      drawArmorBase(ctx, d, {
        dark: '#8c7d65', mid: '#d4c4a8', hi: '#f2ead8',
        beltDark: '#5c3b1e', beltHi: '#8c5c32', buckle: '#c9a659'
      });
    },

    armor_hide(ctx, d) {
      drawArmorBase(ctx, d, {
        dark: '#633d1f', mid: '#a87042', hi: '#d49a66',
        beltDark: '#3d2210', beltHi: '#6e4222', buckle: '#d9b04c'
      });
      // Stitched diagonal hide strap
      d.line(ctx, 11, 9, 20, 19, '#522f15', 2);
    },

    armor_fur(ctx, d) {
      drawArmorBase(ctx, d, {
        dark: '#7d6952', mid: '#bda588', hi: '#e6d6c0',
        beltDark: '#4a321e', beltHi: '#7d5534', buckle: '#e6c266'
      });
      // Thick fluffy snow-white fur collar
      d.oval(ctx, 16, 9, 6.5, 3, '#f5efe6');
      d.hline(ctx, 11, 8, 10, '#ffffff');
    },

    armor_chitin(ctx, d) {
      drawArmorBase(ctx, d, {
        dark: '#385752', mid: '#68948c', hi: '#a6d4cb',
        beltDark: '#243b38', beltHi: '#4a756f', buckle: '#f0c040'
      });
      // Segmented insect carapace plates on chest
      d.hline(ctx, 11, 13, 10, '#2e4a46');
      d.hline(ctx, 11, 16, 10, '#2e4a46');
    },

    diving_suit(ctx, d) {
      drawArmorBase(ctx, d, {
        dark: '#144d6b', mid: '#299bc7', hi: '#7ee0ff',
        beltDark: '#1b2633', beltHi: '#475a70', buckle: '#ffe066'
      });
      // Diving helmet visor / chest pressure gauge
      d.oval(ctx, 16, 13, 3.6, 3, '#10283b');
      d.oval(ctx, 16, 13, 2.4, 2, '#5be8ff');
      d.dot(ctx, 15, 12, '#ffffff');
    },

    armor_steel(ctx, d) {
      drawArmorBase(ctx, d, {
        dark: '#4e5f73', mid: '#92a8bf', hi: '#dce8f5',
        beltDark: '#2c3645', beltHi: '#596b82', buckle: '#ffd24d'
      });
      // Steel chest ridge & rivets
      d.vline(ctx, 16, 11, 8, '#dce8f5');
      d.dot(ctx, 12, 11, '#ffffff');
      d.dot(ctx, 20, 11, '#ffffff');
    },

    armor_quantum(ctx, d) {
      drawArmorBase(ctx, d, {
        dark: '#253852', mid: '#59789e', hi: '#b5d6f5',
        beltDark: '#132236', beltHi: '#2ae8ff', buckle: '#ffffff'
      });
      // Glowing cyan quantum reactor core on chest
      d.oval(ctx, 16, 14, 3, 3, '#00b8e6');
      d.oval(ctx, 16, 14, 1.8, 1.8, '#ffffff');
      d.sparkle(ctx, 24, 7, '#35f0ff', '#ffffff');
    },

    // ==================== 4 LEGENDARY BOSS ARMORS ====================
    armor_arachne(ctx, d) {
      drawArmorBase(ctx, d, {
        dark: '#1c102b', mid: '#412366', hi: '#7a45b8',
        beltDark: '#120a1c', beltHi: '#59d936', buckle: '#a8ff75'
      });
      // Glowing venomous spider-eye cluster on chest
      d.px(ctx, 13, 12, 2, 2, '#7dff42');
      d.px(ctx, 17, 12, 2, 2, '#7dff42');
      d.dot(ctx, 15, 15, '#c8ff99');
      d.sparkle(ctx, 24, 7, '#7dff42', '#ffffff');
    },

    armor_wendigo(ctx, d) {
      drawArmorBase(ctx, d, {
        dark: '#385d78', mid: '#7cb5d9', hi: '#d6f5ff',
        beltDark: '#1f3a52', beltHi: '#5be8ff', buckle: '#ffffff'
      });
      // Frost ice crystal spikes rising from shoulders
      d.tri(ctx, 6, 9, 8, 4, 11, 8, '#8ff0ff');
      d.tri(ctx, 21, 8, 24, 4, 26, 9, '#8ff0ff');
      d.oval(ctx, 16, 10, 5, 2.5, '#f2fbff');
      d.sparkle(ctx, 24, 5, '#8ff0ff', '#ffffff');
    },

    armor_leviathan(ctx, d) {
      drawArmorBase(ctx, d, {
        dark: '#0d2b47', mid: '#1d699e', hi: '#5ec9f2',
        beltDark: '#081b2e', beltHi: '#36f5ff', buckle: '#ffe066'
      });
      // Deep-sea bioluminescent pressure ribs & Abyss core
      d.hline(ctx, 12, 13, 8, '#36f5ff');
      d.hline(ctx, 13, 16, 6, '#36f5ff');
      d.dot(ctx, 16, 13, '#ffffff');
      d.sparkle(ctx, 24, 7, '#36f5ff', '#ffffff');
    },

    armor_aether(ctx, d) {
      drawArmorBase(ctx, d, {
        dark: '#1e2638', mid: '#485978', hi: '#a6bdd9',
        beltDark: '#8c5a10', beltHi: '#ffd24d', buckle: '#00f7ff'
      });
      // Golden Chronos exo-frame trim + blazing Aether arc reactor
      d.hline(ctx, 6, 9, 5, '#ffd24d');
      d.hline(ctx, 21, 9, 5, '#ffd24d');
      d.oval(ctx, 16, 14, 3.2, 3.2, '#00d4ff');
      d.oval(ctx, 16, 14, 1.8, 1.8, '#ffffff');
      d.sparkle(ctx, 25, 6, '#ffd24d', '#ffffff');
    }
  };

  // Register all 58 Batch 2 icons
  E.registerBatch(ICONS);

  // Canonical Rarity & Glow Metadata (White -> Green -> Blue -> Purple -> Orange/Boss)
  const DEFAULT_RARITIES = {
    // Tools & Gear
    spyglass: 'uncommon',
    flippers: 'uncommon',
    grappling_hook: 'rare',
    hacker_tool: 'epic',
    // Ammo
    ammo: 'common',
    tranq_dart: 'uncommon',
    acid_flask: 'rare',
    emp_cell: 'epic',
    plasma_cell: 'epic',
    super_emp_cell: 'legendary',
    // Saddles
    saddle_land: 'common',
    saddle_water: 'uncommon',
    saddle_air: 'rare',
    saddle_quantum: 'epic',
    // Weapons (4 Eras + Boss)
    fists: 'common', stone_axe: 'common', stone_pick: 'common', bone_spear: 'common',
    spiked_club: 'common', bow: 'common', blowpipe: 'common',
    iron_axe: 'uncommon', iron_pick: 'uncommon', iron_sword: 'uncommon',
    repeat_xbow: 'uncommon', harpoon_gun: 'uncommon', pistol: 'uncommon', air_tranq: 'uncommon',
    fire_xbow: 'rare', ice_xbow: 'rare', volt_xbow: 'rare', rifle: 'rare',
    shotgun: 'rare', sniper: 'rare', grenade_launcher: 'rare', tranq_rifle: 'rare', acid_gun: 'rare',
    emp_gun: 'epic', plasma_sword: 'epic', plasma_rifle: 'epic', ion_cannon: 'epic',
    boss_arachne_bow: 'legendary', boss_wendigo_scythe: 'legendary',
    boss_ignis_cannon: 'legendary', boss_ignis_blade: 'legendary',
    boss_leviathan_trident: 'legendary', boss_aether_railgun: 'legendary',
    // Armors
    armor_cloth: 'common', armor_hide: 'common',
    armor_fur: 'uncommon', armor_chitin: 'uncommon', diving_suit: 'rare',
    armor_steel: 'rare', armor_quantum: 'epic',
    armor_arachne: 'legendary', armor_wendigo: 'legendary',
    armor_leviathan: 'legendary', armor_aether: 'legendary'
  };

  const BOSS_GLOWS = {
    boss_arachne_bow: 'rgba(125, 255, 66, 0.34)',
    armor_arachne: 'rgba(125, 255, 66, 0.34)',
    boss_wendigo_scythe: 'rgba(91, 232, 255, 0.34)',
    armor_wendigo: 'rgba(143, 240, 255, 0.34)',
    boss_ignis_cannon: 'rgba(255, 106, 38, 0.38)',
    boss_ignis_blade: 'rgba(255, 148, 54, 0.38)',
    boss_leviathan_trident: 'rgba(54, 245, 255, 0.36)',
    armor_leviathan: 'rgba(54, 245, 255, 0.36)',
    boss_aether_railgun: 'rgba(0, 247, 255, 0.40)',
    armor_aether: 'rgba(0, 247, 255, 0.40)',
    super_emp_cell: 'rgba(255, 224, 102, 0.36)'
  };

  Object.keys(DEFAULT_RARITIES).forEach((id) => {
    if (E._registry[id]) {
      E._registry[id].meta.defaultRarity = DEFAULT_RARITIES[id];
      if (BOSS_GLOWS[id]) E._registry[id].meta.glow = BOSS_GLOWS[id];
    }
  });

  // Helper to resolve default rarity tier for UI slots when item doesn't specify one
  E.getDefaultRarity = function (id) {
    const entry = E._registry[id];
    return (entry && entry.meta && entry.meta.defaultRarity) || 'common';
  };
})();