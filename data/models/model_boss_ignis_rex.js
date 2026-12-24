/**
 * Đường dẫn lưu file: data/models/model_boss_ignis_rex.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #48 (Đợt 10 — 5 Siêu Boss Huyền Thoại)
 * Siêu Boss: Hỏa Long Vương Ignis Rex (id: 'boss_ignis_rex') — Hệ Cạn | Siêu Boss Phế Tích Thép (Nguyên tố Lửa Fire)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 64x64 (Siêu Boss Huyền Thoại, displayW/H = 120x120),
 *   weightClass 'colossal', limbCount 2 (cặp đùi Bạo Chúa Rồng đồ sộ + đôi tay 2 vuốt nóng đỏ), Pre-baked Sheet (6 frame)
 *   + drawLive qua Offscreen Canvas 64x64 tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur).
 * - Giải phẫu đặc trưng: Hộp sọ Hỏa Long Vương khổng lồ đội vương miện 4 sừng hắc diện thạch (#2c1e24) rực lửa vàng
 *   (#ffe04a, +15% điểm nhấn), mắt lửa có phản quang 1px, hàng gai lưng dung nham chạy dọc sống lưng xuống chóp đuôi
 *   bùng cháy, thân Bạo Chúa rồng đỏ thẫm 3 sắc độ thể tích (#cf2a1b) nứt khe dung nham rực sáng ở ngực & sườn,
 *   đùi bên xa tối hơn ~20% tạo chiều sâu 2.5D và 3 móng hắc diện thạch rực lửa.
 * - Chuyển động sinh học Siêu Boss: Bước 2 chân nặng nề bám đất (gait.limbs), đuôi lửa phân đốt quẫy lệch pha
 *   (tailSegments), nhịp phồng khe dung nham ngực (breath.ribShiftY), chớp mắt lửa khi blink (idle_b), đảo đầu uy hiếp
 *   (glance), đòn PHUN HỎA DIỆM & NGOẠM LONG VƯƠNG 3 pha (Anticipation: gồng đùi tụ sáng khe dung nham & hé hàm nạp lửa ->
 *   Strike: chúi thân há ngoác hàm rồng phóng luồng lửa trắng-vàng-cam sắc nét ngay muzzleAnchor -> Recoil), hitFlash,
 *   KO (đổ nghiêng thân rồng, khe dung nham & chóp đuôi nguội thành than tro, mắt nhắm tối) & xác Boss (isCorpse).
 * - Giữ trọn vẹn touchRadius (72px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 64x64 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 64;
  const CELL_H = 64;
  const LIVE_CELL = document.createElement('canvas');
  LIVE_CELL.width = CELL_W;
  LIVE_CELL.height = CELL_H;
  const LIVE_CELL_CTX = LIVE_CELL.getContext('2d');
  if (LIVE_CELL_CTX) LIVE_CELL_CTX.imageSmoothingEnabled = false;

  const LIVE_MASK = document.createElement('canvas');
  LIVE_MASK.width = CELL_W;
  LIVE_MASK.height = CELL_H;
  const LIVE_MASK_CTX = LIVE_MASK.getContext('2d');
  if (LIVE_MASK_CTX) LIVE_MASK_CTX.imageSmoothingEnabled = false;

  const LIVE_OUT = document.createElement('canvas');
  LIVE_OUT.width = CELL_W;
  LIVE_OUT.height = CELL_H;
  const LIVE_OUT_CTX = LIVE_OUT.getContext('2d');
  if (LIVE_OUT_CTX) LIVE_OUT_CTX.imageSmoothingEnabled = false;

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /**
   * Dựng hình giải phẫu Siêu Boss Hỏa Long Vương Ignis Rex HD Pixel Art 2.5D vào cell 64x64
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderBossIgnisRexPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const scaleTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const obsidian = '#2c1e24';
    const magma = pal.accent || '#ffe04a';
    const orange = '#ff6a1a';
    const core = '#ffffff';

    const isKO = !!pose.isKO;
    const isPulse = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const bobY = Math.round(pose.breathY || 0);
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const legA = pose.legA || 0;
    const legB = pose.legB || 0;
    const tailSeg0 = pose.tailSeg0 || 0;
    const tailSeg1 = pose.tailSeg1 || 0;

    const breathPhase = isAtk && str > 0.18;
    const chargePhase = isAtk && (ant > 0.15 || breathPhase);
    const glow = (chargePhase || isPulse) ? core : magma;

    // ========= 1. TRẠNG THÁI BẠI TRẬN / GỤC NGÃ (KO_DOWN) =========
    // Thân rồng khổng lồ đổ nghiêng, khe dung nham & đuôi lửa nguội thành than xám đỏ, mắt nhắm tối
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Đuôi rồng duỗi bên trái & chóp than nguội
      drawVRect(ctx, 2, 41, 16, 6, scaleTones, { far: true, rimTop: false });
      px(ctx, 2, 40, 5, 4, '#473034');

      // Hàng gai hắc diện thạch lưng tắt lửa
      px(ctx, 18, 28, 4, 5, obsidian);
      px(ctx, 24, 26, 4, 6, obsidian);
      px(ctx, 30, 27, 4, 5, obsidian);

      // Thân Hỏa Long đổ nghiêng & cặp đùi khổng lồ gập rũ (đùi xa tối ~20%)
      drawVRect(ctx, 14, 32, 27, 16, scaleTones, { rimTop: true });
      px(ctx, 22, 37, 10, 4, '#592924');
      drawVRect(ctx, 18, 47, 10, 8, scaleTones, { far: true, rimTop: false });
      drawVRect(ctx, 30, 47, 10, 8, scaleTones, { rimTop: true });

      // Đầu Hỏa Long Vương gục bên phải, vương miện sừng đen & mắt nhắm tắt
      drawVRect(ctx, 38, 31, 18, 14, scaleTones, { rimTop: true });
      px(ctx, 40, 31, 14, 3, obsidian);
      px(ctx, 37, 25, 4, 7, obsidian);
      px(ctx, 42, 24, 4, 8, obsidian);
      px(ctx, 45, 35, 5, 2, '#1d1418');
      px(ctx, 47, 40, 9, 4, scaleTones.deep);
      px(ctx, 48, 40, 2, 2, '#b8a898');
      px(ctx, 52, 40, 2, 2, '#b8a898');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const headX = Math.round(glanceX * 0.9);
      const lungeY = Math.round(-ant * 1.2 + str * 2.5 - rec * 0.7);

      // Hàng gai lưng hắc diện thạch & chóp lửa đỉnh gáy
      px(ctx, 29, 3 + bobY, 6, 8, obsidian);
      px(ctx, 30, 2 + bobY, 4, 6, orange);
      px(ctx, 31, 3 + bobY, 2, 3, glow);

      // Thân Bạo Chúa Rồng đồ sộ 2.5D & LÒ DUNG NHAM NỨT SÁNG GIỮA NGỰC
      drawVEllipse(ctx, 32, 33 + bobY, 15, 11, scaleTones, { rimTop: true });
      px(ctx, 14, 23 + bobY, 5, 8, obsidian); px(ctx, 15, 25 + bobY, 2, 4, orange);
      px(ctx, 45, 23 + bobY, 5, 8, obsidian); px(ctx, 47, 25 + bobY, 2, 4, orange);
      px(ctx, 25, 31 + bobY, 14, 9, obsidian);
      px(ctx, 27, 32 + bobY, 10, 7, orange);
      px(ctx, 29, 34 + bobY, 6, 3, glow);

      // Cặp tay trước 2 vuốt rồng sắc nóng
      drawVRect(ctx, 14, 33 + bobY, 6, 6, scaleTones, { far: true, rimTop: true });
      px(ctx, 13, 38 + bobY, 5, 4, magma);
      drawVRect(ctx, 44, 33 + bobY, 6, 6, scaleTones, { far: true, rimTop: true });
      px(ctx, 46, 38 + bobY, 5, 4, magma);

      // Cặp đùi cơ bắp đồ sộ & 3 móng hắc diện thạch
      drawVRect(ctx, 15, 41 + bobY + lY, 11, 16, scaleTones, { rimTop: true });
      px(ctx, 18, 47 + bobY + lY, 3, 5, orange);
      px(ctx, 14, 55 + bobY + lY, 12, 4, obsidian);
      px(ctx, 15, 57 + bobY + lY, 3, 2, magma);
      px(ctx, 22, 57 + bobY + lY, 3, 2, magma);

      drawVRect(ctx, 38, 41 + bobY + rY, 11, 16, scaleTones, { rimTop: true });
      px(ctx, 43, 47 + bobY + rY, 3, 5, orange);
      px(ctx, 38, 55 + bobY + rY, 12, 4, obsidian);
      px(ctx, 39, 57 + bobY + rY, 3, 2, magma);
      px(ctx, 46, 57 + bobY + rY, 3, 2, magma);

      // HỘP SỌ HỎA LONG VƯƠNG KHỔNG LỒ & VƯƠNG MIỆN 4 SỪNG RỰC LỬA (+15% ĐIỂM NHẤN)
      const hy = 10 + bobY + lungeY + Math.round(glanceY * 0.4);
      px(ctx, 14 + headX, hy - 5, 5, 9, obsidian); px(ctx, 15 + headX, hy - 6, 3, 5, magma);
      px(ctx, 21 + headX, hy - 7, 4, 9, obsidian); px(ctx, 22 + headX, hy - 7, 2, 5, orange);
      px(ctx, 39 + headX, hy - 7, 4, 9, obsidian); px(ctx, 40 + headX, hy - 7, 2, 5, orange);
      px(ctx, 45 + headX, hy - 5, 5, 9, obsidian); px(ctx, 46 + headX, hy - 6, 3, 5, magma);

      // Khối hộp sọ vuông dày bọc giáp hắc diện thạch + mắt lửa phản quang 1px
      drawVRect(ctx, 18 + headX, hy, 28, 16, scaleTones, { rimTop: true });
      px(ctx, 20 + headX, hy, 24, 4, obsidian);
      px(ctx, 28 + headX, hy + 2, 8, 4, orange);

      const eyeH = isPulse ? 1 : 2;
      px(ctx, 20 + headX, hy + 6, 7, 4, obsidian);
      px(ctx, 21 + headX, hy + 7, 5, eyeH, magma); px(ctx, 22 + headX, hy + 7, 2, 1, core);
      px(ctx, 37 + headX, hy + 6, 7, 4, obsidian);
      px(ctx, 38 + headX, hy + 7, 5, eyeH, magma); px(ctx, 40 + headX, hy + 7, 2, 1, core);

      // Bộ hàm Hỏa Long & Lõi hỏa diệm phun lửa ngay muzzleAnchor
      const jawOpen = Math.round(2 + (isPulse ? 1 : 0) + ant * 3 + str * 6 - rec * 1);
      px(ctx, 21 + headX, hy + 14, 22, 3 + jawOpen, scaleTones.deep);
      if (chargePhase) {
        px(ctx, 23 + headX, hy + 15, 18, 6, orange);
        px(ctx, 26 + headX, hy + 16, 12, 5, magma);
        if (breathPhase) {
          px(ctx, 29 + headX, hy + 17, 6, 4, core);
        }
      }
      px(ctx, 22 + headX, hy + 14, 3, 3, core);
      px(ctx, 28 + headX, hy + 14, 2, 3, core);
      px(ctx, 34 + headX, hy + 14, 2, 3, core);
      px(ctx, 39 + headX, hy + 14, 3, 3, core);
      drawVRect(ctx, 22 + headX, hy + 16 + jawOpen, 20, 4, scaleTones, { far: true, rimTop: false });
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const headX = Math.round(glanceX * 0.7);
      const tailSway = Math.round(tailSeg0 * 1.6 + tailSeg1 * 2.0);

      // Vương miện 4 sừng rực lửa & lóe hơi thở lửa phía trên khi attack
      px(ctx, 14 + headX, 6 + bobY, 5, 9, obsidian); px(ctx, 15 + headX, 5 + bobY, 3, 5, magma);
      px(ctx, 45 + headX, 6 + bobY, 5, 9, obsidian); px(ctx, 46 + headX, 5 + bobY, 3, 5, magma);
      drawVRect(ctx, 21 + headX, 9 + bobY, 22, 12, scaleTones, { rimTop: true });
      px(ctx, 23 + headX, 9 + bobY, 18, 4, obsidian);
      if (breathPhase) {
        px(ctx, 26 + headX, Math.max(1, 2 + bobY), 12, 6, orange);
        px(ctx, 28 + headX, Math.max(1, 3 + bobY), 8, 4, magma);
        px(ctx, 30 + headX, Math.max(1, 3 + bobY), 4, 3, core);
      }

      // Thân lưng Hỏa Long rộng lớn 2.5D & HÀNG GAI DUNG NHAM DỌC SỐNG LƯNG
      drawVRect(ctx, 16, 19 + bobY, 32, 23, scaleTones, { rimTop: true });
      px(ctx, 28, 17 + bobY, 8, 24, obsidian);
      px(ctx, 30, 18 + bobY, 4, 6, magma); px(ctx, 31, 19 + bobY, 2, 3, glow);
      px(ctx, 30, 26 + bobY, 4, 6, orange);
      px(ctx, 30, 34 + bobY, 4, 6, magma);

      // Cặp đùi sau đồ sộ
      drawVRect(ctx, 15, 39 + bobY + lY, 11, 16, scaleTones, { rimTop: true });
      px(ctx, 14, 53 + bobY + lY, 12, 4, obsidian);
      drawVRect(ctx, 38, 39 + bobY + rY, 11, 16, scaleTones, { rimTop: true });
      px(ctx, 38, 53 + bobY + rY, 12, 4, obsidian);

      // Đuôi rồng nặng & CHÓP ĐUÔI RỰC LỬA PHÍA DƯỚI
      drawVRect(ctx, 27 + Math.round(tailSway * 0.5), 40 + bobY, 10, 10, scaleTones, { far: true, rimTop: true });
      px(ctx, 28 + tailSway, 48 + bobY, 8, 9, orange);
      px(ctx, 29 + tailSway, 51 + bobY, 6, 8, magma);
      px(ctx, 31 + tailSway, 53 + bobY, 2, 4, glow);
      return;
    }

    // ========= 4. HƯỚNG NGANG (LEFT NATIVE & RIGHT MIRRORED) =========
    if (dir === 'right') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const atkX = Math.round(ant * 1.4 - str * 2.5 + rec * 0.8);
    const strideA = Math.round(legA);
    const strideB = Math.round(legB);
    const tailWag0 = Math.round(tailSeg0 * 1.0);
    const tailWag1 = Math.round(tailSeg0 * 1.0 + tailSeg1 * 1.2);
    const headPitch = Math.round(glanceY * 0.4);

    // 1) Đùi bên xa (tối hơn ~20% tạo chiều sâu 2.5D rõ rệt)
    drawVRect(ctx, 31 + strideB, 39 + bobY, 10, 18, scaleTones, { far: true, rimTop: false });
    px(ctx, 28 + strideB, 55 + bobY, 13, 4, obsidian);

    // 2) ĐUÔI RỒNG NẶNG PHÂN ĐỐT & CHÓP ĐUÔI RỰC LỬA HỎA LONG BÊN PHẢI (giữ x <= 62 cho outline 1px)
    drawVRect(ctx, 42, 31 + bobY + tailWag0, 9, 9, scaleTones, { far: true, rimTop: true });
    drawVRect(ctx, 49, 32 + bobY + tailWag1, 8, 7, scaleTones, { rimTop: true });
    px(ctx, 54, 29 + bobY + tailWag1, 7, 10, orange);
    px(ctx, 56, 30 + bobY + tailWag1, 5, 7, magma);
    px(ctx, 57, 32 + bobY + tailWag1, 3, 3, glow);

    // 3) HÀNG GAI LƯNG HẮC DIỆN THẠCH PHUN TRÀO DUNG NHAM (+15% ĐIỂM NHẤN)
    px(ctx, 26, 17 + bobY, 5, 7, obsidian); px(ctx, 27, 16 + bobY, 3, 5, magma);
    px(ctx, 33, 18 + bobY, 5, 7, obsidian); px(ctx, 34, 17 + bobY, 3, 5, orange);
    px(ctx, 40, 21 + bobY, 5, 7, obsidian); px(ctx, 41, 20 + bobY, 3, 5, magma);
    px(ctx, 46, 26 + bobY, 4, 6, obsidian); px(ctx, 47, 26 + bobY, 2, 4, orange);

    // 4) THÂN BẠO CHÚA RỒNG ĐỒ SỘ 2.5D & KHE DUNG NHAM NGỰC/SƯỜN
    drawVEllipse(ctx, 33, 32 + bobY, 13, 9.5, scaleTones, { rimTop: true });
    px(ctx, 25, 28 + bobY, 15, 6, obsidian);
    px(ctx, 26, 29 + bobY, 13, 4, orange);
    px(ctx, 28, 30 + bobY, 9, 2, glow);

    // 5) Đùi gần khổng lồ cơ bắp & 3 móng hắc diện thạch
    drawVRect(ctx, 32 + strideA, 35 + bobY, 12, 22, scaleTones, { rimTop: true });
    px(ctx, 36 + strideA, 43 + bobY, 3, 7, orange);
    px(ctx, 29 + strideA, 55 + bobY, 15, 4, obsidian);
    px(ctx, 28 + strideA, 56 + bobY, 3, 3, magma);

    // 6) Tay trước 2 vuốt rồng sắc nóng
    drawVRect(ctx, 17, 33 + bobY, 7, 5, scaleTones, { far: true, rimTop: true });
    px(ctx, 14, 37 + bobY, 5, 4, magma);

    // 7) CỔ VẠM VỠ & HỘP SỌ HỎA LONG VƯƠNG ĐỘI VƯƠNG MIỆN 4 SỪNG HƯỚNG TRÁI (giữ x >= 2 cho outline 1px)
    const jawDrop = Math.round((isPulse ? 2 : 0) + ant * 3 + str * 7 - rec * 1);
    const hx = Math.max(2, 4 + atkX) - 4;
    const hy = bobY + headPitch;
    drawVRect(ctx, 17 + hx, 19 + hy, 9, 11, scaleTones, { far: true, rimTop: true });
    px(ctx, 18 + hx, 20 + hy, 7, 5, scaleTones.base);

    // Vương miện sừng hắc diện thạch rực lửa vút ngược
    px(ctx, 15 + hx, 7 + hy, 5, 9, obsidian); px(ctx, 16 + hx, 6 + hy, 3, 5, magma);
    px(ctx, 21 + hx, 9 + hy, 6, 9, obsidian); px(ctx, 23 + hx, 8 + hy, 3, 5, orange);

    // Hộp sọ Hỏa Long vuông dày + mắt lửa phản quang 1px
    drawVRect(ctx, 4 + hx, 15 + hy, 18, 11, scaleTones, { rimTop: true });
    px(ctx, 6 + hx, 15 + hy, 15, 3, obsidian);
    px(ctx, 11 + hx, 18 + hy, 6, 4, obsidian);
    px(ctx, 11 + hx, 19 + hy, 5, isPulse ? 1 : 2, magma);
    px(ctx, 12 + hx, 19 + hy, 2, 1, core);

    // Bộ hàm Hỏa Long & Lõi hỏa diệm phun lửa ngay muzzleAnchor (0% shadowBlur)
    px(ctx, 5 + hx, 25 + hy, 14, 3 + jawDrop, scaleTones.deep);
    if (chargePhase) {
      px(ctx, 7 + hx, 26 + hy, 9, 5, orange);
    }
    if (breathPhase) {
      px(ctx, 2, 24 + hy, 6, 7, orange);
      px(ctx, 2, 25 + hy, 5, 5, magma);
      px(ctx, 1, 26 + hy, 4, 3, core);
    }
    // Răng nanh trắng trên & dưới
    px(ctx, 5 + hx, 25 + hy, 2, 3, core);
    px(ctx, 9 + hx, 25 + hy, 2, 3, core);
    px(ctx, 13 + hx, 25 + hy, 2, 3, core);
    px(ctx, 6 + hx, 26 + hy + jawDrop, 2, 2, core);
    px(ctx, 10 + hx, 26 + hy + jawDrop, 2, 2, core);
    px(ctx, 14 + hx, 26 + hy + jawDrop, 2, 2, core);
    // Hàm dưới
    drawVRect(ctx, 6 + hx, 28 + hy + jawDrop, 13, 4, scaleTones, { far: true, rimTop: false });
    px(ctx, 7 + hx, 29 + hy + jawDrop, 11, 2, scaleTones.base);
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 64x64 tái sử dụng
   * (Tuyệt đối không dùng ctx.shadowBlur hay getImageData)
   */
  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = pal.outline || '#0e1118';
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.globalCompositeOperation = 'source-over';
    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    // Hit-flash trắng hoặc tint xác Boss (isCorpse) sạch sắc nét không lem bóng
    if (fAlpha > 0.01 || tf.isCorpse) {
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.drawImage(LIVE_OUT, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = tf.isCorpse ? '#090b10' : '#ffffff';
      LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

      LIVE_OUT_CTX.save();
      LIVE_OUT_CTX.globalAlpha = tf.isCorpse ? 0.34 : Math.min(0.90, fAlpha);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 0);
      LIVE_OUT_CTX.restore();
    }

    const yOff = (tf.inWater ? 8 : 4) * tf.totalScale;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH);
  }

  const BOSS_IGNIS_REX_MODEL = {
    id: 'boss_ignis_rex',
    name: 'Hỏa Long Vương Ignis Rex',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 120,
    displayH: 120,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Siêu Boss Hỏa Long Vương đồ sộ, bán kính chạm lớn ~24%)
    touchRadius: 72,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn 4 hướng cho Boss (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -64 },
      up:    { x: 0,   y: -66 },
      left:  { x: -34, y: -60 },
      right: { x: 34,  y: -60 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -46 },
      up:    { x: 0,  y: -46 },
      left:  { x: 4,  y: -46 },
      right: { x: -4, y: -46 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -46 },
      up:    { x: 0,  y: -46 },
      left:  { x: 4,  y: -46 },
      right: { x: -4, y: -46 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -56 },
      left:  { x: -48, y: -46 },
      right: { x: 48,  y: -46 }
    },
    // Khai báo muzzleAnchor chính xác ngay vòm hàm phun lửa để game.js bắn kỹ năng Boss (cầu lửa / hơi thở dung nham)
    muzzleAnchor: {
      down:  { x: 0,   y: -32 },
      up:    { x: 0,   y: -62 },
      left:  { x: -54, y: -46 },
      right: { x: 54,  y: -46 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isPulse = frameName === 'idle_b';
      const isStepA = frameName === 'walk_a';
      const isStepB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isSide = dir === 'left' || dir === 'right';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: isPulse,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isPulse ? 1 : ((isStepA || isStepB) ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: isStepA ? (isSide ? -4 : -3) : isStepB ? (isSide ? 4 : 3) : (isAtk && isSide ? -2 : 0),
        legB: isStepA ? (isSide ? 4 : 3) : isStepB ? (isSide ? -4 : -3) : (isAtk && isSide ? 2 : 0),
        tailSeg0: isStepA ? -1 : isStepB ? 1 : 0,
        tailSeg1: isStepA ? -1 : isStepB ? 1 : 0
      };
      renderBossIgnisRexPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với vương miện 4 sừng rực lửa, đuôi lửa quẫy lệch pha & phun hỏa diệm 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const isSide = tf.dir === 'left' || tf.dir === 'right';
      const l0 = limbs[0] || { x: 0, y: 0 };
      const l1 = limbs[1] || { x: -l0.x, y: -l0.y };
      const t0 = tailSegs[0] || { dx: 0, dy: 0 };
      const t1 = tailSegs[1] || { dx: t0.dx, dy: t0.dy };

      const pose = {
        isKO: tf.isKO || tf.isCorpse,
        isBlink: !!(org.blink && org.blink.isBlinking),
        isAtk: tf.isAttacking,
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        legA: isSide ? (l0.x * 1.8) : (l0.y * 1.5),
        legB: isSide ? (l1.x * 1.8) : (l1.y * 1.5),
        tailSeg0: isSide ? (t0.dy * 1.1) : (t0.dx * 1.1),
        tailSeg1: isSide ? (t1.dy * 1.2) : (t1.dx * 1.2)
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderBossIgnisRexPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[BOSS_IGNIS_REX_MODEL.id] = BOSS_IGNIS_REX_MODEL;
})();



