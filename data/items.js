window.KNG = window.KNG || {};

window.KNG.ARK_ITEM_BALANCE_VERSION = '1.8.5';

// 5 Equipment & Blueprint Rarity Tiers
window.KNG.RARITIES = [
  { id: 'common', name: 'Thô sơ', color: '#e6e8ec', mult: 1.0 },
  { id: 'uncommon', name: 'Bền bỉ', color: '#5be068', mult: 1.24 },
  { id: 'rare', name: 'Tinh xảo', color: '#45b8ff', mult: 1.52 },
  { id: 'epic', name: 'Sử thi', color: '#c46bff', mult: 1.86 },
  { id: 'legendary', name: 'Truyền thuyết', color: '#ffae2b', mult: 2.3 }
];

// 41 Materials + Foods + Tactical/Utility Items + Ammo + Saddles + 6 Seals (with ARK weight & maxStack)
window.KNG.ITEMS = {
  // === MATERIALS ===
  wood: { name: 'Gỗ Thường', icon: '🪵', type: 'mat', weight: 0.22, maxStack: 100 },
  ancient_wood: { name: 'Gỗ Cổ Thụ', icon: '🌳', type: 'mat', weight: 0.32, maxStack: 100 },
  bamboo: { name: 'Tre Trúc', icon: '🎋', type: 'mat', weight: 0.16, maxStack: 100 },
  fiber: { name: 'Sợi Thực Vật', icon: '🧵', type: 'mat', weight: 0.02, maxStack: 200 },
  thatch: { name: 'Rơm / Cành Khô', icon: '🌾', type: 'mat', weight: 0.04, maxStack: 200 },
  seed: { name: 'Hạt Giống', icon: '🌱', type: 'mat', weight: 0.02, maxStack: 100 },
  resin: { name: 'Nhựa Cây', icon: '🍯', type: 'mat', weight: 0.08, maxStack: 100 },
  stone: { name: 'Đá Cuội', icon: '🪨', type: 'mat', weight: 0.28, maxStack: 100 },
  flint: { name: 'Đá Lửa', icon: '🪨', type: 'mat', weight: 0.12, maxStack: 100 },
  limestone: { name: 'Đá Vôi', icon: '◻️', type: 'mat', weight: 0.28, maxStack: 100 },
  granite: { name: 'Đá Hoa Cương', icon: '🧱', type: 'mat', weight: 0.40, maxStack: 100 },
  obsidian: { name: 'Hắc Diện Thạch', icon: '⬛', type: 'mat', weight: 0.50, maxStack: 100 },
  iron_ore: { name: 'Quặng Sắt', icon: '⛓', type: 'mat', weight: 0.42, maxStack: 100 },
  iron_ingot: { name: 'Thỏi Sắt', icon: '🧲', type: 'mat', weight: 0.32, maxStack: 100 },
  gold_ore: { name: 'Quặng Vàng', icon: '🪙', type: 'mat', weight: 0.45, maxStack: 100 },
  crystal: { name: 'Pha Lê Trắng', icon: '💠', type: 'mat', weight: 0.35, maxStack: 100 },
  red_crystal: { name: 'Pha Lê Đỏ', icon: '♦️', type: 'mat', weight: 0.38, maxStack: 100 },
  blue_crystal: { name: 'Pha Lê Xanh', icon: '🔹', type: 'mat', weight: 0.38, maxStack: 100 },
  amber: { name: 'Hổ Phách Cổ', icon: '🟠', type: 'mat', weight: 0.15, maxStack: 100 },
  hide: { name: 'Da Thú', icon: '🧶', type: 'mat', weight: 0.06, maxStack: 200 },
  fur: { name: 'Lông Thú Dày', icon: '🦊', type: 'mat', weight: 0.08, maxStack: 200 },
  feather: { name: 'Lông Vũ', icon: '🪶', type: 'mat', weight: 0.03, maxStack: 200 },
  bone: { name: 'Xương Cổ', icon: '🦴', type: 'mat', weight: 0.12, maxStack: 100 },
  ancient_horn: { name: 'Sừng Cổ Đại', icon: '📯', type: 'mat', weight: 0.25, maxStack: 50 },
  chitin: { name: 'Vỏ Cứng Chitin', icon: '🐚', type: 'mat', weight: 0.08, maxStack: 100 },
  pearl: { name: 'Ngọc Trai Trắng', icon: '🫧', type: 'mat', weight: 0.08, maxStack: 100 },
  black_pearl: { name: 'Ngọc Trai Đen', icon: '⚫', type: 'mat', weight: 0.15, maxStack: 100 },
  shell: { name: 'Vỏ Sò', icon: '🦪', type: 'mat', weight: 0.08, maxStack: 100 },
  ice_crystal: { name: 'Tinh Thể Băng', icon: '🧊', type: 'mat', weight: 0.28, maxStack: 100 },
  lava_stone: { name: 'Đá Dung Nham', icon: '🌋', type: 'mat', weight: 0.42, maxStack: 100 },
  sulfur: { name: 'Lưu Huỳnh', icon: '🟡', type: 'mat', weight: 0.22, maxStack: 100 },
  venom: { name: 'Tuyến Độc', icon: '☠️', type: 'mat', weight: 0.10, maxStack: 100 },
  venom_fang: { name: 'Nanh Độc', icon: '🦷', type: 'mat', weight: 0.10, maxStack: 100 },
  acid_gland: { name: 'Tuyến Axit', icon: '🧪', type: 'mat', weight: 0.12, maxStack: 100 },
  oil: { name: 'Dầu Thô', icon: '🛢', type: 'mat', weight: 0.25, maxStack: 100 },
  alloy: { name: 'Hợp Kim Cổ', icon: '🔩', type: 'mat', weight: 0.36, maxStack: 100 },
  chip: { name: 'Chip Mạch', icon: '💾', type: 'mat', weight: 0.08, maxStack: 100 },
  optic_wire: { name: 'Dây Dẫn Quang', icon: '🔌', type: 'mat', weight: 0.08, maxStack: 100 },
  energy_core: { name: 'Lõi Quang Tử', icon: '🔋', type: 'mat', weight: 0.25, maxStack: 50 },
  element_crystal: { name: 'Tinh Thể Nguyên Tố', icon: '💎', type: 'mat', weight: 0.18, maxStack: 100 },
  tech_scrap: { name: 'Linh Kiện Thép', icon: '⚙️', type: 'mat', weight: 0.22, maxStack: 100 },
  charcoal: { name: 'Than Củi', icon: '🪨', type: 'mat', weight: 0.08, maxStack: 200, desc: 'Nhiên liệu cháy lâu gấp 2.5 lần Gỗ & nguyên liệu chế Bột Thuốc Nổ.' },
  glass: { name: 'Thủy Tinh Nung', icon: '🪟', type: 'mat', weight: 0.20, maxStack: 100, desc: 'Thủy tinh & gạch chịu nhiệt nung từ Đá Cuội và Đá Lửa.' },
  gasoline: { name: 'Xăng Tinh Luyện', icon: '⛽', type: 'mat', weight: 0.18, maxStack: 100, desc: 'Nhiên liệu siêu cấp Lò Nung (100s/bình — gấp 4× Than Củi & tăng tốc nung +25%), chưng từ Dầu Thô & Da Thú.' },
  cement: { name: 'Xi Măng Gia Cường', icon: '🧱', type: 'mat', weight: 0.24, maxStack: 100, desc: 'Vữa xây dựng chế từ Đá Vôi & Đá Hoa Cương, dùng nâng cấp Doanh Trại & nung Hắc Diện Thạch tổng hợp.' },
  gunpowder: { name: 'Bột Thuốc Nổ', icon: '🧨', type: 'mat', weight: 0.10, maxStack: 200, desc: 'Thuốc súng tinh chế từ Than Củi & Lưu Huỳnh, dùng sản xuất đạn số lượng lớn.' },

  // === FOODS & UTILITY CONSUMABLES (ARK v1.8.5 Healing/Food/Stamina/Torpor/Weight) ===
  berry: { name: 'Quả Dại', icon: '🍒', type: 'food', heal: 8, foodRestore: 12, staRestore: 4, tamePower: 20, effKeep: 0.72, weight: 0.04, maxStack: 100 },
  meat: { name: 'Thịt Sống', icon: '🥩', type: 'food', heal: 12, foodRestore: 20, staRestore: 0, tamePower: 28, effKeep: 0.78, weight: 0.10, maxStack: 40 },
  fish: { name: 'Cá Tươi', icon: '🐟', type: 'food', heal: 10, foodRestore: 18, staRestore: 0, tamePower: 26, effKeep: 0.78, weight: 0.08, maxStack: 40 },
  cooked_meat: { name: 'Thịt/Cá Nướng', icon: '🍖', type: 'food', heal: 32, foodRestore: 45, staRestore: 6, tamePower: 42, effKeep: 0.88, weight: 0.08, maxStack: 40 },
  prime_meat: { name: 'Thịt Đùi Thượng Hạng', icon: '🍗', type: 'food', heal: 55, foodRestore: 65, staRestore: 10, tamePower: 72, effKeep: 0.96, weight: 0.14, maxStack: 20 },
  cooked_prime: { name: 'Thịt Đùi Nướng', icon: '🍖', type: 'food', heal: 72, foodRestore: 82, staRestore: 16, tamePower: 84, effKeep: 0.98, weight: 0.10, maxStack: 20 },
  kibble: { name: 'Bánh Dinh Dưỡng (Kibble)', icon: '🧁', type: 'food', heal: 75, foodRestore: 80, staRestore: 20, tamePower: 98, effKeep: 1.0, weight: 0.06, maxStack: 50 },
  // 4 Unfertilized Eggs (food & Kibble ingredients)
  egg_small: { name: 'Trứng Nhỏ (Chưa thụ tinh)', icon: '🥚', type: 'food', heal: 12, foodRestore: 28, staRestore: 12, tamePower: 26, effKeep: 0.8, weight: 0.12, maxStack: 40 },
  egg_med: { name: 'Trứng Vừa (Chưa thụ tinh)', icon: '🥚', type: 'food', heal: 22, foodRestore: 45, staRestore: 20, tamePower: 34, effKeep: 0.85, weight: 0.22, maxStack: 30 },
  egg_large: { name: 'Trứng Lớn (Chưa thụ tinh)', icon: '🥚', type: 'food', heal: 35, foodRestore: 70, staRestore: 32, tamePower: 46, effKeep: 0.9, weight: 0.35, maxStack: 20 },
  egg_special: { name: 'Trứng Đặc Biệt (Chưa thụ tinh)', icon: '🥚', type: 'food', heal: 55, foodRestore: 95, staRestore: 45, tamePower: 60, effKeep: 0.94, weight: 0.50, maxStack: 10 },
  // 4 Kibble Tiers (2x speed, max +50% bonus level!)
  kibble_basic: { name: 'Kibble Cơ Bản', icon: '🧁', type: 'food', heal: 45, foodRestore: 50, staRestore: 12, tamePower: 82, effKeep: 1.0, kibbleTier: 1, weight: 0.06, maxStack: 50 },
  kibble_regular: { name: 'Kibble Trung Cấp', icon: '🧁', type: 'food', heal: 60, foodRestore: 65, staRestore: 18, tamePower: 96, effKeep: 1.0, kibbleTier: 2, weight: 0.06, maxStack: 50 },
  kibble_superior: { name: 'Kibble Thượng Hạng', icon: '🧁', type: 'food', heal: 80, foodRestore: 85, staRestore: 25, tamePower: 114, effKeep: 1.0, kibbleTier: 3, weight: 0.06, maxStack: 50 },
  kibble_exceptional: { name: 'Kibble Đặc Biệt', icon: '🧁', type: 'food', heal: 105, foodRestore: 105, staRestore: 35, tamePower: 132, effKeep: 1.0, kibbleTier: 4, weight: 0.06, maxStack: 50 },
  heal_potion: { name: 'Thuốc Hồi Máu', icon: '🧪', type: 'food', heal: 180, foodRestore: 12, staRestore: 20, weight: 0.10, maxStack: 20 },
  mindwipe_tonic: { name: 'Thuốc Tẩy Điểm Tiềm Năng', icon: '🔄', type: 'util', weight: 0.15, maxStack: 5, desc: 'Hoàn trả toàn bộ Điểm Tiềm Năng nhân vật & thú đang gọi để cộng lại.' },
  protect_charm: { id: 'protect_charm', name: 'Bùa Bảo Hộ Cường Hóa', icon: '🛡️', type: 'util', weight: 0.08, maxStack: 10, desc: 'Tự động kích hoạt tại Đài Cường Hóa để giữ cấp khi đập đồ +6 trở lên (không bấm dùng trực tiếp).' },
  tame_booster: { name: 'Thuốc Tăng Tốc Thuần Hóa', icon: '💚', type: 'util', weight: 0.10, maxStack: 10, desc: 'Tăng gấp đôi tốc độ thuần hóa trong 60 giây.' },
  pet_exp_potion: { name: 'Thuốc Tăng EXP Thú', icon: '✨', type: 'util', weight: 0.10, maxStack: 20, desc: 'Cộng ngay +800 EXP cho thú đang xuất chiến.' },
  awakening_elixir: { name: 'Thuốc Thức Tỉnh Nguyên Tố', icon: '⚗️', type: 'util', weight: 0.15, maxStack: 5, desc: 'Tăng +20% HP & ATK vĩnh viễn cho thú đang gọi (1 lần).' },
  flare: { name: 'Pháo Sáng', icon: '🎆', type: 'util', weight: 0.08, maxStack: 30, desc: 'Chiếu sáng xuyên đêm/hang, lộ sinh vật trên minimap & xua đuổi thú ăn thịt nhỏ trong 30s.' },

  // === ARK TOOLS & TACTICAL ===
  narcotic: { name: 'Thuốc Gây Mê Đậm Đặc', icon: '💉', type: 'tame', torporFill: 80, torporRestore: 80, torporDamage: 40, weight: 0.06, maxStack: 100 },
  capsule: { name: 'Viên Nang Thu Thú', icon: '🔮', type: 'tame', weight: 0.15, maxStack: 30, desc: 'Dùng gần sinh vật hoang dã đang ngủ/EMP (≤240px, trừ Boss): +45% tiến trình thuần hóa & +15% hiệu suất (đạt 100% thuần hóa ngay lập tức).' },
  cryopod: { name: 'Viên Nang Đông Lạnh Cryopod', icon: '❄️', type: 'utility', weight: 0.25, maxStack: 10, desc: 'Thu gọn thú cưng gần bạn (≤220px) vào Đông Lạnh (+15% HP, đóng băng đói & trưởng thành) hoặc mở danh sách thả thú ngay tại chỗ (hoàn lại 1 Cryopod rỗng khi thả).' },
  smoke_bomb: { name: 'Bom Khói', icon: '💨', type: 'util', weight: 0.15, maxStack: 20, desc: 'Tạo màn khói khiến quái mất mục tiêu 5 giây.' },
  stun_grenade: { name: 'Lựu Đạn Choáng', icon: '💣', type: 'util', weight: 0.18, maxStack: 20, desc: 'Làm choáng mọi quái xung quanh trong 4 giây.' },
  bola: { name: 'Bola Trói Chân', icon: '🪢', type: 'snare', snareTier: 1, snareDur: 15, weight: 0.25, maxStack: 20, desc: 'Ném trói chân sinh vật cỡ nhỏ trong 15 giây (Boss miễn nhiễm).' },
  net_medium: { name: 'Lưới Bắt Cỡ Vừa', icon: '🕸️', type: 'snare', snareTier: 2, snareDur: 14, weight: 0.45, maxStack: 15, desc: 'Bắn lưới trói sinh vật cỡ nhỏ & vừa trong 14 giây (Boss miễn nhiễm).' },
  net_large: { name: 'Lưới Cáp Khổng Lồ', icon: '🥅', type: 'snare', snareTier: 3, snareDur: 12, weight: 0.80, maxStack: 10, desc: 'Bắn lưới cáp trói mọi sinh vật kể cả cỡ lớn trong 12 giây (Boss miễn nhiễm).' },
  spyglass: { name: 'Ống Nhòm (Spyglass)', icon: '🔭', type: 'tool', weight: 0.6, maxStack: 1 },
  flippers: { name: 'Chân Vịt Da Cá (Bơi 100%)', icon: '🤿', type: 'gear', weight: 1.2, maxStack: 1, desc: 'Xóa phạt làm chậm 55% khi bơi dưới nước.' },
  grappling_hook: { name: 'Dây Móc Leo Núi', icon: '🪝', type: 'tool', weight: 1.0, maxStack: 5 },
  hacker_tool: { name: 'Bộ Giải Mã Thú Cơ Khí', icon: '📟', type: 'tool', weight: 0.8, maxStack: 5 },

  // === AMMO ===
  ammo: { name: 'Đạn Thường', icon: '🔹', type: 'ammo', weight: 0.02, maxStack: 200 },
  tranq_dart: { name: 'Đạn Gây Mê', icon: '💉', type: 'ammo', weight: 0.02, maxStack: 100 },
  emp_cell: { name: 'Pin EMP', icon: '⚡', type: 'ammo', weight: 0.05, maxStack: 100, empPower: 90 },
  super_emp_cell: { name: 'Đạn Siêu Xung EMP Cao Cấp', icon: '⚡', type: 'ammo', weight: 0.08, maxStack: 50, empPower: 180 },
  plasma_cell: { name: 'Pin Plasma', icon: '🔷', type: 'ammo', weight: 0.06, maxStack: 100 },
  acid_flask: { name: 'Bình Axit', icon: '🧫', type: 'ammo', weight: 0.08, maxStack: 50 },

  // === SADDLES (with base Armor matching ARK damage formula) ===
  saddle_land: { name: 'Yên Da Thô (Cạn)', icon: '🐎', type: 'saddle', habitat: 'land', armor: 25, weight: 2.5, maxStack: 1 },
  saddle_water: { name: 'Yên Bọc Thép (Nước)', icon: '🐬', type: 'saddle', habitat: 'water', armor: 35, weight: 3.5, maxStack: 1 },
  saddle_air: { name: 'Yên Hạng Nặng (Bay)', icon: '🪽', type: 'saddle', habitat: 'air', armor: 40, weight: 3.0, maxStack: 1 },
  saddle_quantum: { name: 'Yên Quang Tử', icon: '💠', type: 'saddle', habitat: 'all', armor: 75, weight: 4.0, maxStack: 1 },

  // === 6 SEALS + BOSS TRIBUTE ===
  seal_moc: { name: 'Ấn Mộc Linh', icon: '🌿', type: 'seal', weight: 0.2, maxStack: 10 },
  seal_doc: { name: 'Ấn Độc Chướng', icon: '☣️', type: 'seal', weight: 0.2, maxStack: 10 },
  seal_nham: { name: 'Ấn Nham Thạch', icon: '🪨', type: 'seal', weight: 0.2, maxStack: 10 },
  seal_hai: { name: 'Ấn Hải Triều', icon: '🌊', type: 'seal', weight: 0.2, maxStack: 10 },
  seal_bang: { name: 'Ấn Băng Tâm', icon: '❄️', type: 'seal', weight: 0.2, maxStack: 10 },
  seal_hoa: { name: 'Ấn Hỏa Ngục', icon: '🔥', type: 'seal', weight: 0.2, maxStack: 10 },
  boss_tribute: { name: 'Cổ Vật Triệu Hồi Boss', icon: '🏺', type: 'seal', weight: 0.4, maxStack: 20 }
};

// 33 Weapons & Tools (27 standard + 6 Legendary Boss Weapons)
// ARK v1.8.5 Torpor Ratios:
//   - Fists: 1.5x | Spiked Club: 2.5x
//   - Blowpipe / Air Tranq (Bow/Crossbow Tranq Arrow): torpor = 4.5x dmg
//   - Tranq Rifle (Longneck Tranq Dart): torpor = 8.5x dmg
//   - EMP Gun: empDamage calibrated to Mecha baseEmp (130–480)
window.KNG.WEAPONS = [
  { id: 'fists', name: 'Tay Không', icon: '✊', era: 'Đồ Đá', mode: 'melee', dmg: 8, damage: 8, torpor: 12, torporDamage: 12, range: 58, cd: 0.34, durability: 0, weight: 0, reqLv: 1, color: '#fff3d6' },
  { id: 'stone_axe', name: 'Rìu Đá', icon: '🪓', era: 'Đồ Đá', mode: 'melee', dmg: 16, damage: 16, range: 64, cd: 0.36, durability: 65, weight: 2.5, reqLv: 1, toolTier: 1, color: '#cfd6e0', harvest: 'wood' },
  { id: 'stone_pick', name: 'Cuốc Đá', icon: '⛏', era: 'Đồ Đá', mode: 'melee', dmg: 14, damage: 14, range: 64, cd: 0.36, durability: 65, weight: 2.5, reqLv: 1, toolTier: 1, color: '#b5bec9', harvest: 'stone' },
  { id: 'bone_spear', name: 'Giáo Gỗ / Xương', icon: '🦴', era: 'Đồ Đá', mode: 'melee', dmg: 24, damage: 24, range: 76, cd: 0.34, durability: 75, weight: 2.8, reqLv: 2, color: '#f0e8d0' },
  { id: 'spiked_club', name: 'Chùy Gai', icon: '🏏', era: 'Đồ Đá', mode: 'melee', dmg: 14, damage: 14, torpor: 35, torporDamage: 35, range: 68, cd: 0.44, durability: 60, weight: 2.5, reqLv: 2, color: '#c48f5a' },
  { id: 'bow', name: 'Cung Săn', icon: '🏹', era: 'Đồ Đá', mode: 'ranged', dmg: 22, damage: 22, range: 380, speed: 540, cd: 0.36, durability: 80, weight: 2.5, reqLv: 5, color: '#d9a45c' },
  { id: 'blowpipe', name: 'Ống Thổi Mê', icon: '🎋', era: 'Đồ Đá', mode: 'tranq', dmg: 8, damage: 8, torpor: 36, torporDamage: 36, range: 340, speed: 500, cd: 0.48, durability: 80, weight: 1.8, reqLv: 1, ammo: 'tranq_dart', color: '#9eff78' },
  { id: 'iron_axe', name: 'Rìu Sắt', icon: '🪓', era: 'Kim Khí', mode: 'melee', dmg: 34, damage: 34, range: 68, cd: 0.34, durability: 160, weight: 3.5, reqLv: 21, toolTier: 2, color: '#a8d1f0', harvest: 'wood' },
  { id: 'iron_pick', name: 'Cuốc Sắt', icon: '⛏', era: 'Kim Khí', mode: 'melee', dmg: 30, damage: 30, range: 68, cd: 0.34, durability: 160, weight: 3.5, reqLv: 21, toolTier: 2, color: '#98bdd9', harvest: 'stone' },
  { id: 'iron_sword', name: 'Kiếm Thép', icon: '⚔️', era: 'Kim Khí', mode: 'melee', dmg: 44, damage: 44, range: 76, cd: 0.30, durability: 180, weight: 4.0, reqLv: 21, color: '#d9ebff' },
  { id: 'repeat_xbow', name: 'Nỏ Liên Thanh', icon: '🏹', era: 'Kim Khí', mode: 'ranged', dmg: 32, damage: 32, range: 410, speed: 620, cd: 0.24, durability: 150, weight: 3.8, reqLv: 28, color: '#e6c27a' },
  { id: 'harpoon_gun', name: 'Súng Lao Móc', icon: '🪝', era: 'Kim Khí', mode: 'harpoon', dmg: 42, damage: 42, range: 440, speed: 580, cd: 0.52, durability: 140, weight: 4.2, reqLv: 38, color: '#8ad4e8' },
  { id: 'pistol', name: 'Súng Lục', icon: '🔫', era: 'Kim Khí', mode: 'ranged', dmg: 34, damage: 34, range: 440, speed: 700, cd: 0.26, durability: 160, weight: 3.2, reqLv: 48, ammo: 'ammo', color: '#ffe899' },
  { id: 'fire_xbow', name: 'Nỏ Lửa', icon: '🔥', era: 'Hỏa Lực', mode: 'ranged', dmg: 40, damage: 40, range: 410, speed: 560, cd: 0.42, durability: 170, weight: 4.0, reqLv: 61, elem: 'fire', color: '#ff6d2e' },
  { id: 'ice_xbow', name: 'Nỏ Băng', icon: '❄️', era: 'Hỏa Lực', mode: 'ranged', dmg: 38, damage: 38, range: 410, speed: 560, cd: 0.42, durability: 170, weight: 4.0, reqLv: 61, elem: 'ice', color: '#4ee6ff' },
  { id: 'volt_xbow', name: 'Nỏ Điện', icon: '⚡', era: 'Hỏa Lực', mode: 'ranged', dmg: 42, damage: 42, range: 420, speed: 600, cd: 0.39, durability: 170, weight: 4.0, reqLv: 61, elem: 'lightning', color: '#ffe44a' },
  { id: 'rifle', name: 'Súng Trường', icon: '🔫', era: 'Hỏa Lực', mode: 'ranged', dmg: 48, damage: 48, range: 510, speed: 780, cd: 0.23, durability: 200, weight: 5.5, reqLv: 75, ammo: 'ammo', color: '#ffd966' },
  { id: 'shotgun', name: 'Shotgun', icon: '💥', era: 'Hỏa Lực', mode: 'spread', pellets: 5, dmg: 26, damage: 26, range: 270, speed: 640, cd: 0.62, durability: 190, weight: 6.0, reqLv: 92, ammo: 'ammo', color: '#ffae42' },
  { id: 'sniper', name: 'Sniper', icon: '🎯', era: 'Hỏa Lực', mode: 'ranged', dmg: 125, damage: 125, range: 720, speed: 1020, cd: 0.88, durability: 220, weight: 7.0, reqLv: 110, crit: 0.4, ammo: 'ammo', color: '#fff3a1' },
  { id: 'grenade_launcher', name: 'Súng Phóng Lựu', icon: '💣', era: 'Hỏa Lực', mode: 'ranged', dmg: 105, damage: 105, range: 480, speed: 460, cd: 0.85, durability: 180, weight: 7.5, reqLv: 92, elem: 'fire', ammo: 'ammo', color: '#ff8a3d' },
  { id: 'air_tranq', name: 'Súng Hơi Gây Mê', icon: '💉', era: 'Kim Khí', mode: 'tranq', dmg: 14, damage: 14, torpor: 95, torporDamage: 95, range: 420, speed: 580, cd: 0.46, durability: 120, weight: 3.0, reqLv: 20, ammo: 'tranq_dart', color: '#8dff75' },
  { id: 'tranq_rifle', name: 'Súng Điện Từ Gây Mê', icon: '💉', era: 'Hỏa Lực', mode: 'tranq', dmg: 16, damage: 16, torpor: 240, torporDamage: 240, range: 480, speed: 660, cd: 0.42, durability: 180, weight: 4.5, reqLv: 65, ammo: 'tranq_dart', color: '#5eff9e' },
  { id: 'acid_gun', name: 'Súng Axit', icon: '🧪', era: 'Hỏa Lực', mode: 'ranged', dmg: 58, damage: 58, range: 440, speed: 540, cd: 0.35, durability: 185, weight: 5.0, reqLv: 110, ammo: 'acid_flask', elem: 'poison', color: '#6dff45' },
  { id: 'emp_gun', name: 'Súng Xung Điện EMP', icon: '⚡', era: 'Quang Tử', mode: 'emp', dmg: 24, damage: 24, emp: 120, empDamage: 120, range: 470, speed: 660, cd: 0.48, durability: 200, weight: 5.0, reqLv: 131, ammo: 'emp_cell', color: '#2ae8ff' },
  { id: 'plasma_sword', name: 'Kiếm Quang Tử', icon: '🗡', era: 'Quang Tử', mode: 'melee', dmg: 110, damage: 110, range: 96, cd: 0.26, durability: 320, weight: 4.5, reqLv: 131, toolTier: 3, color: '#00f2ff', elem: 'lightning' },
  { id: 'plasma_rifle', name: 'Súng Plasma', icon: '🔷', era: 'Quang Tử', mode: 'ranged', dmg: 96, damage: 96, range: 580, speed: 860, cd: 0.24, durability: 340, weight: 6.2, reqLv: 155, ammo: 'plasma_cell', color: '#38f9ff' },
  { id: 'ion_cannon', name: 'Đại Bác Ion', icon: '🌠', era: 'Quang Tử', mode: 'ranged', dmg: 168, damage: 168, range: 640, speed: 780, cd: 0.72, durability: 380, weight: 8.5, reqLv: 180, ammo: 'plasma_cell', elem: 'lightning', color: '#a8fbff' },
  // 6 Legendary Boss Weapons (Di Vật Boss)
  { id: 'boss_arachne_bow', name: 'Cung Kép Độc Nha Arachne', icon: '🏹', era: 'Di Vật Boss', mode: 'spread', pellets: 3, dmg: 152, damage: 152, range: 560, speed: 740, cd: 0.34, durability: 420, weight: 5.5, reqLv: 65, elem: 'poison', acid: true, color: '#7dff42', bossKey: 'boss_arachne' },
  { id: 'boss_wendigo_scythe', name: 'Lưỡi Hái Hàn Băng Wendigo', icon: '❄️', era: 'Di Vật Boss', mode: 'melee', dmg: 190, damage: 190, range: 122, cd: 0.32, durability: 460, weight: 6.5, reqLv: 75, elem: 'ice', iceWave: true, color: '#5be8ff', bossKey: 'boss_wendigo' },
  { id: 'boss_ignis_cannon', name: 'Đại Pháo Dung Nham Ignis', icon: '🌋', era: 'Di Vật Boss', mode: 'ranged', dmg: 240, damage: 240, range: 580, speed: 580, cd: 0.72, durability: 500, weight: 9.0, reqLv: 85, elem: 'fire', splashR: 92, ammo: 'plasma_cell', color: '#ff6a26', bossKey: 'boss_ignis_rex' },
  { id: 'boss_ignis_blade', name: 'Đại Kiếm Hỏa Long', icon: '🔥', era: 'Di Vật Boss', mode: 'melee', dmg: 210, damage: 210, range: 118, cd: 0.30, durability: 480, weight: 7.0, reqLv: 85, elem: 'fire', color: '#ff9436', bossKey: 'boss_ignis_rex' },
  { id: 'boss_leviathan_trident', name: 'Đinh Ba Lôi Thủy Leviathan', icon: '🔱', era: 'Di Vật Boss', mode: 'ranged', dmg: 225, damage: 225, range: 560, speed: 720, cd: 0.42, durability: 520, weight: 7.2, reqLv: 95, elem: 'lightning', chainLightning: true, infOxy: true, color: '#36f5ff', bossKey: 'boss_leviathan' },
  { id: 'boss_aether_railgun', name: 'Súng Pháo Từ Trường Railgun Aether', icon: '⚡', era: 'Di Vật Boss', mode: 'ranged', dmg: 325, damage: 325, range: 760, speed: 1150, cd: 0.78, durability: 600, weight: 9.5, reqLv: 100, crit: 0.45, armorPierce: true, ammo: 'plasma_cell', elem: 'lightning', color: '#00f7ff', bossKey: 'boss_chronos_prime' }
];

// 11 Armor Sets (with separated head/chest/legs/hands/feet breakdown, durability, weight & thermal resist)
// def === armor so js/game.js reads it seamlessly while ark_balance_engine.js applies: DamageTaken = RawDamage * (100 / (100 + TotalArmor))
window.KNG.ARMORS = [
  {
    id: 'armor_cloth', name: 'Giáp Vải Thô', icon: '👕', def: 15, armor: 15, hp: 20, spd: 8,
    durability: 120, weight: 3.0, heatResist: 15, coldResist: 8, reqLv: 1, color: '#d4c4a8',
    parts: { head: 3, chest: 4, legs: 4, hands: 2, feet: 2 }
  },
  {
    id: 'armor_hide', name: 'Giáp Da Thú', icon: '🦺', def: 32, armor: 32, hp: 45, spd: 6,
    durability: 220, weight: 6.5, heatResist: 10, coldResist: 25, reqLv: 8, color: '#a87042',
    parts: { head: 6, chest: 9, legs: 8, hands: 5, feet: 4 }
  },
  {
    id: 'armor_fur', name: 'Giáp Lông Thú', icon: '🧥', def: 48, armor: 48, hp: 85, spd: 3,
    durability: 320, weight: 10.0, heatResist: -15, coldResist: 75, reqLv: 24, color: '#d9c5a0',
    parts: { head: 10, chest: 14, legs: 12, hands: 6, feet: 6 }
  },
  {
    id: 'armor_chitin', name: 'Giáp Vỏ Cứng', icon: '🛡️', def: 75, armor: 75, hp: 150, spd: 1,
    durability: 450, weight: 11.5, heatResist: 12, coldResist: 15, reqLv: 40, color: '#7ca39c',
    parts: { head: 15, chest: 22, legs: 18, hands: 10, feet: 10 }
  },
  {
    id: 'diving_suit', name: 'Bộ Đồ Lặn Hải Triều', icon: '🤿', def: 80, armor: 80, hp: 170, spd: 4,
    durability: 480, weight: 12.0, heatResist: 25, coldResist: 45, reqLv: 55, swimMult: 1.25, waterStaMult: 0.3, diveLight: true, color: '#29b6e6',
    parts: { head: 16, chest: 24, legs: 20, hands: 10, feet: 10 }
  },
  {
    id: 'armor_steel', name: 'Giáp Thép', icon: '🦾', def: 115, armor: 115, hp: 220, spd: -2,
    durability: 720, weight: 16.5, heatResist: -8, coldResist: 20, reqLv: 72, color: '#9bb2c9',
    parts: { head: 22, chest: 34, legs: 28, hands: 16, feet: 15 }
  },
  {
    id: 'armor_quantum', name: 'Giáp Phản Lực Quang Tử', icon: '💠', def: 175, armor: 175, hp: 330, spd: 18,
    durability: 1100, weight: 14.0, heatResist: 60, coldResist: 60, reqLv: 135, swimMult: 1.35, waterStaMult: 0.2, diveLight: true, color: '#35f0ff',
    parts: { head: 34, chest: 52, legs: 42, hands: 24, feet: 23 }
  },
  // 4 Legendary Boss Armor Sets
  {
    id: 'armor_arachne', name: 'Giáp Tơ Bóng Đêm', icon: '🕸️', def: 150, armor: 150, hp: 280, spd: 14,
    durability: 920, weight: 10.5, heatResist: 40, coldResist: 35, reqLv: 65, poisonImmune: true, sneakSpdBonus: 0.15, color: '#7dff42', bossKey: 'boss_arachne',
    parts: { head: 30, chest: 44, legs: 36, hands: 20, feet: 20 }
  },
  {
    id: 'armor_wendigo', name: 'Giáp Lông Bão Tuyết', icon: '❄️', def: 185, armor: 185, hp: 380, spd: 8,
    durability: 1180, weight: 15.0, heatResist: 20, coldResist: 120, reqLv: 75, frostImmune: true, color: '#8ff0ff', bossKey: 'boss_wendigo',
    parts: { head: 37, chest: 54, legs: 44, hands: 25, feet: 25 }
  },
  {
    id: 'armor_leviathan', name: 'Bộ Giáp Thâm Hải Áp Suất Cao', icon: '🐙', def: 210, armor: 210, hp: 430, spd: 12,
    durability: 1350, weight: 16.0, heatResist: 50, coldResist: 90, reqLv: 95, swimMult: 1.5, waterStaMult: 0.12, diveLight: true, infOxy: true, color: '#2498d6', bossKey: 'boss_leviathan',
    parts: { head: 42, chest: 62, legs: 50, hands: 28, feet: 28 }
  },
  {
    id: 'armor_aether', name: 'Giáp Cơ Khí Trợ Lực Aether', icon: '⚙️', def: 260, armor: 260, hp: 520, spd: 24,
    durability: 1800, weight: 18.0, heatResist: 100, coldResist: 100, reqLv: 100, swimMult: 1.4, waterStaMult: 0.15, diveLight: true, infOxy: true, dashCdMult: 0.5, color: '#00f7ff', bossKey: 'boss_chronos_prime',
    parts: { head: 52, chest: 76, legs: 62, hands: 35, feet: 35 }
  }
];

// === v2.3.5: SINH ĐỦ 55 MẢNH GIÁP RỜI (11 BỘ × 5 Ô: NÓN, ÁO, QUẦN, GĂNG TAY, GIÀY) ===
(function initModularArmorPiecesV235() {
  const SLOT_KEYS = ['head', 'chest', 'legs', 'hands', 'feet'];
  const SLOT_ICONS = { head: '🪖', chest: '🦺', legs: '👖', hands: '🧤', feet: '🥾' };
  const SLOT_PREFIX = { head: 'Nón', chest: 'Áo', legs: 'Quần', hands: 'Găng Tay', feet: 'Giày' };
  const SET_SHORT_NAMES = {
    armor_cloth: 'Vải Thô',
    armor_hide: 'Da Thú',
    armor_fur: 'Lông Thú',
    armor_chitin: 'Vỏ Cứng',
    diving_suit: 'Đồ Lặn Hải Triều',
    armor_steel: 'Thép',
    armor_quantum: 'Quang Tử',
    armor_arachne: 'Tơ Bóng Đêm',
    armor_wendigo: 'Lông Bão Tuyết',
    armor_leviathan: 'Thâm Hải',
    armor_aether: 'Cơ Khí Aether'
  };
  const baseSets = window.KNG.ARMORS.slice();
  window.KNG.BASE_ARMORS = baseSets;
  window.KNG.ARMOR_PART_WEIGHTS = { head: 0.20, chest: 0.30, legs: 0.24, hands: 0.13, feet: 0.13 };

  const splitStat = (total, shares) => {
    const t = Number(total) || 0;
    const out = {};
    let used = 0;
    SLOT_KEYS.forEach(sk => {
      if (sk === 'chest') return;
      const v = Math.round(t * shares[sk]);
      out[sk] = v;
      used += v;
    });
    out.chest = t - used;
    return out;
  };

  baseSets.forEach(base => {
    base.setId = base.id;
    base.slot = 'chest';
    base.isLegacyBase = true;
    const parts = base.parts || {
      head: Math.round(base.def * 0.20),
      chest: Math.round(base.def * 0.30),
      legs: Math.round(base.def * 0.24),
      hands: Math.round(base.def * 0.13),
      feet: Math.max(1, base.def - Math.round(base.def * 0.20) - Math.round(base.def * 0.30) - Math.round(base.def * 0.24) - Math.round(base.def * 0.13))
    };
    const totalDef = Math.max(1, SLOT_KEYS.reduce((s, k) => s + (Number(parts[k]) || 0), 0));
    const shares = {};
    SLOT_KEYS.forEach(k => { shares[k] = (Number(parts[k]) || 0) / totalDef; });

    const hpMap = splitStat(base.hp || 0, shares);
    const spdMap = splitStat(base.spd || 0, shares);
    const heatMap = splitStat(base.heatResist || 0, shares);
    const coldMap = splitStat(base.coldResist || 0, shares);
    const shortName = SET_SHORT_NAMES[base.id] || base.name.replace(/^Giáp\s+/i, '');

    SLOT_KEYS.forEach(sk => {
      const pieceId = `${base.id}_${sk}`;
      if (window.KNG.ARMORS.some(a => a.id === pieceId)) return;
      const pieceName = (base.id === 'armor_steel' && (sk === 'chest' || sk === 'legs'))
        ? `${SLOT_PREFIX[sk]} Giáp ${shortName}`
        : `${SLOT_PREFIX[sk]} ${shortName}`;
      const piece = {
        id: pieceId,
        name: pieceName,
        icon: SLOT_ICONS[sk],
        def: Number(parts[sk]) || 1,
        armor: Number(parts[sk]) || 1,
        hp: hpMap[sk],
        spd: spdMap[sk],
        durability: Math.max(60, Math.round((base.durability || 120) * 0.85)),
        weight: Math.max(0.4, Math.round((base.weight || 4) * shares[sk] * 10) / 10),
        heatResist: heatMap[sk],
        coldResist: coldMap[sk],
        reqLv: base.reqLv || 1,
        color: base.color,
        bossKey: base.bossKey || null,
        isPiece: true,
        slot: sk,
        setId: base.id,
        setName: base.name
      };
      // Gắn đặc tính đặc biệt đúng từng mảnh hợp lý
      if (base.id === 'diving_suit') {
        if (sk === 'head') { piece.infOxy = true; piece.diveLight = true; }
        else if (sk === 'feet') { piece.swimMult = 1.25; }
        else if (sk === 'chest') { piece.waterStaMult = 0.3; }
      } else if (base.id === 'armor_quantum') {
        if (sk === 'head') { piece.diveLight = true; }
        else if (sk === 'feet') { piece.swimMult = 1.35; }
        else if (sk === 'chest') { piece.waterStaMult = 0.2; piece.diveLight = true; }
      } else if (base.id === 'armor_arachne') {
        if (sk === 'head' || sk === 'chest') { piece.poisonImmune = true; }
        if (sk === 'legs' || sk === 'feet') { piece.sneakSpdBonus = 0.08; }
      } else if (base.id === 'armor_wendigo') {
        if (sk === 'head' || sk === 'chest') { piece.frostImmune = true; }
      } else if (base.id === 'armor_leviathan') {
        if (sk === 'head') { piece.infOxy = true; piece.diveLight = true; }
        else if (sk === 'feet') { piece.swimMult = 1.5; }
        else if (sk === 'chest') { piece.waterStaMult = 0.12; }
      } else if (base.id === 'armor_aether') {
        if (sk === 'head') { piece.infOxy = true; piece.diveLight = true; }
        else if (sk === 'feet') { piece.swimMult = 1.4; piece.dashCdMult = 0.5; }
        else if (sk === 'chest') { piece.waterStaMult = 0.15; }
      }
      window.KNG.ARMORS.push(piece);
    });
  });

  window.KNG.computePlayerArmorStats = function(player, state) {
    const SLOT_KEYS_LOCAL = ['head', 'chest', 'hands', 'legs', 'feet'];
    const result = {
      def: 0, hp: 0, spd: 0, heatResist: 0, coldResist: 0, weight: 0,
      traits: { poisonImmune: false, frostImmune: false, infOxy: false, diveLight: false, swimMult: 0, waterStaMult: 1, dashCdMult: 1, sneakSpdBonus: 0 },
      setCounts: {},
      fullSetBonus: false,
      fullSetId: null,
      fullSetName: null,
      equippedCount: 0
    };
    if (!player) return result;
    const eq = player.equipSlots || { head: null, chest: player.armorId || null, hands: null, legs: null, feet: null };
    const armors = window.KNG.ARMORS || [];
    const rars = window.KNG.RARITIES || [];
    const getRarMult = (id) => {
      const rId = state && state.armorRarities ? state.armorRarities[id] : null;
      const ro = rars.find(r => r.id === rId);
      return ro ? ro.mult : 1.0;
    };
    const getEnhLv = (id) => (state && state.enhancements && state.enhancements['a:' + id] ? (Number(state.enhancements['a:' + id].lv) || 0) : 0);
    const isArmBroken = (id) => !!(window.KNG.ArkDurabilityV226 && window.KNG.ArkDurabilityV226.isBroken('armor', id, state));

    const entries = [];
    SLOT_KEYS_LOCAL.forEach(sk => {
      const id = eq[sk];
      if (!id) return;
      const obj = armors.find(a => a.id === id);
      if (obj) entries.push({ sk, obj });
    });
    if (!entries.length && player.armorId) {
      const legObj = armors.find(a => a.id === player.armorId);
      if (legObj) entries.push({ sk: 'chest', obj: legObj, legacyOnly: true });
    }
    result.equippedCount = entries.length;
    const setHealthy = {};

    entries.forEach(({ sk, obj, legacyOnly }) => {
      const broken = isArmBroken(obj.id);
      const rMult = getRarMult(obj.id);
      const eMult = 1 + getEnhLv(obj.id) * 0.10;
      const share = obj.isPiece ? 1.0 : ((legacyOnly || entries.length === 1) ? 1.0 : 0.30);
      const setId = obj.setId || obj.id;
      result.setCounts[setId] = (result.setCounts[setId] || 0) + 1;
      if (!broken) setHealthy[setId] = (setHealthy[setId] || 0) + 1;

      result.hp += Math.round((obj.hp || 0) * rMult * eMult * share);
      result.spd += Math.round((obj.spd || 0) * share);
      result.heatResist += Math.round((obj.heatResist || 0) * share);
      result.coldResist += Math.round((obj.coldResist || 0) * share);
      result.weight += (Number(obj.weight) || 0) * share;
      if (!broken) {
        result.def += Math.round((obj.def || obj.armor || 0) * rMult * eMult * share);
        if (obj.poisonImmune) result.traits.poisonImmune = true;
        if (obj.frostImmune) result.traits.frostImmune = true;
        if (obj.infOxy) result.traits.infOxy = true;
        if (obj.diveLight) result.traits.diveLight = true;
        if (obj.swimMult && obj.swimMult > result.traits.swimMult) result.traits.swimMult = obj.swimMult;
        if (obj.waterStaMult && obj.waterStaMult < result.traits.waterStaMult) result.traits.waterStaMult = obj.waterStaMult;
        if (obj.dashCdMult && obj.dashCdMult < result.traits.dashCdMult) result.traits.dashCdMult = obj.dashCdMult;
        if (obj.sneakSpdBonus) result.traits.sneakSpdBonus += obj.sneakSpdBonus;
      }
    });

    // Thưởng đủ bộ 5/5 cùng set (+15% tổng giáp & +15% kháng nhiệt)
    const fullEntry = Object.keys(result.setCounts).find(sid => result.setCounts[sid] >= 5 && (setHealthy[sid] || 0) > 0);
    if (fullEntry) {
      const baseSet = (window.KNG.BASE_ARMORS || armors).find(a => a.id === fullEntry);
      result.fullSetBonus = true;
      result.fullSetId = fullEntry;
      result.fullSetName = baseSet ? baseSet.name : fullEntry;
      result.def = Math.round(result.def * 1.15);
      result.heatResist = result.heatResist >= 0 ? Math.round(result.heatResist * 1.15) : Math.round(result.heatResist * 0.85);
      result.coldResist = result.coldResist >= 0 ? Math.round(result.coldResist * 1.15) : Math.round(result.coldResist * 0.85);
    }
    result.weight = Math.round(result.weight * 10) / 10;
    return result;
  };
})();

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
  { id: 'tm_blowpipe', tab: 'taming', era: 'Đồ Đá', name: 'Ống Thổi Mê, Đạn Mê & Thuốc Mê', icon: '🎋', reqLv: 1, req: null, cost: 0 },
  { id: 'tm_saddle_land', tab: 'taming', era: 'Đồ Đá', name: 'Yên Da Thô (Cạn)', icon: '🐎', reqLv: 6, req: 'tm_blowpipe', cost: 1 },
  { id: 'tm_air_tranq', tab: 'taming', era: 'Kim Khí', name: 'Súng Hơi Mê & Kibble Trung Cấp', icon: '💉', reqLv: 20, req: 'tm_saddle_land', cost: 2 },
  { id: 'tm_kibble', tab: 'taming', era: 'Kim Khí', name: 'Bánh Dinh Dưỡng (Kibble)', icon: '🧁', reqLv: 26, req: 'tm_air_tranq', cost: 2 },
  { id: 'tm_saddle_air', tab: 'taming', era: 'Kim Khí', name: 'Yên Hạng Nặng (Bay)', icon: '🪽', reqLv: 34, req: 'tm_kibble', cost: 2 },
  { id: 'tm_saddle_water', tab: 'taming', era: 'Kim Khí', name: 'Yên Bọc Thép (Nước)', icon: '🐬', reqLv: 38, req: 'tm_saddle_air', cost: 2 },
  { id: 'tm_tranq_rifle', tab: 'taming', era: 'Hỏa Lực', name: 'Súng Điện Từ Gây Mê', icon: '💉', reqLv: 65, req: 'tm_saddle_water', cost: 3 },
  { id: 'tm_emp_hacker', tab: 'taming', era: 'Quang Tử', name: 'Súng EMP & Bộ Giải Mã', icon: '⚡', reqLv: 131, req: 'tm_tranq_rifle', cost: 4 },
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
  { id: 'tut_tools', title: '1. Chế tạo Rìu hoặc Cuốc Đá', desc: 'Nhặt Đá vụn & đánh cây lấy Gỗ rồi mở Bàn Chế Tạo (hoặc Túi Đồ).', rewardExp: 120, rewardItems: { cooked_meat: 3, fiber: 6 } },
  { id: 'tut_cook', title: '2. Nấu Thịt tại Lửa Trại', desc: 'Tới Lửa Trại Chính (hoặc đặt Lửa Trại dã chiến) rồi nhấn nút Tương tác để nướng thịt.', rewardExp: 160, rewardItems: { tranq_dart: 10, berry: 8 } },
  { id: 'tut_tame', title: '3. Thuần hóa sinh vật đầu tiên', desc: 'Thuốc Gây Mê mở sớm ở nhánh Ống Thổi Mê — gây mê rồi cho ăn Kibble/Thịt (hoặc nhận nuôi con non).', rewardExp: 260, rewardItems: { hide: 8, wood: 10, capsule: 2 } },
  { id: 'tut_ride', title: '4. Chế tạo Yên & Cưỡi Thú', desc: 'Mở học Yên Da Thô trong Học Thức, gắn yên rồi chạm nút Tương tác để cưỡi thú.', rewardExp: 320, rewardItems: { kibble: 2, spyglass: 1 } },
  { id: 'tut_chest', title: '5. Khám phá 30 khu & Mở Rương', desc: 'Chạm Minimap (hoặc phím M) mở Bản Đồ Thế Giới Tương Tác và tìm mở 1 Rương Báu.', rewardExp: 500, rewardItems: { alloy: 6, element_crystal: 4, boss_tribute: 1 } }
];

// Crafting Bench Recipes mapped to individual techNode IDs (with ARK v1.8.5 craftExp)
window.KNG.RECIPES = [
  // Weapons
  { outWeapon: 'stone_axe', techNode: 'w_stone_tools', craftExp: 14, cost: { wood: 3, stone: 2 } },
  { outWeapon: 'stone_pick', techNode: 'w_stone_tools', craftExp: 14, cost: { wood: 3, stone: 3 } },
  { out: 'bola', qty: 2, techNode: 'w_stone_tools', craftExp: 14, cost: { wood: 3, stone: 3, fiber: 6, hide: 2 } },
  { out: 'net_medium', qty: 2, techNode: 'w_iron_tools', craftExp: 36, cost: { iron_ingot: 2, fiber: 14, hide: 6 } },
  { out: 'net_large', qty: 2, techNode: 'tm_tranq_rifle', craftExp: 72, cost: { alloy: 4, fiber: 18, chitin: 8, optic_wire: 2 } },
  { outWeapon: 'bone_spear', techNode: 'w_spear', craftExp: 18, cost: { wood: 4, bone: 2 } },
  { outWeapon: 'spiked_club', techNode: 'w_spear', craftExp: 18, cost: { wood: 4, fiber: 3 } },
  { outWeapon: 'bow', techNode: 'w_bow', craftExp: 24, cost: { wood: 5, fiber: 4 } },
  { out: 'iron_ingot', qty: 2, techNode: 'w_iron_tools', craftExp: 22, cost: { iron_ore: 2, wood: 1 }, requiresSmelter: true, station: 'smelter' },
  { outWeapon: 'iron_axe', techNode: 'w_iron_tools', craftExp: 52, cost: { iron_ingot: 3, wood: 3 } },
  { outWeapon: 'iron_pick', techNode: 'w_iron_tools', craftExp: 52, cost: { iron_ingot: 3, wood: 3 } },
  { outWeapon: 'iron_sword', techNode: 'w_iron_tools', craftExp: 65, cost: { iron_ingot: 4, hide: 2 } },
  { outWeapon: 'repeat_xbow', techNode: 'w_repeat_xbow', craftExp: 78, cost: { wood: 6, iron_ingot: 3 } },
  { outWeapon: 'harpoon_gun', techNode: 'w_harpoon', craftExp: 90, cost: { iron_ingot: 4, wood: 4 } },
  { out: 'ammo', qty: 15, techNode: 'w_pistol', craftExp: 20, cost: { iron_ore: 1, sulfur: 1 } },
  { out: 'ammo', qty: 30, techNode: 'w_pistol', craftExp: 32, craftTime: 3.0, cost: { iron_ingot: 2, gunpowder: 2 }, station: 'mecha_foundry' },
  { outWeapon: 'pistol', techNode: 'w_pistol', craftExp: 95, cost: { iron_ingot: 5, wood: 2, sulfur: 2 } },
  { outWeapon: 'fire_xbow', techNode: 'w_elem_xbow', craftExp: 120, cost: { wood: 6, lava_stone: 2, red_crystal: 2 } },
  { outWeapon: 'ice_xbow', techNode: 'w_elem_xbow', craftExp: 120, cost: { wood: 6, ice_crystal: 2, blue_crystal: 2 } },
  { outWeapon: 'volt_xbow', techNode: 'w_elem_xbow', craftExp: 125, cost: { wood: 6, chip: 2, element_crystal: 2 } },
  { outWeapon: 'rifle', techNode: 'w_rifle', craftExp: 150, cost: { iron_ingot: 6, alloy: 3 } },
  { outWeapon: 'shotgun', techNode: 'w_shotgun', craftExp: 165, cost: { iron_ingot: 6, alloy: 4 } },
  { outWeapon: 'grenade_launcher', techNode: 'w_shotgun', craftExp: 185, cost: { alloy: 7, sulfur: 4 } },
  { outWeapon: 'sniper', techNode: 'w_sniper', craftExp: 210, cost: { alloy: 6, crystal: 4 } },
  { out: 'acid_flask', qty: 5, techNode: 'w_sniper', craftExp: 32, cost: { acid_gland: 1, berry: 3 } },
  { outWeapon: 'acid_gun', techNode: 'w_sniper', craftExp: 195, cost: { alloy: 5, acid_gland: 2, crystal: 3 } },
  { outWeapon: 'plasma_sword', techNode: 'w_plasma_sword', craftExp: 320, cost: { alloy: 8, optic_wire: 3, energy_core: 2 } },
  { out: 'plasma_cell', qty: 6, techNode: 'w_plasma_rifle', craftExp: 48, cost: { alloy: 2, energy_core: 1 } },
  { outWeapon: 'plasma_rifle', techNode: 'w_plasma_rifle', craftExp: 380, cost: { alloy: 10, optic_wire: 4, energy_core: 3 } },
  { outWeapon: 'ion_cannon', techNode: 'w_ion_cannon', craftExp: 480, cost: { alloy: 14, chip: 6, energy_core: 4 } },
  // Armors
  { outArmor: 'armor_cloth', techNode: 'a_cloth', craftExp: 10, cost: { fiber: 5 } },
  { outArmor: 'armor_hide', techNode: 'a_hide', craftExp: 26, cost: { hide: 6, fiber: 4 } },
  { outArmor: 'armor_fur', techNode: 'a_fur', craftExp: 60, cost: { fur: 8, hide: 4 } },
  { outArmor: 'armor_chitin', techNode: 'a_chitin', craftExp: 92, cost: { chitin: 10, iron_ingot: 4 } },
  { outArmor: 'diving_suit', techNode: 'a_diving', craftExp: 120, cost: { hide: 8, chitin: 6, pearl: 2, iron_ingot: 4 } },
  { outArmor: 'armor_steel', techNode: 'a_steel', craftExp: 175, cost: { iron_ingot: 10, alloy: 3 } },
  { outArmor: 'armor_quantum', techNode: 'a_quantum', craftExp: 420, cost: { alloy: 12, black_pearl: 2, energy_core: 3 } },
  // Taming & Saddles
  { outWeapon: 'blowpipe', techNode: 'tm_blowpipe', craftExp: 15, cost: { wood: 4, fiber: 3 } },
  { out: 'tranq_dart', qty: 8, techNode: 'tm_blowpipe', craftExp: 12, cost: { wood: 2, berry: 2 } },
  { out: 'saddle_land', qty: 1, techNode: 'tm_saddle_land', craftExp: 42, cost: { hide: 6, wood: 5 } },
  { out: 'narcotic', qty: 2, techNode: 'tm_blowpipe', craftExp: 18, cost: { berry: 4, resin: 1 } },
  { outWeapon: 'air_tranq', techNode: 'tm_air_tranq', craftExp: 62, cost: { iron_ingot: 5, narcotic: 2 } },
  { out: 'saddle_water', qty: 1, techNode: 'tm_saddle_water', craftExp: 95, cost: { hide: 6, chitin: 4, iron_ingot: 3 } },
  { outWeapon: 'tranq_rifle', techNode: 'tm_tranq_rifle', craftExp: 145, cost: { alloy: 6, chip: 2, narcotic: 3 } },
  { out: 'kibble', qty: 2, techNode: 'tm_kibble', craftExp: 55, cost: { cooked_meat: 2, berry: 4, element_crystal: 1 } },
  { out: 'kibble_basic', qty: 2, techNode: 'tm_blowpipe', craftExp: 18, cost: { egg_small: 1, berry: 4, fiber: 3, cooked_meat: 1 } },
  { out: 'kibble_regular', qty: 2, techNode: 'tm_air_tranq', craftExp: 35, cost: { egg_med: 1, berry: 5, fiber: 4, cooked_meat: 2 } },
  { out: 'kibble_superior', qty: 2, techNode: 'tm_kibble', craftExp: 58, cost: { egg_large: 1, berry: 6, fiber: 5, prime_meat: 1 } },
  { out: 'kibble_exceptional', qty: 2, techNode: 'tm_kibble', craftExp: 82, cost: { egg_special: 1, berry: 6, fiber: 5, prime_meat: 2 } },
  { out: 'saddle_air', qty: 1, techNode: 'tm_saddle_air', craftExp: 165, cost: { hide: 14, feather: 14, iron_ingot: 8, fiber: 8 } },
  { out: 'emp_cell', qty: 6, techNode: 'tm_emp_hacker', craftExp: 45, cost: { chip: 1, element_crystal: 1 } },
  { outWeapon: 'emp_gun', techNode: 'tm_emp_hacker', craftExp: 290, cost: { alloy: 6, chip: 4, energy_core: 1 } },
  { out: 'hacker_tool', qty: 1, techNode: 'tm_emp_hacker', craftExp: 220, cost: { alloy: 4, optic_wire: 2, energy_core: 1 } },
  { out: 'capsule', qty: 1, techNode: 'tm_capsule', craftExp: 65, cost: { alloy: 6, crystal: 8, chip: 2, element_crystal: 2 } },
  { out: 'cryopod', qty: 1, techNode: 'tm_capsule', craftExp: 140, cost: { alloy: 6, ice_crystal: 6, crystal: 4, energy_core: 1 } },
  { out: 'saddle_quantum', qty: 1, techNode: 'tm_saddle_q', craftExp: 340, cost: { alloy: 8, black_pearl: 2, energy_core: 2 } },
  { outPet: 'recon_drone', techNode: 'tm_saddle_q', craftExp: 320, cost: { alloy: 6, chip: 3, energy_core: 1 } },
  { outPet: 'chrono_raptor', techNode: 'tm_saddle_q', craftExp: 420, cost: { alloy: 10, chip: 4, energy_core: 2 } },
  { outPet: 'aether_trike', techNode: 'tm_saddle_q', craftExp: 480, cost: { alloy: 12, chip: 5, energy_core: 2 } },
  { outPet: 'aether_rex', techNode: 'tm_saddle_q', craftExp: 680, cost: { alloy: 18, chip: 8, energy_core: 4 } },
  // Tools & Utility
  { out: 'spyglass', qty: 1, techNode: 'tl_spyglass', craftExp: 38, cost: { wood: 3, crystal: 1 } },
  { out: 'flippers', qty: 1, techNode: 'tl_flippers', craftExp: 42, cost: { hide: 6, shell: 3, fiber: 4 } },
  { out: 'grappling_hook', qty: 1, techNode: 'tl_hook', craftExp: 62, cost: { iron_ingot: 3, fiber: 4 } },
  { out: 'smoke_bomb', qty: 2, techNode: 'tl_grenades', craftExp: 32, cost: { sulfur: 1, wood: 2 } },
  { out: 'stun_grenade', qty: 2, techNode: 'tl_grenades', craftExp: 42, cost: { sulfur: 2, iron_ore: 2 } },
  { out: 'flare', qty: 3, techNode: 'tl_grenades', craftExp: 24, cost: { sulfur: 1, fiber: 2 } },
  { out: 'tame_booster', qty: 1, techNode: 'tl_boosters', craftExp: 65, cost: { berry: 4, amber: 1 } },
  { out: 'pet_exp_potion', qty: 1, techNode: 'tl_boosters', craftExp: 72, cost: { prime_meat: 2, element_crystal: 1 } },
  { out: 'mindwipe_tonic', qty: 1, techNode: 'tl_mindwipe', craftExp: 110, cost: { element_crystal: 3, venom: 2 } },
  { out: 'protect_charm', qty: 1, techNode: 'w_elem_xbow', craftExp: 135, craftTime: 14, cost: { crystal: 4, element_crystal: 3, black_pearl: 1 } },
  { out: 'awakening_elixir', qty: 1, techNode: 'tl_mindwipe', craftExp: 150, cost: { element_crystal: 4, black_pearl: 1 } },
  // 5 Super Boss Blueprint Recipes (Di Vật Boss)
  { outWeapon: 'boss_arachne_bow', techNode: 'tek_arachne', craftExp: 560, cost: { chitin: 18, venom: 12, element_crystal: 8, boss_tribute: 1 } },
  { outArmor: 'armor_arachne', techNode: 'tek_arachne', craftExp: 520, cost: { chitin: 16, hide: 12, venom: 8, boss_tribute: 1 } },
  { outWeapon: 'boss_wendigo_scythe', techNode: 'tek_wendigo', craftExp: 640, cost: { ice_crystal: 14, alloy: 12, element_crystal: 10, boss_tribute: 1 } },
  { outArmor: 'armor_wendigo', techNode: 'tek_wendigo', craftExp: 600, cost: { fur: 18, ice_crystal: 12, hide: 10, boss_tribute: 1 } },
  { outWeapon: 'boss_ignis_cannon', techNode: 'tek_ignis', craftExp: 740, cost: { lava_stone: 16, alloy: 14, energy_core: 4, boss_tribute: 1 } },
  { outWeapon: 'boss_ignis_blade', techNode: 'tek_ignis', craftExp: 680, cost: { lava_stone: 14, iron_ingot: 16, element_crystal: 10, boss_tribute: 1 } },
  { outWeapon: 'boss_leviathan_trident', techNode: 'tek_leviathan', craftExp: 780, cost: { black_pearl: 12, pearl: 16, energy_core: 5, boss_tribute: 1 } },
  { outArmor: 'armor_leviathan', techNode: 'tek_leviathan', craftExp: 720, cost: { black_pearl: 10, shell: 14, alloy: 12, boss_tribute: 1 } },
  { outWeapon: 'boss_aether_railgun', techNode: 'tek_chronos', craftExp: 920, cost: { alloy: 24, chip: 14, energy_core: 8, element_crystal: 16 } },
  { outArmor: 'armor_aether', techNode: 'tek_chronos', craftExp: 880, cost: { alloy: 22, chip: 12, energy_core: 7, black_pearl: 6 } },
  { out: 'super_emp_cell', qty: 5, techNode: 'tek_chronos', craftExp: 180, cost: { alloy: 4, chip: 3, energy_core: 1 } },
  // Consumables & Refined Core Materials (v2.5.0 balanced)
  { out: 'heal_potion', qty: 3, techNode: 'tl_campfire', eraTier: 1, craftTime: 2.0, craftExp: 18, cost: { berry: 5, fiber: 2, resin: 1 } },
  { out: 'alloy', qty: 2, techNode: 'w_iron_tools', eraTier: 2, craftTime: 3.5, craftExp: 32, cost: { iron_ingot: 2, charcoal: 2, sulfur: 1 }, requiresSmelter: true, station: 'smelter' },
  { out: 'chip', qty: 2, techNode: 'tm_emp_hacker', eraTier: 3, craftTime: 4.0, craftExp: 48, cost: { gold_ore: 1, crystal: 2, oil: 1 } },
  { out: 'optic_wire', qty: 3, techNode: 'tm_emp_hacker', eraTier: 3, craftTime: 3.0, craftExp: 40, cost: { crystal: 2, fiber: 4, glass: 1 } },
  { out: 'energy_core', qty: 1, techNode: 'tm_emp_hacker', eraTier: 3, craftTime: 5.0, craftExp: 65, cost: { element_crystal: 2, blue_crystal: 1, alloy: 2 } },
  { out: 'acid_gland', qty: 2, techNode: 'w_iron_tools', eraTier: 2, craftTime: 2.5, craftExp: 26, cost: { venom: 2, sulfur: 1, berry: 3 } },
  // === v2.5.6: Công thức thực dụng cho 9 nguyên liệu tồn kho (isAltRecipe để không bị v194 ghi đè) ===
  { out: 'gasoline', qty: 2, station: 'alchemy_table', isAltRecipe: true, altLabel: 'Chưng Xăng Tinh Luyện', techNode: 'w_iron_tools', craftExp: 14, craftTime: 4.5, cost: { oil: 2, hide: 2 } },
  { out: 'tranq_dart', qty: 5, station: 'workbench', isAltRecipe: true, altLabel: 'Đạn Gây Mê (Tre Trúc)', techNode: 'tm_blowpipe', craftExp: 12, craftTime: 2.2, cost: { bamboo: 3, fiber: 4, narcotic: 1 } },
  { out: 'bola', qty: 2, station: 'workbench', isAltRecipe: true, altLabel: 'Bola Trói Chân (Tre Trúc)', techNode: 'w_stone_tools', craftExp: 10, craftTime: 2.0, cost: { bamboo: 2, fiber: 6, stone: 2 } },
  { out: 'net_medium', qty: 2, station: 'workbench', isAltRecipe: true, altLabel: 'Lưới Bắt Cỡ Vừa (Tre Trúc)', techNode: 'tm_air_tranq', craftExp: 16, craftTime: 2.8, cost: { bamboo: 4, fiber: 10, hide: 4 } },
  { out: 'kibble_basic', qty: 2, station: 'alchemy_table', isAltRecipe: true, altLabel: 'Kibble Cơ Bản (Hạt Giống)', techNode: 'tm_blowpipe', craftExp: 18, craftTime: 3.0, cost: { seed: 12, berry: 14, fiber: 10 } },
  { out: 'heal_potion', qty: 2, station: 'alchemy_table', isAltRecipe: true, altLabel: 'Thuốc Hồi Máu (Hạt Giống)', techNode: 'tl_campfire', craftExp: 16, craftTime: 2.8, cost: { seed: 8, berry: 12, resin: 3 } },
  { out: 'cement', qty: 3, station: 'workbench', isAltRecipe: true, altLabel: 'Xi Măng Gia Cường', techNode: 'w_iron_tools', craftExp: 14, craftTime: 2.5, cost: { limestone: 4, granite: 2, stone: 4 } },
  { out: 'saddle_air', qty: 1, station: 'workbench', isAltRecipe: true, altLabel: 'Yên Bay Hạng Nặng (Gỗ Cổ & Sừng)', techNode: 'tm_saddle_air', craftExp: 45, craftTime: 4.5, cost: { ancient_wood: 18, ancient_horn: 6, hide: 26, fiber: 18 } },
  { out: 'pet_exp_potion', qty: 2, station: 'alchemy_table', isAltRecipe: true, altLabel: 'Thuốc EXP Thú (Gỗ Cổ & Sừng)', techNode: 'tl_boosters', craftExp: 28, craftTime: 3.5, cost: { ancient_wood: 10, ancient_horn: 4, berry: 15, amber: 1 } },
  { out: 'awakening_elixir', qty: 1, station: 'alchemy_table', isAltRecipe: true, altLabel: 'Thuốc Thức Tỉnh (Gỗ Cổ & Sừng)', techNode: 'tl_mindwipe', craftExp: 120, craftTime: 5.0, cost: { ancient_wood: 16, ancient_horn: 8, element_crystal: 8, energy_core: 1 } },
  { out: 'narcotic', qty: 4, station: 'alchemy_table', isAltRecipe: true, altLabel: 'Thuốc Gây Mê x4 (Nanh Độc)', techNode: 'tm_blowpipe', craftExp: 14, craftTime: 2.5, cost: { venom_fang: 2, berry: 12 } },
  { out: 'acid_flask', qty: 3, station: 'alchemy_table', isAltRecipe: true, altLabel: 'Bình Axit x3 (Nanh Độc)', techNode: 'w_elem_xbow', craftExp: 18, craftTime: 2.8, cost: { venom_fang: 2, crystal: 1, berry: 4 } },
  { out: 'alloy', qty: 2, station: 'mecha_foundry', isAltRecipe: true, altLabel: 'Tái Chế Hợp Kim (Linh Kiện Thép)', techNode: 'tm_emp_hacker', craftExp: 20, craftTime: 3.0, cost: { tech_scrap: 4, iron_ingot: 1 } },
  { out: 'emp_cell', qty: 8, station: 'mecha_foundry', isAltRecipe: true, altLabel: 'Pin EMP (Linh Kiện Thép)', techNode: 'tm_emp_hacker', craftExp: 22, craftTime: 3.0, cost: { tech_scrap: 3, crystal: 1 } },
  { out: 'plasma_cell', qty: 8, station: 'mecha_foundry', isAltRecipe: true, altLabel: 'Pin Plasma (Linh Kiện Thép)', techNode: 'w_plasma_rifle', craftExp: 28, craftTime: 3.5, cost: { tech_scrap: 4, element_crystal: 1 } }
];

// === v2.3.5: TÁCH 11 CÔNG THỨC BỘ GIÁP THÀNH 55 CÔNG THỨC MẢNH RỜI (NÓN/ÁO/QUẦN/GĂNG/GIÀY) ===
(function expandArmorPieceRecipesV235() {
  const SLOT_KEYS = ['head', 'chest', 'legs', 'hands', 'feet'];
  const PART_RATIOS = window.KNG.ARMOR_PART_WEIGHTS || { head: 0.20, chest: 0.30, legs: 0.24, hands: 0.13, feet: 0.13 };
  const baseIds = new Set((window.KNG.BASE_ARMORS || []).map(a => a.id));
  const nextRecipes = [];
  window.KNG.RECIPES.forEach(r => {
    if (r && r.outArmor && baseIds.has(r.outArmor)) {
      const baseId = r.outArmor;
      SLOT_KEYS.forEach(sk => {
        const ratio = PART_RATIOS[sk] || 0.20;
        const pCost = {};
        Object.keys(r.cost || {}).forEach(k => {
          const v = Number(r.cost[k]) || 0;
          if (v <= 0) return;
          if (k === 'boss_tribute') {
            if (sk === 'chest') pCost[k] = 1;
            return;
          }
          pCost[k] = Math.max(1, Math.round(v * ratio));
        });
        nextRecipes.push({
          outArmor: `${baseId}_${sk}`,
          techNode: r.techNode,
          craftExp: Math.max(4, Math.round((r.craftExp || 20) * ratio)),
          craftTime: Math.max(1.2, Math.round((r.craftTime || 3) * (0.45 + ratio) * 10) / 10),
          cost: pCost
        });
      });
    } else {
      nextRecipes.push(r);
    }
  });
  window.KNG.RECIPES = nextRecipes;
})();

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

// === v2.4.0: BẢNG NHIÊN LIỆU, CÔNG THỨC LÒ NUNG & PHÂN LOẠI BÀN CHẾ TẠO ===
window.KNG.SMELTER_FUELS = {
  thatch: 4,
  wood: 10,
  ancient_wood: 18,
  charcoal: 25,
  oil: 35,
  gasoline: 100
};

window.KNG.SMELTER_RECIPES = [
  { id: 'smelt_iron', name: 'Thỏi Sắt', in: { iron_ore: 2 }, out: 'iron_ingot', outQty: 2, time: 3.2, exp: 18, desc: 'Nung 2 Quặng Sắt thành 2 Thỏi Sắt tinh luyện.' },
  { id: 'smelt_charcoal', name: 'Than Củi', in: { wood: 2 }, out: 'charcoal', outQty: 3, time: 2.5, exp: 10, desc: 'Đốt yếm khí 2 Gỗ Thường thành 3 Than Củi cháy lâu.' },
  { id: 'smelt_glass', name: 'Thủy Tinh Nung', in: { stone: 2, flint: 2 }, out: 'glass', outQty: 2, time: 3.5, exp: 16, desc: 'Nung chảy Đá Cuội & Đá Lửa thành Thủy Tinh / Gạch Nung.' },
  { id: 'smelt_alloy', name: 'Hợp Kim Cổ', in: { iron_ingot: 2, charcoal: 2, sulfur: 1 }, out: 'alloy', outQty: 2, time: 5.0, exp: 36, desc: 'Luyện Thỏi Sắt với Than Củi & Lưu Huỳnh thành Hợp Kim Cổ (dễ tiếp cận giữa game).' },
  { id: 'smelt_alloy_aether', name: 'Hợp Kim Hắc Diện', in: { iron_ingot: 2, obsidian: 1, crystal: 1 }, out: 'alloy', outQty: 4, time: 5.5, exp: 48, desc: 'Nung Hợp Kim sản lượng cao từ Hắc Diện Thạch & Pha Lê.' },
  { id: 'smelt_gasoline', name: 'Xăng Tinh Luyện', in: { oil: 2, hide: 2 }, out: 'gasoline', outQty: 2, time: 4.5, exp: 28, desc: 'Chưng cất Dầu Thô & Da Thú thành Xăng (100s/bình • ⚡+25% tốc độ nung).' },
  { id: 'smelt_gunpowder', name: 'Bột Thuốc Nổ', in: { charcoal: 2, sulfur: 1 }, out: 'gunpowder', outQty: 5, time: 2.8, exp: 22, desc: 'Tinh chế Than Củi & Lưu Huỳnh thành Bột Thuốc Nổ chế đạn.' },
  { id: 'smelt_crystal', name: 'Pha Lê Trắng', in: { stone: 3, flint: 2, charcoal: 1 }, out: 'crystal', outQty: 2, time: 4.5, exp: 30, desc: 'Kết tinh khoáng thạch ở nhiệt cao thành Pha Lê Trắng.' },
  { id: 'smelt_synth_obsidian', name: 'Hắc Diện Thạch Tổng Hợp', in: { limestone: 3, granite: 3, lava_stone: 1 }, out: 'obsidian', outQty: 2, time: 5.5, exp: 18, desc: 'Nung Đá Vôi + Đá Hoa Cương + Đá Dung Nham thành Hắc Diện Thạch.' },
  { id: 'smelt_cement_obsidian', name: 'Hắc Diện Thạch (Xi Măng)', in: { cement: 2, lava_stone: 1 }, out: 'obsidian', outQty: 2, time: 4.5, exp: 18, desc: 'Nung Xi Măng Gia Cường với Đá Dung Nham thành Hắc Diện Thạch.' }
];

window.KNG.getRecipeStation = function(recipe) {
  if (!recipe) return 'workbench';
  if (recipe.station) return recipe.station;
  if (recipe.requiresSmelter || recipe.out === 'iron_ingot' || recipe.out === 'alloy') return 'smelter';
  const ALCHEMY_ITEMS = new Set([
    'heal_potion', 'narcotic', 'tranq_dart', 'acid_gland', 'acid_flask',
    'kibble', 'kibble_basic', 'kibble_regular', 'kibble_superior', 'kibble_exceptional',
    'tame_booster', 'pet_exp_potion', 'mindwipe_tonic', 'awakening_elixir', 'protect_charm'
  ]);
  if (recipe.out && ALCHEMY_ITEMS.has(recipe.out)) return 'alchemy_table';
  const MECHA_WEAPONS = new Set([
    'pistol', 'rifle', 'shotgun', 'grenade_launcher', 'sniper',
    'acid_gun', 'tranq_rifle', 'emp_gun', 'plasma_sword', 'plasma_rifle', 'ion_cannon'
  ]);
  const MECHA_ITEMS = new Set([
    'ammo', 'stun_grenade', 'emp_cell', 'super_emp_cell', 'plasma_cell',
    'net_large', 'chip', 'optic_wire', 'energy_core', 'hacker_tool',
    'capsule', 'cryopod', 'saddle_quantum', 'saddle_mythic'
  ]);
  const MECHA_ARMOR_PREFIXES = ['armor_quantum', 'armor_arachne', 'armor_wendigo', 'armor_leviathan', 'armor_aether'];
  if (recipe.outPet) return 'mecha_foundry';
  if (recipe.outWeapon && (MECHA_WEAPONS.has(recipe.outWeapon) || recipe.outWeapon.indexOf('boss_') === 0)) return 'mecha_foundry';
  if (recipe.outArmor && MECHA_ARMOR_PREFIXES.some(pf => recipe.outArmor.indexOf(pf) === 0)) return 'mecha_foundry';
  if (recipe.out && MECHA_ITEMS.has(recipe.out)) return 'mecha_foundry';
  return 'workbench';
};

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

// ARK v1.8.5 Crafting EXP Helper
window.KNG.getRecipeCraftExp = function(recipe) {
  if (!recipe) return 0;
  if (typeof recipe.craftExp === 'number' && recipe.craftExp >= 0) return Math.round(recipe.craftExp);
  const node = (window.KNG.TECH_NODES || []).find(x => x.id === recipe.techNode);
  const era = node ? node.era : '';
  if (era === 'Di Vật Boss') return 650;
  if (era === 'Quang Tử') return 320;
  if (era === 'Hỏa Lực') return 140;
  if (era === 'Kim Khí') return 55;
  return 15;
};
