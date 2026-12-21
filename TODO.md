# TODO — Kỷ Nguyên Hoang Dã: Ký Ức Thép

Top-down 2.5D HD Pixel Art MMORPG (Survival, Building, Taming & Mecha) — triển khai lên GitHub Pages (`phantridunghl-oss`).

## Milestone 1 — Cấu trúc Đa file, Đồ họa HD Pixel & Thế giới 8 Khu vực + 4 Hang động
- [x] Khởi tạo Git nhánh `main`, cấu trúc đa file (`index.html`, `style.css`, `data/zones.js`, `data/heroes.js`, `data/items.js`, `data/creatures.js`, `js/render.js`, `js/game.js`, `js/taming.js`, `js/multiplayer.js`, `sw.js`).
- [x] Tạo `assets/` và tải thành công 18 sprite PNG CC0 thật từ *pixel-boy/NinjaAdventure* + fallback Sprite Matrix 32x32 viền đen 1px.
- [x] Xây dựng **Doanh Trại Thợ Săn** + **8 Khu vực độc lập (2600x2600px)** có địa hình 2.5D cao thấp, sông suối xanh ngọc có lá sen/bèo, cầu gỗ, thác nước, Quần Đảo Bay + **4 Hang Động Ngầm**.
- [x] Bố cục HUD chuẩn Mobile Ngang 16:9 (Top-Left Avatar/HP/STA/EXP/Quest, Top-Right Mini-map/Icons, Bottom-Left Joystick/Chat/Mount, Bottom-Right cụm nút hành động vòng cung).
- [x] Xây nhà tự do (`B`), Rương Báu 3 cấp rơi 6 Ấn Ký Cổ Đại, 3 Cổng Phong Ấn, Save `SAVE_VERSION` + Export/Import `.json`, Cài đặt đồ họa & 30FPS, 12 Giftcodes, Bảng Admin (`F9` / `admin123`).

## Milestone 2 — 4 Tướng, Cấp độ `Lv.100+`, Cộng 5 Chỉ số, Kho Vũ khí/Giáp & Nhiệm vụ
- [x] Hoàn thiện 4 Tướng chọn/đổi tại Doanh Trại, mỗi tướng có Avatar, Sprite viền đen và Kỹ năng `Q` riêng.
- [x] Hệ thống `MAX_PLAYER_LEVEL = 100` (+ prestige Lv.100+), cộng 5 chỉ số (`C`), thanh Nameplate `[Lv.X] Tên + HP + Trạng thái`.
- [x] Kho Vũ khí & Giáp đa thời đại tại Bàn Chế Tạo (Giáo xương, Cung, Nỏ Lửa/Băng/Điện, Súng lao móc, Súng trường, Shotgun, Sniper, Súng gây mê, Súng EMP, Kiếm & Súng Plasma Quang Tử, Súng Axit, 4 bộ Giáp, Viên Nang Thu Thú, Yên cưỡi).
- [x] Điểm danh 7 ngày & 3 Nhiệm vụ hằng ngày (`J`).

## Milestone 3 — 22+ Sinh vật Cạn/Nước/Bay, Biến thể Nguyên tố & Sổ tay
- [x] 18 Sinh vật tiền sử + 4 Thú Cơ Khí phân 3 hệ (*Cạn, Nước, Bay*).
- [x] Biến thể Nhiễm Nguyên Tố (*Hỏa/Băng/Lôi/Độc*) có hào quang phát sáng & drop đặc biệt.
- [x] Sổ Tay Sinh Vật (Bestiary) theo dõi khám phá, hạ gục, thuần hóa và biến thể.

## Milestone 4 — Thuần hóa, Thú lên cấp cộng điểm, Yên cưỡi Bay/Bơi & 4 Siêu Boss
- [x] Khóa thuần hóa theo cấp độ người chơi (`tameLevelReq`).
- [x] Đủ 4 cách thuần hóa: Bắt con non (`baby`), Bắn thuốc mê cho ăn (`tranq`), Trộm & Ấp trứng tại Doanh Trại (`egg`), Bắn EMP hack/lắp ráp Thú Cơ Khí (`emp`).
- [x] Thú thuần hóa lên cấp như người chơi (+3 điểm chỉ số/cấp).
- [x] Chế tạo Yên Cưỡi (Cạn/Nước/Bay) và bấm **Bay (`F`)** vượt vách núi/đảo bay.
- [x] Đặt 6 Ấn Ký Cổ Đại vào 3 Cổng Phong Ấn triệu hồi 4 Siêu Boss Đặc Biệt.

## Milestone 5 — Multiplayer P2P, Bảng Xếp Hạng, Offline PWA & GitHub Pages
- [x] Chế độ Chơi Đơn (Offline/Online) & Chơi Nhiều Người qua Mã Phòng (PeerJS).
- [x] Bảng Xếp Hạng & Sự Kiện Thế Giới.
- [x] Offline PWA (`manifest.json` + `sw.js`).
- [x] `.nojekyll`, push lên `https://github.com/phantridunghl-oss/ky-nguyen-hoang-da.git`, bật GitHub Pages.
