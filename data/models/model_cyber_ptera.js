/**
 * Đường dẫn lưu file: data/models/model_cyber_ptera.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #42 (Đợt 9 — Quân Đoàn Cơ Khí Mecha Đỉnh Cao)
 * Loài: Cyber Ptera (id: 'cyber_ptera') — Hệ Không | Tier 2 Mecha (⚙ Hack EMP, Tiêm Kích Dực Long Bắn Laser RANGED)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 52x52 (Tier 2 tiêm kích sải cánh rộng), weightClass 'medium',
 *   limbCount 2 (đôi cánh khung thép căng màng hologram toàn biên độ), Pre-baked Sheet (6 frame) + drawLive qua Offscreen
 *   Canvas 52x52 tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur).
 * - Giải phẫu đặc trưng: Đôi cánh tiêm kích khung thép xám xanh 3 sắc độ thể tích (#3c5675, viền thép #a3bcd6) căng màng
 *   năng lượng hologram xanh băng (#5be0ff, +15% điểm nhấn), cánh bên xa tối hơn ~20% tạo chiều sâu 2.5D, cặp ống động cơ
 *   phản lực sau đuôi, mào radar vút ngược gắn đèn khóa mục tiêu đỏ (#ff4763), kính visor chiến đấu có phản quang 1px
 *   và mỏ pháo điện từ (railgun beak) tách 2 thanh ray tụ năng lượng ngay đầu nòng muzzleAnchor.
 * - Chuyển động cơ khí sống động: Vỗ cánh tiêm kích mượt toàn biên độ (wingStroke: vươn cao -> lướt gió -> đập sâu),
 *   nhịp đẩy lõi phản lực (breath.ribShiftY), quét kính visor khi blink (idle_b), đảo đầu khóa mục tiêu (glance),
 *   đòn BẮN PHÁO LASER RAILGUN 3 pha (Anticipation: bật đèn đỏ mào radar & tách 2 thanh ray nạp lõi -> Strike: giật lùi
 *   nhẹ, tăng lực đẩy phản lực & lóe chớp laser trắng-lam ngay đầu nòng muzzleAnchor -> Recoil), hitFlash,
 *   KO (rơi nghiêng sập nguồn EMP tắt hoàn toàn màng cánh hologram, chỉ còn khung thép gập rũ & visor tối) & xác máy (isCorpse).
 * - Giữ trọn vẹn touchRadius (47px), headAnchor, spineAnchor/saddleAnchor (khóa yên buồng lái), mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 52x52 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 52;
  const CELL_H = 52;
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
   * Dựng hình giải phẫu Cyber Ptera HD Pixel Art 2.5D vào cell 52x52
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderCyberPteraPose(ctx, dir, pose, pal, shading) {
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
    const neon = !elemId ? (pal.accent || '#5be0ff')
      : elemId === 'fire' ? '#ff8b3d'
      : elemId === 'ice' ? '#8cf7ff'
      : elemId === 'electric' ? '#fff459'
      : elemId === 'shadow' ? '#cf7aff'
      : (pal.accent || '#5be0ff');
    const neonD = !elemId ? (pal.accentDark || farColor(neon, 0.28)) : farColor(neon, 0.28);
    const neonFar = farColor(neon, 0.24);
    const steel = '#a3bcd6';
    const core = '#ffffff';
    const alertRed = '#ff4763';

    const isKO = !!pose.isKO;
    const isScan = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const wingPhase = Math.max(-1.15, Math.min(1.15, pose.wingPhase || 0));
    const bobY = Math.round((pose.breathY || 0) - wingPhase * 1.4);
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;

    const firePhase = isAtk && str > 0.18;
    const lockPhase = isAtk && (ant > 0.12 || firePhase);

    // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
    // Màng cánh hologram tắt hẳn, chỉ còn khung xương cánh thép gập rũ, mào radar & kính visor tắt tối
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Cụm đuôi phản lực tắt lửa bên trái
      drawVRect(ctx, 5, 31, 9, 4, hullTones, { far: true, rimTop: false });

      // Thân tiêm kích & khung xương cánh thép gập rũ (màng hologram tắt hoàn toàn)
      drawVRect(ctx, 11, 25, 19, 11, hullTones, { rimTop: true });
      drawVRect(ctx, 9, 28, 22, 5, hullTones, { far: true, rimTop: false });
      px(ctx, 12, 27, 15, 2, steel);
      px(ctx, 14, 32, 12, 2, '#2d3a4a');

      // Đầu, mào radar vút ngược & nòng mỏ pháo railgun tắt nguồn bên phải
      drawVRect(ctx, 27, 26, 6, 7, hullTones, { far: true, rimTop: true });
      drawVRect(ctx, 22, 22, 11, 4, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 31, 24, 9, 8, hullTones, { rimTop: true });
      px(ctx, 34, 26, 4, 2, '#1c232e');
      drawVRect(ctx, 39, 26, 11, 4, hullTones, { far: true, rimTop: false });
      px(ctx, 41, 27, 8, 1, '#364659');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const wingY = Math.round(wingPhase * 7.5 + (lockPhase ? -2 : 0));
      const memY = Math.round(wingY * 0.75);
      const headX = Math.round(glanceX * 0.8);
      const recoilY = Math.round(-ant * 1.2 - str * 1.5 + rec * 0.8);

      // ĐÔI CÁNH TIÊM KÍCH KHUNG THÉP CĂNG MÀNG HOLOGRAM XANH BĂNG (+15% ĐIỂM NHẤN)
      // Cánh trái
      drawVRect(ctx, 1, 16 + bobY + wingY, 19, 4, hullTones, { rimTop: true });
      px(ctx, 2, 16 + bobY + wingY, 17, 2, steel);
      px(ctx, 3, 20 + bobY + memY, 17, 9, neon);
      px(ctx, 6, 22 + bobY + memY, 11, 4, core);
      px(ctx, 9, 20 + bobY + memY, 2, 9, hullTones.midShadow);
      // Cánh phải
      drawVRect(ctx, 32, 16 + bobY + wingY, 19, 4, hullTones, { rimTop: true });
      px(ctx, 33, 16 + bobY + wingY, 17, 2, steel);
      px(ctx, 32, 20 + bobY + memY, 17, 9, neon);
      px(ctx, 35, 22 + bobY + memY, 11, 4, core);
      px(ctx, 41, 20 + bobY + memY, 2, 9, hullTones.midShadow);

      // Thân tiêm kích khí động học 2.5D & 2 ống phản lực đuôi
      drawVEllipse(ctx, 26, 24 + bobY, 6, 7.5, hullTones, { rimTop: true });
      px(ctx, 22, 20 + bobY, 8, 8, hullTones.midShadow);
      px(ctx, 24, 22 + bobY, 4, 4, neon);
      drawVRect(ctx, 20, 31 + bobY, 3, 5, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 29, 31 + bobY, 3, 5, hullTones, { far: true, rimTop: false });

      // Mào radar vút cao trên đỉnh đầu
      drawVRect(ctx, 24 + headX, 5 + bobY + recoilY, 4, 9, hullTones, { far: true, rimTop: true });
      px(ctx, 25 + headX, 5 + bobY + recoilY, 2, 7, lockPhase ? alertRed : neon);

      // Đầu giáp & kính visor chiến đấu sắc lẹm + phản quang 1px
      drawVRect(ctx, 20 + headX, 13 + bobY + recoilY, 12, 9, hullTones, { rimTop: true });
      px(ctx, 21 + headX, 16 + bobY + recoilY, 10, 3, hullTones.deep);
      px(ctx, 22 + headX, 17 + bobY + recoilY, 8, isScan ? 1 : 2, lockPhase ? alertRed : neon);
      px(ctx, 24 + headX, 17 + bobY + recoilY, 4, 1, core);

      // MỎ PHÁO RAILGUN CHĨA THẲNG XUỐNG KHỚP MUZZLEANCHOR
      const spread = lockPhase ? 1 : 0;
      drawVRect(ctx, 23 - spread + headX, 21 + bobY + recoilY, 2, 13, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 27 + spread + headX, 21 + bobY + recoilY, 2, 13, hullTones, { far: true, rimTop: false });
      px(ctx, 25 + headX, 21 + bobY + recoilY, 2, 12, firePhase ? core : neon);

      if (firePhase) {
        // Chớp lóe đầu nòng laser sắc nét ngay tại muzzleAnchor (0% shadowBlur)
        px(ctx, 22 + headX, 33 + bobY + recoilY, 8, 6, neon);
        px(ctx, 24 + headX, 34 + bobY + recoilY, 4, 4, core);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const wingY = Math.round(wingPhase * 7.5);
      const memY = Math.round(wingY * 0.75);
      const headX = Math.round(glanceX * 0.8);
      const jetLen = Math.round(4 + (wingPhase < -0.2 ? 2 : 0) + (firePhase ? 3 : 0));

      // Đầu nòng mỏ railgun vươn thẳng lên trên
      drawVRect(ctx, 23 + headX, 2 + bobY, 2, 11, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 27 + headX, 2 + bobY, 2, 11, hullTones, { far: true, rimTop: false });
      px(ctx, 25 + headX, 3 + bobY, 2, 10, firePhase ? core : neon);
      if (firePhase) {
        px(ctx, 23 + headX, Math.max(0, 0 + bobY), 6, 4, core);
      }

      // Đôi cánh tiêm kích hologram 2 bên
      drawVRect(ctx, 1, 16 + bobY + wingY, 19, 4, hullTones, { rimTop: true });
      px(ctx, 2, 16 + bobY + wingY, 17, 2, steel);
      px(ctx, 3, 20 + bobY + memY, 17, 9, neon);
      px(ctx, 6, 22 + bobY + memY, 11, 4, core);

      drawVRect(ctx, 32, 16 + bobY + wingY, 19, 4, hullTones, { rimTop: true });
      px(ctx, 33, 16 + bobY + wingY, 17, 2, steel);
      px(ctx, 32, 20 + bobY + memY, 17, 9, neon);
      px(ctx, 35, 22 + bobY + memY, 11, 4, core);

      // Thân sau, sống lưng mào radar & 2 ống phản lực phun lửa xanh neon
      drawVRect(ctx, 20, 12 + bobY, 12, 20, hullTones, { rimTop: true });
      px(ctx, 24, 12 + bobY, 4, 10, neonD);
      px(ctx, 25, 13 + bobY, 2, 8, lockPhase ? alertRed : neon);

      drawVRect(ctx, 21, 31 + bobY, 3, 4, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 28, 31 + bobY, 3, 4, hullTones, { far: true, rimTop: false });
      px(ctx, 21, 35 + bobY, 3, jetLen, neon);
      px(ctx, 28, 35 + bobY, 3, jetLen, neon);
      px(ctx, 22, 35 + bobY, 1, Math.min(4, jetLen), core);
      px(ctx, 29, 35 + bobY, 1, Math.min(4, jetLen), core);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT NATIVE & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const recoilX = Math.round(ant * 1.2 - str * 2.5 + rec * 0.8);
    const jetLen = Math.round(4 + (wingPhase < -0.25 ? 2 : 0) + (firePhase ? 4 : (lockPhase ? 2 : 0)));
    const headPitch = Math.round(glanceY * 0.5);

    // 1) Luồng đẩy phản lực sau đuôi bên trái
    px(ctx, Math.max(1, 13 - jetLen + recoilX), 26 + bobY, jetLen + 2, 5, neon);
    px(ctx, Math.max(2, 15 - jetLen + recoilX), 27 + bobY, Math.max(2, jetLen - 2), 3, core);

    // 2) Cánh tiêm kích bên xa (tối hơn ~20% tạo chiều sâu 2.5D rõ rệt)
    if (wingPhase < -0.35) {
      drawVRect(ctx, 13 + recoilX, 5 + bobY, 14, 18, hullTones, { far: true, rimTop: false });
      px(ctx, 15 + recoilX, 8 + bobY, 8, 12, neonFar);
    } else if (wingPhase > 0.35) {
      drawVRect(ctx, 13 + recoilX, 28 + bobY, 14, 16, hullTones, { far: true, rimTop: false });
      px(ctx, 15 + recoilX, 31 + bobY, 8, 10, neonFar);
    } else {
      const glideOff = Math.round(wingPhase * 5);
      drawVRect(ctx, 12 + recoilX, 16 + bobY + glideOff, 15, 9, hullTones, { far: true, rimTop: false });
      px(ctx, 14 + recoilX, 18 + bobY + glideOff, 9, 5, neonFar);
    }

    // 3) Thân tiêm kích vát cạnh khí động học 2.5D
    drawVEllipse(ctx, 22 + recoilX, 28 + bobY, 8, 5, hullTones, { rimTop: true });
    px(ctx, 16 + recoilX, 22 + bobY, 12, 2, steel);
    px(ctx, 18 + recoilX, 27 + bobY, 9, 2, neon);

    // 4) CÁNH TIÊM KÍCH BÊN GẦN — KHUNG THÉP CĂNG MÀNG HOLOGRAM (+15% ĐIỂM NHẤN)
    if (wingPhase < -0.35) {
      px(ctx, 14 + recoilX, 4 + bobY, 17, 20, neon);
      px(ctx, 17 + recoilX, 7 + bobY, 9, 12, core);
      drawVRect(ctx, 22 + recoilX, 3 + bobY, 5, 21, hullTones, { rimTop: true });
      px(ctx, 23 + recoilX, 4 + bobY, 2, 18, steel);
    } else if (wingPhase > 0.35) {
      px(ctx, 14 + recoilX, 25 + bobY, 17, 20, neon);
      px(ctx, 17 + recoilX, 30 + bobY, 9, 10, core);
      drawVRect(ctx, 22 + recoilX, 25 + bobY, 5, 20, hullTones, { rimTop: false });
      px(ctx, 23 + recoilX, 26 + bobY, 2, 17, steel);
    } else {
      const glideY = Math.round(wingPhase * 6 + (lockPhase ? -2 : 0));
      px(ctx, 9 + recoilX, 18 + bobY + glideY, 20, 11, neon);
      px(ctx, 12 + recoilX, 20 + bobY + glideY, 12, 5, core);
      drawVRect(ctx, 9 + recoilX, 16 + bobY + glideY, 20, 4, hullTones, { rimTop: true });
      px(ctx, 11 + recoilX, 16 + bobY + glideY, 16, 2, steel);
    }

    // 5) Cổ cơ khí nối đầu tiêm kích & mào radar vút ngược
    drawVRect(ctx, 27 + recoilX, 18 + bobY, 7, 10, hullTones, { rimTop: true });
    drawVRect(ctx, 20 + recoilX, 12 + bobY + headPitch, 14, 4, hullTones, { far: true, rimTop: true });
    px(ctx, 21 + recoilX, 13 + bobY + headPitch, 11, 2, lockPhase ? alertRed : neon);

    // 6) Đầu giáp & Kính Visor sắc lẹm + phản quang 1px
    drawVRect(ctx, 31 + recoilX, 15 + bobY + headPitch, 9, 9, hullTones, { rimTop: true });
    px(ctx, 33 + recoilX, 14 + bobY + headPitch, 6, 2, steel);
    px(ctx, 35 + recoilX, 17 + bobY + headPitch, 5, 3, hullTones.deep);
    px(ctx, 36 + recoilX, 18 + bobY + headPitch, 4, isScan ? 1 : 2, lockPhase ? alertRed : neon);
    px(ctx, 37 + recoilX, 18 + bobY + headPitch, 1, 1, core);

    // 7) MỎ PHÁO RAILGUN TÁCH 2 THANH RAY VƯƠN SANG PHẢI KHỚP MUZZLEANCHOR (giữ x <= 50)
    const railGap = lockPhase ? 1 : 0;
    drawVRect(ctx, 39 + recoilX, 17 - railGap + bobY + headPitch, 11, 2, hullTones, { far: true, rimTop: false });
    px(ctx, 40 + recoilX, 17 - railGap + bobY + headPitch, 9, 1, steel);
    drawVRect(ctx, 39 + recoilX, 21 + railGap + bobY + headPitch, 11, 2, hullTones, { far: true, rimTop: false });
    px(ctx, 39 + recoilX, 19 + bobY + headPitch, 10, 2, firePhase ? core : neon);

    if (firePhase) {
      // Chớp lửa laser trắng-xanh lam sắc bén ngay đầu nòng muzzleAnchor (0% shadowBlur)
      px(ctx, Math.min(45, 46 + recoilX), 16 + bobY + headPitch, 6, 8, neon);
      px(ctx, Math.min(47, 48 + recoilX), 18 + bobY + headPitch, 4, 4, core);
    }
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 52x52 tái sử dụng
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

  const CYBER_PTERA_MODEL = {
    id: 'cyber_ptera',
    name: 'Cyber Ptera',
    habitat: 'air',
    weightClass: 'medium',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 78,
    displayH: 78,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 tiêm kích sải cánh rộng, bán kính chạm rộng ~24%)
    touchRadius: 47,

    // Tỷ lệ cắt Z-Order 4 hướng (đầu/mào radar & mỏ railgun đè mũi yên hướng down, đuôi phản lực đè lưng hướng up)
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.34,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -31 },
      up:    { x: 0,   y: -37 },
      left:  { x: -19, y: -33 },
      right: { x: 19,  y: -33 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -25 },
      up:    { x: 0,  y: -25 },
      left:  { x: 2,  y: -25 },
      right: { x: -2, y: -25 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -25 },
      up:    { x: 0,  y: -25 },
      left:  { x: 2,  y: -25 },
      right: { x: -2, y: -25 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -41 },
      left:  { x: -31, y: -27 },
      right: { x: 31,  y: -27 }
    },
    // Khai báo muzzleAnchor chính xác ngay đầu nòng mỏ pháo railgun cho game.js
    muzzleAnchor: {
      down:  { x: 0,   y: -11 },
      up:    { x: 0,   y: -44 },
      left:  { x: -35, y: -27 },
      right: { x: 35,  y: -27 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isScan = frameName === 'idle_b';
      const isFlapUp = frameName === 'walk_a';
      const isFlapDn = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: isScan,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        wingPhase: isFlapUp ? -1 : isFlapDn ? 1 : 0,
        breathY: isScan ? 1 : 0,
        glanceX: 0,
        glanceY: 0
      };
      renderCyberPteraPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với đôi cánh hologram vỗ nhịp, phản lực & bắn pháo railgun 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const gait = org.gait || {};
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      let wingPhase = 0;
      if (typeof gait.wingStroke === 'number') {
        wingPhase = gait.wingStroke;
      } else if (gait.limbs && gait.limbs[0]) {
        wingPhase = gait.limbs[0].y * 0.7;
      }

      const pose = {
        isKO: tf.isKO || tf.isCorpse,
        isBlink: !!(org.blink && org.blink.isBlinking),
        isAtk: tf.isAttacking,
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        wingPhase,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderCyberPteraPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[CYBER_PTERA_MODEL.id] = CYBER_PTERA_MODEL;
})();



