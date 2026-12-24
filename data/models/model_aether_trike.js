/**
 * Đường dẫn lưu file: data/models/model_aether_trike.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #40 (Chốt Đợt 8 — Rồng Nguyên Tố & Quân Đoàn Cơ Khí Mecha)
 * Loài: Aether-Triceratops (id: 'aether_trike') — Hệ Cạn | Tier 3 Mecha (⚙ Hack EMP, Tank Khiên Vòm Aether & Húc 3 Sừng Plasma)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 52x52 (Tier 3 Mecha Tank), weightClass 'heavy',
 *   limbCount 4 (4 chân piston giáp hạng nặng), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 52x52 tái sử dụng.
 * - Giải phẫu đặc trưng: Khiên cổ cơ khí lục giác cỡ đại gắn 5 mắt phát khiên Aether xanh ngọc (#2ae8ff, +15% điểm nhấn),
 *   3 mũi sừng thép bọc lưỡi plasma phát sáng, lõi phát khiên vòm (domeShield) gắn lưng, kính visor chiến thuật có phản quang 1px,
 *   thân giáp titan xanh xám 3 sắc độ thể tích (#46617d) viền thép sáng (#a5bfd9), chân piston xa & sừng xa tối hơn ~20% tạo chiều sâu 2.5D.
 * - Chuyển động cơ khí sống động: Bước 4 chân piston hạng nặng bám đất (gait.limbs), đuôi phân đốt nhún lệch pha (tailSegments),
 *   nhịp thở lõi khiên vòm (breath.ribShiftY), quét kính visor khi blink (idle_b), đảo đầu (glance), đòn HÚC 3 SỪNG PLASMA 3 pha
 *   (Anticipation: gồng chân piston nạp lõi 5 mắt khiên -> Strike: hạ thấp khiên cổ lao húc 3 sừng lóe tia plasma khớp muzzleAnchor -> Recoil),
 *   hitFlash, KO (sập nguồn EMP đổ nghiêng tắt toàn bộ mắt khiên, sừng plasma & visor) & xác máy (isCorpse).
 * - Giữ trọn vẹn touchRadius (48px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi), mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Aether-Triceratops HD Pixel Art 2.5D vào cell 52x52
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderAetherTrikePose(ctx, dir, pose, pal, shading) {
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
    const neon = !elemId ? (pal.accent || '#2ae8ff')
      : elemId === 'fire' ? '#ff8b3d'
      : elemId === 'ice' ? '#7ef6ff'
      : elemId === 'electric' ? '#fff459'
      : elemId === 'shadow' ? '#cf7aff'
      : (pal.accent || '#2ae8ff');
    const neonD = !elemId ? (pal.accentDark || farColor(neon, 0.30)) : farColor(neon, 0.30);
    const neonFar = farColor(neon, 0.22);
    const steel = '#a5bfd9';
    const core = '#ffffff';
    const amber = '#ffaa2b';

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
    const tailShift = pose.tailShift || 0;

    const ramPhase = isAtk && str > 0.18;
    const chargePhase = isAtk && (ant > 0.15 || ramPhase);

    // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
    // Đổ nghiêng thân giáp nặng, tắt toàn bộ mắt khiên Aether, lưỡi sừng plasma & kính visor
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Đuôi giáp cơ khí duỗi bên trái
      drawVRect(ctx, 2, 35, 10, 5, hullTones, { far: true, rimTop: false });
      px(ctx, 4, 36, 6, 2, hullTones.midShadow);

      // Thân giáp nặng đổ nghiêng & bộ phát khiên vòm lưng tắt tối
      drawVRect(ctx, 10, 27, 25, 14, hullTones, { rimTop: true });
      drawVRect(ctx, 17, 24, 11, 4, hullTones, { far: true, rimTop: true });
      px(ctx, 19, 25, 7, 2, '#1f2b38');

      // 4 chân piston gập rũ (chân xa tối ~20%)
      drawVRect(ctx, 11, 40, 6, 7, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 18, 41, 6, 7, hullTones, { rimTop: true });
      drawVRect(ctx, 27, 40, 6, 7, hullTones, { rimTop: true });
      px(ctx, 28, 45, 5, 2, steel);

      // Khiên cổ lục giác nghiêng tắt mắt phát sáng
      drawVRect(ctx, 31, 21, 9, 17, hullTones, { rimTop: true });
      px(ctx, 33, 21, 2, 2, '#1c2633');
      px(ctx, 37, 23, 2, 2, '#1c2633');
      px(ctx, 37, 34, 2, 2, '#1c2633');

      // Đầu, kính visor tắt & 3 sừng thép tắt plasma bên phải
      drawVRect(ctx, 36, 28, 10, 10, hullTones, { rimTop: true });
      px(ctx, 39, 30, 4, 2, '#18212c');
      px(ctx, 43, 35, 4, 3, hullTones.deep);
      px(ctx, 43, 26, 7, 2, steel);
      px(ctx, 44, 29, 6, 2, '#3a4b5e');
      px(ctx, 46, 33, 4, 2, '#3a4b5e');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const atkDrop = Math.round(-ant * 1.5 + str * 3.2 - rec * 1);
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const headX = Math.round(glanceX * 0.9);

      // Thân sau 2.5D & mô-đun phát khiên vòm Aether trên lưng nhô lên sau khiên cổ
      drawVRect(ctx, 15, 19 + bobY, 22, 16, hullTones, { far: true, rimTop: true });
      drawVRect(ctx, 21, 13 + bobY, 10, 5, hullTones, { rimTop: true });
      px(ctx, 23, 14 + bobY, 6, 3, neon);
      px(ctx, 25, 14 + bobY, 2, 2, (chargePhase || isScan) ? core : neon);

      // 2 chân sau khuất hai bên (tối ~20%)
      drawVRect(ctx, 11, 32 + bobY - Math.round(lY * 0.5), 5, 12, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 36, 32 + bobY - Math.round(rY * 0.5), 5, 12, hullTones, { far: true, rimTop: false });

      // 2 chân trước piston hạng nặng có giáp gối & móng thép
      drawVRect(ctx, 13, 33 + bobY + lY, 7, 14, hullTones, { rimTop: true });
      px(ctx, 14, 34 + bobY + lY, 5, 3, steel);
      px(ctx, 15, 38 + bobY + lY, 2, 4, neonD);
      px(ctx, 13, 45 + bobY + lY, 7, 3, hullTones.deep);

      drawVRect(ctx, 32, 33 + bobY + rY, 7, 14, hullTones, { rimTop: true });
      px(ctx, 33, 34 + bobY + rY, 5, 3, steel);
      px(ctx, 35, 38 + bobY + rY, 2, 4, neonD);
      px(ctx, 32, 45 + bobY + rY, 7, 3, hullTones.deep);

      // Ngực giáp cơ khí + khe tản nhiệt lõi Aether
      drawVRect(ctx, 19, 32 + bobY, 14, 9, hullTones, { far: true, rimTop: false });
      px(ctx, 22, 34 + bobY, 8, 3, neonD);

      // KHIÊN CỔ LỤC GIÁC AETHER CỠ ĐẠI (+15% ĐIỂM NHẤN)
      const fy = 11 + bobY + atkDrop;
      drawVRect(ctx, 11 + headX, fy + 2, 30, 15, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 9 + headX, fy + 5, 34, 10, hullTones, { rimTop: true });
      drawVRect(ctx, 13 + headX, fy, 26, 17, hullTones, { rimTop: true });
      px(ctx, 13 + headX, fy + 4, 26, 10, hullTones.midShadow);
      px(ctx, 15 + headX, fy + 6, 4, 5, neonD);
      px(ctx, 33 + headX, fy + 6, 4, 5, neonD);
      px(ctx, 23 + headX, fy + 3, 6, 4, neon);
      px(ctx, 25 + headX, fy + 4, 2, 2, core);

      // 5 mắt phát khiên Aether viền đỉnh khiên cổ
      const nodeGlow = chargePhase ? core : neon;
      px(ctx, 9 + headX,  fy + 6, 3, 3, neon); px(ctx, 10 + headX, fy + 7, 1, 1, nodeGlow);
      px(ctx, 13 + headX, fy,     3, 3, neon); px(ctx, 14 + headX, fy + 1, 1, 1, nodeGlow);
      px(ctx, 24 + headX, fy - 2, 4, 3, neon); px(ctx, 25 + headX, fy - 1, 2, 1, core);
      px(ctx, 36 + headX, fy,     3, 3, neon); px(ctx, 37 + headX, fy + 1, 1, 1, nodeGlow);
      px(ctx, 40 + headX, fy + 6, 3, 3, neon); px(ctx, 41 + headX, fy + 7, 1, 1, nodeGlow);

      // Khối đầu bọc giáp & kính visor chiến thuật + phản quang 1px
      const hy = 21 + bobY + atkDrop + Math.round(glanceY * 0.4);
      drawVRect(ctx, 17 + headX, hy, 18, 13, hullTones, { rimTop: true });
      px(ctx, 19 + headX, hy, 14, 3, steel);
      px(ctx, 18 + headX, hy + 4, 16, 3, hullTones.deep);
      px(ctx, 19 + headX, hy + 5, 6, isScan ? 1 : 2, neon);
      px(ctx, 27 + headX, hy + 5, 6, isScan ? 1 : 2, neon);
      px(ctx, 21 + headX, hy + 5, 2, 1, core);
      px(ctx, 29 + headX, hy + 5, 2, 1, core);
      px(ctx, 25 + headX, hy + 2, 2, 2, chargePhase ? core : amber);

      // Mỏ cơ khí cứng cáp
      drawVRect(ctx, 21 + headX, hy + 10, 10, 7, hullTones, { rimTop: false });
      px(ctx, 23 + headX, hy + 15, 6, 2, steel);

      // 3 SỪNG PLASMA AETHER (2 sừng trán dài chĩa trước + 1 sừng mũi trung tâm)
      const hornExt = ramPhase ? 3 : 0;
      px(ctx, 13 + headX, hy + 1, 5, 4, steel);
      px(ctx, 11 + headX, hy + 4, 4, 7 + hornExt, neon);
      px(ctx, 12 + headX, hy + 5, 2, 5 + hornExt, core);

      px(ctx, 34 + headX, hy + 1, 5, 4, steel);
      px(ctx, 37 + headX, hy + 4, 4, 7 + hornExt, neon);
      px(ctx, 38 + headX, hy + 5, 2, 5 + hornExt, core);

      px(ctx, 24 + headX, hy + 7, 4, 4, steel);
      px(ctx, 25 + headX, hy + 10, 2, 6 + hornExt, neon);
      px(ctx, 25 + headX, hy + 13 + hornExt, 2, 2, core);

      if (ramPhase) {
        px(ctx, 10 + headX, hy + 14 + hornExt, 4, 2, core);
        px(ctx, 38 + headX, hy + 14 + hornExt, 4, 2, core);
        px(ctx, 24 + headX, hy + 17 + hornExt, 4, 2, core);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const atkLift = Math.round(ant * 1 - str * 2.5);
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const tSway = Math.round(tailShift);
      const headX = Math.round(glanceX * 0.9);

      // 2 đầu sừng plasma vươn ra hai bên phía trước
      px(ctx, 9 + headX,  12 + bobY + atkLift, 5, 3, neon);
      px(ctx, 10 + headX, 12 + bobY + atkLift, 2, 2, core);
      px(ctx, 38 + headX, 12 + bobY + atkLift, 5, 3, neon);
      px(ctx, 40 + headX, 12 + bobY + atkLift, 2, 2, core);

      // Mặt sau KHIÊN CỔ LỤC GIÁC AETHER
      const fy = 10 + bobY + atkLift;
      drawVRect(ctx, 11 + headX, fy + 2, 30, 14, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 13 + headX, fy, 26, 14, hullTones, { rimTop: true });
      px(ctx, 15 + headX, fy + 1, 22, 3, steel);
      px(ctx, 10 + headX, fy + 5, 3, 3, neon);
      px(ctx, 14 + headX, fy,     3, 3, neon);
      px(ctx, 24 + headX, fy - 2, 4, 3, neon); px(ctx, 25 + headX, fy - 1, 2, 1, core);
      px(ctx, 35 + headX, fy,     3, 3, neon);
      px(ctx, 39 + headX, fy + 5, 3, 3, neon);

      // 2 chân trước khuất phía trên (tối ~20%)
      drawVRect(ctx, 11, 27 + bobY - Math.round(lY * 0.5), 5, 11, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 36, 27 + bobY - Math.round(rY * 0.5), 5, 11, hullTones, { far: true, rimTop: false });

      // Thân giáp lưng rộng 2.5D + LÕI PHÁT KHIÊN VÒM AETHER TRUNG TÂM
      drawVRect(ctx, 14, 20 + bobY, 24, 18, hullTones, { rimTop: true });
      drawVRect(ctx, 20, 21 + bobY, 12, 10, hullTones, { far: true, rimTop: true });
      px(ctx, 21, 22 + bobY, 10, 8, steel);
      px(ctx, 22, 23 + bobY, 8, 6, neon);
      px(ctx, 24, 24 + bobY, 4, 4, (chargePhase || isScan) ? core : neon);

      // 2 chân sau piston hạng nặng
      drawVRect(ctx, 13, 33 + bobY + lY, 7, 13, hullTones, { rimTop: true });
      px(ctx, 14, 35 + bobY + lY, 4, 3, steel);
      px(ctx, 13, 44 + bobY + lY, 7, 3, hullTones.deep);

      drawVRect(ctx, 32, 33 + bobY + rY, 7, 13, hullTones, { rimTop: true });
      px(ctx, 34, 35 + bobY + rY, 4, 3, steel);
      px(ctx, 32, 44 + bobY + rY, 7, 3, hullTones.deep);

      // Đuôi cơ khí phân đốt ở chính giữa (đè lưng người cưỡi theo tailOverlayRatio)
      drawVRect(ctx, 23 + tSway, 35 + bobY, 6, 7, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 24 + tSway, 41 + bobY, 4, 6, hullTones, { rimTop: true });
      px(ctx, 25 + tSway, 42 + bobY, 2, 3, neon);
      return;
    }

    // ========= 4. HƯỚNG NGANG (LEFT NATIVE & RIGHT MIRRORED) =========
    if (dir === 'right') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const atkX = Math.round(ant * 1.5 - str * 2.2 + rec * 0.8);
    const atkY = Math.round(-ant * 1.2 + str * 2.4 - rec * 0.6);
    const strideA = Math.round(legA);
    const strideB = Math.round(legB);
    const tailWag = Math.round(tailShift);

    // 1) Chân piston bên xa (tối hơn ~20% tạo chiều sâu 2.5D rõ rệt)
    drawVRect(ctx, 33 + strideB, 33 + bobY, 6, 14, hullTones, { far: true, rimTop: false });
    px(ctx, 33 + strideB, 45 + bobY, 7, 2, '#1d2733');
    drawVRect(ctx, 21 + strideA, 34 + bobY, 6, 13, hullTones, { far: true, rimTop: false });
    px(ctx, 20 + strideA, 45 + bobY, 7, 2, '#1d2733');

    // 2) Đuôi giáp phân đốt gắn khe phát sáng Aether bên phải (giữ biên <= 50 cho outline 1px)
    drawVRect(ctx, 41, 26 + bobY + tailWag, 5, 6, hullTones, { far: true, rimTop: true });
    drawVRect(ctx, 45, 28 + bobY + tailWag, 4, 5, hullTones, { rimTop: true });
    px(ctx, 48, 30 + bobY + tailWag, 2, 3, steel);
    px(ctx, 43, 28 + bobY + tailWag, 3, 2, neon);

    // 3) Thân giáp chiến xa nặng nề 2.5D
    drawVEllipse(ctx, 31, 28 + bobY, 11.5, 8, hullTones, { rimTop: true });
    drawVRect(ctx, 26, 24 + bobY, 12, 7, hullTones, { far: true, rimTop: true });
    px(ctx, 27, 25 + bobY, 10, 2, steel);
    px(ctx, 28, 28 + bobY, 8, 2, neon);
    px(ctx, 30, 28 + bobY, 4, 1, chargePhase ? core : neon);

    // 4) MÔ-ĐUN PHÁT KHIÊN VÒM AETHER (domeShield) TRÊN LƯNG
    drawVRect(ctx, 26, 15 + bobY, 10, 6, hullTones, { rimTop: true });
    px(ctx, 27, 14 + bobY, 7, 3, steel);
    px(ctx, 28, 16 + bobY, 5, 3, neon);
    px(ctx, 29, 16 + bobY, 3, 2, (chargePhase || isScan) ? core : neon);

    // 5) Chân piston bên gần (sau & trước — có trục piston phát sáng & móng thép)
    drawVRect(ctx, 35 + strideA, 31 + bobY, 7, 16, hullTones, { rimTop: true });
    px(ctx, 36 + strideA, 32 + bobY, 5, 4, steel);
    px(ctx, 38 + strideA, 37 + bobY, 2, 5, neonD);
    px(ctx, 34 + strideA, 45 + bobY, 8, 3, hullTones.deep);

    drawVRect(ctx, 22 + strideB, 32 + bobY, 7, 15, hullTones, { rimTop: true });
    px(ctx, 23 + strideB, 33 + bobY, 5, 4, steel);
    px(ctx, 24 + strideB, 38 + bobY, 2, 4, neonD);
    px(ctx, 21 + strideB, 45 + bobY, 8, 3, hullTones.deep);

    // 6) KHIÊN CỔ LỤC GIÁC AETHER (+15% ĐIỂM NHẤN — dựng nghiêng uy nghi)
    const hx = atkX;
    const hy = bobY + atkY + Math.round(glanceY * 0.4);
    drawVRect(ctx, 17 + hx, 11 + hy, 9, 19, hullTones, { far: true, rimTop: true });
    drawVRect(ctx, 16 + hx, 13 + hy, 8, 15, hullTones, { rimTop: true });
    px(ctx, 18 + hx, 15 + hy, 3, 9, neonD);
    px(ctx, 19 + hx, 16 + hy, 2, 6, neon);

    const rimCore = chargePhase ? core : neon;
    px(ctx, 19 + hx, 9  + hy, 3, 3, neon); px(ctx, 20 + hx, 10 + hy, 1, 1, core);
    px(ctx, 23 + hx, 12 + hy, 3, 3, neon); px(ctx, 24 + hx, 13 + hy, 1, 1, rimCore);
    px(ctx, 24 + hx, 18 + hy, 3, 3, neon); px(ctx, 25 + hx, 19 + hy, 1, 1, rimCore);
    px(ctx, 23 + hx, 25 + hy, 3, 3, neon); px(ctx, 24 + hx, 26 + hy, 1, 1, rimCore);

    // 7) Đầu bọc giáp nặng, kính visor & mỏ cơ khí hướng TRÁI + phản quang 1px
    drawVRect(ctx, 9 + hx, 21 + hy, 11, 12, hullTones, { rimTop: true });
    px(ctx, 10 + hx, 21 + hy, 9, 3, steel);
    px(ctx, 11 + hx, 24 + hy, 6, 3, hullTones.deep);
    px(ctx, 11 + hx, 25 + hy, 5, isScan ? 1 : 2, neon);
    px(ctx, 12 + hx, 25 + hy, 2, 1, core);
    px(ctx, 12 + hx, 24 + hy, 1, 1, '#ffffff');
    px(ctx, 17 + hx, 23 + hy, 2, 2, chargePhase ? core : amber);

    drawVRect(ctx, 7 + hx, 27 + hy, 6, 6, hullTones, { rimTop: false });
    px(ctx, 7 + hx, 31 + hy, 4, 2, steel);

    // 8) 3 SỪNG PLASMA AETHER HƯỚNG TRÁI (giữ x >= 1 để không cắt outline 1px)
    // Sừng trán xa (tối hơn ~20%)
    px(ctx, 6 + hx, 17 + hy, 8, 2, neonD);
    px(ctx, 5 + hx, 17 + hy, 4, 2, neonFar);
    // Sừng trán gần (dài, sắc, bọc lưỡi plasma rực sáng)
    px(ctx, 12 + hx, 20 + hy, 5, 3, steel);
    px(ctx, 4 + hx, 19 + hy, 9, 3, neon);
    px(ctx, 3 + hx, 20 + hy, 6, 1, core);
    // Sừng mũi plasma
    px(ctx, 7 + hx, 24 + hy, 3, 3, steel);
    px(ctx, 5 + hx, 23 + hy, 3, 3, neon);
    px(ctx, 4 + hx, 23 + hy, 2, 1, core);

    if (ramPhase) {
      px(ctx, 1, 18 + hy, 3, 2, core);
      px(ctx, 1, 22 + hy, 3, 2, core);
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

  const AETHER_TRIKE_MODEL = {
    id: 'aether_trike',
    name: 'Aether-Triceratops',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 78,
    displayH: 78,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Mecha Tank thân lớn, bán kính chạm rộng ~25%)
    touchRadius: 48,

    // Tỷ lệ cắt Z-Order 4 hướng (khiên cổ lục giác đè mũi yên hướng down, đuôi cơ khí đè lưng người cưỡi hướng up)
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.34,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -38 },
      left:  { x: -22, y: -34 },
      right: { x: 22,  y: -34 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 3,  y: -27 },
      right: { x: -3, y: -27 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 3,  y: -27 },
      right: { x: -3, y: -27 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -21 },
      up:    { x: 0,   y: -33 },
      left:  { x: -31, y: -24 },
      right: { x: 31,  y: -24 }
    },
    // Khai báo muzzleAnchor căn sát cụm 3 đầu sừng plasma / miệng phóng năng lượng cho game.js
    muzzleAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -39 },
      left:  { x: -36, y: -24 },
      right: { x: 36,  y: -24 }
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
        tailShift: isWalkA ? -1 : isWalkB ? 1 : 0
      };
      renderAetherTrikePose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với 4 chân piston hạng nặng, khiên cổ Aether 5 mắt & húc 3 sừng plasma 3 pha (0% shadowBlur)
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
        tailShift: t0.dy * 1.2 + t0.dx * 0.4
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderAetherTrikePose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[AETHER_TRIKE_MODEL.id] = AETHER_TRIKE_MODEL;
})();



