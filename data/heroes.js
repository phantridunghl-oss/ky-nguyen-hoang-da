window.KNG = window.KNG || {};

window.KNG.ARK_HERO_BALANCE_VERSION = '1.8.5';

// 4 Heroes — player chooses 1 FREE at start; the other 3 must be unlocked with rare resources at Đài Chuyển Chức!
// Balanced to ARK v1.8.5 starting stats, per-point level-up growth & role identity
window.KNG.HEROES = [
  {
    id: 'hunter', name: 'Thợ Săn Rừng Sâu', title: 'Xạ Thủ Nguyên Thủy', icon: '🏹',
    spriteKey: 'samurai_green', color: '#42c96b', accent: '#e0ff82', capeColor: '#1e6e3a',
    skillName: 'Mưa Tên Xuyên Phá', skillDesc: 'Bắn 7 mũi tên hình quạt xuyên mục tiêu kèm +40% tốc chạy 3.5s.',
    skillCd: 5, skillType: 'arrow_fan',
    baseBonus: { hp: 30, sta: 30, atk: 7, tame: 6, spd: 5, weight: 10 },
    baseStats: { hp: 140, sta: 130, oxy: 100, food: 100, weight: 110, atk: 12, spd: 215, fort: 4 },
    perPointGrowth: { hp: 12, sta: 12, oxy: 20, food: 10, weight: 10, atk: 5, tame: 4, spd: 2.0, fort: 2 },
    unlockCost: { gold_ore: 8, crystal: 6, ancient_wood: 10 }
  },
  {
    id: 'beastmaster', name: 'Bậc Thầy Thuần Thú', title: 'Linh Hồn Hoang Dã', icon: '🐾',
    spriteKey: 'samurai_blue', color: '#f5a623', accent: '#fff0a6', capeColor: '#8c5311',
    skillName: 'Hào Quang Thuần Hóa', skillDesc: 'x2 sát thương thú nuôi + hồi HP thú + +25% hiệu quả thuần hóa 8s.',
    skillCd: 8, skillType: 'beast_aura',
    baseBonus: { hp: 40, sta: 20, atk: 4, tame: 16, spd: 3, weight: 15 },
    baseStats: { hp: 150, sta: 120, oxy: 110, food: 100, weight: 115, atk: 10, spd: 210, fort: 6 },
    perPointGrowth: { hp: 13, sta: 10, oxy: 20, food: 10, weight: 11, atk: 4, tame: 6, spd: 1.6, fort: 3 },
    unlockCost: { pearl: 6, chitin: 12, element_crystal: 6 }
  },
  {
    id: 'engineer', name: 'Kỹ Sư Cơ Khí', title: 'Kiến Tạo Kỷ Nguyên Thép', icon: '⚙️',
    spriteKey: 'ninja_blue', color: '#2ad4ff', accent: '#ffad42', capeColor: '#184d6b',
    skillName: 'Đặt Tháp Pháo Tự Động', skillDesc: 'Triển khai 1 Tháp Pháo Laser tự động bắn kẻ địch gần trong 18s.',
    skillCd: 9, skillType: 'deploy_turret',
    baseBonus: { hp: 38, sta: 20, atk: 5, tame: 8, spd: 2, weight: 30 },
    baseStats: { hp: 148, sta: 120, oxy: 115, food: 100, weight: 130, atk: 11, spd: 208, fort: 8 },
    perPointGrowth: { hp: 12, sta: 10, oxy: 22, food: 10, weight: 14, atk: 5, tame: 4, spd: 1.5, fort: 4 },
    unlockCost: { alloy: 10, chip: 6, energy_core: 2 }
  },
  {
    id: 'vanguard', name: 'Chiến Binh Thiết Giáp', title: 'Pháo Đài Sống', icon: '🛡️',
    spriteKey: null, color: '#7a8eff', accent: '#ffe28a', capeColor: '#2c3d7a',
    skillName: 'Khiên Phản Lực', skillDesc: 'Kích hoạt khiên hấp thụ 45% HP tối đa + sóng xung kích đẩy lùi.',
    skillCd: 7, skillType: 'jet_shield',
    baseBonus: { hp: 75, sta: 15, atk: 6, tame: 2, spd: 1, weight: 25 },
    baseStats: { hp: 185, sta: 115, oxy: 105, food: 100, weight: 125, atk: 12, spd: 205, fort: 10 },
    perPointGrowth: { hp: 16, sta: 10, oxy: 20, food: 10, weight: 12, atk: 5, tame: 3, spd: 1.4, fort: 4 },
    unlockCost: { iron_ingot: 12, lava_stone: 8, energy_core: 2 }
  }
];

window.KNG.HERO_MAP = {};
window.KNG.HEROES.forEach(h => { window.KNG.HERO_MAP[h.id] = h; });

window.KNG.getHeroStatGrowth = function(heroId) {
  const h = window.KNG.HERO_MAP[heroId] || window.KNG.HEROES[0];
  return Object.assign({}, h.perPointGrowth);
};

window.KNG.getRealmName = function(lv) {
  if (lv >= 200) return 'Chúa Tể Ký Ức Thép';
  if (lv >= 160) return 'Bất Diệt';
  if (lv >= 120) return 'Thần Lõi Thép';
  if (lv >= 85) return 'Chí Tôn';
  if (lv >= 60) return 'Huyền Thoại';
  if (lv >= 40) return 'Đại Tông Sư';
  if (lv >= 25) return 'Tinh Anh';
  if (lv >= 12) return 'Chiến Binh';
  if (lv >= 5) return 'Thợ Săn';
  return 'Tân Binh';
};
