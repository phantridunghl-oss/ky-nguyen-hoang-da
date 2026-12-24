/**
 * Đường dẫn lưu file: data/models/model_mecha_spino.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #44 (Đợt 9 — Quân Đoàn Cơ Khí Mecha Đỉnh Cao)
 * Loài: Mecha-Spino (id: 'mecha_spino') — Hệ Nước/Lưỡng Cư | Tier 3 Mecha (⚙ Hack EMP, Cánh Buồm Hologram Plasma & Vuốt Thủy Lực)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 56x56 (Tier 3 Giant Apex Mecha), weightClass 'heavy',
 *   limbCount 2 (2 chân sau piston hạng nặng + đôi tay 3 vuốt plasma), Pre-baked Sheet (6 frame) + drawLive qua
 *   Offscreen Canvas 56x56 tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur).
 * - Giải phẫu đặc trưng: Cánh buồm lưng vòm khổng lồ căng màng năng lượng hologram hồng tím (#ff7ef2, +15% điểm nhấn)
 *   chia mảng trên 5 nan thép sáng (#9cc0d4), mõm cá sấu cơ khí thuôn dài đầy răng nanh hợp kim gắn kính visor neon
 *   có phản quang 1px, đôi tay trước 3 vuốt plasma sắc lẹm, thân giáp titan xanh lục lam 3 sắc độ thể tích (#2b596e)
 *   gắn khe tản nhiệt thủy lực xanh băng (#3de8ff), chân & tay bên xa tối hơn ~20% tạo chiều sâu 2.5D, đuôi vây chèo thủy lực.
 * - Chuyển động cơ khí sống động: Bước 2 chân sau piston hạng nặng bám đất (gait.limbs), đuôi vây chèo quẫy lệch pha 2 đốt
 *   (tailSegments), nhịp tụ lõi cánh buồm (breath.ribShiftY), quét kính visor khi blink (idle_b), đảo đầu săn mồi (glance),
 *   đòn CÀO VUỐT PLASMA & NGOẠM MÕM CÁ SẤU 3 pha (Anticipation: rướn cổ nạp lõi buồm & vung cao tay vuốt -> Strike:
 *   vươn mõm há ngoác lộ lõi plasma trong họng, quét 3 vuốt AOE lóe tia trắng-hồng ngay muzzleAnchor -> Recoil),
 *   hitFlash, KO (đổ nghiêng sập nguồn EMP tắt hẳn màng buồm hologram chỉ còn 5 nan thép tối & visor tắt) & xác máy (isCorpse).
 * - Giữ trọn vẹn touchRadius (52px), headAnchor, spineAnchor/saddleAnchor (khóa yên buồng lái), mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Mecha-Spino HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderMechaSpinoPose(ctx, dir, pose, pal, shading) {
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
    const neon = !elemId ? (pal.accent || '#ff7ef2')
      : elemId === 'fire' ? '#ff8b3d'
      : elemId === 'ice' ? '#7ef6ff'
      : elemId === 'electric' ? '#fff459'
      : elemId === 'shadow' ? '#cf7aff'
      : (pal.accent || '#ff7ef2');
    const neonD = !elemId ? (pal.accentDark || farColor(neon, 0.28)) : farColor(neon, 0.28);
    const neonLight = !elemId ? '#ffb8f8' : '#e8f4ff';
    const steel = '#9cc0d4';
    const core = '#ffffff';
    const ventCyan = '#3de8ff';

    const isKO = !!pose.isKO;
    const isScan = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const isMove = !!pose.isMove;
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

    const slashPhase = isAtk && str > 0.18;
    const chargePhase = isAtk && (ant > 0.15 || slashPhase);

    // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
    // Đổ nghiêng thân giáp, màng cánh buồm hologram tắt hẳn chỉ còn 5 nan khung thép tối & visor tắt nguồn
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Đuôi vây chèo tắt năng lượng bên trái
      drawVRect(ctx, 2, 35, 13, 5, hullTones, { far: true, rimTop: false });
      px(ctx, 4, 34, 9, 2, '#223340');

      // 5 nan khung thép cánh buồm đã tắt màng hologram
      px(ctx, 16, 20, 2, 10, hullTones.midShadow);
      px(ctx, 20, 17, 2, 13, hullTones.midShadow);
      px(ctx, 24, 16, 2, 14, steel);
      px(ctx, 28, 17, 2, 13, hullTones.midShadow);
      px(ctx, 32, 20, 2, 10, hullTones.midShadow);

      // Thân giáp đổ nghiêng & cặp chân piston gập rũ (chân xa tối ~20%)
      drawVRect(ctx, 13, 29, 23, 13, hullTones, { rimTop: true });
      drawVRect(ctx, 16, 42, 7, 6, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 26, 42, 7, 6, hullTones, { rimTop: true });
      // Tay vuốt buông thõng tắt plasma
      drawVRect(ctx, 33, 38, 6, 4, hullTones, { far: true, rimTop: false });
      px(ctx, 37, 40, 4, 3, '#334452');

      // Cổ & mõm cá sấu cơ khí dài tắt kính visor bên phải
      drawVRect(ctx, 34, 29, 6, 8, hullTones, { far: true, rimTop: true });
      drawVRect(ctx, 38, 28, 14, 8, hullTones, { rimTop: true });
      px(ctx, 44, 30, 8, 5, hullTones.midShadow);
      px(ctx, 40, 29, 4, 2, '#17202b');
      px(ctx, 46, 34, 2, 2, steel);
      px(ctx, 49, 34, 2, 2, steel);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const headX = Math.round(glanceX * 0.8);
      const clawLift = Math.round(-ant * 4.5 - str * 3.5 + rec * 1 + (isScan ? -1 : 0));
      const lungeY = Math.round(-ant * 1 + str * 2.4 - rec * 0.8);

      // CÁNH BUỒM LƯNG HOLOGRAM HỒNG TÍM DỰNG CAO CHÍNH GIỮA (+15% ĐIỂM NHẤN)
      drawVRect(ctx, 24, 3 + bobY, 8, 18, hullTones, { far: true, rimTop: true });
      px(ctx, 25, 2 + bobY, 6, 17, neon);
      px(ctx, 27, 2 + bobY, 2, 16, (chargePhase || isScan) ? core : neonLight);
      px(ctx, 24, 9 + bobY, 8, 2, steel);
      px(ctx, 25, 14 + bobY, 6, 2, hullTones.midShadow);

      // Thân giáp cơ khí cao lớn 2.5D & khe tản nhiệt thủy lực
      drawVEllipse(ctx, 28, 28 + bobY, 11, 9.5, hullTones, { rimTop: true });
      px(ctx, 23, 25 + bobY, 10, 8, hullTones.midShadow);
      px(ctx, 25, 27 + bobY, 6, 3, ventCyan);

      // 2 chân sau piston hạng nặng
      drawVRect(ctx, 15, 36 + bobY + lY, 8, 14, hullTones, { rimTop: true });
      px(ctx, 16, 37 + bobY + lY, 6, 3, steel);
      px(ctx, 18, 41 + bobY + lY, 2, 5, neonD);
      px(ctx, 14, 48 + bobY + lY, 9, 3, hullTones.deep);

      drawVRect(ctx, 33, 36 + bobY + rY, 8, 14, hullTones, { rimTop: true });
      px(ctx, 34, 37 + bobY + rY, 6, 3, steel);
      px(ctx, 36, 41 + bobY + rY, 2, 5, neonD);
      px(ctx, 33, 48 + bobY + rY, 9, 3, hullTones.deep);

      // ĐÔI TAY TRƯỚC 3 VUỐT PLASMA HỒNG TÍM (vung cào AOE khi attack)
      drawVRect(ctx, 10, 25 + bobY + clawLift, 8, 6, hullTones, { far: true, rimTop: true });
      drawVRect(ctx, 8,  29 + bobY + clawLift, 6, 5, hullTones, { rimTop: true });
      px(ctx, 6,  33 + bobY + clawLift, 3, 6, neon);
      px(ctx, 9,  34 + bobY + clawLift, 3, 6, neon);
      px(ctx, 12, 33 + bobY + clawLift, 2, 5, neon);
      if (slashPhase) px(ctx, 6, 36 + bobY + clawLift, 6, 2, core);

      drawVRect(ctx, 38, 25 + bobY + clawLift, 8, 6, hullTones, { far: true, rimTop: true });
      drawVRect(ctx, 42, 29 + bobY + clawLift, 6, 5, hullTones, { rimTop: true });
      px(ctx, 47, 33 + bobY + clawLift, 3, 6, neon);
      px(ctx, 44, 34 + bobY + clawLift, 3, 6, neon);
      px(ctx, 42, 33 + bobY + clawLift, 2, 5, neon);
      if (slashPhase) px(ctx, 44, 36 + bobY + clawLift, 6, 2, core);

      // ĐẦU & MÕM CÁ SẤU CƠ KHÍ THUÔN DÀI + KÍNH VISOR PHẢN QUANG 1PX
      const hy = 13 + bobY + lungeY + Math.round(glanceY * 0.4);
      drawVRect(ctx, 20 + headX, hy, 16, 11, hullTones, { rimTop: true });
      px(ctx, 22 + headX, hy, 12, 3, steel);
      px(ctx, 27 + headX, hy - 2, 2, 4, chargePhase ? core : neon);

      px(ctx, 20 + headX, hy + 4, 5, 3, hullTones.deep);
      px(ctx, 21 + headX, hy + 5, 4, isScan ? 1 : 2, neon);
      px(ctx, 22 + headX, hy + 5, 2, 1, core);
      px(ctx, 31 + headX, hy + 4, 5, 3, hullTones.deep);
      px(ctx, 31 + headX, hy + 5, 4, isScan ? 1 : 2, neon);
      px(ctx, 32 + headX, hy + 5, 2, 1, core);

      // Mõm cá sấu hẹp thuôn xuống & bộ hàm răng nanh hợp kim
      const jawOpen = Math.round(1 + (isScan ? 1 : 0) + ant * 2.5 + str * 5 - rec * 1);
      drawVRect(ctx, 23 + headX, hy + 9, 10, 8, hullTones, { rimTop: true });
      px(ctx, 24 + headX, hy + 15, 8, 3 + jawOpen, hullTones.deep);
      if (chargePhase) {
        px(ctx, 25 + headX, hy + 16, 6, 4, neon);
        px(ctx, 27 + headX, hy + 17, 2, 3, slashPhase ? core : neon);
      }
      px(ctx, 24 + headX, hy + 15, 2, 2, core);
      px(ctx, 27 + headX, hy + 15, 2, 2, steel);
      px(ctx, 30 + headX, hy + 15, 2, 2, core);
      drawVRect(ctx, 24 + headX, hy + 17 + jawOpen, 8, 3, hullTones, { far: true, rimTop: false });
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const headX = Math.round(glanceX * 0.7);
      const tailSway = Math.round(tailSeg0 * 1.4 + tailSeg1 * 1.6);
      const clawLift = Math.round(-ant * 2 - str * 3);

      // Đỉnh đầu & mõm vươn lên phía trên
      drawVRect(ctx, 22 + headX, 8 + bobY, 12, 9, hullTones, { rimTop: true });
      px(ctx, 24 + headX, 6 + bobY, 8, 4, steel);
      if (slashPhase) {
        px(ctx, 26 + headX, Math.max(1, 3 + bobY), 4, 3, neon);
        px(ctx, 27 + headX, Math.max(1, 3 + bobY), 2, 2, core);
      }

      // Đôi tay vuốt plasma vươn 2 bên
      drawVRect(ctx, 10, 21 + bobY + clawLift, 8, 5, hullTones, { far: true, rimTop: true });
      px(ctx, 7, 23 + bobY + clawLift, 4, 5, slashPhase ? core : neon);
      drawVRect(ctx, 38, 21 + bobY + clawLift, 8, 5, hullTones, { far: true, rimTop: true });
      px(ctx, 45, 23 + bobY + clawLift, 4, 5, slashPhase ? core : neon);

      // Thân giáp lưng rộng 2.5D
      drawVRect(ctx, 16, 17 + bobY, 24, 20, hullTones, { rimTop: true });

      // CÁNH BUỒM HOLOGRAM DỰNG THẲNG DỌC SỐNG LƯNG
      drawVRect(ctx, 24, 10 + bobY, 8, 23, hullTones, { far: true, rimTop: true });
      px(ctx, 25, 11 + bobY, 6, 21, neon);
      px(ctx, 27, 11 + bobY, 2, 20, (chargePhase || isScan) ? core : neonLight);
      px(ctx, 24, 16 + bobY, 8, 2, steel);
      px(ctx, 24, 24 + bobY, 8, 2, steel);

      // 2 chân sau piston hạng nặng
      drawVRect(ctx, 15, 34 + bobY + lY, 8, 14, hullTones, { rimTop: true });
      px(ctx, 16, 35 + bobY + lY, 5, 3, steel);
      px(ctx, 14, 46 + bobY + lY, 9, 3, hullTones.deep);

      drawVRect(ctx, 33, 34 + bobY + rY, 8, 14, hullTones, { rimTop: true });
      px(ctx, 35, 35 + bobY + rY, 5, 3, steel);
      px(ctx, 33, 46 + bobY + rY, 9, 3, hullTones.deep);

      // Đuôi vây chèo thủy lực quẫy nhịp phía sau (đè lưng người cưỡi theo tailOverlayRatio)
      drawVRect(ctx, 25 + Math.round(tailSway * 0.5), 35 + bobY, 6, 9, hullTones, { far: true, rimTop: true });
      drawVRect(ctx, 26 + tailSway, 42 + bobY, 4, 10, hullTones, { rimTop: true });
      px(ctx, 27 + tailSway, 43 + bobY, 2, 9, (chargePhase || isMove) ? core : neon);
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
    const tailWag0 = Math.round(tailSeg0 * 1.1);
    const tailWag1 = Math.round(tailSeg0 * 1.1 + tailSeg1 * 1.3);
    const headPitch = Math.round(glanceY * 0.4);

    // 1) Chân sau bên xa & Tay vuốt bên xa (tối hơn ~20% tạo chiều sâu 2.5D rõ rệt)
    drawVRect(ctx, 28 + strideB, 34 + bobY, 7, 15, hullTones, { far: true, rimTop: false });
    px(ctx, 26 + strideB, 47 + bobY, 9, 3, '#17222b');
    drawVRect(ctx, 14 + atkX, 30 + bobY, 6, 5, hullTones, { far: true, rimTop: false });
    px(ctx, 11 + atkX, 34 + bobY, 4, 4, neonD);

    // 2) ĐUÔI VÂY CHÈO THỦY LỰC VIỀN PLASMA BÊN PHẢI (giữ x <= 54 cho outline 1px)
    drawVRect(ctx, 37, 29 + bobY + tailWag0, 7, 7, hullTones, { far: true, rimTop: true });
    drawVRect(ctx, 43, 30 + bobY + Math.round((tailWag0 + tailWag1) * 0.5), 6, 6, hullTones, { rimTop: true });
    drawVRect(ctx, 48, 30 + bobY + tailWag1, 6, 5, hullTones, { rimTop: true });
    // Màng vây chèo năng lượng trên-dưới đuôi
    px(ctx, 42, 26 + bobY + Math.round((tailWag0 + tailWag1) * 0.5), 11, 4, neon);
    px(ctx, 45, 27 + bobY + Math.round((tailWag0 + tailWag1) * 0.5), 7, 2, (chargePhase || isMove) ? core : neonLight);
    px(ctx, 45, 35 + bobY + tailWag1, 8, 3, neonD);

    // 3) CÁNH BUỒM LƯNG VÒM HOLOGRAM HỒNG TÍM KHỔNG LỒ (+15% ĐIỂM NHẤN)
    px(ctx, 19, 10 + bobY, 19, 13, neon);
    px(ctx, 21, 6 + bobY, 15, 16, neon);
    px(ctx, 24, 4 + bobY, 9, 17, neon);
    px(ctx, 23, 8 + bobY, 11, 10, (chargePhase || isScan) ? core : neonLight);
    px(ctx, 26, 6 + bobY, 5, 12, core);
    // 5 nan khung thép dọc đặc trưng Spinosaurus chia mảng sắc nét
    px(ctx, 20, 11 + bobY, 2, 11, hullTones.midShadow);
    px(ctx, 24, 6 + bobY, 2, 16, steel);
    px(ctx, 28, 5 + bobY, 2, 17, steel);
    px(ctx, 32, 7 + bobY, 2, 15, steel);
    px(ctx, 36, 11 + bobY, 2, 11, hullTones.midShadow);

    // 4) THÂN GIÁP TITAN LƯỠNG CƯ 2.5D & KHE TẢN NHIỆT THỦY LỰC
    drawVEllipse(ctx, 28, 28 + bobY, 11.5, 7.5, hullTones, { rimTop: true });
    drawVRect(ctx, 22, 25 + bobY, 12, 6, hullTones, { far: true, rimTop: true });
    px(ctx, 23, 26 + bobY, 10, 2, steel);
    px(ctx, 24, 29 + bobY, 8, 2, ventCyan);

    // 5) Chân sau gần hạng nặng (khớp piston phát sáng & 3 móng thép)
    drawVRect(ctx, 29 + strideA, 32 + bobY, 8, 17, hullTones, { rimTop: true });
    px(ctx, 30 + strideA, 33 + bobY, 6, 4, steel);
    px(ctx, 32 + strideA, 38 + bobY, 2, 6, neonD);
    px(ctx, 27 + strideA, 47 + bobY, 10, 3, hullTones.deep);
    px(ctx, 26 + strideA, 48 + bobY, 3, 2, steel);

    // 6) Tay trước gần 3 VUỐT PLASMA DÀI SẮC LẸM (vung cào AOE 3 pha khi attack)
    const armX = Math.round(ant * 1.5 - str * 4.5 + rec * 1);
    const armY = Math.round(-ant * 3.5 - str * 4 + rec * 1);
    drawVRect(ctx, 16 + armX, 29 + bobY + armY, 7, 6, hullTones, { rimTop: true });
    drawVRect(ctx, 14 + armX, 33 + bobY + armY, 5, 5, hullTones, { far: true, rimTop: false });
    px(ctx, 10 + armX, 34 + bobY + armY, 5, 2, neon);
    px(ctx, 9  + armX, 37 + bobY + armY, 6, 2, neon);
    px(ctx, 11 + armX, 40 + bobY + armY, 5, 2, neon);
    if (slashPhase) {
      px(ctx, Math.max(2, 7 + armX), 35 + bobY + armY, 4, 5, core);
    }

    // 7) CỔ BỌC GIÁP & MÕM CÁ SẤU CƠ KHÍ THUÔN DÀI HƯỚNG TRÁI (giữ x >= 2 cho outline 1px)
    const jawDrop = Math.round((isScan ? 2 : 0) + ant * 2.5 + str * 5 - rec * 1);
    const hx = Math.max(2, 4 + atkX) - 4;
    const hy = bobY + headPitch;
    drawVRect(ctx, 13 + hx, 17 + hy, 8, 9, hullTones, { far: true, rimTop: true });
    px(ctx, 14 + hx, 18 + hy, 6, 4, hullTones.base);

    // Khối hộp sọ, mào cảm biến & kính visor hồng tím + phản quang 1px
    drawVRect(ctx, 9 + hx, 14 + hy, 10, 9, hullTones, { rimTop: true });
    px(ctx, 11 + hx, 14 + hy, 7, 2, steel);
    px(ctx, 7 + hx, 13 + hy, 3, 2, chargePhase ? core : neon);
    px(ctx, 11 + hx, 16 + hy, 6, 3, hullTones.deep);
    px(ctx, 11 + hx, 17 + hy, 5, isScan ? 1 : 2, neon);
    px(ctx, 12 + hx, 17 + hy, 2, 1, core);

    // Mõm cá sấu dài phía trên
    drawVRect(ctx, 4 + hx, 17 + hy, 9, 4, hullTones, { rimTop: true });
    px(ctx, 4 + hx, 17 + hy, 7, 2, steel);
    // Khoang hàm & răng nanh hợp kim
    px(ctx, 4 + hx, 20 + hy, 10, 3 + jawDrop, hullTones.deep);
    if (chargePhase) {
      px(ctx, 6 + hx, 21 + hy, 6, 3, neon);
      px(ctx, 7 + hx, 22 + hy, 4, 2, slashPhase ? core : neon);
    }
    if (slashPhase) {
      // Tia chớp sắc nét ngay đầu mõm khớp muzzleAnchor (0% shadowBlur)
      px(ctx, 2, 20 + hy, 3, 2, core);
      px(ctx, 2, 23 + hy, 3, 2, neon);
    }
    // Răng nanh trên
    px(ctx, 4 + hx, 20 + hy, 2, 2, core);
    px(ctx, 7 + hx, 20 + hy, 2, 2, steel);
    px(ctx, 10 + hx, 20 + hy, 2, 2, core);
    // Hàm dưới & răng nanh dưới
    px(ctx, 5 + hx, 21 + hy + jawDrop, 2, 2, steel);
    px(ctx, 8 + hx, 21 + hy + jawDrop, 2, 2, core);
    drawVRect(ctx, 5 + hx, 23 + hy + jawDrop, 10, 3, hullTones, { far: true, rimTop: false });
    px(ctx, 6 + hx, 24 + hy + jawDrop, 8, 2, hullTones.base);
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

  const MECHA_SPINO_MODEL = {
    id: 'mecha_spino',
    name: 'Mecha-Spino',
    habitat: 'water',
    weightClass: 'heavy',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 86,
    displayH: 86,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Giant Apex Mecha thân dài buồm lớn, bán kính chạm rộng ~24%)
    touchRadius: 52,

    // Tỷ lệ cắt Z-Order 4 hướng (cánh buồm hologram + đầu cá sấu đè mũi yên hướng down, đuôi chèo đè lưng hướng up)
    headOverlayRatio: 0.45,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -45 },
      up:    { x: 0,   y: -46 },
      left:  { x: -23, y: -41 },
      right: { x: 23,  y: -41 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -34 },
      up:    { x: 0,  y: -34 },
      left:  { x: 4,  y: -34 },
      right: { x: -4, y: -34 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -34 },
      up:    { x: 0,  y: -34 },
      left:  { x: 4,  y: -34 },
      right: { x: -4, y: -34 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -38 },
      left:  { x: -34, y: -30 },
      right: { x: 34,  y: -30 }
    },
    // Khai báo muzzleAnchor chính xác ngay đầu mõm cá sấu cơ khí cho game.js
    muzzleAnchor: {
      down:  { x: 0,   y: -21 },
      up:    { x: 0,   y: -41 },
      left:  { x: -37, y: -30 },
      right: { x: 37,  y: -30 }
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
        isMove: isStepA || isStepB,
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
      renderMechaSpinoPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với cánh buồm hologram 5 nan, đuôi chèo thủy lực & cào vuốt plasma 3 pha (0% shadowBlur)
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
        isMove: !!tf.isMoving,
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        legA: isSide ? (l0.x * 1.6) : (l0.y * 1.4),
        legB: isSide ? (l1.x * 1.6) : (l1.y * 1.4),
        tailSeg0: isSide ? (t0.dy * 1.1) : (t0.dx * 1.1),
        tailSeg1: isSide ? (t1.dy * 1.2) : (t1.dx * 1.2)
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderMechaSpinoPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[MECHA_SPINO_MODEL.id] = MECHA_SPINO_MODEL;
})();



