/**
 * Đường dẫn lưu file: data/models/model_boss_leviathan.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #50 (Chốt Đợt 10 — Siêu Boss 5/5 — Hoàn Thiện Trọn Bộ 50/50!)
 * Siêu Boss: Leviathan Kraken (id: 'boss_leviathan') — Hệ Nước/Vực Thẳm | Thủy Thần Lv.95 (Nguyên tố Băng Ice)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 64x64 (Siêu Boss Vực Thẳm, displayW/H = 124x124),
 *   weightClass 'colossal', limbCount 6 (6 xúc tu khổng lồ uốn lượn + đôi vây cánh vực thẳm), Pre-baked Sheet (6 frame)
 *   + drawLive qua Offscreen Canvas 64x64 tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur).
 * - Giải phẫu đặc trưng: Vòm đầu Thủy Thần Kraken khổng lồ 3 sắc độ thể tích (#1b3b6f) đội vương miện 3 gai băng & đôi vây
 *   cánh vực thẳm (+15% điểm nhấn) nổi gân phát quang sinh học xanh ngọc (#36f5ff), cụm 4 mắt vực thẳm sắc lạnh kèm điểm
 *   phản quang 1px, mỏ vẹt Kraken khổng lồ (#d8f0ff) và 6 xúc tu dài uốn lượn gắn giác hút phát quang (xúc tu & vây bên xa
 *   tối hơn ~20% tạo chiều sâu 2.5D).
 * - Chuyển động thủy sinh sống động Siêu Boss: Nhịp phập phồng vòm đầu đẩy nước (breath.ribShiftY), 6 xúc tu & đôi vây cánh
 *   uốn lượn lệch pha (gait.limbs + tailSegments), chớp cụm 4 mắt khi blink (idle_b), đảo hướng quét vực thẳm (glance), đòn
 *   XOÁY BĂNG VỰC THẲM & QUẤT XÚC TU 3 pha (Anticipation: thu gọn vây tụ sáng gân phát quang & hé mỏ nạp băng -> Strike: xòe
 *   rộng 6 xúc tu uy lực, há mỏ vẹt Kraken phóng lõi xoáy băng trắng-xanh cực nét ngay muzzleAnchor -> Recoil), hitFlash,
 *   KO (vòm đầu đổ nghiêng chìm lửng, 6 xúc tu buông thõng mềm, hoa văn phát quang & 4 mắt tắt mờ tối) & xác Boss (isCorpse).
 * - Giữ trọn vẹn touchRadius (74px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 64x64 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 64;
  const CELL_H = 64;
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
   * Dựng hình giải phẫu Siêu Boss Leviathan Kraken HD Pixel Art 2.5D vào cell 64x64
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderBossLeviathanPose(ctx, dir, pose, pal, shading) {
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

    const crown = '#2e639e';         // Mảng giáp vương miện & vây cánh
    const crownFar = farColor(crown, 0.20);
    const bio = pal.accent || '#36f5ff';
    const bioD = pal.accentDark || '#1298b8';
    const core = '#ffffff';          // Lõi thủy băng trắng chói
    const beak = '#d8f0ff';          // Mỏ vẹt Kraken sắc bén

    const isKO = !!pose.isKO;
    const isPulse = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const bobY = Math.round(pose.breathY || 0);
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const waveA = pose.waveA || 0;
    const waveB = pose.waveB || 0;
    const tailSeg0 = pose.tailSeg0 || 0;
    const tailSeg1 = pose.tailSeg1 || 0;

    const vortexPhase = isAtk && str > 0.18;
    const chargePhase = isAtk && (ant > 0.15 || vortexPhase);
    const glow = (chargePhase || isPulse) ? core : bio;

    // ========= 1. TRẠNG THÁI BẠI TRẬN / CHÌM LỬNG (KO_DOWN) =========
    // Vòm đầu Kraken đổ ngang bất động, 6 xúc tu buông thõng rũ mềm, mắt & gân phát quang tắt mờ
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Vòm đầu khổng lồ & đôi vây cánh rũ bên trái
      drawVEllipse(ctx, 18, 33, 14, 11, bodyTones, { rimTop: true });
      px(ctx, 10, 26, 14, 5, '#244763'); // Gân phát quang tắt mờ
      px(ctx, 8, 17, 12, 6, bodyTones.farMidShadow);
      px(ctx, 8, 45, 12, 5, bodyTones.farMidShadow);

      // Phần mặt & 4 mắt abyssal tắt tối
      drawVRect(ctx, 29, 25, 12, 20, bodyTones, { rimTop: true });
      px(ctx, 33, 28, 4, 3, '#101c2b');
      px(ctx, 33, 36, 4, 3, '#101c2b');
      px(ctx, 38, 32, 5, 6, '#7a95ab');  // Mỏ vẹt khép

      // 6 xúc tu buông thõng rũ sang phải (xúc tu xa tối ~20%)
      drawVRect(ctx, 40, 23, 18, 4, bodyTones, { far: true, rimTop: false });
      drawVRect(ctx, 41, 28, 20, 4, bodyTones, { far: true, rimTop: false });
      drawVRect(ctx, 41, 33, 21, 5, bodyTones, { rimTop: true });
      drawVRect(ctx, 41, 39, 19, 4, bodyTones, { rimTop: true });
      drawVRect(ctx, 39, 44, 16, 4, bodyTones, { far: true, rimTop: false });
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const wA = Math.round(waveA);
      const wB = Math.round(waveB);
      const atkSpread = vortexPhase ? 4 : (ant > 0.15 ? -1 : 0);
      const headX = Math.round(glanceX * 0.8);
      const lungeY = Math.round(-ant * 1.4 + str * 2.2 - rec * 0.7);
      const finFlap = Math.round(wA * 0.5 + (chargePhase ? -1 : 0));

      // ĐÔI VÂY CÁNH THIÊN THẦN VỰC THẲM XÒE RỘNG 2 BÊN VÒM ĐẦU (+15% ĐIỂM NHẤN!)
      px(ctx, 5,  8  + bobY + finFlap, 16, 10, crown);
      drawVRect(ctx, 3, 11 + bobY + finFlap, 14, 6, bodyTones, { rimTop: true });
      px(ctx, 6,  10 + bobY + finFlap, 11, 3, bio);

      px(ctx, 43, 8  + bobY - finFlap, 16, 10, crown);
      drawVRect(ctx, 47, 11 + bobY - finFlap, 14, 6, bodyTones, { rimTop: true });
      px(ctx, 47, 10 + bobY - finFlap, 11, 3, bio);

      // VÒM ĐẦU THỦY THẦN KRAKEN KHỔNG LỒ 2.5D ĐỘI VƯƠNG MIỆN GAI BĂNG
      drawVEllipse(ctx, 32 + headX, 17 + bobY + lungeY, 14, 12, bodyTones, { rimTop: true });
      px(ctx, 23 + headX, 5 + bobY + lungeY, 18, 4, bodyTones.rimHighlight);
      // Vương miện 3 gai băng trên đỉnh vòm
      px(ctx, 23 + headX, 2 + bobY + lungeY, 4, 5, bio);
      px(ctx, 30 + headX, 1 + bobY + lungeY, 4, 6, bio);
      px(ctx, 31 + headX, 2 + bobY + lungeY, 2, 3, glow);
      px(ctx, 37 + headX, 2 + bobY + lungeY, 4, 5, bio);
      // Đường gân phát quang sinh học dọc vòm đầu
      px(ctx, 24 + headX, 10 + bobY + lungeY, 3, 12, bioD);
      px(ctx, 37 + headX, 10 + bobY + lungeY, 3, 12, bioD);
      px(ctx, 29 + headX, 9  + bobY + lungeY, 6, 11, bio);
      px(ctx, 31 + headX, 11 + bobY + lungeY, 2, 7, glow);

      // KHỐI MẶT & CỤM 4 MẮT THỦY THẦN PHÁT SÁNG LẠNH LẼO + PHẢN QUANG 1PX
      drawVRect(ctx, 19 + headX, 24 + bobY + lungeY, 26, 14, bodyTones, { rimTop: false });
      // 2 mắt chính lớn sắc lạnh
      px(ctx, 20 + headX, 27 + bobY + lungeY, 7, 5, bodyTones.deep);
      px(ctx, 37 + headX, 27 + bobY + lungeY, 7, 5, bodyTones.deep);
      if (isPulse && !isAtk) {
        px(ctx, 21 + headX, 29 + bobY + lungeY, 5, 1, bio);
        px(ctx, 38 + headX, 29 + bobY + lungeY, 5, 1, bio);
      } else {
        px(ctx, 21 + headX, 28 + bobY + lungeY, 5, 3, bio);
        px(ctx, 23 + headX, 28 + bobY + lungeY, 2, 2, core);
        px(ctx, 22 + headX, 28 + bobY + lungeY, 1, 1, core);
        px(ctx, 38 + headX, 28 + bobY + lungeY, 5, 3, bio);
        px(ctx, 39 + headX, 28 + bobY + lungeY, 2, 2, core);
        px(ctx, 41 + headX, 28 + bobY + lungeY, 1, 1, core);
      }
      // 2 mắt phụ phía trên
      px(ctx, 24 + headX, 24 + bobY + lungeY, 3, 2, glow);
      px(ctx, 37 + headX, 24 + bobY + lungeY, 3, 2, glow);

      // 6 XÚC TU KHỔNG LỒ UỐN LƯỢN GẮN GIÁC HÚT PHÁT QUANG (giữ biên [2..62])
      const sOuter = Math.max(-1, Math.min(3, atkSpread));
      const sTip = Math.max(-1, Math.min(2, atkSpread));
      // Cặp xúc tu trong (lớp sâu, tối ~20%)
      drawVRect(ctx, 22 + wA, 40 + bobY, 6, 19, bodyTones, { far: true, rimTop: false });
      px(ctx, 24 + wA, 44 + bobY, 2, 11, bio);
      drawVRect(ctx, 36 + wB, 40 + bobY, 6, 19, bodyTones, { far: true, rimTop: false });
      px(ctx, 38 + wB, 44 + bobY, 2, 11, bio);

      // Cặp xúc tu ngoài cùng (vung rộng uy lực!)
      drawVRect(ctx, Math.max(2, 6 - sOuter), 34 + bobY, 14, 6, bodyTones, { rimTop: true });
      drawVRect(ctx, Math.max(2, 4 - sTip + wA), 39 + bobY, 7, 17, bodyTones, { rimTop: true });
      px(ctx, Math.max(3, 6 - sTip + wA), 42 + bobY, 2, 11, bio);

      drawVRect(ctx, Math.min(48, 44 + sOuter), 34 + bobY, 14, 6, bodyTones, { rimTop: true });
      drawVRect(ctx, Math.min(55, 53 + sTip + wB), 39 + bobY, 7, 17, bodyTones, { rimTop: true });
      px(ctx, Math.min(59, 56 + sTip + wB), 42 + bobY, 2, 11, bio);

      // Cặp xúc tu giữa
      drawVRect(ctx, 14 + wB, 37 + bobY, 7, 21, bodyTones, { rimTop: true });
      px(ctx, 16 + wB, 41 + bobY, 3, 14, bioD);
      px(ctx, 16 + wB, 43 + bobY, 2, 2, bio);
      px(ctx, 16 + wB, 49 + bobY, 2, 2, bio);

      drawVRect(ctx, 43 + wA, 37 + bobY, 7, 21, bodyTones, { rimTop: true });
      px(ctx, 45 + wA, 41 + bobY, 3, 14, bioD);
      px(ctx, 46 + wA, 43 + bobY, 2, 2, bio);
      px(ctx, 46 + wA, 49 + bobY, 2, 2, bio);

      // MỎ VẸT KRAKEN KHỔNG LỒ & LÕI XOÁY BĂNG NGAY MUZZLEANCHOR KHI ATTACK!
      px(ctx, 26 + headX, 35 + bobY + lungeY, 12, 9, bodyTones.deep);
      px(ctx, 28 + headX, 35 + bobY + lungeY, 8, 4, beak);
      px(ctx, 29 + headX, 41 + bobY + lungeY, 6, 3, beak);
      if (vortexPhase) {
        px(ctx, 27 + headX, 37 + bobY + lungeY, 10, 7, bio);
        px(ctx, 29 + headX, 38 + bobY + lungeY, 6, 6, core);
        px(ctx, 28 + headX, 45 + bobY + lungeY, 8, 3, bio);
      } else if (ant > 0.15) {
        px(ctx, 29 + headX, 38 + bobY + lungeY, 6, 4, bio);
        px(ctx, 31 + headX, 39 + bobY + lungeY, 2, 2, core);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const wA = Math.round(waveA);
      const wB = Math.round(waveB);
      const t0 = Math.round(tailSeg0 * 0.7);
      const t1 = Math.round(tailSeg1 * 0.9);
      const finFlap = Math.round(wA * 0.5);

      // Tia xoáy băng lóe phía trước khi attack
      if (vortexPhase) {
        px(ctx, 26, 2 + bobY, 12, 6, bio);
        px(ctx, 29, 2 + bobY, 6, 4, core);
      } else if (ant > 0.15) {
        px(ctx, 28, 4 + bobY, 8, 3, bio);
      }

      // Đôi vây cánh vực thẳm xòe 2 bên
      px(ctx, 5,  10 + bobY + finFlap, 16, 11, crown);
      px(ctx, 6,  12 + bobY + finFlap, 11, 3, bio);
      px(ctx, 43, 10 + bobY - finFlap, 16, 11, crown);
      px(ctx, 47, 12 + bobY - finFlap, 11, 3, bio);

      // 6 xúc tu cuộn dài về phía sau/dưới (cặp trong tối ~20%)
      drawVRect(ctx, 24 + wA + t0, 38 + bobY, 6, 22, bodyTones, { far: true, rimTop: false });
      drawVRect(ctx, 34 + wB - t0, 38 + bobY, 6, 22, bodyTones, { far: true, rimTop: false });

      drawVRect(ctx, 6 + wA, 34 + bobY, 7, 23, bodyTones, { far: true, rimTop: true });
      px(ctx, 8 + wA, 39 + bobY, 2, 12, bio);
      drawVRect(ctx, 15 + wB + t1, 36 + bobY, 7, 24, bodyTones, { rimTop: true });
      px(ctx, 17 + wB + t1, 41 + bobY, 2, 13, bio);

      drawVRect(ctx, 42 + wA - t1, 36 + bobY, 7, 24, bodyTones, { rimTop: true });
      px(ctx, 45 + wA - t1, 41 + bobY, 2, 13, bio);
      drawVRect(ctx, 51 + wB, 34 + bobY, 7, 23, bodyTones, { far: true, rimTop: true });
      px(ctx, 54 + wB, 39 + bobY, 2, 12, bio);

      // VÒM LƯNG THỦY THẦN KRAKEN KHỔNG LỒ 2.5D PHÁT QUANG ĐỐI XỨNG
      drawVEllipse(ctx, 32, 21 + bobY, 15, 15, bodyTones, { rimTop: true });
      px(ctx, 22, 6 + bobY, 20, 5, bodyTones.rimHighlight);
      // Vương miện 3 gai băng
      px(ctx, 23, 3 + bobY, 4, 5, bio);
      px(ctx, 30, 2 + bobY, 4, 6, bio);
      px(ctx, 31, 3 + bobY, 2, 3, glow);
      px(ctx, 37, 3 + bobY, 4, 5, bio);
      // Mạch phát quang sinh học dọc sống lưng
      px(ctx, 29, 10 + bobY, 6, 22, bio);
      px(ctx, 31, 12 + bobY, 2, 17, glow);
      px(ctx, 23, 16 + bobY, 3, 13, bioD);
      px(ctx, 38, 16 + bobY, 3, 13, bioD);
      return;
    }

    // ========= 4. HƯỚNG NGANG (LEFT & RIGHT — LẬT GƯƠNG ĐỐI XỨNG) =========
    if (dir === 'right') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const atkX = Math.round(ant * 1.4 - str * 2.2 + rec * 1.0);
    const wA = Math.round(waveA);
    const wB = Math.round(waveB);
    const tWag = Math.round(tailSeg0 * 0.6);
    const headGlanceY = Math.round(glanceY * 0.6);

    // Vây cánh bên xa (tối hơn ~20% tạo chiều sâu 2.5D)
    px(ctx, 43, 8 + bobY + Math.round(wA * 0.5), 14, 9, crownFar);

    // VÒM ĐẦU THỦY THẦN KRAKEN NGHIÊNG LƯỚT NƯỚC BÊN PHẢI (+15% ĐIỂM NHẤN! giữ x <= 62)
    drawVEllipse(ctx, 45, 22 + bobY, 15, 12, bodyTones, { rimTop: true });
    px(ctx, 34, 11 + bobY, 22, 4, bodyTones.rimHighlight);
    // Vương miện gai băng chóp vòm sau
    px(ctx, 55, 13 + bobY, 6, 5, bio);
    px(ctx, 57, 19 + bobY, 5, 5, glow);
    px(ctx, 55, 25 + bobY, 6, 5, bio);
    // Vây cánh thiên thần vực thẳm gần
    px(ctx, 42, 6  + bobY + Math.round(wB * 0.5), 15, 8, crown);
    px(ctx, 45, 8  + bobY + Math.round(wB * 0.5), 10, 3, bio);
    px(ctx, 42, 33 + bobY - Math.round(wB * 0.5), 14, 7, crown);
    px(ctx, 45, 35 + bobY - Math.round(wB * 0.5), 9, 2, bioD);
    // Đường gân phát quang chạy dọc vòm đầu
    px(ctx, 35, 17 + bobY, 19, 4, bio);
    px(ctx, 38, 18 + bobY, 13, 2, glow);
    px(ctx, 37, 24 + bobY, 14, 3, bioD);

    // Xúc tu phụ sâu dưới bụng (lớp xa tối ~20%)
    drawVRect(ctx, 14 + atkX, 45 + bobY + wA, 15, 5, bodyTones, { far: true, rimTop: false });
    drawVRect(ctx, 10 + atkX, 49 + bobY + wA, 9, 5, bodyTones, { far: true, rimTop: false });

    // KHỐI MẶT & CỤM MẮT THỦY THẦN HƯỚNG TRÁI
    const fx = Math.max(18, 21 + atkX);
    const fy = 17 + bobY + headGlanceY;
    drawVRect(ctx, fx, fy, 15, 20, bodyTones, { rimTop: true });
    px(ctx, fx + 2, fy, 11, 3, bodyTones.rimHighlight);
    // Mắt chính lớn & mắt phụ phát sáng xanh băng + điểm phản quang 1px
    px(ctx, fx + 1, fy + 4, 7, 5, bodyTones.deep);
    if (isPulse && !isAtk) {
      px(ctx, fx + 2, fy + 6, 5, 1, bio);
    } else {
      px(ctx, fx + 2, fy + 5, 5, 3, bio);
      px(ctx, fx + 3, fy + 5, 2, 2, core);
      px(ctx, fx + 2, fy + 5, 1, 1, core);
    }
    px(ctx, fx + 5, fy + 1, 3, 2, glow);

    // 6 XÚC TU KHỔNG LỒ VƯƠN VỀ PHÍA TRÁI CUỘN SÓNG & GẮN GIÁC HÚT PHÁT QUANG (giữ x >= 2)
    // Xúc tu trên cùng (vung cao khi attack!)
    const topLift = vortexPhase ? -5 : (ant > 0.15 ? -2 : 0);
    drawVRect(ctx, Math.max(4, 7 + atkX), 14 + bobY + wA + topLift, 17, 5, bodyTones, { far: true, rimTop: true });
    drawVRect(ctx, Math.max(2, 4 + atkX), 11 + bobY + wA + topLift, 8, 5, bodyTones, { rimTop: true });
    px(ctx, Math.max(3, 6 + atkX), 13 + bobY + wA + topLift, 11, 2, bio);

    // Xúc tu trên giữa
    drawVRect(ctx, Math.max(2, 4 + atkX), 21 + bobY + wB + tWag, 19, 5, bodyTones, { rimTop: true });
    px(ctx, Math.max(3, 6 + atkX), 23 + bobY + wB + tWag, 12, 2, bio);

    // Xúc tu dưới giữa
    drawVRect(ctx, Math.max(2, 4 + atkX), 32 + bobY + wA - tWag, 19, 5, bodyTones, { rimTop: true });
    px(ctx, Math.max(3, 6 + atkX), 34 + bobY + wA - tWag, 12, 2, bio);

    // Xúc tu dưới cùng (vung thấp mở rộng hàm khi attack!)
    const botDrop = vortexPhase ? 4 : (ant > 0.15 ? 2 : 0);
    drawVRect(ctx, Math.max(4, 7 + atkX), 38 + bobY + wB + botDrop, 18, 6, bodyTones, { rimTop: true });
    drawVRect(ctx, Math.max(2, 5 + atkX), 43 + bobY + wB + botDrop, 9, 6, bodyTones, { rimTop: true });
    px(ctx, Math.max(4, 8 + atkX), 40 + bobY + wB + botDrop, 10, 2, bioD);

    // MỎ VẸT KRAKEN KHỔNG LỒ & XOÁY BĂNG VỰC THẲM NGAY MUZZLEANCHOR KHI ATTACK!
    px(ctx, Math.max(12, 15 + atkX), fy + 9, 8, 8, bodyTones.deep);
    px(ctx, Math.max(11, 14 + atkX), fy + 9, 5, 3, beak);
    px(ctx, Math.max(11, 14 + atkX), fy + 14, 5, 3, beak);
    if (vortexPhase) {
      px(ctx, Math.max(7, 10 + atkX), fy + 9, 9, 8, bio);
      px(ctx, 2, fy + 8, 10, 10, bio);
      px(ctx, 1, fy + 10, 9, 6, core);
    } else if (ant > 0.15) {
      px(ctx, Math.max(10, 13 + atkX), fy + 11, 6, 4, bio);
      px(ctx, Math.max(11, 14 + atkX), fy + 12, 3, 2, core);
    }
  }

  const BOSS_LEVIATHAN_MODEL = {
    id: 'boss_leviathan',
    name: 'Leviathan Kraken',
    habitat: 'water',
    weightClass: 'colossal',
    limbCount: 6,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 124,
    displayH: 124,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Siêu Boss Thủy Thần 6 xúc tu xòe rộng, bán kính chạm lớn ~24%)
    touchRadius: 74,

    // Tỷ lệ tách lớp Z-Order 4 hướng chuẩn v1.8.9 (vòm đầu / xúc tu che đúng lớp khi kỵ sĩ cưỡi hoặc bơi sau vật cản)
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng cho Boss (tính từ tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -74 },
      up:    { x: 0,   y: -74 },
      left:  { x: 16,  y: -62 },
      right: { x: -16, y: -62 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -60 },
      up:    { x: 0,  y: -60 },
      left:  { x: 8,  y: -60 },
      right: { x: -8, y: -60 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -60 },
      up:    { x: 0,  y: -60 },
      left:  { x: 8,  y: -60 },
      right: { x: -8, y: -60 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -56 },
      left:  { x: -44, y: -44 },
      right: { x: 44,  y: -44 }
    },
    // Khai báo muzzleAnchor chính xác ngay tâm mỏ vẹt Kraken để game.js bắn kỹ năng Boss (xoáy băng / sóng thần)!
    muzzleAnchor: {
      down:  { x: 0,   y: -30 },
      up:    { x: 0,   y: -62 },
      left:  { x: -52, y: -44 },
      right: { x: 52,  y: -44 }
    },

    /**
     * Vẽ 1 frame tĩnh vào cell 64x64 cho Pre-baked Sprite Sheet 6 frame (tương thích 100% v1.8.9 & v1.8.9)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const Engine = window.KNG && window.KNG.ModelEngine;
      const shading = Engine ? Engine.Shading : null;
      const isPulse = frameName === 'idle_b';
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      const pose = {
        isKO,
        isBlink: isPulse,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isPulse ? 1 : (isSwimA ? -2 : (isSwimB ? 2 : 0)),
        glanceX: 0,
        glanceY: 0,
        waveA: isSwimA ? -3 : (isSwimB ? 3 : 0),
        waveB: isSwimA ? 3 : (isSwimB ? -3 : 0),
        tailSeg0: isSwimA ? -2 : (isSwimB ? 2 : 0),
        tailSeg1: isSwimA ? -3 : (isSwimB ? 3 : 0)
      };

      renderBossLeviathanPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Kết xuất trực tiếp 120-240FPS+ qua Offscreen Canvas 64x64 tái sử dụng (0 cấp phát, 0% shadowBlur)
     */
    drawLive(ctx, entity, spec, dir, pal, tf, opt) {
      const Engine = window.KNG && window.KNG.ModelEngine;
      if (!LIVE_CELL_CTX || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return false;

      const shading = Engine ? Engine.Shading : null;
      const o = opt || {};
      const isKO = !!o.isKO || !!o.isCorpse || (tf && tf.isKO);
      const isMoving = !!o.isMoving;
      const atkTf = (tf && tf.atkTf) ? tf.atkTf : null;
      const isAtk = !isKO && !!(atkTf && atkTf.active);

      const limbs = (tf && tf.gait && tf.gait.limbs) ? tf.gait.limbs : null;
      const l0 = limbs && limbs[0] ? limbs[0] : null;
      const l1 = limbs && limbs[1] ? limbs[1] : null;
      const tailSegs = (tf && tf.tailSegments) ? tf.tailSegments : null;

      let waveA = 0;
      let waveB = 0;
      if (!isKO) {
        if (isMoving && l0 && l1) {
          waveA = (l0.stride || 0) * 3.2;
          waveB = (l1.stride || 0) * 3.2;
        } else if (tailSegs && tailSegs[0]) {
          waveA = (tailSegs[0].offset || 0) * 1.4;
          waveB = -(tailSegs[0].offset || 0) * 1.4;
        }
      }

      const pose = {
        isKO,
        isBlink: !!(tf && tf.blink && tf.blink.isBlinking),
        isAtk,
        anticipation: isAtk ? (atkTf.anticipation || 0) : 0,
        strike: isAtk ? (atkTf.strike || 0) : 0,
        recoil: isAtk ? (atkTf.recoil || 0) : 0,
        breathY: isKO ? 0 : ((tf && tf.breath ? (tf.breath.ribShiftY || 0) : 0) * 1.4),
        glanceX: isKO ? 0 : (tf && tf.glance ? (tf.glance.yaw || 0) * 1.3 : 0),
        glanceY: isKO ? 0 : (tf && tf.glance ? (tf.glance.pitch || 0) * 1.1 : 0),
        waveA,
        waveB,
        tailSeg0: tailSegs && tailSegs[0] ? (tailSegs[0].offset || 0) * 1.3 : 0,
        tailSeg1: tailSegs && tailSegs[1] ? (tailSegs[1].offset || 0) * 1.7 : 0
      };

      // 1. Vẽ giải phẫu vào scratch cell 64x64
      LIVE_CELL_CTX.setTransform(1, 0, 0, 1, 0, 0);
      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderBossLeviathanPose(LIVE_CELL_CTX, dir, pose, pal, shading);
      LIVE_CELL_CTX.restore();

      // 2. Tạo viền outline 1px chuẩn pixel art trên LIVE_OUT (tái sử dụng 100%, 0 getImageData)
      LIVE_MASK_CTX.setTransform(1, 0, 0, 1, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = pal.outline || '#0b0e14';
      LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

      LIVE_OUT_CTX.setTransform(1, 0, 0, 1, 0, 0);
      LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
      LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

      // 3. Hit-flash mượt không shadowBlur (nếu đang dính sát thương)
      const fAlpha = typeof o.fAlpha === 'number' ? o.fAlpha : 0;
      if (fAlpha > 0.01) {
        LIVE_OUT_CTX.save();
        LIVE_OUT_CTX.globalCompositeOperation = 'source-atop';
        LIVE_OUT_CTX.fillStyle = `rgba(255,255,255,${Math.min(0.82, fAlpha).toFixed(2)})`;
        LIVE_OUT_CTX.fillRect(0, 0, CELL_W, CELL_H);
        LIVE_OUT_CTX.restore();
      }

      // 4. Vẽ lên canvas chính theo Bottom-Center Foot Anchor (imageSmoothingEnabled = false)
      const drawW = (o.drawW || this.displayW) * (tf && tf.scaleX ? tf.scaleX : 1);
      const drawH = (o.drawH || this.displayH) * (tf && tf.scaleY ? tf.scaleY : 1);
      const offX = (tf && tf.offsetX) ? tf.offsetX : 0;
      const offY = (tf && tf.offsetY) ? tf.offsetY : 0;
      const rot = (tf && tf.rotation) ? tf.rotation : 0;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(offX), Math.round(offY));
      if (rot) ctx.rotate(rot);
      if (o.isCorpse) ctx.globalAlpha = 0.72;
      ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -drawW * 0.5, -drawH, drawW, drawH);
      ctx.restore();
      return true;
    }
  };

  window.CUSTOM_CREATURE_MODELS['boss_leviathan'] = BOSS_LEVIATHAN_MODEL;
})();



