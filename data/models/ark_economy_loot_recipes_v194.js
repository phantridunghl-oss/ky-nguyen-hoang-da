/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — ARK ECONOMY, LOOT & RECIPES BALANCE v1.9.4
 * File: data/models/ark_economy_loot_recipes_v194.js
 * ============================================================================
 * Module độc lập (KHÔNG sửa js/game.js, KHÔNG bọc KNG.Render.render()).
 * Nạp SAU: data/items.js, data/creatures.js, expansion_mythic_sauropods_v188.js,
 *          js/taming.js, ark_balance_engine.js, world_crafting_balance_v18.js, js/game.js.
 *
 * 1. Môi trường & Ma trận Khai thác (5 bậc công cụ + 18 thú chuyên dụng):
 *    - Tay Không (T0) < Đá (T1) < Sắt (T2) < Thép/Công Nghệ (T3) < Aether (T4).
 *    - Khóa bậc tài nguyên hiếm (đầu game không rơi thừa Hắc Diện Thạch / Aether;
 *      không thiếu Gỗ / Đá / Rơm / Sợi / Da).
 *    - Thú chuyên dụng: Ankylosaurus (Quặng/Pha lê/Hắc Diện Thạch/Aether),
 *      Doedicurus (Đá), Mammoth / Hải Ly / Therizinosaurus (Gỗ/Rơm/Sợi/Quả),
 *      bộ Cổ Dài #51-#53 (Quả/Sợi/Gỗ).
 * 2. Bảng rơi xác sinh vật & Boss cho ĐỦ 64 loài (59 creatures + 5 bosses):
 *    - Phân bậc chuẩn theo sizeTier (1..4) & hệ sinh học / Cơ Khí / Huyền Thoại.
 *    - Scale xác cấp cao, Tinh Anh & Boss, lọc rác cấp thấp, thêm rơi vật phẩm
 *      hiếm / bản vẽ Tinh Anh hợp lý (0 spam túi).
 * 3. Công thức chế tạo (4 bậc tiến hóa) & Nâng cấp Doanh Trại (Lv.1–10):
 *    - Nguyên Thủy -> Sắt/Thép -> Công Nghệ/Mecha -> Aether/Thần Thoại.
 *    - Hỗ trợ đầy đủ Yên cưỡi (bao gồm 14 loài mới #51–#64), Giáp rời 5 mảnh,
 *      Vũ khí, Đạn gây mê & Kibble/Thức ăn thuần hóa.
 * ============================================================================
 */
(function () {
  'use strict';

  var VERSION = '1.9.4';
  if (typeof window === 'undefined') return;
  if (window.__KNG_ECONOMY_LOOT_RECIPES_V194_INSTALLED__) return;
  window.__KNG_ECONOMY_LOOT_RECIPES_V194_INSTALLED__ = true;

  var KNG = (window.KNG = window.KNG || {});

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function randRange(min, max) {
    if (max <= min) return min;
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function cloneCost(obj) {
    var out = {};
    if (!obj) return out;
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var n = Math.max(1, Math.round(Number(obj[k]) || 0));
      if (n > 0) out[k] = n;
    }
    return out;
  }

  // ==========================================================================
  // PHẦN 1: MA TRẬN CÔNG CỤ 5 BẬC & 18 LOÀI THÚ KHAI THÁC CHUYÊN DỤNG
  // ==========================================================================

  /**
   * 5 Bậc Công Cụ chuẩn ARK:
   *  0 = Tay Không (Fists)
   *  1 = Nguyên Thủy / Đá / Xương (Stone / Bone)
   *  2 = Sắt (Iron)
   *  3 = Thép / Công Nghệ (Steel / Tech)
   *  4 = Aether / Plasma / Vũ Khí Boss (Aether / Mythic)
   */
  var TOOL_TIER_YIELD = {
    0: 0.48,
    1: 1.00,
    2: 2.15,
    3: 3.15,
    4: 4.35
  };

  var TOOL_TIER_LABELS = {
    0: 'Tay Không',
    1: 'Đá / Nguyên Thủy',
    2: 'Sắt',
    3: 'Thép / Công Nghệ',
    4: 'Aether / Thần Thoại'
  };

  /**
   * Phân loại công cụ theo ID vũ khí thật trong KNG.WEAPONS (33 vũ khí).
   * Trả về { role: 'hands'|'axe'|'pick'|'blade'|'ranged', tier: 0..4, label }
   */
  function classifyToolV194(weapon) {
    if (!weapon || !weapon.id || weapon.id === 'fists') {
      return { role: 'hands', tier: 0, label: TOOL_TIER_LABELS[0] };
    }
    var id = String(weapon.id);

    // Bậc 4: Aether / Plasma / Boss
    if (
      id === 'plasma_sword' || id === 'plasma_rifle' || id === 'ion_cannon' ||
      id.indexOf('boss_') === 0
    ) {
      var role4 = (id === 'boss_wendigo_scythe' || id === 'boss_ignis_blade') ? 'axe'
        : (id === 'plasma_sword' || id === 'boss_leviathan_trident') ? 'pick'
        : 'ranged';
      return { role: role4, tier: 4, label: TOOL_TIER_LABELS[4] };
    }

    // Bậc 3: Thép / Công Nghệ (Súng hỏa lực cao, Súng điện từ, Súng Axit, EMP)
    if (
      id === 'rifle' || id === 'shotgun' || id === 'sniper' ||
      id === 'grenade_launcher' || id === 'acid_gun' ||
      id === 'tranq_rifle' || id === 'emp_gun'
    ) {
      return { role: 'ranged', tier: 3, label: TOOL_TIER_LABELS[3] };
    }

    // Bậc 2: Sắt (Rìu Sắt, Cuốc Sắt, Kiếm Thép, Nỏ cải tiến, Súng Lục, Súng Hơi)
    if (id === 'iron_axe') return { role: 'axe', tier: 2, label: TOOL_TIER_LABELS[2] };
    if (id === 'iron_pick') return { role: 'pick', tier: 2, label: TOOL_TIER_LABELS[2] };
    if (id === 'iron_sword') return { role: 'blade', tier: 2, label: TOOL_TIER_LABELS[2] };
    if (
      id === 'repeat_xbow' || id === 'harpoon_gun' || id === 'pistol' ||
      id === 'fire_xbow' || id === 'ice_xbow' || id === 'volt_xbow' ||
      id === 'air_tranq'
    ) {
      return { role: 'ranged', tier: 2, label: TOOL_TIER_LABELS[2] };
    }

    // Bậc 1: Đá / Xương / Nguyên Thủy
    if (id === 'stone_axe') return { role: 'axe', tier: 1, label: TOOL_TIER_LABELS[1] };
    if (id === 'stone_pick') return { role: 'pick', tier: 1, label: TOOL_TIER_LABELS[1] };
    if (id === 'bone_spear' || id === 'spiked_club') {
      return { role: 'blade', tier: 1, label: TOOL_TIER_LABELS[1] };
    }
    return { role: 'ranged', tier: 1, label: TOOL_TIER_LABELS[1] };
  }

  /**
   * 18 Loài thú khai thác chuyên dụng chuẩn ARK (bao gồm đủ loài mới #51–#64).
   * - effectiveTier: bậc công cụ tự nhiên khi thú đập mỏ (giúp Anky đập Pha Lê/Hắc Diện Thạch/Aether, Doed đập Đá/Hắc Diện Thạch).
   * - mult: hệ số sản lượng theo loại mỏ/tài nguyên.
   */
  var PET_HARVEST_SPECIALISTS_V194 = {
    ankylosaurus: {
      role: 'Thợ Mỏ Kim Loại & Pha Lê',
      effectiveTier: 4,
      mult: { iron: 3.6, crystal: 3.4, obsidian: 3.2, sulfur: 3.1, aether: 2.6, rock: 2.0, lava: 2.6, ice: 2.2 }
    },
    doedicurus: {
      role: 'Chuyên Gia Khai Thác Đá',
      effectiveTier: 3,
      mult: { rock: 3.8, obsidian: 2.2, iron: 1.5, sulfur: 1.6, lava: 1.8 }
    },
    mammoth: {
      role: 'Voi Ma Mút Đốn Gỗ',
      effectiveTier: 3,
      mult: { tree: 3.5, bush: 1.9, ice: 1.6 }
    },
    giant_beaver: {
      role: 'Hải Ly Khổng Lồ Đốn Gỗ',
      effectiveTier: 2,
      mult: { tree: 3.3, bush: 1.6 }
    },
    therizinosaurus: {
      role: 'Vuốt Kiếm Đa Năng (Gỗ/Sợi/Quả/Thịt)',
      effectiveTier: 3,
      mult: { tree: 3.1, bush: 3.5, corpse: 2.6 }
    },
    brontosaurus: {
      role: 'Cổ Dài Thu Hoạch Quả & Rơm',
      effectiveTier: 3,
      mult: { bush: 3.8, tree: 2.6 }
    },
    brachiosaurus: {
      role: 'Cổ Dài Đốn Gỗ Cổ Thụ',
      effectiveTier: 3,
      mult: { tree: 3.4, bush: 3.0 }
    },
    diplodocus: {
      role: 'Cổ Dài Gom Sợi & Quả',
      effectiveTier: 2,
      mult: { bush: 3.2, tree: 2.2 }
    },
    stego: {
      role: 'Giáp Gai Gom Rơm & Quả',
      effectiveTier: 2,
      mult: { bush: 2.8, tree: 2.0 }
    },
    triceratops: {
      role: 'Ba Sừng Húc Cây & Quả',
      effectiveTier: 2,
      mult: { bush: 2.6, tree: 2.1, rock: 1.3 }
    },
    parasaur: {
      role: 'Trinh Sát Gom Quả Đầu Game',
      effectiveTier: 1,
      mult: { bush: 2.0, tree: 1.4 }
    },
    elk: {
      role: 'Hươu Sừng Gom Rơm & Gỗ',
      effectiveTier: 2,
      mult: { tree: 2.2, bush: 2.0 }
    },
    woolly_rhino: {
      role: 'Tê Giác Lông Xù Phá Đá',
      effectiveTier: 2,
      mult: { rock: 2.4, ice: 2.5, tree: 1.8 }
    },
    cave_bear: {
      role: 'Gấu Hang Gom Sợi & Thịt',
      effectiveTier: 2,
      mult: { bush: 2.5, corpse: 2.2 }
    },
    lava_beetle: {
      role: 'Bọ Dung Nham Khai Thác Lưu Huỳnh',
      effectiveTier: 3,
      mult: { sulfur: 3.2, lava: 3.0, obsidian: 2.2, rock: 1.8 }
    },
    giant_turtle: {
      role: 'Rùa Cổ Đại Khai Thác San Hô',
      effectiveTier: 2,
      mult: { coral: 3.0, rock: 1.5 }
    },
    mecha_stego: {
      role: 'Stego Cơ Khí Khai Thác Tech',
      effectiveTier: 4,
      mult: { tech: 3.2, iron: 2.6, bush: 2.8, tree: 2.2 }
    },
    aether_trike: {
      role: 'Trike Aether Khai Thác Năng Lượng',
      effectiveTier: 4,
      mult: { aether: 3.4, crystal: 2.8, tech: 2.8, iron: 2.4 }
    }
  };

  /**
   * Bậc công cụ tối thiểu để rơi tài nguyên cao cấp (khử tình trạng đầu game
   * cầm tay không / cuốc đá vẫn rơi thừa Hắc Diện Thạch, Pha Lê, Lõi Năng Lượng).
   */
  var NODE_MIN_TIER_FOR_RARE = {
    iron: 1,       // Cuốc đá vẫn lấy được ít quặng sắt (1-2 viên) để lên đời Sắt
    sulfur: 2,     // Lưu huỳnh cần ít nhất Sắt
    crystal: 2,    // Pha lê cần ít nhất Sắt
    lava: 2,       // Đá dung nham cần ít nhất Sắt
    ice: 2,        // Tinh thể băng cần ít nhất Sắt
    obsidian: 2,   // Hắc diện thạch cần ít nhất Sắt (tốt nhất ở Thép/Aether/Anky)
    tech: 2,       // Phế liệu cơ khí cần ít nhất Sắt
    aether: 3      // Mỏ Aether (Tinh thể nguyên tố / Lõi) cần ít nhất Thép/Công Nghệ hoặc Anky/Aether Trike
  };

  var TREE_PROP_KINDS_V205 = {
    tree: true, wood: true, log: true,
    pine: true, oak: true, autumn: true, sakura: true, willow: true,
    bamboo: true, palm: true, big_green: true, big_snow: true,
    dead_tree: true, moss_log: true,
    fallen_log: true, desert_cactus: true, snow_pine: true,
    canopy_ancient: true, charred_tree: true, mangrove_tree: true
  };

  var BUSH_PROP_KINDS_V205 = {
    bush: true, tall_grass: true, glow_shroom: true,
    berry: true, plant: true, fiber: true, shrub: true,
    fern_cluster: true
  };

  /**
   * Danh sách loài thú chuyên thu hoạch gỗ thực sự chuẩn ARK.
   * Các loài thú KHÔNG nằm trong danh sách này (T-Rex, Spino, Mecha Spino, Carno, Raptor,
   * Allo, Griffin, Roc...) vẫn đánh đổ được cây gỗ (tương tác môi trường) nhưng 0% rơi vật phẩm & 0 EXP.
   */
  var WOOD_HARVEST_DINOS = {
    giant_beaver: true,
    mammoth: true,
    therizinosaurus: true,
    brachiosaurus: true,
    brontosaurus: true,
    diplodocus: true,
    stego: true,
    triceratops: true,
    ankylosaurus: true,
    woolly_rhino: true,
    mecha_stego: true,
    aether_trike: true
  };

  function normalizePropKind(propKind) {
    var k = String(propKind || 'tree').toLowerCase();
    if (TREE_PROP_KINDS_V205[k]) return 'tree';
    if (BUSH_PROP_KINDS_V205[k]) return 'bush';
    if (k === 'ore' || k === 'metal' || k === 'metal_node' || k === 'iron_node' || k === 'iron_ore') return 'iron';
    if (k === 'stone' || k === 'boulder' || k === 'rock_node' || k === 'vine_rock' || k === 'jagged_rock') return 'rock';
    if (k === 'crystal_node' || k === 'gem' || k === 'crystal_cluster') return 'crystal';
    if (k === 'sulfur_node') return 'sulfur';
    if (k === 'obsidian_node' || k === 'obsidian_spire') return 'obsidian';
    if (k === 'aether_node' || k === 'element' || k === 'aether_crystal') return 'aether';
    if (k === 'lava_node' || k === 'volcanic') return 'lava';
    if (k === 'ice_node' || k === 'glacier') return 'ice';
    if (k === 'coral_node' || k === 'shell_node' || k === 'clam') return 'coral';
    if (k === 'tech_node' || k === 'wreck' || k === 'mecha_wreck' || k === 'ruin_scrap' || k === 'alloy') return 'tech';
    return k;
  }

  var NODE_SIZE_MULT_MAP = {
    small: 0.65,
    compact: 0.85,
    medium: 1.00,
    large: 1.65,
    giant: 2.45,
    colossal: 2.45
  };

  /**
   * Chuẩn hóa hệ số kích thước tài nguyên (hỗ trợ cả chuỗi 'small'|'compact'|'medium'|'large'|'giant'|'colossal' lẫn số).
   */
  function resolveNodeSizeMult(nodeSize) {
    if (nodeSize === null || nodeSize === undefined || nodeSize === '' || typeof nodeSize === 'boolean') {
      return 1.00;
    }
    if (typeof nodeSize === 'string') {
      var key = nodeSize.trim().toLowerCase();
      if (NODE_SIZE_MULT_MAP[key] !== undefined) {
        return NODE_SIZE_MULT_MAP[key];
      }
      if (!key) return 1.00;
      var parsed = Number(key);
      if (!isNaN(parsed) && isFinite(parsed)) {
        return clamp(parsed, 0.65, 2.5);
      }
      return 1.00;
    }
    var num = Number(nodeSize);
    if (!isNaN(num) && isFinite(num)) {
      return clamp(num, 0.65, 2.5);
    }
    return 1.00;
  }

  /**
   * Tính sản lượng tài nguyên môi trường chuẩn ARK theo bậc công cụ, vai trò (Rìu vs Cuốc)
   * và thú chuyên dụng. Đảm bảo:
   * - Đầu game (T0–T1) giàu Gỗ, Rơm, Đá, Đá Lửa, Sợi, Quả.
   * - Quặng Sắt, Lưu Huỳnh, Pha Lê, Hắc Diện Thạch, Aether tăng tiến rõ rệt từ Sắt -> Thép -> Aether.
   */
  function buildNodeDropsV194(propKind, tool, petSpec, nodeSize) {
    var kind = normalizePropKind(propKind);
    var sizeMult = resolveNodeSizeMult(nodeSize);
    var petId = petSpec && (petSpec.creatureId || petSpec.id) ? String(petSpec.creatureId || petSpec.id) : '';
    var spec = petId ? PET_HARVEST_SPECIALISTS_V194[petId] : null;

    var effTier = tool.tier;
    if (spec && spec.effectiveTier > effTier) {
      effTier = spec.effectiveTier;
    }

    var tierMult = TOOL_TIER_YIELD[effTier] || 1.0;
    var baseScale;
    if (spec && spec.mult && spec.mult[kind]) {
      // Thú chuyên dụng dùng hệ số khai thác riêng (không nhân chồng TOOL_TIER_YIELD[4] gây lạm phát)
      baseScale = (1.35 * spec.mult[kind]) * sizeMult;
    } else if (petId) {
      baseScale = Math.max(1.2, tierMult * 0.85) * sizeMult;
    } else {
      baseScale = tierMult * sizeMult;
    }

    var isAxe = tool.role === 'axe';
    var isPick = tool.role === 'pick';
    var isBareHands = !petId && (tool.tier === 0 || tool.role === 'hands');
    var out = {};

    function add(itemId, rawQty) {
      var q = Math.round(rawQty);
      if (q > 0) out[itemId] = (out[itemId] || 0) + q;
    }

    // Nhân tỉ lệ rơi nguyên liệu hiếm theo sizeMult: cây/mỏ large & giant rơi hiếm cao hơn hẳn small
    function rareChance(baseProb) {
      return clamp(baseProb * sizeMult, 0.02, 0.95);
    }

    if (kind === 'tree') {
      // Tay không đấm cây: lấy ít Gỗ + Rơm tỉ lệ theo kích thước cây (ít hơn cầm Rìu/Cuốc)
      if (isBareHands) {
        add('wood', Math.max(1, 3.6 * baseScale));
        add('thatch', Math.max(1, 3.2 * baseScale));
        return out;
      }
      // Đủ gỗ & rơm ngay từ đầu game; Rìu ưu tiên Gỗ, Cuốc ưu tiên Rơm
      var woodMult = isAxe ? 1.65 : isPick ? 0.72 : (petId === 'mammoth' || petId === 'giant_beaver' || petId === 'brachiosaurus' ? 1.45 : 1.0);
      var thatchMult = isPick ? 1.65 : isAxe ? 0.75 : (petId === 'stego' || petId === 'brontosaurus' ? 1.35 : 1.0);
      add('wood', Math.max(2, 4.2 * baseScale * woodMult));
      add('thatch', Math.max(1, 3.0 * baseScale * thatchMult));
      if (effTier >= 1 || petId === 'giant_beaver' || petId === 'therizinosaurus') {
        if (Math.random() < rareChance(0.28 + effTier * 0.08)) add('resin', Math.max(1, 0.9 * baseScale));
      }
      if (effTier >= 2 && (Math.random() < rareChance(0.22) || petId === 'mammoth' || petId === 'brachiosaurus')) {
        add('ancient_wood', Math.max(1, 0.7 * baseScale));
      }
      return out;
    }

    if (kind === 'bush') {
      // Quả, Sợi, Hạt dồi dào cho đầu game & nấu Kibble/Narcotic (tay không hái bụi bình thường)
      var bushScale = isBareHands ? Math.max(0.85, baseScale * 1.65) : baseScale;
      var fiberMult = (petId === 'therizinosaurus' || petId === 'cave_bear' || isAxe) ? 1.5 : 1.0;
      add('fiber', Math.max(2, 4.4 * bushScale * fiberMult));
      add('berry', Math.max(2, 4.0 * bushScale));
      if (Math.random() < rareChance(0.38)) add('seed', Math.max(1, 1.2 * bushScale));
      if (effTier >= 1 && Math.random() < rareChance(0.20)) add('thatch', Math.max(1, 1.4 * bushScale));
      return out;
    }

    if (kind === 'rock') {
      // Đá & Đá lửa đủ dùng; Rìu/Doed ưu tiên Đá, Cuốc ưu tiên Đá lửa & mảnh Sắt
      var stoneMult = (isAxe || petId === 'doedicurus') ? 1.65 : isPick ? 0.78 : 1.0;
      var flintMult = isPick ? 1.65 : isAxe ? 0.72 : 1.0;
      add('stone', Math.max(2, 4.5 * baseScale * stoneMult));
      add('flint', Math.max(1, 2.8 * baseScale * flintMult));
      if (effTier >= 1 && (isPick || petId === 'ankylosaurus')) {
        if (Math.random() < rareChance(0.28 + effTier * 0.12)) {
          add('iron_ore', Math.max(1, 0.85 * baseScale));
        }
      }
      if (effTier >= 2 && Math.random() < rareChance(0.20)) {
        add('limestone', Math.max(1, 0.75 * baseScale));
      }
      return out;
    }

    if (kind === 'iron') {
      if (effTier < NODE_MIN_TIER_FOR_RARE.iron) {
        // Tay không đập mỏ sắt chỉ văng chút đá vụn
        add('stone', Math.max(1, 2.0 * sizeMult));
        return out;
      }
      var oreRole = isPick ? 1.55 : (petId === 'ankylosaurus' ? 1.45 : 0.90);
      // Ở bậc Đá (T1): rớt vừa đủ 1-3 viên để rèn công cụ Sắt đầu tiên, không quá dư
      var t1Cap = effTier === 1 ? 0.65 : 1.0;
      add('iron_ore', Math.max(1, 3.0 * baseScale * oreRole * t1Cap));
      add('stone', Math.max(1, 2.2 * baseScale * (isAxe ? 1.3 : 0.75)));
      if (effTier >= 2 && Math.random() < rareChance(0.25)) {
        add('flint', Math.max(1, 1.1 * baseScale));
      }
      if (effTier >= 3 && Math.random() < rareChance(0.18)) {
        add('gold_ore', Math.max(1, 0.55 * baseScale));
      }
      return out;
    }

    if (kind === 'sulfur') {
      if (effTier < NODE_MIN_TIER_FOR_RARE.sulfur) {
        add('stone', Math.max(1, 2.2 * sizeMult));
        add('flint', Math.max(1, 1.2 * sizeMult));
        return out;
      }
      var sulfRole = (isPick || petId === 'ankylosaurus' || petId === 'lava_beetle') ? 1.45 : 0.95;
      add('sulfur', Math.max(1, 2.6 * baseScale * sulfRole));
      add('flint', Math.max(1, 1.4 * baseScale));
      add('stone', Math.max(1, 1.2 * baseScale));
      return out;
    }

    if (kind === 'crystal') {
      if (effTier < NODE_MIN_TIER_FOR_RARE.crystal) {
        add('stone', Math.max(1, 2.0 * sizeMult));
        add('flint', Math.max(1, 1.0 * sizeMult));
        return out;
      }
      var cryRole = (isPick || petId === 'ankylosaurus' || petId === 'aether_trike') ? 1.45 : 0.92;
      add('crystal', Math.max(1, 2.2 * baseScale * cryRole));
      add('stone', Math.max(1, 1.1 * baseScale));
      if (effTier >= 3 && Math.random() < rareChance(0.24)) {
        add(Math.random() < 0.5 ? 'blue_crystal' : 'red_crystal', Math.max(1, 0.55 * baseScale));
      }
      if (effTier >= 2 && Math.random() < rareChance(0.14)) {
        add('amber', Math.max(1, Math.round(0.65 * sizeMult)));
      }
      return out;
    }

    if (kind === 'obsidian') {
      if (effTier < NODE_MIN_TIER_FOR_RARE.obsidian) {
        // Không thể đào Hắc Diện Thạch bằng tay không hay cuốc đá
        add('stone', Math.max(1, 2.4 * sizeMult));
        add('flint', Math.max(1, 1.2 * sizeMult));
        return out;
      }
      var obsRole = (isPick || petId === 'ankylosaurus' || petId === 'doedicurus') ? 1.45 : 0.88;
      var t2Gate = effTier === 2 ? 0.58 : 1.0;
      add('obsidian', Math.max(1, 1.9 * baseScale * obsRole * t2Gate));
      add('stone', Math.max(1, 1.2 * baseScale));
      if (effTier >= 3 && Math.random() < rareChance(0.20)) {
        add('iron_ore', Math.max(1, 0.9 * baseScale));
      }
      return out;
    }

    if (kind === 'lava') {
      if (effTier < NODE_MIN_TIER_FOR_RARE.lava) {
        add('stone', Math.max(1, 2.0 * sizeMult));
        return out;
      }
      add('lava_stone', Math.max(1, 2.2 * baseScale * (isPick ? 1.35 : 1.0)));
      if (Math.random() < rareChance(0.45)) add('sulfur', Math.max(1, 1.1 * baseScale));
      if (effTier >= 3 && Math.random() < rareChance(0.28)) add('obsidian', Math.max(1, 0.65 * baseScale));
      return out;
    }

    if (kind === 'ice') {
      if (effTier < NODE_MIN_TIER_FOR_RARE.ice) {
        add('stone', Math.max(1, 2.0 * sizeMult));
        return out;
      }
      add('ice_crystal', Math.max(1, 2.3 * baseScale * (isPick ? 1.35 : 1.0)));
      if (effTier >= 3 && Math.random() < rareChance(0.25)) add('blue_crystal', Math.max(1, 0.65 * baseScale));
      return out;
    }

    if (kind === 'coral') {
      add('shell', Math.max(1, 2.2 * baseScale));
      if (effTier >= 1) add('pearl', Math.max(1, 1.1 * baseScale));
      if (effTier >= 3 && Math.random() < rareChance(0.22)) add('black_pearl', Math.max(1, 0.45 * baseScale));
      return out;
    }

    if (kind === 'tech') {
      if (effTier < NODE_MIN_TIER_FOR_RARE.tech) {
        add('iron_ore', Math.max(1, 1.2 * sizeMult));
        return out;
      }
      add('tech_scrap', Math.max(1, 2.4 * baseScale));
      if (Math.random() < rareChance(0.55)) add('alloy', Math.max(1, 0.95 * baseScale));
      if (effTier >= 3 && Math.random() < rareChance(0.35)) add('chip', Math.max(1, 0.65 * baseScale));
      if (effTier >= 3 && Math.random() < rareChance(0.25)) add('optic_wire', Math.max(1, 0.55 * baseScale));
      return out;
    }

    if (kind === 'aether') {
      if (effTier < NODE_MIN_TIER_FOR_RARE.aether) {
        // Bậc Sắt trở xuống chỉ vỡ ra pha lê thô, không thể cày thừa Tinh Thể Nguyên Tố / Lõi Aether sớm
        if (effTier >= 2) {
          add('crystal', Math.max(1, 1.4 * sizeMult));
        } else {
          add('stone', Math.max(1, 2.0 * sizeMult));
        }
        return out;
      }
      var aetherRole = (isPick || petId === 'ankylosaurus' || petId === 'aether_trike') ? 1.4 : 0.95;
      add('element_crystal', Math.max(1, 1.45 * baseScale * aetherRole));
      add('crystal', Math.max(1, 1.5 * baseScale));
      // Lõi Năng Lượng hiếm và có giá trị cao: chỉ rơi ở T4 hoặc Anky/Aether Trike với tỉ lệ hợp lý
      if (effTier >= 4 && Math.random() < rareChance(0.30)) {
        add('energy_core', sizeMult >= 2.0 ? 2 : 1);
      }
      return out;
    }

    // Fallback an toàn cho prop lạ
    add('wood', Math.max(1, 2.0 * baseScale));
    add('stone', Math.max(1, 1.5 * baseScale));
    return out;
  }

  // ==========================================================================
  // PHẦN 2: BẢNG RƠI XÁC SINH VẬT & BOSS CHO ĐỦ 64 LOÀI (59 CREATURES + 5 BOSS)
  // ==========================================================================

  /**
   * Chuẩn hóa bảng drops cho đủ 64 loài theo sizeTier (1..4) và hệ sinh học.
   * Chỉ sử dụng 100% Item ID có thật trong KNG.ITEMS.
   */
  var SPECIES_DROPS_V194 = {
    // --- NHÓM ĐỘNG VẬT NHỎ (sizeTier 1) ---
    dodo:            { meat: 2, hide: 2, feather: 2 },
    compy:           { meat: 2, hide: 2 },
    dilo:            { meat: 2, hide: 2, venom: 1 },
    raptor:          { meat: 3, hide: 3, bone: 1 },
    deinonychus:     { meat: 3, hide: 2, feather: 4, bone: 1 },
    pachy:           { meat: 3, hide: 2, ancient_horn: 1 },
    lava_beetle:     { chitin: 4, sulfur: 2, lava_stone: 2, oil: 1 },
    coelacanth:      { fish: 3 },
    giant_frog:      { meat: 2, hide: 1, chitin: 2, venom: 2 },
    swamp_spider:    { chitin: 4, venom: 2, venom_fang: 1, acid_gland: 1 },
    giant_beaver:    { meat: 3, hide: 2, fur: 3 },
    terror_bird:     { meat: 3, hide: 2, feather: 4 },
    recon_drone:     { tech_scrap: 3, alloy: 2, chip: 2 },

    // --- NHÓM ĐỘNG VẬT TRUNG BÌNH (sizeTier 2) ---
    sabertooth:      { meat: 4, hide: 3, fur: 4, bone: 2 },
    parasaur:        { meat: 4, hide: 4, bone: 1 },
    stego:           { meat: 5, hide: 4, ancient_horn: 2, bone: 2 },
    triceratops:     { meat: 5, hide: 4, ancient_horn: 3, bone: 2 },
    emperor_scorp:   { chitin: 6, venom: 3, venom_fang: 2, acid_gland: 2 },
    elk:             { meat: 4, hide: 3, fur: 3, ancient_horn: 2 },
    cave_bear:       { meat: 5, prime_meat: 1, hide: 4, fur: 5, bone: 2 },
    woolly_rhino:    { meat: 5, prime_meat: 1, hide: 4, fur: 6, ancient_horn: 3 },
    ankylosaurus:    { meat: 4, hide: 3, chitin: 4, ancient_horn: 2, bone: 2 },
    carno:           { meat: 5, prime_meat: 1, hide: 4, bone: 3, ancient_horn: 1 },
    sarco:           { meat: 5, prime_meat: 1, hide: 5, bone: 2 },
    giant_turtle:    { meat: 4, hide: 3, shell: 5, ancient_horn: 1 },
    electric_ray:    { fish: 4, pearl: 2, oil: 2, element_crystal: 1 },
    pteranodon:      { meat: 3, hide: 3, feather: 5 },
    argentavis:      { meat: 4, prime_meat: 1, hide: 3, feather: 6, bone: 2 },
    chrono_raptor:   { tech_scrap: 5, alloy: 3, chip: 2, optic_wire: 1, oil: 1 },
    cyber_ptera:     { tech_scrap: 5, alloy: 3, chip: 2, optic_wire: 2, oil: 1 },
    doedicurus:      { meat: 4, hide: 4, chitin: 4, bone: 2 },

    // --- NHÓM ĐỘNG VẬT LỚN (sizeTier 3) ---
    mammoth:         { meat: 6, prime_meat: 2, hide: 5, fur: 7, bone: 3, ancient_horn: 2 },
    allosaurus:      { meat: 4, prime_meat: 2, hide: 5, bone: 4 },
    spinosaurus:     { prime_meat: 3, fish: 3, hide: 5, bone: 5, oil: 3 },
    trex:            { prime_meat: 4, hide: 6, bone: 6, ancient_horn: 1 },
    megalodon:       { fish: 6, prime_meat: 2, oil: 3, pearl: 2, bone: 3 },
    plesiosaur:      { meat: 5, prime_meat: 2, oil: 3, pearl: 3, bone: 3 },
    tusoteuthis:     { prime_meat: 2, oil: 5, pearl: 4, black_pearl: 2, venom: 3 },
    quetzal:         { prime_meat: 2, hide: 4, feather: 8, bone: 4 },
    fire_drake:      { prime_meat: 3, hide: 5, feather: 6, lava_stone: 4, element_crystal: 2 },
    ice_wyvern:      { prime_meat: 3, hide: 5, feather: 6, ice_crystal: 4, element_crystal: 2 },
    aether_trike:    { tech_scrap: 6, alloy: 5, chip: 3, optic_wire: 2, oil: 2, energy_core: 1 },
    mecha_stego:     { tech_scrap: 6, alloy: 5, chip: 3, oil: 2, element_crystal: 1 },
    mecha_megalodon: { tech_scrap: 6, alloy: 5, chip: 3, oil: 3, black_pearl: 1, energy_core: 1 },
    mecha_spino:     { tech_scrap: 7, alloy: 6, chip: 4, optic_wire: 2, oil: 3, energy_core: 2 },
    aether_rex:      { tech_scrap: 9, alloy: 8, chip: 5, optic_wire: 3, oil: 3, energy_core: 2, element_crystal: 2 },
    diplodocus:      { meat: 6, prime_meat: 2, hide: 6, bone: 5 },
    therizinosaurus: { meat: 4, prime_meat: 2, hide: 5, feather: 7, bone: 4 },
    griffin:         { prime_meat: 3, hide: 4, feather: 8, bone: 3, element_crystal: 2 },
    phoenix:         { feather: 10, sulfur: 5, lava_stone: 4, red_crystal: 3, element_crystal: 3 },
    unicorn:         { prime_meat: 2, hide: 4, ancient_horn: 4, crystal: 4, element_crystal: 3 },
    kirin:           { prime_meat: 3, hide: 4, ancient_horn: 4, blue_crystal: 4, element_crystal: 4 },
    cerberus:        { prime_meat: 4, hide: 5, bone: 6, lava_stone: 4, venom_fang: 3, element_crystal: 3 },
    rock_drake:      { prime_meat: 3, hide: 5, feather: 8, crystal: 4, element_crystal: 3 },
    crystal_drake:   { prime_meat: 3, hide: 5, crystal: 6, blue_crystal: 3, element_crystal: 3 },

    // --- NHÓM KHỔNG LỒ / SIÊU THÚ (sizeTier 4) ---
    brontosaurus:    { meat: 7, prime_meat: 4, hide: 8, bone: 7 },
    brachiosaurus:   { meat: 8, prime_meat: 5, hide: 9, bone: 8, ancient_horn: 2 },
    giganotosaurus:  { prime_meat: 7, hide: 9, bone: 10, ancient_horn: 4, element_crystal: 3 },
    roc:             { prime_meat: 5, hide: 6, feather: 12, bone: 6, element_crystal: 3 },
    mosasaurus:      { prime_meat: 6, fish: 6, oil: 6, pearl: 6, black_pearl: 4, bone: 6 },
    magma_wyvern:    { prime_meat: 5, hide: 6, obsidian: 4, sulfur: 5, lava_stone: 5, red_crystal: 3, element_crystal: 3 },
    glacier_wyvern:  { prime_meat: 5, hide: 6, crystal: 5, ice_crystal: 6, blue_crystal: 3, element_crystal: 3 },

    // --- 5 BOSS KHU VỰC (Huyết Thanh Boss + Nguyên Tố + Đặc Sản) ---
    boss_arachne:       { chitin: 18, venom: 14, venom_fang: 6, acid_gland: 6, element_crystal: 14, energy_core: 4, boss_tribute: 1 },
    boss_wendigo:       { prime_meat: 10, fur: 18, hide: 14, ice_crystal: 16, element_crystal: 18, energy_core: 5, boss_tribute: 1 },
    boss_ignis_rex:     { prime_meat: 12, hide: 14, bone: 14, lava_stone: 18, obsidian: 8, element_crystal: 22, energy_core: 6, boss_tribute: 1 },
    boss_leviathan:     { prime_meat: 10, black_pearl: 18, pearl: 22, shell: 14, element_crystal: 28, energy_core: 8, boss_tribute: 2 },
    boss_chronos_prime: { tech_scrap: 30, alloy: 34, chip: 20, optic_wire: 12, element_crystal: 36, energy_core: 14, boss_tribute: 2 }
  };

  /**
   * Vật phẩm "rác cấp thấp" cần lọc bớt trên xác sinh vật cấp cao (Lv>=45), Tinh Anh hoặc Boss
   * khi xác đã có nguyên liệu bậc cao hơn (tránh đầy túi vì 1-2 miếng thịt vụn / đá).
   */
  var LOW_TIER_JUNK_ON_HIGH = { stone: true, thatch: true, berry: true, flint: true };

  var CORPSE_PICK_FAVORED = {
    meat: true, prime_meat: true, fish: true, bone: true,
    element_crystal: true, energy_core: true, tech_scrap: true,
    alloy: true, chip: true, oil: true, pearl: true, black_pearl: true
  };
  var CORPSE_AXE_FAVORED = {
    hide: true, fur: true, feather: true, chitin: true, shell: true,
    ancient_horn: true, venom: true, venom_fang: true, acid_gland: true, optic_wire: true
  };

  /**
   * Tính sản lượng thu hoạch xác sinh vật theo loài, sizeTier, cấp độ, Tinh Anh/Boss và công cụ/thú.
   */
  function buildCorpseDropsV194(corpseSpec, tool, petSpec, nodeSize, corpseMeta) {
    var specId = corpseSpec && corpseSpec.id ? String(corpseSpec.id) : '';
    var baseDrops = (specId && SPECIES_DROPS_V194[specId]) || (corpseSpec && corpseSpec.drops) || { meat: 2, hide: 2 };
    var sizeTier = clamp(Number((corpseSpec && corpseSpec.sizeTier) || (corpseMeta && corpseMeta.sizeTier) || 1), 1, 4);
    var lv = clamp(Number((corpseMeta && corpseMeta.lv) || (corpseSpec && corpseSpec.baseLv) || 10), 1, 150);
    var isElite = Boolean((corpseMeta && corpseMeta.isElite) || (corpseSpec && corpseSpec.isElite));
    var isBoss = Boolean((corpseMeta && corpseMeta.isBoss) || (specId.indexOf('boss_') === 0));

    var tierMult = TOOL_TIER_YIELD[tool.tier] || 1.0;
    var petId = petSpec && (petSpec.creatureId || petSpec.id) ? String(petSpec.creatureId || petSpec.id) : '';
    var petData = petId ? PET_HARVEST_SPECIALISTS_V194[petId] : null;
    var petMult = (petData && petData.mult && petData.mult.corpse) ? petData.mult.corpse : (petId ? 1.35 : 1.0);
    var lvMult = 1 + Math.min(0.65, (lv - 1) * 0.008);
    var rankMult = isBoss ? 1.55 : isElite ? 1.45 : 1.0;
    var sizeFactor = clamp(resolveNodeSizeMult(nodeSize), 0.65, 2.2);

    var out = {};
    var hasPrime = Boolean(baseDrops.prime_meat);
    var keys = Object.keys(baseDrops);

    for (var i = 0; i < keys.length; i++) {
      var itemId = keys[i];
      var baseQty = Number(baseDrops[itemId]) || 0;
      if (baseQty <= 0) continue;

      // Chống spam rác cấp thấp trên xác cấp cao / Tinh Anh / Boss
      if ((lv >= 45 || isElite || isBoss) && LOW_TIER_JUNK_ON_HIGH[itemId]) continue;
      if ((isElite || isBoss) && itemId === 'meat' && hasPrime) continue;

      var roleMult = 1.0;
      if (tool.role === 'pick' && CORPSE_PICK_FAVORED[itemId]) roleMult = 1.48;
      else if (tool.role === 'axe' && CORPSE_AXE_FAVORED[itemId]) roleMult = 1.52;
      else if (tool.role === 'blade') roleMult = 1.25;
      else if (tool.role === 'hands') roleMult = 0.65;

      // Không nhân quá lố boss_tribute hay energy_core
      var qty;
      if (itemId === 'boss_tribute') {
        qty = Math.max(1, Math.round(baseQty));
      } else if (itemId === 'energy_core' || itemId === 'black_pearl' || itemId === 'element_crystal') {
        qty = Math.max(1, Math.round(baseQty * Math.min(2.2, 0.75 + tool.tier * 0.28) * (isElite ? 1.35 : 1.0)));
      } else {
        qty = Math.max(1, Math.round(baseQty * tierMult * 0.58 * roleMult * petMult * lvMult * rankMult * sizeFactor));
      }

      // Giới hạn trần mỗi lần chặt để giữ cân bằng trọng lượng & tiến độ
      var cap = isBoss ? 48 : (sizeTier >= 4 ? 32 : sizeTier === 3 ? 22 : sizeTier === 2 ? 14 : 9);
      out[itemId] = Math.min(cap, qty);
    }

    // Thưởng thêm nguyên liệu quý cho xác Tinh Anh
    if (isElite && !isBoss) {
      if (corpseSpec && (corpseSpec.isMecha || corpseSpec.category === 'mecha')) {
        out.energy_core = (out.energy_core || 0) + 1;
        out.chip = (out.chip || 0) + 2;
      } else {
        out.prime_meat = (out.prime_meat || 0) + Math.max(1, sizeTier);
        if (lv >= 35) out.element_crystal = (out.element_crystal || 0) + Math.max(1, Math.floor(sizeTier / 2) + 1);
      }
    }

    // Thưởng thêm Tuyến Axit cho quái hệ Độc hoặc sinh vật sống tại Đầm Lầy / Hang Độc (v2.2.12)
    if (!out.acid_gland && corpseMeta && (corpseMeta.element === 'poison' || corpseMeta.zoneId === 'swamp' || corpseMeta.zoneId === 'cave_poison')) {
      var agChance = corpseMeta.element === 'poison' ? 0.5 : 0.35;
      if (Math.random() < agChance) {
        out.acid_gland = (isElite || lv >= 35) ? 2 : 1;
      }
    }

    return out;
  }

  /**
   * Hệ thống rơi vật phẩm hiếm / bản vẽ hợp lý cho Tinh Anh (isElite), Thú cấp cao (>=55) & Boss.
   * Không spam rác, chỉ chọn 1–2 món giá trị thực tế vào kho.
   */
  var ELITE_RARE_LOOT_TABLE = [
    { id: 'amber',            min: 1, max: 3, weight: 24, minLv: 15 },
    { id: 'tame_booster',     min: 1, max: 1, weight: 18, minLv: 20 },
    { id: 'pet_exp_potion',   min: 1, max: 2, weight: 18, minLv: 25 },
    { id: 'element_crystal',  min: 2, max: 5, weight: 20, minLv: 30 },
    { id: 'protect_charm',    min: 1, max: 1, weight: 10, minLv: 35 },
    { id: 'black_pearl',      min: 2, max: 4, weight: 12, minLv: 45 },
    { id: 'energy_core',      min: 1, max: 2, weight: 10, minLv: 50 },
    { id: 'awakening_elixir', min: 1, max: 1, weight: 6,  minLv: 60 },
    { id: 'mindwipe_tonic',   min: 1, max: 1, weight: 5,  minLv: 55 }
  ];

  function rollRareBonusLoot(meta) {
    if (!meta) return null;
    var lv = Number(meta.lv) || 1;
    var isBoss = Boolean(meta.isBoss);
    var isElite = Boolean(meta.isElite);

    var chance = isBoss ? 1.0 : isElite ? 0.68 : (lv >= 60 ? 0.24 : lv >= 45 ? 0.12 : 0);
    if (chance <= 0 || Math.random() > chance) return null;

    var pool = [];
    var totalW = 0;
    for (var i = 0; i < ELITE_RARE_LOOT_TABLE.length; i++) {
      var row = ELITE_RARE_LOOT_TABLE[i];
      if (lv >= row.minLv || isBoss) {
        pool.push(row);
        totalW += row.weight;
      }
    }
    if (!pool.length || totalW <= 0) return null;

    var rollCount = isBoss ? 2 : 1;
    var bonus = {};
    for (var r = 0; r < rollCount; r++) {
      var pick = Math.random() * totalW;
      var acc = 0;
      for (var j = 0; j < pool.length; j++) {
        acc += pool[j].weight;
        if (pick <= acc) {
          var item = pool[j];
          var qty = randRange(item.min, item.max);
          bonus[item.id] = (bonus[item.id] || 0) + qty;
          break;
        }
      }
    }
    return bonus;
  }

  // ==========================================================================
  // PHẦN 3: CÔNG THỨC CHẾ TẠO 4 BẬC TIẾN HÓA, YÊN 14 LOÀI MỚI & GIÁP 5 MẢNH
  // ==========================================================================

  /**
   * 2 Yên cưỡi chuyên biệt cho 14 loài mới #51–#64 (vẫn giữ tương thích 100% với saddle_quantum).
   */
  var NEW_SADDLE_ITEMS = {
    saddle_sauropod: {
      name: 'Yên Cổ Dài & Siêu Thú',
      icon: '🦕',
      cat: 'saddle',
      weight: 5.5,
      desc: 'Yên khung thép gia cường dành cho siêu thú Cổ Dài (Bronto, Brachio, Diplo), Giga & Mosasaurus.'
    },
    saddle_mythic: {
      name: 'Yên Thần Thú Aether',
      icon: '🦅',
      cat: 'saddle',
      weight: 4.5,
      desc: 'Yên cộng hưởng nguyên tố dành cho Thần Thú (Griffin, Phoenix, Kỳ Lân, Kirin, Roc, Cerberus, Rock Drake, Crystal Drake, Magma/Glacier Wyvern).'
    }
  };

  var SPECIES_SADDLE_OVERRIDE = {
    brontosaurus: 'saddle_sauropod',
    brachiosaurus: 'saddle_sauropod',
    diplodocus: 'saddle_sauropod',
    giganotosaurus: 'saddle_sauropod',
    mosasaurus: 'saddle_sauropod',
    griffin: 'saddle_mythic',
    phoenix: 'saddle_mythic',
    unicorn: 'saddle_mythic',
    kirin: 'saddle_mythic',
    roc: 'saddle_mythic',
    cerberus: 'saddle_mythic',
    rock_drake: 'saddle_mythic',
    crystal_drake: 'saddle_mythic',
    magma_wyvern: 'saddle_mythic',
    glacier_wyvern: 'saddle_mythic',
    therizinosaurus: 'saddle_land',
    doedicurus: 'saddle_land'
  };

  /**
   * Tỉ lệ chi phí cho 5 mảnh giáp rời (tổng = 1.00):
   * Mũ 20%, Áo 30%, Quần 24%, Găng 13%, Giày 13%.
   */
  var ARMOR_PART_WEIGHTS = {
    head: 0.20,
    chest: 0.30,
    legs: 0.24,
    hands: 0.13,
    feet: 0.13
  };

  function computeArmorPartCost(fullSetCost, partKey) {
    var ratio = ARMOR_PART_WEIGHTS[partKey] || 0.20;
    var out = {};
    var keys = Object.keys(fullSetCost || {});
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var base = Number(fullSetCost[k]) || 0;
      if (base <= 0) continue;
      // Vật phẩm hiếm số lượng 1 (như boss_tribute) chỉ yêu cầu trên mảnh Áo/Mũ hoặc giữ tối thiểu 1 nếu base >= 2
      if (k === 'boss_tribute') {
        if (partKey === 'chest') out[k] = 1;
        continue;
      }
      out[k] = Math.max(1, Math.round(base * ratio));
    }
    return out;
  }

  /**
   * Bảng cân chỉnh chi phí công thức theo 4 Bậc Tiến Hóa rõ ràng:
   *  - Era 1 (Nguyên Thủy): Gỗ, Đá, Rơm, Sợi, Da, Xương, Quả
   *  - Era 2 (Sắt / Thép): Phôi Sắt, Lưu Huỳnh, Dầu, Vỏ Cứng, Ngọc Trai, Pha Lê
   *  - Era 3 (Công Nghệ / Mecha): Hợp Kim, Chip, Dây Quang Học, Hắc Diện Thạch, Lõi
   *  - Era 4 (Aether / Thần Thoại): Tinh Thể Nguyên Tố, Ngọc Trai Đen, Lõi Năng Lượng, Huyết Thanh Boss
   *
   * Key định dạng: "item:<id>", "weapon:<id>", "armor:<id>", "pet:<id>"
   */
  var RECIPE_BALANCE_V194 = {
    // ===== BẬC 1: NGUYÊN THỦY (PRIMITIVE — v2.5.0 smooth curve) =====
    'weapon:stone_axe':      { era: 1, qty: 1, craftTime: 1.8, cost: { wood: 3, thatch: 2, stone: 2 } },
    'weapon:stone_pick':     { era: 1, qty: 1, craftTime: 1.8, cost: { wood: 3, thatch: 2, stone: 2 } },
    'item:bola':             { era: 1, qty: 2, craftTime: 2.0, cost: { wood: 3, stone: 2, fiber: 5, hide: 2 } },
    'weapon:bone_spear':     { era: 1, qty: 1, craftTime: 2.2, cost: { wood: 5, fiber: 3, bone: 2 } },
    'weapon:spiked_club':    { era: 1, qty: 1, craftTime: 2.2, cost: { wood: 6, fiber: 3, flint: 2 } },
    'weapon:bow':            { era: 1, qty: 1, craftTime: 2.6, cost: { wood: 8, fiber: 6, hide: 2 } },
    'weapon:blowpipe':       { era: 1, qty: 1, craftTime: 2.2, cost: { wood: 4, fiber: 3 } },
    'item:tranq_dart':       { era: 1, qty: 16, craftTime: 1.8, cost: { wood: 2, fiber: 2, berry: 3 } },
    'item:narcotic':         { era: 1, qty: 5, craftTime: 1.8, cost: { berry: 5, resin: 1 } },
    'armor:armor_cloth':     { era: 1, qty: 1, craftTime: 2.5, cost: { fiber: 10, thatch: 5 } },
    'armor:armor_hide':      { era: 1, qty: 1, craftTime: 3.2, cost: { hide: 12, fiber: 6 } },
    'armor:armor_fur':       { era: 1, qty: 1, craftTime: 4.2, cost: { fur: 14, hide: 8, fiber: 6 } },
    'item:saddle_land':      { era: 1, qty: 1, craftTime: 3.5, cost: { hide: 10, wood: 6, fiber: 6 } },
    'item:kibble_basic':     { era: 1, qty: 4, craftTime: 2.5, cost: { egg_small: 1, berry: 4, fiber: 3, cooked_meat: 1 } },
    'item:spyglass':         { era: 1, qty: 1, craftTime: 2.8, cost: { wood: 4, crystal: 2, fiber: 4 } },
    'item:flippers':         { era: 1, qty: 1, craftTime: 3.0, cost: { hide: 8, shell: 4, fiber: 5 } },

    // ===== BẬC 2: SẮT / THÉP (IRON & STEEL) =====
    'item:iron_ingot':       { era: 2, qty: 2, craftTime: 2.5, cost: { iron_ore: 2, wood: 2 } },
    'weapon:iron_axe':       { era: 2, qty: 1, craftTime: 3.5, cost: { iron_ingot: 4, wood: 3, hide: 2 } },
    'weapon:iron_pick':      { era: 2, qty: 1, craftTime: 3.5, cost: { iron_ingot: 4, wood: 3, hide: 2 } },
    'weapon:iron_sword':     { era: 2, qty: 1, craftTime: 4.0, cost: { iron_ingot: 6, wood: 2, hide: 3 } },
    'weapon:repeat_xbow':    { era: 2, qty: 1, craftTime: 4.5, cost: { iron_ingot: 5, wood: 6, fiber: 6, resin: 2 } },
    'weapon:harpoon_gun':    { era: 2, qty: 1, craftTime: 5.0, cost: { iron_ingot: 6, wood: 5, fiber: 6, chitin: 3 } },
    'item:ammo':             { era: 2, qty: 30, craftTime: 2.2, cost: { iron_ingot: 1, sulfur: 2, charcoal: 1 } },
    'weapon:pistol':         { era: 2, qty: 1, craftTime: 5.0, cost: { iron_ingot: 5, wood: 2, sulfur: 2 } },
    'weapon:air_tranq':      { era: 2, qty: 1, craftTime: 4.5, cost: { iron_ingot: 5, wood: 4, narcotic: 3 } },
    'weapon:fire_xbow':      { era: 2, qty: 1, craftTime: 5.5, cost: { iron_ingot: 6, wood: 5, lava_stone: 4, red_crystal: 2 } },
    'weapon:ice_xbow':       { era: 2, qty: 1, craftTime: 5.5, cost: { iron_ingot: 6, wood: 5, ice_crystal: 4, blue_crystal: 2 } },
    'weapon:volt_xbow':      { era: 2, qty: 1, craftTime: 5.5, cost: { iron_ingot: 6, wood: 5, chip: 2, element_crystal: 1 } },
    'armor:armor_chitin':    { era: 2, qty: 1, craftTime: 5.2, cost: { chitin: 16, hide: 10, iron_ingot: 5 } },
    'armor:diving_suit':     { era: 2, qty: 1, craftTime: 5.8, cost: { hide: 12, chitin: 10, pearl: 5, iron_ingot: 5 } },
    'armor:armor_steel':     { era: 2, qty: 1, craftTime: 6.8, cost: { iron_ingot: 16, alloy: 5, hide: 8 } },
    'item:saddle_water':     { era: 2, qty: 1, craftTime: 4.5, cost: { hide: 12, chitin: 6, iron_ingot: 5, pearl: 2 } },
    'item:saddle_air':       { era: 2, qty: 1, craftTime: 5.2, cost: { hide: 12, feather: 10, iron_ingot: 6, fiber: 6 } },
    'item:kibble_regular':   { era: 2, qty: 4, craftTime: 3.0, cost: { egg_med: 1, berry: 5, fiber: 4, cooked_meat: 2 } },
    'item:kibble_superior':  { era: 2, qty: 3, craftTime: 3.5, cost: { egg_large: 1, berry: 5, fiber: 4, prime_meat: 1 } },
    'item:grappling_hook':   { era: 2, qty: 3, craftTime: 3.0, cost: { iron_ingot: 3, fiber: 8, resin: 2 } },
    'item:smoke_bomb':       { era: 2, qty: 3, craftTime: 2.5, cost: { sulfur: 2, wood: 2, fiber: 3 } },
    'item:stun_grenade':     { era: 2, qty: 2, craftTime: 3.0, cost: { sulfur: 2, iron_ingot: 2, oil: 1 } },
    'item:flare':            { era: 2, qty: 5, craftTime: 1.8, cost: { sulfur: 1, fiber: 2, resin: 1 } },
    'item:tame_booster':     { era: 2, qty: 1, craftTime: 3.5, cost: { berry: 6, amber: 1, narcotic: 2 } },
    'item:net_medium':       { era: 2, qty: 2, craftTime: 3.0, cost: { iron_ingot: 2, fiber: 10, hide: 5 } },

    // ===== BẬC 3: CÔNG NGHỆ / MECHA (TECH & MECHA) =====
    'weapon:rifle':          { era: 3, qty: 1, craftTime: 6.5, cost: { iron_ingot: 8, alloy: 5, oil: 2, sulfur: 2 } },
    'weapon:shotgun':        { era: 3, qty: 1, craftTime: 6.5, cost: { iron_ingot: 8, alloy: 6, sulfur: 3, oil: 2 } },
    'weapon:grenade_launcher': { era: 3, qty: 1, craftTime: 7.5, cost: { alloy: 8, iron_ingot: 6, sulfur: 5, oil: 3 } },
    'weapon:sniper':         { era: 3, qty: 1, craftTime: 7.5, cost: { alloy: 8, crystal: 5, optic_wire: 2 } },
    'item:acid_flask':       { era: 3, qty: 10, craftTime: 2.5, cost: { acid_gland: 1, crystal: 1, berry: 3 } },
    'weapon:acid_gun':       { era: 3, qty: 1, craftTime: 7.0, cost: { alloy: 7, acid_gland: 3, crystal: 4, oil: 2 } },
    'weapon:tranq_rifle':    { era: 3, qty: 1, craftTime: 6.5, cost: { alloy: 6, iron_ingot: 4, chip: 2, narcotic: 4 } },
    'item:emp_cell':         { era: 3, qty: 12, craftTime: 3.0, cost: { alloy: 2, chip: 1, crystal: 1 } },
    'weapon:emp_gun':        { era: 3, qty: 1, craftTime: 7.5, cost: { alloy: 8, chip: 3, optic_wire: 2, energy_core: 1 } },
    'item:hacker_tool':      { era: 3, qty: 1, craftTime: 6.0, cost: { alloy: 5, chip: 3, optic_wire: 2, energy_core: 1 } },
    'item:capsule':          { era: 3, qty: 3, craftTime: 4.0, cost: { alloy: 3, crystal: 3, chip: 1 } },
    'item:cryopod':          { era: 3, qty: 1, craftTime: 4.8, cost: { alloy: 4, ice_crystal: 3, crystal: 2, energy_core: 1 } },
    'item:saddle_sauropod':  { era: 3, qty: 1, craftTime: 6.5, cost: { hide: 18, iron_ingot: 10, alloy: 6, fiber: 10 } },
    'item:kibble_exceptional': { era: 3, qty: 3, craftTime: 4.0, cost: { egg_special: 1, berry: 5, fiber: 4, prime_meat: 2 } },
    'item:kibble':           { era: 3, qty: 4, craftTime: 3.8, cost: { cooked_meat: 2, prime_meat: 1, berry: 5 } },
    'item:pet_exp_potion':   { era: 3, qty: 1, craftTime: 4.0, cost: { prime_meat: 2, element_crystal: 1, berry: 5 } },
    'item:mindwipe_tonic':   { era: 3, qty: 1, craftTime: 4.5, cost: { element_crystal: 2, venom: 2, amber: 2 } },
    'item:protect_charm':    { era: 3, qty: 1, craftTime: 4.8, cost: { crystal: 5, element_crystal: 2, black_pearl: 1 } },
    'item:net_large':        { era: 3, qty: 2, craftTime: 4.0, cost: { alloy: 3, fiber: 14, chitin: 6, optic_wire: 1 } },
    'pet:recon_drone':       { era: 3, qty: 1, craftTime: 8.0, cost: { alloy: 8, chip: 3, optic_wire: 2, energy_core: 1 } },
    'pet:chrono_raptor':     { era: 3, qty: 1, craftTime: 9.5, cost: { alloy: 12, chip: 5, element_crystal: 3, energy_core: 2 } },
    'pet:aether_trike':      { era: 3, qty: 1, craftTime: 10.5, cost: { alloy: 14, obsidian: 4, chip: 5, energy_core: 2 } },

    // ===== BẬC 4: AETHER / THẦN THOẠI (AETHER & MYTHIC) =====
    'weapon:plasma_sword':   { era: 4, qty: 1, craftTime: 8.5, cost: { alloy: 10, obsidian: 4, optic_wire: 3, energy_core: 2 } },
    'item:plasma_cell':      { era: 4, qty: 14, craftTime: 3.5, cost: { alloy: 2, element_crystal: 1, crystal: 2 } },
    'weapon:plasma_rifle':   { era: 4, qty: 1, craftTime: 9.5, cost: { alloy: 12, chip: 4, optic_wire: 3, energy_core: 2 } },
    'weapon:ion_cannon':     { era: 4, qty: 1, craftTime: 11.0, cost: { alloy: 15, obsidian: 6, chip: 5, energy_core: 3 } },
    'armor:armor_quantum':   { era: 4, qty: 1, craftTime: 10.5, cost: { alloy: 16, obsidian: 6, black_pearl: 3, energy_core: 3 } },
    'item:saddle_mythic':    { era: 4, qty: 1, craftTime: 8.0, cost: { hide: 14, feather: 10, alloy: 6, element_crystal: 4, crystal: 5 } },
    'item:saddle_quantum':   { era: 4, qty: 1, craftTime: 8.8, cost: { alloy: 10, obsidian: 4, black_pearl: 2, energy_core: 2 } },
    'pet:aether_rex':        { era: 4, qty: 1, craftTime: 12.5, cost: { alloy: 18, obsidian: 6, chip: 6, energy_core: 3, element_crystal: 6 } },
    'item:super_emp_cell':   { era: 4, qty: 10, craftTime: 3.8, cost: { alloy: 3, chip: 2, element_crystal: 2 } },
    'item:awakening_elixir': { era: 4, qty: 1, craftTime: 5.5, cost: { element_crystal: 5, black_pearl: 2, amber: 2 } },

    // Trang bị Boss Tekgram (Bậc 4 — vừa sức sau khi hạ Boss 1–2 lần)
    'weapon:boss_arachne_bow':      { era: 4, qty: 1, craftTime: 10.0, cost: { chitin: 20, venom: 12, element_crystal: 8, boss_tribute: 1 } },
    'armor:armor_arachne':          { era: 4, qty: 1, craftTime: 10.0, cost: { chitin: 18, hide: 14, venom: 8, boss_tribute: 1 } },
    'weapon:boss_wendigo_scythe':   { era: 4, qty: 1, craftTime: 11.0, cost: { ice_crystal: 16, alloy: 12, element_crystal: 8, boss_tribute: 1 } },
    'armor:armor_wendigo':          { era: 4, qty: 1, craftTime: 11.0, cost: { fur: 20, ice_crystal: 14, hide: 12, boss_tribute: 1 } },
    'weapon:boss_ignis_cannon':     { era: 4, qty: 1, craftTime: 12.0, cost: { lava_stone: 18, obsidian: 8, alloy: 14, energy_core: 3, boss_tribute: 1 } },
    'weapon:boss_ignis_blade':      { era: 4, qty: 1, craftTime: 11.5, cost: { lava_stone: 16, obsidian: 6, iron_ingot: 16, element_crystal: 8, boss_tribute: 1 } },
    'weapon:boss_leviathan_trident':{ era: 4, qty: 1, craftTime: 12.5, cost: { black_pearl: 12, pearl: 18, energy_core: 4, boss_tribute: 1 } },
    'armor:armor_leviathan':        { era: 4, qty: 1, craftTime: 12.5, cost: { black_pearl: 10, shell: 16, alloy: 14, boss_tribute: 1 } },
    'weapon:boss_aether_railgun':   { era: 4, qty: 1, craftTime: 13.5, cost: { alloy: 22, obsidian: 10, chip: 12, energy_core: 6, element_crystal: 14, boss_tribute: 1 } },
    'armor:armor_aether':           { era: 4, qty: 1, craftTime: 13.5, cost: { alloy: 20, obsidian: 8, chip: 10, energy_core: 5, black_pearl: 5, boss_tribute: 1 } }
  };

  function getRecipeKey(r) {
    if (!r) return '';
    if (r.outWeapon) return 'weapon:' + r.outWeapon;
    if (r.outArmor) return 'armor:' + r.outArmor;
    if (r.outPet) return 'pet:' + r.outPet;
    if (r.out) return 'item:' + r.out;
    return '';
  }

  // ==========================================================================
  // PHẦN 4: NÂNG CẤP DOANH TRẠI (9 CÔNG TRÌNH, LV.1 -> LV.10 THEO 4 BẬC)
  // ==========================================================================

  var BUILDING_SPECIALTY_V194 = {
    tent:          { early: 'hide',     mid: 'crystal',     late: 'element_crystal' },
    forge:         { early: 'flint',    mid: 'lava_stone',  late: 'obsidian' },
    workbench:     { early: 'fiber',    mid: 'charcoal',    late: 'chip' },
    alchemy_table: { early: 'berry',    mid: 'venom',       late: 'element_crystal' },
    incubator:     { early: 'thatch',   mid: 'resin',       late: 'amber' },
    vault:         { early: 'stone',    mid: 'iron_ingot',  late: 'obsidian' },
    bio_hatchery:  { early: 'berry',    mid: 'resin',       late: 'black_pearl' },
    cryo_depot:    { early: 'hide',     mid: 'ice_crystal', late: 'energy_core' },
    mecha_foundry: { early: 'iron_ore', mid: 'tech_scrap',  late: 'energy_core' },
    beacon_tower:  { early: 'flint',    mid: 'crystal',     late: 'element_crystal' }
  };

  /**
   * Trả về chi phí nâng cấp lên cấp `targetLv` (2..10) cho từng công trình Doanh Trại.
   * Lộ trình 3 bậc mượt v2.5.0:
   *  - Lv.2–3: CHỈ nguyên liệu cơ bản (Gỗ, Đá, Sợi, Da, Thỏi Sắt, đặc sản basic)
   *  - Lv.4–6: Thêm Tinh Thể, Đá Dung Nham, Than Củi, Hợp Kim, Dầu
   *  - Lv.7–10: Mới dùng nguyên liệu hang/Boss/Aether (Hắc Diện Thạch, Chip, Lõi, Cổ Vật Boss)
   */
  function getCampUpgradeCostV194(buildingId, targetLv) {
    var lv = clamp(Math.round(Number(targetLv) || 2), 2, 10);
    var sp = BUILDING_SPECIALTY_V194[buildingId] || { early: 'fiber', mid: 'crystal', late: 'element_crystal' };
    var cost = {};

    function add(k, n) {
      if (!k || n <= 0) return;
      cost[k] = (cost[k] || 0) + Math.round(n);
    }

    if (lv === 2) {
      add('wood', 10);
      add('stone', 8);
      add('fiber', 6);
      add(sp.early, 4);
    } else if (lv === 3) {
      add('wood', 16);
      add('stone', 14);
      add('hide', 6);
      add('iron_ingot', 4);
      add(sp.early, 6);
    } else if (lv === 4) {
      add('iron_ingot', 8);
      add('charcoal', 6);
      add('crystal', 4);
      add('wood', 14);
      add(sp.mid, 4);
    } else if (lv === 5) {
      add('iron_ingot', 12);
      add('alloy', 4);
      add('lava_stone', 5);
      add('charcoal', 8);
      add(sp.mid, 6);
    } else if (lv === 6) {
      add('iron_ingot', 16);
      add('alloy', 7);
      add('crystal', 6);
      add('oil', 5);
      add(sp.mid, 8);
    } else if (lv === 7) {
      add('alloy', 12);
      add('obsidian', 6);
      add('chip', 4);
      add('element_crystal', 4);
      add(sp.late, 5);
    } else if (lv === 8) {
      add('alloy', 18);
      add('obsidian', 10);
      add('chip', 7);
      add('energy_core', 2);
      add(sp.late, 8);
    } else if (lv === 9) {
      add('alloy', 24);
      add('obsidian', 14);
      add('energy_core', 4);
      add('element_crystal', 10);
      add('boss_tribute', 1);
      add(sp.late, 10);
    } else {
      // Lv.10 tối thượng
      add('alloy', 32);
      add('obsidian', 18);
      add('energy_core', 6);
      add('element_crystal', 16);
      add('black_pearl', 5);
      add('boss_tribute', 1);
      add(sp.late, 12);
    }

    return cost;
  }

  // ==========================================================================
  // PHẦN 5: ÁP DỤNG AN TOÀN VÀO HỆ THỐNG KNG (KHÔNG SỬA js/game.js)
  // ==========================================================================

  function applySaddleExpansion() {
    if (!KNG.ITEMS) return;
    // Đăng ký 2 yên cưỡi mới nếu chưa có
    var saddleKeys = Object.keys(NEW_SADDLE_ITEMS);
    for (var i = 0; i < saddleKeys.length; i++) {
      var sid = saddleKeys[i];
      if (!KNG.ITEMS[sid]) {
        KNG.ITEMS[sid] = Object.assign({}, NEW_SADDLE_ITEMS[sid]);
      }
    }

    // Thêm công thức 2 yên mới vào KNG.RECIPES nếu chưa tồn tại
    if (Array.isArray(KNG.RECIPES)) {
      var hasSauro = KNG.RECIPES.some(function (r) { return r && r.out === 'saddle_sauropod'; });
      if (!hasSauro) {
        KNG.RECIPES.push({
          out: 'saddle_sauropod',
          qty: 1,
          techNode: 'tm_saddle_air',
          craftExp: 260,
          craftTime: 7.5,
          cost: cloneCost(RECIPE_BALANCE_V194['item:saddle_sauropod'].cost)
        });
      }
      var hasMythic = KNG.RECIPES.some(function (r) { return r && r.out === 'saddle_mythic'; });
      if (!hasMythic) {
        KNG.RECIPES.push({
          out: 'saddle_mythic',
          qty: 1,
          techNode: 'tm_saddle_q',
          craftExp: 380,
          craftTime: 9.0,
          cost: cloneCost(RECIPE_BALANCE_V194['item:saddle_mythic'].cost)
        });
      }
    }

    // Nâng cấp KNG.Taming.equipSaddle để nhận yên chuyên biệt cho 14 loài mới #51-#64
    if (KNG.Taming && typeof KNG.Taming.equipSaddle === 'function' && !KNG.Taming.equipSaddle.__v194Wrapped) {
      var origEquip = KNG.Taming.equipSaddle;
      KNG.Taming.equipSaddle = function (pet, state) {
        if (!pet || !state || !state.inv) return origEquip.apply(this, arguments);
        var cid = pet.creatureId || pet.id;
        var overrideSaddle = cid && SPECIES_SADDLE_OVERRIDE[cid];
        if (!overrideSaddle || overrideSaddle === 'saddle_land') {
          return origEquip.apply(this, arguments);
        }
        var sp = KNG.CREATURE_MAP && KNG.CREATURE_MAP[cid];
        if (KNG.canSpeciesRide && !KNG.canSpeciesRide(sp, pet)) {
          return { ok: false, msg: 'Loài này quá nhỏ để cưỡi!' };
        }
        if (pet.saddle) return { ok: false, msg: 'Thú đã có yên cưỡi!' };
        // Yên Quang Tử vẫn hoạt động vạn năng
        if ((state.inv.saddle_quantum || 0) > 0) {
          state.inv.saddle_quantum -= 1;
          pet.saddle = true;
          return { ok: true, msg: 'Đã gắn Yên Quang Tử cho ' + (pet.name || cid) + '!' };
        }
        if ((state.inv[overrideSaddle] || 0) > 0) {
          state.inv[overrideSaddle] -= 1;
          pet.saddle = true;
          var itemName = (KNG.ITEMS[overrideSaddle] && KNG.ITEMS[overrideSaddle].name) || overrideSaddle;
          return { ok: true, msg: 'Đã gắn ' + itemName + ' cho ' + (pet.name || cid) + '!' };
        }
        var needName = (KNG.ITEMS[overrideSaddle] && KNG.ITEMS[overrideSaddle].name) || overrideSaddle;
        return { ok: false, msg: 'Cần ' + needName + ' (hoặc Yên Quang Tử)!' };
      };
      KNG.Taming.equipSaddle.__v194Wrapped = true;
    }
  }

  function applyCreatureAndBossDrops() {
    var patchedCreatures = 0;
    var patchedBosses = 0;

    if (Array.isArray(KNG.CREATURES)) {
      for (var i = 0; i < KNG.CREATURES.length; i++) {
        var c = KNG.CREATURES[i];
        if (!c || !c.id) continue;
        if (SPECIES_DROPS_V194[c.id]) {
          c.drops = cloneCost(SPECIES_DROPS_V194[c.id]);
          patchedCreatures++;
        }
      }
    }

    if (KNG.CREATURE_MAP && typeof KNG.CREATURE_MAP === 'object') {
      var cKeys = Object.keys(KNG.CREATURE_MAP);
      for (var j = 0; j < cKeys.length; j++) {
        var cid = cKeys[j];
        if (SPECIES_DROPS_V194[cid] && KNG.CREATURE_MAP[cid]) {
          KNG.CREATURE_MAP[cid].drops = cloneCost(SPECIES_DROPS_V194[cid]);
        }
      }
    }

    if (KNG.BOSSES && typeof KNG.BOSSES === 'object') {
      var bKeys = Object.keys(KNG.BOSSES);
      for (var b = 0; b < bKeys.length; b++) {
        var bid = bKeys[b];
        if (SPECIES_DROPS_V194[bid] && KNG.BOSSES[bid]) {
          KNG.BOSSES[bid].drops = cloneCost(SPECIES_DROPS_V194[bid]);
          patchedBosses++;
        }
      }
    }

    return { patchedCreatures: patchedCreatures, patchedBosses: patchedBosses };
  }

  function applyRecipesAndArmorParts() {
    var patchedRecipes = 0;
    if (Array.isArray(KNG.RECIPES)) {
      for (var i = 0; i < KNG.RECIPES.length; i++) {
        var r = KNG.RECIPES[i];
        var key = getRecipeKey(r);
        var bal = RECIPE_BALANCE_V194[key];
        if (!bal) continue;
        r.cost = cloneCost(bal.cost);
        if (bal.qty) r.qty = bal.qty;
        if (bal.craftTime) r.craftTime = bal.craftTime;
        r.eraTier = bal.era;
        patchedRecipes++;
      }
    }

    // Đồng bộ chi phí 5 mảnh giáp rời cho toàn bộ 11 bộ giáp trong KNG.ARMORS
    var SLOT_KEYS_AR = ['head', 'chest', 'legs', 'hands', 'feet'];
    var baseList = Array.isArray(KNG.BASE_ARMORS) ? KNG.BASE_ARMORS : (Array.isArray(KNG.ARMORS) ? KNG.ARMORS : []);
    for (var a = 0; a < baseList.length; a++) {
      var armor = baseList[a];
      if (!armor || !armor.id) continue;
      var aBal = RECIPE_BALANCE_V194['armor:' + armor.id];
      if (!aBal) continue;
      armor.eraTier = aBal.era;
      armor.partCosts = {
        head: computeArmorPartCost(aBal.cost, 'head'),
        chest: computeArmorPartCost(aBal.cost, 'chest'),
        legs: computeArmorPartCost(aBal.cost, 'legs'),
        hands: computeArmorPartCost(aBal.cost, 'hands'),
        feet: computeArmorPartCost(aBal.cost, 'feet')
      };
      if (Array.isArray(KNG.RECIPES)) {
        for (var s = 0; s < SLOT_KEYS_AR.length; s++) {
          var sk = SLOT_KEYS_AR[s];
          var pid = armor.id + '_' + sk;
          var pCost = cloneCost(armor.partCosts[sk]);
          var pTime = Math.max(1.2, Math.round((aBal.craftTime || 3) * (0.45 + (ARMOR_PART_WEIGHTS[sk] || 0.2)) * 10) / 10);
          var existing = null;
          for (var ri = 0; ri < KNG.RECIPES.length; ri++) {
            if (KNG.RECIPES[ri] && KNG.RECIPES[ri].outArmor === pid) { existing = KNG.RECIPES[ri]; break; }
          }
          if (existing) {
            existing.cost = pCost;
            existing.craftTime = pTime;
            existing.eraTier = aBal.era;
            patchedRecipes++;
          } else {
            var baseRec = KNG.RECIPES.find(function (r) { return r && r.outArmor && r.outArmor.indexOf(armor.id + '_') === 0; });
            KNG.RECIPES.push({
              outArmor: pid,
              techNode: (baseRec && baseRec.techNode) || 'a_cloth',
              craftExp: Math.max(4, Math.round(18 * aBal.era * (ARMOR_PART_WEIGHTS[sk] || 0.2))),
              craftTime: pTime,
              eraTier: aBal.era,
              cost: pCost
            });
            patchedRecipes++;
          }
        }
      }
    }

    return patchedRecipes;
  }

  function applyCampUpgrades() {
    KNG.getCampUpgradeCost = getCampUpgradeCostV194;
    if (KNG.WorldBalance) {
      KNG.WorldBalance.getCampUpgradeCost = getCampUpgradeCostV194;
      KNG.WorldBalance.BUILDING_SPECIALTY = BUILDING_SPECIALTY_V194;
    }
    var count = 0;
    if (Array.isArray(KNG.CAMP_BUILDINGS)) {
      for (var i = 0; i < KNG.CAMP_BUILDINGS.length; i++) {
        var b = KNG.CAMP_BUILDINGS[i];
        if (!b || !b.id) continue;
        b.maxLv = b.maxLv || 10;
        b.upgradeCosts = {};
        for (var lv = 2; lv <= b.maxLv; lv++) {
          b.upgradeCosts[lv] = getCampUpgradeCostV194(b.id, lv);
        }
        count++;
      }
    }
    return count;
  }

  function applyHarvestMatrixAndCorpseHooks() {
    var HEAVY_ORE_KINDS = {
      iron: true, sulfur: true, crystal: true, obsidian: true,
      lava: true, ice: true, tech: true, aether: true
    };
    var ROCK_HAND_DMG_KINDS = { rock: true, coral: true };

    // 1A. Bọc an toàn KNG.getCreatureHarvestProfile (1 lần duy nhất):
    //     Mọi loài thú đều có canHarvest.wood = true để js/game.js:3466 không chặn đòn đánh đổ cây.
    if (typeof KNG.getCreatureHarvestProfile === 'function' && !KNG.getCreatureHarvestProfile.__v205Wrapped) {
      var origGetHarvestProfile = KNG.getCreatureHarvestProfile;
      var wrappedGetHarvestProfile = function (specOrId) {
        var prof = origGetHarvestProfile.apply(this, arguments);
        if (!prof || typeof prof !== 'object') {
          return { canHarvest: { wood: true } };
        }
        var nextCan = prof.canHarvest ? Object.assign({}, prof.canHarvest, { wood: true }) : { wood: true };
        return Object.assign({}, prof, { canHarvest: nextCan });
      };
      wrappedGetHarvestProfile.__v205Wrapped = true;
      wrappedGetHarvestProfile._orig = origGetHarvestProfile;
      KNG.getCreatureHarvestProfile = wrappedGetHarvestProfile;
    }

    // 1B. Bọc an toàn KNG.PatchPart2V144.HarvestValidator.checkCanHarvest (1 lần duy nhất):
    //     - Tay không luôn thu hoạch được cây gỗ & bụi quả.
    //     - Cưỡi bất kỳ loài thú nào cũng đánh đổ được cây gỗ.
    //     - Đá / quặng / pha lê / hắc diện thạch giữ nguyên luật yêu cầu Cuốc/Rìu hoặc thú khai khoáng.
    var hv = KNG.PatchPart2V144 && KNG.PatchPart2V144.HarvestValidator;
    if (hv && typeof hv.checkCanHarvest === 'function' && !hv.checkCanHarvest.__v205Wrapped) {
      var origCheckCanHarvest = hv.checkCanHarvest;
      var wrappedCheckCanHarvest = function (propKind, weapon, mountSpec) {
        var pk = String(propKind || '').toLowerCase();
        var isTreeProp = Boolean(TREE_PROP_KINDS_V205[pk]);
        var isBushProp = Boolean(BUSH_PROP_KINDS_V205[pk]);
        var isBareHands = !mountSpec && (!weapon || !weapon.id || weapon.id === 'fists');

        if ((isTreeProp || isBushProp) && isBareHands) {
          return { ok: true };
        }
        if (isTreeProp && mountSpec) {
          return { ok: true };
        }
        return origCheckCanHarvest.apply(this, arguments);
      };
      wrappedCheckCanHarvest.__v205Wrapped = true;
      wrappedCheckCanHarvest._orig = origCheckCanHarvest;
      hv.checkCanHarvest = wrappedCheckCanHarvest;
    }

    var computeHarvestResultV194 = function (opts) {
      var o = opts || {};
      var tool = classifyToolV194(o.weapon);
      var petSpec = o.mountSpec || o.pet || null;
      var petId = petSpec && (petSpec.creatureId || petSpec.id) ? String(petSpec.creatureId || petSpec.id).toLowerCase() : '';
      var propKind = normalizePropKind(o.propKind || 'tree');
      var resolvedSizeMult = resolveNodeSizeMult(o.nodeSize);

      // Trường hợp A: Cưỡi thú KHÔNG chuyên lấy gỗ đánh vào cây -> phá đổ cây (tương tác môi trường) nhưng 0 đồ & 0 EXP
      if (propKind === 'tree' && petSpec && !WOOD_HARVEST_DINOS[petId]) {
        return {
          blocked: false,
          items: {},
          drops: {},
          exp: 0,
          selfDamage: 0,
          smashedOnly: true,
          tool: tool,
          propKind: propKind,
          sizeMult: resolvedSizeMult,
          petSpecialist: (petId && PET_HARVEST_SPECIALISTS_V194[petId]) || null
        };
      }

      var drops;
      if (propKind === 'corpse') {
        drops = buildCorpseDropsV194(o.corpseSpec, tool, petSpec, o.nodeSize, o.corpseMeta);
      } else {
        drops = buildNodeDropsV194(propKind, tool, petSpec, o.nodeSize);
      }

      // Lọc tuyệt đối mọi key không tồn tại trong KNG.ITEMS để tránh lỗi UI kho đồ
      if (KNG.ITEMS) {
        var validDrops = {};
        var dKeys = Object.keys(drops);
        for (var i = 0; i < dKeys.length; i++) {
          if (KNG.ITEMS[dKeys[i]] && drops[dKeys[i]] > 0) {
            validDrops[dKeys[i]] = drops[dKeys[i]];
          }
        }
        drops = validDrops;
      }

      // Tính tổng sản lượng & EXP thu hoạch theo sizeMult
      var totalQty = 0;
      var finalKeys = Object.keys(drops);
      for (var j = 0; j < finalKeys.length; j++) {
        var qVal = Number(drops[finalKeys[j]]) || 0;
        if (qVal > 0) totalQty += qVal;
      }
      var computedExp = totalQty > 0 ? Math.max(2, Math.round(totalQty * 1.4 * resolvedSizeMult)) : 0;

      // Sát thương tay trần chuẩn ARK:
      // - Tay không đấm cây gỗ -> 2 HP
      // - Tay không hái bụi quả -> 0 HP
      // - Tay không đấm đá/san hô -> 2 HP; quặng nặng -> 3 HP
      // - Có công cụ hoặc thú cưỡi -> 0 HP
      var selfDmg = 0;
      if (!petSpec && (tool.tier === 0 || tool.role === 'hands')) {
        if (propKind === 'tree') {
          selfDmg = 2;
        } else if (propKind === 'bush') {
          selfDmg = 0;
        } else if (HEAVY_ORE_KINDS[propKind]) {
          selfDmg = 3;
        } else if (ROCK_HAND_DMG_KINDS[propKind]) {
          selfDmg = 2;
        }
      }

      return {
        items: drops,
        drops: drops,
        exp: computedExp,
        blocked: false,
        selfDamage: selfDmg,
        tool: tool,
        propKind: propKind,
        sizeMult: resolvedSizeMult,
        petSpecialist: (petId && PET_HARVEST_SPECIALISTS_V194[petId]) || null
      };
    };

    KNG.ArkHarvestMatrix = KNG.ArkHarvestMatrix || {};
    KNG.ArkHarvestMatrix.TOOL_TIER_YIELD = TOOL_TIER_YIELD;
    KNG.ArkHarvestMatrix.PET_HARVEST_SPECIALISTS = PET_HARVEST_SPECIALISTS_V194;
    KNG.ArkHarvestMatrix.WOOD_HARVEST_DINOS = WOOD_HARVEST_DINOS;
    KNG.ArkHarvestMatrix.classifyTool = classifyToolV194;
    KNG.ArkHarvestMatrix.resolveNodeSizeMult = resolveNodeSizeMult;
    KNG.ArkHarvestMatrix.computeHarvestResult = computeHarvestResultV194;

    if (KNG.ArkBalance) {
      KNG.ArkBalance.PET_HARVEST_SPECIALISTS = PET_HARVEST_SPECIALISTS_V194;
      KNG.ArkBalance.WOOD_HARVEST_DINOS = WOOD_HARVEST_DINOS;
      KNG.ArkBalance.classifyTool = classifyToolV194;
      KNG.ArkBalance.computeHarvestResult = computeHarvestResultV194;
    }

    // Bọc KNG.spawnCorpse để áp dụng cân bằng xác cấp cao / Tinh Anh / Boss & rơi hiếm không spam rác
    if (typeof KNG.spawnCorpse === 'function' && !KNG.spawnCorpse.__v194Wrapped) {
      var origSpawnCorpse = KNG.spawnCorpse;
      KNG.spawnCorpse = function (ent, killer) {
        var corpse = origSpawnCorpse.apply(this, arguments);
        if (!corpse || !ent) return corpse;

        var spec = ent.spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[ent.creatureId]) || null;
        var lv = Number(ent.lv || (spec && spec.baseLv) || 10);
        var isElite = Boolean(ent.isElite);
        var isBoss = Boolean(ent.isBoss || (spec && spec.id && String(spec.id).indexOf('boss_') === 0));

        corpse.lv = lv;
        corpse.isElite = isElite;
        corpse.isBoss = isBoss;

        // Tinh chỉnh lại harvestPool trên xác để khớp chuẩn 64 loài + loại rác cấp thấp
        if (corpse.harvestPool && typeof corpse.harvestPool === 'object') {
          var tuned = buildCorpseDropsV194(spec, { role: 'pick', tier: 2 }, null, 1.0, {
            lv: lv,
            isElite: isElite,
            isBoss: isBoss,
            sizeTier: spec && spec.sizeTier
          });
          corpse.harvestPool = tuned;
        }

        // Thưởng rơi hiếm hợp lý 1 lần duy nhất cho Tinh Anh / Boss / Thú cấp cao (>=45)
        if (!corpse._eliteLootRolled) {
          corpse._eliteLootRolled = true;
          var bonus = rollRareBonusLoot({ lv: lv, isElite: isElite, isBoss: isBoss });
          if (bonus && corpse.harvestPool) {
            var bKeys = Object.keys(bonus);
            for (var i = 0; i < bKeys.length; i++) {
              var bk = bKeys[i];
              if (!KNG.ITEMS || KNG.ITEMS[bk]) {
                corpse.harvestPool[bk] = (corpse.harvestPool[bk] || 0) + bonus[bk];
              }
            }
          }
        }

        return corpse;
      };
      KNG.spawnCorpse.__v194Wrapped = true;
    }
  }

  // ==========================================================================
  // KHỞI CHẠY & API CÔNG KHAI
  // ==========================================================================

  function installAll() {
    applySaddleExpansion();
    var dropStats = applyCreatureAndBossDrops();
    var recipeCount = applyRecipesAndArmorParts();
    var campCount = applyCampUpgrades();
    applyHarvestMatrixAndCorpseHooks();

    KNG.EconomyV194 = {
      version: VERSION,
      TOOL_TIER_YIELD: TOOL_TIER_YIELD,
      TOOL_TIER_LABELS: TOOL_TIER_LABELS,
      PET_HARVEST_SPECIALISTS: PET_HARVEST_SPECIALISTS_V194,
      SPECIES_DROPS: SPECIES_DROPS_V194,
      SPECIES_SADDLE_OVERRIDE: SPECIES_SADDLE_OVERRIDE,
      RECIPE_BALANCE: RECIPE_BALANCE_V194,
      ARMOR_PART_WEIGHTS: ARMOR_PART_WEIGHTS,
      WOOD_HARVEST_DINOS: WOOD_HARVEST_DINOS,
      classifyTool: classifyToolV194,
      resolveNodeSizeMult: resolveNodeSizeMult,
      getCampUpgradeCost: getCampUpgradeCostV194,
      getArmorPartCost: function (armorId, partKey) {
        var bal = RECIPE_BALANCE_V194['armor:' + armorId];
        return bal ? computeArmorPartCost(bal.cost, partKey) : null;
      },
      getRequiredSaddle: function (creatureId, habitat) {
        if (creatureId && SPECIES_SADDLE_OVERRIDE[creatureId]) {
          return SPECIES_SADDLE_OVERRIDE[creatureId];
        }
        return habitat === 'air' ? 'saddle_air' : habitat === 'water' ? 'saddle_water' : 'saddle_land';
      },
      rollRareBonusLoot: rollRareBonusLoot,
      reapply: installAll,
      stats: {
        creaturesPatched: dropStats.patchedCreatures,
        bossesPatched: dropStats.patchedBosses,
        recipesPatched: recipeCount,
        campBuildingsPatched: campCount
      }
    };
  }

  // Chạy ngay lập tức và đồng bộ lại 1 lần sau DOMContentLoaded phòng trường hợp script tải trước expansion/game.js
  installAll();
  if (typeof document !== 'undefined' && document.addEventListener) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', installAll, { once: true });
    } else {
      setTimeout(installAll, 0);
    }
  }
})();