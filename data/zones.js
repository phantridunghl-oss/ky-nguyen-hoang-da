window.KNG = window.KNG || {};

window.KNG.ZONE_SIZE = 5000;
window.KNG.TILE_SIZE = 64;
window.KNG.BORDER_MARGIN = 350;
window.KNG.getBorderMargin = function(zone) {
  return !zone ? 350 : zone.isCave ? 120 : zone.id === 'camp' ? 200 : 350;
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
  { id: 'gate_swamp_forest', zoneId: 'swamp', x: 2500, y: 1200, name: 'Cổng Phong Ấn Mộc Độc', seals: ['seal_moc', 'seal_doc'], requireTribute: true, bossId: 'boss_arachne', color: '#94ff42' },
  { id: 'gate_snow_coast', zoneId: 'snow_peaks', x: 2500, y: 1180, name: 'Cổng Phong Ấn Băng Hải', seals: ['seal_hai', 'seal_bang'], requireTribute: true, bossId: 'boss_wendigo', color: '#4ee6ff' },
  { id: 'gate_volcano_steel', zoneId: 'steel_ruins', x: 2500, y: 1220, name: 'Cổng Phong Ấn Hỏa Thép', seals: ['seal_nham', 'seal_hoa'], requireTribute: true, bossId: 'boss_ignis_rex', ultimateBossId: 'boss_chronos_prime', ultimateSeals: ['seal_moc', 'seal_doc', 'seal_nham', 'seal_hai', 'seal_bang', 'seal_hoa'], color: '#ff9a36' }
];

// Central Hunter's Camp (2200x2200, 4-way cardinal portals) + 12 Organic 5000x5000 Zones + 6 Caves
window.KNG.ZONES = {
  camp: {
    id: 'camp', code: 'CAMP', name: 'Doanh Trại Thợ Săn', terrainStyle: 'camp', isCave: false,
    width: 2200, height: 2200, mapPos: { x: 0.50, y: 0.50 },
    bg: '#4e9144', bgAlt: '#42803a', ditherA: '#5ba14f', ditherB: '#3a7033',
    pathColor: '#c9a36f', waterColor: '#2596be', flora: ['pine', 'sakura', 'autumn', 'willow'],
    safeZone: true, recommendedLv: 1, spawnX: 1100, spawnY: 1100,
    structures: [
      { type: 'stone_gate', x: 1100, y: 1970, label: 'Cổng Nam — Bờ Biển' },
      { type: 'tent', x: 820, y: 940, label: 'Lều Chỉ Huy', interact: 'camp', campId: 'tent' },
      { type: 'vault', x: 1380, y: 920, label: 'Rương Tổng', interact: 'vault', campId: 'vault' },
      { type: 'workbench', x: 820, y: 1260, label: 'Bàn Chế Tạo', interact: 'craft', campId: 'workbench' },
      { type: 'forge', x: 1380, y: 1260, label: 'Lò Rèn Cổ', interact: 'craft', campId: 'forge' },
      { type: 'incubator', x: 1100, y: 840, label: 'Lồng Ấp Trứng', interact: 'campfire', campId: 'incubator' },
      { type: 'campfire', x: 1100, y: 1020, label: 'Lửa Trại Chính', interact: 'campfire' },
      { type: 'hero_pedestal', x: 940, y: 1060, label: 'Đài Chuyển Chức Tướng', interact: 'heroes' },
      { type: 'teleporter', x: 1260, y: 1060, label: 'Trạm Dịch Chuyển (12 Khu)', interact: 'teleporter' },
      { type: 'enhancer', x: 1100, y: 1300, label: 'Bàn Nâng Cấp Chỉ Số', interact: 'enhance' }
    ],
    portals: [
      { x: 1100, y: 230, target: 'forest', tx: 2500, ty: 4540, label: 'Bắc: Rừng Rậm Nguyên Sinh' },
      { x: 1970, y: 1100, target: 'fresh_valley', tx: 460, ty: 2500, label: 'Đông: Thung Lũng Hồ' },
      { x: 230, y: 1100, target: 'redwood_steppe', tx: 4540, ty: 2500, label: 'Tây: Thảo Nguyên Đá Đỏ' },
      { x: 1100, y: 1970, target: 'beach', tx: 2500, ty: 460, label: 'Nam: Bờ Biển Cát Vàng' }
    ],
    creatures: []
  },
  forest: {
    id: 'forest', code: 'Z1', name: 'Rừng Rậm Nguyên Sinh', terrainStyle: 'valley', isCave: false,
    width: 5000, height: 5000, mapPos: { x: 0.50, y: 0.30 },
    bg: '#4b9442', bgAlt: '#3f8237', ditherA: '#5ba851', ditherB: '#336b2c', pathColor: '#c9a36f', waterColor: '#24a5cc',
    flora: ['pine', 'sakura', 'autumn', 'bamboo'], recommendedLv: 1, wildLvMin: 5, wildLvMax: 80,
    portals: [
      { x: 2500, y: 4620, target: 'camp', tx: 1100, ty: 310, label: 'Nam: Doanh Trại' },
      { x: 4620, y: 2500, target: 'swamp', tx: 460, ty: 2500, label: 'Đông: Đầm Lầy Độc' },
      { x: 2500, y: 380, target: 'rocky_mountains', tx: 2500, ty: 4540, label: 'Bắc: Dãy Núi Đá' },
      { x: 380, y: 2500, target: 'redwood_steppe', tx: 4540, ty: 1500, label: 'Tây: Thảo Nguyên Đá Đỏ' },
      { x: 3560, y: 1700, target: 'cave_moss', tx: 600, ty: 900, label: 'Hang Rêu Cổ', cave: true }
    ],
    creatures: ['dodo', 'compy', 'dilo', 'parasaur', 'pachy', 'triceratops', 'raptor', 'elk', 'pteranodon']
  },
  fresh_valley: {
    id: 'fresh_valley', code: 'Z2', name: 'Thung Lũng Hồ Nước Ngọt', terrainStyle: 'lake', hasFish: true, isCave: false,
    width: 5000, height: 5000, mapPos: { x: 0.70, y: 0.50 },
    bg: '#4fa357', bgAlt: '#438f4a', ditherA: '#62b86a', ditherB: '#36783d', pathColor: '#d1b57d', waterColor: '#25b5d9',
    flora: ['willow', 'bamboo', 'sakura', 'pine'], recommendedLv: 6, wildLvMin: 5, wildLvMax: 80,
    portals: [
      { x: 380, y: 2500, target: 'camp', tx: 1890, ty: 1100, label: 'Tây: Doanh Trại' },
      { x: 2500, y: 380, target: 'swamp', tx: 2500, ty: 4540, label: 'Bắc: Đầm Lầy Độc' },
      { x: 2500, y: 4620, target: 'beach', tx: 4200, ty: 1100, label: 'Nam: Bờ Biển Cát Vàng' }
    ],
    creatures: ['coelacanth', 'giant_beaver', 'giant_frog', 'giant_turtle', 'parasaur', 'stego', 'deinonychus', 'argentavis']
  },
  swamp: {
    id: 'swamp', code: 'Z3', name: 'Đầm Lầy Độc Chướng', terrainStyle: 'swamp', isCave: false,
    width: 5000, height: 5000, mapPos: { x: 0.74, y: 0.30 },
    bg: '#3f7d49', bgAlt: '#33693c', ditherA: '#4e9157', ditherB: '#285430', pathColor: '#8d8258', waterColor: '#1f8a8e',
    flora: ['willow', 'bamboo', 'pine'], elementBias: 'poison', recommendedLv: 14, wildLvMin: 60, wildLvMax: 180,
    portals: [
      { x: 380, y: 2500, target: 'forest', tx: 4540, ty: 2500, label: 'Tây: Rừng Rậm' },
      { x: 2500, y: 4620, target: 'fresh_valley', tx: 2500, ty: 460, label: 'Nam: Thung Lũng Hồ' },
      { x: 2500, y: 380, target: 'snow_peaks', tx: 4100, ty: 3800, label: 'Bắc: Đỉnh Tuyết' },
      { x: 3700, y: 2200, target: 'cave_poison', tx: 600, ty: 900, label: 'Hang Độc Chướng', cave: true }
    ],
    creatures: ['giant_frog', 'swamp_spider', 'sarco', 'spinosaurus', 'emperor_scorp', 'terror_bird', 'electric_ray']
  },
  redwood_steppe: {
    id: 'redwood_steppe', code: 'Z4', name: 'Thảo Nguyên Đá Đỏ', terrainStyle: 'canyon', isCave: false,
    width: 5000, height: 5000, mapPos: { x: 0.30, y: 0.50 },
    bg: '#b86c39', bgAlt: '#9e592d', ditherA: '#cf7f46', ditherB: '#854923', pathColor: '#d9a870', waterColor: '#2596b8',
    flora: ['autumn', 'sakura', 'pine'], elementBias: 'fire', recommendedLv: 20, wildLvMin: 60, wildLvMax: 180,
    portals: [
      { x: 4620, y: 2500, target: 'camp', tx: 310, ty: 1100, label: 'Đông: Doanh Trại' },
      { x: 4620, y: 1200, target: 'forest', tx: 460, ty: 2500, label: 'Đông Bắc: Rừng Rậm' },
      { x: 380, y: 2500, target: 'volcano_ash', tx: 4540, ty: 2500, label: 'Tây: Núi Lửa Tro Tàn' },
      { x: 380, y: 3900, target: 'steel_ruins', tx: 4540, ty: 1400, label: 'Tây Nam: Tàn Tích Thép' }
    ],
    creatures: ['sabertooth', 'carno', 'allosaurus', 'ankylosaurus', 'trex', 'triceratops', 'terror_bird', 'emperor_scorp']
  },
  rocky_mountains: {
    id: 'rocky_mountains', code: 'Z5', name: 'Dãy Núi Đá Hiểm Trở', terrainStyle: 'mountain', isCave: false,
    width: 5000, height: 5000, mapPos: { x: 0.50, y: 0.14 },
    bg: '#7d838c', bgAlt: '#6c727a', ditherA: '#9298a1', ditherB: '#595e66', pathColor: '#b5afa2', waterColor: '#2c8db0',
    flora: ['pine', 'autumn'], elementBias: 'lightning', recommendedLv: 28, wildLvMin: 60, wildLvMax: 180,
    portals: [
      { x: 2500, y: 4620, target: 'forest', tx: 2500, ty: 460, label: 'Nam: Rừng Rậm' },
      { x: 4620, y: 1800, target: 'snow_peaks', tx: 460, ty: 2500, label: 'Đông: Đỉnh Tuyết Vĩnh Cửu' },
      { x: 380, y: 1800, target: 'sky_islands', tx: 2500, ty: 4400, label: 'Cổng Bay: Quần Đảo Bay', sky: true },
      { x: 3500, y: 3200, target: 'cave_mountain', tx: 600, ty: 900, label: 'Hang Khoáng Sản', cave: true }
    ],
    creatures: ['ankylosaurus', 'stego', 'allosaurus', 'cave_bear', 'woolly_rhino', 'argentavis', 'quetzal', 'sabertooth']
  },
  beach: {
    id: 'beach', code: 'Z6', name: 'Bờ Biển Cát Vàng', terrainStyle: 'beach', isOcean: true, isCave: false,
    width: 5000, height: 5000, mapPos: { x: 0.50, y: 0.72 },
    bg: '#e6cf95', bgAlt: '#d6be82', ditherA: '#f2dea8', ditherB: '#c4ab70', pathColor: '#f5e8c4', waterColor: '#1d9bc2',
    flora: ['palm', 'bamboo'], recommendedLv: 10, wildLvMin: 5, wildLvMax: 80,
    portals: [
      { x: 2500, y: 380, target: 'camp', tx: 1100, ty: 1890, label: 'Bắc: Doanh Trại' },
      { x: 4500, y: 900, target: 'fresh_valley', tx: 2500, ty: 4540, label: 'Đông Bắc: Thung Lũng Hồ' },
      { x: 4620, y: 3100, target: 'tropical_islands', tx: 460, ty: 2500, label: 'Đông Nam: Quần Đảo Nhiệt Đới' },
      { x: 2500, y: 4620, target: 'deep_ocean', tx: 2500, ty: 460, label: 'Nam: Vùng Biển Sâu Thẳm' }
    ],
    creatures: ['dodo', 'coelacanth', 'giant_turtle', 'giant_beaver', 'pteranodon', 'parasaur', 'sarco']
  },
  tropical_islands: {
    id: 'tropical_islands', code: 'Z7', name: 'Quần Đảo Nhiệt Đới', terrainStyle: 'archipelago', isOcean: true, isCave: false,
    width: 5000, height: 5000, mapPos: { x: 0.74, y: 0.78 },
    bg: '#1c8db8', bgAlt: '#177da3', ditherA: '#28a3cf', ditherB: '#136b8c', pathColor: '#ebd498', waterColor: '#126e94',
    flora: ['palm', 'sakura'], elementBias: 'lightning', recommendedLv: 22, wildLvMin: 60, wildLvMax: 180,
    portals: [
      { x: 380, y: 2500, target: 'beach', tx: 4540, ty: 3100, label: 'Tây: Bờ Biển Cát Vàng' },
      { x: 380, y: 4100, target: 'deep_ocean', tx: 4540, ty: 2500, label: 'Nam: Biển Sâu Thẳm' },
      { x: 3700, y: 1800, target: 'cave_coral', tx: 600, ty: 900, label: 'Hang San Hô', cave: true }
    ],
    creatures: ['electric_ray', 'megalodon', 'giant_turtle', 'deinonychus', 'argentavis', 'pteranodon', 'spinosaurus']
  },
  deep_ocean: {
    id: 'deep_ocean', code: 'Z8', name: 'Vùng Biển Sâu Thẳm', terrainStyle: 'ocean', isOcean: true, isCave: false,
    width: 5000, height: 5000, mapPos: { x: 0.50, y: 0.90 },
    bg: '#10496b', bgAlt: '#0c3a57', ditherA: '#175a82', ditherB: '#082c42', pathColor: '#257091', waterColor: '#09344f',
    flora: ['rock'], elementBias: 'ice', recommendedLv: 38, wildLvMin: 180, wildLvMax: 300,
    portals: [
      { x: 2500, y: 380, target: 'beach', tx: 2500, ty: 4540, label: 'Bắc: Bờ Biển Cát Vàng' },
      { x: 4620, y: 2500, target: 'tropical_islands', tx: 460, ty: 4100, label: 'Đông: Quần Đảo Nhiệt Đới' },
      { x: 380, y: 2500, target: 'steel_ruins', tx: 4540, ty: 4100, label: 'Tây: Tàn Tích Thép' }
    ],
    creatures: ['megalodon', 'plesiosaur', 'tusoteuthis', 'electric_ray', 'sarco', 'mecha_megalodon', 'mecha_spino']
  },
  snow_peaks: {
    id: 'snow_peaks', code: 'Z9', name: 'Đỉnh Tuyết Vĩnh Cửu', terrainStyle: 'snow', isCave: false,
    width: 5000, height: 5000, mapPos: { x: 0.74, y: 0.14 },
    bg: '#bdd9ed', bgAlt: '#a8cbe3', ditherA: '#d9ecf7', ditherB: '#90b6d1', pathColor: '#e8f4fc', waterColor: '#2f82b8',
    flora: ['pine', 'sakura'], elementBias: 'ice', recommendedLv: 36, wildLvMin: 180, wildLvMax: 300,
    portals: [
      { x: 380, y: 2500, target: 'rocky_mountains', tx: 4540, ty: 1800, label: 'Tây: Dãy Núi Đá' },
      { x: 3900, y: 4620, target: 'swamp', tx: 2500, ty: 460, label: 'Nam: Đầm Lầy Độc' },
      { x: 3600, y: 1500, target: 'cave_ice', tx: 600, ty: 900, label: 'Hang Băng Tâm', cave: true }
    ],
    creatures: ['mammoth', 'woolly_rhino', 'cave_bear', 'sabertooth', 'elk', 'ice_wyvern', 'argentavis']
  },
  volcano_ash: {
    id: 'volcano_ash', code: 'Z10', name: 'Vùng Núi Lửa Tro Tàn', terrainStyle: 'volcano', isCave: false,
    width: 5000, height: 5000, mapPos: { x: 0.12, y: 0.44 },
    bg: '#4d3733', bgAlt: '#3e2b28', ditherA: '#634742', ditherB: '#2e1f1d', pathColor: '#73544b', waterColor: '#e04f16', isLava: true,
    flora: ['sulfur', 'autumn'], elementBias: 'fire', recommendedLv: 46, wildLvMin: 180, wildLvMax: 300,
    portals: [
      { x: 4620, y: 2500, target: 'redwood_steppe', tx: 460, ty: 2500, label: 'Đông: Thảo Nguyên Đá Đỏ' },
      { x: 2500, y: 4620, target: 'steel_ruins', tx: 2500, ty: 460, label: 'Nam: Tàn Tích Thép' }
    ],
    creatures: ['lava_beetle', 'carno', 'allosaurus', 'trex', 'ankylosaurus', 'fire_drake', 'spinosaurus']
  },
  steel_ruins: {
    id: 'steel_ruins', code: 'Z11', name: 'Tàn Tích Kỷ Nguyên Thép', terrainStyle: 'ruins', isCave: false,
    width: 5000, height: 5000, mapPos: { x: 0.18, y: 0.72 },
    bg: '#4b5769', bgAlt: '#3f4959', ditherA: '#5f6f85', ditherB: '#323a47', pathColor: '#7a8ba3', waterColor: '#1d6f8a',
    flora: ['alloy', 'autumn'], elementBias: 'lightning', recommendedLv: 58, wildLvMin: 180, wildLvMax: 300,
    portals: [
      { x: 2500, y: 380, target: 'volcano_ash', tx: 2500, ty: 4540, label: 'Bắc: Núi Lửa Tro Tàn' },
      { x: 4620, y: 1400, target: 'redwood_steppe', tx: 460, ty: 3900, label: 'Đông Bắc: Thảo Nguyên' },
      { x: 4620, y: 4100, target: 'deep_ocean', tx: 460, ty: 2500, label: 'Đông Nam: Biển Sâu' },
      { x: 3700, y: 2200, target: 'cave_core', tx: 600, ty: 900, label: 'Hầm Lõi Thép', cave: true }
    ],
    creatures: ['chrono_raptor', 'aether_trike', 'mecha_stego', 'cyber_ptera', 'mecha_spino', 'aether_rex', 'recon_drone']
  },
  sky_islands: {
    id: 'sky_islands', code: 'SKY', name: 'Quần Đảo Bay Thiên Không', terrainStyle: 'sky', isSky: true, isCave: false,
    width: 5000, height: 5000, mapPos: { x: 0.24, y: 0.14 },
    bg: '#4b8fe2', bgAlt: '#3b7acc', ditherA: '#64a5f2', ditherB: '#2d68bd', pathColor: '#f2e4c4', waterColor: '#8ec8ff',
    flora: ['sakura', 'willow'], elementBias: 'lightning', recommendedLv: 50, wildLvMin: 180, wildLvMax: 300,
    portals: [
      { x: 2500, y: 4520, target: 'rocky_mountains', tx: 460, ty: 1800, label: 'Xuống Dãy Núi Đá' },
      { x: 2500, y: 2500, target: 'camp', tx: 1100, ty: 1100, label: 'Về Doanh Trại' }
    ],
    creatures: ['pteranodon', 'argentavis', 'quetzal', 'fire_drake', 'ice_wyvern', 'cyber_ptera', 'recon_drone']
  },
  // 6 Underground Caves
  cave_moss: { id: 'cave_moss', code: 'C1', name: 'Hang Rêu Cổ', terrainStyle: 'cave', isCave: true, width: 1400, height: 1100, mapPos: { x: 0.56, y: 0.25 }, bg: '#332e27', bgAlt: '#29251f', ditherA: '#423c32', ditherB: '#1f1c18', pathColor: '#6b5e4d', waterColor: '#246f80', flora: [], elementBias: 'poison', recommendedLv: 16, wildLvMin: 180, wildLvMax: 300, portals: [{ x: 600, y: 950, target: 'forest', tx: 3560, ty: 1820, label: 'Rời Hang Rêu Cổ' }], creatures: ['swamp_spider', 'compy', 'emperor_scorp'] },
  cave_poison: { id: 'cave_poison', code: 'C2', name: 'Hang Độc Chướng', terrainStyle: 'cave', isCave: true, width: 1400, height: 1100, mapPos: { x: 0.84, y: 0.30 }, bg: '#253328', bgAlt: '#1e2920', ditherA: '#314536', ditherB: '#161f18', pathColor: '#526b54', waterColor: '#3d8f4f', flora: [], elementBias: 'poison', recommendedLv: 28, wildLvMin: 180, wildLvMax: 300, portals: [{ x: 600, y: 950, target: 'swamp', tx: 3700, ty: 2320, label: 'Rời Hang Độc Chướng' }], creatures: ['swamp_spider', 'emperor_scorp', 'giant_frog'] },
  cave_mountain: { id: 'cave_mountain', code: 'C3', name: 'Hang Khoáng Sản', terrainStyle: 'cave', isCave: true, width: 1400, height: 1100, mapPos: { x: 0.58, y: 0.09 }, bg: '#3d3c3a', bgAlt: '#302f2d', ditherA: '#4f4e4b', ditherB: '#242322', pathColor: '#7a756c', waterColor: '#287a94', flora: ['alloy'], recommendedLv: 32, wildLvMin: 180, wildLvMax: 300, portals: [{ x: 600, y: 950, target: 'rocky_mountains', tx: 3500, ty: 3320, label: 'Rời Hang Khoáng Sản' }], creatures: ['cave_bear', 'ankylosaurus', 'emperor_scorp'] },
  cave_coral: { id: 'cave_coral', code: 'C4', name: 'Hang San Hô', terrainStyle: 'cave', isCave: true, width: 1400, height: 1100, mapPos: { x: 0.85, y: 0.78 }, bg: '#1b4759', bgAlt: '#153947', ditherA: '#245d73', ditherB: '#0f2b36', pathColor: '#4fa3b8', waterColor: '#136b8c', flora: [], elementBias: 'ice', recommendedLv: 30, wildLvMin: 180, wildLvMax: 300, portals: [{ x: 600, y: 950, target: 'tropical_islands', tx: 3700, ty: 1920, label: 'Rời Hang San Hô' }], creatures: ['electric_ray', 'megalodon', 'giant_turtle'] },
  cave_ice: { id: 'cave_ice', code: 'C5', name: 'Hang Băng Tâm', terrainStyle: 'cave', isCave: true, width: 1400, height: 1100, mapPos: { x: 0.85, y: 0.12 }, bg: '#233c52', bgAlt: '#1c3142', ditherA: '#2f4f6b', ditherB: '#152533', pathColor: '#6d9ab8', waterColor: '#1a6187', flora: [], elementBias: 'ice', recommendedLv: 40, wildLvMin: 180, wildLvMax: 300, portals: [{ x: 600, y: 950, target: 'snow_peaks', tx: 3600, ty: 1620, label: 'Rời Hang Băng Tâm' }], creatures: ['cave_bear', 'mammoth', 'woolly_rhino'] },
  cave_core: { id: 'cave_core', code: 'C6', name: 'Hầm Lõi Thép', terrainStyle: 'cave', isCave: true, width: 1400, height: 1100, mapPos: { x: 0.12, y: 0.84 }, bg: '#1b2838', bgAlt: '#141e2b', ditherA: '#273a52', ditherB: '#0f1721', pathColor: '#3c536e', waterColor: '#115d78', flora: ['alloy'], elementBias: 'lightning', recommendedLv: 62, wildLvMin: 180, wildLvMax: 300, portals: [{ x: 600, y: 950, target: 'steel_ruins', tx: 3700, ty: 2320, label: 'Rời Hầm Lõi Thép' }], creatures: ['chrono_raptor', 'aether_trike', 'aether_rex', 'mecha_stego'] }
};

window.KNG.CHEST_SPAWNS = [
  { zoneId: 'forest', x: 1400, y: 1500, tier: 'bronze', seal: null, tribute: 1 },
  { zoneId: 'forest', x: 3400, y: 1600, tier: 'silver', seal: 'seal_moc', tribute: 1 },
  { zoneId: 'cave_moss', x: 700, y: 240, tier: 'gold', seal: 'seal_moc', tribute: 1 },
  { zoneId: 'swamp', x: 3400, y: 2800, tier: 'silver', seal: 'seal_doc', tribute: 1 },
  { zoneId: 'cave_poison', x: 700, y: 240, tier: 'gold', seal: 'seal_doc', tribute: 1 },
  { zoneId: 'redwood_steppe', x: 1400, y: 1400, tier: 'silver', seal: 'seal_nham', tribute: 1 },
  { zoneId: 'cave_mountain', x: 700, y: 240, tier: 'gold', seal: 'seal_nham', tribute: 1 },
  { zoneId: 'deep_ocean', x: 2500, y: 2500, tier: 'gold', seal: 'seal_hai', tribute: 2 },
  { zoneId: 'cave_coral', x: 700, y: 240, tier: 'gold', seal: 'seal_hai', tribute: 1 },
  { zoneId: 'snow_peaks', x: 1600, y: 1500, tier: 'silver', seal: 'seal_bang', tribute: 1 },
  { zoneId: 'cave_ice', x: 700, y: 240, tier: 'gold', seal: 'seal_bang', tribute: 1 },
  { zoneId: 'volcano_ash', x: 1800, y: 3100, tier: 'gold', seal: 'seal_hoa', tribute: 1 },
  { zoneId: 'steel_ruins', x: 1500, y: 1400, tier: 'gold', seal: 'seal_hoa', tribute: 2 },
  { zoneId: 'cave_core', x: 700, y: 240, tier: 'gold', seal: 'seal_nham', tribute: 2 },
  { zoneId: 'sky_islands', x: 2500, y: 1200, tier: 'gold', seal: 'seal_bang', tribute: 2 }
];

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

window.KNG.CAMP_BUILDINGS = [
  { id: 'tent', name: 'Lều Chỉ Huy', icon: '⛺', maxLv: 10, desc: 'Hồi máu & thể lực nhanh hơn tại Doanh Trại (+10%/cấp).' },
  { id: 'forge', name: 'Lò Rèn Cổ', icon: '🔥', maxLv: 10, desc: 'Tăng tỉ lệ rèn trang bị phẩm chất hiếm & siêu cấp.' },
  { id: 'workbench', name: 'Bàn Chế Tạo', icon: '⚒', maxLv: 10, desc: 'Mở rộng cấp công thức & hoàn trả nguyên liệu thừa.' },
  { id: 'incubator', name: 'Lồng Ấp Trứng', icon: '🥚', maxLv: 10, desc: 'Rút ngắn thời gian ấp trứng (18s ở Lv.1 → 3s ở Lv.10).' },
  { id: 'vault', name: 'Rương Tổng', icon: '🧰', maxLv: 10, desc: 'Mở rộng sức chứa kho đồ (20 → 200 ô vật phẩm).' }
];

window.KNG.FIELD_DEPLOYABLES = [
  { id: 'campfire', name: 'Lửa Trại', icon: '🔥', cost: { wood: 3, stone: 2 }, interact: 'campfire', heals: true },
  { id: 'dino_gate', name: 'Cổng Bẫy Khủng Long', icon: '⛩', cost: { wood: 8, stone: 6 }, dinoGate: true }
];
