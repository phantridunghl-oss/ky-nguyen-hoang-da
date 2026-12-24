/**
 * Đường dẫn lưu file: data/models/model_carno.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #19 (Đợt 4 — Núi Lửa & Đầm Lầy)
 * Loài: Carnotaurus (id: 'carno') — Hệ Cạn | Tier 2 (Hung Thần Tốc Độ Cao 130, Đớp & Húc Sừng AOE)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'medium', limbCount 2 (dáng chạy nước rút 2 chân),
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas 48x48 tái sử dụng.
 * - Giải phẫu đặc trưng: Cặp sừng bò mộng dựng sắc trên trán (+15% điểm nhấn) màu vàng xương (#ffd485, sừng xa tối 20%),
 *   mõm ngắn vuông dày khỏe đầy nanh trắng, cổ cơ bắp vươn ngang, cặp tay trước tí hon đặc trưng Carnotaurus,
 *   hai hàng vảy xương (osteoderm) dọc sống lưng đỏ đất (#9e472d) 3 sắc độ thể tích và cặp đùi chạy siêu dài.
 * - Khác biệt giới tính: Con Đực (♂) cặp sừng bò dài cong sắc vượt trội + hàng gai lưng dựng cao nổi bật;
 *   Con Cái (♀) sừng bò gọn chắc và thân hình thuôn lướt gọn.
 * - Chuyển động sinh học: 2 chân chạy nước rút sải dài (chân xa tối hơn 20%), nhịp thở phồng lồng ngực,
 *   đuôi dài giữ thăng bằng vẫy lệch pha 2 đốt, chớp mắt 1px specular & liếc đầu (glance), đòn HÚC SỪNG & ĐỚP AOE
 *   3 pha (Anticipation cúi đầu hạ sừng -> Strike lao húc há hàm nanh trắng -> Recoil), hitFlash, KO & xác thú.
 * - Giữ trọn vẹn touchRadius (45px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Carnotaurus HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderCarnoPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const hideTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const hornBase = pal.accent || '#ffd485';
    const hornDark = pal.accentDark || farColor(hornBase, 0.22);
    const hornTones = {
      base: hornBase,
      midShadow: hornDark,
      deep: farColor(hornDark, 0.20),
      rimHighlight: '#ffffff',
      farBase: farColor(hornBase, 0.20),
      farMidShadow: farColor(hornDark, 0.20),
      farRim: '#eae2d2'
    };

    const belly = pal.belly || '#dbb89a';
    const hornL = '#ffffff';
    const claw = '#292226';
    const clawFar = farColor(claw, 0.20);
    const mouthIn = '#6b1d28';
    const isMale = pal.gender !== 'female';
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
    const n0 = pose.neck0 || { dx: 0, dy: 0 };
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    const strikePhase = isAtk && str > 0.20;

    const drawElemHornSpark = (hx, hy, hw, hh) => {
      if (!elemId) return;
      const c = elemId === 'fire' ? '#ff9426'
        : elemId === 'ice' ? '#a6f4ff'
        : elemId === 'electric' ? '#fff066'
        : elemId === 'shadow' ? '#bf78ff'
        : hornL;
      px(ctx, hx, hy, hw, hh, c);
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Đổ nằm nghiêng hẳn sang bên, chân sau duỗi dài, đầu gục lộ sừng bò & nanh, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi dài duỗi ngang bên trái
      drawVRect(ctx, 1, 30, 12, 4, hideTones, { far: true, rimTop: false });
      drawVRect(ctx, 4, 29, 9, 3, hideTones, { rimTop: true });
      px(ctx, 7, 29, 2, 2, hornBase);

      // Chân sau xa nằm dưới (tối hơn 20%)
      drawVRect(ctx, 14, 32, 11, 5, hideTones, { far: true, rimTop: false });
      px(ctx, 24, 35, 6, 3, hideTones.farMidShadow);

      // Chân sau gần duỗi bệt trên đất
      drawVRect(ctx, 13, 34, 12, 5, hideTones, { rimTop: true });
      px(ctx, 22, 36, 7, 4, hideTones.midShadow);
      px(ctx, 28, 37, 3, 3, claw);

      // Thân săn chắc nằm nghiêng + vằn tối + bụng sáng
      drawVEllipse(ctx, 20, 28, 10, 7, hideTones, { rimTop: true });
      px(ctx, 15, 22, 3, 5, hideTones.deep);
      px(ctx, 21, 22, 3, 5, hideTones.deep);
      px(ctx, 14, 31, 13, 4, belly);
      // Hàng vảy gai xương trên lưng
      px(ctx, 14, 20, 2, 2, hornBase);
      px(ctx, 19, 20, 2, 2, hornBase);
      px(ctx, 24, 20, 2, 2, hornBase);
      // Tay trước tí hon buông thõng
      px(ctx, 27, 30, 3, 3, hideTones.midShadow);

      // Cổ & đầu vuông ngắn gục xuống bên phải
      drawVRect(ctx, 28, 22, 6, 9, hideTones, { rimTop: true });
      drawVRect(ctx, 32, 21, 11, 11, hideTones, { rimTop: true });
      // Hàm hé mở lộ nanh
      px(ctx, 36, 29, 6, 3, mouthIn);
      px(ctx, 38, 29, 1, 2, hornL);
      px(ctx, 41, 29, 1, 2, hornL);

      // Cặp sừng bò mộng chĩa lên rõ nét
      const koHornH = isMale ? 6 : 4;
      drawVRect(ctx, 34, 21 - koHornH, 3, koHornH + 1, hornTones, { rimTop: true });
      px(ctx, 35, 21 - koHornH, 1, Math.max(2, koHornH - 1), hornL);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 34, 24, 2, 1, '#12141c');
      px(ctx, 36, 25, 1, 1, '#12141c');
      px(ctx, 34, 26, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.7 - str * 1.4 + ant * 1.2);
      const lungeY = Math.round(str * 3.2 + ant * 1.4 + rec * 0.6);
      const headX = Math.round(glanceX * 1.4 + n0.dx * 0.5);
      const headY = Math.round(bobY + lungeY + glanceY * 0.9 + n0.dy * 0.4);

      // Đuôi cân bằng lấp ló phía sau (lệch pha)
      drawVRect(ctx, 21 + Math.round(t1.dx * 0.9), 31 + bobY, 6, 6, hideTones, { far: true, rimTop: false });

      // Cặp đùi cơ bắp & chân chạy siêu khỏe 2 bên
      const legLY = Math.round(legNear.y * 0.85);
      const legRY = Math.round(legFar.y * 0.85);
      drawVRect(ctx, 12, 25 + bobY + Math.round(legLY * 0.45), 7, 10, hideTones, { rimTop: true });
      drawVRect(ctx, 13, 34 + bobY + legLY, 5, 7, hideTones, { rimTop: false });
      px(ctx, 12, 40 + bobY + legLY, 7, 3, claw);

      drawVRect(ctx, 29, 25 + bobY + Math.round(legRY * 0.45), 7, 10, hideTones, { rimTop: true });
      drawVRect(ctx, 30, 34 + bobY + legRY, 5, 7, hideTones, { rimTop: false });
      px(ctx, 29, 40 + bobY + legRY, 7, 3, claw);

      // Thân săn chắc & ngực bụng sáng
      drawVEllipse(ctx, 24, 26 + bobY, 9, 8, hideTones, { rimTop: true });
      px(ctx, 18, 22 + bobY, 12, 11, belly);
      // Cặp tay trước tí hon cụp 2 bên ngực (đặc sản Carnotaurus!)
      px(ctx, 13, 24 + bobY, 3, 4, hideTones.midShadow);
      px(ctx, 32, 24 + bobY, 3, 4, hideTones.midShadow);

      // Đầu vuông ngắn cực hung tợn
      drawVRect(ctx, 16 + headX, 10 + headY, 16, 14, hideTones, { rimTop: true });
      px(ctx, 17 + headX, 13 + headY, 14, 2, hideTones.deep); // Gờ mày dữ tợn

      // CẶP SỪNG BÒ MỘNG ĐẶC TRƯNG (+15% điểm nhấn — vểnh sắc hai bên trán!)
      const hLen = isMale ? 7 : 5;
      drawVRect(ctx, 14 + headX, 11 - hLen + 2 + headY, 4, hLen, hornTones, { rimTop: true });
      drawVRect(ctx, 12 + headX, 11 - hLen + headY, 3, 4, hornTones, { rimTop: true });
      px(ctx, 13 + headX, 11 - hLen + headY, 2, 3, hornL);
      drawElemHornSpark(13 + headX, 11 - hLen + headY, 2, 2);

      drawVRect(ctx, 30 + headX, 11 - hLen + 2 + headY, 4, hLen, hornTones, { rimTop: true });
      drawVRect(ctx, 33 + headX, 11 - hLen + headY, 3, 4, hornTones, { rimTop: true });
      px(ctx, 33 + headX, 11 - hLen + headY, 2, 3, hornL);
      drawElemHornSpark(33 + headX, 11 - hLen + headY, 2, 2);

      // Mắt thú săn mồi sắc lẹm + 1px specular glint
      if (isBlink) {
        px(ctx, 17 + headX, 16 + headY, 3, 1, pal.eye);
        px(ctx, 28 + headX, 16 + headY, 3, 1, pal.eye);
      } else {
        px(ctx, 17 + headX, 15 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 18 + headX, 16 + headY, 2, 2, pal.eye);
        px(ctx, 18 + headX, 15 + headY, 1, 1, '#ffffff');
        px(ctx, 28 + headX, 15 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 28 + headX, 16 + headY, 2, 2, pal.eye);
        px(ctx, 29 + headX, 15 + headY, 1, 1, '#ffffff');
      }

      // Mõm vuông & hàm răng sắc bén
      if (strikePhase || ant > 0.55) {
        const jawH = strikePhase ? 8 : 4;
        px(ctx, 18 + headX, 19 + headY, 12, jawH, mouthIn);
        px(ctx, 17 + headX, 18 + jawH + headY, 14, 3, hideTones.midShadow);
        px(ctx, 19 + headX, 19 + headY, 2, 3, hornL);
        px(ctx, 23 + headX, 19 + headY, 2, 3, hornL);
        px(ctx, 27 + headX, 19 + headY, 2, 3, hornL);
        if (strikePhase) {
          px(ctx, 20 + headX, 24 + headY, 2, 2, hornL);
          px(ctx, 26 + headX, 24 + headY, 2, 2, hornL);
          // Vệt sáng đầu 2 sừng húc
          px(ctx, 11 + headX, 10 - hLen + headY, 2, 2, hornL);
          px(ctx, 35 + headX, 10 - hLen + headY, 2, 2, hornL);
        }
      } else {
        px(ctx, 18 + headX, 21 + headY, 12, 3, hideTones.midShadow);
        px(ctx, 19 + headX, 22 + headY, 2, 2, hornL);
        px(ctx, 27 + headX, 22 + headY, 2, 2, hornL);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.7 - str * 1.3 + ant * 1.0);
      const tailWag0 = Math.round(t0.dx * 1.0);
      const tailWag1 = Math.round(t1.dx * 1.5);
      const headLungeY = Math.round(-str * 2.2 + ant * 1.0);

      // Cặp sừng bò vểnh rõ hai bên đầu
      const hLen = isMale ? 6 : 4;
      drawVRect(ctx, 13, 9 - hLen + 2 + bobY + headLungeY, 4, hLen, hornTones, { rimTop: true });
      drawVRect(ctx, 31, 9 - hLen + 2 + bobY + headLungeY, 4, hLen, hornTones, { rimTop: true });
      drawElemHornSpark(14, 9 - hLen + 2 + bobY + headLungeY, 2, 2);
      drawElemHornSpark(32, 9 - hLen + 2 + bobY + headLungeY, 2, 2);

      // Đầu & cổ cơ bắp phía trên
      drawVRect(ctx, 17, 9 + bobY + headLungeY, 14, 11, hideTones, { rimTop: true });

      // Cặp đùi & chân chạy 2 bên
      const legLY = Math.round(legNear.y * 0.85);
      const legRY = Math.round(legFar.y * 0.85);
      drawVRect(ctx, 12, 24 + bobY + Math.round(legLY * 0.45), 7, 10, hideTones, { rimTop: true });
      drawVRect(ctx, 13, 33 + bobY + legLY, 5, 7, hideTones, { rimTop: false });
      px(ctx, 12, 39 + bobY + legLY, 7, 3, claw);

      drawVRect(ctx, 29, 24 + bobY + Math.round(legRY * 0.45), 7, 10, hideTones, { rimTop: true });
      drawVRect(ctx, 30, 33 + bobY + legRY, 5, 7, hideTones, { rimTop: false });
      px(ctx, 29, 39 + bobY + legRY, 7, 3, claw);

      // Thân sau & vằn hổ đậm + 2 hàng gai vảy xương dọc sống lưng
      drawVEllipse(ctx, 24, 26 + bobY, 9, 8, hideTones, { rimTop: true });
      px(ctx, 16, 21 + bobY, 16, 2, hideTones.deep);
      px(ctx, 16, 27 + bobY, 16, 2, hideTones.deep);
      for (let gy = 14; gy <= 30; gy += 4) {
        px(ctx, 21, gy + bobY, 2, 2, hornBase);
        px(ctx, 25, gy + bobY, 2, 2, hornBase);
      }

      // Đuôi dài thẳng cứng giữ thăng bằng vẩy lệch pha 2 đốt (Z-order đè lưng người cưỡi)
      drawVRect(ctx, 20 + tailWag0, 31 + bobY, 8, 7, hideTones, { rimTop: true });
      drawVRect(ctx, 21 + tailWag1, 37 + bobY, 6, 7, hideTones, { rimTop: false });
      drawVRect(ctx, 22 + Math.round(tailWag1 * 1.2), 42 + bobY, 4, 4, hideTones, { far: true, rimTop: false });
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.7 - str * 1.3 + ant * 1.2);
    // 3 pha Húc Sừng Bò & Đớp AOE:
    // Anticipation: thu cổ nhẹ (-1.8), cúi thấp đầu (+3.2) chĩa cặp sừng về trước
    // Strike: lao đầu mạnh về trước (+4.4), há toạc hàm đớp & lóe tia đầu sừng
    // Recoil: giữ đà (+1.0) rồi hồi về tư thế chạy
    const atkX = Math.round(str * 4.4 - ant * 1.8 + rec * 1.0);
    const atkY = Math.round(ant * 3.2 + str * 2.2 + rec * 0.6);
    const glanceOffX = Math.round(glanceX * 0.9 + n0.dx * 0.45);
    const glanceOffY = Math.round(glanceY * 0.9 + n0.dy * 0.4);
    const tailLift0 = Math.round(t0.dy * 0.75 - str * 2.0 + ant * 1.0);
    const tailLift1 = Math.round(t1.dy * 1.05 - str * 2.6 + ant * 1.4);

    // 4a. CHÂN SAU BÊN XA (đùi & cẳng chạy nước rút tối hơn 20%)
    const farHipX = Math.round(19 + legFar.x * 0.65);
    const farFootX = Math.round(18 + legFar.x * 0.95);
    const farFootY = Math.round(legFar.y * 0.9);
    drawVRect(ctx, farHipX, 24 + bobY + Math.round(farFootY * 0.4), 7, 10, hideTones, { far: true, rimTop: false });
    drawVRect(ctx, farFootX, 32 + bobY + farFootY, 5, 8, hideTones, { far: true, rimTop: false });
    px(ctx, farFootX, 39 + bobY + farFootY, 7, 3, clawFar);

    // 4b. ĐUÔI DÀI THUÔN GIỮ THĂNG BẰNG 2 ĐỐT LỆCH PHA BÊN TRÁI
    drawVRect(ctx, 1, 21 + bobY + tailLift1, 8, 4, hideTones, { rimTop: true });
    drawVRect(ctx, 6, 19 + bobY + tailLift0, 9, 7, hideTones, { rimTop: true });
    px(ctx, 5, 18 + bobY + tailLift1, 2, 2, hornBase);
    px(ctx, 10, 17 + bobY + tailLift0, 2, 2, hornBase);

    // 4c. THÂN SĂN CHẮC HƠI CHÚI VỀ TRƯỚC + VẰN LƯNG SẪM + BỤNG SÁNG
    drawVEllipse(ctx, 21, 23 + bobY, 9, 7, hideTones, { rimTop: true });
    px(ctx, 16, 18 + bobY, 3, 6, hideTones.deep);
    px(ctx, 22, 18 + bobY, 3, 6, hideTones.deep);
    px(ctx, 16, 27 + bobY, 12, 4, belly);

    // Hàng vảy xương (osteoderm) chạy dọc sống lưng
    const ridgeH = isMale ? 3 : 2;
    drawVRect(ctx, 15, 16 - ridgeH + 1 + bobY, 2, ridgeH, hornTones, { rimTop: true });
    drawVRect(ctx, 20, 15 - ridgeH + 1 + bobY, 2, ridgeH, hornTones, { rimTop: true });
    drawVRect(ctx, 25, 15 - ridgeH + 1 + bobY, 2, ridgeH, hornTones, { rimTop: true });

    // 4d. CHÂN SAU BÊN GẦN (cơ đùi vạm vỡ, bước sải dài tốc độ)
    const nearHipX = Math.round(17 + legNear.x * 0.65);
    const nearFootX = Math.round(18 + legNear.x * 0.95);
    const nearFootY = Math.round(legNear.y * 0.9);
    drawVRect(ctx, nearHipX, 22 + bobY + Math.round(nearFootY * 0.4), 8, 11, hideTones, { rimTop: true });
    px(ctx, nearHipX + 2, 23 + bobY + Math.round(nearFootY * 0.4), 4, 6, hideTones.rimHighlight);
    drawVRect(ctx, nearFootX, 32 + bobY + nearFootY, 5, 8, hideTones, { rimTop: false });
    px(ctx, nearFootX, 39 + bobY + nearFootY, 8, 3, claw);

    // 4e. CẶP TAY TRƯỚC TÍ HON CỤP SÁT NGỰC (đặc sản chuẩn xác của Carnotaurus!)
    drawVRect(ctx, 28, 26 + bobY, 4, 3, hideTones, { rimTop: false });
    px(ctx, 30, 28 + bobY, 2, 2, claw);

    // 4f. CỔ CƠ BẮP VƯƠN CAO (chúi ngang khi attack)
    const neckX = Math.round(26 + atkX * 0.45 + glanceOffX * 0.45);
    const neckY = Math.round(13 + bobY + atkY * 0.6 + glanceOffY * 0.45);
    drawVRect(ctx, neckX, neckY, 8, 12, hideTones, { rimTop: true });
    px(ctx, neckX + 2, neckY + 6, 5, 7, belly);

    // 4g. ĐẦU VUÔNG NGẮN CỰC NGẦU (đặc trưng mõm ngắn như bò mộng)
    const hx = Math.round(31 + atkX + glanceOffX);
    const hy = Math.round(9 + bobY + atkY + glanceOffY);
    drawVRect(ctx, hx, hy, 12, 11, hideTones, { rimTop: true });
    drawVRect(ctx, hx + 8, hy + 2, 5, 7, hideTones, { rimTop: true }); // Mõm ngắn vuông dày

    // CẶP SỪNG BÒ MỘNG TRÊN TRÁN (+15% điểm nhấn nhận diện ngay!)
    const hLen = isMale ? 7 : 5;
    // Sừng bên xa (tối hơn 20%)
    drawVRect(ctx, hx + 3, hy - hLen + 2, 3, hLen - 1, hornTones, { far: true, rimTop: false });
    // Sừng bên gần sắc cong về trước
    drawVRect(ctx, hx + 1, hy - hLen + 2, 4, hLen, hornTones, { rimTop: true });
    drawVRect(ctx, hx + 3, hy - hLen, 3, 4, hornTones, { rimTop: true });
    px(ctx, hx + 4, hy - hLen, 2, 3, hornL);
    drawElemHornSpark(hx + 4, hy - hLen, 2, 2);

    // Mắt hung tợn + 1px specular glint
    if (isBlink) {
      px(ctx, hx + 4, hy + 4, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 4, hy + 3, 3, 3, pal.eyeWhite);
      px(ctx, hx + 5, hy + 4, 2, 2, pal.eye);
      px(ctx, hx + 5, hy + 3, 1, 1, '#ffffff');
    }

    // Hàm & Nanh trắng sắc lẹm
    if (strikePhase || ant > 0.55) {
      const jawH = strikePhase ? 6 : 3;
      px(ctx, hx + 4, hy + 8, 8, jawH, mouthIn);
      px(ctx, hx + 3, hy + 7 + jawH, 10, 3, hideTones.midShadow);
      px(ctx, hx + 6, hy + 8, 2, 3, hornL);
      px(ctx, hx + 10, hy + 8, 2, 3, hornL);
      if (strikePhase) {
        px(ctx, hx + 8, hy + 11, 2, 2, hornL);
        // Vệt sáng đâm sừng & cắn xé
        px(ctx, hx + 6, hy - hLen - 1, 2, 3, hornL);
      }
    } else {
      px(ctx, hx + 4, hy + 9, 8, 2, hideTones.midShadow);
      px(ctx, hx + 7, hy + 9, 2, 2, hornL);
      px(ctx, hx + 10, hy + 9, 2, 2, hornL);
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

  const CARNO_MODEL = {
    id: 'carno',
    name: 'Carnotaurus',
    habitat: 'land',
    weightClass: 'medium',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 72,
    displayH: 72,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 Hung Thần chạy nhanh, bán kính chạm rộng ~25%)
    touchRadius: 45,

    // Tỷ lệ cắt Z-Order 4 hướng (down: đầu vuông & cặp sừng bò đè mũi yên; up: đuôi dài đè lưng người cưỡi)
    headOverlayRatio: 0.45,
    tailOverlayRatio: 0.35,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -40 },
      up:    { x: 0,   y: -40 },
      left:  { x: -18, y: -38 },
      right: { x: 18,  y: -38 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 2,  y: -27 },
      right: { x: -2, y: -27 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 2,  y: -27 },
      right: { x: -2, y: -27 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -34 },
      left:  { x: -25, y: -29 },
      right: { x: 25,  y: -29 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -23 },
      up:    { x: 0,   y: -35 },
      left:  { x: -27, y: -29 },
      right: { x: 27,  y: -29 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
      const stride = isWalkA ? 4 : isWalkB ? -4 : 0;

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -1 : (isBlink ? 0.8 : 0),
        glanceX: 0,
        glanceY: 0,
        neck0: { dx: 0, dy: 0 },
        tail0: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : (isBlink ? 0.8 : 0), dy: isWalkA ? -0.8 : isWalkB ? 0.8 : 0 },
        tail1: { dx: isWalkA ? -1.8 : isWalkB ? 1.8 : (isBlink ? 1.0 : 0), dy: isWalkA ? -1.0 : isWalkB ? 1.0 : 0 },
        legFar:  { x: -stride * 0.8, y: isWalkB ? -2.5 : 0 },
        legNear: { x: stride * 0.8,  y: isWalkA ? -2.5 : 0 }
      };
      renderCarnoPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với dáng chạy nước rút 2 chân, cặp sừng bò mộng & đòn húc sừng đớp AOE 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const neckSegs = org.neckSegments || [];
      const tailSegs = org.tailSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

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
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 },
        legFar:  limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderCarnoPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[CARNO_MODEL.id] = CARNO_MODEL;
})();



