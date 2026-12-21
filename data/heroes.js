window.KNG = window.KNG || {};

// 4 Heroes — player chooses 1 FREE at start; the other 3 must be unlocked with rare resources at Đài Chuyển Chức!
window.KNG.HEROES = [
  {
    id: 'hunter', name: 'Thợ Săn Rừng Sâu', title: 'Xạ Thủ Nguyên Thủy', icon: '🏹',
    spriteKey: 'samurai_green', color: '#42c96b', accent: '#e0ff82', capeColor: '#1e6e3a',
    skillName: 'Mưa Tên Xuyên Phá', skillDesc: 'Bắn 7 mũi tên hình quạt xuyên mục tiêu kèm +40% tốc chạy 3.5s.',
    skillCd: 5, skillType: 'arrow_fan',
    baseBonus: { hp: 15, sta: 25, atk: 6, tame: 5, spd: 4 },
    unlockCost: { gold_ore: 8, crystal: 6, ancient_wood: 10 }
  },
  {
    id: 'beastmaster', name: 'Bậc Thầy Thuần Thú', title: 'Linh Hồn Hoang Dã', icon: '🐾',
    spriteKey: 'samurai_blue', color: '#f5a623', accent: '#fff0a6', capeColor: '#8c5311',
    skillName: 'Hào Quang Thuần Hóa', skillDesc: 'x2 sát thương thú nuôi + hồi HP thú + +25% hiệu quả thuần hóa 8s.',
    skillCd: 8, skillType: 'beast_aura',
    baseBonus: { hp: 20, sta: 20, atk: 4, tame: 15, spd: 2 },
    unlockCost: { pearl: 6, chitin: 12, element_crystal: 6 }
  },
  {
    id: 'engineer', name: 'Kỹ Sư Cơ Khí', title: 'Kiến Tạo Kỷ Nguyên Thép', icon: '⚙️',
    spriteKey: 'ninja_blue', color: '#2ad4ff', accent: '#ffad42', capeColor: '#184d6b',
    skillName: 'Đặt Tháp Pháo Tự Động', skillDesc: 'Triển khai 1 Tháp Pháo Laser tự động bắn kẻ địch gần trong 18s.',
    skillCd: 9, skillType: 'deploy_turret',
    baseBonus: { hp: 20, sta: 20, atk: 5, tame: 8, spd: 2 },
    unlockCost: { alloy: 10, chip: 6, energy_core: 2 }
  },
  {
    id: 'vanguard', name: 'Chiến Binh Thiết Giáp', title: 'Pháo Đài Sống', icon: '🛡️',
    spriteKey: null, color: '#7a8eff', accent: '#ffe28a', capeColor: '#2c3d7a',
    skillName: 'Khiên Phản Lực', skillDesc: 'Kích hoạt khiên hấp thụ 45% HP tối đa + sóng xung kích đẩy lùi.',
    skillCd: 7, skillType: 'jet_shield',
    baseBonus: { hp: 45, sta: 15, atk: 6, tame: 2, spd: 1 },
    unlockCost: { iron_ingot: 12, lava_stone: 8, energy_core: 2 }
  }
];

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
