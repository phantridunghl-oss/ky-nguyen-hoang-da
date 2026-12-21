# TODO — Kỷ Nguyên Hoang Dã: Ký Ức Thép (Super-Map 12 Zones & 38 Creatures Edition)

Top-down 2.5D HD Pixel Art Survival, Building, Taming & Mecha RPG — triển khai lên GitHub Pages (`phantridunghl-oss/ky-nguyen-hoang-da`).

## Milestone 1 — Tài khoản/Email, 12 Khu Siêu Rộng (3600x3600), Khởi Đầu Tay Trắng, Chạy Nhanh & Hồi Sinh 5s
- [x] Hệ thống tài khoản `js/auth.js`: Đăng nhập, Đăng ký (SHA-256 + Email liên kết + Mã PIN 6 số), Quên mật khẩu (`FIREBASE_CONFIG` / Email+PIN Offline), Khách Offline + nâng cấp giữ nguyên Save, `admin`/`admin123` (`[GM]`, `F9`).
- [x] Khởi đầu **Tay Trắng** (`fists` đấm cây/đá chế Rìu/Cuốc Đá), **Chạy Nhanh (`Shift` +55% tốc độ + bụi + tốn STA)**, **Hồi Sinh 5s Giữ 100% Đồ** tại Giường Ngủ hoặc Doanh Trại.
- [x] Doanh Trại Thợ Săn (Đài Chuyển Chức, **Trạm Dịch Chuyển**) + **12 Khu vực độc lập `3600x3600`** (*Rừng Rậm Nguyên Sinh, Thung Lũng Hồ Nước Ngọt, Đầm Lầy Độc Chướng, Thảo Nguyên Đá Đỏ, Dãy Núi Đá Hiểm Trở, Bờ Biển Cát Vàng, Quần Đảo Nhiệt Đới, Vùng Biển Sâu Thẳm, Đỉnh Tuyết Vĩnh Cửu, Vùng Núi Lửa Tro Tàn, Tàn Tích Kỷ Nguyên Thép, Quần Đảo Bay Thiên Không*) + **6 Hang Động Ngầm**.
- [x] Đồ họa 32x32 HD Pixel viền đen 1px, dithering 4 sắc độ, 4 tầng địa hình `-1/0/+1/+2`, cá bơi hồ nước ngọt, sóng vỗ bờ biển, cây dừa biển, quặng lưu huỳnh/hợp kim, biển mây thị sai 2 lớp.
- [x] **Hòm Tiếp Tế Quang Tử (Supply Drop)** cột sáng rơi định kỳ 5 phút + Rương 3 cấp rơi 6 Ấn Ký Cổ Đại & Cổ Vật Boss + 12 Giftcodes chính xác + **Còi lệnh thú (`V`)**.

## Milestone 2 — Khóa 4 Tướng, `Lv.100+`, 5 Bậc Phẩm Chất & Kho Đồ Sộ
- [x] Chọn miễn phí 1 Tướng ban đầu; 3 Tướng còn lại mở khóa bằng nguyên liệu hiếm tại Đài Chuyển Chức Doanh Trại.
- [x] **5 Bậc Phẩm Chất** (*Thô sơ, Bền bỉ, Tinh xảo, Sử thi, Truyền thuyết*).
- [x] **27+ Nguyên liệu**, **27 Vũ khí** (tay không → đồ đá → sắt → nguyên tố → hỏa lực → plasma/ion), **6 Bộ Giáp** (*Vải, Da, Lông, Vỏ cứng, Thép, Phản Lực Quang Tử*).
- [x] Cây Học Thức (`T`), Điểm danh 7 ngày & 3 Nhiệm vụ ngày (`J`).

## Milestone 3 — 38 Sinh Vật Cạn/Nước/Bay/Cơ Khí & AI Sinh Thái/Uy Hiếp Kích Thước
- [x] **37 Sinh vật tiền sử + 8 Thú Cơ Khí = 45 loài** (`sizeTier: 1/2/3`, `diet`).
- [x] **AI Sinh Thái**: Con non tuyệt đối không tấn công (luôn chạy); thú ăn thịt săn thú ăn cỏ & ăn xác hồi HP; thú Cơ Khí giao chiến thú hoang; thú ăn thịt nhỏ (`sizeTier === 1`) đi lẻ **không dám đánh** mục tiêu lớn (`sizeTier >= 2`) trừ khi bầy **≥ 3 con cùng loài** hoặc mục tiêu **< 35% HP**.

## Milestone 4 & 5 — Thuần Hóa ARK, Party/Tribe, Auto-Offline & GitHub Pages
- [x] 4 cách thuần hóa, Imprint +20%, Yên cưỡi khai thác, Quắp thú (`G`), 4 Siêu Boss, Tổ Đội (4 người), Bộ Lạc (`L`), tự động chuyển ONLINE/OFFLINE (`sw.js` v3).
- [x] Kiểm tra `node --check`, xác thực dữ liệu, commit & push GitHub Pages.
