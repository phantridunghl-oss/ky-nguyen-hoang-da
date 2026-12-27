window.KNG = window.KNG || {};

window.KNG.ZONE_SIZE = 5000;
window.KNG.TILE_SIZE = 64;
window.KNG.EDGE_CROSS_DIST = 20;
window.KNG.CLOSED_EDGE_MARGIN = 140;
window.KNG.BORDER_MARGIN = 140;
window.KNG.getBorderMargin = function(zone) {
  return !zone ? 140 : zone.isCave ? 120 : 140;
};

window.KNG.ANCIENT_SEALS = [
  { id: 'seal_moc', name: 'Ấn Mộc Linh', icon: '🌿', color: '#5be068' },
  { id: 'seal_doc', name: 'Ấn Độc Chướng', icon: '☣️', color: '#94ff42' },
  { id: 'seal_nham', name: 'Ấn Nham Thạch', icon: '🪨', color: '#d99a52' },
  { id: 'seal_hai', name: 'Ấn Hải Triều', icon: '🌊', color: '#3bc4ff' },
  { id: 'seal_bang', name: 'Ấn Băng Tâm', icon: '❄️', color: '#8ff0ff' },
  { id: 'seal_hoa', name: 'Ấn Hỏa Ngục', icon: '🔥', color: '#ff5e2b' }
];

window.KNG.SEAL_GATES = [
  { id: 'altar_arachne', zoneId: 'swamp', x: 4400, y: 1800, name: 'Tế Đàn Độc Tơ Arachne', seals: ['seal_moc', 'seal_doc'], requireTribute: true, bossId: 'boss_arachne', color: '#94ff42' },
  { id: 'altar_wendigo', zoneId: 'snow_peaks', x: 4600, y: 1750, name: 'Tế Đàn Băng Đỉnh Wendigo', seals: ['seal_hai', 'seal_bang'], requireTribute: true, bossId: 'boss_wendigo', color: '#4ee6ff' },
  { id: 'altar_ignis_rex', zoneId: 'volcano_ash', x: 2100, y: 2100, name: 'Tế Đàn Dung Nham Ignis Rex', seals: ['seal_nham', 'seal_hoa'], requireTribute: true, bossId: 'boss_ignis_rex', color: '#ff5e2b' },
  { id: 'altar_chronos_prime', zoneId: 'steel_ruins', x: 2400, y: 4800, name: 'Tế Đàn Lõi Thời Gian Chronos', seals: ['seal_moc', 'seal_doc', 'seal_nham', 'seal_hai', 'seal_bang', 'seal_hoa'], requireTribute: true, bossId: 'boss_chronos_prime', color: '#ff9a36' }
];

// Central Hunter's Camp (2800x2800) + 12 Multi-Scale Zones (Grand / Corridor / Compact) on a seamless 4-way grid + 6 Underground Caves
window.KNG.ZONES = {
  camp: {
    id: 'camp', code: 'CAMP', name: 'Doanh Trại Thợ Săn', terrainStyle: 'camp', isCave: false,
    width: 2800, height: 2800, mapPos: { x: 0.48, y: 0.57 },
    neighbors: { north: 'forest_glade', south: 'coastal_meadow', east: 'fresh_valley', west: 'redwood_steppe' },
    bg: '#4e9144', bgAlt: '#42803a', ditherA: '#5ba14f', ditherB: '#3a7033',
    pathColor: '#c9a36f', waterColor: '#2596be', flora: ['pine', 'sakura', 'autumn', 'willow'],
    safeZone: true, recommendedLv: 1, spawnX: 1400, spawnY: 1465,
    structures: [
      { type: 'stone_gate', x: 1400, y: 2560, label: 'Cổng Nam — Đồng Cỏ Ven Biển' },
      { type: 'campfire', x: 1400, y: 1380, label: 'Lửa Trại Chính', interact: 'campfire' },
      // Góc Tây Bắc (Khu Chỉ Huy & Nâng Cấp Chỉ Số)
      { type: 'tent', x: 740, y: 720, label: 'Lều Chỉ Huy', interact: 'camp', campId: 'tent' },
      { type: 'hero_pedestal', x: 1080, y: 720, label: 'Đài Chuyển Chức Tướng', interact: 'heroes' },
      { type: 'enhancer', x: 740, y: 1060, label: 'Bàn Nâng Cấp Chỉ Số', interact: 'enhance' },
      // Góc Đông Bắc (Khu Kho, Cửa Hàng & Dịch Chuyển)
      { type: 'vault', x: 1720, y: 720, label: 'Rương Tổng', interact: 'vault', campId: 'vault' },
      { type: 'teleporter', x: 2060, y: 720, label: 'Trạm Dịch Chuyển (30 Khu)', interact: 'teleporter' },
      { type: 'merchant_shop', x: 1720, y: 1060, label: 'Quầy Thương Nhân Vàng', interact: 'shop' },
      { type: 'beacon_tower', x: 2060, y: 1060, label: 'Tháp Radar & Dịch Chuyển', interact: 'beacon_tower', campId: 'beacon_tower' },
      // Góc Tây Nam (Khu Chăn Nuôi & Ấp Trứng)
      { type: 'bio_hatchery', x: 780, y: 1760, label: 'Lò Ấp Sinh Học & Trứng', interact: 'bio_hatchery', campId: 'bio_hatchery' },
      { type: 'cryo_depot', x: 1080, y: 2040, label: 'Kho Đông Lạnh Cryo', interact: 'cryo_depot', campId: 'cryo_depot' },
      // Góc Đông Nam (Khu Chế Tác, Nung Luyện, Giả Kim & Công Nghệ — mỗi bàn cách nhau 340px)
      { type: 'workbench', x: 1720, y: 1740, label: 'Bàn Chế Tạo Thủ Công', interact: 'craft_workbench', campId: 'workbench' },
      { type: 'smelter', x: 2060, y: 1740, label: 'Lò Nung Nguyên Liệu', interact: 'smelter', campId: 'forge' },
      { type: 'alchemy_table', x: 1720, y: 2080, label: 'Bàn Giả Kim & Cối Chày', interact: 'craft_alchemy', campId: 'alchemy_table' },
      { type: 'mecha_foundry', x: 2060, y: 2080, label: 'Xưởng Cơ Khí & Aether', interact: 'mecha_foundry', campId: 'mecha_foundry' }
    ],
    portals: [],
    creatures: []
  },
  coastal_meadow: {
    id: 'coastal_meadow', code: 'CM', name: 'Đồng Cỏ Ven Biển', terrainStyle: 'coastal_meadow', isTransition: true, scaleClass: 'corridor', isCave: false,
    width: 2400, height: 1800, targetPop: 22, subBiomes: ['Đồng Cỏ Bắc', 'Dải Cát Vàng', 'Vũng Nước Cạn'],
    mapPos: { x: 0.48, y: 0.68 },
    neighbors: { north: 'camp', south: 'beach', east: null, west: null },
    bg: '#8cb864', bgAlt: '#c9be7d', ditherA: '#a3cc76', ditherB: '#739e51', pathColor: '#dec88e', waterColor: '#25a8cc',
    flora: ['pine', 'palm', 'bamboo'], recommendedLv: 4, wildLvMin: 4, wildLvMax: 25,
    desc: 'Vùng chuyển tiếp giữa đồng cỏ Doanh Trại và bãi cát ven biển. Giàu gỗ, dừa, quả dại và thú hiền dễ thuần.',
    structures: [
      { type: 'waypoint', x: 1200, y: 900, label: 'Trụ Tín Hiệu Đồng Cỏ Ven Biển', interact: 'waypoint', wpId: 'wp_coastal_meadow' }
    ],
    portals: [],
    creatures: ['dodo', 'parasaur', 'triceratops', 'raptor', 'giant_turtle', 'pteranodon', 'coelacanth']
  },
  forest_glade: {
    id: 'forest_glade', code: 'FG', name: 'Bìa Rừng Sương Sớm', terrainStyle: 'forest_glade', isTransition: true, scaleClass: 'corridor', isCave: false,
    width: 2400, height: 1800, targetPop: 22, subBiomes: ['Trảng Cỏ Sáng', 'Bìa Rêu Xanh', 'Bụi Quả Dại'],
    mapPos: { x: 0.48, y: 0.46 },
    neighbors: { north: 'forest', south: 'camp', east: null, west: null },
    bg: '#5ca34e', bgAlt: '#4b8f42', ditherA: '#70b85e', ditherB: '#3e7836', pathColor: '#cca874', waterColor: '#25a5cc',
    flora: ['pine', 'sakura', 'autumn', 'bamboo'], recommendedLv: 3, wildLvMin: 3, wildLvMax: 22,
    desc: 'Bìa rừng thoáng đãng lý tưởng cho tân thủ farm gỗ, đá vụn, quả dại và luyện tập săn bắt/thuần hóa.',
    structures: [
      { type: 'waypoint', x: 1200, y: 900, label: 'Trụ Tín Hiệu Bìa Rừng Sương Sớm', interact: 'waypoint', wpId: 'wp_forest_glade' }
    ],
    portals: [],
    creatures: ['dodo', 'compy', 'parasaur', 'pachy', 'dilo', 'triceratops', 'raptor']
  },
  frost_foothills: {
    id: 'frost_foothills', code: 'FF', name: 'Sườn Núi Sương Giá', terrainStyle: 'frost_foothills', isTransition: true, scaleClass: 'corridor', isCave: false,
    width: 2400, height: 1800, targetPop: 24, subBiomes: ['Sườn Đá Xám', 'Thông Tuyết', 'Hẻm Sương Giá'],
    mapPos: { x: 0.61, y: 0.21 },
    neighbors: { north: null, south: null, east: 'snow_peaks', west: 'rocky_mountains' },
    bg: '#95adc2', bgAlt: '#7e93a6', ditherA: '#b4c9db', ditherB: '#6a7d8f', pathColor: '#c9d7e3', waterColor: '#2c8bb5',
    flora: ['pine'], elementBias: 'ice', weatherBias: 'blizzard', recommendedLv: 32, wildLvMin: 45, wildLvMax: 95,
    desc: 'Sườn đá phủ tuyết nối Dãy Núi Đá với Đỉnh Tuyết. Nhiều mỏ Sắt, Pha Lê và thú lông dày.',
    structures: [
      { type: 'waypoint', x: 1200, y: 900, label: 'Trụ Tín Hiệu Sườn Núi Sương Giá', interact: 'waypoint', wpId: 'wp_frost_foothills' }
    ],
    portals: [],
    creatures: ['ankylosaurus', 'stego', 'sabertooth', 'cave_bear', 'woolly_rhino', 'elk', 'argentavis']
  },
  charred_canyon: {
    id: 'charred_canyon', code: 'CC', name: 'Hẻm Núi Tro Cháy', terrainStyle: 'charred_canyon', isTransition: true, scaleClass: 'corridor', isCave: false,
    width: 2400, height: 1800, targetPop: 24, subBiomes: ['Đất Đỏ Nam', 'Vách Tro Xám', 'Bãi Lưu Huỳnh'],
    mapPos: { x: 0.24, y: 0.39 },
    neighbors: { north: 'volcano_ash', south: 'redwood_steppe', east: null, west: null },
    bg: '#7d4d38', bgAlt: '#5e392d', ditherA: '#945d44', ditherB: '#472b24', pathColor: '#a67456', waterColor: '#c95a22',
    flora: ['autumn', 'sulfur'], elementBias: 'fire', weatherBias: 'ash', recommendedLv: 38, wildLvMin: 55, wildLvMax: 110,
    desc: 'Hẻm núi đất đỏ chuyển sang đá tro núi lửa. Tập trung nhiều mỏ Sắt, Lưu Huỳnh và Hắc Diện Thạch.',
    structures: [
      { type: 'waypoint', x: 1200, y: 900, label: 'Trụ Tín Hiệu Hẻm Núi Tro Cháy', interact: 'waypoint', wpId: 'wp_charred_canyon' }
    ],
    portals: [],
    creatures: ['carno', 'allosaurus', 'ankylosaurus', 'lava_beetle', 'sabertooth', 'emperor_scorp', 'terror_bird']
  },
  forest: {
    id: 'forest', code: 'Z1', name: 'Rừng Rậm Nguyên Sinh', terrainStyle: 'valley', scaleClass: 'grand', isCave: false,
    width: 7000, height: 6800, targetPop: 54, subBiomes: ['Bãi Ven Sông', 'Rừng Thưa', 'Trảng Cỏ', 'Bãi Mỏ Đá'],
    mapPos: { x: 0.48, y: 0.35 },
    neighbors: { north: 'rocky_mountains', south: 'forest_glade', east: 'swamp', west: null },
    bg: '#4b9442', bgAlt: '#3f8237', ditherA: '#5ba851', ditherB: '#336b2c', pathColor: '#c9a36f', waterColor: '#24a5cc',
    flora: ['pine', 'sakura', 'autumn', 'bamboo'], weatherBias: 'rain', recommendedLv: 1, wildLvMin: 5, wildLvMax: 80,
    structures: [
      { type: 'waypoint', x: 3500, y: 3400, label: 'Trụ Tín Hiệu Rừng Nguyên Sinh', interact: 'waypoint', wpId: 'wp_forest' },
      { type: 'abandoned_lab', x: 2450, y: 2650, label: 'Trạm Nghiên Cứu Bỏ Hoang', interact: 'ruin_crate', ruinId: 'lab_forest' }
    ],
    portals: [
      { x: 4960, y: 2240, target: 'cave_moss', tx: 600, ty: 900, label: 'Hang Rêu Cổ', cave: true }
    ],
    creatures: ['dodo', 'compy', 'dilo', 'parasaur', 'pachy', 'triceratops', 'raptor', 'elk', 'pteranodon']
  },
  fresh_valley: {
    id: 'fresh_valley', code: 'Z2', name: 'Thung Lũng Hồ Nước Ngọt', terrainStyle: 'lake', scaleClass: 'corridor', hasFish: true, canDive: true, isCave: false,
    width: 6000, height: 6400, targetPop: 42, subBiomes: ['Bờ Hồ Nam', 'Thung Lũng Sông', 'Bãi Đá Bắc'],
    mapPos: { x: 0.74, y: 0.57 },
    neighbors: { north: 'swamp', south: 'tropical_islands', east: 'great_river', west: 'camp' },
    bg: '#4fa357', bgAlt: '#438f4a', ditherA: '#62b86a', ditherB: '#36783d', pathColor: '#d1b57d', waterColor: '#25b5d9',
    flora: ['willow', 'bamboo', 'sakura', 'pine'], weatherBias: 'rain', recommendedLv: 6, wildLvMin: 5, wildLvMax: 80,
    structures: [
      { type: 'waypoint', x: 2655, y: 2059, label: 'Trụ Tín Hiệu Thung Lũng Hồ', interact: 'waypoint', wpId: 'wp_fresh_valley' }
    ],
    portals: [],
    creatures: ['coelacanth', 'giant_beaver', 'giant_frog', 'giant_turtle', 'parasaur', 'stego', 'deinonychus', 'argentavis']
  },
  swamp: {
    id: 'swamp', code: 'Z3', name: 'Đầm Lầy Độc Chướng', terrainStyle: 'swamp', scaleClass: 'grand', isCave: false,
    width: 6400, height: 6000, targetPop: 42, subBiomes: ['Đầm Độc', 'Rừng Đước', 'Hố Bùn Cổ'],
    mapPos: { x: 0.74, y: 0.37 },
    neighbors: { north: 'snow_peaks', south: 'fresh_valley', east: null, west: 'forest' },
    bg: '#3f7d49', bgAlt: '#33693c', ditherA: '#4e9157', ditherB: '#285430', pathColor: '#8d8258', waterColor: '#1f8a8e',
    flora: ['willow', 'bamboo', 'pine'], elementBias: 'poison', weatherBias: 'toxic_fog', recommendedLv: 14, wildLvMin: 60, wildLvMax: 180,
    structures: [
      { type: 'waypoint', x: 2800, y: 3100, label: 'Trụ Tín Hiệu Đầm Lầy', interact: 'waypoint', wpId: 'wp_swamp' },
      { type: 'abandoned_lab', x: 1650, y: 2400, label: 'Trạm Độc Học Bỏ Hoang', interact: 'ruin_crate', ruinId: 'lab_swamp' }
    ],
    portals: [
      { x: 4650, y: 3900, target: 'cave_poison', tx: 600, ty: 900, label: 'Hang Độc Chướng', cave: true }
    ],
    creatures: ['giant_frog', 'swamp_spider', 'sarco', 'spinosaurus', 'emperor_scorp', 'terror_bird', 'electric_ray']
  },
  redwood_steppe: {
    id: 'redwood_steppe', code: 'Z4', name: 'Thảo Nguyên Đá Đỏ', terrainStyle: 'canyon', scaleClass: 'grand', isCave: false,
    width: 7200, height: 6600, targetPop: 54, subBiomes: ['Thảo Nguyên Đỏ', 'Hẻm Đá', 'Đấu Trường Cổ'],
    mapPos: { x: 0.24, y: 0.57 },
    neighbors: { north: 'charred_canyon', south: 'steel_ruins', east: 'camp', west: 'red_canyon' },
    bg: '#b86c39', bgAlt: '#9e592d', ditherA: '#cf7f46', ditherB: '#854923', pathColor: '#d9a870', waterColor: '#2596b8',
    flora: ['autumn', 'sakura', 'pine'], elementBias: 'fire', recommendedLv: 20, wildLvMin: 60, wildLvMax: 180,
    structures: [
      { type: 'ancient_arena', x: 3600, y: 3150, label: 'Đấu Trường Cổ Đại' },
      { type: 'waypoint', x: 2950, y: 3300, label: 'Trụ Tín Hiệu Thảo Nguyên', interact: 'waypoint', wpId: 'wp_redwood_steppe' },
      { type: 'fossil_skeleton', x: 4650, y: 2150, label: 'Hóa Thạch Khổng Lồ' }
    ],
    portals: [],
    creatures: ['sabertooth', 'carno', 'allosaurus', 'ankylosaurus', 'trex', 'triceratops', 'terror_bird', 'emperor_scorp']
  },
  rocky_mountains: {
    id: 'rocky_mountains', code: 'Z5', name: 'Dãy Núi Đá Hiểm Trở', terrainStyle: 'mountain', scaleClass: 'grand', isCave: false,
    width: 6800, height: 6000, targetPop: 48, subBiomes: ['Đèo Đá Tây', 'Hầm Mỏ Trung Tâm', 'Sườn Đỉnh Đông'],
    mapPos: { x: 0.48, y: 0.21 },
    neighbors: { north: 'sky_islands', south: 'forest', east: 'frost_foothills', west: 'volcano_ash' },
    bg: '#7d838c', bgAlt: '#6c727a', ditherA: '#9298a1', ditherB: '#595e66', pathColor: '#b5afa2', waterColor: '#2c8db0',
    flora: ['pine', 'autumn'], elementBias: 'lightning', weatherBias: 'storm', recommendedLv: 28, wildLvMin: 60, wildLvMax: 180,
    structures: [
      { type: 'crystal_mine', x: 3400, y: 2450, label: 'Hầm Mỏ Pha Lê Bỏ Hoang' },
      { type: 'waypoint', x: 2400, y: 2700, label: 'Trụ Tín Hiệu Núi Đá', interact: 'waypoint', wpId: 'wp_rocky_mountains' },
      { type: 'broken_antenna', x: 4440, y: 1923, label: 'Tháp Ăng-ten Thép Gãy' }
    ],
    portals: [
      { x: 5100, y: 3400, target: 'cave_mountain', tx: 600, ty: 900, label: 'Hang Khoáng Sản', cave: true }
    ],
    creatures: ['ankylosaurus', 'stego', 'allosaurus', 'cave_bear', 'woolly_rhino', 'argentavis', 'quetzal', 'sabertooth']
  },
  beach: {
    id: 'beach', code: 'Z6', name: 'Bờ Biển Cát Vàng', terrainStyle: 'beach', scaleClass: 'grand', isOcean: true, canDive: true, isCave: false,
    width: 6800, height: 5800, targetPop: 46, subBiomes: ['Bãi Cát Vàng', 'Rặng Dừa', 'Mũi Đá Biển'],
    mapPos: { x: 0.48, y: 0.79 },
    neighbors: { north: 'coastal_meadow', south: 'deep_ocean', east: 'tropical_islands', west: 'steel_ruins' },
    bg: '#e6cf95', bgAlt: '#d6be82', ditherA: '#f2dea8', ditherB: '#c4ab70', pathColor: '#f5e8c4', waterColor: '#1d9bc2',
    flora: ['palm', 'bamboo'], weatherBias: 'rain', recommendedLv: 10, wildLvMin: 5, wildLvMax: 80,
    structures: [
      { type: 'waypoint', x: 3400, y: 2100, label: 'Trụ Tín Hiệu Bờ Biển', interact: 'waypoint', wpId: 'wp_beach' },
      { type: 'fossil_skeleton', x: 1950, y: 2200, label: 'Hóa Thạch Cá Voi Cổ' }
    ],
    underwaterStructures: [{ type: 'sunken_ship', x: 3500, y: 3600, label: 'Xác Tàu Cổ Mắc Cạn' }],
    portals: [],
    creatures: ['dodo', 'coelacanth', 'giant_turtle', 'giant_beaver', 'pteranodon', 'parasaur', 'sarco']
  },
  tropical_islands: {
    id: 'tropical_islands', code: 'Z7', name: 'Quần Đảo Nhiệt Đới', terrainStyle: 'archipelago', scaleClass: 'grand', isOcean: true, canDive: true, isCave: false,
    width: 6600, height: 6000, targetPop: 46, subBiomes: ['Đảo San Hô', 'Vịnh Lặng', 'Đảo Bão'],
    mapPos: { x: 0.74, y: 0.79 },
    neighbors: { north: 'fresh_valley', south: null, east: 'coral_coast', west: 'beach' },
    bg: '#1c8db8', bgAlt: '#177da3', ditherA: '#28a3cf', ditherB: '#136b8c', pathColor: '#ebd498', waterColor: '#126e94',
    flora: ['palm', 'sakura'], elementBias: 'lightning', weatherBias: 'storm', recommendedLv: 22, wildLvMin: 60, wildLvMax: 180,
    structures: [
      { type: 'waypoint', x: 3300, y: 2500, label: 'Trụ Tín Hiệu Quần Đảo', interact: 'waypoint', wpId: 'wp_tropical_islands' },
      { type: 'abandoned_lab', x: 2100, y: 2950, label: 'Trạm Khí Tượng Đảo', interact: 'ruin_crate', ruinId: 'lab_tropical' }
    ],
    underwaterStructures: [{ type: 'sunken_city', x: 3200, y: 3100, label: 'Thành Phố Cổ Đắm' }],
    portals: [
      { x: 4850, y: 2100, target: 'cave_coral', tx: 600, ty: 900, label: 'Hang San Hô', cave: true }
    ],
    creatures: ['electric_ray', 'megalodon', 'giant_turtle', 'deinonychus', 'argentavis', 'pteranodon', 'spinosaurus']
  },
  deep_ocean: {
    id: 'deep_ocean', code: 'Z8', name: 'Vùng Biển Sâu Thẳm', terrainStyle: 'ocean', scaleClass: 'grand', isOcean: true, canDive: true, isCave: false,
    width: 7400, height: 6800, targetPop: 52, subBiomes: ['Thềm San Hô', 'Biển Sâu', 'Vực Thẳm'],
    mapPos: { x: 0.48, y: 0.86 },
    neighbors: { north: 'beach', south: null, east: 'abyssal_ocean', west: null },
    bg: '#10496b', bgAlt: '#0c3a57', ditherA: '#175a82', ditherB: '#082c42', pathColor: '#257091', waterColor: '#09344f',
    flora: ['rock'], elementBias: 'ice', weatherBias: 'storm', recommendedLv: 38, wildLvMin: 180, wildLvMax: 300,
    structures: [
      { type: 'waypoint', x: 3700, y: 1350, label: 'Phao Tín Hiệu Biển Sâu', interact: 'waypoint', wpId: 'wp_deep_ocean' }
    ],
    underwaterStructures: [{ type: 'abyss_temple', x: 3700, y: 4200, label: 'Đền Thờ San Hô Vực Thẳm', interact: 'kraken_altar' }],
    portals: [],
    creatures: ['megalodon', 'plesiosaur', 'tusoteuthis', 'electric_ray', 'sarco', 'mecha_megalodon', 'mecha_spino']
  },
  snow_peaks: {
    id: 'snow_peaks', code: 'Z9', name: 'Đỉnh Tuyết Vĩnh Cửu', terrainStyle: 'snow', scaleClass: 'grand', isCave: false,
    width: 6800, height: 6800, targetPop: 50, subBiomes: ['Rừng Thông Tuyết', 'Sườn Đèo Băng', 'Đỉnh Băng Giá'],
    mapPos: { x: 0.74, y: 0.21 },
    neighbors: { north: null, south: 'swamp', east: null, west: 'frost_foothills' },
    bg: '#bdd9ed', bgAlt: '#a8cbe3', ditherA: '#d9ecf7', ditherB: '#90b6d1', pathColor: '#e8f4fc', waterColor: '#2f82b8',
    flora: ['pine', 'sakura'], elementBias: 'ice', weatherBias: 'blizzard', recommendedLv: 36, wildLvMin: 180, wildLvMax: 300,
    structures: [
      { type: 'waypoint', x: 3400, y: 3400, label: 'Trụ Tín Hiệu Đỉnh Tuyết', interact: 'waypoint', wpId: 'wp_snow_peaks' },
      { type: 'abandoned_lab', x: 2350, y: 2950, label: 'Trạm Cực Quang Bỏ Hoang', interact: 'ruin_crate', ruinId: 'lab_snow' }
    ],
    portals: [
      { x: 4880, y: 1960, target: 'cave_ice', tx: 600, ty: 900, label: 'Hang Băng Tâm', cave: true }
    ],
    creatures: ['mammoth', 'woolly_rhino', 'cave_bear', 'sabertooth', 'elk', 'ice_wyvern', 'argentavis']
  },
  volcano_ash: {
    id: 'volcano_ash', code: 'Z10', name: 'Vùng Núi Lửa Tro Tàn', terrainStyle: 'volcano', scaleClass: 'grand', isCave: false,
    width: 6600, height: 6200, targetPop: 44, subBiomes: ['Vành Đai Tro', 'Sông Dung Nham', 'Miệng Núi Lửa'],
    mapPos: { x: 0.24, y: 0.21 },
    neighbors: { north: null, south: 'charred_canyon', east: 'rocky_mountains', west: 'sun_desert' },
    bg: '#4d3733', bgAlt: '#3e2b28', ditherA: '#634742', ditherB: '#2e1f1d', pathColor: '#73544b', waterColor: '#e04f16', isLava: true,
    flora: ['sulfur', 'autumn'], elementBias: 'fire', weatherBias: 'ash', recommendedLv: 46, wildLvMin: 180, wildLvMax: 300,
    structures: [
      { type: 'waypoint', x: 3400, y: 3200, label: 'Trụ Tín Hiệu Núi Lửa', interact: 'waypoint', wpId: 'wp_volcano_ash' },
      { type: 'fossil_skeleton', x: 4640, y: 2954, label: 'Xương Cổ Long Tro Tàn' }
    ],
    portals: [],
    creatures: ['lava_beetle', 'carno', 'allosaurus', 'trex', 'ankylosaurus', 'fire_drake', 'spinosaurus']
  },
  steel_ruins: {
    id: 'steel_ruins', code: 'Z11', name: 'Tàn Tích Kỷ Nguyên Thép', terrainStyle: 'ruins', scaleClass: 'grand', isCave: false,
    width: 7600, height: 7000, targetPop: 56, subBiomes: ['Bãi Phế Liệu', 'Vành Đai Lò Phản Ứng', 'Tàn Tích Cổ'],
    mapPos: { x: 0.24, y: 0.79 },
    neighbors: { north: 'redwood_steppe', south: null, east: 'beach', west: null },
    bg: '#4b5769', bgAlt: '#3f4959', ditherA: '#5f6f85', ditherB: '#323a47', pathColor: '#7a8ba3', waterColor: '#1d6f8a',
    flora: ['alloy', 'autumn'], elementBias: 'lightning', weatherBias: 'storm', recommendedLv: 58, wildLvMin: 180, wildLvMax: 300,
    structures: [
      { type: 'waypoint', x: 3800, y: 3500, label: 'Trụ Tín Hiệu Kỷ Nguyên Thép', interact: 'waypoint', wpId: 'wp_steel_ruins' },
      { type: 'broken_antenna', x: 2700, y: 2800, label: 'Tháp Ăng-ten Cổ' },
      { type: 'abandoned_lab', x: 4550, y: 2550, label: 'Xưởng Linh Kiện Bỏ Hoang', interact: 'ruin_crate', ruinId: 'lab_steel' }
    ],
    portals: [
      { x: 5620, y: 3120, target: 'cave_core', tx: 600, ty: 900, label: 'Hầm Lõi Thép', cave: true }
    ],
    creatures: ['chrono_raptor', 'aether_trike', 'mecha_stego', 'cyber_ptera', 'mecha_spino', 'aether_rex', 'recon_drone']
  },
  sky_islands: {
    id: 'sky_islands', code: 'SKY', name: 'Quần Đảo Bay Thiên Không', terrainStyle: 'sky', scaleClass: 'grand', isSky: true, isCave: false,
    width: 6400, height: 6000, targetPop: 44, subBiomes: ['Đảo Mây Đông', 'Đài Thiên Văn', 'Đỉnh Sét Tây'],
    mapPos: { x: 0.48, y: 0.07 },
    neighbors: { north: null, south: 'rocky_mountains', east: null, west: null },
    bg: '#4b8fe2', bgAlt: '#3b7acc', ditherA: '#64a5f2', ditherB: '#2d68bd', pathColor: '#f2e4c4', waterColor: '#8ec8ff',
    flora: ['sakura', 'willow'], elementBias: 'lightning', weatherBias: 'storm', recommendedLv: 50, wildLvMin: 180, wildLvMax: 300,
    structures: [
      { type: 'sky_observatory', x: 3200, y: 2600, label: 'Đài Thiên Văn Đảo Bay' },
      { type: 'waypoint', x: 3200, y: 3050, label: 'Trụ Tín Hiệu Đảo Bay', interact: 'waypoint', wpId: 'wp_sky_islands' },
      { type: 'abandoned_lab', x: 4150, y: 2600, label: 'Trạm Aether Trên Mây', interact: 'ruin_crate', ruinId: 'lab_sky' }
    ],
    portals: [],
    creatures: ['pteranodon', 'argentavis', 'quetzal', 'fire_drake', 'ice_wyvern', 'cyber_ptera', 'recon_drone']
  },
  // === v2.4.1: 5 ĐẠI KHU MỞ RỘNG (Z12–Z16) ===
  coral_coast: {
    id: 'coral_coast', code: 'Z12', name: 'Bờ Biển San Hô', terrainStyle: 'coral_coast', scaleClass: 'grand', isOcean: true, canDive: true, hasFish: true, isCave: false,
    width: 6200, height: 6000, targetPop: 44, subBiomes: ['Bãi Cát Trắng', 'Rạn San Hô Nông', 'Vịnh Vỏ Sò Cổ'],
    mapPos: { x: 0.89, y: 0.79 },
    neighbors: { north: 'great_river', south: 'abyssal_ocean', east: null, west: 'tropical_islands' },
    bg: '#f0e2be', bgAlt: '#dfcf9f', ditherA: '#faf0d4', ditherB: '#cbb682', pathColor: '#f7efd7', waterColor: '#1fb6cf',
    flora: ['palm', 'bamboo'], weatherBias: 'rain', recommendedLv: 16, wildLvMin: 15, wildLvMax: 120,
    desc: 'Bờ biển cát trắng rộng lớn với vũng san hô ngọc lam, rong biển rực rỡ và vỏ sò Ammonite cổ đại.',
    structures: [
      { type: 'waypoint', x: 2400, y: 1700, label: 'Trụ Tín Hiệu Bờ San Hô', interact: 'waypoint', wpId: 'wp_coral_coast' }
    ],
    portals: [],
    creatures: ['dodo', 'giant_turtle', 'pteranodon', 'sarco', 'coelacanth', 'megalodon', 'electric_ray', 'parasaur']
  },
  great_river: {
    id: 'great_river', code: 'Z13', name: 'Thung Lũng Sông Cổ', terrainStyle: 'river', scaleClass: 'grand', hasFish: true, canDive: true, isCave: false,
    width: 6200, height: 6000, targetPop: 46, subBiomes: ['Bãi Bồi Sỏi', 'Dòng Sông Lớn', 'Rừng Đước Cổ'],
    mapPos: { x: 0.89, y: 0.57 },
    neighbors: { north: null, south: 'coral_coast', east: null, west: 'fresh_valley' },
    bg: '#4b9c56', bgAlt: '#3f8749', ditherA: '#5eb568', ditherB: '#316e3a', pathColor: '#d1b57d', waterColor: '#1ea3bf',
    flora: ['willow', 'bamboo', 'pine'], weatherBias: 'rain', recommendedLv: 18, wildLvMin: 20, wildLvMax: 150,
    desc: 'Dòng sông cổ rộng lớn uốn lượn cắt ngang rừng rậm và bãi bồi cát sỏi — thiên đường của Spinosaurus & Therizinosaurus.',
    structures: [
      { type: 'waypoint', x: 2400, y: 1800, label: 'Trụ Tín Hiệu Sông Cổ', interact: 'waypoint', wpId: 'wp_great_river' }
    ],
    portals: [],
    creatures: ['spinosaurus', 'sarco', 'parasaur', 'triceratops', 'therizinosaurus', 'coelacanth', 'giant_beaver', 'giant_frog', 'brontosaurus']
  },
  abyssal_ocean: {
    id: 'abyssal_ocean', code: 'Z14', name: 'Đại Dương Sâu Thẳm', terrainStyle: 'abyssal_ocean', scaleClass: 'grand', isOcean: true, canDive: true, hasFish: true, isCave: false,
    width: 6400, height: 6200, targetPop: 48, subBiomes: ['Đảo Đá Nổi', 'Rãnh Vực Sâu', 'Nghĩa Địa Thủy Quái'],
    mapPos: { x: 0.89, y: 0.86 },
    neighbors: { north: 'coral_coast', south: null, east: null, west: 'deep_ocean' },
    bg: '#0d3f5e', bgAlt: '#092e47', ditherA: '#135178', ditherB: '#062033', pathColor: '#257091', waterColor: '#072a42',
    flora: ['rock'], elementBias: 'ice', weatherBias: 'storm', recommendedLv: 44, wildLvMin: 180, wildLvMax: 340,
    desc: 'Vùng biển khơi mênh mông với các đảo đá cô độc, rãnh vực thẳm và hóa thạch thủy quái khổng lồ.',
    structures: [
      { type: 'waypoint', x: 2600, y: 1900, label: 'Phao Đảo Đá Đại Dương', interact: 'waypoint', wpId: 'wp_abyssal_ocean' }
    ],
    portals: [
      { x: 4300, y: 2100, target: 'cave_abyss', tx: 1100, ty: 1520, label: 'Hang Biển Ngầm', cave: true }
    ],
    creatures: ['mosasaurus', 'megalodon', 'plesiosaur', 'tusoteuthis', 'coelacanth', 'electric_ray', 'roc', 'mecha_megalodon']
  },
  sun_desert: {
    id: 'sun_desert', code: 'Z15', name: 'Biển Cát Sa Mạc', terrainStyle: 'desert', scaleClass: 'grand', isCave: false,
    width: 6400, height: 6000, targetPop: 44, subBiomes: ['Cồn Cát Vàng', 'Ốc Đảo Xanh', 'Nghĩa Địa Hóa Thạch'],
    mapPos: { x: 0.09, y: 0.21 },
    neighbors: { north: null, south: 'red_canyon', east: 'volcano_ash', west: null },
    bg: '#e3be76', bgAlt: '#cfa860', ditherA: '#f2d394', ditherB: '#b8924d', pathColor: '#f5dfa8', waterColor: '#29a8b8',
    flora: ['palm'], elementBias: 'fire', recommendedLv: 34, wildLvMin: 90, wildLvMax: 260,
    desc: 'Biển cát mênh mông rải rác xương rồng, ốc đảo hiếm và nghĩa địa hóa thạch cổ — nơi cư ngụ của Roc, Phoenix & Cerberus.',
    structures: [
      { type: 'waypoint', x: 3200, y: 2800, label: 'Trụ Tín Hiệu Sa Mạc', interact: 'waypoint', wpId: 'wp_sun_desert' }
    ],
    portals: [],
    creatures: ['ankylosaurus', 'doedicurus', 'carno', 'raptor', 'emperor_scorp', 'terror_bird', 'roc', 'phoenix', 'cerberus', 'magma_wyvern']
  },
  red_canyon: {
    id: 'red_canyon', code: 'Z16', name: 'Hẻm Núi Đá Đỏ', terrainStyle: 'red_canyon', scaleClass: 'grand', isCave: false,
    width: 6400, height: 6200, targetPop: 48, subBiomes: ['Vách Đá Tầng', 'Đỉnh Rồng Lửa', 'Thung Lũng Tinh Thể'],
    mapPos: { x: 0.09, y: 0.57 },
    neighbors: { north: 'sun_desert', south: null, east: 'redwood_steppe', west: null },
    bg: '#b55c38', bgAlt: '#964a2b', ditherA: '#cc6f47', ditherB: '#783820', pathColor: '#d99e6c', waterColor: '#268fa8',
    flora: ['autumn', 'pine'], elementBias: 'fire', recommendedLv: 38, wildLvMin: 120, wildLvMax: 300,
    desc: 'Hẻm núi đá đỏ dựng đứng cao chót vót, giàu kim loại & tinh thể — lãnh địa của Griffin, Rock Drake, Crystal Drake & Giganotosaurus.',
    structures: [
      { type: 'waypoint', x: 2800, y: 3100, label: 'Trụ Tín Hiệu Hẻm Đá Đỏ', interact: 'waypoint', wpId: 'wp_red_canyon' }
    ],
    portals: [
      { x: 4200, y: 2200, target: 'cave_crystal', tx: 1100, ty: 1520, label: 'Hang Tinh Thể Ngầm', cave: true }
    ],
    creatures: ['griffin', 'rock_drake', 'crystal_drake', 'allosaurus', 'trex', 'brachiosaurus', 'giganotosaurus', 'ankylosaurus', 'doedicurus', 'argentavis']
  },
  // 8 Underground Caves (6 legacy + 2 new v2.4.1)
  cave_moss: { id: 'cave_moss', code: 'C1', name: 'Hang Rêu Cổ', terrainStyle: 'cave', isCave: true, width: 1400, height: 1100, targetPop: 10, mapPos: { x: 0.60, y: 0.28 }, bg: '#332e27', bgAlt: '#29251f', ditherA: '#423c32', ditherB: '#1f1c18', pathColor: '#6b5e4d', waterColor: '#246f80', flora: [], elementBias: 'poison', recommendedLv: 16, wildLvMin: 180, wildLvMax: 300, portals: [{ x: 600, y: 950, target: 'forest', tx: 4960, ty: 2360, label: 'Rời Hang Rêu Cổ' }], creatures: ['swamp_spider', 'compy', 'emperor_scorp'] },
  cave_poison: { id: 'cave_poison', code: 'C2', name: 'Hang Độc Chướng', terrainStyle: 'cave', isCave: true, width: 1400, height: 1100, targetPop: 10, mapPos: { x: 0.87, y: 0.37 }, bg: '#253328', bgAlt: '#1e2920', ditherA: '#314536', ditherB: '#161f18', pathColor: '#526b54', waterColor: '#3d8f4f', flora: [], elementBias: 'poison', recommendedLv: 28, wildLvMin: 180, wildLvMax: 300, portals: [{ x: 600, y: 950, target: 'swamp', tx: 4650, ty: 4020, label: 'Rời Hang Độc Chướng' }], creatures: ['swamp_spider', 'emperor_scorp', 'giant_frog'] },
  cave_mountain: { id: 'cave_mountain', code: 'C3', name: 'Hang Khoáng Sản', terrainStyle: 'cave', isCave: true, width: 1400, height: 1100, targetPop: 10, mapPos: { x: 0.36, y: 0.14 }, bg: '#3d3c3a', bgAlt: '#302f2d', ditherA: '#4f4e4b', ditherB: '#242322', pathColor: '#7a756c', waterColor: '#287a94', flora: ['alloy'], recommendedLv: 32, wildLvMin: 180, wildLvMax: 300, portals: [{ x: 560, y: 881, target: 'rocky_mountains', tx: 5100, ty: 3520, label: 'Rời Hang Khoáng Sản' }], creatures: ['cave_bear', 'ankylosaurus', 'emperor_scorp'] },
  cave_coral: { id: 'cave_coral', code: 'C4', name: 'Hang San Hô', terrainStyle: 'cave', isCave: true, width: 1400, height: 1100, targetPop: 10, mapPos: { x: 0.62, y: 0.75 }, bg: '#1b4759', bgAlt: '#153947', ditherA: '#245d73', ditherB: '#0f2b36', pathColor: '#4fa3b8', waterColor: '#136b8c', flora: [], elementBias: 'ice', recommendedLv: 30, wildLvMin: 180, wildLvMax: 300, portals: [{ x: 600, y: 950, target: 'tropical_islands', tx: 4850, ty: 2220, label: 'Rời Hang San Hô' }], creatures: ['electric_ray', 'megalodon', 'giant_turtle'] },
  cave_ice: { id: 'cave_ice', code: 'C5', name: 'Hang Băng Tâm', terrainStyle: 'cave', isCave: true, width: 1400, height: 1100, targetPop: 10, mapPos: { x: 0.87, y: 0.15 }, bg: '#233c52', bgAlt: '#1c3142', ditherA: '#2f4f6b', ditherB: '#152533', pathColor: '#6d9ab8', waterColor: '#1a6187', flora: [], elementBias: 'ice', recommendedLv: 40, wildLvMin: 180, wildLvMax: 300, portals: [{ x: 600, y: 950, target: 'snow_peaks', tx: 4880, ty: 2080, label: 'Rời Hang Băng Tâm' }], creatures: ['cave_bear', 'mammoth', 'woolly_rhino'] },
  cave_core: { id: 'cave_core', code: 'C6', name: 'Hầm Lõi Thép', terrainStyle: 'cave', isCave: true, width: 1400, height: 1100, targetPop: 10, mapPos: { x: 0.10, y: 0.85 }, bg: '#1b2838', bgAlt: '#141e2b', ditherA: '#273a52', ditherB: '#0f1721', pathColor: '#3c536e', waterColor: '#115d78', flora: ['alloy'], elementBias: 'lightning', recommendedLv: 62, wildLvMin: 180, wildLvMax: 300, portals: [{ x: 600, y: 950, target: 'steel_ruins', tx: 5620, ty: 3240, label: 'Rời Hầm Lõi Thép' }], creatures: ['chrono_raptor', 'aether_trike', 'aether_rex', 'mecha_stego'] },
  cave_crystal: {
    id: 'cave_crystal', code: 'C7', name: 'Hang Tinh Thể Ngầm', terrainStyle: 'cave_crystal', isCave: true,
    width: 2200, height: 1800, targetPop: 14, mapPos: { x: 0.06, y: 0.39 },
    bg: '#23203d', bgAlt: '#1b1830', ditherA: '#322d57', ditherB: '#131124', pathColor: '#564e85', waterColor: '#2a85b8',
    flora: ['alloy'], elementBias: 'lightning', recommendedLv: 42, wildLvMin: 180, wildLvMax: 340,
    desc: 'Hang tinh thể khổng lồ nhiều ngách với cụm pha lê xanh tím phát sáng và suối ngầm trong vắt.',
    structures: [
      { type: 'waypoint', x: 1100, y: 920, label: 'Trụ Tín Hiệu Hang Tinh Thể', interact: 'waypoint', wpId: 'wp_cave_crystal' }
    ],
    portals: [{ x: 1100, y: 1580, target: 'red_canyon', tx: 4200, ty: 2340, label: 'Rời Hang Tinh Thể Ngầm' }],
    creatures: ['crystal_drake', 'rock_drake', 'swamp_spider', 'emperor_scorp', 'cave_bear', 'dilo']
  },
  cave_abyss: {
    id: 'cave_abyss', code: 'C8', name: 'Hang Biển Ngầm', terrainStyle: 'cave_abyss', isCave: true, canDive: true, hasFish: true,
    width: 2200, height: 1800, targetPop: 14, mapPos: { x: 0.68, y: 0.92 },
    bg: '#10354a', bgAlt: '#0c2738', ditherA: '#174863', ditherB: '#081b26', pathColor: '#3a7b94', waterColor: '#0b4f6e',
    flora: [], elementBias: 'ice', recommendedLv: 46, wildLvMin: 190, wildLvMax: 360,
    desc: 'Hang đá ven đại dương ngập nước sâu với rong biển phát quang và kho báu thủy quái cổ đại.',
    structures: [
      { type: 'waypoint', x: 1100, y: 1320, label: 'Trụ Tín Hiệu Hang Biển Ngầm', interact: 'waypoint', wpId: 'wp_cave_abyss' }
    ],
    portals: [{ x: 1100, y: 1580, target: 'abyssal_ocean', tx: 4300, ty: 2240, label: 'Rời Hang Biển Ngầm' }],
    creatures: ['mosasaurus', 'megalodon', 'plesiosaur', 'sarco', 'coelacanth', 'electric_ray', 'tusoteuthis']
  }
};

window.KNG.CHEST_SPAWNS = [
  { zoneId: 'coastal_meadow', x: 680, y: 580, tier: 'bronze', seal: null, tribute: 0 },
  { zoneId: 'coastal_meadow', x: 1740, y: 1240, tier: 'bronze', seal: null, tribute: 0 },
  { zoneId: 'forest', x: 1850, y: 1900, tier: 'bronze', seal: null, tribute: 1 },
  { zoneId: 'forest', x: 4720, y: 2050, tier: 'silver', seal: 'seal_moc', tribute: 1 },
  { zoneId: 'cave_moss', x: 700, y: 240, tier: 'gold', seal: 'seal_moc', tribute: 1 },
  { zoneId: 'swamp', x: 3400, y: 3400, tier: 'silver', seal: 'seal_doc', tribute: 1 },
  { zoneId: 'cave_poison', x: 700, y: 240, tier: 'gold', seal: 'seal_doc', tribute: 1 },
  { zoneId: 'redwood_steppe', x: 1850, y: 1750, tier: 'silver', seal: 'seal_nham', tribute: 1 },
  { zoneId: 'cave_mountain', x: 700, y: 240, tier: 'gold', seal: 'seal_nham', tribute: 1 },
  { zoneId: 'deep_ocean', x: 3550, y: 4200, tier: 'gold', seal: 'seal_hai', tribute: 2 },
  { zoneId: 'cave_coral', x: 700, y: 240, tier: 'gold', seal: 'seal_hai', tribute: 1 },
  { zoneId: 'snow_peaks', x: 2150, y: 1950, tier: 'silver', seal: 'seal_bang', tribute: 1 },
  { zoneId: 'cave_ice', x: 700, y: 240, tier: 'gold', seal: 'seal_bang', tribute: 1 },
  { zoneId: 'volcano_ash', x: 4400, y: 4400, tier: 'gold', seal: 'seal_hoa', tribute: 1 },
  { zoneId: 'steel_ruins', x: 2250, y: 1920, tier: 'gold', seal: 'seal_hoa', tribute: 2 },
  { zoneId: 'cave_core', x: 700, y: 240, tier: 'gold', seal: 'seal_nham', tribute: 2 },
  { id: 'sky_islands_c', zoneId: 'sky_islands', x: 3200, y: 1550, tier: 'gold', seal: 'seal_bang', tribute: 2 },
  // v2.4.1 New Zones Chests
  { zoneId: 'coral_coast', x: 2000, y: 1600, tier: 'silver', seal: 'seal_hai', tribute: 1 },
  { zoneId: 'great_river', x: 2700, y: 1700, tier: 'silver', seal: 'seal_moc', tribute: 1 },
  { zoneId: 'abyssal_ocean', x: 2500, y: 1800, tier: 'gold', seal: 'seal_hai', tribute: 2 },
  { zoneId: 'sun_desert', x: 3600, y: 2600, tier: 'gold', seal: 'seal_hoa', tribute: 1 },
  { zoneId: 'red_canyon', x: 3100, y: 2900, tier: 'gold', seal: 'seal_nham', tribute: 2 },
  { zoneId: 'cave_crystal', x: 1100, y: 520, tier: 'gold', seal: 'seal_bang', tribute: 2 },
  { zoneId: 'cave_abyss', x: 1100, y: 1220, tier: 'gold', seal: 'seal_hai', tribute: 2 }
];

window.KNG.GIFTCODES = {
  TANTHU2026: { label: 'Gói Tân Thủ 2026', items: { wood: 20, stone: 20, fiber: 15, cooked_meat: 8, heal_potion: 3, bola: 4, tranq_dart: 12 }, gold: 250 },
  XAYNHA999: { label: 'Gói Xây Nhà', items: { wood: 40, stone: 40, fiber: 20, hide: 12, iron_ingot: 8, charcoal: 10 }, gold: 300 },
  THOSANPRO: { label: 'Gói Thợ Săn Pro', items: { ammo: 40, tranq_dart: 16, heal_potion: 4, prime_meat: 6, spyglass: 1 }, gold: 350 },
  KYNGUYENTHEP: { label: 'Gói Kỷ Nguyên Thép', items: { alloy: 8, chip: 5, optic_wire: 4, energy_core: 1, hacker_tool: 1 }, gold: 500 },
  SIEUQUANGTU: { label: 'Gói Siêu Quang Tử', items: { plasma_cell: 16, emp_cell: 10, element_crystal: 6, energy_core: 1 }, gold: 600 },
  THUANTHU88: { label: 'Gói Thuần Thú', items: { bola: 6, kibble_basic: 4, kibble_regular: 3, tranq_dart: 20, narcotic: 10, tame_booster: 1 }, gold: 350 },
  ANKYMOC: { label: 'Ấn Ký Mộc Linh', items: { seal_moc: 1, seal_doc: 1 }, gold: 250 },
  ANKYNHAM: { label: 'Ấn Ký Nham Hải', items: { seal_nham: 1, seal_hai: 1 }, gold: 250 },
  ANKYHOA: { label: 'Ấn Ký Băng Hỏa', items: { seal_bang: 1, seal_hoa: 1 }, gold: 250 },
  TRIEUHOIBOSS: { label: 'Cổ Vật Triệu Hồi', items: { boss_tribute: 2, heal_potion: 4, smoke_bomb: 4, protect_charm: 1 }, gold: 450 },
  VIPGITHUB: { label: 'Quà VIP GitHub Pages', items: { protect_charm: 1, element_crystal: 5, grappling_hook: 2, alloy: 8, cryopod: 1 }, exp: 1200, gold: 700 },
  DEVMASTER: { label: 'Quà Nhà Phát Triển', items: { energy_core: 2, alloy: 12, chip: 6, kibble_superior: 4, protect_charm: 2, boss_tribute: 2 }, exp: 2000, gold: 1000 }
};

window.KNG.CAMP_BUILDINGS = [
  { id: 'tent', name: 'Lều Chỉ Huy', icon: '⛺', maxLv: 10, desc: 'Hồi máu & thể lực nhanh hơn tại Doanh Trại (+10%/cấp).' },
  { id: 'forge', name: 'Lò Nung Nguyên Liệu', icon: '🔥', maxLv: 10, desc: 'Tăng tốc nung quặng/hợp kim (+15%/cấp) & thưởng tỉ lệ cường hóa/phẩm chất hiếm.' },
  { id: 'workbench', name: 'Bàn Chế Tạo Thủ Công', icon: '⚒', maxLv: 10, desc: 'Mở rộng cấp công thức & hoàn trả nguyên liệu thừa.' },
  { id: 'alchemy_table', name: 'Bàn Giả Kim & Cối Chày', icon: '⚗️', maxLv: 10, desc: 'Tăng tốc pha thuốc, thuốc mê & Kibble (+15%/cấp).' },
  { id: 'incubator', name: 'Lồng Ấp Trứng', icon: '🥚', maxLv: 10, desc: 'Rút ngắn thời gian ấp trứng (18s ở Lv.1 → 3s ở Lv.10).' },
  { id: 'vault', name: 'Rương Tổng', icon: '🧰', maxLv: 10, desc: 'Mở rộng sức chứa kho đồ (20 → 200 ô vật phẩm).' },
  { id: 'bio_hatchery', name: 'Lò Ấp Sinh Học & Lai Tạo', icon: '🧬', maxLv: 10, desc: 'Tăng tốc ấp trứng & trưởng thành (+15%/cấp), giữ ấm & tăng Imprint.' },
  { id: 'cryo_depot', name: 'Kho Đông Lạnh Cryo', icon: '❄️', maxLv: 10, desc: 'Chế/nhận Viên Nang Cryopod cất thú vào Balo, mở rộng kho thú dự phòng.' },
  { id: 'mecha_foundry', name: 'Xưởng Lõi Cơ Khí Aether', icon: '⚡', maxLv: 10, desc: 'Sửa chữa nhanh Thú Cơ Khí, rèn Đồ Lặn, EMP & Bản Vẽ Boss.' },
  { id: 'beacon_tower', name: 'Tháp Radar & Dịch Chuyển', icon: '🗼', maxLv: 10, desc: 'Quét thú Lv.280+/Tinh Anh & Dịch chuyển 2 chiều tới Trụ Tín Hiệu.' }
];

window.KNG.FIELD_DEPLOYABLES = [
  { id: 'campfire', name: 'Lửa Trại', icon: '🔥', cost: { wood: 3, stone: 2 }, interact: 'campfire', heals: true, desc: 'Nấu thịt, giữ ấm & hồi máu nhẹ xung quanh' },
  { id: 'field_smelter', name: 'Lò Nung Dã Chiến', icon: '🔥', cost: { stone: 18, flint: 8, wood: 10 }, interact: 'smelter', desc: 'Đặt lò nung ngoài trời để nung Sắt, Than Củi & Hợp Kim tại căn cứ phụ' },
  { id: 'field_workbench', name: 'Bàn Chế Tạo Dã Chiến', icon: '⚒️', cost: { wood: 16, stone: 10, hide: 6, fiber: 8 }, interact: 'craft_workbench', desc: 'Đặt bàn chế tạo công cụ, vũ khí cận chiến, giáp & yên cơ bản tại căn cứ phụ' },
  { id: 'field_mortar', name: 'Cối Chày Dã Chiến', icon: '⚗️', cost: { stone: 14, wood: 6, hide: 4 }, interact: 'craft_alchemy', desc: 'Đặt cối chày giả kim để pha Thuốc Hồi Máu, Thuốc Mê, Đạn Mê & Kibble' },
  { id: 'dino_gate', name: 'Cổng Bẫy Khủng Long', icon: '⛩', cost: { wood: 8, stone: 6 }, dinoGate: true, desc: 'Giữ chân thú hoang trong 12 giây để bắn thuốc mê' },
  { id: 'field_bed', name: 'Giường Dã Chiến', icon: '🛏️', cost: { wood: 10, fiber: 12, hide: 6 }, interact: 'field_bed', desc: 'Đặt điểm hồi sinh di động tại khu vực hiện tại' },
  { id: 'field_chest', name: 'Rương Gỗ Dã Chiến', icon: '📦', cost: { wood: 14, stone: 4, fiber: 4 }, interact: 'field_chest', desc: 'Cất giữ đồ tạm gần mỏ quặng hoặc cửa hang' },
  { id: 'spike_wall', name: 'Hàng Rào Gai', icon: '🪵', cost: { wood: 12, stone: 6, flint: 4 }, interact: 'spike_wall', desc: 'Tường bẫy cản đường & gây sát thương gai cho thú hoang' },
  { id: 'standing_torch', name: 'Đuốc Đứng', icon: '🔥', cost: { wood: 6, stone: 4, fiber: 4 }, interact: 'standing_torch', desc: 'Thắp sáng vùng rộng ban đêm/hang động và giữ ấm' }
];