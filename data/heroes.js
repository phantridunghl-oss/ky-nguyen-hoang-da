window.KNG = window.KNG || {};

// 4 Exact Heroes with unique Q skills
window.KNG.HEROES = [
  {
    id: 'hunter',
    name: 'Thợ Săn Rừng Sâu',
    title: 'Xạ Thủ Nguyên Thủy',
    icon: '🏹',
    spriteKey: 'samurai_green',
    color: '#42c96b',
    accent: '#e0ff82',
    capeColor: '#1e6e3a',
    skillName: 'Mưa Tên Xuyên Phá',
    skillDesc: 'Bắn 7 mũi tên hình quạt xuyên mục tiêu kèm tăng 40% tốc chạy 3.5s.',
    skillCd: 5,
    skillType: 'arrow_fan',
    baseBonus: { hp: 15, sta: 25, atk: 6, tame: 5, spd: 4 },
    starterWeapon: 'bow'
  },
  {
    id: 'beastmaster',
    name: 'Bậc Thầy Thuần Thú',
    title: 'Linh Hồn Hoang Dã',
    icon: '🐾',
    spriteKey: 'samurai_blue',
    color: '#f5a623',
    accent: '#fff0a6',
    capeColor: '#8c5311',
    skillName: 'Hào Quang Thuần Hóa',
    skillDesc: 'Tăng gấp đôi sát thương thú nuôi + hồi máu thú + +25% hiệu quả thuần hóa trong 8s.',
    skillCd: 8,
    skillType: 'beast_aura',
    baseBonus: { hp: 20, sta: 20, atk: 4, tame: 15, spd: 2 },
    starterWeapon: 'bone_spear'
  },
  {
    id: 'engineer',
    name: 'Kỹ Sư Cơ Khí',
    title: 'Kiến Tạo Kỷ Nguyên Thép',
    icon: '⚙️',
    spriteKey: 'ninja_blue',
    color: '#2ad4ff',
    accent: '#ffad42',
    capeColor: '#184d6b',
    skillName: 'Đặt Tháp Pháo Tự Động',
    skillDesc: 'Triển khai 1 Tháp Pháo Laser tự động bắn kẻ địch gần trong 18 giây.',
    skillCd: 9,
    skillType: 'deploy_turret',
    baseBonus: { hp: 20, sta: 20, atk: 5, tame: 8, spd: 2 },
    starterWeapon: 'emp_gun'
  },
  {
    id: 'vanguard',
    name: 'Chiến Binh Thiết Giáp',
    title: 'Pháo Đài Sống',
    icon: '🛡️',
    spriteKey: null,
    color: '#7a8eff',
    accent: '#ffe28a',
    capeColor: '#2c3d7a',
    skillName: 'Khiên Phản Lực',
    skillDesc: 'Kích hoạt khiên phản lực hấp thụ 45% HP tối đa + sóng xung kích đẩy lùi quanh mình.',
    skillCd: 7,
    skillType: 'jet_shield',
    baseBonus: { hp: 45, sta: 15, atk: 6, tame: 2, spd: 1 },
    starterWeapon: 'bone_spear'
  }
];

window.KNG.getRealmName = function(lv) {
  if (lv >= 100) return 'Thần Lõi Thép';
  if (lv >= 80) return 'Chí Tôn';
  if (lv >= 60) return 'Huyền Thoại';
  if (lv >= 45) return 'Đại Tông Sư';
  if (lv >= 30) return 'Tinh Anh';
  if (lv >= 18) return 'Chiến Binh';
  if (lv >= 8) return 'Thợ Săn';
  return 'Tân Binh';
};
