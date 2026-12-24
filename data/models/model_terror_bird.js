/**
 * Đường dẫn lưu file: data/models/model_terror_bird.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #32 (Đợt 7 — Đại Dương Sâu & Thống Trị Bầu Trời)
 * Loài: Chim Khủng Bố (id: 'terror_bird') — Hệ Không/Lượn | Tier 1 (Sát Thủ Mỏ Rìu, Chạy Nước Rút & Lượn Ngắn)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 44x44 (Tier 1 Sát Thủ Chạy/Lượn), weightClass 'light',
 *   limbCount 2 (2 chân đà điểu cơ bắp + 2 cánh lông vỗ lượn), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 44x44 tái sử dụng.
 * - Giải phẫu đặc trưng: Chiếc mỏ rìu quặp khổng lồ (+15% vũ khí) màu vàng ngà sắc bén (#f7d894) có sống sáng lưỡi rìu,
 *   chùm mào lông đầu vút ngược, thân phủ lông nâu đồng 3 sắc độ thể tích (#8f5e3b), đôi cánh lông vỗ giữ thăng bằng
 *   và đôi chân đà điểu 3 vuốt cong sắc lẹm (chân xa & cánh xa tối hơn ~20% tạo chiều sâu 2.5D), phản quang mắt 1px.
 * - Chi tiết giới tính: Con Đực (♂) chùm mào lông đầu & chùm lông đuôi vàng ngà vút dài rực rỡ hơn;
 *   Con Cái (♀) mào lông gọn thanh, dáng chạy lướt nhẹ nhàng.
 * - Chuyển động sinh học: Sải chân chạy nước rút bám đất (gait.limbs) kết hợp nhịp đập cánh lượn (wingStroke),
 *   nhịp thở ức lông (breath.ribShiftY), chùm đuôi nhún lệch pha (tailSegments), chớp mắt & đảo mắt (glance),
 *   đòn BỔ MỎ RÌU 3 pha (Anticipation: thu cổ xòe cánh -> Strike: bổ mỏ rìu kèm vệt sáng chém -> Recoil),
 *   hitFlash, KO (nằm nghiêng duỗi chân, mắt nhắm >) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (38px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi), mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Chim Khủng Bố (Terror Bird) HD Pixel Art 2.5D vào cell 44x44
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderTerrorBirdPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const plumTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const bellyTones = {
      base: pal.belly || '#e2c6a0',
      midShadow: farColor(pal.belly || '#e2c6a0', 0.18),
      deep: pal.dark,
      rimHighlight: '#fff6e6'
    };

    const beakBase = pal.accent || '#f7d894';
    const beakDark = pal.accentDark || farColor(beakBase, 0.28);
    const beakTones = {
      base: beakBase,
      midShadow: beakDark,
      deep: farColor(beakDark, 0.22),
      rimHighlight: '#ffffff',
      farBase: farColor(beakBase, 0.20),
      farMidShadow: farColor(beakDark, 0.20),
      farRim: farColor('#ffffff', 0.20)
    };

    const legCol = '#c79a52';
    const legFar = farColor(legCol, 0.20);
    const legTones = {
      base: legCol,
      midShadow: '#9b7335',
      deep: '#6e4f20',
      rimHighlight: '#edd093',
      farBase: legFar,
      farMidShadow: farColor('#9b7335', 0.20),
      farRim: farColor('#edd093', 0.20)
    };

    const elemId = pal.elemId || null;
    const slashGleam = !elemId ? '#ffffff'
      : elemId === 'fire' ? '#ffe0a3'
      : elemId === 'ice' ? '#d9fbff'
      : elemId === 'electric' ? '#ffffb8'
      : elemId === 'shadow' ? '#ebd1ff'
      : '#ffffff';
    const claw = '#241c1b';
    const mouthIn = '#731e2c';
    const isMale = pal.gender !== 'female';

    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = pose.breathY || 0;
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const legL = pose.legL || 0;
    const legR = pose.legR || 0;
    const wingLift = pose.wingLift || 0;
    const tailShiftY = pose.tailShiftY || 0;

    const chopPhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Đổ nằm nghiêng hẳn sang bên, chân đà điểu duỗi ngang sát đất, cánh xòe bệt, mỏ rìu hé mở, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Chùm lông đuôi rũ bên trái
      drawVRect(ctx, 2, 26, 8, 5, plumTones, { far: true, rimTop: false });
      drawVRect(ctx, 1, 25, isMale ? 6 : 4, 3, beakTones, { rimTop: true });

      // Chân bên xa (tối ~20%) & chân bên gần duỗi ngang sát đất
      drawVRect(ctx, 11, 31, 11, 3, legTones, { far: true, rimTop: false });
      px(ctx, 20, 31, 3, 3, claw);
      drawVRect(ctx, 12, 33, 12, 4, legTones, { rimTop: true });
      px(ctx, 22, 34, 4, 3, claw);

      // Thân lông vũ nằm nghiêng + ức sáng + cánh rũ bệt
      drawVEllipse(ctx, 18, 28, 9, 6, plumTones, { rimTop: true });
      drawVRect(ctx, 12, 31, 12, 3, bellyTones, { rimTop: false });
      drawVRect(ctx, 12, 25, 11, 6, plumTones, { far: true, rimTop: false });
      px(ctx, 11, 28, 7, 2, beakDark);

      // Cổ & đầu gục sang phải + chùm mào lông & mỏ rìu khổng lồ hé mở
      drawVRect(ctx, 25, 23, 6, 7, plumTones, { rimTop: true });
      drawVRect(ctx, 29, 21, 8, 9, plumTones, { rimTop: true });
      drawVRect(ctx, 26, 19, isMale ? 6 : 4, 3, beakTones, { rimTop: true });

      // Mỏ rìu khổng lồ hé mở
      drawVRect(ctx, 35, 22, 7, 5, beakTones, { rimTop: true });
      px(ctx, 39, 26, 3, 3, beakDark);
      px(ctx, 36, 27, 4, 2, mouthIn);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 31, 24, 2, 1, '#12141c');
      px(ctx, 33, 25, 1, 1, '#12141c');
      px(ctx, 31, 26, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY);
      const wingY = Math.round(wingLift - ant * 2 - str * 3 + rec * 1);
      const chopY = Math.round(-ant * 2 + str * 4.5 - rec * 1.2);
      const headX = Math.round(glanceX * 1.2);
      const headY = bobY + chopY + Math.round(glanceY * 0.6);

      // Đôi chân chạy dài khỏe 2 bên (chân nhấc sau sậm nhẹ tạo độ sâu bước sải)
      const lFootY = Math.round(legL);
      const rFootY = Math.round(legR);
      drawVRect(ctx, 14, 29 + bobY + Math.round(lFootY * 0.5), 5, 6, plumTones, { far: lFootY < -1, rimTop: false });
      drawVRect(ctx, 15, 34 + bobY + lFootY, 3, 6, legTones, { far: lFootY < -1, rimTop: true });
      px(ctx, 13, 39 + bobY + lFootY, 6, 3, claw);

      drawVRect(ctx, 25, 29 + bobY + Math.round(rFootY * 0.5), 5, 6, plumTones, { far: rFootY < -1, rimTop: false });
      drawVRect(ctx, 26, 34 + bobY + rFootY, 3, 6, legTones, { far: rFootY < -1, rimTop: true });
      px(ctx, 25, 39 + bobY + rFootY, 6, 3, claw);

      // Đôi cánh lông vỗ lượn hai bên thân (xòe rộng giữ thăng bằng khi bổ mỏ rìu)
      const wingSpread = isAtk ? 2 : 0;
      drawVRect(ctx, 6 - wingSpread, 19 + bobY + wingY, 8 + wingSpread, 9, plumTones, { far: true, rimTop: true });
      drawVRect(ctx, 5 - wingSpread, 21 + bobY + wingY, 5, 6, plumTones, { rimTop: true });
      px(ctx, 5 - wingSpread, 25 + bobY + wingY, 4, 2, beakBase);

      drawVRect(ctx, 30, 19 + bobY + wingY, 8 + wingSpread, 9, plumTones, { far: true, rimTop: true });
      drawVRect(ctx, 34 + wingSpread, 21 + bobY + wingY, 5, 6, plumTones, { rimTop: true });
      px(ctx, 35 + wingSpread, 25 + bobY + wingY, 4, 2, beakBase);

      // Thân bầu dục lông dày 2.5D & ức sáng
      drawVEllipse(ctx, 22, 25 + bobY, 9, 7, plumTones, { rimTop: true });
      drawVEllipse(ctx, 22, 26 + bobY, 5, 5, bellyTones, { rimTop: false });

      // Cổ cơ bắp & đầu chim săn mồi
      drawVRect(ctx, 18 + Math.round(headX * 0.4), 12 + bobY + Math.round(chopY * 0.4), 8, 9, plumTones, { rimTop: true });
      drawVRect(ctx, 16 + headX, 7 + headY, 12, 10, plumTones, { rimTop: true });

      // Chùm mào lông đầu dựng cao vàng ngà (Đực rực rỡ dài hơn Cái)
      const crestH = isMale ? 5 : 3;
      drawVRect(ctx, 19 + headX, 6 - crestH + 1 + headY, 6, crestH, beakTones, { rimTop: true });
      px(ctx, 20 + headX, 6 - crestH + headY, 4, 2, slashGleam);

      // Đôi mắt sát thủ sắc lạnh + phản quang 1px
      const eyeGx = Math.round(glanceX * 0.5);
      if (isBlink) {
        px(ctx, 17 + headX, 11 + headY, 3, 1, pal.eye);
        px(ctx, 24 + headX, 11 + headY, 3, 1, pal.eye);
      } else {
        px(ctx, 17 + headX, 10 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 18 + headX + eyeGx, 11 + headY, 2, 2, pal.eye);
        px(ctx, 18 + headX, 10 + headY, 1, 1, '#ffffff');

        px(ctx, 24 + headX, 10 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 24 + headX + eyeGx, 11 + headY, 2, 2, pal.eye);
        px(ctx, 25 + headX, 10 + headY, 1, 1, '#ffffff');
      }

      // CHIẾC MỎ RÌU QUẶP KHỔNG LỒ CHÍNH GIỮA (+15% VŨ KHÍ)
      if (chopPhase) {
        drawVRect(ctx, 19 + headX, 13 + headY, 6, 9, beakTones, { rimTop: true });
        px(ctx, 20 + headX, 14 + headY, 4, 4, mouthIn);
        px(ctx, 21 + headX, 13 + headY, 2, 9, slashGleam);
        px(ctx, 19 + headX, 22 + headY, 6, 2, slashGleam); // Vệt sáng bổ mỏ rìu
      } else {
        drawVRect(ctx, 19 + headX, 13 + headY, 6, 8, beakTones, { rimTop: true });
        px(ctx, 21 + headX, 13 + headY, 2, 6, '#ffffff');
        px(ctx, 20 + headX, 20 + headY, 4, 2, beakDark); // Móc rìu nhọn
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY);
      const wingY = Math.round(wingLift - ant * 2 - str * 2.5);
      const headX = Math.round(glanceX * 1.1);
      const chopY = Math.round(-ant * 1.5 - str * 2.5);
      const tailY = Math.round(tailShiftY);

      // Chùm mào lông vàng ngà & đầu phía trên
      const crestH = isMale ? 5 : 3;
      drawVRect(ctx, 19 + headX, 6 - crestH + 1 + bobY + chopY, 6, crestH, beakTones, { rimTop: true });
      drawVRect(ctx, 17 + headX, 7 + bobY + chopY, 10, 10, plumTones, { rimTop: true });

      // Đôi chân chạy 2 bên
      const lFootY = Math.round(legL);
      const rFootY = Math.round(legR);
      drawVRect(ctx, 14, 29 + bobY + Math.round(lFootY * 0.5), 5, 6, plumTones, { far: lFootY < -1, rimTop: false });
      drawVRect(ctx, 15, 34 + bobY + lFootY, 3, 6, legTones, { far: lFootY < -1, rimTop: false });
      px(ctx, 13, 39 + bobY + lFootY, 6, 3, claw);

      drawVRect(ctx, 25, 29 + bobY + Math.round(rFootY * 0.5), 5, 6, plumTones, { far: rFootY < -1, rimTop: false });
      drawVRect(ctx, 26, 34 + bobY + rFootY, 3, 6, legTones, { far: rFootY < -1, rimTop: false });
      px(ctx, 25, 39 + bobY + rFootY, 6, 3, claw);

      // Đôi cánh lông vỗ 2 bên
      const wingSpread = isAtk ? 2 : 0;
      drawVRect(ctx, 6 - wingSpread, 18 + bobY + wingY, 8 + wingSpread, 9, plumTones, { far: true, rimTop: true });
      px(ctx, 6 - wingSpread, 24 + bobY + wingY, 4, 2, beakDark);
      drawVRect(ctx, 30, 18 + bobY + wingY, 8 + wingSpread, 9, plumTones, { far: true, rimTop: true });
      px(ctx, 34 + wingSpread, 24 + bobY + wingY, 4, 2, beakDark);

      // Thân sau 2.5D & chùm lông đuôi quạt vàng ngà (đè lên lưng người cưỡi theo tailOverlayRatio)
      drawVEllipse(ctx, 22, 24 + bobY, 9, 8, plumTones, { rimTop: true });
      drawVRect(ctx, 17, 29 + bobY + tailY, 10, 6, plumTones, { far: true, rimTop: false });
      drawVRect(ctx, 18, 33 + bobY + tailY, 8, isMale ? 5 : 3, beakTones, { rimTop: true });
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    const stride = Math.round(legL);
    const farStride = Math.round(legR);
    const wingY = Math.round(wingLift - ant * 3 - str * 4.5 + rec * 1.5);
    const atkX = Math.round(-ant * 2.5 + str * 4.5 - rec * 1.5);
    const atkY = Math.round(-ant * 2 + str * 3.2 - rec * 1);
    const tailY = Math.round(tailShiftY);

    // 1) Cánh bên xa (tối hơn ~20%) hé lên khi vỗ mạnh hoặc xòe giữ thăng bằng lúc bổ mỏ
    if (wingY < -1 || isAtk) {
      drawVRect(ctx, 15, 14 + bobY + Math.round(wingY * 0.7), 9, 6, plumTones, { far: true, rimTop: false });
    }

    // 2) Chân chạy bên xa (tối hơn ~20% tạo chiều sâu 2.5D rõ rệt)
    drawVRect(ctx, 17 + Math.round(farStride * 0.5), 27 + bobY, 5, 6, plumTones, { far: true, rimTop: false });
    drawVRect(ctx, 18 + farStride, 32 + bobY, 3, 7, legTones, { far: true, rimTop: false });
    px(ctx, 17 + farStride, 38 + bobY, 6, 3, claw);

    // 3) Chùm lông đuôi vểnh duyên dáng bên trái (lệch pha tailSegments)
    drawVRect(ctx, 4, 20 + bobY + tailY, 8, 6, plumTones, { far: true, rimTop: true });
    drawVRect(ctx, 1, 18 + bobY + tailY, isMale ? 7 : 5, 4, beakTones, { rimTop: true });
    px(ctx, 2, 22 + bobY + tailY, 5, 3, plumTones.base);

    // 4) Thân lông vũ săn chắc 2.5D + ức sáng
    drawVEllipse(ctx, 19, 24 + bobY, 9, 6.5, plumTones, { rimTop: true });
    drawVRect(ctx, 14, 28 + bobY, 12, 4, bellyTones, { rimTop: false });

    // 5) Cánh lông vũ bên gần (vỗ lượn rõ khi chạy nước rút hoặc xòe giữ thăng bằng khi attack)
    drawVRect(ctx, 12, 18 + bobY + wingY, 11, 8, plumTones, { rimTop: true });
    px(ctx, 10, 19 + bobY + wingY, 8, 4, plumTones.rimHighlight);
    drawVRect(ctx, 9, 22 + bobY + wingY, 6, 3, beakTones, { rimTop: true }); // Mút lông cánh sáng

    // 6) Chân chạy bên gần (cơ đùi đà điểu + ống chân vàng vảy + 3 vuốt cong sắc lẹm)
    drawVRect(ctx, 16 + Math.round(stride * 0.5), 25 + bobY, 6, 7, plumTones, { rimTop: true });
    drawVRect(ctx, 17 + stride, 31 + bobY, 4, 8, legTones, { rimTop: true });
    px(ctx, 16 + stride, 38 + bobY, 7, 3, claw);

    // 7) Cổ chữ S vạm vỡ vươn cao
    const neckX = Math.round(atkX * 0.45);
    const neckY = Math.round(atkY * 0.5);
    drawVRect(ctx, 23 + neckX, 11 + bobY + neckY, 6, 13, plumTones, { rimTop: true });
    drawVRect(ctx, 26 + neckX, 16 + bobY + neckY, 3, 8, bellyTones, { rimTop: false });

    // 8) ĐẦU CHIM KHỦNG BỐ & CHÙM MÀO LÔNG VÚT NGƯỢC
    const headX = atkX + Math.round(glanceX * 0.8);
    const headY = bobY + atkY + Math.round(glanceY * 0.6);
    drawVRect(ctx, 24 + headX, 6 + headY, 9, 9, plumTones, { rimTop: true });
    const crestLen = isMale ? 8 : 5;
    drawVRect(ctx, 25 - crestLen + headX, 5 + headY, crestLen, 3, beakTones, { rimTop: true });
    px(ctx, 27 - crestLen + headX, 4 + headY, Math.max(2, crestLen - 2), 2, slashGleam);

    // 9) Mắt sát thủ + phản quang 1px
    if (isBlink) {
      px(ctx, 28 + headX, 9 + headY, 3, 1, pal.eye);
    } else {
      px(ctx, 28 + headX, 8 + headY, 3, 3, pal.eyeWhite);
      px(ctx, 29 + headX, 9 + headY, 2, 2, pal.eye);
      px(ctx, 29 + headX, 8 + headY, 1, 1, '#ffffff');
    }

    // 10) CHIẾC MỎ RÌU QUẶP KHỔNG LỒ (+15% VŨ KHÍ — BỔ CHÉM XÉ)
    drawVRect(ctx, 32 + headX, 7 + headY, 9, 6, beakTones, { rimTop: true });
    px(ctx, 34 + headX, 7 + headY, 6, 2, '#ffffff'); // Sống mỏ sáng sắc
    px(ctx, 39 + headX, 11 + headY, 3, 4, beakDark); // Móc rìu quặp xuống

    if (chopPhase) {
      // Há mỏ rìu bửa mạnh kèm vệt sáng chém dọc lưỡi rìu
      px(ctx, 32 + headX, 12 + headY, 7, 4, mouthIn);
      px(ctx, 31 + headX, 15 + headY, 8, 2, beakDark);
      px(ctx, 41 + headX, 9 + headY, 2, 7, slashGleam);
    } else {
      px(ctx, 32 + headX, 12 + headY, 7, 2, beakDark);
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

    const yOff = (tf.inWater ? 8 : 4) * tf.totalScale;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH);
  }

  const TERROR_BIRD_MODEL = {
    id: 'terror_bird',
    name: 'Chim Khủng Bố',
    habitat: 'air',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 62,
    displayH: 62,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 1 sát thủ chạy & lượn nhanh, bán kính chạm rộng ~25%)
    touchRadius: 38,

    // Tỷ lệ cắt Z-Order 4 hướng (đầu/mào đè mũi yên hướng down, đuôi quạt đè lưng người cưỡi hướng up)
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -38 },
      left:  { x: -13, y: -36 },
      right: { x: 13,  y: -36 }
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
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -35 },
      left:  { x: -21, y: -31 },
      right: { x: 21,  y: -31 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ mỏ rìu
    muzzleAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -36 },
      left:  { x: -23, y: -31 },
      right: { x: 23,  y: -31 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isBlink = frameName === 'idle_b';
      const isRunA = frameName === 'walk_a';
      const isRunB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isRunA || isRunB) ? -1 : (isBlink ? 1 : 0),
        glanceX: 0,
        glanceY: 0,
        legL: isRunA ? (dir === 'left' || dir === 'right' ? 4 : -3) : isRunB ? (dir === 'left' || dir === 'right' ? -4 : 3) : 0,
        legR: isRunA ? (dir === 'left' || dir === 'right' ? -4 : 3) : isRunB ? (dir === 'left' || dir === 'right' ? 4 : -3) : 0,
        wingLift: isRunA ? -3 : isRunB ? 2 : (isAtk ? -4 : 0),
        tailShiftY: isRunA ? -1 : isRunB ? 1 : 0
      };
      renderTerrorBirdPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với sải chân đà điểu bám đất, cánh vỗ lượn & đòn bổ mỏ rìu 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const isSide = tf.dir === 'left' || tf.dir === 'right';
      const l0 = limbs[0] || { x: 0, y: 0 };
      const l1 = limbs[1] || { x: -l0.x, y: -l0.y };
      const wingStroke = (org.gait && typeof org.gait.wingStroke === 'number')
        ? org.gait.wingStroke * 3.5
        : (l0.y * 1.4);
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
        wingLift: wingStroke,
        tailShiftY: t0.dy * 1.5
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderTerrorBirdPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[TERROR_BIRD_MODEL.id] = TERROR_BIRD_MODEL;
})();



