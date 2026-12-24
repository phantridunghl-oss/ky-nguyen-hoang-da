/**
 * Đường dẫn lưu file: data/models/model_boss_chronos_prime.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #49 (Đợt 10 — 5 Siêu Boss Huyền Thoại)
 * Siêu Boss: Thần Lõi Chronos Prime (id: 'boss_chronos_prime') — Hệ Cạn | Trùm Tối Thượng Lv.100 (Mecha Laser + Lôi Điện Lightning)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 64x64 (Siêu Boss Tối Thượng uy nghi nhất game, displayW/H = 128x128),
 *   weightClass 'colossal', limbCount 2 (cặp đùi piston Titan bọc giáp vàng kim + đôi tay 2 vuốt năng lượng), Pre-baked Sheet
 *   (6 frame) + drawLive qua Offscreen Canvas 64x64 tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur).
 * - Giải phẫu đặc trưng: Cánh tản nhiệt năng lượng Chronos xòe hình vương miện sau lưng + Cặp Đại Pháo Railgun Laser hạng nặng
 *   gắn 2 vai phát sáng lôi điện (#00f7ff, +15% điểm nhấn), hộp sọ Bạo Chúa Cơ Khí đội vương miện hoàng kim 3 nhánh (#f0c850),
 *   kính visor lôi điện sắc lạnh kèm điểm phản quang 1px, Lõi Thời Gian Chronos rực sáng giữa ngực & lưng, giáp titan xanh đêm
 *   3 sắc độ thể tích (#263854), đùi piston bên xa tối hơn ~20% tạo chiều sâu 2.5D và đuôi tụ điện lôi điện.
 * - Chuyển động cơ khí sống động Siêu Boss: Bước 2 chân piston nặng nề bám đất (gait.limbs), đuôi tụ điện phân đốt giữ thăng
 *   bằng lệch pha (tailSegments), nhịp xung Lõi Thời Gian & cánh tản nhiệt (breath.ribShiftY), xung quét kính visor khi blink
 *   (idle_b), đảo đầu quét mục tiêu (glance), đòn SONG PHÁO RAILGUN LASER & HÀM THỦY LỰC LÔI ĐIỆN 3 pha (Anticipation: gồng trụ
 *   tụ sáng Lõi Chronos & nạp điện nòng pháo vai -> Strike: chúi thân mở ngoác hàm thủy lực đồng bộ cặp Đại Pháo vai lóe chớp
 *   sét trắng-xanh cực nét ngay muzzleAnchor -> Recoil), hitFlash, KO (sập nguồn EMP đổ nghiêng, tắt toàn bộ cánh tản nhiệt,
 *   pháo vai, Lõi Chronos & kính visor) & xác Titan (isCorpse).
 * - Giữ trọn vẹn touchRadius (76px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Siêu Boss Thần Lõi Chronos Prime HD Pixel Art 2.5D vào cell 64x64
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderBossChronosPrimePose(ctx, dir, pose, pal, shading) {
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

    const gold = '#f0c850';          // Viền giáp & vương miện hoàng kim Kỷ Nguyên Thép
    const goldDark = '#b8922e';      // Mặt bóng viền hoàng kim
    const steel = '#b5d0e8';         // Viền thép sắc nét, nòng railgun & răng cưa titan
    const neon = pal.accent || '#00f7ff';
    const neonD = pal.accentDark || '#0099b8';
    const core = '#ffffff';          // Lõi chùm tia laser / tia sét trắng chói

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

    const laserPhase = isAtk && str > 0.18;
    const chargePhase = isAtk && (ant > 0.15 || laserPhase);
    const glow = (chargePhase || isPulse) ? core : neon;

    // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / BẠI TRẬN (KO_DOWN) =========
    // Thân Titan đổ nghiêng, cánh tản nhiệt lưng, đại pháo vai, Lõi Chronos & kính visor tắt tối hoàn toàn
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Đuôi tụ điện tắt tối bên trái
      drawVRect(ctx, 2, 41, 15, 6, hullTones, { far: true, rimTop: false });
      px(ctx, 5, 40, 9, 2, '#223142');

      // Cánh tản nhiệt lưng & đại pháo vai tắt nguồn
      px(ctx, 16, 22, 4, 10, hullTones.midShadow);
      px(ctx, 22, 19, 4, 13, hullTones.midShadow);
      px(ctx, 28, 22, 14, 6, hullTones.midShadow);
      px(ctx, 38, 23, 6, 3, '#1a2533');

      // Thân giáp Titan đổ nghiêng & Lõi Chronos tắt tối (đùi xa tối ~20%)
      drawVRect(ctx, 14, 31, 27, 16, hullTones, { rimTop: true });
      px(ctx, 16, 31, 23, 3, gold);
      px(ctx, 15, 43, 25, 4, hullTones.midShadow);
      px(ctx, 24, 36, 8, 6, '#1a2533');
      drawVRect(ctx, 18, 46, 10, 9, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 30, 46, 10, 9, hullTones, { rimTop: true });
      px(ctx, 31, 53, 9, 2, gold);

      // Hộp sọ Thần Lõi đội vương miện vàng & kính visor tắt tối bên phải
      drawVRect(ctx, 38, 30, 18, 14, hullTones, { rimTop: true });
      px(ctx, 40, 27, 12, 4, gold);
      px(ctx, 45, 34, 6, 3, '#141d26');
      px(ctx, 47, 40, 9, 4, hullTones.deep);
      px(ctx, 48, 40, 2, 2, steel);
      px(ctx, 52, 40, 2, 2, steel);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const headX = Math.round(glanceX * 0.9);
      const lungeY = Math.round(-ant * 1.2 + str * 2.4 - rec * 0.7);
      const wingSpread = chargePhase ? 1 : 0;

      // CÁNH TẢN NHIỆT NĂNG LƯỢNG CHRONOS XÒE SAU LƯNG (+15% ĐIỂM NHẤN!)
      px(ctx, 4 - wingSpread,  8  + bobY, 15, 5, hullTones.midShadow);
      px(ctx, 5 - wingSpread,  9  + bobY, 12, 3, neon);
      px(ctx, 7 - wingSpread,  15 + bobY, 13, 4, hullTones.midShadow);
      px(ctx, 8 - wingSpread,  16 + bobY, 10, 2, glow);

      px(ctx, 45 + wingSpread, 8  + bobY, 15, 5, hullTones.midShadow);
      px(ctx, 47 + wingSpread, 9  + bobY, 12, 3, neon);
      px(ctx, 44 + wingSpread, 15 + bobY, 13, 4, hullTones.midShadow);
      px(ctx, 46 + wingSpread, 16 + bobY, 10, 2, glow);

      // CẶP ĐẠI PHÁO RAILGUN LASER HẠNG NẶNG GẮN 2 VAI CHĨA THẲNG PHÍA TRƯỚC!
      const recoilY = Math.round(-rec * 1.5);
      drawVRect(ctx, 10, 19 + bobY + recoilY, 8, 11, hullTones, { rimTop: true });
      px(ctx, 11, 20 + bobY + recoilY, 6, 8, steel);
      px(ctx, 12, 23 + bobY + recoilY, 4, 6, chargePhase ? core : neon);
      px(ctx, 11, 19 + bobY + recoilY, 6, 2, gold);

      drawVRect(ctx, 46, 19 + bobY + recoilY, 8, 11, hullTones, { rimTop: true });
      px(ctx, 47, 20 + bobY + recoilY, 6, 8, steel);
      px(ctx, 48, 23 + bobY + recoilY, 4, 6, chargePhase ? core : neon);
      px(ctx, 47, 19 + bobY + recoilY, 6, 2, gold);

      // Thân giáp Titan đồ sộ 2.5D & LÕI THỜI GIAN CHRONOS RỰC SÁNG GIỮA NGỰC
      drawVEllipse(ctx, 32, 33 + bobY, 15, 11, hullTones, { rimTop: true });
      px(ctx, 19, 22 + bobY, 26, 3, hullTones.rimHighlight);
      px(ctx, 18, 39 + bobY, 28, 5, hullTones.midShadow);
      // Khung vàng kim & Lõi Chronos trung tâm
      px(ctx, 25, 29 + bobY, 14, 11, gold);
      px(ctx, 25, 38 + bobY, 14, 2, goldDark);
      px(ctx, 26, 30 + bobY, 12, 9, hullTones.deep);
      px(ctx, 27, 31 + bobY, 10, 7, neon);
      px(ctx, 29, 32 + bobY, 6, 5, glow);

      // Cặp tay trước 2 vuốt năng lượng
      drawVRect(ctx, 13, 33 + bobY, 6, 6, hullTones, { far: true, rimTop: true });
      px(ctx, 12, 38 + bobY, 5, 4, neon);
      drawVRect(ctx, 45, 33 + bobY, 6, 6, hullTones, { far: true, rimTop: true });
      px(ctx, 47, 38 + bobY, 5, 4, neon);

      // Cặp đùi piston Titan siêu nặng bọc giáp vàng kim
      drawVRect(ctx, 15, 41 + bobY + lY, 11, 16, hullTones, { rimTop: true });
      px(ctx, 16, 42 + bobY + lY, 9, 4, gold);
      px(ctx, 19, 47 + bobY + lY, 3, 6, neon);
      px(ctx, 14, 55 + bobY + lY, 12, 4, hullTones.deep);
      px(ctx, 15, 57 + bobY + lY, 3, 2, steel);
      px(ctx, 22, 57 + bobY + lY, 3, 2, steel);

      drawVRect(ctx, 38, 41 + bobY + rY, 11, 16, hullTones, { rimTop: true });
      px(ctx, 39, 42 + bobY + rY, 9, 4, gold);
      px(ctx, 42, 47 + bobY + rY, 3, 6, neon);
      px(ctx, 38, 55 + bobY + rY, 12, 4, hullTones.deep);
      px(ctx, 39, 57 + bobY + rY, 3, 2, steel);
      px(ctx, 46, 57 + bobY + rY, 3, 2, steel);

      // HỘP SỌ THẦN LÕI ĐỘI VƯƠNG MIỆN HOÀNG KIM 3 NHÁNH (+15% ĐIỂM NHẤN!)
      const hy = 9 + bobY + lungeY + Math.round(glanceY * 0.5);
      // Vương miện hoàng kim 3 nhánh rực sáng lôi điện
      px(ctx, 20 + headX, hy - 5, 4, 7, gold);
      px(ctx, 29 + headX, hy - 7, 6, 9, gold);
      px(ctx, 31 + headX, hy - 6, 2, 5, glow);
      px(ctx, 40 + headX, hy - 5, 4, 7, gold);

      // Khối hộp sọ Titan vuông dày 2.5D
      drawVRect(ctx, 18 + headX, hy, 28, 16, hullTones, { rimTop: true });
      px(ctx, 20 + headX, hy, 24, 3, steel);
      // Kính visor ngang xuyên mặt sắc lạnh + điểm phản quang 1px & xung quét blink
      px(ctx, 19 + headX, hy + 5, 26, 4, hullTones.deep);
      if (isPulse && !isAtk) {
        px(ctx, 20 + headX, hy + 6, 24, 1, neon);
        px(ctx, 28 + headX, hy + 6, 8, 1, core);
      } else {
        px(ctx, 20 + headX, hy + 6, 24, 2, neon);
        px(ctx, 26 + headX, hy + 6, 12, 2, core);
        px(ctx, 21 + headX, hy + 6, 1, 1, core);
      }

      // Bộ hàm thủy lực tích hợp Lò Phóng Laser Lôi Điện ngay muzzleAnchor!
      const jawOpen = laserPhase ? 8 : (ant > 0.15 ? 4 : (isPulse ? 3 : 2));
      px(ctx, 21 + headX, hy + 14, 22, 3 + jawOpen, hullTones.deep);
      if (laserPhase) {
        // Chùm tia tụ năng lượng trong hàm & 2 đại pháo vai lóe chớp trắng-xanh!
        px(ctx, 23 + headX, hy + 15, 18, 6, neon);
        px(ctx, 27 + headX, hy + 16, 10, 5, core);
        px(ctx, 11, 28 + bobY + recoilY, 6, 4, core);
        px(ctx, 47, 28 + bobY + recoilY, 6, 4, core);
      } else if (ant > 0.15) {
        px(ctx, 26 + headX, hy + 15, 12, 3, neon);
        px(ctx, 29 + headX, hy + 16, 6, 2, core);
      }
      // Răng cưa titan trên
      px(ctx, 22 + headX, hy + 14, 3, 3, core);
      px(ctx, 28 + headX, hy + 14, 2, 3, steel);
      px(ctx, 34 + headX, hy + 14, 2, 3, steel);
      px(ctx, 39 + headX, hy + 14, 3, 3, core);
      // Hàm dưới viền vàng kim
      px(ctx, 22 + headX, hy + 16 + jawOpen, 20, 4, hullTones.midShadow);
      px(ctx, 24 + headX, hy + 17 + jawOpen, 16, 2, gold);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const t0 = Math.round(tailSeg0 * 0.9);
      const t1 = Math.round(tailSeg1 * 1.15);
      const recoilY = Math.round(rec * 1.4);

      // Vương miện hoàng kim & lóe tia laser phía trước khi attack
      drawVRect(ctx, 21, 9 + bobY, 22, 12, hullTones, { rimTop: true });
      px(ctx, 23, 7 + bobY, 18, 4, gold);
      if (laserPhase) {
        px(ctx, 26, 2 + bobY, 12, 5, neon);
        px(ctx, 29, 2 + bobY, 6, 4, core);
      } else if (ant > 0.15) {
        px(ctx, 28, 4 + bobY, 8, 3, neon);
      }

      // Cặp Đại Pháo Railgun Laser vai hướng lên trên
      drawVRect(ctx, 10, 12 + bobY + recoilY, 8, 13, hullTones, { rimTop: true });
      px(ctx, 12, 7 + bobY + recoilY, 4, 7, steel);
      px(ctx, 13, 6 + bobY + recoilY, 2, 4, chargePhase ? core : neon);

      drawVRect(ctx, 46, 12 + bobY + recoilY, 8, 13, hullTones, { rimTop: true });
      px(ctx, 48, 7 + bobY + recoilY, 4, 7, steel);
      px(ctx, 49, 6 + bobY + recoilY, 2, 4, chargePhase ? core : neon);

      // Cánh tản nhiệt năng lượng Chronos xòe 2 bên
      px(ctx, 4,  18 + bobY, 14, 5, hullTones.midShadow);
      px(ctx, 5,  19 + bobY, 11, 3, neon);
      px(ctx, 46, 18 + bobY, 14, 5, hullTones.midShadow);
      px(ctx, 48, 19 + bobY, 11, 3, neon);

      // Thân lưng Titan rộng 2.5D & Lõi Phản Ứng Lưng viền vàng kim
      drawVEllipse(ctx, 32, 30 + bobY, 16, 11, hullTones, { rimTop: true });
      px(ctx, 18, 20 + bobY, 28, 3, hullTones.rimHighlight);
      px(ctx, 26, 20 + bobY, 12, 16, gold);
      px(ctx, 28, 22 + bobY, 8, 12, hullTones.deep);
      px(ctx, 29, 23 + bobY, 6, 10, neon);
      px(ctx, 31, 25 + bobY, 2, 6, glow);

      // Cặp đùi sau Titan
      drawVRect(ctx, 15, 39 + bobY + lY, 11, 16, hullTones, { rimTop: true });
      px(ctx, 16, 41 + bobY + lY, 8, 3, gold);
      px(ctx, 14, 53 + bobY + lY, 12, 4, hullTones.deep);

      drawVRect(ctx, 38, 39 + bobY + rY, 11, 16, hullTones, { rimTop: true });
      px(ctx, 40, 41 + bobY + rY, 8, 3, gold);
      px(ctx, 38, 53 + bobY + rY, 12, 4, hullTones.deep);

      // Đuôi tụ điện phân đốt lệch pha ở giữa
      drawVRect(ctx, 27 + t0, 40 + bobY, 10, 10, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 28 + t1, 48 + bobY, 8, 11, hullTones, { rimTop: true });
      px(ctx, 30 + t1, 49 + bobY, 4, 9, neon);
      px(ctx, 31 + t1, 56 + bobY, 2, 3, glow);
      return;
    }

    // ========= 4. HƯỚNG NGANG (LEFT & RIGHT — LẬT GƯƠNG ĐỐI XỨNG) =========
    if (dir === 'right') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const atkX = Math.round(ant * 1.4 - str * 2.2 + rec * 1.0);
    const strideA = Math.round(legA);
    const strideB = Math.round(legB);
    const tWag0 = Math.round(tailSeg0 * 0.6);
    const tWag1 = Math.round(tailSeg1 * 0.9);
    const headGlanceY = Math.round(glanceY * 0.6);

    // Đùi piston bên xa (tối hơn ~20% tạo chiều sâu 2.5D)
    drawVRect(ctx, 31 + strideB, 39 + bobY, 10, 18, hullTones, { far: true, rimTop: false });
    px(ctx, 28 + strideB, 55 + bobY, 13, 4, '#131d29');

    // Đuôi tụ điện lôi điện phân đốt bên phải (giữ x <= 62 cho outline 1px)
    drawVRect(ctx, 42, 31 + bobY + tWag0, 9, 9, hullTones, { far: true, rimTop: true });
    drawVRect(ctx, 49, 32 + bobY + tWag1, 8, 7, hullTones, { rimTop: true });
    px(ctx, 56, 33 + bobY + tWag1, 6, 5, gold);
    px(ctx, 44, 34 + bobY + tWag1, 14, 2, neon);
    px(ctx, 57, 34 + bobY + tWag1, 3, 2, glow);

    // CÁNH TẢN NHIỆT NĂNG LƯỢNG CHRONOS DỰNG NGHIÊNG SAU LƯNG (+15% ĐIỂM NHẤN!)
    px(ctx, 32, 8  + bobY, 6, 15, hullTones.midShadow);
    px(ctx, 33, 7  + bobY, 4, 13, neon);
    px(ctx, 34, 9  + bobY, 2, 8, glow);
    px(ctx, 39, 12 + bobY, 6, 14, hullTones.midShadow);
    px(ctx, 40, 11 + bobY, 4, 12, neon);
    px(ctx, 46, 18 + bobY, 5, 11, hullTones.farMidShadow);
    px(ctx, 47, 18 + bobY, 3, 9, neonD);

    // THÂN GIÁP TITAN SIÊU NẶNG 2.5D & LÕI CHRONOS BÊN NGỰC
    drawVEllipse(ctx, 33, 32 + bobY, 13, 10, hullTones, { rimTop: true });
    px(ctx, 22, 23 + bobY, 22, 3, hullTones.rimHighlight);
    px(ctx, 21, 38 + bobY, 24, 4, hullTones.midShadow);
    // Tấm giáp vàng kim & Lõi Chronos rực sáng
    px(ctx, 24, 27 + bobY, 14, 9, gold);
    px(ctx, 24, 34 + bobY, 14, 2, goldDark);
    px(ctx, 25, 28 + bobY, 12, 7, hullTones.deep);
    px(ctx, 26, 29 + bobY, 10, 5, neon);
    px(ctx, 28, 30 + bobY, 6, 3, glow);

    // Đùi gần Titan cơ bắp bọc giáp vàng kim & 3 móng thép
    drawVRect(ctx, 32 + strideA, 34 + bobY, 12, 23, hullTones, { rimTop: true });
    px(ctx, 33 + strideA, 35 + bobY, 10, 5, gold);
    px(ctx, 36 + strideA, 42 + bobY, 3, 8, neon);
    px(ctx, 29 + strideA, 55 + bobY, 15, 4, hullTones.deep);
    px(ctx, 28 + strideA, 56 + bobY, 3, 3, steel);

    // Tay trước 2 vuốt năng lượng
    drawVRect(ctx, 17, 33 + bobY, 7, 5, hullTones, { rimTop: true });
    px(ctx, 14, 37 + bobY, 5, 4, neon);

    // ĐẠI PHÁO RAILGUN LASER HẠNG NẶNG GẮN VAI CHĨA THẲNG HƯỚNG TRÁI!
    const railX = Math.max(8, 10 + atkX);
    drawVRect(ctx, railX + 9, 11 + bobY, 17, 8, hullTones, { rimTop: true });
    px(ctx, railX + 11, 11 + bobY, 13, 3, gold);
    px(ctx, railX, 12 + bobY, 11, 5, steel);
    px(ctx, railX + 1, 14 + bobY, 19, 2, chargePhase ? core : neon);
    if (laserPhase) {
      px(ctx, Math.max(2, railX - 4), 11 + bobY, 5, 6, neon);
      px(ctx, Math.max(3, railX - 3), 12 + bobY, 4, 4, core);
    } else if (ant > 0.15) {
      px(ctx, Math.max(4, railX - 2), 13 + bobY, 3, 3, neon);
    }

    // CỔ BỌC GIÁP & HỘP SỌ THẦN LÕI ĐỘI VƯƠNG MIỆN HOÀNG KIM HƯỚNG TRÁI (giữ x >= 2 khi atkX = -2)
    const hx = Math.max(2, 4 + atkX);
    const hy = 15 + bobY + headGlanceY;
    const jawDrop = laserPhase ? 7 : (ant > 0.15 ? 3 : (isPulse ? 2 : 0));

    drawVRect(ctx, hx + 13, hy + 4, 9, 11, hullTones, { rimTop: true });
    px(ctx, hx + 14, hy + 5, 7, 5, hullTones.base);

    // Vương miện hoàng kim vút cao trên đỉnh đầu
    px(ctx, hx + 10, hy - 8, 6, 8, gold);
    px(ctx, hx + 11, hy - 9, 3, 4, glow);

    // Hộp sọ Titan vuông dày 2.5D
    drawVRect(ctx, hx, hy, 18, 11, hullTones, { rimTop: true });
    px(ctx, hx + 2, hy, 15, 3, steel);
    // Kính visor lôi điện sắc lạnh + điểm phản quang 1px
    px(ctx, hx + 5, hy + 3, 8, 4, hullTones.deep);
    if (isPulse && !isAtk) {
      px(ctx, hx + 5, hy + 4, 7, 1, neon);
      px(ctx, hx + 6, hy + 4, 3, 1, core);
    } else {
      px(ctx, hx + 5, hy + 4, 7, 2, neon);
      px(ctx, hx + 6, hy + 4, 3, 1, core);
    }

    // Bộ hàm thủy lực & Lò Phóng Laser Lôi Điện ngay muzzleAnchor khi attack!
    px(ctx, hx + 1, hy + 10, 14, 3 + jawDrop, hullTones.deep);
    if (laserPhase) {
      px(ctx, hx + 3, hy + 11, 9, 5, neon);
      px(ctx, 1, hy + 9, 6, 7, neon);
      px(ctx, 1, hy + 10, 5, 5, core);
    } else if (ant > 0.15) {
      px(ctx, hx + 4, hy + 11, 6, 3, neon);
      px(ctx, hx + 5, hy + 12, 3, 2, core);
    }
    // Răng cưa titan trên & dưới
    px(ctx, hx + 1, hy + 10, 2, 3, core);
    px(ctx, hx + 5, hy + 10, 2, 3, steel);
    px(ctx, hx + 9, hy + 10, 2, 3, core);
    px(ctx, hx + 2, hy + 11 + jawDrop, 2, 2, steel);
    px(ctx, hx + 6, hy + 11 + jawDrop, 2, 2, core);
    px(ctx, hx + 10, hy + 11 + jawDrop, 2, 2, steel);
    // Hàm dưới viền vàng kim
    px(ctx, hx + 2, hy + 13 + jawDrop, 13, 4, hullTones.midShadow);
    px(ctx, hx + 3, hy + 14 + jawDrop, 11, 2, gold);
  }

  const BOSS_CHRONOS_PRIME_MODEL = {
    id: 'boss_chronos_prime',
    name: 'Thần Lõi Chronos Prime',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 128,
    displayH: 128,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Siêu Boss Tối Thượng Lv.100 lớn nhất game, bán kính chạm rộng ~24%)
    touchRadius: 76,

    // Tỷ lệ tách lớp Z-Order 4 hướng chuẩn v1.8.9 (đầu / đuôi che đúng lớp khi kỵ sĩ cưỡi hoặc đi sau vật cản)
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn 4 hướng cho Boss (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -68 },
      up:    { x: 0,   y: -70 },
      left:  { x: -36, y: -64 },
      right: { x: 36,  y: -64 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -50 },
      up:    { x: 0,  y: -50 },
      left:  { x: 4,  y: -50 },
      right: { x: -4, y: -50 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -50 },
      up:    { x: 0,  y: -50 },
      left:  { x: 4,  y: -50 },
      right: { x: -4, y: -50 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -40 },
      up:    { x: 0,   y: -60 },
      left:  { x: -50, y: -48 },
      right: { x: 50,  y: -48 }
    },
    // Khai báo muzzleAnchor chính xác ngay tâm phóng Laser Lôi Điện / đầu nòng pháo cho game.js!
    muzzleAnchor: {
      down:  { x: 0,   y: -34 },
      up:    { x: 0,   y: -66 },
      left:  { x: -58, y: -48 },
      right: { x: 58,  y: -48 }
    },

    /**
     * Vẽ 1 frame tĩnh vào cell 64x64 cho Pre-baked Sprite Sheet 6 frame (tương thích 100% v1.8.9 & v1.8.9)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const Engine = window.KNG && window.KNG.ModelEngine;
      const shading = Engine ? Engine.Shading : null;
      const isPulse = frameName === 'idle_b';
      const isStepA = frameName === 'walk_a';
      const isStepB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      const pose = {
        isKO,
        isBlink: isPulse,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isPulse ? 1 : ((isStepA || isStepB) ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: isStepA ? -4 : (isStepB ? 4 : (isAtk ? -2 : 0)),
        legB: isStepA ? 4 : (isStepB ? -4 : (isAtk ? 2 : 0)),
        tailSeg0: isStepA ? -2 : (isStepB ? 2 : 0),
        tailSeg1: isStepA ? -4 : (isStepB ? 4 : 0)
      };

      renderBossChronosPrimePose(ctx, dir, pose, pal, shading);
    },

    /**
     * Kết xuất trực tiếp 120-240FPS+ qua Offscreen Canvas 64x64 tái sử dụng (0 cấp phát, 0% shadowBlur)
     */
    drawLive(ctx, entity, spec, dir, pal, tf, opt) {
      const Engine = window.KNG && window.KNG.ModelEngine;
      if (!LIVE_CELL_CTX || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return false;

      const shading = Engine ? Engine.Shading : null;
      const o = opt || {};
      const isKO = !!o.isKO || !!o.isCorpse || (tf && tf.isKO);
      const isMoving = !!o.isMoving;
      const atkTf = (tf && tf.atkTf) ? tf.atkTf : null;
      const isAtk = !isKO && !!(atkTf && atkTf.active);

      const limbs = (tf && tf.gait && tf.gait.limbs) ? tf.gait.limbs : null;
      const l0 = limbs && limbs[0] ? limbs[0] : null;
      const l1 = limbs && limbs[1] ? limbs[1] : null;
      const tailSegs = (tf && tf.tailSegments) ? tf.tailSegments : null;

      let legA = 0;
      let legB = 0;
      if (isMoving && l0 && l1) {
        legA = (l0.stride || 0) * 3.8;
        legB = (l1.stride || 0) * 3.8;
      } else if (isAtk && atkTf) {
        legA = -2.2 * (atkTf.strike || 0) + 1.2 * (atkTf.anticipation || 0);
        legB = 2.2 * (atkTf.strike || 0) - 1.2 * (atkTf.anticipation || 0);
      }

      const pose = {
        isKO,
        isBlink: !!(tf && tf.blink && tf.blink.isBlinking),
        isAtk,
        anticipation: isAtk ? (atkTf.anticipation || 0) : 0,
        strike: isAtk ? (atkTf.strike || 0) : 0,
        recoil: isAtk ? (atkTf.recoil || 0) : 0,
        breathY: isKO ? 0 : ((tf && tf.breath ? (tf.breath.ribShiftY || 0) : 0) * 1.15),
        glanceX: isKO ? 0 : (tf && tf.glance ? (tf.glance.yaw || 0) * 1.4 : 0),
        glanceY: isKO ? 0 : (tf && tf.glance ? (tf.glance.pitch || 0) * 1.1 : 0),
        legA,
        legB,
        tailSeg0: tailSegs && tailSegs[0] ? (tailSegs[0].offset || 0) * 1.4 : 0,
        tailSeg1: tailSegs && tailSegs[1] ? (tailSegs[1].offset || 0) * 1.9 : 0
      };

      // 1. Vẽ giải phẫu vào scratch cell 64x64
      LIVE_CELL_CTX.setTransform(1, 0, 0, 1, 0, 0);
      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderBossChronosPrimePose(LIVE_CELL_CTX, dir, pose, pal, shading);
      LIVE_CELL_CTX.restore();

      // 2. Tạo viền outline 1px chuẩn pixel art trên LIVE_OUT (tái sử dụng 100%, 0 getImageData)
      LIVE_MASK_CTX.setTransform(1, 0, 0, 1, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = pal.outline || '#0b0e14';
      LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

      LIVE_OUT_CTX.setTransform(1, 0, 0, 1, 0, 0);
      LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
      LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

      // 3. Hit-flash mượt không shadowBlur (nếu đang dính sát thương)
      const fAlpha = typeof o.fAlpha === 'number' ? o.fAlpha : 0;
      if (fAlpha > 0.01) {
        LIVE_OUT_CTX.save();
        LIVE_OUT_CTX.globalCompositeOperation = 'source-atop';
        LIVE_OUT_CTX.fillStyle = `rgba(255,255,255,${Math.min(0.82, fAlpha).toFixed(2)})`;
        LIVE_OUT_CTX.fillRect(0, 0, CELL_W, CELL_H);
        LIVE_OUT_CTX.restore();
      }

      // 4. Vẽ lên canvas chính theo Bottom-Center Foot Anchor (imageSmoothingEnabled = false)
      const drawW = (o.drawW || this.displayW) * (tf && tf.scaleX ? tf.scaleX : 1);
      const drawH = (o.drawH || this.displayH) * (tf && tf.scaleY ? tf.scaleY : 1);
      const offX = (tf && tf.offsetX) ? tf.offsetX : 0;
      const offY = (tf && tf.offsetY) ? tf.offsetY : 0;
      const rot = (tf && tf.rotation) ? tf.rotation : 0;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(offX), Math.round(offY));
      if (rot) ctx.rotate(rot);
      if (o.isCorpse) ctx.globalAlpha = 0.72;
      ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -drawW * 0.5, -drawH, drawW, drawH);
      ctx.restore();
      return true;
    }
  };

  window.CUSTOM_CREATURE_MODELS['boss_chronos_prime'] = BOSS_CHRONOS_PRIME_MODEL;
})();



