/**
 * Đường dẫn lưu file: data/models/model_giant_frog.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #23 (Đợt 5 — Đầm Lầy & Thủy Sinh Cận Bờ)
 * Loài: Ếch Khổng Lồ (id: 'giant_frog') — Hệ Nước/Đầm Lầy | Tier 1 (Bật Nhảy ⚥, Quất Lưỡi & Săn Côn Trùng)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 44x44 chuẩn gốc, weightClass 'light',
 *   limbCount 4 (2 đùi sau lò xo có màng + 2 chân trước chống), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 44x44 tái sử dụng.
 * - Giải phẫu đặc trưng: Đôi mắt lồi cỡ lớn nhô cao trên đỉnh đầu (+15% điểm nhấn) có phản quang 1px,
 *   túi thanh quản vàng kem (#ffe17a) phồng nhịp theo hơi thở, thân bè xanh ngọc đầm lầy (#45a858)
 *   3 sắc độ thể tích có bóng lưng ẩm ướt & đốm vàng sắc nét, cặp đùi sau chữ Z cơ bắp (chân bên xa tối hơn 20%).
 * - Chuyển động sinh học: Nhún bật lò xo & duỗi chân màng theo chu kỳ bước/bơi (gait.limbs), túi cổ phồng thở
 *   (breath.ribShiftY), chớp mắt & liếc mắt (glance), đòn QUẤT LƯỠI DÍNH 3 pha (Anticipation -> Strike -> Recoil),
 *   hitFlash, KO (nằm bẹp duỗi chân màng, thè đầu lưỡi hồng, mắt nhắm >) & xác thú (isCorpse).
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
   * Dựng hình giải phẫu Ếch Khổng Lồ HD Pixel Art 2.5D vào cell 44x44
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderGiantFrogPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const skinTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const goldBase = pal.accent || '#ffe17a';
    const goldDark = pal.accentDark || farColor(goldBase, 0.24);
    const sacTones = {
      base: goldBase,
      midShadow: goldDark,
      deep: farColor(goldDark, 0.20),
      rimHighlight: '#fff6cc',
      farBase: farColor(goldBase, 0.20),
      farMidShadow: farColor(goldDark, 0.20),
      farRim: '#e0d8b0'
    };
    const tongueTones = {
      base: '#ff5e7e',
      midShadow: '#d93d5e',
      deep: '#9e2440',
      rimHighlight: '#ffb3c4',
      farBase: '#cc4b65',
      farMidShadow: '#ad314b',
      farRim: '#cc8f9d'
    };

    const belly = pal.belly || '#e2f2b8';
    const mouthIn = '#701c32';
    const elemId = pal.elemId || null;

    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = pose.breathY || 0;
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const hopY = pose.hopY || 0;
    const isAirborne = !!pose.isAirborne;
    const sacPuff = pose.sacPuff || 0;
    const hindL = pose.hindL || { x: 0, y: 0 };
    const hindR = pose.hindR || { x: 0, y: 0 };
    const foreL = pose.foreL || { x: 0, y: 0 };
    const foreR = pose.foreR || { x: 0, y: 0 };

    const tongueStrike = isAtk && str > 0.18;
    const tongueRetract = isAtk && !tongueStrike && rec > 0.15;

    const drawElemSpot = (sx, sy, w, h) => {
      const c = !elemId ? goldBase
        : elemId === 'fire' ? '#ff944d'
        : elemId === 'ice' ? '#c2f7ff'
        : elemId === 'electric' ? '#fff480'
        : elemId === 'shadow' ? '#cf8cff'
        : goldBase;
      px(ctx, sx, sy, w || 3, h || 2, c);
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Nằm bẹp duỗi thẳng 2 chân màng phía sau, đầu gục thè nhẹ đầu lưỡi hồng, mắt lồi nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Chân sau bên xa duỗi bất lực (tối hơn 20%)
      drawVRect(ctx, 4, 27, 11, 4, skinTones, { far: true, rimTop: false });
      px(ctx, 2, 29, 5, 3, skinTones.farMidShadow);

      // Chân sau bên gần có màng duỗi thẳng bên trái
      drawVRect(ctx, 2, 30, 13, 5, skinTones, { rimTop: true });
      px(ctx, 1, 33, 6, 4, skinTones.deep); // Màng chân xòe

      // Thân ếch bè nằm bẹp sát đất 3 sắc độ thể tích
      drawVEllipse(ctx, 22, 28, 11, 7, skinTones, { rimTop: true });
      px(ctx, 14, 32, 16, 4, belly);
      drawElemSpot(15, 25, 3, 3);
      drawElemSpot(22, 24, 3, 3);

      // Chân trước duỗi xuôi
      drawVRect(ctx, 26, 33, 7, 4, skinTones, { rimTop: false });

      // Mắt lồi bên xa & bên gần gục bên phải (nhắm chữ >)
      drawVRect(ctx, 30, 19, 5, 5, skinTones, { far: true, rimTop: false });
      drawVRect(ctx, 28, 18, 6, 6, skinTones, { rimTop: true });
      px(ctx, 29, 20, 2, 1, '#12141c');
      px(ctx, 31, 21, 1, 1, '#12141c');
      px(ctx, 29, 22, 2, 1, '#12141c');

      // Miệng hé & đầu lưỡi hồng thè nhẹ ra ngoài
      px(ctx, 33, 27, 4, 4, mouthIn);
      drawVRect(ctx, 35, 29, 6, 3, tongueTones, { rimTop: true });
      px(ctx, 38, 29, 2, 1, tongueTones.rimHighlight);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bodyY = Math.round(hopY + breathY * 0.55 + ant * 1.4 - str * 0.6);
      const puff = Math.round(sacPuff + Math.max(0, breathY * 1.1) + ant * 1.5);
      const gx = Math.round(glanceX * 0.8);
      const gy = Math.round(glanceY * 0.5);
      const hlY = Math.round(hindL.y * 0.8);
      const hrY = Math.round(hindR.y * 0.8);
      const flY = Math.round(foreL.y * 0.7);
      const frY = Math.round(foreR.y * 0.7);

      // Cặp đùi sau gập lò xo to khỏe 2 bên hông (bung dài xuống khi bật nhảy!)
      drawVRect(ctx, 6, 21 + bodyY + hlY, 8, 12, skinTones, { rimTop: true });
      drawVRect(ctx, 30, 21 + bodyY + hrY, 8, 12, skinTones, { rimTop: true });
      if (isAirborne) {
        drawVRect(ctx, 5, 32 + bodyY, 7, 7, skinTones, { rimTop: false });
        drawVRect(ctx, 32, 32 + bodyY, 7, 7, skinTones, { rimTop: false });
        px(ctx, 4, 37 + bodyY, 8, 2, skinTones.deep);
        px(ctx, 32, 37 + bodyY, 8, 2, skinTones.deep);
      } else {
        px(ctx, 5, 31 + bodyY + Math.min(0, hlY), 8, 4, skinTones.deep); // Bàn chân màng bám đất
        px(ctx, 31, 31 + bodyY + Math.min(0, hrY), 8, 4, skinTones.deep);
      }

      // Thân bè chắc nịch 3 sắc độ thể tích + đốm đầm lầy vàng
      drawVEllipse(ctx, 22, 24 + bodyY, 11, 9, skinTones, { rimTop: true });
      drawElemSpot(13, 20 + bodyY, 3, 2);
      drawElemSpot(28, 20 + bodyY, 3, 2);

      // Hai chân trước chống thẳng phía trước
      drawVRect(ctx, 11, 28 + bodyY + flY, 5, 9, skinTones, { rimTop: true });
      px(ctx, 10, 35 + bodyY + flY, 7, 3, skinTones.midShadow);
      drawVRect(ctx, 28, 28 + bodyY + frY, 5, 9, skinTones, { rimTop: true });
      px(ctx, 27, 35 + bodyY + frY, 7, 3, skinTones.midShadow);

      // Túi thanh quản vàng kem phồng nhịp dưới cằm
      drawVEllipse(ctx, 22, 28 + bodyY + Math.round(puff * 0.4), 7, 4 + Math.round(puff * 0.5), sacTones, { rimTop: false });
      px(ctx, 17, 26 + bodyY, 10, 4 + puff, belly);

      // ĐÔI MẮT LỒI CỠ LỚN NHÔ CAO (+15% ĐIỂM NHẤN — NHẬN DIỆN NGAY TRÊN MOBILE!)
      drawVRect(ctx, 11 + gx, 10 + bodyY + gy, 7, 7, skinTones, { rimTop: true });
      drawVRect(ctx, 26 + gx, 10 + bodyY + gy, 7, 7, skinTones, { rimTop: true });
      if (isBlink) {
        px(ctx, 12 + gx, 13 + bodyY + gy, 5, 1, pal.eye);
        px(ctx, 27 + gx, 13 + bodyY + gy, 5, 1, pal.eye);
      } else {
        px(ctx, 12 + gx, 11 + bodyY + gy, 5, 4, goldBase);
        px(ctx, 13 + gx, 12 + bodyY + gy, 3, 2, pal.eye);
        px(ctx, 13 + gx, 11 + bodyY + gy, 1, 1, '#ffffff');
        px(ctx, 27 + gx, 11 + bodyY + gy, 5, 4, goldBase);
        px(ctx, 28 + gx, 12 + bodyY + gy, 3, 2, pal.eye);
        px(ctx, 28 + gx, 11 + bodyY + gy, 1, 1, '#ffffff');
      }

      // Miệng rộng & cú phóng lưỡi dính hồng rực 3 pha khi attack!
      if (tongueStrike) {
        const reach = Math.max(8, Math.round(16 * Math.min(1, str * 1.15)));
        px(ctx, 14, 21 + bodyY, 16, 6, mouthIn);
        drawVRect(ctx, 19, 23 + bodyY, 6, reach, tongueTones, { rimTop: false });
        px(ctx, 20, 24 + bodyY, 2, Math.max(4, reach - 3), tongueTones.rimHighlight);
        // Đầu lưỡi bết dính phình to
        const tipY = Math.min(39, 21 + bodyY + reach);
        drawVRect(ctx, 18, tipY, 8, 4, tongueTones, { rimTop: true });
        px(ctx, 20, tipY + 1, 4, 2, tongueTones.rimHighlight);
      } else if (tongueRetract) {
        px(ctx, 15, 21 + bodyY, 14, 4, mouthIn);
        drawVRect(ctx, 20, 23 + bodyY, 4, 5, tongueTones, { rimTop: true });
      } else {
        px(ctx, 14, 22 + bodyY, 16, 2, skinTones.deep);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bodyY = Math.round(hopY + breathY * 0.55 + ant * 1.2 - str * 1.2);
      const hlY = Math.round(hindL.y * 0.8);
      const hrY = Math.round(hindR.y * 0.8);

      // Đôi mắt lồi nhô rõ phía trên đầu
      drawVRect(ctx, 11, 9 + bodyY, 7, 6, skinTones, { rimTop: true });
      drawVRect(ctx, 26, 9 + bodyY, 7, 6, skinTones, { rimTop: true });
      px(ctx, 12, 8 + bodyY, 5, 2, goldBase);
      px(ctx, 27, 8 + bodyY, 5, 2, goldBase);

      // Lưỡi dính phóng vượt đỉnh mũi khi attack hướng lên
      if (tongueStrike) {
        const reach = Math.max(4, Math.round(8 * Math.min(1, str * 1.15)));
        drawVRect(ctx, 20, Math.max(1, 10 + bodyY - reach), 4, reach, tongueTones, { rimTop: true });
        px(ctx, 19, Math.max(1, 9 + bodyY - reach), 6, 3, tongueTones.rimHighlight);
      }

      // Cặp đùi sau gập mạnh 2 bên (duỗi dài khi bật nhảy!)
      drawVRect(ctx, 6, 20 + bodyY + hlY, 8, 13, skinTones, { rimTop: true });
      drawVRect(ctx, 30, 20 + bodyY + hrY, 8, 13, skinTones, { rimTop: true });
      if (isAirborne) {
        drawVRect(ctx, 5, 32 + bodyY, 7, 8, skinTones, { rimTop: false });
        drawVRect(ctx, 32, 32 + bodyY, 7, 8, skinTones, { rimTop: false });
      } else {
        px(ctx, 5, 31 + bodyY + Math.min(0, hlY), 8, 4, skinTones.deep);
        px(ctx, 31, 31 + bodyY + Math.min(0, hrY), 8, 4, skinTones.deep);
      }

      // Lưng rộng mượt ẩm ướt có vằn đầm lầy & đốm vàng cân xứng
      drawVEllipse(ctx, 22, 24 + bodyY, 11, 10, skinTones, { rimTop: true });
      px(ctx, 13, 19 + bodyY, 18, 2, skinTones.deep);
      px(ctx, 13, 26 + bodyY, 18, 2, skinTones.deep);
      drawElemSpot(15, 22 + bodyY, 3, 3);
      drawElemSpot(26, 22 + bodyY, 3, 3);
      drawElemSpot(20, 29 + bodyY, 4, 3);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bodyY = Math.round(hopY + breathY * 0.55 + ant * 1.2 - str * 0.6);
    const puff = Math.round(sacPuff + Math.max(0, breathY * 1.1) + ant * 1.4);
    const atkX = Math.round(str * 2.5 - ant * 1.2 + rec * 0.5);
    const gx = Math.round(glanceX * 0.5);
    const gy = Math.round(glanceY * 0.5);
    const farHindX = Math.round(hindR.x * 0.8);
    const farHindY = Math.round(hindR.y * 0.6);
    const nearHindX = Math.round(hindL.x * 0.9);
    const nearHindY = Math.round(hindL.y * 0.7);
    const farForeX = Math.round(foreR.x * 0.7);
    const nearForeX = Math.round(foreL.x * 0.8);
    const nearForeY = Math.round(foreL.y * 0.6);

    // 4a. CHÂN SAU & CHÂN TRƯỚC BÊN XA (tối hơn 20% tạo chiều sâu 2.5D chuẩn)
    if (isAirborne) {
      drawVRect(ctx, 4 + farHindX, 27 + bodyY, 10, 6, skinTones, { far: true, rimTop: false });
      drawVRect(ctx, 28 + farForeX, 27 + bodyY, 4, 7, skinTones, { far: true, rimTop: false });
    } else {
      drawVRect(ctx, 10 + farHindX, 26 + bodyY + farHindY, 8, 9, skinTones, { far: true, rimTop: false });
      drawVRect(ctx, 28 + farForeX, 28 + bodyY, 4, 7, skinTones, { far: true, rimTop: false });
    }

    // 4b. THÂN ẾCH NGHIÊNG CHÚI 3 SẮC ĐỘ THỂ TÍCH + VẰN & ĐỐM VÀNG ĐẦM LẦY
    drawVEllipse(ctx, 21, 24 + bodyY, 11, 8, skinTones, { rimTop: true });
    px(ctx, 14, 19 + bodyY, 3, 6, skinTones.deep);
    px(ctx, 21, 18 + bodyY, 3, 6, skinTones.deep);
    drawElemSpot(16, 21 + bodyY, 3, 3);
    drawElemSpot(23, 20 + bodyY, 3, 3);
    px(ctx, 14, 29 + bodyY, 15, 4, belly);

    // 4c. CẶP ĐÙI SAU GẬP CHỮ Z LÒ XO BÊN GẦN (bung mạnh ra sau khi bật nhảy!)
    if (isAirborne) {
      drawVRect(ctx, 7, 25 + bodyY, 11, 7, skinTones, { rimTop: true });
      drawVRect(ctx, 2, 31 + bodyY, 9, 5, skinTones, { rimTop: false }); // Chân màng duỗi dài bật nhảy!
      px(ctx, 1, 34 + bodyY, 6, 4, skinTones.deep);
    } else {
      drawVRect(ctx, 8 + nearHindX, 22 + bodyY + nearHindY, 11, 10, skinTones, { rimTop: true });
      px(ctx, 9 + nearHindX, 23 + bodyY + nearHindY, 6, 3, skinTones.rimHighlight);
      drawVRect(ctx, 6 + nearHindX, 31 + bodyY + Math.min(0, nearHindY), 11, 4, skinTones, { rimTop: false });
      px(ctx, 5 + nearHindX, 34 + bodyY + Math.min(0, nearHindY), 9, 3, skinTones.deep); // Bàn chân màng bám đất
    }

    // 4d. CHÂN TRƯỚC BÊN GẦN CHỐNG ĐẤT CHẮC NỊCH
    drawVRect(ctx, 25 + nearForeX, 28 + bodyY + nearForeY, 5, 8, skinTones, { rimTop: true });
    px(ctx, 25 + nearForeX, 34 + bodyY + nearForeY, 7, 3, skinTones.midShadow);

    // 4e. TÚI THANH QUẢN VÀNG KEM DƯỚI CỔ (phồng rõ theo nhịp thở)
    drawVRect(ctx, 26 + atkX, 24 + bodyY, 9, 5 + puff, sacTones, { rimTop: false });
    px(ctx, 27 + atkX, 27 + puff + bodyY, 7, 2, goldDark);

    // 4f. ĐẦU RỘNG & ĐÔI MẮT LỒI CỠ LỚN NHÔ CAO (+15% ĐIỂM NHẤN!)
    drawVRect(ctx, 25 + atkX, 15 + bodyY, 12, 11, skinTones, { rimTop: true });
    // Mắt lồi bên xa (tối hơn 20%) & mắt lồi bên gần nổi khối
    drawVRect(ctx, 30 + atkX + gx, 11 + bodyY + gy, 5, 5, skinTones, { far: true, rimTop: false });
    drawVRect(ctx, 26 + atkX + gx, 10 + bodyY + gy, 7, 7, skinTones, { rimTop: true });
    if (isBlink) {
      px(ctx, 27 + atkX + gx, 13 + bodyY + gy, 5, 1, pal.eye);
    } else {
      px(ctx, 27 + atkX + gx, 11 + bodyY + gy, 5, 4, goldBase);
      px(ctx, 29 + atkX + gx, 12 + bodyY + gy, 3, 2, pal.eye);
      px(ctx, 28 + atkX + gx, 11 + bodyY + gy, 1, 1, '#ffffff');
    }

    // 4g. MIỆNG RỘNG & CÚ PHÓNG LƯỠI DÍNH HỒNG RỰC 3 PHA KHI ATTACK!
    if (tongueStrike) {
      const reach = Math.max(6, Math.round(10 * Math.min(1, str * 1.15)));
      px(ctx, 31 + atkX, 20 + bodyY, 7, 5, mouthIn);
      drawVRect(ctx, 34 + atkX, 21 + bodyY, reach, 3, tongueTones, { rimTop: true });
      px(ctx, 36 + atkX, 21 + bodyY, Math.max(3, reach - 3), 1, tongueTones.rimHighlight);
      // Đầu lưỡi dính phình to ở mũi
      const tipX = Math.min(41, 32 + atkX + reach);
      drawVRect(ctx, tipX, 19 + bodyY, 3, 6, tongueTones, { rimTop: true });
    } else if (tongueRetract) {
      px(ctx, 31 + atkX, 20 + bodyY, 6, 4, mouthIn);
      drawVRect(ctx, 35 + atkX, 21 + bodyY, 4, 3, tongueTones, { rimTop: true });
    } else {
      px(ctx, 29 + atkX, 22 + bodyY, 8, 2, skinTones.deep);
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

  const GIANT_FROG_MODEL = {
    id: 'giant_frog',
    name: 'Ếch Khổng Lồ',
    habitat: 'water',
    weightClass: 'light',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 60,
    displayH: 60,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 1 thân bè đầm lầy, bán kính chạm rộng ~25%)
    touchRadius: 38,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.30,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -31 },
      up:    { x: 0,   y: -31 },
      left:  { x: -13, y: -30 },
      right: { x: 13,  y: -30 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -23 },
      up:    { x: 0,  y: -23 },
      left:  { x: 3,  y: -23 },
      right: { x: -3, y: -23 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -23 },
      up:    { x: 0,  y: -23 },
      left:  { x: 3,  y: -23 },
      right: { x: -3, y: -23 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -28 },
      left:  { x: -20, y: -20 },
      right: { x: 20,  y: -20 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi phóng lưỡi / bắn chiêu nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -29 },
      left:  { x: -22, y: -20 },
      right: { x: 22,  y: -20 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isCroak = frameName === 'idle_b';
      const isHopA = frameName === 'walk_a';
      const isHopB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: isCroak,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isCroak ? 1.0 : 0,
        glanceX: 0,
        glanceY: 0,
        hopY: isHopB ? -4 : isHopA ? 2 : 0,
        isAirborne: isHopB,
        sacPuff: isCroak ? 2 : 0,
        hindL: { x: isHopA ? -1 : 0, y: isHopA ? 1 : 0 },
        hindR: { x: isHopA ? -1 : 0, y: isHopA ? 1 : 0 },
        foreL: { x: 0, y: 0 },
        foreR: { x: 0, y: 0 }
      };
      renderGiantFrogPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với nhún bật lò xo chân màng, túi cổ phồng thở & quất lưỡi 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const foreL = limbs[0] || { x: 0, y: 0 };
      const foreR = limbs[1] || { x: 0, y: 0 };
      const hindL = limbs[2] || limbs[0] || { x: 0, y: 0 };
      const hindR = limbs[3] || limbs[1] || { x: 0, y: 0 };

      // Chuyển động nhún-bật lò xo tự nhiên khi di chuyển hoặc đạp chân màng khi bơi
      const lift = Math.max(0, -(hindL.y || 0), -(hindR.y || 0));
      const isAirborne = !!(tf.isMoving && (lift > 0.75 || tf.inWater));
      const hopY = tf.isMoving
        ? (isAirborne ? -Math.min(4, Math.round(lift * 2.2 + 1.5)) : 1.5)
        : 0;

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
        hopY,
        isAirborne,
        sacPuff: 0,
        hindL,
        hindR,
        foreL,
        foreR
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderGiantFrogPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[GIANT_FROG_MODEL.id] = GIANT_FROG_MODEL;
})();



