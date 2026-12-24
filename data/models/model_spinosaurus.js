/**
 * Đường dẫn lưu file: data/models/model_spinosaurus.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #20 (Chốt Đợt 4 — Núi Lửa & Đầm Lầy)
 * Loài: Spinosaurus (id: 'spinosaurus') — Hệ Cạn/Bán Thủy | Tier 3 Giant Apex (HP 460, Cánh Buồm Khổng Lồ & Cào Cắn AOE)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 56x56 (Tier 3 Giant Apex), weightClass 'colossal',
 *   limbCount 2, Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas 56x56 tái sử dụng.
 * - Giải phẫu đặc trưng: Cánh buồm lưng vòm khổng lồ (+15% điểm nhấn) màu cam rực (#ff7d38) có nan xương dọc nổi khối
 *   và viền sáng nắng, mõm cá sấu thuôn dài đầy răng nanh hình nón kèm mào mũi nhỏ, đôi tay trước 3 vuốt móc dài sắc lẹm
 *   và đuôi vây chèo lưỡng cư xanh ngọc sông (#2b8a82) 3 sắc độ thể tích.
 * - Khác biệt giới tính: Con Đực (♂) cánh buồm lưng vươn cao rực rỡ vượt trội + mào mũi nổi rõ;
 *   Con Cái (♀) cánh buồm uốn cong gọn hơn, dáng thân thuôn lướt nhanh.
 * - Chuyển động sinh học: 2 chân săn mồi bước nặng bám đất (chân xa & tay xa tối hơn 20%), nhịp thở phồng lồng ngực,
 *   cổ chữ S & đuôi vây chèo vẫy lệch pha 2 đốt, chớp mắt 1px specular & liếc đầu (glance), đòn CẮN MÕM CÁ SẤU
 *   & CÀO VUỐT MÓC AOE 3 pha (Anticipation -> Strike -> Recoil), hitFlash, KO & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (52px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Spinosaurus HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderSpinosaurusPose(ctx, dir, pose, pal, shading) {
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
    const sailBase = pal.accent || '#ff7d38';
    const sailDark = pal.accentDark || farColor(sailBase, 0.24);
    const sailL = '#ffd17a';
    const sailTones = {
      base: sailBase,
      midShadow: sailDark,
      deep: farColor(sailDark, 0.20),
      rimHighlight: sailL,
      farBase: farColor(sailBase, 0.20),
      farMidShadow: farColor(sailDark, 0.20),
      farRim: '#deb86f'
    };

    const belly = pal.belly || '#b8d9cf';
    const fang = '#ffffff';
    const claw = '#242026';
    const clawFar = farColor(claw, 0.20);
    const mouthIn = '#6b1c2a';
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

    const drawElemSailGlow = (sx, sy, sw, sh) => {
      if (!elemId) return;
      const c = elemId === 'fire' ? '#ffe066'
        : elemId === 'ice' ? '#c2f7ff'
        : elemId === 'electric' ? '#fff380'
        : elemId === 'shadow' ? '#cf8cff'
        : sailL;
      px(ctx, sx, sy, sw, sh, c);
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Đổ nằm nghiêng hẳn sang bên, cánh buồm cam rực trải rõ trên lưng, mõm cá sấu hé lộ nanh, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi vây chèo dài nằm ngang bên trái
      drawVRect(ctx, 1, 35, 13, 5, hideTones, { far: true, rimTop: false });
      drawVRect(ctx, 3, 33, 9, 3, sailTones, { rimTop: true }); // Vây chèo trên đuôi

      // Cánh buồm khổng lồ trải vòm phía trên thân nằm nghiêng
      const koSailH = isMale ? 10 : 7;
      drawVRect(ctx, 13, 27 - koSailH, 18, koSailH + 2, sailTones, { rimTop: true });
      px(ctx, 15, 27 - koSailH, 14, 2, sailL);
      px(ctx, 16, 27 - koSailH + 2, 2, koSailH - 1, sailDark);
      px(ctx, 21, 27 - koSailH + 1, 2, koSailH, sailDark);
      px(ctx, 26, 27 - koSailH + 2, 2, koSailH - 1, sailDark);

      // Chân sau xa nằm dưới (tối hơn 20%)
      drawVRect(ctx, 15, 37, 12, 5, hideTones, { far: true, rimTop: false });
      px(ctx, 26, 40, 7, 3, hideTones.farMidShadow);

      // Chân sau gần duỗi bệt trên đất
      drawVRect(ctx, 14, 39, 13, 5, hideTones, { rimTop: true });
      px(ctx, 24, 41, 8, 4, hideTones.midShadow);
      px(ctx, 31, 42, 3, 3, claw);

      // Thân dài nằm nghiêng + bụng sáng
      drawVEllipse(ctx, 22, 34, 11, 7, hideTones, { rimTop: true });
      px(ctx, 15, 37, 15, 4, belly);
      // Tay trước 3 vuốt buông thõng
      drawVRect(ctx, 29, 36, 6, 4, hideTones, { rimTop: false });
      px(ctx, 34, 38, 3, 3, claw);

      // Cổ & mõm cá sấu dài gục sang phải
      drawVRect(ctx, 31, 27, 6, 8, hideTones, { rimTop: true });
      drawVRect(ctx, 35, 27, 18, 8, hideTones, { rimTop: true });
      px(ctx, 41, 25, 3, 2, sailBase); // Mào mũi
      // Mõm hé mở lộ nanh
      px(ctx, 41, 34, 11, 3, mouthIn);
      px(ctx, 43, 34, 1, 2, fang);
      px(ctx, 47, 34, 1, 2, fang);
      px(ctx, 50, 34, 1, 2, fang);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 38, 29, 2, 1, '#12141c');
      px(ctx, 40, 30, 1, 1, '#12141c');
      px(ctx, 38, 31, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.7 - str * 1.4 + ant * 1.1);
      const lungeY = Math.round(str * 3.2 - ant * 1.3 + rec * 0.8);
      const headX = Math.round(glanceX * 1.4 + n0.dx * 0.5);
      const headY = Math.round(bobY + lungeY + glanceY * 0.9 + n0.dy * 0.4);
      const armLift = Math.round(-str * 4.2 + ant * 1.6);

      // CÁNH BUỒM LƯNG CAO SỪNG SỮNG PHÍA SAU ĐẦU (+15% điểm nhấn!)
      const sailTop = isMale ? 3 : 6;
      drawVRect(ctx, 25, sailTop + bobY, 6, 18 - sailTop, sailTones, { rimTop: true });
      px(ctx, 26, sailTop + bobY, 4, 3, sailL);
      px(ctx, 27, sailTop + 3 + bobY, 2, Math.max(4, 13 - sailTop), sailDark);
      drawElemSailGlow(26, sailTop + 1 + bobY, 4, 2);

      // Cặp đùi cơ bắp & chân chạy khỏe 2 bên
      const legLY = Math.round(legNear.y * 0.85);
      const legRY = Math.round(legFar.y * 0.85);
      drawVRect(ctx, 13, 30 + bobY + Math.round(legLY * 0.45), 9, 11, hideTones, { rimTop: true });
      drawVRect(ctx, 14, 40 + bobY + legLY, 6, 7, hideTones, { rimTop: false });
      px(ctx, 13, 46 + bobY + legLY, 8, 3, claw);

      drawVRect(ctx, 34, 30 + bobY + Math.round(legRY * 0.45), 9, 11, hideTones, { rimTop: true });
      drawVRect(ctx, 36, 40 + bobY + legRY, 6, 7, hideTones, { rimTop: false });
      px(ctx, 35, 46 + bobY + legRY, 8, 3, claw);

      // Thân vạm vỡ & ngực bụng sáng
      drawVEllipse(ctx, 28, 29 + bobY, 11, 9, hideTones, { rimTop: true });
      px(ctx, 21, 24 + bobY, 14, 13, belly);

      // Đôi tay trước 3 vuốt móc dài sắc lẹm (vung rộng chém AOE khi Strike!)
      drawVRect(ctx, 10, 25 + bobY + armLift, 8, 8, hideTones, { rimTop: true });
      px(ctx, 8, 32 + bobY + armLift, 6, 5, claw);
      drawVRect(ctx, 38, 25 + bobY + armLift, 8, 8, hideTones, { rimTop: true });
      px(ctx, 42, 32 + bobY + armLift, 6, 5, claw);
      if (strikePhase) {
        px(ctx, 6, 35 + bobY + armLift, 3, 3, fang);
        px(ctx, 47, 35 + bobY + armLift, 3, 3, fang);
      }

      // Đầu & mõm cá sấu thuôn dài vươn xuống phía trước
      drawVRect(ctx, 20 + headX, 12 + headY, 16, 13, hideTones, { rimTop: true });
      drawVRect(ctx, 26 + headX, 10 + headY, 4, 4, sailTones, { rimTop: true }); // Mào mũi cam nổi bật

      // Mắt sắc lạnh hai bên + 1px specular glint
      if (isBlink) {
        px(ctx, 21 + headX, 17 + headY, 3, 1, pal.eye);
        px(ctx, 32 + headX, 17 + headY, 3, 1, pal.eye);
      } else {
        px(ctx, 21 + headX, 16 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 22 + headX, 17 + headY, 2, 2, pal.eye);
        px(ctx, 22 + headX, 16 + headY, 1, 1, '#ffffff');
        px(ctx, 32 + headX, 16 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 32 + headX, 17 + headY, 2, 2, pal.eye);
        px(ctx, 33 + headX, 16 + headY, 1, 1, '#ffffff');
      }

      // Mõm cá sấu hẹp dài & hàng răng nanh hình nón sắc nhọn
      if (strikePhase || ant > 0.55) {
        const jawH = strikePhase ? 11 : 6;
        px(ctx, 22 + headX, 22 + headY, 12, jawH, mouthIn);
        px(ctx, 21 + headX, 21 + jawH + headY, 14, 3, hideTones.midShadow);
        px(ctx, 23 + headX, 22 + headY, 2, 3, fang);
        px(ctx, 27 + headX, 22 + headY, 2, 3, fang);
        px(ctx, 31 + headX, 22 + headY, 2, 3, fang);
        if (strikePhase) {
          px(ctx, 24 + headX, 30 + headY, 2, 2, fang);
          px(ctx, 30 + headX, 30 + headY, 2, 2, fang);
        }
      } else {
        drawVRect(ctx, 22 + headX, 22 + headY, 12, 9, hideTones, { rimTop: false });
        px(ctx, 23 + headX, 29 + headY, 10, 3, hideTones.midShadow);
        px(ctx, 23 + headX, 30 + headY, 2, 2, fang);
        px(ctx, 27 + headX, 30 + headY, 2, 2, fang);
        px(ctx, 31 + headX, 30 + headY, 2, 2, fang);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.7 - str * 1.4 + ant * 1.0);
      const tailWag0 = Math.round(t0.dx * 1.0);
      const tailWag1 = Math.round(t1.dx * 1.5);
      const headLungeY = Math.round(-str * 2.2 + ant * 1.2);

      // Đầu & cổ thuôn dài phía trên
      drawVRect(ctx, 22, 8 + bobY + headLungeY, 12, 12, hideTones, { rimTop: true });

      // Cặp đùi & chân sau hai bên
      const legLY = Math.round(legNear.y * 0.85);
      const legRY = Math.round(legFar.y * 0.85);
      drawVRect(ctx, 13, 28 + bobY + Math.round(legLY * 0.45), 9, 11, hideTones, { rimTop: true });
      drawVRect(ctx, 14, 38 + bobY + legLY, 6, 7, hideTones, { rimTop: false });
      px(ctx, 13, 44 + bobY + legLY, 8, 3, claw);

      drawVRect(ctx, 34, 28 + bobY + Math.round(legRY * 0.45), 9, 11, hideTones, { rimTop: true });
      drawVRect(ctx, 36, 38 + bobY + legRY, 6, 7, hideTones, { rimTop: false });
      px(ctx, 35, 44 + bobY + legRY, 8, 3, claw);

      // Thân sau & vằn sông sẫm
      drawVEllipse(ctx, 28, 28 + bobY, 11, 9, hideTones, { rimTop: true });
      px(ctx, 18, 23 + bobY, 20, 2, hideTones.deep);
      px(ctx, 18, 30 + bobY, 20, 2, hideTones.deep);

      // Đuôi vây chèo dài vẩy lệch pha 2 đốt (Z-order đè lưng người cưỡi)
      drawVRect(ctx, 24 + tailWag0, 36 + bobY, 8, 7, hideTones, { rimTop: true });
      drawVRect(ctx, 25 + tailWag1, 42 + bobY, 6, 8, hideTones, { rimTop: false });
      px(ctx, 27 + tailWag1, 40 + bobY, 2, 10, sailBase); // Sống vây chèo trên đuôi

      // CÁNH BUỒM LƯNG CAM RỰC SỪNG SỮNG DỌC CHÍNH GIỮA LƯNG (+15% điểm nhấn!)
      const sailTop = isMale ? 4 : 7;
      drawVRect(ctx, 25, sailTop + bobY, 6, 33 - sailTop, sailTones, { rimTop: true });
      px(ctx, 26, sailTop + bobY, 4, 4, sailL);
      px(ctx, 27, sailTop + 4 + bobY, 2, Math.max(8, 26 - sailTop), sailDark);
      drawElemSailGlow(26, sailTop + 1 + bobY, 4, 2);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.7 - str * 1.4 + ant * 1.1);
    // 3 pha Cắn Mõm Cá Sấu & Cào Vuốt Móc AOE:
    // Anticipation: thu cổ & tay móc về sau (-2.0), hạ thân (+1.4) lấy đà
    // Strike: vươn cổ dài (+3.8), há rộng hàm cá sấu đầy nanh & vung tay 3 vuốt móc chém AOE
    // Recoil: giữ đà (+0.8) rồi thu về cân bằng
    const atkX = Math.round(str * 3.8 - ant * 2.0 + rec * 0.8);
    const atkY = Math.round(str * 2.2 + ant * 1.2 + rec * 0.5);
    const glanceOffX = Math.round(glanceX * 0.9 + n0.dx * 0.5);
    const glanceOffY = Math.round(glanceY * 0.9 + n0.dy * 0.45);
    const tailLift0 = Math.round(t0.dy * 0.8 - str * 2.0 + ant * 1.0);
    const tailLift1 = Math.round(t1.dy * 1.15 - str * 2.8 + ant * 1.4);

    // 4a. CHÂN SAU BÊN XA (tối hơn 20% tạo chiều sâu 2.5D)
    const farHipX = Math.round(21 + legFar.x * 0.65);
    const farFootX = Math.round(20 + legFar.x * 0.95);
    const farFootY = Math.round(legFar.y * 0.9);
    drawVRect(ctx, farHipX, 30 + bobY + Math.round(farFootY * 0.4), 8, 11, hideTones, { far: true, rimTop: false });
    drawVRect(ctx, farFootX, 39 + bobY + farFootY, 6, 8, hideTones, { far: true, rimTop: false });
    px(ctx, farFootX, 46 + bobY + farFootY, 8, 3, clawFar);

    // 4b. TAY TRƯỚC BÊN XA (tối hơn 20%)
    const clawX = Math.round(str * 4.2 - ant * 1.8);
    const clawY = Math.round(-str * 3.2 + ant * 1.2);
    drawVRect(ctx, 33 + Math.round(clawX * 0.5), 28 + bobY + clawY, 6, 5, hideTones, { far: true, rimTop: false });
    px(ctx, 38 + clawX, 33 + bobY + clawY, 4, 4, clawFar);

    // 4c. ĐUÔI VÂY CHÈO LƯỠNG CƯ DÀI 2 ĐỐT LỆCH PHA BÊN TRÁI
    drawVRect(ctx, 1, 26 + bobY + tailLift1, 11, 6, hideTones, { rimTop: true });
    drawVRect(ctx, 2, 23 + bobY + tailLift1, 9, 4, sailTones, { rimTop: true }); // Vây chèo cam trên đuôi
    drawVRect(ctx, 9, 25 + bobY + tailLift0, 10, 8, hideTones, { rimTop: true });

    // 4d. CÁNH BUỒM LƯNG KHỔNG LỒ (+15% ĐIỂM NHẤN — BIỂU TƯỢNG CỦA SPINOSAURUS!)
    const sailTop = isMale ? 5 : 8;
    const sailBreath = Math.round(breathY * 0.45);
    // Vòm cánh buồm bậc thang sắc nét 3 sắc độ thể tích
    drawVRect(ctx, 14, sailTop + 5 + bobY + sailBreath, 19, 17 - sailTop, sailTones, { rimTop: false });
    drawVRect(ctx, 16, sailTop + 2 + bobY + sailBreath, 15, 4, sailTones, { rimTop: true });
    px(ctx, 19, sailTop + bobY + sailBreath, 9, 3, sailL); // Đỉnh buồm rực sáng
    px(ctx, 16, sailTop + 2 + bobY + sailBreath, 3, 2, sailL);
    px(ctx, 28, sailTop + 2 + bobY + sailBreath, 3, 2, sailL);
    drawElemSailGlow(20, sailTop + 1 + bobY + sailBreath, 7, 2);
    // Các nan xương dọc đặc trưng căng cánh buồm
    px(ctx, 16, sailTop + 5 + bobY + sailBreath, 2, 16 - sailTop, sailDark);
    px(ctx, 20, sailTop + 3 + bobY + sailBreath, 2, 18 - sailTop, sailDark);
    px(ctx, 24, sailTop + 2 + bobY + sailBreath, 2, 19 - sailTop, sailDark);
    px(ctx, 28, sailTop + 4 + bobY + sailBreath, 2, 17 - sailTop, sailDark);

    // 4e. THÂN DÀI MẠNH MẼ + VẰN NƯỚC SÂU + BỤNG SÁNG
    drawVEllipse(ctx, 24, 29 + bobY, 11, 7, hideTones, { rimTop: true });
    px(ctx, 18, 23 + bobY, 3, 7, hideTones.deep);
    px(ctx, 25, 23 + bobY, 3, 7, hideTones.deep);
    px(ctx, 17, 33 + bobY, 15, 4, belly);

    // 4f. CHÂN SAU BÊN GẦN (đùi khỏe, bước sải oai vệ)
    const nearHipX = Math.round(19 + legNear.x * 0.65);
    const nearFootX = Math.round(20 + legNear.x * 0.95);
    const nearFootY = Math.round(legNear.y * 0.9);
    drawVRect(ctx, nearHipX, 28 + bobY + Math.round(nearFootY * 0.4), 9, 12, hideTones, { rimTop: true });
    px(ctx, nearHipX + 2, 29 + bobY + Math.round(nearFootY * 0.4), 4, 7, hideTones.rimHighlight);
    drawVRect(ctx, nearFootX, 39 + bobY + nearFootY, 6, 8, hideTones, { rimTop: false });
    px(ctx, nearFootX, 46 + bobY + nearFootY, 9, 3, claw);

    // 4g. ĐÔI TAY TRƯỚC BÊN GẦN 3 VUỐT MÓC KHỔNG LỒ (vũ khí cào xé đặc sản!)
    drawVRect(ctx, 31 + Math.round(clawX * 0.5), 29 + bobY + clawY, 7, 5, hideTones, { rimTop: true });
    drawVRect(ctx, 35 + clawX, 32 + bobY + clawY, 5, 6, hideTones, { rimTop: true });
    px(ctx, 38 + clawX, 36 + bobY + clawY, 5, 4, claw);
    if (strikePhase) {
      // Vệt chém vuốt móc cực sắc!
      px(ctx, 43 + clawX, 34 + bobY + clawY, 3, 4, fang);
      px(ctx, 45 + clawX, 36 + bobY + clawY, 2, 3, sailL);
    }

    // 4h. CỔ DÀI UỐN CONG HÌNH CHỮ S ĐẶC TRƯNG
    const neckX = Math.round(30 + atkX * 0.45 + glanceOffX * 0.5);
    const neckY = Math.round(15 + bobY + atkY * 0.6 + glanceOffY * 0.5);
    drawVRect(ctx, neckX, neckY, 8, 14, hideTones, { rimTop: true });
    px(ctx, neckX + 2, neckY + 7, 5, 8, belly);

    // 4i. ĐẦU & MÕM CÁ SẤU THUÔN DÀI ĐẶC TRƯNG (+15% silhouette!)
    const hx = Math.round(34 + atkX + glanceOffX);
    const hy = Math.round(12 + bobY + atkY + glanceOffY);
    drawVRect(ctx, hx, hy, 11, 9, hideTones, { rimTop: true });
    drawVRect(ctx, hx + 9, hy + 2, 10, 6, hideTones, { rimTop: true }); // Mõm cá sấu hẹp dài vươn xa!
    // Mào mũi nhỏ màu cam trước mắt
    drawVRect(ctx, hx + 7, hy - 2, isMale ? 4 : 3, 3, sailTones, { rimTop: true });

    // Mắt hung tợn + 1px specular glint
    if (isBlink) {
      px(ctx, hx + 4, hy + 3, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 4, hy + 2, 3, 3, pal.eyeWhite);
      px(ctx, hx + 5, hy + 3, 2, 2, pal.eye);
      px(ctx, hx + 5, hy + 2, 1, 1, '#ffffff');
    }

    // Hàm cá sấu dài & hàng răng nanh hình nón trắng sắc lẹm
    if (strikePhase || ant > 0.55) {
      const jawH = strikePhase ? 6 : 3;
      px(ctx, hx + 5, hy + 7, 13, jawH, mouthIn);
      px(ctx, hx + 4, hy + 6 + jawH, 14, 3, hideTones.midShadow);
      px(ctx, hx + 7, hy + 7, 2, 3, fang);
      px(ctx, hx + 11, hy + 7, 2, 3, fang);
      px(ctx, hx + 15, hy + 7, 2, 3, fang);
      if (strikePhase) {
        px(ctx, hx + 9, hy + 10, 2, 2, fang);
        px(ctx, hx + 13, hy + 10, 2, 2, fang);
      }
    } else {
      px(ctx, hx + 5, hy + 7, 13, 2, hideTones.midShadow);
      px(ctx, hx + 8, hy + 8, 2, 2, fang);
      px(ctx, hx + 12, hy + 8, 2, 2, fang);
      px(ctx, hx + 16, hy + 8, 2, 2, fang);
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

  const SPINOSAURUS_MODEL = {
    id: 'spinosaurus',
    name: 'Spinosaurus',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 86,
    displayH: 86,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Giant Apex thân dài buồm lớn, bán kính chạm rộng ~24%)
    touchRadius: 52,

    // Tỷ lệ cắt Z-Order 4 hướng (down: đầu mõm cá sấu đè mũi yên; up: đuôi vây chèo đè lưng người cưỡi)
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -45 },
      up:    { x: 0,   y: -46 },
      left:  { x: -23, y: -41 },
      right: { x: 23,  y: -41 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -34 },
      up:    { x: 0,  y: -34 },
      left:  { x: 4,  y: -34 },
      right: { x: -4, y: -34 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -34 },
      up:    { x: 0,  y: -34 },
      left:  { x: 4,  y: -34 },
      right: { x: -4, y: -34 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -38 },
      left:  { x: -34, y: -30 },
      right: { x: 34,  y: -30 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ mõm cá sấu
    muzzleAnchor: {
      down:  { x: 0,   y: -22 },
      up:    { x: 0,   y: -40 },
      left:  { x: -36, y: -30 },
      right: { x: 36,  y: -30 }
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
      renderSpinosaurusPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với cánh buồm cam khổng lồ, mõm cá sấu & đòn cào cắn AOE 3 pha (0% shadowBlur)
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
      renderSpinosaurusPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[SPINOSAURUS_MODEL.id] = SPINOSAURUS_MODEL;
})();



