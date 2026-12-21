window.KNG = window.KNG || {};

// 5 Equipment & Blueprint Rarity Tiers
window.KNG.RARITIES = [
  { id: 'common', name: 'Thô sơ', color: '#e6e8ec', mult: 1.0 },
  { id: 'uncommon', name: 'Bền bỉ', color: '#5be068', mult: 1.24 },
  { id: 'rare', name: 'Tinh xảo', color: '#45b8ff', mult: 1.52 },
  { id: 'epic', name: 'Sử thi', color: '#c46bff', mult: 1.86 },
  { id: 'legendary', name: 'Truyền thuyết', color: '#ffae2b', mult: 2.3 }
];

// 27+ Rich Materials, Foods, Tools, Ammo, Saddles & 6 Seals
window.KNG.ITEMS = {
  // 27 Materials
  wood: { name: 'Gỗ Thường', icon: '🪵', type: 'mat' },
  ancient_wood: { name: 'Gỗ Cổ Thụ', icon: '🌳', type: 'mat' },
  bamboo: { name: 'Tre Trúc', icon: '🎋', type: 'mat' },
  fiber: { name: 'Sợi Thực Vật', icon: '🧵', type: 'mat' },
  stone: { name: 'Đá Cuội', icon: '🪨', type: 'mat' },
  granite: { name: 'Đá Hoa Cương', icon: '🧱', type: 'mat' },
  iron_ore: { name: 'Quặng Sắt', icon: '⛓', type: 'mat' },
  iron_ingot: { name: 'Thỏi Sắt', icon: '🧲', type: 'mat' },
  gold_ore: { name: 'Quặng Vàng', icon: '🪙', type: 'mat' },
  crystal: { name: 'Pha Lê', icon: '💠', type: 'mat' },
  hide: { name: 'Da Thú', icon: '🧶', type: 'mat' },
  fur: { name: 'Lông Thú Dày', icon: '🦊', type: 'mat' },
  chitin: { name: 'Vỏ Cứng Chitin', icon: '🐚', type: 'mat' },
  pearl: { name: 'Ngọc Trai Cổ', icon: '🫧', type: 'mat' },
  shell: { name: 'Vỏ Sò', icon: '🦪', type: 'mat' },
  ice_crystal: { name: 'Tinh Thể Băng', icon: '🧊', type: 'mat' },
  lava_stone: { name: 'Đá Dung Nham', icon: '🌋', type: 'mat' },
  sulfur: { name: 'Lưu Huỳnh', icon: '🟡', type: 'mat' },
  venom: { name: 'Tuyến Độc', icon: '☠️', type: 'mat' },
  oil: { name: 'Dầu Thô', icon: '🛢', type: 'mat' },
  alloy: { name: 'Hợp Kim Cổ', icon: '🔩', type: 'mat' },
  chip: { name: 'Chip Mạch', icon: '💾', type: 'mat' },
  energy_core: { name: 'Lõi Quang Tử', icon: '🔋', type: 'mat' },
  element_crystal: { name: 'Tinh Thể Nguyên Tố', icon: '💎', type: 'mat' },
  bone: { name: 'Xương Cổ', icon: '🦴', type: 'mat' },
  feather: { name: 'Lông Vũ', icon: '🪶', type: 'mat' },
  tech_scrap: { name: 'Linh Kiện Thép', icon: '⚙️', type: 'mat' },
  // Foods & Potions (no spoilage / no water needed)
  berry: { name: 'Quả Dại', icon: '🍒', type: 'food', heal: 12, foodRestore: 14, tamePower: 22, effKeep: 0.72 },
  meat: { name: 'Thịt Sống', icon: '🥩', type: 'food', heal: 18, foodRestore: 20, tamePower: 28, effKeep: 0.78 },
  fish: { name: 'Cá Tươi', icon: '🐟', type: 'food', heal: 16, foodRestore: 18, tamePower: 26, effKeep: 0.78 },
  cooked_meat: { name: 'Thịt/Cá Nướng', icon: '🍖', type: 'food', heal: 40, foodRestore: 44, tamePower: 42, effKeep: 0.88 },
  prime_meat: { name: 'Thịt Đùi Thượng Hạng', icon: '🍗', type: 'food', heal: 60, foodRestore: 58, tamePower: 68, effKeep: 0.96 },
  kibble: { name: 'Bánh Dinh Dưỡng (Kibble)', icon: '🧁', type: 'food', heal: 75, foodRestore: 75, tamePower: 96, effKeep: 1.0 },
  heal_potion: { name: 'Thuốc Hồi Máu', icon: '🧪', type: 'food', heal: 120, foodRestore: 10 },
  awakening_elixir: { name: 'Thuốc Thức Tỉnh Nguyên Tố', icon: '⚗️', type: 'tame' },
  // ARK Tools & Tactical
  narcotic: { name: 'Thuốc Gây Mê Đậm Đặc', icon: '💉', type: 'tame', torporFill: 65 },
  capsule: { name: 'Viên Nang Thu Thú', icon: '🔮', type: 'tame' },
  smoke_bomb: { name: 'Bom Khói', icon: '💨', type: 'tool' },
  stun_grenade: { name: 'Lựu Đạn Choáng', icon: '💣', type: 'tool' },
  spyglass: { name: 'Ống Nhòm (Spyglass)', icon: '🔭', type: 'tool' },
  grappling_hook: { name: 'Dây Móc Leo Núi', icon: '🪝', type: 'tool' },
  hacker_tool: { name: 'Bộ Giải Mã Thú Cơ Khí', icon: '📟', type: 'tool' },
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
  // 6 Exact Seals + Tribute
  seal_moc: { name: 'Ấn Mộc Linh', icon: '🌿', type: 'seal' },
  seal_doc: { name: 'Ấn Độc Chướng', icon: '☣️', type: 'seal' },
  seal_nham: { name: 'Ấn Nham Thạch', icon: '🪨', type: 'seal' },
  seal_hai: { name: 'Ấn Hải Triều', icon: '🌊', type: 'seal' },
  seal_bang: { name: 'Ấn Băng Tâm', icon: '❄️', type: 'seal' },
  seal_hoa: { name: 'Ấn Hỏa Ngục', icon: '🔥', type: 'seal' },
  boss_tribute: { name: 'Cổ Vật Triệu Hồi Boss', icon: '🏺', type: 'seal' }
};

// 27 Weapons (starting empty-handed with `fists`!)
window.KNG.WEAPONS = [
  { id: 'fists', name: 'Tay Không', icon: '✊', era: 'Khởi Đầu', mode: 'melee', dmg: 8, range: 58, cd: 0.34, color: '#fff3d6' },
  { id: 'stone_axe', name: 'Rìu Đá', icon: '🪓', era: 'Đồ Đá', mode: 'melee', dmg: 16, range: 64, cd: 0.36, color: '#cfd6e0', harvest: 'wood' },
  { id: 'stone_pick', name: 'Cuốc Đá', icon: '⛏', era: 'Đồ Đá', mode: 'melee', dmg: 14, range: 64, cd: 0.36, color: '#b5bec9', harvest: 'stone' },
  { id: 'bone_spear', name: 'Giáo Xương', icon: '🦴', era: 'Đồ Đá', mode: 'melee', dmg: 22, range: 76, cd: 0.34, color: '#f0e8d0' },
  { id: 'spiked_club', name: 'Chùy Gai', icon: '🏏', era: 'Đồ Đá', mode: 'melee', dmg: 24, torpor: 18, range: 68, cd: 0.44, color: '#c48f5a' },
  { id: 'bow', name: 'Cung Săn', icon: '🏹', era: 'Đồ Đá', mode: 'ranged', dmg: 19, range: 380, speed: 540, cd: 0.36, color: '#d9a45c' },
  { id: 'blowpipe', name: 'Ống Thổi Mê', icon: '🎋', era: 'Đồ Đá', mode: 'tranq', dmg: 4, torpor: 32, range: 340, speed: 500, cd: 0.48, ammo: 'tranq_dart', color: '#9eff78' },
  { id: 'iron_axe', name: 'Rìu Sắt', icon: '🪓', era: 'Thời Sắt', mode: 'melee', dmg: 30, range: 68, cd: 0.34, color: '#a8d1f0', harvest: 'wood' },
  { id: 'iron_pick', name: 'Cuốc Sắt', icon: '⛏', era: 'Thời Sắt', mode: 'melee', dmg: 26, range: 68, cd: 0.34, color: '#98bdd9', harvest: 'stone' },
  { id: 'iron_sword', name: 'Kiếm Sắt', icon: '⚔️', era: 'Thời Sắt', mode: 'melee', dmg: 38, range: 76, cd: 0.30, color: '#d9ebff' },
  { id: 'repeat_xbow', name: 'Nỏ Liên Thanh', icon: '🏹', era: 'Thời Sắt', mode: 'ranged', dmg: 26, range: 410, speed: 620, cd: 0.24, color: '#e6c27a' },
  { id: 'fire_xbow', name: 'Nỏ Lửa', icon: '🔥', era: 'Nguyên Tố', mode: 'ranged', dmg: 31, range: 410, speed: 560, cd: 0.42, elem: 'fire', color: '#ff6d2e' },
  { id: 'ice_xbow', name: 'Nỏ Băng', icon: '❄️', era: 'Nguyên Tố', mode: 'ranged', dmg: 29, range: 410, speed: 560, cd: 0.42, elem: 'ice', color: '#4ee6ff' },
  { id: 'volt_xbow', name: 'Nỏ Điện', icon: '⚡', era: 'Nguyên Tố', mode: 'ranged', dmg: 33, range: 420, speed: 600, cd: 0.39, elem: 'lightning', color: '#ffe44a' },
  { id: 'pistol', name: 'Súng Lục', icon: '🔫', era: 'Hỏa Lực', mode: 'ranged', dmg: 28, range: 440, speed: 700, cd: 0.26, ammo: 'ammo', color: '#ffe899' },
  { id: 'harpoon_gun', name: 'Súng Lao Móc', icon: '🪝', era: 'Hỏa Lực', mode: 'harpoon', dmg: 36, range: 440, speed: 580, cd: 0.52, color: '#8ad4e8' },
  { id: 'rifle', name: 'Súng Trường', icon: '🔫', era: 'Hỏa Lực', mode: 'ranged', dmg: 40, range: 510, speed: 780, cd: 0.23, ammo: 'ammo', color: '#ffd966' },
  { id: 'shotgun', name: 'Shotgun', icon: '💥', era: 'Hỏa Lực', mode: 'spread', pellets: 5, dmg: 21, range: 270, speed: 640, cd: 0.62, ammo: 'ammo', color: '#ffae42' },
  { id: 'sniper', name: 'Sniper', icon: '🎯', era: 'Hỏa Lực', mode: 'ranged', dmg: 105, range: 720, speed: 1020, cd: 0.88, crit: 0.4, ammo: 'ammo', color: '#fff3a1' },
  { id: 'grenade_launcher', name: 'Súng Phóng Lựu', icon: '💣', era: 'Hỏa Lực', mode: 'ranged', dmg: 88, range: 480, speed: 460, cd: 0.85, elem: 'fire', ammo: 'ammo', color: '#ff8a3d' },
  { id: 'air_tranq', name: 'Súng Hơi Gây Mê', icon: '💉', era: 'Hỏa Lực', mode: 'tranq', dmg: 8, torpor: 46, range: 420, speed: 580, cd: 0.46, ammo: 'tranq_dart', color: '#8dff75' },
  { id: 'tranq_rifle', name: 'Súng Điện Từ Gây Mê', icon: '💉', era: 'Quang Tử', mode: 'tranq', dmg: 12, torpor: 68, range: 480, speed: 660, cd: 0.42, ammo: 'tranq_dart', color: '#5eff9e' },
  { id: 'emp_gun', name: 'Súng Xung Điện EMP', icon: '⚡', era: 'Quang Tử', mode: 'emp', dmg: 32, emp: 58, range: 470, speed: 660, cd: 0.48, ammo: 'emp_cell', color: '#2ae8ff' },
  { id: 'acid_gun', name: 'Súng Axit', icon: '🧪', era: 'Hóa Học', mode: 'ranged', dmg: 48, range: 440, speed: 540, cd: 0.35, ammo: 'acid_flask', elem: 'poison', color: '#6dff45' },
  { id: 'plasma_sword', name: 'Kiếm Quang Tử', icon: '🗡', era: 'Quang Tử', mode: 'melee', dmg: 92, range: 96, cd: 0.26, color: '#00f2ff', elem: 'lightning' },
  { id: 'plasma_rifle', name: 'Súng Trường Plasma', icon: '🔷', era: 'Quang Tử', mode: 'ranged', dmg: 82, range: 580, speed: 860, cd: 0.24, ammo: 'plasma_cell', color: '#38f9ff' },
  { id: 'ion_cannon', name: 'Đại Bác Ion', icon: '🌠', era: 'Quang Tử', mode: 'ranged', dmg: 145, range: 640, speed: 780, cd: 0.72, ammo: 'plasma_cell', elem: 'lightning', color: '#a8fbff' }
];

// 6 Armor Sets + Speed Boots bonus built into Quantum/Leather
window.KNG.ARMORS = [
  { id: 'armor_cloth', name: 'Giáp Vải', icon: '👕', def: 3, hp: 18, spd: 8, color: '#d4c4a8' },
  { id: 'armor_hide', name: 'Giáp Da', icon: '🦺', def: 7, hp: 40, spd: 6, color: '#a87042' },
  { id: 'armor_fur', name: 'Giáp Lông', icon: '🧥', def: 13, hp: 80, spd: 4, color: '#d9c5a0' },
  { id: 'armor_chitin', name: 'Giáp Vỏ Cứng', icon: '🛡️', def: 24, hp: 145, spd: 2, color: '#7ca39c' },
  { id: 'armor_steel', name: 'Giáp Thép', icon: '🦾', def: 36, hp: 210, spd: 0, color: '#9bb2c9' },
  { id: 'armor_quantum', name: 'Giáp Phản Lực Quang Tử', icon: '💠', def: 52, hp: 310, spd: 18, color: '#35f0ff' }
];

window.KNG.TECH_TREE = [
  { id: 'stone_basics', name: 'Thời Đồ Đá Cơ Bản', tier: 1, cost: 0, desc: 'Rìu/Cuốc Đá, Giáo Xương, Chùy Gai, Cung, Ống Thổi Mê, Giáp Vải/Da, Yên Cạn.' },
  { id: 'iron_element', name: 'Thời Sắt & Nguyên Tố', tier: 1, cost: 2, desc: 'Rìu/Cuốc/Kiếm Sắt, Nỏ Liên Thanh, Nỏ Lửa/Băng/Điện, Giáp Lông, Thuốc Mê, Kibble.' },
  { id: 'firepower_era', name: 'Kỷ Nguyên Hỏa Lực', tier: 2, cost: 3, desc: 'Súng Lục, Súng Trường, Shotgun, Sniper, Phóng Lựu, Lao Móc, Giáp Thép, Yên Nước.' },
  { id: 'chitin_air', name: 'Không Chiến & Hóa Học', tier: 2, cost: 3, desc: 'Giáp Vỏ Cứng, Yên Thú Bay, Súng Axit, Dây Móc, Bom Khói, Lựu Đạn Choáng.' },
  { id: 'quantum_core', name: 'Hệ Lõi Quang Tử', tier: 3, cost: 5, desc: 'Súng EMP, Kiếm/Súng Plasma, Đại Bác Ion, Giáp Quang Tử, Bộ Giải Mã & Lắp Ráp Thú Cơ Khí.' }
];

window.KNG.RECIPES = [
  { outWeapon: 'stone_axe', tech: 'stone_basics', cost: { wood: 3, stone: 2 } },
  { outWeapon: 'stone_pick', tech: 'stone_basics', cost: { wood: 3, stone: 3 } },
  { outWeapon: 'bone_spear', tech: 'stone_basics', cost: { wood: 4, bone: 2 } },
  { outWeapon: 'spiked_club', tech: 'stone_basics', cost: { wood: 4, fiber: 3 } },
  { outWeapon: 'bow', tech: 'stone_basics', cost: { wood: 5, fiber: 4 } },
  { outWeapon: 'blowpipe', tech: 'stone_basics', cost: { bamboo: 3, fiber: 2 } },
  { outArmor: 'armor_cloth', tech: 'stone_basics', cost: { fiber: 5 } },
  { outArmor: 'armor_hide', tech: 'stone_basics', cost: { hide: 6, fiber: 4 } },
  { out: 'capsule', qty: 2, tech: 'stone_basics', cost: { stone: 3, fiber: 2 } },
  { out: 'tranq_dart', qty: 6, tech: 'stone_basics', cost: { wood: 2, berry: 2 } },
  { out: 'saddle_land', qty: 1, tech: 'stone_basics', cost: { hide: 6, wood: 5 } },
  { out: 'spyglass', qty: 1, tech: 'stone_basics', cost: { wood: 3, stone: 3 } },
  // Iron & Elemental
  { out: 'iron_ingot', qty: 2, tech: 'iron_element', cost: { iron_ore: 2, wood: 1 } },
  { outWeapon: 'iron_axe', tech: 'iron_element', cost: { iron_ingot: 3, wood: 3 } },
  { outWeapon: 'iron_pick', tech: 'iron_element', cost: { iron_ingot: 3, wood: 3 } },
  { outWeapon: 'iron_sword', tech: 'iron_element', cost: { iron_ingot: 4, hide: 2 } },
  { outWeapon: 'repeat_xbow', tech: 'iron_element', cost: { wood: 6, iron_ingot: 3 } },
  { outWeapon: 'fire_xbow', tech: 'iron_element', cost: { wood: 6, lava_stone: 2, element_crystal: 2 } },
  { outWeapon: 'ice_xbow', tech: 'iron_element', cost: { wood: 6, ice_crystal: 2, element_crystal: 2 } },
  { outWeapon: 'volt_xbow', tech: 'iron_element', cost: { wood: 6, chip: 2, element_crystal: 2 } },
  { outArmor: 'armor_fur', tech: 'iron_element', cost: { fur: 8, hide: 4 } },
  { out: 'narcotic', qty: 2, tech: 'iron_element', cost: { berry: 4, venom: 1 } },
  { out: 'kibble', qty: 2, tech: 'iron_element', cost: { cooked_meat: 2, berry: 4, element_crystal: 1 } },
  // Firepower
  { out: 'ammo', qty: 15, tech: 'firepower_era', cost: { iron_ore: 1, sulfur: 1 } },
  { outWeapon: 'pistol', tech: 'firepower_era', cost: { iron_ingot: 4 } },
  { outWeapon: 'harpoon_gun', tech: 'firepower_era', cost: { iron_ingot: 4, wood: 4 } },
  { outWeapon: 'rifle', tech: 'firepower_era', cost: { iron_ingot: 6, alloy: 3 } },
  { outWeapon: 'shotgun', tech: 'firepower_era', cost: { iron_ingot: 6, alloy: 4 } },
  { outWeapon: 'sniper', tech: 'firepower_era', cost: { alloy: 6, crystal: 4 } },
  { outWeapon: 'grenade_launcher', tech: 'firepower_era', cost: { alloy: 7, sulfur: 4 } },
  { outWeapon: 'air_tranq', tech: 'firepower_era', cost: { iron_ingot: 5, narcotic: 2 } },
  { outArmor: 'armor_steel', tech: 'firepower_era', cost: { iron_ingot: 10, alloy: 3 } },
  { out: 'saddle_water', qty: 1, tech: 'firepower_era', cost: { hide: 6, chitin: 4, iron_ingot: 3 } },
  // Air & Chitin
  { out: 'acid_flask', qty: 5, tech: 'chitin_air', cost: { venom: 2, berry: 3 } },
  { out: 'smoke_bomb', qty: 2, tech: 'chitin_air', cost: { sulfur: 1, wood: 2 } },
  { out: 'stun_grenade', qty: 2, tech: 'chitin_air', cost: { sulfur: 2, iron_ore: 2 } },
  { out: 'grappling_hook', qty: 1, tech: 'chitin_air', cost: { iron_ingot: 3, fiber: 4 } },
  { out: 'saddle_air', qty: 1, tech: 'chitin_air', cost: { hide: 6, feather: 8, alloy: 3 } },
  { outWeapon: 'acid_gun', tech: 'chitin_air', cost: { alloy: 5, venom: 4, crystal: 3 } },
  { outArmor: 'armor_chitin', tech: 'chitin_air', cost: { chitin: 10, iron_ingot: 4 } },
  // Quantum Core
  { out: 'emp_cell', qty: 6, tech: 'quantum_core', cost: { chip: 1, element_crystal: 1 } },
  { out: 'plasma_cell', qty: 6, tech: 'quantum_core', cost: { alloy: 2, energy_core: 1 } },
  { out: 'hacker_tool', qty: 1, tech: 'quantum_core', cost: { alloy: 4, chip: 3, energy_core: 1 } },
  { out: 'awakening_elixir', qty: 1, tech: 'quantum_core', cost: { element_crystal: 4, pearl: 2 } },
  { outWeapon: 'tranq_rifle', tech: 'quantum_core', cost: { alloy: 6, chip: 2, narcotic: 3 } },
  { outWeapon: 'emp_gun', tech: 'quantum_core', cost: { alloy: 6, chip: 4, energy_core: 1 } },
  { outWeapon: 'plasma_sword', tech: 'quantum_core', cost: { alloy: 8, crystal: 6, energy_core: 2 } },
  { outWeapon: 'plasma_rifle', tech: 'quantum_core', cost: { alloy: 10, chip: 4, energy_core: 3 } },
  { outWeapon: 'ion_cannon', tech: 'quantum_core', cost: { alloy: 14, chip: 6, energy_core: 4 } },
  { outArmor: 'armor_quantum', tech: 'quantum_core', cost: { alloy: 12, element_crystal: 8, energy_core: 3 } },
  { outPet: 'recon_drone', tech: 'quantum_core', cost: { alloy: 6, chip: 3, energy_core: 1 } },
  { outPet: 'chrono_raptor', tech: 'quantum_core', cost: { alloy: 10, chip: 4, energy_core: 2 } },
  { outPet: 'aether_trike', tech: 'quantum_core', cost: { alloy: 12, chip: 5, energy_core: 2 } },
  { outPet: 'aether_rex', tech: 'quantum_core', cost: { alloy: 18, chip: 8, energy_core: 4 } }
];

window.KNG.ATTENDANCE_REWARDS = [
  { day: 1, label: 'Ngày 1', items: { capsule: 3, cooked_meat: 6 }, gold: 100 },
  { day: 2, label: 'Ngày 2', items: { wood: 25, stone: 25, iron_ore: 8 }, gold: 150 },
  { day: 3, label: 'Ngày 3', items: { hide: 10, chitin: 8, ammo: 25 }, gold: 200 },
  { day: 4, label: 'Ngày 4', items: { alloy: 8, chip: 4, narcotic: 5 }, gold: 300 },
  { day: 5, label: 'Ngày 5', items: { element_crystal: 8, emp_cell: 12 }, gold: 350 },
  { day: 6, label: 'Ngày 6', items: { energy_core: 2, kibble: 4, plasma_cell: 15 }, gold: 500 },
  { day: 7, label: 'Ngày 7', items: { capsule: 8, energy_core: 3, boss_tribute: 2 }, exp: 2000, gold: 800 }
];
