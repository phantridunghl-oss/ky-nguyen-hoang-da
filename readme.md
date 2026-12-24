<div align="center">

# 🦖 KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP

### *Wild Era: Steel Memories — ARK 2.5D HD Pixel Art Survival, Taming & Mecha RPG*

### 🎮 [**▶ CHƠI TRỰC TIẾP NGAY TẠI ĐÂY (GITHUB PAGES)**](https://phantridunghl-oss.github.io/ky-nguyen-hoang-da/)

*Hỗ trợ cài đặt **PWA** chạy toàn màn hình mượt mà trên **PC (Windows/macOS/Linux)** & **Mobile (Android/iOS)** ở cả màn hình **Dọc (Portrait)** lẫn **Ngang (Landscape)** — chơi được cả **Online Co-op** lẫn **Offline 100%**.*

</div>

## 🌋 1. Giới Thiệu Tổng Quan & Cốt Truyện

**Kỷ Nguyên Hoang Dã: Ký Ức Thép** (*Wild Era: Steel Memories*) là tựa game nhập vai sinh tồn thế giới mở góc nhìn trên xuống **2.5D HD Pixel Art**, kết hợp giữa trải nghiệm sinh tồn – thuần hóa khủng long chuẩn cứng phong cách **ARK** và bối cảnh **Kỷ Nguyên Cơ Khí Aether** độc quyền.

Tỉnh dậy giữa một lục địa tiền sử nơi sinh vật cổ đại cùng tồn tại với tàn tích cơ khí lượng tử, bạn bắt đầu từ **Doanh Trại Thợ Săn** với hai bàn tay trắng. Hành trình của bạn đi qua 5 kỷ nguyên phát triển công nghệ:

> **Gỗ Tranh ➔ Đá Tảng ➔ Thép Công Nghiệp ➔ Hợp Kim Titan ➔ Hắc Diện Thạch & Lõi Aether**

Để giải mã bí ẩn của *Ký Ức Thép*, người chơi phải khai thác tài nguyên, chế tạo vũ khí – yên cưỡi – công trình, bắn thuốc mê thuần hóa các loài mãnh thú từ mặt đất, đại dương sâu đến bầu trời, chinh phục **6 Hang Động Ngầm** để đoạt **6 Ấn Cổ Đại** (*Mộc Linh, Độc Chướng, Nham Thạch, Hải Triều, Băng Tâm, Hỏa Ngục*), mở khóa **3 Cổng Phong Ấn** và đối đầu **Ngũ Đại Siêu Boss Huyền Thoại** đỉnh điểm là **Thần Lõi Chronos Prime**.

## ⚡ 2. Điểm Nhấn Công Nghệ & Đồ Họa (Engine v1.8.5 — 120FPS đến 240FPS+)

Phiên bản **v1.8.5** trang bị bộ tối ưu hóa `frame_pacing_optimizer_v18.js`, `pixelfx_vfx_engine.js`, `skill_aim_vfx_sync.js` và bộ vá nóng đồ họa/AI (`hotfix_v185_*`), cho phép mở khóa trọn vẹn tốc độ làm tươi trên màn hình **120Hz – 240Hz+** mà không cần cài đặt bất kỳ engine đồ họa bên thứ ba nào:

| Hạng Mục Công Nghệ | Chi Tiết Kiến Trúc (v1.8.5) | 
| ----- | ----- | 
| **🎨 Engine 2.5D HD Pixel Art 0MB Thư Viện Ngoài** | Toàn bộ hệ thống dựng hình Canvas 2D, mô hình sinh vật, giáp, vũ khí và địa hình đều tự viết bằng Vanilla JavaScript thuần (`ctx.imageSmoothingEnabled = false`, khóa `DPR <= 1.5` trên Mobile, **0% `ctx.shadowBlur`** và **0% `ctx.filter`**). | 
| **🚀 Mở Khóa 120–240FPS+ & Zero-GC Pipeline** | Tích hợp **L2 Offscreen Sprite Cache** (`>= 128` slot), **Terrain Chunk LRU Cache** hợp nhất (`>= 96` chunk định danh theo `zoneId / chunkX / chunkY / elevBucket / diving / tilesetEpoch`), **Time-Sliced Pre-Warmer** (`<= 2.0–2.5ms/frame` triệt tiêu khựng hình khi sang vùng/áp sát biên map), **Strict Viewport Culling (+96px)**, **Zero-GC Y-Sort**, khóa Minimap ở `15Hz` và DOM HUD Dirty-Check ở `18Hz`. | 
| **🗺️ Spatial Hash Grid & Object Pooling** | Phân bố cây cối, quặng đá bằng **Stratified Jittered Grid + Fast Poisson-Disk Spacing** kết hợp lưới loại trừ `Uint8Array O(1)` (cấm 100% vật cản mọc đè đường đi, mặt nước, cổng dịch chuyển, hang động). Hệ thống VFX dùng **Object Pooling cố định 160 slot** (`0 GC/frame`) kèm cơ chế chống trùng lặp hiệu ứng trên cùng mục tiêu. | 
| **🦴 Chuyển Động Sinh Học & Yên Cưỡi Z-Order 4 Hướng** | Hệ thống `creature_model_engine.js` mô phỏng **nhịp thở tự nhiên**, **sóng cột sống**, phân tách tỉ lệ cơ thể giữa **thú nhỏ/con non dễ thương** với **thú trưởng thành thon dài oai vệ**. Mô-đun `hotfix_v185_render_saddle.js` hiệu chỉnh tọa độ `spineAnchor` chuẩn tâm lưng cho cả 4 hướng (`down / up / left / right`) và **khóa cứng thứ tự Z-Order hướng trực diện**: *(1) Thân, lưng, đuôi & cánh sau ➔ (2) Yên cưỡi ➔ (3) Người cưỡi ➔ (4) Đầu & cánh trước*. | 
| **✨ VFX 2-Buffer `pixelfx` & Hold-to-Aim** | Kiến trúc rasterizer 2-buffer (`color` + `light` bloom dựng sẵn thành Offscreen Atlas LRU tới 160 bộ) tạo ánh sáng nguyên tố Hỏa/Băng/Lôi/Độc/Aether `#00f7ff` sắc nét không cần blur. Kết hợp **Nhấn giữ ngắm chiêu (`Hold-to-Aim`)** vẽ Vòng Ngắm Chiến Thuật 2.5D, khóa mục tiêu và vùng kéo hủy chiêu đồng bộ giữa PC và Mobile. | 
| **🛡️ Offline-First Save Protection** | Service Worker (`sw.js` — `knhd-cache-v1.8.5`) lưu đệm toàn bộ mã nguồn và tài nguyên để chơi không cần mạng. Hệ thống lưu dữ liệu kép (`primary` + `_bak`), đánh dấu `offlineDirty` khi mất kết nối và tự động đối soát bằng `reconcileOfflineOnlineSave` giúp bảo vệ tiến trình an toàn tuyệt đối. | 

## 🌍 3. Quy Mô Thế Giới & Nội Dung Gameplay Đồ Sộ

### 📊 Bảng Tổng Quan Nội Dung v1.8.5

| Hệ Thống | Quy Mô | Điểm Nổi Bật | 
| ----- | ----- | ----- | 
| **🧙 Hệ Thống Tướng** | **4 Vị Tướng** | Chọn miễn phí 1 tướng khởi đầu, mở khóa 3 tướng còn lại tại **Đài Chuyển Chức**. Hệ thống **10 Cảnh Giới** từ *Tân Binh* đến *Chúa Tể Ký Ức Thép* (`Lv.200+`). | 
| **🛡️ Trang Bị & Giáp** | **11 Hệ Giáp** | Giáp tách rời từng bộ phận (**Mix & Match**), 5 bậc phẩm chất (*Thô sơ ➔ Bền bỉ ➔ Tinh xảo ➔ Sử thi ➔ Truyền thuyết*) từ Giáp Vải Thô, Bộ Đồ Lặn đến 4 bộ Giáp Di Vật Boss & Giáp Aether. | 
| **⚔️ Vũ Khí & Công Cụ** | **34 Vũ Khí & Công Cụ** | Xoay tự do **360°** theo hướng ngắm: Cận chiến, Rìu/Cuốc khai thác, Cung/Nỏ nguyên tố (Lửa/Băng/Điện), Súng Hơi & Súng Điện Từ Gây Mê, Súng Phóng Lựu, Plasma/Ion, 6 Vũ Khí Di Vật Boss cùng công cụ chiến thuật (Ống Nhòm, Móc Neo, Bom Khói). | 
| **🦕 Sinh Vật & Siêu Boss** | **50 Loài Sinh Vật** | **45 loài** sống trên cạn, đầm lầy, tuyết nguyên, đại dương sâu, bầu trời & Quân đoàn Mecha Aether + **5 Ngũ Đại Siêu Boss Huyền Thoại**. | 
| **🗺️ Bản Đồ & Địa Hình** | **12 Vùng + 6 Hang + 6 Tầng** | 12 vùng sinh thái đa quy mô (*Grand / Corridor / Compact*), **6 Tầng Độ Cao (`-2` Đáy biển sâu đến `+3` Bầu trời)**, **6 Hang Động Ngầm** và **Doanh Trại Thợ Săn** an toàn. | 
| **🏕️ Doanh Trại & Công Trình** | **Tiến Hóa 10 Cấp** | **9 Công Trình** nâng cấp hình thái trực quan từ **Lv.1 ➔ Lv.10** qua 5 kỷ nguyên (Lều Chỉ Huy, Lò Rèn Cổ, Bàn Chế Tạo, Lồng Ấp Trứng, Rương Tổng, Lò Ấp Sinh Học & Lai Tạo, Kho Đông Lạnh Cryo, Xưởng Lõi Aether, Tháp Radar & Dịch Chuyển). | 

### 🧙 4 Vị Tướng Độc Quyền

| Biểu Tượng | Tên Tướng | Danh Hiệu | Kỹ Năng Chủ Động (`Q`) | Vai Trò Cốt Lõi | 
| ----- | ----- | ----- | ----- | ----- | 
| 🏹 | **Thợ Săn Rừng Sâu** | *Xạ Thủ Nguyên Thủy* | **Mưa Tên Xuyên Phá** — Bắn 7 mũi tên hình quạt xuyên mục tiêu kèm `+40%` tốc chạy `3.5s` (`CD 5s`) | Sát thương tầm xa, cơ động cao, đi săn đầu game | 
| 🐾 | **Bậc Thầy Thuần Thú** | *Linh Hồn Hoang Dã* | **Hào Quang Thuần Hóa** — `x2` sát thương thú nuôi + hồi HP thú + `+25%` hiệu quả thuần hóa `8s` (`CD 8s`) | Chỉ huy bầy thú, tăng mạnh hiệu suất thuần hóa | 
| ⚙️ | **Kỹ Sư Cơ Khí** | *Kiến Tạo Kỷ Nguyên Thép* | **Đặt Tháp Pháo Tự Động** — Triển khai 1 Tháp Pháo Laser tự động bắn kẻ địch gần trong `18s` (`CD 9s`) | Mang vác nặng tối đa, kiểm soát địa hình, chế tạo | 
| 🛡️ | **Chiến Binh Thiết Giáp** | *Pháo Đài Sống* | **Khiên Phản Lực** — Kích hoạt khiên hấp thụ `45%` HP tối đa + sóng xung kích đẩy lùi (`CD 7s`) | Đỡ đòn tuyến đầu, sinh tồn bền bỉ khi đánh Boss | 

### 🦕 Hệ Sinh Thái 50 Loài Sinh Vật & Ngũ Đại Siêu Boss

<details>
<summary><b>📌 Nhấn để xem phân bổ 45 Loài Sinh Vật theo môi trường sống</b></summary>

* **🌿 Thảo Nguyên, Rừng Rậm & Núi Đá (19 loài):** Dodo, Compy, Dilophosaurus, Velociraptor, Deinonychus, Sói Răng Kiếm, Pachy, Parasaurolophus, Stegosaurus, Triceratops, Hươu Sừng Tấm, Gấu Hang Động, Tê Giác Lông Mượt, Voi Ma Mút, Ankylosaurus, Carnotaurus, Allosaurus, T-Rex, Chim Khủng Bố.

* **☣️ Đầm Lầy, Hang Động & Núi Lửa (7 loài):** Bò Cạp Đế Vương, Ếch Khổng Lồ, Nhện Đầm Lầy, Hải Ly Khổng Lồ, Cá Sấu Chúa (Sarco), Bọ Dung Nham, Spinosaurus.

* **🌊 Đại Dương & Đáy Biển Sâu (6 loài):** Cá Coelacanth, Rùa Khổng Lồ, Cá Đuối Điện, Cá Mập Megalodon, Rắn Biển Plesiosaurus, Bạch Tuộc Tusoteuthis.

* **☁️ Bầu Trời & Đảo Bay (5 loài):** Pteranodon, Đại Bàng Argentavis, Quetzalcoatlus, Rồng Lửa Drake, Rồng Băng Wyvern.

* **🤖 Quân Đoàn Cơ Khí Aether / Mecha (8 loài):** Drone Trinh Sát, Chrono-Raptor, Aether-Triceratops, Mecha-Stego, Cyber-Pteranodon, Mecha-Megalodon, Mecha-Spino, Aether-Rex.

</details>

**🔥 Ngũ Đại Siêu Boss Huyền Thoại:**

| Siêu Boss | HP Cơ Bản | Điều Kiện Triệu Hồi / Khu Vực | Di Vật Đặc Trưng | 
| ----- | ----- | ----- | ----- | 
| 🕷️ **Nữ Hoàng Độc Tơ Arachne** | `8.500` | Cổng Phong Ấn Mộc Độc (*Ấn Mộc Linh + Ấn Độc Chướng*) | Cung Kép Độc Nha Arachne, Giáp Tơ Bóng Đêm | 
| 🦍 **Cự Viên Wendigo Titan** | `11.500` | Cổng Phong Ấn Băng Hải (*Ấn Hải Triều + Ấn Băng Tâm*) | Lưỡi Hái Hàn Băng Wendigo, Giáp Lông Bão Tuyết | 
| 🐉 **Hỏa Long Vương Ignis Rex** | `15.500` | Cổng Phong Ấn Hỏa Thép (*Ấn Nham Thạch + Ấn Hỏa Ngục*) | Đại Pháo Dung Nham Ignis, Đại Kiếm Hỏa Long | 
| 🦑 **Leviathan Kraken** | `20.000` | Vực Thẳm Đại Dương (*Vùng Biển Sâu Thẳm*) | Đinh Ba Lôi Thủy Leviathan, Giáp Thâm Hải Áp Suất Cao | 
| ⚙️ **Thần Lõi Chronos Prime** | `26.000` | Cổng Phong Ấn Tối Thượng (*Đủ cả 6 Ấn Cổ Đại*) | Súng Pháo Từ Trường Railgun Aether, Giáp Cơ Khí Aether | 

### 🗺️ 12 Vùng Sinh Thái, 6 Hang Động & 6 Tầng Độ Cao

* **6 Tầng Độ Cao 2.5D:** `Tầng -2` (Đáy biển sâu / Vực sâu) ➔ `Tầng -1` (Nước nông / Thung lũng hồ) ➔ `Tầng 0` (Đồng bằng) ➔ `Tầng +1` (Đồi thấp) ➔ `Tầng +2` (Núi cao) ➔ `Tầng +3` (Bầu trời / Đảo bay).

* **12 Vùng Sinh Thái Mở:** `Z1` Rừng Rậm Nguyên Sinh • `Z2` Thung Lũng Hồ Nước Ngọt • `Z3` Đầm Lầy Độc Chướng • `Z4` Thảo Nguyên Đá Đỏ • `Z5` Dãy Núi Đá Hiểm Trở • `Z6` Bờ Biển Cát Vàng • `Z7` Quần Đảo Nhiệt Đới • `Z8` Vùng Biển Sâu Thẳm • `Z9` Đỉnh Tuyết Vĩnh Cửu • `Z10` Vùng Núi Lửa Tro Tàn • `Z11` Tàn Tích Kỷ Nguyên Thép • `SKY` Quần Đảo Bay Thiên Không.

* **6 Hang Động Ngầm:** `C1` Hang Rêu Cổ • `C2` Hang Độc Chướng • `C3` Hang Khoáng Sản • `C4` Hang San Hô • `C5` Hang Băng Tâm • `C6` Hầm Lõi Thép.

### 🏕️ Cơ Chế Sinh Tồn Chuẩn Cứng ARK

* **Giao diện Balo & Chế Tạo 3 Cột + Chỉ Số Live:** Đồng bộ trực quan giữa Kho Vật Phẩm, Thông Số Nhân Vật/Trang Bị theo thời gian thực và Hàng Đợi Chế Tạo (có cân nặng `Weight` & kích thước stack chuẩn ARK).

* **Thanh Hotbar 10 Ô (`1–9`, `0`):** Chuyển đổi nhanh vũ khí, công cụ, vật phẩm hồi phục và trang bị chiến thuật.

* **Còi Chỉ Huy Theo Tầm Nghe & Radial Wheel:** Thổi còi gọi đàn (`Shift+Y`), đứng yên (`Shift+U`), chỉ định mục tiêu tấn công (`.`), tập kết vị trí (`,`) hoặc mở bánh xe lệnh nhanh (giữ `E`) cho từng thú nuôi.

* **Phân Quyền Thú Thu Thập Tài Nguyên:** Giao nhiệm vụ chuyên biệt cho từng loài (Ankylosaurus đập quặng, Hải Ly đốn gỗ, Voi Ma Mút & Tê Giác càn quét tài nguyên...).

* **Xác Thú 2.5D & Permadeath:** Sinh vật và thú thuần hóa gục ngã sẽ để lại **xác 2.5D** có thể khai thác thịt/da/xương và áp dụng **Permadeath** cho thú nuôi; riêng người chơi khi gục ngã hồi sinh sau **5 giây** và giữ nguyên 100% túi đồ.

* **Tập Tính Ngủ Sinh Học Ngày/Đêm:** Phân hóa rõ loài hoạt động ban ngày (*Diurnal*) và săn đêm (*Nocturnal* như Raptor, Sói Răng Kiếm, Bò Cạp, Nhện, Gấu Hang, Boss Arachne/Wendigo...); thú thuần đứng yên ban ngày vẫn tỉnh táo cảnh giác thay vì tự lăn ra ngủ.

## 🎮 4. Hướng Dẫn Điều Khiển Nhanh (PC & Mobile)

| Thao Tác | Phím Tắt PC (Mặc Định) | Cử Chỉ Cảm Ứng Mobile | 
| ----- | ----- | ----- | 
| **Di chuyển / Chạy nhanh** | `W` `A` `S` `D` / Giữ `Shift` | Kéo **Joystick ảo** góc trái dưới (đẩy tối đa để chạy nhanh) | 
| **Tấn công / Khai thác** | `Chuột Trái` (nhấn hoặc giữ) | Nhấn / giữ **Nút Tấn Công** cụm phải | 
| **Kỹ năng Tướng (`Hold-to-Aim`)** | Nhấn hoặc **giữ `Q`** để ngắm, thả để tung chiêu | Nhấn / **giữ nút ⚡ Q**, kéo ngắm và thả (kéo vào `✕ Hủy` để hủy) | 
| **Lướt né / Ngồi lén lút** | `Space` (Lướt) • `Z` (Ngồi nghỉ `x2` hồi STA, `-50%` tầm phát hiện) | Chạm **nút 💨 Lướt** • **Giữ `0.3s`** để Ngồi lén lút | 
| **Tương tác / Cưỡi / Radial Wheel** | Nhấn `E` (Tương tác/Lên xuống thú) • **Giữ `E`** (Radial Wheel / Kho thú) | Chạm **nút ✋ E** theo ngữ cảnh • **Giữ `0.32s`** mở Radial Wheel / Kho thú | 
| **Kỹ năng Thú Cưỡi / Nạp Đạn** | `R` (Chiêu đặc biệt / Nạp đạn) • `Shift + R` (Kỹ năng sinh học thú) | Chạm **nút 🦁 Gầm (R)** khi đang cưỡi thú | 
| **Bay / Lặn / Quắp Thú Nhỏ** | `F` (Bay / Hạ cánh / Chi tiết thú) • `C` (Lặn / Nổi) • `G` (Quắp / Thả) | Các nút phụ cạnh Joystick: **🪽 Bay**, **🤿 Lặn**, **🦅 Quắp** | 
| **Hotbar 10 Ô & Đổi Vũ Khí / Đạn** | Phím số `1`–`9`, `0` • `Tab` (Đổi vũ khí) • `B` (Đổi loại đạn) | Chạm trực tiếp vào **10 ô Hotbar** cạnh dưới màn hình | 
| **Còi Chỉ Huy & Hỗ Trợ Chiến Thuật** | `V` (Bảng Còi) • `.` (Tấn công) • `,` (Tập kết) • `Shift+Y` (Theo) • `Shift+U` (Dừng) • `U` (Auto-Hunt) | Mở biểu tượng **Còi / Lệnh Nhanh** trên HUD hoặc giữ nút tương tác | 
| **Công Cụ Chiến Thuật** | `N` (Ống Nhòm Spyglass) • `Y` (Móc Neo) • `X` (Bom Khói) | Kích hoạt qua ô Hotbar hoặc nút tiện ích trên HUD | 
| **Hệ Thống Giao Diện** | `I` (Balo & Chế Tạo) • `T` (Công Nghệ) • `L` (Bộ Tộc/Thú) • `M` (Bản Đồ) • `H` (Hướng Dẫn) • `O` (Vứt đồ) | Chạm trực tiếp các biểu tượng **Balo, Bản Đồ, Công Nghệ, Cài Đặt** trên HUD | 

> 💡 **Mẹo:** Toàn bộ phím tắt trên PC có thể tùy chỉnh lại tự do trong mục **Cài Đặt (`Settings`)** ngay trong game.

## 📂 5. Cấu Trúc Thư Mục Dự Án (`Directory Structure`)

```
ky-nguyen-hoang-da/
├── index.html                           # Khung giao diện HUD, Radial Wheel, Modals & nạp module v1.8.5
├── style.css                            # Hệ thống giao diện Pixel Art Responsive (PC & Mobile Dọc/Ngang)
├── manifest.json                        # Cấu hình PWA (fullscreen, orientation: any, icons maskable)
├── sw.js                                # Service Worker Offline-First (knhd-cache-v1.8.5)
├── TODO.md                              # Lộ trình phát triển & nhật ký kỹ thuật
│
├── assets/                              # Tài nguyên hình ảnh tĩnh & biểu tượng PWA
│   ├── icon-192.png / icon-512.png      # Biểu tượng cài đặt ứng dụng PWA
│   ├── character_*.png / weapon_*.png   # Sprite nhân vật & vũ khí bổ trợ
│   └── world/                           # Bộ Tileset địa hình (Floor, Water, Nature, House, Wall...)
│
├── data/                                # Dữ liệu trò chơi & Hệ thống mô hình/engine độc lập
│   ├── heroes.js                        # 4 Vị tướng, chỉ số tăng trưởng & 10 Cảnh giới
│   ├── creatures.js                     # 45 Loài sinh vật, 5 Siêu Boss & hệ thống kỹ năng sinh học
│   ├── items.js                         # 41+ Nguyên liệu, 33+ Vũ khí/Công cụ, 11 Hệ Giáp, 5 Phẩm chất & Công thức
│   ├── zones.js                         # Doanh Trại, 12 Vùng sinh thái, 6 Hang động, 6 Ấn & 3 Cổng Phong Ấn
│   └── models/                          # 65+ Module Engine 2.5D HD Pixel Art & Vá nóng v1.8.5
│       ├── creature_model_engine.js     # Bộ dựng mô hình sinh học (nhịp thở, sóng cột sống, tỉ lệ non/trưởng thành)
│       ├── model_*.js                   # 50 file mô hình riêng cho từng loài sinh vật & 5 Siêu Boss
│       ├── model_hero_1..4.js           # Mô hình 4 Vị tướng độ phân giải cao
│       ├── model_armors*.js             # Mô hình 11 Hệ Giáp tách rời từng bộ phận (Mix & Match)
│       ├── model_weapons*.js            # Mô hình vũ khí cận chiến, tầm xa & Di Vật Boss xoay 360°
│       ├── models_camp_buildings*.js    # Mô hình công trình Doanh Trại tiến hóa Lv.1 -> Lv.10
│       ├── models_env_*.js              # Mô hình thảm thực vật, mỏ quặng & tài nguyên thế giới
│       ├── ark_hud_crafting_overhaul.js # Giao diện Balo & Chế Tạo 3 Cột + Hotbar 10 ô
│       ├── pixelfx_vfx_engine.js        # Engine hiệu ứng chiến đấu 2-Buffer (0% shadowBlur, 160-slot pool)
│       ├── skill_aim_vfx_sync.js        # Hệ thống Hold-to-Aim, Vòng Ngắm 2.5D & đồng bộ VFX PC/Mobile
│       ├── world_crafting_balance_v18.js# Cân bằng chế tạo, tiến hóa công trình & Spatial Hash phân bố địa hình
│       ├── frame_pacing_optimizer_v18.js# Bộ tối ưu hóa 120–240FPS+ (L2 Cache, Zero-GC, HUD Throttle)
│       ├── hotfix_v185_render_saddle.js # Vá nóng LRU Chunk Cache >= 96 & Yên cưỡi khóa cứng Z-Order 4 hướng
│       └── hotfix_v185_gameplay_ai.js   # Vá nóng Tập tính ngủ sinh học Ngày/Đêm & AI thú thuần hóa
│
└── js/                                  # Lõi vòng lặp trò chơi & các phân hệ chính
    ├── game.js                          # Game Loop, điều khiển, chế tạo, chiến đấu & Offline-First Save
    ├── render.js                        # Trình kết xuất thế giới 2.5D, 6 tầng độ cao & hiệu ứng nước/thời tiết
    ├── taming.js                        # Cơ chế gây mê (Torpor), thuần hóa, AI thú nuôi & Xác thú 2.5D
    ├── auth.js                          # Quản lý tài khoản cục bộ, phiên chơi & đối soát Save Online/Offline
    ├── audio.js                         # Bộ tổng hợp âm thanh Web Audio API không phụ thuộc tệp ngoài
    ├── multiplayer.js                   # Hỗ trợ chơi Co-op P2P qua PeerJS
    └── combat_touch_patch_v141.js       # Tối ưu cảm ứng đa điểm & cụm nút chiến đấu Mobile

```

## 💻 6. Hướng Dẫn Chạy Local & Cài Đặt PWA

### 🖥️ Chạy Trực Tiếp Trên Máy Tính (Local Dev Server)

Do game sử dụng **Service Worker (`sw.js`)** và **PWA Manifest**, hãy chạy dự án qua một HTTP server cục bộ (không mở trực tiếp bằng `file://`):

```
# 1. Tải mã nguồn về máy
git clone https://github.com/phantridunghl-oss/ky-nguyen-hoang-da.git
cd ky-nguyen-hoang-da

# 2. Khởi chạy bằng một trong các cách sau:
# Cách A: Python 3 (khuyên dùng, không cần cài thêm)
python3 -m http.server 8080

# Cách B: Node.js (npx serve)
npx serve -l 8080 .

# Cách C: VS Code — Cài extension "Live Server" và nhấn "Go Live" trên index.html

```

Sau đó mở trình duyệt tại địa chỉ **`http://localhost:8080`** để bắt đầu trải nghiệm.

### 📱 Cài Đặt Ứng Dụng PWA (Chơi Toàn Màn Hình & Offline 100%)

1. Truy cập **`https://phantridunghl-oss.github.io/ky-nguyen-hoang-da/`**.

2. Thực hiện theo thiết bị của bạn:

   * **Android (Chrome / Edge):** Chạm biểu tượng **⋮ (Menu)** ➔ chọn **Cài đặt ứng dụng / Thêm vào màn hình chính (*Install App*)**.

   * **iOS (Safari):** Chạm nút **Chia sẻ (Share ⬆️)** ở thanh dưới ➔ chọn **Thêm vào Màn hình chính (*Add to Home Screen*)**.

   * **PC (Chrome / Edge):** Nhấn biểu tượng **Cài đặt (⊕)** nằm ở góc phải thanh địa chỉ URL ➔ nhấn **Install**.

3. Sau khi mở game ít nhất 1 lần khi có mạng, Service Worker (`knhd-cache-v1.8.5`) sẽ tự động lưu đệm toàn bộ dữ liệu — từ lần sau bạn có thể mở biểu tượng **Ký Ức Thép** ngay trên màn hình chính và chơi mượt mà **kể cả khi bật Chế Độ Máy Bay**.

<div align="center">

**Kỷ Nguyên Hoang Dã: Ký Ức Thép (`v1.8.5`)** — *Xây dựng bằng đam mê sinh tồn ARK & công nghệ HTML5 Canvas 2.5D thuần.*

</div>