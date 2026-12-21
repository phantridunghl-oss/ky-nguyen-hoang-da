window.KNG = window.KNG || {};

window.KNG.ZONE_SIZE = 2600;
window.KNG.TILE_SIZE = 64;

window.KNG.ANCIENT_SEALS = [
  { id: 'seal_fire', name: 'Ấn Hỏa Long', icon: '🔥', color: '#ff6b2b' },
  { id: 'seal_ice', name: 'Ấn Băng Hoàng', icon: '❄️', color: '#4ee6ff' },
  { id: 'seal_storm', name: 'Ấn Lôi Ưng', icon: '⚡', color: '#ffe44a' },
  { id: 'seal_earth', name: 'Ấn Địa Mẫu', icon: '🌿', color: '#5be068' },
  { id: 'seal_void', name: 'Ấn Hư Không', icon: '🔮', color: '#c46bff' },
  { id: 'seal_steel', name: 'Ấn Ký Ức Thép', icon: '⚙️', color: '#78e6ff' }
];

// 3 Seal Gates summoning 4 Special Super Bosses (Gate 3 also allows Final Omega convergence with all 6 seals)
window.KNG.SEAL_GATES = [
  {
    id: 'gate_magma',
    zoneId: 'volcano_crater',
    x: 1300, y: 680,
    name: 'Cổng Phong Ấn Dung Nham',
    seals: ['seal_fire', 'seal_earth'],
    bossId: 'boss_magma_rex',
    color: '#ff6b2b'
  },
  {
    id: 'gate_frost',
    zoneId: 'frost_peaks',
    x: 1300, y: 640,
    name: 'Cổng Phong Ấn Băng Hải',
    seals: ['seal_ice', 'seal_void'],
    bossId: 'boss_frost_leviathan',
    color: '#4ee6ff'
  },
  {
    id: 'gate_sky_steel',
    zoneId: 'mecha_scrapyard',
    x: 1300, y: 660,
    name: 'Cổng Phong Ấn Lôi Thép',
    seals: ['seal_storm', 'seal_steel'],
    bossId: 'boss_storm_quetzal',
    ultimateBossId: 'boss_omega_titan',
    ultimateSeals: ['seal_fire', 'seal_ice', 'seal_storm', 'seal_earth', 'seal_void', 'seal_steel'],
    color: '#78e6ff'
  }
];

window.KNG.ZONES = {
  camp: {
    id: 'camp', code: 'CAMP', name: 'Doanh Trại Thợ Săn', isCave: false,
    width: 1400, height: 1100,
    bg: '#4d8c46', bgAlt: '#437c3d', pathColor: '#c49d6e', waterColor: '#2596be',
    flora: ['pine', 'sakura', 'autumn', 'willow', 'flower'],
    elementBias: null, safeZone: true, recommendedLv: 1,
    spawnX: 700, spawnY: 640,
    structures: [
      { type: 'stone_gate', x: 700, y: 980, label: 'Ra Thung Lũng Nguyên Thủy' },
      { type: 'tent', x: 420, y: 460, label: 'Lều Thợ Săn' },
      { type: 'house_tile', x: 960, y: 440, label: 'Kho Vũ Khí' },
      { type: 'house_thatch', x: 430, y: 740, label: 'Nhà Dược Thảo' },
      { type: 'forge', x: 940, y: 700, label: 'Bàn Chế Tạo & Lò Rèn Cổ', interact: 'craft' },
      { type: 'incubator', x: 700, y: 340, label: 'Lò Ấp Trứng Cổ Đại', interact: 'incubator' },
      { type: 'hero_pedestal', x: 580, y: 520, label: 'Đài Đổi Tướng', interact: 'heroes' }
    ],
    rivers: [{ x: 100, y: 860, w: 380, h: 120 }, { x: 920, y: 860, w: 380, h: 120 }],
    bridges: [],
    cliffs: [],
    stairs: [],
    portals: [
      { x: 700, y: 1020, target: 'green_valley', tx: 1300, ty: 240, label: 'Thung Lũng Nguyên Thủy' },
      { x: 1250, y: 560, target: 'sky_islands', tx: 1300, ty: 1960, label: 'Cổng Mây — Quần Đảo Bay', sky: true }
    ],
    creatures: []
  },
  green_valley: {
    id: 'green_valley', code: 'Z1', name: 'Thung Lũng Nguyên Thủy', isCave: false,
    width: 2600, height: 2600,
    bg: '#4d9444', bgAlt: '#3f8037', pathColor: '#c9a36f', waterColor: '#26a5cc',
    flora: ['pine', 'autumn', 'sakura', 'flower', 'bamboo'],
    elementBias: null, recommendedLv: 1,
    rivers: [{ x: 0, y: 1180, w: 2600, h: 210 }],
    bridges: [{ x: 1180, y: 1160, w: 240, h: 250 }],
    cliffs: [{ x: 1700, y: 1580, w: 680, h: 520, elev: 1 }],
    stairs: [{ x: 1960, y: 1540, w: 120, h: 80 }],
    waterfalls: [{ x: 1980, y: 1570, w: 70, h: 90 }],
    portals: [
      { x: 1300, y: 140, target: 'camp', tx: 700, ty: 900, label: 'Doanh Trại Thợ Săn' },
      { x: 2460, y: 1040, target: 'bamboo_marsh', tx: 190, ty: 1040, label: 'Đầm Lầy Trúc Thủy' },
      { x: 140, y: 1550, target: 'autumn_canyon', tx: 2400, ty: 1550, label: 'Hẻm Núi Lá Đỏ' },
      { x: 1300, y: 2460, target: 'sunken_ruins', tx: 1300, ty: 190, label: 'Di Tích Đáy Biển' },
      { x: 2120, y: 1840, target: 'cave_amber', tx: 600, ty: 920, label: 'Hang Hổ Phách', cave: true }
    ],
    creatures: ['raptor', 'triceratops', 'stegosaurus', 'dire_wolf', 'pteranodon', 'megalodon']
  },
  bamboo_marsh: {
    id: 'bamboo_marsh', code: 'Z2', name: 'Đầm Lầy Trúc Thủy', isCave: false,
    width: 2600, height: 2600,
    bg: '#3f8652', bgAlt: '#337043', pathColor: '#9c8c5e', waterColor: '#1f8f9e',
    flora: ['bamboo', 'willow', 'flower', 'pine'],
    elementBias: 'poison', recommendedLv: 10,
    rivers: [
      { x: 420, y: 600, w: 1760, h: 320 },
      { x: 800, y: 1450, w: 1000, h: 520 }
    ],
    bridges: [{ x: 1180, y: 580, w: 240, h: 360 }, { x: 1200, y: 1420, w: 200, h: 580 }],
    cliffs: [{ x: 220, y: 1700, w: 480, h: 460, elev: 1 }],
    stairs: [{ x: 400, y: 1660, w: 110, h: 70 }],
    portals: [
      { x: 140, y: 1040, target: 'green_valley', tx: 2380, ty: 1040, label: 'Thung Lũng Nguyên Thủy' },
      { x: 1300, y: 2460, target: 'mecha_scrapyard', tx: 1300, ty: 190, label: 'Bãi Phế Liệu Thép' },
      { x: 1300, y: 140, target: 'frost_peaks', tx: 1300, ty: 2400, label: 'Đỉnh Băng Cổ Đại' }
    ],
    creatures: ['spinosaurus', 'plesiosaurus', 'coral_crab', 'raptor', 'argentavis', 'scorpion']
  },
  autumn_canyon: {
    id: 'autumn_canyon', code: 'Z3', name: 'Hẻm Núi Lá Đỏ', isCave: false,
    width: 2600, height: 2600,
    bg: '#b56e35', bgAlt: '#9e5d2c', pathColor: '#d4a36e', waterColor: '#2596b8',
    flora: ['autumn', 'sakura', 'pine', 'flower'],
    elementBias: 'fire', recommendedLv: 18,
    rivers: [{ x: 960, y: 0, w: 260, h: 2600 }],
    bridges: [{ x: 940, y: 860, w: 300, h: 200 }, { x: 940, y: 1660, w: 300, h: 200 }],
    cliffs: [
      { x: 220, y: 320, w: 580, h: 520, elev: 1 },
      { x: 1580, y: 980, w: 680, h: 620, elev: 1 }
    ],
    stairs: [{ x: 450, y: 800, w: 120, h: 80 }, { x: 1540, y: 1240, w: 80, h: 120 }],
    waterfalls: [{ x: 1020, y: 40, w: 140, h: 120 }],
    portals: [
      { x: 2460, y: 1550, target: 'green_valley', tx: 220, ty: 1550, label: 'Thung Lũng Nguyên Thủy' },
      { x: 1300, y: 2460, target: 'volcano_crater', tx: 1300, ty: 190, label: 'Lòng Chảo Dung Nham' },
      { x: 1300, y: 140, target: 'frost_peaks', tx: 240, ty: 1300, label: 'Đỉnh Băng Cổ Đại' }
    ],
    creatures: ['smilodon', 'ankylosaurus', 'trex', 'argentavis', 'scorpion', 'pteranodon']
  },
  frost_peaks: {
    id: 'frost_peaks', code: 'Z4', name: 'Đỉnh Băng Cổ Đại', isCave: false,
    width: 2600, height: 2600,
    bg: '#b7d6ea', bgAlt: '#9fc5de', pathColor: '#e2eff7', waterColor: '#2f82b8',
    flora: ['pine', 'sakura'],
    elementBias: 'ice', recommendedLv: 30,
    rivers: [{ x: 350, y: 1220, w: 1900, h: 280 }],
    bridges: [{ x: 1180, y: 1200, w: 240, h: 320 }],
    cliffs: [{ x: 420, y: 340, w: 520, h: 420, elev: 1 }, { x: 1680, y: 360, w: 520, h: 420, elev: 1 }],
    stairs: [{ x: 640, y: 720, w: 110, h: 70 }, { x: 1880, y: 740, w: 110, h: 70 }],
    portals: [
      { x: 1300, y: 2460, target: 'bamboo_marsh', tx: 1300, ty: 220, label: 'Đầm Lầy Trúc Thủy' },
      { x: 140, y: 1300, target: 'autumn_canyon', tx: 1300, ty: 240, label: 'Hẻm Núi Lá Đỏ' },
      { x: 1960, y: 520, target: 'cave_frost', tx: 600, ty: 920, label: 'Hang Băng Cổ', cave: true }
    ],
    creatures: ['mammoth', 'dire_wolf', 'smilodon', 'plesiosaurus', 'griffin', 'quetzal']
  },
  volcano_crater: {
    id: 'volcano_crater', code: 'Z5', name: 'Lòng Chảo Dung Nham', isCave: false,
    width: 2600, height: 2600,
    bg: '#4d3632', bgAlt: '#3b2926', pathColor: '#6e5249', waterColor: '#d94814', isLava: true,
    flora: ['autumn'],
    elementBias: 'fire', recommendedLv: 42,
    rivers: [{ x: 260, y: 1160, w: 2080, h: 240 }],
    bridges: [{ x: 1160, y: 1140, w: 280, h: 280 }],
    cliffs: [{ x: 320, y: 1680, w: 560, h: 460, elev: 1 }, { x: 1740, y: 1680, w: 560, h: 460, elev: 1 }],
    stairs: [{ x: 540, y: 1640, w: 110, h: 70 }, { x: 1960, y: 1640, w: 110, h: 70 }],
    portals: [
      { x: 1300, y: 140, target: 'autumn_canyon', tx: 1300, ty: 2380, label: 'Hẻm Núi Lá Đỏ' },
      { x: 2460, y: 1300, target: 'mecha_scrapyard', tx: 220, ty: 1300, label: 'Bãi Phế Liệu Thép' },
      { x: 2040, y: 1900, target: 'cave_magma', tx: 600, ty: 920, label: 'Hang Dung Nham', cave: true }
    ],
    creatures: ['trex', 'spinosaurus', 'ankylosaurus', 'scorpion', 'mecha_rex', 'griffin']
  },
  sunken_ruins: {
    id: 'sunken_ruins', code: 'Z6', name: 'Di Tích Đáy Biển', isCave: false,
    width: 2600, height: 2600,
    bg: '#2c7d82', bgAlt: '#24686d', pathColor: '#8ba8a3', waterColor: '#166080',
    flora: ['willow', 'bamboo', 'flower'],
    elementBias: 'ice', recommendedLv: 26,
    rivers: [
      { x: 240, y: 420, w: 820, h: 1720 },
      { x: 1540, y: 420, w: 820, h: 1720 }
    ],
    bridges: [{ x: 200, y: 1200, w: 2200, h: 180 }],
    cliffs: [],
    stairs: [],
    portals: [
      { x: 1300, y: 140, target: 'green_valley', tx: 1300, ty: 2380, label: 'Thung Lũng Nguyên Thủy' },
      { x: 2460, y: 1300, target: 'mecha_scrapyard', tx: 240, ty: 2200, label: 'Bãi Phế Liệu Thép' }
    ],
    creatures: ['megalodon', 'mosasaurus', 'plesiosaurus', 'coral_crab', 'mecha_shark', 'pteranodon']
  },
  mecha_scrapyard: {
    id: 'mecha_scrapyard', code: 'Z7', name: 'Bãi Phế Liệu Thép', isCave: false,
    width: 2600, height: 2600,
    bg: '#4b5563', bgAlt: '#3e4754', pathColor: '#768291', waterColor: '#1e6e85',
    flora: ['autumn'],
    elementBias: 'lightning', recommendedLv: 55,
    rivers: [{ x: 0, y: 1500, w: 2600, h: 180 }],
    bridges: [{ x: 1160, y: 1480, w: 280, h: 220 }],
    cliffs: [{ x: 260, y: 380, w: 540, h: 480, elev: 1 }, { x: 1800, y: 380, w: 540, h: 480, elev: 1 }],
    stairs: [{ x: 480, y: 820, w: 120, h: 80 }, { x: 2000, y: 820, w: 120, h: 80 }],
    portals: [
      { x: 1300, y: 140, target: 'bamboo_marsh', tx: 1300, ty: 2380, label: 'Đầm Lầy Trúc Thủy' },
      { x: 140, y: 1300, target: 'volcano_crater', tx: 2380, ty: 1300, label: 'Lòng Chảo Dung Nham' },
      { x: 1300, y: 2440, target: 'sky_islands', tx: 1300, ty: 2200, label: 'Thang Máy Thiên Không', sky: true },
      { x: 2080, y: 600, target: 'cave_cyber', tx: 600, ty: 920, label: 'Hầm Ngầm Cơ Khí', cave: true }
    ],
    creatures: ['mecha_wolf', 'mecha_rex', 'mecha_shark', 'mecha_wyvern', 'trex', 'quetzal']
  },
  sky_islands: {
    id: 'sky_islands', code: 'SKY', name: 'Quần Đảo Bay', isCave: false, isSky: true,
    width: 2600, height: 2600,
    bg: '#4b8fe2', bgAlt: '#3b7acc', pathColor: '#f0e2c2', waterColor: '#8ec8ff',
    flora: ['sakura', 'flower', 'willow'],
    elementBias: 'lightning', recommendedLv: 48,
    // Islands array — non-island space is sky abyss (flying mounts can cross freely!)
    islands: [
      { x: 960, y: 1700, w: 680, h: 580 },
      { x: 220, y: 920, w: 640, h: 580 },
      { x: 1720, y: 900, w: 640, h: 600 },
      { x: 900, y: 180, w: 800, h: 560 }
    ],
    rivers: [],
    bridges: [{ x: 1220, y: 720, w: 160, h: 1000 }],
    cliffs: [],
    stairs: [],
    portals: [
      { x: 1300, y: 2140, target: 'camp', tx: 1180, ty: 560, label: 'Về Doanh Trại' },
      { x: 1300, y: 2260, target: 'mecha_scrapyard', tx: 1300, ty: 2340, label: 'Xuống Bãi Phế Liệu Thép' }
    ],
    creatures: ['pteranodon', 'argentavis', 'quetzal', 'griffin', 'mecha_wyvern']
  },
  // 4 UNDERGROUND CAVES
  cave_amber: {
    id: 'cave_amber', code: 'C1', name: 'Hang Hổ Phách', isCave: true,
    width: 1200, height: 1000,
    bg: '#382a24', bgAlt: '#2e221d', pathColor: '#6b4f3d', waterColor: '#296c80',
    flora: [], elementBias: 'poison', recommendedLv: 15,
    rivers: [{ x: 140, y: 420, w: 320, h: 200 }], bridges: [], cliffs: [], stairs: [],
    portals: [{ x: 600, y: 940, target: 'green_valley', tx: 2080, ty: 1920, label: 'Rời Hang Hổ Phách' }],
    creatures: ['scorpion', 'raptor', 'dire_wolf']
  },
  cave_frost: {
    id: 'cave_frost', code: 'C2', name: 'Hang Băng Cổ', isCave: true,
    width: 1200, height: 1000,
    bg: '#233b4f', bgAlt: '#1c3040', pathColor: '#6d9ab8', waterColor: '#1a5f82',
    flora: [], elementBias: 'ice', recommendedLv: 34,
    rivers: [{ x: 680, y: 360, w: 360, h: 260 }], bridges: [], cliffs: [], stairs: [],
    portals: [{ x: 600, y: 940, target: 'frost_peaks', tx: 1940, ty: 610, label: 'Rời Hang Băng Cổ' }],
    creatures: ['mammoth', 'smilodon', 'dire_wolf']
  },
  cave_magma: {
    id: 'cave_magma', code: 'C3', name: 'Hang Dung Nham', isCave: true,
    width: 1200, height: 1000,
    bg: '#361a18', bgAlt: '#291311', pathColor: '#69322b', waterColor: '#e04f16', isLava: true,
    flora: [], elementBias: 'fire', recommendedLv: 48,
    rivers: [{ x: 200, y: 260, w: 800, h: 120 }], bridges: [], cliffs: [], stairs: [],
    portals: [{ x: 600, y: 940, target: 'volcano_crater', tx: 2020, ty: 1980, label: 'Rời Hang Dung Nham' }],
    creatures: ['trex', 'spinosaurus', 'ankylosaurus']
  },
  cave_cyber: {
    id: 'cave_cyber', code: 'C4', name: 'Hầm Ngầm Cơ Khí', isCave: true,
    width: 1200, height: 1000,
    bg: '#1c2836', bgAlt: '#151f2b', pathColor: '#3c536e', waterColor: '#115d78',
    flora: [], elementBias: 'lightning', recommendedLv: 60,
    rivers: [], bridges: [], cliffs: [], stairs: [],
    portals: [{ x: 600, y: 940, target: 'mecha_scrapyard', tx: 2060, ty: 690, label: 'Rời Hầm Ngầm Cơ Khí' }],
    creatures: ['mecha_wolf', 'mecha_rex', 'mecha_wyvern']
  }
};

// Fixed treasure chest tiers & Ancient Seal drops
window.KNG.CHEST_SPAWNS = [
  { zoneId: 'green_valley', x: 520, y: 740, tier: 'bronze', seal: null },
  { zoneId: 'green_valley', x: 2060, y: 1760, tier: 'silver', seal: 'seal_earth' },
  { zoneId: 'bamboo_marsh', x: 1860, y: 1980, tier: 'silver', seal: null },
  { zoneId: 'cave_amber', x: 600, y: 220, tier: 'gold', seal: 'seal_earth' },
  { zoneId: 'autumn_canyon', x: 460, y: 500, tier: 'silver', seal: null },
  { zoneId: 'autumn_canyon', x: 1960, y: 1220, tier: 'gold', seal: 'seal_fire' },
  { zoneId: 'frost_peaks', x: 640, y: 520, tier: 'silver', seal: null },
  { zoneId: 'cave_frost', x: 600, y: 220, tier: 'gold', seal: 'seal_ice' },
  { zoneId: 'volcano_crater', x: 540, y: 1900, tier: 'gold', seal: 'seal_fire' },
  { zoneId: 'cave_magma', x: 600, y: 180, tier: 'gold', seal: 'seal_void' },
  { zoneId: 'sunken_ruins', x: 1300, y: 1880, tier: 'gold', seal: 'seal_ice' },
  { zoneId: 'mecha_scrapyard', x: 480, y: 560, tier: 'gold', seal: 'seal_steel' },
  { zoneId: 'cave_cyber', x: 600, y: 220, tier: 'gold', seal: 'seal_steel' },
  { zoneId: 'sky_islands', x: 1300, y: 360, tier: 'gold', seal: 'seal_storm' },
  { zoneId: 'sky_islands', x: 520, y: 1180, tier: 'silver', seal: 'seal_void' }
];

// 12 Giftcodes
window.KNG.GIFTCODES = {
  HOANGDA2026: { label: 'Gói Tân Thủ', items: { capsule: 5, meat: 10, berry: 10, wood: 20, stone: 20 }, gold: 300 },
  KYUCTHEP: { label: 'Gói Ký Ức Thép', items: { alloy: 12, tech_scrap: 15, energy_core: 3 }, gold: 500 },
  PIXELHD: { label: 'Quà Đồ Họa HD', items: { crystal: 8, ammo: 40, tranq_dart: 20 }, gold: 250 },
  THOSUONG: { label: 'Gói Thuần Hóa', items: { capsule: 8, tranq_dart: 25, meat: 15 }, gold: 200 },
  MECHAHERO: { label: 'Gói Cơ Giới', items: { tech_scrap: 20, energy_core: 4, emp_cell: 20 }, gold: 450 },
  DUNGSI100: { label: 'Quà EXP Lv.100', exp: 1200, gold: 400 },
  VIPTHOSAN: { label: 'Quà VIP Thợ Săn', items: { plasma_cell: 20, crystal: 12, alloy: 10 }, gold: 800 },
  DAOBAY: { label: 'Quà Đảo Bay', items: { feather: 12, hide: 15, berry: 15 }, gold: 300 },
  ANHKYCO: { label: 'Quà Ấn Ký', items: { seal_earth: 1, capsule: 4 }, gold: 350 },
  SIEUBOSS: { label: 'Quà Săn Siêu Boss', items: { plasma_cell: 30, ammo: 60, meat: 20 }, gold: 600 },
  PHANTRIDUNG: { label: 'Quà Tác Giả', items: { capsule: 10, energy_core: 5, alloy: 15, crystal: 15 }, exp: 2000, gold: 1000 },
  FREEPVP: { label: 'Quà Chiến Hữu', items: { acid_flask: 15, ammo: 50, wood: 30 }, gold: 350 }
};

window.KNG.BUILDABLES = [
  { id: 'wood_wall', name: 'Tường Gỗ', icon: '🪵', cost: { wood: 3 }, hp: 180 },
  { id: 'stone_wall', name: 'Tường Đá', icon: '🧱', cost: { stone: 4 }, hp: 420 },
  { id: 'floor_wood', name: 'Sàn Gỗ', icon: '🟫', cost: { wood: 2 }, walkable: true },
  { id: 'campfire', name: 'Lửa Trại', icon: '🔥', cost: { wood: 3, stone: 2 }, heals: true },
  { id: 'torch', name: 'Đuốc Sáng', icon: '🕯', cost: { wood: 2 }, light: true },
  { id: 'fence', name: 'Hàng Rào', icon: '🚧', cost: { wood: 2 }, hp: 120 },
  { id: 'turret', name: 'Tháp Bắn', icon: '🗼', cost: { alloy: 3, tech_scrap: 3 }, turret: true },
  { id: 'chest_box', name: 'Rương Nhà', icon: '🧰', cost: { wood: 5, stone: 2 }, hp: 200 }
];
