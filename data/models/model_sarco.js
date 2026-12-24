/**
 * Đường dẫn lưu file: data/models/model_sarco.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #26 (Đợt 6 — Thủy Quái & Đại Dương Cổ Đại)
 * Loài: Cá Sấu Sarco (id: 'sarco') — Hệ Nước/Đầm Lầy | Tier 2 (Hoàng Đế Đầm Lầy, Cưỡi Bơi Nhanh & Đớp Phục Kích)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 52x52 chuẩn gốc, weightClass 'heavy',
 *   limbCount 4 (4 chân bò khuỳnh bọc vảy có móng sắc), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 52x52 tái sử dụng.
 * - Giải phẫu đặc trưng: Bộ hàm cá sấu siêu dài đầy răng nanh so le kèm bướu chóp mũi bulla (+15% điểm nhấn),
 *   đôi mắt gờ cao kính tiềm vọng có phản quang 1px, hai hàng tấm giáp vảy xương (osteoderm) chạy dọc lưng xanh rêu
 *   (#2b704e) 3 sắc độ thể tích có điểm sáng xanh cốm (#b8e08d), đuôi mái chèo có gai vây (chân bên xa tối hơn 20%).
 * - Khác biệt giới tính: Con Đực (♂) bướu mũi bulla to nổi bật & hàng gai vảy lưng/đuôi dựng cao; Con Cái (♀) mõm thuôn sắc & giáp gọn mượt.
 * - Chuyển động sinh học: Dáng bò khuỳnh 4 chân bám đất / lướt nước (gait.limbs), đuôi mái chèo uốn lượn lệch pha 2 đốt (tailSegments),
 *   nhịp thở ngực (breath.ribShiftY), chớp mắt & liếc đầu (glance), đòn ĐỚP PHỤC KÍCH 3 pha (Anticipation -> Strike -> Recoil),
 *   hitFlash, KO (lật nghiêng lộ bụng vảy sáng, hàm hé lộ nanh, mắt nhắm >) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (46px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi), mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Cá Sấu Sarco HD Pixel Art 2.5D vào cell 52x52
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderSarcoPose(ctx, dir, pose, pal, shading) {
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

    const belly = pal.accent || '#b8e08d';
    const scuteD = pal.accentDark || farColor(belly, 0.26);
    const fang = '#ffffff';
    const claw = '#202622';
    const farClaw = '#161b18';
    const mouthIn = '#70202e';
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
    const fL = pose.foreL || { x: 0, y: 0 };
    const fR = pose.foreR || { x: 0, y: 0 };
    const hL = pose.hindL || { x: 0, y: 0 };
    const hR = pose.hindR || { x: 0, y: 0 };
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };

    const snapPhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Lật nghiêng lộ bụng vảy sáng, 4 chân duỗi bất lực, hàm cá sấu dài hé lộ răng nanh, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi mái chèo có gai nằm bệt bên trái
      drawVRect(ctx, 1, 29, 13, 6, hideTones, { rimTop: false });
      drawVRect(ctx, 3, 27, 9, 3, hideTones, { rimTop: true });
      px(ctx, 4, 26, 2, 2, scuteD);
      px(ctx, 9, 26, 2, 2, scuteD);

      // 2 chân bên xa duỗi sau (tối hơn 20%)
      drawVRect(ctx, 16, 34, 5, 4, hideTones, { far: true, rimTop: false });
      drawVRect(ctx, 27, 34, 5, 4, hideTones, { far: true, rimTop: false });

      // Thân dài bọc giáp lật nghiêng lộ bụng vảy sáng 3 sắc độ thể tích
      drawVEllipse(ctx, 22, 30, 10, 7, hideTones, { rimTop: true });
      px(ctx, 14, 29, 16, 7, belly); // Bụng vảy lộ rõ khi lật nghiêng!
      px(ctx, 17, 30, 1, 5, hideTones.midShadow);
      px(ctx, 22, 30, 1, 5, hideTones.midShadow);
      px(ctx, 27, 30, 1, 5, hideTones.midShadow);

      // 2 chân bên gần duỗi bất lực
      drawVRect(ctx, 14, 36, 6, 4, hideTones, { rimTop: false });
      px(ctx, 19, 38, 3, 2, claw);
      drawVRect(ctx, 25, 36, 6, 4, hideTones, { rimTop: false });
      px(ctx, 30, 38, 3, 2, claw);

      // Đầu & bộ hàm Sarco dài ngoằng gục sang phải
      drawVRect(ctx, 31, 25, 19, 8, hideTones, { rimTop: true });
      if (isMale) drawVRect(ctx, 47, 24, 4, 4, hideTones, { rimTop: true }); // Chóp mũi bulla
      // Hàm hé mở lộ răng nanh trắng
      px(ctx, 38, 31, 11, 3, mouthIn);
      px(ctx, 40, 31, 1, 2, fang);
      px(ctx, 44, 31, 1, 2, fang);
      px(ctx, 47, 31, 1, 2, fang);

      // Mắt gờ cao nhắm chữ > rõ nét
      px(ctx, 33, 26, 2, 1, '#12141c');
      px(ctx, 35, 27, 1, 1, '#12141c');
      px(ctx, 33, 28, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.55 - str * 0.5 + ant * 0.5);
      const lungeY = Math.round(str * 3.0 - ant * 1.2 + rec * 0.6);
      const gx = Math.round(glanceX * 0.7);
      const gy = Math.round(glanceY * 0.4);
      const legL = Math.round(fL.y * 0.9 + fL.x * 0.4);
      const legR = Math.round(fR.y * 0.9 + fR.x * 0.4);
      const hindLY = Math.round(hL.y * 0.8);
      const hindRY = Math.round(hR.y * 0.8);
      const tailSway = Math.round(t1.dx * 0.9);

      // Đuôi có vây lấp ló phía trên lưng (tối hơn 20% vì ở sâu phía sau)
      drawVRect(ctx, 23 + tailSway, 6 + bobY, 6, 8, hideTones, { far: true, rimTop: false });
      px(ctx, 25 + tailSway, 5 + bobY, 2, 6, belly);

      // 4 chân bò khuỳnh ngang 2 bên thân (2 chân sau tối hơn 20%)
      drawVRect(ctx, 8, 20 + bobY + hindRY, 7, 7, hideTones, { far: true, rimTop: false });
      drawVRect(ctx, 37, 20 + bobY + hindLY, 7, 7, hideTones, { far: true, rimTop: false });
      drawVRect(ctx, 7, 28 + bobY + legL, 8, 8, hideTones, { rimTop: true });
      px(ctx, 6, 34 + bobY + legL, 8, 3, claw);
      drawVRect(ctx, 37, 28 + bobY + legR, 8, 8, hideTones, { rimTop: true });
      px(ctx, 38, 34 + bobY + legR, 8, 3, claw);

      // Thân rộng bọc 2 hàng tấm giáp vảy xương nổi khối 3 sắc độ
      drawVEllipse(ctx, 26, 23 + bobY, 13, 11, hideTones, { rimTop: true });
      px(ctx, 19, 15 + bobY, 4, 4, scuteD);
      px(ctx, 29, 15 + bobY, 4, 4, scuteD);
      px(ctx, 20, 15 + bobY, 2, 2, belly);
      px(ctx, 30, 15 + bobY, 2, 2, belly);
      px(ctx, 18, 29 + bobY, 16, 5, belly);

      // Đầu & gờ mắt kính tiềm vọng nhô cao
      const hx = gx;
      const hy = bobY + lungeY + gy;
      drawVRect(ctx, 17 + hx, 19 + hy, 18, 10, hideTones, { rimTop: true });
      drawVRect(ctx, 18 + hx, 17 + hy, 5, 4, hideTones, { rimTop: true }); // Gờ mắt trái
      drawVRect(ctx, 29 + hx, 17 + hy, 5, 4, hideTones, { rimTop: true }); // Gờ mắt phải

      if (isBlink) {
        px(ctx, 19 + hx, 19 + hy, 3, 1, pal.eye);
        px(ctx, 30 + hx, 19 + hy, 3, 1, pal.eye);
      } else {
        px(ctx, 19 + hx, 18 + hy, 3, 3, pal.eyeWhite);
        px(ctx, 20 + hx, 19 + hy, 2, 2, pal.eye);
        px(ctx, 20 + hx, 18 + hy, 1, 1, '#ffffff');
        px(ctx, 30 + hx, 18 + hy, 3, 3, pal.eyeWhite);
        px(ctx, 30 + hx, 19 + hy, 2, 2, pal.eye);
        px(ctx, 31 + hx, 18 + hy, 1, 1, '#ffffff');
      }

      // MÕM CÁ SẤU DÀI NGOẰNG ĐẦY NANH (+15% ĐIỂM NHẤN — VƯƠN THẲNG XUỐNG!)
      if (snapPhase) {
        px(ctx, 20 + hx, 26 + hy, 12, 13, mouthIn);
        drawVRect(ctx, 19 + hx, 25 + hy, 14, 4, hideTones, { rimTop: true }); // Hàm trên
        drawVRect(ctx, 19 + hx, 38 + hy, 14, 4, hideTones, { rimTop: false }); // Hàm dưới mở rộng
        // Hai hàng răng nanh trắng sắc lẹm dọc 2 bên hàm!
        px(ctx, 20 + hx, 29 + hy, 2, 3, fang);
        px(ctx, 30 + hx, 29 + hy, 2, 3, fang);
        px(ctx, 20 + hx, 34 + hy, 2, 3, fang);
        px(ctx, 30 + hx, 34 + hy, 2, 3, fang);
        px(ctx, 24 + hx, 37 + hy, 4, 2, fang);
      } else {
        drawVRect(ctx, 20 + hx, 26 + hy, 12, 12, hideTones, { rimTop: true });
        px(ctx, 22 + hx, 27 + hy, 8, 8, hideTones.rimHighlight);
        if (isMale) {
          // Chóp mũi phình bulla đặc trưng Sarco Đực
          drawVRect(ctx, 19 + hx, 35 + hy, 14, 4, hideTones, { rimTop: false });
        }
        // Răng nanh so le ló 2 bên mép mõm
        px(ctx, 19 + hx, 30 + hy, 2, 2, fang);
        px(ctx, 31 + hx, 30 + hy, 2, 2, fang);
        px(ctx, 19 + hx, 34 + hy, 2, 2, fang);
        px(ctx, 31 + hx, 34 + hy, 2, 2, fang);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.55 - str * 0.8);
      const legL = Math.round(fL.y * 0.9 + fL.x * 0.4);
      const legR = Math.round(fR.y * 0.9 + fR.x * 0.4);
      const hindLY = Math.round(hL.y * 0.9);
      const hindRY = Math.round(hR.y * 0.9);
      const tailWag0 = Math.round(t0.dx * 1.1);
      const tailWag1 = Math.round(t1.dx * 1.8);

      // Mõm dài vươn thẳng lên phía trước
      const snoutY = Math.round(bobY - str * 2.0);
      drawVRect(ctx, 21, 4 + snoutY, 10, 11, hideTones, { rimTop: true });
      if (isMale) drawVRect(ctx, 20, 3 + snoutY, 12, 3, hideTones, { rimTop: false });

      // 4 chân khuỳnh 2 bên (chân trước ở xa tối hơn 20%)
      drawVRect(ctx, 8, 17 + bobY + legL, 8, 7, hideTones, { far: true, rimTop: false });
      drawVRect(ctx, 36, 17 + bobY + legR, 8, 7, hideTones, { far: true, rimTop: false });
      drawVRect(ctx, 8, 28 + bobY + hindRY, 8, 8, hideTones, { rimTop: true });
      drawVRect(ctx, 36, 28 + bobY + hindLY, 8, 8, hideTones, { rimTop: true });

      // Thân dài bọc 2 hàng tấm giáp vảy xương nổi cực ngầu
      drawVEllipse(ctx, 26, 24 + bobY, 12, 11, hideTones, { rimTop: true });
      for (let sy = 16; sy <= 31; sy += 5) {
        px(ctx, 19, sy + bobY, 4, 3, scuteD);
        px(ctx, 29, sy + bobY, 4, 3, scuteD);
        px(ctx, 20, sy + bobY, 2, 2, belly);
        px(ctx, 30, sy + bobY, 2, 2, belly);
      }

      // Đuôi mái chèo có sống gai vẩy lệch pha 2 đốt đẩy nước
      drawVRect(ctx, 21 + tailWag0, 34 + bobY, 10, 7, hideTones, { rimTop: true });
      drawVRect(ctx, 22 + tailWag1, 40 + bobY, 8, 8, hideTones, { rimTop: false });
      px(ctx, 25 + tailWag1, 36 + bobY, 2, 12, belly); // Sống vây đuôi sáng
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.55 - str * 0.5 + ant * 0.5);
    const atkX = Math.round(str * 3.0 - ant * 1.4 + rec * 0.6);
    const gx = Math.round(glanceX * 0.5);
    const gy = Math.round(glanceY * 0.4);
    const tailWave0 = Math.round(t0.dy * 0.85);
    const tailWave1 = Math.round(t1.dy * 1.4);
    const nearHindX = Math.round(hL.x * 0.85);
    const nearHindY = Math.round(hL.y * 0.6);
    const nearForeX = Math.round(fL.x * 0.85);
    const nearForeY = Math.round(fL.y * 0.6);
    const farHindX = Math.round(hR.x * 0.7);
    const farForeX = Math.round(fR.x * 0.7);

    // 4a. HAI CHÂN BÊN XA (tối hơn 20% tạo chiều sâu 2.5D chuẩn)
    drawVRect(ctx, 16 + farHindX, 31 + bobY, 5, 8, hideTones, { far: true, rimTop: false });
    px(ctx, 15 + farHindX, 37 + bobY, 6, 2, farClaw);
    drawVRect(ctx, 27 + farForeX, 31 + bobY, 5, 8, hideTones, { far: true, rimTop: false });
    px(ctx, 27 + farForeX, 37 + bobY, 6, 2, farClaw);

    // 4b. ĐUÔI MÁI CHÈO CÓ GAI VÂY BÊN TRÁI (uốn lượn lệch pha 2 đốt đẩy nước!)
    drawVRect(ctx, 1, 25 + bobY + tailWave1, 9, 6, hideTones, { rimTop: false });
    drawVRect(ctx, 7, 24 + bobY + tailWave0, 10, 9, hideTones, { rimTop: true });
    // Hàng gai vây lưng trên đuôi
    const finH = isMale ? 4 : 3;
    px(ctx, 3, 25 - finH + 1 + bobY + tailWave1, 3, finH, scuteD);
    px(ctx, 8, 24 - finH + 1 + bobY + tailWave0, 3, finH, belly);

    // 4c. THÂN DÀI THẤP SÁT ĐẤT BỌC GIÁP VẢY XƯƠNG 3 SẮC ĐỘ + BỤNG VẢY SÁNG
    drawVEllipse(ctx, 23, 27 + bobY, 10, 6, hideTones, { rimTop: true });
    px(ctx, 15, 30 + bobY, 16, 4, belly);
    // Hàng tấm giáp gai xương (osteoderm) sắc cạnh chạy dọc sống lưng
    const ridgeH = isMale ? 4 : 3;
    px(ctx, 14, 21 - ridgeH + 1 + bobY, 3, ridgeH, belly);
    px(ctx, 19, 20 - ridgeH + 1 + bobY, 3, ridgeH, scuteD);
    px(ctx, 24, 20 - ridgeH + 1 + bobY, 3, ridgeH, belly);
    px(ctx, 29, 21 - ridgeH + 1 + bobY, 3, ridgeH, scuteD);

    // 4d. HAI CHÂN KHUỲNH BỌC VẢY BÊN GẦN CÓ MÓNG SẮC
    drawVRect(ctx, 14 + nearHindX, 29 + bobY + nearHindY, 6, 9, hideTones, { rimTop: true });
    px(ctx, 13 + nearHindX, 36 + bobY + Math.min(0, nearHindY), 8, 3, claw);
    drawVRect(ctx, 26 + nearForeX, 29 + bobY + nearForeY, 6, 9, hideTones, { rimTop: true });
    px(ctx, 26 + nearForeX, 36 + bobY + Math.min(0, nearForeY), 8, 3, claw);

    // 4e. ĐẦU & MÕM CÁ SẤU SARCO DÀI NGOẰNG (+15% ĐIỂM NHẤN — VƯƠN XA BÊN PHẢI!)
    const hx = 31 + atkX + gx;
    const hy = 19 + bobY + gy;
    // Gờ mắt bên xa (tối hơn 20%) & gờ sọ + mắt kính tiềm vọng bên gần
    drawVRect(ctx, hx + 4, hy - 2, 4, 3, hideTones, { far: true, rimTop: false });
    drawVRect(ctx, hx, hy, 8, 9, hideTones, { rimTop: true });
    drawVRect(ctx, hx + 2, hy - 2, 5, 3, hideTones, { rimTop: true });
    if (isBlink) {
      px(ctx, hx + 3, hy, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 3, hy - 1, 3, 3, pal.eyeWhite);
      px(ctx, hx + 4, hy, 2, 2, pal.eye);
      px(ctx, hx + 4, hy - 1, 1, 1, '#ffffff');
    }

    // 4f. BỘ HÀM CÁ SẤU SIÊU DÀI + BƯỚU CHÓP MŨI BULLA + 2 HÀNG NANH TRẮNG!
    if (snapPhase) {
      // Há ngoác bộ hàm đớp xé phục kích!
      drawVRect(ctx, hx + 6, hy - 1, 13, 5, hideTones, { rimTop: true }); // Hàm trên hất lên
      if (isMale) drawVRect(ctx, hx + 16, hy - 2, 4, 4, hideTones, { rimTop: true });
      px(ctx, hx + 5, hy + 4, 13, 6, mouthIn);
      drawVRect(ctx, hx + 4, hy + 9, 14, 3, hideTones, { rimTop: false }); // Hàm dưới mở toạc
      // Răng nanh trắng trên & dưới dày đặc
      px(ctx, hx + 8, hy + 4, 2, 3, fang);
      px(ctx, hx + 12, hy + 4, 2, 3, fang);
      px(ctx, hx + 16, hy + 4, 2, 3, fang);
      px(ctx, hx + 10, hy + 7, 2, 2, fang);
      px(ctx, hx + 14, hy + 7, 2, 2, fang);
      // Vệt sáng đớp hàm sắc bén!
      px(ctx, Math.min(CELL_W - 2, hx + 19), hy + 2, 2, 6, fang);
    } else {
      // Mõm dài khép chặt lộ hàng răng nanh so le kinh điển!
      drawVRect(ctx, hx + 6, hy + 2, 13, 6, hideTones, { rimTop: true });
      if (isMale) drawVRect(ctx, hx + 16, hy + 1, 4, 5, hideTones, { rimTop: true }); // Bướu mũi bulla Sarco Đực
      drawVRect(ctx, hx + 6, hy + 7, 13, 3, hideTones, { rimTop: false });
      // Nanh trắng so le ló dọc mép hàm
      px(ctx, hx + 9, hy + 6, 2, 3, fang);
      px(ctx, hx + 13, hy + 7, 2, 2, fang);
      px(ctx, hx + 17, hy + 6, 2, 3, fang);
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

  const SARCO_MODEL = {
    id: 'sarco',
    name: 'Cá Sấu Sarco',
    habitat: 'water',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 76,
    displayH: 76,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 thân dài bọc giáp, bán kính chạm rộng ~24%)
    touchRadius: 46,

    // Tỷ lệ cắt Z-Order 4 hướng (mõm dài & mắt gờ cao đè mũi yên hướng down, đuôi vây đè lưng người cưỡi hướng up)
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -31 },
      left:  { x: -21, y: -23 },
      right: { x: 21,  y: -23 }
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
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -34 },
      left:  { x: -31, y: -19 },
      right: { x: 31,  y: -19 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ mõm cá sấu
    muzzleAnchor: {
      down:  { x: 0,   y: -10 },
      up:    { x: 0,   y: -36 },
      left:  { x: -33, y: -19 },
      right: { x: 33,  y: -19 }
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
        foreL: { x: isWalkA ? -2.2 : isWalkB ? 2.2 : 0, y: isWalkA ? -1.8 : isWalkB ? 1.8 : 0 },
        foreR: { x: isWalkA ? 2.2 : isWalkB ? -2.2 : 0, y: isWalkA ? 1.8 : isWalkB ? -1.8 : 0 },
        hindL: { x: isWalkA ? 2.2 : isWalkB ? -2.2 : 0, y: isWalkA ? -1.8 : isWalkB ? 1.8 : 0 },
        hindR: { x: isWalkA ? -2.2 : isWalkB ? 2.2 : 0, y: isWalkA ? 1.8 : isWalkB ? -1.8 : 0 },
        tail0: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : 0, dy: isWalkA ? -1.2 : isWalkB ? 1.2 : 0 },
        tail1: { dx: isWalkA ? -1.8 : isWalkB ? 1.8 : (isBlink ? 0.6 : 0), dy: isWalkA ? -1.6 : isWalkB ? 1.6 : 0 }
      };
      renderSarcoPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với đuôi mái chèo uốn lượn 2 đốt, dáng bò khuỳnh & đớp phục kích 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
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
        foreL: limbs[0] || { x: 0, y: 0 },
        foreR: limbs[1] || { x: 0, y: 0 },
        hindL: limbs[2] || limbs[0] || { x: 0, y: 0 },
        hindR: limbs[3] || limbs[1] || { x: 0, y: 0 },
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderSarcoPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[SARCO_MODEL.id] = SARCO_MODEL;
})();



