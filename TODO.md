# TODO — Kỷ Nguyên Hoang Dã: Ký Ức Thép (Full Online/Offline Edition)

Top-down 2.5D HD Pixel Art Survival, Building, Taming & Mecha RPG — triển khai lên GitHub Pages (`phantridunghl-oss/ky-nguyen-hoang-da`).

## Milestone 1 — Đăng Nhập/Đăng Ký + Liên Kết Email, Thế Giới Phân Khu & Sinh Tồn Tinh Gọn
- [x] Hệ thống tài khoản (`js/auth.js`): Đăng nhập, Đăng ký (mã hóa **SHA-256** + Email liên kết + **Mã Khôi Phục 6 số**), Quên mật khẩu (`FIREBASE_CONFIG` REST hoặc Email + PIN 6 số Offline), Chơi Nhanh (Khách/Offline) + nâng cấp giữ nguyên Save.
- [x] Tài khoản `admin` (`admin123`) tự nhận huy hiệu `[GM]` trên HUD/Nameplate/Chat và tự mở **GM Panel (`F9`)**.
- [x] Doanh Trại Thợ Săn + 8 Khu vực độc lập (`2600x2600`, 4 tầng địa hình `-1/0/+1/+2`, biển mây thị sai 2 lớp ở Quần Đảo Bay) + 4 Hang Động Ngầm.
- [x] Sinh tồn tinh gọn (HP, Stamina, Food) + Thu hoạch & Xây dựng (`B`: Sàn, Tường, Cửa tự động, Giường, Rương, Lửa Trại, Bàn Chế Tạo, Bẫy Kẹp, Cổng Bẫy).
- [x] Rương báu 3 cấp rơi 6 Ấn Ký Cổ Đại + Cổ Vật Triệu Hồi Boss, 3 Cổng Phong Ấn, 12 Giftcodes chính xác, Save riêng theo tài khoản + Xuất/Nhập `.json`, Đồ họa Thấp/Trung/Cao + 30 FPS.

## Milestone 2 — 4 Tướng, `Lv.100+`, Cây Học Thức ARK & Kho Trang Bị/Dụng Cụ
- [x] 4 Tướng kỹ năng `Q` riêng + `MAX_PLAYER_LEVEL = 100` (+3 Điểm Tiềm Năng & +1 Điểm Học Thức/cấp).
- [x] 15 Vũ khí, 4 bộ Giáp, Ống nhòm, Dây móc, Bộ Giải Mã, Bom khói, Viên nang, Thuốc gây mê, Thịt nướng, Prime Meat, Kibble.
- [x] Điểm danh 7 ngày & 3 Nhiệm vụ hằng ngày (`J`).

## Milestone 3 — 23 Sinh Vật Cạn/Nước/Bay/Cơ Khí, Biến Thể Nguyên Tố (1.5x) & Sổ Tay
- [x] 23 loài (Cạn 11, Nước 5, Bay 4, Cơ Khí 3 cạn + Drone bay), Biến thể nguyên tố x1.5, Sổ Tay Sinh Vật (`M`).

## Milestone 4 — Thuần Hóa Chuẩn ARK, Thú Lên Cấp, Yên Cưỡi & 4 Siêu Boss
- [x] Khóa thuần hóa `requiredLevel`, 4 cách thu phục (con non, Túi đồ thú + Hiệu quả thuần hóa, Ấp trứng + Imprint +20%, EMP + Bộ Giải Mã).
- [x] Thú lên cấp (+2 Điểm Tiềm Năng/cấp), Yên cưỡi khai thác đặc trưng (Trike/Ankylo), bay (`F`) & quắp thú nhỏ (`G`).
- [x] 4 Siêu Boss tại 3 Cổng Phong Ấn: *Arachne, Wendigo Titan, Ignis Rex, Chronos Prime*.

## Milestone 5 — Multiplayer Online, Tổ Đội, Bộ Lạc, Tự Động Offline & GitHub Pages
- [x] PeerJS P2P + tự động chuyển **ONLINE / OFFLINE** qua `window` `online`/`offline` không văng game, lưu PWA cache (`sw.js` v2).
- [x] **Tổ Đội (Party — tối đa 4 người)**: chia sẻ EXP gần nhau, vị trí xanh lá trên Mini-map, tắt sát thương đồng đội.
- [x] **Bộ Lạc (Tribe — `L`)**: Tạo bộ lạc, chức vụ (*Tộc Trưởng / Trưởng Lão / Thành Viên*), rương dùng chung, Nhật ký Bộ Lạc & Chat Bộ Lạc/Thế Giới.
- [x] Bảng Xếp Hạng, Sự Kiện Theo Mùa & deploy GitHub Pages (`phantridunghl-oss/ky-nguyen-hoang-da`).
