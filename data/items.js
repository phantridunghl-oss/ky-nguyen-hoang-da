window.KNG = window.KNG || {};

window.KNG.ITEMS = {
  // Core Harvestable Materials
  wood: { name: 'Gỗ', icon: '🪵', type: 'mat' },
  stone: { name: 'Đá', icon: '🪨', type: 'mat' },
  hide: { name: 'Da Thú', icon: '🧶', type: 'mat' },
  bone: { name: 'Xương Cổ', icon: '🦴', type: 'mat' },
  feather: { name: 'Lông Vũ', icon: '🪶', type: 'mat' },
  chitin: { name: 'Vỏ Cứng', icon: '🐚', type: 'mat' },
  alloy: { name: 'Hợp Kim Sắt', icon: '🔩', type: 'mat' },
  tech_scrap: { name: 'Linh Kiện Thép', icon: '⚙️', type: 'mat' },
  energy_core: { name: 'Lõi Năng Lượng', icon: '🔋', type: 'mat' },
  element_crystal: { name: 'Tinh Thể Nguyên Tố', icon: '💎', type: 'mat' },
  // Streamlined Foods (NO spoilage, NO water/fridge needed)
  berry: { name: 'Quả Dại', icon: '🍒', type: 'food', heal: 12, foodRestore: 14, tamePower: 22, effKeep: 0.72 },
  meat: { name: 'Thịt Sống', icon: '🥩', type: 'food', heal: 18, foodRestore: 20, tamePower: 28, effKeep: 0.78 },
  cooked_meat: { name: 'Thịt Nướng', icon: '🍖', type: 'food', heal: 38, foodRestore: 42, tamePower: 40, effKeep: 0.88 },
  prime_meat: { name: 'Thịt Đùi Thượng Hạng', icon: '🍗', type: 'food', heal: 55, foodRestore: 55, tamePower: 65, effKeep: 0.96 },
  kibble: { name: 'Bánh Dinh Dưỡng (Kibble)', icon: '🧁', type: 'food', heal: 70, foodRestore: 70, tamePower: 95, effKeep: 1.0 },
  // ARK Consumables & Tools
  narcotic: { name: 'Thuốc Gây Mê Đậm Đặc', icon: '🧪', type: 'tame', torporFill: 65 },
  capsule: { name: 'Viên Nang Thu Thú', icon: '🔮', type: 'tame' },
  smoke_bomb: { name: 'Bom Khói', icon: '💨', type: 'tool' },
  spyglass: { name: 'Ống Nhòm (Spyglass)', icon: '🔭', type: 'tool' },
  grappling_hook: { name: 'Dây Móc Leo Vách', icon: '🪝', type: 'tool' },
  hacker_tool: { name: 'Bộ Giải Mã Thú Cơ Khí', icon: '💾', type: 'tool' },
  // Ammo
  ammo: { name: 'Đạn Thường', icon: '🔹', type: 'ammo' },
  tranq_dart: { name: 'Đạn Gây Mê', icon: '💉', type: 'ammo' },
  emp_cell: { name: 'Pin EMP', icon: '⚡', type: 'ammo' },
  plasma_cell: { name: 'Pin Plasma', icon: '🔷', type: 'ammo' },
  acid_flask: { name: 'Bình Axit', icon: '🧫', type: 'ammo' },
  // Saddles
  saddle_land: { name: 'Yên Thú Cạn', icon: '🐎', type: 'saddle', habitat: 'land' },
  saddle_water: { name: 'Yên Thú Nước', icon: '🐬', type: 'saddle', habitat: 'water' },
  saddle_air: { name: 'Yên Thú Bay', icon: '🪽', type: 'saddle', habitat: 'air' },
  // 6 Exact Ancient Seals + Boss Tribute
  seal_moc: { name: 'Ấn Mộc Linh', icon: '🌿', type: 'seal' },
  seal_doc: { name: 'Ấn Độc Chướng', icon: '☣️', type: 'seal' },
  seal_nham: { name: 'Ấn Nham Thạch', icon: '🪨', type: 'seal' },
  seal_hai: { name: 'Ấn Hải Triều', icon: '🌊', type: 'seal' },
  seal_bang: { name: 'Ấn Băng Tâm', icon: '❄️', type: 'seal' },
  seal_hoa: { name: 'Ấn Hỏa Ngục', icon: '🔥', type: 'seal' },
  boss_tribute: { name: 'Cổ Vật Triệu Hồi Boss', icon: '🏺', type: 'seal' }
};

// 15 Exact Weapons across Stone -> Elemental -> Firepower -> Photon Plasma
window.KNG.WEAPONS = [
  { id: 'bone_spear', name: 'Giáo Xương', icon: '🦴', era: 'Đồ Đá', mode: 'melee', dmg: 19, range: 70, cd: 0.34, color: '#f0e8d0' },
  { id: 'bow', name: 'Cung Săn', icon: '🏹', era: 'Đồ Đá', mode: 'ranged', dmg: 17, range: 370, speed: 530, cd: 0.36, color: '#d9a45c' },
  { id: 'blowpipe', name: 'Ống Thổi Mê', icon: '🎋', era: 'Đồ Đá', mode: 'tranq', dmg: 5, torpor: 32, range: 330, speed: 490, cd: 0.48, ammo: 'tranq_dart', color: '#9eff78' },
  { id: 'fire_xbow', name: 'Nỏ Lửa', icon: '🔥', era: 'Nguyên Tố', mode: 'ranged', dmg: 27, range: 400, speed: 550, cd: 0.44, elem: 'fire', color: '#ff6d2e' },
  { id: 'ice_xbow', name: 'Nỏ Băng', icon: '❄️', era: 'Nguyên Tố', mode: 'ranged', dmg: 25, range: 400, speed: 550, cd: 0.42, elem: 'ice', color: '#4ee6ff' },
  { id: 'volt_xbow', name: 'Nỏ Điện', icon: '⚡', era: 'Nguyên Tố', mode: 'ranged', dmg: 29, range: 410, speed: 580, cd: 0.40, elem: 'lightning', color: '#ffe44a' },
  { id: 'harpoon_gun', name: 'Súng Lao Móc', icon: '🪝', era: 'Hỏa Lực', mode: 'harpoon', dmg: 34, range: 430, speed: 570, cd: 0.54, color: '#8ad4e8' },
  { id: 'rifle', name: 'Súng Trường', icon: '🔫', era: 'Hỏa Lực', mode: 'ranged', dmg: 36, range: 490, speed: 760, cd: 0.24, ammo: 'ammo', color: '#ffd966' },
  { id: 'shotgun', name: 'Shotgun', icon: '💥', era: 'Hỏa Lực', mode: 'spread', pellets: 5, dmg: 19, range: 265, speed: 630, cd: 0.64, ammo: 'ammo', color: '#ffae42' },
  { id: 'sniper', name: 'Sniper', icon: '🎯', era: 'Hỏa Lực', mode: 'ranged', dmg: 96, range: 700, speed: 1000, cd: 0.90, crit: 0.38, ammo: 'ammo', color: '#fff3a1' },
  { id: 'tranq_rifle', name: 'Súng Điện Từ Gây Mê', icon: '💉', era: 'Hỏa Lực', mode: 'tranq', dmg: 10, torpor: 58, range: 450, speed: 610, cd: 0.45, ammo: 'tranq_dart', color: '#7dff9a' },
  { id: 'emp_gun', name: 'Súng Xung Điện EMP', icon: '⚡', era: 'Quang Tử', mode: 'emp', dmg: 28, emp: 50, range: 450, speed: 640, cd: 0.50, ammo: 'emp_cell', color: '#2ae8ff' },
  { id: 'plasma_sword', name: 'Kiếm Plasma Quang Tử', icon: '🗡', era: 'Quang Tử', mode: 'melee', dmg: 82, range: 94, cd: 0.27, color: '#00f2ff', elem: 'lightning' },
  { id: 'plasma_rifle', name: 'Súng Plasma Quang Tử', icon: '🔷', era: 'Quang Tử', mode: 'ranged', dmg: 74, range: 560, speed: 840, cd: 0.25, ammo: 'plasma_cell', color: '#38f9ff' },
  { id: 'acid_gun', name: 'Súng Axit', icon: '🧪', era: 'Hóa Học', mode: 'ranged', dmg: 44, range: 430, speed: 540, cd: 0.36, ammo: 'acid_flask', elem: 'poison', color: '#6dff45' }
];

// 4 Exact Armor Sets
window.KNG.ARMORS = [
  { id: 'armor_hide', name: 'Giáp Da', icon: '🦺', def: 6, hp: 35, color: '#a87042' },
  { id: 'armor_fur', name: 'Giáp Lông', icon: '🧥', def: 13, hp: 75, color: '#d9c5a0' },
  { id: 'armor_chitin', name: 'Giáp Vỏ Cứng', icon: '🛡️', def: 26, hp: 145, color: '#7ca39c' },
  { id: 'armor_quantum', name: 'Giáp Phản Lực Quang Tử', icon: '💠', def: 46, hp: 260, color: '#35f0ff' }
];

// ARK Tech Tree (unlocked with Tech Points earned each level-up)
window.KNG.TECH_TREE = [
  { id: 'stone_basics', name: 'Thời Đồ Đá Cơ Bản', tier: 1, cost: 0, desc: 'Giáo, Cung, Ống thổi mê, Lửa trại, Yên Thú Cạn, Viên nang, Giáp Da.' },
  { id: 'element_craft', name: 'Chế Tác Nguyên Tố', tier: 1, cost: 2, desc: 'Mở khóa Nỏ Lửa / Băng / Điện, Giáp Lông, Thuốc gây mê, Kibble.' },
  { id: 'firepower_era', name: 'Kỷ Nguyên Hỏa Lực', tier: 2, cost: 3, desc: 'Mở khóa Súng Lao Móc, Súng Trường, Shotgun, Sniper, Súng Điện Từ Gây Mê, Yên Thú Nước.' },
  { id: 'chitin_air', name: 'Không Chiến & Vỏ Cứng', tier: 2, cost: 3, desc: 'Mở khóa Giáp Vỏ Cứng, Yên Thú Bay, Súng Axit, Dây móc & Bom khói.' },
  { id: 'quantum_core', name: 'Hệ Lõi Quang Tử', tier: 3, cost: 5, desc: 'Mở khóa Súng EMP, Kiếm/Súng Plasma, Giáp Phản Lực Quang Tử, Bộ Giải Mã & Lắp Ráp Thú Cơ Khí.' }
];

window.KNG.RECIPES = [
  // Basics (Tier 1 - Free)
  { out: 'capsule', qty: 2, tech: 'stone_basics', cost: { stone: 3, bone: 1 } },
  { out: 'tranq_dart', qty: 6, tech: 'stone_basics', cost: { wood: 2, berry: 2 } },
  { out: 'saddle_land', qty: 1, tech: 'stone_basics', cost: { hide: 6, wood: 6 } },
  { out: 'spyglass', qty: 1, tech: 'stone_basics', cost: { wood: 4, stone: 3 } },
  { outArmor: 'armor_hide', tech: 'stone_basics', cost: { hide: 6, wood: 4 } },
  // Elemental
  { out: 'narcotic', qty: 2, tech: 'element_craft', cost: { berry: 4, chitin: 1 } },
  { out: 'kibble', qty: 2, tech: 'element_craft', cost: { cooked_meat: 2, berry: 4, element_crystal: 1 } },
  { outWeapon: 'fire_xbow', tech: 'element_craft', cost: { wood: 8, bone: 4, element_crystal: 2 } },
  { outWeapon: 'ice_xbow', tech: 'element_craft', cost: { wood: 8, element_crystal: 3 } },
  { outWeapon: 'volt_xbow', tech: 'element_craft', cost: { wood: 8, tech_scrap: 3, element_crystal: 2 } },
  { outArmor: 'armor_fur', tech: 'element_craft', cost: { hide: 10, feather: 4 } },
  // Firepower
  { out: 'ammo', qty: 14, tech: 'firepower_era', cost: { stone: 2, alloy: 1 } },
  { out: 'saddle_water', qty: 1, tech: 'firepower_era', cost: { hide: 6, alloy: 3, chitin: 3 } },
  { outWeapon: 'harpoon_gun', tech: 'firepower_era', cost: { wood: 6, alloy: 4, bone: 3 } },
  { outWeapon: 'rifle', tech: 'firepower_era', cost: { alloy: 5, tech_scrap: 5 } },
  { outWeapon: 'shotgun', tech: 'firepower_era', cost: { alloy: 6, tech_scrap: 6 } },
  { outWeapon: 'sniper', tech: 'firepower_era', cost: { alloy: 8, tech_scrap: 6, element_crystal: 3 } },
  { outWeapon: 'tranq_rifle', tech: 'firepower_era', cost: { alloy: 5, tech_scrap: 4, narcotic: 2 } },
  // Air & Chitin
  { out: 'acid_flask', qty: 5, tech: 'chitin_air', cost: { berry: 3, element_crystal: 1 } },
  { out: 'smoke_bomb', qty: 2, tech: 'chitin_air', cost: { wood: 3, stone: 3, berry: 2 } },
  { out: 'grappling_hook', qty: 1, tech: 'chitin_air', cost: { alloy: 3, hide: 4 } },
  { out: 'saddle_air', qty: 1, tech: 'chitin_air', cost: { hide: 6, feather: 8, alloy: 3 } },
  { outWeapon: 'acid_gun', tech: 'chitin_air', cost: { alloy: 6, tech_scrap: 4, element_crystal: 3 } },
  { outArmor: 'armor_chitin', tech: 'chitin_air', cost: { chitin: 10, alloy: 5 } },
  // Quantum Core & Mecha
  { out: 'emp_cell', qty: 6, tech: 'quantum_core', cost: { tech_scrap: 2, element_crystal: 1 } },
  { out: 'plasma_cell', qty: 6, tech: 'quantum_core', cost: { alloy: 2, energy_core: 1 } },
  { out: 'hacker_tool', qty: 1, tech: 'quantum_core', cost: { alloy: 4, tech_scrap: 6, energy_core: 1 } },
  { outWeapon: 'emp_gun', tech: 'quantum_core', cost: { alloy: 5, tech_scrap: 7, energy_core: 1 } },
  { outWeapon: 'plasma_sword', tech: 'quantum_core', cost: { alloy: 8, element_crystal: 5, energy_core: 2 } },
  { outWeapon: 'plasma_rifle', tech: 'quantum_core', cost: { alloy: 10, element_crystal: 6, energy_core: 3 } },
  { outArmor: 'armor_quantum', tech: 'quantum_core', cost: { alloy: 10, element_crystal: 8, energy_core: 3 } },
  { outPet: 'recon_drone', tech: 'quantum_core', cost: { tech_scrap: 10, alloy: 5, energy_core: 1 } },
  { outPet: 'chrono_raptor', tech: 'quantum_core', cost: { tech_scrap: 14, alloy: 8, energy_core: 2 } },
  { outPet: 'aether_trike', tech: 'quantum_core', cost: { tech_scrap: 18, alloy: 10, energy_core: 2 } },
  { outPet: 'aether_rex', tech: 'quantum_core', cost: { tech_scrap: 24, alloy: 14, energy_core: 4 } }
];

window.KNG.ATTENDANCE_REWARDS = [
  { day: 1, label: 'Ngày 1', items: { capsule: 3, cooked_meat: 6 }, gold: 100 },
  { day: 2, label: 'Ngày 2', items: { wood: 25, stone: 25, tranq_dart: 12 }, gold: 150 },
  { day: 3, label: 'Ngày 3', items: { hide: 10, chitin: 8, ammo: 25 }, gold: 200 },
  { day: 4, label: 'Ngày 4', items: { alloy: 8, tech_scrap: 10, narcotic: 5 }, gold: 300 },
  { day: 5, label: 'Ngày 5', items: { element_crystal: 8, emp_cell: 12 }, gold: 350 },
  { day: 6, label: 'Ngày 6', items: { energy_core: 2, kibble: 4, plasma_cell: 15 }, gold: 500 },
  { day: 7, label: 'Ngày 7', items: { capsule: 8, energy_core: 3, boss_tribute: 2 }, exp: 1800, gold: 800 }
];
