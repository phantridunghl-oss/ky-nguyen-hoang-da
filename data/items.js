window.KNG = window.KNG || {};

window.KNG.ITEMS = {
  // Materials
  wood: { name: 'Gỗ', icon: '🪵', type: 'mat' },
  stone: { name: 'Đá', icon: '🪨', type: 'mat' },
  hide: { name: 'Da Thú', icon: '🧶', type: 'mat' },
  bone: { name: 'Xương Cổ', icon: '🦴', type: 'mat' },
  feather: { name: 'Lông Chim', icon: '🪶', type: 'mat' },
  crystal: { name: 'Tinh Thể', icon: '💎', type: 'mat' },
  alloy: { name: 'Hợp Kim', icon: '🔩', type: 'mat' },
  tech_scrap: { name: 'Phế Liệu Thép', icon: '⚙️', type: 'mat' },
  energy_core: { name: 'Lõi Năng Lượng', icon: '🔋', type: 'mat' },
  meat: { name: 'Thịt Tươi', icon: '🥩', type: 'food', heal: 35, tameAmt: 35 },
  berry: { name: 'Quả Dại', icon: '🍒', type: 'food', heal: 18, tameAmt: 22 },
  // Ammo & Capture
  ammo: { name: 'Đạn Thường', icon: '🔹', type: 'ammo' },
  tranq_dart: { name: 'Đạn Thuốc Mê', icon: '💉', type: 'ammo' },
  emp_cell: { name: 'Pin EMP', icon: '⚡', type: 'ammo' },
  plasma_cell: { name: 'Pin Plasma', icon: '🔷', type: 'ammo' },
  acid_flask: { name: 'Bình Axit', icon: '🧪', type: 'ammo' },
  capsule: { name: 'Viên Nang Thu Thú', icon: '🔮', type: 'tame' },
  // Saddles
  saddle_land: { name: 'Yên Thú Cạn', icon: '🐎', type: 'saddle', habitat: 'land' },
  saddle_water: { name: 'Yên Thú Nước', icon: '🐬', type: 'saddle', habitat: 'water' },
  saddle_air: { name: 'Yên Thú Bay', icon: '🪽', type: 'saddle', habitat: 'air' },
  // 6 Ancient Seals
  seal_fire: { name: 'Ấn Hỏa Long', icon: '🔥', type: 'seal' },
  seal_ice: { name: 'Ấn Băng Hoàng', icon: '❄️', type: 'seal' },
  seal_storm: { name: 'Ấn Lôi Ưng', icon: '⚡', type: 'seal' },
  seal_earth: { name: 'Ấn Địa Mẫu', icon: '🌿', type: 'seal' },
  seal_void: { name: 'Ấn Hư Không', icon: '🔮', type: 'seal' },
  seal_steel: { name: 'Ấn Ký Ức Thép', icon: '⚙️', type: 'seal' }
};

// Multi-era Weapons
window.KNG.WEAPONS = [
  { id: 'bone_spear', name: 'Giáo Xương', icon: '🦴', era: 'Nguyên Thủy', mode: 'melee', dmg: 18, range: 68, cd: 0.34, color: '#f0e8d0' },
  { id: 'bow', name: 'Cung Săn', icon: '🏹', era: 'Nguyên Thủy', mode: 'ranged', dmg: 16, range: 360, speed: 520, cd: 0.36, color: '#d9a45c' },
  { id: 'fire_xbow', name: 'Nỏ Hỏa', icon: '🔥', era: 'Nguyên Tố', mode: 'ranged', dmg: 26, range: 390, speed: 540, cd: 0.44, elem: 'fire', color: '#ff6d2e' },
  { id: 'ice_xbow', name: 'Nỏ Băng', icon: '❄️', era: 'Nguyên Tố', mode: 'ranged', dmg: 24, range: 390, speed: 540, cd: 0.42, elem: 'ice', color: '#4ee6ff' },
  { id: 'volt_xbow', name: 'Nỏ Điện', icon: '⚡', era: 'Nguyên Tố', mode: 'ranged', dmg: 28, range: 400, speed: 580, cd: 0.40, elem: 'lightning', color: '#ffe44a' },
  { id: 'harpoon_gun', name: 'Súng Lao Móc', icon: '🪝', era: 'Cơ Khí', mode: 'harpoon', dmg: 32, range: 420, speed: 560, cd: 0.55, color: '#8ad4e8' },
  { id: 'rifle', name: 'Súng Trường', icon: '🔫', era: 'Hiện Đại', mode: 'ranged', dmg: 34, range: 480, speed: 740, cd: 0.24, ammo: 'ammo', color: '#ffd966' },
  { id: 'shotgun', name: 'Shotgun', icon: '💥', era: 'Hiện Đại', mode: 'spread', pellets: 5, dmg: 18, range: 260, speed: 620, cd: 0.65, ammo: 'ammo', color: '#ffae42' },
  { id: 'sniper', name: 'Súng Sniper', icon: '🎯', era: 'Hiện Đại', mode: 'ranged', dmg: 92, range: 680, speed: 980, cd: 0.92, crit: 0.35, ammo: 'ammo', color: '#fff3a1' },
  { id: 'tranq_gun', name: 'Súng Gây Mê', icon: '💉', era: 'Thuần Hóa', mode: 'tranq', dmg: 8, torpor: 38, range: 420, speed: 560, cd: 0.48, ammo: 'tranq_dart', color: '#8cff75' },
  { id: 'emp_gun', name: 'Súng Điện Từ EMP', icon: '⚡', era: 'Cơ Khí', mode: 'emp', dmg: 26, emp: 42, range: 440, speed: 620, cd: 0.52, ammo: 'emp_cell', color: '#2ae8ff' },
  { id: 'plasma_sword', name: 'Kiếm Plasma Quang Tử', icon: '🗡', era: 'Tương Lai', mode: 'melee', dmg: 76, range: 90, cd: 0.28, color: '#00f2ff', elem: 'lightning' },
  { id: 'plasma_rifle', name: 'Súng Plasma Quang Tử', icon: '🔷', era: 'Tương Lai', mode: 'ranged', dmg: 68, range: 540, speed: 820, cd: 0.26, ammo: 'plasma_cell', color: '#38f9ff' },
  { id: 'acid_gun', name: 'Súng Axit', icon: '🧪', era: 'Hóa Học', mode: 'ranged', dmg: 40, range: 420, speed: 520, cd: 0.38, ammo: 'acid_flask', elem: 'poison', color: '#6dff45' }
];

// 4 Armor Sets
window.KNG.ARMORS = [
  { id: 'armor_hide', name: 'Giáp Da Thú', icon: '🦺', def: 6, hp: 30, color: '#a87042', cost: { hide: 6, wood: 4 } },
  { id: 'armor_bone', name: 'Giáp Xương Cổ', icon: '☠️', def: 14, hp: 70, color: '#e6dcc5', cost: { bone: 8, hide: 5 } },
  { id: 'armor_alloy', name: 'Giáp Hợp Kim', icon: '🛡️', def: 26, hp: 140, color: '#7ea2bf', cost: { alloy: 8, tech_scrap: 6 } },
  { id: 'armor_quantum', name: 'Giáp Quang Tử', icon: '💠', def: 44, hp: 240, color: '#35f0ff', cost: { alloy: 10, crystal: 10, energy_core: 3 } }
];

// Crafting Bench Recipes
window.KNG.RECIPES = [
  // Consumables & Taming
  { out: 'capsule', qty: 2, cat: 'tame', cost: { stone: 3, crystal: 1 } },
  { out: 'tranq_dart', qty: 6, cat: 'tame', cost: { wood: 2, berry: 2 } },
  { out: 'ammo', qty: 12, cat: 'ammo', cost: { stone: 2, tech_scrap: 1 } },
  { out: 'emp_cell', qty: 6, cat: 'ammo', cost: { tech_scrap: 2, crystal: 1 } },
  { out: 'plasma_cell', qty: 6, cat: 'ammo', cost: { alloy: 2, energy_core: 1 } },
  { out: 'acid_flask', qty: 5, cat: 'ammo', cost: { berry: 3, crystal: 1 } },
  { out: 'saddle_land', qty: 1, cat: 'tame', cost: { hide: 6, wood: 6 } },
  { out: 'saddle_water', qty: 1, cat: 'tame', cost: { hide: 6, alloy: 3, crystal: 2 } },
  { out: 'saddle_air', qty: 1, cat: 'tame', cost: { hide: 6, feather: 8, alloy: 3 } },
  // Weapons
  { outWeapon: 'fire_xbow', cat: 'weapon', cost: { wood: 8, bone: 4, crystal: 2 } },
  { outWeapon: 'ice_xbow', cat: 'weapon', cost: { wood: 8, crystal: 4 } },
  { outWeapon: 'volt_xbow', cat: 'weapon', cost: { wood: 8, tech_scrap: 4, crystal: 2 } },
  { outWeapon: 'harpoon_gun', cat: 'weapon', cost: { wood: 6, alloy: 4, bone: 3 } },
  { outWeapon: 'rifle', cat: 'weapon', cost: { alloy: 5, tech_scrap: 5 } },
  { outWeapon: 'shotgun', cat: 'weapon', cost: { alloy: 6, tech_scrap: 6 } },
  { outWeapon: 'sniper', cat: 'weapon', cost: { alloy: 8, tech_scrap: 6, crystal: 4 } },
  { outWeapon: 'tranq_gun', cat: 'weapon', cost: { wood: 6, alloy: 3, berry: 4 } },
  { outWeapon: 'emp_gun', cat: 'weapon', cost: { alloy: 5, tech_scrap: 7, energy_core: 1 } },
  { outWeapon: 'plasma_sword', cat: 'weapon', cost: { alloy: 8, crystal: 6, energy_core: 2 } },
  { outWeapon: 'plasma_rifle', cat: 'weapon', cost: { alloy: 10, crystal: 8, energy_core: 3 } },
  { outWeapon: 'acid_gun', cat: 'weapon', cost: { alloy: 6, tech_scrap: 4, crystal: 4 } },
  // Armors
  { outArmor: 'armor_hide', cat: 'armor', cost: { hide: 6, wood: 4 } },
  { outArmor: 'armor_bone', cat: 'armor', cost: { bone: 8, hide: 5 } },
  { outArmor: 'armor_alloy', cat: 'armor', cost: { alloy: 8, tech_scrap: 6 } },
  { outArmor: 'armor_quantum', cat: 'armor', cost: { alloy: 10, crystal: 10, energy_core: 3 } },
  // Mecha Assembly (4th method direct assembly)
  { outPet: 'mecha_wolf', cat: 'mecha', cost: { tech_scrap: 12, alloy: 6, energy_core: 1 } },
  { outPet: 'mecha_shark', cat: 'mecha', cost: { tech_scrap: 14, alloy: 8, energy_core: 2 } },
  { outPet: 'mecha_rex', cat: 'mecha', cost: { tech_scrap: 20, alloy: 12, energy_core: 3 } },
  { outPet: 'mecha_wyvern', cat: 'mecha', cost: { tech_scrap: 18, alloy: 10, energy_core: 3, feather: 6 } }
];

// 7-Day Attendance Rewards
window.KNG.ATTENDANCE_REWARDS = [
  { day: 1, label: 'Ngày 1', items: { capsule: 3, meat: 6 }, gold: 100 },
  { day: 2, label: 'Ngày 2', items: { wood: 20, stone: 20, tranq_dart: 12 }, gold: 150 },
  { day: 3, label: 'Ngày 3', items: { hide: 10, bone: 10, ammo: 25 }, gold: 200 },
  { day: 4, label: 'Ngày 4', items: { alloy: 6, tech_scrap: 8 }, gold: 300 },
  { day: 5, label: 'Ngày 5', items: { crystal: 8, emp_cell: 12 }, gold: 350 },
  { day: 6, label: 'Ngày 6', items: { energy_core: 2, plasma_cell: 15 }, gold: 500 },
  { day: 7, label: 'Ngày 7', items: { capsule: 8, energy_core: 3, alloy: 10 }, exp: 1500, gold: 800 }
];
