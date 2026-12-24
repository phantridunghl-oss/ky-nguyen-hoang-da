/**
 * Đường dẫn lưu file: data/models/model_mecha_megalodon.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #43 (Đợt 9 — Quân Đoàn Cơ Khí Mecha Đỉnh Cao)
 * Loài: Mecha-Megalodon (id: 'mecha_megalodon') — Hệ Nước/Đại Dương | Tier 3 Mecha (⚙ Hack EMP, Ngư Lôi Cá Mập Tuabin & Hàm Thủy Lực)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 56x56 (Tier 3 Ocean Apex Mecha), weightClass 'heavy',
 *   limbCount 2 (đôi vây ngực cánh ngầm + đuôi cánh ngầm tuabin thủy lực), Pre-baked Sheet (6 frame) + drawLive qua
 *   Offscreen Canvas 56x56 tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur).
 * - Giải phẫu đặc trưng: Vây lưng lưỡi đao plasma tam giác dựng cao phát sáng xanh ngọc (#00f2ff, +15% điểm nhấn),
 *   thân ngư lôi giáp titan xanh thép 3 sắc độ thể tích (#324d69) phân mảng bụng hợp kim sáng (#6f8ea8) viền thép (#a8c6e0),
 *   4 khe mang tản nhiệt phát sáng, đuôi cánh ngầm lưỡi liềm gắn tuabin phản lực thủy lực, vây ngực bên xa tối hơn ~20%
 *   tạo chiều sâu 2.5D, kính sonar chiến thuật có đèn khóa mục tiêu đỏ (#ff425e) & phản quang 1px, bộ hàm thủy lực răng cưa titan.
 * - Chuyển động thủy lực sống động: Đuôi tuabin cánh ngầm quẫy lệch pha 2 đốt (tailSegments), vây ngực lượn nhịp bám nước
 *   (gait.limbs), nhịp đẩy tuabin (breath.ribShiftY), quét kính sonar khi blink (idle_b), đảo đầu săn mồi (glance),
 *   đòn NGOẠM RĂNG CƯA THỦY LỰC 3 pha (Anticipation: ép tuabin sau & hé hàm nạp lõi họng -> Strike: tăng áp tuabin lao vọt,
 *   há ngoác bộ hàm răng cưa titan lóe tia năng lượng trắng-xanh ngay muzzleAnchor -> Recoil), hitFlash,
 *   KO (lật ngửa bụng hợp kim sập nguồn EMP tắt toàn bộ vây plasma, khe mang, tuabin & kính sonar) & xác máy (isCorpse).
 * - Giữ trọn vẹn touchRadius (52px), headAnchor, spineAnchor/saddleAnchor (khóa yên buồng lái), mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Mecha-Megalodon HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderMechaMegalodonPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const hullTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const bellyBase = '#6f8ea8';
    const bellyTones = {
      base: bellyBase,
      midShadow: farColor(bellyBase, 0.18),
      deep: hullTones.midShadow,
      rimHighlight: '#a8c6e0'
    };

    const elemId = pal.elemId || null;
    const neon = !elemId ? (pal.accent || '#00f2ff')
      : elemId === 'fire' ? '#ff8b3d'
      : elemId === 'ice' ? '#8cf7ff'
      : elemId === 'electric' ? '#fff459'
      : elemId === 'shadow' ? '#cf7aff'
      : (pal.accent || '#00f2ff');
    const neonD = !elemId ? (pal.accentDark || farColor(neon, 0.28)) : farColor(neon, 0.28);
    const steel = '#a8c6e0';
    const core = '#ffffff';
    const alertRed = '#ff425e';

    const isKO = !!pose.isKO;
    const isScan = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const isSwim = !!pose.isSwim;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const bobY = Math.round(pose.breathY || 0);
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const tailSeg0 = pose.tailSeg0 || 0;
    const tailSeg1 = pose.tailSeg1 || 0;
    const finSway = Math.round(pose.finSway || 0);

    const bitePhase = isAtk && str > 0.18;
    const chargePhase = isAtk && (ant > 0.15 || bitePhase);

    // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
    // Lật ngửa bụng hợp kim trôi bất động, vây lưng chúc xuống tắt plasma, khe mang & kính sonar tắt tối
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Đuôi cánh ngầm tắt tuabin bên trái
      drawVRect(ctx, 4, 27, 9, 6, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 2, 22, 5, 16, hullTones, { far: true, rimTop: false });
      px(ctx, 4, 25, 3, 10, '#233240');

      // Vây lưng lưỡi đao chúc xuống dưới đã tắt năng lượng
      drawVRect(ctx, 22, 37, 10, 8, hullTones, { far: true, rimTop: false });
      px(ctx, 25, 42, 6, 5, '#253442');

      // Thân ngư lôi lật ngửa lộ bụng hợp kim
      drawVRect(ctx, 11, 23, 30, 15, hullTones, { rimTop: false });
      drawVRect(ctx, 13, 22, 26, 7, bellyTones, { rimTop: true });
      px(ctx, 15, 22, 22, 2, steel);
      // 4 khe mang tắt tối
      px(ctx, 27, 30, 2, 4, '#18222d');
      px(ctx, 30, 30, 2, 4, '#18222d');
      px(ctx, 33, 30, 2, 4, '#18222d');
      // Vây ngực buông thõng
      drawVRect(ctx, 24, 34, 10, 5, hullTones, { far: true, rimTop: false });

      // Đầu & bộ hàm răng cưa hé mở, kính sonar tắt tối bên phải
      drawVRect(ctx, 38, 24, 12, 13, hullTones, { rimTop: false });
      drawVRect(ctx, 40, 23, 9, 5, bellyTones, { rimTop: true });
      px(ctx, 43, 31, 4, 2, '#17202b');
      px(ctx, 44, 26, 7, 3, hullTones.deep);
      px(ctx, 45, 26, 2, 2, steel);
      px(ctx, 48, 26, 2, 2, steel);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const tailSway = Math.round(tailSeg0 * 1.6 + tailSeg1 * 2.0);
      const headX = Math.round(glanceX * 0.8);
      const lungeY = Math.round(-ant * 1.2 + str * 2.4 - rec * 0.8);

      // Đuôi lưỡi liềm phía sau quẫy nhịp + vệt tuabin
      drawVRect(ctx, 24 + tailSway, 7 + bobY, 8, 9, hullTones, { far: true, rimTop: false });
      px(ctx, 26 + tailSway, 5 + bobY, 4, 6, (chargePhase || isSwim) ? neon : neonD);

      // VÂY LƯNG LƯỠI ĐAO PLASMA DỰNG CAO CHÍNH GIỮA (+15% ĐIỂM NHẤN)
      drawVRect(ctx, 25, 4 + bobY, 6, 16, hullTones, { far: true, rimTop: true });
      drawVRect(ctx, 26, 3 + bobY, 4, 15, hullTones, { rimTop: true });
      px(ctx, 27, 2 + bobY, 2, 14, neon);
      px(ctx, 27, 3 + bobY, 2, 6, (chargePhase || isScan) ? core : neon);

      // Đôi vây ngực cánh ngầm xòe rộng + ống đẩy tuabin 2 bên
      drawVRect(ctx, 4, 26 + bobY + finSway, 15, 7, hullTones, { far: true, rimTop: true });
      px(ctx, 5, 27 + bobY + finSway, 13, 3, hullTones.base);
      px(ctx, 6, 27 + bobY + finSway, 9, 2, neon);
      px(ctx, 13, 24 + bobY, 4, 4, steel);

      drawVRect(ctx, 37, 26 + bobY - finSway, 15, 7, hullTones, { far: true, rimTop: true });
      px(ctx, 38, 27 + bobY - finSway, 13, 3, hullTones.base);
      px(ctx, 41, 27 + bobY - finSway, 9, 2, neon);
      px(ctx, 39, 24 + bobY, 4, 4, steel);

      // Thân ngư lôi giáp nặng 2.5D
      drawVEllipse(ctx, 28, 27 + bobY, 12, 11, hullTones, { rimTop: true });
      drawVRect(ctx, 17, 33 + bobY, 22, 6, bellyTones, { rimTop: false });
      // Khe mang phát sáng 2 bên má giáp
      px(ctx, 16, 24 + bobY, 2, 6, neon);
      px(ctx, 38, 24 + bobY, 2, 6, neon);

      // Đầu ngư lôi & Kính sonar chiến thuật chữ V + phản quang 1px
      const hy = 21 + bobY + lungeY + Math.round(glanceY * 0.4);
      drawVRect(ctx, 17 + headX, hy, 22, 14, hullTones, { rimTop: true });
      px(ctx, 19 + headX, hy, 18, 3, steel);
      px(ctx, 27 + headX, hy + 2, 2, 2, chargePhase ? core : alertRed);

      // Cặp kính mắt sonar sắc lạnh hai bên
      px(ctx, 18 + headX, hy + 5, 6, 3, hullTones.deep);
      px(ctx, 19 + headX, hy + 6, 4, isScan ? 1 : 2, neon);
      px(ctx, 20 + headX, hy + 6, 2, 1, core);
      px(ctx, 32 + headX, hy + 5, 6, 3, hullTones.deep);
      px(ctx, 33 + headX, hy + 6, 4, isScan ? 1 : 2, neon);
      px(ctx, 34 + headX, hy + 6, 2, 1, core);

      // BỘ HÀM THỦY LỰC RĂNG CƯA TITAN
      const jawOpen = Math.round(2 + (isScan ? 1 : 0) + ant * 3 + str * 5 - rec * 1);
      px(ctx, 19 + headX, hy + 11, 18, 4 + jawOpen, hullTones.deep);
      if (chargePhase) {
        px(ctx, 23 + headX, hy + 13, 10, 4, neon);
        px(ctx, 25 + headX, hy + 14, 6, 2, bitePhase ? core : neon);
      }
      // Hàng răng cưa titan trên
      px(ctx, 20 + headX, hy + 11, 2, 3, steel);
      px(ctx, 24 + headX, hy + 11, 2, 3, core);
      px(ctx, 27 + headX, hy + 11, 2, 3, core);
      px(ctx, 30 + headX, hy + 11, 2, 3, core);
      px(ctx, 34 + headX, hy + 11, 2, 3, steel);
      // Hàng răng cưa titan dưới & cằm hợp kim
      px(ctx, 21 + headX, hy + 12 + jawOpen, 2, 2, steel);
      px(ctx, 25 + headX, hy + 12 + jawOpen, 2, 2, steel);
      px(ctx, 29 + headX, hy + 12 + jawOpen, 2, 2, steel);
      px(ctx, 33 + headX, hy + 12 + jawOpen, 2, 2, steel);
      drawVRect(ctx, 20 + headX, hy + 14 + jawOpen, 16, 3, bellyTones, { rimTop: false });
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const tailSway = Math.round(tailSeg0 * 1.6 + tailSeg1 * 2.0);
      const headX = Math.round(glanceX * 0.7);
      const surgeY = Math.round(ant * 1 - str * 2);

      // Mũi ngư lôi phía trước + lóe chớp sonar khi attack
      drawVRect(ctx, 21 + headX, 9 + bobY + surgeY, 14, 8, hullTones, { rimTop: true });
      px(ctx, 23 + headX, 7 + bobY + surgeY, 10, 4, steel);
      if (bitePhase) {
        px(ctx, 25 + headX, Math.max(1, 4 + bobY + surgeY), 6, 3, neon);
        px(ctx, 26 + headX, Math.max(1, 4 + bobY + surgeY), 4, 2, core);
      }

      // Đôi vây ngực cánh ngầm + ống đẩy tuabin phát sáng phía sau
      drawVRect(ctx, 4, 21 + bobY + finSway, 15, 7, hullTones, { far: true, rimTop: true });
      px(ctx, 5, 22 + bobY + finSway, 13, 3, hullTones.base);
      px(ctx, 7, 25 + bobY + finSway, 7, 2, neon);
      px(ctx, 13, 27 + bobY, 4, 4, neon);

      drawVRect(ctx, 37, 21 + bobY - finSway, 15, 7, hullTones, { far: true, rimTop: true });
      px(ctx, 38, 22 + bobY - finSway, 13, 3, hullTones.base);
      px(ctx, 42, 25 + bobY - finSway, 7, 2, neon);
      px(ctx, 39, 27 + bobY, 4, 4, neon);

      // Thân ngư lôi bọc giáp 2.5D + vây lưng lưỡi đao plasma dựng thẳng ở trục giữa
      drawVRect(ctx, 17, 14 + bobY, 22, 24, hullTones, { rimTop: true });
      px(ctx, 26, 15 + bobY, 4, 18, hullTones.midShadow);
      drawVRect(ctx, 25, 17 + bobY, 6, 15, hullTones, { far: true, rimTop: true });
      px(ctx, 27, 16 + bobY, 2, 16, neon);
      px(ctx, 27, 18 + bobY, 2, 7, (chargePhase || isScan) ? core : neon);

      // Cụm đuôi cánh ngầm lưỡi liềm + tuabin phản lực phụt plasma phía dưới (đè lưng người cưỡi theo tailOverlayRatio)
      drawVRect(ctx, 23 + Math.round(tailSway * 0.5), 36 + bobY, 10, 8, hullTones, { far: true, rimTop: true });
      drawVRect(ctx, 24 + tailSway, 42 + bobY, 8, 9, hullTones, { rimTop: true });
      px(ctx, 26 + tailSway, 43 + bobY, 4, 8, neon);
      px(ctx, 27 + tailSway, 46 + bobY, 2, 5, (chargePhase || isSwim) ? core : neon);
      return;
    }

    // ========= 4. HƯỚNG NGANG (LEFT NATIVE & RIGHT MIRRORED) =========
    if (dir === 'right') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const atkX = Math.round(ant * 1.5 - str * 2.5 + rec * 0.8);
    const tailWag0 = Math.round(tailSeg0 * 1.2);
    const tailWag1 = Math.round(tailSeg0 * 1.2 + tailSeg1 * 1.8);
    const headPitch = Math.round(glanceY * 0.4);

    // 1) Vây ngực bên xa (tối hơn ~20% tạo chiều sâu 2.5D rõ rệt)
    drawVRect(ctx, 20 + atkX, 34 + bobY - finSway, 11, 5, hullTones, { far: true, rimTop: false });

    // 2) ĐUÔI CÁNH NGẦM LƯỠI LIỀM GẮN TUABIN PHẢN LỰC BÊN PHẢI (giữ x <= 54 cho outline 1px)
    drawVRect(ctx, 39 + atkX, 24 + bobY + tailWag0, 7, 9, hullTones, { far: true, rimTop: true });
    drawVRect(ctx, 44 + atkX, 23 + bobY + Math.round((tailWag0 + tailWag1) * 0.5), 5, 10, hullTones, { rimTop: true });
    // Cánh đuôi trên dài sắc bén
    drawVRect(ctx, 47 + atkX, 14 + bobY + tailWag1, 5, 12, hullTones, { far: true, rimTop: true });
    drawVRect(ctx, 49 + atkX, 12 + bobY + tailWag1, 4, 10, hullTones, { rimTop: true });
    px(ctx, 51 + atkX, 13 + bobY + tailWag1, 2, 8, neon);
    // Cánh đuôi dưới
    drawVRect(ctx, 47 + atkX, 30 + bobY + tailWag1, 5, 10, hullTones, { far: true, rimTop: false });
    px(ctx, 49 + atkX, 34 + bobY + tailWag1, 3, 7, neonD);
    // Luồng đẩy tuabin thủy lực ngay khớp đuôi
    const turbY = 26 + bobY + Math.round((tailWag0 + tailWag1) * 0.5);
    px(ctx, 47 + atkX, turbY, 4, 4, neon);
    px(ctx, Math.min(50, 49 + atkX), turbY + 1, 4, 2, (chargePhase || isSwim) ? core : neon);

    // 3) VÂY LƯNG LƯỠI ĐAO PLASMA TAM GIÁC DỰNG CAO (+15% ĐIỂM NHẤN)
    drawVRect(ctx, 22 + atkX, 11 + bobY, 13, 10, hullTones, { far: true, rimTop: true });
    drawVRect(ctx, 24 + atkX, 7 + bobY, 9, 13, hullTones, { rimTop: true });
    drawVRect(ctx, 27 + atkX, 4 + bobY, 5, 14, hullTones, { rimTop: true });
    // Viền lưỡi đao plasma cyan-trắng dọc cạnh trước vây lưng
    px(ctx, 23 + atkX, 12 + bobY, 2, 7, neon);
    px(ctx, 25 + atkX, 8 + bobY, 2, 8, neon);
    px(ctx, 27 + atkX, 4 + bobY, 2, 9, neon);
    px(ctx, 28 + atkX, 5 + bobY, 1, 6, (chargePhase || isScan) ? core : neon);
    // Vây lưng phụ nhỏ phía sau
    drawVRect(ctx, 37 + atkX, 19 + bobY, 5, 5, hullTones, { far: true, rimTop: true });
    px(ctx, 38 + atkX, 19 + bobY, 2, 3, neon);

    // 4) THÂN NGƯ LÔI GIÁP TITAN 2.5D PHÂN MẢNG BỤNG HỢP KIM
    drawVEllipse(ctx, 26 + atkX, 27 + bobY, 15.5, 8.5, hullTones, { rimTop: true });
    drawVRect(ctx, 13 + atkX, 31 + bobY, 26, 6, bellyTones, { rimTop: false });
    px(ctx, 16 + atkX, 35 + bobY, 20, 2, steel);
    // 4 khe mang tản nhiệt phát sáng xanh ngọc
    px(ctx, 18 + atkX, 24 + bobY, 2, 6, neon);
    px(ctx, 21 + atkX, 24 + bobY, 2, 6, neon);
    px(ctx, 24 + atkX, 25 + bobY, 2, 5, neonD);
    px(ctx, 27 + atkX, 25 + bobY, 2, 5, neonD);
    // Đường dẫn năng lượng thân sau nối tới tuabin
    px(ctx, 31 + atkX, 27 + bobY, 9, 2, chargePhase ? core : neon);

    // 5) Vây ngực gần cánh ngầm lớn + vỏ ống tuabin hông
    drawVRect(ctx, 21 + atkX, 32 + bobY + finSway, 13, 5, hullTones, { rimTop: true });
    drawVRect(ctx, 24 + atkX, 36 + bobY + finSway, 11, 5, hullTones, { far: true, rimTop: false });
    px(ctx, 26 + atkX, 38 + bobY + finSway, 8, 3, neon);
    px(ctx, 22 + atkX, 31 + bobY, 5, 3, steel);

    // 6) ĐẦU NGƯ LÔI HƯỚNG TRÁI & BỘ HÀM THỦY LỰC RĂNG CƯA TITAN (giữ x >= 2 cho outline 1px)
    const jawDrop = Math.round((isScan ? 2 : 0) + ant * 3 + str * 6 - rec * 1);
    const hx = Math.max(2, 5 + atkX) - 5;
    const hy = bobY + headPitch;
    // Mõm trên khí động học
    drawVRect(ctx, 5 + hx, 20 + hy, 12, 8, hullTones, { rimTop: true });
    drawVRect(ctx, 4 + hx, 22 + hy, 8, 5, hullTones, { rimTop: true });
    px(ctx, 7 + hx, 20 + hy, 9, 2, steel);
    // Kính mắt sonar tam giác sắc lạnh + phản quang 1px + đèn khóa mục tiêu đỏ
    px(ctx, 9 + hx, 23 + hy, 6, 3, hullTones.deep);
    px(ctx, 9 + hx, 24 + hy, 5, isScan ? 1 : 2, neon);
    px(ctx, 10 + hx, 24 + hy, 2, 1, core);
    px(ctx, 6 + hx, 22 + hy, 2, 1, chargePhase ? core : alertRed);

    // Khoang hàm & 2 hàng răng cưa titan
    px(ctx, 5 + hx, 27 + hy, 11, 4 + jawDrop, hullTones.deep);
    if (chargePhase) {
      px(ctx, 8 + hx, 29 + hy, 6, 4, neon);
      px(ctx, 9 + hx, 30 + hy, 4, 2, bitePhase ? core : neon);
    }
    if (bitePhase) {
      // Tia chớp sắc nét ngay đầu mõm khớp muzzleAnchor (0% shadowBlur)
      px(ctx, 2, 28 + hy, 3, 2, core);
      px(ctx, 2, 32 + hy, 3, 2, neon);
    }
    // Hàng răng cưa hàm trên
    px(ctx, 5 + hx, 27 + hy, 2, 3, core);
    px(ctx, 8 + hx, 27 + hy, 2, 3, steel);
    px(ctx, 11 + hx, 27 + hy, 2, 3, core);
    px(ctx, 14 + hx, 27 + hy, 2, 2, steel);
    // Hàm dưới thủy lực & răng cưa dưới
    px(ctx, 6 + hx, 29 + hy + jawDrop, 2, 2, steel);
    px(ctx, 9 + hx, 29 + hy + jawDrop, 2, 2, core);
    px(ctx, 12 + hx, 29 + hy + jawDrop, 2, 2, steel);
    drawVRect(ctx, 6 + hx, 31 + hy + jawDrop, 10, 4, bellyTones, { rimTop: false });
    px(ctx, 8 + hx, 33 + hy + jawDrop, 7, 2, hullTones.midShadow);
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

    // Hit-flash trắng hoặc tint xác máy (isCorpse) sạch sắc nét không lem bóng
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

  const MECHA_MEGALODON_MODEL = {
    id: 'mecha_megalodon',
    name: 'Mecha-Megalodon',
    habitat: 'water',
    weightClass: 'heavy',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 86,
    displayH: 86,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Quái Thú Cơ Khí đại dương thân lớn, bán kính chạm rộng ~24%)
    touchRadius: 52,

    // Tỷ lệ cắt Z-Order 4 hướng (vây lưng lưỡi đao & đầu ngư lôi đè mũi yên hướng down, đuôi tuabin đè lưng hướng up)
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.40,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -34 },
      left:  { x: -24, y: -27 },
      right: { x: 24,  y: -27 }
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
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -36 },
      left:  { x: -33, y: -23 },
      right: { x: 33,  y: -23 }
    },
    // Khai báo muzzleAnchor chính xác ngay tâm hàm thủy lực phóng xung năng lượng cho game.js
    muzzleAnchor: {
      down:  { x: 0,   y: -11 },
      up:    { x: 0,   y: -40 },
      left:  { x: -36, y: -23 },
      right: { x: 36,  y: -23 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isScan = frameName === 'idle_b';
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: isScan,
        isAtk,
        isSwim: isSwimA || isSwimB,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isScan ? 1 : (isSwimA ? -1 : isSwimB ? 1 : 0),
        glanceX: 0,
        glanceY: 0,
        tailSeg0: isSwimA ? -1 : isSwimB ? 1 : 0,
        tailSeg1: isSwimA ? -1.2 : isSwimB ? 1.2 : 0,
        finSway: isSwimA ? -2 : isSwimB ? 2 : 0
      };
      renderMechaMegalodonPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với đuôi cánh ngầm tuabin quẫy lệch pha, vây plasma & ngoạm hàm răng cưa 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const isSide = tf.dir === 'left' || tf.dir === 'right';
      const l0 = limbs[0] || { x: 0, y: 0 };
      const t0 = tailSegs[0] || { dx: 0, dy: 0 };
      const t1 = tailSegs[1] || { dx: t0.dx, dy: t0.dy };

      const pose = {
        isKO: tf.isKO || tf.isCorpse,
        isBlink: !!(org.blink && org.blink.isBlinking),
        isAtk: tf.isAttacking,
        isSwim: !!tf.isMoving,
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        tailSeg0: isSide ? (t0.dy * 1.1) : (t0.dx * 1.1),
        tailSeg1: isSide ? (t1.dy * 1.3) : (t1.dx * 1.3),
        finSway: l0.y * 1.4
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderMechaMegalodonPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[MECHA_MEGALODON_MODEL.id] = MECHA_MEGALODON_MODEL;
})();



