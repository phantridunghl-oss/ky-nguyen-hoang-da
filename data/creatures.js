window.KNG = window.KNG || {};

// Elemental Variants: 1.5x strength + glowing aura + drops element_crystal
window.KNG.ELEMENTS = {
  fire: { name: 'Hỏa', color: '#ff6026', glow: 'rgba(255,96,38,0.45)', icon: '🔥' },
  ice: { name: 'Băng', color: '#47e4ff', glow: 'rgba(71,228,255,0.45)', icon: '❄️' },
  lightning: { name: 'Lôi', color: '#ffe545', glow: 'rgba(255,229,69,0.45)', icon: '⚡' },
  poison: { name: 'Độc', color: '#6eff42', glow: 'rgba(110,255,66,0.45)', icon: '☣️' }
};

// 23 Exact Species (19 Prehistoric + 4 Mecha across Land / Water / Air)
window.KNG.CREATURES = [
  // HỆ CẠN (11 Prehistoric)
  { id: 'compy', name: 'Compy', habitat: 'land', shape: 'raptor', color: '#64c95b', accent: '#ffe169', hp: 55, atk: 8, spd: 140, lvMin: 1, lvMax: 10, requiredLevel: 1, method: 'baby', preferredFood: 'cooked_meat', grabbable: true, exp: 25, drops: { meat: 1, hide: 1 }, icon: '🦎' },
  { id: 'pachy', name: 'Pachy', habitat: 'land', shape: 'raptor', color: '#c48f5a', accent: '#f5dfb8', hp: 110, atk: 13, spd: 118, lvMin: 2, lvMax: 16, requiredLevel: 2, method: 'tranq', preferredFood: 'berry', grabbable: true, exp: 38, drops: { meat: 2, hide: 1, bone: 1 }, icon: '🦕' },
  { id: 'ancient_deer', name: 'Hươu Cổ Đại', habitat: 'land', shape: 'quad', color: '#a87449', accent: '#f5e4c6', hp: 105, atk: 11, spd: 145, lvMin: 3, lvMax: 18, requiredLevel: 3, method: 'baby', preferredFood: 'berry', grabbable: true, exp: 42, drops: { meat: 2, hide: 2 }, icon: '🦌' },
  { id: 'triceratops', name: 'Triceratops', habitat: 'land', shape: 'trike', color: '#c97e42', accent: '#f7e4b5', hp: 195, atk: 20, spd: 95, lvMin: 5, lvMax: 24, requiredLevel: 6, method: 'tranq', preferredFood: 'berry', gatherBonus: 'wood_berry', exp: 68, drops: { meat: 3, hide: 2, bone: 2 }, icon: '🦏' },
  { id: 'sabertooth', name: 'Sói Răng Kiếm', habitat: 'land', shape: 'quad', color: '#e69b3a', accent: '#fff4d4', hp: 160, atk: 24, spd: 150, lvMin: 10, lvMax: 32, requiredLevel: 12, method: 'tranq', preferredFood: 'prime_meat', grabbable: true, exp: 84, drops: { meat: 3, hide: 3 }, icon: '🐺' },
  { id: 'emperor_scorp', name: 'Bò Cạp Đế Vương', habitat: 'land', shape: 'crab', color: '#783b26', accent: '#7eff47', hp: 170, atk: 23, spd: 110, lvMin: 14, lvMax: 36, requiredLevel: 16, method: 'tranq', preferredFood: 'cooked_meat', grabbable: true, exp: 88, drops: { chitin: 3, bone: 2 }, icon: '🦂' },
  { id: 'cave_bear', name: 'Gấu Hang Động', habitat: 'land', shape: 'mammoth', color: '#6b4d3b', accent: '#c9a687', hp: 260, atk: 29, spd: 102, lvMin: 18, lvMax: 44, requiredLevel: 20, method: 'tranq', preferredFood: 'prime_meat', exp: 120, drops: { meat: 4, hide: 4, prime_meat: 1 }, icon: '🐻' },
  { id: 'ankylosaurus', name: 'Ankylosaurus', habitat: 'land', shape: 'trike', color: '#8f7e6b', accent: '#e0c9a4', hp: 300, atk: 26, spd: 86, lvMin: 20, lvMax: 46, requiredLevel: 22, method: 'egg', preferredFood: 'kibble', gatherBonus: 'stone_alloy', exp: 125, drops: { stone: 4, chitin: 2, alloy: 1 }, icon: '🐢' },
  { id: 'mammoth', name: 'Voi Ma Mút', habitat: 'land', shape: 'mammoth', color: '#7a543e', accent: '#fff0d1', hp: 380, atk: 34, spd: 86, lvMin: 26, lvMax: 54, requiredLevel: 28, method: 'tranq', preferredFood: 'berry', exp: 155, drops: { meat: 5, hide: 5, prime_meat: 1 }, icon: '🦣' },
  { id: 'lava_beetle', name: 'Bọ Dung Nham', habitat: 'land', shape: 'crab', color: '#a82c1d', accent: '#ffd242', hp: 240, atk: 31, spd: 108, lvMin: 30, lvMax: 58, requiredLevel: 32, method: 'baby', preferredFood: 'kibble', grabbable: true, exp: 165, drops: { chitin: 4, element_crystal: 1 }, icon: '🪲' },
  { id: 'trex', name: 'T-Rex', habitat: 'land', shape: 'rex', color: '#b83b32', accent: '#ffd659', hp: 500, atk: 46, spd: 118, lvMin: 36, lvMax: 70, requiredLevel: 40, method: 'egg', preferredFood: 'prime_meat', exp: 240, drops: { prime_meat: 2, hide: 4, bone: 5 }, icon: '🦖' },

  // HỆ NƯỚC (5 Prehistoric)
  { id: 'giant_frog', name: 'Ếch Khổng Lồ', habitat: 'water', shape: 'crab', color: '#45a858', accent: '#ffe17a', hp: 125, atk: 15, spd: 112, lvMin: 4, lvMax: 20, requiredLevel: 5, method: 'baby', preferredFood: 'cooked_meat', grabbable: true, exp: 52, drops: { meat: 2, hide: 1 }, icon: '🐸' },
  { id: 'swamp_spider', name: 'Nhện Đầm Lầy', habitat: 'water', shape: 'crab', color: '#4f3859', accent: '#9eff42', hp: 155, atk: 21, spd: 118, lvMin: 12, lvMax: 32, requiredLevel: 14, method: 'tranq', preferredFood: 'cooked_meat', grabbable: true, exp: 78, drops: { chitin: 3, element_crystal: 1 }, icon: '🕷' },
  { id: 'giant_turtle', name: 'Rùa Khổng Lồ', habitat: 'water', shape: 'trike', color: '#3b8a6b', accent: '#c9b37d', hp: 290, atk: 20, spd: 90, lvMin: 14, lvMax: 38, requiredLevel: 16, method: 'egg', preferredFood: 'berry', exp: 95, drops: { meat: 3, chitin: 4 }, icon: '🐢' },
  { id: 'sarco', name: 'Cá Sấu Chúa', habitat: 'water', shape: 'aqua', color: '#2b704e', accent: '#b8e08d', hp: 310, atk: 34, spd: 126, lvMin: 18, lvMax: 44, requiredLevel: 22, method: 'tranq', preferredFood: 'prime_meat', exp: 135, drops: { meat: 4, hide: 3, prime_meat: 1 }, icon: '🐊' },
  { id: 'spinosaurus', name: 'Spinosaurus', habitat: 'water', shape: 'rex', color: '#2b8a82', accent: '#ff7d38', hp: 440, atk: 42, spd: 120, lvMin: 30, lvMax: 62, requiredLevel: 35, method: 'egg', preferredFood: 'prime_meat', exp: 205, drops: { prime_meat: 2, bone: 4, chitin: 2 }, icon: '🦖' },

  // HỆ BAY (3 Prehistoric + 1 Mecha Air Drone)
  { id: 'terror_bird', name: 'Chim Khủng Bố', habitat: 'air', shape: 'bird', color: '#8f5e3b', accent: '#f7d894', hp: 145, atk: 19, spd: 144, lvMin: 6, lvMax: 28, requiredLevel: 8, method: 'baby', preferredFood: 'cooked_meat', grabbable: true, exp: 65, drops: { meat: 2, feather: 3 }, icon: '🦤' },
  { id: 'pteranodon', name: 'Thằn Lằn Bay Pteranodon', habitat: 'air', shape: 'bird', color: '#d96c45', accent: '#ffe18a', hp: 170, atk: 20, spd: 152, lvMin: 10, lvMax: 34, requiredLevel: 12, method: 'tranq', preferredFood: 'prime_meat', exp: 82, drops: { meat: 2, feather: 4 }, icon: '🦅' },
  { id: 'fire_drake', name: 'Rồng Lửa Drake', habitat: 'air', shape: 'bird', color: '#cf3827', accent: '#ffdf4d', hp: 420, atk: 46, spd: 164, lvMin: 34, lvMax: 68, requiredLevel: 38, method: 'egg', preferredFood: 'kibble', exp: 250, drops: { feather: 6, prime_meat: 2, element_crystal: 2 }, icon: '🐉' },
  { id: 'recon_drone', name: 'Drone Trinh Sát', habitat: 'air', shape: 'bird', mecha: true, color: '#3e5d7a', accent: '#2ae8ff', hp: 230, atk: 28, spd: 172, lvMin: 38, lvMax: 72, requiredLevel: 34, method: 'emp', preferredFood: 'energy_core', exp: 185, drops: { tech_scrap: 4, alloy: 2 }, icon: '🛸' },

  // HỆ CƠ KHÍ (Tàn Tích Kỷ Nguyên Thép — 3 Mecha Beasts with signature skills)
  { id: 'chrono_raptor', name: 'Chrono-Raptor', habitat: 'land', shape: 'raptor', mecha: true, stealth: true, color: '#3e5470', accent: '#c46bff', hp: 290, atk: 38, spd: 162, lvMin: 40, lvMax: 75, requiredLevel: 38, method: 'emp', preferredFood: 'energy_core', exp: 210, drops: { tech_scrap: 5, alloy: 3 }, icon: '🤖' },
  { id: 'aether_trike', name: 'Aether-Triceratops', habitat: 'land', shape: 'trike', mecha: true, domeShield: true, color: '#46617d', accent: '#2ae8ff', hp: 520, atk: 42, spd: 108, lvMin: 48, lvMax: 82, requiredLevel: 46, method: 'emp', preferredFood: 'energy_core', exp: 280, drops: { tech_scrap: 6, alloy: 4, energy_core: 1 }, icon: '🛡️' },
  { id: 'aether_rex', name: 'Aether-Rex', habitat: 'land', shape: 'rex', mecha: true, laserCannon: true, color: '#354966', accent: '#ff52e5', hp: 690, atk: 60, spd: 124, lvMin: 56, lvMax: 92, requiredLevel: 54, method: 'emp', preferredFood: 'energy_core', exp: 380, drops: { tech_scrap: 8, alloy: 5, energy_core: 2 }, icon: '⚡' }
];

// 4 Exact Super Bosses
window.KNG.BOSSES = {
  boss_arachne: {
    id: 'boss_arachne', name: 'Nữ Hoàng Độc Tơ Arachne',
    shape: 'crab', color: '#59236e', accent: '#8aff42', elem: 'poison',
    hp: 3800, atk: 64, spd: 124, lv: 65, scale: 2.3, exp: 1800,
    zoneId: 'swamp', drops: { alloy: 12, element_crystal: 10, energy_core: 3, boss_tribute: 1 }
  },
  boss_wendigo: {
    id: 'boss_wendigo', name: 'Cự Viên Wendigo Titan',
    shape: 'mammoth', color: '#386f99', accent: '#b8f7ff', elem: 'ice',
    hp: 4600, atk: 74, spd: 126, lv: 75, scale: 2.35, exp: 2200,
    zoneId: 'snow_peaks', drops: { alloy: 14, element_crystal: 12, energy_core: 4, boss_tribute: 1 }
  },
  boss_ignis_rex: {
    id: 'boss_ignis_rex', name: 'Hỏa Long Vương Ignis Rex',
    shape: 'rex', color: '#cf2a1b', accent: '#ffe04a', elem: 'fire',
    hp: 5600, atk: 84, spd: 128, lv: 85, scale: 2.45, exp: 2700,
    zoneId: 'steel_ruins', drops: { alloy: 18, element_crystal: 14, energy_core: 5 }
  },
  boss_chronos_prime: {
    id: 'boss_chronos_prime', name: 'Thần Lõi Chronos Prime',
    shape: 'rex', mecha: true, laserCannon: true, color: '#263854', accent: '#00f7ff', elem: 'lightning',
    hp: 8600, atk: 102, spd: 136, lv: 100, scale: 2.7, exp: 5000,
    zoneId: 'steel_ruins', drops: { alloy: 28, element_crystal: 24, energy_core: 10, tech_scrap: 35 }
  }
};

window.KNG.CREATURE_MAP = {};
window.KNG.CREATURES.forEach(c => { window.KNG.CREATURE_MAP[c.id] = c; });
