window.KNG = window.KNG || {};

window.KNG.ZONE_SIZE = 3600;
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

// 3 Seal Gates summoning 4 Exact Super Bosses
window.KNG.SEAL_GATES = [
  { id: 'gate_swamp_forest', zoneId: 'swamp', x: 1800, y: 820, name: 'Cổng Phong Ấn Mộc Độc', seals: ['seal_moc', 'seal_doc'], requireTribute: true, bossId: 'boss_arachne', color: '#94ff42' },
  { id: 'gate_snow_coast', zoneId: 'snow_peaks', x: 1800, y: 780, name: 'Cổng Phong Ấn Băng Hải', seals: ['seal_hai', 'seal_bang'], requireTribute: true, bossId: 'boss_wendigo', color: '#4ee6ff' },
  { id: 'gate_volcano_steel', zoneId: 'steel_ruins', x: 1800, y: 800, name: 'Cổng Phong Ấn Hỏa Thép', seals: ['seal_nham', 'seal_hoa'], requireTribute: true, bossId: 'boss_ignis_rex', ultimateBossId: 'boss_chronos_prime', ultimateSeals: ['seal_moc', 'seal_doc', 'seal_nham', 'seal_hai', 'seal_bang', 'seal_hoa'], color: '#ff9a36' }
];

// Doanh Trại Thợ Săn + 12 Independent 3600x3600 Zones + 6 Underground Caves
window.KNG.ZONES = {
  camp: {
    id: 'camp', code: 'CAMP', name: 'Doanh Trại Thợ Săn', isCave: false,
    width: 1500, height: 1200,
    bg: '#4e9144', bgAlt: '#42803a', ditherA: '#5ba14f', ditherB: '#3a7033',
    pathColor: '#c9a36f', waterColor: '#2596be', flora: ['pine', 'sakura', 'autumn', 'willow'],
    safeZone: true, recommendedLv: 1, spawnX: 750, spawnY: 660,
    elevations: [{ x: 240, y: 120, w: 1020, h: 250, elev: 1 }],
    stairs: [{ x: 690, y: 350, w: 120, h: 70 }],
    structures: [
      { type: 'stone_gate', x: 750, y: 1060, label: 'Cổng Ra Rừng Rậm' },
      { type: 'tent', x: 430, y: 500, label: 'Lều Chỉ Huy', interact: 'camp', campId: 'tent' },
      { type: 'vault', x: 1050, y: 480, label: 'Rương Tổng', interact: 'vault', campId: 'vault' },
      { type: 'workbench', x: 440, y: 780, label: 'Bàn Chế Tạo', interact: 'craft', campId: 'workbench' },
      { type: 'forge', x: 1020, y: 730, label: 'Lò Rèn Cổ', interact: 'craft', campId: 'forge' },
      { type: 'incubator', x: 750, y: 440, label: 'Lồng Ấp Trứng', interact: 'campfire', campId: 'incubator' },
      { type: 'campfire', x: 750, y: 580, label: 'Lửa Trại Chính', interact: 'campfire' },
      { type: 'hero_pedestal', x: 590, y: 530, label: 'Đài Chuyển Chức Tướng', interact: 'heroes' },
      { type: 'teleporter', x: 910, y: 530, label: 'Trạm Dịch Chuyển (12 Khu)', interact: 'teleporter' },
      { type: 'enhancer', x: 750, y: 740, label: 'Bàn Nâng Cấp Chỉ Số', interact: 'enhance' }
    ],
    rivers: [{ x: 60, y: 920, w: 380, h: 130 }, { x: 1060, y: 920, w: 380, h: 130 }],
    bridges: [], waterfalls: [{ x: 320, y: 350, w: 56, h: 72 }],
    portals: [
      { x: 750, y: 1120, target: 'forest', tx: 1800, ty: 260, label: 'Rừng Rậm Nguyên Sinh' },
      { x: 1380, y: 600, target: 'sky_islands', tx: 1800, ty: 2780, label: 'Cổng Mây — Quần Đảo Bay', sky: true }
    ],
    creatures: []
  },
  // 12 Independent 3600x3600 Open Zones
  forest: {
    id: 'forest', code: 'Z1', name: 'Rừng Rậm Nguyên Sinh', isCave: false, width: 3600, height: 3600,
    bg: '#4b9442', bgAlt: '#3f8237', ditherA: '#5ba851', ditherB: '#336b2c', pathColor: '#c9a36f', waterColor: '#24a5cc',
    flora: ['pine', 'sakura', 'autumn', 'bamboo'], elementBias: null, recommendedLv: 1, wildLvMin: 5, wildLvMax: 80,
    elevations: [{ x: 320, y: 2200, w: 720, h: 520, elev: -1 }, { x: 2260, y: 2040, w: 940, h: 760, elev: 1 }, { x: 2480, y: 2220, w: 520, h: 380, elev: 2 }],
    stairs: [{ x: 2660, y: 2000, w: 130, h: 80 }], waterfalls: [{ x: 2460, y: 2030, w: 76, h: 98 }],
    rivers: [{ x: 0, y: 1620, w: 3600, h: 240 }], bridges: [{ x: 1680, y: 1600, w: 260, h: 280 }],
    portals: [
      { x: 1800, y: 140, target: 'camp', tx: 750, ty: 940, label: 'Doanh Trại Thợ Săn' },
      { x: 3440, y: 1400, target: 'fresh_valley', tx: 220, ty: 1400, label: 'Thung Lũng Hồ Nước Ngọt' },
      { x: 140, y: 2000, target: 'redwood_steppe', tx: 3360, ty: 2000, label: 'Thảo Nguyên Đá Đỏ' },
      { x: 1800, y: 3440, target: 'beach', tx: 1800, ty: 220, label: 'Bờ Biển Cát Vàng' },
      { x: 2740, y: 2400, target: 'cave_moss', tx: 600, ty: 900, label: 'Hang Rêu Cổ', cave: true }
    ],
    creatures: ['dodo', 'compy', 'dilo', 'parasaur', 'pachy', 'triceratops', 'raptor', 'elk', 'pteranodon']
  },
  fresh_valley: {
    id: 'fresh_valley', code: 'Z2', name: 'Thung Lũng Hồ Nước Ngọt', isCave: false, hasFish: true, width: 3600, height: 3600,
    bg: '#4fa357', bgAlt: '#438f4a', ditherA: '#62b86a', ditherB: '#36783d', pathColor: '#d1b57d', waterColor: '#25b5d9',
    flora: ['willow', 'bamboo', 'sakura', 'pine'], elementBias: null, recommendedLv: 6, wildLvMin: 5, wildLvMax: 80,
    elevations: [{ x: 700, y: 820, w: 2200, h: 1700, elev: -1 }],
    stairs: [{ x: 1740, y: 780, w: 120, h: 75 }],
    rivers: [{ x: 960, y: 1080, w: 1680, h: 1180 }], bridges: [{ x: 1680, y: 1060, w: 240, h: 1220 }],
    portals: [
      { x: 140, y: 1400, target: 'forest', tx: 3340, ty: 1400, label: 'Rừng Rậm Nguyên Sinh' },
      { x: 3440, y: 1800, target: 'swamp', tx: 220, ty: 1800, label: 'Đầm Lầy Độc Chướng' },
      { x: 1800, y: 140, target: 'rocky_mountains', tx: 1800, ty: 3360, label: 'Dãy Núi Đá Hiểm Trở' }
    ],
    creatures: ['coelacanth', 'giant_beaver', 'giant_frog', 'giant_turtle', 'parasaur', 'stego', 'deinonychus', 'argentavis']
  },
  swamp: {
    id: 'swamp', code: 'Z3', name: 'Đầm Lầy Độc Chướng', isCave: false, width: 3600, height: 3600,
    bg: '#3f7d49', bgAlt: '#33693c', ditherA: '#4e9157', ditherB: '#285430', pathColor: '#8d8258', waterColor: '#1f8a8e',
    flora: ['willow', 'bamboo', 'pine'], elementBias: 'poison', recommendedLv: 14, wildLvMin: 60, wildLvMax: 180,
    elevations: [{ x: 420, y: 2300, w: 720, h: 640, elev: 1 }, { x: 1400, y: 1400, w: 800, h: 420, elev: -1 }],
    stairs: [{ x: 700, y: 2260, w: 120, h: 75 }],
    rivers: [{ x: 480, y: 980, w: 2640, h: 380 }, { x: 1000, y: 2040, w: 1620, h: 640 }],
    bridges: [{ x: 1680, y: 960, w: 260, h: 420 }, { x: 1680, y: 2020, w: 240, h: 680 }],
    portals: [
      { x: 140, y: 1800, target: 'fresh_valley', tx: 3340, ty: 1800, label: 'Thung Lũng Hồ Nước Ngọt' },
      { x: 1800, y: 3440, target: 'steel_ruins', tx: 1800, ty: 220, label: 'Tàn Tích Kỷ Nguyên Thép' },
      { x: 780, y: 2620, target: 'cave_poison', tx: 600, ty: 900, label: 'Hang Độc Chướng', cave: true }
    ],
    creatures: ['giant_frog', 'swamp_spider', 'sarco', 'spinosaurus', 'emperor_scorp', 'terror_bird', 'electric_ray']
  },
  redwood_steppe: {
    id: 'redwood_steppe', code: 'Z4', name: 'Thảo Nguyên Đá Đỏ', isCave: false, width: 3600, height: 3600,
    bg: '#b86c39', bgAlt: '#9e592d', ditherA: '#cf7f46', ditherB: '#854923', pathColor: '#d9a870', waterColor: '#2596b8',
    flora: ['autumn', 'sakura', 'pine'], elementBias: 'fire', recommendedLv: 20, wildLvMin: 60, wildLvMax: 180,
    elevations: [{ x: 260, y: 360, w: 780, h: 680, elev: 1 }, { x: 420, y: 480, w: 460, h: 420, elev: 2 }, { x: 2180, y: 1320, w: 880, h: 740, elev: 1 }],
    stairs: [{ x: 580, y: 1000, w: 130, h: 80 }, { x: 2140, y: 1620, w: 80, h: 130 }],
    waterfalls: [{ x: 1480, y: 40, w: 140, h: 140 }], rivers: [{ x: 1400, y: 0, w: 320, h: 3600 }],
    bridges: [{ x: 1380, y: 1200, w: 360, h: 220 }, { x: 1380, y: 2400, w: 360, h: 220 }],
    portals: [
      { x: 3440, y: 2000, target: 'forest', tx: 220, ty: 2000, label: 'Rừng Rậm Nguyên Sinh' },
      { x: 1800, y: 3440, target: 'volcano_ash', tx: 1800, ty: 220, label: 'Vùng Núi Lửa Tro Tàn' },
      { x: 1800, y: 140, target: 'rocky_mountains', tx: 240, ty: 1800, label: 'Dãy Núi Đá Hiểm Trở' }
    ],
    creatures: ['sabertooth', 'carno', 'allosaurus', 'ankylosaurus', 'trex', 'triceratops', 'terror_bird', 'emperor_scorp']
  },
  rocky_mountains: {
    id: 'rocky_mountains', code: 'Z5', name: 'Dãy Núi Đá Hiểm Trở', isCave: false, width: 3600, height: 3600,
    bg: '#7d838c', bgAlt: '#6c727a', ditherA: '#9298a1', ditherB: '#595e66', pathColor: '#b5afa2', waterColor: '#2c8db0',
    flora: ['pine', 'autumn'], elementBias: 'lightning', recommendedLv: 28, wildLvMin: 60, wildLvMax: 180,
    elevations: [{ x: 380, y: 420, w: 1200, h: 1000, elev: 1 }, { x: 640, y: 640, w: 680, h: 540, elev: 2 }, { x: 2040, y: 1920, w: 1120, h: 980, elev: 2 }],
    stairs: [{ x: 920, y: 1380, w: 130, h: 80 }, { x: 2000, y: 2300, w: 80, h: 140 }],
    waterfalls: [{ x: 1100, y: 1180, w: 88, h: 240 }], rivers: [{ x: 960, y: 1440, w: 460, h: 2160 }],
    bridges: [{ x: 940, y: 2100, w: 500, h: 190 }],
    portals: [
      { x: 1800, y: 3440, target: 'fresh_valley', tx: 1800, ty: 220, label: 'Thung Lũng Hồ Nước Ngọt' },
      { x: 140, y: 1800, target: 'redwood_steppe', tx: 1800, ty: 220, label: 'Thảo Nguyên Đá Đỏ' },
      { x: 3440, y: 1800, target: 'snow_peaks', tx: 220, ty: 1800, label: 'Đỉnh Tuyết Vĩnh Cửu' },
      { x: 2560, y: 2380, target: 'cave_mountain', tx: 600, ty: 900, label: 'Hang Khoáng Sản', cave: true }
    ],
    creatures: ['ankylosaurus', 'stego', 'allosaurus', 'cave_bear', 'woolly_rhino', 'argentavis', 'quetzal', 'sabertooth']
  },
  beach: {
    id: 'beach', code: 'Z6', name: 'Bờ Biển Cát Vàng', isCave: false, isOcean: true, width: 3600, height: 3600,
    bg: '#e6cf95', bgAlt: '#d6be82', ditherA: '#f2dea8', ditherB: '#c4ab70', pathColor: '#f5e8c4', waterColor: '#1d9bc2',
    flora: ['palm', 'bamboo'], elementBias: null, recommendedLv: 10, wildLvMin: 5, wildLvMax: 80,
    elevations: [], stairs: [],
    rivers: [{ x: 0, y: 2100, w: 3600, h: 1500 }], bridges: [{ x: 1640, y: 2060, w: 320, h: 1540 }],
    portals: [
      { x: 1800, y: 140, target: 'forest', tx: 1800, ty: 3340, label: 'Rừng Rậm Nguyên Sinh' },
      { x: 3440, y: 1400, target: 'tropical_islands', tx: 220, ty: 1400, label: 'Quần Đảo Nhiệt Đới' },
      { x: 1800, y: 3440, target: 'deep_ocean', tx: 1800, ty: 240, label: 'Vùng Biển Sâu Thẳm' }
    ],
    creatures: ['dodo', 'coelacanth', 'giant_turtle', 'giant_beaver', 'pteranodon', 'parasaur', 'sarco']
  },
  tropical_islands: {
    id: 'tropical_islands', code: 'Z7', name: 'Quần Đảo Nhiệt Đới', isCave: false, isOcean: true, width: 3600, height: 3600,
    bg: '#1c8db8', bgAlt: '#177da3', ditherA: '#28a3cf', ditherB: '#136b8c', pathColor: '#ebd498', waterColor: '#126e94',
    flora: ['palm', 'sakura'], elementBias: 'lightning', recommendedLv: 22, wildLvMin: 60, wildLvMax: 180,
    elevations: [{ x: 380, y: 500, w: 920, h: 820, elev: 1 }, { x: 2200, y: 460, w: 960, h: 860, elev: 1 }, { x: 1200, y: 2100, w: 1200, h: 980, elev: 1 }],
    stairs: [], rivers: [], bridges: [{ x: 1260, y: 840, w: 980, h: 140 }, { x: 1700, y: 1280, w: 180, h: 860 }],
    portals: [
      { x: 140, y: 1400, target: 'beach', tx: 3340, ty: 1400, label: 'Bờ Biển Cát Vàng' },
      { x: 1800, y: 3440, target: 'deep_ocean', tx: 3200, ty: 1800, label: 'Vùng Biển Sâu Thẳm' },
      { x: 2660, y: 860, target: 'cave_coral', tx: 600, ty: 900, label: 'Hang San Hô', cave: true }
    ],
    creatures: ['electric_ray', 'megalodon', 'giant_turtle', 'deinonychus', 'argentavis', 'pteranodon', 'spinosaurus']
  },
  deep_ocean: {
    id: 'deep_ocean', code: 'Z8', name: 'Vùng Biển Sâu Thẳm', isCave: false, isOcean: true, width: 3600, height: 3600,
    bg: '#10496b', bgAlt: '#0c3a57', ditherA: '#175a82', ditherB: '#082c42', pathColor: '#257091', waterColor: '#09344f',
    flora: ['rock'], elementBias: 'ice', recommendedLv: 38, wildLvMin: 180, wildLvMax: 300,
    elevations: [{ x: 800, y: 800, w: 2000, h: 2000, elev: -1 }],
    stairs: [], rivers: [], bridges: [{ x: 1620, y: 0, w: 360, h: 3600 }],
    portals: [
      { x: 1800, y: 140, target: 'beach', tx: 1800, ty: 3340, label: 'Bờ Biển Cát Vàng' },
      { x: 3440, y: 1800, target: 'tropical_islands', tx: 1800, ty: 3340, label: 'Quần Đảo Nhiệt Đới' },
      { x: 1800, y: 3440, target: 'steel_ruins', tx: 260, ty: 2800, label: 'Tàn Tích Kỷ Nguyên Thép' }
    ],
    creatures: ['megalodon', 'plesiosaur', 'tusoteuthis', 'electric_ray', 'sarco', 'mecha_megalodon', 'mecha_spino']
  },
  snow_peaks: {
    id: 'snow_peaks', code: 'Z9', name: 'Đỉnh Tuyết Vĩnh Cửu', isCave: false, width: 3600, height: 3600,
    bg: '#bdd9ed', bgAlt: '#a8cbe3', ditherA: '#d9ecf7', ditherB: '#90b6d1', pathColor: '#e8f4fc', waterColor: '#2f82b8',
    flora: ['pine', 'sakura'], elementBias: 'ice', recommendedLv: 36, wildLvMin: 180, wildLvMax: 300,
    elevations: [{ x: 460, y: 380, w: 860, h: 660, elev: 1 }, { x: 2260, y: 400, w: 860, h: 680, elev: 2 }],
    stairs: [{ x: 820, y: 1000, w: 130, h: 80 }, { x: 2620, y: 1040, w: 130, h: 80 }],
    rivers: [{ x: 380, y: 1680, w: 2840, h: 360 }], bridges: [{ x: 1680, y: 1660, w: 260, h: 400 }],
    portals: [
      { x: 140, y: 1800, target: 'rocky_mountains', tx: 3340, ty: 1800, label: 'Dãy Núi Đá Hiểm Trở' },
      { x: 1800, y: 3440, target: 'swamp', tx: 1800, ty: 260, label: 'Đầm Lầy Độc Chướng' },
      { x: 2680, y: 740, target: 'cave_ice', tx: 600, ty: 900, label: 'Hang Băng Tâm', cave: true }
    ],
    creatures: ['mammoth', 'woolly_rhino', 'cave_bear', 'sabertooth', 'elk', 'ice_wyvern', 'argentavis']
  },
  volcano_ash: {
    id: 'volcano_ash', code: 'Z10', name: 'Vùng Núi Lửa Tro Tàn', isCave: false, width: 3600, height: 3600,
    bg: '#4d3733', bgAlt: '#3e2b28', ditherA: '#634742', ditherB: '#2e1f1d', pathColor: '#73544b', waterColor: '#e04f16', isLava: true,
    flora: ['sulfur', 'autumn'], elementBias: 'fire', recommendedLv: 46, wildLvMin: 180, wildLvMax: 300,
    elevations: [{ x: 380, y: 2280, w: 820, h: 680, elev: 1 }, { x: 2380, y: 2280, w: 820, h: 680, elev: 2 }, { x: 1360, y: 200, w: 880, h: 420, elev: -1 }],
    stairs: [{ x: 720, y: 2240, w: 130, h: 80 }, { x: 2720, y: 2240, w: 130, h: 80 }],
    rivers: [{ x: 320, y: 1620, w: 2960, h: 320 }], bridges: [{ x: 1660, y: 1600, w: 300, h: 360 }],
    portals: [
      { x: 1800, y: 140, target: 'redwood_steppe', tx: 1800, ty: 3340, label: 'Thảo Nguyên Đá Đỏ' },
      { x: 3440, y: 1800, target: 'steel_ruins', tx: 220, ty: 1800, label: 'Tàn Tích Kỷ Nguyên Thép' }
    ],
    creatures: ['lava_beetle', 'carno', 'allosaurus', 'trex', 'ankylosaurus', 'fire_drake', 'spinosaurus']
  },
  steel_ruins: {
    id: 'steel_ruins', code: 'Z11', name: 'Tàn Tích Kỷ Nguyên Thép', isCave: false, width: 3600, height: 3600,
    bg: '#4b5769', bgAlt: '#3f4959', ditherA: '#5f6f85', ditherB: '#323a47', pathColor: '#7a8ba3', waterColor: '#1d6f8a',
    flora: ['alloy', 'autumn'], elementBias: 'lightning', recommendedLv: 58, wildLvMin: 180, wildLvMax: 300,
    elevations: [{ x: 320, y: 460, w: 820, h: 720, elev: 1 }, { x: 2440, y: 460, w: 820, h: 720, elev: 2 }],
    stairs: [{ x: 660, y: 1140, w: 130, h: 80 }, { x: 2760, y: 1140, w: 130, h: 80 }],
    rivers: [{ x: 0, y: 2120, w: 3600, h: 240 }], bridges: [{ x: 1660, y: 2100, w: 300, h: 280 }],
    portals: [
      { x: 1800, y: 140, target: 'swamp', tx: 1800, ty: 3340, label: 'Đầm Lầy Độc Chướng' },
      { x: 140, y: 1800, target: 'volcano_ash', tx: 3340, ty: 1800, label: 'Vùng Núi Lửa Tro Tàn' },
      { x: 1800, y: 3440, target: 'sky_islands', tx: 1800, ty: 2940, label: 'Thang Máy Thiên Không', sky: true },
      { x: 2860, y: 800, target: 'cave_core', tx: 600, ty: 900, label: 'Hầm Lõi Thép', cave: true }
    ],
    creatures: ['chrono_raptor', 'aether_trike', 'mecha_stego', 'cyber_ptera', 'mecha_spino', 'aether_rex', 'recon_drone']
  },
  sky_islands: {
    id: 'sky_islands', code: 'SKY', name: 'Quần Đảo Bay Thiên Không', isCave: false, isSky: true, width: 3600, height: 3600,
    bg: '#4b8fe2', bgAlt: '#3b7acc', ditherA: '#64a5f2', ditherB: '#2d68bd', pathColor: '#f2e4c4', waterColor: '#8ec8ff',
    flora: ['sakura', 'willow'], elementBias: 'lightning', recommendedLv: 50, wildLvMin: 180, wildLvMax: 300,
    islands: [
      { x: 1340, y: 2380, w: 920, h: 780, elev: 1 },
      { x: 280, y: 1260, w: 880, h: 760, elev: 2 },
      { x: 2420, y: 1220, w: 880, h: 800, elev: 2 },
      { x: 1220, y: 240, w: 1160, h: 760, elev: 2 }
    ],
    rivers: [], bridges: [{ x: 1700, y: 980, w: 200, h: 1420 }],
    portals: [
      { x: 1800, y: 2860, target: 'camp', tx: 1300, ty: 600, label: 'Về Doanh Trại' },
      { x: 1800, y: 3020, target: 'steel_ruins', tx: 1800, ty: 3320, label: 'Xuống Tàn Tích Thép' }
    ],
    creatures: ['pteranodon', 'argentavis', 'quetzal', 'fire_drake', 'ice_wyvern', 'cyber_ptera', 'recon_drone']
  },
  // 6 Underground Caves
  cave_moss: { id: 'cave_moss', code: 'C1', name: 'Hang Rêu Cổ', isCave: true, width: 1200, height: 1000, bg: '#332e27', bgAlt: '#29251f', ditherA: '#423c32', ditherB: '#1f1c18', pathColor: '#6b5e4d', waterColor: '#246f80', flora: [], elementBias: 'poison', recommendedLv: 16, wildLvMin: 180, wildLvMax: 300, rivers: [{ x: 140, y: 420, w: 320, h: 200 }], bridges: [], elevations: [], stairs: [], portals: [{ x: 600, y: 930, target: 'forest', tx: 2740, ty: 2490, label: 'Rời Hang Rêu Cổ' }], creatures: ['swamp_spider', 'compy', 'emperor_scorp'] },
  cave_poison: { id: 'cave_poison', code: 'C2', name: 'Hang Độc Chướng', isCave: true, width: 1200, height: 1000, bg: '#253328', bgAlt: '#1e2920', ditherA: '#314536', ditherB: '#161f18', pathColor: '#526b54', waterColor: '#3d8f4f', flora: [], elementBias: 'poison', recommendedLv: 28, wildLvMin: 180, wildLvMax: 300, rivers: [{ x: 640, y: 360, w: 360, h: 220 }], bridges: [], elevations: [], stairs: [], portals: [{ x: 600, y: 930, target: 'swamp', tx: 780, ty: 2710, label: 'Rời Hang Độc Chướng' }], creatures: ['swamp_spider', 'emperor_scorp', 'giant_frog'] },
  cave_mountain: { id: 'cave_mountain', code: 'C3', name: 'Hang Khoáng Sản', isCave: true, width: 1200, height: 1000, bg: '#3d3c3a', bgAlt: '#302f2d', ditherA: '#4f4e4b', ditherB: '#242322', pathColor: '#7a756c', waterColor: '#287a94', flora: ['alloy'], elementBias: null, recommendedLv: 32, wildLvMin: 180, wildLvMax: 300, rivers: [], bridges: [], elevations: [], stairs: [], portals: [{ x: 600, y: 930, target: 'rocky_mountains', tx: 2560, ty: 2470, label: 'Rời Hang Khoáng Sản' }], creatures: ['cave_bear', 'ankylosaurus', 'emperor_scorp'] },
  cave_coral: { id: 'cave_coral', code: 'C4', name: 'Hang San Hô', isCave: true, width: 1200, height: 1000, bg: '#1b4759', bgAlt: '#153947', ditherA: '#245d73', ditherB: '#0f2b36', pathColor: '#4fa3b8', waterColor: '#136b8c', flora: [], elementBias: 'ice', recommendedLv: 30, wildLvMin: 180, wildLvMax: 300, rivers: [{ x: 240, y: 320, w: 720, h: 280 }], bridges: [], elevations: [], stairs: [], portals: [{ x: 600, y: 930, target: 'tropical_islands', tx: 2660, ty: 950, label: 'Rời Hang San Hô' }], creatures: ['electric_ray', 'megalodon', 'giant_turtle'] },
  cave_ice: { id: 'cave_ice', code: 'C5', name: 'Hang Băng Tâm', isCave: true, width: 1200, height: 1000, bg: '#233c52', bgAlt: '#1c3142', ditherA: '#2f4f6b', ditherB: '#152533', pathColor: '#6d9ab8', waterColor: '#1a6187', flora: [], elementBias: 'ice', recommendedLv: 40, wildLvMin: 180, wildLvMax: 300, rivers: [{ x: 680, y: 360, w: 360, h: 260 }], bridges: [], elevations: [], stairs: [], portals: [{ x: 600, y: 930, target: 'snow_peaks', tx: 2680, ty: 830, label: 'Rời Hang Băng Tâm' }], creatures: ['cave_bear', 'mammoth', 'woolly_rhino'] },
  cave_core: { id: 'cave_core', code: 'C6', name: 'Hầm Lõi Thép', isCave: true, width: 1200, height: 1000, bg: '#1b2838', bgAlt: '#141e2b', ditherA: '#273a52', ditherB: '#0f1721', pathColor: '#3c536e', waterColor: '#115d78', flora: ['alloy'], elementBias: 'lightning', recommendedLv: 62, wildLvMin: 180, wildLvMax: 300, rivers: [], bridges: [], elevations: [], stairs: [], portals: [{ x: 600, y: 930, target: 'steel_ruins', tx: 2860, ty: 890, label: 'Rời Hầm Lõi Thép' }], creatures: ['chrono_raptor', 'aether_trike', 'aether_rex', 'mecha_stego'] }
};

window.KNG.CHEST_SPAWNS = [
  { zoneId: 'forest', x: 760, y: 980, tier: 'bronze', seal: null, tribute: 1 },
  { zoneId: 'forest', x: 2740, y: 2300, tier: 'silver', seal: 'seal_moc', tribute: 1 },
  { zoneId: 'cave_moss', x: 600, y: 210, tier: 'gold', seal: 'seal_moc', tribute: 1 },
  { zoneId: 'swamp', x: 2600, y: 2800, tier: 'silver', seal: 'seal_doc', tribute: 1 },
  { zoneId: 'cave_poison', x: 600, y: 210, tier: 'gold', seal: 'seal_doc', tribute: 1 },
  { zoneId: 'redwood_steppe', x: 640, y: 700, tier: 'silver', seal: 'seal_nham', tribute: 1 },
  { zoneId: 'cave_mountain', x: 600, y: 210, tier: 'gold', seal: 'seal_nham', tribute: 1 },
  { zoneId: 'deep_ocean', x: 1800, y: 1800, tier: 'gold', seal: 'seal_hai', tribute: 2 },
  { zoneId: 'cave_coral', x: 600, y: 210, tier: 'gold', seal: 'seal_hai', tribute: 1 },
  { zoneId: 'snow_peaks', x: 880, y: 700, tier: 'silver', seal: 'seal_bang', tribute: 1 },
  { zoneId: 'cave_ice', x: 600, y: 210, tier: 'gold', seal: 'seal_bang', tribute: 1 },
  { zoneId: 'volcano_ash', x: 760, y: 2600, tier: 'gold', seal: 'seal_hoa', tribute: 1 },
  { zoneId: 'steel_ruins', x: 720, y: 800, tier: 'gold', seal: 'seal_hoa', tribute: 2 },
  { zoneId: 'cave_core', x: 600, y: 210, tier: 'gold', seal: 'seal_nham', tribute: 2 },
  { zoneId: 'sky_islands', x: 1800, y: 580, tier: 'gold', seal: 'seal_bang', tribute: 2 }
];

// 12 Exact Giftcodes
window.KNG.GIFTCODES = {
  TANTHU2026: { label: 'Gói Tân Thủ 2026', items: { capsule: 6, cooked_meat: 10, berry: 12, wood: 25, stone: 25 }, gold: 300 },
  XAYNHA999: { label: 'Gói Xây Nhà', items: { wood: 50, stone: 50, alloy: 10, iron_ingot: 10 }, gold: 350 },
  THOSANPRO: { label: 'Gói Thợ Săn Pro', items: { ammo: 50, narcotic: 10, prime_meat: 8, spyglass: 1 }, gold: 400 },
  KYNGUYENTHEP: { label: 'Gói Kỷ Nguyên Thép', items: { alloy: 16, chip: 12, energy_core: 4, hacker_tool: 2 }, gold: 600 },
  SIEUQUANGTU: { label: 'Gói Siêu Quang Tử', items: { plasma_cell: 30, element_crystal: 12, energy_core: 3 }, gold: 700 },
  THUANTHU88: { label: 'Gói Thuần Thú', items: { capsule: 10, kibble: 8, tranq_dart: 25, narcotic: 12 }, gold: 400 },
  ANKYMOC: { label: 'Ấn Ký Mộc Linh', items: { seal_moc: 1, seal_doc: 1 }, gold: 250 },
  ANKYNHAM: { label: 'Ấn Ký Nham Hải', items: { seal_nham: 1, seal_hai: 1 }, gold: 250 },
  ANKYHOA: { label: 'Ấn Ký Băng Hỏa', items: { seal_bang: 1, seal_hoa: 1 }, gold: 250 },
  TRIEUHOIBOSS: { label: 'Cổ Vật Triệu Hồi', items: { boss_tribute: 4, smoke_bomb: 5, kibble: 5 }, gold: 500 },
  VIPGITHUB: { label: 'Quà VIP GitHub Pages', items: { capsule: 8, element_crystal: 10, grappling_hook: 2, alloy: 12 }, exp: 1800, gold: 800 },
  DEVMASTER: { label: 'Quà Nhà Phát Triển', items: { energy_core: 6, alloy: 20, chip: 15, kibble: 10, boss_tribute: 3 }, exp: 3000, gold: 1200 }
};

// 5 Pre-built Upgradeable Camp Buildings (Lv.1 -> Lv.10)
window.KNG.CAMP_BUILDINGS = [
  { id: 'tent', name: 'Lều Chỉ Huy', icon: '⛺', maxLv: 10, desc: 'Hồi máu & thể lực nhanh hơn tại Doanh Trại (+10%/cấp).' },
  { id: 'forge', name: 'Lò Rèn Cổ', icon: '🔥', maxLv: 10, desc: 'Tăng tỉ lệ rèn trang bị phẩm chất hiếm & siêu cấp.' },
  { id: 'workbench', name: 'Bàn Chế Tạo', icon: '⚒', maxLv: 10, desc: 'Mở rộng cấp công thức & hoàn trả nguyên liệu thừa.' },
  { id: 'incubator', name: 'Lồng Ấp Trứng', icon: '🥚', maxLv: 10, desc: 'Rút ngắn thời gian ấp trứng (18s ở Lv.1 → 3s ở Lv.10).' },
  { id: 'vault', name: 'Rương Tổng', icon: '🧰', maxLv: 10, desc: 'Mở rộng sức chứa kho đồ (20 → 200 ô vật phẩm).' }
];

// Only 2 Quick-Deploy Field Hotbar Items (replaces loose grid building!)
window.KNG.FIELD_DEPLOYABLES = [
  { id: 'campfire', name: 'Lửa Trại', icon: '🔥', cost: { wood: 3, stone: 2 }, interact: 'campfire', heals: true },
  { id: 'dino_gate', name: 'Cổng Bẫy Khủng Long', icon: '⛩', cost: { wood: 8, stone: 6 }, dinoGate: true }
];
