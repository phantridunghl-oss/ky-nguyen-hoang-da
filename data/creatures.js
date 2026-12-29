window.KNG = window.KNG || {};

window.KNG.ARK_CREATURE_BALANCE_VERSION = '1.8.5';

window.KNG.ELEMENTS = {
  fire: { name: 'Hỏa', color: '#ff6026', glow: 'rgba(255,96,38,0.45)', icon: '🔥' },
  ice: { name: 'Băng', color: '#47e4ff', glow: 'rgba(71,228,255,0.45)', icon: '❄️' },
  lightning: { name: 'Lôi', color: '#ffe545', glow: 'rgba(255,229,69,0.45)', icon: '⚡' },
  poison: { name: 'Độc', color: '#6eff42', glow: 'rgba(110,255,66,0.45)', icon: '☣️' }
};

// ===== ARK v1.8.5 Growth Presets (Wild vs Tamed per Level) =====
// Wild HP growth >= 0.065 ensures wild HP always outpaces Torpor (0.06/lv),
// guaranteeing tranquilizable creatures ALWAYS knock out before dying at any level.
const WILD_GROWTH = {
  small:  { hp: 0.065, atk: 0.040, sta: 0.045, weight: 0.025 },
  medium: { hp: 0.070, atk: 0.045, sta: 0.050, weight: 0.030 },
  large:  { hp: 0.075, atk: 0.050, sta: 0.055, weight: 0.035 },
  apex:   { hp: 0.080, atk: 0.055, sta: 0.060, weight: 0.035 },
  dragon: { hp: 0.082, atk: 0.058, sta: 0.060, weight: 0.035 },
  mecha:  { hp: 0.085, atk: 0.060, sta: 0.065, weight: 0.040 }
};

const TAMED_GROWTH = {
  small:  { hp: 0.054, atk: 0.022, sta: 0.10, weight: 0.040, food: 0.10, oxy: 0.10 },
  medium: { hp: 0.056, atk: 0.024, sta: 0.10, weight: 0.042, food: 0.10, oxy: 0.10 },
  large:  { hp: 0.058, atk: 0.025, sta: 0.10, weight: 0.048, food: 0.10, oxy: 0.10 },
  apex:   { hp: 0.060, atk: 0.028, sta: 0.10, weight: 0.042, food: 0.10, oxy: 0.10 },
  dragon: { hp: 0.062, atk: 0.030, sta: 0.10, weight: 0.045, food: 0.10, oxy: 0.10 },
  mecha:  { hp: 0.064, atk: 0.030, sta: 0.11, weight: 0.050, food: 0.10, oxy: 0.10 }
};

// 45 Species (37 Prehistoric + 8 Mecha) + 5 Super Bosses = 50 Species
// Balanced strictly to ARK v1.8.5 Food Chain, Torpor/EMP thresholds, Food Drain & EXP Rewards
window.KNG.CREATURES = [
  // ================= HỆ CẠN (21) =================
  {
    id: 'dodo', name: 'Dodo', habitat: 'land', shape: 'bird', diet: 'passive', sizeTier: 1, tier: 'small',
    color: '#8f9ea8', accent: '#ffe169',
    hp: 75, atk: 5, spd: 68, weight: 55, sta: 100, food: 450, oxy: 150,
    baseTorpor: 35, torporDrain: 4.2, foodDrain: 1.4,
    lvMin: 1, lvMax: 12, requiredLevel: 1, method: 'baby', preferredFood: 'berry', grabbable: true,
    exp: 14, xpReward: 14, drops: { meat: 1, feather: 2 }, icon: '🦤'
  },
  {
    id: 'compy', name: 'Compy', habitat: 'land', shape: 'raptor', diet: 'carn', sizeTier: 1, tier: 'small',
    color: '#64c95b', accent: '#ffe169',
    hp: 85, atk: 10, spd: 125, weight: 45, sta: 110, food: 420, oxy: 150,
    baseTorpor: 45, torporDrain: 4.5, foodDrain: 1.5,
    lvMin: 1, lvMax: 16, requiredLevel: 1, method: 'baby', preferredFood: 'cooked_meat', grabbable: true,
    exp: 22, xpReward: 22, drops: { meat: 1, hide: 1 }, icon: '🦎'
  },
  {
    id: 'dilo', name: 'Dilophosaurus', habitat: 'land', shape: 'raptor', diet: 'carn', sizeTier: 1, tier: 'small',
    color: '#429e6d', accent: '#ff9436',
    hp: 135, atk: 14, spd: 118, weight: 85, sta: 120, food: 500, oxy: 150,
    baseTorpor: 75, torporDrain: 3.8, foodDrain: 1.6,
    lvMin: 2, lvMax: 22, requiredLevel: 2, method: 'tranq', preferredFood: 'cooked_meat', grabbable: true,
    exp: 32, xpReward: 32, drops: { meat: 2, venom: 1 }, icon: '🦎'
  },
  {
    id: 'raptor', name: 'Velociraptor', habitat: 'land', shape: 'raptor', diet: 'carn', sizeTier: 1, tier: 'medium',
    color: '#c45a3d', accent: '#ffe18a',
    hp: 200, atk: 22, spd: 152, weight: 165, sta: 210, food: 950, oxy: 150,
    baseTorpor: 150, torporDrain: 3.0, foodDrain: 2.0,
    lvMin: 4, lvMax: 30, requiredLevel: 5, method: 'tranq', preferredFood: 'prime_meat', grabbable: true,
    exp: 58, xpReward: 58, drops: { meat: 2, hide: 2 }, icon: '🦖'
  },
  {
    id: 'deinonychus', name: 'Deinonychus', habitat: 'land', shape: 'raptor', diet: 'carn', sizeTier: 1, tier: 'medium',
    color: '#3b808f', accent: '#ff7059',
    hp: 240, atk: 27, spd: 158, weight: 175, sta: 225, food: 1050, oxy: 150,
    baseTorpor: 175, torporDrain: 3.0, foodDrain: 2.0,
    lvMin: 8, lvMax: 36, requiredLevel: 10, method: 'egg', preferredFood: 'prime_meat', grabbable: true,
    exp: 76, xpReward: 76, drops: { meat: 2, feather: 3 }, icon: '🦖'
  },
  {
    id: 'sabertooth', name: 'Sói Răng Kiếm', habitat: 'land', shape: 'quad', diet: 'carn', sizeTier: 2, tier: 'medium', liveBirth: true,
    color: '#e69b3a', accent: '#fff4d4',
    hp: 430, atk: 38, spd: 146, weight: 230, sta: 240, food: 1200, oxy: 150,
    baseTorpor: 215, torporDrain: 2.6, foodDrain: 2.1,
    lvMin: 10, lvMax: 42, requiredLevel: 12, method: 'tranq', preferredFood: 'prime_meat',
    exp: 94, xpReward: 94, drops: { meat: 3, fur: 2, hide: 2 }, icon: '🐺'
  },
  {
    id: 'pachy', name: 'Pachy', habitat: 'land', shape: 'raptor', diet: 'herb', sizeTier: 1, tier: 'small',
    color: '#c48f5a', accent: '#f5dfb8',
    hp: 180, atk: 16, spd: 115, weight: 160, sta: 165, food: 850, oxy: 150,
    baseTorpor: 120, torporDrain: 3.2, foodDrain: 1.6,
    lvMin: 2, lvMax: 22, requiredLevel: 2, method: 'tranq', preferredFood: 'berry', grabbable: true,
    exp: 42, xpReward: 42, drops: { meat: 2, hide: 1, ancient_horn: 1 }, icon: '🦕'
  },
  {
    id: 'parasaur', name: 'Parasaurolophus', habitat: 'land', shape: 'raptor', diet: 'passive', sizeTier: 2, tier: 'medium',
    color: '#6ba882', accent: '#f0b84d',
    hp: 360, atk: 24, spd: 122, weight: 320, sta: 240, food: 1200, oxy: 150,
    baseTorpor: 145, torporDrain: 2.6, foodDrain: 1.8,
    lvMin: 2, lvMax: 24, requiredLevel: 3, method: 'tranq', preferredFood: 'berry',
    exp: 46, xpReward: 46, drops: { meat: 2, hide: 2 }, icon: '🦕'
  },
  {
    id: 'stego', name: 'Stegosaurus', habitat: 'land', shape: 'stego', diet: 'herb', sizeTier: 2, tier: 'medium',
    color: '#6ba346', accent: '#f08a35',
    hp: 670, atk: 36, spd: 85, weight: 440, sta: 240, food: 2000, oxy: 150,
    baseTorpor: 340, torporDrain: 1.6, foodDrain: 2.3,
    lvMin: 6, lvMax: 34, requiredLevel: 8, method: 'egg', preferredFood: 'berry', gatherBonus: 'wood_berry',
    exp: 92, xpReward: 92, drops: { meat: 3, hide: 2, ancient_horn: 2 }, icon: '🦕'
  },
  {
    id: 'triceratops', name: 'Triceratops', habitat: 'land', shape: 'trike', diet: 'herb', sizeTier: 2, tier: 'medium',
    color: '#c97e42', accent: '#f7e4b5',
    hp: 580, atk: 38, spd: 98, weight: 380, sta: 220, food: 1600, oxy: 150,
    baseTorpor: 270, torporDrain: 1.9, foodDrain: 2.2,
    lvMin: 5, lvMax: 32, requiredLevel: 6, method: 'tranq', preferredFood: 'berry', gatherBonus: 'wood_berry',
    exp: 86, xpReward: 86, drops: { meat: 3, hide: 2, ancient_horn: 2 }, icon: '🦏'
  },
  {
    id: 'emperor_scorp', name: 'Bò Cạp Đế Vương', habitat: 'land', shape: 'crab', diet: 'carn', sizeTier: 2, tier: 'medium',
    color: '#783b26', accent: '#7eff47',
    hp: 450, atk: 34, spd: 112, weight: 240, sta: 220, food: 1150, oxy: 150,
    baseTorpor: 210, torporDrain: 2.5, foodDrain: 2.0,
    lvMin: 14, lvMax: 42, requiredLevel: 16, method: 'tranq', preferredFood: 'cooked_meat', grabbable: true,
    exp: 96, xpReward: 96, drops: { chitin: 4, venom: 2 }, icon: '🦂'
  },
  {
    id: 'elk', name: 'Hươu Sừng Tấm', habitat: 'land', shape: 'quad', diet: 'passive', sizeTier: 2, tier: 'medium', liveBirth: true,
    color: '#a87449', accent: '#f5e4c6',
    hp: 375, atk: 26, spd: 145, weight: 260, sta: 280, food: 1100, oxy: 150,
    baseTorpor: 140, torporDrain: 2.8, foodDrain: 1.9,
    lvMin: 4, lvMax: 26, requiredLevel: 4, method: 'baby', preferredFood: 'berry',
    exp: 52, xpReward: 52, drops: { meat: 2, hide: 2, fur: 2, ancient_horn: 1 }, icon: '🦌'
  },
  {
    id: 'cave_bear', name: 'Gấu Hang Động', habitat: 'land', shape: 'mammoth', diet: 'carn', sizeTier: 2, tier: 'medium', liveBirth: true,
    color: '#6b4d3b', accent: '#c9a687',
    hp: 600, atk: 46, spd: 118, weight: 460, sta: 320, food: 1800, oxy: 180,
    baseTorpor: 360, torporDrain: 2.1, foodDrain: 2.4,
    lvMin: 18, lvMax: 50, requiredLevel: 20, method: 'tranq', preferredFood: 'prime_meat',
    exp: 156, xpReward: 156, drops: { meat: 4, hide: 3, fur: 4, prime_meat: 1 }, icon: '🐻'
  },
  {
    id: 'woolly_rhino', name: 'Tê Giác Lông Mượt', habitat: 'land', shape: 'trike', diet: 'herb', sizeTier: 2, tier: 'medium', liveBirth: true,
    color: '#9c8b7a', accent: '#fff0d1',
    hp: 620, atk: 44, spd: 112, weight: 560, sta: 260, food: 2100, oxy: 150,
    baseTorpor: 390, torporDrain: 1.9, foodDrain: 2.4,
    lvMin: 24, lvMax: 54, requiredLevel: 26, method: 'tranq', preferredFood: 'berry',
    exp: 164, xpReward: 164, drops: { meat: 4, hide: 3, fur: 5, ancient_horn: 1 }, icon: '🦏'
  },
  {
    id: 'mammoth', name: 'Voi Ma Mút', habitat: 'land', shape: 'mammoth', diet: 'herb', sizeTier: 3, tier: 'large', liveBirth: true,
    color: '#7a543e', accent: '#fff0d1',
    hp: 1450, atk: 76, spd: 86, weight: 720, sta: 300, food: 2800, oxy: 150,
    baseTorpor: 560, torporDrain: 1.4, foodDrain: 2.6,
    lvMin: 26, lvMax: 60, requiredLevel: 28, method: 'tranq', preferredFood: 'berry', gatherBonus: 'wood_berry',
    exp: 215, xpReward: 215, drops: { meat: 5, hide: 3, fur: 5, prime_meat: 1 }, icon: '🦣'
  },
  {
    id: 'lava_beetle', name: 'Bọ Dung Nham', habitat: 'land', shape: 'crab', diet: 'passive', sizeTier: 1, tier: 'small',
    color: '#a82c1d', accent: '#ffd242',
    hp: 265, atk: 24, spd: 92, weight: 260, sta: 180, food: 1000, oxy: 150,
    baseTorpor: 240, torporDrain: 2.6, foodDrain: 1.9,
    lvMin: 30, lvMax: 60, requiredLevel: 32, method: 'baby', preferredFood: 'kibble', grabbable: true,
    exp: 155, xpReward: 155, drops: { chitin: 4, sulfur: 2, lava_stone: 2 }, icon: '🪲'
  },
  {
    id: 'ankylosaurus', name: 'Ankylosaurus', habitat: 'land', shape: 'trike', diet: 'herb', sizeTier: 2, tier: 'large',
    color: '#8f7e6b', accent: '#e0c9a4',
    hp: 740, atk: 40, spd: 82, weight: 520, sta: 220, food: 2200, oxy: 150,
    baseTorpor: 420, torporDrain: 1.5, foodDrain: 2.3,
    lvMin: 20, lvMax: 54, requiredLevel: 22, method: 'egg', preferredFood: 'kibble', gatherBonus: 'stone_alloy',
    exp: 152, xpReward: 152, drops: { meat: 3, hide: 2, ancient_horn: 2, chitin: 3 }, icon: '🐢'
  },
  {
    id: 'allosaurus', name: 'Allosaurus', habitat: 'land', shape: 'rex', diet: 'carn', sizeTier: 3, tier: 'large',
    color: '#8a3e33', accent: '#ffb84d',
    hp: 1150, atk: 72, spd: 116, weight: 390, sta: 320, food: 2200, oxy: 150,
    baseTorpor: 480, torporDrain: 2.2, foodDrain: 2.5,
    lvMin: 24, lvMax: 60, requiredLevel: 28, method: 'egg', preferredFood: 'prime_meat',
    exp: 205, xpReward: 205, drops: { prime_meat: 1, hide: 3, bone: 3 }, icon: '🦖'
  },
  {
    id: 'carno', name: 'Carnotaurus', habitat: 'land', shape: 'rex', diet: 'carn', sizeTier: 2, tier: 'medium',
    color: '#9e472d', accent: '#ffd485',
    hp: 530, atk: 44, spd: 125, weight: 320, sta: 280, food: 1650, oxy: 150,
    baseTorpor: 360, torporDrain: 2.3, foodDrain: 2.3,
    lvMin: 20, lvMax: 54, requiredLevel: 24, method: 'tranq', preferredFood: 'prime_meat',
    exp: 168, xpReward: 168, drops: { meat: 4, hide: 3, bone: 2 }, icon: '🦖'
  },
  {
    id: 'spinosaurus', name: 'Spinosaurus', habitat: 'land', shape: 'rex', diet: 'carn', sizeTier: 3, tier: 'apex',
    color: '#2b8a82', accent: '#ff7d38',
    hp: 1550, atk: 86, spd: 114, weight: 480, sta: 380, food: 2700, oxy: 480,
    baseTorpor: 760, torporDrain: 2.7, foodDrain: 2.8,
    lvMin: 30, lvMax: 72, requiredLevel: 35, method: 'egg', preferredFood: 'prime_meat',
    exp: 295, xpReward: 295, drops: { prime_meat: 2, bone: 4, oil: 2 }, icon: '🦖'
  },
  {
    id: 'trex', name: 'T-Rex', habitat: 'land', shape: 'rex', diet: 'carn', sizeTier: 3, tier: 'apex',
    color: '#b83b32', accent: '#ffd659',
    hp: 1850, atk: 102, spd: 110, weight: 540, sta: 400, food: 3000, oxy: 150,
    baseTorpor: 960, torporDrain: 1.8, foodDrain: 2.9,
    lvMin: 36, lvMax: 80, requiredLevel: 40, method: 'egg', preferredFood: 'prime_meat',
    exp: 350, xpReward: 350, drops: { prime_meat: 2, hide: 4, bone: 5 }, icon: '🦖'
  },

  // ================= HỆ NƯỚC (10) =================
  {
    id: 'coelacanth', name: 'Cá Coelacanth', habitat: 'water', shape: 'aqua', diet: 'passive', sizeTier: 1, tier: 'small',
    color: '#3b9eb5', accent: '#b8f2ff',
    hp: 60, atk: 4, spd: 82, weight: 40, sta: 100, food: 350, oxy: 999,
    baseTorpor: 30, torporDrain: 4.5, foodDrain: 1.3,
    lvMin: 1, lvMax: 14, requiredLevel: 1, method: 'baby', preferredFood: 'berry', grabbable: true,
    exp: 14, xpReward: 14, drops: { fish: 2 }, icon: '🐟'
  },
  {
    id: 'giant_frog', name: 'Ếch Khổng Lồ', habitat: 'water', shape: 'crab', diet: 'carn', sizeTier: 1, tier: 'small',
    color: '#45a858', accent: '#ffe17a',
    hp: 195, atk: 18, spd: 122, weight: 160, sta: 190, food: 750, oxy: 999,
    baseTorpor: 135, torporDrain: 3.4, foodDrain: 1.7,
    lvMin: 4, lvMax: 24, requiredLevel: 5, method: 'baby', preferredFood: 'cooked_meat', grabbable: true,
    exp: 50, xpReward: 50, drops: { meat: 2, venom: 1 }, icon: '🐸'
  },
  {
    id: 'swamp_spider', name: 'Nhện Đầm Lầy', habitat: 'water', shape: 'crab', diet: 'carn', sizeTier: 1, tier: 'small',
    color: '#4f3859', accent: '#9eff42',
    hp: 230, atk: 24, spd: 118, weight: 170, sta: 175, food: 850, oxy: 220,
    baseTorpor: 160, torporDrain: 3.0, foodDrain: 1.8,
    lvMin: 12, lvMax: 36, requiredLevel: 14, method: 'tranq', preferredFood: 'cooked_meat', grabbable: true,
    exp: 82, xpReward: 82, drops: { chitin: 3, venom: 2 }, icon: '🕷'
  },
  {
    id: 'giant_beaver', name: 'Hải Ly Khổng Lồ', habitat: 'water', shape: 'quad', diet: 'herb', sizeTier: 1, tier: 'small', liveBirth: true,
    color: '#8f613b', accent: '#e0c29b',
    hp: 235, atk: 19, spd: 108, weight: 340, sta: 180, food: 900, oxy: 360,
    baseTorpor: 165, torporDrain: 3.2, foodDrain: 1.8,
    lvMin: 4, lvMax: 24, requiredLevel: 6, method: 'tranq', preferredFood: 'berry', gatherBonus: 'wood_berry',
    exp: 54, xpReward: 54, drops: { meat: 2, hide: 2, fur: 2 }, icon: '🦫'
  },
  {
    id: 'sarco', name: 'Cá Sấu Chúa', habitat: 'water', shape: 'aqua', diet: 'carn', sizeTier: 2, tier: 'medium',
    color: '#2b704e', accent: '#b8e08d',
    hp: 550, atk: 44, spd: 115, weight: 330, sta: 320, food: 1500, oxy: 999,
    baseTorpor: 350, torporDrain: 2.0, foodDrain: 2.2,
    lvMin: 18, lvMax: 48, requiredLevel: 22, method: 'tranq', preferredFood: 'prime_meat',
    exp: 148, xpReward: 148, drops: { meat: 4, hide: 3, prime_meat: 1 }, icon: '🐊'
  },
  {
    id: 'giant_turtle', name: 'Rùa Khổng Lồ', habitat: 'water', shape: 'trike', diet: 'herb', sizeTier: 2, tier: 'medium',
    color: '#3b8a6b', accent: '#c9b37d',
    hp: 710, atk: 28, spd: 72, weight: 360, sta: 200, food: 1800, oxy: 999,
    baseTorpor: 310, torporDrain: 1.5, foodDrain: 2.1,
    lvMin: 14, lvMax: 42, requiredLevel: 16, method: 'egg', preferredFood: 'berry',
    exp: 105, xpReward: 105, drops: { meat: 2, hide: 2, shell: 3, ancient_horn: 1 }, icon: '🐢'
  },
  {
    id: 'electric_ray', name: 'Cá Đuối Điện', habitat: 'water', shape: 'aqua', diet: 'carn', sizeTier: 2, tier: 'medium',
    color: '#2875a8', accent: '#ffe545',
    hp: 440, atk: 38, spd: 122, weight: 220, sta: 260, food: 1200, oxy: 999,
    baseTorpor: 230, torporDrain: 2.5, foodDrain: 2.0,
    lvMin: 20, lvMax: 50, requiredLevel: 24, method: 'tranq', preferredFood: 'fish',
    exp: 128, xpReward: 128, drops: { fish: 3, pearl: 1, element_crystal: 1 }, icon: '🐟'
  },
  {
    id: 'megalodon', name: 'Cá Mập Megalodon', habitat: 'water', shape: 'aqua', diet: 'carn', sizeTier: 3, tier: 'large',
    color: '#41658a', accent: '#d9ecff',
    hp: 1200, atk: 74, spd: 114, weight: 380, sta: 340, food: 2100, oxy: 999,
    baseTorpor: 500, torporDrain: 2.2, foodDrain: 2.5,
    lvMin: 26, lvMax: 64, requiredLevel: 30, method: 'tranq', preferredFood: 'prime_meat',
    exp: 210, xpReward: 210, drops: { fish: 5, prime_meat: 1, pearl: 2, oil: 2 }, icon: '🦈'
  },
  {
    id: 'plesiosaur', name: 'Rắn Biển Plesiosaurus', habitat: 'water', shape: 'aqua', diet: 'carn', sizeTier: 3, tier: 'large',
    color: '#246c9e', accent: '#8ff0ff',
    hp: 1300, atk: 74, spd: 112, weight: 640, sta: 420, food: 2600, oxy: 999,
    baseTorpor: 680, torporDrain: 2.1, foodDrain: 2.6,
    lvMin: 32, lvMax: 70, requiredLevel: 36, method: 'egg', preferredFood: 'prime_meat',
    exp: 265, xpReward: 265, drops: { meat: 4, prime_meat: 1, pearl: 2, oil: 2 }, icon: '🦕'
  },
  {
    id: 'tusoteuthis', name: 'Bạch Tuộc Tusoteuthis', habitat: 'water', shape: 'crab', diet: 'carn', sizeTier: 3, tier: 'apex',
    color: '#6b2852', accent: '#ff70c6',
    hp: 1980, atk: 98, spd: 112, weight: 680, sta: 460, food: 3200, oxy: 999,
    baseTorpor: 1050, torporDrain: 2.0, foodDrain: 3.0,
    lvMin: 40, lvMax: 82, requiredLevel: 44, method: 'tranq', preferredFood: 'kibble',
    exp: 390, xpReward: 390, drops: { prime_meat: 1, pearl: 4, oil: 4, venom: 3 }, icon: '🐙'
  },

  // ================= HỆ BAY (7 — incl. Drone Trinh Sát) =================
  {
    id: 'terror_bird', name: 'Chim Khủng Bố', habitat: 'air', shape: 'bird', diet: 'carn', sizeTier: 1, tier: 'small',
    color: '#8f5e3b', accent: '#f7d894',
    hp: 215, atk: 23, spd: 148, weight: 165, sta: 185, food: 900, oxy: 150,
    baseTorpor: 155, torporDrain: 3.2, foodDrain: 1.8,
    lvMin: 6, lvMax: 30, requiredLevel: 8, method: 'baby', preferredFood: 'cooked_meat', grabbable: true,
    exp: 68, xpReward: 68, drops: { meat: 2, feather: 3 }, icon: '🦤'
  },
  {
    id: 'pteranodon', name: 'Pteranodon', habitat: 'air', shape: 'bird', diet: 'passive', sizeTier: 2, tier: 'medium',
    color: '#d96c45', accent: '#ffe18a',
    hp: 380, atk: 27, spd: 148, weight: 170, sta: 220, food: 950, oxy: 150,
    baseTorpor: 150, torporDrain: 3.2, foodDrain: 1.9,
    lvMin: 10, lvMax: 38, requiredLevel: 12, method: 'tranq', preferredFood: 'prime_meat',
    exp: 78, xpReward: 78, drops: { meat: 2, feather: 4 }, icon: '🦅'
  },
  {
    id: 'argentavis', name: 'Đại Bàng Argentavis', habitat: 'air', shape: 'bird', diet: 'carn', sizeTier: 2, tier: 'medium',
    color: '#6e5849', accent: '#f5d293',
    hp: 500, atk: 36, spd: 136, weight: 480, sta: 360, food: 1500, oxy: 150,
    baseTorpor: 290, torporDrain: 2.2, foodDrain: 2.2,
    lvMin: 18, lvMax: 52, requiredLevel: 22, method: 'tranq', preferredFood: 'prime_meat',
    exp: 142, xpReward: 142, drops: { feather: 5, meat: 3 }, icon: '🦅'
  },
  {
    id: 'quetzal', name: 'Quetzalcoatlus', habitat: 'air', shape: 'bird', diet: 'passive', sizeTier: 3, tier: 'apex',
    color: '#3f739e', accent: '#ffd366',
    hp: 1500, atk: 66, spd: 114, weight: 920, sta: 520, food: 2400, oxy: 150,
    baseTorpor: 820, torporDrain: 2.2, foodDrain: 2.5,
    lvMin: 30, lvMax: 72, requiredLevel: 34, method: 'egg', preferredFood: 'kibble',
    exp: 275, xpReward: 275, drops: { prime_meat: 1, feather: 7, bone: 3 }, icon: '🦅'
  },
  {
    id: 'fire_drake', name: 'Rồng Lửa Drake', habitat: 'air', shape: 'bird', diet: 'carn', sizeTier: 3, tier: 'dragon',
    color: '#cf3827', accent: '#ffdf4d',
    hp: 2020, atk: 106, spd: 148, weight: 620, sta: 520, food: 2800, oxy: 150,
    baseTorpor: 1020, torporDrain: 2.4, foodDrain: 2.9,
    lvMin: 36, lvMax: 80, requiredLevel: 40, method: 'egg', preferredFood: 'kibble',
    exp: 420, xpReward: 420, drops: { prime_meat: 2, feather: 6, lava_stone: 3, element_crystal: 2 }, icon: '🐉'
  },
  {
    id: 'ice_wyvern', name: 'Rồng Băng Wyvern', habitat: 'air', shape: 'bird', diet: 'carn', sizeTier: 3, tier: 'dragon',
    color: '#3899cc', accent: '#d6f8ff',
    hp: 2100, atk: 108, spd: 150, weight: 640, sta: 540, food: 2900, oxy: 150,
    baseTorpor: 1080, torporDrain: 2.4, foodDrain: 2.9,
    lvMin: 40, lvMax: 84, requiredLevel: 44, method: 'egg', preferredFood: 'kibble',
    exp: 445, xpReward: 445, drops: { prime_meat: 2, feather: 6, ice_crystal: 3, element_crystal: 2 }, icon: '🐉'
  },
  {
    id: 'recon_drone', name: 'Drone Trinh Sát', habitat: 'air', shape: 'bird', diet: 'mecha', mecha: true, sizeTier: 1, tier: 'mecha',
    color: '#3e5d7a', accent: '#2ae8ff',
    hp: 280, atk: 28, spd: 146, weight: 190, sta: 340, food: 1200, oxy: 999,
    torporImmune: true, baseTorpor: 0, torporDrain: 0, baseEmp: 130, empDrain: 2.8, foodDrain: 1.8,
    lvMin: 38, lvMax: 76, requiredLevel: 34, method: 'emp', preferredFood: 'energy_core',
    exp: 225, xpReward: 225, drops: { tech_scrap: 3, chip: 2, alloy: 2 }, icon: '🛸'
  },

  // ================= HỆ CƠ KHÍ (7 Mecha Beasts — Miễn nhiễm Torpor, Dùng EMP) =================
  {
    id: 'chrono_raptor', name: 'Chrono-Raptor', habitat: 'land', shape: 'raptor', diet: 'mecha', mecha: true, stealth: true, sizeTier: 2, tier: 'mecha',
    color: '#3e5470', accent: '#c46bff',
    hp: 560, atk: 50, spd: 158, weight: 270, sta: 360, food: 1600, oxy: 999,
    torporImmune: true, baseTorpor: 0, torporDrain: 0, baseEmp: 190, empDrain: 2.6, foodDrain: 2.0,
    lvMin: 40, lvMax: 80, requiredLevel: 38, method: 'emp', preferredFood: 'energy_core',
    exp: 285, xpReward: 285, drops: { tech_scrap: 4, chip: 2, alloy: 3, oil: 1 }, icon: '🤖'
  },
  {
    id: 'aether_trike', name: 'Aether-Triceratops', habitat: 'land', shape: 'trike', diet: 'mecha', mecha: true, domeShield: true, sizeTier: 3, tier: 'mecha',
    color: '#46617d', accent: '#2ae8ff',
    hp: 1500, atk: 78, spd: 102, weight: 660, sta: 380, food: 2500, oxy: 999,
    torporImmune: true, baseTorpor: 0, torporDrain: 0, baseEmp: 350, empDrain: 1.9, foodDrain: 2.4,
    lvMin: 48, lvMax: 90, requiredLevel: 46, method: 'emp', preferredFood: 'energy_core',
    exp: 405, xpReward: 405, drops: { tech_scrap: 5, chip: 3, alloy: 4, oil: 2, energy_core: 1 }, icon: '🛡️'
  },
  {
    id: 'mecha_stego', name: 'Mecha-Stego', habitat: 'land', shape: 'stego', diet: 'mecha', mecha: true, sizeTier: 3, tier: 'mecha',
    color: '#4e6378', accent: '#ffe14a',
    hp: 1350, atk: 72, spd: 88, weight: 680, sta: 360, food: 2400, oxy: 999,
    torporImmune: true, baseTorpor: 0, torporDrain: 0, baseEmp: 320, empDrain: 1.9, foodDrain: 2.3,
    lvMin: 46, lvMax: 86, requiredLevel: 44, method: 'emp', preferredFood: 'energy_core',
    exp: 375, xpReward: 375, drops: { tech_scrap: 5, chip: 3, alloy: 4, oil: 2 }, icon: '🦕'
  },
  {
    id: 'cyber_ptera', name: 'Cyber-Pteranodon', habitat: 'air', shape: 'bird', diet: 'mecha', mecha: true, sizeTier: 2, tier: 'mecha',
    color: '#3c5675', accent: '#5be0ff',
    hp: 590, atk: 48, spd: 154, weight: 300, sta: 420, food: 1700, oxy: 999,
    torporImmune: true, baseTorpor: 0, torporDrain: 0, baseEmp: 210, empDrain: 2.5, foodDrain: 2.0,
    lvMin: 44, lvMax: 82, requiredLevel: 42, method: 'emp', preferredFood: 'energy_core',
    exp: 305, xpReward: 305, drops: { tech_scrap: 4, chip: 2, alloy: 3, oil: 1 }, icon: '🦅'
  },
  {
    id: 'mecha_megalodon', name: 'Mecha-Megalodon', habitat: 'water', shape: 'aqua', diet: 'mecha', mecha: true, sizeTier: 3, tier: 'mecha',
    color: '#324d69', accent: '#00f2ff',
    hp: 1520, atk: 86, spd: 116, weight: 560, sta: 440, food: 2600, oxy: 999,
    torporImmune: true, baseTorpor: 0, torporDrain: 0, baseEmp: 360, empDrain: 2.2, foodDrain: 2.4,
    lvMin: 48, lvMax: 90, requiredLevel: 46, method: 'emp', preferredFood: 'energy_core',
    exp: 425, xpReward: 425, drops: { tech_scrap: 5, chip: 3, alloy: 5, oil: 2, energy_core: 1 }, icon: '🦈'
  },
  {
    id: 'mecha_spino', name: 'Mecha-Spino', habitat: 'water', shape: 'rex', diet: 'mecha', mecha: true, sizeTier: 3, tier: 'mecha',
    color: '#2b596e', accent: '#ff7ef2',
    hp: 1780, atk: 96, spd: 116, weight: 640, sta: 480, food: 3000, oxy: 999,
    torporImmune: true, baseTorpor: 0, torporDrain: 0, baseEmp: 420, empDrain: 2.3, foodDrain: 2.6,
    lvMin: 52, lvMax: 94, requiredLevel: 50, method: 'emp', preferredFood: 'energy_core',
    exp: 485, xpReward: 485, drops: { tech_scrap: 6, chip: 4, alloy: 5, oil: 2, energy_core: 2 }, icon: '🦖'
  },
  {
    id: 'aether_rex', name: 'Aether-Rex', habitat: 'land', shape: 'rex', diet: 'mecha', mecha: true, laserCannon: true, sizeTier: 3, tier: 'mecha',
    color: '#354966', accent: '#ff52e5',
    hp: 2350, atk: 118, spd: 116, weight: 740, sta: 520, food: 3400, oxy: 999,
    torporImmune: true, baseTorpor: 0, torporDrain: 0, baseEmp: 480, empDrain: 2.0, foodDrain: 2.8,
    lvMin: 56, lvMax: 100, requiredLevel: 54, method: 'emp', preferredFood: 'energy_core',
    exp: 560, xpReward: 560, drops: { tech_scrap: 8, chip: 5, alloy: 6, oil: 3, energy_core: 2 }, icon: '⚡'
  }
];

// Attach wildGrowth & tamedGrowth profiles to all 45 regular species
window.KNG.CREATURES.forEach(c => {
  const tk = c.tier || (c.mecha ? 'mecha' : (c.sizeTier >= 3 ? 'large' : c.sizeTier === 2 ? 'medium' : 'small'));
  c.wildGrowth = Object.assign({}, WILD_GROWTH[tk] || WILD_GROWTH.medium);
  c.tamedGrowth = Object.assign({}, TAMED_GROWTH[tk] || TAMED_GROWTH.medium);
  if (typeof c.xpReward !== 'number') c.xpReward = c.exp || 20;
  if (typeof c.torporImmune !== 'boolean') c.torporImmune = !!c.mecha;
});

// ================= 5 SUPER BOSSES (Raid Bosses — 100% Immune to Torpor & EMP) =================
window.KNG.BOSSES = {
  boss_arachne: {
    id: 'boss_arachne', name: 'Nữ Hoàng Độc Tơ Arachne', title: 'Chúa Tể Đầm Lầy',
    shape: 'crab', diet: 'carn', sizeTier: 3, tier: 'boss', isBoss: true,
    color: '#59236e', accent: '#8aff42', elem: 'poison',
    hp: 120000, atk: 280, spd: 124, armor: 45, lv: 160, scale: 2.3,
    torporImmune: true, empImmune: true, baseTorpor: 0, torporDrain: 0, foodDrain: 0,
    exp: 18000, xpReward: 18000, zoneId: 'swamp',
    drops: { chitin: 18, venom: 14, element_crystal: 18, energy_core: 6, boss_tribute: 1 }
  },
  boss_wendigo: {
    id: 'boss_wendigo', name: 'Cự Viên Wendigo Titan', title: 'Cự Viên Băng Đỉnh',
    shape: 'mammoth', diet: 'carn', sizeTier: 3, tier: 'boss', isBoss: true,
    color: '#386f99', accent: '#b8f7ff', elem: 'ice',
    hp: 195000, atk: 380, spd: 126, armor: 55, lv: 200, scale: 2.35,
    torporImmune: true, empImmune: true, baseTorpor: 0, torporDrain: 0, foodDrain: 0,
    exp: 28000, xpReward: 28000, zoneId: 'snow_peaks',
    drops: { prime_meat: 12, fur: 18, hide: 14, ice_crystal: 16, element_crystal: 24, energy_core: 8, boss_tribute: 1 }
  },
  boss_ignis_rex: {
    id: 'boss_ignis_rex', name: 'Hỏa Long Vương Ignis Rex', title: 'Hỏa Long Vương',
    shape: 'rex', diet: 'carn', sizeTier: 3, tier: 'boss', isBoss: true,
    color: '#cf2a1b', accent: '#ffe04a', elem: 'fire',
    hp: 290000, atk: 480, spd: 128, armor: 65, lv: 240, scale: 2.45,
    torporImmune: true, empImmune: true, baseTorpor: 0, torporDrain: 0, foodDrain: 0,
    exp: 42000, xpReward: 42000, zoneId: 'volcano_ash',
    drops: { prime_meat: 14, hide: 16, bone: 16, lava_stone: 16, element_crystal: 30, energy_core: 10, boss_tribute: 1 }
  },
  boss_chronos_prime: {
    id: 'boss_chronos_prime', name: 'Thần Lõi Chronos Prime', title: 'Thần Lõi Kỷ Nguyên Thép',
    shape: 'rex', diet: 'mecha', mecha: true, laserCannon: true, sizeTier: 3, tier: 'boss', isBoss: true,
    color: '#263854', accent: '#00f7ff', elem: 'lightning',
    hp: 550000, atk: 720, spd: 136, armor: 90, lv: 320, scale: 2.7,
    torporImmune: true, empImmune: true, baseTorpor: 0, torporDrain: 0, foodDrain: 0,
    exp: 95000, xpReward: 95000, zoneId: 'steel_ruins',
    drops: { tech_scrap: 36, alloy: 40, oil: 16, element_crystal: 48, energy_core: 18, chip: 24, boss_tribute: 2 }
  },
  boss_leviathan: {
    id: 'boss_leviathan', name: 'Leviathan Kraken', title: 'Thủy Thần Vực Thẳm',
    shape: 'kraken', habitat: 'water', diet: 'carn', sizeTier: 3, tier: 'boss', isBoss: true,
    color: '#1b3b6f', accent: '#36f5ff', elem: 'ice',
    hp: 380000, atk: 580, spd: 122, armor: 75, lv: 270, scale: 2.6,
    torporImmune: true, empImmune: true, baseTorpor: 0, torporDrain: 0, foodDrain: 0,
    exp: 58000, xpReward: 58000, zoneId: 'deep_ocean', underwaterOnly: true,
    drops: { prime_meat: 12, black_pearl: 20, pearl: 24, element_crystal: 36, energy_core: 12, boss_tribute: 2 }
  }
};

// ================= ARK v1.8.5 Creature Stat, Torpor & EXP Helpers =================
window.KNG.getCreatureMaxTorpor = function(spec, level) {
  if (!spec || spec.torporImmune || spec.mecha || spec.isBoss || (spec.id && spec.id.startsWith('boss_'))) return 0;
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  const base = Number(spec.baseTorpor) || 100;
  const tier = Number(spec.sizeTier) || 2;
  const capByTier = tier <= 1 ? 650 : tier === 2 ? 1900 : tier === 3 ? 4200 : 5800;
  return Math.min(capByTier, Math.round(base * (1 + (lv - 1) * 0.028)));
};

window.KNG.getCreatureTorporDrain = function(spec, level) {
  if (!spec || spec.torporImmune || spec.mecha || spec.isBoss || (spec.id && spec.id.startsWith('boss_'))) return 0;
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  const baseDrain = Number(spec.torporDrain) || 2.2;
  return Math.round(baseDrain * (1 + (lv - 1) * 0.012) * 100) / 100;
};

window.KNG.getCreatureFoodDrain = function(spec, level) {
  if (!spec || spec.isBoss || (spec.id && spec.id.startsWith('boss_'))) return 0;
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  const baseFoodDrain = Number(spec.foodDrain) || 2.0;
  return Math.round(baseFoodDrain * (1 + (lv - 1) * 0.005) * 100) / 100;
};

window.KNG.getCreatureMaxEmp = function(spec, level) {
  if (!spec || !spec.mecha || spec.empImmune || spec.isBoss || (spec.id && spec.id.startsWith('boss_'))) return 0;
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  const base = Number(spec.baseEmp) || 180;
  return Math.round(base * (1 + (lv - 1) * 0.04));
};

// ================= v2.3.6 Unified Smooth Player & Pet EXP Curves =================
window.KNG.getPlayerExpRequired = function(level) {
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  if (lv >= 500) return Infinity;
  if (lv <= 300) {
    return Math.round(88 + 26 * lv + 6.25 * lv * lv + 0.0155 * lv * lv * lv);
  }
  const b300 = 88 + 26 * 300 + 6.25 * 300 * 300 + 0.0155 * 300 * 300 * 300;
  const d = lv - 300;
  return Math.round(b300 + d * 5500 + d * d * 18);
};

window.KNG.getPetExpRequired = function(domesticLv, maxCap) {
  const d = Math.max(0, Math.floor(Number(domesticLv) || 0));
  if (maxCap && d >= maxCap) return Infinity;
  const s = d + 1;
  if (s <= 250) {
    return Math.round(70 + 20 * s + 4.8 * s * s + 0.011 * s * s * s);
  }
  const b250 = 70 + 20 * 250 + 4.8 * 250 * 250 + 0.011 * 250 * 250 * 250;
  const x = s - 250;
  return Math.round(b250 + x * 4200 + x * x * 14);
};

window.KNG.getCreatureKillXP = function(spec, level, opts) {
  if (!spec) return 0;
  opts = opts || {};
  const isBoss = !!(spec.isBoss || (spec.id && spec.id.startsWith('boss_')));
  const baseXP = Math.max(12, Number(spec.exp != null ? spec.exp : spec.xpReward) || 25);
  const lv = Math.max(1, Math.floor(Number(level || spec.lv) || 1));
  const st = Number(spec.sizeTier) || 2;
  const sizeMult = st >= 4 ? 1.55 : st === 3 ? 1.32 : st === 2 ? 1.12 : 1.0;
  const lvMult = 1 + (lv - 1) * 0.14 + Math.pow(Math.max(0, lv - 1), 1.48) * 0.032;
  let xp;
  if (isBoss) {
    xp = Math.max(baseXP * 3.2, 22000 + lv * 520);
  } else {
    xp = baseXP * sizeMult * lvMult;
  }
  if (opts.isBaby) xp *= 0.55;
  if (opts.isElite) xp *= 2.2;
  if (opts.element) xp *= 1.45;
  return Math.max(10, Math.round(xp));
};

window.KNG.getCreatureWildStats = function(spec, level, opts) {
  if (!spec) return { hp: 50, atk: 5, spd: 90, weight: 100, sta: 100, food: 500, oxy: 150, maxTorpor: 50, maxEmp: 0 };
  opts = opts || {};
  const lv = Math.max(1, Math.floor(Number(level || spec.lv) || 1));
  const isBoss = !!(spec.isBoss || (spec.id && spec.id.startsWith('boss_')));
  if (isBoss) {
    return {
      hp: spec.hp, atk: spec.atk, spd: spec.spd, armor: spec.armor || 40,
      weight: 2000, sta: 1000, food: 5000, oxy: 999, maxTorpor: 0, maxEmp: 0
    };
  }
  const wg = spec.wildGrowth || WILD_GROWTH.medium;
  const elemMult = opts.element ? 1.45 : 1.0;
  const eliteMult = opts.isElite ? 2.5 : 1.0;
  const babyMult = opts.isBaby ? 0.65 : 1.0;
  const multHp = (1 + (lv - 1) * wg.hp) * elemMult * eliteMult * babyMult;
  const multAtk = (1 + (lv - 1) * wg.atk) * elemMult * (opts.isElite ? 1.85 : 1.0) * babyMult;
  return {
    hp: Math.max(30, Math.round(spec.hp * multHp)),
    atk: Math.round(spec.atk * multAtk),
    spd: Math.round(spec.spd || 100),
    weight: Math.round((spec.weight || 150) * (1 + (lv - 1) * wg.weight)),
    sta: Math.round((spec.sta || 150) * (1 + (lv - 1) * wg.sta)),
    food: Math.round((spec.food || 1000) * (1 + (lv - 1) * 0.025)),
    oxy: spec.oxy || 150,
    maxTorpor: window.KNG.getCreatureMaxTorpor(spec, lv),
    maxEmp: window.KNG.getCreatureMaxEmp(spec, lv)
  };
};

// 6 DoT Status Effect Definitions (max 3 stacks each)
window.KNG.DOT_DEFS = {
  burn: { id: 'burn', name: 'Thiêu Đốt', icon: '🔥', color: '#ff6a26', duration: 5, tick: 0.5, dmg: 10, maxStacks: 3 },
  poison: { id: 'poison', name: 'Trúng Độc', icon: '☠️', color: '#7dff42', duration: 8, tick: 1.0, dmg: 11, healReduce: 0.30, maxStacks: 3 },
  bleed: { id: 'bleed', name: 'Xuất Huyết', icon: '🩸', color: '#ff3b5c', duration: 6, tick: 1.0, pctHp: 0.018, moveBonus: 1.5, maxStacks: 3 },
  frost: { id: 'frost', name: 'Tê Cóng', icon: '❄️', color: '#5be8ff', duration: 5, tick: 1.0, dmg: 6, slowMult: 0.65, maxStacks: 3 },
  acid: { id: 'acid', name: 'Ăn Mòn Axit', icon: '🧪', color: '#c8ff3b', duration: 7, tick: 1.0, dmg: 12, armorShred: 0.40, mechaBonus: 1.35, maxStacks: 3 },
  shock: { id: 'shock', name: 'Điện Giật', icon: '⚡', color: '#ffe545', duration: 4, tick: 0.8, dmg: 14, wetMult: 1.5, maxStacks: 3 }
};

window.KNG.CREATURE_MAP = {};
window.KNG.CREATURES.forEach(c => { window.KNG.CREATURE_MAP[c.id] = c; });

// 4 Biological Gender Groups
window.KNG.GENDERS = {
  male: { id: 'male', symbol: '♂', name: 'Đực', color: '#4fc3f7' },
  female: { id: 'female', symbol: '♀', name: 'Cái', color: '#f48fb1' },
  hermaphrodite: { id: 'hermaphrodite', symbol: '⚥', name: 'Lưỡng tính', color: '#ce93d8' },
  none: { id: 'none', symbol: '⚙', name: 'Vô tính', color: '#b0bec5' }
};

const HERMAPHRODITE_IDS = new Set(['giant_frog', 'swamp_spider', 'emperor_scorp', 'coelacanth', 'tusoteuthis']);
const GENDERLESS_IDS = new Set(['lava_beetle', 'recon_drone']);

window.KNG.rollGender = function(spec) {
  if (!spec) return 'none';
  if (spec.mecha || GENDERLESS_IDS.has(spec.id) || (spec.id && spec.id.startsWith('boss_'))) return 'none';
  if (HERMAPHRODITE_IDS.has(spec.id)) return 'hermaphrodite';
  return Math.random() < 0.5 ? 'male' : 'female';
};

// Hit-Reaction AI Temperament
const APEX_IDS = new Set(['trex', 'spinosaurus', 'fire_drake', 'ice_wyvern']);
const PASSIVE_FLEE_IDS = new Set(['dodo', 'parasaur', 'elk', 'coelacanth', 'pteranodon', 'quetzal', 'lava_beetle']);
const DEFENSIVE_HERD_IDS = new Set(['triceratops', 'stego', 'ankylosaurus', 'woolly_rhino', 'mammoth', 'giant_turtle', 'pachy', 'giant_beaver']);

window.KNG.getTemperament = function(spec) {
  if (!spec) return 'predator_smart';
  if (spec.mecha || APEX_IDS.has(spec.id) || (spec.id && spec.id.startsWith('boss_'))) return 'apex_relentless';
  if (PASSIVE_FLEE_IDS.has(spec.id)) return 'passive_flee';
  if (DEFENSIVE_HERD_IDS.has(spec.id)) return 'defensive_herd';
  return 'predator_smart';
};

// Species-Specific Edge-to-Edge Melee Reach, Body Radius, Attack Arc & Roar Profiles
const TIER1_SMALL_IDS = new Set(['dodo', 'compy', 'giant_frog', 'coelacanth', 'lava_beetle', 'giant_beaver', 'terror_bird']);
const MID_PRED_IDS = new Set(['raptor', 'deinonychus', 'sabertooth', 'dilo', 'chrono_raptor', 'swamp_spider', 'emperor_scorp', 'electric_ray', 'pteranodon', 'argentavis', 'cyber_ptera', 'recon_drone']);
const CLEAVE_IDS = new Set(['triceratops', 'stego', 'ankylosaurus', 'woolly_rhino', 'mammoth', 'pachy', 'elk', 'parasaur', 'giant_turtle', 'cave_bear', 'aether_trike', 'mecha_stego']);
const GIANT_APEX_IDS = new Set(['carno', 'allosaurus', 'spinosaurus', 'trex', 'sarco', 'megalodon', 'plesiosaur', 'tusoteuthis', 'quetzal', 'fire_drake', 'ice_wyvern', 'mecha_megalodon', 'mecha_spino', 'aether_rex']);

// 6 Anatomical Attack Styles for all 45 Creatures + 5 Bosses
const ATTACK_STYLE_MAP = {
  bite_crunch: new Set(['trex', 'spinosaurus', 'allosaurus', 'carno', 'raptor', 'dilo', 'sarco', 'sabertooth', 'megalodon', 'plesiosaur', 'fire_drake', 'ice_wyvern', 'boss_ignis_rex', 'coelacanth']),
  tail_whip: new Set(['stego', 'ankylosaurus', 'mammoth', 'electric_ray', 'tusoteuthis', 'giant_turtle', 'parasaur', 'boss_leviathan']),
  horn_ram: new Set(['triceratops', 'pachy', 'woolly_rhino', 'elk', 'aether_trike']),
  claw_smash: new Set(['cave_bear', 'deinonychus', 'boss_wendigo', 'giant_beaver', 'giant_frog']),
  sting_peck: new Set(['dodo', 'compy', 'terror_bird', 'pteranodon', 'argentavis', 'quetzal', 'emperor_scorp', 'swamp_spider', 'boss_arachne']),
  mecha_strike: new Set(['recon_drone', 'cyber_ptera', 'chrono_raptor', 'mecha_stego', 'mecha_spino', 'mecha_megalodon', 'aether_rex', 'boss_chronos_prime'])
};
window.KNG.getAttackStyle = function(spec) {
  if (!spec) return 'bite_crunch';
  const id = spec.id || '';
  for (const [style, set] of Object.entries(ATTACK_STYLE_MAP)) {
    if (set.has(id)) return style;
  }
  return spec.mecha ? 'mecha_strike' : 'bite_crunch';
};

window.KNG.getAttackProfile = function(spec) {
  const attackStyle = window.KNG.getAttackStyle(spec);
  if (!spec) {
    return { bodyRadius: 18, meleeReach: 34, range: 52, arc: 75 * Math.PI / 180, cd: 0.9, style: 'bite', attackStyle, knockback: 16, canRoar: false, projColor: '#ffe169' };
  }
  const id = spec.id || '';
  if (id.startsWith('boss_')) {
    const bodyRadius = 46, meleeReach = 152;
    return { bodyRadius, meleeReach, range: meleeReach + bodyRadius, arc: Math.PI, cd: 1.3, style: 'aoe', attackStyle, knockback: 72, canRoar: true, bossTelegraph: 0.55, projColor: spec.accent || '#ff6b4a' };
  }
  if (GIANT_APEX_IDS.has(id)) {
    const bodyRadius = 32;
    const meleeReach = (id === 'trex' || id === 'spinosaurus' || id === 'aether_rex' || id === 'mecha_spino') ? 148 : 128;
    const arc = (id === 'trex' || id === 'spinosaurus' || id === 'tusoteuthis') ? 150 * Math.PI / 180 : 138 * Math.PI / 180;
    return { bodyRadius, meleeReach, range: meleeReach + bodyRadius, arc, cd: 1.25, style: 'aoe', attackStyle, knockback: 54, canRoar: true, projColor: spec.accent || '#ff9436' };
  }
  if (CLEAVE_IDS.has(id)) {
    const bodyRadius = id === 'mammoth' ? 32 : 26;
    const meleeReach = (id === 'triceratops' || id === 'ankylosaurus' || id === 'mammoth' || id === 'aether_trike') ? 112 : 98;
    const arc = (id === 'stego' || id === 'ankylosaurus' || id === 'mecha_stego') ? 172 * Math.PI / 180 : 155 * Math.PI / 180;
    return { bodyRadius, meleeReach, range: meleeReach + bodyRadius, arc, cd: 1.12, style: 'cleave', attackStyle, knockback: 68, canRoar: (spec.sizeTier || 2) >= 2 || id === 'cave_bear', projColor: spec.accent || '#f5dfb8' };
  }
  if (MID_PRED_IDS.has(id)) {
    const bodyRadius = 20;
    const meleeReach = (id === 'sabertooth' || id === 'chrono_raptor' || id === 'argentavis' || id === 'emperor_scorp') ? 78 : 68;
    return { bodyRadius, meleeReach, range: meleeReach + bodyRadius, arc: 108 * Math.PI / 180, cd: 0.85, style: 'bite', attackStyle, knockback: 22, canRoar: id === 'sabertooth' || id === 'raptor' || id === 'deinonychus', projColor: spec.accent || '#ffe169' };
  }
  if (TIER1_SMALL_IDS.has(id) || (spec.sizeTier || 1) <= 1) {
    const bodyRadius = 16, meleeReach = id === 'dodo' ? 34 : 42;
    return { bodyRadius, meleeReach, range: meleeReach + bodyRadius, arc: 82 * Math.PI / 180, cd: 0.78, style: 'bite', attackStyle, knockback: 12, canRoar: false, projColor: spec.accent || '#ffe169' };
  }
  return { bodyRadius: 22, meleeReach: 70, range: 92, arc: 108 * Math.PI / 180, cd: 0.9, style: 'bite', attackStyle, knockback: 20, canRoar: false, projColor: spec.accent || '#ffe169' };
};

// Special Skills Registry (4 Physics Trajectories: parabolic_lob, cone_breath, railgun/lightning_arc, physics_charge)
window.KNG.getCreatureSpecial = function(spec, element) {
  if (!spec) return null;
  const id = spec.id || '';
  // Biological species-specific specials
  if (id === 'dilo' || id === 'emperor_scorp') {
    return { id: 'acid_fan', name: 'Quạt Độc Axit', icon: '🧪', cls: 'ms-poison', color: '#7dff42', cd: 6.2, aiCd: 7.4, staCost: 24, range: id === 'dilo' ? 250 : 280, minRange: 0, halfAngle: 0.46, dmgMult: 1.25, pattern: 'cone_breath', status: 'poison', status2: 'acid' };
  }
  if (id === 'swamp_spider' || id === 'boss_arachne') {
    return { id: 'web_lob', name: 'Bóng Tơ Nhện', icon: '🕸️', cls: 'ms-poison', color: id === 'boss_arachne' ? '#9dff57' : '#e2e8f0', cd: 6.2, aiCd: 7.2, staCost: 25, range: id === 'boss_arachne' ? 390 : 270, minRange: 0, speed: 430, peakZ: 62, dmgMult: 1.15, pattern: 'parabolic_lob', status: id === 'boss_arachne' ? 'poison' : 'frost', status2: id === 'boss_arachne' ? 'acid' : undefined, splashR: 82, slow45: true };
  }
  if (id === 'electric_ray') {
    return { id: 'shock_pulse', name: 'Xung Điện Nước', icon: '⚡', cls: 'ms-lightning', color: '#ffe545', cd: 6.2, aiCd: 7.5, staCost: 25, range: 260, minRange: 0, speed: 0, dmgMult: 1.3, pattern: 'aoe_pulse', status: 'shock', stunSec: 1.4, chainCount: 2, chainRange: 185 };
  }
  if (id === 'lava_beetle') {
    return { id: 'lava_glob', name: 'Cầu Dung Nham', icon: '🌋', cls: 'ms-fire', color: '#ff6a26', cd: 6.2, aiCd: 7.4, staCost: 28, range: 280, minRange: 0, speed: 430, peakZ: 68, dmgMult: 1.35, pattern: 'parabolic_lob', splashR: 94, status: 'burn' };
  }
  if (id === 'boss_ignis_rex') {
    return { id: 'ignis_lob', name: 'Cầu Dung Nham Vương', icon: '🌋', cls: 'ms-fire', color: '#ff511c', cd: 5.5, aiCd: 5.8, staCost: 38, range: 440, minRange: 0, speed: 450, peakZ: 82, dmgMult: 1.55, pattern: 'parabolic_lob', splashR: 118, status: 'burn' };
  }
  if (id === 'boss_wendigo') {
    return { id: 'ice_boulder', name: 'Tảng Băng Ném', icon: '❄️', cls: 'ms-ice', color: '#7be8ff', cd: 5.5, aiCd: 6.0, staCost: 36, range: 420, minRange: 0, speed: 440, peakZ: 74, dmgMult: 1.45, pattern: 'parabolic_lob', splashR: 106, status: 'frost' };
  }
  if (id === 'fire_drake') {
    return { id: 'fire_breath', name: 'Luồng Lửa Rồng', icon: '🔥', cls: 'ms-fire', color: '#ff6a26', cd: 7.0, aiCd: 6.8, staCost: 40, range: 360, minRange: 0, halfAngle: 0.54, dmgMult: 1.45, pattern: 'cone_breath', status: 'burn' };
  }
  if (id === 'ice_wyvern') {
    return { id: 'ice_breath', name: 'Luồng Băng Rồng', icon: '❄️', cls: 'ms-ice', color: '#4be0ff', cd: 6.2, aiCd: 7.0, staCost: 34, range: 350, minRange: 0, halfAngle: 0.54, dmgMult: 1.38, pattern: 'cone_breath', status: 'frost', stunSec: 1.4 };
  }
  // 8 Mecha Legion
  if (id === 'recon_drone' || id === 'cyber_ptera') {
    return { id: 'plasma_burst', name: 'Xung Plasma Liên Thanh', icon: '🔷', cls: 'ms-mecha', color: '#2ae8ff', cd: 6.0, aiCd: 7.2, staCost: 25, range: id === 'recon_drone' ? 300 : 320, minRange: 40, speed: 640, dmgMult: 0.72, pattern: 'burst3' };
  }
  if (id === 'chrono_raptor') {
    return { id: 'energy_blade', name: 'Lưỡi Dao Năng Lượng', icon: '💠', cls: 'ms-mecha', color: '#c46bff', cd: 6.0, aiCd: 7.0, staCost: 28, range: 280, minRange: 30, speed: 620, dmgMult: 1.45, pattern: 'single', status: 'bleed' };
  }
  if (id === 'aether_trike') {
    return { id: 'emp_charge', name: 'Lao Ủi EMP', icon: '🧲', cls: 'ms-mecha', color: '#2ae8ff', cd: 6.2, aiCd: 7.0, staCost: 34, range: 290, minRange: 20, speed: 460, dur: 0.46, dmgMult: 1.5, stunDur: 0.8, knockback: 95, empBurst: true, pattern: 'physics_charge', status: 'shock' };
  }
  if (id === 'mecha_stego') {
    return { id: 'stego_missiles', name: 'Loạt Gai Tên Lửa', icon: '🚀', cls: 'ms-mecha', color: '#ffe14a', cd: 6.2, aiCd: 7.4, staCost: 36, range: 370, minRange: 0, speed: 560, dmgMult: 1.1, pattern: 'cone3', splashR: 72 };
  }
  if (id === 'mecha_spino' || id === 'mecha_megalodon' || id === 'aether_rex' || id === 'boss_chronos_prime') {
    const rLen = id === 'aether_rex' ? 390 : id === 'mecha_spino' ? 370 : id === 'boss_chronos_prime' ? 430 : 370;
    return { id: 'railgun', name: 'Pháo Railgun Hạt Nhân', icon: '⚡', cls: 'ms-mecha', color: '#00f7ff', cd: 8.0, aiCd: 8.2, staCost: 45, range: rLen, minRange: 0, chargeTime: 0.35, knockback: 65, dmgMult: 2.1, pattern: 'railgun', status: 'shock' };
  }
  // Elemental variants (fire / ice / lightning / poison)
  if (element === 'fire') {
    return { id: 'elem_fire', name: 'Cầu Lửa Nguyên Tố', icon: '🔥', cls: 'ms-fire', color: '#ff6a26', cd: 6.0, aiCd: 7.0, staCost: 32, range: 390, minRange: 0, speed: 440, peakZ: 64, dmgMult: 1.4, pattern: 'parabolic_lob', splashR: 84, status: 'burn' };
  }
  if (element === 'ice') {
    return { id: 'elem_ice', name: 'Lao Băng Tinh Thể', icon: '❄️', cls: 'ms-ice', color: '#4be0ff', cd: 6.0, aiCd: 7.0, staCost: 32, range: 380, minRange: 0, speed: 620, dmgMult: 1.4, pattern: 'single', status: 'frost' };
  }
  if (element === 'lightning') {
    return { id: 'elem_lightning', name: 'Tia Sét Hồ Quang', icon: '⚡', cls: 'ms-lightning', color: '#ffe545', cd: 6.0, aiCd: 7.0, staCost: 32, range: 380, minRange: 0, dmgMult: 1.45, pattern: 'lightning_arc', status: 'shock', chainCount: 2, chainRange: 175 };
  }
  if (element === 'poison') {
    return { id: 'elem_poison', name: 'Đạn Khí Độc', icon: '☣️', cls: 'ms-poison', color: '#7dff42', cd: 6.0, aiCd: 7.0, staCost: 32, range: 360, minRange: 0, speed: 430, peakZ: 58, dmgMult: 1.3, pattern: 'parabolic_lob', splashR: 80, status: 'poison', status2: 'acid' };
  }
  return window.KNG.getCreatureBioSkill(spec);
};

// Biological Signature Active Skills (physical, non-projectile) — CD 5.5-7s, reasonable Stamina
window.KNG.getCreatureBioSkill = function(spec) {
  if (!spec) return null;
  const id = spec.id || '';
  if (id === 'raptor' || id === 'deinonychus' || id === 'sabertooth') {
    return { id: 'predator_pounce', name: 'Cú Vồ Săn Mồi', icon: '🐾', cls: 'ms-roar', color: spec.accent || '#ffe18a', cd: 5.5, aiCd: 6.8, staCost: 24, range: 270, minRange: 0, speed: 620, dur: 0.42, dmgMult: 1.45, slowDur: 2.0, status: 'bleed', pattern: 'predator_pounce' };
  }
  if (id === 'pteranodon' || id === 'cyber_ptera') {
    return { id: 'barrel_roll', name: 'Xoáy Mũi Khoan', icon: '🌀', cls: 'ms-ice', color: '#d8f6ff', cd: 5.5, aiCd: 6.8, staCost: 28, range: 320, minRange: 0, speed: 660, dur: 0.48, dmgMult: 1.75, knockback: 55, pattern: 'barrel_roll' };
  }
  if (id === 'argentavis' || id === 'quetzal' || id === 'fire_drake' || id === 'ice_wyvern') {
    return { id: 'wing_gust', name: 'Cuồng Phong Đập Cánh', icon: '🌪️', cls: 'ms-ice', color: '#e8fbff', cd: 5.5, aiCd: 7.0, staCost: 26, range: 300, dmgMult: 1.1, knockback: 145, pattern: 'wing_gust' };
  }
  if (id === 'sarco' || id === 'megalodon') {
    return { id: 'death_roll', name: id === 'megalodon' ? 'Cuồng Xé Cá Mập' : 'Cú Xoay Xé Xác', icon: '🦈', cls: 'ms-fire', color: '#ff4a5e', cd: 6.0, aiCd: 7.0, staCost: 28, range: 220, dmgMult: 0.58, hits: 3, status: 'bleed', pattern: 'death_roll' };
  }
  if (id === 'ankylosaurus' || id === 'stego' || id === 'mammoth') {
    return { id: 'earthshaker', name: 'Chấn Động Đập Đất', icon: '💥', cls: 'ms-roar', color: '#e0b46a', cd: 6.5, aiCd: 7.5, staCost: 30, range: 250, dmgMult: 1.45, stunDur: 1.0, knockback: 85, pattern: 'earthshaker' };
  }
  if (id === 'triceratops' || id === 'woolly_rhino' || id === 'pachy' || id === 'carno' || id === 'elk') {
    return { id: 'phys_charge', name: 'Lao Ủi Bất Khả Cản', icon: '💨', cls: 'ms-fire', color: spec.accent || '#ffe08a', cd: 5.8, aiCd: 6.8, staCost: 30, range: 290, minRange: 0, speed: 460, dur: 0.46, dmgMult: 1.5, stunDur: id === 'pachy' ? 1.2 : 0.8, knockback: 90, pattern: 'physics_charge' };
  }
  if (id === 'trex' || id === 'spinosaurus' || id === 'allosaurus' || id === 'cave_bear') {
    return { id: 'apex_roar', name: 'Tiếng Gầm Bá Vương', icon: '🦁', cls: 'ms-roar', color: '#ffe169', cd: 7.0, aiCd: 8.0, staCost: 24, range: 260, minRange: 0, frenzyDur: 5.0, pattern: 'apex_roar' };
  }
  // 5 Newly Equipped Active Skills (v2.3.6)
  if (id === 'plesiosaur') {
    return { id: 'plesio_whirlpool_bite', name: 'Đớp Xoáy Nước Sâu', icon: '🌀', cls: 'ms-ice', color: '#28c6ff', cd: 6.5, aiCd: 7.5, staCost: 26, range: 175, minRange: 0, dmgMult: 1.55, slowSec: 2.2, pattern: 'aoe_pulse', desc: 'Tạo xoáy nước sâu kéo & đớp mạnh mục tiêu xung quanh' };
  }
  if (id === 'parasaur') {
    return { id: 'parasaur_alarm_roar', name: 'Tiếng Rống Báo Động', icon: '📣', cls: 'ms-roar', color: '#7dff9b', cd: 9.0, aiCd: 11.0, staCost: 20, range: 260, minRange: 0, dmgMult: 0.65, speedBoostSec: 5.5, speedBoostMult: 1.32, pattern: 'alarm_roar', desc: 'Rống báo động tăng tốc chạy và phát hiện kẻ địch ẩn quanh vùng' };
  }
  if (id === 'terror_bird') {
    return { id: 'terror_flash_peck', name: 'Lao Mổ Chớp Nhoáng', icon: '⚡', cls: 'ms-fire', color: '#ffb84d', cd: 5.8, aiCd: 7.0, staCost: 22, range: 220, minRange: 0, speed: 620, dur: 0.36, dmgMult: 1.55, status: 'bleed', bleedStack: 1, pattern: 'predator_pounce', desc: 'Lao chớp nhoáng mổ liên hoàn gây chảy máu' };
  }
  if (id === 'giant_frog') {
    return { id: 'frog_tranq_tongue', name: 'Cú Liếm Gây Mê', icon: '👅', cls: 'ms-poison', color: '#86efac', cd: 5.5, aiCd: 6.8, staCost: 18, range: 185, minRange: 0, dmgMult: 1.15, torporAdd: 42, slowSec: 2.8, pattern: 'tranq_tongue', desc: 'Phóng lưỡi quất gây mê nhẹ (Torpor) và làm chậm mục tiêu' };
  }
  if (id === 'giant_beaver') {
    return { id: 'beaver_tail_knock', name: 'Đập Đuôi Đẩy Lùi', icon: '🪵', cls: 'ms-roar', color: '#d99b52', cd: 6.0, aiCd: 7.2, staCost: 22, range: 145, minRange: 0, dmgMult: 1.45, knockDist: 145, stunSec: 1.2, pattern: 'tail_knockback', desc: 'Đập đuôi cực mạnh đẩy lùi và làm choáng ngắn kẻ địch trước mặt' };
  }
  return null;
};

// Primary Melee Combo (Step 1 -> Step 2 alternating) + Directional Rear Sweep for all 50 species
const DEG = Math.PI / 180;
const mkMove = (o) => Object.assign({ arc: 110 * DEG, dmgMult: 1.0, kbMult: 0.45, reachBonus: 0, bleedChance: 0, stunChance: 0, shake: 0, lungePx: 0 }, o, { arc: (o.arcDeg || 110) * DEG });
const COMBO_GROUPS = {
  apex: new Set(['trex', 'allosaurus', 'carno', 'aether_rex', 'boss_ignis_rex', 'boss_chronos_prime']),
  claw: new Set(['spinosaurus', 'cave_bear', 'sabertooth', 'deinonychus', 'raptor', 'chrono_raptor', 'mecha_spino', 'boss_wendigo']),
  armor: new Set(['stego', 'ankylosaurus', 'plesiosaur', 'electric_ray', 'tusoteuthis', 'mecha_stego', 'giant_turtle', 'giant_beaver', 'boss_leviathan']),
  horn: new Set(['triceratops', 'woolly_rhino', 'mammoth', 'pachy', 'elk', 'aether_trike']),
  flyer: new Set(['pteranodon', 'argentavis', 'quetzal', 'fire_drake', 'ice_wyvern', 'cyber_ptera', 'terror_bird'])
};
window.KNG.getMeleeComboMove = function(spec, stepIndex, isRear) {
  const id = (spec && spec.id) || '';
  const step = Math.abs(stepIndex || 0) % 2;
  const second = step === 1 || !!isRear;
  if (COMBO_GROUPS.apex.has(id)) {
    return second
      ? mkMove({ moveId: 'tail_stomp', name: 'Xoay Hông Quật Đuôi & Giậm Chân', style: 'tail_whip', fx: 'tail_stomp', arcDeg: 155, dmgMult: 1.06, kbMult: 0.95, shake: 0.14, rearSweep: true })
      : mkMove({ moveId: 'jaw_bite', name: 'Há Mồm Cạp Mạnh', style: 'bite_crunch', fx: 'bite', arcDeg: 115, bleedChance: id === 'allosaurus' ? 0.35 : 0.15 });
  }
  if (COMBO_GROUPS.claw.has(id)) {
    if (step === 0) return mkMove({ moveId: 'claw_swipe', name: 'Vung Vuốt Cào', style: 'claw_smash', fx: 'claw', arcDeg: 115, kbMult: 0.42, bleedChance: (id === 'deinonychus' || id === 'sabertooth' || id === 'raptor') ? 0.38 : 0.18 });
    if (id === 'spinosaurus' || id === 'mecha_spino' || id === 'cave_bear' || id === 'boss_wendigo') {
      return mkMove({ moveId: 'paw_slam', name: 'Vả Song Chưởng', style: 'claw_smash', fx: 'paw_slam', arcDeg: 135, dmgMult: 1.18, kbMult: 0.85, shake: 0.14 });
    }
    return mkMove({ moveId: 'snap_bite', name: 'Chồm Táp Cổ', style: 'bite_crunch', fx: 'bite', arcDeg: 100, dmgMult: 1.08, bleedChance: 0.25 });
  }
  if (COMBO_GROUPS.armor.has(id)) {
    return second
      ? mkMove({ moveId: 'tail_club', name: (id === 'tusoteuthis' || id === 'boss_leviathan') ? 'Quất Xúc Tu' : 'Quật Chùy Đuôi', style: 'tail_whip', fx: 'tail_club', arcDeg: 165, dmgMult: 1.16, kbMult: 0.95, shake: 0.15, stunChance: (id === 'ankylosaurus' || id === 'stego' || id === 'mecha_stego') ? 0.22 : 0, rearSweep: true })
      : mkMove({ moveId: 'head_snap', name: 'Húc Đầu / Táp Mỏ', style: 'bite_crunch', fx: 'bite', arcDeg: 100, dmgMult: 0.88 });
  }
  if (COMBO_GROUPS.horn.has(id)) {
    return step === 0
      ? mkMove({ moveId: 'horn_gore', name: id === 'mammoth' ? 'Quét Ngà' : 'Hất Ngược Sừng', style: 'horn_ram', fx: 'horn_v', arcDeg: 130, dmgMult: 1.05, kbMult: 0.95, lungePx: 34 })
      : mkMove({ moveId: 'hoof_smash', name: id === 'mammoth' ? 'Giậm Vòi Đập Đất' : 'Giậm Chân Đạp Đất', style: 'claw_smash', fx: 'ground_crack', arcDeg: 145, dmgMult: 1.12, kbMult: 0.82, shake: 0.15 });
  }
  if (id === 'emperor_scorp') {
    return step === 0
      ? mkMove({ moveId: 'pincer_snap', name: 'Kẹp Đôi Càng', style: 'claw_smash', fx: 'pincer', arcDeg: 105, dmgMult: 0.95 })
      : mkMove({ moveId: 'tail_sting', name: 'Vồng Đuôi Đâm Kim Độc', style: 'sting_peck', fx: 'sting_jab', venomArc: true, arcDeg: 95, dmgMult: 1.12, torpor: 26, status: 'poison' });
  }
  if (id === 'sarco') {
    return second
      ? mkMove({ moveId: 'water_tail', name: 'Quật Đuôi Nước', style: 'tail_whip', fx: 'tail_arc', arcDeg: 155, dmgMult: 1.02, kbMult: 0.85, rearSweep: true })
      : mkMove({ moveId: 'croc_snap', name: 'Táp Hàm Cá Sấu', style: 'bite_crunch', fx: 'bite', arcDeg: 110, dmgMult: 1.05, bleedChance: 0.22 });
  }
  if (id === 'giant_frog') {
    return mkMove({ moveId: 'tongue_whip', name: 'Phóng Lưỡi Quét Ngang', style: 'sting_peck', fx: 'tongue_whip', arcDeg: 115, reachBonus: 36, torpor: 18 });
  }
  if (COMBO_GROUPS.flyer.has(id)) {
    if (step === 1) return mkMove({ moveId: 'talon_rake', name: (id === 'fire_drake' || id === 'ice_wyvern' || id === 'quetzal') ? 'Vỗ Cánh Thổi Gió' : 'Cào Vuốt Chân', style: 'claw_smash', fx: 'wing_buffet', arcDeg: 150, dmgMult: 1.05, kbMult: 0.95 });
    const dragon = id === 'fire_drake' || id === 'ice_wyvern';
    return mkMove({ moveId: dragon ? 'dragon_bite' : 'beak_peck', name: dragon ? 'Cạp Hàm Rồng' : 'Mổ Mỏ', style: dragon ? 'bite_crunch' : 'sting_peck', fx: dragon ? 'bite' : 'sting_jab', arcDeg: 105 });
  }
  if (id === 'megalodon' || id === 'mecha_megalodon') {
    return second
      ? mkMove({ moveId: 'tail_thrash', name: 'Quẫy Đuôi', style: 'tail_whip', fx: 'tail_arc', arcDeg: 150, kbMult: 0.85, rearSweep: true })
      : mkMove({ moveId: 'shark_bite', name: 'Ngoạm Răng Cưa', style: id === 'mecha_megalodon' ? 'mecha_strike' : 'bite_crunch', fx: id === 'mecha_megalodon' ? 'mecha_spark' : 'bite', arcDeg: 110, bleedChance: 0.2 });
  }
  if (id === 'swamp_spider' || id === 'boss_arachne' || id === 'dilo') {
    return step === 0
      ? mkMove({ moveId: 'fang_bite', name: 'Cắn Nanh Độc', style: id === 'dilo' ? 'bite_crunch' : 'sting_peck', fx: id === 'dilo' ? 'bite' : 'sting_jab', venomArc: id !== 'dilo', arcDeg: 100, status: 'poison' })
      : mkMove({ moveId: 'leg_claw', name: id === 'dilo' ? 'Cào Vuốt Nhỏ' : 'Cào Chân Đốt', style: 'claw_smash', fx: 'claw', arcDeg: 120, dmgMult: 1.05 });
  }
  if (id === 'parasaur') {
    return second
      ? mkMove({ moveId: 'tail_kick', name: 'Quật Đuôi', style: 'tail_whip', fx: 'tail_arc', arcDeg: 150, kbMult: 0.8, rearSweep: true })
      : mkMove({ moveId: 'headbutt', name: 'Húc Đầu', style: 'horn_ram', fx: 'horn_v', arcDeg: 105, kbMult: 0.7 });
  }
  if (id === 'recon_drone') {
    return step === 0
      ? mkMove({ moveId: 'pulse_jab', name: 'Xung Năng Lượng', style: 'mecha_strike', fx: 'mecha_spark', arcDeg: 100 })
      : mkMove({ moveId: 'spark_sweep', name: 'Quét Tia Lửa Điện', style: 'mecha_strike', fx: 'mecha_spark', arcDeg: 140, dmgMult: 1.05 });
  }
  if (id === 'lava_beetle') {
    return step === 0
      ? mkMove({ moveId: 'mandible', name: 'Kẹp Hàm Bọ', style: 'claw_smash', fx: 'pincer', arcDeg: 100 })
      : mkMove({ moveId: 'shell_bash', name: 'Đập Mai Nóng', style: 'horn_ram', fx: 'horn_v', arcDeg: 120, kbMult: 0.8, status: 'burn' });
  }
  if (id === 'dodo' || id === 'compy' || id === 'coelacanth') {
    return step === 0
      ? mkMove({ moveId: 'peck', name: id === 'compy' ? 'Cắn Nhỏ' : 'Mổ Nhẹ', style: id === 'dodo' ? 'sting_peck' : 'bite_crunch', fx: id === 'dodo' ? 'sting_jab' : 'bite', arcDeg: 75 })
      : mkMove({ moveId: 'flap', name: 'Vỗ Quẫy', style: 'claw_smash', fx: 'claw', arcDeg: 90, kbMult: 0.3 });
  }
  const st = window.KNG.getAttackStyle(spec);
  return second
    ? mkMove({ moveId: 'generic_sweep', name: 'Quét Ngang', style: 'tail_whip', fx: 'tail_arc', arcDeg: 140, rearSweep: true })
    : mkMove({ moveId: 'generic_strike', name: 'Đòn Thường', style: st, fx: st === 'mecha_strike' ? 'mecha_spark' : st === 'claw_smash' ? 'claw' : st === 'sting_peck' ? 'sting_jab' : st === 'horn_ram' ? 'horn_v' : 'bite', arcDeg: 105 });
};

// Terrain Traversal Permissions: Climbers & Flyers
const CLIMBER_IDS = new Set([
  'deinonychus', 'sabertooth', 'cave_bear', 'emperor_scorp', 'lava_beetle',
  'swamp_spider', 'giant_frog', 'sarco', 'chrono_raptor', 'boss_arachne', 'boss_wendigo'
]);
const FLYER_IDS = new Set([
  'pteranodon', 'argentavis', 'quetzal', 'fire_drake', 'ice_wyvern', 'recon_drone', 'cyber_ptera'
]);
window.KNG.CREATURES.forEach(c => {
  if (CLIMBER_IDS.has(c.id)) c.canClimb = true;
  if (FLYER_IDS.has(c.id)) c.canFly = true;
});
Object.values(window.KNG.BOSSES || {}).forEach(b => {
  if (CLIMBER_IDS.has(b.id)) b.canClimb = true;
  if (FLYER_IDS.has(b.id)) b.canFly = true;
});
window.KNG.canSpeciesClimb = function(spec) { return !!(spec && (spec.canClimb || CLIMBER_IDS.has(spec.id))); };
window.KNG.canSpeciesFly = function(spec) { return !!(spec && (spec.canFly || FLYER_IDS.has(spec.id) || spec.habitat === 'air')); };

// Unrideable small species (+ all babies) — locked from saddle crafting/equip/mount
const UNRIDEABLE_IDS = new Set(['dodo', 'compy', 'coelacanth', 'giant_frog', 'swamp_spider', 'recon_drone', 'lava_beetle', 'dilo', 'electric_ray']);
window.KNG.CREATURES.forEach(c => { c.rideable = !UNRIDEABLE_IDS.has(c.id); });
window.KNG.canSpeciesRide = function(spec, ent) {
  return !!(spec && spec.rideable !== false && !UNRIDEABLE_IDS.has(spec.id) && !(ent && ent.isBaby));
};
window.KNG.isRideable = window.KNG.canSpeciesRide;

// Realistic visual height ratio relative to 48px hero across all 50 species
const SPECIES_HERO_RATIO = {
  // Tiny / Small (0.50x - 0.75x)
  compy: 0.54, dodo: 0.62, coelacanth: 0.56, dilo: 0.74, giant_frog: 0.70, swamp_spider: 0.72, recon_drone: 0.68, lava_beetle: 0.72,
  // Medium Mounts (1.00x - 1.25x)
  raptor: 1.08, deinonychus: 1.12, sabertooth: 1.16, pachy: 1.02, parasaur: 1.22, elk: 1.22, giant_beaver: 1.02,
  emperor_scorp: 1.14, terror_bird: 1.10, pteranodon: 1.18, argentavis: 1.25, chrono_raptor: 1.16, cyber_ptera: 1.22,
  // Heavy / Armored (1.35x - 1.55x)
  triceratops: 1.46, stego: 1.48, ankylosaurus: 1.38, woolly_rhino: 1.50, cave_bear: 1.42, sarco: 1.44,
  giant_turtle: 1.36, carno: 1.48, allosaurus: 1.55, aether_trike: 1.52, mecha_stego: 1.52,
  // Giant Apex (1.95x - 2.25x)
  trex: 2.08, spinosaurus: 2.12, mammoth: 2.02, quetzal: 2.10, fire_drake: 2.12, ice_wyvern: 2.12,
  megalodon: 2.05, plesiosaur: 2.00, tusoteuthis: 2.18, mecha_spino: 2.18, mecha_megalodon: 2.10, aether_rex: 2.22,
  // 5 Super Bosses (2.55x - 2.95x)
  boss_arachne: 2.55, boss_wendigo: 2.65, boss_ignis_rex: 2.75, boss_leviathan: 2.85, boss_chronos_prime: 2.95
};
window.KNG.SPECIES_HERO_RATIO = SPECIES_HERO_RATIO;
window.KNG.getSpeciesNormalizedScale = function(spec, modelDisplayH) {
  if (!spec) return 1;
  const ratio = SPECIES_HERO_RATIO[spec.id] || ((spec.sizeTier || 2) >= 3 ? 2.05 : (spec.sizeTier || 2) === 1 ? 0.72 : 1.25);
  return (48 * ratio) / Math.max(32, modelDisplayH || 56);
};

// Balanced Walk/Sprint/Water/Fly Speed Multipliers (relative to player walk = 1.0x)
const SPECIES_SPEEDS = {
  giant_turtle:    { walkMult: 0.68, sprintMult: 1.02, waterMult: 1.48 },
  ankylosaurus:    { walkMult: 0.76, sprintMult: 1.15 },
  stego:           { walkMult: 0.80, sprintMult: 1.22 },
  lava_beetle:     { walkMult: 0.82, sprintMult: 1.26 },
  dodo:            { walkMult: 0.75, sprintMult: 1.15 },
  parasaur:        { walkMult: 1.15, sprintMult: 1.62 },
  triceratops:     { walkMult: 0.98, sprintMult: 1.58 },
  woolly_rhino:    { walkMult: 1.02, sprintMult: 1.65 },
  mammoth:         { walkMult: 0.92, sprintMult: 1.45 },
  pachy:           { walkMult: 1.08, sprintMult: 1.60 },
  giant_beaver:    { walkMult: 0.96, sprintMult: 1.40, waterMult: 1.42 },
  raptor:          { walkMult: 1.42, sprintMult: 2.05 },
  deinonychus:     { walkMult: 1.38, sprintMult: 1.98 },
  sabertooth:      { walkMult: 1.40, sprintMult: 2.00 },
  elk:             { walkMult: 1.45, sprintMult: 2.10 },
  terror_bird:     { walkMult: 1.35, sprintMult: 1.92 },
  chrono_raptor:   { walkMult: 1.52, sprintMult: 2.15 },
  trex:            { walkMult: 1.06, sprintMult: 1.55 },
  spinosaurus:     { walkMult: 1.08, sprintMult: 1.56, waterMult: 1.35 },
  allosaurus:      { walkMult: 1.12, sprintMult: 1.60 },
  carno:           { walkMult: 1.22, sprintMult: 1.68 },
  cave_bear:       { walkMult: 1.04, sprintMult: 1.52 },
  aether_rex:      { walkMult: 1.10, sprintMult: 1.58 },
  mecha_spino:     { walkMult: 1.10, sprintMult: 1.58, waterMult: 1.38 },
  aether_trike:    { walkMult: 1.04, sprintMult: 1.64 },
  mecha_stego:     { walkMult: 0.88, sprintMult: 1.34 },
  pteranodon:      { walkMult: 1.02, sprintMult: 1.42, flyMult: 1.85 },
  argentavis:      { walkMult: 0.96, sprintMult: 1.36, flyMult: 1.60 },
  quetzal:         { walkMult: 0.88, sprintMult: 1.25, flyMult: 1.30 },
  fire_drake:      { walkMult: 1.04, sprintMult: 1.48, flyMult: 1.72 },
  ice_wyvern:      { walkMult: 1.04, sprintMult: 1.48, flyMult: 1.72 },
  recon_drone:     { walkMult: 1.20, sprintMult: 1.62, flyMult: 1.90 },
  cyber_ptera:     { walkMult: 1.15, sprintMult: 1.55, flyMult: 1.95 },
  megalodon:       { walkMult: 0.72, sprintMult: 1.00, waterMult: 1.72 },
  plesiosaur:      { walkMult: 0.78, sprintMult: 1.05, waterMult: 1.65 },
  tusoteuthis:     { walkMult: 0.70, sprintMult: 0.95, waterMult: 1.55 },
  electric_ray:    { walkMult: 0.76, sprintMult: 1.05, waterMult: 1.78 },
  sarco:           { walkMult: 0.88, sprintMult: 1.28, waterMult: 1.60 },
  coelacanth:      { walkMult: 0.70, sprintMult: 0.95, waterMult: 1.35 },
  mecha_megalodon: { walkMult: 0.78, sprintMult: 1.08, waterMult: 1.85 }
};
window.KNG.getSpeciesSpeeds = function(spec) {
  if (!spec) return { walkMult: 1.0, sprintMult: 1.45, waterMult: 1.0, flyMult: 1.45 };
  const s = SPECIES_SPEEDS[spec.id];
  if (s) return { walkMult: s.walkMult, sprintMult: s.sprintMult, waterMult: s.waterMult || (spec.habitat === 'water' ? 1.55 : 0.85), flyMult: s.flyMult || (spec.habitat === 'air' ? 1.62 : 1.0) };
  if (spec.habitat === 'air') return { walkMult: 1.0, sprintMult: 1.4, waterMult: 0.8, flyMult: 1.62 };
  if (spec.habitat === 'water') return { walkMult: 0.76, sprintMult: 1.05, waterMult: 1.55, flyMult: 1.0 };
  const tier = spec.sizeTier || 2;
  return tier === 1 ? { walkMult: 1.12, sprintMult: 1.58, waterMult: 0.85, flyMult: 1.0 }
    : tier >= 3 ? { walkMult: 1.04, sprintMult: 1.50, waterMult: 0.90, flyMult: 1.0 }
    : { walkMult: 1.08, sprintMult: 1.55, waterMult: 0.88, flyMult: 1.0 };
};

// ===== v1.6.6: Secondary Mount/AI Attack Profiles (Tail Swipe vs Ground Stomp) =====
const TAIL_SWIPE_IDS = new Set([
  'ankylosaurus', 'stego', 'mecha_stego', 'sarco', 'spinosaurus', 'mecha_spino',
  'fire_drake', 'ice_wyvern', 'aether_rex', 'allosaurus', 'carno',
  'raptor', 'deinonychus', 'chrono_raptor', 'megalodon', 'mecha_megalodon',
  'plesiosaur', 'tusoteuthis', 'electric_ray', 'parasaur', 'boss_ignis_rex',
  'boss_leviathan', 'boss_chronos_prime'
]);
const GROUND_STOMP_IDS = new Set([
  'trex', 'mammoth', 'woolly_rhino', 'triceratops', 'aether_trike', 'cave_bear',
  'giant_turtle', 'pachy', 'elk', 'lava_beetle', 'sabertooth', 'emperor_scorp',
  'swamp_spider', 'giant_beaver', 'giant_frog', 'boss_wendigo', 'boss_arachne'
]);
window.KNG.getCreatureSecondaryProfile = function(spec) {
  if (!spec) {
    return { type: 'ground_stomp', name: 'Dậm Chân', shortLabel: 'Dậm', icon: '💥', cd: 2.4, staCost: 14, dmgMult: 1.35, radius: 68, arc: Math.PI * 2, knockback: 42, slowDur: 2.2, stunDur: 0.55, shake: 0.14, vfxId: 'ground-slam', palette: 'earth' };
  }
  const id = spec.id || '';
  const isBoss = id.startsWith('boss_');
  const isMecha = !!spec.mecha;
  const prof = window.KNG.getAttackProfile ? window.KNG.getAttackProfile(spec) : { bodyRadius: 24, meleeReach: 52 };
  const isTail = TAIL_SWIPE_IDS.has(id) || (!GROUND_STOMP_IDS.has(id) && (spec.shape === 'rex' || spec.shape === 'stego' || spec.shape === 'aqua' || id.includes('wyvern') || id.includes('drake')));
  if (isTail) {
    const isClub = id === 'ankylosaurus' || id === 'mecha_stego' || id === 'stego';
    return {
      type: 'tail_swipe',
      name: isClub ? 'Quật Chùy Đuôi' : 'Quay Đuôi',
      shortLabel: 'Đuôi',
      icon: '🌀',
      cd: isBoss ? 2.6 : 2.1,
      staCost: Math.max(10, isBoss ? 24 : 14),
      dmgMult: isClub ? 1.55 : 1.4,
      reach: (prof.meleeReach || 54) + 22,
      halfArc: 1.92, // ~220° rear/side sweep
      knockback: isClub ? 68 : 52,
      stunDur: isClub ? 0.65 : 0,
      slowDur: 0,
      shake: isClub ? 0.14 : 0.08,
      vfxId: isClub ? 'heavy-cleave' : 'claw-swipe',
      palette: isMecha ? 'cyber' : (spec.elem || 'gold')
    };
  }
  const isHorn = id === 'triceratops' || id === 'aether_trike' || id === 'woolly_rhino' || id === 'pachy' || id === 'elk';
  return {
    type: 'ground_stomp',
    name: isHorn ? 'Húc Sừng Chấn Động' : 'Dậm Chân Chấn Động',
    shortLabel: isHorn ? 'Húc' : 'Dậm',
    icon: isHorn ? '🦏' : '💥',
    cd: isBoss ? 3.0 : 2.5,
    staCost: Math.max(12, isBoss ? 28 : 16),
    dmgMult: isBoss ? 1.6 : 1.45,
    radius: (prof.bodyRadius || 24) + (isBoss ? 92 : 68),
    halfArc: Math.PI, // 360° AoE
    knockback: isBoss ? 66 : 44,
    slowDur: 2.4,
    stunDur: isBoss ? 0.9 : 0.65,
    shake: isBoss ? 0.20 : 0.16,
    vfxId: 'ground-slam',
    palette: isMecha ? 'electric' : 'earth'
  };
};

// ===== v1.6.6: ARK Harvest Locking Profiles (All 50 Species + Weight Reduction) =====
const HARVEST_ORE_SPECIALISTS = new Set(['ankylosaurus', 'mecha_stego']);
const HARVEST_STONE_SPECIALISTS = new Set(['giant_turtle', 'lava_beetle']);
const HARVEST_WOOD_SPECIALISTS = new Set(['giant_beaver', 'mammoth', 'woolly_rhino', 'elk']);
const HARVEST_FIBER_BERRY_SPECIALISTS = new Set(['cave_bear', 'stego', 'triceratops', 'parasaur', 'aether_trike']);
window.KNG.getCreatureHarvestProfile = function(spec) {
  const empty = { role: 'combat', canHarvest: { wood: false, stone: false, ore: false, crystal: false, bush: false, corpse: false }, weightReduction: {} };
  if (!spec) return empty;
  const id = spec.id || '';
  const diet = spec.diet || 'carn';
  const isCarnOrOmni = diet === 'carn' || diet === 'omnivore' || diet === 'mecha' || id === 'cave_bear';
  const isHerbOrOmni = diet === 'herb' || diet === 'passive' || diet === 'omnivore';
  if (HARVEST_ORE_SPECIALISTS.has(id)) {
    return {
      role: 'ore_specialist',
      canHarvest: { wood: false, stone: true, ore: true, crystal: true, bush: false, corpse: false },
      weightReduction: { iron_ore: 0.25, metal: 0.25, crystal: 0.25, blue_crystal: 0.25, red_crystal: 0.25, obsidian: 0.25, sulfur: 0.25, gold_ore: 0.25, flint: 0.5, tech_scrap: 0.5, alloy: 0.5 }
    };
  }
  if (HARVEST_STONE_SPECIALISTS.has(id)) {
    return {
      role: 'stone_specialist',
      canHarvest: { wood: false, stone: true, ore: false, crystal: false, bush: false, corpse: false },
      weightReduction: { stone: 0.25, flint: 0.5, limestone: 0.25, lava_stone: 0.25, sulfur: 0.5 }
    };
  }
  if (HARVEST_WOOD_SPECIALISTS.has(id)) {
    return {
      role: 'wood_specialist',
      canHarvest: { wood: true, stone: false, ore: false, crystal: false, bush: true, corpse: false },
      weightReduction: { wood: 0.25, thatch: 0.5, bamboo: 0.25, resin: 0.5 }
    };
  }
  if (HARVEST_FIBER_BERRY_SPECIALISTS.has(id)) {
    return {
      role: 'plant_specialist',
      canHarvest: { wood: id === 'cave_bear', stone: false, ore: false, crystal: false, bush: true, corpse: id === 'cave_bear' },
      weightReduction: { fiber: 0.5, berry: 0.5, seed: 0.5, thatch: 0.5 }
    };
  }
  // Non-specialist combat / travel mounts: 0% wood/stone/ore/crystal!
  return {
    role: 'combat',
    canHarvest: { wood: false, stone: false, ore: false, crystal: false, bush: isHerbOrOmni, corpse: isCarnOrOmni },
    weightReduction: {}
  };
};

// ===== v1.6.8: Explicit 50-Species Diet Group & Semi-Aquatic Oxygen Registry =====
const OMNIVORE_IDS = new Set(['cave_bear', 'dodo', 'giant_frog']);
const SEMI_AQUATIC_IDS = new Set(['spinosaurus', 'mecha_spino', 'sarco', 'giant_beaver', 'giant_turtle', 'giant_frog']);
window.KNG.getSpeciesDietGroup = function(spec) {
  if (!spec) return 'carnivore';
  const id = spec.id || '';
  if (spec.mecha || spec.diet === 'mecha') return 'mecha';
  if (OMNIVORE_IDS.has(id) || spec.diet === 'omnivore') return 'omnivore';
  if (spec.diet === 'herb' || spec.diet === 'passive' || spec.diet === 'herbivore') return 'herbivore';
  return 'carnivore';
};
window.KNG.isSpeciesAquaticOrSemi = function(spec) {
  if (!spec) return false;
  return spec.habitat === 'water' || SEMI_AQUATIC_IDS.has(spec.id || '');
};

// ===== v2.3.7: Corpse-Eating Diet Check & Melee Cleave Profile =====
window.KNG.canSpeciesEatCorpse = function(spec) {
  if (!spec) return false;
  const dg = window.KNG.getSpeciesDietGroup ? window.KNG.getSpeciesDietGroup(spec) : 'carnivore';
  return dg === 'carnivore' || dg === 'omnivore';
};

window.KNG.getMeleeCleaveProfile = function(spec) {
  if (!spec) return { maxExtra: 1, dmgRatio: 0.45, arcMult: 0.68 };
  const prof = window.KNG.getAttackProfile ? window.KNG.getAttackProfile(spec) : { style: 'bite' };
  const st = Number(spec.sizeTier) || 2;
  if (st >= 3 || prof.style === 'aoe' || prof.style === 'cleave') {
    return {
      maxExtra: st >= 3 ? 5 : 3,
      dmgRatio: prof.style === 'aoe' ? 0.88 : 0.78,
      arcMult: 1.05
    };
  }
  if (st === 2) {
    return { maxExtra: 2, dmgRatio: 0.60, arcMult: 0.85 };
  }
  return { maxExtra: 1, dmgRatio: 0.45, arcMult: 0.68 };
};
