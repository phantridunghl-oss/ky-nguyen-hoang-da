/**
 * Đường dẫn lưu file: data/models/model_fire_drake.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #36 (Mở màn Đợt 8 — Rồng Nguyên Tố & Cơ Khí Tiền Sử)
 * Loài: Hỏa Long (id: 'fire_drake') — Hệ Không | Tier 3 (Rồng Lửa Phun Cầu Hỏa RANGED #ff6a26)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 56x56 (Tier 3 Elemental Dragon), weightClass 'colossal',
 *   limbCount 2 (đôi cánh Wyvern màng lửa toàn biên độ + chân vuốt rồng), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 56x56 tái sử dụng.
 * - Giải phẫu đặc trưng: Cặp sừng vương miện rồng cong sắc (+15% điểm nhấn) vàng rực (#ffdf4d), đôi cánh Wyvern khung vảy đỏ hồng ngọc
 *   3 sắc độ thể tích (#cf3827) căng màng lửa cam-vàng rực rỡ (#ff6a26), hàng gai sống lưng nhọn, giáp bụng vảy vàng,
 *   đuôi rồng mũi giáo lửa sắc bén, cánh xa & chân xa tối hơn ~20% tạo chiều sâu 2.5D, phản quang mắt 1px.
 * - Chi tiết giới tính: Con Đực (♂) cặp sừng rồng dài cong uy quyền + gai sống lưng & mũi giáo đuôi lớn hơn;
 *   Con Cái (♀) sừng rồng thon sắc thanh thoát và màng cánh lượn gọn.
 * - Chuyển động sinh học: Nhịp vỗ cánh Wyvern uy lực toàn biên độ (wingStroke), đuôi rồng uốn sóng lệch pha (tailSegments),
 *   cổ chữ S uốn mềm (neckSegments), nhịp thở ngực (breath.ribShiftY), chớp mắt & đảo mắt (glance), đòn PHUN CẦU HỎA 3 pha
 *   (Anticipation: kéo đầu giương cánh tụ nhiệt -> Strike: há ngoác hàm tụ cầu lửa 3 tầng khớp muzzleAnchor -> Recoil),
 *   hitFlash, KO (nằm nghiêng gập cánh màng lửa, hàm tắt lửa, mắt nhắm >) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (56px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi), mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Hỏa Long (Fire Drake) HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderFireDrakePose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const scaleTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const goldBase = pal.accent || '#ffdf4d';
    const goldDark = pal.accentDark || farColor(goldBase, 0.28);
    const goldTones = {
      base: goldBase,
      midShadow: goldDark,
      deep: farColor(goldDark, 0.22),
      rimHighlight: '#ffffff',
      farBase: farColor(goldBase, 0.20),
      farMidShadow: farColor(goldDark, 0.20),
      farRim: farColor('#ffffff', 0.20)
    };

    const elemId = pal.elemId || null;
    const flame = !elemId || elemId === 'fire' ? '#ff6a26'
      : elemId === 'ice' ? '#38d9ff'
      : elemId === 'electric' ? '#ffe838'
      : elemId === 'shadow' ? '#a64dff'
      : '#ff6a26';
    const flameTones = {
      base: flame,
      midShadow: farColor(flame, 0.24),
      deep: farColor(flame, 0.42),
      rimHighlight: goldBase
    };
    const core = '#ffffff';
    const claw = '#24191c';
    const mouthIn = '#7a161e';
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
    const wingPhase = Math.max(-1.15, Math.min(1.15, pose.wingPhase || 0));
    const tailWave = pose.tailWave || 0;
    const neckSwayY = pose.neckSwayY || 0;

    const firePhase = isAtk && str > 0.18;
    const chargePhase = isAtk && ant > 0.22 && !firePhase;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Đổ nằm nghiêng bệt đất, cánh rồng màng lửa gập rũ, đuôi giáo rũ ngang, hàm tắt lửa, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Đuôi rồng mũi giáo nằm bệt bên trái
      drawVRect(ctx, 2, 31, 13, 4, scaleTones, { far: true, rimTop: false });
      drawVRect(ctx, 1, 29, 5, 6, flameTones, { rimTop: true });
      px(ctx, 2, 31, 3, 2, goldBase);

      // Thân vảy rồng & cánh gập rũ phủ ngang
      drawVEllipse(ctx, 23, 30, 10, 6.5, scaleTones, { rimTop: true });
      drawVRect(ctx, 15, 34, 15, 4, goldTones, { rimTop: false }); // Vảy bụng vàng
      drawVRect(ctx, 11, 27, 21, 8, scaleTones, { far: true, rimTop: false }); // Cánh gập rũ
      px(ctx, 13, 30, 15, 4, flameTones.midShadow); // Màng cánh lửa dịu tối

      // Chân vuốt sau duỗi ngang (chân xa tối ~20%)
      drawVRect(ctx, 16, 36, 7, 3, scaleTones, { far: true, rimTop: false });
      drawVRect(ctx, 18, 37, 8, 4, scaleTones, { rimTop: true });
      px(ctx, 25, 38, 4, 3, claw);

      // Cổ & đầu rồng sừng dài gục sang phải
      drawVRect(ctx, 31, 25, 6, 8, scaleTones, { rimTop: true });
      drawVRect(ctx, 35, 23, 14, 10, scaleTones, { rimTop: true });
      const koHorn = isMale ? 8 : 5;
      drawVRect(ctx, 37 - koHorn, 20, koHorn + 2, 3, goldTones, { rimTop: true });
      // Hàm hé mở tắt lửa lộ nanh
      px(ctx, 42, 31, 7, 3, mouthIn);
      px(ctx, 44, 31, 1, 2, core);
      px(ctx, 47, 31, 1, 2, core);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 38, 26, 2, 1, '#12141c');
      px(ctx, 40, 27, 1, 1, '#12141c');
      px(ctx, 38, 28, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const wingY = Math.round(wingPhase * 8.5 - ant * 4.5 - str * 3.5 + rec * 2);
      const bobY = Math.round(breathY - wingPhase * 1.4);
      const headX = Math.round(glanceX * 1.1);
      const headY = bobY + Math.round(-ant * 1.8 + str * 2.2 - rec * 0.8 + glanceY * 0.5);

      // ĐÔI CÁNH WYVERN KHỔNG LỒ MÀNG LỬA CAM-VÀNG (+15% ĐIỂM NHẤN)
      // Cánh trái
      drawVRect(ctx, 1, 14 + bobY + wingY, 20, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 2, 18 + bobY + Math.round(wingY * 0.75), 18, 12, flameTones, { rimTop: false });
      px(ctx, 5, 20 + bobY + Math.round(wingY * 0.7), 12, 7, goldBase);
      px(ctx, 1, 13 + bobY + wingY, 3, 3, claw);
      // Cánh phải
      drawVRect(ctx, 35, 14 + bobY + wingY, 20, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 36, 18 + bobY + Math.round(wingY * 0.75), 18, 12, flameTones, { rimTop: false });
      px(ctx, 39, 20 + bobY + Math.round(wingY * 0.7), 12, 7, goldBase);
      px(ctx, 52, 13 + bobY + wingY, 3, 3, claw);

      // Đuôi rồng mũi giáo lửa uốn phía dưới (lệch pha tailWave)
      const tWag = Math.round(tailWave);
      drawVRect(ctx, 25 + Math.round(tWag * 0.5), 34 + bobY, 6, 8, scaleTones, { far: true, rimTop: false });
      drawVRect(ctx, 24 + tWag, 41 + bobY, 8, 5, flameTones, { rimTop: true });
      px(ctx, 26 + tWag, 42 + bobY, 4, 3, goldBase);

      // Thân rồng cơ bắp 2.5D & giáp bụng vảy vàng ngang
      drawVEllipse(ctx, 28, 26 + bobY, 9, 8.5, scaleTones, { rimTop: true });
      drawVRect(ctx, 22, 21 + bobY, 12, 13, goldTones, { rimTop: false });
      px(ctx, 22, 24 + bobY, 12, 1, goldDark);
      px(ctx, 22, 28 + bobY, 12, 1, goldDark);

      // Hai chân vuốt rồng gập gọn 2 bên (tối ~20% tạo độ sâu)
      drawVRect(ctx, 17, 32 + bobY, 5, 6, scaleTones, { far: true, rimTop: false });
      px(ctx, 16, 37 + bobY, 6, 3, claw);
      drawVRect(ctx, 34, 32 + bobY, 5, 6, scaleTones, { far: true, rimTop: false });
      px(ctx, 34, 37 + bobY, 6, 3, claw);

      // CẶP SỪNG VƯƠNG MIỆN RỒNG DÀI CONG SẮC (+15% ĐIỂM NHẤN)
      const hH = isMale ? 9 : 6;
      drawVRect(ctx, 18 + headX, 12 - hH + headY, 4, hH, goldTones, { rimTop: true });
      px(ctx, 16 + headX, 12 - hH + headY, 3, 4, core);
      drawVRect(ctx, 34 + headX, 12 - hH + headY, 4, hH, goldTones, { rimTop: true });
      px(ctx, 37 + headX, 12 - hH + headY, 3, 4, core);

      // Đầu rồng góc cạnh uy nghiêm & đôi mắt rực sáng + phản quang 1px
      drawVRect(ctx, 20 + headX, 11 + headY, 16, 13, scaleTones, { rimTop: true });
      const eyeGx = Math.round(glanceX * 0.5);
      if (isBlink) {
        px(ctx, 21 + headX, 15 + headY, 3, 1, goldBase);
        px(ctx, 32 + headX, 15 + headY, 3, 1, goldBase);
      } else {
        px(ctx, 21 + headX, 14 + headY, 4, 3, goldBase);
        px(ctx, 22 + headX + eyeGx, 15 + headY, 2, 2, flame);
        px(ctx, 22 + headX, 14 + headY, 1, 1, core);

        px(ctx, 31 + headX, 14 + headY, 4, 3, goldBase);
        px(ctx, 32 + headX + eyeGx, 15 + headY, 2, 2, flame);
        px(ctx, 33 + headX, 14 + headY, 1, 1, core);
      }

      // Hàm rồng đầy nanh & CẦU HỎA DIỄM TỤ NGAY TẠI MUZZLEANCHOR KHI ATTACK
      if (firePhase) {
        px(ctx, 21 + headX, 19 + headY, 14, 10, mouthIn);
        drawVRect(ctx, 20 + headX, 28 + headY, 16, 3, scaleTones, { far: true, rimTop: false });
        px(ctx, 22 + headX, 19 + headY, 2, 3, core);
        px(ctx, 32 + headX, 19 + headY, 2, 3, core);
        // Cầu lửa 3 tầng rực sáng chuẩn bị phun
        px(ctx, 23 + headX, 22 + headY, 10, 9, flame);
        px(ctx, 25 + headX, 24 + headY, 6, 5, goldBase);
        px(ctx, 27 + headX, 25 + headY, 2, 3, core);
      } else if (chargePhase) {
        px(ctx, 22 + headX, 20 + headY, 12, 5, mouthIn);
        px(ctx, 25 + headX, 21 + headY, 6, 3, flame);
        px(ctx, 27 + headX, 22 + headY, 2, 1, core);
      } else {
        px(ctx, 22 + headX, 21 + headY, 12, 3, scaleTones.midShadow);
        px(ctx, 23 + headX, 22 + headY, 2, 2, core);
        px(ctx, 31 + headX, 22 + headY, 2, 2, core);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const wingY = Math.round(wingPhase * 8.5 - ant * 4.5 - str * 3.5 + rec * 2);
      const bobY = Math.round(breathY - wingPhase * 1.4);
      const tWag = Math.round(tailWave);
      const headX = Math.round(glanceX * 1.1);

      // Cặp sừng rồng & đầu phía trên
      const hH = isMale ? 7 : 5;
      drawVRect(ctx, 18 + headX, 9 - hH + 2 + bobY, 4, hH, goldTones, { rimTop: true });
      drawVRect(ctx, 34 + headX, 9 - hH + 2 + bobY, 4, hH, goldTones, { rimTop: true });
      drawVRect(ctx, 21 + headX, 7 + bobY, 14, 11, scaleTones, { rimTop: true });

      // Đôi cánh Wyvern màng lửa sải rộng 2 bên
      drawVRect(ctx, 1, 15 + bobY + wingY, 20, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 2, 19 + bobY + Math.round(wingY * 0.75), 18, 12, flameTones, { rimTop: false });
      px(ctx, 5, 21 + bobY + Math.round(wingY * 0.7), 12, 7, goldBase);

      drawVRect(ctx, 35, 15 + bobY + wingY, 20, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 36, 19 + bobY + Math.round(wingY * 0.75), 18, 12, flameTones, { rimTop: false });
      px(ctx, 39, 21 + bobY + Math.round(wingY * 0.7), 12, 7, goldBase);

      // Thân rồng nhìn từ sau lưng 2.5D + hàng gai sống lưng vàng rực
      drawVEllipse(ctx, 28, 26 + bobY, 8, 9, scaleTones, { rimTop: true });
      for (let gy = 11; gy <= 34; gy += 5) {
        drawVRect(ctx, 26, gy + bobY, 4, 3, goldTones, { rimTop: true });
      }

      // Đuôi rồng dài kết thúc bằng mũi giáo lửa sắc bén (đè lưng người cưỡi theo tailOverlayRatio)
      drawVRect(ctx, 25 + Math.round(tWag * 0.5), 34 + bobY, 6, 10, scaleTones, { far: true, rimTop: false });
      drawVRect(ctx, 23 + tWag, 43 + bobY, 10, 7, flameTones, { rimTop: true });
      px(ctx, 25 + tWag, 45 + bobY, 6, 4, goldBase);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY - wingPhase * 1.8);
    const atkX = Math.round(-ant * 2.5 + str * 3.8 - rec * 1.2);
    const atkY = Math.round(-ant * 1.4 + str * 1.2);
    const tWave = Math.round(tailWave);
    const isUpStroke = wingPhase < -0.35;
    const isDnStroke = wingPhase > 0.35;

    // 1) ĐUÔI RỒNG DÀI MŨI GIÁO LỬA BÊN TRÁI (lệch pha tailSegments)
    drawVRect(ctx, 6, 27 + bobY + Math.round(tWave * 0.6), 12, 5, scaleTones, { far: true, rimTop: true });
    drawVRect(ctx, 1, 24 + bobY + tWave, isMale ? 8 : 6, 8, flameTones, { rimTop: true });
    px(ctx, 2, 26 + bobY + tWave, 4, 4, goldBase);
    px(ctx, 10, 25 + bobY + Math.round(tWave * 0.6), 2, 2, goldBase);

    // 2) Cánh Wyvern bên xa (tối hơn ~20% tạo chiều sâu 2.5D)
    if (isUpStroke) {
      drawVRect(ctx, 12, 4 + bobY, 18, 19, scaleTones, { far: true, rimTop: false });
    } else if (isDnStroke) {
      drawVRect(ctx, 12, 29 + bobY, 18, 18, scaleTones, { far: true, rimTop: false });
    } else {
      const glideOff = Math.round(wingPhase * 5);
      drawVRect(ctx, 11, 17 + bobY + glideOff, 18, 11, scaleTones, { far: true, rimTop: false });
    }

    // 3) Chân vuốt bên xa (tối ~20%)
    drawVRect(ctx, 17, 32 + bobY, 6, 6, scaleTones, { far: true, rimTop: false });
    px(ctx, 19, 37 + bobY, 5, 3, claw);

    // 4) Thân rồng vạm vỡ 2.5D + giáp bụng vảy vàng + hàng gai sống lưng
    drawVEllipse(ctx, 23, 27 + bobY, 9.5, 6.5, scaleTones, { rimTop: true });
    drawVRect(ctx, 17, 31 + bobY, 15, 4, goldTones, { rimTop: false });
    const spH = isMale ? 4 : 3;
    drawVRect(ctx, 16, 21 - spH + 1 + bobY, 3, spH, goldTones, { rimTop: true });
    drawVRect(ctx, 22, 20 - spH + 1 + bobY, 3, spH, goldTones, { rimTop: true });

    // 5) Chân vuốt rồng bên gần gập chắc phía dưới
    drawVRect(ctx, 19, 33 + bobY, 7, 7, scaleTones, { rimTop: true });
    px(ctx, 21, 39 + bobY, 6, 3, claw);

    // 6) CÁNH WYVERN KHỔNG LỒ BÊN GẦN — KHUNG VẢY ĐỎ CĂNG MÀNG LỬA RỰC RỠ (+15% ĐIỂM NHẤN)
    if (isUpStroke && !firePhase) {
      drawVRect(ctx, 14, 3 + bobY, 19, 22, flameTones, { rimTop: true });
      px(ctx, 17, 6 + bobY, 12, 13, goldBase);
      drawVRect(ctx, 23, 3 + bobY, 5, 21, scaleTones, { rimTop: true }); // Xương khung cánh đỏ
      drawVRect(ctx, 11, 2 + bobY, 15, 4, scaleTones, { rimTop: true });
      px(ctx, 25, 2 + bobY, 3, 3, claw);
    } else if (isDnStroke && !firePhase) {
      drawVRect(ctx, 14, 25 + bobY, 19, 22, flameTones, { rimTop: false });
      px(ctx, 17, 31 + bobY, 12, 11, goldBase);
      drawVRect(ctx, 23, 25 + bobY, 5, 20, scaleTones, { far: true, rimTop: false });
      drawVRect(ctx, 11, 44 + bobY, 15, 4, scaleTones, { far: true, rimTop: false });
    } else {
      const glideY = Math.round(wingPhase * 5) + (isAtk ? -3 : 0);
      drawVRect(ctx, 8, 17 + bobY + glideY, 22, 13, flameTones, { rimTop: false });
      px(ctx, 11, 20 + bobY + glideY, 14, 7, goldBase);
      drawVRect(ctx, 9, 16 + bobY + glideY, 21, 4, scaleTones, { rimTop: true });
      px(ctx, 27, 17 + bobY + glideY, 3, 3, claw);
    }

    // 7) Cổ rồng uốn chữ S vạm vỡ vươn cao (lướt mềm theo neckSwayY)
    const neckX = Math.round(atkX * 0.4);
    const neckY = Math.round(neckSwayY * 0.6 + atkY * 0.4);
    drawVRect(ctx, 29 + neckX, 15 + bobY + neckY, 8, 14, scaleTones, { rimTop: true });
    drawVRect(ctx, 32 + neckX, 21 + bobY + neckY, 4, 9, goldTones, { rimTop: false });
    px(ctx, 28 + neckX, 15 + bobY + neckY, 3, 3, goldBase); // Gai gáy

    // 8) ĐẦU RỒNG GÓC CẠNH & CẶP SỪNG VƯƠNG MIỆN VÚT NGƯỢC (+15% SILHOUETTE)
    const headX = atkX + Math.round(glanceX * 0.7);
    const headY = bobY + atkY + Math.round(neckSwayY + glanceY * 0.5);
    const hLen = isMale ? 11 : 7;
    drawVRect(ctx, 35 - hLen + headX, 9 + headY, hLen + 2, 4, goldTones, { rimTop: true });
    px(ctx, 36 - hLen + headX, 9 + headY, Math.max(2, hLen - 2), 2, core);
    drawVRect(ctx, 34 + headX, 12 + headY, 14, 10, scaleTones, { rimTop: true });

    // 9) Mắt rồng rực vàng + phản quang 1px
    if (isBlink) {
      px(ctx, 39 + headX, 15 + headY, 3, 1, goldBase);
    } else {
      px(ctx, 39 + headX, 14 + headY, 4, 3, goldBase);
      px(ctx, 41 + headX, 15 + headY, 2, 2, flame);
      px(ctx, 41 + headX, 14 + headY, 1, 1, core);
    }

    // 10) Hàm rồng & CẦU LỬA HỎA DIỄM TỤ NGAY TẠI MUZZLEANCHOR KHI ATTACK
    if (firePhase) {
      px(ctx, 39 + headX, 19 + headY, 10, 6, mouthIn);
      drawVRect(ctx, 38 + headX, 24 + headY, 11, 3, scaleTones, { far: true, rimTop: false });
      px(ctx, 41 + headX, 19 + headY, 2, 3, core);
      px(ctx, 46 + headX, 19 + headY, 2, 3, core);
      // Cầu lửa 3 tầng rực sáng ở ngay miệng rồng (muzzleAnchor)
      px(ctx, 46 + headX, 18 + headY, 9, 8, flame);
      px(ctx, 48 + headX, 20 + headY, 6, 4, goldBase);
      px(ctx, 50 + headX, 21 + headY, 3, 2, core);
    } else if (chargePhase) {
      px(ctx, 39 + headX, 19 + headY, 9, 4, mouthIn);
      px(ctx, 44 + headX, 19 + headY, 4, 4, flame);
      px(ctx, 45 + headX, 20 + headY, 2, 2, core);
    } else {
      px(ctx, 39 + headX, 20 + headY, 10, 2, scaleTones.midShadow);
      px(ctx, 42 + headX, 20 + headY, 2, 2, core);
      px(ctx, 46 + headX, 20 + headY, 2, 2, core);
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

    const yOff = (tf.inWater ? 8 : 4) * tf.totalScale;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH);
  }

  const FIRE_DRAKE_MODEL = {
    id: 'fire_drake',
    name: 'Hỏa Long',
    habitat: 'air',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 92,
    displayH: 92,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Rồng Lửa sải cánh khổng lồ, bán kính chạm rộng ~24%)
    touchRadius: 56,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -44 },
      left:  { x: -24, y: -38 },
      right: { x: 24,  y: -38 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 2,  y: -29 },
      right: { x: -2, y: -29 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 2,  y: -29 },
      right: { x: -2, y: -29 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -20 },
      up:    { x: 0,   y: -46 },
      left:  { x: -35, y: -31 },
      right: { x: 35,  y: -31 }
    },
    // Khai báo muzzleAnchor chính xác ngay miệng phun hỏa diễm cho game.js bắn đạn lửa #ff6a26
    muzzleAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -49 },
      left:  { x: -38, y: -31 },
      right: { x: 38,  y: -31 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isBlink = frameName === 'idle_b';
      const isFlapUp = frameName === 'walk_a';
      const isFlapDn = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isBlink ? 1 : 0,
        glanceX: 0,
        glanceY: 0,
        wingPhase: isFlapUp ? -1 : isFlapDn ? 1 : 0,
        tailWave: isFlapUp ? -2 : isFlapDn ? 2 : 0,
        neckSwayY: isFlapUp ? 1 : isFlapDn ? -1 : 0
      };
      renderFireDrakePose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với đôi cánh Wyvern màng lửa, đuôi giáo uốn sóng & phun cầu lửa 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const neckSegs = org.neckSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const rawWing = (org.gait && typeof org.gait.wingStroke === 'number')
        ? org.gait.wingStroke
        : ((limbs[0] && limbs[0].y) ? limbs[0].y * 0.65 : 0);
      const t0 = tailSegs[0] || { dx: 0, dy: 0 };
      const n0 = neckSegs[0] || { dx: 0, dy: 0 };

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
        wingPhase: rawWing,
        tailWave: t0.dy * 1.8 + t0.dx * 0.6,
        neckSwayY: n0.dy * 1.2
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderFireDrakePose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[FIRE_DRAKE_MODEL.id] = FIRE_DRAKE_MODEL;
})();



