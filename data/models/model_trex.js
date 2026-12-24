/**
 * Đường dẫn lưu file: data/models/model_trex.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #21 (Mở đầu Đợt 5 — Đỉnh Cao & Thủy Sinh)
 * Loài: T-Rex (id: 'trex') — Hệ Cạn | Tier 3 King Apex (HP 530, ATK 48, Bạo Chúa Kỷ Phấn Trắng, Hàm Nghiền Xương)
 * Chuẩn v1.8.6 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.6: grid 56x56 (Tier 3 King Apex), weightClass 'colossal',
 *   limbCount 2, Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas 56x56 tái sử dụng.
 * - Giải phẫu đặc trưng: Hộp sọ Bạo Chúa vuông dày khổng lồ (+15% điểm nhấn) kèm gờ xương chân mày vàng kim (#ffd659),
 *   bộ hàm nghiền xương đầy nanh trắng cỡ lớn, cổ bò vạm vỡ nối thân vằn đỏ rực (#b83b32) 3 sắc độ thể tích,
 *   cặp tay trước 2 ngón tí hon kinh điển, cặp đùi cơ bắp đồ sộ và đuôi nặng cân bằng.
 * - Khác biệt giới tính: Con Đực (♂) gờ xương mày vàng kim dựng dày uy quyền + vảy gai gáy nổi đậm;
 *   Con Cái (♀) dáng thân săn chắc đẫy đà với gờ mày gọn sắc nét.
 * - Chuyển động sinh học: 2 chân trụ khổng lồ bước đầm bám đất (chân xa & gờ mày xa tối hơn 20%), nhịp thở phồng ngực,
 *   cổ bò & đuôi nặng vẫy lệch pha 2 đốt, chớp mắt 1px specular & liếc đầu (glance), đòn HÀM NGHIỀN XƯƠNG AOE
 *   3 pha (Anticipation thu cổ hạ thân -> Strike lao rướn há ngoác hàm 2 hàng nanh trắng -> Recoil), hitFlash, KO & xác thú.
 * - Giữ trọn vẹn touchRadius (54px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu T-Rex HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderTrexPose(ctx, dir, pose, pal, shading) {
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
    const goldBase = pal.accent || '#ffd659';
    const goldDark = pal.accentDark || farColor(goldBase, 0.22);
    const goldTones = {
      base: goldBase,
      midShadow: goldDark,
      deep: farColor(goldDark, 0.20),
      rimHighlight: '#fff6cc',
      farBase: farColor(goldBase, 0.20),
      farMidShadow: farColor(goldDark, 0.20),
      farRim: '#e0d6ad'
    };

    const belly = pal.belly || '#e3c79e';
    const fang = '#ffffff';
    const claw = '#241e22';
    const clawFar = farColor(claw, 0.20);
    const mouthIn = '#6e1624';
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

    const bitePhase = isAtk && str > 0.20;

    const drawElemCrownGlow = (gx, gy, gw, gh) => {
      if (!elemId) return;
      const c = elemId === 'fire' ? '#ff9426'
        : elemId === 'ice' ? '#a6f4ff'
        : elemId === 'electric' ? '#fff066'
        : elemId === 'shadow' ? '#bf78ff'
        : fang;
      px(ctx, gx, gy, gw, gh, c);
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Đổ sụp nghiêng hẳn sang bên, hộp sọ khổng lồ bệt đất, hàm hé lộ nanh trắng, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi lớn duỗi ngang bên trái
      drawVRect(ctx, 1, 35, 13, 5, hideTones, { far: true, rimTop: false });
      drawVRect(ctx, 4, 34, 10, 3, hideTones, { rimTop: true });

      // Chân sau xa nằm dưới (tối hơn 20%)
      drawVRect(ctx, 14, 36, 14, 6, hideTones, { far: true, rimTop: false });
      px(ctx, 26, 40, 7, 3, hideTones.farMidShadow);

      // Cặp đùi & chân sau gần đồ sộ duỗi bệt trên đất
      drawVRect(ctx, 13, 38, 15, 6, hideTones, { rimTop: true });
      px(ctx, 24, 41, 8, 4, hideTones.midShadow);
      px(ctx, 31, 42, 4, 3, claw);

      // Thân vạm vỡ nằm nghiêng + vằn lưng + bụng sáng
      drawVEllipse(ctx, 22, 32, 11, 8, hideTones, { rimTop: true });
      px(ctx, 15, 25, 3, 7, hideTones.deep);
      px(ctx, 22, 25, 3, 7, hideTones.deep);
      px(ctx, 18, 24, 2, 4, goldBase);
      px(ctx, 25, 24, 2, 4, goldBase);
      px(ctx, 14, 36, 15, 4, belly);
      // Tay trước 2 ngón tí hon buông thõng
      px(ctx, 29, 34, 4, 3, hideTones.midShadow);

      // Cổ bò dày & hộp sọ Bạo Chúa khổng lồ gục sang phải
      drawVRect(ctx, 29, 24, 7, 11, hideTones, { rimTop: true });
      drawVRect(ctx, 34, 21, 18, 13, hideTones, { rimTop: true });
      drawVRect(ctx, 37, 20, isMale ? 6 : 4, 3, goldTones, { rimTop: true }); // Gờ mày vàng kim
      // Hàm hé mở lộ nanh trắng cỡ lớn
      px(ctx, 40, 31, 11, 4, mouthIn);
      px(ctx, 42, 31, 2, 3, fang);
      px(ctx, 46, 31, 2, 3, fang);
      px(ctx, 49, 31, 2, 2, fang);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 38, 25, 2, 1, '#12141c');
      px(ctx, 40, 26, 1, 1, '#12141c');
      px(ctx, 38, 27, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.75 - str * 1.4 + ant * 1.2);
      const lungeY = Math.round(str * 3.4 - ant * 1.3 + rec * 0.8);
      const headX = Math.round(glanceX * 1.4 + n0.dx * 0.5);
      const headY = Math.round(bobY + lungeY + glanceY * 0.9 + n0.dy * 0.4);

      // Đuôi lớn lấp ló phía sau (lệch pha)
      drawVRect(ctx, 23 + Math.round(t1.dx * 0.9), 36 + bobY, 10, 7, hideTones, { far: true, rimTop: false });

      // Cặp đùi cơ bắp khổng lồ & chân trụ 3 móng 2 bên
      const legLY = Math.round(legNear.y * 0.85);
      const legRY = Math.round(legFar.y * 0.85);
      drawVRect(ctx, 12, 29 + bobY + Math.round(legLY * 0.45), 10, 12, hideTones, { rimTop: true });
      drawVRect(ctx, 13, 40 + bobY + legLY, 7, 7, hideTones, { rimTop: false });
      px(ctx, 12, 46 + bobY + legLY, 9, 4, claw);

      drawVRect(ctx, 34, 29 + bobY + Math.round(legRY * 0.45), 10, 12, hideTones, { rimTop: true });
      drawVRect(ctx, 36, 40 + bobY + legRY, 7, 7, hideTones, { rimTop: false });
      px(ctx, 35, 46 + bobY + legRY, 9, 4, claw);

      // Thân ngực rộng đồ sộ & bụng sáng
      drawVEllipse(ctx, 28, 29 + bobY, 12, 9, hideTones, { rimTop: true });
      px(ctx, 20, 24 + bobY, 16, 13, belly);

      // Cặp tay trước 2 ngón tí hon kinh điển cụp trước ngực
      px(ctx, 15, 27 + bobY, 4, 5, hideTones.midShadow);
      px(ctx, 16, 31 + bobY, 3, 2, claw);
      px(ctx, 37, 27 + bobY, 4, 5, hideTones.midShadow);
      px(ctx, 37, 31 + bobY, 3, 2, claw);

      // HỘP SỌ BẠO CHÚA VUÔNG DÀY KHỔNG LỒ (+15% điểm nhấn!)
      drawVRect(ctx, 17 + headX, 7 + headY, 22, 17, hideTones, { rimTop: true });
      // Gờ xương chân mày vàng kim dữ tợn hai bên trán
      const browH = isMale ? 4 : 3;
      drawVRect(ctx, 16 + headX, 10 + headY, 6, browH, goldTones, { rimTop: true });
      drawVRect(ctx, 34 + headX, 10 + headY, 6, browH, goldTones, { rimTop: true });
      drawElemCrownGlow(17 + headX, 10 + headY, 4, 2);
      drawElemCrownGlow(35 + headX, 10 + headY, 4, 2);
      px(ctx, 17 + headX, 13 + headY, 22, 2, hideTones.deep);

      // Mắt Bạo Chúa sắc lạnh + 1px specular glint
      if (isBlink) {
        px(ctx, 18 + headX, 15 + headY, 4, 1, pal.eye);
        px(ctx, 34 + headX, 15 + headY, 4, 1, pal.eye);
      } else {
        px(ctx, 18 + headX, 14 + headY, 4, 3, pal.eyeWhite);
        px(ctx, 19 + headX, 15 + headY, 2, 2, pal.eye);
        px(ctx, 19 + headX, 14 + headY, 1, 1, '#ffffff');
        px(ctx, 34 + headX, 14 + headY, 4, 3, pal.eyeWhite);
        px(ctx, 35 + headX, 15 + headY, 2, 2, pal.eye);
        px(ctx, 36 + headX, 14 + headY, 1, 1, '#ffffff');
      }

      // Bộ hàm nghiền xương khổng lồ & 2 hàng nanh trắng
      if (bitePhase || ant > 0.55) {
        const jawH = bitePhase ? 11 : 6;
        px(ctx, 19 + headX, 20 + headY, 18, jawH, mouthIn);
        px(ctx, 18 + headX, 19 + jawH + headY, 20, 4, hideTones.midShadow);
        px(ctx, 20 + headX, 20 + headY, 2, 4, fang);
        px(ctx, 25 + headX, 20 + headY, 2, 4, fang);
        px(ctx, 29 + headX, 20 + headY, 2, 4, fang);
        px(ctx, 34 + headX, 20 + headY, 2, 4, fang);
        if (bitePhase) {
          px(ctx, 22 + headX, 27 + headY, 2, 3, fang);
          px(ctx, 27 + headX, 27 + headY, 2, 3, fang);
          px(ctx, 32 + headX, 27 + headY, 2, 3, fang);
        }
      } else {
        px(ctx, 19 + headX, 22 + headY, 18, 4, hideTones.midShadow);
        px(ctx, 20 + headX, 23 + headY, 2, 3, fang);
        px(ctx, 25 + headX, 23 + headY, 2, 3, fang);
        px(ctx, 29 + headX, 23 + headY, 2, 3, fang);
        px(ctx, 34 + headX, 23 + headY, 2, 3, fang);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.7 - str * 1.4 + ant * 1.0);
      const tailWag0 = Math.round(t0.dx * 1.0);
      const tailWag1 = Math.round(t1.dx * 1.5);
      const headLungeY = Math.round(-str * 2.2 + ant * 1.2);

      // Đỉnh hộp sọ rộng & gờ xương mày vàng nhô 2 bên
      drawVRect(ctx, 18, 7 + bobY + headLungeY, 20, 12, hideTones, { rimTop: true });
      drawVRect(ctx, 16, 9 + bobY + headLungeY, 4, 3, goldTones, { rimTop: true });
      drawVRect(ctx, 36, 9 + bobY + headLungeY, 4, 3, goldTones, { rimTop: true });
      drawElemCrownGlow(17, 9 + bobY + headLungeY, 2, 2);
      drawElemCrownGlow(37, 9 + bobY + headLungeY, 2, 2);

      // Cặp đùi & chân trụ khổng lồ 2 bên
      const legLY = Math.round(legNear.y * 0.85);
      const legRY = Math.round(legFar.y * 0.85);
      drawVRect(ctx, 12, 28 + bobY + Math.round(legLY * 0.45), 10, 12, hideTones, { rimTop: true });
      drawVRect(ctx, 13, 39 + bobY + legLY, 7, 7, hideTones, { rimTop: false });
      px(ctx, 12, 45 + bobY + legLY, 9, 4, claw);

      drawVRect(ctx, 34, 28 + bobY + Math.round(legRY * 0.45), 10, 12, hideTones, { rimTop: true });
      drawVRect(ctx, 36, 39 + bobY + legRY, 7, 7, hideTones, { rimTop: false });
      px(ctx, 35, 45 + bobY + legRY, 9, 4, claw);

      // Thân lưng rộng đồ sộ với vằn hổ sẫm + điểm nhấn vảy vàng kim
      drawVEllipse(ctx, 28, 28 + bobY, 12, 10, hideTones, { rimTop: true });
      px(ctx, 18, 21 + bobY, 20, 3, hideTones.deep);
      px(ctx, 18, 28 + bobY, 20, 3, hideTones.deep);
      for (let gy = 14; gy <= 35; gy += 5) {
        px(ctx, 26, gy + bobY, 4, 3, goldBase);
      }

      // Đuôi lớn vạm vỡ vẩy lệch pha 2 đốt (Z-order đè lưng người cưỡi)
      drawVRect(ctx, 22 + tailWag0, 35 + bobY, 12, 7, hideTones, { rimTop: true });
      drawVRect(ctx, 24 + tailWag1, 41 + bobY, 8, 7, hideTones, { rimTop: false });
      drawVRect(ctx, 25 + Math.round(tailWag1 * 1.2), 47 + bobY, 6, 4, hideTones, { far: true, rimTop: false });
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.75 - str * 1.4 + ant * 1.2);
    // 3 pha Hàm Nghiền Xương AOE:
    // Anticipation: thu cổ & đầu về sau (-2.2), hạ thấp trọng tâm (+1.8) nạp lực
    // Strike: lao đầu mạnh về trước (+4.0), há ngoác bộ hàm 2 hàng nanh cỡ lớn kèm vệt cắn trắng
    // Recoil: giữ đà (+0.8) rồi khép hàm thu về
    const atkX = Math.round(str * 4.0 - ant * 2.2 + rec * 0.8);
    const atkY = Math.round(str * 3.2 + ant * 1.6 + rec * 0.6);
    const glanceOffX = Math.round(glanceX * 0.9 + n0.dx * 0.5);
    const glanceOffY = Math.round(glanceY * 0.9 + n0.dy * 0.45);
    const tailLift0 = Math.round(t0.dy * 0.75 - str * 2.0 + ant * 1.0);
    const tailLift1 = Math.round(t1.dy * 1.1 - str * 2.6 + ant * 1.4);

    // 4a. CHÂN SAU BÊN XA (tối hơn 20% tạo chiều sâu 2.5D)
    const farHipX = Math.round(19 + legFar.x * 0.65);
    const farFootX = Math.round(18 + legFar.x * 0.95);
    const farFootY = Math.round(legFar.y * 0.9);
    drawVRect(ctx, farHipX, 29 + bobY + Math.round(farFootY * 0.4), 9, 12, hideTones, { far: true, rimTop: false });
    drawVRect(ctx, farFootX, 39 + bobY + farFootY, 7, 8, hideTones, { far: true, rimTop: false });
    px(ctx, farFootX, 46 + bobY + farFootY, 9, 4, clawFar);

    // 4b. ĐUÔI CƠ BẮP DÀY NẶNG 2 ĐỐT LỆCH PHA BÊN TRÁI
    drawVRect(ctx, 1, 25 + bobY + tailLift1, 9, 5, hideTones, { rimTop: true });
    drawVRect(ctx, 7, 22 + bobY + tailLift0, 11, 9, hideTones, { rimTop: true });
    px(ctx, 9, 24 + bobY + tailLift0, 3, 4, hideTones.deep);

    // 4c. THÂN BẠO CHÚA ĐỒ SỘ SĂN CHẮC + VẰN HỔ SẪM + VẢY ĐIỂM NHẤN VÀNG KIM
    drawVEllipse(ctx, 24, 27 + bobY, 11, 8, hideTones, { rimTop: true });
    px(ctx, 17, 20 + bobY, 3, 8, hideTones.deep);
    px(ctx, 23, 20 + bobY, 3, 8, hideTones.deep);
    px(ctx, 29, 20 + bobY, 3, 7, hideTones.deep);
    // Điểm nhấn sọc vàng vương giả trên vai & lưng
    px(ctx, 19, 19 + bobY, 3, 3, goldBase);
    px(ctx, 25, 19 + bobY, 3, 3, goldBase);
    px(ctx, 17, 32 + bobY, 15, 4, belly);

    // 4d. CHÂN SAU BÊN GẦN (cơ đùi khổng lồ, bước đi rung chuyển mặt đất!)
    const nearHipX = Math.round(17 + legNear.x * 0.65);
    const nearFootX = Math.round(18 + legNear.x * 0.95);
    const nearFootY = Math.round(legNear.y * 0.9);
    drawVRect(ctx, nearHipX, 26 + bobY + Math.round(nearFootY * 0.4), 11, 14, hideTones, { rimTop: true });
    px(ctx, nearHipX + 2, 27 + bobY + Math.round(nearFootY * 0.4), 5, 8, hideTones.rimHighlight);
    drawVRect(ctx, nearFootX, 39 + bobY + nearFootY, 7, 8, hideTones, { rimTop: false });
    px(ctx, nearFootX, 46 + bobY + nearFootY, 10, 4, claw);

    // 4e. CẶP TAY TRƯỚC 2 NGÓN TÍ HON KINH ĐIỂN CỦA T-REX!
    drawVRect(ctx, 32, 30 + bobY, 5, 3, hideTones, { rimTop: false });
    px(ctx, 35, 32 + bobY, 3, 2, claw);

    // 4f. CỔ BÒ VẠM VỠ NỐI LIỀN HỘP SỌ KHỔNG LỒ
    const neckX = Math.round(28 + atkX * 0.45 + glanceOffX * 0.45);
    const neckY = Math.round(13 + bobY + atkY * 0.6 + glanceOffY * 0.45);
    drawVRect(ctx, neckX, neckY, 10, 15, hideTones, { rimTop: true });
    px(ctx, neckX + 3, neckY + 8, 6, 8, belly);
    if (isMale) {
      // Vảy gai gáy vàng kim của T-Rex Đực
      drawVRect(ctx, neckX - 1, neckY, 3, 3, goldTones, { rimTop: true });
      drawVRect(ctx, neckX + 1, neckY - 3, 3, 3, goldTones, { rimTop: true });
    }

    // 4g. HỘP SỌ BẠO CHÚA KHỔNG LỒ (+15% ĐIỂM NHẤN — VUÔNG DÀY UY QUYỀN!)
    const hx = Math.round(33 + atkX + glanceOffX);
    const hy = Math.round(7 + bobY + atkY + glanceOffY);
    drawVRect(ctx, hx, hy, 19, 13, hideTones, { rimTop: true });
    drawVRect(ctx, hx + 15, hy + 3, 5, 9, hideTones, { rimTop: true }); // Mõm vuông dày cực khỏe

    // Gờ xương chân mày vàng kim (gờ xa tối hơn 20% + gờ gần nổi khối)
    drawVRect(ctx, hx + 6, hy - 1, isMale ? 6 : 4, 3, goldTones, { far: true, rimTop: false });
    drawVRect(ctx, hx + 4, hy - 1, isMale ? 6 : 4, 3, goldTones, { rimTop: true });
    drawElemCrownGlow(hx + 5, hy - 1, 3, 2);

    // Mắt Bạo Chúa hung tợn + 1px specular glint
    if (isBlink) {
      px(ctx, hx + 5, hy + 5, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 5, hy + 4, 4, 3, pal.eyeWhite);
      px(ctx, hx + 6, hy + 5, 2, 2, pal.eye);
      px(ctx, hx + 6, hy + 4, 1, 1, '#ffffff');
    }

    // Bộ hàm nghiền xương & 2 hàng nanh cỡ lớn trắng sắc
    if (bitePhase || ant > 0.55) {
      const jawH = bitePhase ? 9 : 4;
      px(ctx, hx + 5, hy + 11, 14, jawH, mouthIn);
      px(ctx, hx + 3, hy + 10 + jawH, 16, 4, hideTones.midShadow);
      px(ctx, hx + 7, hy + 11, 2, 4, fang);
      px(ctx, hx + 11, hy + 11, 2, 4, fang);
      px(ctx, hx + 16, hy + 11, 2, 4, fang);
      if (bitePhase) {
        px(ctx, hx + 9, hy + 16, 2, 3, fang);
        px(ctx, hx + 14, hy + 16, 2, 3, fang);
        // Vệt sáng đớp hàm nghiền xương!
        px(ctx, hx + 19, hy + 12, 2, 6, fang);
      }
    } else {
      px(ctx, hx + 5, hy + 12, 14, 3, hideTones.midShadow);
      px(ctx, hx + 8, hy + 12, 2, 3, fang);
      px(ctx, hx + 12, hy + 12, 2, 3, fang);
      px(ctx, hx + 16, hy + 12, 2, 3, fang);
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

  const TREX_MODEL = {
    id: 'trex',
    name: 'T-Rex',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 88,
    displayH: 88,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Bạo Chúa thân đồ sộ nhất hệ cạn, bán kính chạm rộng ~24%)
    touchRadius: 54,

    // Tỷ lệ cắt Z-Order 4 hướng (down: hộp sọ vuông đồ sộ đè mũi yên; up: đuôi lớn đè lưng người cưỡi)
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.6 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -46 },
      up:    { x: 0,   y: -46 },
      left:  { x: -24, y: -43 },
      right: { x: 24,  y: -43 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -33 },
      up:    { x: 0,  y: -33 },
      left:  { x: 3,  y: -33 },
      right: { x: -3, y: -33 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -33 },
      up:    { x: 0,  y: -33 },
      left:  { x: 3,  y: -33 },
      right: { x: -3, y: -33 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -39 },
      left:  { x: -34, y: -32 },
      right: { x: 34,  y: -32 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng Bạo Chúa
    muzzleAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -41 },
      left:  { x: -36, y: -32 },
      right: { x: 36,  y: -32 }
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
      renderTrexPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với hộp sọ Bạo Chúa 2.5D, dáng bước nặng 2 chân & đòn hàm nghiền xương 3 pha (0% shadowBlur)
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
      renderTrexPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[TREX_MODEL.id] = TREX_MODEL;
})();

