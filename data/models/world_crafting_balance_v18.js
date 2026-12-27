/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — WORLD & CRAFTING BALANCE ENGINE (v1.8.9)
 * Đường dẫn: data/models/world_crafting_balance_v18.js
 * --------------------------------------------------------------------------
 * Module độc lập tự động hook sạch vào window.KNG (0 cần sửa js/game.js):
 *  1) Cân bằng toàn bộ Công thức Chế Tạo (KNG.RECIPES) chuẩn đường cong ARK:
 *     - Sơ cấp (Lv.1–10 Đồ Đá): nguyên liệu dễ kiếm, tốc độ nhanh, không tắc tiến độ
 *     - Trung cấp (Lv.11–35 Kim Khí): thỏi sắt, chitin, pha lê, lưu huỳnh, thuốc mê
 *     - Cao cấp (Lv.36+ Hỏa Lực / Quang Tử / Aether / Di Vật Boss): hợp kim, hắc diện thạch, lõi quang tử
 *  2) Đường cong Chi phí Nâng Cấp Công Trình Doanh Trại (Lv.1 -> Lv.10) qua 5 Kỷ Nguyên
 *     (Gỗ Tranh -> Đá Tảng -> Thép Công Nghiệp -> Hợp Kim Titan -> Hắc Diện Thạch & Aether)
 *  3) Thuật toán phân bố Cây Cối, Thảm Thực Vật & Đá Quặng:
 *     - Stratified Jittered Grid + Fast Poisson-Disk Spacing (O(1) Spatial Hash)
 *     - Spatial Exclusion Grid (Uint8Array O(1)): Cấm 100% cây/đá mọc đè lên
 *       Đường đi chính (biomeGrid=3), Mặt nước/Nước sâu (biomeGrid=1 / waterDepth>=1),
 *       Vực trời, Ramp dốc, Cổng Đá, Trụ Waypoint, Doanh Trại Camp, Cửa Hang Động,
 *       Cổng Phong Ấn & Rương Báu.
 *  4) Hiệu năng 120–240FPS+ tuyệt đối: chỉ tính 1 lần (<2ms) khi vào map,
 *     0 tốn CPU và 0 cấp phát bộ nhớ trong vòng lặp render()/update() lúc chơi.
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const VERSION = '1.8.9';

  // ========================================================================
  // PHẦN 1: CÂN BẰNG CÔNG THỨC CHẾ TẠO CHUẨN ARK (KHỚP 100% ID data/items.js)
  // ========================================================================
  // Mọi ID nguyên liệu đều khớp 100% với window.KNG.ITEMS
  const RECIPE_BALANCE_MAP = {
    // --- TIER 1: SƠ CẤP (Lv.1–10 Đồ Đá — nhanh, mượt, không nghẽn cổ chai) ---
    'w:stone_axe':        { cost: { wood: 3, thatch: 2, stone: 2 }, craftExp: 14, craftTime: 1.5 },
    'w:stone_pick':       { cost: { wood: 3, thatch: 2, flint: 2, stone: 2 }, craftExp: 14, craftTime: 1.5 },
    'w:bone_spear':       { cost: { wood: 5, fiber: 3, bone: 2 }, craftExp: 20, craftTime: 1.8 },
    'w:spiked_club':      { cost: { wood: 6, fiber: 4, flint: 2 }, craftExp: 20, craftTime: 1.8 },
    'w:bow':              { cost: { wood: 8, fiber: 6, hide: 2 }, craftExp: 28, craftTime: 2.2 },
    'w:blowpipe':         { cost: { wood: 4, fiber: 3 }, craftExp: 18, craftTime: 1.8 },
    'a:armor_cloth':      { cost: { fiber: 8, thatch: 4 }, craftExp: 14, craftTime: 1.8 },
    'a:armor_hide':       { cost: { hide: 10, fiber: 6 }, craftExp: 32, craftTime: 2.8 },
    'i:tranq_dart':       { qty: 10, cost: { wood: 2, berry: 3, fiber: 2 }, craftExp: 14, craftTime: 1.8 },
    'i:saddle_land':      { qty: 1, cost: { hide: 10, wood: 6, fiber: 6 }, craftExp: 45, craftTime: 3.2 },
    'i:kibble_basic':     { qty: 2, cost: { egg_small: 1, berry: 4, fiber: 3, cooked_meat: 1 }, craftExp: 20, craftTime: 2.4 },

    // --- TIER 2: TRUNG CẤP (Lv.11–35 Kim Khí — thỏi sắt, chitin, lông, pha lê) ---
    'i:iron_ingot':       { qty: 2, cost: { iron_ore: 3, wood: 2 }, craftExp: 24, craftTime: 3.8 },
    'w:iron_axe':         { cost: { iron_ingot: 4, wood: 4, hide: 2 }, craftExp: 56, craftTime: 5.0 },
    'w:iron_pick':        { cost: { iron_ingot: 4, wood: 4, hide: 2 }, craftExp: 56, craftTime: 5.0 },
    'w:iron_sword':       { cost: { iron_ingot: 6, wood: 2, hide: 4 }, craftExp: 72, craftTime: 5.5 },
    'w:repeat_xbow':      { cost: { iron_ingot: 5, wood: 8, fiber: 6 }, craftExp: 84, craftTime: 6.0 },
    'w:harpoon_gun':      { cost: { iron_ingot: 6, wood: 6, fiber: 6, resin: 2 }, craftExp: 96, craftTime: 6.5 },
    'w:air_tranq':        { cost: { iron_ingot: 5, wood: 4, narcotic: 3 }, craftExp: 70, craftTime: 5.5 },
    'i:narcotic':         { qty: 3, cost: { berry: 6, resin: 2 }, craftExp: 20, craftTime: 3.2 },
    'i:ammo':             { qty: 20, cost: { iron_ingot: 1, sulfur: 2, flint: 2 }, craftExp: 24, craftTime: 3.5 },
    'w:pistol':           { cost: { iron_ingot: 5, wood: 2, sulfur: 2 }, craftExp: 105, craftTime: 7.0 },
    'a:armor_fur':        { cost: { fur: 12, hide: 8, fiber: 6 }, craftExp: 66, craftTime: 5.5 },
    'a:armor_chitin':     { cost: { chitin: 14, hide: 8, iron_ingot: 4 }, craftExp: 98, craftTime: 6.5 },
    'a:diving_suit':      { cost: { hide: 10, chitin: 8, pearl: 4, iron_ingot: 5 }, craftExp: 130, craftTime: 8.0 },
    'i:saddle_water':     { qty: 1, cost: { hide: 10, chitin: 6, iron_ingot: 4, pearl: 2 }, craftExp: 100, craftTime: 6.5 },
    'i:spyglass':         { qty: 1, cost: { wood: 4, crystal: 2, fiber: 3 }, craftExp: 40, craftTime: 3.5 },
    'i:flippers':         { qty: 1, cost: { hide: 8, shell: 4, fiber: 6 }, craftExp: 46, craftTime: 4.0 },
    'i:grappling_hook':   { qty: 2, cost: { iron_ingot: 4, fiber: 8, resin: 2 }, craftExp: 65, craftTime: 5.0 },

    // --- TIER 3: CAO CẤP HỎA LỰC (Lv.36–130 — hợp kim, tinh thể, dầu, lưu huỳnh) ---
    'w:fire_xbow':        { cost: { iron_ingot: 5, wood: 6, lava_stone: 3, red_crystal: 3 }, craftExp: 130, craftTime: 9.5 },
    'w:ice_xbow':         { cost: { iron_ingot: 5, wood: 6, ice_crystal: 3, blue_crystal: 3 }, craftExp: 130, craftTime: 9.5 },
    'w:volt_xbow':        { cost: { iron_ingot: 5, wood: 6, chip: 2, element_crystal: 2 }, craftExp: 138, craftTime: 10.0 },
    'w:tranq_rifle':      { cost: { alloy: 6, iron_ingot: 4, chip: 2, narcotic: 4 }, craftExp: 155, craftTime: 11.0 },
    'w:rifle':            { cost: { iron_ingot: 8, alloy: 4, oil: 2 }, craftExp: 160, craftTime: 11.5 },
    'w:shotgun':          { cost: { iron_ingot: 8, alloy: 5, sulfur: 3 }, craftExp: 175, craftTime: 12.0 },
    'w:grenade_launcher': { cost: { alloy: 8, iron_ingot: 6, sulfur: 5, oil: 3 }, craftExp: 195, craftTime: 13.0 },
    'w:sniper':           { cost: { alloy: 8, crystal: 5, optic_wire: 2 }, craftExp: 225, craftTime: 14.0 },
    'i:acid_flask':       { qty: 6, cost: { acid_gland: 2, crystal: 1, berry: 3 }, craftExp: 34, craftTime: 5.0 },
    'w:acid_gun':         { cost: { alloy: 6, acid_gland: 3, crystal: 4 }, craftExp: 205, craftTime: 13.0 },
    'a:armor_steel':      { cost: { iron_ingot: 14, alloy: 4, hide: 8 }, craftExp: 185, craftTime: 12.0 },
    'i:kibble':           { qty: 2, cost: { cooked_meat: 2, berry: 5, element_crystal: 1 }, craftExp: 58, craftTime: 7.5 },
    'i:kibble_regular':   { qty: 2, cost: { egg_med: 1, berry: 5, fiber: 4, cooked_meat: 2 }, craftExp: 38, craftTime: 5.5 },
    'i:kibble_superior':  { qty: 2, cost: { egg_large: 1, berry: 6, fiber: 5, prime_meat: 1 }, craftExp: 62, craftTime: 8.0 },
    'i:kibble_exceptional': { qty: 2, cost: { egg_special: 1, berry: 6, fiber: 5, prime_meat: 2 }, craftExp: 88, craftTime: 9.5 },
    'i:saddle_air':       { qty: 1, cost: { hide: 14, feather: 14, iron_ingot: 8, fiber: 8 }, craftExp: 175, craftTime: 11.0 },
    'i:smoke_bomb':       { qty: 3, cost: { sulfur: 2, wood: 3, fiber: 2 }, craftExp: 34, craftTime: 4.5 },
    'i:stun_grenade':     { qty: 2, cost: { sulfur: 3, iron_ingot: 2, oil: 1 }, craftExp: 46, craftTime: 5.5 },
    'i:flare':            { qty: 4, cost: { sulfur: 1, fiber: 3, resin: 1 }, craftExp: 26, craftTime: 3.5 },
    'i:tame_booster':     { qty: 1, cost: { berry: 6, amber: 2, narcotic: 1 }, craftExp: 68, craftTime: 6.5 },
    'i:pet_exp_potion':   { qty: 1, cost: { prime_meat: 2, element_crystal: 1, berry: 4 }, craftExp: 76, craftTime: 7.0 },
    'i:protect_charm':    { qty: 1, cost: { crystal: 5, element_crystal: 3, black_pearl: 1 }, craftExp: 145, craftTime: 12.0 },

    // --- TIER 4: QUANG TỬ / AETHER & MECHA (Lv.131+ — hợp kim, chip, hắc diện thạch, lõi quang tử) ---
    'w:emp_gun':          { cost: { alloy: 8, chip: 4, optic_wire: 2, energy_core: 1 }, craftExp: 300, craftTime: 18.0 },
    'i:emp_cell':         { qty: 8, cost: { chip: 1, element_crystal: 1, alloy: 1 }, craftExp: 48, craftTime: 8.0 },
    'i:hacker_tool':      { qty: 1, cost: { alloy: 5, chip: 3, optic_wire: 2, energy_core: 1 }, craftExp: 230, craftTime: 15.0 },
    'i:capsule':          { qty: 2, cost: { alloy: 3, crystal: 3, chip: 1 }, craftExp: 72, craftTime: 8.5 },
    'i:cryopod':          { qty: 1, cost: { alloy: 4, ice_crystal: 3, crystal: 2, energy_core: 1 }, craftExp: 150, craftTime: 12.0 },
    'w:plasma_sword':     { cost: { alloy: 10, obsidian: 4, optic_wire: 3, energy_core: 2 }, craftExp: 340, craftTime: 20.0 },
    'i:plasma_cell':      { qty: 8, cost: { alloy: 2, element_crystal: 1, energy_core: 1 }, craftExp: 52, craftTime: 9.0 },
    'w:plasma_rifle':     { cost: { alloy: 12, chip: 4, optic_wire: 4, energy_core: 3 }, craftExp: 400, craftTime: 22.0 },
    'w:ion_cannon':       { cost: { alloy: 16, obsidian: 6, chip: 6, energy_core: 4 }, craftExp: 500, craftTime: 25.0 },
    'a:armor_quantum':    { cost: { alloy: 14, obsidian: 6, black_pearl: 3, energy_core: 3 }, craftExp: 440, craftTime: 22.0 },
    'i:saddle_quantum':   { qty: 1, cost: { alloy: 10, obsidian: 4, black_pearl: 2, energy_core: 2 }, craftExp: 360, craftTime: 18.0 },
    'i:mindwipe_tonic':   { qty: 1, cost: { element_crystal: 3, venom: 2, amber: 2 }, craftExp: 115, craftTime: 10.0 },
    'i:awakening_elixir': { qty: 1, cost: { element_crystal: 5, black_pearl: 2, amber: 2 }, craftExp: 160, craftTime: 12.0 },
    'p:recon_drone':      { cost: { alloy: 8, chip: 4, optic_wire: 2, energy_core: 1 }, craftExp: 340, craftTime: 22.0 },
    'p:chrono_raptor':    { cost: { alloy: 12, chip: 5, element_crystal: 4, energy_core: 2 }, craftExp: 440, craftTime: 25.0 },
    'p:aether_trike':     { cost: { alloy: 14, obsidian: 4, chip: 6, energy_core: 2 }, craftExp: 500, craftTime: 26.0 },
    'p:aether_rex':       { cost: { alloy: 20, obsidian: 8, chip: 8, energy_core: 4 }, craftExp: 720, craftTime: 30.0 },

    // --- TIER 5: DI VẬT 5 SIÊU BOSS (Endgame ARK Tekgrams) ---
    'w:boss_arachne_bow':     { cost: { chitin: 20, venom: 14, element_crystal: 8, boss_tribute: 1 }, craftExp: 580, craftTime: 28.0 },
    'a:armor_arachne':        { cost: { chitin: 18, hide: 14, venom: 10, boss_tribute: 1 }, craftExp: 540, craftTime: 26.0 },
    'w:boss_wendigo_scythe':  { cost: { ice_crystal: 16, alloy: 12, element_crystal: 10, boss_tribute: 1 }, craftExp: 660, craftTime: 28.0 },
    'a:armor_wendigo':        { cost: { fur: 20, ice_crystal: 14, hide: 12, boss_tribute: 1 }, craftExp: 620, craftTime: 28.0 },
    'w:boss_ignis_cannon':    { cost: { lava_stone: 18, obsidian: 8, alloy: 14, energy_core: 4, boss_tribute: 1 }, craftExp: 760, craftTime: 30.0 },
    'w:boss_ignis_blade':     { cost: { lava_stone: 16, obsidian: 6, iron_ingot: 16, element_crystal: 10, boss_tribute: 1 }, craftExp: 700, craftTime: 28.0 },
    'w:boss_leviathan_trident': { cost: { black_pearl: 12, pearl: 18, energy_core: 5, boss_tribute: 1 }, craftExp: 800, craftTime: 30.0 },
    'a:armor_leviathan':      { cost: { black_pearl: 10, shell: 16, alloy: 14, boss_tribute: 1 }, craftExp: 740, craftTime: 28.0 },
    'w:boss_aether_railgun':  { cost: { alloy: 24, obsidian: 10, chip: 14, energy_core: 8, element_crystal: 16 }, craftExp: 960, craftTime: 34.0 },
    'a:armor_aether':         { cost: { alloy: 22, obsidian: 10, chip: 12, energy_core: 7, black_pearl: 6 }, craftExp: 900, craftTime: 32.0 },
    'i:super_emp_cell':       { qty: 6, cost: { alloy: 4, chip: 3, energy_core: 1 }, craftExp: 185, craftTime: 14.0 }
  };

  function getRecipeKey(r) {
    if (!r) return '';
    if (r.outWeapon) return 'w:' + r.outWeapon;
    if (r.outArmor) return 'a:' + r.outArmor;
    if (r.outPet) return 'p:' + r.outPet;
    if (r.out) return 'i:' + r.out;
    return '';
  }

  function applyRecipeBalance() {
    const recipes = KNG.RECIPES;
    if (!Array.isArray(recipes)) return 0;
    const validItems = KNG.ITEMS || {};
    let updated = 0;

    for (let i = 0; i < recipes.length; i++) {
      const r = recipes[i];
      const key = getRecipeKey(r);
      const spec = RECIPE_BALANCE_MAP[key];
      if (!spec) continue;

      // Chỉ ghi các ID nguyên liệu đã xác thực tồn tại trong KNG.ITEMS
      const cleanCost = {};
      const keys = Object.keys(spec.cost);
      for (let k = 0; k < keys.length; k++) {
        const itemId = keys[k];
        if (!validItems || !Object.keys(validItems).length || validItems[itemId]) {
          cleanCost[itemId] = spec.cost[itemId];
        }
      }
      r.cost = cleanCost;
      if (typeof spec.qty === 'number') r.qty = spec.qty;
      if (typeof spec.craftExp === 'number') r.craftExp = spec.craftExp;
      if (typeof spec.craftTime === 'number') r.craftTime = spec.craftTime;
      updated++;
    }

    KNG.ARK_CRAFT_BALANCE_VERSION = VERSION;
    return updated;
  }

  // ========================================================================
  // PHẦN 2: ĐƯỜNG CONG CHI PHÍ NÂNG CẤP CÔNG TRÌNH LV.1 -> LV.10 (CHUẨN ARK)
  // ========================================================================
  // Chi phí để nâng từ cấp `currentLv` lên `currentLv + 1` (1..9 -> 2..10)
  // 5 Kỷ Nguyên vật liệu:
  //   Lv.1->2: Gỗ & Đá thô
  //   Lv.2->4: Đá tảng, Đá lửa, Quặng sắt
  //   Lv.4->6: Thỏi sắt, Pha lê, Linh kiện thép
  //   Lv.6->8: Hợp kim, Chip mạch, Dây dẫn quang
  //   Lv.8->10: Hắc Diện Thạch, Tinh thể Nguyên tố, Lõi Quang Tử, Ngọc Trai Đen
  const BUILDING_SPECIALTY = {
    tent:          { mid: 'hide',        high: 'crystal',     end: 'amber' },
    forge:         { mid: 'sulfur',      high: 'lava_stone',  end: 'obsidian' },
    workbench:     { mid: 'flint',       high: 'tech_scrap',  end: 'chip' },
    incubator:     { mid: 'fiber',       high: 'amber',       end: 'red_crystal' },
    vault:         { mid: 'granite',     high: 'iron_ingot',  end: 'obsidian' },
    bio_hatchery:  { mid: 'resin',       high: 'amber',       end: 'blue_crystal' },
    cryo_depot:    { mid: 'ice_crystal', high: 'crystal',     end: 'blue_crystal' },
    mecha_foundry: { mid: 'tech_scrap',  high: 'optic_wire',  end: 'chip' },
    beacon_tower:  { mid: 'crystal',     high: 'optic_wire',  end: 'element_crystal' }
  };

  function getCampUpgradeCost(buildingId, currentLv) {
    const lv = Math.max(1, Math.min(9, Math.floor(currentLv || 1)));
    const spec = BUILDING_SPECIALTY[buildingId] || BUILDING_SPECIALTY.tent;
    const cost = {};
    const add = (id, n) => {
      if (n <= 0) return;
      cost[id] = (cost[id] || 0) + Math.round(n);
    };

    if (lv === 1) {
      // Lv.1 -> Lv.2 (Era 1 Gỗ Tranh Gia Cố)
      add('wood', 10);
      add('stone', 8);
      add('thatch', 8);
    } else if (lv === 2) {
      // Lv.2 -> Lv.3 (Era 2 Đá Tảng)
      add('wood', 14);
      add('stone', 16);
      add('iron_ore', 5);
    } else if (lv === 3) {
      // Lv.3 -> Lv.4 (Era 2 Đá Rèn + Đặc Thù)
      add('stone', 22);
      add('iron_ingot', 5);
      add(spec.mid, 6);
    } else if (lv === 4) {
      // Lv.4 -> Lv.5 (Era 3 Thép Công Nghiệp)
      add('iron_ingot', 10);
      add('stone', 20);
      add(spec.mid, 8);
      add('crystal', 4);
    } else if (lv === 5) {
      // Lv.5 -> Lv.6 (Era 3 Thép Đinh Tán & Ống Đồng)
      add('iron_ingot', 14);
      add('alloy', 4);
      add(spec.high, 6);
      add('oil', 4);
    } else if (lv === 6) {
      // Lv.6 -> Lv.7 (Era 4 Hợp Kim Titan)
      add('alloy', 8);
      add('iron_ingot', 12);
      add('chip', 4);
      add(spec.high, 8);
    } else if (lv === 7) {
      // Lv.7 -> Lv.8 (Era 4 Titan & Hologram)
      add('alloy', 12);
      add('chip', 6);
      add('optic_wire', 4);
      add('element_crystal', 4);
    } else if (lv === 8) {
      // Lv.8 -> Lv.9 (Era 5 Hắc Diện Thạch & Vàng Kim)
      add('obsidian', 10);
      add('alloy', 16);
      add('element_crystal', 8);
      add('energy_core', 2);
      add(spec.end, 6);
    } else {
      // Lv.9 -> Lv.10 (Era 5 Đỉnh Cao Lõi Aether)
      add('obsidian', 16);
      add('alloy', 22);
      add('element_crystal', 12);
      add('energy_core', 4);
      add('black_pearl', 4);
    }
    return cost;
  }

  function applyCampUpgradeTables() {
    if (!Array.isArray(KNG.CAMP_BUILDINGS)) return 0;
    for (let i = 0; i < KNG.CAMP_BUILDINGS.length; i++) {
      const cb = KNG.CAMP_BUILDINGS[i];
      if (!cb || !cb.id) continue;
      const table = {};
      for (let lv = 1; lv < (cb.maxLv || 10); lv++) {
        table[lv] = getCampUpgradeCost(cb.id, lv);
      }
      cb.upgradeCosts = table;
    }
    KNG.getCampUpgradeCost = getCampUpgradeCost;
    return KNG.CAMP_BUILDINGS.length;
  }

  // ========================================================================
  // PHẦN 3: PHÂN BỐ CÂY CỐI, THẢM THỰC VẬT & ĐÁ (POISSON-DISK + EXCLUSION)
  // ========================================================================
  // Bộ sinh số ngẫu nhiên xác định Mulberry32 (siêu nhanh, 0 GC)
  function makeRng(seedStr) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let a = h >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Nhiễu 2D mượt cực nhẹ tạo cụm rừng & trảng cỏ tự nhiên (không đồng đều kiểu bàn cờ)
  function groveNoise(x, y, seedHash) {
    const s1 = Math.sin(x * 0.0021 + seedHash) * Math.cos(y * 0.0021 - seedHash * 0.7);
    const s2 = Math.sin((x + y) * 0.0013 + seedHash * 1.3) * 0.5;
    return 0.5 + 0.34 * s1 + 0.16 * s2; // ~0.0..1.0
  }

  // Cấu hình mật độ & khoảng cách Poisson chuẩn cho từng vùng
  const BIOME_SPACING = {
    camp:            { cell: 175, minDist: 122, fillProb: 0.62, ecoProb: 0.28 },
    forest:          { cell: 158, minDist: 112, fillProb: 0.74, ecoProb: 0.32 },
    fresh_valley:    { cell: 165, minDist: 118, fillProb: 0.68, ecoProb: 0.34 },
    swamp:           { cell: 160, minDist: 112, fillProb: 0.70, ecoProb: 0.38 },
    redwood_steppe:  { cell: 172, minDist: 124, fillProb: 0.64, ecoProb: 0.24 },
    coastal_meadow:  { cell: 168, minDist: 120, fillProb: 0.62, ecoProb: 0.30 },
    forest_glade:    { cell: 160, minDist: 114, fillProb: 0.70, ecoProb: 0.36 },
    frost_foothills: { cell: 166, minDist: 118, fillProb: 0.64, ecoProb: 0.22 },
    charred_canyon:  { cell: 170, minDist: 122, fillProb: 0.62, ecoProb: 0.20 },
    rocky_mountains: { cell: 164, minDist: 116, fillProb: 0.68, ecoProb: 0.22 },
    beach:           { cell: 180, minDist: 128, fillProb: 0.56, ecoProb: 0.24 },
    tropical_islands:{ cell: 168, minDist: 118, fillProb: 0.64, ecoProb: 0.28 },
    deep_ocean:      { cell: 210, minDist: 150, fillProb: 0.45, ecoProb: 0.15 },
    snow_peaks:      { cell: 170, minDist: 122, fillProb: 0.64, ecoProb: 0.22 },
    volcano_ash:     { cell: 168, minDist: 120, fillProb: 0.62, ecoProb: 0.20 },
    steel_ruins:     { cell: 172, minDist: 122, fillProb: 0.64, ecoProb: 0.24 },
    sky_islands:     { cell: 166, minDist: 116, fillProb: 0.62, ecoProb: 0.26 },
    coral_coast:     { cell: 174, minDist: 122, fillProb: 0.56, ecoProb: 0.28 },
    great_river:     { cell: 162, minDist: 114, fillProb: 0.72, ecoProb: 0.36 },
    abyssal_ocean:   { cell: 215, minDist: 155, fillProb: 0.44, ecoProb: 0.16 },
    sun_desert:      { cell: 184, minDist: 132, fillProb: 0.48, ecoProb: 0.20 },
    red_canyon:      { cell: 166, minDist: 118, fillProb: 0.62, ecoProb: 0.24 },
    cave_crystal:    { cell: 150, minDist: 106, fillProb: 0.66, ecoProb: 0.34 },
    cave_abyss:      { cell: 152, minDist: 108, fillProb: 0.60, ecoProb: 0.30 },
    cave:            { cell: 148, minDist: 104, fillProb: 0.66, ecoProb: 0.34 }
  };

  // Bán kính loại trừ theo từng loại công trình
  const STRUCT_CLEAR_RADIUS = {
    stone_gate: 220,
    ancient_arena: 240,
    sky_observatory: 190,
    crystal_mine: 185,
    abandoned_lab: 170,
    waypoint: 170,
    sunken_ship: 170,
    sunken_city: 190,
    abyss_temple: 190,
    fossil_skeleton: 155,
    broken_antenna: 145,
    main_house: 155,
    smelter: 145,
    alchemy_table: 140,
    workbench: 140,
    enhancer: 140,
    mecha_foundry: 145,
    bio_hatchery: 140,
    beacon_tower: 135,
    merchant_shop: 145
  };

  /**
   * Xây dựng bản đồ Exclusion Grid O(1) (Uint8Array) cho toàn zone:
   *  - bit 1: Đường đi chính (biomeGrid === 3) + đệm 1 ô xung quanh
   *  - bit 2: Mặt nước / Nước sâu / Vực trời / Dốc Ramp
   *  - bit 4: Công trình, Doanh trại Camp, Cổng đá, Waypoint, Cửa hang, Cổng phong ấn, Rương báu, Lối chuyển map
   */
  function buildExclusionMask(zone, terrain) {
    const cols = (terrain && terrain.cols) || Math.max(24, Math.ceil(zone.width / 64));
    const rows = (terrain && terrain.rows) || Math.max(24, Math.ceil(zone.height / 64));
    const cellW = (terrain && terrain.cellW) || (zone.width / cols);
    const cellH = (terrain && terrain.cellH) || (zone.height / rows);
    const mask = new Uint8Array(cols * rows);

    const bGrid = terrain && terrain.biomeGrid;
    const wGrid = terrain && terrain.waterDepthGrid;
    const rGrid = terrain && terrain.rampGrid;

    // 1. Quét đường đi (biome=3), mặt nước (biome=1 / waterDepth>=1), vực trời & dốc ramp
    if (bGrid) {
      for (let gy = 0; gy < rows; gy++) {
        const rowOff = gy * cols;
        for (let gx = 0; gx < cols; gx++) {
          const idx = rowOff + gx;
          const b = bGrid[idx];
          if (b === 1 || (wGrid && wGrid[idx] >= 1)) {
            mask[idx] |= 2;
            // Đệm mép nước 1 ô để tán cây/đá lớn không chồm xuống mặt nước sâu
            if (wGrid && wGrid[idx] >= 2) {
              if (gx > 0) mask[idx - 1] |= 2;
              if (gx < cols - 1) mask[idx + 1] |= 2;
              if (gy > 0) mask[idx - cols] |= 2;
              if (gy < rows - 1) mask[idx + cols] |= 2;
            }
          } else if (b === 3) {
            // Đường đi chính + đệm 1 ô hai bên lề đường
            mask[idx] |= 1;
            if (gx > 0) mask[idx - 1] |= 1;
            if (gx < cols - 1) mask[idx + 1] |= 1;
            if (gy > 0) mask[idx - cols] |= 1;
            if (gy < rows - 1) mask[idx + cols] |= 1;
          }
          if (rGrid && rGrid[idx]) {
            mask[idx] |= 2;
          }
        }
      }
    }

    // Helper tô vòng tròn loại trừ vào Uint8Array
    function stampCircle(wx, wy, radius) {
      const rSq = radius * radius;
      const gx0 = Math.max(0, Math.floor((wx - radius) / cellW));
      const gx1 = Math.min(cols - 1, Math.ceil((wx + radius) / cellW));
      const gy0 = Math.max(0, Math.floor((wy - radius) / cellH));
      const gy1 = Math.min(rows - 1, Math.ceil((wy + radius) / cellH));
      for (let gy = gy0; gy <= gy1; gy++) {
        const cy = (gy + 0.5) * cellH;
        const dy = cy - wy;
        const dySq = dy * dy;
        const rowOff = gy * cols;
        for (let gx = gx0; gx <= gx1; gx++) {
          const cx = (gx + 0.5) * cellW;
          const dx = cx - wx;
          if (dx * dx + dySq <= rSq) mask[rowOff + gx] |= 4;
        }
      }
    }

    // Helper tô hình chữ nhật loại trừ (hành lang lối đi / cửa chuyển map)
    function stampRect(x0, y0, x1, y1) {
      const gx0 = Math.max(0, Math.floor(x0 / cellW));
      const gx1 = Math.min(cols - 1, Math.ceil(x1 / cellW));
      const gy0 = Math.max(0, Math.floor(y0 / cellH));
      const gy1 = Math.min(rows - 1, Math.ceil(y1 / cellH));
      for (let gy = gy0; gy <= gy1; gy++) {
        const rowOff = gy * cols;
        for (let gx = gx0; gx <= gx1; gx++) mask[rowOff + gx] |= 4;
      }
    }

    // 2. Doanh Trại Camp: giữ trung tâm hoàn toàn thông thoáng + trục đại lộ 4 hướng
    if (zone.id === 'camp') {
      const cx = zone.width * 0.5;
      const cy = zone.height * 0.5;
      stampCircle(cx, cy, 860);
      stampRect(cx - 160, 0, cx + 160, zone.height); // Đại lộ Bắc - Nam ra Cổng Đá
      stampRect(0, cy - 160, zone.width, cy + 160);  // Đại lộ Tây - Đông
    }

    // 3. Điểm spawn mặc định của zone
    if (typeof zone.spawnX === 'number' && typeof zone.spawnY === 'number') {
      stampCircle(zone.spawnX, zone.spawnY, 220);
    }

    // 4. Mọi công trình (Cổng Đá, Waypoint, Trạm Nghiên Cứu, Công Trình Camp...)
    const structs = zone.structures || [];
    for (let i = 0; i < structs.length; i++) {
      const st = structs[i];
      if (!st) continue;
      stampCircle(st.x, st.y, STRUCT_CLEAR_RADIUS[st.type] || 135);
    }

    // 5. Mọi cửa hang động & cổng dịch chuyển
    const portals = zone.portals || [];
    for (let i = 0; i < portals.length; i++) {
      const pt = portals[i];
      if (!pt) continue;
      stampCircle(pt.x, pt.y, pt.cave ? 230 : 200);
    }

    // 6. Cổng Phong Ấn & Rương Báu trong zone
    const gates = KNG.SEAL_GATES || [];
    for (let i = 0; i < gates.length; i++) {
      if (gates[i] && gates[i].zoneId === zone.id) stampCircle(gates[i].x, gates[i].y, 180);
    }
    const chests = KNG.CHEST_SPAWNS || [];
    for (let i = 0; i < chests.length; i++) {
      if (chests[i] && chests[i].zoneId === zone.id) stampCircle(chests[i].x, chests[i].y, 125);
    }

    // 7. Hành lang cửa chuyển vùng trên 4 cạnh mở
    const nb = zone.neighbors || {};
    if (nb.north) stampRect(zone.width * 0.5 - 260, 0, zone.width * 0.5 + 260, 340);
    if (nb.south) stampRect(zone.width * 0.5 - 260, zone.height - 340, zone.width * 0.5 + 260, zone.height);
    if (nb.west)  stampRect(0, zone.height * 0.5 - 260, 340, zone.height * 0.5 + 260);
    if (nb.east)  stampRect(zone.width - 340, zone.height * 0.5 - 260, zone.width, zone.height * 0.5 + 260);

    return {
      mask: mask,
      cols: cols,
      rows: rows,
      cellW: cellW,
      cellH: cellH,
      isBlocked: function (wx, wy) {
        const gx = Math.floor(wx / cellW);
        const gy = Math.floor(wy / cellH);
        if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) return true;
        return mask[gy * cols + gx] !== 0;
      }
    };
  }

  function pickRockKind(zone, elev, nearCave, rand) {
    const peakBonus = elev >= 3;
    const highBonus = elev >= 2 || nearCave;
    if (zone.id === 'steel_ruins' || zone.id === 'cave_core') {
      return rand() < (peakBonus ? 0.78 : highBonus ? 0.68 : 0.54) ? 'ruin_scrap' : 'metal_node';
    }
    if (zone.id === 'volcano_ash') {
      const r = rand();
      return r < (peakBonus ? 0.66 : highBonus ? 0.56 : 0.36) ? 'obsidian_node' : r < (peakBonus ? 0.90 : 0.80) ? 'sulfur' : 'metal_node';
    }
    if (zone.id === 'snow_peaks' || zone.id === 'cave_ice' || zone.id === 'sky_islands' || zone.id === 'cave_crystal') {
      const r = rand();
      return r < (peakBonus ? 0.76 : highBonus ? 0.66 : 0.46) ? 'crystal_node' : r < (peakBonus ? 0.94 : 0.85) ? 'metal_node' : 'rock';
    }
    if (zone.id === 'red_canyon') {
      const r = rand();
      return r < (peakBonus ? 0.50 : 0.38) ? 'metal_node' : r < 0.72 ? 'crystal_node' : r < 0.88 ? 'jagged_rock' : 'rock';
    }
    if (zone.id === 'sun_desert') {
      const r = rand();
      return r < 0.34 ? 'sulfur' : r < 0.66 ? 'jagged_rock' : r < 0.86 ? 'metal_node' : 'rock';
    }
    if (zone.id === 'coral_coast' || zone.id === 'abyssal_ocean' || zone.id === 'cave_abyss') {
      const r = rand();
      return r < 0.42 ? 'jagged_rock' : r < 0.76 ? 'rock' : 'crystal_node';
    }
    if (zone.id === 'charred_canyon') {
      const r = rand();
      return r < (peakBonus ? 0.58 : highBonus ? 0.46 : 0.28) ? 'obsidian_node' : r < (peakBonus ? 0.84 : 0.72) ? 'sulfur' : 'metal_node';
    }
    if (zone.id === 'frost_foothills') {
      const r = rand();
      return r < (peakBonus ? 0.62 : highBonus ? 0.50 : 0.30) ? 'crystal_node' : r < (peakBonus ? 0.90 : 0.80) ? 'metal_node' : 'rock';
    }
    if (zone.id === 'coastal_meadow' || zone.id === 'forest_glade') {
      const r = rand();
      return r < 0.76 ? 'rock' : r < 0.92 ? 'vine_rock' : 'metal_node';
    }
    if (zone.id === 'rocky_mountains' || zone.id === 'cave_mountain' || zone.id === 'redwood_steppe') {
      const r = rand();
      return r < (peakBonus ? 0.62 : highBonus ? 0.52 : 0.34) ? 'metal_node' : r < (peakBonus ? 0.74 : 0.78) ? 'rock' : 'crystal_node';
    }
    const r = rand();
    if (highBonus) return r < 0.48 ? 'metal_node' : r < 0.84 ? 'rock' : 'crystal_node';
    return r < 0.76 ? 'rock' : r < 0.90 ? 'metal_node' : 'vine_rock';
  }

  /**
   * Sinh danh sách Cây Cối, Bụi Rậm & Đá Quặng bằng Stratified Jittered Grid +
   * Poisson-Disk Spatial Hash (trải đều tự nhiên có khoảng thở, 0 đè đường/nước/công trình)
   */
  function generateBalancedProps(zone, terrain) {
    const props = [];
    const flowers = [];
    if (!zone) return props;

    const ex = buildExclusionMask(zone, terrain);
    const rand = makeRng('kng_v18_props_' + zone.id);
    const seedHash = zone.id.split('').reduce((a, c) => a + c.charCodeAt(0) * 1.37, 0);
    const cfg = zone.isCave ? BIOME_SPACING.cave : (BIOME_SPACING[zone.id] || BIOME_SPACING.forest);
    const flora = (zone.flora && zone.flora.length) ? zone.flora : ['rock'];
    const nb = zone.neighbors || {};
    const closedMargin = zone.isCave ? 110 : (KNG.CLOSED_EDGE_MARGIN || 140);

    const minX = nb.west ? 110 : closedMargin + 45;
    const maxX = nb.east ? zone.width - 110 : zone.width - closedMargin - 45;
    const minY = nb.north ? 110 : closedMargin + 45;
    const maxY = nb.south ? zone.height - 110 : zone.height - closedMargin - 45;

    // Spatial Hash O(1) cho Poisson-Disk Minimum Spacing
    const hashCell = Math.max(64, cfg.minDist);
    const hCols = Math.max(1, Math.ceil(zone.width / hashCell));
    const hRows = Math.max(1, Math.ceil(zone.height / hashCell));
    const grid = new Array(hCols * hRows);
    const minDistSq = cfg.minDist * cfg.minDist;

    function canPlacePoisson(x, y, customDistSq) {
      const dSq = customDistSq || minDistSq;
      const hx = Math.floor(x / hashCell);
      const hy = Math.floor(y / hashCell);
      for (let oy = -1; oy <= 1; oy++) {
        const ny = hy + oy;
        if (ny < 0 || ny >= hRows) continue;
        const rowOff = ny * hCols;
        for (let ox = -1; ox <= 1; ox++) {
          const nx = hx + ox;
          if (nx < 0 || nx >= hCols) continue;
          const bucket = grid[rowOff + nx];
          if (!bucket) continue;
          for (let i = 0; i < bucket.length; i++) {
            const p = bucket[i];
            const dx = p.x - x;
            const dy = p.y - y;
            if (dx * dx + dy * dy < dSq) return false;
          }
        }
      }
      return true;
    }

    function insertPoisson(prop) {
      props.push(prop);
      const hx = Math.max(0, Math.min(hCols - 1, Math.floor(prop.x / hashCell)));
      const hy = Math.max(0, Math.min(hRows - 1, Math.floor(prop.y / hashCell)));
      const idx = hy * hCols + hx;
      if (!grid[idx]) grid[idx] = [];
      grid[idx].push(prop);
    }

    const portals = zone.portals || [];
    const step = cfg.cell;
    const jitterSpan = step * 0.72;
    const jitterPad = step * 0.14;

    // 1. Vòng quét Stratified Jittered Grid (trải đều toàn map, không mảng trống/dày cục bộ)
    for (let gy = minY; gy < maxY - step * 0.3; gy += step) {
      for (let gx = minX; gx < maxX - step * 0.3; gx += step) {
        const x = gx + jitterPad + rand() * jitterSpan;
        const y = gy + jitterPad + rand() * jitterSpan;
        if (x < minX || x > maxX || y < minY || y > maxY) continue;

        // O(1) Exclusion check: cấm đường, nước sâu, công trình, cổng đá, camp, hang động
        if (ex.isBlocked(x, y)) continue;
        if (terrain && ((terrain.isWater && terrain.isWater(x, y)) || (terrain.isSkyVoid && terrain.isSkyVoid(x, y)))) continue;

        // Điều tiết mật độ tự nhiên bằng groveNoise (tạo khoảng thở & cụm rừng hài hòa)
        const nVal = groveNoise(x, y, seedHash);
        const keepProb = cfg.fillProb * (0.55 + nVal * 0.85);
        if (rand() > keepProb) continue;

        if (!canPlacePoisson(x, y, minDistSq)) continue;

        const elev = (terrain && terrain.getElev) ? terrain.getElev(x, y) : 0;
        let nearCave = false;
        for (let p = 0; p < portals.length; p++) {
          if (portals[p].cave && Math.hypot(portals[p].x - x, portals[p].y - y) < 620) {
            nearCave = true;
            break;
          }
        }

        const rockChance = zone.isCave ? 0.92 : (elev >= 2 || nearCave) ? 0.56 : elev === 1 ? 0.42 : 0.24;
        let kind;
        if (rand() < rockChance) {
          kind = pickRockKind(zone, elev, nearCave, rand);
        } else if (terrain && terrain.isSand && terrain.isSand(x, y) && zone.isOcean) {
          kind = 'palm';
        } else {
          const baseF = flora[Math.floor(rand() * flora.length)];
          if ((zone.id === 'snow_peaks' || zone.id === 'frost_foothills') && rand() < 0.48) kind = 'snow_pine';
          else if ((zone.id === 'forest' || zone.id === 'great_river' || zone.id === 'fresh_valley') && rand() < 0.24) kind = 'canopy_ancient';
          else if ((zone.id === 'volcano_ash' || zone.id === 'charred_canyon') && rand() < 0.46) kind = 'charred_tree';
          else if ((zone.id === 'swamp' || zone.id === 'great_river') && rand() < 0.38) kind = 'mangrove_tree';
          else if (zone.id === 'sun_desert' && rand() < 0.72) kind = 'desert_cactus';
          else kind = baseF;
        }

        insertPoisson({
          x: Math.round(x),
          y: Math.round(y),
          kind: kind,
          hp: 60,
          maxHp: 60,
          seed: rand() * 10
        });

        // Điểm xuyết bụi rậm / nấm phát sáng / khúc gỗ rêu cạnh gốc cây (khoảng thở 72px)
        if (!zone.isOcean && !zone.isSky && rand() < cfg.ecoProb) {
          const ang = rand() * Math.PI * 2;
          const dist = 68 + rand() * 34;
          const exX = Math.round(x + Math.cos(ang) * dist);
          const exY = Math.round(y + Math.sin(ang) * dist);
          if (exX >= minX && exX <= maxX && exY >= minY && exY <= maxY && !ex.isBlocked(exX, exY)) {
            if (!terrain || ((!terrain.isWater || !terrain.isWater(exX, exY)) && (!terrain.isSkyVoid || !terrain.isSkyVoid(exX, exY)))) {
              if (canPlacePoisson(exX, exY, 58 * 58)) {
                const ecoKind = (zone.isCave || zone.id === 'swamp')
                  ? 'glow_shroom'
                  : (rand() < 0.44 ? 'bush' : rand() < 0.72 ? 'tall_grass' : rand() < 0.90 ? 'moss_log' : 'glow_shroom');
                insertPoisson({ x: exX, y: exY, kind: ecoKind, hp: 35, maxHp: 35, seed: rand() * 10 });
              }
            }
          }
        }
      }
    }

    // 2. Viền cây/đá tự nhiên dọc các cạnh biên ĐÓNG của lục địa (tôn trọng Exclusion Mask)
    if (!zone.isCave && !zone.isSky && !zone.isOcean) {
      const bStep = 108;
      for (let bx = 52; bx < zone.width - 52; bx += bStep) {
        for (let by = 52; by < zone.height - 52; by += bStep) {
          const onClosed =
            (!nb.north && by < closedMargin - 12) ||
            (!nb.south && by > zone.height - closedMargin + 12) ||
            (!nb.west && bx < closedMargin - 12) ||
            (!nb.east && bx > zone.width - closedMargin + 12);
          if (!onClosed) continue;
          const x = Math.round(bx + (rand() - 0.5) * 32);
          const y = Math.round(by + (rand() - 0.5) * 32);
          if (ex.isBlocked(x, y)) continue;
          if (terrain && terrain.isWater && terrain.isWater(x, y)) continue;
          const bKind = rand() < 0.34
            ? (zone.id === 'steel_ruins' ? 'ruin_scrap' : zone.id === 'volcano_ash' ? 'obsidian_node' : 'rock')
            : flora[Math.floor(rand() * flora.length)];
          props.push({ x: x, y: y, kind: bKind, hp: 999999, maxHp: 999999, border: true, seed: rand() * 10 });
        }
      }
    }

    // 2.5. v2.4.1: Đạo cụ 2.5D đa dạng theo sinh cảnh (Núi cao chót vót, 5 hóa thạch, cây đổ, đá lởm chởm, tinh thể, rong rêu & tảo biển)
    const addLandmark = (kind, count, opts) => {
      opts = opts || {};
      const minSp = opts.minSpacing || 260;
      const minSpSq = minSp * minSp;
      let added = 0, tries = 0;
      const maxTries = count * 22;
      while (added < count && tries < maxTries) {
        tries++;
        const x = Math.round(minX + rand() * Math.max(100, maxX - minX));
        const y = Math.round(minY + rand() * Math.max(100, maxY - minY));
        if (ex.isBlocked(x, y)) continue;
        if (opts.requireShallowWater) {
          if (!terrain || !terrain.isShallowWater || !terrain.isShallowWater(x, y)) continue;
        } else if (terrain && ((terrain.isWater && terrain.isWater(x, y)) || (terrain.isSkyVoid && terrain.isSkyVoid(x, y)))) {
          continue;
        }
        if (opts.minElev !== undefined && terrain && terrain.getElev && terrain.getElev(x, y) < opts.minElev) continue;
        if (!canPlacePoisson(x, y, minSpSq)) continue;
        insertPoisson({
          x, y, kind,
          hp: opts.breakable ? 90 : 999999,
          maxHp: opts.breakable ? 90 : 999999,
          border: !opts.breakable,
          seed: rand()
        });
        added++;
      }
    };

    const st = zone.terrainStyle || '';
    const isPeakZone = ['mountain', 'red_canyon', 'snow', 'frost_foothills', 'volcano', 'charred_canyon', 'desert', 'river', 'canyon', 'valley'].includes(st);
    if (isPeakZone && !zone.isCave && !zone.isSky && zone.id !== 'camp') {
      const peakCnt = ['mountain', 'red_canyon', 'snow', 'volcano'].includes(st) ? 8 : 5;
      addLandmark('towering_peak', peakCnt, { minSpacing: 520, minElev: 0, breakable: false });
    }
    if (['desert', 'red_canyon', 'canyon', 'volcano', 'swamp', 'beach', 'coral_coast', 'ocean', 'abyssal_ocean'].includes(st) || zone.isCave) {
      const fossilPool = (st === 'beach' || st === 'coral_coast' || st === 'ocean' || st === 'abyssal_ocean' || st === 'cave_abyss')
        ? ['fossil_ammonite', 'fossil_spine', 'fossil_ribcage']
        : (st === 'desert' || st === 'volcano' || st === 'canyon' || st === 'red_canyon')
        ? ['fossil_skull', 'fossil_ribcage', 'fossil_spine', 'fossil_jaw_claw']
        : ['fossil_jaw_claw', 'fossil_skull', 'fossil_spine'];
      const fCount = (st === 'desert' || st === 'red_canyon') ? 10 : zone.isCave ? 4 : 6;
      for (let fi = 0; fi < fCount; fi++) {
        addLandmark(fossilPool[fi % fossilPool.length], 1, { minSpacing: 320, breakable: false });
      }
    }
    if (['valley', 'river', 'swamp', 'lake', 'canyon', 'forest_glade'].includes(st) && zone.id !== 'camp') {
      addLandmark('fallen_log', 7, { minSpacing: 300, breakable: true });
    }
    if (['mountain', 'red_canyon', 'canyon', 'snow', 'frost_foothills', 'beach', 'coral_coast', 'abyssal_ocean'].includes(st) || zone.isCave) {
      addLandmark('jagged_rock', zone.isCave ? 6 : 12, { minSpacing: 220, breakable: true });
    }
    if (['volcano', 'charred_canyon'].includes(st)) {
      addLandmark('obsidian_spire', 9, { minSpacing: 260, breakable: true });
    }
    if (['cave_crystal', 'cave_ice', 'cave_mountain', 'snow', 'red_canyon'].includes(st) || zone.id === 'cave_crystal') {
      addLandmark('crystal_cluster', zone.id === 'cave_crystal' ? 14 : 7, { minSpacing: 190, breakable: true });
    }
    if (['valley', 'river', 'swamp', 'lake', 'forest_glade'].includes(st) || zone.isCave) {
      addLandmark('moss_patch', zone.isCave ? 10 : 18, { minSpacing: 160, breakable: false });
      addLandmark('fern_cluster', zone.isCave ? 6 : 14, { minSpacing: 150, breakable: true });
    }
    if (zone.isOcean || st === 'coral_coast' || st === 'river' || st === 'cave_abyss') {
      addLandmark('seaweed_kelp', st === 'river' ? 12 : 20, { minSpacing: 140, requireShallowWater: true, breakable: false });
    }

    // 3. Thảm hoa dại trang trí (cũng né 100% đường đi, mặt nước & công trình)
    if (!zone.isCave) {
      const fc = ['#ff85b3', '#ffe169', '#8cd3ff', '#ffffff', '#ff9d5c'];
      const targetFlowers = Math.min(200, Math.max(80, Math.round((zone.width * zone.height) / 220000)));
      for (let i = 0; i < targetFlowers; i++) {
        const fx = minX + rand() * Math.max(100, maxX - minX);
        const fy = minY + rand() * Math.max(100, maxY - minY);
        if (ex.isBlocked(fx, fy)) continue;
        if (terrain && ((terrain.isWater && terrain.isWater(fx, fy)) || (terrain.isSkyVoid && terrain.isSkyVoid(fx, fy)))) continue;
        flowers.push({ x: Math.round(fx), y: Math.round(fy), c: fc[Math.floor(rand() * fc.length)] });
      }
      zone.flowers = flowers;
    }

    props._balancedV18 = true;
    props._zoneId = zone.id;
    return props;
  }

  // Lọc nhanh danh sách props có sẵn (nếu game.js tự thêm event props)
  function filterPropsByExclusion(props, zone, terrain) {
    if (!Array.isArray(props) || !zone) return props;
    const ex = buildExclusionMask(zone, terrain);
    let write = 0;
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (!p) continue;
      if (!p.border && ex.isBlocked(p.x, p.y)) continue;
      props[write++] = p;
    }
    props.length = write;
    return props;
  }

  // ========================================================================
  // PHẦN 4: HOOK SẠCH VÀO KNG.Render.render (CHẠY 1 LẦN/MAP, 0 TỐN CPU LÚC CHƠI)
  // ========================================================================
  function installZonePropHook() {
    const R = KNG.Render;
    if (!R || typeof R.render !== 'function' || R._worldBalanceV18Hooked) return false;
    R._worldBalanceV18Hooked = true;

    const origRender = R.render;
    R.render = function (ctx, state, vw, vh) {
      // Chi phí vòng lặp thường nhật: đúng 1 phép kiểm tra boolean (0.000ms, 0 GC)
      if (state && state.props && !state.props._balancedV18 && state.zoneId && KNG.ZONES) {
        const zone = KNG.ZONES[state.zoneId];
        if (zone) {
          const terrain = state.terrain || (typeof R.buildZoneTerrain === 'function' ? R.buildZoneTerrain(zone) : null);
          const balanced = generateBalancedProps(zone, terrain);
          // Thay thế tại chỗ để giữ nguyên tham chiếu mảng state.props
          state.props.length = 0;
          for (let i = 0; i < balanced.length; i++) state.props.push(balanced[i]);
          state.props._balancedV18 = true;
          state.props._zoneId = zone.id;
        }
      }
      return origRender.call(this, ctx, state, vw, vh);
    };
    return true;
  }

  // ========================================================================
  // PHẦN 5: XUẤT API & TỰ ĐỘNG KÍCH HOẠT AN TOÀN
  // ========================================================================
  const Module = {
    VERSION: VERSION,
    RECIPE_BALANCE_MAP: RECIPE_BALANCE_MAP,
    BUILDING_SPECIALTY: BUILDING_SPECIALTY,
    BIOME_SPACING: BIOME_SPACING,
    applyRecipeBalance: applyRecipeBalance,
    applyCampUpgradeTables: applyCampUpgradeTables,
    getCampUpgradeCost: getCampUpgradeCost,
    buildExclusionMask: buildExclusionMask,
    generateBalancedProps: generateBalancedProps,
    filterPropsByExclusion: filterPropsByExclusion,
    installZonePropHook: installZonePropHook
  };

  KNG.WorldCraftingBalance = Module;

  // Tự động kích hoạt ngay khi tệp được nạp
  applyRecipeBalance();
  applyCampUpgradeTables();
  installZonePropHook();
})(typeof window !== 'undefined' ? window : globalThis);



