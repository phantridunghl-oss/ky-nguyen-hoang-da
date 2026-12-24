/**
 * Đường dẫn lưu file: data/models/model_quetzal.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #35 (Chốt Đợt 7 — Đại Dương Sâu & Thống Trị Bầu Trời)
 * Loài: Quetzal (id: 'quetzal') — Hệ Không | Tier 3 (Pháo Đài Bầu Trời, Thú Bay Khổng Lồ Chở Hàng)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 56x56 (Tier 3 Sky Colossus), weightClass 'colossal',
 *   limbCount 2 (sải cánh titan khổng lồ chạm mép cell), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 56x56 tái sử dụng.
 * - Giải phẫu đặc trưng: Sải cánh titan viền dải vàng hoàng gia & hoa văn mút đỏ son Aztec (#e85d3f) trên nền xanh trời thẫm
 *   3 sắc độ thể tích (#3f739e), chiếc cổ siêu dài vươn thẳng uy nghi, mỏ giáo khổng lồ đội mào vương miện vàng kim (#ffd366),
 *   cánh xa & chân thu gọn tối hơn ~20% tạo chiều sâu 2.5D, phản quang mắt 1px.
 * - Chi tiết giới tính: Con Đực (♂) mào vương miện trên sống mỏ dựng cao rực rỡ viền đỏ son;
 *   Con Cái (♀) mào mỏ thanh gọn hơn, lưng pháo đài rộng phẳng vững chãi.
 * - Chuyển động sinh học: Nhịp vỗ cánh titan uy nghi toàn biên độ (wingStroke), cổ siêu dài uốn lướt mềm (neckSegments),
 *   nhịp thở ức (breath.ribShiftY), chớp mắt & đảo mắt (glance), đòn MỔ GIÁO TITAN 3 pha
 *   (Anticipation: thu cổ & dang cánh hãm gió -> Strike: vươn dài cổ tung cú mổ mỏ giáo kèm vệt sáng -> Recoil),
 *   hitFlash, KO (nằm bệt gập cánh titan, cổ dài gục ngang, mắt nhắm >) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (56px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi), mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Quetzalcoatlus HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderQuetzalPose(ctx, dir, pose, pal, shading) {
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
      base: pal.belly || '#c8dceb',
      midShadow: farColor(pal.belly || '#c8dceb', 0.18),
      deep: pal.dark,
      rimHighlight: '#eef7fc'
    };

    const goldBase = pal.accent || '#ffd366';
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
    const royalCol = !elemId ? '#e85d3f'
      : elemId === 'fire' ? '#ff6a2b'
      : elemId === 'ice' ? '#4de2ff'
      : elemId === 'electric' ? '#ffea4d'
      : elemId === 'shadow' ? '#b85cff'
      : '#e85d3f';
    const royalTones = {
      base: royalCol,
      midShadow: farColor(royalCol, 0.25),
      deep: farColor(royalCol, 0.42),
      rimHighlight: '#ffd9cc'
    };
    const spearGleam = !elemId ? '#ffffff'
      : elemId === 'fire' ? '#ffe0a3'
      : elemId === 'ice' ? '#d9fbff'
      : elemId === 'electric' ? '#ffffb8'
      : elemId === 'shadow' ? '#ebd1ff'
      : '#ffffff';
    const claw = '#242228';
    const mouthIn = '#6b1c2c';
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
    const wingPhase = Math.max(-1.15, Math.min(1.15, pose.wingPhase || 0));
    const neckSwayY = pose.neckSwayY || 0;

    const peckPhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Đổ nằm bệt với đôi cánh titan gập rũ phủ ngang, cổ siêu dài gục sang bên, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Chân dài mảnh duỗi bên trái
      drawVRect(ctx, 3, 33, 10, 4, wingTones, { far: true, rimTop: false });
      px(ctx, 2, 35, 4, 3, claw);

      // Thân & đôi cánh titan gập rũ phủ rộng
      drawVEllipse(ctx, 19, 31, 10, 6.5, wingTones, { rimTop: true });
      drawVRect(ctx, 8, 29, 22, 8, wingTones, { far: true, rimTop: false });
      drawVRect(ctx, 11, 28, 16, 3, goldTones, { rimTop: true }); // Dải vàng trên cánh gập

      // Cổ siêu dài duỗi gục sang phải
      drawVRect(ctx, 27, 27, 11, 6, wingTones, { rimTop: true });
      px(ctx, 29, 31, 8, 2, bellyTones.base);

      // Đầu & mỏ giáo khổng lồ có mào vương miện
      drawVRect(ctx, 36, 25, 8, 8, wingTones, { rimTop: true });
      drawVRect(ctx, 42, 26, 12, 5, goldTones, { rimTop: true });
      drawVRect(ctx, 41, 22, isMale ? 7 : 5, 4, royalTones, { rimTop: true });
      px(ctx, 44, 30, 8, 2, mouthIn);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 38, 27, 2, 1, '#12141c');
      px(ctx, 40, 28, 1, 1, '#12141c');
      px(ctx, 38, 29, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const wingY = Math.round(wingPhase * 8.5 - ant * 4 - str * 3 + rec * 2);
      const bobY = Math.round(breathY - wingPhase * 1.4);
      const headX = Math.round(glanceX * 1.1);
      const peckY = Math.round(-ant * 2 + str * 3.5 - rec * 1 + neckSwayY * 0.5);

      // SẢI CÁNH TITAN KHỔNG LỒ CHẠM SÁT 2 MÉP CELL (+15% ĐIỂM NHẤN)
      // Cánh trái
      drawVRect(ctx, 1, 15 + bobY + wingY, 21, 7, wingTones, { rimTop: true });
      drawVRect(ctx, 3, 21 + bobY + Math.round(wingY * 0.7), 19, 9, wingTones, { far: true, rimTop: false });
      px(ctx, 6, 25 + bobY + Math.round(wingY * 0.6), 13, 3, goldBase);
      px(ctx, 2, 18 + bobY + wingY, 5, 3, royalCol); // Hoa văn mút cánh hoàng gia
      px(ctx, 18, 15 + bobY + wingY, 2, 2, claw);
      // Cánh phải
      drawVRect(ctx, 34, 15 + bobY + wingY, 21, 7, wingTones, { rimTop: true });
      drawVRect(ctx, 34, 21 + bobY + Math.round(wingY * 0.7), 19, 9, wingTones, { far: true, rimTop: false });
      px(ctx, 37, 25 + bobY + Math.round(wingY * 0.6), 13, 3, goldBase);
      px(ctx, 49, 18 + bobY + wingY, 5, 3, royalCol);
      px(ctx, 36, 15 + bobY + wingY, 2, 2, claw);

      // Thân pháo đài vững chắc 2.5D & đôi chân thu gọn (tối ~20%)
      drawVEllipse(ctx, 28, 24 + bobY, 7, 8.5, wingTones, { rimTop: true });
      drawVEllipse(ctx, 28, 25 + bobY, 5, 6, bellyTones, { rimTop: false });
      drawVRect(ctx, 22, 32 + bobY, 3, 6, wingTones, { far: true, rimTop: false });
      drawVRect(ctx, 31, 32 + bobY, 3, 6, wingTones, { far: true, rimTop: false });

      // Cổ dài vươn thẳng tới trước & đầu đội mào vương miện vàng – đỏ son
      drawVRect(ctx, 24 + Math.round(headX * 0.4), 12 + bobY + Math.round(peckY * 0.4), 8, 12, wingTones, { rimTop: true });
      const crestH = isMale ? 9 : 6;
      drawVRect(ctx, 26 + headX, 13 - crestH + bobY + peckY, 4, crestH, royalTones, { rimTop: true });
      px(ctx, 27 + headX, 13 - crestH + 1 + bobY + peckY, 2, Math.max(2, crestH - 2), goldBase);

      // Đầu & đôi mắt uy nghiêm + phản quang 1px
      drawVRect(ctx, 22 + headX, 13 + bobY + peckY, 12, 9, wingTones, { rimTop: true });
      const eyeGx = Math.round(glanceX * 0.5);
      if (isBlink) {
        px(ctx, 23 + headX, 17 + bobY + peckY, 3, 1, pal.eye);
        px(ctx, 30 + headX, 17 + bobY + peckY, 3, 1, pal.eye);
      } else {
        px(ctx, 23 + headX, 16 + bobY + peckY, 3, 3, pal.eyeWhite);
        px(ctx, 24 + headX + eyeGx, 17 + bobY + peckY, 2, 2, pal.eye);
        px(ctx, 24 + headX, 16 + bobY + peckY, 1, 1, '#ffffff');

        px(ctx, 30 + headX, 16 + bobY + peckY, 3, 3, pal.eyeWhite);
        px(ctx, 30 + headX + eyeGx, 17 + bobY + peckY, 2, 2, pal.eye);
        px(ctx, 31 + headX, 16 + bobY + peckY, 1, 1, '#ffffff');
      }

      // MỎ GIÁO KHỔNG LỒ CHĨA THẲNG XUỐNG (+15% VŨ KHÍ)
      if (peckPhase) {
        drawVRect(ctx, 25 + headX, 21 + bobY + peckY, 6, 18, goldTones, { rimTop: true });
        px(ctx, 26 + headX, 22 + bobY + peckY, 4, 10, mouthIn);
        px(ctx, 26 + headX, 38 + bobY + peckY, 4, 4, spearGleam); // Vệt sáng mổ giáo
      } else {
        drawVRect(ctx, 25 + headX, 21 + bobY + peckY, 6, 17, goldTones, { rimTop: true });
        px(ctx, 27 + headX, 21 + bobY + peckY, 2, 15, '#ffffff');
        px(ctx, 26 + headX, 37 + bobY + peckY, 4, 2, goldDark);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const wingY = Math.round(wingPhase * 8.5 - ant * 4 - str * 3 + rec * 2);
      const bobY = Math.round(breathY - wingPhase * 1.4);
      const headX = Math.round(glanceX * 1.1);
      const lungeY = Math.round(ant * 1.5 - str * 3);

      // Cổ dài & mỏ giáo vươn xa lên đỉnh trên
      drawVRect(ctx, 26 + headX, 2 + bobY + lungeY, 4, 11, goldTones, { rimTop: true });
      px(ctx, 27 + headX, 2 + bobY + lungeY, 2, 9, '#ffffff');
      if (peckPhase) {
        px(ctx, 26 + headX, 0 + bobY + lungeY, 4, 2, spearGleam);
      }
      drawVRect(ctx, 25 + Math.round(headX * 0.5), 11 + bobY + Math.round(lungeY * 0.5), 6, 9, wingTones, { rimTop: true });
      px(ctx, 27 + headX, 9 + bobY + lungeY, 2, isMale ? 8 : 5, royalCol);

      // Sải cánh titan khổng lồ 2 bên
      drawVRect(ctx, 1, 17 + bobY + wingY, 21, 7, wingTones, { rimTop: true });
      drawVRect(ctx, 3, 23 + bobY + Math.round(wingY * 0.7), 19, 10, wingTones, { far: true, rimTop: false });
      px(ctx, 6, 27 + bobY + Math.round(wingY * 0.6), 13, 3, goldBase);
      px(ctx, 2, 20 + bobY + wingY, 5, 3, royalCol);

      drawVRect(ctx, 34, 17 + bobY + wingY, 21, 7, wingTones, { rimTop: true });
      drawVRect(ctx, 34, 23 + bobY + Math.round(wingY * 0.7), 19, 10, wingTones, { far: true, rimTop: false });
      px(ctx, 37, 27 + bobY + Math.round(wingY * 0.6), 13, 3, goldBase);
      px(ctx, 49, 20 + bobY + wingY, 5, 3, royalCol);

      // Thân pháo đài rộng vững 2.5D & đôi chân duỗi sau
      drawVEllipse(ctx, 28, 27 + bobY, 7, 9.5, wingTones, { rimTop: true });
      drawVRect(ctx, 22, 36 + bobY, 3, 7, wingTones, { far: true, rimTop: false });
      drawVRect(ctx, 31, 36 + bobY, 3, 7, wingTones, { far: true, rimTop: false });
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY - wingPhase * 1.8);
    const atkX = Math.round(-ant * 2.5 + str * 3.8 - rec * 1.2);
    const atkY = Math.round(-ant * 1.2 + str * 1.5);
    const isUpStroke = wingPhase < -0.35;
    const isDnStroke = wingPhase > 0.35;

    // 1) Đôi chân dài mảnh duỗi thẳng khí động học bên trái (tối ~20%)
    drawVRect(ctx, 3, 31 + bobY, 10, 3, wingTones, { far: true, rimTop: false });
    px(ctx, 1, 32 + bobY, 4, 3, claw);

    // 2) Cánh bên xa (tối hơn ~20% tạo chiều sâu 2.5D bay sải rộng)
    if (isUpStroke) {
      drawVRect(ctx, 10, 4 + bobY, 17, 20, wingTones, { far: true, rimTop: false });
    } else if (isDnStroke) {
      drawVRect(ctx, 10, 30 + bobY, 17, 18, wingTones, { far: true, rimTop: false });
    } else {
      const glideOff = Math.round(wingPhase * 5);
      drawVRect(ctx, 9, 17 + bobY + glideOff, 18, 11, wingTones, { far: true, rimTop: false });
    }

    // 3) Thân pháo đài vững chắc 2.5D
    drawVEllipse(ctx, 19, 29 + bobY, 8, 5.5, wingTones, { rimTop: true });
    drawVRect(ctx, 14, 32 + bobY, 12, 3, bellyTones, { rimTop: false });

    // 4) CÁNH TITAN BÊN GẦN VỖ TOÀN BIÊN ĐỘ (+15% ĐIỂM NHẤN — DẢI VÀNG & MÚT ĐỎ SON)
    if (isUpStroke && !peckPhase) {
      drawVRect(ctx, 11, 3 + bobY, 19, 23, wingTones, { rimTop: true });
      drawVRect(ctx, 7, 1 + bobY, 11, 9, wingTones, { far: true, rimTop: true });
      px(ctx, 20, 3 + bobY, 4, 21, wingTones.rimHighlight);
      px(ctx, 9, 10 + bobY, 10, 3, goldBase);
      px(ctx, 7, 2 + bobY, 5, 4, royalCol);
    } else if (isDnStroke && !peckPhase) {
      drawVRect(ctx, 11, 26 + bobY, 19, 23, wingTones, { rimTop: false });
      drawVRect(ctx, 6, 41 + bobY, 11, 8, wingTones, { far: true, rimTop: false });
      px(ctx, 20, 27 + bobY, 4, 20, wingTones.rimHighlight);
      px(ctx, 10, 36 + bobY, 10, 3, goldBase);
      px(ctx, 7, 43 + bobY, 5, 4, royalCol);
    } else {
      const glideY = Math.round(wingPhase * 5) + (isAtk ? -2 : 0);
      drawVRect(ctx, 6, 18 + bobY + glideY, 23, 13, wingTones, { rimTop: true });
      px(ctx, 9, 24 + bobY + glideY, 13, 3, goldBase);
      px(ctx, 6, 20 + bobY + glideY, 5, 4, royalCol);
      px(ctx, 26, 21 + bobY + glideY, 3, 3, claw);
    }

    // 5) CHIẾC CỔ SIÊU DÀI HƯƠU CAO CỔ VƯƠN THẲNG TỚI TRƯỚC (uốn mềm theo neckSwayY)
    const neckX = Math.round(atkX * 0.35);
    const neckY = Math.round(neckSwayY * 0.6 + atkY * 0.4);
    drawVRect(ctx, 25 + neckX, 18 + bobY + neckY, 13, 8, wingTones, { rimTop: true });
    drawVRect(ctx, 27 + neckX, 24 + bobY + neckY, 10, 2, bellyTones, { rimTop: false });

    // 6) ĐẦU & MÀO VƯƠNG MIỆN AZTEC + MỎ GIÁO KHỔNG LỒ BÊN PHẢI (+15% SILHOUETTE)
    const headX = atkX + Math.round(glanceX * 0.7);
    const headY = bobY + atkY + Math.round(neckSwayY + glanceY * 0.5);
    drawVRect(ctx, 35 + headX, 15 + headY, 8, 9, wingTones, { rimTop: true });

    // Mào vương miện dựng đứng trên sống trán & mỏ (đặc sản Quetzalcoatlus)
    const crestH = isMale ? 7 : 4;
    drawVRect(ctx, 39 + headX, 16 - crestH + headY, 8, crestH, royalTones, { rimTop: true });
    px(ctx, 41 + headX, 16 - crestH + 2 + headY, 5, Math.max(2, crestH - 2), goldBase);

    // 7) Mắt uy nghiêm + phản quang 1px
    if (isBlink) {
      px(ctx, 38 + headX, 18 + headY, 3, 1, pal.eye);
    } else {
      px(ctx, 38 + headX, 17 + headY, 3, 3, pal.eyeWhite);
      px(ctx, 39 + headX, 18 + headY, 2, 2, pal.eye);
      px(ctx, 39 + headX, 17 + headY, 1, 1, '#ffffff');
    }

    // 8) Mỏ giáo vàng siêu dài bên phải
    if (peckPhase) {
      drawVRect(ctx, 42 + headX, 16 + headY, 12, 4, goldTones, { rimTop: true });
      px(ctx, 44 + headX, 16 + headY, 9, 2, '#ffffff');
      px(ctx, 41 + headX, 20 + headY, 10, 3, mouthIn);
      px(ctx, 41 + headX, 23 + headY, 11, 2, goldDark);
      // Vệt sáng mổ giáo uy lực
      px(ctx, 53 + headX, 17 + headY, 2, 6, spearGleam);
    } else {
      drawVRect(ctx, 42 + headX, 17 + headY, 12, 5, goldTones, { rimTop: true });
      px(ctx, 44 + headX, 17 + headY, 9, 2, '#ffffff');
      px(ctx, 42 + headX, 21 + headY, 10, 1, goldDark);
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

    const yOff = (tf.inWater ? 8 : 4) * tf.totalScale;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH);
  }

  const QUETZAL_MODEL = {
    id: 'quetzal',
    name: 'Quetzal',
    habitat: 'air',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 92,
    displayH: 92,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Pháo Đài Bầu Trời sải cánh lớn nhất, bán kính chạm rộng ~24%)
    touchRadius: 56,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.34,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -36 },
      up:    { x: 0,   y: -44 },
      left:  { x: -24, y: -36 },
      right: { x: 24,  y: -36 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 3,  y: -29 },
      right: { x: -3, y: -29 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 3,  y: -29 },
      right: { x: -3, y: -29 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -48 },
      left:  { x: -38, y: -30 },
      right: { x: 38,  y: -30 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ đầu mỏ giáo
    muzzleAnchor: {
      down:  { x: 0,   y: -11 },
      up:    { x: 0,   y: -51 },
      left:  { x: -41, y: -30 },
      right: { x: 41,  y: -30 }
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
        wingPhase: isFlapUp ? -1 : isFlapDn ? 1 : 0,
        neckSwayY: isFlapUp ? 1 : isFlapDn ? -1 : 0
      };
      renderQuetzalPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với sải cánh titan toàn biên độ, cổ dài uy nghi & đòn mổ giáo 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const neckSegs = org.neckSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const rawWing = (org.gait && typeof org.gait.wingStroke === 'number')
        ? org.gait.wingStroke
        : ((limbs[0] && limbs[0].y) ? limbs[0].y * 0.65 : 0);
      const n0 = neckSegs[0] || { dx: 0, dy: 0 };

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
        wingPhase: rawWing,
        neckSwayY: n0.dy * 1.4
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderQuetzalPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[QUETZAL_MODEL.id] = QUETZAL_MODEL;
})();



