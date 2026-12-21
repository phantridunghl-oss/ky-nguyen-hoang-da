window.KNG = window.KNG || {};

window.KNG.HEROES = [
  {
    id: 'kael',
    name: 'Kael',
    title: 'Kiếm Sĩ Cổ Đại',
    icon: '⚔️',
    spriteKey: 'samurai_blue',
    color: '#3e8ef7',
    accent: '#ffd866',
    capeColor: '#1f4e8f',
    skillName: 'Xoáy Kiếm Cuồng Phong',
    skillDesc: 'Quét lốc kiếm 360° gây sát thương cực lớn & đẩy lùi quanh bản thân.',
    skillCd: 6,
    skillType: 'whirlwind',
    baseBonus: { hp: 30, atk: 6, def: 4, spd: 1, sta: 15 },
    starterWeapon: 'bone_spear'
  },
  {
    id: 'lyra',
    name: 'Lyra',
    title: 'Xạ Thủ Rừng Thẳm',
    icon: '🏹',
    spriteKey: 'samurai_green',
    color: '#42c96b',
    accent: '#e0ff82',
    capeColor: '#1e6e3a',
    skillName: 'Mưa Tên Xuyên Phá',
    skillDesc: 'Bắn 7 mũi tên hình quạt xuyên mục tiêu kèm tốc chạy tăng 3s.',
    skillCd: 5,
    skillType: 'arrow_fan',
    baseBonus: { hp: 10, atk: 5, def: 1, spd: 4, sta: 25 },
    starterWeapon: 'bow'
  },
  {
    id: 'torin',
    name: 'Torin',
    title: 'Kỹ Sư Cơ Giới',
    icon: '⚙️',
    spriteKey: 'ninja_blue',
    color: '#2ad4ff',
    accent: '#ffad42',
    capeColor: '#184d6b',
    skillName: 'Xung Điện Từ Trường',
    skillDesc: 'Phóng sóng EMP làm choáng/hack Thú Cơ Khí + tạo khiên năng lượng.',
    skillCd: 8,
    skillType: 'emp_nova',
    baseBonus: { hp: 20, atk: 4, def: 5, spd: 2, sta: 20 },
    starterWeapon: 'emp_gun'
  },
  {
    id: 'sera',
    name: 'Sera',
    title: 'Pháp Sư Nguyên Tố',
    icon: '🔮',
    spriteKey: null,
    color: '#c46bff',
    accent: '#ff7ed4',
    capeColor: '#5d268c',
    skillName: 'Bão Nguyên Tố',
    skillDesc: 'Triệu hồi vụ nổ Hỏa-Băng-Lôi-Độc diện rộng gây thiêu đốt & làm chậm.',
    skillCd: 7,
    skillType: 'element_storm',
    baseBonus: { hp: 15, atk: 7, def: 2, spd: 2, sta: 30 },
    starterWeapon: 'fire_xbow'
  }
];

window.KNG.getRealmName = function(lv) {
  if (lv >= 100) return 'Chí Tôn Thép';
  if (lv >= 80) return 'Thánh Hoàng';
  if (lv >= 60) return 'Huyền Thoại';
  if (lv >= 45) return 'Đại Tông Sư';
  if (lv >= 30) return 'Tinh Anh';
  if (lv >= 18) return 'Chiến Binh';
  if (lv >= 8) return 'Thợ Săn';
  return 'Tân Binh';
};
