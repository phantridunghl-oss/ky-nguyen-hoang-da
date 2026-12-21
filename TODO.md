# TODO — Kỷ Nguyên Hoang Dã: Ký Ức Thép (Super-Map 12 Zones & 38 Creatures Edition)

Top-down 2.5D HD Pixel Art Survival, Building, Taming & Mecha RPG — triển khai lên GitHub Pages (`phantridunghl-oss/ky-nguyen-hoang-da`).

## Milestone 1 — Tài khoản/Email, 12 Khu Siêu Rộng (3600x3600), Khởi Đầu Tay Trắng, Chạy Nhanh & Hồi Sinh 5s
- [x] Hệ thống tài khoản `js/auth.js`: Đăng nhập, Đăng ký (SHA-256 + Email liên kết + Mã PIN 6 số), Quên mật khẩu (`FIREBASE_CONFIG` / Email+PIN Offline), Khách Offline + nâng cấp giữ nguyên Save, `admin`/`admin123` (`[GM]`, `F9`).
- [x] Khởi đầu **Tay Trắng** (`fists` đấm cây/đá chế Rìu/Cuốc Đá), **Chạy Nhanh (`Shift` +55% tốc độ + bụi + tốn STA)**, **Hồi Sinh 5s Giữ 100% Đồ** tại Giường Ngủ hoặc Doanh Trại.
- [x] Doanh Trại Thợ Săn (Đài Chuyển Chức, **Trạm Dịch Chuyển**) + **12 Khu vực độc lập `3600x3600`** (*Rừng Rậm Nguyên Sinh, Thung Lũng Hồ Nước Ngọt, Đầm Lầy Độc Chướng, Thảo Nguyên Đá Đỏ, Dãy Núi Đá Hiểm Trở, Bờ Biển Cát Vàng, Quần Đảo Nhiệt Đới, Vùng Biển Sâu Thẳm, Đỉnh Tuyết Vĩnh Cửu, Vùng Núi Lửa Tro Tàn, Tàn Tích Kỷ Nguyên Thép, Quần Đảo Bay Thiên Không*) + **6 Hang Động Ngầm**.
- [x] Đồ họa 32x32 HD Pixel viền đen 1px, dithering 4 sắc độ, 4 tầng địa hình `-1/0/+1/+2`, cá bơi hồ nước ngọt, sóng vỗ bờ biển, cây dừa biển, quặng lưu huỳnh/hợp kim, biển mây thị sai 2 lớp.
- [x] **Động cơ địa hình 100% hữu cơ (Fractal Noise + Domain Warping + 16-state Marching Squares)** trong `js/render.js` — xóa bỏ hoàn toàn khối chữ nhật; sông uốn khúc tự nhiên, hồ & đảo bo tròn, quần thể cây/đá cụm tự nhiên, đường đồng mức 4 tầng (`-1/0/+1/+2`).
- [x] **Chuyển Khu Tự Do Dọc Toàn Bộ Biên Giới (`neighbors` 4 hướng)**, xóa cổng vòng tròn trên mặt đất (giữ cổng vào 6 hang động), giữ nguyên trục tọa độ X/Y khi qua rìa + tự đẩy khỏi cây/đá; **hòa trộn màu biome giáp ranh** + chữ chỉ dẫn mờ sát mép (`250px`).
- [x] **Khóa biên Camera + Overdraw Padding `400px` & Thế Giới Pixel Sống Động:** 0% khoảng đen ở mọi tỷ lệ màn hình; mặt nước 3 tầng chiều sâu + lá sen/bèo trôi + vệt nắng lấp lánh; gió lay cây/tre/hoa dại (`Math.sin(time + x * 0.05)`); gốc cây đổ phủ rêu, nấm phát sáng, đá dây leo, cỏ cao & bóng mây lướt chầm chậm.
- [x] **Bản đồ `5000x5000px`/khu** (12 khu mở liên kết địa lý 4 hướng từ Doanh Trại + **Bản Đồ Thế Giới `M`**), **Bơi dưới nước tự do** (-55% tốc độ mặc định) + **Chân Vịt Da Cá (`flippers`, 100%)** + **Bộ Đồ Lặn Hải Triều (`diving_suit`, 125% + đèn rọi Biển Sâu)** + **Giáp Quang Tử (135%)**.
- [x] **Quản lý hành vi thú thuần hóa (`P` / `V`)**: 3 chế độ di chuyển (*Đi theo [Gần/Vừa/Xa], Đứng yên, Đi dạo tự thu hoạch & lai tạo ở Trại*), 4 thái độ chiến đấu (*Đánh theo chủ, Trung lập, Thụ động, Chủ động săn*) kèm **icon trực quan trên Nameplate**.
- [x] **Điều khiển & Tương tác Trực Quan (PC & Mobile 16:9)**:
  - Nhấn nhanh `E` mở trực tiếp bảng **Túi Đồ / Lắp Yên / Cộng Điểm** của thú thuần hóa; nhấn giữ `E` (≥ 0.35s) bung **Menu Vòng Tròn Nhanh (Radial Command Wheel)** ngay trên thú (*Lên cưỡi, Đi theo, Đứng yên, Đi dạo, Đổi Thái Độ, Thu Viên Nang*).
  - **Vũ khí / Công cụ cầm tay xoay 360°** theo góc ngắm `aimAngle`, tự lật dọc (`scale(1, -1)`) khi quay nửa trái, kèm **vung chém (swing arc)** cận chiến và **giật lùi (recoil) + tia lửa đầu nòng** vũ khí tầm xa.
  - **Nhấn giữ Kỹ năng `Q` (MOBA-style Targeting)**: nhấn nhanh quick-cast; nhấn giữ `Q` (chuột PC / trượt ngón tay Mobile) hiện vòng tầm chiêu, hình quạt định hướng hoặc vòng điểm rơi + khung khóa mục tiêu trên địch, thả ra để tung chiêu.
- [x] **Bàn Nâng Cấp Chỉ Số (`✨` tại Doanh Trại):** Cường hóa trang bị `+1 → +15` (`+10%/cấp`, viền sáng `+10+`, thất bại không vỡ/mất đồ), Tinh luyện & khảm 1–3 dòng phụ (Tinh Thể NT / Đá Hoa Cương / Ngọc Trai Đen), Rèn luyện Tiềm Năng Tướng & Thú (+5 điểm từ Cổ Vật / Ấn Ký dư / Lõi Quang Tử).
- [x] **Doanh Trại Nâng Cấp (`Lv.1 → Lv.10`)** thay cho xây nhà ô lưới (`B`): Lều Chỉ Huy, Lò Rèn Cổ, Bàn Chế Tạo, Lồng Ấp Trứng (`18s → 3s`), Rương Tổng (`20 → 200` sức chứa) + 2 vật phẩm đặt nhanh ngoài Hotbar (**Lửa Trại** & **Cổng Bẫy Khủng Long**).
- [x] **Hòm Tiếp Tế Quang Tử (Supply Drop)** cột sáng rơi định kỳ 5 phút + Rương 3 cấp rơi 6 Ấn Ký Cổ Đại & Cổ Vật Boss + 12 Giftcodes chính xác + **Còi lệnh thú (`V`)**.

## Milestone 2 — Khóa 4 Tướng, `Lv.200+`, 5 Bậc Phẩm Chất & Kho Đồ Sộ
- [x] Chọn miễn phí 1 Tướng ban đầu; 3 Tướng còn lại mở khóa bằng nguyên liệu hiếm tại Đài Chuyển Chức Doanh Trại.
- [x] **Cấp độ Người chơi `MAX_PLAYER_LEVEL = 200`** (dễ mở rộng cao hơn) + cảnh giới lên đến *Chúa Tể Ký Ức Thép*.
- [x] **5 Bậc Phẩm Chất** (*Thô sơ, Bền bỉ, Tinh xảo, Sử thi, Truyền thuyết*).
- [x] **27+ Nguyên liệu**, **27 Vũ khí** (tay không → đồ đá → sắt → nguyên tố → hỏa lực → plasma/ion), **6 Bộ Giáp** (*Vải, Da, Lông, Vỏ cứng, Thép, Phản Lực Quang Tử*).
- [x] **Hướng Dẫn Tân Thủ 5 bước** (tự hiện trên khung Theo dõi nhiệm vụ, tự thưởng EXP & vật phẩm) + **Cẩm Nang Sinh Tồn (`H` / icon `?`)** trực quan.
- [x] **Cây Học Thức 4 Tab Học Từng Món (`T`)**: *Vũ Khí, Giáp & Phòng Thủ, Thuần Thú & Yên Cưỡi, Dụng Cụ & Tiện Ích* — nối chuỗi `➜`, 4 kỷ nguyên (*Đồ Đá, Kim Khí, Hỏa Lực, Quang Tử*), khóa món chưa học ở Bàn Chế Tạo.
- [x] **38 Nguyên liệu** phân bố theo 12 vùng & 6 hang động + vật phẩm chiến thuật (*Thuốc Tẩy Điểm Tiềm Năng, Thuốc Tăng Tốc Thuần Hóa, Thuốc Tăng EXP Thú, Thuốc Thức Tỉnh Nguyên Tố, Pháo Sáng, Bom Khói, Lựu Đạn Choáng*).
- [x] Điểm danh 7 ngày & 3 Nhiệm vụ ngày (`J`).

## Milestone 3 — 45 Sinh Vật, Thú Tự Nhiên `Lv.300` (Nguyên Tố `Lv.300–360`) & AI Sinh Thái/Uy Hiếp Kích Thước
- [x] **37 Sinh vật tiền sử + 8 Thú Cơ Khí = 45 loài** (`sizeTier: 1/2/3`, `diet`).
- [x] **Quy mô cấp hoang dã `MAX_WILD_LEVEL = 300`**: vùng đầu `Lv.5–80`, vùng trung `Lv.60–180`, vùng khắc nghiệt & hang động `Lv.180–300`, biến thể nguyên tố hiếm `Lv.300–360`, tỉ lệ HP/ATK/Torpor tự scale theo cấp.
- [x] **AI Sinh Thái**: Con non tuyệt đối không tấn công (luôn chạy); thú ăn thịt săn thú ăn cỏ & ăn xác hồi HP; thú Cơ Khí giao chiến thú hoang; thú ăn thịt nhỏ (`sizeTier === 1`) đi lẻ **không dám đánh** mục tiêu lớn (`sizeTier >= 2`) trừ khi bầy **≥ 3 con cùng loài** hoặc mục tiêu **< 35% HP**.

## Milestone 4 & 5 — Thuần Hóa ARK, Thế Giới Chung Online (`KNG-WORLD-01`), Party/Tribe, Auto-Offline & GitHub Pages
- [x] 4 cách thuần hóa, Imprint +20%, Yên cưỡi khai thác, Quắp thú (`G`), 4 Siêu Boss, Tổ Đội (4 người), Bộ Lạc (`L`), tự vào **Thế Giới Chung Online (`KNG-WORLD-01`)** & tự động chuyển ONLINE/OFFLINE.
- [x] **Cài Đặt App Về Máy (Installable PWA)**: `manifest.json` fullscreen + landscape + icon Pixel Art tự sinh (`assets/icon-192.png`, `assets/icon-512.png`), nút **"📲 Tải Game Về Máy (Chơi Offline)"** (`beforeinstallprompt`) tại màn Đăng nhập & Cài đặt (kèm hướng dẫn iOS Safari), `sw.js` (`v10`) cache đầy đủ HTML/CSS/JS/Data và toàn bộ 20 file ảnh `assets/`.
- [x] **4 Nhóm Giới Tính (`♂` Đực / `♀` Cái / `⚥` Lưỡng tính / `⚙` Vô tính)** + **Mate Boost (+15% DMG/DEF)**, **Thú chỉ nhận EXP khi gây sát thương (`damageContributors`)**, **Trứng di truyền cấp độ bố mẹ (`eggLevel`, đột biến `+2 Lv`)**.
- [x] **Ống Nhòm Trinh Sát HD (`Spyglass`):** zoom-out mượt, thấu kính 4 góc, tia quét, thước đo khoảng cách `m`, chọn trực tiếp bằng click/chạm + nút `[◀ Trước]/[Tiếp ▶]`, soi cả Thú hoang, Thú thuần hóa & Người chơi.
- [x] **Giao Dịch P2P An Toàn 2 Bước (6 ô)** (nguyên liệu, vũ khí/giáp giữ nguyên phẩm chất & `+15`, yên cưỡi, trứng, viên nang thú), **AI phản ứng 4 bản tính** (`passive_flee`, `defensive_herd` gọi bầy 400px, `predator_smart` chạy khi HP<15%/Torpor≥80%, `apex_relentless`) & **Quy hoạch sinh thái hợp lý** (đàn 3–4 thú ăn cỏ, lãnh thổ Apex cách nhau `≥ 900px`).
- [x] **Lưu trữ bền vững theo khu vực (`worldZonesState[zoneId]` & `pet.zoneId`):** không reset thú hoang khi qua khu (tính bù `elapsedTime` cho Torpor/EMP/trạng thái, chỉ respawn thêm khi dưới mức tối thiểu); thú `Stay`/`Wander` đứng nguyên ở khu cũ, chỉ thú đang cưỡi hoặc `Follow` cùng khu cũ đi theo người chơi; bảng Quản lý thú hiện rõ khu vực đang ở + nút *Triệu hồi về bên cạnh / Thu Viên Nang*.
- [x] **HUD 16:9 Mobile Gọn Gàng & 100% Tileset Vẽ Tay Thật (`assets/world/`):** thu gọn 16 nút góc trên phải còn 5 nút chính + nút `☰ Menu` lưới 3×4; xóa nút P2P lẻ ở màn Đăng nhập; nhãn mặc định đúng `✊ Tay Không`; **xóa hoàn toàn procedural dithering nhiễu** và thay bằng 7 tấm PNG CC0 Ninja Adventure thật (*Floor, FloorDetail, Water 9-slice, Nature, House, Element, WallSimple*) + bóng râm mờ `0.25` + `Y-sorting` (`sw.js v15`).
- [x] **Đại Tu Đồ Họa, Diễn Hoạt 4 Hướng, Lặn Đáy Biển, Tinh Anh, Boss Thứ 5, 6 DoT & 6 Nâng Cấp Chiến Đấu (`sw.js v16`):**
  - Model & hoạt ảnh 4 hướng đa frame (cột thật `Ninja Adventure` + bộ tạo `48x48/64x64` tách bộ phận Đầu/Thân/Chân/Cánh/Đuôi) với đầy đủ trạng thái *Idle, Attack (Slash Arc/Lunge/Claw/Bite/Shell), Eat, Hurt (100ms White Hit-Flash), Fly (32px + gió cánh), Swim (nửa thân + gợn sóng), Harvest (rung lắc + mảnh vỡ), Breed/Hatch (`liveBirth` cho thú có vú & nứt vỏ trứng)*.
  - **Lặn Đáy Biển Sâu (`C`/`🤿` + thanh `🫧 O₂`)**, ánh sáng caustics, rừng rong biển, 6 công trình cổ mới (*Đấu Trường Cổ Đại, Hầm Mỏ Pha Lê, Đài Thiên Văn Đảo Bay, Xác Tàu Cổ, Thành Phố Cổ Đắm, Đền Thờ San Hô Vực Thẳm*).
  - **Quái Tinh Anh (`★ TINH ANH` 10%, 1.35x, 2.5x HP/ATK, không bắt sống, rơi Sử Thi/Truyền Thuyết)** & **Siêu Boss thứ 5 — Thủy Thần Vực Thẳm Leviathan Kraken** (3 chiêu: *Xoáy Nước Hút, Quất Xúc Tu, Phun Mực Đen*).
  - **6 Sát thương DoT (`burn, poison, bleed, frost, acid, shock`, max 3 stack)** tương tác nước/mưa/lặn + **Thời tiết thực chiến** (Cực quang & bão tuyết, sương độc đầm lầy, dung nham, sét cảnh báo đỏ 1.5s) + **Auto Boss HUD** (vệt máu trắng tụt trễ + icon DoT đếm ngược).
  - **Lên cấp người chơi KHÔNG tự tăng chỉ số**, **Thú thuần hóa lên cấp khi cộng điểm chờ (`pendingPts`)**, **Ống nhòm khóa mục tiêu tự ẩn kính & ghim thanh trên**, **Thu nhỏ 30–35% toàn bộ thanh HUD & Nameplate**, **Ngồi (`Z`)/Nằm nghỉ 5s/Gầm Vang (`R`)/Cảnh giác**, và **Phạm vi/Góc quét tấn công riêng theo từng loài (`getAttackProfile`)** kèm vùng ngắm khi cưỡi thú.
- [x] Kiểm tra `node --check`, xác thực dữ liệu, commit & push GitHub Pages.
