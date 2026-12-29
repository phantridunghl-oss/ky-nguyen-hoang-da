/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — GLOBAL ITEM TOOLTIP / POPOVER v2.5.0
 * File: data/models/ark_item_popover_v250.js
 * ==========================================================================
 * Chạm/bấm vào BẤT KỲ chip/icon có thuộc tính data-item-tip="<itemId>" đều
 * bật ngay thẻ nổi hiển thị: Icon HD + Tên tiếng Việt + Phân loại +
 * Số lượng đang có (Túi & Rương Tổng) + Mô tả ngắn & Nơi kiếm / Cách nung chế.
 * ========================================================================== */
(function (root) {
  'use strict';

  const KNG = (root.KNG = root.KNG || {});
  const POP_ID = 'kng-item-popover';
  let _popoverEl = null;
  let _activeAnchor = null;
  let _stylesInjected = false;
  let _observer = null;

  const CAT_LABELS = {
    mat: 'Nguyên Liệu',
    food: 'Thức Ăn',
    tame: 'Thuần Hóa',
    util: 'Vật Phẩm Hỗ Trợ',
    utility: 'Tiện Ích',
    snare: 'Bẫy & Trói',
    tool: 'Dụng Cụ',
    gear: 'Trang Bị Phụ',
    ammo: 'Đạn Dược',
    saddle: 'Yên Cưỡi',
    seal: 'Ấn Ký & Cổ Vật',
    weapon: 'Vũ Khí',
    armor: 'Giáp Bảo Vệ'
  };

  // Từ điển tiếng Việt đầy đủ: mô tả ngắn & nơi kiếm / cách nung chế
  const ITEM_SOURCE_GUIDE = {
    // --- NGUYÊN LIỆU CƠ BẢN ---
    wood: { desc: 'Gỗ xây dựng và chế tạo cơ bản, dùng làm nhiên liệu đốt Lò Nung.', src: 'Chặt cây bằng Rìu (tốt nhất: Voi Ma Mút / Hải Ly / Therizino) hoặc mua tại Cửa Hàng Vàng.' },
    ancient_wood: { desc: 'Gỗ cổ thụ bền chắc — dùng đốt Lò Nung (18s) hoặc cùng Sừng Cổ Đại chế Yên Bay Hạng Nặng, Thuốc EXP Thú & Thuốc Thức Tỉnh Nguyên Tố.', src: 'Chặt cây cổ thụ bằng Rìu Sắt trở lên hoặc cưỡi Mammoth / Brachiosaurus.' },
    bamboo: { desc: 'Thân tre nhẹ, bền — thay gỗ tiết kiệm để chế Đạn Gây Mê, Bola Trói Chân & Lưới Bắt Cỡ Vừa tại Bàn Chế Tạo.', src: 'Chặt khóm tre tại Thung Lũng Hồ, Đầm Lầy, Bìa Rừng.' },
    fiber: { desc: 'Sợi thực vật dẻo dai dùng may giáp, làm dây cung & lưới.', src: 'Hái bụi cây/cỏ cao (tay không hoặc thú ăn cỏ như Stego, Bronto, Therizino).' },
    thatch: { desc: 'Cành khô, rơm lót mái & làm công cụ đá cơ bản.', src: 'Dùng Cuốc Đá đánh vào thân cây hoặc hái bụi rậm.' },
    seed: { desc: 'Hạt giống thảo mộc — dùng pha Kibble Cơ Bản & Thuốc Hồi Máu tại Bàn Giả Kim.', src: 'Rơi khi hái bụi quả dại khắp các vùng đồng cỏ & rừng.' },
    resin: { desc: 'Nhựa cây kết dính, nguyên liệu pha Thuốc Mê & Thuốc Hồi Máu.', src: 'Chặt cây bằng Rìu hoặc dùng Hải Ly / Therizino.' },
    stone: { desc: 'Đá cuội nền tảng xây Doanh Trại & rèn công cụ đá.', src: 'Nhặt đá rời trên đất hoặc đập tảng đá (tốt nhất: Doedicurus).' },
    flint: { desc: 'Đá lửa sắc, dùng làm đạn, nung thủy tinh & bật lửa.', src: 'Dùng Cuốc đánh vào tảng đá lớn.' },
    limestone: { desc: 'Đá vôi trắng — chế Xi Măng Gia Cường, nung Hắc Diện Thạch tổng hợp (cùng Đá Hoa Cương) & nâng cấp Rương Tổng Lv.4–6.', src: 'Đập đá bằng công cụ bậc Sắt trở lên.' },
    granite: { desc: 'Đá hoa cương cứng — chế Xi Măng Gia Cường, nung Hắc Diện Thạch tổng hợp, tẩy luyện dòng phụ & nâng cấp Tháp Hải Đăng Lv.4–6.', src: 'Khai thác ở Dãy Núi Đá, Hẻm Núi Đỏ & hang núi.' },
    obsidian: { desc: 'Đá núi lửa đen siêu cứng dùng luyện Hợp Kim & đồ Công Nghệ.', src: 'Mỏ Hắc Diện Thạch ở Núi Lửa Tro / Hẻm Tro Cháy (cần Cuốc Sắt+ hoặc Anky/Doed).' },
    iron_ore: { desc: 'Quặng sắt thô — nung tại Lò Nung thành Thỏi Sắt.', src: 'Đập mỏ Sắt ở Sườn Núi, Núi Đá, Hang Rêu/Núi (tốt nhất: Ankylosaurus).' },
    iron_ingot: { desc: 'Thỏi sắt tinh luyện cho công cụ, giáp, súng & nâng cấp Lv.3–6.', src: 'Nung 2 Quặng Sắt tại Lò Nung Nguyên Liệu hoặc mua ở Cửa Hàng Vàng.' },
    gold_ore: { desc: 'Quặng vàng quý hiếm chế Chip Mạch & Hợp Kim Tinh Thể.', src: 'Rơi kèm từ mỏ Sắt khi dùng Cuốc Thép/Aether hoặc Ankylosaurus.' },
    crystal: { desc: 'Pha lê trong suốt chế Kính Nhòm, Pin, Chip & nâng cấp Lv.4–6.', src: 'Mỏ Pha Lê ở Hang Pha Lê, Đỉnh Tuyết, Sườn Núi Sương Giá (cần Cuốc Sắt+).' },
    red_crystal: { desc: 'Pha lê hỏa hệ quý dùng chế Nỏ Lửa & vũ khí nguyên tố.', src: 'Khai thác mỏ Pha Lê bằng công cụ bậc 3+ hoặc hạ Phoenix/Magma Wyvern.' },
    blue_crystal: { desc: 'Pha lê băng/lôi dùng chế Nỏ Băng & Lõi Quang Tử.', src: 'Khai thác mỏ Pha Lê/Băng bậc 3+ hoặc hạ Kirin/Glacier Wyvern/Crystal Drake.' },
    amber: { desc: 'Hổ phách cổ đại dùng pha Thuốc Tăng Tốc Thuần & Tẩy Điểm.', src: 'Rơi từ mỏ Pha Lê bậc Sắt+ hoặc săn Tinh Anh (Lv.15+).' },
    hide: { desc: 'Da thú làm giáp, yên cưỡi & chưng cất Xăng.', src: 'Thu hoạch xác sinh vật bằng Rìu (ưu tiên thú vừa/lớn).' },
    fur: { desc: 'Lông dày giữ ấm, làm Giáp Lông Thú & Giáp Wendigo.', src: 'Thu hoạch xác Sói/Hổ Răng Kiếm, Hươu, Gấu Hang, Tê Giác, Voi Ma Mút.' },
    feather: { desc: 'Lông vũ nhẹ làm Yên Bay & trang bị thần thú.', src: 'Hạ chim/dực long: Dodo, Deinonychus, Pteranodon, Argentavis, Quetzal, Griffin.' },
    bone: { desc: 'Xương cứng chế Giáo Xương & vũ khí cổ đại.', src: 'Thu hoạch xác khủng long vừa & lớn bằng Cuốc.' },
    ancient_horn: { desc: 'Sừng cổ đại — kết hợp Gỗ Cổ Thụ chế Yên Bay Hạng Nặng, Thuốc EXP Thú & Thuốc Thức Tỉnh Nguyên Tố.', src: 'Hạ Triceratops, Stego, Tê Giác, Ankylosaurus, Kỳ Lân, Giganotosaurus.' },
    chitin: { desc: 'Vỏ giáp côn trùng cứng làm Giáp Vỏ Cứng & Giáp Arachne.', src: 'Hạ Bọ Dung Nham, Nhện Đầm Lầy, Bọ Cạp Chúa, Ankylosaurus, Doedicurus.' },
    pearl: { desc: 'Ngọc trai sáng chế Đồ Lặn & Yên Thú Nước.', src: 'Khai thác cụm San Hô / Sò ven biển hoặc hạ Cá Đuối Điện, Megalodon, Plesiosaur.' },
    black_pearl: { desc: 'Ngọc trai đen siêu hiếm cho Giáp Quang Tử, Leviathan & Lv.10.', src: 'San hô biển sâu (công cụ bậc 3+), Tusoteuthis, Mosasaurus hoặc Boss Leviathan.' },
    shell: { desc: 'Vỏ sò biển dùng chế Chân Vịt & Giáp Thâm Hải.', src: 'Khai thác cụm San Hô bờ biển hoặc hạ Rùa Khổng Lồ.' },
    ice_crystal: { desc: 'Tinh thể băng lạnh chế Cryopod, Nỏ Băng & Giáp Wendigo.', src: 'Mỏ Băng ở Đỉnh Tuyết / Hang Băng hoặc hạ Ice Wyvern, Glacier Wyvern, Wendigo.' },
    lava_stone: { desc: 'Đá dung nham nóng chảy chế Nỏ Lửa, vũ khí Ignis & nâng cấp Lv.5.', src: 'Mỏ Dung Nham ở Núi Lửa Tro / Hẻm Tro Cháy hoặc hạ Bọ Dung Nham, Fire Drake, Ignis.' },
    sulfur: { desc: 'Lưu huỳnh vàng chế Bột Thuốc Nổ, Đạn, Lựu Đạn & Hợp Kim.', src: 'Mỏ Lưu Huỳnh ở Sa Mạc, Núi Lửa Tro (cần Cuốc Sắt+ hoặc Bọ Dung Nham).' },
    venom: { desc: 'Tuyến độc từ sinh vật đầm lầy, pha Tuyến Axit & chế đồ Arachne.', src: 'Hạ Dilophosaurus, Ếch Khổng Lồ, Nhện Đầm Lầy, Bọ Cạp Chúa, Boss Arachne.' },
    venom_fang: { desc: 'Nanh độc sắc bén — pha 3 Thuốc Gây Mê hoặc 3 Bình Axit tại Bàn Giả Kim.', src: 'Hạ Nhện Đầm Lầy, Bọ Cạp Chúa, Cerberus, Boss Arachne.' },
    acid_gland: { desc: 'Tuyến axit chế Bình Axit & Súng Axit.', src: 'Hạ quái hệ Độc tại Đầm Lầy / Hang Độc hoặc chế từ Tuyến Độc + Lưu Huỳnh + Quả.' },
    oil: { desc: 'Dầu thô làm nhiên liệu bền & chưng cất Xăng Tinh Luyện.', src: 'Hạ thú biển (Megalodon, Plesiosaur, Tusoteuthis, Mosasaurus), thú Cơ Khí hoặc mua ở Cửa Hàng.' },
    alloy: { desc: 'Hợp Kim Cổ cho vũ khí, giáp thép, Cryopod & công trình Lv.5–10.', src: 'Nung tại Lò Nung (2 Thỏi Sắt + 2 Than Củi + 1 Lưu Huỳnh) hoặc xác Thú Cơ Khí.' },
    chip: { desc: 'Chip mạch điện tử cho súng công nghệ & thú Cơ Khí.', src: 'Chế tại Xưởng Aether (1 Quặng Vàng + 2 Pha Lê + 1 Dầu) hoặc phá xác Mecha.' },
    optic_wire: { desc: 'Dây dẫn quang học cho Sniper, EMP & Kiếm Plasma.', src: 'Chế tại Xưởng Aether (2 Pha Lê + 4 Sợi + 1 Thủy Tinh) hoặc rớt từ Mecha.' },
    energy_core: { desc: 'Lõi năng lượng Quang Tử tối thượng cho đồ Aether & Mecha.', src: 'Chế từ 2 Tinh Thể NT + 1 Pha Lê Xanh + 2 Hợp Kim, mỏ Aether bậc 3+ hoặc hạ Mecha/Boss.' },
    element_crystal: { desc: 'Tinh Thể Nguyên Tố cốt lõi cho đồ Aether, Tế Đàn Alpha & nâng cấp cao.', src: 'Mỏ Aether bậc 3+, quái có Nguyên Tố, Tinh Anh, Rương Báu & Siêu Boss.' },
    tech_scrap: { desc: 'Linh kiện thép cổ đại — tái chế tại Xưởng Cơ Khí thành Hợp Kim Cổ, Pin EMP & Pin Plasma.', src: 'Khai thác đống phế tích ở Phế Tích Thép / Hang Lõi hoặc hạ Thú Cơ Khí.' },
    charcoal: { desc: 'Nhiên liệu cháy lâu (25s), chế Bột Thuốc Nổ & Hợp Kim.', src: 'Nung 2 Gỗ Thường → 3 Than Củi tại Lò Nung Nguyên Liệu.' },
    glass: { desc: 'Thủy tinh & gạch chịu nhiệt dùng chế Dây Quang Học.', src: 'Nung 2 Đá Cuội + 2 Đá Lửa → 2 Thủy Tinh tại Lò Nung.' },
    cement: { desc: 'Xi măng gia cường — dùng nâng cấp Rương Tổng Lv.5 & nung Hắc Diện Thạch tổng hợp tại Lò Nung.', src: 'Chế tại Bàn Chế Tạo (4 Đá Vôi + 2 Đá Hoa Cương + 4 Đá Cuội → 3 Xi Măng).' },
    gasoline: { desc: 'Nhiên liệu siêu cấp Lò Nung (100s/bình — gấp 4× Than Củi & tăng tốc nung +25%).', src: 'Chưng cất 2 Dầu Thô + 2 Da Thú → 2 Xăng tại Lò Nung hoặc Bàn Giả Kim.' },
    gunpowder: { desc: 'Thuốc súng tinh chế sản xuất đạn số lượng lớn.', src: 'Nung 2 Than Củi + 1 Lưu Huỳnh → 5 Bột Thuốc Nổ tại Lò Nung.' },

    // --- THỨC ĂN & TRỨNG ---
    berry: { desc: 'Hồi nhẹ máu/đói, thuần thú ăn cỏ & pha Thuốc Mê/Thuốc Hồi Máu.', src: 'Hái bụi cây xanh khắp bản đồ (nhanh nhất bằng thú ăn cỏ).' },
    meat: { desc: 'Nướng tại Lửa Trại thành Thịt Nướng hoặc cho thú ăn thịt.', src: 'Thu hoạch xác sinh vật bằng Cuốc hoặc thú ăn thịt.' },
    fish: { desc: 'Nướng tại Lửa Trại thành Cá Nướng.', src: 'Hạ Coelacanth, Cá Đuối Điện, Megalodon, Mosasaurus.' },
    cooked_meat: { desc: 'Hồi máu & độ no tốt, nguyên liệu nấu Kibble.', src: 'Nướng Thịt Sống / Cá Tươi tại Lửa Trại Chính hoặc Lửa Dã Chiến.' },
    prime_meat: { desc: 'Thịt thượng hạng thuần thú ăn thịt cực nhanh.', src: 'Thu hoạch xác thú lớn (Lv.3+), Tinh Anh hoặc Boss.' },
    cooked_prime: { desc: 'Thịt đùi nướng hồi máu mạnh & giữ hiệu quả thuần hóa cao.', src: 'Nướng Thịt Đùi Thượng Hạng tại Lửa Trại.' },
    kibble: { desc: 'Bánh dinh dưỡng cao cấp tăng tốc thuần hóa & giữ hiệu quả.', src: 'Pha tại Bàn Giả Kim hoặc mua ở Cửa Hàng.' },
    kibble_basic: { desc: 'Kibble Bậc 1 (hiệu quả 100% cho thú nhỏ).', src: 'Pha tại Bàn Giả Kim từ Trứng Nhỏ + Quả + Sợi + Thịt Nướng.' },
    kibble_regular: { desc: 'Kibble Bậc 2 (hiệu quả 100% cho thú vừa).', src: 'Pha tại Bàn Giả Kim từ Trứng Vừa + Quả + Sợi + Thịt Nướng.' },
    kibble_superior: { desc: 'Kibble Bậc 3 (mở khóa ở cây Thuần Thú hoặc Cửa Hàng).', src: 'Pha tại Bàn Giả Kim từ Trứng Lớn + Quả + Sợi + Thịt Đùi.' },
    kibble_exceptional: { desc: 'Kibble Bậc 4 tối thượng (hiệu quả 100% cho Siêu Thú & Thần Thú).', src: 'Pha tại Bàn Giả Kim từ Trứng Đặc Biệt + Quả + Sợi + Thịt Đùi.' },
    egg_small: { desc: 'Trứng chưa thụ tinh để ăn hoặc nấu Kibble Cơ Bản.', src: 'Nhặt tổ trứng thú nhỏ ngoài tự nhiên (Dodo, Compy, Raptor...).' },
    egg_med: { desc: 'Trứng vừa dùng nấu Kibble Trung Cấp.', src: 'Nhặt tổ trứng thú vừa (Parasaur, Stego, Trike, Carno...).' },
    egg_large: { desc: 'Trứng lớn dùng nấu Kibble Thượng Hạng.', src: 'Nhặt tổ trứng thú lớn (Rex, Spino, Allo, Mammoth...).' },
    egg_special: { desc: 'Trứng đặc biệt dùng nấu Kibble Đặc Biệt.', src: 'Nhặt tổ trứng Thần Thú / Wyvern / Cổ Dài.' },

    // --- THUẦN HÓA, THUỐC & ĐẠN ---
    heal_potion: { desc: 'Hồi ngay +180 HP, +20 STA & +12 Độ No.', src: 'Pha tại Bàn Giả Kim (5 Quả + 2 Sợi + 1 Nhựa) hoặc mua ở Cửa Hàng Vàng.' },
    narcotic: { desc: 'Dùng trực tiếp khi đứng gần thú hoang đang ngủ (≤220px) hoặc trong Túi Thuần Hóa: hồi +80 + 14% Max Torpor & tạm dừng tụt Torpor trong 4 giây.', src: 'Pha tại Bàn Giả Kim (18 Quả + 3 Nhựa, hoặc 2 Nanh Độc + 12 Quả) hoặc mua ở Cửa Hàng Vàng.' },
    tranq_dart: { desc: 'Đạn gây mê cho Ống Thổi Mê, Súng Hơi & Súng Điện Từ.', src: 'Pha tại Bàn Giả Kim (2 Gỗ + 2 Sợi + 3 Quả) hoặc mua ở Cửa Hàng.' },
    ammo: { desc: 'Đạn hỏa lực cho Súng Lục, Trường, Shotgun, Sniper, Phóng Lựu.', src: 'Chế tại Xưởng Aether (Thỏi Sắt + Lưu Huỳnh + Than Củi) hoặc mua ở Cửa Hàng.' },
    acid_flask: { desc: 'Đạn bình axit ăn mòn giáp cho Súng Axit.', src: 'Pha tại Bàn Giả Kim (1 Tuyến Axit + 1 Pha Lê + 3 Quả) hoặc mua ở Cửa Hàng.' },
    emp_cell: { desc: 'Pin xung điện làm tê liệt Thú Cơ Khí để giải mã.', src: 'Chế tại Xưởng Aether hoặc mua ở Cửa Hàng.' },
    super_emp_cell: { desc: 'Đạn Siêu Xung EMP gấp đôi sức mạnh tê liệt Mecha.', src: 'Mở khóa khi hạ Boss Chronos Prime (Yếu/Gamma+) hoặc mua ở Cửa Hàng.' },
    plasma_cell: { desc: 'Pin Plasma cho Súng Plasma, Đại Bác Ion & Pháo Ignis/Railgun.', src: 'Mở khóa khi hạ Boss Chronos Prime (Yếu/Gamma+) hoặc mua ở Cửa Hàng.' },
    protect_charm: { desc: 'Tự động kích hoạt tại Đài Cường Hóa để giữ cấp khi đập đồ +6 trở lên (không tiêu hao khi bấm ở Balo).', src: 'Rớt từ Tinh Anh/Boss, mở ở Arachne (Yếu/Gamma), pha tại Bàn Giả Kim hoặc mua ở Cửa Hàng.' },
    tame_booster: { desc: 'Tăng ×2 tốc độ thuần hóa trong 60 giây.', src: 'Pha tại Bàn Giả Kim, rớt từ Tinh Anh hoặc mua ở Cửa Hàng.' },
    pet_exp_potion: { desc: 'Cộng ngay +800 EXP cho thú đang xuất chiến.', src: 'Mở ở Wendigo (Yếu/Gamma), pha tại Bàn Giả Kim, rớt từ Tinh Anh hoặc mua ở Cửa Hàng.' },
    mindwipe_tonic: { desc: 'Hoàn trả toàn bộ Điểm Tiềm Năng nhân vật & thú.', src: 'Mở ở Leviathan (Yếu/Gamma), pha tại Bàn Giả Kim hoặc mua ở Cửa Hàng.' },
    awakening_elixir: { desc: 'Tăng +20% HP & ATK vĩnh viễn cho thú (1 lần/con).', src: 'Mở ở Ignis Rex (Yếu/Gamma), pha tại Bàn Giả Kim hoặc mua ở Cửa Hàng.' },
    bola: { desc: 'Ném trói chân thú cỡ nhỏ 15 giây.', src: 'Chế tại Bàn Chế Tạo (Gỗ + Đá + Sợi + Da) hoặc mua ở Cửa Hàng.' },
    net_medium: { desc: 'Bắn lưới trói sinh vật cỡ nhỏ & vừa 14 giây.', src: 'Chế tại Bàn Chế Tạo hoặc mua ở Cửa Hàng.' },
    net_large: { desc: 'Lưới cáp trói cả sinh vật cỡ lớn 12 giây.', src: 'Mở ở Arachne (Yếu/Gamma), chế tại Xưởng Aether hoặc mua ở Cửa Hàng.' },
    capsule: { desc: 'Dùng gần sinh vật hoang dã đang ngủ/EMP (≤240px, trừ Boss): +45% tiến trình thuần hóa & +15% hiệu suất (đạt 100% thuần hóa ngay lập tức).', src: 'Mở ở Leviathan (Yếu/Gamma), chế tại Xưởng Aether hoặc mua ở Cửa Hàng.' },
    cryopod: { desc: 'Thu gọn thú cưng gần bạn (≤220px) vào Đông Lạnh (+15% HP, đóng băng đói & trưởng thành) hoặc mở danh sách thả thú ngay tại chỗ (hoàn lại 1 Cryopod rỗng khi thả).', src: 'Mở ở Wendigo (Yếu/Gamma), chế tại Kho Cryo / Xưởng Aether hoặc mua ở Cửa Hàng.' },
    smoke_bomb: { desc: 'Tạo khói làm quái mất mục tiêu 5 giây.', src: 'Chế tại Bàn Chế Tạo hoặc mua ở Cửa Hàng.' },
    stun_grenade: { desc: 'Làm choáng quái xung quanh 4 giây.', src: 'Mở ở Ignis Rex (Yếu/Gamma), chế tại Xưởng Aether hoặc mua ở Cửa Hàng.' },
    flare: { desc: 'Chiếu sáng xuyên đêm/hang, lộ vị trí sinh vật gần trên minimap & xua đuổi thú ăn thịt nhỏ trong 30 giây.', src: 'Chế tại Bàn Chế Tạo hoặc mua ở Cửa Hàng.' },
    spyglass: { desc: 'Soi cấp độ, HP, Torpor & điểm số sinh vật từ xa.', src: 'Chế tại Bàn Chế Tạo hoặc mua ở Cửa Hàng.' },
    flippers: { desc: 'Kích hoạt bị động khi có trong Balo (+100% tốc độ bơi dưới nước, xóa phạt làm chậm).', src: 'Chế tại Bàn Chế Tạo hoặc mua ở Cửa Hàng.' },
    grappling_hook: { desc: 'Móc dây leo địa hình cao nhanh chóng.', src: 'Chế tại Bàn Chế Tạo hoặc mua ở Cửa Hàng.' },
    hacker_tool: { desc: 'Dùng trực tiếp khi đứng gần Thú Cơ Khí đang bị EMP (≤220px) để giải mã thu phục ngay.', src: 'Chế tại Xưởng Aether hoặc mua ở Cửa Hàng.' },

    // --- YÊN CƯỠI ---
    saddle_land: { desc: 'Yên cơ bản cho thú chạy trên cạn (+25 giáp thú).', src: 'Chế tại Bàn Chế Tạo (Da + Gỗ + Sợi) hoặc mua ở Cửa Hàng.' },
    saddle_water: { desc: 'Yên bọc thép cho thú bơi dưới nước (+35 giáp thú).', src: 'Chế tại Bàn Chế Tạo hoặc mua ở Cửa Hàng.' },
    saddle_air: { desc: 'Yên hạng nặng cho thú bay (+40 giáp thú).', src: 'Chế tại Bàn Chế Tạo (mở từ nhánh Thuần Thú) hoặc mua ở Cửa Hàng.' },
    saddle_sauropod: { desc: 'Yên khung thép cho Cổ Dài (Bronto/Brachio/Diplo), Giga & Mosasaurus.', src: 'Mở khóa ở Boss Wendigo (Trung Bình/Beta), chế tại Bàn Chế Tạo hoặc mua ở Cửa Hàng.' },
    saddle_mythic: { desc: 'Yên cộng hưởng cho Thần Thú (Griffin, Phoenix, Kỳ Lân, Wyvern, Drake...).', src: 'Mở khóa ở Boss Arachne (Trung Bình/Beta), chế tại Xưởng Aether hoặc mua ở Cửa Hàng.' },
    saddle_quantum: { desc: 'Yên Quang Tử vạn năng cưỡi mọi loài (+75 giáp thú).', src: 'Mở khóa ở Boss Leviathan (Trung Bình/Beta), chế tại Xưởng Aether hoặc mua ở Cửa Hàng.' },

    // --- 6 ẤN KÝ & CỔ VẬT ---
    seal_moc: { desc: 'Ấn Mộc Linh — Cống phẩm Tế Đàn Arachne & Chronos.', src: 'Rớt từ Tinh Anh Rừng/Thung Lũng hoặc mở Rương Báu cổ đại.' },
    seal_doc: { desc: 'Ấn Độc Chướng — Cống phẩm Tế Đàn Arachne & Chronos.', src: 'Rớt từ Tinh Anh Đầm Lầy/Hang Độc hoặc mở Rương Báu.' },
    seal_nham: { desc: 'Ấn Nham Thạch — Cống phẩm Tế Đàn Ignis Rex & Chronos.', src: 'Rớt từ Tinh Anh Núi Đá/Hẻm Núi hoặc mở Rương Báu.' },
    seal_hai: { desc: 'Ấn Hải Triều — Cống phẩm Tế Đàn Leviathan, Wendigo & Chronos.', src: 'Rớt từ Tinh Anh Biển/Đại Dương hoặc mở Rương Báu.' },
    seal_bang: { desc: 'Ấn Băng Tâm — Cống phẩm Tế Đàn Wendigo & Chronos.', src: 'Rớt từ Tinh Anh Đỉnh Tuyết/Hang Băng hoặc mở Rương Báu.' },
    seal_hoa: { desc: 'Ấn Hỏa Ngục — Cống phẩm Tế Đàn Ignis Rex & Chronos.', src: 'Rớt từ Tinh Anh Núi Lửa Tro hoặc mở Rương Báu.' },
    boss_tribute: { desc: 'Cổ vật thiêng triệu hồi Siêu Boss bậc Trung Bình/Khó & chế Di Vật Boss.', src: 'Rớt từ quái Tinh Anh (100%), Siêu Boss, Rương Vàng hoặc mua tại Cửa Hàng Vàng (950G).' }
  };

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getStateSafe() {
    if (typeof KNG.getLiveState === 'function') {
      try { return KNG.getLiveState(); } catch (_) {}
    }
    return null;
  }

  function countOwned(itemId, state) {
    const out = { bag: 0, vault: 0, stations: 0, isGear: false, ownedGear: false };
    if (!state || !itemId) return out;
    if (state.inv && state.inv[itemId]) out.bag = Math.max(0, Math.floor(Number(state.inv[itemId]) || 0));
    if (state.vaultStorage && state.vaultStorage[itemId]) out.vault = Math.max(0, Math.floor(Number(state.vaultStorage[itemId]) || 0));
    if (state.stationInv && typeof state.stationInv === 'object') {
      Object.values(state.stationInv).forEach(stMap => {
        if (stMap && stMap[itemId]) out.stations += Math.max(0, Math.floor(Number(stMap[itemId]) || 0));
      });
    }
    if (Array.isArray(state.ownedWeapons) && state.ownedWeapons.includes(itemId)) {
      out.isGear = true;
      out.ownedGear = true;
    } else if (Array.isArray(state.ownedArmors) && state.ownedArmors.includes(itemId)) {
      out.isGear = true;
      out.ownedGear = true;
    }
    return out;
  }

  function buildDynamicSourceHint(itemId) {
    const items = KNG.ITEMS || {};
    const hints = [];

    // Smelter recipe check
    const smList = Array.isArray(KNG.SMELTER_RECIPES) ? KNG.SMELTER_RECIPES : [];
    const smMatch = smList.find(r => r && r.out === itemId);
    if (smMatch) {
      const inTxt = Object.entries(smMatch.in || {}).map(([k, v]) => `${v} ${(items[k] && items[k].name) || k}`).join(' + ');
      hints.push(`Nung tại Lò Nung: ${inTxt} → ×${smMatch.outQty || 1}.`);
    }

    // Crafting recipe check
    const recList = Array.isArray(KNG.RECIPES) ? KNG.RECIPES : [];
    const rMatch = recList.find(r => r && (r.out === itemId || r.outWeapon === itemId || r.outArmor === itemId));
    if (rMatch) {
      const inTxt = Object.entries(rMatch.cost || {}).map(([k, v]) => `${v} ${(items[k] && items[k].name) || k}`).join(' + ');
      const st = (typeof KNG.getRecipeStation === 'function') ? KNG.getRecipeStation(rMatch) : 'workbench';
      const stName = st === 'alchemy_table' ? 'Bàn Giả Kim' : st === 'mecha_foundry' ? 'Xưởng Aether' : st === 'smelter' ? 'Lò Nung' : 'Bàn Chế Tạo';
      hints.push(`Chế tại ${stName}: ${inTxt}.`);
    }

    // Creature drops check
    const dropMap = KNG.EconomyV194 && KNG.EconomyV194.SPECIES_DROPS;
    if (dropMap) {
      const hitters = [];
      Object.keys(dropMap).forEach(cid => {
        if (dropMap[cid] && dropMap[cid][itemId] && hitters.length < 4) {
          const sp = (KNG.CREATURE_MAP && KNG.CREATURE_MAP[cid]) || (KNG.BOSSES && KNG.BOSSES[cid]);
          hitters.push((sp && sp.name) || cid);
        }
      });
      if (hitters.length) hints.push(`Rớt từ: ${hitters.join(', ')}.`);
    }

    // Shop check
    if (KNG.V250 && KNG.V250.SHOP_BUY_PRICE_MAP && KNG.V250.SHOP_BUY_PRICE_MAP[itemId]) {
      hints.push(`Có bán tại Quầy Thương Nhân (${KNG.V250.SHOP_BUY_PRICE_MAP[itemId]}G).`);
    }

    return hints.length ? hints.join(' ') : 'Khám phá bản đồ, mở Rương Báu hoặc săn sinh vật để thu thập.';
  }

  function resolveItemMeta(itemId) {
    const items = KNG.ITEMS || {};
    const guide = ITEM_SOURCE_GUIDE[itemId] || {};
    if (items[itemId]) {
      const it = items[itemId];
      const parts = [];
      if (guide.desc) parts.push(guide.desc);
      else if (it.desc) parts.push(it.desc);
      const stats = [];
      if (it.weight) stats.push(`⚖️ ${it.weight}kg`);
      if (it.heal) stats.push(`❤️ +${it.heal}`);
      if (it.foodRestore) stats.push(`🍖 +${it.foodRestore}`);
      if (it.torporFill || it.torporDamage) stats.push(`💤 +${it.torporFill || it.torporDamage}`);
      if (it.armor) stats.push(`🛡️ +${it.armor} Giáp`);
      if (stats.length) parts.push(stats.join(' • '));
      return {
        id: itemId,
        name: it.name || itemId,
        icon: it.icon || '📦',
        cat: CAT_LABELS[it.type] || CAT_LABELS[it.cat] || 'Vật Phẩm',
        desc: parts.join('\n') || 'Vật phẩm sinh tồn trong Kỷ Nguyên Hoang Dã.',
        src: guide.src || buildDynamicSourceHint(itemId)
      };
    }

    const w = Array.isArray(KNG.WEAPONS) ? KNG.WEAPONS.find(x => x && x.id === itemId) : null;
    if (w) {
      return {
        id: itemId,
        name: w.name || itemId,
        icon: w.icon || '⚔️',
        cat: w.era ? `Vũ Khí • ${w.era}` : 'Vũ Khí',
        desc: `DMG: ${w.dmg || 0}${w.torpor ? ` • Torpor: ${w.torpor}` : ''}${w.emp ? ` • EMP: ${w.emp}` : ''}${w.reqLv ? ` • Yêu cầu Lv.${w.reqLv}` : ''}`,
        src: guide.src || buildDynamicSourceHint(itemId)
      };
    }

    const a = Array.isArray(KNG.ARMORS) ? KNG.ARMORS.find(x => x && x.id === itemId) : null;
    if (a) {
      return {
        id: itemId,
        name: a.name || itemId,
        icon: a.icon || '🛡️',
        cat: 'Giáp Bảo Vệ',
        desc: `Giáp: +${a.def || a.armor || 0} • HP: +${a.hp || 0}${a.coldResist ? ` • Kháng Lạnh: ${a.coldResist}` : ''}${a.heatResist ? ` • Kháng Nóng: ${a.heatResist}` : ''}`,
        src: guide.src || buildDynamicSourceHint(itemId)
      };
    }

    // Creature blueprint fallback
    const sp = (KNG.CREATURE_MAP && KNG.CREATURE_MAP[itemId]) || (KNG.BOSSES && KNG.BOSSES[itemId]);
    if (sp) {
      return {
        id: itemId,
        name: sp.name || itemId,
        icon: sp.isBoss ? '👑' : '🤖',
        cat: sp.isBoss ? 'Siêu Boss' : 'Sinh Vật',
        desc: sp.desc || `Sinh vật ${sp.name || itemId} trong thế giới Ký Ức Thép.`,
        src: guide.src || buildDynamicSourceHint(itemId)
      };
    }

    return {
      id: itemId,
      name: itemId,
      icon: '📦',
      cat: 'Vật Phẩm',
      desc: 'Vật phẩm trong game.',
      src: buildDynamicSourceHint(itemId)
    };
  }

  function renderIcon(id, fallback, px) {
    if (typeof KNG.getItemIconHTML === 'function') {
      const html = KNG.getItemIconHTML(id, { px: px || 38 });
      if (html) return html;
    }
    return `<span style="font-size:${Math.round((px || 38) * 0.72)}px;line-height:1">${fallback || '📦'}</span>`;
  }

  function ensurePopoverEl() {
    if (_popoverEl && _popoverEl.isConnected) return _popoverEl;
    _popoverEl = document.createElement('div');
    _popoverEl.id = POP_ID;
    _popoverEl.className = 'kng-item-popover hidden';
    _popoverEl.setAttribute('role', 'dialog');
    _popoverEl.setAttribute('aria-label', 'Thông tin vật phẩm');
    document.body.appendChild(_popoverEl);
    return _popoverEl;
  }

  function hidePopover() {
    if (_popoverEl) _popoverEl.classList.add('hidden');
    _activeAnchor = null;
  }

  function positionPopover(el, anchor) {
    if (!el || !anchor || !anchor.getBoundingClientRect) return;
    const rect = anchor.getBoundingClientRect();
    const vw = window.innerWidth || 1024;
    const vh = window.innerHeight || 600;
    const pad = 8;

    el.style.left = '0px';
    el.style.top = '0px';
    const pw = Math.min(el.offsetWidth || 270, vw - pad * 2);
    const ph = el.offsetHeight || 160;

    let left = rect.left + rect.width / 2 - pw / 2;
    if (left < pad) left = pad;
    if (left + pw > vw - pad) left = Math.max(pad, vw - pw - pad);

    let top = rect.bottom + 6;
    if (top + ph > vh - pad) {
      const above = rect.top - ph - 6;
      if (above >= pad) top = above;
      else top = Math.max(pad, vh - ph - pad);
    }

    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }

  function showItemPopover(itemId, anchor) {
    if (!itemId) return;
    const el = ensurePopoverEl();
    if (_activeAnchor === anchor && !el.classList.contains('hidden')) {
      hidePopover();
      return;
    }

    const meta = resolveItemMeta(itemId);
    const state = getStateSafe();
    const own = countOwned(itemId, state);
    const sellPrice = (KNG.V250 && KNG.V250.getItemSellPrice && KNG.ITEMS && KNG.ITEMS[itemId])
      ? KNG.V250.getItemSellPrice(itemId)
      : 0;

    const ownHtml = own.isGear
      ? `<span class="kip-own-pill ${own.ownedGear ? 'ok' : ''}">${own.ownedGear ? '✓ Đã sở hữu' : 'Chưa sở hữu'}</span>`
      : `<span class="kip-own-pill">🎒 Túi: <b>${own.bag.toLocaleString('vi-VN')}</b></span>
         <span class="kip-own-pill">🧰 Rương: <b>${own.vault.toLocaleString('vi-VN')}</b></span>
         ${own.stations > 0 ? `<span class="kip-own-pill">🏭 Trạm: <b>${own.stations.toLocaleString('vi-VN')}</b></span>` : ''}`;

    el.innerHTML = `
      <div class="kip-head">
        <div class="kip-icon">${renderIcon(itemId, meta.icon, 36)}</div>
        <div class="kip-title-col">
          <div class="kip-name">${escHtml(meta.name)}</div>
          <div class="kip-badges">
            <span class="kip-cat">${escHtml(meta.cat)}</span>
            ${sellPrice > 0 ? `<span class="kip-price">💰 Bán: ${sellPrice}G</span>` : ''}
          </div>
        </div>
        <button type="button" class="kip-close" aria-label="Đóng">×</button>
      </div>
      <div class="kip-owned">${ownHtml}</div>
      <div class="kip-desc">${escHtml(meta.desc).replace(/\n/g, '<br>')}</div>
      <div class="kip-src"><b>📍 Nơi kiếm / Cách nung chế:</b> ${escHtml(meta.src)}</div>
    `;

    el.classList.remove('hidden');
    const closeBtn = el.querySelector('.kip-close');
    if (closeBtn) {
      closeBtn.onclick = (ev) => {
        ev.stopPropagation();
        hidePopover();
      };
    }

    _activeAnchor = anchor;
    requestAnimationFrame(() => positionPopover(el, anchor));
    positionPopover(el, anchor);
  }

  function injectStyles() {
    if (_stylesInjected || typeof document === 'undefined') return;
    _stylesInjected = true;
    const css = document.createElement('style');
    css.id = 'kng-item-popover-v250-css';
    css.textContent = `
      [data-item-tip] {
        cursor: pointer;
        border-bottom: 1px dotted rgba(255, 224, 102, 0.55);
        touch-action: manipulation;
      }
      [data-item-tip]:active {
        filter: brightness(1.18);
      }
      .kng-item-popover {
        position: fixed;
        z-index: 120000;
        width: min(296px, calc(100vw - 16px));
        max-height: calc(100vh - 16px);
        overflow-y: auto;
        padding: 10px 11px;
        border-radius: 8px;
        background: linear-gradient(180deg, rgba(16, 24, 40, 0.98), rgba(10, 15, 26, 0.98));
        border: 2px solid #eab308;
        color: #eef5ff;
        font-size: 11.5px;
        line-height: 1.42;
      }
      .kng-item-popover.hidden { display: none !important; }
      .kip-head {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 7px;
      }
      .kip-icon {
        flex: 0 0 42px;
        height: 42px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 6px;
        background: rgba(30, 44, 70, 0.85);
        border: 1.5px solid rgba(125, 165, 220, 0.45);
      }
      .kip-title-col { flex: 1; min-width: 0; }
      .kip-name {
        font-weight: 800;
        font-size: 12.5px;
        color: #ffe28a;
        line-height: 1.25;
      }
      .kip-badges {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-top: 3px;
      }
      .kip-cat, .kip-price {
        font-size: 9.5px;
        font-weight: 700;
        padding: 1px 5px;
        border-radius: 4px;
        background: rgba(45, 70, 108, 0.72);
        color: #b7dcff;
      }
      .kip-price {
        background: rgba(112, 76, 14, 0.75);
        color: #ffe07d;
      }
      .kip-close {
        flex: 0 0 26px;
        height: 26px;
        border-radius: 5px;
        border: 1.5px solid rgba(255, 110, 110, 0.65);
        background: rgba(120, 30, 34, 0.75);
        color: #ffd7d7;
        font-size: 16px;
        font-weight: 800;
        line-height: 1;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .kip-owned {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-bottom: 6px;
      }
      .kip-own-pill {
        font-size: 10px;
        padding: 2px 6px;
        border-radius: 4px;
        background: rgba(24, 38, 60, 0.85);
        border: 1px solid rgba(100, 145, 198, 0.35);
        color: #dcebff;
      }
      .kip-own-pill.ok {
        border-color: rgba(74, 222, 128, 0.6);
        color: #9dffbd;
      }
      .kip-desc {
        color: #d6e4f7;
        margin-bottom: 6px;
        padding: 5px 7px;
        border-radius: 5px;
        background: rgba(8, 14, 24, 0.65);
      }
      .kip-src {
        color: #a8f5c8;
        font-size: 11px;
        padding: 5px 7px;
        border-radius: 5px;
        background: rgba(16, 44, 34, 0.6);
        border: 1px solid rgba(74, 222, 128, 0.35);
      }
      .kip-src b { color: #ffe07d; }
    `;
    document.head.appendChild(css);
  }

  function installListeners() {
    if (typeof document === 'undefined') return;
    injectStyles();

    document.addEventListener('click', (ev) => {
      if (KNG.isDraggingItem) return;
      const target = ev.target && ev.target.closest ? ev.target.closest('[data-item-tip]') : null;
      if (target) {
        const itemId = target.getAttribute('data-item-tip');
        if (itemId) {
          ev.stopPropagation();
          showItemPopover(itemId, target);
          return;
        }
      }
      if (_popoverEl && !_popoverEl.classList.contains('hidden')) {
        if (!ev.target || !_popoverEl.contains(ev.target)) {
          hidePopover();
        }
      }
    }, false);

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && _popoverEl && !_popoverEl.classList.contains('hidden')) {
        ev.preventDefault();
        ev.stopPropagation();
        hidePopover();
      }
    }, true);

    // Đóng popover tự động khi modal chính đóng lại
    const ov = document.getElementById('modal-overlay');
    if (ov && !_observer && typeof MutationObserver !== 'undefined') {
      _observer = new MutationObserver(() => {
        if (ov.classList.contains('hidden')) hidePopover();
      });
      _observer.observe(ov, { attributes: true, attributeFilter: ['class'] });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', installListeners, { once: true });
    } else {
      installListeners();
    }
  }

  KNG.ItemPopoverV250 = {
    version: '2.5.0',
    show: showItemPopover,
    hide: hidePopover,
    resolveItemMeta,
    ITEM_SOURCE_GUIDE
  };
})(typeof window !== 'undefined' ? window : globalThis);
