window.KNG = window.KNG || {};

// 5 Equipment & Blueprint Rarity Tiers
window.KNG.RARITIES = [
  { id: 'common', name: 'Thô sơ', color: '#e6e8ec', mult: 1.0 },
  { id: 'uncommon', name: 'Bền bỉ', color: '#5be068', mult: 1.24 },
  { id: 'rare', name: 'Tinh xảo', color: '#45b8ff', mult: 1.52 },
  { id: 'epic', name: 'Sử thi', color: '#c46bff', mult: 1.86 },
  { id: 'legendary', name: 'Truyền thuyết', color: '#ffae2b', mult: 2.3 }
];

// 38 Materials + Foods + Tactical/Utility Items + Ammo + Saddles + 6 Seals
window.KNG.ITEMS = {
  // === 38 MATERIALS ===
  wood: { name: 'Gỗ Thường', icon: '🪵', type: 'mat' },
  ancient_wood: { name: 'Gỗ Cổ Thụ', icon: '🌳', type: 'mat' },
  bamboo: { name: 'Tre Trúc', icon: '🎋', type: 'mat' },
  fiber: { name: 'Sợi Thực Vật', icon: '🧵', type: 'mat' },
  thatch: { name: 'Rơm / Cành Khô', icon: '🌾', type: 'mat' },
  seed: { name: 'Hạt Giống', icon: '🌱', type: 'mat' },
  resin: { name: 'Nhựa Cây', icon: '🍯', type: 'mat' },
  stone: { name: 'Đá Cuội', icon: '🪨', type: 'mat' },
  flint: { name: 'Đá Lửa', icon: '🪨', type: 'mat' },
  limestone: { name: 'Đá Vôi', icon: '◻️', type: 'mat' },
  granite: { name: 'Đá Hoa Cương', icon: '🧱', type: 'mat' },
  obsidian: { name: 'Hắc Diện Thạch', icon: '⬛', type: 'mat' },
  iron_ore: { name: 'Quặng Sắt', icon: '⛓', type: 'mat' },
  iron_ingot: { name: 'Thỏi Sắt', icon: '🧲', type: 'mat' },
  gold_ore: { name: 'Quặng Vàng', icon: '🪙', type: 'mat' },
  crystal: { name: 'Pha Lê Trắng', icon: '💠', type: 'mat' },
  red_crystal: { name: 'Pha Lê Đỏ', icon: '♦️', type: 'mat' },
  blue_crystal: { name: 'Pha Lê Xanh', icon: '🔹', type: 'mat' },
  amber: { name: 'Hổ Phách Cổ', icon: '🟠', type: 'mat' },
  hide: { name: 'Da Thú', icon: '🧶', type: 'mat' },
  fur: { name: 'Lông Thú Dày', icon: '🦊', type: 'mat' },
  feather: { name: 'Lông Vũ', icon: '🪶', type: 'mat' },
  bone: { name: 'Xương Cổ', icon: '🦴', type: 'mat' },
  ancient_horn: { name: 'Sừng Cổ Đại', icon: '📯', type: 'mat' },
  chitin: { name: 'Vỏ Cứng Chitin', icon: '🐚', type: 'mat' },
  pearl: { name: 'Ngọc Trai Trắng', icon: '🫧', type: 'mat' },
  black_pearl: { name: 'Ngọc Trai Đen', icon: '⚫', type: 'mat' },
  shell: { name: 'Vỏ Sò', icon: '🦪', type: 'mat' },
  ice_crystal: { name: 'Tinh Thể Băng', icon: '🧊', type: 'mat' },
  lava_stone: { name: 'Đá Dung Nham', icon: '🌋', type: 'mat' },
  sulfur: { name: 'Lưu Huỳnh', icon: '🟡', type: 'mat' },
  venom: { name: 'Tuyến Độc', icon: '☠️', type: 'mat' },
  venom_fang: { name: 'Nanh Độc', icon: '🦷', type: 'mat' },
  acid_gland: { name: 'Tuyến Axit', icon: '🧪', type: 'mat' },
  oil: { name: 'Dầu Thô', icon: '🛢', type: 'mat' },
  alloy: { name: 'Hợp Kim Cổ', icon: '🔩', type: 'mat' },
  chip: { name: 'Chip Mạch', icon: '💾', type: 'mat' },
  optic_wire: { name: 'Dây Dẫn Quang', icon: '🔌', type: 'mat' },
  energy_core: { name: 'Lõi Quang Tử', icon: '🔋', type: 'mat' },
  element_crystal: { name: 'Tinh Thể Nguyên Tố', icon: '💎', type: 'mat' },
  tech_scrap: { name: 'Linh Kiện Thép', icon: '⚙️', type: 'mat' },

  // === FOODS & UTILITY CONSUMABLES ===
  berry: { name: 'Quả Dại', icon: '🍒', type: 'food', heal: 12, foodRestore: 14, tamePower: 22, effKeep: 0.72 },
  meat: { name: 'Thịt Sống', icon: '🥩', type: 'food', heal: 18, foodRestore: 20, tamePower: 28, effKeep: 0.78 },
  fish: { name: 'Cá Tươi', icon: '🐟', type: 'food', heal: 16, foodRestore: 18, tamePower: 26, effKeep: 0.78 },
  cooked_meat: { name: 'Thịt/Cá Nướng', icon: '🍖', type: 'food', heal: 40, foodRestore: 44, tamePower: 42, effKeep: 0.88 },
  prime_meat: { name: 'Thịt Đùi Thượng Hạng', icon: '🍗', type: 'food', heal: 60, foodRestore: 58, tamePower: 68, effKeep: 0.96 },
  kibble: { name: 'Bánh Dinh Dưỡng (Kibble)', icon: '🧁', type: 'food', heal: 75, foodRestore: 75, tamePower: 96, effKeep: 1.0 },
  // 4 Unfertilized Eggs (food & Kibble ingredients)
  egg_small: { name: 'Trứng Nhỏ (Chưa thụ tinh)', icon: '🥚', type: 'food', heal: 12, foodRestore: 28, staRestore: 12, tamePower: 26, effKeep: 0.8 },
  egg_med: { name: 'Trứng Vừa (Chưa thụ tinh)', icon: '🥚', type: 'food', heal: 22, foodRestore: 45, staRestore: 20, tamePower: 34, effKeep: 0.85 },
  egg_large: { name: 'Trứng Lớn (Chưa thụ tinh)', icon: '🥚', type: 'food', heal: 35, foodRestore: 70, staRestore: 32, tamePower: 46, effKeep: 0.9 },
  egg_special: { name: 'Trứng Đặc Biệt (Chưa thụ tinh)', icon: '🥚', type: 'food', heal: 55, foodRestore: 95, staRestore: 45, tamePower: 60, effKeep: 0.94 },
  // 4 Kibble Tiers (2x speed, max +50% bonus level!)
  kibble_basic: { name: 'Kibble Cơ Bản', icon: '🧁', type: 'food', heal: 45, foodRestore: 50, tamePower: 82, effKeep: 1.0, kibbleTier: 1 },
  kibble_regular: { name: 'Kibble Trung Cấp', icon: '🧁', type: 'food', heal: 60, foodRestore: 65, tamePower: 95, effKeep: 1.0, kibbleTier: 2 },
  kibble_superior: { name: 'Kibble Thượng Hạng', icon: '🧁', type: 'food', heal: 80, foodRestore: 80, tamePower: 112, effKeep: 1.0, kibbleTier: 3 },
  kibble_exceptional: { name: 'Kibble Đặc Biệt', icon: '🧁', type: 'food', heal: 100, foodRestore: 100, tamePower: 130, effKeep: 1.0, kibbleTier: 4 },
  heal_potion: { name: 'Thuốc Hồi Máu', icon: '🧪', type: 'food', heal: 150, foodRestore: 10 },
  mindwipe_tonic: { name: 'Thuốc Tẩy Điểm Tiềm Năng', icon: '🔄', type: 'util', desc: 'Hoàn trả toàn bộ Điểm Tiềm Năng nhân vật & thú đang gọi để cộng lại.' },
  protect_charm: { id: 'protect_charm', name: 'Bùa Bảo Hộ Cường Hóa', icon: '🛡️', type: 'util', weight: 0.2, desc: 'Đảm bảo tỉ lệ thành công 100% khi cường hóa +10 đến +15.' },
  tame_booster: { name: 'Thuốc Tăng Tốc Thuần Hóa', icon: '💚', type: 'util', desc: 'Tăng gấp đôi tốc độ thuần hóa trong 60 giây.' },
  pet_exp_potion: { name: 'Thuốc Tăng EXP Thú', icon: '✨', type: 'util', desc: 'Cộng ngay +800 EXP cho thú đang xuất chiến.' },
  awakening_elixir: { name: 'Thuốc Thức Tỉnh Nguyên Tố', icon: '⚗️', type: 'util', desc: 'Tăng +20% HP & ATK vĩnh viễn cho thú đang gọi (1 lần).' },
  flare: { name: 'Pháo Sáng', icon: '🎆', type: 'util', desc: 'Bắn tín hiệu pháo sáng soi rõ khu vực & thu hút đồng đội.' },

  // === ARK TOOLS & TACTICAL ===
  narcotic: { name: 'Thuốc Gây Mê Đậm Đặc', icon: '💉', type: 'tame', torporFill: 75 },
  capsule: { name: 'Viên Nang Thu Thú', icon: '🔮', type: 'tame' },
  cryopod: { name: 'Viên Nang Đông Lạnh Cryopod', icon: '❄️', type: 'utility', desc: 'Thu gọn thú cưng cất vào Balo mang đi xa rồi thả ra bất cứ đâu.' },
  smoke_bomb: { name: 'Bom Khói', icon: '💨', type: 'util', desc: 'Tạo màn khói khiến quái mất mục tiêu 5 giây.' },
  stun_grenade: { name: 'Lựu Đạn Choáng', icon: '💣', type: 'util', desc: 'Làm choáng mọi quái xung quanh trong 4 giây.' },
  spyglass: { name: 'Ống Nhòm (Spyglass)', icon: '🔭', type: 'tool' },
  flippers: { name: 'Chân Vịt Da Cá (Bơi 100%)', icon: '🤿', type: 'gear', desc: 'Xóa phạt làm chậm 55% khi bơi dưới nước.' },
  grappling_hook: { name: 'Dây Móc Leo Núi', icon: '🪝', type: 'tool' },
  hacker_tool: { name: 'Bộ Giải Mã Thú Cơ Khí', icon: '📟', type: 'tool' },

  // === AMMO ===
  ammo: { name: 'Đạn Thường', icon: '🔹', type: 'ammo' },
  tranq_dart: { name: 'Đạn Gây Mê', icon: '💉', type: 'ammo' },
  emp_cell: { name: 'Pin EMP', icon: '⚡', type: 'ammo' },
  super_emp_cell: { name: 'Đạn Siêu Xung EMP Cao Cấp', icon: '⚡', type: 'ammo', empPower: 145 },
  plasma_cell: { name: 'Pin Plasma', icon: '🔷', type: 'ammo' },
  acid_flask: { name: 'Bình Axit', icon: '🧫', type: 'ammo' },

  // === SADDLES ===
  saddle_land: { name: 'Yên Da Thô (Cạn)', icon: '🐎', type: 'saddle', habitat: 'land' },
  saddle_water: { name: 'Yên Bọc Thép (Nước)', icon: '🐬', type: 'saddle', habitat: 'water' },
  saddle_air: { name: 'Yên Hạng Nặng (Bay)', icon: '🪽', type: 'saddle', habitat: 'air' },
  saddle_quantum: { name: 'Yên Quang Tử', icon: '💠', type: 'saddle', habitat: 'all' },

  // === 6 SEALS + BOSS TRIBUTE ===
  seal_moc: { name: 'Ấn Mộc Linh', icon: '🌿', type: 'seal' },
  seal_doc: { name: 'Ấn Độc Chướng', icon: '☣️', type: 'seal' },
  seal_nham: { name: 'Ấn Nham Thạch', icon: '🪨', type: 'seal' },
  seal_hai: { name: 'Ấn Hải Triều', icon: '🌊', type: 'seal' },
  seal_bang: { name: 'Ấn Băng Tâm', icon: '❄️', type: 'seal' },
  seal_hoa: { name: 'Ấn Hỏa Ngục', icon: '🔥', type: 'seal' },
  boss_tribute: { name: 'Cổ Vật Triệu Hồi Boss', icon: '🏺', type: 'seal' }
};

// 27 Weapons
window.KNG.WEAPONS = [
  { id: 'fists', name: 'Tay Không', icon: '✊', era: 'Đồ Đá', mode: 'melee', dmg: 8, range: 58, cd: 0.34, color: '#fff3d6' },
  { id: 'stone_axe', name: 'Rìu Đá', icon: '🪓', era: 'Đồ Đá', mode: 'melee', dmg: 16, range: 64, cd: 0.36, color: '#cfd6e0', harvest: 'wood' },
  { id: 'stone_pick', name: 'Cuốc Đá', icon: '⛏', era: 'Đồ Đá', mode: 'melee', dmg: 14, range: 64, cd: 0.36, color: '#b5bec9', harvest: 'stone' },
  { id: 'bone_spear', name: 'Giáo Gỗ / Xương', icon: '🦴', era: 'Đồ Đá', mode: 'melee', dmg: 22, range: 76, cd: 0.34, color: '#f0e8d0' },
  { id: 'spiked_club', name: 'Chùy Gai', icon: '🏏', era: 'Đồ Đá', mode: 'melee', dmg: 24, torpor: 18, range: 68, cd: 0.44, color: '#c48f5a' },
  { id: 'bow', name: 'Cung Săn', icon: '🏹', era: 'Đồ Đá', mode: 'ranged', dmg: 19, range: 380, speed: 540, cd: 0.36, color: '#d9a45c' },
  { id: 'blowpipe', name: 'Ống Thổi Mê', icon: '🎋', era: 'Đồ Đá', mode: 'tranq', dmg: 4, torpor: 36, range: 340, speed: 500, cd: 0.48, ammo: 'tranq_dart', color: '#9eff78' },
  { id: 'iron_axe', name: 'Rìu Sắt', icon: '🪓', era: 'Kim Khí', mode: 'melee', dmg: 30, range: 68, cd: 0.34, color: '#a8d1f0', harvest: 'wood' },
  { id: 'iron_pick', name: 'Cuốc Sắt', icon: '⛏', era: 'Kim Khí', mode: 'melee', dmg: 26, range: 68, cd: 0.34, color: '#98bdd9', harvest: 'stone' },
  { id: 'iron_sword', name: 'Kiếm Thép', icon: '⚔️', era: 'Kim Khí', mode: 'melee', dmg: 38, range: 76, cd: 0.30, color: '#d9ebff' },
  { id: 'repeat_xbow', name: 'Nỏ Liên Thanh', icon: '🏹', era: 'Kim Khí', mode: 'ranged', dmg: 26, range: 410, speed: 620, cd: 0.24, color: '#e6c27a' },
  { id: 'harpoon_gun', name: 'Súng Lao Móc', icon: '🪝', era: 'Kim Khí', mode: 'harpoon', dmg: 36, range: 440, speed: 580, cd: 0.52, color: '#8ad4e8' },
  { id: 'pistol', name: 'Súng Lục', icon: '🔫', era: 'Kim Khí', mode: 'ranged', dmg: 28, range: 440, speed: 700, cd: 0.26, ammo: 'ammo', color: '#ffe899' },
  { id: 'fire_xbow', name: 'Nỏ Lửa', icon: '🔥', era: 'Hỏa Lực', mode: 'ranged', dmg: 31, range: 410, speed: 560, cd: 0.42, elem: 'fire', color: '#ff6d2e' },
  { id: 'ice_xbow', name: 'Nỏ Băng', icon: '❄️', era: 'Hỏa Lực', mode: 'ranged', dmg: 29, range: 410, speed: 560, cd: 0.42, elem: 'ice', color: '#4ee6ff' },
  { id: 'volt_xbow', name: 'Nỏ Điện', icon: '⚡', era: 'Hỏa Lực', mode: 'ranged', dmg: 33, range: 420, speed: 600, cd: 0.39, elem: 'lightning', color: '#ffe44a' },
  { id: 'rifle', name: 'Súng Trường', icon: '🔫', era: 'Hỏa Lực', mode: 'ranged', dmg: 40, range: 510, speed: 780, cd: 0.23, ammo: 'ammo', color: '#ffd966' },
  { id: 'shotgun', name: 'Shotgun', icon: '💥', era: 'Hỏa Lực', mode: 'spread', pellets: 5, dmg: 21, range: 270, speed: 640, cd: 0.62, ammo: 'ammo', color: '#ffae42' },
  { id: 'sniper', name: 'Sniper', icon: '🎯', era: 'Hỏa Lực', mode: 'ranged', dmg: 105, range: 720, speed: 1020, cd: 0.88, crit: 0.4, ammo: 'ammo', color: '#fff3a1' },
  { id: 'grenade_launcher', name: 'Súng Phóng Lựu', icon: '💣', era: 'Hỏa Lực', mode: 'ranged', dmg: 88, range: 480, speed: 460, cd: 0.85, elem: 'fire', ammo: 'ammo', color: '#ff8a3d' },
  { id: 'air_tranq', name: 'Súng Hơi Gây Mê', icon: '💉', era: 'Kim Khí', mode: 'tranq', dmg: 8, torpor: 52, range: 420, speed: 580, cd: 0.46, ammo: 'tranq_dart', color: '#8dff75' },
  { id: 'tranq_rifle', name: 'Súng Điện Từ Gây Mê', icon: '💉', era: 'Hỏa Lực', mode: 'tranq', dmg: 12, torpor: 82, range: 480, speed: 660, cd: 0.42, ammo: 'tranq_dart', color: '#5eff9e' },
  { id: 'acid_gun', name: 'Súng Axit', icon: '🧪', era: 'Hỏa Lực', mode: 'ranged', dmg: 48, range: 440, speed: 540, cd: 0.35, ammo: 'acid_flask', elem: 'poison', color: '#6dff45' },
  { id: 'emp_gun', name: 'Súng Xung Điện EMP', icon: '⚡', era: 'Quang Tử', mode: 'emp', dmg: 32, emp: 62, range: 470, speed: 660, cd: 0.48, ammo: 'emp_cell', color: '#2ae8ff' },
  { id: 'plasma_sword', name: 'Kiếm Quang Tử', icon: '🗡', era: 'Quang Tử', mode: 'melee', dmg: 92, range: 96, cd: 0.26, color: '#00f2ff', elem: 'lightning' },
  { id: 'plasma_rifle', name: 'Súng Plasma', icon: '🔷', era: 'Quang Tử', mode: 'ranged', dmg: 82, range: 580, speed: 860, cd: 0.24, ammo: 'plasma_cell', color: '#38f9ff' },
  { id: 'ion_cannon', name: 'Đại Bác Ion', icon: '🌠', era: 'Quang Tử', mode: 'ranged', dmg: 145, range: 640, speed: 780, cd: 0.72, ammo: 'plasma_cell', elem: 'lightning', color: '#a8fbff' },
  // 6 Legendary Boss Weapons (Di Vật Boss)
  { id: 'boss_arachne_bow', name: 'Cung Kép Độc Nha Arachne', icon: '🏹', era: 'Di Vật Boss', mode: 'spread', pellets: 3, dmg: 138, range: 560, speed: 740, cd: 0.34, elem: 'poison', acid: true, color: '#7dff42', bossKey: 'boss_arachne' },
  { id: 'boss_wendigo_scythe', name: 'Lưỡi Hái Hàn Băng Wendigo', icon: '❄️', era: 'Di Vật Boss', mode: 'melee', dmg: 168, range: 122, cd: 0.32, elem: 'ice', iceWave: true, color: '#5be8ff', bossKey: 'boss_wendigo' },
  { id: 'boss_ignis_cannon', name: 'Đại Pháo Dung Nham Ignis', icon: '🌋', era: 'Di Vật Boss', mode: 'ranged', dmg: 215, range: 580, speed: 580, cd: 0.72, elem: 'fire', splashR: 92, ammo: 'plasma_cell', color: '#ff6a26', bossKey: 'boss_ignis_rex' },
  { id: 'boss_ignis_blade', name: 'Đại Kiếm Hỏa Long', icon: '🔥', era: 'Di Vật Boss', mode: 'melee', dmg: 185, range: 118, cd: 0.30, elem: 'fire', color: '#ff9436', bossKey: 'boss_ignis_rex' },
  { id: 'boss_leviathan_trident', name: 'Đinh Ba Lôi Thủy Leviathan', icon: '🔱', era: 'Di Vật Boss', mode: 'ranged', dmg: 195, range: 560, speed: 720, cd: 0.42, elem: 'lightning', chainLightning: true, infOxy: true, color: '#36f5ff', bossKey: 'boss_leviathan' },
  { id: 'boss_aether_railgun', name: 'Súng Pháo Từ Trường Railgun Aether', icon: '⚡', era: 'Di Vật Boss', mode: 'ranged', dmg: 290, range: 760, speed: 1150, cd: 0.78, crit: 0.45, armorPierce: true, ammo: 'plasma_cell', elem: 'lightning', color: '#00f7ff', bossKey: 'boss_chronos_prime' }
];

// 6 Armor Sets
window.KNG.ARMORS = [
  { id: 'armor_cloth', name: 'Giáp Vải Thô', icon: '👕', def: 3, hp: 18, spd: 8, color: '#d4c4a8' },
  { id: 'armor_hide', name: 'Giáp Da Thú', icon: '🦺', def: 7, hp: 40, spd: 6, color: '#a87042' },
  { id: 'armor_fur', name: 'Giáp Lông Thú', icon: '🧥', def: 13, hp: 80, spd: 4, color: '#d9c5a0' },
  { id: 'armor_chitin', name: 'Giáp Vỏ Cứng', icon: '🛡️', def: 24, hp: 145, spd: 2, color: '#7ca39c' },
  { id: 'diving_suit', name: 'Bộ Đồ Lặn Hải Triều', icon: '🤿', def: 28, hp: 165, spd: 4, swimMult: 1.25, waterStaMult: 0.3, diveLight: true, color: '#29b6e6' },
  { id: 'armor_steel', name: 'Giáp Thép', icon: '🦾', def: 36, hp: 210, spd: 0, color: '#9bb2c9' },
  { id: 'armor_quantum', name: 'Giáp Phản Lực Quang Tử', icon: '💠', def: 52, hp: 310, spd: 18, swimMult: 1.35, waterStaMult: 0.2, diveLight: true, color: '#35f0ff' },
  // 4 Legendary Boss Armor Sets
  { id: 'armor_arachne', name: 'Giáp Tơ Bóng Đêm', icon: '🕸️', def: 46, hp: 260, spd: 14, poisonImmune: true, sneakSpdBonus: 0.15, color: '#7dff42', bossKey: 'boss_arachne' },
  { id: 'armor_wendigo', name: 'Giáp Lông Bão Tuyết', icon: '❄️', def: 54, hp: 360, spd: 8, frostImmune: true, color: '#8ff0ff', bossKey: 'boss_wendigo' },
  { id: 'armor_leviathan', name: 'Bộ Giáp Thâm Hải Áp Suất Cao', icon: '🐙', def: 60, hp: 410, spd: 12, swimMult: 1.5, waterStaMult: 0.12, diveLight: true, infOxy: true, color: '#2498d6', bossKey: 'boss_leviathan' },
  { id: 'armor_aether', name: 'Giáp Cơ Khí Trợ Lực Aether', icon: '⚙️', def: 72, hp: 480, spd: 24, swimMult: 1.4, waterStaMult: 0.15, diveLight: true, infOxy: true, dashCdMult: 0.5, color: '#00f7ff', bossKey: 'boss_chronos_prime' }
];

// 5-Tab Node-by-Node Tech Tree (incl. Boss Tekgrams!)
window.KNG.TECH_TABS = [
  { id: 'weapons', name: 'Vũ Khí', icon: '⚔️' },
  { id: 'armor', name: 'Giáp & Phòng Thủ', icon: '🛡️' },
  { id: 'taming', name: 'Thuần Thú & Yên', icon: '🐾' },
  { id: 'tools', name: 'Dụng Cụ & Tiện Ích', icon: '🧰' },
  { id: 'boss_tek', name: 'Bản Vẽ Boss', icon: '👑' }
];

window.KNG.TECH_NODES = [
  // TAB 1: VŨ KHÍ
  { id: 'w_stone_tools', tab: 'weapons', era: 'Đồ Đá', name: 'Rìu / Cuốc Đá', icon: '🪓', reqLv: 1, req: null, cost: 0 },
  { id: 'w_spear', tab: 'weapons', era: 'Đồ Đá', name: 'Giáo Gỗ / Chùy Gai', icon: '🦴', reqLv: 2, req: 'w_stone_tools', cost: 1 },
  { id: 'w_bow', tab: 'weapons', era: 'Đồ Đá', name: 'Cung Săn', icon: '🏹', reqLv: 5, req: 'w_spear', cost: 1 },
  { id: 'w_iron_tools', tab: 'weapons', era: 'Kim Khí', name: 'Rìu / Cuốc / Kiếm Thép', icon: '⚔️', reqLv: 21, req: 'w_bow', cost: 2 },
  { id: 'w_repeat_xbow', tab: 'weapons', era: 'Kim Khí', name: 'Nỏ Liên Thanh', icon: '🏹', reqLv: 28, req: 'w_iron_tools', cost: 2 },
  { id: 'w_harpoon', tab: 'weapons', era: 'Kim Khí', name: 'Súng Lao Móc', icon: '🪝', reqLv: 38, req: 'w_repeat_xbow', cost: 2 },
  { id: 'w_pistol', tab: 'weapons', era: 'Kim Khí', name: 'Súng Lục', icon: '🔫', reqLv: 48, req: 'w_harpoon', cost: 2 },
  { id: 'w_elem_xbow', tab: 'weapons', era: 'Hỏa Lực', name: 'Nỏ Nguyên Tố (Lửa/Băng/Điện)', icon: '🔥', reqLv: 61, req: 'w_pistol', cost: 3 },
  { id: 'w_rifle', tab: 'weapons', era: 'Hỏa Lực', name: 'Súng Trường', icon: '🔫', reqLv: 75, req: 'w_elem_xbow', cost: 3 },
  { id: 'w_shotgun', tab: 'weapons', era: 'Hỏa Lực', name: 'Shotgun & Phóng Lựu', icon: '💥', reqLv: 92, req: 'w_rifle', cost: 3 },
  { id: 'w_sniper', tab: 'weapons', era: 'Hỏa Lực', name: 'Sniper & Súng Axit', icon: '🎯', reqLv: 110, req: 'w_shotgun', cost: 3 },
  { id: 'w_plasma_sword', tab: 'weapons', era: 'Quang Tử', name: 'Kiếm Quang Tử', icon: '🗡', reqLv: 131, req: 'w_sniper', cost: 4 },
  { id: 'w_plasma_rifle', tab: 'weapons', era: 'Quang Tử', name: 'Súng Plasma', icon: '🔷', reqLv: 155, req: 'w_plasma_sword', cost: 4 },
  { id: 'w_ion_cannon', tab: 'weapons', era: 'Quang Tử', name: 'Đại Bác Ion', icon: '🌠', reqLv: 180, req: 'w_plasma_rifle', cost: 5 },

  // TAB 2: GIÁP & PHÒNG THỦ
  { id: 'a_cloth', tab: 'armor', era: 'Đồ Đá', name: 'Giáp Vải Thô', icon: '👕', reqLv: 1, req: null, cost: 0 },
  { id: 'a_hide', tab: 'armor', era: 'Đồ Đá', name: 'Giáp Da Thú', icon: '🦺', reqLv: 8, req: 'a_cloth', cost: 1 },
  { id: 'a_fur', tab: 'armor', era: 'Kim Khí', name: 'Giáp Lông Thú', icon: '🧥', reqLv: 24, req: 'a_hide', cost: 2 },
  { id: 'a_chitin', tab: 'armor', era: 'Kim Khí', name: 'Giáp Vỏ Cứng', icon: '🛡️', reqLv: 40, req: 'a_fur', cost: 2 },
  { id: 'a_diving', tab: 'armor', era: 'Kim Khí', name: 'Bộ Đồ Lặn Hải Triều', icon: '🤿', reqLv: 55, req: 'a_chitin', cost: 2 },
  { id: 'a_steel', tab: 'armor', era: 'Hỏa Lực', name: 'Giáp Thép', icon: '🦾', reqLv: 72, req: 'a_diving', cost: 3 },
  { id: 'a_quantum', tab: 'armor', era: 'Quang Tử', name: 'Giáp Phản Lực Quang Tử', icon: '💠', reqLv: 135, req: 'a_steel', cost: 5 },

  // TAB 3: THUẦN THÚ & YÊN CƯỠI
  { id: 'tm_blowpipe', tab: 'taming', era: 'Đồ Đá', name: 'Ống Thổi Mê & Đạn Mê', icon: '🎋', reqLv: 1, req: null, cost: 0 },
  { id: 'tm_saddle_land', tab: 'taming', era: 'Đồ Đá', name: 'Yên Da Thô (Cạn)', icon: '🐎', reqLv: 6, req: 'tm_blowpipe', cost: 1 },
  { id: 'tm_air_tranq', tab: 'taming', era: 'Kim Khí', name: 'Súng Hơi Mê & Thuốc Mê', icon: '💉', reqLv: 26, req: 'tm_saddle_land', cost: 2 },
  { id: 'tm_saddle_water', tab: 'taming', era: 'Kim Khí', name: 'Yên Bọc Thép (Nước)', icon: '🐬', reqLv: 38, req: 'tm_air_tranq', cost: 2 },
  { id: 'tm_tranq_rifle', tab: 'taming', era: 'Hỏa Lực', name: 'Súng Điện Từ Gây Mê', icon: '💉', reqLv: 65, req: 'tm_saddle_water', cost: 3 },
  { id: 'tm_kibble', tab: 'taming', era: 'Hỏa Lực', name: 'Bánh Dinh Dưỡng (Kibble)', icon: '🧁', reqLv: 80, req: 'tm_tranq_rifle', cost: 3 },
  { id: 'tm_saddle_air', tab: 'taming', era: 'Hỏa Lực', name: 'Yên Hạng Nặng (Bay)', icon: '🪽', reqLv: 98, req: 'tm_kibble', cost: 3 },
  { id: 'tm_emp_hacker', tab: 'taming', era: 'Quang Tử', name: 'Súng EMP & Bộ Giải Mã', icon: '⚡', reqLv: 131, req: 'tm_saddle_air', cost: 4 },
  { id: 'tm_capsule', tab: 'taming', era: 'Quang Tử', name: 'Viên Nang Thu Thú', icon: '🔮', reqLv: 150, req: 'tm_emp_hacker', cost: 4 },
  { id: 'tm_saddle_q', tab: 'taming', era: 'Quang Tử', name: 'Yên Quang Tử & Lắp Mecha', icon: '💠', reqLv: 170, req: 'tm_capsule', cost: 5 },

  // TAB 4: DỤNG CỤ & VẬT PHẨM
  { id: 'tl_campfire', tab: 'tools', era: 'Đồ Đá', name: 'Lửa Trại & Nấu Ăn', icon: '🔥', reqLv: 1, req: null, cost: 0 },
  { id: 'tl_dino_gate', tab: 'tools', era: 'Kim Khí', name: 'Cổng Bẫy Khủng Long', icon: '⛩', reqLv: 18, req: 'tl_campfire', cost: 1 },
  { id: 'tl_spyglass', tab: 'tools', era: 'Kim Khí', name: 'Ống Nhòm (Spyglass)', icon: '🔭', reqLv: 25, req: 'tl_dino_gate', cost: 1 },
  { id: 'tl_flippers', tab: 'tools', era: 'Kim Khí', name: 'Chân Vịt Da Cá', icon: '🤿', reqLv: 25, req: 'tl_spyglass', cost: 1 },
  { id: 'tl_hook', tab: 'tools', era: 'Kim Khí', name: 'Dây Móc Leo Núi', icon: '🪝', reqLv: 42, req: 'tl_flippers', cost: 2 },
  { id: 'tl_grenades', tab: 'tools', era: 'Hỏa Lực', name: 'Bom Khói, Choáng & Pháo Sáng', icon: '💣', reqLv: 65, req: 'tl_hook', cost: 2 },
  { id: 'tl_boosters', tab: 'tools', era: 'Hỏa Lực', name: 'Thuốc Tăng Tốc Thuần & EXP Thú', icon: '💚', reqLv: 90, req: 'tl_grenades', cost: 3 },
  { id: 'tl_mindwipe', tab: 'tools', era: 'Quang Tử', name: 'Thuốc Tẩy Điểm & Thức Tỉnh', icon: '🔄', reqLv: 132, req: 'tl_boosters', cost: 4 },
  // TAB 5: BẢN VẼ DI VẬT BOSS (Auto-unlocked FREE upon defeating each Super Boss!)
  { id: 'tek_arachne', tab: 'boss_tek', era: 'Di Vật Boss', name: 'Di Vật Arachne (Cung Độc & Giáp Tơ)', icon: '🕷️', reqLv: 1, req: null, cost: 0, bossReq: 'boss_arachne', bossName: 'Nữ Hoàng Độc Tơ Arachne' },
  { id: 'tek_wendigo', tab: 'boss_tek', era: 'Di Vật Boss', name: 'Di Vật Wendigo (Lưỡi Hái & Giáp Băng)', icon: '❄️', reqLv: 1, req: null, cost: 0, bossReq: 'boss_wendigo', bossName: 'Cự Viên Wendigo Titan' },
  { id: 'tek_ignis', tab: 'boss_tek', era: 'Di Vật Boss', name: 'Di Vật Ignis (Pháo Nham & Đại Kiếm)', icon: '🔥', reqLv: 1, req: null, cost: 0, bossReq: 'boss_ignis_rex', bossName: 'Hỏa Long Vương Ignis Rex' },
  { id: 'tek_leviathan', tab: 'boss_tek', era: 'Di Vật Boss', name: 'Di Vật Leviathan (Đinh Ba & Giáp Hải)', icon: '🐙', reqLv: 1, req: null, cost: 0, bossReq: 'boss_leviathan', bossName: 'Leviathan Kraken' },
  { id: 'tek_chronos', tab: 'boss_tek', era: 'Di Vật Boss', name: 'Di Vật Chronos (Railgun, Giáp & Siêu EMP)', icon: '⚡', reqLv: 1, req: null, cost: 0, bossReq: 'boss_chronos_prime', bossName: 'Thần Lõi Chronos Prime' }
];

// 5-Step Beginner Tutorial Chain (shown at top of Quest Tracker)
window.KNG.TUTORIAL_STEPS = [
  { id: 'tut_tools', title: '1. Chế tạo Rìu hoặc Cuốc Đá', desc: 'Đấm cây/đá lấy Gỗ & Đá rồi mở Chế Tạo [K].', rewardExp: 120, rewardItems: { cooked_meat: 3, fiber: 6 } },
  { id: 'tut_cook', title: '2. Đặt Lửa Trại & Nấu Thịt', desc: 'Bấm 🔥 đặt Lửa Trại, nhấn E để nướng thịt.', rewardExp: 160, rewardItems: { tranq_dart: 10, berry: 8 } },
  { id: 'tut_tame', title: '3. Thuần hóa sinh vật đầu tiên', desc: 'Dùng Ống thổi mê (hoặc bắt con non) thuần hóa 1 thú.', rewardExp: 260, rewardItems: { hide: 8, wood: 10, capsule: 2 } },
  { id: 'tut_ride', title: '4. Chế tạo Yên & Cưỡi Thú (R)', desc: 'Mở học Yên Da Thô [T], gắn yên và bấm R cưỡi thú.', rewardExp: 320, rewardItems: { kibble: 2, spyglass: 1 } },
  { id: 'tut_chest', title: '5. Mở 1 Rương Báu Ấn Ký', desc: 'Khám phá vùng đất mới và bấm E mở Rương Báu.', rewardExp: 500, rewardItems: { alloy: 6, element_crystal: 4, boss_tribute: 1 } }
];

// Crafting Bench Recipes mapped to individual techNode IDs
window.KNG.RECIPES = [
  // Weapons
  { outWeapon: 'stone_axe', techNode: 'w_stone_tools', cost: { wood: 3, stone: 2 } },
  { outWeapon: 'stone_pick', techNode: 'w_stone_tools', cost: { wood: 3, stone: 3 } },
  { outWeapon: 'bone_spear', techNode: 'w_spear', cost: { wood: 4, bone: 2 } },
  { outWeapon: 'spiked_club', techNode: 'w_spear', cost: { wood: 4, fiber: 3 } },
  { outWeapon: 'bow', techNode: 'w_bow', cost: { wood: 5, fiber: 4 } },
  { out: 'iron_ingot', qty: 2, techNode: 'w_iron_tools', cost: { iron_ore: 2, wood: 1 } },
  { outWeapon: 'iron_axe', techNode: 'w_iron_tools', cost: { iron_ingot: 3, wood: 3 } },
  { outWeapon: 'iron_pick', techNode: 'w_iron_tools', cost: { iron_ingot: 3, wood: 3 } },
  { outWeapon: 'iron_sword', techNode: 'w_iron_tools', cost: { iron_ingot: 4, hide: 2 } },
  { outWeapon: 'repeat_xbow', techNode: 'w_repeat_xbow', cost: { wood: 6, iron_ingot: 3 } },
  { outWeapon: 'harpoon_gun', techNode: 'w_harpoon', cost: { iron_ingot: 4, wood: 4 } },
  { out: 'ammo', qty: 15, techNode: 'w_pistol', cost: { iron_ore: 1, sulfur: 1 } },
  { outWeapon: 'pistol', techNode: 'w_pistol', cost: { iron_ingot: 4 } },
  { outWeapon: 'fire_xbow', techNode: 'w_elem_xbow', cost: { wood: 6, lava_stone: 2, red_crystal: 2 } },
  { outWeapon: 'ice_xbow', techNode: 'w_elem_xbow', cost: { wood: 6, ice_crystal: 2, blue_crystal: 2 } },
  { outWeapon: 'volt_xbow', techNode: 'w_elem_xbow', cost: { wood: 6, chip: 2, element_crystal: 2 } },
  { outWeapon: 'rifle', techNode: 'w_rifle', cost: { iron_ingot: 6, alloy: 3 } },
  { outWeapon: 'shotgun', techNode: 'w_shotgun', cost: { iron_ingot: 6, alloy: 4 } },
  { outWeapon: 'grenade_launcher', techNode: 'w_shotgun', cost: { alloy: 7, sulfur: 4 } },
  { outWeapon: 'sniper', techNode: 'w_sniper', cost: { alloy: 6, crystal: 4 } },
  { out: 'acid_flask', qty: 5, techNode: 'w_sniper', cost: { acid_gland: 1, berry: 3 } },
  { outWeapon: 'acid_gun', techNode: 'w_sniper', cost: { alloy: 5, acid_gland: 2, crystal: 3 } },
  { outWeapon: 'plasma_sword', techNode: 'w_plasma_sword', cost: { alloy: 8, optic_wire: 3, energy_core: 2 } },
  { out: 'plasma_cell', qty: 6, techNode: 'w_plasma_rifle', cost: { alloy: 2, energy_core: 1 } },
  { outWeapon: 'plasma_rifle', techNode: 'w_plasma_rifle', cost: { alloy: 10, optic_wire: 4, energy_core: 3 } },
  { outWeapon: 'ion_cannon', techNode: 'w_ion_cannon', cost: { alloy: 14, chip: 6, energy_core: 4 } },
  // Armors
  { outArmor: 'armor_cloth', techNode: 'a_cloth', cost: { fiber: 5 } },
  { outArmor: 'armor_hide', techNode: 'a_hide', cost: { hide: 6, fiber: 4 } },
  { outArmor: 'armor_fur', techNode: 'a_fur', cost: { fur: 8, hide: 4 } },
  { outArmor: 'armor_chitin', techNode: 'a_chitin', cost: { chitin: 10, iron_ingot: 4 } },
  { outArmor: 'diving_suit', techNode: 'a_diving', cost: { hide: 8, chitin: 6, pearl: 2, iron_ingot: 4 } },
  { outArmor: 'armor_steel', techNode: 'a_steel', cost: { iron_ingot: 10, alloy: 3 } },
  { outArmor: 'armor_quantum', techNode: 'a_quantum', cost: { alloy: 12, black_pearl: 2, energy_core: 3 } },
  // Taming & Saddles
  { outWeapon: 'blowpipe', techNode: 'tm_blowpipe', cost: { bamboo: 2, fiber: 2 } },
  { out: 'tranq_dart', qty: 8, techNode: 'tm_blowpipe', cost: { wood: 2, berry: 2 } },
  { out: 'saddle_land', qty: 1, techNode: 'tm_saddle_land', cost: { hide: 6, wood: 5 } },
  { out: 'narcotic', qty: 2, techNode: 'tm_air_tranq', cost: { berry: 4, resin: 1 } },
  { outWeapon: 'air_tranq', techNode: 'tm_air_tranq', cost: { iron_ingot: 5, narcotic: 2 } },
  { out: 'saddle_water', qty: 1, techNode: 'tm_saddle_water', cost: { hide: 6, chitin: 4, iron_ingot: 3 } },
  { outWeapon: 'tranq_rifle', techNode: 'tm_tranq_rifle', cost: { alloy: 6, chip: 2, narcotic: 3 } },
  { out: 'kibble', qty: 2, techNode: 'tm_kibble', cost: { cooked_meat: 2, berry: 4, element_crystal: 1 } },
  { out: 'kibble_basic', qty: 2, techNode: 'tm_blowpipe', cost: { egg_small: 1, berry: 4, fiber: 3, cooked_meat: 1 } },
  { out: 'kibble_regular', qty: 2, techNode: 'tm_kibble', cost: { egg_med: 1, berry: 5, fiber: 4, cooked_meat: 2 } },
  { out: 'kibble_superior', qty: 2, techNode: 'tm_kibble', cost: { egg_large: 1, berry: 6, fiber: 5, prime_meat: 1 } },
  { out: 'kibble_exceptional', qty: 2, techNode: 'tm_kibble', cost: { egg_special: 1, berry: 6, fiber: 5, prime_meat: 2 } },
  { out: 'saddle_air', qty: 1, techNode: 'tm_saddle_air', cost: { hide: 6, feather: 8, alloy: 3 } },
  { out: 'emp_cell', qty: 6, techNode: 'tm_emp_hacker', cost: { chip: 1, element_crystal: 1 } },
  { outWeapon: 'emp_gun', techNode: 'tm_emp_hacker', cost: { alloy: 6, chip: 4, energy_core: 1 } },
  { out: 'hacker_tool', qty: 1, techNode: 'tm_emp_hacker', cost: { alloy: 4, optic_wire: 2, energy_core: 1 } },
  { out: 'capsule', qty: 2, techNode: 'tm_capsule', cost: { alloy: 2, crystal: 2 } },
  { out: 'cryopod', qty: 1, techNode: 'tm_capsule', cost: { alloy: 3, ice_crystal: 2, energy_core: 1 } },
  { out: 'saddle_quantum', qty: 1, techNode: 'tm_saddle_q', cost: { alloy: 8, black_pearl: 2, energy_core: 2 } },
  { outPet: 'recon_drone', techNode: 'tm_saddle_q', cost: { alloy: 6, chip: 3, energy_core: 1 } },
  { outPet: 'chrono_raptor', techNode: 'tm_saddle_q', cost: { alloy: 10, chip: 4, energy_core: 2 } },
  { outPet: 'aether_trike', techNode: 'tm_saddle_q', cost: { alloy: 12, chip: 5, energy_core: 2 } },
  { outPet: 'aether_rex', techNode: 'tm_saddle_q', cost: { alloy: 18, chip: 8, energy_core: 4 } },
  // Tools & Utility
  { out: 'spyglass', qty: 1, techNode: 'tl_spyglass', cost: { wood: 3, crystal: 1 } },
  { out: 'flippers', qty: 1, techNode: 'tl_flippers', cost: { hide: 6, shell: 3, fiber: 4 } },
  { out: 'grappling_hook', qty: 1, techNode: 'tl_hook', cost: { iron_ingot: 3, fiber: 4 } },
  { out: 'smoke_bomb', qty: 2, techNode: 'tl_grenades', cost: { sulfur: 1, wood: 2 } },
  { out: 'stun_grenade', qty: 2, techNode: 'tl_grenades', cost: { sulfur: 2, iron_ore: 2 } },
  { out: 'flare', qty: 3, techNode: 'tl_grenades', cost: { sulfur: 1, fiber: 2 } },
  { out: 'tame_booster', qty: 1, techNode: 'tl_boosters', cost: { berry: 4, amber: 1 } },
  { out: 'pet_exp_potion', qty: 1, techNode: 'tl_boosters', cost: { prime_meat: 2, element_crystal: 1 } },
  { out: 'mindwipe_tonic', qty: 1, techNode: 'tl_mindwipe', cost: { element_crystal: 3, venom: 2 } },
  { out: 'protect_charm', qty: 1, techNode: 'w_elem_xbow', craftTime: 14, cost: { crystal: 4, element_crystal: 3, black_pearl: 1 } },
  { out: 'awakening_elixir', qty: 1, techNode: 'tl_mindwipe', cost: { element_crystal: 4, black_pearl: 1 } },
  // 5 Super Boss Blueprint Recipes (Di Vật Boss)
  { outWeapon: 'boss_arachne_bow', techNode: 'tek_arachne', cost: { chitin: 18, venom: 12, element_crystal: 8, boss_tribute: 1 } },
  { outArmor: 'armor_arachne', techNode: 'tek_arachne', cost: { chitin: 16, hide: 12, venom: 8, boss_tribute: 1 } },
  { outWeapon: 'boss_wendigo_scythe', techNode: 'tek_wendigo', cost: { ice_crystal: 14, alloy: 12, element_crystal: 10, boss_tribute: 1 } },
  { outArmor: 'armor_wendigo', techNode: 'tek_wendigo', cost: { fur: 18, ice_crystal: 12, hide: 10, boss_tribute: 1 } },
  { outWeapon: 'boss_ignis_cannon', techNode: 'tek_ignis', cost: { lava_stone: 16, alloy: 14, energy_core: 4, boss_tribute: 1 } },
  { outWeapon: 'boss_ignis_blade', techNode: 'tek_ignis', cost: { lava_stone: 14, iron_ingot: 16, element_crystal: 10, boss_tribute: 1 } },
  { outWeapon: 'boss_leviathan_trident', techNode: 'tek_leviathan', cost: { black_pearl: 12, pearl: 16, energy_core: 5, boss_tribute: 1 } },
  { outArmor: 'armor_leviathan', techNode: 'tek_leviathan', cost: { black_pearl: 10, shell: 14, alloy: 12, boss_tribute: 1 } },
  { outWeapon: 'boss_aether_railgun', techNode: 'tek_chronos', cost: { alloy: 24, chip: 14, energy_core: 8, element_crystal: 16 } },
  { outArmor: 'armor_aether', techNode: 'tek_chronos', cost: { alloy: 22, chip: 12, energy_core: 7, black_pearl: 6 } },
  { out: 'super_emp_cell', qty: 5, techNode: 'tek_chronos', cost: { alloy: 4, chip: 3, energy_core: 1 } }
];

// 8 Substat Reroll / Elemental Infuse options for Equipment & Saddles
window.KNG.ENHANCE_SUBSTATS = [
  { id: 'fire_rate', label: '+15% Tốc độ bắn/đánh', kind: 'speed' },
  { id: 'crit_dmg', label: '+28% Sát thương chí mạng', kind: 'crit' },
  { id: 'torpor_plus', label: '+22 Điểm gây mê Torpor', kind: 'torpor' },
  { id: 'mount_spd', label: '+18% Tốc độ chạy thú cưỡi', kind: 'mount' },
  { id: 'elem_burn', label: '🔥 Đòn đánh kèm Cháy (Hỏa)', elem: 'fire' },
  { id: 'elem_freeze', label: '❄️ Đòn đánh kèm Đóng Băng', elem: 'ice' },
  { id: 'elem_shock', label: '⚡ Đòn đánh kèm Giật Sét', elem: 'lightning' },
  { id: 'elem_venom', label: '☣️ Đòn đánh kèm Nhiễm Độc', elem: 'poison' }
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

// Base Crafting Time per Tier (seconds) for Background Crafting Queue
window.KNG.getRecipeCraftTime = function(recipe) {
  if (!recipe) return 2.0;
  if (typeof recipe.craftTime === 'number' && recipe.craftTime > 0) return recipe.craftTime;
  if (recipe.outPet) return 28.0;
  const node = (window.KNG.TECH_NODES || []).find(x => x.id === recipe.techNode);
  const era = node ? node.era : '';
  if (era === 'Di Vật Boss') return 32.0;
  if (era === 'Quang Tử') {
    if (recipe.out === 'plasma_cell' || recipe.out === 'emp_cell' || recipe.out === 'capsule') return 12.0;
    return 24.0;
  }
  if (era === 'Hỏa Lực') {
    if (recipe.out === 'acid_flask' || recipe.out === 'smoke_bomb' || recipe.out === 'stun_grenade' || recipe.out === 'flare') return 6.0;
    if (recipe.out && recipe.out.startsWith('kibble')) return 10.5;
    return 13.0;
  }
  if (era === 'Kim Khí') {
    if (recipe.out === 'iron_ingot' || recipe.out === 'ammo' || recipe.out === 'narcotic') return 4.5;
    return 6.0;
  }
  // Tier 1: Đồ Đá / basic / food
  if (recipe.out === 'tranq_dart' || recipe.out === 'kibble_basic') return 2.0;
  return 1.6;
};
