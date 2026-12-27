/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — ARK SPAWN ECOLOGY & DENSITY CONTROLLER v1.9.4
 * File: data/models/ark_spawn_ecology_v194.js
 * ============================================================================
 * Module độc lập (KHÔNG sửa js/game.js).
 * Nạp SAU: data/zones.js, data/creatures.js, expansion_mythic_sauropods_v188.js,
 *          ark_baby_maturation_v187.js, js/game.js.
 *
 * 1. Phân bổ sinh cảnh & trọng số spawn cho ĐỦ 64 loài (59 wild + 5 Boss):
 *    - Khu tân thủ (Bãi Biển, Rừng Nguyên Sinh, Thung Lũng Hồ): ưu tiên loài
 *      hiền & nhỏ-trung bình; khóa tuyệt đối siêu săn mồi (Giga, Rex, Cerberus,
 *      Aether Rex, Mosasaurus) khỏi khu tân thủ & vùng đệm hồi sinh.
 *    - Rừng sâu / Đầm lầy / Núi đá / Đỉnh tuyết / Núi lửa / Đại dương / Tàn tích
 *      Thép / Đảo Bay / 6 Hang động: phân tầng chuẩn Thường (~65%) / Trung cấp
 *      (~25%) / Hiếm & Thần thoại #51–#64 (~8–10%).
 *    - Khóa tuyệt đối thú Thủy Sinh thuần túy (Mosasaurus, Megalodon, Plesiosaur,
 *      Tusoteuthis, Coelacanth, Electric Ray, Mecha Megalodon, Leviathan) chỉ
 *      spawn & di chuyển trong vùng nước sâu, không bao giờ kẹt trên bờ.
 * 2. Kiểm soát mật độ, hiệu năng & chuẩn hóa sinh thái thời gian thực:
 *    - Trần mật độ `targetPop` hợp lý theo diện tích từng vùng + chống dồn cục.
 *    - Cấp độ hoang dã tiến hóa mượt lên tiệm cận `MAX_WILD_LEVEL` (Lv.500+),
 *      tỉ lệ Tinh Anh/Biến dị (~3–5%), và thú Baby đi kèm bố mẹ / mồ côi (~6–10%)
 *      tương thích hoàn toàn với `ark_baby_maturation_v187.js`.
 * ============================================================================
 */
(function () {
  'use strict';

  var VERSION = '1.9.4';
  if (typeof window === 'undefined') return;
  if (window.__KNG_SPAWN_ECOLOGY_V194_INSTALLED__) return;
  window.__KNG_SPAWN_ECOLOGY_V194_INSTALLED__ = true;

  var KNG = (window.KNG = window.KNG || {});

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot((ax || 0) - (bx || 0), (ay || 0) - (by || 0));
  }

  // ==========================================================================
  // 1. DANH SÁCH KHÓA SINH CẢNH THỦY SINH THUẦN TÚY & SIÊU THÚ SĂN MỒI
  // ==========================================================================

  var PURE_AQUATIC_SET = {
    mosasaurus: true,
    megalodon: true,
    plesiosaur: true,
    tusoteuthis: true,
    coelacanth: true,
    electric_ray: true,
    mecha_megalodon: true,
    boss_leviathan: true
  };

  var AMPHIBIOUS_SET = {
    giant_frog: true,
    giant_beaver: true,
    giant_turtle: true,
    sarco: true,
    spinosaurus: true,
    mecha_spino: true,
    swamp_spider: true
  };

  var STARTER_BANNED_APEX = {
    giganotosaurus: true,
    trex: true,
    cerberus: true,
    aether_rex: true,
    mosasaurus: true,
    fire_drake: true,
    ice_wyvern: true,
    crystal_drake: true,
    magma_wyvern: true,
    glacier_wyvern: true
  };

  var SUPER_PREDATORS = {
    giganotosaurus: true,
    trex: true,
    cerberus: true,
    aether_rex: true,
    spinosaurus: true,
    mecha_spino: true,
    mosasaurus: true,
    allosaurus: true,
    fire_drake: true,
    ice_wyvern: true,
    magma_wyvern: true,
    glacier_wyvern: true
  };

  var MYTHIC_EXPANSION_SET = {
    brontosaurus: true,
    brachiosaurus: true,
    diplodocus: true,
    therizinosaurus: true,
    doedicurus: true,
    giganotosaurus: true,
    griffin: true,
    phoenix: true,
    unicorn: true,
    kirin: true,
    roc: true,
    cerberus: true,
    rock_drake: true,
    mosasaurus: true,
    crystal_drake: true,
    magma_wyvern: true,
    glacier_wyvern: true
  };

  // Thông số tỷ lệ sinh thái chuẩn ARK
  var ECO_CONFIG = {
    eliteMinRatio: 0.03,
    eliteTargetRatio: 0.04,
    eliteMaxRatio: 0.05,
    babyMinRatio: 0.06,
    babyTargetRatio: 0.08,
    babyMaxRatio: 0.10,
    babyOrphanChance: 0.25,       // 25% thú con hoang dã là mồ côi, 75% đi kèm bố mẹ cùng loài
    highLevelApexChance: 0.065,   // ~6.5% cơ hội nâng cấp tiệm cận Lv.500+ ở vùng cuối
    highLevelMinCap: 460,
    highLevelMaxCap: 520,
    safeEntryRadius: 760,         // Đẩy thú hung dữ ra xa điểm hồi sinh / cổng dịch chuyển
    antiClumpRadius: 135,         // Khoảng cách tối thiểu giữa 2 thú khác bầy
    apexSpacingRadius: 960,       // Khoảng cách tối thiểu giữa 2 siêu thú săn mồi
    auditIntervalMs: 900          // Chu kỳ kiểm tra chống kẹt nước & chuẩn hóa sinh thái
  };

  // ==========================================================================
  // 2. BẢNG PHÂN BỔ SINH CẢNH, TRẦN MẬT ĐỘ & TRỌNG SỐ SPAWN CHO 19 VÙNG
  //    Tỉ lệ chuẩn mỗi vùng: Thường (~65%) / Trung cấp (~25%) / Hiếm (#51-#64, ~8-10%)
  // ==========================================================================

  var ZONE_ECOLOGY_V194 = {
    camp: {
      targetPop: 0,
      wildLvMin: 1,
      wildLvMax: 1,
      starterSafe: true,
      tiers: { common: [], mid: [], rare: [] }
    },

    // --- KHU TÂN THỦ (ƯU TIÊN HIỀN / NHỎ-TRUNG BÌNH, CẤM SIÊU THÚ SĂN MỒI) ---
    beach: {
      targetPop: 26,
      wildLvMin: 5,
      wildLvMax: 75,
      starterSafe: true,
      tiers: {
        common: [
          { id: 'dodo', w: 16 },
          { id: 'parasaur', w: 14 },
          { id: 'coelacanth', w: 12 },
          { id: 'giant_turtle', w: 10 },
          { id: 'pachy', w: 8 },
          { id: 'giant_beaver', w: 7 }
        ], // 67%
        mid: [
          { id: 'pteranodon', w: 9 },
          { id: 'triceratops', w: 8 },
          { id: 'dilo', w: 5 },
          { id: 'sarco', w: 3 }
        ], // 25%
        rare: [
          { id: 'diplodocus', w: 8 }
        ] // 8%
      }
    },

    forest: {
      targetPop: 38,
      wildLvMin: 5,
      wildLvMax: 90,
      starterSafe: true,
      tiers: {
        common: [
          { id: 'dodo', w: 13 },
          { id: 'parasaur', w: 13 },
          { id: 'triceratops', w: 11 },
          { id: 'compy', w: 9 },
          { id: 'dilo', w: 8 },
          { id: 'pachy', w: 7 },
          { id: 'elk', w: 5 }
        ], // 66%
        mid: [
          { id: 'raptor', w: 7 },
          { id: 'stego', w: 7 },
          { id: 'pteranodon', w: 6 },
          { id: 'brontosaurus', w: 3 },
          { id: 'diplodocus', w: 2 }
        ], // 25%
        rare: [
          { id: 'therizinosaurus', w: 6 },
          { id: 'unicorn', w: 3 }
        ] // 9%
      }
    },

    fresh_valley: {
      targetPop: 28,
      wildLvMin: 10,
      wildLvMax: 110,
      starterSafe: true,
      tiers: {
        common: [
          { id: 'parasaur', w: 13 },
          { id: 'coelacanth', w: 12 },
          { id: 'giant_beaver', w: 12 },
          { id: 'giant_turtle', w: 10 },
          { id: 'giant_frog', w: 9 },
          { id: 'stego', w: 9 }
        ], // 65%
        mid: [
          { id: 'doedicurus', w: 7 },
          { id: 'deinonychus', w: 6 },
          { id: 'argentavis', w: 5 },
          { id: 'brontosaurus', w: 4 },
          { id: 'diplodocus', w: 3 }
        ], // 25%
        rare: [
          { id: 'therizinosaurus', w: 10 }
        ] // 10%
      }
    },

    // --- KHU TRUNG CẤP (RỪNG SÂU / ĐẦM LẦY / THẢO NGUYÊN / NÚI ĐÁ / ĐẢO NHIỆT ĐỚI) ---
    swamp: {
      targetPop: 26,
      wildLvMin: 55,
      wildLvMax: 210,
      tiers: {
        common: [
          { id: 'giant_frog', w: 18 },
          { id: 'swamp_spider', w: 18 },
          { id: 'sarco', w: 16 },
          { id: 'emperor_scorp', w: 13 }
        ], // 65%
        mid: [
          { id: 'terror_bird', w: 13 },
          { id: 'spinosaurus', w: 12 }
        ], // 25%
        rare: [
          { id: 'therizinosaurus', w: 6 },
          { id: 'diplodocus', w: 4 }
        ] // 10%
      }
    },

    redwood_steppe: {
      targetPop: 38,
      wildLvMin: 70,
      wildLvMax: 240,
      tiers: {
        common: [
          { id: 'sabertooth', w: 14 },
          { id: 'carno', w: 13 },
          { id: 'triceratops', w: 12 },
          { id: 'terror_bird', w: 13 },
          { id: 'raptor', w: 13 }
        ], // 65%
        mid: [
          { id: 'allosaurus', w: 8 },
          { id: 'ankylosaurus', w: 6 },
          { id: 'doedicurus', w: 6 },
          { id: 'emperor_scorp', w: 5 }
        ], // 25%
        rare: [
          { id: 'trex', w: 4 },
          { id: 'brachiosaurus', w: 3 },
          { id: 'giganotosaurus', w: 2 },
          { id: 'unicorn', w: 1 }
        ] // 10%
      }
    },

    rocky_mountains: {
      targetPop: 30,
      wildLvMin: 90,
      wildLvMax: 280,
      tiers: {
        common: [
          { id: 'ankylosaurus', w: 15 },
          { id: 'doedicurus', w: 14 },
          { id: 'stego', w: 12 },
          { id: 'sabertooth', w: 12 },
          { id: 'argentavis', w: 12 }
        ], // 65%
        mid: [
          { id: 'cave_bear', w: 8 },
          { id: 'woolly_rhino', w: 7 },
          { id: 'allosaurus', w: 6 },
          { id: 'quetzal', w: 4 }
        ], // 25%
        rare: [
          { id: 'brachiosaurus', w: 2 },
          { id: 'griffin', w: 2 },
          { id: 'rock_drake', w: 2 },
          { id: 'crystal_drake', w: 2 },
          { id: 'giganotosaurus', w: 2 }
        ] // 10%
      }
    },

    tropical_islands: {
      targetPop: 30,
      wildLvMin: 70,
      wildLvMax: 240,
      tiers: {
        common: [
          { id: 'giant_turtle', w: 14 },
          { id: 'coelacanth', w: 13 },
          { id: 'electric_ray', w: 13 },
          { id: 'pteranodon', w: 13 },
          { id: 'deinonychus', w: 12 }
        ], // 65%
        mid: [
          { id: 'megalodon', w: 9 },
          { id: 'argentavis', w: 8 },
          { id: 'spinosaurus', w: 8 }
        ], // 25%
        rare: [
          { id: 'brontosaurus', w: 5 },
          { id: 'mosasaurus', w: 5 }
        ] // 10%
      }
    },

    // --- KHU CAO CẤP & TỐI THƯỢNG (ĐỈNH TUYẾT / NÚI LỬA / ĐẠI DƯƠNG / THÉP / ĐẢO BAY) ---
    deep_ocean: {
      targetPop: 36,
      wildLvMin: 180,
      wildLvMax: 440,
      tiers: {
        common: [
          { id: 'megalodon', w: 26 },
          { id: 'electric_ray', w: 22 },
          { id: 'plesiosaur', w: 17 }
        ], // 65%
        mid: [
          { id: 'tusoteuthis', w: 9 },
          { id: 'sarco', w: 5 },
          { id: 'mecha_megalodon', w: 6 },
          { id: 'mecha_spino', w: 5 }
        ], // 25%
        rare: [
          { id: 'mosasaurus', w: 10 }
        ] // 10%
      }
    },

    frost_foothills: {
      targetPop: 24,
      wildLvMin: 45,
      wildLvMax: 95,
      tiers: {
        common: [
          { id: 'ankylosaurus', w: 18 },
          { id: 'stego', w: 16 },
          { id: 'sabertooth', w: 16 },
          { id: 'elk', w: 15 }
        ],
        mid: [
          { id: 'cave_bear', w: 10 },
          { id: 'woolly_rhino', w: 9 },
          { id: 'argentavis', w: 6 }
        ],
        rare: [
          { id: 'glacier_wyvern', w: 3 },
          { id: 'ice_wyvern', w: 7 }
        ]
      }
    },

    charred_canyon: {
      targetPop: 24,
      wildLvMin: 55,
      wildLvMax: 110,
      tiers: {
        common: [
          { id: 'carno', w: 18 },
          { id: 'ankylosaurus', w: 16 },
          { id: 'sabertooth', w: 16 },
          { id: 'terror_bird', w: 15 }
        ],
        mid: [
          { id: 'allosaurus', w: 10 },
          { id: 'lava_beetle', w: 9 },
          { id: 'emperor_scorp', w: 6 }
        ],
        rare: [
          { id: 'magma_wyvern', w: 3 },
          { id: 'fire_drake', w: 7 }
        ]
      }
    },

    snow_peaks: {
      targetPop: 36,
      wildLvMin: 170,
      wildLvMax: 420,
      tiers: {
        common: [
          { id: 'mammoth', w: 16 },
          { id: 'woolly_rhino', w: 14 },
          { id: 'cave_bear', w: 13 },
          { id: 'sabertooth', w: 12 },
          { id: 'elk', w: 10 }
        ], // 65%
        mid: [
          { id: 'argentavis', w: 14 },
          { id: 'ice_wyvern', w: 11 }
        ], // 25%
        rare: [
          { id: 'griffin', w: 3 },
          { id: 'kirin', w: 2 },
          { id: 'glacier_wyvern', w: 3 },
          { id: 'giganotosaurus', w: 2 }
        ] // 10%
      }
    },

    volcano_ash: {
      targetPop: 28,
      wildLvMin: 210,
      wildLvMax: 470,
      tiers: {
        common: [
          { id: 'lava_beetle', w: 18 },
          { id: 'carno', w: 17 },
          { id: 'allosaurus', w: 16 },
          { id: 'ankylosaurus', w: 14 }
        ], // 65%
        mid: [
          { id: 'trex', w: 10 },
          { id: 'spinosaurus', w: 8 },
          { id: 'fire_drake', w: 7 }
        ], // 25%
        rare: [
          { id: 'phoenix', w: 2 },
          { id: 'cerberus', w: 2 },
          { id: 'magma_wyvern', w: 3 },
          { id: 'rock_drake', w: 1 },
          { id: 'giganotosaurus', w: 2 }
        ] // 10%
      }
    },

    steel_ruins: {
      targetPop: 40,
      wildLvMin: 250,
      wildLvMax: 500,
      tiers: {
        common: [
          { id: 'recon_drone', w: 15 },
          { id: 'chrono_raptor', w: 15 },
          { id: 'aether_trike', w: 13 },
          { id: 'mecha_stego', w: 12 },
          { id: 'cyber_ptera', w: 10 }
        ], // 65%
        mid: [
          { id: 'mecha_spino', w: 13 },
          { id: 'aether_rex', w: 12 }
        ], // 25%
        rare: [
          { id: 'kirin', w: 5 },
          { id: 'cerberus', w: 5 }
        ] // 10%
      }
    },

    sky_islands: {
      targetPop: 28,
      wildLvMin: 200,
      wildLvMax: 460,
      tiers: {
        common: [
          { id: 'pteranodon', w: 17 },
          { id: 'argentavis', w: 16 },
          { id: 'quetzal', w: 12 },
          { id: 'cyber_ptera', w: 10 },
          { id: 'recon_drone', w: 10 }
        ], // 65%
        mid: [
          { id: 'fire_drake', w: 13 },
          { id: 'ice_wyvern', w: 12 }
        ], // 25%
        rare: [
          { id: 'griffin', w: 2 },
          { id: 'phoenix', w: 2 },
          { id: 'kirin', w: 2 },
          { id: 'roc', w: 2 },
          { id: 'glacier_wyvern', w: 2 }
        ] // 10%
      }
    },

    // --- 6 HANG ĐỘNG (MẬT ĐỘ GỌN 8–10, CẤP ĐỘ ĐÚNG TIẾN ĐỘ) ---
    cave_moss: {
      targetPop: 9,
      wildLvMin: 40,
      wildLvMax: 130,
      tiers: {
        common: [{ id: 'compy', w: 34 }, { id: 'swamp_spider', w: 32 }], // 66%
        mid:    [{ id: 'emperor_scorp', w: 25 }], // 25%
        rare:   [{ id: 'giant_frog', w: 6 }, { id: 'crystal_drake', w: 3 }] // 9%
      }
    },

    cave_poison: {
      targetPop: 9,
      wildLvMin: 80,
      wildLvMax: 210,
      tiers: {
        common: [{ id: 'swamp_spider', w: 34 }, { id: 'giant_frog', w: 32 }], // 66%
        mid:    [{ id: 'emperor_scorp', w: 25 }], // 25%
        rare:   [{ id: 'sarco', w: 9 }] // 9%
      }
    },

    cave_mountain: {
      targetPop: 10,
      wildLvMin: 110,
      wildLvMax: 260,
      tiers: {
        common: [{ id: 'ankylosaurus', w: 34 }, { id: 'emperor_scorp', w: 31 }], // 65%
        mid:    [{ id: 'cave_bear', w: 15 }, { id: 'doedicurus', w: 10 }], // 25%
        rare:   [{ id: 'rock_drake', w: 5 }, { id: 'crystal_drake', w: 5 }] // 10%
      }
    },

    cave_coral: {
      targetPop: 9,
      wildLvMin: 100,
      wildLvMax: 240,
      tiers: {
        common: [{ id: 'electric_ray', w: 35 }, { id: 'giant_turtle', w: 30 }], // 65%
        mid:    [{ id: 'megalodon', w: 25 }], // 25%
        rare:   [{ id: 'plesiosaur', w: 10 }] // 10%
      }
    },

    cave_ice: {
      targetPop: 10,
      wildLvMin: 180,
      wildLvMax: 380,
      tiers: {
        common: [{ id: 'cave_bear', w: 34 }, { id: 'woolly_rhino', w: 31 }], // 65%
        mid:    [{ id: 'mammoth', w: 25 }], // 25%
        rare:   [{ id: 'ice_wyvern', w: 10 }] // 10%
      }
    },

    cave_core: {
      targetPop: 10,
      wildLvMin: 280,
      wildLvMax: 500,
      tiers: {
        common: [{ id: 'chrono_raptor', w: 24 }, { id: 'aether_trike', w: 21 }, { id: 'mecha_stego', w: 20 }], // 65%
        mid:    [{ id: 'aether_rex', w: 25 }], // 25%
        rare:   [{ id: 'cerberus', w: 4 }, { id: 'rock_drake', w: 3 }, { id: 'crystal_drake', w: 3 }] // 10%
      }
    },

    // --- v2.4.1: 7 KHU VỰC MỚI (Z12–Z16 + C7–C8) ---
    coral_coast: {
      targetPop: 34,
      wildLvMin: 15,
      wildLvMax: 120,
      tiers: {
        common: [
          { id: 'dodo', w: 15 },
          { id: 'parasaur', w: 14 },
          { id: 'giant_turtle', w: 14 },
          { id: 'coelacanth', w: 12 },
          { id: 'pteranodon', w: 10 }
        ], // 65%
        mid: [
          { id: 'sarco', w: 10 },
          { id: 'electric_ray', w: 8 },
          { id: 'megalodon', w: 7 }
        ], // 25%
        rare: [
          { id: 'diplodocus', w: 6 },
          { id: 'plesiosaur', w: 4 }
        ] // 10%
      }
    },

    great_river: {
      targetPop: 36,
      wildLvMin: 20,
      wildLvMax: 150,
      tiers: {
        common: [
          { id: 'parasaur', w: 14 },
          { id: 'triceratops', w: 13 },
          { id: 'coelacanth', w: 13 },
          { id: 'giant_beaver', w: 13 },
          { id: 'giant_frog', w: 12 }
        ], // 65%
        mid: [
          { id: 'sarco', w: 11 },
          { id: 'spinosaurus', w: 9 },
          { id: 'brontosaurus', w: 5 }
        ], // 25%
        rare: [
          { id: 'therizinosaurus', w: 10 }
        ] // 10%
      }
    },

    abyssal_ocean: {
      targetPop: 38,
      wildLvMin: 180,
      wildLvMax: 340,
      tiers: {
        common: [
          { id: 'coelacanth', w: 16 },
          { id: 'megalodon', w: 20 },
          { id: 'electric_ray', w: 15 },
          { id: 'plesiosaur', w: 14 }
        ], // 65%
        mid: [
          { id: 'tusoteuthis', w: 11 },
          { id: 'mecha_megalodon', w: 8 },
          { id: 'sarco', w: 6 }
        ], // 25%
        rare: [
          { id: 'mosasaurus', w: 6 },
          { id: 'roc', w: 4 }
        ] // 10%
      }
    },

    sun_desert: {
      targetPop: 36,
      wildLvMin: 90,
      wildLvMax: 260,
      tiers: {
        common: [
          { id: 'ankylosaurus', w: 14 },
          { id: 'doedicurus', w: 14 },
          { id: 'raptor', w: 13 },
          { id: 'emperor_scorp', w: 12 },
          { id: 'terror_bird', w: 12 }
        ], // 65%
        mid: [
          { id: 'carno', w: 15 },
          { id: 'roc', w: 10 }
        ], // 25%
        rare: [
          { id: 'phoenix', w: 4 },
          { id: 'cerberus', w: 3 },
          { id: 'magma_wyvern', w: 3 }
        ] // 10%
      }
    },

    red_canyon: {
      targetPop: 38,
      wildLvMin: 120,
      wildLvMax: 300,
      tiers: {
        common: [
          { id: 'ankylosaurus', w: 14 },
          { id: 'doedicurus', w: 13 },
          { id: 'allosaurus', w: 14 },
          { id: 'argentavis', w: 13 },
          { id: 'sabertooth', w: 11 }
        ], // 65%
        mid: [
          { id: 'trex', w: 11 },
          { id: 'brachiosaurus', w: 8 },
          { id: 'griffin', w: 6 }
        ], // 25%
        rare: [
          { id: 'rock_drake', w: 4 },
          { id: 'crystal_drake', w: 3 },
          { id: 'giganotosaurus', w: 3 }
        ] // 10%
      }
    },

    cave_crystal: {
      targetPop: 14,
      wildLvMin: 180,
      wildLvMax: 340,
      tiers: {
        common: [
          { id: 'swamp_spider', w: 25 },
          { id: 'emperor_scorp', w: 22 },
          { id: 'dilo', w: 18 }
        ], // 65%
        mid: [
          { id: 'cave_bear', w: 15 },
          { id: 'rock_drake', w: 10 }
        ], // 25%
        rare: [
          { id: 'crystal_drake', w: 10 }
        ] // 10%
      }
    },

    cave_abyss: {
      targetPop: 14,
      wildLvMin: 190,
      wildLvMax: 360,
      tiers: {
        common: [
          { id: 'coelacanth', w: 22 },
          { id: 'electric_ray', w: 22 },
          { id: 'megalodon', w: 21 }
        ], // 65%
        mid: [
          { id: 'plesiosaur', w: 13 },
          { id: 'sarco', w: 12 }
        ], // 25%
        rare: [
          { id: 'mosasaurus', w: 6 },
          { id: 'tusoteuthis', w: 4 }
        ] // 10%
      }
    }
  };

  // Ánh xạ 5 Boss khu vực để hoàn thiện đủ 64 loài trong hồ sơ sinh thái
  var BOSS_ECOLOGY_V194 = {
    boss_arachne:       { zones: ['cave_poison', 'swamp'],      pureAquatic: false, minLv: 65 },
    boss_wendigo:       { zones: ['cave_ice', 'snow_peaks'],    pureAquatic: false, minLv: 75 },
    boss_ignis_rex:     { zones: ['volcano_ash'],               pureAquatic: false, minLv: 85 },
    boss_leviathan:     { zones: ['deep_ocean', 'cave_coral'],  pureAquatic: true,  minLv: 95 },
    boss_chronos_prime: { zones: ['cave_core', 'steel_ruins'],  pureAquatic: false, minLv: 100 }
  };

  // ==========================================================================
  // 3. XÂY DỰNG TÚI TRỌNG SỐ SPAWN & ÁP DỤNG VÀO KNG.ZONES
  // ==========================================================================

  /**
   * Tạo mảng `creatures` có trọng số (weighted bag) khớp chính xác tỉ lệ Common/Mid/Rare
   * để `spawnEntitiesForZone` trong js/game.js tự động chọn đúng tỉ lệ mà không cần sửa js/game.js.
   */
  function buildWeightedBag(tiers) {
    var bag = [];
    var unique = [];
    var seen = {};
    var weightsMap = {};
    var tierNames = ['common', 'mid', 'rare'];

    for (var t = 0; t < tierNames.length; t++) {
      var tName = tierNames[t];
      var list = (tiers && tiers[tName]) || [];
      for (var i = 0; i < list.length; i++) {
        var entry = list[i];
        if (!entry || !entry.id) continue;
        // Chỉ thêm loài thực sự tồn tại trong KNG.CREATURE_MAP (nếu đã nạp)
        if (KNG.CREATURE_MAP && !KNG.CREATURE_MAP[entry.id]) continue;
        var w = Math.max(1, Math.round(Number(entry.w) || 1));
        weightsMap[entry.id] = { tier: tName, weight: w };
        if (!seen[entry.id]) {
          seen[entry.id] = true;
          unique.push(entry.id);
        }
        // Quy đổi trọng số sang số phiếu (1..12) gọn nhẹ nhưng giữ chính xác tỷ lệ
        var tickets = Math.max(1, Math.round(w / 2.5));
        for (var k = 0; k < tickets; k++) {
          bag.push(entry.id);
        }
      }
    }

    return { bag: bag, unique: unique, weightsMap: weightsMap };
  }

  function applyZoneEcologyTables() {
    if (!KNG.ZONES) return 0;
    var applied = 0;
    var zIds = Object.keys(ZONE_ECOLOGY_V194);

    for (var i = 0; i < zIds.length; i++) {
      var zid = zIds[i];
      var zone = KNG.ZONES[zid];
      var cfg = ZONE_ECOLOGY_V194[zid];
      if (!zone || !cfg) continue;

      zone.targetPop = cfg.targetPop;
      zone.wildLvMin = cfg.wildLvMin;
      zone.wildLvMax = cfg.wildLvMax;
      zone.starterSafe = Boolean(cfg.starterSafe);

      var built = buildWeightedBag(cfg.tiers);
      zone.creatures = built.bag;
      zone.uniqueCreatures = built.unique;
      zone.spawnWeights = built.weightsMap;
      zone.ecoTierRatios = computeTierShares(cfg.tiers);
      applied++;
    }

    // Đảm bảo MAX_WILD_LEVEL hỗ trợ tiệm cận 500+
    if (!KNG.MAX_WILD_LEVEL || KNG.MAX_WILD_LEVEL < 500) {
      KNG.MAX_WILD_LEVEL = 500;
    }

    return applied;
  }

  function computeTierShares(tiers) {
    var sum = { common: 0, mid: 0, rare: 0 };
    ['common', 'mid', 'rare'].forEach(function (k) {
      var arr = (tiers && tiers[k]) || [];
      for (var i = 0; i < arr.length; i++) sum[k] += Number(arr[i].w) || 0;
    });
    var total = sum.common + sum.mid + sum.rare;
    if (total <= 0) return { common: 0, mid: 0, rare: 0 };
    return {
      common: Math.round((sum.common / total) * 100),
      mid: Math.round((sum.mid / total) * 100),
      rare: Math.round((sum.rare / total) * 100)
    };
  }

  // ==========================================================================
  // 4. KHÓA THỦY SINH THUẦN TÚY & KIỂM SOÁT MẬT ĐỘ / TINH ANH / BABY / LV.500+
  // ==========================================================================

  function patchPureAquaticCheck() {
    var origCheck = KNG.isPureAquaticSpecies;
    KNG.isPureAquaticSpecies = function (spec) {
      if (!spec) return false;
      var id = typeof spec === 'string' ? spec : (spec.id || spec.creatureId || '');
      if (AMPHIBIOUS_SET[id]) return false;
      if (PURE_AQUATIC_SET[id]) return true;
      if (typeof origCheck === 'function') return Boolean(origCheck(spec));
      return Boolean(spec.habitat === 'water' && !spec.amphibious && !spec.isSemiAquatic);
    };
  }

  function isDeepWaterPos(terrain, zone, x, y) {
    if (!terrain || !zone || zone.isSky || zone.isLava) return false;
    if (typeof terrain.getWaterDepth === 'function') {
      var minD = terrain.hasDeepWaterTiles ? 2 : 1;
      return terrain.getWaterDepth(x, y) >= minD;
    }
    if (typeof terrain.isDeepWater === 'function') return Boolean(terrain.isDeepWater(x, y));
    if (typeof terrain.isWater === 'function') return Boolean(terrain.isWater(x, y));
    return false;
  }

  function relocateAquaticToDeepWater(ent, zone, terrain) {
    if (!ent || !zone || !terrain) return false;
    if (isDeepWaterPos(terrain, zone, ent.x, ent.y)) return true;

    if (typeof terrain.findNearestDeepWater === 'function') {
      var dw = terrain.findNearestDeepWater(ent.x, ent.y, Math.max(zone.width || 4000, zone.height || 4000));
      if (dw && isFinite(dw.x) && isFinite(dw.y)) {
        ent.x = dw.x;
        ent.y = dw.y;
        ent.prevX = dw.x;
        ent.prevY = dw.y;
        return true;
      }
    }

    // Fallback tìm ngẫu nhiên ô nước sâu trong bản đồ
    var w = zone.width || 3000;
    var h = zone.height || 3000;
    for (var i = 0; i < 40; i++) {
      var rx = 180 + Math.random() * Math.max(100, w - 360);
      var ry = 180 + Math.random() * Math.max(100, h - 360);
      if (isDeepWaterPos(terrain, zone, rx, ry)) {
        ent.x = rx;
        ent.y = ry;
        ent.prevX = rx;
        ent.prevY = ry;
        return true;
      }
    }
    return false;
  }

  function isNearSafeEntry(zone, x, y) {
    if (!zone) return false;
    var r = ECO_CONFIG.safeEntryRadius;
    if (zone.spawnX !== undefined && zone.spawnY !== undefined) {
      if (dist(x, y, zone.spawnX, zone.spawnY) < r) return true;
    }
    if (Array.isArray(zone.portals)) {
      for (var i = 0; i < zone.portals.length; i++) {
        var pt = zone.portals[i];
        if (pt && dist(x, y, pt.x, pt.y) < r) return true;
      }
    }
    return false;
  }

  function rescaleEntityStats(ent) {
    if (!ent || !ent.spec) return;
    var spec = ent.spec;
    var wCap = (KNG.getWorldSettings && Number(KNG.getWorldSettings().wildMaxLevel)) || ECO_CONFIG.highLevelMaxCap;
    var lv = clamp(Math.round(Number(ent.lv) || 1), 1, Math.max(150, wCap));
    ent.lv = lv;
    var elemMult = ent.element ? 1.5 : 1.0;
    var eliteMult = ent.isElite ? 2.5 : 1.0;
    var babyMult = ent.isBaby ? 0.55 : 1.0;
    var baseMult = (1 + (lv - 1) * 0.045) * elemMult * eliteMult * babyMult;
    var newMaxHp = Math.max(30, Math.round((spec.hp || 100) * baseMult));
    var hpRatio = ent.maxHp > 0 ? clamp((ent.hp || newMaxHp) / ent.maxHp, 0.05, 1) : 1;
    ent.maxHp = newMaxHp;
    ent.hp = Math.max(1, Math.round(newMaxHp * hpRatio));
    ent.atk = Math.max(5, Math.round((spec.atk || 15) * baseMult));
    ent.maxTorpor = (typeof KNG.getCreatureMaxTorpor === 'function')
      ? KNG.getCreatureMaxTorpor(spec, lv)
      : (100 + Math.round(lv * 1.2));
    ent.scale = ent.isBaby ? clamp(0.42 + (ent.maturation || 0.08) * 0.45, 0.40, 0.72) : (ent.isElite ? 1.35 : 1.0);
    var baseName = spec.name || ent.creatureId || 'Sinh vật';
    var elemPrefix = (ent.element && KNG.ELEMENTS && KNG.ELEMENTS[ent.element]) ? (KNG.ELEMENTS[ent.element].name + ' ') : '';
    ent.name = (ent.isElite ? '★ ' : '') + elemPrefix + baseName;
  }

  /**
   * Chuẩn hóa quần thể sinh vật đang sống trong vùng hiện tại:
   * - Giữ trần mật độ (cắt bớt thừa nếu vượt targetPop + 4 để chống lag).
   * - Khóa tuyệt đối Thủy Sinh thuần túy trong nước sâu.
   * - Đẩy thú săn mồi ra khỏi vùng hồi sinh / chống dồn cục.
   * - Chuẩn hóa tỉ lệ Tinh Anh (~3–5%), Baby kèm bố mẹ/mồ côi (~6–10%), và Lv.500+ vùng cuối.
   */
  function auditZoneEcology(state) {
    if (!state || !Array.isArray(state.entities) || !state.zoneId) return;
    var zone = KNG.ZONES && KNG.ZONES[state.zoneId];
    if (!zone || zone.safeZone) return;
    var terrain = state.terrain;
    var ents = state.entities;
    var alive = [];

    for (var i = 0; i < ents.length; i++) {
      var e = ents[i];
      if (!e || e.dead) continue;
      alive.push(e);
    }
    if (!alive.length) return;

    // 1. Luôn kiểm tra khóa Thủy Sinh thuần túy (chống kẹt trên bờ mọi lúc)
    for (var a = 0; a < alive.length; a++) {
      var ent = alive[a];
      var cid = ent.creatureId || (ent.spec && ent.spec.id) || '';
      if (PURE_AQUATIC_SET[cid] && terrain) {
        if (!isDeepWaterPos(terrain, zone, ent.x, ent.y)) {
          var ok = relocateAquaticToDeepWater(ent, zone, terrain);
          if (!ok && !ent.isBoss) {
            // Vùng không có nước sâu -> loại bỏ sạch để không bao giờ kẹt bờ
            ent.dead = true;
            ent._ecoRemoved = true;
          }
        }
      }
    }

    // Lọc lại các cá thể mới xuất hiện chưa qua bộ chuẩn hóa v1.9.4
    var unprocessed = [];
    for (var u = 0; u < alive.length; u++) {
      if (!alive[u].dead && !alive[u]._ecoV194Processed) {
        unprocessed.push(alive[u]);
      }
    }
    if (!unprocessed.length) return;

    var cfg = ZONE_ECOLOGY_V194[zone.id];
    var baseTargetPop = (cfg && cfg.targetPop) || zone.targetPop || 28;
    var dinoMult = (KNG.getWorldRates && Number(KNG.getWorldRates().dinoCount)) || 1.0;
    var targetPop = Math.max(4, Math.min(95, Math.round(baseTargetPop * dinoMult)));
    var liveNow = alive.filter(function (x) { return !x.dead && !x.isBoss; });

    // 2. Trần mật độ chống lag (chỉ cắt bớt các cá thể mới spawn vượt quá targetPop + 4 ở xa người chơi)
    var hardCap = targetPop + 4;
    if (liveNow.length > hardCap) {
      var excess = liveNow.length - hardCap;
      for (var ex = unprocessed.length - 1; ex >= 0 && excess > 0; ex--) {
        var cand = unprocessed[ex];
        if (cand.isBoss || cand.isElite || cand.tameProg > 0) continue;
        if (state.player && dist(cand.x, cand.y, state.player.x, state.player.y) < 750) continue;
        cand.dead = true;
        cand._ecoV194Processed = true;
        excess--;
      }
    }

    // Đếm hiện trạng Tinh Anh & Baby trong vùng
    var activeNonBoss = alive.filter(function (x) { return !x.dead && !x.isBoss; });
    var totalCount = activeNonBoss.length;
    var eliteCount = 0;
    var babyCount = 0;
    for (var c = 0; c < activeNonBoss.length; c++) {
      if (activeNonBoss[c].isElite) eliteCount++;
      if (activeNonBoss[c].isBaby) babyCount++;
    }

    var maxElites = Math.max(1, Math.round(targetPop * ECO_CONFIG.eliteMaxRatio));
    var minBabies = Math.max(1, Math.round(targetPop * ECO_CONFIG.babyMinRatio));
    var maxBabies = Math.max(2, Math.round(targetPop * ECO_CONFIG.babyMaxRatio));

    // 3. Xử lý từng cá thể mới sinh: cấm siêu săn mồi ở khu tân thủ, đẩy khỏi safe entry, chống dồn cục, cân bằng Elite/Baby/Lv.500+
    for (var k = 0; k < unprocessed.length; k++) {
      var m = unprocessed[k];
      if (m.dead) continue;
      m._ecoV194Processed = true;
      if (m.isBoss) continue;

      var mid = m.creatureId || (m.spec && m.spec.id) || '';

      // Khu tân thủ: tuyệt đối không cho siêu thú săn mồi tồn tại
      if (zone.starterSafe && STARTER_BANNED_APEX[mid]) {
        m.dead = true;
        continue;
      }

      // Đẩy thú săn mồi / hung dữ ra khỏi vùng đệm hồi sinh
      var isAggro = Boolean(SUPER_PREDATORS[mid] || (m.spec && (m.spec.diet === 'carn' || m.spec.diet === 'mecha')));
      if (isAggro && isNearSafeEntry(zone, m.x, m.y)) {
        var w = zone.width || 4000;
        var h = zone.height || 4000;
        var ang = Math.random() * Math.PI * 2;
        var nx = clamp(m.x + Math.cos(ang) * (ECO_CONFIG.safeEntryRadius + 160), 220, w - 220);
        var ny = clamp(m.y + Math.sin(ang) * (ECO_CONFIG.safeEntryRadius + 160), 220, h - 220);
        if (!PURE_AQUATIC_SET[mid] || isDeepWaterPos(terrain, zone, nx, ny)) {
          m.x = nx; m.y = ny; m.prevX = nx; m.prevY = ny;
        }
      }

      // Chống dồn cục (Anti-Clump)
      var minGap = SUPER_PREDATORS[mid] ? ECO_CONFIG.apexSpacingRadius : ECO_CONFIG.antiClumpRadius;
      for (var p = 0; p < activeNonBoss.length; p++) {
        var other = activeNonBoss[p];
        if (other === m || other.dead) continue;
        // Cho phép thú cùng loài đi theo bầy nhỏ gần nhau (trừ siêu săn mồi)
        if (!SUPER_PREDATORS[mid] && other.creatureId === mid) continue;
        var d = dist(m.x, m.y, other.x, other.y);
        if (d > 0 && d < minGap) {
          var pushAng = Math.atan2(m.y - other.y, m.x - other.x);
          var shift = Math.min(260, (minGap - d) * 0.6);
          var px = clamp(m.x + Math.cos(pushAng) * shift, 200, (zone.width || 4000) - 200);
          var py = clamp(m.y + Math.sin(pushAng) * shift, 200, (zone.height || 4000) - 200);
          if (!terrain || (PURE_AQUATIC_SET[mid] ? isDeepWaterPos(terrain, zone, px, py) : !terrain.isWater(px, py))) {
            m.x = px; m.y = py; m.prevX = px; m.prevY = py;
          }
          break;
        }
      }

      // Chuẩn hóa tỉ lệ Tinh Anh (~3-5%)
      if (m.isElite && eliteCount > maxElites) {
        m.isElite = false;
        eliteCount--;
        rescaleEntityStats(m);
      } else if (!m.isElite && !m.isBaby && !zone.starterSafe && eliteCount < maxElites && Math.random() < ECO_CONFIG.eliteTargetRatio) {
        m.isElite = true;
        eliteCount++;
        rescaleEntityStats(m);
      }

      // Tỉ lệ cá thể cấp cao tiệm cận wildMaxLevel (150–1000) ở các vùng cao cấp
      var curWildCap = (KNG.getWorldSettings && Number(KNG.getWorldSettings().wildMaxLevel)) || 500;
      if (!m.isBaby && (zone.wildLvMax || 0) >= 380 && Math.random() < ECO_CONFIG.highLevelApexChance) {
        var loApex = Math.round(curWildCap * 0.92);
        m.lv = Math.round(loApex + Math.random() * Math.max(10, curWildCap - loApex));
        rescaleEntityStats(m);
      }

      // Chuẩn hóa tỉ lệ Thú Con Baby (~6-10%), tương thích 100% ark_baby_maturation_v187.js
      if (m.isBaby && babyCount > maxBabies) {
        m.isBaby = false;
        babyCount--;
        rescaleEntityStats(m);
      } else if (!m.isBaby && !m.isElite && !m.mecha && babyCount < maxBabies) {
        var needBaby = babyCount < minBabies ? 0.14 : ECO_CONFIG.babyTargetRatio;
        if (Math.random() < needBaby) {
          m.isBaby = true;
          m.maturation = Number((0.03 + Math.random() * 0.16).toFixed(2));
          m.imprintPct = 0;
          babyCount++;
          // 75% gắn theo bố mẹ cùng loài gần đó; 25% là thú con mồ côi
          if (Math.random() >= ECO_CONFIG.babyOrphanChance) {
            var parent = null;
            for (var q = 0; q < activeNonBoss.length; q++) {
              var candP = activeNonBoss[q];
              if (candP !== m && !candP.dead && !candP.isBaby && candP.creatureId === mid) {
                parent = candP;
                break;
              }
            }
            if (parent) {
              m.motherId = parent.id;
              var bx = parent.x + (Math.random() - 0.5) * 90;
              var by = parent.y + (Math.random() - 0.5) * 90;
              if (!PURE_AQUATIC_SET[mid] || isDeepWaterPos(terrain, zone, bx, by)) {
                m.x = bx; m.y = by; m.prevX = bx; m.prevY = by;
              }
            }
          } else {
            m.motherId = null;
            m.isOrphan = true;
          }
          rescaleEntityStats(m);
        }
      }
    }
  }

  // ==========================================================================
  // 5. HOOK KHÔNG XÂM LẤN & API CÔNG KHAI
  // ==========================================================================

  var _latestState = null;
  var _lastAuditTs = 0;

  function hookStateCapture() {
    var R = KNG.Render;
    if (!R || typeof R.render !== 'function' || R.__ecoV194Hooked) return;
    var origRender = R.render;
    R.render = function (ctx, state) {
      if (state) {
        _latestState = state;
        var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        if (now - _lastAuditTs >= ECO_CONFIG.auditIntervalMs) {
          _lastAuditTs = now;
          try {
            auditZoneEcology(state);
          } catch (e) {}
        }
      }
      return origRender.apply(this, arguments);
    };
    R.__ecoV194Hooked = true;
  }

  function installAll() {
    patchPureAquaticCheck();
    var zonesPatched = applyZoneEcologyTables();
    hookStateCapture();

    KNG.SpawnEcologyV194 = {
      version: VERSION,
      CONFIG: ECO_CONFIG,
      PURE_AQUATIC_SET: PURE_AQUATIC_SET,
      STARTER_BANNED_APEX: STARTER_BANNED_APEX,
      MYTHIC_EXPANSION_SET: MYTHIC_EXPANSION_SET,
      ZONE_ECOLOGY: ZONE_ECOLOGY_V194,
      BOSS_ECOLOGY: BOSS_ECOLOGY_V194,
      auditZoneEcology: auditZoneEcology,
      getZoneTierRatios: function (zoneId) {
        var cfg = ZONE_ECOLOGY_V194[zoneId];
        return cfg ? computeTierShares(cfg.tiers) : null;
      },
      reapply: installAll,
      stats: {
        zonesPatched: zonesPatched,
        pureAquaticLocked: Object.keys(PURE_AQUATIC_SET).length,
        bossZonesMapped: Object.keys(BOSS_ECOLOGY_V194).length
      }
    };
  }

  installAll();
  if (typeof document !== 'undefined' && document.addEventListener) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', installAll, { once: true });
    } else {
      setTimeout(installAll, 0);
    }
  }
})();