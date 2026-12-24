/**
 * Đường dẫn lưu file: data/models/model_swamp_spider.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #24 (Đợt 5 — Đầm Lầy & Thủy Sinh Cận Bờ)
 * Loài: Nhện Đầm Lầy (id: 'swamp_spider') — Hệ Nước/Đầm Lầy | Tier 1 (Bắn Độc Tầm Xa RANGED #8aff42, ⚥)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 44x44 chuẩn gốc, weightClass 'light',
 *   limbCount 8 (8 chân khớp nhọn bước so le 4+4), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 44x44 tái sử dụng.
 * - Giải phẫu đặc trưng: Bụng nhện căng tròn mang hoa văn đồng hồ cát dạ quang xanh độc (+15% điểm nhấn, #9eff42)
 *   trên nền vỏ kitin tím thẫm (#4f3859) 3 sắc độ thể tích, 8 chân khớp gập khuỷu sắc nét (4 chân bên xa tối hơn 20%),
 *   cụm 4 mắt phát sáng có điểm phản quang 1px và cặp nanh kìm (chelicerae) rỉ độc.
 * - Chuyển động sinh học: Bước chạy so le 8 chân bám đất (gait.limbs), nhịp phập phồng bụng nhện (breath.ribShiftY + tail0),
 *   chớp mắt & đảo mắt (glance), đòn PHUN NỌC ĐỘC 3 pha (Anticipation: nhổm chân trước tụ cầu nọc -> Strike: phóng nọc tại
 *   muzzleAnchor -> Recoil), hitFlash, KO (lật ngửa bụng lên trời, 8 chân co quắp kinh điển) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (38px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 44x44 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 44;
  const CELL_H = 44;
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
   * Dựng hình giải phẫu Nhện Đầm Lầy HD Pixel Art 2.5D vào cell 44x44
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderSwampSpiderPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const shellTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const elemId = pal.elemId || null;
    const venomBase = !elemId ? (pal.accent || '#9eff42')
      : elemId === 'fire' ? '#ff8a3d'
      : elemId === 'ice' ? '#7ef6ff'
      : elemId === 'electric' ? '#fff466'
      : elemId === 'shadow' ? '#d580ff'
      : (pal.accent || '#9eff42');
    const venomDark = !elemId ? (pal.accentDark || farColor(venomBase, 0.26)) : farColor(venomBase, 0.26);
    const venomLight = !elemId ? '#e6ffc7'
      : elemId === 'fire' ? '#ffe0b8'
      : elemId === 'ice' ? '#e8fdff'
      : elemId === 'electric' ? '#ffffd6'
      : '#f3d9ff';
    const fang = '#221829';

    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = pose.breathY || 0;
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const sA = pose.strideA || 0;
    const sB = pose.strideB || 0;
    const liftA = pose.liftA || 0;
    const liftB = pose.liftB || 0;
    const abdSwayX = pose.abdSwayX || 0;
    const abdSwayY = pose.abdSwayY || 0;

    const chargePhase = isAtk && ant > 0.18 && str <= 0.18;
    const strikePhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Lật ngửa bụng lên trời, 8 chân co quắp gập vào trong cực rõ ràng!
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // 4 chân bên xa co quắp chĩa lên trời (tối hơn 20%)
      for (let i = 0; i < 4; i++) {
        const lx = 17 + i * 5;
        drawVRect(ctx, lx, 14 + (i % 2), 3, 9, shellTones, { far: true, rimTop: false });
        px(ctx, lx - 2, 12 + (i % 2), 4, 3, shellTones.farMidShadow);
      }

      // Bụng tròn lớn lật ngửa bên trái (3 sắc độ thể tích)
      drawVEllipse(ctx, 15, 28, 8, 7, shellTones, { rimTop: true });
      px(ctx, 11, 25, 6, 4, venomDark);
      px(ctx, 12, 26, 4, 2, venomBase);

      // Phần đầu-ngực nằm ngửa bên phải
      drawVRect(ctx, 22, 25, 11, 9, shellTones, { rimTop: false });
      px(ctx, 24, 26, 7, 6, shellTones.base);
      // Cặp nanh kìm buông rũ
      px(ctx, 32, 28, 3, 4, fang);
      // Cụm mắt tắt tối
      px(ctx, 29, 27, 2, 1, '#12141c');
      px(ctx, 29, 30, 2, 1, '#12141c');

      // 4 chân bên gần co quắp móc vào trong
      for (let i = 0; i < 4; i++) {
        const lx = 15 + i * 5;
        drawVRect(ctx, lx, 16 + (i % 2), 3, 9, shellTones, { rimTop: true });
        px(ctx, lx - 2, 14 + (i % 2), 4, 3, shellTones.deep);
      }
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.55 - str * 0.6 + ant * 0.5);
      const rearLift = Math.round(-(ant * 3.5 + str * 4.5 + rec * 1.0));
      const gx = Math.round(glanceX * 0.6);
      const gy = Math.round(glanceY * 0.4);
      const ax = Math.round(abdSwayX * 0.7);

      // 4 cặp chân khớp nhọn 2 bên (trái & phải, so le 4+4)
      // Cặp sau cùng (gập cao sau bụng - tối hơn 20% vì ở sâu phía sau)
      drawVRect(ctx, 6, 13 + bobY + sA, 6, 3, shellTones, { far: true, rimTop: false });
      drawVRect(ctx, 4, 15 + bobY + sA + liftA, 3, 9, shellTones, { far: true, rimTop: false });
      drawVRect(ctx, 32, 13 + bobY + sB, 6, 3, shellTones, { far: true, rimTop: false });
      drawVRect(ctx, 37, 15 + bobY + sB + liftB, 3, 9, shellTones, { far: true, rimTop: false });

      // Cặp giữa sau
      drawVRect(ctx, 4, 19 + bobY + sB, 7, 3, shellTones, { rimTop: true });
      px(ctx, 2, 21 + bobY + sB + liftB, 3, 9, shellTones.deep);
      drawVRect(ctx, 33, 19 + bobY + sA, 7, 3, shellTones, { rimTop: true });
      px(ctx, 39, 21 + bobY + sA + liftA, 3, 9, shellTones.deep);

      // Cặp giữa trước
      drawVRect(ctx, 5, 25 + bobY + sA, 7, 3, shellTones, { rimTop: true });
      drawVRect(ctx, 3, 27 + bobY + sA + liftA, 3, 8, shellTones, { rimTop: false });
      drawVRect(ctx, 32, 25 + bobY + sB, 7, 3, shellTones, { rimTop: true });
      drawVRect(ctx, 38, 27 + bobY + sB + liftB, 3, 8, shellTones, { rimTop: false });

      // Cặp trước cùng (nhổm cao uy hiếp khi phun độc!)
      drawVRect(ctx, 9, 28 + bobY + sB + rearLift, 5, 4, shellTones, { rimTop: true });
      drawVRect(ctx, 7, 31 + bobY + sB + rearLift, 3, 6, shellTones, { rimTop: false });
      drawVRect(ctx, 30, 28 + bobY + sA + rearLift, 5, 4, shellTones, { rimTop: true });
      drawVRect(ctx, 34, 31 + bobY + sA + rearLift, 3, 6, shellTones, { rimTop: false });

      // BỤNG NHỆN CĂNG TRÒN VỚI HOA VĂN ĐỒNG HỒ CÁT ĐỘC (+15% ĐIỂM NHẤN!)
      drawVEllipse(ctx, 22 + ax, 15 + bobY, 9, 8, shellTones, { rimTop: true });
      px(ctx, 18 + ax, 10 + bobY, 8, 3, venomBase);
      px(ctx, 20 + ax, 13 + bobY, 4, 3, venomDark);
      px(ctx, 19 + ax, 16 + bobY, 6, 3, venomBase);
      px(ctx, 20 + ax, 11 + bobY, 4, 1, venomLight);

      // Phần đầu-ngực (cephalothorax) phía trước
      drawVRect(ctx, 15, 20 + bobY, 14, 11, shellTones, { rimTop: true });

      // Cụm 4 mắt phát sáng xanh độc + 1px specular glint
      if (isBlink) {
        px(ctx, 17 + gx, 25 + bobY + gy, 10, 1, venomDark);
      } else {
        px(ctx, 17 + gx, 24 + bobY + gy, 2, 2, venomBase);
        px(ctx, 20 + gx, 24 + bobY + gy, 2, 3, venomBase);
        px(ctx, 20 + gx, 24 + bobY + gy, 1, 1, '#ffffff');
        px(ctx, 22 + gx, 24 + bobY + gy, 2, 3, venomBase);
        px(ctx, 23 + gx, 24 + bobY + gy, 1, 1, '#ffffff');
        px(ctx, 25 + gx, 24 + bobY + gy, 2, 2, venomBase);
      }

      // Cặp nanh kìm sắc nhọn & cầu nọc phát sáng 3 pha khi phun độc!
      const fangSpread = (chargePhase || strikePhase) ? 1 : 0;
      px(ctx, 17 - fangSpread, 29 + bobY, 3, 5, fang);
      px(ctx, 24 + fangSpread, 29 + bobY, 3, 5, fang);
      px(ctx, 18 - fangSpread, 32 + bobY, 1, 2, venomBase);
      px(ctx, 25 + fangSpread, 32 + bobY, 1, 2, venomBase);
      if (strikePhase) {
        px(ctx, 19, 31 + bobY, 6, 6, venomBase);
        px(ctx, 20, 32 + bobY, 4, 4, venomLight);
        px(ctx, 21, 33 + bobY, 2, 2, '#ffffff');
      } else if (chargePhase) {
        px(ctx, 20, 32 + bobY, 4, 4, venomBase);
        px(ctx, 21, 33 + bobY, 2, 2, venomLight);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.55 - str * 0.6);
      const rearLift = Math.round(-(ant * 2.5 + str * 3.5));
      const ax = Math.round(abdSwayX * 0.8);

      // 4 cặp chân khớp 2 bên
      drawVRect(ctx, 8, 10 + bobY + sA + rearLift, 6, 3, shellTones, { far: true, rimTop: false });
      drawVRect(ctx, 6, 7 + bobY + sA + rearLift, 3, 5, shellTones, { far: true, rimTop: false });
      drawVRect(ctx, 30, 10 + bobY + sB + rearLift, 6, 3, shellTones, { far: true, rimTop: false });
      drawVRect(ctx, 35, 7 + bobY + sB + rearLift, 3, 5, shellTones, { far: true, rimTop: false });

      drawVRect(ctx, 5, 16 + bobY + sB, 7, 3, shellTones, { rimTop: true });
      px(ctx, 3, 18 + bobY + sB + liftB, 3, 8, shellTones.deep);
      drawVRect(ctx, 32, 16 + bobY + sA, 7, 3, shellTones, { rimTop: true });
      px(ctx, 38, 18 + bobY + sA + liftA, 3, 8, shellTones.deep);

      drawVRect(ctx, 5, 23 + bobY + sA, 7, 3, shellTones, { rimTop: true });
      drawVRect(ctx, 3, 25 + bobY + sA + liftA, 3, 9, shellTones, { rimTop: false });
      drawVRect(ctx, 32, 23 + bobY + sB, 7, 3, shellTones, { rimTop: true });
      drawVRect(ctx, 38, 25 + bobY + sB + liftB, 3, 9, shellTones, { rimTop: false });

      drawVRect(ctx, 8, 29 + bobY + sB, 6, 3, shellTones, { rimTop: true });
      drawVRect(ctx, 6, 31 + bobY + sB + liftB, 3, 7, shellTones, { rimTop: false });
      drawVRect(ctx, 30, 29 + bobY + sA, 6, 3, shellTones, { rimTop: true });
      drawVRect(ctx, 35, 31 + bobY + sA + liftA, 3, 7, shellTones, { rimTop: false });

      // Đầu-ngực phía trên & tia nọc khi strike hướng lên
      if (strikePhase) {
        px(ctx, 19, 6 + bobY, 6, 5, venomBase);
        px(ctx, 21, 7 + bobY, 2, 2, venomLight);
      }
      drawVRect(ctx, 16, 11 + bobY, 12, 10, shellTones, { rimTop: true });

      // Bụng nhện lớn quay về sau với hoa văn đồng hồ cát độc rực rỡ!
      drawVEllipse(ctx, 22 + ax, 26 + bobY, 10, 9, shellTones, { rimTop: true });
      px(ctx, 17 + ax, 21 + bobY, 10, 4, venomBase);
      px(ctx, 19 + ax, 25 + bobY, 6, 3, venomDark);
      px(ctx, 18 + ax, 28 + bobY, 8, 4, venomBase);
      px(ctx, 20 + ax, 22 + bobY, 4, 2, venomLight);
      // Núm nhả tơ phía cuối bụng
      px(ctx, 20 + ax, 34 + bobY, 4, 3, shellTones.deep);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.55 - str * 0.5 + ant * 0.5);
    const atkX = Math.round(str * 2.4 - ant * 1.0 + rec * 0.5);
    const rearLift = Math.round(-(ant * 4.0 + str * 5.0 + rec * 1.0));
    const ay = Math.round(abdSwayY * 0.6);
    const gx = Math.round(glanceX * 0.4);
    const gy = Math.round(glanceY * 0.4);

    // 4a. 4 CHÂN BÊN XA (tối hơn 20% tạo chiều sâu 2.5D chuẩn)
    drawVRect(ctx, 11 + sB * 0.5, 24 + bobY + liftB * 0.5, 3, 10, shellTones, { far: true, rimTop: false });
    drawVRect(ctx, 17 + sA * 0.5, 25 + bobY + liftA * 0.5, 3, 10, shellTones, { far: true, rimTop: false });
    drawVRect(ctx, 23 + sB * 0.5, 25 + bobY + liftB * 0.5, 3, 10, shellTones, { far: true, rimTop: false });
    drawVRect(ctx, 29 + sA * 0.5, 24 + bobY + rearLift, 3, 10, shellTones, { far: true, rimTop: false });

    // 4b. BỤNG NHỆN CĂNG TRÒN LỚN BÊN TRÁI 3 SẮC ĐỘ THỂ TÍCH (+15% ĐIỂM NHẤN!)
    drawVEllipse(ctx, 14, 20 + bobY + ay, 9, 8, shellTones, { rimTop: true });
    px(ctx, 9, 16 + bobY + ay, 8, 3, venomBase);
    px(ctx, 11, 19 + bobY + ay, 5, 3, venomDark);
    px(ctx, 10, 22 + bobY + ay, 7, 2, venomBase);
    px(ctx, 11, 16 + bobY + ay, 4, 1, venomLight);
    // Núm nhả tơ phía sau
    px(ctx, 3, 21 + bobY + ay, 3, 4, shellTones.midShadow);

    // 4c. PHẦN ĐẦU-NGỰC SĂN CHẮC NỐI BỤNG VỚI NANH
    drawVRect(ctx, 21 + atkX * 0.5, 18 + bobY, 13, 11, shellTones, { rimTop: true });

    // 4d. 4 CHÂN KHỚP NHỌN BÊN GẦN (gập khuỷu cao sắc nét, di chuyển so le 4+4 mượt mà!)
    // Chân sau
    drawVRect(ctx, 11 + sA * 0.6, 21 + bobY, 4, 4, shellTones, { rimTop: true });
    drawVRect(ctx, 7 + sA * 0.8, 24 + bobY, 4, 3, shellTones, { rimTop: true });
    drawVRect(ctx, 5 + sA, 26 + bobY + liftA, 3, 11, shellTones, { rimTop: false });
    // Chân giữa sau
    drawVRect(ctx, 17 + sB * 0.6, 22 + bobY, 4, 4, shellTones, { rimTop: true });
    drawVRect(ctx, 14 + sB * 0.8, 25 + bobY, 4, 3, shellTones, { rimTop: true });
    drawVRect(ctx, 13 + sB, 27 + bobY + liftB, 3, 11, shellTones, { rimTop: false });
    // Chân giữa trước
    drawVRect(ctx, 23 + sA * 0.6, 22 + bobY, 4, 4, shellTones, { rimTop: true });
    drawVRect(ctx, 22 + sA * 0.8, 25 + bobY, 4, 3, shellTones, { rimTop: true });
    drawVRect(ctx, 22 + sA, 27 + bobY + liftA, 3, 11, shellTones, { rimTop: false });
    // Chân trước cùng (vươn cao uy hiếp khi phun độc attack!)
    drawVRect(ctx, 28 + sB * 0.4, 21 + bobY + rearLift * 0.6, 5, 4, shellTones, { rimTop: true });
    drawVRect(ctx, 31 + sB * 0.6, 23 + bobY + rearLift, 4, 4, shellTones, { rimTop: true });
    drawVRect(ctx, 33 + sB * 0.8, 26 + bobY + rearLift, 3, 10, shellTones, { rimTop: false });

    // 4e. CỤM MẮT PHÁT SÁNG XANH ĐỘC BÊN PHẢI + 1px SPECULAR GLINT
    if (isBlink) {
      px(ctx, 29 + atkX + gx, 21 + bobY + gy, 4, 1, venomDark);
    } else {
      px(ctx, 29 + atkX + gx, 20 + bobY + gy, 2, 2, venomBase);
      px(ctx, 32 + atkX + gx, 20 + bobY + gy, 2, 3, venomBase);
      px(ctx, 32 + atkX + gx, 20 + bobY + gy, 1, 1, '#ffffff');
      px(ctx, 30 + atkX + gx, 23 + bobY + gy, 2, 2, venomBase);
    }

    // 4f. CẶP NANH KÌM SẮC & CẦU NỌC ĐỘC 3 PHA TẠI MUZZLEANCHOR KHI ATTACK!
    px(ctx, 33 + atkX, 24 + bobY, 4, 5, fang);
    px(ctx, 35 + atkX, 27 + bobY, 2, 2, venomBase);
    if (strikePhase) {
      px(ctx, 36 + atkX, 22 + bobY, 6, 6, venomBase);
      px(ctx, 37 + atkX, 23 + bobY, 4, 4, venomLight);
      px(ctx, 38 + atkX, 24 + bobY, 2, 2, '#ffffff');
    } else if (chargePhase) {
      px(ctx, 36 + atkX, 24 + bobY, 4, 4, venomBase);
      px(ctx, 37 + atkX, 25 + bobY, 2, 2, venomLight);
    }
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 44x44 tái sử dụng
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

  const SWAMP_SPIDER_MODEL = {
    id: 'swamp_spider',
    name: 'Nhện Đầm Lầy',
    habitat: 'water',
    weightClass: 'light',
    limbCount: 8,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 60,
    displayH: 60,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 1 thân nhện xòe chân rộng, bán kính chạm rộng ~25%)
    touchRadius: 38,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.40,
    tailOverlayRatio: 0.42,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -29 },
      left:  { x: -16, y: -23 },
      right: { x: 16,  y: -23 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -23 },
      up:    { x: 0,  y: -23 },
      left:  { x: 2,  y: -23 },
      right: { x: -2, y: -23 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -23 },
      up:    { x: 0,  y: -23 },
      left:  { x: 2,  y: -23 },
      right: { x: -2, y: -23 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -28 },
      left:  { x: -21, y: -19 },
      right: { x: 21,  y: -19 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js bắn đạn độc #8aff42 chuẩn ngay cặp nanh!
    muzzleAnchor: {
      down:  { x: 0,   y: -13 },
      up:    { x: 0,   y: -30 },
      left:  { x: -23, y: -19 },
      right: { x: 23,  y: -19 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isHoriz = dir === 'left' || dir === 'right';
      const step = isHoriz ? 3 : 2;

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0),
        glanceX: 0,
        glanceY: 0,
        strideA: isWalkA ? (isHoriz ? step : -step) : isWalkB ? (isHoriz ? -step : step) : 0,
        strideB: isWalkA ? (isHoriz ? -step : step) : isWalkB ? (isHoriz ? step : -step) : 0,
        liftA: isWalkA ? -1 : 0,
        liftB: isWalkB ? -1 : 0,
        abdSwayX: isWalkA ? -0.5 : isWalkB ? 0.5 : 0,
        abdSwayY: 0
      };
      renderSwampSpiderPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với 8 chân bước so le 4+4, phập phồng bụng độc & phun nọc 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const legA = limbs[0] || { x: 0, y: 0 };
      const legB = limbs[1] || { x: 0, y: 0 };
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
        strideA: Math.round((legA.x || 0) * 1.15),
        strideB: Math.round((legB.x || 0) * 1.15),
        liftA: Math.round((legA.y || 0) * 0.7),
        liftB: Math.round((legB.y || 0) * 0.7),
        abdSwayX: t0.dx || 0,
        abdSwayY: t0.dy || 0
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderSwampSpiderPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[SWAMP_SPIDER_MODEL.id] = SWAMP_SPIDER_MODEL;
})();



