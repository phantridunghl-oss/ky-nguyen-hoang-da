/**
 * Đường dẫn lưu file: data/models/model_aether_rex.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #45 (Chốt Đợt 9 — Quân Đoàn Cơ Khí Mecha Đỉnh Cao)
 * Loài: Aether-Rex (id: 'aether_rex') — Hệ Cạn | Tier 3 Mecha Apex (⚙ Hack EMP, Bạo Chúa Cơ Khí Pháo Laser RANGED)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 56x56 (Tier 3 Mecha King Apex), weightClass 'heavy',
 *   limbCount 2 (cặp đùi piston hạng nặng + đôi tay 2 vuốt tí hon), Pre-baked Sheet (6 frame) + drawLive qua
 *   Offscreen Canvas 56x56 tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur).
 * - Giải phẫu đặc trưng: Hộp sọ Bạo Chúa cơ khí vuông dày cỡ đại (+15% điểm nhấn) gắn kính visor chiến thuật hồng tím
 *   (#ff52e5) có phản quang 1px & cảm biến mũi xanh băng (#38ebff), pháo Laser Aether hạng nặng gắn vai/lưng (laserCannon)
 *   có ray thép tụ sáng (#a5bfd9), lò phản ứng ngực Aether, hàng gai tản nhiệt lưng phát sáng, thân giáp titan xanh navy
 *   3 sắc độ thể tích (#354966), đùi piston bên xa tối hơn ~20% tạo chiều sâu 2.5D và đuôi cơ khí nặng cân bằng.
 * - Chuyển động cơ khí sống động: Bước 2 chân piston hạng nặng bám đất (gait.limbs), đuôi cơ khí phân đốt nhún lệch pha
 *   (tailSegments), nhịp tụ năng lượng lò phản ứng ngực (breath.ribShiftY), quét kính visor khi blink (idle_b), đảo đầu
 *   khóa mục tiêu (glance), đòn PHÁO LASER AETHER & HÀM THỦY LỰC 3 pha (Anticipation: gồng đùi nạp lõi lò phản ứng &
 *   mạch pháo vai -> Strike: chúi thân há ngoác hàm thủy lực phóng chùm tia laser trắng-hồng ngay muzzleAnchor & đầu nòng
 *   pháo vai -> Recoil), hitFlash, KO (đổ nghiêng sập nguồn EMP tắt pháo laser, lò ngực, gai lưng & visor) & xác máy (isCorpse).
 * - Giữ trọn vẹn touchRadius (54px), headAnchor, spineAnchor/saddleAnchor (khóa yên buồng lái), mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 56x56 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 56;
  const CELL_H = 56;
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
   * Dựng hình giải phẫu Aether-Rex HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderAetherRexPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const hullTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const elemId = pal.elemId || null;
    const neon = !elemId ? (pal.accent || '#ff52e5')
      : elemId === 'fire' ? '#ff8b3d'
      : elemId === 'ice' ? '#7ef6ff'
      : elemId === 'electric' ? '#fff459'
      : elemId === 'shadow' ? '#cf7aff'
      : (pal.accent || '#ff52e5');
    const neonD = !elemId ? (pal.accentDark || farColor(neon, 0.28)) : farColor(neon, 0.28);
    const steel = '#a5bfd9';
    const core = '#ffffff';
    const ventCyan = '#38ebff';

    const isKO = !!pose.isKO;
    const isScan = !!pose.isBlink;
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

    const firePhase = isAtk && str > 0.18;
    const chargePhase = isAtk && (ant > 0.15 || firePhase);

    // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
    // Đổ nghiêng thân giáp nặng, nòng pháo laser, lò phản ứng ngực, gai lưng & kính visor tắt tối
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Đuôi giáp nặng duỗi bên trái
      drawVRect(ctx, 2, 36, 13, 5, hullTones, { far: true, rimTop: false });
      px(ctx, 5, 35, 8, 2, hullTones.midShadow);

      // Hàng gai tản nhiệt lưng & pháo laser tắt nguồn
      px(ctx, 17, 24, 3, 4, '#243140');
      px(ctx, 22, 23, 3, 5, '#243140');
      drawVRect(ctx, 27, 21, 11, 5, hullTones, { far: true, rimTop: false });
      px(ctx, 35, 22, 5, 2, '#1d2733');

      // Thân giáp Bạo Chúa đổ nghiêng & cặp đùi piston gập rũ (đùi xa tối ~20%)
      drawVRect(ctx, 13, 28, 23, 14, hullTones, { rimTop: true });
      drawVRect(ctx, 16, 41, 8, 7, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 26, 41, 8, 7, hullTones, { rimTop: true });
      px(ctx, 27, 46, 7, 2, steel);
      drawVRect(ctx, 34, 37, 5, 3, hullTones, { far: true, rimTop: false });

      // Hộp sọ Bạo Chúa vuông dày lớn & kính visor tắt tối bên phải
      drawVRect(ctx, 35, 27, 15, 12, hullTones, { rimTop: true });
      px(ctx, 37, 27, 11, 3, steel);
      px(ctx, 41, 29, 5, 2, '#17202b');
      px(ctx, 42, 34, 8, 3, hullTones.deep);
      px(ctx, 43, 34, 2, 2, steel);
      px(ctx, 47, 34, 2, 2, steel);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const headX = Math.round(glanceX * 0.8);
      const lungeY = Math.round(-ant * 1.0 + str * 2.4 - rec * 0.7);

      // HÀNG GAI TẢN NHIỆT LƯNG & 2 Ụ PHÁO LASER AETHER GẮN VAI HƯỚNG THẲNG VỀ TRƯỚC
      drawVRect(ctx, 26, 4 + bobY, 4, 7, hullTones, { far: true, rimTop: true });
      px(ctx, 27, 5 + bobY, 2, 5, chargePhase ? core : neon);

      drawVRect(ctx, 12, 11 + bobY, 6, 9, hullTones, { far: true, rimTop: true });
      px(ctx, 13, 12 + bobY, 4, 6, steel);
      px(ctx, 14, 15 + bobY, 2, 4, chargePhase ? core : neon);

      drawVRect(ctx, 38, 11 + bobY, 6, 9, hullTones, { far: true, rimTop: true });
      px(ctx, 39, 12 + bobY, 4, 6, steel);
      px(ctx, 40, 15 + bobY, 2, 4, chargePhase ? core : neon);

      // Thân giáp đồ sộ 2.5D & LÒ PHẢN ỨNG AETHER Ở NGỰC
      drawVEllipse(ctx, 28, 28 + bobY, 12, 10, hullTones, { rimTop: true });
      px(ctx, 22, 27 + bobY, 12, 8, hullTones.midShadow);
      px(ctx, 24, 29 + bobY, 8, 4, neon);
      px(ctx, 26, 30 + bobY, 4, 2, (chargePhase || isScan) ? core : neon);

      // Cặp tay trước 2 vuốt cơ khí tí hon kinh điển
      drawVRect(ctx, 14, 29 + bobY, 5, 5, hullTones, { far: true, rimTop: true });
      px(ctx, 13, 33 + bobY, 4, 3, steel);
      drawVRect(ctx, 37, 29 + bobY, 5, 5, hullTones, { far: true, rimTop: true });
      px(ctx, 39, 33 + bobY, 4, 3, steel);

      // Cặp đùi piston hạng nặng & 3 móng thép khổng lồ
      drawVRect(ctx, 14, 35 + bobY + lY, 9, 15, hullTones, { rimTop: true });
      px(ctx, 15, 36 + bobY + lY, 7, 4, steel);
      px(ctx, 17, 41 + bobY + lY, 3, 5, neonD);
      px(ctx, 13, 48 + bobY + lY, 10, 3, hullTones.deep);
      px(ctx, 14, 49 + bobY + lY, 2, 2, steel);
      px(ctx, 20, 49 + bobY + lY, 2, 2, steel);

      drawVRect(ctx, 33, 35 + bobY + rY, 9, 15, hullTones, { rimTop: true });
      px(ctx, 34, 36 + bobY + rY, 7, 4, steel);
      px(ctx, 36, 41 + bobY + rY, 3, 5, neonD);
      px(ctx, 33, 48 + bobY + rY, 10, 3, hullTones.deep);
      px(ctx, 34, 49 + bobY + rY, 2, 2, steel);
      px(ctx, 40, 49 + bobY + rY, 2, 2, steel);

      // HỘP SỌ BẠO CHÚA CƠ KHÍ VUÔNG DÀY KHỔNG LỒ (+15% ĐIỂM NHẤN)
      const hy = 9 + bobY + lungeY + Math.round(glanceY * 0.4);
      drawVRect(ctx, 17 + headX, hy, 22, 14, hullTones, { rimTop: true });
      px(ctx, 19 + headX, hy, 18, 3, steel);
      px(ctx, 17 + headX, hy + 2, 6, 3, hullTones.rimHighlight);
      px(ctx, 33 + headX, hy + 2, 6, 3, hullTones.rimHighlight);
      px(ctx, 27 + headX, hy + 2, 2, 2, chargePhase ? core : ventCyan);

      // Kính mắt visor hồng tím chiến thuật sắc lạnh + phản quang 1px
      px(ctx, 18 + headX, hy + 5, 7, 3, hullTones.deep);
      px(ctx, 19 + headX, hy + 6, 5, isScan ? 1 : 2, neon);
      px(ctx, 20 + headX, hy + 6, 2, 1, core);
      px(ctx, 31 + headX, hy + 5, 7, 3, hullTones.deep);
      px(ctx, 32 + headX, hy + 6, 5, isScan ? 1 : 2, neon);
      px(ctx, 34 + headX, hy + 6, 2, 1, core);

      // Bộ hàm nghiền thép tích hợp nòng phóng Laser Aether
      const jawOpen = Math.round(2 + (isScan ? 1 : 0) + ant * 3 + str * 5 - rec * 1);
      px(ctx, 19 + headX, hy + 12, 18, 3 + jawOpen, hullTones.deep);
      if (chargePhase) {
        px(ctx, 22 + headX, hy + 13, 12, 5, neon);
        px(ctx, 25 + headX, hy + 14, 6, 4, firePhase ? core : neon);
      }
      if (firePhase) {
        // Chớp tụ năng lượng đầu 2 nòng pháo vai (0% shadowBlur)
        px(ctx, 13, 18 + bobY, 4, 3, core);
        px(ctx, 39, 18 + bobY, 4, 3, core);
      }
      // Răng cưa titan trên & hàm dưới
      px(ctx, 20 + headX, hy + 12, 2, 3, core);
      px(ctx, 24 + headX, hy + 12, 2, 3, steel);
      px(ctx, 30 + headX, hy + 12, 2, 3, steel);
      px(ctx, 34 + headX, hy + 12, 2, 3, core);
      drawVRect(ctx, 20 + headX, hy + 14 + jawOpen, 16, 4, hullTones, { far: true, rimTop: false });
      px(ctx, 22 + headX, hy + 15 + jawOpen, 12, 2, hullTones.base);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const headX = Math.round(glanceX * 0.7);
      const tailSway = Math.round(tailSeg0 * 1.4 + tailSeg1 * 1.6);

      // Đỉnh hộp sọ Bạo Chúa phía trên & lóe tia laser khi attack
      drawVRect(ctx, 19 + headX, 7 + bobY, 18, 11, hullTones, { rimTop: true });
      px(ctx, 21 + headX, 7 + bobY, 14, 3, steel);
      if (firePhase) {
        px(ctx, 24 + headX, Math.max(1, 3 + bobY), 8, 4, neon);
        px(ctx, 26 + headX, Math.max(1, 3 + bobY), 4, 3, core);
      }

      // 2 ụ pháo Laser Aether gắn vai hướng lên trên
      drawVRect(ctx, 12, 12 + bobY, 6, 10, hullTones, { far: true, rimTop: true });
      px(ctx, 13, 9 + bobY, 4, 5, steel);
      px(ctx, 14, 8 + bobY, 2, 3, chargePhase ? core : neon);

      drawVRect(ctx, 38, 12 + bobY, 6, 10, hullTones, { far: true, rimTop: true });
      px(ctx, 39, 9 + bobY, 4, 5, steel);
      px(ctx, 40, 8 + bobY, 2, 3, chargePhase ? core : neon);

      // Thân giáp lưng rộng 2.5D & sống lưng gắn gai tản nhiệt hồng tím
      drawVRect(ctx, 16, 17 + bobY, 24, 20, hullTones, { rimTop: true });
      px(ctx, 26, 16 + bobY, 4, 19, hullTones.midShadow);
      px(ctx, 27, 17 + bobY, 2, 5, chargePhase ? core : neon);
      px(ctx, 27, 24 + bobY, 2, 5, neon);
      px(ctx, 27, 31 + bobY, 2, 4, ventCyan);

      // Cặp đùi piston sau đồ sộ
      drawVRect(ctx, 14, 34 + bobY + lY, 9, 15, hullTones, { rimTop: true });
      px(ctx, 15, 35 + bobY + lY, 6, 3, steel);
      px(ctx, 13, 47 + bobY + lY, 10, 3, hullTones.deep);

      drawVRect(ctx, 33, 34 + bobY + rY, 9, 15, hullTones, { rimTop: true });
      px(ctx, 35, 35 + bobY + rY, 6, 3, steel);
      px(ctx, 33, 47 + bobY + rY, 10, 3, hullTones.deep);

      // Đuôi giáp nặng cân bằng ở giữa (đè lưng người cưỡi theo tailOverlayRatio)
      drawVRect(ctx, 24 + Math.round(tailSway * 0.5), 35 + bobY, 8, 9, hullTones, { far: true, rimTop: true });
      drawVRect(ctx, 25 + tailSway, 42 + bobY, 6, 10, hullTones, { rimTop: true });
      px(ctx, 27 + tailSway, 43 + bobY, 2, 8, neonD);
      return;
    }

    // ========= 4. HƯỚNG NGANG (LEFT NATIVE & RIGHT MIRRORED) =========
    if (dir === 'right') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const atkX = Math.round(ant * 1.4 - str * 2.4 + rec * 0.8);
    const strideA = Math.round(legA);
    const strideB = Math.round(legB);
    const tailWag0 = Math.round(tailSeg0 * 0.9);
    const tailWag1 = Math.round(tailSeg0 * 0.9 + tailSeg1 * 1.0);
    const headPitch = Math.round(glanceY * 0.4);

    // 1) Đùi piston bên xa (tối hơn ~20% tạo chiều sâu 2.5D rõ rệt)
    drawVRect(ctx, 27 + strideB, 34 + bobY, 8, 15, hullTones, { far: true, rimTop: false });
    px(ctx, 25 + strideB, 47 + bobY, 10, 3, '#17212c');

    // 2) Đuôi giáp nặng phân đốt giữ thăng bằng bên phải (giữ x <= 54 cho outline 1px)
    drawVRect(ctx, 37, 27 + bobY + tailWag0, 8, 8, hullTones, { far: true, rimTop: true });
    drawVRect(ctx, 43, 28 + bobY + Math.round((tailWag0 + tailWag1) * 0.5), 7, 6, hullTones, { rimTop: true });
    px(ctx, 49, 29 + bobY + tailWag1, 5, 4, steel);
    px(ctx, 40, 29 + bobY + tailWag0, 9, 2, neonD);

    // 3) Hàng gai tản nhiệt lưng phát sáng
    drawVRect(ctx, 29, 17 + bobY, 4, 5, hullTones, { far: true, rimTop: true });
    px(ctx, 30, 17 + bobY, 2, 4, chargePhase ? core : neon);
    drawVRect(ctx, 34, 19 + bobY, 4, 5, hullTones, { far: true, rimTop: true });
    px(ctx, 35, 19 + bobY, 2, 4, neon);

    // 4) THÂN GIÁP BẠO CHÚA HẠNG NẶNG 2.5D & LÒ PHẢN ỨNG NGỰC AETHER
    drawVEllipse(ctx, 29, 29 + bobY, 11, 8, hullTones, { rimTop: true });
    drawVRect(ctx, 22, 25 + bobY, 12, 7, hullTones, { far: true, rimTop: true });
    px(ctx, 23, 26 + bobY, 10, 2, steel);
    px(ctx, 24, 29 + bobY, 8, 2, chargePhase ? core : neon);
    px(ctx, 20, 26 + bobY, 2, 5, ventCyan);

    // 5) Cặp đùi piston gần cơ bắp đồ sộ & 3 móng thép
    drawVRect(ctx, 28 + strideA, 30 + bobY, 10, 19, hullTones, { rimTop: true });
    px(ctx, 29 + strideA, 31 + bobY, 7, 5, steel);
    px(ctx, 32 + strideA, 38 + bobY, 3, 6, neonD);
    px(ctx, 26 + strideA, 47 + bobY, 12, 3, hullTones.deep);
    px(ctx, 25 + strideA, 48 + bobY, 3, 2, steel);

    // 6) Cặp tay trước 2 vuốt cơ khí tí hon kinh điển
    drawVRect(ctx, 15, 29 + bobY, 6, 4, hullTones, { far: true, rimTop: true });
    px(ctx, 13, 32 + bobY, 4, 3, steel);
    px(ctx, 12, 33 + bobY, 2, 2, neon);

    // 7) PHÁO LASER AETHER HẠNG NẶNG GẮN VAI/LƯNG CHĨA THẲNG HƯỚNG TRÁI
    const hx = Math.max(2, 4 + atkX) - 4;
    const hy = bobY + headPitch;
    drawVRect(ctx, 18 + hx, 11 + bobY, 14, 7, hullTones, { far: true, rimTop: true });
    px(ctx, 20 + hx, 11 + bobY, 11, 3, steel);
    drawVRect(ctx, 11 + hx, 12 + bobY, 9, 5, hullTones, { rimTop: true });
    px(ctx, 12 + hx, 13 + bobY, 14, 2, chargePhase ? core : neon);
    if (firePhase) {
      px(ctx, Math.max(2, 8 + hx), 12 + bobY, 4, 4, core);
    }

    // 8) CỔ BỌC GIÁP VẠM VỠ & HỘP SỌ BẠO CHÚA VUÔNG DÀY KHỔNG LỒ (+15% ĐIỂM NHẤN)
    const jawDrop = Math.round((isScan ? 2 : 0) + ant * 2.5 + str * 6 - rec * 1);
    drawVRect(ctx, 15 + hx, 18 + hy, 8, 9, hullTones, { far: true, rimTop: true });
    px(ctx, 16 + hx, 19 + hy, 6, 4, hullTones.base);

    // Khối hộp sọ vuông dày hướng TRÁI (giữ x >= 2 cho outline 1px)
    drawVRect(ctx, 4 + hx, 15 + hy, 15, 9, hullTones, { rimTop: true });
    px(ctx, 5 + hx, 15 + hy, 13, 3, steel);
    // Kính mắt visor chiến thuật hồng tím rực sáng + phản quang 1px
    px(ctx, 10 + hx, 17 + hy, 6, 3, hullTones.deep);
    px(ctx, 10 + hx, 18 + hy, 5, isScan ? 1 : 2, neon);
    px(ctx, 11 + hx, 18 + hy, 2, 1, core);
    px(ctx, 6 + hx, 17 + hy, 2, 1, chargePhase ? core : ventCyan);

    // Khoang hàm nghiền thép tích hợp nòng phóng Laser Aether
    px(ctx, 5 + hx, 23 + hy, 12, 3 + jawDrop, hullTones.deep);
    if (chargePhase) {
      px(ctx, 7 + hx, 24 + hy, 7, 4, neon);
      px(ctx, 8 + hx, 25 + hy, 5, 2, firePhase ? core : neon);
    }
    if (firePhase) {
      // Tia lóe chùm laser Aether sắc nét ngay muzzleAnchor (0% shadowBlur)
      px(ctx, 1, 24 + hy, 4, 3, core);
      px(ctx, 2, 23 + hy, 3, 5, neon);
    }
    // Hàng răng cưa titan trên
    px(ctx, 5 + hx, 23 + hy, 2, 3, core);
    px(ctx, 8 + hx, 23 + hy, 2, 3, steel);
    px(ctx, 11 + hx, 23 + hy, 2, 3, core);
    px(ctx, 14 + hx, 23 + hy, 2, 2, steel);
    // Hàm dưới thủy lực & răng cưa dưới
    px(ctx, 6 + hx, 24 + hy + jawDrop, 2, 2, steel);
    px(ctx, 9 + hx, 24 + hy + jawDrop, 2, 2, core);
    px(ctx, 12 + hx, 24 + hy + jawDrop, 2, 2, steel);
    drawVRect(ctx, 6 + hx, 26 + hy + jawDrop, 11, 4, hullTones, { far: true, rimTop: false });
    px(ctx, 7 + hx, 27 + hy + jawDrop, 9, 2, hullTones.base);
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 56x56 tái sử dụng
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

    // Hit-flash trắng hoặc tint xác máy (isCorpse) sạch sắc nét không lem bóng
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

  const AETHER_REX_MODEL = {
    id: 'aether_rex',
    name: 'Aether-Rex',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 88,
    displayH: 88,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Bạo Chúa Cơ Khí đồ sộ nhất Đợt 9, bán kính chạm rộng ~24%)
    touchRadius: 54,

    // Tỷ lệ cắt Z-Order 4 hướng (hộp sọ vuông dày & 2 ụ pháo vai đè mũi yên hướng down, đuôi giáp đè lưng hướng up)
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -46 },
      up:    { x: 0,   y: -46 },
      left:  { x: -24, y: -43 },
      right: { x: 24,  y: -43 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -33 },
      up:    { x: 0,  y: -33 },
      left:  { x: 3,  y: -33 },
      right: { x: -3, y: -33 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -33 },
      up:    { x: 0,  y: -33 },
      left:  { x: 3,  y: -33 },
      right: { x: -3, y: -33 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -39 },
      left:  { x: -34, y: -32 },
      right: { x: 34,  y: -32 }
    },
    // Khai báo muzzleAnchor chính xác ngay đầu nòng pháo Laser Aether / cửa hàm cho game.js
    muzzleAnchor: {
      down:  { x: 0,   y: -22 },
      up:    { x: 0,   y: -43 },
      left:  { x: -38, y: -32 },
      right: { x: 38,  y: -32 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isScan = frameName === 'idle_b';
      const isStepA = frameName === 'walk_a';
      const isStepB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isSide = dir === 'left' || dir === 'right';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: isScan,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isScan ? 1 : ((isStepA || isStepB) ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: isStepA ? (isSide ? -3 : -2) : isStepB ? (isSide ? 3 : 2) : (isAtk && isSide ? -2 : 0),
        legB: isStepA ? (isSide ? 3 : 2) : isStepB ? (isSide ? -3 : -2) : (isAtk && isSide ? 2 : 0),
        tailSeg0: isStepA ? -1 : isStepB ? 1 : 0,
        tailSeg1: isStepA ? -1 : isStepB ? 1 : 0
      };
      renderAetherRexPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với pháo Laser Aether vai/lưng, lò phản ứng ngực & phóng tia laser 3 pha (0% shadowBlur)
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
        legA: isSide ? (l0.x * 1.6) : (l0.y * 1.4),
        legB: isSide ? (l1.x * 1.6) : (l1.y * 1.4),
        tailSeg0: isSide ? (t0.dy * 1.0) : (t0.dx * 1.0),
        tailSeg1: isSide ? (t1.dy * 1.1) : (t1.dx * 1.1)
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderAetherRexPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[AETHER_REX_MODEL.id] = AETHER_REX_MODEL;
})();



