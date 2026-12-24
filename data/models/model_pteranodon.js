/**
 * Đường dẫn lưu file: data/models/model_pteranodon.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #33 (Đợt 7 — Đại Dương Sâu & Thống Trị Bầu Trời)
 * Loài: Pteranodon (id: 'pteranodon') — Hệ Không | Tier 2 (Dực Long Lướt Gió, Thú Bay Trinh Sát Tốc Độ Cao)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 52x52 (Tier 2 Dực Long sải cánh rộng), weightClass 'medium',
 *   limbCount 2 (đôi cánh màng da dơi toàn biên độ), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 52x52 tái sử dụng.
 * - Giải phẫu đặc trưng: Đầu mũi tên khí động học với mào sọ vút ngược dài & mỏ giáo nhọn (+15% điểm nhấn) vàng nắng (#ffe18a),
 *   sải cánh màng da cam san hô cháy 3 sắc độ thể tích (#d96c45) có thanh xương ngón cánh & vuốt ngón nổi khối,
 *   cánh bên xa & chân thu gọn tối hơn ~20% tạo chiều sâu 2.5D bay lượn, phản quang mắt 1px.
 * - Chi tiết giới tính: Con Đực (♂) mào sọ vút ngược siêu dài rực rỡ + sải cánh rộng sắc cạnh hơn;
 *   Con Cái (♀) mào sọ ngắn thanh gọn, dáng bay lướt nhẹ nhàng.
 * - Chuyển động sinh học: Nhịp vỗ cánh lượn gió toàn biên độ (wingStroke: vươn cao -> lướt -> đập sâu),
 *   nhịp thở ngực (breath.ribShiftY), chớp mắt & đảo mắt (glance), đòn BỔ NHÀO MỎ GIÁO 3 pha
 *   (Anticipation: kéo cổ & gập cánh lấy đà -> Strike: khép cánh lao đâm mỏ giáo kèm vệt xé gió -> Recoil),
 *   hitFlash, KO (rơi nằm bệt gập cánh, mắt nhắm >) & xác thú (isCorpse).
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
   * Dựng hình giải phẫu Pteranodon HD Pixel Art 2.5D vào cell 52x52
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderPteranodonPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const wingTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const bellyTones = {
      base: pal.belly || '#f0c9a0',
      midShadow: farColor(pal.belly || '#f0c9a0', 0.18),
      deep: pal.dark,
      rimHighlight: '#fff5e6'
    };

    const goldBase = pal.accent || '#ffe18a';
    const goldDark = pal.accentDark || farColor(goldBase, 0.28);
    const goldTones = {
      base: goldBase,
      midShadow: goldDark,
      deep: farColor(goldDark, 0.22),
      rimHighlight: '#ffffff',
      farBase: farColor(goldBase, 0.20),
      farMidShadow: farColor(goldDark, 0.20),
      farRim: farColor('#ffffff', 0.20)
    };

    const elemId = pal.elemId || null;
    const windGleam = !elemId ? '#ffffff'
      : elemId === 'fire' ? '#ffe0a3'
      : elemId === 'ice' ? '#d9fbff'
      : elemId === 'electric' ? '#ffffb8'
      : elemId === 'shadow' ? '#ebd1ff'
      : '#ffffff';
    const claw = '#291f20';
    const mouthIn = '#6e1c2a';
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
    // wingPhase: -1 (vỗ cao lên đỉnh) -> 0 (lướt gió) -> +1 (đập sâu xuống)
    const wingPhase = Math.max(-1.15, Math.min(1.15, pose.wingPhase || 0));

    const divePhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Rơi nằm bệt nghiêng trên đất, đôi cánh da gập rũ phủ ngang, mỏ giáo dài nằm ngang, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Chân nhỏ & đuôi ngắn duỗi bệt bên trái
      drawVRect(ctx, 5, 31, 9, 4, wingTones, { far: true, rimTop: false });
      px(ctx, 4, 33, 4, 3, claw);

      // Thân & đôi cánh da gập rũ phủ kín lưng
      drawVEllipse(ctx, 20, 30, 10, 6, wingTones, { rimTop: true });
      drawVRect(ctx, 9, 28, 22, 7, wingTones, { far: true, rimTop: false }); // Màng cánh gập bệt
      drawVRect(ctx, 13, 27, 14, 2, goldTones, { rimTop: true }); // Viền xương cánh vàng

      // Cổ & đầu mũi tên gục sang phải + mào sọ vút ngược
      drawVRect(ctx, 27, 26, 6, 7, wingTones, { rimTop: true });
      const koCrest = isMale ? 10 : 6;
      drawVRect(ctx, 31 - koCrest, 22, koCrest + 2, 4, goldTones, { rimTop: true });
      drawVRect(ctx, 31, 24, 9, 8, wingTones, { rimTop: true });

      // Mỏ giáo dài nhọn nằm ngang bên phải
      drawVRect(ctx, 39, 26, 11, 4, goldTones, { rimTop: true });
      px(ctx, 41, 29, 7, 2, mouthIn);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 34, 26, 2, 1, '#12141c');
      px(ctx, 36, 27, 1, 1, '#12141c');
      px(ctx, 34, 28, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const wingY = Math.round(wingPhase * 7.5 - ant * 4 - str * 3 + rec * 2);
      const bobY = Math.round(breathY - wingPhase * 1.4);
      const span = isMale ? 2 : 0;
      const headX = Math.round(glanceX * 1.1);
      const diveY = Math.round(-ant * 2 + str * 3.5 - rec * 1);

      // SẢI CÁNH MÀNG DA DƠI RỘNG VỖ TOÀN BIÊN ĐỘ (+15% SILHOUETTE BAY)
      // Cánh trái
      drawVRect(ctx, 3 - span, 16 + bobY + wingY, 17 + span, 6, wingTones, { rimTop: true });
      drawVRect(ctx, 5 - span, 21 + bobY + Math.round(wingY * 0.7), 15 + span, 8, wingTones, { far: true, rimTop: false });
      px(ctx, 4 - span, 16 + bobY + wingY, 16 + span, 2, wingTones.rimHighlight); // Thanh xương cánh
      px(ctx, 10 - span, 26 + bobY + Math.round(wingY * 0.6), 8, 2, goldBase);
      px(ctx, 15 - span, 16 + bobY + wingY, 2, 2, claw); // Vuốt khớp cánh

      // Cánh phải
      drawVRect(ctx, 32, 16 + bobY + wingY, 17 + span, 6, wingTones, { rimTop: true });
      drawVRect(ctx, 32, 21 + bobY + Math.round(wingY * 0.7), 15 + span, 8, wingTones, { far: true, rimTop: false });
      px(ctx, 32, 16 + bobY + wingY, 16 + span, 2, wingTones.rimHighlight);
      px(ctx, 34 + span, 26 + bobY + Math.round(wingY * 0.6), 8, 2, goldBase);
      px(ctx, 35 + span, 16 + bobY + wingY, 2, 2, claw);

      // Thân thon khí động học 2.5D & 2 chân mảnh thu gọn (tối hơn ~20%)
      drawVEllipse(ctx, 26, 24 + bobY, 6, 7.5, wingTones, { rimTop: true });
      drawVEllipse(ctx, 26, 25 + bobY, 4, 5, bellyTones, { rimTop: false });
      drawVRect(ctx, 20, 31 + bobY, 3, 5, wingTones, { far: true, rimTop: false });
      drawVRect(ctx, 29, 31 + bobY, 3, 5, wingTones, { far: true, rimTop: false });

      // Mào sọ vút cao phía trên đỉnh đầu
      const crestH = isMale ? 9 : 6;
      drawVRect(ctx, 24 + headX, 14 - crestH + bobY + diveY, 4, crestH, goldTones, { rimTop: true });
      px(ctx, 25 + headX, 14 - crestH + bobY + diveY, 2, Math.max(2, crestH - 2), '#ffffff');

      // Đầu & đôi mắt săn mồi sắc nét + phản quang 1px
      drawVRect(ctx, 20 + headX, 14 + bobY + diveY, 12, 9, wingTones, { rimTop: true });
      const eyeGx = Math.round(glanceX * 0.5);
      if (isBlink) {
        px(ctx, 21 + headX, 17 + bobY + diveY, 3, 1, pal.eye);
        px(ctx, 28 + headX, 17 + bobY + diveY, 3, 1, pal.eye);
      } else {
        px(ctx, 21 + headX, 16 + bobY + diveY, 3, 3, pal.eyeWhite);
        px(ctx, 22 + headX + eyeGx, 17 + bobY + diveY, 2, 2, pal.eye);
        px(ctx, 22 + headX, 16 + bobY + diveY, 1, 1, '#ffffff');

        px(ctx, 28 + headX, 16 + bobY + diveY, 3, 3, pal.eyeWhite);
        px(ctx, 28 + headX + eyeGx, 17 + bobY + diveY, 2, 2, pal.eye);
        px(ctx, 29 + headX, 16 + bobY + diveY, 1, 1, '#ffffff');
      }

      // MỎ GIÁO DÀI NHỌN CHĨA THẲNG XUỐNG (+15% ĐIỂM NHẤN)
      if (divePhase) {
        drawVRect(ctx, 23 + headX, 21 + bobY + diveY, 6, 14, goldTones, { rimTop: true });
        px(ctx, 24 + headX, 22 + bobY + diveY, 4, 8, mouthIn);
        px(ctx, 24 + headX, 34 + bobY + diveY, 4, 4, windGleam); // Vệt sáng lao bổ nhào
      } else {
        drawVRect(ctx, 23 + headX, 21 + bobY + diveY, 6, 13, goldTones, { rimTop: true });
        px(ctx, 25 + headX, 21 + bobY + diveY, 2, 12, '#ffffff');
        px(ctx, 24 + headX, 33 + bobY + diveY, 4, 2, goldDark);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const wingY = Math.round(wingPhase * 7.5 - ant * 4 - str * 3 + rec * 2);
      const bobY = Math.round(breathY - wingPhase * 1.4);
      const span = isMale ? 2 : 0;
      const headX = Math.round(glanceX * 1.1);
      const lungeY = Math.round(ant * 1.5 - str * 3);

      // Mỏ giáo nhọn vươn thẳng lên trên
      drawVRect(ctx, 24 + headX, 3 + bobY + lungeY, 4, 11, goldTones, { rimTop: true });
      px(ctx, 25 + headX, 3 + bobY + lungeY, 2, 9, '#ffffff');
      if (divePhase) {
        px(ctx, 24 + headX, 0 + bobY + lungeY, 4, 3, windGleam);
      }

      // Sải cánh màng da dơi rộng 2 bên
      drawVRect(ctx, 3 - span, 16 + bobY + wingY, 17 + span, 6, wingTones, { rimTop: true });
      drawVRect(ctx, 5 - span, 21 + bobY + Math.round(wingY * 0.7), 15 + span, 9, wingTones, { far: true, rimTop: false });
      px(ctx, 4 - span, 16 + bobY + wingY, 16 + span, 2, wingTones.rimHighlight);
      px(ctx, 9 - span, 25 + bobY + Math.round(wingY * 0.6), 9, 2, goldBase);

      drawVRect(ctx, 32, 16 + bobY + wingY, 17 + span, 6, wingTones, { rimTop: true });
      drawVRect(ctx, 32, 21 + bobY + Math.round(wingY * 0.7), 15 + span, 9, wingTones, { far: true, rimTop: false });
      px(ctx, 32, 16 + bobY + wingY, 16 + span, 2, wingTones.rimHighlight);
      px(ctx, 34 + span, 25 + bobY + Math.round(wingY * 0.6), 9, 2, goldBase);

      // Đầu, mào sọ vút ngược & lưng thon 2.5D
      drawVEllipse(ctx, 26, 22 + bobY, 6, 10, wingTones, { rimTop: true });
      drawVRect(ctx, 24 + headX, 13 + bobY + lungeY, 4, isMale ? 10 : 7, goldTones, { rimTop: true }); // Mào sọ chạy dọc gáy
      // 2 chân nhỏ duỗi phía sau
      drawVRect(ctx, 21, 32 + bobY, 3, 6, wingTones, { far: true, rimTop: false });
      drawVRect(ctx, 28, 32 + bobY, 3, 6, wingTones, { far: true, rimTop: false });
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY - wingPhase * 1.8);
    const atkX = Math.round(-ant * 2.5 + str * 3.8 - rec * 1.2);
    const atkY = Math.round(-ant * 1.5 + str * 1.5);
    const isUpStroke = wingPhase < -0.35;
    const isDnStroke = wingPhase > 0.35;

    // 1) Chân mảnh duỗi gọn về sau khí động học bên trái (tối ~20%)
    drawVRect(ctx, 7, 29 + bobY, 8, 3, wingTones, { far: true, rimTop: false });
    px(ctx, 5, 30 + bobY, 4, 3, claw);

    // 2) Cánh bên xa (tối hơn ~20% phía sau thân tạo chiều sâu 2.5D bay lượn)
    if (isUpStroke) {
      drawVRect(ctx, 13, 6 + bobY, 14, 17, wingTones, { far: true, rimTop: false });
    } else if (isDnStroke) {
      drawVRect(ctx, 13, 28 + bobY, 14, 15, wingTones, { far: true, rimTop: false });
    } else {
      const glideOff = Math.round(wingPhase * 5);
      drawVRect(ctx, 12, 16 + bobY + glideOff, 15, 9, wingTones, { far: true, rimTop: false });
    }

    // 3) Thân gọn nhẹ khí động học 2.5D + bụng sáng
    drawVEllipse(ctx, 22, 28 + bobY, 8, 5, wingTones, { rimTop: true });
    drawVRect(ctx, 17, 30 + bobY, 11, 3, bellyTones, { rimTop: false });

    // 4) CÁNH MÀNG DA BÊN GẦN VỖ TOÀN BIÊN ĐỘ (+15% SILHOUETTE BAY)
    if (isUpStroke && !divePhase) {
      // Vỗ cánh vươn cao lên đỉnh trời
      drawVRect(ctx, 15, 5 + bobY, 16, 20, wingTones, { rimTop: true });
      drawVRect(ctx, 11, 3 + bobY, 10, 9, wingTones, { far: true, rimTop: true });
      px(ctx, 22, 5 + bobY, 4, 19, wingTones.rimHighlight); // Thanh xương cánh
      px(ctx, 13, 12 + bobY, 8, 3, goldBase); // Hoa văn màng cánh vàng
      px(ctx, 25, 11 + bobY, 3, 2, claw);
    } else if (isDnStroke && !divePhase) {
      // Đập cánh mạnh xuống dưới tạo lực nâng
      drawVRect(ctx, 15, 25 + bobY, 16, 20, wingTones, { rimTop: false });
      drawVRect(ctx, 10, 38 + bobY, 10, 8, wingTones, { far: true, rimTop: false });
      px(ctx, 22, 26 + bobY, 4, 17, wingTones.rimHighlight);
      px(ctx, 14, 34 + bobY, 8, 3, goldBase);
      px(ctx, 25, 34 + bobY, 3, 2, claw);
    } else {
      // Lướt gió uyển chuyển (hoặc khép góc lao bổ nhào khi attack)
      const glideY = Math.round(wingPhase * 5) + (isAtk ? -3 : 0);
      drawVRect(ctx, 9, 17 + bobY + glideY, 20, 12, wingTones, { rimTop: true });
      px(ctx, 11, 16 + bobY + glideY, 16, 3, wingTones.rimHighlight);
      px(ctx, 12, 23 + bobY + glideY, 11, 3, goldBase);
      px(ctx, 26, 20 + bobY + glideY, 3, 3, claw); // Vuốt ngón cánh
    }

    // 5) Cổ cong thanh thoát nối đầu mũi tên
    const neckX = Math.round(atkX * 0.45);
    drawVRect(ctx, 27 + neckX, 18 + bobY + Math.round(atkY * 0.5), 7, 10, wingTones, { rimTop: true });

    // 6) ĐẦU MŨI TÊN KHÍ ĐỘNG HỌC: MÀO SỌ VÚT NGƯỢC + MỎ GIÁO DÀI (+15% ĐIỂM NHẤN)
    const headX = atkX + Math.round(glanceX * 0.7);
    const headY = bobY + atkY + Math.round(glanceY * 0.5);
    const crestLen = isMale ? 12 : 7;
    drawVRect(ctx, 32 - crestLen + headX, 12 + headY, crestLen + 2, 5, goldTones, { rimTop: true });
    px(ctx, 33 - crestLen + headX, 12 + headY, Math.max(2, crestLen - 1), 2, '#ffffff');
    drawVRect(ctx, 31 + headX, 15 + headY, 9, 9, wingTones, { rimTop: true });

    // 7) Mắt săn mồi sắc lạnh + phản quang 1px
    if (isBlink) {
      px(ctx, 35 + headX, 18 + headY, 3, 1, pal.eye);
    } else {
      px(ctx, 35 + headX, 17 + headY, 3, 3, pal.eyeWhite);
      px(ctx, 36 + headX, 18 + headY, 2, 2, pal.eye);
      px(ctx, 36 + headX, 17 + headY, 1, 1, '#ffffff');
    }

    // 8) Mỏ giáo nhọn hoắt vươn dài bên phải
    if (divePhase) {
      // Há mỏ giáo bổ nhào đâm xé gió
      drawVRect(ctx, 39 + headX, 17 + headY, 11, 4, goldTones, { rimTop: true });
      px(ctx, 41 + headX, 17 + headY, 8, 2, '#ffffff');
      px(ctx, 38 + headX, 21 + headY, 9, 3, mouthIn);
      px(ctx, 38 + headX, 23 + headY, 10, 2, goldDark);
      // Vệt sáng đâm xuyên xé gió
      px(ctx, 49 + headX, 18 + headY, 2, 5, windGleam);
    } else {
      drawVRect(ctx, 39 + headX, 18 + headY, 11, 5, goldTones, { rimTop: true });
      px(ctx, 41 + headX, 18 + headY, 8, 2, '#ffffff');
      px(ctx, 39 + headX, 22 + headY, 9, 1, goldDark);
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

    const yOff = (tf.inWater ? 8 : 4) * tf.totalScale;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH);
  }

  const PTERANODON_MODEL = {
    id: 'pteranodon',
    name: 'Pteranodon',
    habitat: 'air',
    weightClass: 'medium',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 76,
    displayH: 76,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 sải cánh rộng, bán kính chạm rộng ~24%)
    touchRadius: 46,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.34,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -30 },
      up:    { x: 0,   y: -36 },
      left:  { x: -18, y: -33 },
      right: { x: 18,  y: -33 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -25 },
      up:    { x: 0,  y: -25 },
      left:  { x: 2,  y: -25 },
      right: { x: -2, y: -25 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -25 },
      up:    { x: 0,  y: -25 },
      left:  { x: 2,  y: -25 },
      right: { x: -2, y: -25 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -40 },
      left:  { x: -31, y: -27 },
      right: { x: 31,  y: -27 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ đầu mỏ giáo
    muzzleAnchor: {
      down:  { x: 0,   y: -12 },
      up:    { x: 0,   y: -42 },
      left:  { x: -34, y: -27 },
      right: { x: 34,  y: -27 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isBlink = frameName === 'idle_b';
      const isFlapUp = frameName === 'walk_a';
      const isFlapDn = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isBlink ? 1 : 0,
        glanceX: 0,
        glanceY: 0,
        wingPhase: isFlapUp ? -1 : isFlapDn ? 1 : 0
      };
      renderPteranodonPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với nhịp vỗ cánh màng da toàn biên độ & đòn bổ nhào mỏ giáo 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const rawWing = (org.gait && typeof org.gait.wingStroke === 'number')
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
        wingPhase: rawWing
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderPteranodonPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[PTERANODON_MODEL.id] = PTERANODON_MODEL;
})();



