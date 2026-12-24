/**
 * Đường dẫn lưu file: data/models/model_lava_beetle.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #16 (Mở đầu Đợt 4 — Núi Lửa & Đầm Lầy)
 * Loài: Bọ Dung Nham (id: 'lava_beetle') — Hệ Cạn | Tier 1 (Giáp Núi Lửa HP 240, ⚙ Vô tính, Farm Đá)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'medium', limbCount 6 (dáng đi tripod 6 chân),
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas 48x48 tái sử dụng.
 * - Giải phẫu đặc trưng: Bọ cánh cứng tê giác bọc giáp đá núi lửa vòm tròn dày 3 sắc độ thể tích (#a82c1d),
 *   sừng tê giác cong lớn (+15% điểm nhấn) ở đầu mũi ánh chóp dung nham, mai cánh cứng xẻ rãnh nứt dung nham
 *   vàng rực (#ffd242), 6 chân giáp bước luân phiên (3 chân xa tối hơn 20%).
 * - Chuyển động sinh học: Nhịp thở phồng mai & xung sáng rãnh dung nham, 6 chân giáp bước vòng cung bám đất,
 *   liếc đầu & mắt rực có điểm phản quang 1px, đòn HÚC SỪNG & HÉ MAI DUNG NHAM 3 pha
 *   (Anticipation cúi thấp -> Strike bật sừng + hé mai lóe lõi trắng nóng -> Recoil khép mai),
 *   hitFlash, KO (dung nham hạ nhiệt sẫm dịu) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (35px), headAnchor, spineAnchor/saddleAnchor & mouthAnchor 4 hướng.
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
   * Dựng hình giải phẫu Bọ Dung Nham HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderLavaBeetlePose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;
    const makeTones = (shading && shading.volumetricTones)
      ? shading.volumetricTones
      : (hex) => ({
        base: hex, midShadow: pal.dark, deep: pal.deep, rimHighlight: pal.light,
        farBase: pal.farBase || pal.dark, farMidShadow: pal.farDark || pal.deep, farRim: pal.farRim || pal.base
      });

    const shellTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const obsidianTones = makeTones(pal.deep, 0.20);
    const elemId = pal.elemId || null;

    // Màu dung nham/lõi thích ứng theo nguyên tố (mặc định vàng rực #ffd242 & cam lửa #ff6a26)
    const magma = elemId === 'ice' ? '#7ff2ff'
      : elemId === 'electric' ? '#fff066'
      : elemId === 'shadow' ? '#c87eff'
      : (pal.accent || '#ffd242');
    const ember = elemId === 'ice' ? '#2cb6d9'
      : elemId === 'electric' ? '#45d7ff'
      : elemId === 'shadow' ? '#7b38cf'
      : '#ff6a26';
    const magmaD = elemId === 'ice' ? '#1c6c85'
      : elemId === 'electric' ? '#8c7d20'
      : elemId === 'shadow' ? '#4b1e82'
      : (pal.accentDark || '#a85a14');
    const magmaHot = elemId === 'ice' ? '#e8ffff'
      : elemId === 'electric' ? '#ffffff'
      : elemId === 'shadow' ? '#f0d6ff'
      : '#fff6c2';

    const isKO = !!pose.isKO;
    const isPulse = !!pose.isPulse;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = pose.breathY || 0;
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const limbs = pose.limbs || [];
    const l0 = limbs[0] || { x: 0, y: 0 };
    const l1 = limbs[1] || { x: 0, y: 0 };
    const l2 = limbs[2] || { x: 0, y: 0 };
    const l3 = limbs[3] || { x: 0, y: 0 };
    const l4 = limbs[4] || { x: 0, y: 0 };
    const l5 = limbs[5] || { x: 0, y: 0 };

    const flarePhase = isAtk && str > 0.22;
    const hotGlow = flarePhase || isPulse || ant > 0.45;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Nằm nghiêng bẹt sát đất, 6 chân giáp co quắp vào trong, vân dung nham hạ nhiệt sẫm dịu
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // 3 chân xa co quắp (tối hơn 20%)
      drawVRect(ctx, 14, 34, 4, 4, shellTones, { far: true, rimTop: false });
      drawVRect(ctx, 20, 34, 4, 4, shellTones, { far: true, rimTop: false });
      drawVRect(ctx, 26, 34, 4, 4, shellTones, { far: true, rimTop: false });

      // 3 chân gần co quắp phía dưới
      drawVRect(ctx, 13, 35, 4, 4, obsidianTones, { rimTop: false });
      drawVRect(ctx, 19, 35, 4, 4, obsidianTones, { rimTop: false });
      drawVRect(ctx, 25, 35, 4, 4, obsidianTones, { rimTop: false });

      // Vòm mai cánh cứng nằm nghiêng
      drawVEllipse(ctx, 20, 29, 12, 7, shellTones, { rimTop: true });
      px(ctx, 11, 20, 18, 3, shellTones.rimHighlight);
      px(ctx, 10, 32, 20, 4, shellTones.midShadow);
      // Rãnh nứt dung nham hạ nhiệt (cam sẫm thay vì vàng chói)
      px(ctx, 14, 23, 2, 7, magmaD);
      px(ctx, 21, 24, 3, 6, magmaD);

      // Đầu giáp & Sừng tê giác gục sát đất bên phải
      drawVRect(ctx, 30, 25, 9, 9, obsidianTones, { rimTop: true });
      drawVRect(ctx, 37, 26, 7, 4, obsidianTones, { rimTop: false });
      px(ctx, 41, 24, 3, 4, magmaD); // Đầu sừng hạ nhiệt
      // Mắt nhắm vạch tối
      px(ctx, 33, 28, 3, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.6 - str * 1.2 + ant * 1.0);
      const atkPush = Math.round(str * 3.0 - ant * 1.2 + rec * 0.6);
      const hornLift = Math.round(-str * 3.2 + ant * 1.8);
      const headX = Math.round(glanceX * 1.2);
      const headY = Math.round(bobY + atkPush + glanceY * 0.8);

      // 3 cặp chân giáp chắc khỏe hai bên (tripod gait bám đất)
      const leftLegs = [l0, l2, l4];
      const rightLegs = [l1, l3, l5];
      for (let i = 0; i < 3; i++) {
        const ly = 23 + i * 4 + bobY;
        const stepL = Math.round(leftLegs[i].y * 0.75 + leftLegs[i].x * 0.35);
        const stepR = Math.round(rightLegs[i].y * 0.75 + rightLegs[i].x * 0.35);
        const isRearFar = i === 0;
        drawVRect(ctx, 7, ly + stepL, 6, 3, shellTones, { far: isRearFar, rimTop: !isRearFar });
        px(ctx, 5, ly + 2 + stepL, 3, 4, isRearFar ? shellTones.farMidShadow : shellTones.deep);
        drawVRect(ctx, 35, ly + stepR, 6, 3, shellTones, { far: isRearFar, rimTop: !isRearFar });
        px(ctx, 40, ly + 2 + stepR, 3, 4, isRearFar ? shellTones.farMidShadow : shellTones.deep);
      }

      // Vòm mai cánh cứng đá núi lửa cao dày 3 sắc độ thể tích
      const wingSpread = flarePhase ? 1 : 0;
      drawVEllipse(ctx, 24, 22 + bobY, 12 + wingSpread, 10, shellTones, { rimTop: true });
      px(ctx, 15, 11 + bobY, 18, 3, shellTones.rimHighlight);
      px(ctx, 14, 29 + bobY, 20, 4, shellTones.midShadow);

      // Khe xẻ giữa mai + Vân dung nham nứt rực (hé sáng trắng nóng khi Strike!)
      const slitW = flarePhase ? 4 : 2;
      px(ctx, 24 - slitW / 2, 12 + bobY, slitW, 14, flarePhase ? magmaHot : (hotGlow ? magma : ember));
      px(ctx, 16 - wingSpread, 17 + bobY, 5, 2, hotGlow ? magma : ember);
      px(ctx, 27 + wingSpread, 17 + bobY, 5, 2, hotGlow ? magma : ember);
      px(ctx, 18 - wingSpread, 22 + bobY, 3, 2, flarePhase ? magmaHot : magma);
      px(ctx, 27 + wingSpread, 22 + bobY, 3, 2, flarePhase ? magmaHot : magma);

      // Khiên đầu giáp tối chắc chắn phía trước
      drawVRect(ctx, 15 + headX, 25 + headY, 18, 10, obsidianTones, { rimTop: true });
      px(ctx, 17 + headX, 24 + headY, 14, 3, shellTones.midShadow);

      // Đôi mắt phát sáng vàng rực dưới khiên trán + 1px specular
      const eyeCol = hotGlow ? magmaHot : magma;
      px(ctx, 17 + headX, 29 + headY, 3, 2, eyeCol);
      px(ctx, 18 + headX, 29 + headY, 1, 1, '#ffffff');
      px(ctx, 28 + headX, 29 + headY, 3, 2, eyeCol);
      px(ctx, 29 + headX, 29 + headY, 1, 1, '#ffffff');

      // SỪNG TÊ GIÁC CONG KHỔNG LỒ (+15% điểm nhấn) nhô thẳng phía trước!
      drawVRect(ctx, 21 + headX, 29 + headY + hornLift, 6, 9, obsidianTones, { rimTop: true });
      px(ctx, 22 + headX, 27 + headY + hornLift, 4, 10, shellTones.deep);
      // Chóp sừng rực dung nham nóng chảy
      px(ctx, 22 + headX, 34 + headY + hornLift, 4, 4, flarePhase ? magmaHot : magma);
      px(ctx, 23 + headX, 37 + headY + hornLift, 2, 2, ember);
      if (flarePhase) {
        px(ctx, 20 + headX, 36 + headY + hornLift, 2, 2, magmaHot);
        px(ctx, 26 + headX, 36 + headY + hornLift, 2, 2, magmaHot);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.6 - str * 1.2 + ant * 1.0);
      const hornUp = Math.round(-str * 3.2 + ant * 1.5);

      // 3 cặp chân giáp hai bên
      const leftLegs = [l0, l2, l4];
      const rightLegs = [l1, l3, l5];
      for (let i = 0; i < 3; i++) {
        const ly = 21 + i * 4 + bobY;
        const stepL = Math.round(leftLegs[i].y * 0.75 + leftLegs[i].x * 0.35);
        const stepR = Math.round(rightLegs[i].y * 0.75 + rightLegs[i].x * 0.35);
        const isFrontFar = i === 0;
        drawVRect(ctx, 7, ly + stepL, 6, 3, shellTones, { far: isFrontFar, rimTop: !isFrontFar });
        px(ctx, 5, ly + 2 + stepL, 3, 4, isFrontFar ? shellTones.farMidShadow : shellTones.deep);
        drawVRect(ctx, 35, ly + stepR, 6, 3, shellTones, { far: isFrontFar, rimTop: !isFrontFar });
        px(ctx, 40, ly + 2 + stepR, 3, 4, isFrontFar ? shellTones.farMidShadow : shellTones.deep);
      }

      // Sừng tê giác nhô cao phía trước đầu (trên màn hình)
      drawVRect(ctx, 21, 6 + bobY + hornUp, 6, 8, obsidianTones, { rimTop: true });
      px(ctx, 22, 4 + bobY + hornUp, 4, 4, flarePhase ? magmaHot : magma);
      if (flarePhase) {
        px(ctx, 23, 2 + bobY + hornUp, 2, 2, magmaHot);
      }

      // Khiên cổ giáp
      drawVRect(ctx, 16, 12 + bobY, 16, 6, obsidianTones, { rimTop: true });

      // Vòm mai cánh cứng lớn rực vân dung nham
      const wingSpread = flarePhase ? 1 : 0;
      drawVEllipse(ctx, 24, 26 + bobY, 12 + wingSpread, 11, shellTones, { rimTop: true });
      px(ctx, 15, 15 + bobY, 18, 3, shellTones.rimHighlight);
      px(ctx, 14, 34 + bobY, 20, 4, shellTones.midShadow);

      // Đường xẻ giữa 2 cánh cứng + vân dung nham đối xứng cực rõ
      const slitW = flarePhase ? 4 : 2;
      px(ctx, 24 - slitW / 2, 16 + bobY, slitW, 19, flarePhase ? magmaHot : (hotGlow ? magma : ember));
      px(ctx, 15 - wingSpread, 22 + bobY, 6, 2, magma);
      px(ctx, 27 + wingSpread, 22 + bobY, 6, 2, magma);
      px(ctx, 16 - wingSpread, 29 + bobY, 5, 2, hotGlow ? magmaHot : ember);
      px(ctx, 27 + wingSpread, 29 + bobY, 5, 2, hotGlow ? magmaHot : ember);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.6 - str * 1.1 + ant * 1.0);
    // 3 pha Húc Sừng & Hé Mai Dung Nham:
    // Anticipation: hạ thấp đầu & sừng nạp lực
    // Strike: lao nhẹ về trước, bật sừng tê giác cao lên & hé cánh cứng lóe lõi dung nham trắng nóng
    // Recoil: khép mai & ổn định 6 chân
    const atkX = Math.round(str * 3.2 - ant * 1.0 + rec * 0.8);
    const wingLift = Math.round(-str * 3.2 + rec * 0.4);
    const hornLift = Math.round(-str * 4.2 + ant * 2.4 - (isPulse ? 1 : 0));
    const glanceOffX = Math.round(glanceX * 0.7);
    const glanceOffY = Math.round(glanceY * 0.7);

    // 4a. HÀNG 3 CHÂN BÊN XA (tối hơn 20% tạo chiều sâu 2.5D — tripod gait)
    const far0X = Math.round(14 + l0.x * 0.75);
    const far0Y = Math.round(32 + bobY + l0.y * 0.85);
    drawVRect(ctx, far0X, far0Y, 4, 8, shellTones, { far: true, rimTop: false });

    const far1X = Math.round(22 + l2.x * 0.75);
    const far1Y = Math.round(32 + bobY + l2.y * 0.85);
    drawVRect(ctx, far1X, far1Y, 4, 8, shellTones, { far: true, rimTop: false });

    const far2X = Math.round(29 + l4.x * 0.75);
    const far2Y = Math.round(32 + bobY + l4.y * 0.85);
    drawVRect(ctx, far2X, far2Y, 4, 8, shellTones, { far: true, rimTop: false });

    // 4b. KHE SÁNG LÕI DUNG NHAM HÉ MỞ DƯỚI MAI KHI STRIKE!
    if (flarePhase) {
      px(ctx, 10, 26 + bobY, 19, 5, magmaHot);
      px(ctx, 9, 28 + bobY, 20, 2, magma);
    }

    // 4c. VÒM MAI CÁNH CỨNG NÚI LỬA BỌC GIÁP DÀY 3 SẮC ĐỘ THỂ TÍCH
    drawVEllipse(ctx, 19, 24 + bobY + wingLift, 12, 9, shellTones, { rimTop: true });
    px(ctx, 10, 14 + bobY + wingLift, 18, 3, shellTones.rimHighlight);
    px(ctx, 9, 30 + bobY, 22, 4, shellTones.midShadow);

    // Vân nứt dung nham vàng rực sắc nét trên mặt mai
    px(ctx, 12, 18 + bobY + wingLift, 3, 8, hotGlow ? magma : ember);
    px(ctx, 15, 22 + bobY + wingLift, 4, 2, magma);
    px(ctx, 21, 17 + bobY + wingLift, 3, 9, flarePhase ? magmaHot : magma);
    px(ctx, 24, 20 + bobY + wingLift, 3, 2, hotGlow ? magma : ember);

    // 4d. 3 CHÂN GIÁP BÊN GẦN CHẮC KHỎE BƯỚC LUÂN PHIÊN
    const near0X = Math.round(11 + l1.x * 0.75);
    const near0Y = Math.round(30 + bobY + l1.y * 0.85);
    drawVRect(ctx, near0X, near0Y, 5, 10, shellTones, { rimTop: true });
    px(ctx, near0X - 1, near0Y + 8, 4, 3, shellTones.deep);

    const near1X = Math.round(19 + l3.x * 0.75);
    const near1Y = Math.round(30 + bobY + l3.y * 0.85);
    drawVRect(ctx, near1X, near1Y, 5, 10, shellTones, { rimTop: true });
    px(ctx, near1X - 1, near1Y + 8, 4, 3, shellTones.deep);

    const near2X = Math.round(27 + l5.x * 0.75);
    const near2Y = Math.round(30 + bobY + l5.y * 0.85);
    drawVRect(ctx, near2X, near2Y, 5, 10, shellTones, { rimTop: true });
    px(ctx, near2X, near2Y + 8, 4, 3, shellTones.deep);

    // 4e. KHIÊN CỔ & ĐẦU GIÁP ĐÁ HẮC DIỆN THẠCH
    const hx = Math.round(28 + atkX * 0.5 + glanceOffX);
    const hy = Math.round(20 + bobY + glanceOffY);
    drawVRect(ctx, hx, hy, 10, 12, obsidianTones, { rimTop: true });
    px(ctx, hx + 2, hy - 1, 7, 3, shellTones.base);
    // Mắt rực lửa + 1px specular
    px(ctx, hx + 5, hy + 5, 3, 2, hotGlow ? magmaHot : magma);
    px(ctx, hx + 6, hy + 5, 1, 1, '#ffffff');

    // 4f. SỪNG TÊ GIÁC CONG LỚN (+15% điểm nhấn — húc bật cao khi Strike!)
    const hornBaseX = Math.round(hx + 8 + atkX * 0.5);
    drawVRect(ctx, hornBaseX, hy + 4 + Math.round(hornLift * 0.45), 7, 5, obsidianTones, { rimTop: true });
    drawVRect(ctx, hornBaseX + 4, hy - 3 + hornLift, 5, 10, obsidianTones, { rimTop: true });
    // Chóp sừng rực dung nham nóng chảy
    px(ctx, hornBaseX + 3, hy - 6 + hornLift, 5, 5, flarePhase ? magmaHot : magma);
    px(ctx, hornBaseX + 5, hy - 5 + hornLift, 2, 3, ember);
    if (flarePhase) {
      // Tia lửa húc sừng mảnh sắc nét
      px(ctx, hornBaseX + 8, hy - 8 + hornLift, 2, 3, magmaHot);
      px(ctx, hornBaseX + 9, hy - 5 + hornLift, 2, 2, magma);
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

  const LAVA_BEETLE_MODEL = {
    id: 'lava_beetle',
    name: 'Bọ Dung Nham',
    habitat: 'land',
    weightClass: 'medium',
    limbCount: 6,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 54,
    displayH: 54,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (rộng hơn thân ~25% để dễ chạm chọn & ghim Ống nhòm)
    touchRadius: 35,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.30,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -26 },
      left:  { x: -13, y: -23 },
      right: { x: 13,  y: -23 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -16 },
      up:    { x: 0,  y: -16 },
      left:  { x: -1, y: -16 },
      right: { x: 1,  y: -16 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -16 },
      up:    { x: 0,  y: -16 },
      left:  { x: -1, y: -16 },
      right: { x: 1,  y: -16 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -13 },
      up:    { x: 0,   y: -22 },
      left:  { x: -19, y: -16 },
      right: { x: 19,  y: -16 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isPulse = frameName === 'idle_b';
      const s = isWalkA ? 3 : isWalkB ? -3 : 0;

      const pose = {
        isKO: frameName === 'ko_down',
        isPulse,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -1 : 0,
        glanceX: 0,
        glanceY: 0,
        limbs: [
          { x: -s, y: isWalkB ? -1.5 : 0 },
          { x: s,  y: isWalkA ? -1.5 : 0 },
          { x: s,  y: isWalkA ? -1.5 : 0 },
          { x: -s, y: isWalkB ? -1.5 : 0 },
          { x: -s, y: isWalkB ? -1.5 : 0 },
          { x: s,  y: isWalkA ? -1.5 : 0 }
        ]
      };
      renderLavaBeetlePose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với dáng đi tripod 6 chân, xung sáng dung nham & đòn húc sừng hé mai 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };
      const breathY = (org.breath && org.breath.ribShiftY) || 0;

      const pose = {
        isKO: tf.isKO || tf.isCorpse,
        isPulse: breathY < -0.35 || !!(org.blink && org.blink.isBlinking),
        isAtk: tf.isAttacking,
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        limbs: [
          limbs[0] || { x: 0, y: 0 },
          limbs[1] || { x: 0, y: 0 },
          limbs[2] || { x: 0, y: 0 },
          limbs[3] || { x: 0, y: 0 },
          limbs[4] || { x: 0, y: 0 },
          limbs[5] || { x: 0, y: 0 }
        ]
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderLavaBeetlePose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[LAVA_BEETLE_MODEL.id] = LAVA_BEETLE_MODEL;
})();



