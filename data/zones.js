window.KNG = window.KNG || {};

window.KNG.ZONE_SIZE = 2600;
window.KNG.TILE_SIZE = 64;

// 6 Exact Ancient Seals
window.KNG.ANCIENT_SEALS = [
  { id: 'seal_moc', name: 'Ấn Mộc Linh', icon: '🌿', color: '#5be068' },
  { id: 'seal_doc', name: 'Ấn Độc Chướng', icon: '☣️', color: '#94ff42' },
  { id: 'seal_nham', name: 'Ấn Nham Thạch', icon: '🪨', color: '#d99a52' },
  { id: 'seal_hai', name: 'Ấn Hải Triều', icon: '🌊', color: '#3bc4ff' },
  { id: 'seal_bang', name: 'Ấn Băng Tâm', icon: '❄️', color: '#8ff0ff' },
  { id: 'seal_hoa', name: 'Ấn Hỏa Ngục', icon: '🔥', color: '#ff5e2b' }
];

// 3 Seal Gates summoning 4 Exact Special Super Bosses
window.KNG.SEAL_GATES = [
  {
    id: 'gate_swamp_forest',
    zoneId: 'swamp',
    x: 1300, y: 650,
    name: 'Cổng Phong Ấn Mộc Độc',
    seals: ['seal_moc', 'seal_doc'],
    requireTribute: true,
    bossId: 'boss_arachne',
    color: '#94ff42'
  },
  {
    id: 'gate_snow_coast',
    zoneId: 'snow_peaks',
    x: 1300, y: 620,
    name: 'Cổng Phong Ấn Băng Hải',
    seals: ['seal_hai', 'seal_bang'],
    requireTribute: true,
    bossId: 'boss_wendigo',
    color: '#4ee6ff'
  },
  {
    id: 'gate_volcano_steel',
    zoneId: 'steel_ruins',
    x: 1300, y: 640,
    name: 'Cổng Phong Ấn Hỏa Thép',
    seals: ['seal_nham', 'seal_hoa'],
    requireTribute: true,
    bossId: 'boss_ignis_rex',
    ultimateBossId: 'boss_chronos_prime',
    ultimateSeals: ['seal_moc', 'seal_doc', 'seal_nham', 'seal_hai', 'seal_bang', 'seal_hoa'],
    color: '#ff9a36'
  }
];

// Doanh Trại Thợ Săn + 8 Exact Independent 2600x2600 Zones + 4 Underground Caves
// Elevations array supports 4 tiers: -1 (Valley), 0 (Plains), +1 (Hills), +2 (High Peaks)
window.KNG.ZONES = {
  camp: {
    id: 'camp', code: 'CAMP', name: 'Doanh Trại Thợ Săn', isCave: false,
    width: 1400, height: 1100,
    bg: '#4e9144', bgAlt: '#42803a', ditherA: '#5ba14f', ditherB: '#3a7033',
    pathColor: '#c9a36f', waterColor: '#2596be',
    flora: ['pine', 'sakura', 'autumn', 'willow'],
    safeZone: true, recommendedLv: 1, spawnX: 700, spawnY: 640,
    elevations: [{ x: 220, y: 120, w: 960, h: 260, elev: 1 }],
    stairs: [{ x: 640, y: 360, w: 120, h: 70 }],
    structures: [
      { type: 'stone_gate', x: 700, y: 980, label: 'Cổng Ra Rừng Rậm' },
      { type: 'tent', x: 410, y: 490, label: 'Lều Thợ Săn' },
      { type: 'house_tile', x: 980, y: 470, label: 'Kho Vũ Khí' },
      { type: 'house_thatch', x: 420, y: 740, label: 'Nhà Thuốc' },
      { type: 'forge', x: 950, y: 700, label: 'Bàn Chế Tạo & Lò Rèn', interact: 'craft' },
      { type: 'campfire', x: 700, y: 540, label: 'Lửa Trại & Lồng Ấp', interact: 'campfire' },
      { type: 'hero_pedestal', x: 560, y: 520, label: 'Đài Đổi Tướng', interact: 'heroes' }
    ],
    rivers: [{ x: 80, y: 860, w: 360, h: 120 }, { x: 960, y: 860, w: 360, h: 120 }],
    bridges: [],
    waterfalls: [{ x: 300, y: 360, w: 56, h: 72 }],
    portals: [
      { x: 700, y: 1020, target: 'forest', tx: 1300, ty: 240, label: 'Rừng Rậm' },
      { x: 1260, y: 560, target: 'sky_islands', tx: 1300, ty: 2020, label: 'Cổng Mây — Quần Đảo Bay Thiên Không', sky: true }
    ],
    creatures: []
  },
  forest: {
    id: 'forest', code: 'Z1', name: 'Rừng Rậm', isCave: false,
    width: 2600, height: 2600,
    bg: '#4b9442', bgAlt: '#3f8237', ditherA: '#5ba851', ditherB: '#336b2c',
    pathColor: '#c9a36f', waterColor: '#24a5cc',
    flora: ['pine', 'sakura', 'autumn', 'bamboo'],
    elementBias: null, recommendedLv: 1,
    elevations: [
      { x: 240, y: 1620, w: 520, h: 420, elev: -1 },
      { x: 1660, y: 1560, w: 720, h: 580, elev: 1 },
      { x: 1840, y: 1680, w: 380, h: 280, elev: 2 }
    ],
    stairs: [{ x: 1960, y: 1520, w: 120, h: 75 }, { x: 1970, y: 1940, w: 110, h: 65 }],
    waterfalls: [{ x: 1820, y: 1550, w: 70, h: 90 }],
    rivers: [{ x: 0, y: 1180, w: 2600, h: 200 }],
    bridges: [{ x: 1180, y: 1160, w: 240, h: 240 }],
    portals: [
      { x: 1300, y: 140, target: 'camp', tx: 700, ty: 900, label: 'Doanh Trại Thợ Săn' },
      { x: 2460, y: 1020, target: 'swamp', tx: 200, ty: 1020, label: 'Đầm Lầy Độc' },
      { x: 140, y: 1550, target: 'redwood_steppe', tx: 2380, ty: 1550, label: 'Thảo Nguyên Đá Đỏ' },
      { x: 1300, y: 2460, target: 'deep_coast', tx: 1300, ty: 200, label: 'Bờ Biển Nước Sâu' },
      { x: 2040, y: 1800, target: 'cave_moss', tx: 600, ty: 900, label: 'Hang Rêu Cổ', cave: true }
    ],
    creatures: ['compy', 'pachy', 'triceratops', 'ancient_deer', 'pteranodon', 'giant_frog']
  },
  swamp: {
    id: 'swamp', code: 'Z2', name: 'Đầm Lầy Độc', isCave: false,
    width: 2600, height: 2600,
    bg: '#3f7d49', bgAlt: '#33693c', ditherA: '#4e9157', ditherB: '#285430',
    pathColor: '#8d8258', waterColor: '#1f8a8e',
    flora: ['willow', 'bamboo', 'pine'],
    elementBias: 'poison', recommendedLv: 12,
    elevations: [
      { x: 300, y: 1680, w: 480, h: 420, elev: 1 },
      { x: 1020, y: 1120, w: 560, h: 300, elev: -1 }
    ],
    stairs: [{ x: 480, y: 1640, w: 120, h: 70 }],
    rivers: [{ x: 380, y: 740, w: 1840, h: 280 }, { x: 760, y: 1520, w: 1120, h: 460 }],
    bridges: [{ x: 1180, y: 720, w: 240, h: 320 }, { x: 1200, y: 1500, w: 200, h: 500 }],
    portals: [
      { x: 140, y: 1020, target: 'forest', tx: 2360, ty: 1020, label: 'Rừng Rậm' },
      { x: 1300, y: 2460, target: 'steel_ruins', tx: 1300, ty: 200, label: 'Tàn Tích Kỷ Nguyên Thép' },
      { x: 1300, y: 140, target: 'snow_peaks', tx: 1300, ty: 2380, label: 'Đỉnh Tuyết' },
      { x: 520, y: 1880, target: 'cave_poison', tx: 600, ty: 900, label: 'Hang Độc Chướng', cave: true }
    ],
    creatures: ['giant_frog', 'swamp_spider', 'sarco', 'spinosaurus', 'emperor_scorp', 'terror_bird']
  },
  redwood_steppe: {
    id: 'redwood_steppe', code: 'Z3', name: 'Thảo Nguyên Đá Đỏ', isCave: false,
    width: 2600, height: 2600,
    bg: '#b86c39', bgAlt: '#9e592d', ditherA: '#cf7f46', ditherB: '#854923',
    pathColor: '#d9a870', waterColor: '#2596b8',
    flora: ['autumn', 'sakura', 'pine'],
    elementBias: 'fire', recommendedLv: 20,
    elevations: [
      { x: 200, y: 280, w: 580, h: 520, elev: 1 },
      { x: 320, y: 380, w: 340, h: 300, elev: 2 },
      { x: 1560, y: 980, w: 680, h: 580, elev: 1 }
    ],
    stairs: [{ x: 440, y: 780, w: 120, h: 75 }, { x: 1520, y: 1220, w: 80, h: 120 }],
    waterfalls: [{ x: 1030, y: 30, w: 120, h: 120 }],
    rivers: [{ x: 960, y: 0, w: 260, h: 2600 }],
    bridges: [{ x: 940, y: 860, w: 300, h: 200 }, { x: 940, y: 1680, w: 300, h: 200 }],
    portals: [
      { x: 2460, y: 1550, target: 'forest', tx: 220, ty: 1550, label: 'Rừng Rậm' },
      { x: 1300, y: 2460, target: 'volcano_ash', tx: 1300, ty: 200, label: 'Tro Tàn Núi Lửa' },
      { x: 1300, y: 140, target: 'snow_peaks', tx: 240, ty: 1300, label: 'Đỉnh Tuyết' }
    ],
    creatures: ['sabertooth', 'ankylosaurus', 'trex', 'triceratops', 'terror_bird', 'emperor_scorp']
  },
  deep_coast: {
    id: 'deep_coast', code: 'Z4', name: 'Bờ Biển Nước Sâu', isCave: false,
    width: 2600, height: 2600,
    bg: '#d9c28b', bgAlt: '#c9b179', ditherA: '#ebd8a4', ditherB: '#b59d67',
    pathColor: '#f0e2be', waterColor: '#166a8f',
    flora: ['willow', 'bamboo'],
    elementBias: 'ice', recommendedLv: 26,
    elevations: [{ x: 960, y: 160, w: 680, h: 320, elev: 1 }],
    stairs: [{ x: 1240, y: 450, w: 120, h: 70 }],
    rivers: [{ x: 180, y: 660, w: 860, h: 1740 }, { x: 1560, y: 660, w: 860, h: 1740 }],
    bridges: [{ x: 160, y: 1280, w: 2280, h: 180 }],
    portals: [
      { x: 1300, y: 140, target: 'forest', tx: 1300, ty: 2360, label: 'Rừng Rậm' },
      { x: 2460, y: 1360, target: 'steel_ruins', tx: 240, ty: 2200, label: 'Tàn Tích Kỷ Nguyên Thép' }
    ],
    creatures: ['giant_turtle', 'sarco', 'spinosaurus', 'giant_frog', 'pteranodon']
  },
  snow_peaks: {
    id: 'snow_peaks', code: 'Z5', name: 'Đỉnh Tuyết', isCave: false,
    width: 2600, height: 2600,
    bg: '#bdd9ed', bgAlt: '#a8cbe3', ditherA: '#d9ecf7', ditherB: '#90b6d1',
    pathColor: '#e8f4fc', waterColor: '#2f82b8',
    flora: ['pine', 'sakura'],
    elementBias: 'ice', recommendedLv: 34,
    elevations: [
      { x: 380, y: 300, w: 560, h: 440, elev: 1 },
      { x: 1680, y: 320, w: 540, h: 440, elev: 2 }
    ],
    stairs: [{ x: 610, y: 720, w: 120, h: 70 }, { x: 1880, y: 740, w: 120, h: 70 }],
    rivers: [{ x: 320, y: 1220, w: 1960, h: 280 }],
    bridges: [{ x: 1180, y: 1200, w: 240, h: 320 }],
    portals: [
      { x: 1300, y: 2460, target: 'swamp', tx: 1300, ty: 240, label: 'Đầm Lầy Độc' },
      { x: 140, y: 1300, target: 'redwood_steppe', tx: 1300, ty: 240, label: 'Thảo Nguyên Đá Đỏ' },
      { x: 1950, y: 520, target: 'cave_ice', tx: 600, ty: 900, label: 'Hang Băng Tâm', cave: true }
    ],
    creatures: ['mammoth', 'cave_bear', 'sabertooth', 'ancient_deer', 'fire_drake', 'terror_bird']
  },
  volcano_ash: {
    id: 'volcano_ash', code: 'Z6', name: 'Tro Tàn Núi Lửa', isCave: false,
    width: 2600, height: 2600,
    bg: '#4d3733', bgAlt: '#3e2b28', ditherA: '#634742', ditherB: '#2e1f1d',
    pathColor: '#73544b', waterColor: '#e04f16', isLava: true,
    flora: ['autumn'],
    elementBias: 'fire', recommendedLv: 44,
    elevations: [
      { x: 300, y: 1680, w: 580, h: 480, elev: 1 },
      { x: 1720, y: 1680, w: 580, h: 480, elev: 2 },
      { x: 1020, y: 160, w: 560, h: 280, elev: -1 }
    ],
    stairs: [{ x: 540, y: 1640, w: 120, h: 70 }, { x: 1960, y: 1640, w: 120, h: 70 }],
    rivers: [{ x: 260, y: 1160, w: 2080, h: 240 }],
    bridges: [{ x: 1160, y: 1140, w: 280, h: 280 }],
    portals: [
      { x: 1300, y: 140, target: 'redwood_steppe', tx: 1300, ty: 2360, label: 'Thảo Nguyên Đá Đỏ' },
      { x: 2460, y: 1300, target: 'steel_ruins', tx: 220, ty: 1300, label: 'Tàn Tích Kỷ Nguyên Thép' }
    ],
    creatures: ['lava_beetle', 'trex', 'ankylosaurus', 'fire_drake', 'cave_bear', 'spinosaurus']
  },
  steel_ruins: {
    id: 'steel_ruins', code: 'Z7', name: 'Tàn Tích Kỷ Nguyên Thép', isCave: false,
    width: 2600, height: 2600,
    bg: '#4b5769', bgAlt: '#3f4959', ditherA: '#5f6f85', ditherB: '#323a47',
    pathColor: '#7a8ba3', waterColor: '#1d6f8a',
    flora: ['autumn'],
    elementBias: 'lightning', recommendedLv: 55,
    elevations: [
      { x: 240, y: 360, w: 560, h: 500, elev: 1 },
      { x: 1800, y: 360, w: 560, h: 500, elev: 2 }
    ],
    stairs: [{ x: 460, y: 840, w: 120, h: 75 }, { x: 2020, y: 840, w: 120, h: 75 }],
    rivers: [{ x: 0, y: 1500, w: 2600, h: 180 }],
    bridges: [{ x: 1160, y: 1480, w: 280, h: 220 }],
    portals: [
      { x: 1300, y: 140, target: 'swamp', tx: 1300, ty: 2360, label: 'Đầm Lầy Độc' },
      { x: 140, y: 1300, target: 'volcano_ash', tx: 2360, ty: 1300, label: 'Tro Tàn Núi Lửa' },
      { x: 1300, y: 2440, target: 'sky_islands', tx: 1300, ty: 2140, label: 'Thang Máy Thiên Không', sky: true },
      { x: 2080, y: 600, target: 'cave_core', tx: 600, ty: 900, label: 'Hầm Lõi Thép', cave: true }
    ],
    creatures: ['chrono_raptor', 'aether_trike', 'aether_rex', 'recon_drone', 'trex']
  },
  sky_islands: {
    id: 'sky_islands', code: 'SKY', name: 'Quần Đảo Bay Thiên Không', isCave: false, isSky: true,
    width: 2600, height: 2600,
    bg: '#4b8fe2', bgAlt: '#3b7acc', ditherA: '#64a5f2', ditherB: '#2d68bd',
    pathColor: '#f2e4c4', waterColor: '#8ec8ff',
    flora: ['sakura', 'willow'],
    elementBias: 'lightning', recommendedLv: 48,
    islands: [
      { x: 960, y: 1700, w: 680, h: 580, elev: 1 },
      { x: 220, y: 920, w: 640, h: 580, elev: 2 },
      { x: 1720, y: 900, w: 640, h: 600, elev: 2 },
      { x: 900, y: 180, w: 800, h: 560, elev: 2 }
    ],
    rivers: [],
    bridges: [{ x: 1220, y: 720, w: 160, h: 1000 }],
    portals: [
      { x: 1300, y: 2140, target: 'camp', tx: 1180, ty: 560, label: 'Về Doanh Trại' },
      { x: 1300, y: 2260, target: 'steel_ruins', tx: 1300, ty: 2340, label: 'Xuống Tàn Tích Thép' }
    ],
    creatures: ['pteranodon', 'terror_bird', 'fire_drake', 'recon_drone', 'chrono_raptor']
  },
  // 4 Underground Caves
  cave_moss: {
    id: 'cave_moss', code: 'C1', name: 'Hang Rêu Cổ', isCave: true,
    width: 1200, height: 1000, bg: '#332e27', bgAlt: '#29251f', ditherA: '#423c32', ditherB: '#1f1c18',
    pathColor: '#6b5e4d', waterColor: '#246f80', flora: [], elementBias: 'poison', recommendedLv: 16,
    rivers: [{ x: 140, y: 420, w: 320, h: 200 }], bridges: [], elevations: [], stairs: [],
    portals: [{ x: 600, y: 930, target: 'forest', tx: 2040, ty: 1890, label: 'Rời Hang Rêu Cổ' }],
    creatures: ['swamp_spider', 'compy', 'emperor_scorp']
  },
  cave_poison: {
    id: 'cave_poison', code: 'C2', name: 'Hang Độc Chướng', isCave: true,
    width: 1200, height: 1000, bg: '#253328', bgAlt: '#1e2920', ditherA: '#314536', ditherB: '#161f18',
    pathColor: '#526b54', waterColor: '#3d8f4f', flora: [], elementBias: 'poison', recommendedLv: 28,
    rivers: [{ x: 640, y: 360, w: 360, h: 220 }], bridges: [], elevations: [], stairs: [],
    portals: [{ x: 600, y: 930, target: 'swamp', tx: 520, ty: 1960, label: 'Rời Hang Độc Chướng' }],
    creatures: ['swamp_spider', 'emperor_scorp', 'giant_frog']
  },
  cave_ice: {
    id: 'cave_ice', code: 'C3', name: 'Hang Băng Tâm', isCave: true,
    width: 1200, height: 1000, bg: '#233c52', bgAlt: '#1c3142', ditherA: '#2f4f6b', ditherB: '#152533',
    pathColor: '#6d9ab8', waterColor: '#1a6187', flora: [], elementBias: 'ice', recommendedLv: 38,
    rivers: [{ x: 680, y: 360, w: 360, h: 260 }], bridges: [], elevations: [], stairs: [],
    portals: [{ x: 600, y: 930, target: 'snow_peaks', tx: 1950, ty: 610, label: 'Rời Hang Băng Tâm' }],
    creatures: ['cave_bear', 'mammoth', 'sabertooth']
  },
  cave_core: {
    id: 'cave_core', code: 'C4', name: 'Hầm Lõi Thép', isCave: true,
    width: 1200, height: 1000, bg: '#1b2838', bgAlt: '#141e2b', ditherA: '#273a52', ditherB: '#0f1721',
    pathColor: '#3c536e', waterColor: '#115d78', flora: [], elementBias: 'lightning', recommendedLv: 60,
    rivers: [], bridges: [], elevations: [], stairs: [],
    portals: [{ x: 600, y: 930, target: 'steel_ruins', tx: 2060, ty: 690, label: 'Rời Hầm Lõi Thép' }],
    creatures: ['chrono_raptor', 'aether_trike', 'aether_rex', 'recon_drone']
  }
};

// 3-Tier Treasure Chests dropping 6 Exact Ancient Seals & Boss Tribute
window.KNG.CHEST_SPAWNS = [
  { zoneId: 'forest', x: 520, y: 740, tier: 'bronze', seal: null, tribute: 1 },
  { zoneId: 'forest', x: 2040, y: 1750, tier: 'silver', seal: 'seal_moc', tribute: 1 },
  { zoneId: 'cave_moss', x: 600, y: 210, tier: 'gold', seal: 'seal_moc', tribute: 1 },
  { zoneId: 'swamp', x: 1860, y: 1980, tier: 'silver', seal: 'seal_doc', tribute: 1 },
  { zoneId: 'cave_poison', x: 600, y: 210, tier: 'gold', seal: 'seal_doc', tribute: 1 },
  { zoneId: 'redwood_steppe', x: 460, y: 500, tier: 'silver', seal: 'seal_nham', tribute: 1 },
  { zoneId: 'redwood_steppe', x: 1960, y: 1220, tier: 'gold', seal: 'seal_nham', tribute: 1 },
  { zoneId: 'deep_coast', x: 1300, y: 1880, tier: 'gold', seal: 'seal_hai', tribute: 1 },
  { zoneId: 'snow_peaks', x: 640, y: 520, tier: 'silver', seal: 'seal_bang', tribute: 1 },
  { zoneId: 'cave_ice', x: 600, y: 210, tier: 'gold', seal: 'seal_bang', tribute: 1 },
  { zoneId: 'volcano_ash', x: 540, y: 1900, tier: 'gold', seal: 'seal_hoa', tribute: 1 },
  { zoneId: 'steel_ruins', x: 480, y: 560, tier: 'gold', seal: 'seal_hoa', tribute: 2 },
  { zoneId: 'cave_core', x: 600, y: 210, tier: 'gold', seal: 'seal_nham', tribute: 2 },
  { zoneId: 'sky_islands', x: 1300, y: 360, tier: 'gold', seal: 'seal_hai', tribute: 2 },
  { zoneId: 'sky_islands', x: 520, y: 1180, tier: 'silver', seal: 'seal_bang', tribute: 1 }
];

// 12 Exact Giftcodes
window.KNG.GIFTCODES = {
  TANTHU2026: { label: 'Gói Tân Thủ 2026', items: { capsule: 6, cooked_meat: 10, berry: 12, wood: 25, stone: 25 }, gold: 300 },
  XAYNHA999: { label: 'Gói Xây Nhà', items: { wood: 50, stone: 50, alloy: 10 }, gold: 350 },
  THOSANPRO: { label: 'Gói Thợ Săn Pro', items: { ammo: 50, narcotic: 10, prime_meat: 8, spyglass: 1 }, gold: 400 },
  KYNGUYENTHEP: { label: 'Gói Kỷ Nguyên Thép', items: { alloy: 16, tech_scrap: 20, energy_core: 4, hacker_tool: 2 }, gold: 600 },
  SIEUQUANGTU: { label: 'Gói Siêu Quang Tử', items: { plasma_cell: 30, element_crystal: 12, energy_core: 3 }, gold: 700 },
  THUANTHU88: { label: 'Gói Thuần Thú', items: { capsule: 10, kibble: 8, tranq_dart: 25, narcotic: 12 }, gold: 400 },
  ANKYMOC: { label: 'Ấn Ký Mộc Linh', items: { seal_moc: 1, seal_doc: 1 }, gold: 250 },
  ANKYNHAM: { label: 'Ấn Ký Nham Hải', items: { seal_nham: 1, seal_hai: 1 }, gold: 250 },
  ANKYHOA: { label: 'Ấn Ký Băng Hỏa', items: { seal_bang: 1, seal_hoa: 1 }, gold: 250 },
  TRIEUHOIBOSS: { label: 'Cổ Vật Triệu Hồi', items: { boss_tribute: 4, smoke_bomb: 5, kibble: 5 }, gold: 500 },
  VIPGITHUB: { label: 'Quà VIP GitHub Pages', items: { capsule: 8, element_crystal: 10, grappling_hook: 2, alloy: 12 }, exp: 1800, gold: 800 },
  DEVMASTER: { label: 'Quà Nhà Phát Triển', items: { energy_core: 6, alloy: 20, tech_scrap: 25, kibble: 10, boss_tribute: 3 }, exp: 3000, gold: 1200 }
};

// Streamlined ARK Buildables (Floor, Wall, Auto-Door, Bed, Chest, Campfire, Workbench, Bear Trap, Dino Gate)
window.KNG.BUILDABLES = [
  { id: 'floor_wood', name: 'Sàn Gỗ', icon: '🟫', cost: { wood: 2 }, walkable: true },
  { id: 'wood_wall', name: 'Tường Gỗ', icon: '🪵', cost: { wood: 3 }, hp: 200 },
  { id: 'stone_wall', name: 'Tường Đá', icon: '🧱', cost: { stone: 4 }, hp: 450 },
  { id: 'auto_door', name: 'Cửa Tự Động', icon: '🚪', cost: { wood: 4, alloy: 1 }, autoDoor: true },
  { id: 'bed', name: 'Giường Ngủ', icon: '🛏', cost: { wood: 5, hide: 4 }, spawnBed: true },
  { id: 'chest_box', name: 'Rương Đồ', icon: '🧰', cost: { wood: 5, stone: 2 }, storage: true },
  { id: 'campfire', name: 'Lửa Trại', icon: '🔥', cost: { wood: 3, stone: 2 }, interact: 'campfire', heals: true },
  { id: 'workbench', name: 'Bàn Chế Tạo', icon: '⚒', cost: { wood: 6, stone: 4, alloy: 2 }, interact: 'craft' },
  { id: 'bear_trap', name: 'Bẫy Kẹp', icon: '🪤', cost: { stone: 3, tech_scrap: 2 }, trap: true },
  { id: 'dino_gate', name: 'Cổng Bẫy', icon: '⛩', cost: { wood: 8, stone: 6 }, dinoGate: true }
];
