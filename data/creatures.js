window.KNG = window.KNG || {};

window.KNG.ELEMENTS = {
  fire: { name: 'Hỏa', color: '#ff6026', glow: 'rgba(255,96,38,0.45)', icon: '🔥' },
  ice: { name: 'Băng', color: '#47e4ff', glow: 'rgba(71,228,255,0.45)', icon: '❄️' },
  lightning: { name: 'Lôi', color: '#ffe545', glow: 'rgba(255,229,69,0.45)', icon: '⚡' },
  poison: { name: 'Độc', color: '#6eff42', glow: 'rgba(110,255,66,0.45)', icon: '☣️' }
};

// 18 Prehistoric Creatures + 4 Mecha Beasts = 22 Species (Land / Water / Air)
window.KNG.CREATURES = [
  // LAND (10 Prehistoric + 2 Mecha = 12)
  { id: 'raptor', name: 'Velociraptor', habitat: 'land', shape: 'raptor', color: '#47b854', accent: '#ffe169', hp: 85, atk: 12, spd: 130, lvMin: 1, lvMax: 12, tameLv: 1, method: 'baby', exp: 35, drops: { meat: 2, hide: 1, bone: 1 }, icon: '🦎' },
  { id: 'dire_wolf', name: 'Sói Cổ Đại', habitat: 'land', shape: 'quad', color: '#7b8aa1', accent: '#d8e4f5', hp: 95, atk: 14, spd: 138, lvMin: 3, lvMax: 18, tameLv: 4, method: 'tranq', exp: 42, drops: { meat: 2, hide: 2 }, icon: '🐺' },
  { id: 'triceratops', name: 'Triceratops', habitat: 'land', shape: 'trike', color: '#c97e42', accent: '#f7e4b5', hp: 180, atk: 18, spd: 90, lvMin: 5, lvMax: 22, tameLv: 6, method: 'tranq', exp: 65, drops: { meat: 3, hide: 2, bone: 2 }, icon: '🦏' },
  { id: 'stegosaurus', name: 'Stegosaurus', habitat: 'land', shape: 'stego', color: '#6ba346', accent: '#f08a35', hp: 195, atk: 17, spd: 86, lvMin: 6, lvMax: 24, tameLv: 8, method: 'egg', exp: 68, drops: { meat: 3, bone: 3 }, icon: '🦕' },
  { id: 'smilodon', name: 'Hổ Răng Kiếm', habitat: 'land', shape: 'quad', color: '#e69b3a', accent: '#fff4d4', hp: 165, atk: 24, spd: 148, lvMin: 12, lvMax: 34, tameLv: 15, method: 'baby', exp: 88, drops: { meat: 3, hide: 3, bone: 2 }, icon: '🐅' },
  { id: 'scorpion', name: 'Bọ Cạp Khổng Lồ', habitat: 'land', shape: 'crab', color: '#8f4726', accent: '#75ff47', hp: 155, atk: 22, spd: 112, lvMin: 14, lvMax: 36, tameLv: 18, method: 'tranq', exp: 82, drops: { crystal: 2, bone: 2 }, icon: '🦂' },
  { id: 'ankylosaurus', name: 'Ankylosaurus', habitat: 'land', shape: 'trike', color: '#8f7e6b', accent: '#d9c3a0', hp: 280, atk: 25, spd: 80, lvMin: 18, lvMax: 42, tameLv: 22, method: 'egg', exp: 110, drops: { stone: 4, bone: 3, crystal: 1 }, icon: '🐢' },
  { id: 'mammoth', name: 'Voi Ma Mút', habitat: 'land', shape: 'mammoth', color: '#7a543e', accent: '#fff0d1', hp: 360, atk: 32, spd: 84, lvMin: 26, lvMax: 52, tameLv: 28, method: 'tranq', exp: 150, drops: { meat: 5, hide: 5, bone: 4 }, icon: '🦣' },
  { id: 'spinosaurus', name: 'Spinosaurus', habitat: 'land', shape: 'rex', color: '#2b8a82', accent: '#ff7d38', hp: 410, atk: 38, spd: 108, lvMin: 30, lvMax: 58, tameLv: 35, method: 'egg', exp: 180, drops: { meat: 5, bone: 4, crystal: 2 }, icon: '🦖' },
  { id: 'trex', name: 'Khủng Long Bạo Chúa T-Rex', habitat: 'land', shape: 'rex', color: '#b83b32', accent: '#ffd659', hp: 480, atk: 44, spd: 116, lvMin: 36, lvMax: 68, tameLv: 40, method: 'egg', exp: 230, drops: { meat: 6, hide: 4, bone: 5, crystal: 2 }, icon: '🦖' },
  { id: 'mecha_wolf', name: 'Mecha-Wolf', habitat: 'land', shape: 'quad', mecha: true, color: '#587899', accent: '#00f2ff', hp: 260, atk: 34, spd: 155, lvMin: 35, lvMax: 65, tameLv: 32, method: 'emp', exp: 170, drops: { tech_scrap: 4, alloy: 2 }, icon: '🤖' },
  { id: 'mecha_rex', name: 'Mecha-Rex', habitat: 'land', shape: 'rex', mecha: true, color: '#475c7a', accent: '#2ae8ff', hp: 620, atk: 54, spd: 120, lvMin: 50, lvMax: 85, tameLv: 50, method: 'emp', exp: 320, drops: { tech_scrap: 6, alloy: 4, energy_core: 1 }, icon: '🤖' },

  // WATER (4 Prehistoric + 1 Mecha = 5)
  { id: 'coral_crab', name: 'Cua San Hô Khổng Lồ', habitat: 'water', shape: 'crab', color: '#e65555', accent: '#ffe180', hp: 140, atk: 18, spd: 95, lvMin: 8, lvMax: 28, tameLv: 10, method: 'baby', exp: 65, drops: { meat: 2, crystal: 2 }, icon: '🦀' },
  { id: 'plesiosaurus', name: 'Plesiosaurus', habitat: 'water', shape: 'aqua', color: '#2b95c4', accent: '#99f0ff', hp: 240, atk: 24, spd: 118, lvMin: 16, lvMax: 40, tameLv: 20, method: 'tranq', exp: 110, drops: { meat: 3, hide: 2, crystal: 2 }, icon: '🦕' },
  { id: 'megalodon', name: 'Cá Mập Megalodon', habitat: 'water', shape: 'shark', color: '#4a6b8c', accent: '#d9ecff', hp: 310, atk: 34, spd: 132, lvMin: 20, lvMax: 48, tameLv: 25, method: 'tranq', exp: 155, drops: { meat: 4, bone: 3, crystal: 2 }, icon: '🦈' },
  { id: 'mosasaurus', name: 'Mosasaurus', habitat: 'water', shape: 'aqua', color: '#1b5f7a', accent: '#75ffd8', hp: 440, atk: 42, spd: 128, lvMin: 28, lvMax: 60, tameLv: 35, method: 'egg', exp: 210, drops: { meat: 5, bone: 4, crystal: 3 }, icon: '🐋' },
  { id: 'mecha_shark', name: 'Mecha-Shark', habitat: 'water', shape: 'shark', mecha: true, color: '#395573', accent: '#00f2ff', hp: 460, atk: 46, spd: 142, lvMin: 42, lvMax: 74, tameLv: 42, method: 'emp', exp: 260, drops: { tech_scrap: 5, alloy: 3, energy_core: 1 }, icon: '🦈' },

  // AIR (4 Prehistoric + 1 Mecha = 5)
  { id: 'pteranodon', name: 'Pteranodon', habitat: 'air', shape: 'bird', color: '#d96c45', accent: '#ffe18a', hp: 135, atk: 17, spd: 142, lvMin: 5, lvMax: 28, tameLv: 6, method: 'tranq', exp: 65, drops: { meat: 2, feather: 3 }, icon: '🦅' },
  { id: 'argentavis', name: 'Đại Bàng Argentavis', habitat: 'air', shape: 'bird', color: '#6e5849', accent: '#f5d293', hp: 220, atk: 26, spd: 148, lvMin: 16, lvMax: 42, tameLv: 18, method: 'baby', exp: 115, drops: { meat: 3, feather: 4, bone: 1 }, icon: '🦅' },
  { id: 'quetzal', name: 'Quetzalcoatlus', habitat: 'air', shape: 'bird', color: '#3f739e', accent: '#ffd366', hp: 340, atk: 34, spd: 152, lvMin: 30, lvMax: 62, tameLv: 32, method: 'egg', exp: 185, drops: { feather: 6, bone: 3, crystal: 2 }, icon: '🦤' },
  { id: 'griffin', name: 'Sư Ưng Cổ Đại', habitat: 'air', shape: 'bird', color: '#d9a43d', accent: '#fff5cf', hp: 390, atk: 42, spd: 160, lvMin: 34, lvMax: 68, tameLv: 38, method: 'tranq', exp: 225, drops: { feather: 6, hide: 3, crystal: 3 }, icon: '🦁' },
  { id: 'mecha_wyvern', name: 'Mecha-Wyvern', habitat: 'air', shape: 'bird', mecha: true, color: '#3d4f6e', accent: '#ff7ef2', hp: 560, atk: 54, spd: 168, lvMin: 50, lvMax: 86, tameLv: 52, method: 'emp', exp: 340, drops: { tech_scrap: 6, alloy: 4, energy_core: 2 }, icon: '🐉' }
];

// 4 Special Super Bosses summoned via the 3 Seal Gates + 6 Ancient Seals
window.KNG.BOSSES = {
  boss_magma_rex: {
    id: 'boss_magma_rex', name: 'Hỏa Long Thái Cổ', title: 'Magma Rex',
    shape: 'rex', color: '#d92b1e', accent: '#ffdf4d', elem: 'fire',
    hp: 3600, atk: 62, spd: 120, lv: 65, scale: 2.2, exp: 1600,
    zoneId: 'volcano_crater', drops: { alloy: 12, crystal: 10, energy_core: 3, seal_steel: 1 }
  },
  boss_frost_leviathan: {
    id: 'boss_frost_leviathan', name: 'Băng Hoàng Thủy Quái', title: 'Frost Leviathan',
    shape: 'aqua', color: '#1b88c4', accent: '#b8f7ff', elem: 'ice',
    hp: 4200, atk: 68, spd: 126, lv: 72, scale: 2.2, exp: 1900,
    zoneId: 'frost_peaks', drops: { alloy: 14, crystal: 12, energy_core: 3, seal_storm: 1 }
  },
  boss_storm_quetzal: {
    id: 'boss_storm_quetzal', name: 'Lôi Ưng Không Đảo', title: 'Storm Quetzal',
    shape: 'bird', color: '#5c41bf', accent: '#fff04a', elem: 'lightning',
    hp: 4800, atk: 75, spd: 148, lv: 80, scale: 2.3, exp: 2300,
    zoneId: 'mecha_scrapyard', drops: { alloy: 16, crystal: 14, energy_core: 4 }
  },
  boss_omega_titan: {
    id: 'boss_omega_titan', name: 'Chúa Tể Ký Ức Thép', title: 'Omega Mecha-Titan',
    shape: 'rex', mecha: true, color: '#2b3c57', accent: '#00f7ff', elem: 'lightning',
    hp: 7500, atk: 92, spd: 130, lv: 100, scale: 2.6, exp: 4200,
    zoneId: 'mecha_scrapyard', drops: { alloy: 25, crystal: 20, energy_core: 8, tech_scrap: 30 }
  }
};

window.KNG.CREATURE_MAP = {};
window.KNG.CREATURES.forEach(c => { window.KNG.CREATURE_MAP[c.id] = c; });
