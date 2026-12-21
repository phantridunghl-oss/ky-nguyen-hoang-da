# TODO — Kỷ Nguyên Hoang Dã: Ký Ức Thép (ARK Streamlined Edition)

Top-down 2.5D HD Pixel Art Survival, Building, Taming & Mecha RPG — triển khai lên GitHub Pages (`phantridunghl-oss/ky-nguyen-hoang-da`).

## Milestone 1 — Thế Giới 4 Tầng Địa Hình, Sinh Tồn Tinh Gọn, Xây Nhà, Rương Ấn Ký & Quản Trị
- [x] Offscreen 32x32 HD Pixel Sprite & Tile Generator (viền đen 1px, dithering 4 sắc độ, 4 tầng địa hình `-1/0/+1/+2`, biển mây thị sai 2 lớp ở Quần Đảo Bay).
- [x] HUD chuẩn 16:9 PC & Mobile: tự ẩn Joystick trên PC, tự nhắc xoay ngang trên Mobile dọc, thanh Máu / Thể lực / EXP / Đói (Food).
- [x] Doanh Trại Thợ Săn + 8 Khu vực độc lập (`2600x2600`): *Rừng Rậm, Đầm Lầy Độc, Thảo Nguyên Đá Đỏ, Bờ Biển Nước Sâu, Đỉnh Tuyết, Tro Tàn Núi Lửa, Tàn Tích Kỷ Nguyên Thép, Quần Đảo Bay Thiên Không* + 4 Hang Động Ngầm.
- [x] Thu hoạch tài nguyên & Xây dựng (`B`): Sàn, Tường, Cửa tự động, Giường ngủ, Rương chứa đồ, Lửa Trại, Bàn Chế Tạo, Bẫy Kẹp Chân, Cổng Bẫy Khủng Long.
- [x] Rương báu 3 cấp rơi 6 Ấn Ký Cổ Đại (*Mộc Linh, Độc Chướng, Nham Thạch, Hải Triều, Băng Tâm, Hỏa Ngục*) & Cổ Vật Triệu Hồi Boss.
- [x] Save `SAVE_VERSION = 1` (Lưu ngay, Xuất/Nhập `.json`), Đồ họa Thấp/Trung/Cao + 30FPS, 12 Giftcodes chính xác, Bảng Admin (`F9` / `admin123`).

## Milestone 2 — 4 Tướng, `Lv.100+`, Cây Học Thức ARK & Kho Trang Bị/Dụng Cụ
- [x] 4 Tướng kỹ năng `Q` riêng: *Thợ Săn Rừng Sâu, Bậc Thầy Thuần Thú, Kỹ Sư Cơ Khí (tháp pháo), Chiến Binh Thiết Giáp (khiên phản lực)*.
- [x] `MAX_PLAYER_LEVEL = 100`, +3 Điểm Tiềm Năng/cấp (Sinh lực, Thể lực, Sát thương, Thuần hóa, Tốc độ trong `C`) + **Điểm Học Thức (Tech Points)** mở khóa Cây Học Thức (`T`: Thời Đồ Đá → Hỏa Lực → Hệ Lõi Quang Tử).
- [x] 15 Vũ khí đa thời đại, 4 bộ Giáp (*Da, Lông, Vỏ cứng, Giáp Phản Lực Quang Tử*), Ống nhòm (`Spyglass`), Dây móc (`Grappling Hook`), Bộ Giải Mã (`Hacker Tool`), Bom khói, Viên nang, Thuốc mê đậm đặc, Thịt nướng, Prime Meat, Kibble.
- [x] Điểm danh 7 ngày & 3 Nhiệm vụ hằng ngày (`J`).

## Milestone 3 — 23 Sinh Vật Cạn/Nước/Bay/Cơ Khí, Biến Thể Nguyên Tố (1.5x) & Sổ Tay
- [x] Hệ Cạn (11), Hệ Nước (5), Hệ Bay (4), Hệ Cơ Khí (3 Land + 1 Air Drone) = 23 loài.
- [x] Biến thể Nhiễm Nguyên Tố (Hỏa/Băng/Lôi/Độc) mạnh x1.5, rơi Tinh Thể Nguyên Tố.
- [x] Sổ Tay Sinh Vật (Bestiary) (`M`).

## Milestone 4 — Thuần Hóa Chuẩn ARK, Thú Lên Cấp, Yên Cưỡi & 4 Siêu Boss
- [x] Khóa thuần hóa theo `requiredLevel`.
- [x] 4 Cách thuần hóa: (1) Bắt con non (`E`), (2) Bắn gây mê + mở **Túi đồ thú** bỏ thức ăn ưa thích + thuốc mê + bảo vệ **Taming Effectiveness**, (3) Trộm trứng → Ấp tại Lửa Trại/Lồng Ấp → **Gắn kết (Imprint +20%)**, (4) Bắn EMP tê liệt → dùng **Bộ Giải Mã** (hoặc lắp ráp tại Bàn Chế Tạo).
- [x] Thú thuần hóa lên cấp (+2 Điểm Tiềm Năng/cấp).
- [x] Yên cưỡi & khai thác đặc trưng: Triceratops (gỗ/quả x3), Ankylosaurus (đá/hợp kim x3), Thú Nước (bơi sâu), Thú Bay (`F` bay, `G` quắp thú nhỏ).
- [x] 3 Cổng Phong Ấn + 6 Ấn Ký triệu hồi 4 Siêu Boss: *Nữ Hoàng Độc Tơ Arachne, Cự Viên Wendigo Titan, Hỏa Long Vương Ignis Rex, Thần Lõi Chronos Prime*.

## Milestone 5 — Multiplayer P2P, Bảng Xếp Hạng, PWA & GitHub Pages
- [x] Chơi Đơn & PeerJS P2P, Bảng Xếp Hạng, Sự Kiện Thế Giới, Offline PWA (`sw.js`).
- [x] Kiểm tra `node --check`, xác thực dữ liệu, commit từng Milestone và push lên `phantridunghl-oss/ky-nguyen-hoang-da` (GitHub Pages).
