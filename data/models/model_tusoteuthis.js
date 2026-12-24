/**
 * Đường dẫn lưu file: data/models/model_tusoteuthis.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #31 (Đợt 7 — Đại Dương Sâu & Thống Trị Bầu Trời)
 * Loài: Tusoteuthis (id: 'tusoteuthis') — Hệ Nước/Đại Dương Sâu | Tier 3 (Mực Kraken ⚥, Quất Xúc Tu & Phun Mực)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 56x56 (Tier 3 Abyssal Colossus), weightClass 'colossal',
 *   limbCount 6 (chùm xúc tu đẩy phản lực), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 56x56 tái sử dụng.
 * - Giải phẫu đặc trưng: Chóp đầu mũ giáp vây mũi tên khổng lồ (+15% điểm nhấn) tím mận đáy vực (#6b2852)
 *   3 sắc độ thể tích điểm dải dạ quang hồng neon (#ff70c6), đôi mắt đại dương cỡ lớn có phản quang 1px,
 *   mỏ vẹt Kraken đen sắc và chùm xúc tu cơ bắp gắn giác hút phát sáng (lớp xúc tu bên xa tối hơn 20%).
 * - Chuyển động sinh học: Chùm xúc tu uốn sóng đẩy phản lực lệch pha (tailSegments + gait.limbs), nhịp co bóp chóp đầu
 *   (breath.ribShiftY), chớp mắt & đảo mắt (glance), đòn QUẤT XÚC TU KRAKEN 3 pha (Anticipation: thu cuộn xúc tu ->
 *   Strike: tung xòe 2 xúc tu săn mồi dài kèm vệt sáng -> Recoil), hitFlash, KO (nằm ngang xẹp chóp, mắt nhắm >) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (54px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi), mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Tusoteuthis HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderTusoteuthisPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const bodyTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const elemId = pal.elemId || null;
    const neon = !elemId ? (pal.accent || '#ff70c6')
      : elemId === 'fire' ? '#ff944d'
      : elemId === 'ice' ? '#7ef6ff'
      : elemId === 'electric' ? '#fff466'
      : elemId === 'shadow' ? '#d580ff'
      : (pal.accent || '#ff70c6');
    const neonD = !elemId ? (pal.accentDark || farColor(neon, 0.28)) : farColor(neon, 0.28);
    const glow = !elemId ? '#ffd9f2'
      : elemId === 'fire' ? '#ffe0c2'
      : elemId === 'ice' ? '#e8fdff'
      : elemId === 'electric' ? '#ffffd6'
      : '#f3d9ff';
    const beak = '#1e1624';

    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = pose.breathY || 0;
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const pulseVal = pose.pulse || 0;
    const waveVal = pose.wave || 0;

    const whipPhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Nằm ngang xẹp chóp đầu bên trái, toàn bộ xúc tu buông rũ mềm sang phải, mắt lớn nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Chóp đầu vây mũi tên nằm ngang bên trái
      drawVRect(ctx, 2, 22, 9, 12, bodyTones, { rimTop: false });
      drawVRect(ctx, 6, 18, 12, 20, bodyTones, { far: true, rimTop: false });
      drawVEllipse(ctx, 17, 27, 8, 8, bodyTones, { rimTop: true });
      // Dải dạ quang dịu tối khi xỉu
      px(ctx, 12, 26, 6, 2, neonD);
      px(ctx, 14, 30, 5, 2, neonD);

      // Đầu & đôi mắt lớn nhắm chữ >
      drawVRect(ctx, 23, 21, 11, 14, bodyTones, { rimTop: true });
      px(ctx, 26, 25, 2, 1, '#12141c');
      px(ctx, 28, 26, 1, 1, '#12141c');
      px(ctx, 26, 27, 2, 1, '#12141c');

      // Chùm xúc tu lớp sau (tối hơn 20%) & lớp trước buông rũ mềm sang bên phải
      drawVRect(ctx, 33, 22, 17, 4, bodyTones, { far: true, rimTop: false });
      drawVRect(ctx, 33, 32, 15, 4, bodyTones, { far: true, rimTop: false });
      drawVRect(ctx, 34, 27, 19, 4, bodyTones, { rimTop: true });
      px(ctx, 37, 28, 2, 2, neonD);
      px(ctx, 43, 28, 2, 2, neonD);
      px(ctx, 48, 28, 2, 2, neonD);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const pulse = Math.round(pulseVal);
      const bobY = Math.round(breathY * 0.55 - str * 0.6 + ant * 0.5);
      const gx = Math.round(glanceX * 0.6);
      const gy = Math.round(glanceY * 0.4);

      // CHÓP ĐẦU MŨ GIÁP VÂY MŨI TÊN KHỔNG LỒ (+15% ĐIỂM NHẤN KRAKEN!)
      drawVRect(ctx, 11, 8 + bobY, 10, 11, bodyTones, { far: true, rimTop: false });
      drawVRect(ctx, 35, 8 + bobY, 10, 11, bodyTones, { far: true, rimTop: false });
      drawVRect(ctx, 14, 6 + bobY, 7, 6, bodyTones, { rimTop: true });
      drawVRect(ctx, 35, 6 + bobY, 7, 6, bodyTones, { rimTop: true });
      // Thân chóp nón lớn ở giữa 3 sắc độ thể tích
      drawVEllipse(ctx, 28, 15 + bobY, 11, 11, bodyTones, { rimTop: true });
      // Hoa văn dạ quang hồng neon đối xứng sắc nét
      px(ctx, 20, 10 + bobY, 4, 8, neon);
      px(ctx, 32, 10 + bobY, 4, 8, neon);
      px(ctx, 21, 12 + bobY, 2, 4, glow);
      px(ctx, 33, 12 + bobY, 2, 4, glow);
      px(ctx, 26, 8 + bobY, 4, 4, neon);

      // Đầu & đôi mắt đáy vực cỡ lớn + 1px specular glint
      drawVRect(ctx, 16, 22 + bobY, 24, 11, bodyTones, { rimTop: true });
      if (isBlink) {
        px(ctx, 18 + gx, 27 + bobY + gy, 5, 1, pal.eye);
        px(ctx, 33 + gx, 27 + bobY + gy, 5, 1, pal.eye);
      } else {
        px(ctx, 18 + gx, 25 + bobY + gy, 5, 4, pal.eyeWhite);
        px(ctx, 19 + gx, 26 + bobY + gy, 3, 3, pal.eye);
        px(ctx, 19 + gx, 25 + bobY + gy, 1, 1, '#ffffff');
        px(ctx, 33 + gx, 25 + bobY + gy, 5, 4, pal.eyeWhite);
        px(ctx, 34 + gx, 26 + bobY + gy, 3, 3, pal.eye);
        px(ctx, 34 + gx, 25 + bobY + gy, 1, 1, '#ffffff');
      }

      // Mỏ vẹt Kraken đen sắc chính giữa (lộ rõ khi attack!)
      px(ctx, 26, 31 + bobY, 4, whipPhase ? 5 : 3, beak);

      // CHÙM XÚC TU CƠ BẮP GẮN GIÁC HÚT PHÁT SÁNG (TUNG XÒE 3 PHA KHI ATTACK!)
      if (whipPhase) {
        // 2 xúc tu săn mồi ngoài cùng quất vươn rộng cực dữ!
        drawVRect(ctx, 5, 31 + bobY, 12, 5, bodyTones, { rimTop: true });
        drawVRect(ctx, 3, 35 + bobY, 6, 12, bodyTones, { rimTop: false });
        px(ctx, 5, 37 + bobY, 2, 2, neon);
        px(ctx, 5, 42 + bobY, 2, 3, glow);

        drawVRect(ctx, 39, 31 + bobY, 12, 5, bodyTones, { rimTop: true });
        drawVRect(ctx, 47, 35 + bobY, 6, 12, bodyTones, { rimTop: false });
        px(ctx, 49, 37 + bobY, 2, 2, neon);
        px(ctx, 49, 42 + bobY, 2, 3, glow);

        // 4 xúc tu giữa xòe mạnh xuống dưới (2 xúc tu lớp sau tối hơn 20%)
        drawVRect(ctx, 20, 34 + bobY, 5, 17, bodyTones, { far: true, rimTop: false });
        drawVRect(ctx, 31, 34 + bobY, 5, 17, bodyTones, { far: true, rimTop: false });
        drawVRect(ctx, 13, 33 + bobY, 5, 16, bodyTones, { rimTop: true });
        drawVRect(ctx, 38, 33 + bobY, 5, 16, bodyTones, { rimTop: true });
        px(ctx, 14, 41 + bobY, 2, 3, neon);
        px(ctx, 21, 44 + bobY, 2, 3, glow);
        px(ctx, 33, 44 + bobY, 2, 3, glow);
        px(ctx, 40, 41 + bobY, 2, 3, neon);
      } else {
        const coil = Math.round(ant * 2.5);
        // Lớp xúc tu sau tối hơn 20%
        drawVRect(ctx, 25 + Math.round(pulse * 0.5), 34 + bobY - coil, 6, 16, bodyTones, { far: true, rimTop: false });
        drawVRect(ctx, 11 + pulse + coil, 32 + bobY, 5, 14, bodyTones, { far: true, rimTop: false });
        drawVRect(ctx, 40 - pulse - coil, 32 + bobY, 5, 14, bodyTones, { far: true, rimTop: false });
        // Lớp xúc tu trước nổi khối
        drawVRect(ctx, 17 - Math.round(pulse * 0.5), 33 + bobY, 5, 17, bodyTones, { rimTop: true });
        drawVRect(ctx, 34 + Math.round(pulse * 0.5), 33 + bobY, 5, 17, bodyTones, { rimTop: true });
        // Hàng giác hút hồng neon sắc nét
        px(ctx, 18 - Math.round(pulse * 0.5), 39 + bobY, 2, 2, neon);
        px(ctx, 18 - Math.round(pulse * 0.5), 44 + bobY, 2, 2, glow);
        px(ctx, 35 + Math.round(pulse * 0.5), 39 + bobY, 2, 2, neon);
        px(ctx, 35 + Math.round(pulse * 0.5), 44 + bobY, 2, 2, glow);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const pulse = Math.round(pulseVal);
      const bobY = Math.round(breathY * 0.55 - str * 0.6);

      // Vây chóp đầu mũi tên nhìn từ phía sau
      drawVRect(ctx, 11, 8 + bobY, 10, 11, bodyTones, { far: true, rimTop: false });
      drawVRect(ctx, 35, 8 + bobY, 10, 11, bodyTones, { far: true, rimTop: false });
      drawVEllipse(ctx, 28, 17 + bobY, 11, 12, bodyTones, { rimTop: true });
      // Dải dạ quang lưng rực rỡ
      px(ctx, 21, 10 + bobY, 3, 12, neon);
      px(ctx, 32, 10 + bobY, 3, 12, neon);
      px(ctx, 26, 9 + bobY, 4, 14, neonD);
      px(ctx, 27, 11 + bobY, 2, 10, glow);

      // Chùm xúc tu trải dài phía sau đẩy nước (lớp sau tối hơn 20%)
      drawVRect(ctx, 26 + Math.round(pulse * 0.5), 31 + bobY, 4, 18, bodyTones, { far: true, rimTop: false });
      drawVRect(ctx, 12 + pulse, 29 + bobY, 5, 16, bodyTones, { far: true, rimTop: false });
      drawVRect(ctx, 39 - pulse, 29 + bobY, 5, 16, bodyTones, { far: true, rimTop: false });
      drawVRect(ctx, 19 - Math.round(pulse * 0.5), 30 + bobY, 5, 19, bodyTones, { rimTop: true });
      drawVRect(ctx, 32 + Math.round(pulse * 0.5), 30 + bobY, 5, 19, bodyTones, { rimTop: true });
      px(ctx, 20 - Math.round(pulse * 0.5), 42 + bobY, 2, 3, neon);
      px(ctx, 33 + Math.round(pulse * 0.5), 42 + bobY, 2, 3, neon);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const wave = Math.round(waveVal);
    const bobY = Math.round(breathY * 0.55 - str * 0.4 + ant * 0.4);
    const atkX = Math.round(str * 3.0 - ant * 1.5 + rec * 0.5);
    const gx = Math.round(glanceX * 0.4);
    const gy = Math.round(glanceY * 0.4);

    // 4a. CHÓP ĐẦU MŨ GIÁP VÂY MŨI TÊN KHỔNG LỒ BÊN TRÁI (+15% ĐIỂM NHẤN!)
    drawVRect(ctx, 2, 21 + bobY, 9, 12, bodyTones, { rimTop: false }); // Chóp nhọn phía sau
    drawVRect(ctx, 5, 13 + bobY, 12, 8, bodyTones, { far: true, rimTop: false }); // Vây mũi tên trên
    drawVRect(ctx, 5, 33 + bobY, 12, 8, bodyTones, { far: true, rimTop: false }); // Vây mũi tên dưới
    drawVEllipse(ctx, 17, 27 + bobY, 10, 10, bodyTones, { rimTop: true });
    // Dải dạ quang hồng neon sắc nét dọc chóp đầu
    px(ctx, 11, 22 + bobY, 11, 3, neon);
    px(ctx, 13, 23 + bobY, 7, 1, glow);
    px(ctx, 12, 29 + bobY, 9, 3, neon);

    // 4b. ĐẦU & MẮT ĐÁY VỰC CỠ LỚN + 1px SPECULAR GLINT
    const hx = 25 + Math.round(atkX * 0.4);
    drawVRect(ctx, hx, 19 + bobY, 11, 16, bodyTones, { rimTop: true });
    if (isBlink) {
      px(ctx, hx + 3 + gx, 25 + bobY + gy, 4, 1, pal.eye);
    } else {
      px(ctx, hx + 3 + gx, 23 + bobY + gy, 5, 5, pal.eyeWhite);
      px(ctx, hx + 5 + gx, 24 + bobY + gy, 3, 3, pal.eye);
      px(ctx, hx + 4 + gx, 24 + bobY + gy, 1, 1, '#ffffff');
    }

    // Mỏ vẹt Kraken đen sắc ngay gốc xúc tu
    px(ctx, 35 + Math.round(atkX * 0.6), 25 + bobY, 3, 4, beak);

    // 4c. CHÙM XÚC TU CƠ BẮP VƯƠN VỀ BÊN PHẢI (QUẤT DỮ DỘI 3 PHA KHI ATTACK!)
    if (whipPhase) {
      // 2 xúc tu lớp xa (tối hơn 20%)
      drawVRect(ctx, 36, 23 + bobY, 17, 4, bodyTones, { far: true, rimTop: false });
      // 2 xúc tu săn mồi vươn cực dài quất xé con mồi + vệt sáng hồng trắng!
      drawVRect(ctx, 35, 18 + bobY, 15, 4, bodyTones, { rimTop: true });
      px(ctx, 47, 15 + bobY, 6, 4, neon);
      px(ctx, 51, 14 + bobY, 3, 3, glow);

      drawVRect(ctx, 35, 32 + bobY, 15, 4, bodyTones, { rimTop: true });
      px(ctx, 47, 35 + bobY, 6, 4, neon);
      px(ctx, 51, 37 + bobY, 3, 3, glow);

      // Xúc tu trung tâm lớp gần lao thẳng về trước
      drawVRect(ctx, 36, 28 + bobY, 16, 4, bodyTones, { rimTop: true });
      px(ctx, 41, 24 + bobY, 2, 2, neon);
      px(ctx, 47, 24 + bobY, 2, 2, glow);
      px(ctx, 43, 29 + bobY, 2, 2, neon);
      px(ctx, 49, 29 + bobY, 2, 2, glow);
    } else {
      const coilX = Math.round(ant * 3);
      // 2 lớp xúc tu bên xa (tối hơn 20%)
      drawVRect(ctx, 35 - coilX, 19 + bobY + Math.round(wave * 0.6), 14, 4, bodyTones, { far: true, rimTop: false });
      drawVRect(ctx, 35 - coilX, 32 + bobY - Math.round(wave * 0.6), 13, 4, bodyTones, { far: true, rimTop: false });
      // 2 lớp xúc tu bên gần nổi khối
      drawVRect(ctx, 35 - coilX, 23 + bobY - Math.round(wave * 0.4), 17, 4, bodyTones, { rimTop: true });
      drawVRect(ctx, 35 - coilX, 28 + bobY + Math.round(wave * 0.4), 16, 4, bodyTones, { rimTop: true });
      // Hàng giác hút hồng neon chạy dọc xúc tu
      px(ctx, 39 - coilX, 24 + bobY - Math.round(wave * 0.4), 2, 2, neon);
      px(ctx, 45 - coilX, 24 + bobY - Math.round(wave * 0.4), 2, 2, glow);
      px(ctx, 41 - coilX, 29 + bobY + Math.round(wave * 0.4), 2, 2, neon);
      px(ctx, 47 - coilX, 29 + bobY + Math.round(wave * 0.4), 2, 2, neon);
    }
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

    // Hit-flash trắng hoặc tint xác thú (isCorpse) sạch sắc nét không lem bóng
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

    const yOff = (tf.inWater ? 6 : 4) * tf.totalScale;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH);
  }

  const TUSOTEUTHIS_MODEL = {
    id: 'tusoteuthis',
    name: 'Tusoteuthis',
    habitat: 'water',
    weightClass: 'colossal',
    limbCount: 6,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 88,
    displayH: 88,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Kraken khổng lồ, bán kính chạm rộng ~24%)
    touchRadius: 54,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.42,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -44 },
      up:    { x: 0,   y: -44 },
      left:  { x: -12, y: -36 },
      right: { x: 12,  y: -36 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -34 },
      up:    { x: 0,  y: -34 },
      left:  { x: -2, y: -32 },
      right: { x: 2,  y: -32 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -34 },
      up:    { x: 0,  y: -34 },
      left:  { x: -2, y: -32 },
      right: { x: 2,  y: -32 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -32 },
      left:  { x: -28, y: -24 },
      right: { x: 28,  y: -24 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi phun mực / bắn chiêu đặc biệt từ mỏ Kraken
    muzzleAnchor: {
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -34 },
      left:  { x: -32, y: -24 },
      right: { x: 32,  y: -24 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isBlink = frameName === 'idle_b';
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0),
        glanceX: 0,
        glanceY: 0,
        pulse: isSwimA ? -2 : isSwimB ? 2 : 0,
        wave: isSwimA ? -3 : isSwimB ? 3 : 0
      };
      renderTusoteuthisPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với chùm xúc tu đẩy phản lực uốn sóng & quất xúc tu Kraken 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const t0 = tailSegs[0] || { dx: 0, dy: 0 };
      const t1 = tailSegs[1] || t0;
      const limbPulse = (limbs[0] && limbs[0].y) ? limbs[0].y * 1.4 : 0;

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
        pulse: limbPulse + t0.dx * 0.9,
        wave: t1.dy * 1.8 + limbPulse * 0.8
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderTusoteuthisPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[TUSOTEUTHIS_MODEL.id] = TUSOTEUTHIS_MODEL;
})();



