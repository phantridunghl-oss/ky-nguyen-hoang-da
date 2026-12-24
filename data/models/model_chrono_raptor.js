/**
 * Đường dẫn lưu file: data/models/model_chrono_raptor.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #39 (Đợt 8 — Rồng Nguyên Tố & Quân Đoàn Cơ Khí Mecha)
 * Loài: Chrono Raptor (id: 'chrono_raptor') — Hệ Cạn | Tier 2 Mecha (⚙ Hack EMP, Tàng Hình Stealth & Sát Thủ Tốc Độ)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 48x48 (Tier 2 Mecha sát thủ tốc độ), weightClass 'medium',
 *   limbCount 2 (2 chân thủy lực gắn móng liềm plasma + cặp lưỡi dao cổ tay), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 48x48 tái sử dụng.
 * - Giải phẫu đặc trưng: Mũ giáp kính Visor tím neon (#c46bff) cùng mào năng lượng hologram vút ngược (+15% điểm nhấn),
 *   khung giáp thép xanh chàm vát cạnh 3 sắc độ thể tích (#3e5470) có viền thép sáng (#99b2cf) và khe mạch Chrono phát sáng,
 *   móng liềm & lưỡi dao cổ tay plasma, đuôi cơ khí phân đốt gắn lưỡi chém năng lượng, chân xa & tay xa tối hơn ~20% tạo chiều sâu 2.5D.
 * - Chuyển động cơ khí sống động: Sải chân thủy lực chạy nước rút bám đất (gait.limbs), đuôi phân đốt uốn lệch pha (tailSegments),
 *   nhịp thở lò phản ứng ngực (breath.ribShiftY), quét kính visor khi blink (idle_b), đảo đầu (glance), đòn CHÉM PLASMA & XẢ LÕI 3 pha
 *   (Anticipation: chồm thấp kéo lưỡi dao nạp lõi -> Strike: lao tới vung lưỡi dao plasma tím-trắng & mở hàm lóe sáng khớp muzzleAnchor -> Recoil),
 *   hitFlash, KO (đổ nghiêng sập nguồn EMP, visor & mạch tắt xám) & xác máy (isCorpse).
 * - Giữ trọn vẹn touchRadius (43px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi), mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 48x48 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 48;
  const CELL_H = 48;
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
   * Dựng hình giải phẫu Chrono Raptor HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderChronoRaptorPose(ctx, dir, pose, pal, shading) {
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
    const neon = !elemId ? (pal.accent || '#c46bff')
      : elemId === 'fire' ? '#ff7d3b'
      : elemId === 'ice' ? '#5ef2ff'
      : elemId === 'electric' ? '#fff059'
      : elemId === 'shadow' ? '#d07aff'
      : (pal.accent || '#c46bff');
    const neonD = !elemId ? (pal.accentDark || farColor(neon, 0.30)) : farColor(neon, 0.30);
    const neonFar = farColor(neon, 0.24);
    const steel = '#99b2cf';
    const core = '#f7e3ff';

    const isKO = !!pose.isKO;
    const isScan = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const bobY = Math.round(pose.breathY || 0);
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const legL = pose.legL || 0;
    const legR = pose.legR || 0;
    const tailShift = pose.tailShift || 0;

    const slashPhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
    // Đổ nằm nghiêng sập nguồn, kính visor & lưỡi năng lượng tắt tối xám, chân thủy lực duỗi ngang
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Đuôi cơ khí phân đốt nằm bệt bên trái (tắt lưỡi plasma)
      drawVRect(ctx, 2, 30, 12, 4, hullTones, { far: true, rimTop: false });
      px(ctx, 1, 30, 4, 3, '#3b334a');

      // Chân thủy lực xa (tối ~20%) & chân gần duỗi ngang sát đất
      drawVRect(ctx, 13, 32, 12, 4, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 14, 34, 13, 5, hullTones, { rimTop: true });
      px(ctx, 25, 36, 6, 3, hullTones.deep);

      // Thân giáp vát cạnh nằm nghiêng + khe mạch tắt xám
      drawVRect(ctx, 12, 23, 18, 12, hullTones, { rimTop: true });
      px(ctx, 14, 22, 13, 2, hullTones.midShadow);
      px(ctx, 16, 27, 9, 2, '#3b334a');
      px(ctx, 27, 30, 5, 4, hullTones.deep);

      // Cổ & mũ giáp đầu gục sang phải (kính visor tắt nguồn xám đen)
      drawVRect(ctx, 28, 24, 6, 7, hullTones, { rimTop: true });
      drawVRect(ctx, 32, 22, 12, 9, hullTones, { rimTop: true });
      px(ctx, 36, 24, 6, 3, '#1e2430');
      px(ctx, 37, 25, 2, 1, '#475369');
      px(ctx, 29, 20, 5, 2, '#3b334a');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const lFootY = Math.round(legL);
      const rFootY = Math.round(legR);
      const lungeY = Math.round(-ant * 1.8 + str * 3.2 - rec * 1);
      const headX = Math.round(glanceX * 1.1);
      const headY = bobY + lungeY + Math.round(glanceY * 0.5);

      // Đuôi cơ khí lấp ló phía sau
      px(ctx, 22 + Math.round(tailShift * 0.6), 32 + bobY, 4, 6, hullTones.deep);

      // Cặp chân chạy thủy lực 2 bên + móng liềm plasma tím sáng
      drawVRect(ctx, 14, 26 + bobY + Math.round(lFootY * 0.5), 6, 9, hullTones, { far: lFootY < -1, rimTop: false });
      drawVRect(ctx, 15, 34 + bobY + lFootY, 4, 6, hullTones, { far: lFootY < -1, rimTop: true });
      px(ctx, 13, 39 + bobY + lFootY, 6, 3, hullTones.deep);
      px(ctx, 18, 38 + bobY + lFootY, 2, 4, neon);

      drawVRect(ctx, 28, 26 + bobY + Math.round(rFootY * 0.5), 6, 9, hullTones, { far: rFootY < -1, rimTop: false });
      drawVRect(ctx, 29, 34 + bobY + rFootY, 4, 6, hullTones, { far: rFootY < -1, rimTop: true });
      px(ctx, 29, 39 + bobY + rFootY, 6, 3, hullTones.deep);
      px(ctx, 28, 38 + bobY + rFootY, 2, 4, neon);

      // Thân giáp cơ khí 2.5D & lõi lò phản ứng ngực tím neon
      drawVRect(ctx, 17, 19 + bobY, 14, 15, hullTones, { rimTop: true });
      px(ctx, 19, 19 + bobY, 10, 2, steel);
      px(ctx, 21, 23 + bobY, 6, 6, hullTones.deep);
      px(ctx, 22, 24 + bobY, 4, 4, neon);
      px(ctx, 23, 25 + bobY, 2, 2, core);

      // Đôi tay sát thủ gắn lưỡi dao năng lượng (vung rộng chém xé khi attack)
      const armLift = Math.round(-ant * 2.5 - str * 3 + rec * 1);
      const bladeLen = slashPhase ? 9 : 6;
      drawVRect(ctx, 11, 23 + bobY + armLift, 6, 5, hullTones, { far: true, rimTop: true });
      px(ctx, 8, 27 + bobY + armLift, 4, bladeLen, neon);
      px(ctx, 9, 28 + bobY + armLift, 2, Math.max(3, bladeLen - 2), core);

      drawVRect(ctx, 31, 23 + bobY + armLift, 6, 5, hullTones, { far: true, rimTop: true });
      px(ctx, 36, 27 + bobY + armLift, 4, bladeLen, neon);
      px(ctx, 37, 28 + bobY + armLift, 2, Math.max(3, bladeLen - 2), core);

      // Mào năng lượng hologram dựng sắc trên đỉnh đầu
      px(ctx, 22 + headX, 4 + headY, 4, 6, neon);
      px(ctx, 23 + headX, 3 + headY, 2, 5, core);

      // MŨ GIÁP ĐẦU & KÍNH VISOR TÍM NEON (+15% ĐIỂM NHẤN) + PHẢN QUANG 1PX
      drawVRect(ctx, 18 + headX, 9 + headY, 12, 13, hullTones, { rimTop: true });
      px(ctx, 20 + headX, 8 + headY, 8, 2, steel);
      px(ctx, 18 + headX, 13 + headY, 12, 4, hullTones.deep);
      px(ctx, 19 + headX, 14 + headY, 10, isScan ? 1 : 2, neon);
      px(ctx, 22 + headX + Math.round(glanceX * 0.5), 14 + headY, 4, 1, core);
      px(ctx, 20 + headX, 13 + headY, 1, 1, '#ffffff');

      // Hàm cơ khí (mở lóe plasma khi attack)
      if (slashPhase) {
        px(ctx, 20 + headX, 19 + headY, 8, 6, hullTones.deep);
        px(ctx, 22 + headX, 20 + headY, 4, 4, neon);
        px(ctx, 23 + headX, 21 + headY, 2, 2, core);
      } else {
        px(ctx, 20 + headX, 20 + headY, 8, 2, hullTones.deep);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const lFootY = Math.round(legL);
      const rFootY = Math.round(legR);
      const tWag = Math.round(tailShift);
      const headX = Math.round(glanceX * 1.1);

      // Mào hologram & mũ giáp đầu phía trên
      px(ctx, 22 + headX, 4 + bobY, 4, 6, neon);
      drawVRect(ctx, 19 + headX, 8 + bobY, 10, 10, hullTones, { rimTop: true });
      px(ctx, 21 + headX, 7 + bobY, 6, 2, steel);

      // Cặp chân thủy lực 2 bên
      drawVRect(ctx, 14, 25 + bobY + Math.round(lFootY * 0.5), 6, 9, hullTones, { far: lFootY < -1, rimTop: false });
      drawVRect(ctx, 15, 33 + bobY + lFootY, 4, 6, hullTones, { far: lFootY < -1, rimTop: false });
      px(ctx, 13, 38 + bobY + lFootY, 6, 3, hullTones.deep);

      drawVRect(ctx, 28, 25 + bobY + Math.round(rFootY * 0.5), 6, 9, hullTones, { far: rFootY < -1, rimTop: false });
      drawVRect(ctx, 29, 33 + bobY + rFootY, 4, 6, hullTones, { far: rFootY < -1, rimTop: false });
      px(ctx, 29, 38 + bobY + rFootY, 6, 3, hullTones.deep);

      // Lưng giáp thép vát cạnh 2.5D & cột sống phát sáng Chrono tím neon
      drawVRect(ctx, 17, 17 + bobY, 14, 17, hullTones, { rimTop: true });
      px(ctx, 22, 18 + bobY, 4, 14, hullTones.deep);
      for (let gy = 18; gy <= 30; gy += 4) {
        px(ctx, 23, gy + bobY, 2, 2, neon);
      }

      // Đuôi cơ khí phân đốt + lưỡi dao năng lượng ở chóp đuôi (đè lưng người cưỡi theo tailOverlayRatio)
      drawVRect(ctx, 22 + Math.round(tWag * 0.5), 33 + bobY, 4, 7, hullTones, { far: true, rimTop: false });
      px(ctx, 22 + tWag, 39 + bobY, 4, 6, neon);
      px(ctx, 23 + tWag, 41 + bobY, 2, 4, core);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const stride = Math.round(legL);
    const farStride = Math.round(legR);
    const atkX = Math.round(-ant * 2.5 + str * 4.5 - rec * 1.4);
    const atkY = Math.round(-ant * 1.2 + str * 2.2 - rec * 0.6);
    const tailLift = Math.round(tailShift - str * 2);

    // 1) Tay cơ khí bên xa (tối ~20%)
    drawVRect(ctx, 29 + Math.round(atkX * 0.3), 24 + bobY, 5, 3, hullTones, { far: true, rimTop: false });
    px(ctx, 33 + Math.round(atkX * 0.3), 25 + bobY, 4, 2, neonFar);

    // 2) Chân chạy thủy lực bên xa (tối hơn ~20% tạo chiều sâu 2.5D rõ rệt)
    drawVRect(ctx, 19 + Math.round(farStride * 0.6), 25 + bobY, 6, 9, hullTones, { far: true, rimTop: false });
    drawVRect(ctx, 18 + farStride, 33 + bobY, 4, 7, hullTones, { far: true, rimTop: false });
    px(ctx, 18 + farStride, 39 + bobY, 6, 3, hullTones.deep);

    // 3) ĐUÔI CƠ KHÍ PHÂN ĐỐT GẮN LƯỠI CHÉM NĂNG LƯỢNG BÊN TRÁI
    drawVRect(ctx, 7, 20 + bobY + Math.round(tailLift * 0.6), 10, 5, hullTones, { far: true, rimTop: true });
    px(ctx, 9, 20 + bobY + Math.round(tailLift * 0.6), 6, 2, steel);
    px(ctx, 1, 19 + bobY + tailLift, 8, 4, neon);
    px(ctx, 2, 20 + bobY + tailLift, 5, 2, core);

    // 4) Thân giáp cơ khí vát cạnh 2.5D + khe mạch Chrono phát sáng dọc hông
    drawVEllipse(ctx, 22, 24 + bobY, 8.5, 6, hullTones, { rimTop: true });
    px(ctx, 16, 17 + bobY, 13, 2, steel);
    px(ctx, 17, 22 + bobY, 11, 2, hullTones.deep);
    px(ctx, 18, 22 + bobY, 8, 2, neon);
    px(ctx, 20, 22 + bobY, 3, 1, core);
    px(ctx, 17, 15 + bobY, 3, 2, neon);
    px(ctx, 23, 15 + bobY, 3, 2, neon);

    // 5) Chân chạy thủy lực bên gần + MÓNG LIỀM PLASMA SẮC LẸM
    drawVRect(ctx, 18 + Math.round(stride * 0.5), 23 + bobY, 7, 10, hullTones, { rimTop: true });
    drawVRect(ctx, 19 + stride, 32 + bobY, 4, 8, hullTones, { rimTop: true });
    px(ctx, 19 + stride, 39 + bobY, 6, 3, hullTones.deep);
    px(ctx, 24 + stride, 36 + bobY, 4, 4, neon);
    px(ctx, 26 + stride, 37 + bobY, 2, 2, core);

    // 6) Tay sát thủ bên gần gắn LƯỠI DAO NĂNG LƯỢNG (chém vươn dài khi attack)
    const bladeX = Math.round(-ant * 2 + str * 5.2 - rec * 1.5);
    const bladeY = Math.round(-ant * 1 - str * 2);
    drawVRect(ctx, 28 + Math.round(bladeX * 0.4), 25 + bobY + bladeY, 6, 4, hullTones, { rimTop: true });
    px(ctx, 32 + bladeX, 26 + bobY + bladeY, slashPhase ? 9 : 6, 3, neon);
    px(ctx, 34 + bladeX, 27 + bobY + bladeY, slashPhase ? 6 : 3, 1, core);

    // 7) Cổ bọc giáp phân đốt vươn tới trước
    const neckX = Math.round(atkX * 0.4);
    const neckY = Math.round(atkY * 0.6);
    drawVRect(ctx, 27 + neckX, 13 + bobY + neckY, 7, 12, hullTones, { rimTop: true });
    px(ctx, 29 + neckX, 15 + bobY + neckY, 2, 7, neonD);

    // 8) MŨ GIÁP ĐẦU, KÍNH VISOR TÍM NEON & MÀO HOLOGRAM VÚT NGƯỢC (+15% ĐIỂM NHẤN)
    const headX = atkX + Math.round(glanceX * 0.7);
    const headY = bobY + atkY + Math.round(glanceY * 0.5);
    px(ctx, 24 + headX, 8 + headY, 9, 3, neon);
    px(ctx, 25 + headX, 8 + headY, 6, 1, core);

    drawVRect(ctx, 31 + headX, 10 + headY, 13, 9, hullTones, { rimTop: true });
    px(ctx, 33 + headX, 9 + headY, 9, 2, steel);

    // Kính Visor sáng sắc chạy dọc mắt + phản quang 1px
    px(ctx, 35 + headX, 12 + headY, 7, 3, hullTones.deep);
    px(ctx, 36 + headX, 13 + headY, 6, isScan ? 1 : 2, neon);
    px(ctx, 39 + headX, 13 + headY, 3, 1, core);
    px(ctx, 36 + headX, 12 + headY, 1, 1, '#ffffff');

    // 9) Hàm cơ khí bên dưới (mở lóe lõi năng lượng ngay tại muzzleAnchor khi attack)
    if (slashPhase) {
      px(ctx, 36 + headX, 18 + headY, 8, 4, hullTones.deep);
      drawVRect(ctx, 35 + headX, 21 + headY, 9, 2, hullTones, { far: true, rimTop: false });
      px(ctx, 41 + headX, 17 + headY, 5, 5, neon);
      px(ctx, 43 + headX, 18 + headY, 2, 3, core);
    } else {
      px(ctx, 36 + headX, 18 + headY, 8, 2, hullTones.deep);
    }
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 48x48 tái sử dụng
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

  const CHRONO_RAPTOR_MODEL = {
    id: 'chrono_raptor',
    name: 'Chrono Raptor',
    habitat: 'land',
    weightClass: 'medium',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 70,
    displayH: 70,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 sát thủ cơ khí chạy cực nhanh, bán kính chạm rộng ~25%)
    touchRadius: 43,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -38 },
      left:  { x: -18, y: -36 },
      right: { x: 18,  y: -36 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -26 },
      up:    { x: 0,  y: -26 },
      left:  { x: 2,  y: -26 },
      right: { x: -2, y: -26 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -26 },
      up:    { x: 0,  y: -26 },
      left:  { x: 2,  y: -26 },
      right: { x: -2, y: -26 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -35 },
      left:  { x: -26, y: -29 },
      right: { x: 26,  y: -29 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn tia năng lượng / chiêu đặc biệt từ hàm cơ khí
    muzzleAnchor: {
      down:  { x: 0,   y: -23 },
      up:    { x: 0,   y: -37 },
      left:  { x: -28, y: -29 },
      right: { x: 28,  y: -29 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isScan = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isSide = dir === 'left' || dir === 'right';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: isScan,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -1 : (isScan ? 1 : 0),
        glanceX: 0,
        glanceY: 0,
        legL: isWalkA ? (isSide ? 4 : -3) : isWalkB ? (isSide ? -4 : 3) : 0,
        legR: isWalkA ? (isSide ? -4 : 3) : isWalkB ? (isSide ? 4 : -3) : 0,
        tailShift: isWalkA ? -2 : isWalkB ? 2 : 0
      };
      renderChronoRaptorPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với sải chân thủy lực bám đất, lưỡi dao plasma & đuôi phân đốt 3 pha (0% shadowBlur)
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
        legL: isSide ? (l0.x * 2.1) : (l0.y * 1.8),
        legR: isSide ? (l1.x * 2.1) : (l1.y * 1.8),
        tailShift: t0.dy * 1.6 + t0.dx * 0.5
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderChronoRaptorPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[CHRONO_RAPTOR_MODEL.id] = CHRONO_RAPTOR_MODEL;
})();



