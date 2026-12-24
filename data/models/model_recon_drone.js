/**
 * Đường dẫn lưu file: data/models/model_recon_drone.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #38 (Đợt 8 — Rồng Nguyên Tố & Quân Đoàn Cơ Khí Mecha)
 * Loài: Drone Trinh Sát (id: 'recon_drone') — Hệ Không | Tier 1 Mecha (⚙ Hack EMP, Bắn Đạn Năng Lượng RANGED)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 44x44 (Tier 1 Mecha trinh sát), weightClass 'light',
 *   limbCount 2 (cặp cụm động cơ phản lực VTOL), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 44x44 tái sử dụng.
 * - Giải phẫu đặc trưng: Thân giáp đa giác vát cạnh tàng hình màu thép titan xanh xám 3 sắc độ thể tích (#3e5d7a)
 *   có viền thép sáng (#9fb9d1), ống kính cảm biến Cyclops xanh neon cỡ lớn (#2ae8ff, +15% điểm nhấn) có phản quang 1px,
 *   cặp động cơ phản lực VTOL phun luồng ion xanh (cụm động cơ xa & ăng-ten xa tối hơn ~20% tạo chiều sâu 2.5D)
 *   và nòng pháo plasma gắn dưới bụng khớp tọa độ muzzleAnchor.
 * - Chuyển động cơ khí sống động: Nhịp bay lơ lửng VTOL (breath.ribShiftY), luồng ion phản lực co giãn theo nhịp đẩy
 *   (wingStroke), chế độ quét radar ngang khi blink (idle_b), đảo góc ống kính (glance), đòn KHAI HỎA PLASMA 3 pha
 *   (Anticipation: đèn khóa mục tiêu đỏ & nạp năng lượng đầu nòng -> Strike: giật lùi thân & chớp lửa đầu nòng khớp muzzleAnchor -> Recoil),
 *   hitFlash, KO (rơi nghiêng sập nguồn EMP, ống kính nứt tắt xám) & xác máy (isCorpse).
 * - Giữ trọn vẹn touchRadius (36px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Drone Trinh Sát (Recon Drone) HD Pixel Art 2.5D vào cell 44x44
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderReconDronePose(ctx, dir, pose, pal, shading) {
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
    const steel = '#9fb9d1';
    const core = '#ffffff';
    const alertRed = '#ff425e';

    const isKO = !!pose.isKO;
    const isScan = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const hoverY = Math.round(pose.breathY || 0);
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const thrustPulse = pose.thrustPulse || 0;

    const firePhase = isAtk && str > 0.18;
    const lockPhase = isAtk && (ant > 0.15 || firePhase);

    // ========= 1. TRẠNG THÁI SẬP NGUỒN EMP / HỎNG (KO_DOWN) =========
    // Rơi nghiêng sập nguồn trên đất, ống kính tắt xám nứt chéo, động cơ tắt lửa, ăng-ten gãy nghiêng
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Cánh động cơ phản lực nằm nghiêng tắt lửa (bên xa tối ~20%)
      drawVRect(ctx, 6, 28, 9, 6, hullTones, { far: true, rimTop: false });
      drawVRect(ctx, 29, 26, 9, 6, hullTones, { rimTop: true });

      // Thân giáp vát cạnh đổ nghiêng sát đất
      drawVRect(ctx, 11, 22, 22, 13, hullTones, { rimTop: true });
      px(ctx, 14, 21, 16, 2, hullTones.midShadow);
      px(ctx, 13, 33, 18, 3, hullTones.deep);

      // Ăng-ten gãy gập sang bên
      px(ctx, 13, 17, 2, 5, hullTones.midShadow);
      px(ctx, 10, 17, 4, 2, hullTones.deep);

      // Ống kính Cyclops tắt nguồn xám tối có đường nứt chéo
      px(ctx, 18, 25, 8, 6, '#1a2029');
      px(ctx, 19, 26, 6, 4, '#364152');
      px(ctx, 20, 27, 2, 1, '#12141c');
      px(ctx, 22, 28, 2, 1, '#12141c');

      // Nòng pháo gập tắt năng lượng
      px(ctx, 31, 31, 6, 3, hullTones.deep);
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const jetLen = Math.max(3, Math.min(7, Math.round(4.5 + thrustPulse * 2)));
      const recY = Math.round(ant * 1 - str * 2 + rec * 0.8);

      // Cặp ăng-ten radar trên nóc
      px(ctx, 15, 7 + hoverY + recY, 2, 6, hullTones.midShadow);
      px(ctx, 27, 7 + hoverY + recY, 2, 6, hullTones.midShadow);
      px(ctx, 15, 6 + hoverY + recY, 2, 2, lockPhase ? alertRed : neon);
      px(ctx, 27, 6 + hoverY + recY, 2, 2, lockPhase ? alertRed : neon);

      // CẶP CÁNH ĐỘNG CƠ PHẢN LỰC VTOL 2 BÊN + LUỒNG ION XANH
      drawVRect(ctx, 4, 15 + hoverY + recY, 9, 8, hullTones, { far: true, rimTop: true });
      px(ctx, 5, 15 + hoverY + recY, 7, 2, steel);
      drawVRect(ctx, 31, 15 + hoverY + recY, 9, 8, hullTones, { far: true, rimTop: true });
      px(ctx, 32, 15 + hoverY + recY, 7, 2, steel);

      // Luồng phản lực ion sắc nét bên dưới 2 động cơ
      px(ctx, 6, 23 + hoverY + recY, 5, jetLen, neon);
      px(ctx, 7, 23 + hoverY + recY, 3, Math.max(2, jetLen - 2), core);
      px(ctx, 33, 23 + hoverY + recY, 5, jetLen, neon);
      px(ctx, 34, 23 + hoverY + recY, 3, Math.max(2, jetLen - 2), core);

      // Thân giáp đa giác vát cạnh sắc bén 2.5D
      drawVRect(ctx, 12, 12 + hoverY + recY, 20, 15, hullTones, { rimTop: true });
      px(ctx, 15, 10 + hoverY + recY, 14, 3, hullTones.rimHighlight);
      px(ctx, 16, 11 + hoverY + recY, 12, 2, steel);
      px(ctx, 14, 25 + hoverY + recY, 16, 3, hullTones.midShadow);

      // ỐNG KÍNH CẢM BIẾN CYCLOPS CỠ LỚN (+15% ĐIỂM NHẤN) + PHẢN QUANG 1PX
      const eyeGx = Math.round(glanceX * 0.8);
      const eyeGy = Math.round(glanceY * 0.5);
      px(ctx, 16, 15 + hoverY + recY, 12, 9, hullTones.deep);
      if (isScan) {
        // Chế độ quét ngang sắc nét khi idle_b / blink
        px(ctx, 17, 19 + hoverY + recY, 10, 2, neon);
        px(ctx, 20 + eyeGx, 19 + hoverY + recY, 4, 2, core);
      } else {
        px(ctx, 17, 16 + hoverY + recY, 10, 7, lockPhase ? alertRed : neon);
        px(ctx, 19 + eyeGx, 17 + hoverY + recY + eyeGy, 6, 5, neon);
        px(ctx, 20 + eyeGx, 18 + hoverY + recY + eyeGy, 3, 2, core);
        px(ctx, 18, 16 + hoverY + recY, 1, 1, core); // Specular 1px mặt kính
      }

      // NÒNG PHÁO PLASMA DƯỚI BỤNG KHỚP CHUẨN MUZZLEANCHOR
      px(ctx, 19, 27 + hoverY + recY, 6, 6, hullTones.deep);
      px(ctx, 20, 28 + hoverY + recY, 4, 5, hullTones.midShadow);
      px(ctx, 21, 31 + hoverY + recY, 2, 2, lockPhase ? alertRed : neon);
      if (firePhase) {
        // Chớp lóe đầu nòng laser sắc nét
        px(ctx, 19, 32 + hoverY + recY, 6, 5, neon);
        px(ctx, 21, 33 + hoverY + recY, 2, 3, core);
      } else if (lockPhase) {
        px(ctx, 20, 32 + hoverY + recY, 4, 2, neon);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const jetLen = Math.max(3, Math.min(7, Math.round(4.5 + thrustPulse * 2)));
      const recY = Math.round(-ant * 1 + str * 2 - rec * 0.8);

      // Ăng-ten radar & nòng pháo nhô nhẹ phía trên
      px(ctx, 15, 7 + hoverY + recY, 2, 6, hullTones.midShadow);
      px(ctx, 27, 7 + hoverY + recY, 2, 6, hullTones.midShadow);
      px(ctx, 20, 8 + hoverY + recY, 4, 4, hullTones.deep);
      if (firePhase) {
        px(ctx, 19, 4 + hoverY + recY, 6, 5, neon);
        px(ctx, 21, 5 + hoverY + recY, 2, 3, core);
      }

      // Cặp cánh động cơ VTOL 2 bên + luồng phản lực ion
      drawVRect(ctx, 4, 15 + hoverY + recY, 9, 8, hullTones, { far: true, rimTop: true });
      drawVRect(ctx, 31, 15 + hoverY + recY, 9, 8, hullTones, { far: true, rimTop: true });
      px(ctx, 6, 23 + hoverY + recY, 5, jetLen, neon);
      px(ctx, 7, 23 + hoverY + recY, 3, Math.max(2, jetLen - 2), core);
      px(ctx, 33, 23 + hoverY + recY, 5, jetLen, neon);
      px(ctx, 34, 23 + hoverY + recY, 3, Math.max(2, jetLen - 2), core);

      // Lưng giáp thép 2.5D & lõi lò phản ứng năng lượng sau lưng
      drawVRect(ctx, 12, 12 + hoverY + recY, 20, 16, hullTones, { rimTop: true });
      px(ctx, 15, 11 + hoverY + recY, 14, 3, steel);
      px(ctx, 17, 16 + hoverY + recY, 10, 8, hullTones.deep);
      px(ctx, 19, 18 + hoverY + recY, 6, 4, neon);
      px(ctx, 21, 19 + hoverY + recY, 2, 2, core);
      px(ctx, 14, 26 + hoverY + recY, 16, 2, neonD);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const jetLen = Math.max(4, Math.min(8, Math.round(5.5 + thrustPulse * 2)));
    const recoilX = Math.round(ant * 1 - str * 2.5 + rec * 0.8);

    // 1) Cụm động cơ VTOL bên xa & ăng-ten bên xa (tối hơn ~20% tạo chiều sâu 2.5D)
    drawVRect(ctx, 18 + recoilX, 15 + hoverY, 8, 6, hullTones, { far: true, rimTop: false });
    px(ctx, 17 + recoilX, 9 + hoverY, 2, 5, hullTones.farBase);

    // 2) Luồng đẩy phản lực sau đuôi bên trái
    px(ctx, 11 - jetLen + recoilX, 17 + hoverY, jetLen + 2, 6, neon);
    px(ctx, 13 - jetLen + recoilX, 19 + hoverY, Math.max(2, jetLen - 2), 2, core);

    // 3) Ăng-ten radar nghiêng khí động học bên gần trên nóc
    px(ctx, 14 + recoilX, 8 + hoverY, 2, 6, hullTones.midShadow);
    px(ctx, 12 + recoilX, 7 + hoverY, 3, 2, lockPhase ? alertRed : neon);

    // 4) Thân giáp khí động học 2.5D vát nhọn về phía trước
    drawVEllipse(ctx, 21 + recoilX, 20 + hoverY, 10.5, 7, hullTones, { rimTop: true });
    px(ctx, 14 + recoilX, 11 + hoverY, 15, 3, hullTones.rimHighlight);
    px(ctx, 16 + recoilX, 12 + hoverY, 12, 2, steel);
    px(ctx, 12 + recoilX, 24 + hoverY, 18, 3, hullTones.midShadow);

    // 5) Cụm động cơ phản lực VTOL bên gần + vệt ion đẩy xuống
    drawVRect(ctx, 16 + recoilX, 18 + hoverY, 9, 7, hullTones, { rimTop: true });
    px(ctx, 17 + recoilX, 19 + hoverY, 7, 2, steel);
    px(ctx, 18 + recoilX, 25 + hoverY, 5, Math.max(3, jetLen - 1), neon);
    px(ctx, 19 + recoilX, 25 + hoverY, 3, 2, core);

    // 6) ỐNG KÍNH CYCLOPS MẶT TRƯỚC BÊN PHẢI (+15% ĐIỂM NHẤN) + PHẢN QUANG 1PX
    const eyeGy = Math.round(glanceY * 0.5);
    px(ctx, 27 + recoilX, 15 + hoverY, 7, 9, hullTones.deep);
    if (isScan) {
      px(ctx, 29 + recoilX, 19 + hoverY, 5, 2, neon);
      px(ctx, 31 + recoilX, 19 + hoverY, 3, 2, core);
    } else {
      px(ctx, 29 + recoilX, 16 + hoverY, 5, 7, lockPhase ? alertRed : neon);
      px(ctx, 30 + recoilX, 17 + hoverY + eyeGy, 4, 5, neon);
      px(ctx, 32 + recoilX, 18 + hoverY + eyeGy, 2, 2, core);
      px(ctx, 30 + recoilX, 16 + hoverY, 1, 1, core);
    }

    // 7) NÒNG PHÁO PLASMA DƯỚI BỤNG VƯƠN VỀ PHÍA PHẢI KHỚP MUZZLEANCHOR
    px(ctx, 25 + recoilX, 25 + hoverY, 11, 5, hullTones.deep);
    px(ctx, 26 + recoilX, 26 + hoverY, 9, 2, steel);
    px(ctx, 34 + recoilX, 26 + hoverY, 3, 3, lockPhase ? alertRed : neon);

    if (firePhase) {
      // Chớp lửa đầu nòng laser trắng-lam sắc nét ngay tại muzzleAnchor
      px(ctx, 36 + recoilX, 24 + hoverY, 7, 7, neon);
      px(ctx, 38 + recoilX, 26 + hoverY, 5, 3, core);
    } else if (lockPhase) {
      px(ctx, 36 + recoilX, 26 + hoverY, 3, 3, neon);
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

  const RECON_DRONE_MODEL = {
    id: 'recon_drone',
    name: 'Drone Trinh Sát',
    habitat: 'air',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 58,
    displayH: 58,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 1 Drone cơ động, bán kính chạm rộng ~25%)
    touchRadius: 36,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.36,
    tailOverlayRatio: 0.32,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -31 },
      up:    { x: 0,   y: -31 },
      left:  { x: -13, y: -28 },
      right: { x: 13,  y: -28 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 0,  y: -27 },
      right: { x: 0,  y: -27 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 0,  y: -27 },
      right: { x: 0,  y: -27 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -32 },
      left:  { x: -20, y: -20 },
      right: { x: 20,  y: -20 }
    },
    // Khai báo muzzleAnchor chính xác ngay đầu nòng pháo plasma dưới bụng cho game.js
    muzzleAnchor: {
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -34 },
      left:  { x: -24, y: -19 },
      right: { x: 24,  y: -19 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isScan = frameName === 'idle_b';
      const isBoostA = frameName === 'walk_a';
      const isBoostB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: isScan,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isBoostA ? -2 : isBoostB ? 1 : (isScan ? 1 : 0),
        glanceX: 0,
        glanceY: 0,
        thrustPulse: isBoostA ? 1 : isBoostB ? -0.8 : 0
      };
      renderReconDronePose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với nhịp bay lơ lửng VTOL, luồng ion & khai hỏa plasma 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const thrust = (org.gait && typeof org.gait.wingStroke === 'number')
        ? org.gait.wingStroke
        : ((limbs[0] && limbs[0].y) ? limbs[0].y * 0.65 : 0);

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
        thrustPulse: thrust
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderReconDronePose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[RECON_DRONE_MODEL.id] = RECON_DRONE_MODEL;
})();



