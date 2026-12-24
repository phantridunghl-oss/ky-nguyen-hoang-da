/**
 * Đường dẫn lưu file: data/models/model_boss_arachne.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #46 (Mở màn Đợt 10 — 5 Siêu Boss Huyền Thoại)
 * Siêu Boss: Nữ Hoàng Độc Tơ Arachne (id: 'boss_arachne') — Hệ Cạn | Siêu Boss Đầm Lầy (Nguyên tố Độc Poison)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 64x64 (Siêu Boss Huyền Thoại, displayW/H = 112x112),
 *   weightClass 'colossal', limbCount 8 (8 chân nhện gai góc bước xen kẽ), Pre-baked Sheet (6 frame) + drawLive qua
 *   Offscreen Canvas 64x64 tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur).
 * - Giải phẫu đặc trưng: Bụng Nhện Chúa khổng lồ mang hoa văn đồng hồ cát & túi nọc dạ quang xanh axit (#8aff42,
 *   +15% điểm nhấn), 8 chân nhện khớp dài bọc giáp kitin tím hoàng gia 3 sắc độ thể tích (#59236e, viền tím rực #9a4ec2)
 *   có đốt gối phát sáng, 4 chân bên xa tối hơn ~20% tạo chiều sâu 2.5D, vương miện 3 gai kitin, cụm 6 mắt độc dạ quang
 *   xếp tầng có phản quang 1px và cặp răng nanh khổng lồ nhỏ giọt axit (#d9f7c8).
 * - Chuyển động sinh học Siêu Boss: Bước 8 chân nhện đan xen bám đất (gait.limbs), nhịp phập phồng túi nọc bụng độc
 *   (breath.ribShiftY), chớp cụm 6 mắt khi blink (idle_b), đảo đầu săn mồi (glance), đòn NHỔM CHÂN PHUN ĐỘC TƠ 3 pha
 *   (Anticipation: nhổm cao cặp chân trước & bơm căng túi nọc -> Strike: tách toạc cặp nanh phóng chùm axit trắng-xanh
 *   sắc nét ngay muzzleAnchor -> Recoil), hitFlash, KO (quỵ sụp co quắp 8 chân, bụng xẹp, 6 mắt tắt) & xác Boss (isCorpse).
 * - Giữ trọn vẹn touchRadius (68px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Siêu Boss Nữ Hoàng Độc Tơ Arachne HD Pixel Art 2.5D vào cell 64x64
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderBossArachnePose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const chitinTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const violet = '#9a4ec2';
    const venom = pal.accent || '#8aff42';
    const venomD = pal.accentDark || farColor(venom, 0.30);
    const core = '#ffffff';
    const fang = '#d9f7c8';

    const isKO = !!pose.isKO;
    const isPulse = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const bobY = Math.round(pose.breathY || 0);
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const sA = Math.round(pose.legA || 0);
    const sB = Math.round(pose.legB || 0);

    const spitPhase = isAtk && str > 0.18;
    const chargePhase = isAtk && (ant > 0.15 || spitPhase);
    const sacCore = (chargePhase || isPulse) ? core : venom;

    // ========= 1. TRẠNG THÁI BẠI TRẬN / GỤC NGÃ (KO_DOWN) =========
    // Quỵ sụp co quắp 8 chân chổng nhẹ, bụng độc nghiêng xẹp, 6 mắt & túi nọc tắt mờ
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Bụng nhện chúa đổ xẹp bên trái
      drawVEllipse(ctx, 20, 35, 12, 9, chitinTones, { rimTop: true });
      px(ctx, 13, 30, 12, 8, '#365429');
      px(ctx, 16, 32, 6, 4, '#24381c');

      // 4 cặp chân co quắp gập lên xuống bất động (chân xa tối ~20%)
      drawVRect(ctx, 10, 44, 5, 10, chitinTones, { far: true, rimTop: false });
      drawVRect(ctx, 17, 45, 5, 11, chitinTones, { rimTop: false });
      drawVRect(ctx, 25, 45, 5, 11, chitinTones, { rimTop: false });
      drawVRect(ctx, 33, 44, 5, 10, chitinTones, { far: true, rimTop: false });

      drawVRect(ctx, 18, 20, 4, 8, chitinTones, { far: true, rimTop: false });
      drawVRect(ctx, 27, 19, 4, 9, chitinTones, { rimTop: true });
      drawVRect(ctx, 36, 21, 4, 9, chitinTones, { rimTop: true });

      // Đầu ngực & cặp nanh rũ xuống bên phải, 6 mắt tắt tối
      drawVRect(ctx, 30, 32, 16, 13, chitinTones, { rimTop: true });
      px(ctx, 33, 30, 10, 4, chitinTones.midShadow);
      px(ctx, 40, 36, 5, 3, '#1e1624');
      px(ctx, 45, 39, 7, 5, chitinTones.deep);
      px(ctx, 49, 42, 4, 3, '#72826c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const headX = Math.round(glanceX * 0.9);
      const rearLift = Math.round(-ant * 6.5 - str * 5.5 + rec * 1.5);
      const lungeY = Math.round(-ant * 1.2 + str * 2.4 - rec * 0.6);

      // BỤNG NHỆN CHÚA KHỔNG LỒ VỒNG CAO PHÍA SAU (+15% ĐIỂM NHẤN)
      drawVEllipse(ctx, 32, 15 + bobY, 14, 11, chitinTones, { rimTop: true });
      // Hoa văn đồng hồ cát & túi nọc phát sáng rực trên đỉnh bụng
      px(ctx, 26, 8 + bobY, 12, 5, venom);
      px(ctx, 29, 13 + bobY, 6, 4, venom);
      px(ctx, 27, 17 + bobY, 10, 4, venomD);
      px(ctx, 29, 9 + bobY, 6, 3, sacCore);
      px(ctx, 20, 14 + bobY, 4, 5, venom);
      px(ctx, 40, 14 + bobY, 4, 5, venom);

      // 8 CHÂN NHỆN GAI GÓC KHỚP DÀI XÒE RỘNG 2 BÊN (giữ biên [2..62])
      // Cặp 4 (sau cùng — tối ~20%)
      drawVRect(ctx, 6,  14 + bobY + sA, 14, 4, chitinTones, { far: true, rimTop: false });
      drawVRect(ctx, 3,  17 + bobY + sA, 4, 15, chitinTones, { far: true, rimTop: false });
      drawVRect(ctx, 44, 14 + bobY + sB, 14, 4, chitinTones, { far: true, rimTop: false });
      drawVRect(ctx, 57, 17 + bobY + sB, 4, 15, chitinTones, { far: true, rimTop: false });

      // Cặp 3 (giữa sau — tối ~20%)
      drawVRect(ctx, 6,  23 + bobY + sB, 14, 4, chitinTones, { far: true, rimTop: true });
      drawVRect(ctx, 2,  26 + bobY + sB, 5, 16, chitinTones, { far: true, rimTop: false });
      px(ctx, 5,  24 + bobY + sB, 2, 2, venom);
      drawVRect(ctx, 44, 23 + bobY + sA, 14, 4, chitinTones, { far: true, rimTop: true });
      drawVRect(ctx, 57, 26 + bobY + sA, 5, 16, chitinTones, { far: true, rimTop: false });
      px(ctx, 57, 24 + bobY + sA, 2, 2, venom);

      // Cặp 2 (giữa trước)
      drawVRect(ctx, 9,  30 + bobY + sA, 13, 4, chitinTones, { rimTop: true });
      drawVRect(ctx, 5,  33 + bobY + sA, 5, 18, chitinTones, { rimTop: true });
      px(ctx, 7,  32 + bobY + sA, 2, 2, venom);
      px(ctx, 6,  49 + bobY + sA, 3, 4, violet);
      drawVRect(ctx, 42, 30 + bobY + sB, 13, 4, chitinTones, { rimTop: true });
      drawVRect(ctx, 54, 33 + bobY + sB, 5, 18, chitinTones, { rimTop: true });
      px(ctx, 55, 32 + bobY + sB, 2, 2, venom);
      px(ctx, 55, 49 + bobY + sB, 3, 4, violet);

      // Cặp 1 (chân trước chiến đấu — nhổm cao đe dọa khi attack)
      drawVRect(ctx, 13, 35 + bobY + sB + rearLift, 11, 5, chitinTones, { rimTop: true });
      drawVRect(ctx, 10, 39 + bobY + sB + rearLift, 5, 17, chitinTones, { rimTop: true });
      px(ctx, 11, 38 + bobY + sB + rearLift, 3, 2, venom);
      px(ctx, 11, 53 + bobY + sB + rearLift, 3, 5, chargePhase ? venom : fang);

      drawVRect(ctx, 40, 35 + bobY + sA + rearLift, 11, 5, chitinTones, { rimTop: true });
      drawVRect(ctx, 49, 39 + bobY + sA + rearLift, 5, 17, chitinTones, { rimTop: true });
      px(ctx, 50, 38 + bobY + sA + rearLift, 3, 2, venom);
      px(ctx, 50, 53 + bobY + sA + rearLift, 3, 5, chargePhase ? venom : fang);

      // ĐẦU NGỰC GIÁP KITIN 2.5D & VƯƠNG MIỆN 3 GAI NỮ HOÀNG
      const hy = 22 + bobY + lungeY + Math.round(glanceY * 0.4);
      drawVRect(ctx, 20 + headX, hy, 24, 18, chitinTones, { rimTop: true });
      px(ctx, 23 + headX, hy - 4, 3, 5, violet);
      px(ctx, 30 + headX, hy - 6, 4, 7, violet);
      px(ctx, 31 + headX, hy - 5, 2, 3, chargePhase ? core : venom);
      px(ctx, 38 + headX, hy - 4, 3, 5, violet);

      // CỤM 6 MẮT ĐỘC DẠ QUANG XẾP TẦNG + PHẢN QUANG 1PX
      px(ctx, 22 + headX, hy + 5, 20, 7, chitinTones.deep);
      const eyeH = isPulse ? 2 : 4;
      px(ctx, 26 + headX, hy + 7, 4, eyeH, venom); px(ctx, 27 + headX, hy + 8, 2, 1, core);
      px(ctx, 34 + headX, hy + 7, 4, eyeH, venom); px(ctx, 35 + headX, hy + 8, 2, 1, core);
      px(ctx, 22 + headX, hy + 6, 3, 2, venom);
      px(ctx, 23 + headX, hy + 9, 2, 2, venomD);
      px(ctx, 39 + headX, hy + 6, 3, 2, venom);
      px(ctx, 39 + headX, hy + 9, 2, 2, venomD);

      // CẶP RĂNG NANH KHỔNG LỒ NHỎ GIỌT AXIT & KHOANG PHUN ĐỘC
      const fangSpread = Math.round(ant * 2 + str * 3.5);
      drawVRect(ctx, 23 - fangSpread + headX, hy + 15, 7, 9, chitinTones, { far: true, rimTop: false });
      px(ctx, 24 - fangSpread + headX, hy + 21, 5, 6, fang);
      px(ctx, 25 - fangSpread + headX, hy + 25, 3, 3, venom);

      drawVRect(ctx, 34 + fangSpread + headX, hy + 15, 7, 9, chitinTones, { far: true, rimTop: false });
      px(ctx, 35 + fangSpread + headX, hy + 21, 5, 6, fang);
      px(ctx, 36 + fangSpread + headX, hy + 25, 3, 3, venom);

      if (chargePhase) {
        px(ctx, 28 + headX, hy + 16, 8, 8, venom);
        px(ctx, 30 + headX, hy + 18, 4, 5, spitPhase ? core : venom);
        if (spitPhase) {
          px(ctx, 29 + headX, hy + 25, 6, 3, venom);
        }
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const headX = Math.round(glanceX * 0.7);

      // Cặp nanh độc & vương miện gai nhô lên phía trước
      px(ctx, 24 + headX, 7 + bobY, 5, 7, fang);
      px(ctx, 35 + headX, 7 + bobY, 5, 7, fang);
      if (spitPhase) {
        px(ctx, 29 + headX, Math.max(1, 3 + bobY), 6, 6, venom);
        px(ctx, 30 + headX, Math.max(2, 4 + bobY), 4, 4, core);
      }
      drawVRect(ctx, 21 + headX, 13 + bobY, 22, 13, chitinTones, { rimTop: true });
      px(ctx, 30 + headX, 10 + bobY, 4, 5, violet);

      // 8 chân nhện xòe rộng đối xứng
      drawVRect(ctx, 8,  13 + bobY + sA, 14, 4, chitinTones, { rimTop: true });
      drawVRect(ctx, 5,  16 + bobY + sA, 5, 14, chitinTones, { rimTop: true });
      drawVRect(ctx, 42, 13 + bobY + sB, 14, 4, chitinTones, { rimTop: true });
      drawVRect(ctx, 54, 16 + bobY + sB, 5, 14, chitinTones, { rimTop: true });

      drawVRect(ctx, 5,  24 + bobY + sB, 15, 4, chitinTones, { far: true, rimTop: true });
      drawVRect(ctx, 2,  27 + bobY + sB, 5, 15, chitinTones, { far: true, rimTop: false });
      drawVRect(ctx, 44, 24 + bobY + sA, 15, 4, chitinTones, { far: true, rimTop: true });
      drawVRect(ctx, 57, 27 + bobY + sA, 5, 15, chitinTones, { far: true, rimTop: false });

      drawVRect(ctx, 6,  34 + bobY + sA, 14, 4, chitinTones, { rimTop: true });
      drawVRect(ctx, 4,  37 + bobY + sA, 5, 16, chitinTones, { rimTop: true });
      px(ctx, 6,  35 + bobY + sA, 2, 2, venom);
      drawVRect(ctx, 44, 34 + bobY + sB, 14, 4, chitinTones, { rimTop: true });
      drawVRect(ctx, 55, 37 + bobY + sB, 5, 16, chitinTones, { rimTop: true });
      px(ctx, 56, 35 + bobY + sB, 2, 2, venom);

      drawVRect(ctx, 11, 42 + bobY + sB, 11, 4, chitinTones, { far: true, rimTop: false });
      drawVRect(ctx, 9,  45 + bobY + sB, 5, 13, chitinTones, { far: true, rimTop: false });
      drawVRect(ctx, 42, 42 + bobY + sA, 11, 4, chitinTones, { far: true, rimTop: false });
      drawVRect(ctx, 50, 45 + bobY + sA, 5, 13, chitinTones, { far: true, rimTop: false });

      // BỤNG NHỆN CHÚA KHỔNG LỒ PHÍA TRƯỚC MẶT NHÌN (ĐỒNG HỒ CÁT ĐỘC RỰC RỠ)
      drawVEllipse(ctx, 32, 35 + bobY, 16, 15, chitinTones, { rimTop: true });
      px(ctx, 25, 27 + bobY, 14, 6, venom);
      px(ctx, 29, 33 + bobY, 6, 4, venom);
      px(ctx, 25, 37 + bobY, 14, 6, venom);
      px(ctx, 28, 28 + bobY, 8, 3, sacCore);
      px(ctx, 28, 38 + bobY, 8, 3, sacCore);
      // Gai nhả tơ ở cuối bụng
      drawVRect(ctx, 28, 50 + bobY, 8, 5, chitinTones, { far: true, rimTop: false });
      px(ctx, 30, 52 + bobY, 4, 3, venom);
      return;
    }

    // ========= 4. HƯỚNG NGANG (LEFT NATIVE & RIGHT MIRRORED) =========
    if (dir === 'right') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const atkX = Math.round(ant * 1.5 - str * 2.5 + rec * 0.8);
    const frontLift = Math.round(-ant * 7 - str * 6.5 + rec * 1.5);
    const headPitch = Math.round(glanceY * 0.4);

    // 1) 4 CHÂN BÊN XA (tối hơn ~20% tạo chiều sâu 2.5D rõ rệt — giữ biên [2..62])
    drawVRect(ctx, 43 + sB, 29 + bobY, 5, 24, chitinTones, { far: true, rimTop: false });
    drawVRect(ctx, 35 + sA, 32 + bobY, 5, 23, chitinTones, { far: true, rimTop: false });
    drawVRect(ctx, 26 + sB, 34 + bobY, 5, 21, chitinTones, { far: true, rimTop: false });
    drawVRect(ctx, 17 + sA, 34 + bobY, 5, 20, chitinTones, { far: true, rimTop: false });

    // 2) BỤNG NHỆN CHÚA KHỔNG LỒ VỒNG CAO PHÍA SAU BÊN PHẢI (+15% ĐIỂM NHẤN)
    drawVEllipse(ctx, 45, 22 + bobY, 13.5, 12.5, chitinTones, { rimTop: true });
    px(ctx, 38, 17 + bobY, 14, 6, venom);
    px(ctx, 41, 18 + bobY, 8, 3, sacCore);
    px(ctx, 42, 25 + bobY, 11, 4, venomD);
    drawVRect(ctx, 55, 26 + bobY, 5, 6, chitinTones, { far: true, rimTop: false });
    px(ctx, 57, 28 + bobY, 3, 2, venom);

    // 3) ĐẦU NGỰC GIÁP KITIN & VƯƠNG MIỆN 3 GAI NỮ HOÀNG HƯỚNG TRÁI
    const hx = Math.max(2, 6 + atkX) - 6;
    const hy = bobY + headPitch;
    drawVRect(ctx, 15 + hx, 23 + hy, 20, 15, chitinTones, { rimTop: true });
    px(ctx, 18 + hx, 17 + hy, 4, 7, violet);
    px(ctx, 23 + hx, 15 + hy, 4, 9, violet);
    px(ctx, 24 + hx, 16 + hy, 2, 4, chargePhase ? core : venom);
    px(ctx, 28 + hx, 18 + hy, 4, 6, chitinTones.midShadow);

    // 4) Cụm mắt độc dạ quang xếp tầng mặt bên + phản quang 1px
    px(ctx, 13 + hx, 27 + hy, 9, 6, chitinTones.deep);
    px(ctx, 14 + hx, 28 + hy, 4, isPulse ? 2 : 3, venom);
    px(ctx, 15 + hx, 29 + hy, 2, 1, core);
    px(ctx, 19 + hx, 27 + hy, 3, 2, venom);
    px(ctx, 18 + hx, 30 + hy, 3, 2, venomD);

    // 5) Cặp răng nanh khổng lồ nhỏ giọt axit hướng TRÁI (giữ x >= 2 cho outline 1px)
    const fangLift = Math.round(-ant * 1.5 - str * 2.5);
    drawVRect(ctx, 9 + hx, 31 + hy + fangLift, 8, 7, chitinTones, { far: true, rimTop: false });
    px(ctx, 6 + hx, 35 + hy + fangLift, 6, 7, fang);
    px(ctx, 6 + hx, 40 + hy + fangLift, 3, 4, venom);
    if (spitPhase) {
      // Khoang phun độc & tia axit sắc nét ngay muzzleAnchor (0% shadowBlur)
      px(ctx, 4, 33 + hy, 6, 5, venom);
      px(ctx, 2, 34 + hy, 5, 3, core);
      px(ctx, 3, 39 + hy, 3, 3, venom);
    }

    // 6) 4 CHÂN BÊN GẦN GAI GÓC KHỚP DÀI SÁNG RÕ CÓ ĐỐT GỐI PHÁT SÁNG
    // Chân sau gần (4)
    drawVRect(ctx, 44, 28 + bobY, 11, 5, chitinTones, { rimTop: true });
    drawVRect(ctx, 52 + sA, 31 + bobY, 5, 25, chitinTones, { rimTop: true });
    px(ctx, 52 + sA, 30 + bobY, 3, 3, venom);
    px(ctx, 54 + sA, 53 + bobY, 3, 5, violet);

    // Chân giữa sau gần (3)
    drawVRect(ctx, 34, 31 + bobY, 10, 5, chitinTones, { rimTop: true });
    drawVRect(ctx, 40 + sB, 34 + bobY, 5, 23, chitinTones, { rimTop: true });
    px(ctx, 40 + sB, 33 + bobY, 3, 3, venom);
    px(ctx, 41 + sB, 54 + bobY, 3, 5, violet);

    // Chân giữa trước gần (2)
    drawVRect(ctx, 24, 33 + bobY, 9, 5, chitinTones, { rimTop: true });
    drawVRect(ctx, 24 + sA, 36 + bobY, 5, 21, chitinTones, { rimTop: true });
    px(ctx, 25 + sA, 35 + bobY, 3, 3, venom);
    px(ctx, 23 + sA, 54 + bobY, 3, 5, violet);

    // Chân trước gần (1 — nhổm cao vươn tới trước đe dọa khi attack)
    drawVRect(ctx, 14 + hx, 34 + bobY + frontLift, 9, 5, chitinTones, { rimTop: true });
    drawVRect(ctx, 10 + hx + sB, 37 + bobY + frontLift, 5, 19, chitinTones, { rimTop: true });
    px(ctx, 11 + hx + sB, 36 + bobY + frontLift, 3, 3, venom);
    px(ctx, 8  + hx + sB, 52 + bobY + frontLift, 4, 5, chargePhase ? venom : fang);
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

  const BOSS_ARACHNE_MODEL = {
    id: 'boss_arachne',
    name: 'Nữ Hoàng Độc Tơ Arachne',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 8,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 112,
    displayH: 112,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Siêu Boss thân rộng 8 chân dài, bán kính chạm lớn ~24%)
    touchRadius: 68,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.45,
    tailOverlayRatio: 0.44,

    // Điểm neo chuẩn 4 hướng cho Boss (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -42 },
      up:    { x: 0,   y: -56 },
      left:  { x: -34, y: -40 },
      right: { x: 34,  y: -40 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -52 },
      up:    { x: 0,  y: -52 },
      left:  { x: 4,  y: -52 },
      right: { x: -4, y: -52 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -52 },
      up:    { x: 0,  y: -52 },
      left:  { x: 4,  y: -52 },
      right: { x: -4, y: -52 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -62 },
      left:  { x: -44, y: -33 },
      right: { x: 44,  y: -33 }
    },
    // Khai báo muzzleAnchor chính xác ngay khe cặp nanh độc để game.js bắn kỹ năng Boss (cầu độc / lưới tơ)
    muzzleAnchor: {
      down:  { x: 0,   y: -19 },
      up:    { x: 0,   y: -67 },
      left:  { x: -49, y: -33 },
      right: { x: 49,  y: -33 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isPulse = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: isPulse,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isPulse ? 1 : ((isWalkA || isWalkB) ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: isWalkA ? -3 : isWalkB ? 3 : 0,
        legB: isWalkA ? 3 : isWalkB ? -3 : 0
      };
      renderBossArachnePose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với 8 chân nhện gai góc, bụng độc phập phồng & phun axit 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const isSide = tf.dir === 'left' || tf.dir === 'right';
      const l0 = limbs[0] || { x: 0, y: 0 };
      const l1 = limbs[1] || { x: -l0.x, y: -l0.y };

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
        legA: isSide ? (l0.x * 1.5) : (l0.y * 1.5),
        legB: isSide ? (l1.x * 1.5) : (l1.y * 1.5)
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderBossArachnePose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[BOSS_ARACHNE_MODEL.id] = BOSS_ARACHNE_MODEL;
})();



