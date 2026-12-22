/* ============================================================================
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP
 * icons_resources_consumables.js — Đợt 1: 78 HD 32x32 Pixel Art Icons
 * ----------------------------------------------------------------------------
 * Bao phủ 100% ID trong data/items.js cho Đợt 1:
 *  - 41 Tài nguyên (Materials)
 *  - 20 Thực phẩm, Trứng chưa thụ tinh, 4 bậc Kibble, Thuốc hồi phục/Tẩy điểm/Buff
 *  - 4 Biến thể Trứng ĐÃ THỤ TINH (egg_*_fert + hỗ trợ { fertilized: true })
 *  - 6 Vật phẩm Thuần thú / Cryopod (rỗng & chứa thú) / Bom chiến thuật
 *  - 7 Ấn Ký Boss & Cổ Vật Triệu Hồi Boss
 * ============================================================================ */

(function () {
  'use strict';

  const E = window.KNG && window.KNG.ItemIcons;
  if (!E) {
    console.warn('[icons_resources_consumables] Load item_icon_engine.js first!');
    return;
  }

  // ========= REUSABLE SUB-RENDERERS =========

  // Shared faceted crystal cluster renderer (White, Red, Blue, Ice, Element)
  function drawCrystalCluster(ctx, d, pal) {
    // Rock base
    d.poly(ctx, [[7, 26], [10, 21], [22, 21], [25, 26], [21, 28], [11, 28]], pal.baseDark || '#363d4a');
    d.px(ctx, 10, 22, 12, 3, pal.baseMid || '#4f596b');
    // Left shard
    d.poly(ctx, [[7, 23], [6, 13], [10, 9], [13, 14], [12, 23]], pal.dark);
    d.poly(ctx, [[7, 13], [10, 9], [11, 22], [8, 22]], pal.mid);
    d.line(ctx, 9, 10, 8, 19, pal.hi);
    // Right shard
    d.poly(ctx, [[19, 23], [20, 12], [24, 10], [26, 15], [24, 23]], pal.dark);
    d.poly(ctx, [[20, 13], [24, 10], [23, 22], [20, 22]], pal.mid);
    d.line(ctx, 23, 11, 22, 18, pal.hi);
    // Center tall shard
    d.poly(ctx, [[12, 24], [12, 8], [16, 3], [20, 8], [19, 24]], pal.dark);
    d.poly(ctx, [[12, 8], [16, 3], [16, 23], [13, 23]], pal.mid);
    d.poly(ctx, [[13, 9], [16, 4], [16, 16], [14, 16]], pal.hi);
    d.dot(ctx, 15, 5, '#ffffff');
    d.dot(ctx, 15, 6, '#ffffff');
    if (pal.spark) d.sparkle(ctx, 24, 7, pal.hi, '#ffffff');
  }

  // Shared Egg renderer (Unfertilized vs Fertilized with golden-orange life aura & pulse veins)
  function drawEgg(ctx, d, cfg, opts) {
    const isFert = !!(cfg.fertilized || (opts && opts.fertilized));
    const rx = cfg.rx, ry = cfg.ry;
    const cx = 16, cy = 17;
    const baseCol = (opts && opts.color) || cfg.base;
    const midCol = d.shade(baseCol, 0.88);
    const shCol = d.shade(baseCol, 0.68);
    const hiCol = d.mixHex(baseCol, '#ffffff', 0.55);

    // Fertilized warm radiant halo behind shell (stays inside 32x32)
    if (isFert) {
      const elem = opts && opts.element;
      const auraA = elem === 'ice' ? '#5be8ff' : elem === 'poison' ? '#8aff42' : elem === 'lightning' ? '#ffe44a' : '#ff8c2e';
      const auraB = elem === 'ice' ? '#ccf7ff' : elem === 'poison' ? '#d8ff99' : elem === 'lightning' ? '#fff7b2' : '#ffe066';
      d.ring(ctx, cx, cy, rx + 2.6, ry + 2.2, auraA, 1.6);
      d.dot(ctx, cx - rx - 2, cy - ry + 1, auraB);
      d.dot(ctx, cx + rx + 2, cy - ry + 2, auraB);
      d.dot(ctx, cx - rx - 1, cy + 3, auraA);
      d.dot(ctx, cx + rx + 2, cy + 2, auraA);
      d.sparkle(ctx, cx + rx + 1, cy - ry + 1, auraA, '#ffffff');
    }

    // Egg silhouette (tapered top, fuller bottom)
    d.oval(ctx, cx, cy + 1, rx, ry - 1, shCol);
    d.oval(ctx, cx, cy - 1, rx - 0.8, ry - 0.5, midCol);
    d.oval(ctx, cx - 1, cy - 2, rx - 1.8, ry - 2, baseCol);

    // Mottled dinosaur shell speckles
    const spCol = cfg.spot || d.shade(baseCol, 0.55);
    d.px(ctx, cx + 2, cy - 3, 2, 2, spCol);
    d.px(ctx, cx - 4, cy + 2, 2, 2, spCol);
    d.px(ctx, cx + 1, cy + 3, 3, 2, spCol);
    if (rx >= 8) {
      d.px(ctx, cx - 2, cy - 5, 2, 1, spCol);
      d.px(ctx, cx + 4, cy + 0, 2, 2, spCol);
    }

    // Fertilized glowing life veins / warm heart core
    if (isFert) {
      const vCol = (opts && opts.element === 'ice') ? '#7ef2ff' : '#ff6a1a';
      const vHi = (opts && opts.element === 'ice') ? '#ffffff' : '#ffe875';
      d.line(ctx, cx - 3, cy - 1, cx, cy + 1, vCol);
      d.line(ctx, cx, cy + 1, cx + 3, cy - 2, vCol);
      d.line(ctx, cx, cy + 1, cx + 1, cy + 5, vCol);
      d.dot(ctx, cx, cy + 1, vHi);
      d.dot(ctx, cx - 2, cy - 1, vHi);
      d.dot(ctx, cx + 2, cy - 1, vHi);
    }

    // Top-left glossy shell highlight
    d.px(ctx, cx - Math.round(rx * 0.45), cy - Math.round(ry * 0.45), 2, 3, hiCol);
    d.dot(ctx, cx - Math.round(rx * 0.45), cy - Math.round(ry * 0.45), '#ffffff');
  }

  // Shared 4-Tier Kibble renderer (Cupcake / Nutrient Biscuit with tier badge color)
  function drawKibble(ctx, d, pal) {
    // Ceramic / metallic dish base
    d.poly(ctx, [[7, 19], [25, 19], [23, 27], [9, 27]], pal.cupDark);
    d.px(ctx, 9, 20, 14, 6, pal.cupMid);
    d.vline(ctx, 11, 20, 6, pal.cupDark);
    d.vline(ctx, 15, 20, 6, pal.cupHi);
    d.vline(ctx, 19, 20, 6, pal.cupDark);
    d.hline(ctx, 8, 19, 16, pal.cupHi);
    // Nutrient dome cake
    d.oval(ctx, 16, 15, 9, 5.5, pal.cakeDark);
    d.oval(ctx, 16, 14, 8, 4.5, pal.cakeMid);
    // Tier frosting glaze
    d.oval(ctx, 16, 12, 7.5, 3.5, pal.frostMid);
    d.oval(ctx, 15, 11, 5.5, 2.2, pal.frostHi);
    // Frosting drips
    d.px(ctx, 9, 14, 2, 3, pal.frostMid);
    d.px(ctx, 14, 15, 3, 3, pal.frostMid);
    d.px(ctx, 20, 14, 2, 3, pal.frostMid);
    // Top nutrient gem / berry garnish
    d.oval(ctx, 16, 8, 2.5, 2.2, pal.topDark);
    d.px(ctx, 15, 7, 2, 2, pal.topHi);
    d.dot(ctx, 15, 7, '#ffffff');
    // Sprinkles / energy flecks
    d.dot(ctx, 11, 12, pal.sprinkle);
    d.dot(ctx, 20, 11, pal.sprinkle);
    d.dot(ctx, 17, 14, '#ffffff');
    if (pal.spark) d.sparkle(ctx, 25, 8, pal.frostHi, '#ffffff');
  }

  // Shared Potion / Elixir Flask renderer
  function drawFlask(ctx, d, pal) {
    // Cork stopper
    d.px(ctx, 13, 4, 6, 3, '#8f5d34');
    d.px(ctx, 14, 4, 3, 2, '#c48d5a');
    // Glass neck
    d.px(ctx, 12, 7, 8, 2, '#b8d8e8');
    d.px(ctx, 13, 9, 6, 4, '#88b4cc');
    d.vline(ctx, 14, 9, 4, '#dff4ff');
    // Flask body (round or diamond)
    if (pal.diamond) {
      d.poly(ctx, [[16, 11], [26, 19], [16, 28], [6, 19]], '#6f9cb5');
      d.poly(ctx, [[16, 13], [24, 19], [16, 26], [8, 19]], pal.liqDark);
      d.poly(ctx, [[16, 15], [22, 19], [16, 25], [10, 19]], pal.liqMid);
      d.poly(ctx, [[16, 15], [19, 18], [15, 22], [11, 18]], pal.liqHi);
      d.line(ctx, 10, 17, 14, 14, '#ffffff');
    } else {
      d.oval(ctx, 16, 20, 9, 8, '#6f9cb5');
      d.oval(ctx, 16, 20, 7.5, 6.5, pal.liqDark);
      d.oval(ctx, 16, 21, 7, 5.5, pal.liqMid);
      d.hline(ctx, 10, 17, 12, pal.liqHi);
      d.oval(ctx, 14, 19, 3, 2.2, pal.liqHi);
      // Glass specular streak
      d.px(ctx, 10, 16, 2, 4, '#ffffff');
      d.dot(ctx, 11, 21, '#dff7ff');
    }
    // Bubbles inside liquid
    d.dot(ctx, 18, 22, '#ffffff');
    d.dot(ctx, 15, 24, pal.liqHi);
    if (pal.spark) d.sparkle(ctx, 24, 10, pal.liqHi, '#ffffff');
  }

  // Shared Boss Seal Medallion renderer (6 Element Seals)
  function drawSeal(ctx, d, pal, emblemFn) {
    // Outer stone/metallic octagonal medallion
    d.poly(ctx, [
      [11, 4], [21, 4], [28, 11], [28, 21],
      [21, 28], [11, 28], [4, 21], [4, 11]
    ], pal.rimDark);
    d.poly(ctx, [
      [12, 5], [20, 5], [27, 12], [27, 20],
      [20, 27], [12, 27], [5, 20], [5, 12]
    ], pal.rimMid);
    // Top-left rim highlight
    d.hline(ctx, 12, 5, 8, pal.rimHi);
    d.line(ctx, 5, 12, 12, 5, pal.rimHi);
    // Recessed dark core disc
    d.oval(ctx, 16, 16, 8.5, 8.5, pal.coreBg);
    d.ring(ctx, 16, 16, 8.5, 8.5, pal.glow, 1.1);
    // Corner rune studs
    d.dot(ctx, 16, 6, pal.glow);
    d.dot(ctx, 16, 26, pal.glow);
    d.dot(ctx, 6, 16, pal.glow);
    d.dot(ctx, 26, 16, pal.glow);
    // Custom central elemental emblem
    if (emblemFn) emblemFn(ctx, d, pal);
    d.sparkle(ctx, 24, 7, pal.glow, '#ffffff');
  }

  // ============================================================================
  // BATCH 1 ICON DEFINITIONS (78 ICONS)
  // ============================================================================
  const ICONS = {
    // ==================== 41 MATERIALS ====================
    wood(ctx, d) {
      // Stacked cut timber log with bark ridges & annual rings
      d.poly(ctx, [[5, 19], [19, 9], [26, 15], [12, 25]], '#5c381c');
      d.poly(ctx, [[6, 18], [19, 9], [23, 12], [10, 21]], '#87542b');
      d.line(ctx, 8, 16, 18, 10, '#ad7140');
      d.line(ctx, 11, 20, 21, 13, '#472a14');
      // Cut end face (rings)
      d.oval(ctx, 22, 13, 4.2, 4.2, '#cfa16b');
      d.oval(ctx, 22, 13, 2.5, 2.5, '#f0c992');
      d.dot(ctx, 22, 13, '#8f5b30');
      // Lower companion log
      d.poly(ctx, [[10, 24], [22, 17], [27, 21], [15, 27]], '#4f2f17');
      d.line(ctx, 12, 23, 22, 18, '#7a4b26');
      d.oval(ctx, 25, 19, 2.5, 2.5, '#e0b57e');
    },

    ancient_wood(ctx, d) {
      // Deep hardwood ancient timber with glowing amber-emerald sap vein
      d.poly(ctx, [[5, 20], [18, 8], [26, 14], [13, 26]], '#331d14');
      d.poly(ctx, [[6, 19], [18, 8], [23, 12], [11, 23]], '#543222');
      d.line(ctx, 8, 17, 18, 9, '#734832');
      // Glowing ancient sap veins
      d.line(ctx, 9, 21, 17, 14, '#38e89e');
      d.dot(ctx, 13, 17, '#c2ffe4');
      d.dot(ctx, 16, 14, '#c2ffe4');
      // Cut end rings
      d.oval(ctx, 22, 12, 4.5, 4.5, '#8f5a38');
      d.oval(ctx, 22, 12, 2.6, 2.6, '#c78c56');
      d.dot(ctx, 22, 12, '#38e89e');
      // Small moss leaf sprout
      d.px(ctx, 11, 10, 3, 2, '#3fa852');
      d.dot(ctx, 12, 9, '#79e67e');
    },

    bamboo(ctx, d) {
      // 3 segmented emerald bamboo stalks + crisp leaves
      const stalks = [[9, 7, 20], [15, 5, 22], [21, 8, 19]];
      stalks.forEach(([x, y, h]) => {
        d.px(ctx, x, y, 4, h, '#2c7532');
        d.px(ctx, x, y, 2, h, '#52b84c');
        d.vline(ctx, x, y, h, '#8ae874');
        d.hline(ctx, x - 1, y + 6, 6, '#1f4f23');
        d.hline(ctx, x, y + 7, 4, '#a6f58c');
        d.hline(ctx, x - 1, y + 13, 6, '#1f4f23');
        d.hline(ctx, x, y + 14, 4, '#a6f58c');
      });
      // Leaves
      d.poly(ctx, [[18, 10], [26, 6], [24, 11]], '#63cf59');
      d.poly(ctx, [[10, 12], [4, 8], [7, 13]], '#7ce86b');
      d.dot(ctx, 24, 7, '#baff9e');
    },

    fiber(ctx, d) {
      // Twisted plant fiber bundle tied in the middle
      d.oval(ctx, 16, 16, 9, 8, '#3a6e2e');
      d.oval(ctx, 16, 15, 8, 7, '#589c41');
      d.oval(ctx, 15, 13, 6, 4.5, '#82cc58');
      // Strand grooves
      d.line(ctx, 9, 13, 22, 19, '#2e5924');
      d.line(ctx, 10, 18, 22, 12, '#2e5924');
      d.line(ctx, 11, 11, 21, 17, '#a8e876');
      // Twine knot band
      d.px(ctx, 14, 11, 4, 10, '#a67b42');
      d.px(ctx, 15, 11, 2, 9, '#d9b06c');
    },

    thatch(ctx, d) {
      // Golden dry straw / thatch sheaf bound by rope
      d.poly(ctx, [[7, 24], [11, 7], [21, 7], [25, 24]], '#9e742c');
      d.poly(ctx, [[9, 23], [12, 7], [20, 7], [23, 23]], '#cfa346');
      for (let sx = 10; sx <= 21; sx += 2) {
        d.line(ctx, sx, 8, sx + (sx < 16 ? -2 : 2), 24, sx % 4 === 0 ? '#f2cf6d' : '#b38534');
      }
      // Binding cord
      d.px(ctx, 10, 16, 12, 3, '#6e4522');
      d.hline(ctx, 10, 16, 12, '#9c6737');
      d.dot(ctx, 16, 17, '#d49a5c');
    },

    seed(ctx, d) {
      // Plump striped seed pod with tiny green sprout
      d.oval(ctx, 16, 19, 6.5, 7.5, '#593b1d');
      d.oval(ctx, 15.5, 18.5, 5.5, 6.5, '#8a5d32');
      d.oval(ctx, 14.5, 17, 3.5, 4.5, '#ba874c');
      d.line(ctx, 16, 13, 16, 25, '#472d14');
      d.dot(ctx, 13, 15, '#e8c488');
      // Fresh green twin sprout at top
      d.px(ctx, 15, 10, 2, 4, '#3a8c36');
      d.poly(ctx, [[15, 10], [10, 6], [13, 11]], '#5bd14d');
      d.poly(ctx, [[17, 10], [22, 6], [19, 11]], '#7ef065');
      d.dot(ctx, 20, 7, '#c8ffb8');
    },

    resin(ctx, d) {
      // Translucent golden tree resin droplet
      d.poly(ctx, [[16, 4], [24, 17], [16, 27], [8, 17]], '#a8570e');
      d.oval(ctx, 16, 19, 8, 7.5, '#c96f14');
      d.oval(ctx, 16, 18.5, 6.5, 6, '#f09b22');
      d.poly(ctx, [[16, 6], [21, 16], [16, 22], [11, 16]], '#ffbe3b');
      d.oval(ctx, 14, 17, 2.5, 3, '#ffe47a');
      d.px(ctx, 13, 14, 2, 3, '#ffffff');
      d.dot(ctx, 18, 22, '#ffe47a');
    },

    stone(ctx, d) {
      // Smooth river cobble boulder cluster
      d.oval(ctx, 16, 18, 10, 8, '#4a525e');
      d.oval(ctx, 15.5, 16.5, 9, 7, '#6d7787');
      d.oval(ctx, 14, 14.5, 6.5, 4.5, '#95a1b3');
      d.px(ctx, 11, 12, 4, 2, '#c3cedb');
      // Crack & shadow facet
      d.line(ctx, 16, 16, 20, 21, '#39404a');
      d.oval(ctx, 22, 22, 4, 3, '#586270');
      d.px(ctx, 21, 20, 2, 1, '#8c98a8');
    },

    flint(ctx, d) {
      // Sharp chipped dark-slate flint arrowhead shard with ember glint
      d.poly(ctx, [[16, 4], [25, 17], [21, 26], [10, 26], [7, 17]], '#262b36');
      d.poly(ctx, [[16, 5], [22, 16], [18, 24], [11, 23], [9, 16]], '#434b5c');
      d.poly(ctx, [[16, 6], [19, 15], [15, 21], [11, 16]], '#6b778f');
      d.line(ctx, 16, 6, 12, 16, '#a5b3cc');
      d.dot(ctx, 16, 6, '#e6f0ff');
      // Subtle spark fleck indicating fire-starter
      d.sparkle(ctx, 24, 11, '#ff9d2e', '#fff3a8');
    },

    limestone(ctx, d) {
      // Chalky pale-cream layered limestone slab
      d.poly(ctx, [[6, 19], [11, 10], [23, 10], [26, 18], [22, 25], [9, 25]], '#9c9684');
      d.poly(ctx, [[7, 18], [12, 11], [22, 11], [25, 17], [20, 22], [10, 22]], '#cbc4b0');
      d.poly(ctx, [[9, 16], [13, 11], [21, 11], [23, 15], [14, 18]], '#ebe5d3');
      d.hline(ctx, 10, 19, 13, '#857f6e');
      d.px(ctx, 13, 12, 5, 2, '#fffdf5');
      d.dither(ctx, 9, 20, 12, 4, '#8c8675');
    },

    granite(ctx, d) {
      // Heavy chiseled speckled granite block
      d.poly(ctx, [[6, 13], [16, 7], [26, 13], [26, 23], [16, 27], [6, 23]], '#4b4d54');
      d.poly(ctx, [[6, 13], [16, 7], [26, 13], [16, 18]], '#8f929c');
      d.poly(ctx, [[6, 13], [16, 18], [16, 27], [6, 23]], '#6a6d78');
      d.poly(ctx, [[16, 18], [26, 13], [26, 23], [16, 27]], '#52555e');
      // Mineral speckles (pink quartz + mica)
      d.dot(ctx, 12, 12, '#d4b8b0'); d.dot(ctx, 18, 13, '#d4b8b0');
      d.dot(ctx, 15, 10, '#dfe3ed'); d.dot(ctx, 10, 19, '#b8bdc9');
      d.dot(ctx, 21, 20, '#363840'); d.dot(ctx, 13, 22, '#363840');
      d.line(ctx, 16, 7, 25, 12, '#bfc4d1');
    },

    obsidian(ctx, d) {
      // Razor-sharp volcanic purple-black volcanic glass shard
      d.poly(ctx, [[16, 4], [25, 13], [22, 26], [10, 26], [7, 15]], '#140f1f');
      d.poly(ctx, [[16, 5], [22, 13], [19, 24], [11, 23], [9, 15]], '#281d3d');
      d.poly(ctx, [[16, 5], [18, 14], [14, 22], [10, 15]], '#4a3370');
      d.line(ctx, 16, 5, 11, 15, '#8f69cc');
      d.line(ctx, 16, 6, 15, 16, '#c7a8ff');
      d.dot(ctx, 16, 6, '#ffffff');
      d.dot(ctx, 22, 15, '#6a4b9e');
    },

    iron_ore(ctx, d) {
      // Dark ore chunk embedded with gleaming bronze-silver iron veins
      d.oval(ctx, 16, 17, 10, 8.5, '#3b424d');
      d.oval(ctx, 15.5, 16, 8.5, 7, '#555e6e');
      d.oval(ctx, 14, 14, 5.5, 4, '#737f91');
      // Metallic iron nuggets protruding
      d.px(ctx, 9, 14, 4, 3, '#b88346'); d.px(ctx, 10, 14, 2, 1, '#ffd996');
      d.px(ctx, 16, 11, 5, 3, '#9cb4c9'); d.px(ctx, 17, 11, 3, 1, '#e6f5ff');
      d.px(ctx, 18, 17, 5, 4, '#c78c48'); d.px(ctx, 19, 17, 2, 2, '#ffe0a3');
      d.px(ctx, 11, 20, 4, 3, '#8da4b8'); d.dot(ctx, 12, 20, '#ffffff');
    },

    iron_ingot(ctx, d) {
      // Isometric smelted steel/iron bar with gleaming top bevel
      d.poly(ctx, [[5, 19], [16, 11], [27, 15], [27, 19], [16, 26], [5, 23]], '#4b5a6e');
      d.poly(ctx, [[6, 18], [16, 11], [26, 15], [16, 21]], '#a7bdd4');
      d.poly(ctx, [[8, 17], [16, 12], [23, 15], [16, 19]], '#d8e9fa');
      d.poly(ctx, [[5, 19], [16, 21], [16, 26], [5, 23]], '#6d8099');
      d.poly(ctx, [[16, 21], [27, 15], [27, 19], [16, 26]], '#516178');
      d.line(ctx, 10, 16, 16, 12, '#ffffff');
      d.sparkle(ctx, 21, 11, '#b5dcff', '#ffffff');
    },

    gold_ore(ctx, d) {
      // Dark stone nugget studded with rich 24k gold seams
      d.oval(ctx, 16, 17, 10, 8.5, '#3b3733');
      d.oval(ctx, 15.5, 16, 8.5, 7, '#59534b');
      // Gold seams
      d.px(ctx, 9, 13, 5, 4, '#c98810'); d.px(ctx, 10, 13, 3, 2, '#ffd43b'); d.dot(ctx, 10, 13, '#fff9c4');
      d.px(ctx, 17, 11, 5, 4, '#d99814'); d.px(ctx, 18, 11, 3, 2, '#ffe052'); d.dot(ctx, 19, 11, '#ffffff');
      d.px(ctx, 14, 18, 6, 4, '#b8760b'); d.px(ctx, 15, 18, 4, 2, '#ffd43b');
      d.px(ctx, 20, 18, 3, 3, '#ffd43b');
      d.sparkle(ctx, 24, 10, '#ffe066', '#ffffff');
    },

    crystal(ctx, d) {
      drawCrystalCluster(ctx, d, { dark: '#6d9eb8', mid: '#bce6fa', hi: '#edfaff', spark: true });
    },

    red_crystal(ctx, d) {
      drawCrystalCluster(ctx, d, { dark: '#8c192b', mid: '#e8384f', hi: '#ff96a6', spark: true });
    },

    blue_crystal(ctx, d) {
      drawCrystalCluster(ctx, d, { dark: '#174d9c', mid: '#3598ff', hi: '#9ce0ff', spark: true });
    },

    amber(ctx, d) {
      // Polished prehistoric amber gem with fossilized insect silhouette inside
      d.oval(ctx, 16, 16, 9, 10, '#8f3a08');
      d.oval(ctx, 16, 16, 7.8, 8.8, '#d46811');
      d.oval(ctx, 15.5, 15, 6.2, 7.2, '#f79c1e');
      d.oval(ctx, 14.5, 13.5, 4, 4.5, '#ffd447');
      // Tiny fossil silhouette trapped in center
      d.px(ctx, 15, 15, 2, 4, '#471a04');
      d.dot(ctx, 14, 16, '#5e2408'); d.dot(ctx, 17, 16, '#5e2408');
      d.dot(ctx, 14, 18, '#5e2408'); d.dot(ctx, 17, 18, '#5e2408');
      // Glossy rim
      d.px(ctx, 11, 10, 2, 3, '#fff7bd');
      d.dot(ctx, 11, 10, '#ffffff');
    },

    hide(ctx, d) {
      // Stretched tanned leather hide pelt
      d.poly(ctx, [
        [7, 8], [12, 10], [20, 10], [25, 8],
        [23, 16], [25, 24], [19, 22], [13, 22], [7, 24], [9, 16]
      ], '#6e3f1d');
      d.poly(ctx, [
        [9, 10], [23, 10], [22, 22], [10, 22]
      ], '#a36434');
      d.poly(ctx, [[11, 11], [21, 11], [20, 19], [11, 19]], '#c7834a');
      d.dither(ctx, 10, 18, 12, 4, '#854e25');
      // Stitch holes on corners
      d.dot(ctx, 9, 10, '#3d210d'); d.dot(ctx, 22, 10, '#3d210d');
      d.dot(ctx, 9, 22, '#3d210d'); d.dot(ctx, 22, 22, '#3d210d');
    },

    fur(ctx, d) {
      // Thick fluffy winter beast pelt (cream & warm taupe)
      d.oval(ctx, 16, 17, 10, 9, '#735e49');
      d.oval(ctx, 16, 16, 9, 8, '#a68c72');
      d.oval(ctx, 15, 14, 7.5, 6, '#d4bfa6');
      d.oval(ctx, 14, 12, 5, 3.5, '#f2e6d5');
      // Fluffy tuft serrations
      d.dither(ctx, 8, 16, 16, 6, '#8c745c');
      d.px(ctx, 10, 9, 3, 2, '#fff9f0');
      d.px(ctx, 17, 10, 4, 2, '#ede0ce');
      d.px(ctx, 13, 21, 6, 3, '#634f3c');
    },

    feather(ctx, d) {
      // Diagonal sweeping raptor/sky-bird plume
      d.line(ctx, 7, 25, 24, 7, '#e6dcc8', 2);
      d.poly(ctx, [[10, 20], [11, 12], [19, 6], [25, 7], [24, 13], [17, 21]], '#2b739e');
      d.poly(ctx, [[12, 18], [13, 12], [20, 7], [24, 8], [21, 14], [15, 19]], '#4bb8e8');
      d.poly(ctx, [[16, 11], [21, 7], [24, 8], [21, 11]], '#a6f0ff');
      // Feather barbs notches & quill shaft
      d.line(ctx, 7, 25, 23, 8, '#f5efe0', 1);
      d.dot(ctx, 14, 11, '#1d4d6b');
      d.dot(ctx, 21, 14, '#1d4d6b');
    },

    bone(ctx, d) {
      // Classic prehistoric thick femur bone
      d.line(ctx, 10, 22, 22, 10, '#bfb59f', 5);
      d.line(ctx, 10, 21, 21, 10, '#ebe3d1', 3);
      d.line(ctx, 11, 20, 20, 11, '#fffaf0', 1);
      // Knuckle ends
      d.oval(ctx, 8, 21, 3, 2.8, '#d9d0bc');
      d.oval(ctx, 11, 24, 3, 2.8, '#c7bda7');
      d.oval(ctx, 21, 8, 3, 2.8, '#f2ebdc');
      d.oval(ctx, 24, 11, 3, 2.8, '#e3dac8');
      d.dot(ctx, 20, 7, '#ffffff');
    },

    ancient_horn(ctx, d) {
      // Curved ridged prehistoric war horn / beast horn
      d.poly(ctx, [[7, 23], [9, 17], [15, 11], [23, 6], [26, 8], [22, 16], [16, 22], [11, 25]], '#4a3525');
      d.poly(ctx, [[8, 22], [11, 16], [17, 10], [24, 7], [21, 15], [15, 21]], '#8c694a');
      d.poly(ctx, [[10, 20], [13, 15], [19, 9], [23, 8], [18, 15], [13, 20]], '#c9a67d');
      // Ridge bands + golden tip
      d.line(ctx, 10, 19, 13, 22, '#5e432e');
      d.line(ctx, 13, 15, 16, 18, '#5e432e');
      d.line(ctx, 17, 11, 20, 14, '#5e432e');
      d.px(ctx, 22, 7, 3, 2, '#f5e6cc');
      d.dot(ctx, 24, 7, '#ffffff');
    },

    chitin(ctx, d) {
      // Segmented iridescent teal-amber insect carapace shell
      d.oval(ctx, 16, 17, 10, 9, '#2e4f4b');
      d.oval(ctx, 16, 16, 8.5, 7.5, '#4c8078');
      d.oval(ctx, 15, 14, 6, 4.5, '#7cb5aa');
      // Carapace ridge segments
      d.hline(ctx, 8, 14, 16, '#26423f');
      d.hline(ctx, 9, 15, 14, '#9ed4c8');
      d.hline(ctx, 8, 19, 16, '#26423f');
      d.hline(ctx, 10, 20, 12, '#78ada3');
      d.px(ctx, 12, 10, 4, 2, '#d4fff5');
    },

    pearl(ctx, d) {
      // Lustrous white sea pearl with iridescent pink-cyan sheen
      d.oval(ctx, 16, 16, 9, 9, '#93a6bd');
      d.oval(ctx, 15.5, 15.5, 8, 8, '#d4e2f0');
      d.oval(ctx, 14.5, 14, 6, 6, '#f2f8ff');
      // Iridescent crescent
      d.px(ctx, 18, 19, 4, 3, '#c7e8ff');
      d.px(ctx, 11, 19, 3, 2, '#ffd6eb');
      // Bright specular shine
      d.px(ctx, 11, 10, 3, 3, '#ffffff');
      d.sparkle(ctx, 22, 9, '#d6f5ff', '#ffffff');
    },

    black_pearl(ctx, d) {
      // Rare abyssal obsidian-violet pearl with cyan-magenta sheen
      d.oval(ctx, 16, 16, 9, 9, '#120e1c');
      d.oval(ctx, 15.5, 15.5, 8, 8, '#261e3d');
      d.oval(ctx, 14.5, 14, 5.5, 5.5, '#463870');
      // Abyssal neon crescent
      d.px(ctx, 17, 19, 5, 3, '#38c7ff');
      d.px(ctx, 11, 19, 4, 2, '#b85eff');
      d.px(ctx, 11, 10, 3, 3, '#e8dbff');
      d.dot(ctx, 12, 11, '#ffffff');
      d.sparkle(ctx, 23, 9, '#c46bff', '#ffffff');
    },

    shell(ctx, d) {
      // Scalloped coastal seashell
      d.oval(ctx, 16, 16, 10, 8.5, '#8c6958');
      d.oval(ctx, 16, 15, 9, 7.5, '#d4a68e');
      d.oval(ctx, 16, 14, 7, 5.5, '#f5d2be');
      // Fan ribs radiating from bottom hinge
      d.line(ctx, 16, 24, 9, 12, '#9e7562');
      d.line(ctx, 16, 24, 13, 10, '#9e7562');
      d.line(ctx, 16, 24, 19, 10, '#9e7562');
      d.line(ctx, 16, 24, 23, 12, '#9e7562');
      d.px(ctx, 13, 23, 6, 3, '#b88b74');
      d.px(ctx, 14, 10, 4, 2, '#fff2eb');
    },

    ice_crystal(ctx, d) {
      // Sharp crystalline snowflake / frost diamond prism
      d.poly(ctx, [[16, 4], [25, 16], [16, 28], [7, 16]], '#1c7db3');
      d.poly(ctx, [[16, 5], [23, 16], [16, 26], [9, 16]], '#4ed4ff');
      d.poly(ctx, [[16, 6], [19, 15], [16, 23], [11, 15]], '#aef2ff');
      // Frost cross rays
      d.hline(ctx, 6, 16, 20, '#d9fbff');
      d.vline(ctx, 16, 5, 22, '#ffffff');
      d.dot(ctx, 16, 16, '#ffffff');
      d.sparkle(ctx, 24, 8, '#7ef2ff', '#ffffff');
    },

    lava_stone(ctx, d) {
      // Cracked volcanic basalt rock with glowing molten magma fissures
      d.oval(ctx, 16, 17, 10, 8.5, '#241818');
      d.oval(ctx, 15.5, 16, 8.5, 7, '#3d2926');
      d.oval(ctx, 14, 14, 5, 4, '#593d38');
      // Molten lava cracks
      d.line(ctx, 9, 17, 15, 15, '#ff4d14');
      d.line(ctx, 15, 15, 22, 19, '#ff4d14');
      d.line(ctx, 15, 15, 17, 10, '#ff881c');
      d.line(ctx, 15, 15, 13, 23, '#ff6a1a');
      d.px(ctx, 14, 14, 3, 3, '#ffd43b');
      d.dot(ctx, 15, 15, '#ffffff');
    },

    sulfur(ctx, d) {
      // Chunky bright-yellow volcanic sulfur crystals & powder mound
      d.poly(ctx, [[6, 23], [10, 12], [16, 8], [23, 13], [26, 23], [16, 26]], '#8f7510');
      d.poly(ctx, [[8, 22], [11, 13], [16, 9], [21, 14], [24, 22]], '#d4b31c');
      d.poly(ctx, [[11, 19], [13, 12], [16, 9], [19, 14], [17, 20]], '#ffe142');
      d.px(ctx, 14, 11, 3, 3, '#fff9b0');
      d.px(ctx, 9, 20, 4, 3, '#ffe142');
      d.px(ctx, 19, 20, 4, 3, '#e8c72c');
    },

    venom(ctx, d) {
      // Organic pulsing purple-emerald toxin sac
      d.oval(ctx, 16, 18, 8.5, 8, '#2b1840');
      d.oval(ctx, 16, 17.5, 7.5, 7, '#4f2873');
      d.oval(ctx, 15, 16.5, 5.5, 5, '#69cf3a');
      d.oval(ctx, 14, 15, 3, 2.5, '#a8ff66');
      // Gland duct + dripping venom drop
      d.px(ctx, 14, 7, 4, 4, '#6b3699');
      d.px(ctx, 15, 7, 2, 3, '#9a54d4');
      d.px(ctx, 21, 22, 2, 4, '#7dff42');
      d.dot(ctx, 21, 23, '#e0ffbd');
    },

    venom_fang(ctx, d) {
      // Curved ivory serpent/arachne fang dripping green venom
      d.poly(ctx, [[9, 6], [16, 6], [19, 15], [23, 25], [16, 22], [11, 14]], '#bfb7a4');
      d.poly(ctx, [[10, 7], [15, 7], [18, 15], [21, 23], [15, 20], [12, 13]], '#f2ece0');
      d.line(ctx, 12, 8, 18, 20, '#ffffff');
      // Dripping toxic tip
      d.poly(ctx, [[18, 19], [23, 25], [17, 23]], '#49c738');
      d.px(ctx, 21, 23, 2, 4, '#7dff42');
      d.dot(ctx, 21, 24, '#e6ffcc');
    },

    acid_gland(ctx, d) {
      // Bubbling lime-yellow corrosive acid sac
      d.oval(ctx, 16, 18, 9, 7.5, '#2b5918');
      d.oval(ctx, 16, 17, 7.8, 6.5, '#59b825');
      d.oval(ctx, 15, 15.5, 5.5, 4.2, '#a3f035');
      // Rising corrosive bubbles
      d.oval(ctx, 12, 9, 2.2, 2.2, '#8ae82c'); d.dot(ctx, 11, 8, '#f0ffb8');
      d.oval(ctx, 19, 8, 2.5, 2.5, '#b8ff42'); d.dot(ctx, 18, 7, '#ffffff');
      d.dot(ctx, 16, 15, '#f0ffb8');
      d.dot(ctx, 19, 18, '#2b5918');
    },

    oil(ctx, d) {
      // Dark crude oil drum / jar with glossy rainbow slick
      d.px(ctx, 9, 7, 14, 19, '#1c2029');
      d.px(ctx, 10, 8, 12, 17, '#2d3442');
      d.vline(ctx, 11, 8, 17, '#4a556b');
      // Ribbed barrel rings
      d.hline(ctx, 8, 11, 16, '#5c6982');
      d.hline(ctx, 8, 19, 16, '#5c6982');
      // Crude oil droplet emblem on front
      d.poly(ctx, [[16, 12], [19, 16], [16, 18], [13, 16]], '#0c0e14');
      d.dot(ctx, 15, 15, '#5ce6ff');
      d.dot(ctx, 17, 16, '#c46bff');
      // Cap
      d.px(ctx, 17, 5, 4, 2, '#f5b942');
    },

    alloy(ctx, d) {
      // High-tech titanium-gold ancient composite plate with rivets & cyan core line
      d.poly(ctx, [[6, 18], [14, 9], [26, 13], [26, 18], [18, 25], [6, 22]], '#35485e');
      d.poly(ctx, [[7, 17], [14, 10], [25, 13], [18, 20]], '#7596b8');
      d.poly(ctx, [[9, 16], [14, 11], [22, 13], [17, 18]], '#b3d1eb');
      // Golden trim & cyan circuit vein
      d.line(ctx, 11, 15, 19, 14, '#2ae8ff');
      d.dot(ctx, 15, 14, '#ffffff');
      d.hline(ctx, 7, 21, 11, '#d49a35');
      d.dot(ctx, 9, 19, '#ffe066');
      d.dot(ctx, 23, 16, '#ffe066');
    },

    chip(ctx, d) {
      // Silicon-emerald microchip with gold pins & glowing cyan processor core
      // Gold IC pins on all 4 sides
      for (let i = 10; i <= 20; i += 3) {
        d.px(ctx, i, 5, 2, 3, '#f0b835');
        d.px(ctx, i, 24, 2, 3, '#f0b835');
        d.px(ctx, 5, i, 3, 2, '#f0b835');
        d.px(ctx, 24, i, 3, 2, '#f0b835');
      }
      // PCB body
      d.bevelRect(ctx, 8, 8, 16, 16, '#1c4d3a', '#358c68', '#102e23');
      // Central dark silicon die
      d.bevelRect(ctx, 11, 11, 10, 10, '#1e2533', '#3b4861', '#11161f');
      // Glowing cyan circuit traces
      d.px(ctx, 14, 14, 4, 4, '#2ae8ff');
      d.px(ctx, 15, 15, 2, 2, '#ffffff');
      d.dot(ctx, 12, 12, '#ffe066');
    },

    optic_wire(ctx, d) {
      // Coiled glowing cyan-gold fiber optic cable spool
      d.ring(ctx, 16, 16, 9, 7, '#224a6e', 3);
      d.ring(ctx, 16, 16, 8.5, 6.5, '#2ae8ff', 1.6);
      d.ring(ctx, 16, 15, 6, 4.5, '#7ef5ff', 1.2);
      // Exposed copper/gold connector plugs
      d.px(ctx, 20, 21, 5, 3, '#c78c28');
      d.px(ctx, 24, 21, 3, 3, '#ffe066');
      d.px(ctx, 7, 9, 4, 3, '#c78c28');
      d.dot(ctx, 12, 10, '#ffffff');
      d.dot(ctx, 20, 11, '#ffffff');
    },

    energy_core(ctx, d) {
      // Quantum photon battery cell with levitating cyan plasma sphere
      d.bevelRect(ctx, 10, 5, 12, 4, '#475a73', '#8ca4bf', '#263242');
      d.bevelRect(ctx, 10, 23, 12, 4, '#475a73', '#8ca4bf', '#263242');
      // Glass containment chamber
      d.px(ctx, 10, 9, 12, 14, '#112c42');
      d.vline(ctx, 10, 9, 14, '#6eb8d4');
      d.vline(ctx, 21, 9, 14, '#366885');
      // Glowing photon plasma core
      d.oval(ctx, 16, 16, 5, 5.5, '#00b8e6');
      d.oval(ctx, 16, 16, 3.5, 4, '#4ef5ff');
      d.oval(ctx, 15.5, 15.5, 2, 2.2, '#ffffff');
      d.sparkle(ctx, 24, 9, '#4ef5ff', '#ffffff');
    },

    element_crystal(ctx, d) {
      // Prismatic violet-cyan Element Crystal (ARK Element shard)
      d.poly(ctx, [[16, 3], [24, 13], [21, 25], [16, 28], [11, 25], [8, 13]], '#431b7a');
      d.poly(ctx, [[16, 4], [22, 13], [19, 24], [16, 26], [13, 24], [10, 13]], '#8c3dff');
      d.poly(ctx, [[16, 5], [19, 13], [16, 23], [11, 13]], '#38f0ff');
      d.poly(ctx, [[16, 6], [17, 13], [15, 19], [13, 13]], '#d6ffff');
      d.dot(ctx, 16, 8, '#ffffff');
      d.sparkle(ctx, 24, 8, '#c46bff', '#ffffff');
      d.sparkle(ctx, 8, 22, '#38f0ff', '#ffffff');
    },

    tech_scrap(ctx, d) {
      // Interlocking steel gear + bolted mechanical scrap plate
      d.oval(ctx, 16, 16, 8, 8, '#4e5d70');
      // 8 gear teeth
      d.px(ctx, 14, 5, 4, 4, '#7a8ea6');
      d.px(ctx, 14, 23, 4, 4, '#404d5e');
      d.px(ctx, 5, 14, 4, 4, '#7a8ea6');
      d.px(ctx, 23, 14, 4, 4, '#404d5e');
      d.px(ctx, 8, 8, 4, 4, '#8fa6bf');
      d.px(ctx, 20, 8, 4, 4, '#6d8199');
      d.px(ctx, 8, 20, 4, 4, '#596b80');
      d.px(ctx, 20, 20, 4, 4, '#404d5e');
      d.oval(ctx, 16, 16, 6.5, 6.5, '#7e93ab');
      d.oval(ctx, 15.5, 15.5, 5, 5, '#a8bdd4');
      // Center axle hole
      d.oval(ctx, 16, 16, 2.8, 2.8, '#232a36');
      // Rust fleck + rivet
      d.px(ctx, 18, 19, 3, 2, '#9e532b');
      d.dot(ctx, 12, 12, '#ffffff');
    },

    // ==================== FOODS & CONSUMABLES ====================
    berry(ctx, d) {
      // Cluster of 3 plump crimson-violet wild berries + fresh green leaf
      d.poly(ctx, [[12, 9], [18, 5], [23, 9], [17, 12]], '#3a9c42');
      d.line(ctx, 14, 8, 20, 8, '#7ef075');
      d.line(ctx, 16, 10, 12, 14, '#5e4023');
      d.line(ctx, 16, 10, 20, 15, '#5e4023');
      // 3 berries
      d.oval(ctx, 11, 19, 5, 5, '#99182e');
      d.oval(ctx, 10.5, 18, 4, 4, '#e8334e');
      d.px(ctx, 9, 16, 2, 2, '#ffb3c0');
      d.oval(ctx, 21, 19, 5, 5, '#7d1538');
      d.oval(ctx, 20.5, 18, 4, 4, '#cf2955');
      d.px(ctx, 19, 16, 2, 2, '#ffa6bf');
      d.oval(ctx, 16, 22, 5, 4.8, '#b51c35');
      d.oval(ctx, 15.5, 21, 4, 3.8, '#ff475e');
      d.px(ctx, 14, 19, 2, 2, '#ffd6dc');
    },

    meat(ctx, d) {
      // Raw marbled red beast steak with white bone ring
      d.oval(ctx, 16, 17, 10, 8, '#871d29');
      d.oval(ctx, 16, 16, 9, 7, '#d93848');
      d.oval(ctx, 15, 15, 7, 5, '#f25764');
      // Fat rim
      d.ring(ctx, 16, 16, 9, 7, '#f5dcd0', 1.2);
      // Bone cross-section
      d.oval(ctx, 12, 16, 2.8, 2.8, '#fff7eb');
      d.dot(ctx, 12, 16, '#b85c66');
      // Marbling veins
      d.line(ctx, 17, 13, 21, 16, '#ffd6d6');
      d.line(ctx, 16, 18, 20, 20, '#ffd6d6');
    },

    fish(ctx, d) {
      // Fresh silver-blue river fish
      d.poly(ctx, [[5, 16], [11, 10], [20, 10], [25, 16], [20, 22], [11, 22]], '#2c6c94');
      d.poly(ctx, [[6, 16], [12, 11], [20, 11], [24, 16], [20, 20], [12, 20]], '#5ba8d6');
      d.poly(ctx, [[8, 16], [13, 12], [20, 12], [22, 16]], '#a6dcf5');
      // Tail fin
      d.poly(ctx, [[23, 16], [28, 11], [27, 16], [28, 21]], '#24587a');
      d.line(ctx, 24, 15, 27, 12, '#7bc4eb');
      // Dorsal fin & belly
      d.poly(ctx, [[13, 10], [17, 7], [19, 10]], '#3c8ab8');
      d.hline(ctx, 10, 19, 10, '#e3f4ff');
      // Eye & gill
      d.px(ctx, 8, 14, 2, 2, '#0c0e14');
      d.dot(ctx, 8, 14, '#ffffff');
      d.vline(ctx, 12, 13, 5, '#1f4e6e');
    },

    cooked_meat(ctx, d) {
      // Sizzling roasted meat on bone with golden grill sear marks
      // Protruding bone handle
      d.line(ctx, 20, 12, 26, 7, '#e6dcc8', 3);
      d.oval(ctx, 26, 6, 2.2, 2.2, '#f5efe0');
      d.oval(ctx, 27, 8, 2.2, 2.2, '#ded3bd');
      // Roasted drumstick body
      d.oval(ctx, 14, 18, 9, 7.5, '#6e3014');
      d.oval(ctx, 13.5, 17, 8, 6.5, '#a84e1e');
      d.oval(ctx, 12.5, 15.5, 5.5, 4.2, '#d4732c');
      // Grill sear stripes
      d.line(ctx, 9, 14, 13, 21, '#4a1d0a');
      d.line(ctx, 13, 12, 17, 19, '#4a1d0a');
      d.px(ctx, 10, 13, 3, 2, '#ffbc6b');
      // Tiny steam wisps
      d.dot(ctx, 11, 8, '#ffffff'); d.dot(ctx, 12, 6, '#e6f0ff');
    },

    prime_meat(ctx, d) {
      // Premium thick prime rib / golden-marbled feast cut
      d.poly(ctx, [[6, 21], [8, 11], [17, 8], [26, 13], [25, 22], [15, 25]], '#781420');
      d.poly(ctx, [[7, 20], [9, 12], [17, 9], [24, 13], [23, 21], [15, 23]], '#cc293b');
      d.poly(ctx, [[9, 18], [11, 12], [17, 10], [22, 14], [18, 19]], '#f25262');
      // Rich marbling + thick bone
      d.oval(ctx, 13, 15, 3, 2.6, '#fff7e8');
      d.dot(ctx, 13, 15, '#9e3844');
      d.line(ctx, 17, 12, 21, 17, '#ffe0cc');
      d.line(ctx, 15, 19, 20, 20, '#ffe0cc');
      // Golden quality crown sparkle
      d.sparkle(ctx, 24, 8, '#ffe066', '#ffffff');
    },

    kibble(ctx, d) {
      // Classic Nutrient Kibble (amber-emerald biscuit)
      drawKibble(ctx, d, {
        cupDark: '#694423', cupMid: '#9c6838', cupHi: '#cfa06b',
        cakeDark: '#8c5a2b', cakeMid: '#c48645',
        frostMid: '#48c774', frostHi: '#9effb8',
        topDark: '#b8253b', topHi: '#ff667d', sprinkle: '#ffe066', spark: false
      });
    },

    // ==================== 4 UNFERTILIZED EGGS ====================
    egg_small(ctx, d, opts) {
      drawEgg(ctx, d, { rx: 6.2, ry: 7.8, base: '#ebe3d0', spot: '#9e9178' }, opts);
    },
    egg_med(ctx, d, opts) {
      drawEgg(ctx, d, { rx: 7.4, ry: 9.2, base: '#d9e3c5', spot: '#6d8552' }, opts);
    },
    egg_large(ctx, d, opts) {
      drawEgg(ctx, d, { rx: 8.6, ry: 10.4, base: '#c5dbe8', spot: '#436e8c' }, opts);
    },
    egg_special(ctx, d, opts) {
      drawEgg(ctx, d, { rx: 9.2, ry: 11.0, base: '#e8d0ff', spot: '#8045bd' }, opts);
      d.sparkle(ctx, 24, 8, '#d69eff', '#ffffff');
    },

    // ==================== 4 FERTILIZED EGG VARIANTS ====================
    egg_small_fert(ctx, d, opts) {
      drawEgg(ctx, d, { rx: 6.2, ry: 7.8, base: '#f5dfb8', spot: '#b87638', fertilized: true }, opts);
    },
    egg_med_fert(ctx, d, opts) {
      drawEgg(ctx, d, { rx: 7.4, ry: 9.2, base: '#e0ebb5', spot: '#6d9435', fertilized: true }, opts);
    },
    egg_large_fert(ctx, d, opts) {
      drawEgg(ctx, d, { rx: 8.6, ry: 10.4, base: '#bfe6ff', spot: '#2d7db5', fertilized: true }, opts);
    },
    egg_special_fert(ctx, d, opts) {
      drawEgg(ctx, d, { rx: 9.2, ry: 11.0, base: '#f0c7ff', spot: '#9b42e8', fertilized: true }, opts);
    },

    // ==================== 4 KIBBLE TIERS ====================
    kibble_basic(ctx, d) {
      // Tier 1: Common White/Cream
      drawKibble(ctx, d, {
        cupDark: '#5c4d42', cupMid: '#8c7969', cupHi: '#bfb0a1',
        cakeDark: '#8a623c', cakeMid: '#bd8d5b',
        frostMid: '#d9dee6', frostHi: '#ffffff',
        topDark: '#9e7438', topHi: '#e6be73', sprinkle: '#96a2b5'
      });
    },
    kibble_regular(ctx, d) {
      // Tier 2: Uncommon Emerald Green
      drawKibble(ctx, d, {
        cupDark: '#264d32', cupMid: '#3d7d50', cupHi: '#6cc484',
        cakeDark: '#8c5c32', cakeMid: '#c48952',
        frostMid: '#48cf65', frostHi: '#a6ffba',
        topDark: '#1b7a3d', topHi: '#6eff9c', sprinkle: '#ffe066'
      });
    },
    kibble_superior(ctx, d) {
      // Tier 3: Rare/Epic Violet-Blue
      drawKibble(ctx, d, {
        cupDark: '#2b2459', cupMid: '#4c3f99', cupHi: '#8878e6',
        cakeDark: '#7a4b30', cakeMid: '#b5764c',
        frostMid: '#b25cff', frostHi: '#e6c2ff',
        topDark: '#2678d4', topHi: '#7ee6ff', sprinkle: '#7ee6ff', spark: true
      });
    },
    kibble_exceptional(ctx, d) {
      // Tier 4: Legendary Solar Gold
      drawKibble(ctx, d, {
        cupDark: '#6e3d0a', cupMid: '#b86e14', cupHi: '#ffd24d',
        cakeDark: '#8c4814', cakeMid: '#d47c2a',
        frostMid: '#ffae2b', frostHi: '#fff099',
        topDark: '#c92a42', topHi: '#ff6e84', sprinkle: '#ffffff', spark: true
      });
    },

    // ==================== POTIONS, ELIXIRS & FLARE ====================
    heal_potion(ctx, d) {
      drawFlask(ctx, d, { liqDark: '#941428', liqMid: '#e82c45', liqHi: '#ff8a99', spark: false });
      // Tiny white medical cross gleam
      d.hline(ctx, 14, 21, 5, '#ffe8eb');
      d.vline(ctx, 16, 19, 5, '#ffe8eb');
    },

    mindwipe_tonic(ctx, d) {
      // Swirling mystic indigo-cyan reset elixir with spiral emblem
      drawFlask(ctx, d, { liqDark: '#2a1869', liqMid: '#6842e8', liqHi: '#5ef2ff', spark: true });
      d.ring(ctx, 16, 21, 3.2, 3.2, '#ffffff', 1.1);
      d.dot(ctx, 18, 19, '#5ef2ff');
    },

    tame_booster(ctx, d) {
      // Emerald heart-boost taming potion
      drawFlask(ctx, d, { liqDark: '#166e3a', liqMid: '#32cc6e', liqHi: '#9effbe', spark: true });
      // Mini heart glint inside
      d.px(ctx, 14, 20, 2, 2, '#ffffff');
      d.px(ctx, 17, 20, 2, 2, '#ffffff');
      d.px(ctx, 15, 21, 3, 2, '#ffffff');
      d.dot(ctx, 16, 23, '#ffffff');
    },

    pet_exp_potion(ctx, d) {
      // Golden starlight EXP elixir
      drawFlask(ctx, d, { liqDark: '#9e5d0b', liqMid: '#f5a623', liqHi: '#fff08a', spark: true });
      d.sparkle(ctx, 16, 21, '#fff08a', '#ffffff');
    },

    awakening_elixir(ctx, d) {
      // Faceted diamond elemental awakening flask (prismatic cyan-magenta)
      drawFlask(ctx, d, { diamond: true, liqDark: '#4e1678', liqMid: '#c44dff', liqHi: '#42f5ff', spark: true });
      d.sparkle(ctx, 8, 11, '#42f5ff', '#ffffff');
    },

    flare(ctx, d) {
      // Red tactical signal flare tube with blazing white-orange spark
      d.line(ctx, 9, 24, 21, 12, '#8c1922', 5);
      d.line(ctx, 10, 23, 20, 13, '#e0313f', 3);
      d.line(ctx, 11, 21, 19, 13, '#ff737e', 1);
      // Warning yellow tape bands
      d.line(ctx, 12, 19, 14, 21, '#ffe066', 2);
      d.line(ctx, 16, 15, 18, 17, '#ffe066', 2);
      // Burning tip burst
      d.oval(ctx, 22, 10, 4, 4, '#ff6d1f');
      d.oval(ctx, 22, 10, 2.5, 2.5, '#ffe866');
      d.sparkle(ctx, 22, 10, '#ffe866', '#ffffff');
      d.dot(ctx, 26, 6, '#ff9d2e');
      d.dot(ctx, 18, 6, '#ffe866');
    },

    // ==================== TAME, CRYOPOD & TACTICAL ====================
    narcotic(ctx, d) {
      // Concentrated dark-violet narcotic syringe / vial
      // Plunger & barrel diagonal
      d.line(ctx, 22, 10, 26, 6, '#9cb0c4', 2);
      d.line(ctx, 24, 5, 27, 8, '#d4e2f0', 2);
      d.line(ctx, 11, 21, 22, 10, '#4a216e', 5);
      d.line(ctx, 12, 20, 21, 11, '#9842e8', 3);
      d.line(ctx, 13, 18, 19, 12, '#d89eff', 1);
      // Measurement ticks
      d.dot(ctx, 15, 15, '#ffffff'); d.dot(ctx, 18, 12, '#ffffff');
      // Steel needle tip + purple drop
      d.line(ctx, 6, 26, 11, 21, '#d8e6f5', 1);
      d.dot(ctx, 6, 26, '#c46bff');
    },

    capsule(ctx, d) {
      // High-tech spherical creature capture pod (violet-cyan split sphere)
      d.oval(ctx, 16, 16, 10, 10, '#2a3345');
      // Top dome (mystic violet)
      d.oval(ctx, 16, 14, 9, 7, '#6f32b8');
      d.oval(ctx, 15, 12, 6, 4, '#b26eff');
      // Bottom dome (metallic silver)
      d.px(ctx, 7, 16, 18, 9, '#7a8ea6');
      d.oval(ctx, 16, 19, 8.5, 6, '#a8bdd4');
      // Center seam band & glowing capture core
      d.px(ctx, 6, 15, 20, 3, '#1e2533');
      d.oval(ctx, 16, 16, 3.5, 3.5, '#00b8e6');
      d.oval(ctx, 16, 16, 2, 2, '#9ef8ff');
      d.dot(ctx, 15, 15, '#ffffff');
      d.px(ctx, 11, 9, 2, 2, '#f0d9ff');
    },

    cryopod(ctx, d) {
      // Hexagonal Cryogenic Stasis Pod (empty frosted ice-blue chamber)
      d.poly(ctx, [[12, 4], [20, 4], [25, 11], [25, 21], [20, 28], [12, 28], [7, 21], [7, 11]], '#2b3e57');
      // Metallic top & bottom caps
      d.px(ctx, 11, 5, 10, 4, '#6d85a3');
      d.hline(ctx, 12, 5, 8, '#b5cee8');
      d.px(ctx, 11, 23, 10, 4, '#4d6380');
      // Cryo glass window
      d.poly(ctx, [[11, 9], [21, 9], [23, 13], [23, 19], [21, 23], [11, 23], [9, 19], [9, 13]], '#143852');
      d.poly(ctx, [[12, 10], [20, 10], [21, 13], [21, 19], [20, 22], [12, 22], [11, 19], [11, 13]], '#2d9cc9');
      // Frost snowflake emblem inside
      d.hline(ctx, 13, 16, 6, '#c7f7ff');
      d.vline(ctx, 16, 13, 6, '#c7f7ff');
      d.dot(ctx, 14, 14, '#ffffff');
      d.dot(ctx, 18, 18, '#ffffff');
      // Specular glass streak
      d.vline(ctx, 11, 11, 7, '#a8f2ff');
    },

    cryopod_filled(ctx, d) {
      // Filled Cryopod glowing intensely with preserved beast silhouette inside
      ICONS.cryopod(ctx, d);
      d.oval(ctx, 16, 16, 4.5, 5, '#00f2ff');
      d.oval(ctx, 16, 16, 2.8, 3.2, '#e0ffff');
      // Side charge bars lit bright cyan
      d.vline(ctx, 8, 13, 6, '#38f9ff');
      d.vline(ctx, 24, 13, 6, '#38f9ff');
      d.sparkle(ctx, 24, 7, '#38f9ff', '#ffffff');
    },

    smoke_bomb(ctx, d) {
      // Tactical ninja/hunter smoke orb with billowing cloud puff
      d.oval(ctx, 15, 19, 7.5, 7.5, '#2b303b');
      d.oval(ctx, 14.5, 18, 6.5, 6.5, '#4c5466');
      d.oval(ctx, 13, 16, 3.5, 3, '#7b869e');
      // Fuse cap
      d.px(ctx, 13, 10, 4, 3, '#8f9eb5');
      // Rising smoke clouds
      d.oval(ctx, 19, 9, 4, 3, '#b8c4d4');
      d.oval(ctx, 23, 7, 3.2, 2.5, '#e6eef7');
      d.oval(ctx, 15, 7, 2.5, 2, '#d4dfeb');
      d.dot(ctx, 23, 6, '#ffffff');
    },

    stun_grenade(ctx, d) {
      // Tactical flash/stun grenade canister with lightning band
      d.bevelRect(ctx, 11, 9, 10, 17, '#3c4d3e', '#69856c', '#232e24');
      // Safety lever & pin ring
      d.px(ctx, 13, 6, 6, 3, '#7a8a9e');
      d.ring(ctx, 22, 8, 2.5, 2.5, '#d8e3f0', 1);
      d.vline(ctx, 9, 9, 12, '#627285');
      // High-vis yellow-cyan flash band
      d.px(ctx, 11, 15, 10, 4, '#ffd43b');
      d.hline(ctx, 12, 16, 8, '#fff7b2');
      d.sparkle(ctx, 23, 15, '#ffe066', '#ffffff');
    },

    // ==================== 6 BOSS SEALS + BOSS TRIBUTE ====================
    seal_moc(ctx, d) {
      // Ấn Mộc Linh (Forest Spirit Emerald Leaf Seal)
      drawSeal(ctx, d, {
        rimDark: '#26472c', rimMid: '#4c8c50', rimHi: '#9ef299',
        coreBg: '#122918', glow: '#5be068'
      }, (c, dr) => {
        dr.poly(c, [[16, 9], [21, 15], [16, 22], [11, 15]], '#38c759');
        dr.poly(c, [[16, 10], [19, 15], [16, 20], [13, 15]], '#96ff9e');
        dr.vline(c, 16, 11, 12, '#e8ffea');
      });
    },

    seal_doc(ctx, d) {
      // Ấn Độc Chướng (Venom Swamp Bio-Fang Seal)
      drawSeal(ctx, d, {
        rimDark: '#301a47', rimMid: '#683899', rimHi: '#c48aff',
        coreBg: '#190d26', glow: '#8aff42'
      }, (c, dr) => {
        dr.oval(c, 16, 15, 5, 4.5, '#59d936');
        dr.px(c, 13, 18, 6, 4, '#59d936');
        dr.px(c, 13, 14, 2, 2, '#190d26');
        dr.px(c, 17, 14, 2, 2, '#190d26');
        dr.dot(c, 16, 17, '#190d26');
        dr.dot(c, 14, 12, '#d8ff99');
      });
    },

    seal_nham(ctx, d) {
      // Ấn Nham Thạch (Earth / Mountain Monolith Seal)
      drawSeal(ctx, d, {
        rimDark: '#4f3822', rimMid: '#946b42', rimHi: '#e6be8a',
        coreBg: '#261b12', glow: '#f5b942'
      }, (c, dr) => {
        dr.tri(c, 10, 21, 16, 10, 22, 21, '#c98842');
        dr.tri(c, 12, 21, 16, 12, 18, 21, '#ffd478');
        dr.tri(c, 14, 21, 19, 14, 23, 21, '#8c5726');
        dr.dot(c, 16, 12, '#ffffff');
      });
    },

    seal_hai(ctx, d) {
      // Ấn Hải Triều (Abyssal Tide Wave/Trident Seal)
      drawSeal(ctx, d, {
        rimDark: '#163d5c', rimMid: '#2c7eb8', rimHi: '#8ce0ff',
        coreBg: '#0b1f33', glow: '#36f5ff'
      }, (c, dr) => {
        dr.vline(c, 16, 10, 12, '#36f5ff');
        dr.vline(c, 12, 11, 5, '#36f5ff');
        dr.vline(c, 20, 11, 5, '#36f5ff');
        dr.hline(c, 12, 16, 9, '#7ef8ff');
        dr.dot(c, 16, 10, '#ffffff');
        dr.dot(c, 12, 11, '#ffffff');
        dr.dot(c, 20, 11, '#ffffff');
      });
    },

    seal_bang(ctx, d) {
      // Ấn Băng Tâm (Glacial Frost Crystal Seal)
      drawSeal(ctx, d, {
        rimDark: '#264b6e', rimMid: '#5ca9e6', rimHi: '#d6f5ff',
        coreBg: '#102438', glow: '#7ef2ff'
      }, (c, dr) => {
        dr.vline(c, 16, 10, 13, '#7ef2ff');
        dr.hline(c, 10, 16, 13, '#7ef2ff');
        dr.line(c, 12, 12, 20, 20, '#bceeff');
        dr.line(c, 20, 12, 12, 20, '#bceeff');
        dr.px(c, 15, 15, 3, 3, '#ffffff');
      });
    },

    seal_hoa(ctx, d) {
      // Ấn Hỏa Ngục (Inferno Flame Seal)
      drawSeal(ctx, d, {
        rimDark: '#591a10', rimMid: '#b83c18', rimHi: '#ff9d42',
        coreBg: '#290c08', glow: '#ff6a26'
      }, (c, dr) => {
        dr.poly(c, [[16, 9], [21, 16], [19, 22], [13, 22], [11, 16]], '#ff4d14');
        dr.poly(c, [[16, 12], [19, 17], [18, 21], [14, 21], [13, 17]], '#ffb82e');
        dr.px(c, 15, 17, 2, 3, '#fff7b8');
      });
    },

    boss_tribute(ctx, d) {
      // Cổ Vật Triệu Hồi Boss (Ancient Golden Relic Chalice with Floating Aether Core)
      // Pedestal base
      d.px(ctx, 10, 24, 12, 3, '#8c5a14');
      d.hline(ctx, 11, 24, 10, '#ffd447');
      d.px(ctx, 14, 19, 4, 5, '#b87a1c');
      d.vline(ctx, 15, 19, 5, '#ffe47a');
      // Ornate chalice cup
      d.poly(ctx, [[8, 12], [24, 12], [21, 20], [11, 20]], '#a36814');
      d.poly(ctx, [[10, 13], [22, 13], [20, 19], [12, 19]], '#e8a825');
      d.hline(ctx, 9, 12, 14, '#fff099');
      // Handles
      d.ring(ctx, 8, 15, 2.2, 2.5, '#d4921e', 1.1);
      d.ring(ctx, 24, 15, 2.2, 2.5, '#d4921e', 1.1);
      // Floating crimson-cyan Boss Summon Relic Gem
      d.poly(ctx, [[16, 4], [20, 8], [16, 12], [12, 8]], '#ff385c');
      d.poly(ctx, [[16, 5], [18, 8], [16, 10], [14, 8]], '#ff9eb0');
      d.dot(ctx, 16, 6, '#ffffff');
      d.sparkle(ctx, 24, 6, '#ffe066', '#ffffff');
    }
  };

  // Register all 78 Batch 1 icons
  E.registerBatch(ICONS);

  // Also add subtle default glows for rare seals & cores
  const GLOW_META = {
    energy_core: 'rgba(0, 242, 255, 0.25)',
    element_crystal: 'rgba(196, 107, 255, 0.26)',
    awakening_elixir: 'rgba(196, 107, 255, 0.28)',
    cryopod_filled: 'rgba(56, 249, 255, 0.28)',
    seal_moc: 'rgba(91, 224, 104, 0.28)',
    seal_doc: 'rgba(138, 255, 66, 0.28)',
    seal_nham: 'rgba(245, 185, 66, 0.28)',
    seal_hai: 'rgba(54, 245, 255, 0.28)',
    seal_bang: 'rgba(126, 242, 255, 0.28)',
    seal_hoa: 'rgba(255, 106, 38, 0.30)',
    boss_tribute: 'rgba(255, 174, 43, 0.34)'
  };
  Object.keys(GLOW_META).forEach((id) => {
    if (E._registry[id]) {
      E._registry[id].meta.glow = GLOW_META[id];
    }
  });
})();