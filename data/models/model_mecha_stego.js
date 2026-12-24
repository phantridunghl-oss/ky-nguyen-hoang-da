/**
 * Đường dẫn lưu file: data/models/model_mecha_stego.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #41 (Mở màn Đợt 9 — Quân Đoàn Cơ Khí Mecha Đỉnh Cao)
 * Loài: Mecha-Stego (id: 'mecha_stego') — Hệ Cạn | Tier 3 Mecha (⚙ Hack EMP, Tụ Điện Vây Lưng & Quất Đuôi Thagomizer Hồ Quang)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 52x52 (Tier 3 Mecha Tank), weightClass 'heavy',
 *   limbCount 4 (4 chân piston giáp nặng — cặp chân sau cao hơn chân trước), Pre-baked Sheet (6 frame) + drawLive
 *   qua Offscreen Canvas 52x52 tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur).
 * - Giải phẫu đặc trưng: 2 hàng vây lưng tụ điện lục giác so le phát sáng vàng năng lượng mặt trời (#ffe14a, +15% điểm nhấn,
 *   hàng vây xa tối hơn ~20% tạo chiều sâu 2.5D), cụm 4 gai đuôi Thagomizer tích điện hồ quang sắc nét,
 *   thân giáp vồng cao xanh xám 3 sắc độ thể tích (#4e6378) viền thép sáng (#b0c5d9), đầu cơ khí thuôn có kính visor
 *   vàng-lam gắn phản quang 1px, chân piston bên xa tối hơn ~20%.
 * - Chuyển động cơ khí sống động: Bước 4 chân piston hạng nặng bám đất (gait.limbs), đuôi Thagomizer phân đốt nhún lệch pha
 *   (tailSegments), nhịp tụ điện vây lưng (breath.ribShiftY), quét kính visor khi blink (idle_b), đảo đầu (glance),
 *   đòn QUẤT ĐUÔI THAGOMIZER HỒ QUANG 3 pha (Anticipation: trụ chân trước nạp tụ vây lưng & thu đuôi -> Strike: vung mạnh
 *   cụm 4 gai đuôi lóe tia hồ quang trắng-vàng sắc nét -> Recoil), hitFlash, KO (sập nguồn EMP đổ nghiêng tắt toàn bộ
 *   vây tụ điện, gai đuôi & visor) & xác máy (isCorpse).
 * - Giữ trọn vẹn touchRadius (48px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi giữa 2 hàng vây),
 *   mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Mecha-Stego HD Pixel Art 2.5D vào cell 52x52
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderMechaStegoPose(ctx, dir, pose, pal, shading) {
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

    const elemId = pal.elemId || null;
    const solar = !elemId ? (pal.accent || '#ffe14a')
      : elemId === 'fire' ? '#ff8b3d'
      : elemId === 'ice' ? '#7ef6ff'
      : elemId === 'electric' ? '#fff459'
      : elemId === 'shadow' ? '#cf7aff'
      : (pal.accent || '#ffe14a');
    const solarD = !elemId ? (pal.accentDark || farColor(solar, 0.28)) : farColor(solar, 0.28);
    const solarFar = farColor(solar, 0.22);
    const steel = '#b0c5d9';
    const core = '#ffffff';
    const sensor = '#3de8ff';

    const isKO = !!pose.isKO;
    const isScan = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const bobY = Math.round(pose.breathY || 0);
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const legA = pose.legA || 0;
    const legB = pose.legB || 0;
    const tailSeg0 = pose.tailSeg0 || 0;
    const tailSeg1 = pose.tailSeg1 || 0;

    const whipPhase = isAtk && str > 0.18;
    const chargePhase = isAtk && (ant > 0.15 || whipPhase);

    // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
    // Đổ nghiêng thân giáp nặng, tắt toàn bộ 2 hàng vây tụ điện, 4 gai Thagomizer & kính visor
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Đuôi giáp & 4 gai Thagomizer tắt điện bên trái
      drawVRect(ctx, 4, 34, 12, 5, hullTones, { far: true, rimTop: false });
      px(ctx, 2, 31, 4, 3, '#334252');
      px(ctx, 6, 30, 4, 4, '#334252');
      px(ctx, 3, 39, 4, 3, '#263340');
      px(ctx, 8, 39, 4, 3, '#263340');

      // Hàng vây lưng tụ điện tắt tối (xa tối hơn gần)
      px(ctx, 15, 22, 5, 7, '#263340');
      px(ctx, 21, 19, 6, 9, '#2b3947');
      px(ctx, 28, 20, 6, 8, '#263340');
      px(ctx, 35, 23, 5, 6, '#202b36');

      // Thân giáp nặng đổ nghiêng
      drawVRect(ctx, 13, 27, 26, 14, hullTones, { rimTop: true });
      px(ctx, 18, 32, 14, 3, '#1f2b38');

      // 4 chân piston gập rũ (chân xa tối ~20%)
      drawVRect(ctx, 15, 40, 6, 7, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 22, 41, 6, 6, hullTones, { rimTop: true });
      drawVRect(ctx, 31, 40, 6, 7, hullTones, { rimTop: true });
      px(ctx, 32, 45, 5, 2, steel);

      // Cổ & đầu cơ khí thuôn tắt kính visor bên phải
      drawVRect(ctx, 38, 30, 6, 7, hullTones, { far: true, rimTop: true });
      drawVRect(ctx, 42, 31, 8, 7, hullTones, { rimTop: true });
      px(ctx, 45, 33, 4, 2, '#18212c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const headX = Math.round(glanceX * 0.8);
      const braceY = Math.round(ant * 1.4 + str * 1.6 - rec * 0.6);
      const plateCore = (chargePhase || isScan) ? core : solar;

      // 2 HÀNG VÂY LƯNG TỤ ĐIỆN LỤC GIÁC CAO UY NGHI (+15% ĐIỂM NHẤN)
      // Cặp vây sau cao nhất (hàng xa hơi tối hơn ~20%)
      drawVRect(ctx, 15, 6 + bobY, 6, 12, hullTones, { far: true, rimTop: true });
      px(ctx, 16, 7 + bobY, 4, 9, solarFar);
      px(ctx, 17, 9 + bobY, 2, 5, plateCore);
      drawVRect(ctx, 31, 6 + bobY, 6, 12, hullTones, { far: true, rimTop: true });
      px(ctx, 32, 7 + bobY, 4, 9, solarFar);
      px(ctx, 33, 9 + bobY, 2, 5, plateCore);

      // Cặp vây giữa lớn (hàng gần rực sáng)
      drawVRect(ctx, 19, 10 + bobY, 6, 11, hullTones, { rimTop: true });
      px(ctx, 20, 11 + bobY, 4, 8, solar);
      px(ctx, 21, 13 + bobY, 2, 4, core);
      drawVRect(ctx, 27, 10 + bobY, 6, 11, hullTones, { rimTop: true });
      px(ctx, 28, 11 + bobY, 4, 8, solar);
      px(ctx, 29, 13 + bobY, 2, 4, core);

      // Cặp vây vai gần
      drawVRect(ctx, 13, 15 + bobY, 5, 8, hullTones, { rimTop: true });
      px(ctx, 14, 16 + bobY, 3, 5, solarD);
      drawVRect(ctx, 34, 15 + bobY, 5, 8, hullTones, { rimTop: true });
      px(ctx, 35, 16 + bobY, 3, 5, solarD);

      // Cụm 4 gai đuôi Thagomizer vung ngang quất hồ quang khi attack!
      if (chargePhase) {
        const arcShift = whipPhase ? 2 : -1;
        drawVRect(ctx, 37, 18 + bobY, 10 + arcShift, 4, hullTones, { far: true, rimTop: true });
        px(ctx, 42 + arcShift, 14 + bobY, 4, 5, solar);
        px(ctx, 45 + arcShift, 16 + bobY, 4, 3, whipPhase ? core : solar);
        px(ctx, 43 + arcShift, 21 + bobY, 5, 4, solar);
        px(ctx, 46 + arcShift, 22 + bobY, 3, 2, whipPhase ? core : solar);
      }

      // Thân giáp vồng cao 2.5D
      drawVEllipse(ctx, 26, 26 + bobY, 12, 8.5, hullTones, { rimTop: true });
      px(ctx, 16, 19 + bobY, 20, 3, hullTones.rimHighlight);

      // 2 chân sau khuất hai bên (tối ~20%)
      drawVRect(ctx, 10, 29 + bobY - Math.round(lY * 0.5), 5, 14, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 37, 29 + bobY - Math.round(rY * 0.5), 5, 14, hullTones, { far: true, rimTop: false });

      // 2 chân trước piston giáp nặng
      drawVRect(ctx, 13, 33 + bobY + lY, 7, 14, hullTones, { rimTop: true });
      px(ctx, 14, 34 + bobY + lY, 5, 3, steel);
      px(ctx, 15, 38 + bobY + lY, 2, 4, solarD);
      px(ctx, 13, 45 + bobY + lY, 7, 3, hullTones.deep);

      drawVRect(ctx, 32, 33 + bobY + rY, 7, 14, hullTones, { rimTop: true });
      px(ctx, 33, 34 + bobY + rY, 5, 3, steel);
      px(ctx, 35, 38 + bobY + rY, 2, 4, solarD);
      px(ctx, 32, 45 + bobY + rY, 7, 3, hullTones.deep);

      // Đầu cơ khí thuôn vươn ra phía trước + kính visor vàng-lam + phản quang 1px
      const hy = 25 + bobY + braceY + Math.round(glanceY * 0.4);
      drawVRect(ctx, 20 + headX, hy, 12, 11, hullTones, { rimTop: true });
      px(ctx, 21 + headX, hy, 10, 3, steel);
      px(ctx, 21 + headX, hy + 4, 10, 3, hullTones.deep);
      px(ctx, 22 + headX, hy + 5, 3, isScan ? 1 : 2, solar);
      px(ctx, 27 + headX, hy + 5, 3, isScan ? 1 : 2, solar);
      px(ctx, 22 + headX, hy + 5, 1, 1, core);
      px(ctx, 27 + headX, hy + 5, 1, 1, core);
      px(ctx, 25 + headX, hy + 2, 2, 2, chargePhase ? core : sensor);

      // Mỏ giáp thép
      drawVRect(ctx, 22 + headX, hy + 9, 8, 5, hullTones, { rimTop: false });
      px(ctx, 24 + headX, hy + 12, 4, 2, steel);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const tailWhip = Math.round(-ant * 4 + str * 7.5 - rec * 2 + tailSeg0 * 1.1 + tailSeg1 * 0.9);
      const plateCore = (chargePhase || isScan) ? core : solar;

      // 2 hàng vây lưng tụ điện lục giác xếp tầng rõ nét
      drawVRect(ctx, 17, 7 + bobY, 5, 11, hullTones, { far: true, rimTop: true });
      px(ctx, 18, 8 + bobY, 3, 8, solarFar);
      drawVRect(ctx, 30, 7 + bobY, 5, 11, hullTones, { far: true, rimTop: true });
      px(ctx, 31, 8 + bobY, 3, 8, solarFar);

      drawVRect(ctx, 14, 13 + bobY, 6, 12, hullTones, { rimTop: true });
      px(ctx, 15, 14 + bobY, 4, 9, solar);
      px(ctx, 16, 16 + bobY, 2, 4, plateCore);
      drawVRect(ctx, 32, 13 + bobY, 6, 12, hullTones, { rimTop: true });
      px(ctx, 33, 14 + bobY, 4, 9, solar);
      px(ctx, 34, 16 + bobY, 2, 4, plateCore);

      // Thân giáp lưng rộng 2.5D + đường dẫn điện trục sống lưng
      drawVRect(ctx, 13, 18 + bobY, 26, 18, hullTones, { rimTop: true });
      px(ctx, 24, 18 + bobY, 4, 16, hullTones.midShadow);
      px(ctx, 25, 20 + bobY, 2, 12, solar);
      px(ctx, 25, 22 + bobY, 2, 4, chargePhase ? core : solar);

      // 2 chân trước khuất phía trên (tối ~20%)
      drawVRect(ctx, 10, 26 + bobY - Math.round(lY * 0.5), 5, 11, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 37, 26 + bobY - Math.round(rY * 0.5), 5, 11, hullTones, { far: true, rimTop: false });

      // 2 chân sau cao hạng nặng
      drawVRect(ctx, 12, 31 + bobY + lY, 7, 15, hullTones, { rimTop: true });
      px(ctx, 13, 33 + bobY + lY, 4, 3, steel);
      px(ctx, 12, 44 + bobY + lY, 7, 3, hullTones.deep);

      drawVRect(ctx, 33, 31 + bobY + rY, 7, 15, hullTones, { rimTop: true });
      px(ctx, 35, 33 + bobY + rY, 4, 3, steel);
      px(ctx, 33, 44 + bobY + rY, 7, 3, hullTones.deep);

      // Đuôi giáp & CỤM 4 GAI THAGOMIZER HỒ QUANG Ở CHÍNH GIỮA (đè lưng người cưỡi theo tailOverlayRatio)
      const tx = Math.max(11, Math.min(35, 23 + tailWhip));
      drawVRect(ctx, tx, 34 + bobY, 6, 10, hullTones, { far: true, rimTop: true });
      drawVRect(ctx, tx + 1, 36 + bobY, 4, 9, hullTones, { rimTop: true });
      px(ctx, tx + 2, 37 + bobY, 2, 6, solarD);

      // 4 gai Thagomizer chĩa 2 bên đuôi
      px(ctx, tx - 5, 38 + bobY, 6, 3, solar);
      px(ctx, tx + 5, 38 + bobY, 6, 3, solar);
      px(ctx, tx - 4, 43 + bobY, 5, 3, solar);
      px(ctx, tx + 5, 43 + bobY, 5, 3, solar);
      if (whipPhase) {
        px(ctx, tx - 6, 39 + bobY, 3, 1, core);
        px(ctx, tx + 9, 39 + bobY, 3, 1, core);
        px(ctx, tx - 5, 44 + bobY, 3, 1, core);
        px(ctx, tx + 8, 44 + bobY, 3, 1, core);
      }
      return;
    }

    // ========= 4. HƯỚNG NGANG (LEFT NATIVE & RIGHT MIRRORED) =========
    if (dir === 'right') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const strideA = Math.round(legA);
    const strideB = Math.round(legB);
    const tailLift = Math.round(ant * 2.5 - str * 6.5 + rec * 1.5 + tailSeg0 * 0.9 + tailSeg1 * 0.8);
    const headDrop = Math.round(ant * 1.2 + str * 2.2 - rec * 0.6 + glanceY * 0.5);
    const flash = (chargePhase || isScan) ? core : solar;

    // 1) HÀNG VÂY LƯNG TỤ ĐIỆN XA (tối hơn ~20% tạo chiều sâu 2 hàng so le)
    drawVRect(ctx, 16, 14 + bobY, 5, 7, hullTones, { far: true, rimTop: false });
    px(ctx, 17, 15 + bobY, 3, 4, solarD);
    drawVRect(ctx, 23, 9 + bobY, 6, 10, hullTones, { far: true, rimTop: false });
    px(ctx, 24, 10 + bobY, 4, 7, solarFar);
    drawVRect(ctx, 31, 10 + bobY, 6, 9, hullTones, { far: true, rimTop: false });
    px(ctx, 32, 11 + bobY, 4, 6, solarFar);

    // 2) Chân piston bên xa (sau cao & trước thấp — tối ~20% tạo độ khối 2.5D)
    drawVRect(ctx, 30 + strideB, 31 + bobY, 6, 16, hullTones, { far: true, rimTop: false });
    px(ctx, 30 + strideB, 45 + bobY, 7, 2, '#1c2633');
    drawVRect(ctx, 17 + strideA, 34 + bobY, 5, 13, hullTones, { far: true, rimTop: false });
    px(ctx, 16 + strideA, 45 + bobY, 6, 2, '#1c2633');

    // 3) ĐUÔI CƠ KHÍ PHÂN ĐỐT & CỤM 4 GAI THAGOMIZER TÍCH ĐIỆN BÊN PHẢI (giữ biên <= 50 cho outline 1px)
    const tY0 = bobY + Math.round(tailLift * 0.45);
    const tY1 = bobY + Math.round(tailLift * 0.78);
    drawVRect(ctx, 37, 24 + tY0, 7, 7, hullTones, { far: true, rimTop: true });
    drawVRect(ctx, 42, 25 + tY1, 6, 5, hullTones, { rimTop: true });
    px(ctx, 40, 26 + tY0, 5, 2, solarD);

    // 4 gai Thagomizer phát sáng vàng-trắng (vung cao & lóe hồ quang sắc nét khi attack)
    const ty = Math.max(10, Math.min(34, 23 + bobY + tailLift));
    px(ctx, 43, ty - 5, 3, 6, solar);
    px(ctx, 44, ty - 5, 1, 4, whipPhase ? core : solar);
    px(ctx, 47, ty - 4, 3, 6, solar);
    px(ctx, 48, ty - 4, 1, 4, whipPhase ? core : solar);
    px(ctx, 45, ty + 3, 4, 4, solar);
    px(ctx, 48, ty + 1, 3, 4, whipPhase ? core : solar);
    if (whipPhase) {
      // Tia hồ quang sắc nét ngay đầu cụm gai đuôi khi quất Cleave (0% shadowBlur)
      px(ctx, 42, ty - 7, 3, 2, core);
      px(ctx, 47, ty - 6, 3, 2, core);
      px(ctx, 49, ty - 1, 2, 3, core);
    }

    // 4) Thân giáp vồng cao đặc trưng Stegosaurus (hông sau cao hơn vai trước)
    drawVEllipse(ctx, 27, 28 + bobY, 12, 7.5, hullTones, { rimTop: true });
    drawVRect(ctx, 20, 17 + bobY, 17, 6, hullTones, { rimTop: true });
    // Tấm giáp sườn & thanh tụ năng lượng vàng
    drawVRect(ctx, 21, 24 + bobY, 13, 6, hullTones, { far: true, rimTop: true });
    px(ctx, 22, 25 + bobY, 11, 2, steel);
    px(ctx, 23, 28 + bobY, 9, 2, solar);
    px(ctx, 26, 28 + bobY, 4, 1, chargePhase ? core : solar);

    // 5) HÀNG VÂY LƯNG TỤ ĐIỆN LỤC GIÁC GẦN (+15% ĐIỂM NHẤN RỰC SÁNG)
    // Tấm cổ
    drawVRect(ctx, 13, 17 + bobY, 5, 7, hullTones, { rimTop: true });
    px(ctx, 14, 18 + bobY, 3, 5, solar);
    // Tấm vai
    drawVRect(ctx, 18, 11 + bobY, 6, 10, hullTones, { rimTop: true });
    px(ctx, 19, 12 + bobY, 4, 8, solar);
    px(ctx, 20, 13 + bobY, 2, 5, flash);
    // Tấm đỉnh lưng lớn nhất
    drawVRect(ctx, 25, 6 + bobY, 7, 13, hullTones, { rimTop: true });
    px(ctx, 26, 7 + bobY, 5, 11, solar);
    px(ctx, 27, 9 + bobY, 3, 6, core);
    // Tấm hông sau
    drawVRect(ctx, 33, 11 + bobY, 6, 10, hullTones, { rimTop: true });
    px(ctx, 34, 12 + bobY, 4, 8, solar);
    px(ctx, 35, 13 + bobY, 2, 5, flash);

    // 6) Chân piston bên gần (sau cao uy nghi & trước chắc chắn — có trục piston vàng & móng thép)
    drawVRect(ctx, 31 + strideA, 29 + bobY, 7, 18, hullTones, { rimTop: true });
    px(ctx, 32 + strideA, 30 + bobY, 5, 4, steel);
    px(ctx, 34 + strideA, 36 + bobY, 2, 6, solarD);
    px(ctx, 30 + strideA, 45 + bobY, 8, 3, hullTones.deep);

    drawVRect(ctx, 17 + strideB, 33 + bobY, 6, 14, hullTones, { rimTop: true });
    px(ctx, 18 + strideB, 34 + bobY, 4, 3, steel);
    px(ctx, 19 + strideB, 38 + bobY, 2, 4, solarD);
    px(ctx, 16 + strideB, 45 + bobY, 7, 3, hullTones.deep);

    // 7) Cổ bọc giáp & Đầu cơ khí thuôn hướng TRÁI (giữ x >= 2 để an toàn outline 1px)
    const hy = bobY + headDrop;
    drawVRect(ctx, 10, 24 + hy, 7, 8, hullTones, { far: true, rimTop: true });
    px(ctx, 11, 25 + hy, 5, 3, steel);
    drawVRect(ctx, 4, 25 + hy, 8, 8, hullTones, { rimTop: true });

    // Kính visor vàng-lam sắc nét + phản quang 1px
    px(ctx, 5, 27 + hy, 5, 2, hullTones.deep);
    px(ctx, 5, 27 + hy, 3, isScan ? 1 : 2, solar);
    px(ctx, 6, 27 + hy, 1, 1, core);
    px(ctx, 9, 27 + hy, 2, 1, chargePhase ? core : sensor);

    // Mỏ cơ khí phía trước
    drawVRect(ctx, 2, 28 + hy, 4, 4, hullTones, { rimTop: false });
    px(ctx, 2, 30 + hy, 3, 2, steel);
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

  const MECHA_STEGO_MODEL = {
    id: 'mecha_stego',
    name: 'Mecha-Stego',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 78,
    displayH: 78,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Mecha Tank lưng vây cao, bán kính chạm rộng ~25%)
    touchRadius: 48,

    // Tỷ lệ cắt Z-Order 4 hướng (hàng vây tụ điện + đầu đè mũi yên hướng down, đuôi 4 gai Thagomizer đè lưng người cưỡi hướng up)
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.42,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -29 },
      up:    { x: 0,   y: -38 },
      left:  { x: -26, y: -27 },
      right: { x: 26,  y: -27 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: -1, y: -27 },
      right: { x: 1,  y: -27 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: -1, y: -27 },
      right: { x: 1,  y: -27 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -19 },
      up:    { x: 0,   y: -39 },
      left:  { x: -33, y: -23 },
      right: { x: 33,  y: -23 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / năng lượng từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -42 },
      left:  { x: -36, y: -23 },
      right: { x: 36,  y: -23 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isScan = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isSide = dir === 'left' || dir === 'right';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: isScan,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isScan ? 1 : ((isWalkA || isWalkB) ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: isWalkA ? (isSide ? -3 : -2) : isWalkB ? (isSide ? 3 : 2) : (isAtk && isSide ? -2 : 0),
        legB: isWalkA ? (isSide ? 3 : 2) : isWalkB ? (isSide ? -3 : -2) : (isAtk && isSide ? 2 : 0),
        tailSeg0: isWalkA ? -1 : isWalkB ? 1 : 0,
        tailSeg1: isWalkA ? -1 : isWalkB ? 1 : 0
      };
      renderMechaStegoPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với 2 hàng vây tụ điện, 4 chân piston & quất đuôi Thagomizer hồ quang 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const isSide = tf.dir === 'left' || tf.dir === 'right';
      const l0 = limbs[0] || { x: 0, y: 0 };
      const l1 = limbs[1] || { x: -l0.x, y: -l0.y };
      const t0 = tailSegs[0] || { dx: 0, dy: 0 };
      const t1 = tailSegs[1] || { dx: t0.dx, dy: t0.dy };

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
        legA: isSide ? (l0.x * 1.6) : (l0.y * 1.4),
        legB: isSide ? (l1.x * 1.6) : (l1.y * 1.4),
        tailSeg0: isSide ? (t0.dy * 1.1) : (t0.dx * 1.1),
        tailSeg1: isSide ? (t1.dy * 1.2) : (t1.dx * 1.2)
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderMechaStegoPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[MECHA_STEGO_MODEL.id] = MECHA_STEGO_MODEL;
})();



