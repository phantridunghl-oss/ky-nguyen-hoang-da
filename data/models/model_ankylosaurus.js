/**
 * Đường dẫn lưu file: data/models/model_ankylosaurus.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #17 (Đợt 4 — Núi Lửa & Đầm Lầy)
 * Loài: Ankylosaurus (id: 'ankylosaurus') — Hệ Cạn | Tier 2+ (Pháo Đài Đập Đá/Quặng HP 320, Cleave Chùy Đuôi)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'heavy', limbCount 4,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas 48x48 tái sử dụng.
 * - Giải phẫu đặc trưng: Pháo đài giáp thấp rộng bọc mai đá xám nâu (#8f7e6b) 3 sắc độ thể tích phân khúc tấm giáp,
 *   phủ hàng gai xương màu ngà (#e0c9a4), đầu tam giác bọc giáp 4 sừng góc má/trán và chùy xương đập đá
 *   khổng lồ ở chóp đuôi (+15% vũ khí).
 * - Khác biệt giới tính: Con Đực (♂) chùy đuôi to nặng hơn + hàng gai giáp hông & sừng góc đầu nhọn dài hơn;
 *   Con Cái (♀) mai giáp bo gọn mượt với chùy đuôi chắc vừa.
 * - Chuyển động sinh học: 4 chân trụ ngắn bước nặng bám đất (chi xa tối hơn 20%), nhịp thở lồng ngực,
 *   chớp mắt 1px specular & liếc đầu (glance), đuôi chùy xương đung đưa lệch pha 2 đốt,
 *   đòn QUẬT CHÙY ĐUÔI CLEAVE 3 pha (Anticipation thu chùy -> Strike vung đập kèm vệt chấn động -> Recoil),
 *   hitFlash, KO & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (44px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 48x48 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 48;
  const CELL_H = 48;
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
   * Dựng hình giải phẫu Ankylosaurus HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderAnkylosaurusPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const armorTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const boneBase = pal.accent || '#e0c9a4';
    const boneDark = pal.accentDark || farColor(boneBase, 0.22);
    const boneTones = {
      base: boneBase,
      midShadow: boneDark,
      deep: farColor(boneDark, 0.20),
      rimHighlight: '#fff7e6',
      farBase: farColor(boneBase, 0.20),
      farMidShadow: farColor(boneDark, 0.20),
      farRim: '#dfd5c3'
    };

    const belly = pal.belly || '#c9bcab';
    const hoof = '#332d28';
    const hoofFar = farColor(hoof, 0.20);
    const boneL = '#fff7e6';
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
    const legFR = pose.legFR || { x: 0, y: 0 }; // Chân sau xa
    const legFF = pose.legFF || { x: 0, y: 0 }; // Chân trước xa
    const legNR = pose.legNR || { x: 0, y: 0 }; // Chân sau gần
    const legNF = pose.legNF || { x: 0, y: 0 }; // Chân trước gần

    const smashPhase = isAtk && str > 0.22;

    const drawElemClubSpark = (cx, cy, cw, ch) => {
      if (!elemId) return;
      const c = elemId === 'fire' ? '#ff9426'
        : elemId === 'ice' ? '#9cf3ff'
        : elemId === 'electric' ? '#fff066'
        : elemId === 'shadow' ? '#bf78ff'
        : boneL;
      px(ctx, cx, cy, cw, ch, c);
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Đổ nghiêng sang bên, mai giáp đầy gai xương dựng lên trên, chùy đuôi nặng nằm bẹt, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Chùy đuôi xương nặng nằm bẹt bên trái
      drawVRect(ctx, 8, 29, 6, 4, armorTones, { far: true, rimTop: false });
      drawVEllipse(ctx, 5, 30, 4, 4, boneTones, { rimTop: true });
      px(ctx, 2, 28, 4, 2, boneL);

      // 2 chân xa nằm dưới (tối hơn 20%)
      drawVRect(ctx, 14, 34, 8, 3, armorTones, { far: true, rimTop: false });
      px(ctx, 20, 35, 3, 2, hoofFar);
      drawVRect(ctx, 25, 34, 8, 3, armorTones, { far: true, rimTop: false });
      px(ctx, 31, 35, 3, 2, hoofFar);

      // 2 chân trụ gần duỗi ngang sát đất
      drawVRect(ctx, 13, 35, 8, 4, armorTones, { rimTop: true });
      px(ctx, 19, 36, 3, 3, hoof);
      drawVRect(ctx, 24, 35, 8, 4, armorTones, { rimTop: true });
      px(ctx, 30, 36, 3, 3, hoof);

      // Mai giáp rộng phủ gai nằm nghiêng
      drawVEllipse(ctx, 21, 28, 11, 8, armorTones, { rimTop: true });
      px(ctx, 14, 32, 16, 4, belly);
      // Hàng gai xương trên sống mai
      const spH = isMale ? 4 : 3;
      drawVRect(ctx, 14, 20 - spH, 3, spH, boneTones, { rimTop: true });
      drawVRect(ctx, 20, 19 - spH, 4, spH, boneTones, { rimTop: true });
      drawVRect(ctx, 26, 20 - spH, 3, spH, boneTones, { rimTop: true });

      // Đầu tam giác bọc giáp & sừng góc gục xuống đất bên phải
      drawVRect(ctx, 31, 25, 11, 9, armorTones, { rimTop: true });
      drawVRect(ctx, 30, 23, 4, 3, boneTones, { rimTop: true }); // Sừng góc trên đầu
      px(ctx, 39, 29, 4, 4, armorTones.midShadow); // Mỏ ngắn

      // Mắt nhắm hình > rõ nét
      px(ctx, 35, 27, 2, 1, '#12141c');
      px(ctx, 37, 28, 1, 1, '#12141c');
      px(ctx, 35, 29, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.55 - str * 1.1 + ant * 0.9);
      const headX = Math.round(glanceX * 1.3 + n0.dx * 0.4);
      const headY = Math.round(bobY + glanceY * 0.8 + n0.dy * 0.3);

      // Chùy đuôi vung mạnh sang bên phải khi đập (Attack Cleave!)
      if (smashPhase || ant > 0.45) {
        const clubShiftX = smashPhase ? 0 : -4;
        const clubShiftY = smashPhase ? 0 : 2;
        drawVRect(ctx, 34 + clubShiftX, 21 + bobY + clubShiftY, 6, 5, armorTones, { far: true, rimTop: false });
        drawVEllipse(ctx, 42 + clubShiftX, 22 + bobY + clubShiftY, 5, 6, boneTones, { rimTop: true });
        px(ctx, 40 + clubShiftX, 18 + bobY + clubShiftY, 4, 3, boneL);
        drawElemClubSpark(41 + clubShiftX, 21 + bobY + clubShiftY, 3, 2);
        if (smashPhase) {
          px(ctx, 46, 15 + bobY, 2, 14, '#ffffff'); // Vệt đập chùy xương
        }
      }

      // Hai chân sau trụ ngắn phía sau (tối hơn 20%)
      const rLY = Math.round(30 + bobY + legFR.y * 0.55);
      const rRY = Math.round(30 + bobY + legNR.y * 0.55);
      drawVRect(ctx, 10, rLY, 6, 10, armorTones, { far: true, rimTop: false });
      px(ctx, 10, rLY + 8, 6, 2, hoofFar);
      drawVRect(ctx, 32, rRY, 6, 10, armorTones, { far: true, rimTop: false });
      px(ctx, 32, rRY + 8, 6, 2, hoofFar);

      // Mai giáp vòm rộng kiên cố như pháo đài + Gai xương 2 bên hông (+15% silhouette!)
      drawVEllipse(ctx, 24, 24 + bobY, 15, 10, armorTones, { rimTop: true });
      px(ctx, 12, 20 + bobY, 24, 2, armorTones.deep); // Đường khớp giáp
      px(ctx, 12, 26 + bobY, 24, 2, armorTones.deep);
      // Hàng gai xương trên đỉnh & hai bên rìa mai
      const spW = isMale ? 4 : 3;
      drawVRect(ctx, 15, 11 + bobY, 4, 4, boneTones, { rimTop: true });
      drawVRect(ctx, 29, 11 + bobY, 4, 4, boneTones, { rimTop: true });
      drawVRect(ctx, 22, 10 + bobY, 4, 5, boneTones, { rimTop: true });
      px(ctx, 23, 10 + bobY, 2, 2, boneL);
      drawElemClubSpark(23, 12 + bobY, 2, 2);

      drawVRect(ctx, 9 - spW, 19 + bobY, spW, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 9 - spW, 25 + bobY, spW, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 39, 19 + bobY, spW, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 39, 25 + bobY, spW, 3, boneTones, { rimTop: true });

      // Hai chân trước thấp chắc nịch
      const fLY = Math.round(31 + bobY + legNF.y * 0.85);
      const fRY = Math.round(31 + bobY + legFF.y * 0.85);
      drawVRect(ctx, 11, fLY, 7, 10, armorTones, { rimTop: true });
      px(ctx, 11, fLY + 8, 7, 3, hoof);
      drawVRect(ctx, 30, fRY, 7, 10, armorTones, { rimTop: true });
      px(ctx, 30, fRY + 8, 7, 3, hoof);

      // Đầu tam giác bọc giáp + 4 sừng góc đặc trưng Ankylosaurus
      drawVRect(ctx, 16 + headX, 21 + headY, 16, 12, armorTones, { rimTop: true });
      // 4 sừng góc trên & dưới 2 bên má
      drawVRect(ctx, 13 + headX, 20 + headY, 4, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 31 + headX, 20 + headY, 4, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 14 + headX, 27 + headY, 3, 3, boneTones, { far: true, rimTop: false });
      drawVRect(ctx, 31 + headX, 27 + headY, 3, 3, boneTones, { far: true, rimTop: false });

      // Mắt trầm tĩnh dưới mí giáp + 1px specular glint
      if (isBlink) {
        px(ctx, 18 + headX, 25 + headY, 3, 1, pal.eye);
        px(ctx, 27 + headX, 25 + headY, 3, 1, pal.eye);
      } else {
        px(ctx, 18 + headX, 24 + headY, 3, 2, pal.eyeWhite);
        px(ctx, 19 + headX, 24 + headY, 2, 2, pal.eye);
        px(ctx, 19 + headX, 24 + headY, 1, 1, '#ffffff');
        px(ctx, 27 + headX, 24 + headY, 3, 2, pal.eyeWhite);
        px(ctx, 27 + headX, 24 + headY, 2, 2, pal.eye);
        px(ctx, 28 + headX, 24 + headY, 1, 1, '#ffffff');
      }
      // Mỏ ngắn ăn cỏ
      px(ctx, 20 + headX, 29 + headY, 8, 4, armorTones.midShadow);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.55 - str * 1.0 + ant * 0.8);
      // 3 pha quật chùy đuôi ngang: Anticipation kéo chùy sang trái (-5) -> Strike quật mạnh sang phải (+9) -> Recoil
      const clubSwing = Math.round(t1.dx * 1.4 - ant * 5.0 + str * 9.5 - rec * 1.5);
      const tailMidX = Math.round(t0.dx * 0.8 + clubSwing * 0.42);

      // Hai chân trước thấp thoáng (tối hơn 20%)
      const fLY = Math.round(27 + bobY + legFF.y * 0.55);
      const fRY = Math.round(27 + bobY + legNF.y * 0.55);
      drawVRect(ctx, 11, fLY, 6, 10, armorTones, { far: true, rimTop: false });
      drawVRect(ctx, 31, fRY, 6, 10, armorTones, { far: true, rimTop: false });

      // Hai chân sau trụ ngắn
      const rLY = Math.round(29 + bobY + legNR.y * 0.85);
      const rRY = Math.round(29 + bobY + legFR.y * 0.85);
      drawVRect(ctx, 11, rLY, 7, 11, armorTones, { rimTop: true });
      px(ctx, 11, rLY + 10, 7, 3, hoof);
      drawVRect(ctx, 30, rRY, 7, 11, armorTones, { rimTop: true });
      px(ctx, 30, rRY + 10, 7, 3, hoof);

      // Mai giáp rộng phủ các hàng gai xương đối xứng
      drawVEllipse(ctx, 24, 22 + bobY, 15, 11, armorTones, { rimTop: true });
      px(ctx, 11, 17 + bobY, 26, 2, armorTones.deep);
      px(ctx, 11, 23 + bobY, 26, 2, armorTones.deep);
      px(ctx, 11, 29 + bobY, 26, 2, armorTones.deep);
      // Gai dọc hai bên hông & sống lưng
      const spW = isMale ? 4 : 3;
      drawVRect(ctx, 9 - spW, 15 + bobY, spW, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 9 - spW, 22 + bobY, spW, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 39, 15 + bobY, spW, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 39, 22 + bobY, spW, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 22, 13 + bobY, 4, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 22, 20 + bobY, 4, 3, boneTones, { rimTop: true });
      drawVRect(ctx, 22, 26 + bobY, 4, 3, boneTones, { rimTop: true });

      // ĐUÔI + CHÙY XƯƠNG ĐẬP ĐÁ KHỔNG LỒ (+15% vũ khí — Z-order đè lưng người cưỡi!)
      const cW = isMale ? 12 : 10;
      drawVRect(ctx, 21 + tailMidX, 31 + bobY, 6, 7, armorTones, { rimTop: true });
      drawVEllipse(ctx, 24 + clubSwing, 40 + bobY, Math.floor(cW / 2), 5, boneTones, { rimTop: true });
      px(ctx, 24 - Math.floor(cW / 2) + 2 + clubSwing, 37 + bobY, cW - 4, 3, boneL);
      drawElemClubSpark(22 + clubSwing, 39 + bobY, 4, 2);
      if (smashPhase) {
        px(ctx, 24 + Math.floor(cW / 2) + clubSwing + 1, 35 + bobY, 2, 10, '#ffffff');
      }
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.55 - str * 1.1 + ant * 0.9);
    // 3 pha Quật Chùy Đuôi Cleave:
    // Anticipation: hạ thấp chùy (+3) chuẩn bị vung
    // Strike: vung cao chùy xương (-11.5) đập chấn động kèm vệt sáng trắng
    // Recoil: thả đà xuống (-2) rồi ổn định
    const clubLift = Math.round(t1.dy * 1.1 + ant * 3.0 - str * 11.5 - rec * 2.0);
    const tailMidY = Math.round(t0.dy * 0.7 + clubLift * 0.58);
    const glanceOffX = Math.round(glanceX * 0.7 + n0.dx * 0.35);
    const glanceOffY = Math.round(glanceY * 0.7 + n0.dy * 0.3);

    // 4a. HAI CHÂN BÊN XA (ngắn, dày, tối hơn 20% tạo chiều sâu 2.5D)
    const farRearX = Math.round(16 + legFR.x * 0.7);
    const farRearY = Math.round(30 + bobY + legFR.y * 0.85);
    drawVRect(ctx, farRearX, farRearY, 6, 10, armorTones, { far: true, rimTop: false });
    px(ctx, farRearX, farRearY + 9, 7, 3, hoofFar);

    const farFrontX = Math.round(28 + legFF.x * 0.7);
    const farFrontY = Math.round(30 + bobY + legFF.y * 0.85);
    drawVRect(ctx, farFrontX, farFrontY, 6, 10, armorTones, { far: true, rimTop: false });
    px(ctx, farFrontX, farFrontY + 9, 7, 3, hoofFar);

    // 4b. ĐUÔI + CHÙY XƯƠNG ĐẬP ĐÁ KHỔNG LỒ (+15% vũ khí — vung cao đập xuống khi Strike!)
    const cSize = isMale ? 10 : 8;
    drawVRect(ctx, 6, 25 + bobY + tailMidY, 9, 5, armorTones, { rimTop: true });
    drawVEllipse(ctx, 1 + Math.floor(cSize / 2), 22 + Math.floor(cSize / 2) + bobY + clubLift, Math.ceil(cSize / 2), Math.floor(cSize / 2), boneTones, { rimTop: true });
    px(ctx, 2, 23 + bobY + clubLift, Math.max(3, cSize - 4), 2, boneL);
    drawElemClubSpark(3, 25 + bobY + clubLift, 3, 2);
    if (smashPhase) {
      // Vệt đập chùy xương tạo chấn động cực rõ trên màn hình nhỏ!
      px(ctx, 0, 11 + bobY + clubLift, 2, 11, '#ffffff');
      px(ctx, 2, 10 + bobY + clubLift, 6, 2, '#ffffff');
    }

    // 4c. HÀNG GAI XƯƠNG BÊN XA (tối hơn 20% tạo lớp 2.5D sau sống lưng)
    const spH = isMale ? 5 : 4;
    drawVRect(ctx, 17, 17 - spH + bobY, 3, spH - 1, boneTones, { far: true, rimTop: false });
    drawVRect(ctx, 25, 16 - spH + bobY, 3, spH - 1, boneTones, { far: true, rimTop: false });

    // 4d. MAI GIÁP PHÁO ĐÀI THẤP RỘNG + HÀNG GAI XƯƠNG LƯNG & HÔNG
    drawVEllipse(ctx, 24, 25 + bobY, 13, 8, armorTones, { rimTop: true });
    // Tấm giáp phân khúc rõ nét
    px(ctx, 17, 18 + bobY, 2, 11, armorTones.deep);
    px(ctx, 23, 18 + bobY, 2, 11, armorTones.deep);
    px(ctx, 29, 18 + bobY, 2, 11, armorTones.deep);
    px(ctx, 15, 30 + bobY, 18, 3, belly);

    // Hàng gai xương bên gần trên đỉnh mai & rìa hông
    drawVRect(ctx, 15, 17 - spH + bobY, 3, spH, boneTones, { rimTop: true });
    drawVRect(ctx, 21, 15 - spH + bobY, 4, spH + 1, boneTones, { rimTop: true });
    px(ctx, 22, 15 - spH + bobY, 2, 2, boneL);
    drawElemClubSpark(22, 17 - spH + bobY, 2, 2);
    drawVRect(ctx, 28, 17 - spH + bobY, 3, spH, boneTones, { rimTop: true });
    // Gai hông nằm ngang
    drawVRect(ctx, 14, 24 + bobY, 4, 3, boneTones, { far: true, rimTop: false });
    drawVRect(ctx, 20, 24 + bobY, 4, 3, boneTones, { rimTop: true });
    drawVRect(ctx, 26, 24 + bobY, 4, 3, boneTones, { far: true, rimTop: false });

    // 4e. HAI CHÂN BÊN GẦN (ngắn, to chắc như xe ủi)
    const nearRearX = Math.round(14 + legNR.x * 0.7);
    const nearRearY = Math.round(28 + bobY + legNR.y * 0.85);
    drawVRect(ctx, nearRearX, nearRearY, 7, 12, armorTones, { rimTop: true });
    px(ctx, nearRearX + 1, nearRearY + 1, 3, 6, armorTones.rimHighlight);
    px(ctx, nearRearX, nearRearY + 11, 8, 3, hoof);

    const nearFrontX = Math.round(26 + legNF.x * 0.7);
    const nearFrontY = Math.round(28 + bobY + legNF.y * 0.85);
    drawVRect(ctx, nearFrontX, nearFrontY, 7, 12, armorTones, { rimTop: true });
    px(ctx, nearFrontX + 1, nearFrontY + 1, 3, 6, armorTones.rimHighlight);
    px(ctx, nearFrontX, nearFrontY + 11, 8, 3, hoof);

    // 4f. ĐẦU TAM GIÁC BỌC GIÁP + SỪNG GÓC MÁ/TRÁN
    const hx = Math.round(34 + glanceOffX);
    const hy = Math.round(21 + bobY + glanceOffY);
    drawVRect(ctx, hx, hy, 11, 9, armorTones, { rimTop: true });
    // Sừng góc trán & sừng góc má vuốt ngược
    drawVRect(ctx, hx - 1, hy - 3, isMale ? 5 : 4, 3, boneTones, { rimTop: true });
    drawVRect(ctx, hx, hy + 7, 4, 3, boneTones, { far: true, rimTop: false });
    // Mỏ ngắn ăn cỏ
    px(ctx, hx + 9, hy + 4, 3, 4, armorTones.midShadow);

    // Mắt + 1px specular glint
    if (isBlink) {
      px(ctx, hx + 5, hy + 3, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 5, hy + 2, 3, 2, pal.eyeWhite);
      px(ctx, hx + 6, hy + 2, 2, 2, pal.eye);
      px(ctx, hx + 6, hy + 2, 1, 1, '#ffffff');
    }
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 48x48 tái sử dụng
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

  const ANKYLOSAURUS_MODEL = {
    id: 'ankylosaurus',
    name: 'Ankylosaurus',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 70,
    displayH: 70,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2+ thân rộng chắc, bán kính chạm rộng ~25%)
    touchRadius: 44,

    // Tỷ lệ cắt Z-Order 4 hướng (up: chùy đuôi xương to đè lên lưng người cưỡi)
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.44,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -28 },
      left:  { x: -21, y: -23 },
      right: { x: 21,  y: -23 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -24 },
      up:    { x: 0,  y: -24 },
      left:  { x: 1,  y: -24 },
      right: { x: -1, y: -24 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -24 },
      up:    { x: 0,  y: -24 },
      left:  { x: 1,  y: -24 },
      right: { x: -1, y: -24 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -26 },
      left:  { x: -26, y: -18 },
      right: { x: 26,  y: -18 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -27 },
      left:  { x: -27, y: -18 },
      right: { x: 27,  y: -18 }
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
      const stride = isWalkA ? 3.5 : isWalkB ? -3.5 : 0;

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
        tail0: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : (isBlink ? 0.8 : 0), dy: isWalkA ? 0.8 : isWalkB ? -0.8 : 0 },
        tail1: { dx: isWalkA ? -1.8 : isWalkB ? 1.8 : (isBlink ? 1.0 : 0), dy: isWalkA ? 1.0 : isWalkB ? -1.0 : (isBlink ? -1 : 0) },
        legFR: { x: -stride * 0.7, y: isWalkB ? -2 : 0 },
        legFF: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNR: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNF: { x: -stride * 0.7, y: isWalkB ? -2 : 0 }
      };
      renderAnkylosaurusPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với mai giáp pháo đài 2.5D, 4 chân trụ nặng & đòn quật chùy đuôi Cleave 3 pha (0% shadowBlur)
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
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderAnkylosaurusPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[ANKYLOSAURUS_MODEL.id] = ANKYLOSAURUS_MODEL;
})();



