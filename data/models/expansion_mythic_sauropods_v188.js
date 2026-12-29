/**
 * KỶ NGUYÊN HOANG DÃ — EXPANSION MODULE v1.8.9
 * File: data/models/expansion_mythic_sauropods_v188.js
 * Load order: Nhúng ngay sau data/zones.js (hoặc sau data/creatures.js) và trước js/render.js, js/game.js
 *
 * Bổ sung 14 Loài Sinh Vật Mới (#51 -> #64):
 * - #51 brontosaurus     (Brontosaurus — Cổ dài siêu trọng, thu hoạch Berry/Rơm 5★)
 * - #52 brachiosaurus    (Brachiosaurus — Cổ cao khổng lồ, Dậm Chân Chấn Động giảm giáp AoE)
 * - #53 diplodocus       (Diplodocus — Đuôi roi bền bỉ, húc đẩy lùi bảo vệ đàn)
 * - #54 therizinosaurus  (Therizinosaurus — Móng liềm 5★ Gỗ/Sợi/Da/Thịt, cào xuyên giáp)
 * - #55 doedicurus       (Doedicurus — Chùy tròn 5★ Đá thường, Cuộn Tròn Lăn Húc giảm 75% ST)
 * - #56 giganotosaurus   (Giganotosaurus — Siêu bạo chúa sizeTier 4, Xuất Huyết % HP + Cuồng Nộ Rage)
 * - #57 griffin          (Điểu Sư Griffin — Thú bay thần thoại, Lao Dốc Bổ Nhào Dive Bomb)
 * - #58 phoenix          (Phượng Hoàng Lửa Phoenix — Thần điểu lửa, Biển Lửa & Tự nung quặng/thịt)
 * - #59 unicorn          (Kỳ Lân Thánh Quang Unicorn — Cực hiếm, thanh tẩy độc/choáng + tăng thuần hóa)
 * - #60 kirin            (Kỳ Lân Lôi Hỏa Kirin — Thần thú sấm sét, hồ quang liên hoàn & miễn nhiễm sét)
 * - #61 roc              (Quái Điểu Khổng Lồ Roc — Chúa tể Đảo Bay sizeTier 4, bão cánh & quắp thú cỡ vừa)
 * - #62 cerberus         (Chó Địa Ngục Ba Đầu Cerberus — Tam đầu Hỏa Độc & Tiếng Gầm Địa Ngục)
 * - #63 rock_drake       (Long Thằn Lằn Rock Drake — Leo vách đá, tàng hình quang học & lao vồ)
 * - #64 mosasaurus       (Thủy Long Mosasaurus — Bá chủ biển sâu pureAquatic, cú đớp nghiền nát)
 */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const DEG = Math.PI / 180;

  // ============================================================================
  // 1. GROWTH PRESETS (Đồng bộ chuẩn ARK v1.8.9+ của data/creatures.js)
  // ============================================================================
  const EXPANSION_WILD_GROWTH = {
    medium: { hp: 0.070, atk: 0.045, sta: 0.050, weight: 0.030 },
    large:  { hp: 0.075, atk: 0.050, sta: 0.055, weight: 0.035 },
    apex:   { hp: 0.080, atk: 0.055, sta: 0.060, weight: 0.038 },
    dragon: { hp: 0.082, atk: 0.058, sta: 0.062, weight: 0.040 },
    mythic: { hp: 0.084, atk: 0.060, sta: 0.064, weight: 0.042 }
  };

  const EXPANSION_TAMED_GROWTH = {
    medium: { hp: 0.056, atk: 0.024, sta: 0.10, weight: 0.042, food: 0.10, oxy: 0.10 },
    large:  { hp: 0.058, atk: 0.025, sta: 0.10, weight: 0.048, food: 0.10, oxy: 0.10 },
    apex:   { hp: 0.060, atk: 0.028, sta: 0.10, weight: 0.050, food: 0.10, oxy: 0.10 },
    dragon: { hp: 0.062, atk: 0.030, sta: 0.11, weight: 0.050, food: 0.10, oxy: 0.10 },
    mythic: { hp: 0.064, atk: 0.031, sta: 0.11, weight: 0.052, food: 0.10, oxy: 0.10 }
  };

  // ============================================================================
  // 2. DANH SÁCH 14 LOÀI SINH VẬT MỚI (#51 -> #64)
  // ============================================================================
  const EXPANSION_CREATURES = [
    // ---------- NHÓM KHỦNG LONG CỔ DÀI, THU THẬP & SIÊU BÁ CHỦ (#51 -> #56) ----------
    {
      dexNo: 51,
      id: 'brontosaurus',
      name: 'Brontosaurus',
      habitat: 'land',
      shape: 'stego',
      diet: 'herb',
      sizeTier: 4,
      tier: 'apex',
      rarity: 'uncommon',
      spawnWeight: 0.55,
      color: '#5d7c66',
      accent: '#d8c593',
      hp: 3400,
      atk: 116,
      spd: 74,
      weight: 1600,
      sta: 420,
      food: 4800,
      oxy: 180,
      baseTorpor: 1450,
      torporDrain: 1.2,
      foodDrain: 3.2,
      lvMin: 24,
      lvMax: 72,
      requiredLevel: 28,
      method: 'tranq',
      preferredFood: 'berry',
      rideable: true,
      gatherBonus: 'wood_berry',
      harvestStars: { berry: 5, thatch: 5, fiber: 4, wood: 3 },
      exp: 360,
      xpReward: 360,
      drops: { prime_meat: 3, meat: 6, hide: 6, bone: 6 },
      icon: '🦕',
      desc: 'Cổ dài siêu trọng lượng, quét đuôi thu hoạch Quả Dại & Rơm diện rộng bậc 5 sao với sinh lực khổng lồ.'
    },
    {
      dexNo: 52,
      id: 'brachiosaurus',
      name: 'Brachiosaurus',
      habitat: 'land',
      shape: 'mammoth',
      diet: 'herb',
      sizeTier: 4,
      tier: 'apex',
      rarity: 'rare',
      spawnWeight: 0.42,
      color: '#6b7d5c',
      accent: '#e6c98a',
      hp: 4500,
      atk: 124,
      spd: 68,
      weight: 1900,
      sta: 460,
      food: 5400,
      oxy: 180,
      baseTorpor: 1750,
      torporDrain: 1.1,
      foodDrain: 3.4,
      lvMin: 30,
      lvMax: 78,
      requiredLevel: 34,
      method: 'tranq',
      preferredFood: 'berry',
      rideable: true,
      gatherBonus: 'wood_berry',
      harvestStars: { wood: 5, thatch: 5, berry: 4 },
      exp: 440,
      xpReward: 440,
      drops: { prime_meat: 4, meat: 7, hide: 7, bone: 8, ancient_horn: 2 },
      icon: '🦕',
      desc: 'Khủng long cổ vươn thẳng đứng khổng lồ, chiêu Dậm Chân Chấn Động giảm giáp và hất tung kẻ địch diện rộng.'
    },
    {
      dexNo: 53,
      id: 'diplodocus',
      name: 'Diplodocus',
      habitat: 'land',
      shape: 'stego',
      diet: 'herb',
      sizeTier: 3,
      tier: 'large',
      rarity: 'common',
      spawnWeight: 0.68,
      color: '#5a828c',
      accent: '#cfe5d8',
      hp: 1650,
      atk: 66,
      spd: 96,
      weight: 1150,
      sta: 680,
      food: 3600,
      oxy: 160,
      baseTorpor: 880,
      torporDrain: 1.5,
      foodDrain: 2.5,
      lvMin: 16,
      lvMax: 58,
      requiredLevel: 18,
      method: 'tranq',
      preferredFood: 'berry',
      rideable: true,
      gatherBonus: 'wood_berry',
      harvestStars: { berry: 4, thatch: 4, fiber: 3 },
      exp: 245,
      xpReward: 245,
      drops: { prime_meat: 2, meat: 5, hide: 5, bone: 5 },
      icon: '🦕',
      desc: 'Cổ dài đuôi roi siêu trường chạy đường trường bền bỉ, chuyên húc đẩy lùi kẻ địch để bảo vệ đàn.'
    },
    {
      dexNo: 54,
      id: 'therizinosaurus',
      name: 'Therizinosaurus',
      habitat: 'land',
      shape: 'rex',
      diet: 'herb',
      sizeTier: 3,
      tier: 'apex',
      rarity: 'uncommon',
      spawnWeight: 0.50,
      color: '#3f6e52',
      accent: '#f2b84b',
      hp: 1450,
      atk: 92,
      spd: 114,
      weight: 560,
      sta: 380,
      food: 2600,
      oxy: 160,
      baseTorpor: 920,
      torporDrain: 3.1,
      foodDrain: 2.6,
      lvMin: 26,
      lvMax: 72,
      requiredLevel: 32,
      method: 'tranq',
      preferredFood: 'berry',
      rideable: true,
      gatherBonus: 'wood_berry',
      armorPierce: 0.45,
      harvestStars: { wood: 5, fiber: 5, hide: 5, meat: 5, berry: 4 },
      exp: 340,
      xpReward: 340,
      drops: { prime_meat: 2, meat: 4, hide: 4, feather: 6, bone: 3 },
      icon: '🦖',
      desc: 'Khủng long móng liềm hung dữ, chuyên gia thu hoạch Gỗ, Sợi & Da/Thịt 5 sao với đòn cào xuyên giáp cực rát.'
    },
    {
      dexNo: 55,
      id: 'doedicurus',
      name: 'Doedicurus',
      habitat: 'land',
      shape: 'trike',
      diet: 'herb',
      sizeTier: 2,
      tier: 'medium',
      liveBirth: true,
      rarity: 'common',
      spawnWeight: 0.72,
      color: '#8c7a69',
      accent: '#d9c6a5',
      hp: 760,
      atk: 36,
      spd: 84,
      weight: 540,
      sta: 320,
      food: 2200,
      oxy: 150,
      baseTorpor: 460,
      torporDrain: 1.7,
      foodDrain: 2.2,
      lvMin: 18,
      lvMax: 56,
      requiredLevel: 20,
      method: 'tranq',
      preferredFood: 'berry',
      rideable: true,
      gatherBonus: 'stone_alloy',
      rollDamageReduction: 0.75,
      harvestStars: { stone: 5, flint: 4, limestone: 5 },
      exp: 185,
      xpReward: 185,
      drops: { meat: 3, hide: 3, chitin: 4, stone: 6 },
      icon: '🦔',
      desc: 'Thiết giáp chùy tròn bậc thầy đập Đá thường 5 sao, sở hữu chiêu Cuộn Tròn Lăn Húc giảm 75% sát thương nhận vào.'
    },
    {
      dexNo: 56,
      id: 'giganotosaurus',
      name: 'Giganotosaurus',
      habitat: 'land',
      shape: 'rex',
      diet: 'carn',
      sizeTier: 4,
      tier: 'dragon',
      rarity: 'rare',
      spawnWeight: 0.18,
      color: '#5c2626',
      accent: '#ff5e3a',
      hp: 4200,
      atk: 172,
      spd: 112,
      weight: 780,
      sta: 440,
      food: 4200,
      oxy: 160,
      baseTorpor: 2100,
      torporDrain: 4.8,
      foodDrain: 3.6,
      lvMin: 46,
      lvMax: 95,
      requiredLevel: 52,
      method: 'tranq',
      preferredFood: 'prime_meat',
      rideable: true,
      hasRage: true,
      bleedPctHp: 0.025,
      exp: 680,
      xpReward: 680,
      drops: { prime_meat: 6, hide: 8, bone: 10, ancient_horn: 3, element_crystal: 2 },
      icon: '🦖',
      desc: 'Siêu bạo chúa khổng lồ vượt cả T-Rex: cú cắn gây Xuất Huyết theo % HP tối đa cùng nội tại Cuồng Nộ (Rage).'
    },

    // ---------- NHÓM SINH VẬT THẦN THOẠI & HUYỀN THÚ CỔ ĐẠI (#57 -> #64) ----------
    {
      dexNo: 57,
      id: 'griffin',
      name: 'Điểu Sư Griffin',
      habitat: 'air',
      shape: 'bird',
      diet: 'carn',
      sizeTier: 3,
      tier: 'apex',
      rarity: 'mythic',
      spawnWeight: 0.22,
      canFly: true,
      diveBomb: true,
      color: '#9c6e3b',
      accent: '#fff0c2',
      hp: 1400,
      atk: 78,
      spd: 154,
      weight: 520,
      sta: 480,
      food: 2400,
      oxy: 160,
      baseTorpor: 880,
      torporDrain: 2.4,
      foodDrain: 2.6,
      lvMin: 36,
      lvMax: 84,
      requiredLevel: 42,
      method: 'tranq',
      preferredFood: 'prime_meat',
      rideable: true,
      exp: 460,
      xpReward: 460,
      drops: { prime_meat: 3, feather: 8, hide: 4, element_crystal: 2 },
      icon: '🦅',
      desc: 'Thú bay thần thoại đỉnh núi, sở hữu tuyệt kỹ Lao Dốc Bổ Nhào (Dive Bomb) gây sát thương bùng nổ.'
    },
    {
      dexNo: 58,
      id: 'phoenix',
      name: 'Phượng Hoàng Lửa Phoenix',
      habitat: 'air',
      shape: 'bird',
      diet: 'carn',
      sizeTier: 3,
      tier: 'mythic',
      rarity: 'mythic',
      spawnWeight: 0.14,
      element: 'fire',
      elem: 'fire',
      canFly: true,
      autoSmelt: true,
      fireImmune: true,
      color: '#e8431a',
      accent: '#ffea61',
      hp: 1680,
      atk: 88,
      spd: 156,
      weight: 480,
      sta: 560,
      food: 2600,
      oxy: 180,
      baseTorpor: 1150,
      torporDrain: 2.6,
      foodDrain: 2.8,
      lvMin: 48,
      lvMax: 96,
      requiredLevel: 54,
      method: 'egg',
      preferredFood: 'kibble',
      rideable: true,
      exp: 620,
      xpReward: 620,
      drops: { feather: 10, sulfur: 5, lava_stone: 4, red_crystal: 3, element_crystal: 3 },
      icon: '🔥',
      desc: 'Thần điểu Núi Lửa lướt biển lửa thiêu đốt kẻ thù và tự động nung Quặng Sắt thành Thỏi Sắt, nướng Thịt trong túi đồ.'
    },
    {
      dexNo: 59,
      id: 'unicorn',
      name: 'Kỳ Lân Thánh Quang Unicorn',
      habitat: 'land',
      shape: 'quad',
      diet: 'herb',
      sizeTier: 3,
      tier: 'mythic',
      liveBirth: true,
      rarity: 'mythic',
      spawnWeight: 0.12,
      holyAura: true,
      cleanseAura: true,
      tameEffBonus: 0.25,
      color: '#f2f5ff',
      accent: '#ffe878',
      hp: 1250,
      atk: 68,
      spd: 158,
      weight: 460,
      sta: 540,
      food: 2200,
      oxy: 160,
      baseTorpor: 760,
      torporDrain: 2.2,
      foodDrain: 2.2,
      lvMin: 34,
      lvMax: 84,
      requiredLevel: 38,
      method: 'tranq',
      preferredFood: 'berry',
      rideable: true,
      exp: 510,
      xpReward: 510,
      drops: { prime_meat: 2, hide: 4, ancient_horn: 3, crystal: 4, element_crystal: 3 },
      icon: '🦄',
      desc: 'Huyền thú thảo nguyên cực hiếm: sừng thánh thanh tẩy Độc/Choáng cùng hào quang hồi phục & tăng hiệu quả thuần hóa.'
    },
    {
      dexNo: 60,
      id: 'kirin',
      name: 'Kỳ Lân Lôi Hỏa Kirin',
      habitat: 'land',
      shape: 'quad',
      diet: 'carn',
      sizeTier: 3,
      tier: 'mythic',
      liveBirth: true,
      rarity: 'mythic',
      spawnWeight: 0.15,
      element: 'lightning',
      elem: 'lightning',
      shockImmune: true,
      color: '#2b5ca8',
      accent: '#ffe94d',
      hp: 1720,
      atk: 94,
      spd: 160,
      weight: 520,
      sta: 560,
      food: 2800,
      oxy: 180,
      baseTorpor: 1180,
      torporDrain: 2.6,
      foodDrain: 2.7,
      lvMin: 46,
      lvMax: 94,
      requiredLevel: 50,
      method: 'tranq',
      preferredFood: 'kibble',
      rideable: true,
      exp: 600,
      xpReward: 600,
      drops: { prime_meat: 3, hide: 4, ancient_horn: 3, blue_crystal: 3, element_crystal: 4 },
      icon: '⚡',
      desc: 'Thần thú sấm sét lướt mây, phóng hồ quang điện liên hoàn qua nhiều mục tiêu và miễn nhiễm hoàn toàn hiệu ứng Giật Sét.'
    },
    {
      dexNo: 61,
      id: 'roc',
      name: 'Quái Điểu Khổng Lồ Roc',
      habitat: 'air',
      shape: 'bird',
      diet: 'carn',
      sizeTier: 3,
      tier: 'mythic',
      rarity: 'mythic',
      spawnWeight: 0.16,
      canFly: true,
      heavyGrab: true,
      maxGrabTier: 2,
      color: '#4e415e',
      accent: '#ffbf59',
      hp: 2000,
      atk: 98,
      spd: 146,
      weight: 1250,
      sta: 640,
      food: 3600,
      oxy: 160,
      baseTorpor: 1480,
      torporDrain: 2.3,
      foodDrain: 3.0,
      lvMin: 50,
      lvMax: 98,
      requiredLevel: 56,
      method: 'egg',
      preferredFood: 'kibble',
      rideable: true,
      exp: 660,
      xpReward: 660,
      drops: { prime_meat: 4, feather: 12, bone: 6, element_crystal: 3 },
      icon: '🦅',
      desc: 'Chúa tể bầu trời Đảo Bay kích cỡ tối thượng, sải cánh bão tố cuốn văng kẻ địch và đủ sức quắp cả thú cỡ vừa.'
    },
    {
      dexNo: 62,
      id: 'cerberus',
      name: 'Chó Địa Ngục Ba Đầu Cerberus',
      habitat: 'land',
      shape: 'quad',
      diet: 'carn',
      sizeTier: 3,
      tier: 'mythic',
      liveBirth: true,
      rarity: 'mythic',
      spawnWeight: 0.16,
      element: 'fire',
      elem: 'fire',
      fireImmune: true,
      color: '#3b1d24',
      accent: '#ff5226',
      hp: 2080,
      atk: 108,
      spd: 132,
      weight: 560,
      sta: 460,
      food: 3200,
      oxy: 160,
      baseTorpor: 1320,
      torporDrain: 2.7,
      foodDrain: 2.9,
      lvMin: 48,
      lvMax: 96,
      requiredLevel: 54,
      method: 'tranq',
      preferredFood: 'prime_meat',
      rideable: true,
      exp: 640,
      xpReward: 640,
      drops: { prime_meat: 4, hide: 5, bone: 6, lava_stone: 4, venom_fang: 3, element_crystal: 3 },
      icon: '🐕',
      desc: 'Hung thần ba đầu vùng Núi Lửa & Hầm Lõi, tung chuỗi 3 cú cắn liên hoàn kèm Hỏa Độc và Tiếng Gầm Địa Ngục.'
    },
    {
      dexNo: 63,
      id: 'rock_drake',
      name: 'Long Thằn Lằn Rock Drake',
      habitat: 'land',
      shape: 'raptor',
      diet: 'carn',
      sizeTier: 3,
      tier: 'dragon',
      rarity: 'mythic',
      spawnWeight: 0.18,
      canClimb: true,
      stealth: true,
      glide: true,
      color: '#2e6b78',
      accent: '#ff7a45',
      hp: 1950,
      atk: 96,
      spd: 156,
      weight: 620,
      sta: 520,
      food: 2800,
      oxy: 180,
      baseTorpor: 1120,
      torporDrain: 2.5,
      foodDrain: 2.7,
      lvMin: 44,
      lvMax: 92,
      requiredLevel: 48,
      method: 'egg',
      preferredFood: 'kibble',
      rideable: true,
      exp: 580,
      xpReward: 580,
      drops: { prime_meat: 3, feather: 8, hide: 5, crystal: 4, element_crystal: 3 },
      icon: '🦎',
      desc: 'Bậc thầy leo vách đá & hang ngầm với khả năng tàng hình quang học và cú lao vồ xuyên địa hình.'
    },
    {
      dexNo: 64,
      id: 'mosasaurus',
      name: 'Thủy Long Mosasaurus',
      habitat: 'water',
      shape: 'aqua',
      diet: 'carn',
      sizeTier: 4,
      tier: 'dragon',
      rarity: 'rare',
      spawnWeight: 0.18,
      pureAquatic: true,
      color: '#184b6e',
      accent: '#63e2ff',
      hp: 3100,
      atk: 136,
      spd: 116,
      weight: 1350,
      sta: 560,
      food: 4200,
      oxy: 999,
      baseTorpor: 1950,
      torporDrain: 2.8,
      foodDrain: 3.3,
      lvMin: 44,
      lvMax: 92,
      requiredLevel: 50,
      method: 'tranq',
      preferredFood: 'prime_meat',
      rideable: true,
      exp: 650,
      xpReward: 650,
      drops: { prime_meat: 6, fish: 8, black_pearl: 4, pearl: 6, oil: 6, bone: 6 },
      icon: '🐋',
      desc: 'Bá chủ thủy sinh thuần túy của vùng Biển Sâu với cú đớp nghiền nát đáy đại dương và sức tải cực lớn.'
    },
    // ---------- NHÓM 3 LOÀI MỚI (#65 -> #67) ----------
    {
      dexNo: 65,
      id: 'crystal_drake',
      name: 'Drake Tinh Thể Hang',
      habitat: 'land',
      shape: 'raptor',
      diet: 'carn',
      sizeTier: 3,
      tier: 'dragon',
      rarity: 'mythic',
      spawnWeight: 0.17,
      canClimb: true,
      color: '#38bdf8',
      accent: '#a855f7',
      hp: 2050,
      atk: 104,
      spd: 154,
      weight: 660,
      sta: 540,
      food: 2900,
      oxy: 180,
      baseTorpor: 1220,
      torporDrain: 2.5,
      foodDrain: 2.7,
      lvMin: 42,
      lvMax: 92,
      requiredLevel: 48,
      method: 'egg',
      preferredFood: 'kibble',
      rideable: true,
      exp: 600,
      xpReward: 600,
      drops: { prime_meat: 3, hide: 5, crystal: 6, blue_crystal: 3, element_crystal: 3 },
      icon: '💠',
      desc: 'Sát thủ hang động leo vách phủ tinh thể phát quang, bền bỉ, phóng chùm gai pha lê và kích giáp tinh thể giảm sát thương.'
    },
    {
      dexNo: 66,
      id: 'magma_wyvern',
      name: 'Wyvern Hỏa Nham',
      habitat: 'air',
      shape: 'bird',
      diet: 'carn',
      sizeTier: 3,
      tier: 'dragon',
      rarity: 'mythic',
      spawnWeight: 0.14,
      element: 'fire',
      elem: 'fire',
      canFly: true,
      fireImmune: true,
      color: '#ea580c',
      accent: '#facc15',
      hp: 2220,
      atk: 116,
      spd: 152,
      weight: 860,
      sta: 620,
      food: 3600,
      oxy: 180,
      baseTorpor: 1620,
      torporDrain: 2.8,
      foodDrain: 3.1,
      lvMin: 52,
      lvMax: 98,
      requiredLevel: 56,
      method: 'egg',
      preferredFood: 'kibble',
      rideable: true,
      exp: 690,
      xpReward: 690,
      drops: { prime_meat: 5, hide: 6, obsidian: 4, sulfur: 5, lava_stone: 5, red_crystal: 3, element_crystal: 3 },
      icon: '🌋',
      desc: 'Rồng bay Hỏa Nham công kích cực mạnh, miễn nhiễm cháy và phun luồng lửa dung nham thiêu đốt diện rộng.'
    },
    {
      dexNo: 67,
      id: 'glacier_wyvern',
      name: 'Wyvern Băng Hà',
      habitat: 'air',
      shape: 'bird',
      diet: 'carn',
      sizeTier: 3,
      tier: 'dragon',
      rarity: 'mythic',
      spawnWeight: 0.14,
      element: 'ice',
      elem: 'ice',
      canFly: true,
      color: '#38bdf8',
      accent: '#e0f2fe',
      hp: 2280,
      atk: 112,
      spd: 148,
      weight: 880,
      sta: 640,
      food: 3600,
      oxy: 180,
      baseTorpor: 1680,
      torporDrain: 2.7,
      foodDrain: 3.0,
      lvMin: 52,
      lvMax: 98,
      requiredLevel: 56,
      method: 'egg',
      preferredFood: 'kibble',
      rideable: true,
      exp: 690,
      xpReward: 690,
      drops: { prime_meat: 5, hide: 6, crystal: 5, ice_crystal: 6, blue_crystal: 3, element_crystal: 3 },
      icon: '❄️',
      desc: 'Rồng bay Băng Hà bền bỉ với hơi thở băng giá và bão băng làm chậm, đóng băng mục tiêu diện rộng.'
    }
  ];

  // ============================================================================
  // 3. BẢNG THÔNG SỐ PHỤ TRỢ: TỶ LỆ HIỂN THỊ, TỐC ĐỘ, TÍNH KHÍ, PHÂN BỔ VÙNG
  // ============================================================================
  const EXPANSION_ID_SET = new Set(EXPANSION_CREATURES.map(c => c.id));

  const EXPANSION_HERO_RATIOS = {
    brontosaurus:    2.55,
    brachiosaurus:   2.75,
    diplodocus:      2.18,
    therizinosaurus: 1.92,
    doedicurus:      1.44,
    giganotosaurus:  2.48,
    griffin:         1.78,
    phoenix:         1.88,
    unicorn:         1.56,
    kirin:           1.66,
    roc:             2.52,
    cerberus:        1.78,
    rock_drake:      1.74,
    mosasaurus:      2.45,
    crystal_drake:   1.76,
    magma_wyvern:    2.28,
    glacier_wyvern:  2.28
  };

  const EXPANSION_SPEEDS = {
    brontosaurus:    { walkMult: 0.72, sprintMult: 1.08, waterMult: 0.78, flyMult: 1.00 },
    brachiosaurus:   { walkMult: 0.68, sprintMult: 1.02, waterMult: 0.76, flyMult: 1.00 },
    diplodocus:      { walkMult: 1.05, sprintMult: 1.55, waterMult: 0.86, flyMult: 1.00 },
    therizinosaurus: { walkMult: 1.08, sprintMult: 1.56, waterMult: 0.88, flyMult: 1.00 },
    doedicurus:      { walkMult: 0.78, sprintMult: 1.48, waterMult: 0.85, flyMult: 1.00 },
    giganotosaurus:  { walkMult: 1.12, sprintMult: 1.66, waterMult: 0.86, flyMult: 1.00 },
    griffin:         { walkMult: 1.05, sprintMult: 1.50, waterMult: 0.80, flyMult: 1.98 },
    phoenix:         { walkMult: 1.06, sprintMult: 1.52, waterMult: 0.82, flyMult: 2.02 },
    unicorn:         { walkMult: 1.52, sprintMult: 2.22, waterMult: 0.94, flyMult: 1.00 },
    kirin:           { walkMult: 1.56, sprintMult: 2.28, waterMult: 0.96, flyMult: 1.00 },
    roc:             { walkMult: 0.96, sprintMult: 1.38, waterMult: 0.78, flyMult: 1.78 },
    cerberus:        { walkMult: 1.32, sprintMult: 1.92, waterMult: 0.86, flyMult: 1.00 },
    rock_drake:      { walkMult: 1.42, sprintMult: 2.08, waterMult: 0.98, flyMult: 1.00 },
    mosasaurus:      { walkMult: 0.68, sprintMult: 0.96, waterMult: 1.92, flyMult: 1.00 },
    crystal_drake:   { walkMult: 1.24, sprintMult: 1.98, waterMult: 0.96, flyMult: 1.00 },
    magma_wyvern:    { walkMult: 0.86, sprintMult: 1.30, waterMult: 0.82, flyMult: 1.84 },
    glacier_wyvern:  { walkMult: 0.84, sprintMult: 1.26, waterMult: 0.86, flyMult: 1.74 }
  };

  const EXPANSION_TEMPERAMENT = {
    brontosaurus:    'defensive_herd',
    brachiosaurus:   'defensive_herd',
    diplodocus:      'defensive_herd',
    therizinosaurus: 'predator_smart',
    doedicurus:      'defensive_herd',
    giganotosaurus:  'apex_relentless',
    griffin:         'predator_smart',
    phoenix:         'apex_relentless',
    unicorn:         'passive_flee',
    kirin:           'apex_relentless',
    roc:             'apex_relentless',
    cerberus:        'apex_relentless',
    rock_drake:      'predator_smart',
    mosasaurus:      'apex_relentless',
    crystal_drake:   'predator_smart',
    magma_wyvern:    'apex_relentless',
    glacier_wyvern:  'apex_relentless'
  };

  const EXPANSION_ATTACK_STYLE = {
    brontosaurus:    'tail_whip',
    brachiosaurus:   'claw_smash',
    diplodocus:      'tail_whip',
    therizinosaurus: 'claw_smash',
    doedicurus:      'tail_whip',
    giganotosaurus:  'bite_crunch',
    griffin:         'claw_smash',
    phoenix:         'sting_peck',
    unicorn:         'horn_ram',
    kirin:           'horn_ram',
    roc:             'claw_smash',
    cerberus:        'bite_crunch',
    rock_drake:      'claw_smash',
    mosasaurus:      'bite_crunch',
    crystal_drake:   'claw_smash',
    magma_wyvern:    'bite_crunch',
    glacier_wyvern:  'bite_crunch'
  };

  const EXPANSION_ATTACK_PROFILE = {
    brontosaurus:    { bodyRadius: 42, meleeReach: 118, range: 160, arc: 175 * DEG, cd: 1.45, style: 'cleave', attackStyle: 'tail_whip',  knockback: 92,  canRoar: true,  projColor: '#d8c593' },
    brachiosaurus:   { bodyRadius: 44, meleeReach: 112, range: 156, arc: 180 * DEG, cd: 1.55, style: 'aoe',    attackStyle: 'claw_smash', knockback: 105, canRoar: true,  projColor: '#e6c98a' },
    diplodocus:      { bodyRadius: 34, meleeReach: 108, range: 142, arc: 170 * DEG, cd: 1.20, style: 'cleave', attackStyle: 'tail_whip',  knockback: 110, canRoar: true,  projColor: '#cfe5d8' },
    therizinosaurus: { bodyRadius: 28, meleeReach: 86,  range: 114, arc: 142 * DEG, cd: 0.98, style: 'cleave', attackStyle: 'claw_smash', knockback: 46,  canRoar: true,  projColor: '#f2b84b' },
    doedicurus:      { bodyRadius: 24, meleeReach: 72,  range: 96,  arc: 165 * DEG, cd: 1.10, style: 'cleave', attackStyle: 'tail_whip',  knockback: 76,  canRoar: false, projColor: '#d9c6a5' },
    giganotosaurus:  { bodyRadius: 40, meleeReach: 118, range: 158, arc: 155 * DEG, cd: 1.28, style: 'aoe',    attackStyle: 'bite_crunch',knockback: 68,  canRoar: true,  projColor: '#ff5e3a' },
    griffin:         { bodyRadius: 26, meleeReach: 74,  range: 100, arc: 130 * DEG, cd: 0.92, style: 'cleave', attackStyle: 'claw_smash', knockback: 44,  canRoar: true,  projColor: '#fff0c2' },
    phoenix:         { bodyRadius: 28, meleeReach: 82,  range: 110, arc: 145 * DEG, cd: 0.96, style: 'aoe',    attackStyle: 'sting_peck', knockback: 48,  canRoar: true,  projColor: '#ffea61' },
    unicorn:         { bodyRadius: 24, meleeReach: 94,  range: 118, arc: 120 * DEG, cd: 0.92, style: 'cleave', attackStyle: 'horn_ram',   knockback: 66,  canRoar: true,  projColor: '#ffe878' },
    kirin:           { bodyRadius: 26, meleeReach: 78,  range: 104, arc: 135 * DEG, cd: 0.90, style: 'cleave', attackStyle: 'horn_ram',   knockback: 60,  canRoar: true,  projColor: '#ffe94d' },
    roc:             { bodyRadius: 38, meleeReach: 106, range: 144, arc: 160 * DEG, cd: 1.24, style: 'aoe',    attackStyle: 'claw_smash', knockback: 96,  canRoar: true,  projColor: '#ffbf59' },
    cerberus:        { bodyRadius: 30, meleeReach: 88,  range: 118, arc: 140 * DEG, cd: 0.96, style: 'aoe',    attackStyle: 'bite_crunch',knockback: 54,  canRoar: true,  projColor: '#ff5226' },
    rock_drake:      { bodyRadius: 28, meleeReach: 82,  range: 110, arc: 135 * DEG, cd: 0.90, style: 'cleave', attackStyle: 'claw_smash', knockback: 48,  canRoar: true,  projColor: '#ff7a45' },
    mosasaurus:      { bodyRadius: 42, meleeReach: 116, range: 158, arc: 150 * DEG, cd: 1.22, style: 'aoe',    attackStyle: 'bite_crunch',knockback: 74,  canRoar: true,  projColor: '#63e2ff' },
    crystal_drake:   { bodyRadius: 29, meleeReach: 86,  range: 115, arc: 140 * DEG, cd: 0.92, style: 'cleave', attackStyle: 'claw_smash', knockback: 54,  canRoar: true,  projColor: '#38bdf8' },
    magma_wyvern:    { bodyRadius: 36, meleeReach: 102, range: 138, arc: 155 * DEG, cd: 1.12, style: 'aoe',    attackStyle: 'bite_crunch',knockback: 72,  canRoar: true,  projColor: '#ff6b1a' },
    glacier_wyvern:  { bodyRadius: 36, meleeReach: 100, range: 136, arc: 155 * DEG, cd: 1.14, style: 'aoe',    attackStyle: 'bite_crunch',knockback: 70,  canRoar: true,  projColor: '#7dd3fc' }
  };

  // Phân bổ 17 loài mở rộng vào các vùng sinh thái trong KNG.ZONES (nhóm Thần Thoại & Giga đặt tại các vùng cao cấp / tỷ lệ hiếm)
  const EXPANSION_ZONE_DISTRIBUTION = {
    forest:           ['brontosaurus', 'diplodocus', 'therizinosaurus', 'unicorn'],
    fresh_valley:     ['brontosaurus', 'diplodocus', 'therizinosaurus', 'doedicurus'],
    swamp:            ['therizinosaurus', 'diplodocus'],
    redwood_steppe:   ['brachiosaurus', 'doedicurus', 'giganotosaurus', 'unicorn'],
    rocky_mountains:  ['doedicurus', 'brachiosaurus', 'griffin', 'rock_drake', 'crystal_drake', 'giganotosaurus'],
    frost_foothills:  ['glacier_wyvern'],
    charred_canyon:   ['magma_wyvern'],
    beach:            ['diplodocus'],
    tropical_islands: ['brontosaurus', 'mosasaurus'],
    deep_ocean:       ['mosasaurus'],
    snow_peaks:       ['giganotosaurus', 'griffin', 'kirin', 'glacier_wyvern'],
    volcano_ash:      ['giganotosaurus', 'phoenix', 'cerberus', 'rock_drake', 'magma_wyvern'],
    steel_ruins:      ['kirin', 'cerberus'],
    sky_islands:      ['griffin', 'phoenix', 'kirin', 'roc', 'glacier_wyvern'],
    cave_moss:        ['crystal_drake'],
    cave_mountain:    ['doedicurus', 'rock_drake', 'crystal_drake'],
    cave_core:        ['cerberus', 'rock_drake', 'crystal_drake']
  };

  const EXPANSION_SPAWN_WEIGHTS = {};
  const EXPANSION_RARITIES = {};
  EXPANSION_CREATURES.forEach(c => {
    EXPANSION_SPAWN_WEIGHTS[c.id] = c.spawnWeight;
    EXPANSION_RARITIES[c.id] = c.rarity;
  });

  // ============================================================================
  // 4. HARVEST PROFILES (Khớp 100% với getCreatureHarvestProfile & ArkHarvestMatrix)
  // ============================================================================
  const EXPANSION_HARVEST_PROFILES = {
    brontosaurus: {
      role: 'plant_specialist',
      canHarvest: { wood: true, stone: false, ore: false, crystal: false, bush: true, corpse: false },
      weightReduction: { berry: 0.25, thatch: 0.25, fiber: 0.35, seed: 0.25, wood: 0.50 }
    },
    brachiosaurus: {
      role: 'wood_specialist',
      canHarvest: { wood: true, stone: false, ore: false, crystal: false, bush: true, corpse: false },
      weightReduction: { wood: 0.25, ancient_wood: 0.25, thatch: 0.25, berry: 0.35, bamboo: 0.35, resin: 0.45 }
    },
    diplodocus: {
      role: 'plant_specialist',
      canHarvest: { wood: false, stone: false, ore: false, crystal: false, bush: true, corpse: false },
      weightReduction: { berry: 0.35, thatch: 0.35, fiber: 0.45, seed: 0.40 }
    },
    therizinosaurus: {
      role: 'omni_specialist',
      canHarvest: { wood: true, stone: false, ore: false, crystal: false, bush: true, corpse: true },
      weightReduction: { wood: 0.25, ancient_wood: 0.25, fiber: 0.25, berry: 0.35, hide: 0.35, meat: 0.50, prime_meat: 0.50, fur: 0.40 }
    },
    doedicurus: {
      role: 'stone_specialist',
      canHarvest: { wood: false, stone: true, ore: false, crystal: false, bush: false, corpse: false },
      weightReduction: { stone: 0.15, flint: 0.25, limestone: 0.20, granite: 0.20, lava_stone: 0.25, obsidian: 0.35 }
    }
  };

  const EXPANSION_ARK_HARVEST_SPECIALISTS = {
    brontosaurus:    { roles: ['bush', 'tree'], mult: 5.2 },
    brachiosaurus:   { roles: ['tree', 'bush'], mult: 4.8 },
    diplodocus:      { roles: ['bush'], mult: 3.8 },
    therizinosaurus: { roles: ['tree', 'bush', 'corpse'], mult: 5.0 },
    doedicurus:      { roles: ['stone'], mult: 5.4 }
  };

  // ============================================================================
  // 5. SECONDARY ATTACK PROFILES (getCreatureSecondaryProfile)
  // ============================================================================
  function getExpansionSecondaryProfile(spec) {
    if (!spec || !EXPANSION_ID_SET.has(spec.id)) return null;
    const id = spec.id;
    const prof = EXPANSION_ATTACK_PROFILE[id] || { bodyRadius: 28, meleeReach: 80 };

    switch (id) {
      case 'brontosaurus':
        return {
          type: 'tail_swipe', name: 'Quét Đuôi Thu Hoạch', shortLabel: 'Quét', icon: '🌿',
          cd: 2.2, staCost: 16, dmgMult: 1.55, reach: prof.meleeReach + 34, halfArc: 2.35,
          knockback: 92, stunDur: 0.45, slowDur: 0, shake: 0.18, vfxId: 'heavy-cleave', palette: 'earth'
        };
      case 'brachiosaurus':
        return {
          type: 'ground_stomp', name: 'Dậm Chân Chấn Động', shortLabel: 'Dậm', icon: '💥',
          cd: 2.8, staCost: 22, dmgMult: 1.75, radius: prof.bodyRadius + 102, halfArc: Math.PI,
          knockback: 108, slowDur: 2.8, stunDur: 1.05, shake: 0.26, status: 'acid', armorShred: 0.35,
          vfxId: 'ground-slam', palette: 'earth'
        };
      case 'diplodocus':
        return {
          type: 'tail_swipe', name: 'Quật Đuôi Roi Đẩy Lùi', shortLabel: 'Đuôi', icon: '🌀',
          cd: 1.9, staCost: 12, dmgMult: 1.25, reach: prof.meleeReach + 32, halfArc: 2.20,
          knockback: 128, stunDur: 0.35, slowDur: 0, shake: 0.12, vfxId: 'heavy-cleave', palette: 'gold'
        };
      case 'therizinosaurus':
        return {
          type: 'tail_swipe', name: 'Cào Liềm Xuyên Giáp', shortLabel: 'Cào', icon: '🗡️',
          cd: 2.0, staCost: 15, dmgMult: 1.65, reach: prof.meleeReach + 24, halfArc: 1.85,
          knockback: 48, stunDur: 0, slowDur: 0, shake: 0.12, armorPierce: true, status: 'bleed',
          vfxId: 'claw-swipe', palette: 'gold'
        };
      case 'doedicurus':
        return {
          type: 'tail_swipe', name: 'Quật Chùy Đá', shortLabel: 'Chùy', icon: '🪨',
          cd: 2.1, staCost: 14, dmgMult: 1.58, reach: prof.meleeReach + 22, halfArc: 2.05,
          knockback: 78, stunDur: 0.70, slowDur: 0, shake: 0.15, vfxId: 'heavy-cleave', palette: 'earth'
        };
      case 'giganotosaurus':
        return {
          type: 'tail_swipe', name: 'Cạp Xé Xuất Huyết', shortLabel: 'Xé', icon: '🩸',
          cd: 2.4, staCost: 22, dmgMult: 1.72, reach: prof.meleeReach + 28, halfArc: 2.00,
          knockback: 76, stunDur: 0, slowDur: 1.2, shake: 0.22, status: 'bleed', bleedPctHp: 0.025,
          vfxId: 'heavy-cleave', palette: 'fire'
        };
      case 'griffin':
        return {
          type: 'tail_swipe', name: 'Vồ Vuốt Điểu Sư', shortLabel: 'Vồ', icon: '🦅',
          cd: 2.0, staCost: 16, dmgMult: 1.52, reach: prof.meleeReach + 24, halfArc: 1.75,
          knockback: 62, stunDur: 0.35, slowDur: 0, shake: 0.11, status: 'bleed',
          vfxId: 'claw-swipe', palette: 'gold'
        };
      case 'phoenix':
        return {
          type: 'tail_swipe', name: 'Lướt Cánh Biển Lửa', shortLabel: 'Lửa', icon: '🔥',
          cd: 2.2, staCost: 18, dmgMult: 1.55, reach: prof.meleeReach + 30, halfArc: 2.10,
          knockback: 58, stunDur: 0, slowDur: 0, shake: 0.13, status: 'burn',
          vfxId: 'claw-swipe', palette: 'fire'
        };
      case 'unicorn':
        return {
          type: 'ground_stomp', name: 'Húc Sừng Thánh Quang', shortLabel: 'Sừng', icon: '✨',
          cd: 2.3, staCost: 15, dmgMult: 1.45, radius: prof.bodyRadius + 78, halfArc: Math.PI,
          knockback: 74, slowDur: 1.5, stunDur: 0.55, shake: 0.14, cleanseSelf: true,
          vfxId: 'ground-slam', palette: 'gold'
        };
      case 'kirin':
        return {
          type: 'ground_stomp', name: 'Vó Sấm Lôi Đình', shortLabel: 'Sấm', icon: '⚡',
          cd: 2.2, staCost: 18, dmgMult: 1.58, radius: prof.bodyRadius + 84, halfArc: Math.PI,
          knockback: 68, slowDur: 1.8, stunDur: 0.75, shake: 0.16, status: 'shock',
          vfxId: 'ground-slam', palette: 'electric'
        };
      case 'roc':
        return {
          type: 'tail_swipe', name: 'Quét Cánh Bão Tố', shortLabel: 'Bão', icon: '🌪️',
          cd: 2.5, staCost: 22, dmgMult: 1.58, reach: prof.meleeReach + 36, halfArc: 2.25,
          knockback: 118, stunDur: 0.50, slowDur: 1.2, shake: 0.18,
          vfxId: 'heavy-cleave', palette: 'gold'
        };
      case 'cerberus':
        return {
          type: 'ground_stomp', name: 'Tiếng Gầm Địa Ngục', shortLabel: 'Gầm', icon: '🔥',
          cd: 2.6, staCost: 20, dmgMult: 1.60, radius: prof.bodyRadius + 92, halfArc: Math.PI,
          knockback: 72, slowDur: 2.4, stunDur: 0.65, shake: 0.20, status: 'burn', status2: 'poison',
          vfxId: 'ground-slam', palette: 'fire'
        };
      case 'rock_drake':
        return {
          type: 'tail_swipe', name: 'Quật Đuôi Ẩn Thân', shortLabel: 'Đuôi', icon: '🦎',
          cd: 2.0, staCost: 16, dmgMult: 1.48, reach: prof.meleeReach + 24, halfArc: 1.95,
          knockback: 62, stunDur: 0, slowDur: 1.2, shake: 0.11, stealthBuff: 4.5,
          vfxId: 'claw-swipe', palette: 'gold'
        };
      case 'mosasaurus':
        return {
          type: 'tail_swipe', name: 'Quẫy Đuôi Sóng Thần', shortLabel: 'Sóng', icon: '🌊',
          cd: 2.4, staCost: 20, dmgMult: 1.62, reach: prof.meleeReach + 34, halfArc: 2.15,
          knockback: 102, stunDur: 0.45, slowDur: 1.8, shake: 0.18,
          vfxId: 'heavy-cleave', palette: 'ice'
        };
      case 'crystal_drake':
        return {
          type: 'tail_swipe', name: 'Cào Gai Tinh Thể', shortLabel: 'Gai', icon: '💠',
          cd: 2.0, staCost: 16, dmgMult: 1.56, reach: prof.meleeReach + 26, halfArc: 1.95,
          knockback: 58, stunDur: 0, slowDur: 1.0, shake: 0.12, armorPierce: true, status: 'bleed',
          vfxId: 'claw-swipe', palette: 'ice'
        };
      case 'magma_wyvern':
        return {
          type: 'tail_swipe', name: 'Quạt Cánh Dung Nham', shortLabel: 'Nham', icon: '🌋',
          cd: 2.2, staCost: 18, dmgMult: 1.62, reach: prof.meleeReach + 32, halfArc: 2.15,
          knockback: 72, stunDur: 0, slowDur: 0, shake: 0.16, status: 'burn',
          vfxId: 'heavy-cleave', palette: 'fire'
        };
      case 'glacier_wyvern':
        return {
          type: 'tail_swipe', name: 'Quật Chùy Băng Hà', shortLabel: 'Băng', icon: '❄️',
          cd: 2.3, staCost: 18, dmgMult: 1.54, reach: prof.meleeReach + 30, halfArc: 2.10,
          knockback: 74, stunDur: 0.65, slowDur: 2.8, shake: 0.15, status: 'frost',
          vfxId: 'heavy-cleave', palette: 'ice'
        };
      default:
        return null;
    }
  }

  // ============================================================================
  // 6. SPECIAL & BIO SKILLS (100% tương thích các pattern thực thi của js/game.js)
  // ============================================================================
  function getExpansionBioSkill(spec) {
    if (!spec || !EXPANSION_ID_SET.has(spec.id)) return null;
    switch (spec.id) {
      case 'brontosaurus':
        return {
          id: 'bronto_tail_quake', name: 'Quét Đuôi Địa Chấn', shortLabel: 'Quét', icon: '🦕', cls: 'ms-roar', color: '#d8c593',
          cd: 6.5, aiCd: 7.5, staCost: 32, range: 210, minRange: 0, dmgMult: 1.65, stunDur: 1.1, knockback: 120,
          pattern: 'earthshaker'
        };
      case 'brachiosaurus':
        return {
          id: 'brachio_stomp_quake', name: 'Dậm Chân Chấn Động', icon: '💥', cls: 'ms-roar', color: '#e6c98a',
          cd: 7.0, aiCd: 8.0, staCost: 36, range: 235, minRange: 0, dmgMult: 1.85, stunDur: 1.4, knockback: 135,
          status: 'acid', pattern: 'earthshaker'
        };
      case 'diplodocus':
        return {
          id: 'diplo_herd_ram', name: 'Húc Đẩy Bảo Vệ Đàn', icon: '💨', cls: 'ms-roar', color: '#cfe5d8',
          cd: 5.5, aiCd: 6.8, staCost: 26, range: 300, minRange: 0, speed: 470, dur: 0.48,
          dmgMult: 1.25, stunDur: 0.85, knockback: 145, pattern: 'physics_charge'
        };
      case 'therizinosaurus':
        return {
          id: 'theri_sickle_flurry', name: 'Loạn Trảm Móng Liềm', icon: '🗡️', cls: 'ms-fire', color: '#f2b84b',
          cd: 5.8, aiCd: 6.8, staCost: 28, range: 185, minRange: 0, dmgMult: 0.72, hits: 3,
          status: 'bleed', status2: 'acid', armorPierce: true, pattern: 'death_roll'
        };
      case 'doedicurus':
        return {
          id: 'doedi_roll_charge', name: 'Cuộn Tròn Lăn Húc', icon: '🪨', cls: 'ms-roar', color: '#d9c6a5',
          cd: 5.5, aiCd: 6.8, staCost: 26, range: 320, minRange: 0, speed: 520, dur: 0.65,
          dmgMult: 1.55, stunDur: 0.90, knockback: 110, dmgReduction: 0.75, pattern: 'physics_charge'
        };
      case 'giganotosaurus':
        return {
          id: 'giga_rage_roar', name: 'Gầm Cuồng Nộ Giga', icon: '🩸', cls: 'ms-fire', color: '#ff5e3a',
          cd: 7.5, aiCd: 8.5, staCost: 30, range: 320, minRange: 0, frenzyDur: 7.0, rageBoost: 1.45,
          status: 'bleed', pattern: 'apex_roar'
        };
      case 'griffin':
        return {
          id: 'griffin_dive_bomb', name: 'Lao Dốc Bổ Nhào', icon: '🦅', cls: 'ms-fire', color: '#fff0c2',
          cd: 7.5, aiCd: 8.5, staCost: 34, range: 310, minRange: 0, speed: 740, dur: 0.44,
          dmgMult: 1.80, knockback: 115, status: 'bleed', pattern: 'barrel_roll'
        };
      case 'roc':
        return {
          id: 'roc_tempest_wings', name: 'Bão Tố Sải Cánh Roc', icon: '🌪️', cls: 'ms-ice', color: '#ffbf59',
          cd: 6.2, aiCd: 7.2, staCost: 34, range: 280, minRange: 0, dmgMult: 1.48, knockback: 210,
          pattern: 'wing_gust'
        };
      case 'rock_drake':
        return {
          id: 'rock_drake_cloak_pounce', name: 'Tàng Hình Lao Vồ', icon: '🦎', cls: 'ms-mecha', color: '#ff7a45',
          cd: 5.8, aiCd: 7.0, staCost: 28, range: 280, minRange: 0, speed: 680, dur: 0.38,
          dmgMult: 1.95, slowDur: 2.5, status: 'bleed', stealthCloak: true, capAmbushTotal: 2.4, pattern: 'predator_pounce'
        };
      case 'mosasaurus':
        return {
          id: 'mosa_abyss_crush', name: 'Cú Đớp Nghiền Nát Đại Dương', icon: '🐋', cls: 'ms-ice', color: '#63e2ff',
          cd: 6.5, aiCd: 7.4, staCost: 34, range: 220, minRange: 0, dmgMult: 0.80, hits: 3,
          status: 'bleed', status2: 'acid', pattern: 'death_roll'
        };
      case 'crystal_drake':
        return {
          id: 'crystal_drake_shards', name: 'Gai Tinh Thể & Giáp Pha Lê', icon: '💠', cls: 'ms-ice', color: '#38bdf8',
          cd: 6.0, aiCd: 7.0, staCost: 28, range: 260, minRange: 0, dmgMult: 1.65,
          status: 'bleed', dmgReduction: 0.35, pattern: 'aoe_pulse'
        };
      default:
        return null;
    }
  }

  function getExpansionSpecial(spec, element) {
    if (!spec || !EXPANSION_ID_SET.has(spec.id)) return null;
    switch (spec.id) {
      case 'phoenix':
        return {
          id: 'phoenix_fire_sea', name: 'Biển Lửa Phượng Hoàng', icon: '🔥', cls: 'ms-fire', color: '#ff6a26',
          cd: 6.2, aiCd: 6.8, staCost: 36, range: 310, minRange: 70, halfAngle: 0.48,
          dmgMult: 1.65, pattern: 'cone_breath', status: 'burn'
        };
      case 'unicorn':
        return {
          id: 'unicorn_holy_cleanse', name: 'Hào Quang Thanh Tẩy', icon: '✨', cls: 'ms-roar', color: '#ffe878',
          cd: 6.5, aiCd: 7.8, staCost: 28, range: 280, dmgMult: 1.35,
          healPct: 0.15, cleanseDot: true, tameAuraBonus: 1.25, pattern: 'aoe_pulse'
        };
      case 'kirin':
        return {
          id: 'kirin_thunder_arc', name: 'Hồ Quang Thiên Lôi', icon: '⚡', cls: 'ms-lightning', color: '#ffe94d',
          cd: 5.5, aiCd: 6.5, staCost: 32, range: 380, minRange: 30,
          dmgMult: 1.75, pattern: 'lightning_arc', status: 'shock', chainCount: 4, chainRange: 175
        };
      case 'cerberus':
        return {
          id: 'cerberus_hell_fangs', name: 'Tam Đầu Liên Trảm Hỏa Độc', icon: '🔥', cls: 'ms-fire', color: '#ff5226',
          cd: 6.0, aiCd: 6.8, staCost: 32, range: 190, minRange: 0, dmgMult: 0.75, hits: 3,
          status: 'burn', status2: 'poison', pattern: 'death_roll'
        };
      case 'magma_wyvern':
        return {
          id: 'magma_wyvern_breath', name: 'Hơi Thở Lửa Dung Nham', icon: '🌋', cls: 'ms-fire', color: '#ff6b1a',
          cd: 6.2, aiCd: 7.0, staCost: 34, range: 340, minRange: 0, halfAngle: 0.50,
          dmgMult: 1.85, pattern: 'cone_breath', status: 'burn'
        };
      case 'glacier_wyvern':
        return {
          id: 'glacier_wyvern_breath', name: 'Hơi Thở Bão Băng', icon: '❄️', cls: 'ms-ice', color: '#7dd3fc',
          cd: 6.2, aiCd: 7.0, staCost: 34, range: 330, minRange: 0, halfAngle: 0.52,
          dmgMult: 1.65, pattern: 'cone_breath', status: 'frost', slowDur: 4.5
        };
      default:
        // Nếu biến thể nguyên tố được gán ngoài loài (vd: Giga Lửa/Băng), nhường fallback cho hàm gốc
        if (element) return null;
        return getExpansionBioSkill(spec);
    }
  }

  // ============================================================================
  // 7. MELEE COMBO MOVES (getMeleeComboMove cho cả 14 loài)
  // ============================================================================
  const mkMove = (o) => Object.assign(
    { arc: 110 * DEG, dmgMult: 1.0, kbMult: 0.45, reachBonus: 0, bleedChance: 0, stunChance: 0, shake: 0, lungePx: 0 },
    o,
    { arc: (o.arcDeg || 110) * DEG }
  );

  function getExpansionMeleeComboMove(spec, stepIndex, isRear) {
    if (!spec || !EXPANSION_ID_SET.has(spec.id)) return null;
    const id = spec.id;
    const step = Math.abs(stepIndex || 0) % 2;
    const second = step === 1 || !!isRear;

    if (id === 'brontosaurus') {
      return second
        ? mkMove({ moveId: 'bronto_tail_sweep', name: 'Quét Đuôi Khổng Lồ', style: 'tail_whip', fx: 'tail_stomp', arcDeg: 175, dmgMult: 1.18, kbMult: 1.05, shake: 0.18, rearSweep: true })
        : mkMove({ moveId: 'bronto_stomp', name: 'Dậm Chân Nặng Ký', style: 'claw_smash', fx: 'ground_crack', arcDeg: 145, dmgMult: 1.02, kbMult: 0.85, shake: 0.16 });
    }
    if (id === 'brachiosaurus') {
      return second
        ? mkMove({ moveId: 'brachio_quake_stomp', name: 'Dậm Hai Chân Chấn Động', style: 'claw_smash', fx: 'ground_crack', arcDeg: 180, dmgMult: 1.24, kbMult: 1.15, shake: 0.22, stunChance: 0.25, status: 'acid' })
        : mkMove({ moveId: 'brachio_tail_crash', name: 'Quật Đuôi Trầm Nặng', style: 'tail_whip', fx: 'tail_stomp', arcDeg: 160, dmgMult: 1.05, kbMult: 0.95, shake: 0.16, rearSweep: true });
    }
    if (id === 'diplodocus') {
      return second
        ? mkMove({ moveId: 'diplo_whip', name: 'Quất Đuôi Roi', style: 'tail_whip', fx: 'tail_arc', arcDeg: 170, dmgMult: 1.08, kbMult: 1.25, reachBonus: 26, rearSweep: true })
        : mkMove({ moveId: 'diplo_shove', name: 'Húc Đầu Đẩy Lùi', style: 'horn_ram', fx: 'horn_v', arcDeg: 120, dmgMult: 0.92, kbMult: 1.15, lungePx: 30 });
    }
    if (id === 'therizinosaurus') {
      return step === 0
        ? mkMove({ moveId: 'theri_slash', name: 'Chém Móng Liềm Xuyên Giáp', style: 'claw_smash', fx: 'claw', arcDeg: 138, dmgMult: 1.12, kbMult: 0.50, bleedChance: 0.42 })
        : mkMove({ moveId: 'theri_cross_rake', name: 'Song Trảm Móng Liềm', style: 'claw_smash', fx: 'paw_slam', arcDeg: 150, dmgMult: 1.22, kbMult: 0.65, bleedChance: 0.50, shake: 0.12 });
    }
    if (id === 'doedicurus') {
      return second
        ? mkMove({ moveId: 'doedi_club', name: 'Quật Chùy Gai Đá', style: 'tail_whip', fx: 'tail_club', arcDeg: 165, dmgMult: 1.20, kbMult: 0.98, stunChance: 0.26, shake: 0.15, rearSweep: true })
        : mkMove({ moveId: 'doedi_bash', name: 'Húc Mai Thiết Giáp', style: 'horn_ram', fx: 'horn_v', arcDeg: 115, dmgMult: 0.95, kbMult: 0.78 });
    }
    if (id === 'giganotosaurus') {
      return second
        ? mkMove({ moveId: 'giga_tail_slam', name: 'Quật Đuôi Siêu Bạo Chúa', style: 'tail_whip', fx: 'tail_stomp', arcDeg: 165, dmgMult: 1.15, kbMult: 1.05, shake: 0.20, rearSweep: true })
        : mkMove({ moveId: 'giga_bleed_bite', name: 'Ngoạm Xé Xuất Huyết', style: 'bite_crunch', fx: 'bite', arcDeg: 130, dmgMult: 1.22, bleedChance: 0.85, status: 'bleed', shake: 0.16 });
    }
    if (id === 'griffin') {
      return step === 0
        ? mkMove({ moveId: 'griffin_talon', name: 'Cào Vuốt Điểu Sư', style: 'claw_smash', fx: 'claw', arcDeg: 125, dmgMult: 1.08, bleedChance: 0.30 })
        : mkMove({ moveId: 'griffin_wing_strike', name: 'Đập Cánh Xé Gió', style: 'claw_smash', fx: 'wing_buffet', arcDeg: 150, dmgMult: 1.12, kbMult: 0.92 });
    }
    if (id === 'phoenix') {
      return step === 0
        ? mkMove({ moveId: 'phoenix_beak', name: 'Mổ Lửa Phượng Hoàng', style: 'sting_peck', fx: 'sting_jab', arcDeg: 115, dmgMult: 1.08, status: 'burn' })
        : mkMove({ moveId: 'phoenix_flame_wing', name: 'Quạt Cánh Hỏa Diễm', style: 'claw_smash', fx: 'wing_buffet', arcDeg: 155, dmgMult: 1.16, kbMult: 0.88, status: 'burn' });
    }
    if (id === 'unicorn') {
      return step === 0
        ? mkMove({ moveId: 'unicorn_horn', name: 'Đâm Sừng Thánh Quang', style: 'horn_ram', fx: 'horn_v', arcDeg: 115, dmgMult: 1.08, kbMult: 0.85, lungePx: 36 })
        : mkMove({ moveId: 'unicorn_hoof', name: 'Đá Vó Hào Quang', style: 'claw_smash', fx: 'ground_crack', arcDeg: 145, dmgMult: 1.12, kbMult: 0.95, rearSweep: true });
    }
    if (id === 'kirin') {
      return step === 0
        ? mkMove({ moveId: 'kirin_bolt_horn', name: 'Xung Kích Sừng Lôi', style: 'horn_ram', fx: 'horn_v', arcDeg: 125, dmgMult: 1.14, kbMult: 0.88, lungePx: 40, status: 'shock' })
        : mkMove({ moveId: 'kirin_thunder_hoof', name: 'Dậm Vó Lôi Điện', style: 'claw_smash', fx: 'ground_crack', arcDeg: 150, dmgMult: 1.18, kbMult: 0.85, shake: 0.14, status: 'shock' });
    }
    if (id === 'roc') {
      return step === 0
        ? mkMove({ moveId: 'roc_claw_crush', name: 'Nghiền Móng Quái Điểu', style: 'claw_smash', fx: 'paw_slam', arcDeg: 140, dmgMult: 1.16, bleedChance: 0.35, shake: 0.15 })
        : mkMove({ moveId: 'roc_gale_flap', name: 'Vỗ Cánh Cuồng Phong', style: 'claw_smash', fx: 'wing_buffet', arcDeg: 165, dmgMult: 1.14, kbMult: 1.20, shake: 0.16 });
    }
    if (id === 'cerberus') {
      return step === 0
        ? mkMove({ moveId: 'cerberus_tri_bite', name: 'Tam Đầu Táp Hỏa Độc', style: 'bite_crunch', fx: 'bite', arcDeg: 135, dmgMult: 1.18, status: 'burn', bleedChance: 0.35 })
        : mkMove({ moveId: 'cerberus_hell_claw', name: 'Cào Vuốt Địa Ngục', style: 'claw_smash', fx: 'claw', arcDeg: 145, dmgMult: 1.15, kbMult: 0.72, status: 'poison' });
    }
    if (id === 'rock_drake') {
      return step === 0
        ? mkMove({ moveId: 'drake_claw', name: 'Vung Vuốt Hang Sâu', style: 'claw_smash', fx: 'claw', arcDeg: 130, dmgMult: 1.10, bleedChance: 0.32 })
        : mkMove({ moveId: 'drake_ambush_bite', name: 'Chồm Cắn Đoạt Mệnh', style: 'bite_crunch', fx: 'bite', arcDeg: 120, dmgMult: 1.18, lungePx: 38, bleedChance: 0.38 });
    }
    if (id === 'mosasaurus') {
      return second
        ? mkMove({ moveId: 'mosa_tail_wave', name: 'Quẫy Đuôi Thâm Hải', style: 'tail_whip', fx: 'tail_arc', arcDeg: 160, dmgMult: 1.12, kbMult: 1.05, rearSweep: true })
        : mkMove({ moveId: 'mosa_crush_jaw', name: 'Cú Đớp Nghiền Nát', style: 'bite_crunch', fx: 'bite', arcDeg: 130, dmgMult: 1.24, bleedChance: 0.45, shake: 0.16 });
    }
    if (id === 'crystal_drake') {
      return step === 0
        ? mkMove({ moveId: 'cdrake_claw', name: 'Vuốt Tinh Thể', style: 'claw_smash', fx: 'claw', arcDeg: 135, dmgMult: 1.14, bleedChance: 0.36 })
        : mkMove({ moveId: 'cdrake_tail', name: 'Quật Đuôi Pha Lê', style: 'tail_whip', fx: 'tail_arc', arcDeg: 155, dmgMult: 1.16, kbMult: 0.85, rearSweep: true });
    }
    if (id === 'magma_wyvern') {
      return step === 0
        ? mkMove({ moveId: 'mwyv_bite', name: 'Ngoạm Hỏa Nham', style: 'bite_crunch', fx: 'bite', arcDeg: 135, dmgMult: 1.22, status: 'burn', shake: 0.16 })
        : mkMove({ moveId: 'mwyv_tail', name: 'Quật Đuôi Lưỡi Mác', style: 'tail_whip', fx: 'tail_arc', arcDeg: 160, dmgMult: 1.16, kbMult: 1.05, status: 'burn', rearSweep: true });
    }
    if (id === 'glacier_wyvern') {
      return step === 0
        ? mkMove({ moveId: 'gwyv_bite', name: 'Ngoạm Băng Giá', style: 'bite_crunch', fx: 'bite', arcDeg: 135, dmgMult: 1.16, status: 'frost', shake: 0.15 })
        : mkMove({ moveId: 'gwyv_tail', name: 'Đập Chùy Băng', style: 'tail_whip', fx: 'tail_club', arcDeg: 160, dmgMult: 1.18, kbMult: 1.08, status: 'frost', rearSweep: true });
    }
    return null;
  }

  // ============================================================================
  // 8. CƠ CHẾ NỘI TẠI & TIỆN ÍCH ĐẶC THÙ CỦA 14 LOÀI MỚI
  // ============================================================================
  const ExpansionV188 = {
    version: '1.8.9',
    creatures: EXPANSION_CREATURES,
    idSet: EXPANSION_ID_SET,
    zoneDistribution: EXPANSION_ZONE_DISTRIBUTION,
    spawnWeights: EXPANSION_SPAWN_WEIGHTS,
    rarities: EXPANSION_RARITIES,

    getSpeciesSpawnWeight: function (id) {
      return EXPANSION_SPAWN_WEIGHTS[id] != null ? EXPANSION_SPAWN_WEIGHTS[id] : 1.0;
    },

    getSpeciesRarity: function (id) {
      return EXPANSION_RARITIES[id] || 'common';
    },

    // #56 Giganotosaurus — Nội tại Cuồng Nộ (Rage): Máu càng thấp sát thương càng tăng mạnh (tối đa +85%)
    getGigaRageMultiplier: function (entity) {
      if (!entity) return 1.0;
      const cid = entity.creatureId || (entity.spec && entity.spec.id);
      if (cid !== 'giganotosaurus') return 1.0;
      const maxHp = Math.max(1, Number(entity.maxHp) || 1);
      const hpRatio = Math.max(0, Math.min(1, (Number(entity.hp) || 0) / maxHp));
      if (hpRatio >= 0.70) return 1.0;
      const missing = (0.70 - hpRatio) / 0.70;
      return Math.round((1.0 + missing * 0.85) * 100) / 100;
    },

    // #55 Doedicurus — Giảm 75% sát thương nhận vào khi đang Cuộn Tròn Lăn Húc
    getDoedicurusDamageMult: function (entity) {
      if (!entity) return 1.0;
      const cid = entity.creatureId || (entity.spec && entity.spec.id);
      if (cid !== 'doedicurus') return 1.0;
      return entity.chargeState ? 0.25 : 1.0;
    },

    // #58 Phoenix — Tự động nung Quặng Sắt -> Thỏi Sắt & nướng Thịt/Cá trong túi đồ
    processPhoenixAutoSmelt: function (pet, maxPerTick) {
      if (!pet || pet.creatureId !== 'phoenix' || !pet.inv) return { smeltedOre: 0, cookedMeat: 0 };
      const limit = Math.max(1, Number(maxPerTick) || 2);
      let smeltedOre = 0;
      let cookedMeat = 0;
      if ((pet.inv.iron_ore || 0) > 0) {
        const take = Math.min(limit, pet.inv.iron_ore);
        pet.inv.iron_ore -= take;
        if (pet.inv.iron_ore <= 0) delete pet.inv.iron_ore;
        pet.inv.iron_ingot = (pet.inv.iron_ingot || 0) + take;
        smeltedOre += take;
      }
      if ((pet.inv.meat || 0) > 0) {
        const takeM = Math.min(limit, pet.inv.meat);
        pet.inv.meat -= takeM;
        if (pet.inv.meat <= 0) delete pet.inv.meat;
        pet.inv.cooked_meat = (pet.inv.cooked_meat || 0) + takeM;
        cookedMeat += takeM;
      }
      if ((pet.inv.fish || 0) > 0) {
        const takeF = Math.min(limit, pet.inv.fish);
        pet.inv.fish -= takeF;
        if (pet.inv.fish <= 0) delete pet.inv.fish;
        pet.inv.cooked_meat = (pet.inv.cooked_meat || 0) + takeF;
        cookedMeat += takeF;
      }
      return { smeltedOre, cookedMeat };
    },

    // #59 Unicorn — Thanh tẩy Độc/Choáng + Hào quang hồi phục & tăng hiệu quả thuần hóa
    applyUnicornHolyAura: function (pet, state) {
      if (!pet || pet.creatureId !== 'unicorn' || pet.hp <= 0) return false;
      if (pet.statusEffects) {
        delete pet.statusEffects.poison;
        delete pet.statusEffects.acid;
      }
      if (pet.poisonTimer) pet.poisonTimer = 0;
      if (pet.stunTimer) pet.stunTimer = 0;
      if (state && state.player) {
        if (state.player.statusEffects) delete state.player.statusEffects.poison;
        if (state.player.poisonTimer) state.player.poisonTimer = 0;
        if (state.player.stunTimer) state.player.stunTimer = 0;
        state.tameAuraTimer = Math.max(state.tameAuraTimer || 0, 6.0);
        if (state.player.hp > 0 && state.player.hp < state.player.maxHp) {
          state.player.hp = Math.min(state.player.maxHp, state.player.hp + Math.max(2, Math.round(state.player.maxHp * 0.02)));
        }
      }
      return true;
    },

    // #61 Roc — Quắp được cả sinh vật cỡ vừa (sizeTier <= 2, không phải Boss)
    canRocGrab: function (targetSpec) {
      if (!targetSpec || targetSpec.isBoss || (targetSpec.id && targetSpec.id.startsWith('boss_'))) return false;
      return (targetSpec.sizeTier || 1) <= 2 || !!targetSpec.grabbable;
    }
  };

  KNG.ExpansionV188 = ExpansionV188;

  // ============================================================================
  // 9. TÍCH HỢP AN TOÀN VÀO KNG.CREATURES, KNG.CREATURE_MAP, KNG.ZONES & CÁC HELPER
  // ============================================================================
  let _installedCore = false;
  let _installedZones = false;
  let _installedArkHarvest = false;
  let _installedTaming = false;

  function patchZones() {
    if (_installedZones || !KNG.ZONES) return;
    Object.keys(EXPANSION_ZONE_DISTRIBUTION).forEach(zoneId => {
      const zone = KNG.ZONES[zoneId];
      if (!zone) return;
      if (!Array.isArray(zone.creatures)) zone.creatures = [];
      EXPANSION_ZONE_DISTRIBUTION[zoneId].forEach(cid => {
        if (zone.creatures.indexOf(cid) === -1) {
          zone.creatures.push(cid);
        }
      });
    });
    _installedZones = true;
  }

  function patchArkHarvestMatrix(mat) {
    if (_installedArkHarvest || !mat || !mat.PET_HARVEST_SPECIALISTS) return;
    Object.keys(EXPANSION_ARK_HARVEST_SPECIALISTS).forEach(cid => {
      mat.PET_HARVEST_SPECIALISTS[cid] = EXPANSION_ARK_HARVEST_SPECIALISTS[cid];
    });
    _installedArkHarvest = true;
  }

  function patchTaming(T) {
    if (_installedTaming || !T) return;
    const EXPANSION_LIVE_BIRTH = new Set(['doedicurus', 'unicorn', 'kirin', 'cerberus']);
    const EXPANSION_SPECIAL_EGG = new Set(['brontosaurus', 'brachiosaurus', 'giganotosaurus', 'griffin', 'phoenix', 'roc', 'rock_drake', 'mosasaurus', 'crystal_drake', 'magma_wyvern', 'glacier_wyvern']);
    const EXPANSION_HAUL_BONUS = {
      brontosaurus: 420,
      brachiosaurus: 500,
      diplodocus: 320,
      doedicurus: 260,
      roc: 360,
      mosasaurus: 380,
      magma_wyvern: 240,
      glacier_wyvern: 260
    };

    if (typeof T.isEggLayer === 'function') {
      const origIsEgg = T.isEggLayer;
      T.isEggLayer = function (spec) {
        if (spec && EXPANSION_LIVE_BIRTH.has(spec.id)) return false;
        return origIsEgg.call(this, spec);
      };
    }

    if (typeof T.getEggItemId === 'function') {
      const origEggId = T.getEggItemId;
      T.getEggItemId = function (spec) {
        if (spec && EXPANSION_SPECIAL_EGG.has(spec.id)) return 'egg_special';
        return origEggId.call(this, spec);
      };
    }

    if (typeof T.ensurePetInventory === 'function') {
      const origEnsure = T.ensurePetInventory;
      T.ensurePetInventory = function (pet, spec) {
        const hadWeight = !!(pet && pet.maxWeight && pet.maxWeight >= 50);
        origEnsure.call(this, pet, spec);
        if (pet && !hadWeight && EXPANSION_HAUL_BONUS[pet.creatureId]) {
          pet.maxWeight += EXPANSION_HAUL_BONUS[pet.creatureId];
        }
      };
    }

    if (typeof T.feedSleeping === 'function') {
      const origFeed = T.feedSleeping;
      T.feedSleeping = function (entity, foodId, state, api, opts) {
        if (state && state.activePet && state.activePet.creatureId === 'unicorn' && state.activePet.hp > 0) {
          state.tameAuraTimer = Math.max(state.tameAuraTimer || 0, 10.0);
        }
        return origFeed.call(this, entity, foodId, state, api, opts);
      };
    }

    _installedTaming = true;
  }

  function installCoreExpansion() {
    if (_installedCore || !Array.isArray(KNG.CREATURES) || !KNG.CREATURE_MAP) return;

    // 9.1 Đăng ký 14 loài vào KNG.CREATURES & KNG.CREATURE_MAP kèm wildGrowth/tamedGrowth
    EXPANSION_CREATURES.forEach(raw => {
      const tk = raw.tier || 'apex';
      const entry = Object.assign({}, raw, {
        wildGrowth: Object.assign({}, EXPANSION_WILD_GROWTH[tk] || EXPANSION_WILD_GROWTH.apex),
        tamedGrowth: Object.assign({}, EXPANSION_TAMED_GROWTH[tk] || EXPANSION_TAMED_GROWTH.apex),
        xpReward: typeof raw.xpReward === 'number' ? raw.xpReward : (raw.exp || 200),
        torporImmune: !!raw.torporImmune,
        rideable: raw.rideable !== false
      });

      const idx = KNG.CREATURES.findIndex(c => c && c.id === entry.id);
      if (idx >= 0) {
        KNG.CREATURES[idx] = entry;
      } else {
        KNG.CREATURES.push(entry);
      }
      KNG.CREATURE_MAP[entry.id] = entry;
    });

    // 9.2 Đăng ký tỷ lệ hiển thị SPECIES_HERO_RATIO
    if (KNG.SPECIES_HERO_RATIO) {
      Object.assign(KNG.SPECIES_HERO_RATIO, EXPANSION_HERO_RATIOS);
    }

    // 9.3 Bọc KNG.getSpeciesSpeeds
    if (typeof KNG.getSpeciesSpeeds === 'function') {
      const origSpeeds = KNG.getSpeciesSpeeds;
      KNG.getSpeciesSpeeds = function (spec) {
        if (spec && EXPANSION_SPEEDS[spec.id]) {
          return Object.assign({}, EXPANSION_SPEEDS[spec.id]);
        }
        return origSpeeds.call(this, spec);
      };
    }

    // 9.4 Bọc KNG.getTemperament
    if (typeof KNG.getTemperament === 'function') {
      const origTemp = KNG.getTemperament;
      KNG.getTemperament = function (spec) {
        if (spec && EXPANSION_TEMPERAMENT[spec.id]) return EXPANSION_TEMPERAMENT[spec.id];
        return origTemp.call(this, spec);
      };
    }

    // 9.5 Bọc KNG.getAttackStyle & KNG.getAttackProfile
    if (typeof KNG.getAttackStyle === 'function') {
      const origStyle = KNG.getAttackStyle;
      KNG.getAttackStyle = function (spec) {
        if (spec && EXPANSION_ATTACK_STYLE[spec.id]) return EXPANSION_ATTACK_STYLE[spec.id];
        return origStyle.call(this, spec);
      };
    }

    if (typeof KNG.getAttackProfile === 'function') {
      const origProf = KNG.getAttackProfile;
      KNG.getAttackProfile = function (spec) {
        if (spec && EXPANSION_ATTACK_PROFILE[spec.id]) {
          return Object.assign({}, EXPANSION_ATTACK_PROFILE[spec.id]);
        }
        return origProf.call(this, spec);
      };
    }

    // 9.6 Bọc KNG.getCreatureHarvestProfile (5★ cho Bronto, Brachio, Diplo, Therizino, Doedicurus)
    if (typeof KNG.getCreatureHarvestProfile === 'function') {
      const origHarvest = KNG.getCreatureHarvestProfile;
      KNG.getCreatureHarvestProfile = function (spec) {
        if (spec && EXPANSION_HARVEST_PROFILES[spec.id]) {
          const hp = EXPANSION_HARVEST_PROFILES[spec.id];
          return {
            role: hp.role,
            canHarvest: Object.assign({}, hp.canHarvest),
            weightReduction: Object.assign({}, hp.weightReduction)
          };
        }
        return origHarvest.call(this, spec);
      };
    }

    // 9.7 Bọc KNG.getCreatureSecondaryProfile
    if (typeof KNG.getCreatureSecondaryProfile === 'function') {
      const origSec = KNG.getCreatureSecondaryProfile;
      KNG.getCreatureSecondaryProfile = function (spec) {
        const custom = getExpansionSecondaryProfile(spec);
        if (custom) return custom;
        return origSec.call(this, spec);
      };
    }

    // 9.8 Bọc KNG.getCreatureBioSkill & KNG.getCreatureSpecial
    if (typeof KNG.getCreatureBioSkill === 'function') {
      const origBio = KNG.getCreatureBioSkill;
      KNG.getCreatureBioSkill = function (spec) {
        const custom = getExpansionBioSkill(spec);
        if (custom) return custom;
        return origBio.call(this, spec);
      };
    }

    if (typeof KNG.getCreatureSpecial === 'function') {
      const origSp = KNG.getCreatureSpecial;
      KNG.getCreatureSpecial = function (spec, element) {
        const custom = getExpansionSpecial(spec, element);
        if (custom) return custom;
        return origSp.call(this, spec, element);
      };
    }

    // 9.9 Bọc KNG.getMeleeComboMove
    if (typeof KNG.getMeleeComboMove === 'function') {
      const origCombo = KNG.getMeleeComboMove;
      KNG.getMeleeComboMove = function (spec, stepIndex, isRear) {
        const custom = getExpansionMeleeComboMove(spec, stepIndex, isRear);
        if (custom) return custom;
        return origCombo.call(this, spec, stepIndex, isRear);
      };
    }

    // 9.10 Bọc KNG.canSpeciesClimb & KNG.canSpeciesFly
    if (typeof KNG.canSpeciesClimb === 'function') {
      const origClimb = KNG.canSpeciesClimb;
      KNG.canSpeciesClimb = function (spec) {
        if (spec && (spec.id === 'rock_drake' || spec.id === 'crystal_drake')) return true;
        return origClimb.call(this, spec);
      };
    }

    if (typeof KNG.canSpeciesFly === 'function') {
      const origFly = KNG.canSpeciesFly;
      KNG.canSpeciesFly = function (spec) {
        if (spec && (spec.id === 'griffin' || spec.id === 'phoenix' || spec.id === 'roc' || spec.id === 'magma_wyvern' || spec.id === 'glacier_wyvern')) return true;
        return origFly.call(this, spec);
      };
    }

    _installedCore = true;
    patchZones();
  }

  // ============================================================================
  // 10. TỰ ĐỘNG KÍCH HOẠT AN TOÀN THEO MỌI THỨ TỰ NHÚNG SCRIPT
  // ============================================================================
  // Trường hợp A: Nhúng sau data/zones.js (có sẵn ZONES ngay lập tức)
  patchZones();

  // Trường hợp B: Nhúng sau data/creatures.js -> cài đặt lõi ngay lập tức
  if (Array.isArray(KNG.CREATURES) && KNG.CREATURE_MAP) {
    installCoreExpansion();
  } else {
    // Trường hợp C: Nhúng ngay sau data/zones.js và TRƯỚC data/creatures.js
    // Bắt tín hiệu ngay khi data/creatures.js khai báo hàm cuối cùng (isSpeciesAquaticOrSemi)
    let _aquaticFn = KNG.isSpeciesAquaticOrSemi;
    try {
      Object.defineProperty(KNG, 'isSpeciesAquaticOrSemi', {
        configurable: true,
        enumerable: true,
        get: function () { return _aquaticFn; },
        set: function (fn) {
          _aquaticFn = fn;
          Object.defineProperty(KNG, 'isSpeciesAquaticOrSemi', {
            configurable: true,
            enumerable: true,
            writable: true,
            value: fn
          });
          installCoreExpansion();
        }
      });
    } catch (e) {
      // Fallback nếu trình duyệt hạn chế defineProperty
    }
  }

  // Tự động đồng bộ với js/taming.js khi nạp sau
  if (KNG.Taming) {
    patchTaming(KNG.Taming);
  } else {
    let _tamingRef = KNG.Taming;
    try {
      Object.defineProperty(KNG, 'Taming', {
        configurable: true,
        enumerable: true,
        get: function () { return _tamingRef; },
        set: function (val) {
          _tamingRef = val;
          Object.defineProperty(KNG, 'Taming', {
            configurable: true,
            enumerable: true,
            writable: true,
            value: val
          });
          patchTaming(val);
        }
      });
    } catch (e) {
      // Fallback
    }
  }

  // Tự động đồng bộ với data/models/ark_balance_engine.js (ArkHarvestMatrix) khi nạp sau
  if (KNG.ArkHarvestMatrix) {
    patchArkHarvestMatrix(KNG.ArkHarvestMatrix);
  } else {
    let _matRef = KNG.ArkHarvestMatrix;
    try {
      Object.defineProperty(KNG, 'ArkHarvestMatrix', {
        configurable: true,
        enumerable: true,
        get: function () { return _matRef; },
        set: function (val) {
          _matRef = val;
          Object.defineProperty(KNG, 'ArkHarvestMatrix', {
            configurable: true,
            enumerable: true,
            writable: true,
            value: val
          });
          patchArkHarvestMatrix(val);
        }
      });
    } catch (e) {
      // Fallback
    }
  }

  // Bảo hiểm bổ sung khi DOM tải xong (đảm bảo không sót hook nào)
  if (global.addEventListener) {
    global.addEventListener('DOMContentLoaded', function () {
      patchZones();
      installCoreExpansion();
      if (KNG.Taming) patchTaming(KNG.Taming);
      if (KNG.ArkHarvestMatrix) patchArkHarvestMatrix(KNG.ArkHarvestMatrix);
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
