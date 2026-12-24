/**
 * Đường dẫn lưu file: data/models/model_coelacanth.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #22 (Đợt 5 — Đỉnh Cao & Thủy Sinh)
 * Loài: Cá Vây Tay (id: 'coelacanth') — Hệ Nước | Tier 1 (Hóa Thạch Sống ⚥, Thịt Cá & Dầu Cổ Đại)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 40x40 siêu nhẹ cho đàn cá, weightClass 'light',
 *   limbCount 4 (2 cặp vây tay chèo nước), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 40x40 tái sử dụng.
 * - Giải phẫu đặc trưng: Đuôi 3 thùy cổ đại (tri-lobed tail) xòe rộng (+15% điểm nhấn) viền tia xanh băng (#b8f2ff),
 *   2 cặp vây tay có cuống thịt (lobe-fins, vây xa tối hơn 20%), thân vảy giáp xanh lam biển sâu (#3b9eb5)
 *   3 sắc độ thể tích lấm tấm đốm trắng cổ đại sắc nét, khe mang hô hấp và mắt biển sâu phản quang 1px.
 * - Chuyển động sinh học: Uốn lượn đuôi 3 thùy lệch pha 2 đốt, 2 cặp vây tay chèo nhịp nhàng bám dòng nước,
 *   nhịp thở khe mang, chớp mắt & liếc đầu (glance), đòn ĐỚP NƯỚC & BỌT KHÍ 3 pha (Anticipation -> Strike -> Recoil),
 *   hitFlash, KO (lật ngửa bụng sáng nổi ngang mặt nước) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (34px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 40x40 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 40;
  const CELL_H = 40;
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
   * Dựng hình giải phẫu Cá Vây Tay HD Pixel Art 2.5D vào cell 40x40
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderCoelacanthPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const scaleTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const finBase = pal.accent || '#b8f2ff';
    const finDark = pal.accentDark || farColor(finBase, 0.24);
    const finTones = {
      base: finBase,
      midShadow: finDark,
      deep: farColor(finDark, 0.20),
      rimHighlight: '#ffffff',
      farBase: farColor(finBase, 0.20),
      farMidShadow: farColor(finDark, 0.20),
      farRim: '#d4e8ed'
    };

    const belly = pal.belly || '#cce6ed';
    const gleam = '#ffffff';
    const mouthIn = '#283d52';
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
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const fin0 = pose.fin0 || { x: 0, y: 0 };
    const fin1 = pose.fin1 || { x: 0, y: 0 };

    const snapPhase = isAtk && str > 0.20;

    const drawElemSpot = (sx, sy) => {
      if (!elemId) {
        px(ctx, sx, sy, 2, 2, finBase);
        return;
      }
      const c = elemId === 'fire' ? '#ffb347'
        : elemId === 'ice' ? '#d9fbff'
        : elemId === 'electric' ? '#fff380'
        : elemId === 'shadow' ? '#cf8cff'
        : finBase;
      px(ctx, sx, sy, 2, 2, c);
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Cá lật ngửa bụng sáng nổi ngang mặt nước, vây tay rũ xuống, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi 3 thùy rũ ngang bên trái
      drawVRect(ctx, 2, 18, 6, 4, finTones, { rimTop: true });
      drawVRect(ctx, 3, 22, 5, 4, finTones, { far: true, rimTop: false });
      drawVRect(ctx, 4, 15, 5, 3, finTones, { far: true, rimTop: false });

      // Thân cá lật ngửa (bụng sáng quay lên trên, lưng sẫm ở dưới)
      drawVEllipse(ctx, 19, 20, 11, 6, scaleTones, { rimTop: false });
      px(ctx, 11, 14, 16, 4, belly); // Bụng ngửa lên trên!
      px(ctx, 11, 24, 15, 3, scaleTones.midShadow);
      // Đốm cổ đại đặc trưng
      px(ctx, 13, 20, 2, 2, finBase);
      px(ctx, 19, 21, 2, 2, finBase);
      px(ctx, 24, 19, 2, 2, finBase);

      // Vây lưng rũ xuống dưới & vây tay buông lỏng
      drawVRect(ctx, 14, 26, 5, 3, finTones, { far: true, rimTop: false });
      drawVRect(ctx, 22, 26, 4, 3, finTones, { far: true, rimTop: false });
      px(ctx, 21, 13, 4, 3, scaleTones.midShadow);

      // Đầu & mang cá bên phải (lật ngửa)
      drawVRect(ctx, 28, 16, 9, 9, scaleTones, { rimTop: false });
      px(ctx, 29, 17, 2, 7, scaleTones.deep); // Khe mang
      px(ctx, 35, 18, 3, 3, mouthIn);         // Miệng hé

      // Mắt nhắm chữ > rõ nét
      px(ctx, 31, 20, 2, 1, '#12141c');
      px(ctx, 33, 21, 1, 1, '#12141c');
      px(ctx, 31, 22, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.65 - str * 0.8 + ant * 0.6);
      const lungeY = Math.round(str * 2.4 - ant * 1.0 + rec * 0.5);
      const finRow = Math.round(fin0.y * 0.9 + fin0.x * 0.4);
      const tailSway = Math.round(t1.dx * 0.85);
      const headX = Math.round(glanceX * 0.9);
      const headY = Math.round(bobY + lungeY + glanceY * 0.6);

      // Đuôi 3 thùy xòe lấp ló phía trên lưng (tối hơn 20% vì ở xa)
      drawVRect(ctx, 18 + tailSway, 5 + bobY, 4, 7, finTones, { far: true, rimTop: false });
      drawVRect(ctx, 16 + tailSway, 8 + bobY, 8, 4, finTones, { far: true, rimTop: false });

      // Cặp vây tay có cuống thịt (lobe-fins) xòe 2 bên chèo nước!
      const flare = snapPhase ? 2 : 0;
      drawVRect(ctx, 6 - flare, 17 + bobY + finRow, 7 + flare, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 5 - flare, 19 + bobY + finRow, 5, 4, finTones, { rimTop: true });
      drawVRect(ctx, 27, 17 + bobY - finRow, 7 + flare, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 30 + flare, 19 + bobY - finRow, 5, 4, finTones, { rimTop: true });

      // Vây lưng dựng chính giữa đỉnh
      drawVRect(ctx, 18, 9 + bobY - (snapPhase ? 1 : 0), 4, 6 + (snapPhase ? 1 : 0), finTones, { rimTop: true });
      px(ctx, 19, 10 + bobY, 2, 4, gleam);

      // Thân cá tròn chắc & đầu giáp cổ đại 3 sắc độ thể tích
      drawVEllipse(ctx, 20 + headX, 21 + headY, 8, 8, scaleTones, { rimTop: true });
      px(ctx, 15 + headX, 25 + headY, 10, 4, belly);
      drawElemSpot(14 + headX, 16 + headY);
      drawElemSpot(24 + headX, 16 + headY);

      // Đôi mắt biển sâu to sáng + 1px specular glint
      if (isBlink) {
        px(ctx, 13 + headX, 20 + headY, 3, 1, pal.eye);
        px(ctx, 24 + headX, 20 + headY, 3, 1, pal.eye);
      } else {
        px(ctx, 13 + headX, 19 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 14 + headX, 20 + headY, 2, 2, pal.eye);
        px(ctx, 14 + headX, 19 + headY, 1, 1, '#ffffff');
        px(ctx, 24 + headX, 19 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 24 + headX, 20 + headY, 2, 2, pal.eye);
        px(ctx, 25 + headX, 19 + headY, 1, 1, '#ffffff');
      }

      // Miệng rộng & bọt khí khi đớp
      if (snapPhase) {
        px(ctx, 16 + headX, 23 + headY, 8, 5, mouthIn);
        px(ctx, 17 + headX, 29 + headY, 2, 2, gleam);
        px(ctx, 22 + headX, 30 + headY, 2, 2, finBase);
      } else {
        px(ctx, 16 + headX, 24 + headY, 8, 2, scaleTones.deep);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.65 - str * 0.8 + ant * 0.5);
      const tailWag0 = Math.round(t0.dx * 1.1);
      const tailWag1 = Math.round(t1.dx * 1.6);
      const finRow = Math.round(fin0.y * 0.8);
      const flare = snapPhase ? 2 : 0;

      // Cặp vây tay chèo 2 bên
      drawVRect(ctx, 6 - flare, 15 + bobY - finRow, 7 + flare, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 5 - flare, 17 + bobY - finRow, 5, 4, finTones, { rimTop: true });
      drawVRect(ctx, 27, 15 + bobY + finRow, 7 + flare, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 30 + flare, 17 + bobY + finRow, 5, 4, finTones, { rimTop: true });

      // Đầu & thân trên nhìn từ phía sau
      drawVEllipse(ctx, 20, 16 + bobY, 7, 9, scaleTones, { rimTop: true });
      drawElemSpot(14, 13 + bobY);
      drawElemSpot(24, 13 + bobY);
      drawElemSpot(15, 19 + bobY);
      drawElemSpot(23, 19 + bobY);

      // Vây lưng chính giữa
      drawVRect(ctx, 19, 13 + bobY, 2, 8, finTones, { rimTop: true });

      // Đuôi 3 thùy cổ đại vẩy lệch pha 2 đốt phía dưới
      drawVRect(ctx, 16 + tailWag0, 24 + bobY, 8, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 14 + tailWag1, 28 + bobY, 12, 5, finTones, { rimTop: true });
      px(ctx, 18 + tailWag1, 31 + bobY, 4, 4, gleam); // Thùy giữa nhô dài đặc trưng!
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.65 - str * 0.8 + ant * 0.6);
    const atkX = Math.round(str * 3.0 - ant * 1.2 + rec * 0.6);
    const swimWag0 = Math.round(t0.dy * 0.85);
    const swimWag1 = Math.round(t1.dy * 1.3 + (snapPhase ? -1.5 : 0));
    const finRowA = Math.round(fin0.y * 0.8);
    const finRowB = Math.round(fin1.y * 0.8);
    const flare = snapPhase ? 2 : 0;

    // 4a. CẶP VÂY TAY BÊN XA (tối hơn 20% tạo chiều sâu 2.5D dưới bụng)
    drawVRect(ctx, 15, 25 + bobY - finRowB, 4, 3, finTones, { far: true, rimTop: false });
    drawVRect(ctx, 24, 24 + bobY - finRowA, 5, 4, finTones, { far: true, rimTop: false });

    // 4b. ĐUÔI 3 THÙY CỔ ĐẠI (TRI-LOBED TAIL — +15% ĐIỂM NHẤN LỆCH PHA 2 ĐỐT!)
    drawVRect(ctx, 8, 17 + bobY + swimWag0 * 0.4, 5, 7, scaleTones, { rimTop: true });
    // Thùy trên & thùy dưới xòe quạt
    drawVRect(ctx, 3, 12 + bobY + swimWag1 * 0.65, 7, 5, finTones, { rimTop: true });
    px(ctx, 5, 13 + bobY + swimWag1 * 0.65, 4, 3, finDark);
    drawVRect(ctx, 3, 24 + bobY - swimWag1 * 0.45, 7, 5, finTones, { rimTop: false });
    px(ctx, 5, 25 + bobY - swimWag1 * 0.45, 4, 3, finDark);
    // Thùy giữa nhô dài đặc trưng hóa thạch sống Coelacanth!
    drawVRect(ctx, 1, 18 + bobY + swimWag1 * 0.5, 8, 5, finTones, { rimTop: true });
    px(ctx, 1, 19 + bobY + swimWag1 * 0.5, 5, 3, gleam);

    // 4c. 2 VÂY LƯNG CỔ ĐẠI (vây trước gai dựng + vây sau có cuống thịt)
    drawVRect(ctx, 19, 9 + bobY - flare, 6, 5 + flare, finTones, { rimTop: true });
    px(ctx, 20, 10 + bobY - flare, 4, 3, finDark);
    drawVRect(ctx, 12, 11 + bobY, 5, 4, finTones, { rimTop: true });
    px(ctx, 13, 12 + bobY, 3, 3, scaleTones.midShadow);

    // 4d. THÂN CÁ VẢY GIÁP DÀY KHỎE 3 SẮC ĐỘ THỂ TÍCH + ĐỐM TRẮNG CỔ ĐẠI + BỤNG ÁNH BẠC
    drawVEllipse(ctx, 20, 20 + bobY, 10, 7, scaleTones, { rimTop: true });
    px(ctx, 14, 24 + bobY, 14, 4, belly);
    drawElemSpot(14, 17 + bobY);
    px(ctx, 19, 16 + bobY, 2, 2, gleam);
    drawElemSpot(23, 19 + bobY);
    drawElemSpot(17, 21 + bobY);

    // 4e. CẶP VÂY TAY BÊN GẦN CÓ CUỐNG THỊT (LOBE-FINS) CHÈO NHỊP NHÀNG!
    drawVRect(ctx, 13, 26 + bobY + finRowB, 4, 3, scaleTones, { rimTop: false });
    drawVRect(ctx, 11, 28 + bobY + finRowB, 5, 3, finTones, { rimTop: true });

    drawVRect(ctx, 22, 25 + bobY + finRowA, 5, 4, scaleTones, { rimTop: true });
    drawVRect(ctx, 20, 28 + bobY + finRowA, 6, 3, finTones, { rimTop: true });

    // 4f. ĐẦU GIÁP CỔ ĐẠI & KHE MANG HÔ HẤP BÊN PHẢI
    const hx = Math.round(27 + atkX + glanceX * 0.5);
    const hy = Math.round(15 + bobY + glanceY * 0.5);
    drawVRect(ctx, hx, hy, 10, 11, scaleTones, { rimTop: true });
    // Đường khe mang co giãn nhẹ theo nhịp thở
    const gillW = breathY > 0.25 ? 3 : 2;
    px(ctx, hx, hy + 1, gillW, 9, scaleTones.deep);

    // Mắt biển sâu sáng rõ + 1px specular glint
    if (isBlink) {
      px(ctx, hx + 4, hy + 3, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 4, hy + 2, 3, 3, pal.eyeWhite);
      px(ctx, hx + 5, hy + 3, 2, 2, pal.eye);
      px(ctx, hx + 5, hy + 2, 1, 1, '#ffffff');
    }

    // Miệng đớp nước & bọt khí khi Strike
    if (snapPhase) {
      px(ctx, hx + 7, hy + 6, 4, 4, mouthIn);
      px(ctx, hx + 6, hy + 10, 5, 2, scaleTones.midShadow);
      px(ctx, hx + 11, hy + 4, 2, 2, gleam);
      px(ctx, hx + 10, hy + 8, 2, 2, finBase);
    } else {
      px(ctx, hx + 6, hy + 7, 4, 2, scaleTones.deep);
    }
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 40x40 tái sử dụng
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

  const COELACANTH_MODEL = {
    id: 'coelacanth',
    name: 'Cá Vây Tay',
    habitat: 'water',
    weightClass: 'light',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 54,
    displayH: 54,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 1 hệ nước bơi linh hoạt, bán kính chạm rộng ~25%)
    touchRadius: 34,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.40,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -22 },
      up:    { x: 0,   y: -25 },
      left:  { x: -15, y: -22 },
      right: { x: 15,  y: -22 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -20 },
      up:    { x: 0,  y: -20 },
      left:  { x: 1,  y: -20 },
      right: { x: -1, y: -20 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -20 },
      up:    { x: 0,  y: -20 },
      left:  { x: 1,  y: -20 },
      right: { x: -1, y: -20 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -14 },
      up:    { x: 0,   y: -27 },
      left:  { x: -21, y: -20 },
      right: { x: 21,  y: -20 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn tia nước / chiêu nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -28 },
      left:  { x: -23, y: -20 },
      right: { x: 23,  y: -20 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isSwimA || isSwimB) ? -1 : (isBlink ? 0.8 : 0),
        glanceX: 0,
        glanceY: 0,
        tail0: { dx: isSwimA ? -1.0 : isSwimB ? 1.0 : (isBlink ? 0.6 : 0), dy: isSwimA ? -1.0 : isSwimB ? 1.0 : 0 },
        tail1: { dx: isSwimA ? -1.5 : isSwimB ? 1.5 : (isBlink ? 0.8 : 0), dy: isSwimA ? -1.6 : isSwimB ? 1.6 : 0 },
        fin0: { x: 0, y: isSwimA ? -1.5 : isSwimB ? 1.5 : 0 },
        fin1: { x: 0, y: isSwimB ? 1.2 : isSwimA ? -0.5 : 0 }
      };
      renderCoelacanthPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với đuôi 3 thùy uốn lượn lệch pha, 2 cặp vây tay chèo nước & đớp bọt khí 3 pha (0% shadowBlur)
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
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 },
        fin0: limbs[0] || { x: 0, y: 0 },
        fin1: limbs[1] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderCoelacanthPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[COELACANTH_MODEL.id] = COELACANTH_MODEL;
})();



