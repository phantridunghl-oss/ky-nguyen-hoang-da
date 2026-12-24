/**
 * Đường dẫn lưu file: data/models/model_argentavis.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #34 (Đợt 7 — Đại Dương Sâu & Thống Trị Bầu Trời)
 * Loài: Argentavis (id: 'argentavis') — Hệ Không | Tier 2 (Đại Bàng Khổng Lồ, Thú Bay Chiến Đấu & Chở Quặng)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 52x52 (Tier 2 Đại Bàng sải cánh rộng), weightClass 'medium',
 *   limbCount 2 (đôi cánh lông vũ tầng bản rộng + cặp vuốt đại bàng quắp mồi), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 52x52 tái sử dụng.
 * - Giải phẫu đặc trưng: Đôi cánh lông vũ tầng bản rộng xòe nan lông mút cánh (+15% điểm nhấn) màu nâu núi 3 sắc độ thể tích (#6e5849),
 *   vòng bờm cổ lông xù hoàng kim (#f5d293), đầu đại bàng mỏ quặp sắc bén, đuôi quạt bản rộng viền vàng và cặp vuốt đại bàng vàng lớn
 *   (cánh xa & vuốt xa tối hơn ~20% tạo chiều sâu 2.5D), phản quang mắt 1px.
 * - Chi tiết giới tính: Con Đực (♂) bờm lông cổ hoàng kim dựng dày oai vệ + sải cánh mút lông rực rỡ;
 *   Con Cái (♀) thân hình săn chắc gọn thanh với viền lông đuôi sắc nét.
 * - Chuyển động sinh học: Nhịp vỗ cánh đại bàng oai vệ toàn biên độ (wingStroke), đuôi quạt nghiêng lệch pha (tailSegments),
 *   nhịp thở ức lông (breath.ribShiftY), chớp mắt & đảo mắt (glance), đòn QUẮP VUỐT & XÉ MỎ 3 pha
 *   (Anticipation: dang cánh co vuốt -> Strike: chìa mạnh cặp vuốt đại bàng kèm vệt sáng & há mỏ quặp -> Recoil),
 *   hitFlash, KO (rơi nằm nghiêng bệt cánh rũ, mắt nhắm >) & xác thú (isCorpse).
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
   * Dựng hình giải phẫu Đại Bàng Argentavis HD Pixel Art 2.5D vào cell 52x52
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderArgentavisPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const plumTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const bellyTones = {
      base: pal.belly || '#d8c3a5',
      midShadow: farColor(pal.belly || '#d8c3a5', 0.18),
      deep: pal.dark,
      rimHighlight: '#f7eedc'
    };

    const goldBase = pal.accent || '#f5d293';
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

    const talonCol = '#d9a441';
    const talonTones = {
      base: talonCol,
      midShadow: '#a87b29',
      deep: '#785418',
      rimHighlight: '#fae09b',
      farBase: farColor(talonCol, 0.20),
      farMidShadow: farColor('#a87b29', 0.20),
      farRim: farColor('#fae09b', 0.20)
    };

    const elemId = pal.elemId || null;
    const clawGleam = !elemId ? '#ffffff'
      : elemId === 'fire' ? '#ffe0a3'
      : elemId === 'ice' ? '#d9fbff'
      : elemId === 'electric' ? '#ffffb8'
      : elemId === 'shadow' ? '#ebd1ff'
      : '#ffffff';
    const claw = '#1f1b1d';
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
    const wingPhase = Math.max(-1.15, Math.min(1.15, pose.wingPhase || 0));
    const tailShiftY = pose.tailShiftY || 0;

    const grapplePhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Rơi nằm nghiêng bệt đất, cánh lông rũ xòe, đôi vuốt vàng duỗi ngang, mỏ quặp hé, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Đuôi quạt lông vũ nằm ngang bên trái
      drawVRect(ctx, 2, 27, 10, 7, plumTones, { far: true, rimTop: false });
      drawVRect(ctx, 1, 28, 4, 5, goldTones, { rimTop: true });

      // Thân & cánh lông vũ xòe rũ bệt
      drawVEllipse(ctx, 21, 29, 10.5, 6.5, plumTones, { rimTop: true });
      drawVRect(ctx, 10, 27, 20, 8, plumTones, { far: true, rimTop: false }); // Cánh rũ bệt
      px(ctx, 12, 33, 14, 2, goldBase);

      // Đôi chân vuốt vàng duỗi bất lực (chân xa tối ~20%)
      drawVRect(ctx, 18, 34, 8, 3, talonTones, { far: true, rimTop: false });
      px(ctx, 25, 35, 3, 2, claw);
      drawVRect(ctx, 19, 36, 9, 4, talonTones, { rimTop: true });
      px(ctx, 27, 37, 4, 3, claw);

      // Vòng bờm cổ hoàng kim & đầu đại bàng gục sang phải
      drawVRect(ctx, 29, 23, 6, 10, goldTones, { rimTop: true });
      drawVRect(ctx, 33, 22, 9, 9, plumTones, { rimTop: true });
      drawVRect(ctx, 41, 24, 6, 5, goldTones, { rimTop: true }); // Mỏ quặp
      px(ctx, 45, 27, 2, 3, goldDark);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 36, 25, 2, 1, '#12141c');
      px(ctx, 38, 26, 1, 1, '#12141c');
      px(ctx, 36, 27, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const wingY = Math.round(wingPhase * 7.5 - ant * 4 - str * 3 + rec * 2);
      const bobY = Math.round(breathY - wingPhase * 1.4);
      const span = isMale ? 2 : 0;
      const headX = Math.round(glanceX * 1.1);
      const headY = bobY + Math.round(-ant * 1.5 + str * 2.2 - rec * 0.8 + glanceY * 0.5);

      // ĐÔI CÁNH LÔNG VŨ TẦNG BẢN RỘNG XÒE NAN MÚT CÁNH (+15% ĐIỂM NHẤN)
      // Cánh trái (2 tầng lông + 3 nan lông mút cánh tách biệt rõ nét)
      drawVRect(ctx, 4 - span, 14 + bobY + wingY, 15 + span, 8, plumTones, { rimTop: true });
      drawVRect(ctx, 6 - span, 21 + bobY + Math.round(wingY * 0.7), 13 + span, 7, plumTones, { far: true, rimTop: false });
      px(ctx, 1 - span, 16 + bobY + wingY, 4, 3, plumTones.deep);
      px(ctx, 2 - span, 20 + bobY + wingY, 4, 3, goldBase);
      px(ctx, 4 - span, 24 + bobY + Math.round(wingY * 0.7), 4, 3, plumTones.deep);

      // Cánh phải
      drawVRect(ctx, 33, 14 + bobY + wingY, 15 + span, 8, plumTones, { rimTop: true });
      drawVRect(ctx, 33, 21 + bobY + Math.round(wingY * 0.7), 13 + span, 7, plumTones, { far: true, rimTop: false });
      px(ctx, 47 + span, 16 + bobY + wingY, 4, 3, plumTones.deep);
      px(ctx, 46 + span, 20 + bobY + wingY, 4, 3, goldBase);
      px(ctx, 44 + span, 24 + bobY + Math.round(wingY * 0.7), 4, 3, plumTones.deep);

      // Đuôi quạt bản rộng lấp ló phía dưới thân
      const tailY = Math.round(tailShiftY);
      drawVRect(ctx, 19, 32 + bobY + tailY, 14, 7, plumTones, { far: true, rimTop: false });
      drawVRect(ctx, 20, 37 + bobY + tailY, 12, 3, goldTones, { rimTop: false });

      // Thân đại bàng vạm vỡ 2.5D & ức sáng
      drawVEllipse(ctx, 26, 25 + bobY, 8, 8.5, plumTones, { rimTop: true });
      drawVEllipse(ctx, 26, 27 + bobY, 5, 6, bellyTones, { rimTop: false });

      // Đôi vuốt đại bàng vàng lớn (chìa thẳng xuống quắp mồi khi attack)
      const talonDrop = Math.round(-ant * 2 + str * 3.5 - rec * 1);
      drawVRect(ctx, 18, 32 + bobY + talonDrop, 5, 5, talonTones, { rimTop: true });
      px(ctx, 17, 36 + bobY + talonDrop, 6, 4, claw);
      drawVRect(ctx, 29, 32 + bobY + talonDrop, 5, 5, talonTones, { rimTop: true });
      px(ctx, 29, 36 + bobY + talonDrop, 6, 4, claw);
      if (grapplePhase) {
        // Vệt sáng vuốt quắp sắc lẹm
        px(ctx, 16, 40 + bobY + talonDrop, 6, 2, clawGleam);
        px(ctx, 30, 40 + bobY + talonDrop, 6, 2, clawGleam);
      }

      // VÒNG BỜM CỔ LÔNG XÙ HOÀNG KIM ĐẶC TRƯNG ARGENTAVIS
      const ruffW = isMale ? 18 : 15;
      const ruffX = Math.round((CELL_W - ruffW) / 2) + Math.round(headX * 0.5);
      drawVRect(ctx, ruffX, 16 + bobY, ruffW, 6, goldTones, { rimTop: true });
      px(ctx, ruffX + 2, 20 + bobY, ruffW - 4, 3, goldDark);

      // Đầu đại bàng oai phong & đôi mắt sắc lạnh + phản quang 1px
      drawVRect(ctx, 20 + headX, 9 + headY, 12, 10, plumTones, { rimTop: true });
      const eyeGx = Math.round(glanceX * 0.5);
      if (isBlink) {
        px(ctx, 21 + headX, 13 + headY, 3, 1, pal.eye);
        px(ctx, 28 + headX, 13 + headY, 3, 1, pal.eye);
      } else {
        px(ctx, 21 + headX, 12 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 22 + headX + eyeGx, 13 + headY, 2, 2, pal.eye);
        px(ctx, 22 + headX, 12 + headY, 1, 1, '#ffffff');

        px(ctx, 28 + headX, 12 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 28 + headX + eyeGx, 13 + headY, 2, 2, pal.eye);
        px(ctx, 29 + headX, 12 + headY, 1, 1, '#ffffff');
      }

      // Mỏ quặp đại bàng vàng sắc bén
      if (grapplePhase) {
        drawVRect(ctx, 23 + headX, 15 + headY, 6, 8, goldTones, { rimTop: true });
        px(ctx, 24 + headX, 17 + headY, 4, 4, mouthIn);
        px(ctx, 25 + headX, 15 + headY, 2, 5, '#ffffff');
      } else {
        drawVRect(ctx, 23 + headX, 15 + headY, 6, 7, goldTones, { rimTop: true });
        px(ctx, 25 + headX, 15 + headY, 2, 5, '#ffffff');
        px(ctx, 24 + headX, 20 + headY, 4, 2, goldDark);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const wingY = Math.round(wingPhase * 7.5 - ant * 4 - str * 3 + rec * 2);
      const bobY = Math.round(breathY - wingPhase * 1.4);
      const span = isMale ? 2 : 0;
      const headX = Math.round(glanceX * 1.1);
      const tailY = Math.round(tailShiftY);

      // Đôi cánh lông vũ bản rộng xòe nan mút cánh 2 bên
      drawVRect(ctx, 4 - span, 14 + bobY + wingY, 15 + span, 8, plumTones, { rimTop: true });
      drawVRect(ctx, 6 - span, 21 + bobY + Math.round(wingY * 0.7), 13 + span, 8, plumTones, { far: true, rimTop: false });
      px(ctx, 1 - span, 16 + bobY + wingY, 4, 3, plumTones.deep);
      px(ctx, 2 - span, 20 + bobY + wingY, 4, 3, goldBase);

      drawVRect(ctx, 33, 14 + bobY + wingY, 15 + span, 8, plumTones, { rimTop: true });
      drawVRect(ctx, 33, 21 + bobY + Math.round(wingY * 0.7), 13 + span, 8, plumTones, { far: true, rimTop: false });
      px(ctx, 47 + span, 16 + bobY + wingY, 4, 3, plumTones.deep);
      px(ctx, 46 + span, 20 + bobY + wingY, 4, 3, goldBase);

      // Đầu, bờm cổ hoàng kim & lưng rộng 2.5D
      drawVRect(ctx, 20 + headX, 8 + bobY, 12, 9, plumTones, { rimTop: true });
      drawVRect(ctx, 18 + Math.round(headX * 0.5), 15 + bobY, 16, 5, goldTones, { rimTop: true });
      drawVEllipse(ctx, 26, 26 + bobY, 8, 8, plumTones, { rimTop: true });

      // Đuôi quạt lông vũ bản rộng viền hoàng kim (đè lên lưng người cưỡi theo tailOverlayRatio)
      drawVRect(ctx, 17, 32 + bobY + tailY, 18, 9, plumTones, { far: true, rimTop: false });
      drawVRect(ctx, 18, 39 + bobY + tailY, 16, 4, goldTones, { rimTop: true });
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY - wingPhase * 1.8);
    const atkX = Math.round(-ant * 2.2 + str * 3.5 - rec * 1);
    const atkY = Math.round(-ant * 1.2 + str * 1.4);
    const tailY = Math.round(tailShiftY);
    const isUpStroke = wingPhase < -0.35;
    const isDnStroke = wingPhase > 0.35;

    // 1) Đuôi quạt lông vũ bản rộng bên trái (viền chóp vàng, lệch pha tailSegments)
    drawVRect(ctx, 2, 23 + bobY + tailY, 12, 8, plumTones, { far: true, rimTop: true });
    drawVRect(ctx, 1, 24 + bobY + tailY, 4, 6, goldTones, { rimTop: true });

    // 2) Cánh bên xa (tối hơn ~20% tạo chiều sâu 2.5D)
    if (isUpStroke) {
      drawVRect(ctx, 14, 5 + bobY, 15, 17, plumTones, { far: true, rimTop: false });
    } else if (isDnStroke) {
      drawVRect(ctx, 14, 28 + bobY, 15, 16, plumTones, { far: true, rimTop: false });
    } else {
      const glideOff = Math.round(wingPhase * 5);
      drawVRect(ctx, 13, 16 + bobY + glideOff, 15, 10, plumTones, { far: true, rimTop: false });
    }

    // 3) Thân đại bàng chắc khỏe 2.5D & ức sáng
    drawVEllipse(ctx, 22, 27 + bobY, 9, 6.5, plumTones, { rimTop: true });
    drawVRect(ctx, 17, 30 + bobY, 12, 4, bellyTones, { rimTop: false });

    // 4) Đôi vuốt đại bàng vàng lớn (vuốt xa tối ~20%, vươn mạnh về trước quắp mồi khi attack)
    const clawX = Math.round(-ant * 2 + str * 6.5 - rec * 2);
    const clawY = Math.round(-ant * 1.5 + str * 2.5);
    drawVRect(ctx, 19 + Math.round(clawX * 0.7), 32 + bobY + clawY, 5, 4, talonTones, { far: true, rimTop: false });
    px(ctx, 22 + Math.round(clawX * 0.7), 35 + bobY + clawY, 5, 3, claw);
    drawVRect(ctx, 21 + clawX, 33 + bobY + clawY, 6, 5, talonTones, { rimTop: true });
    px(ctx, 24 + clawX, 37 + bobY + clawY, 6, 4, claw);
    if (grapplePhase) {
      // Vệt sáng vuốt quắp sắc bén
      px(ctx, 30 + clawX, 36 + bobY + clawY, 4, 4, clawGleam);
    }

    // 5) CÁNH LÔNG VŨ TẦNG BẢN RỘNG BÊN GẦN (+15% ĐIỂM NHẤN — XÒE NAN LÔNG MÚT CÁNH)
    if (isUpStroke && !grapplePhase) {
      drawVRect(ctx, 14, 4 + bobY, 17, 20, plumTones, { rimTop: true });
      px(ctx, 10, 3 + bobY, 6, 4, plumTones.deep); // Nan lông mút cánh 1
      px(ctx, 9, 8 + bobY, 7, 3, goldBase);        // Nan lông mút cánh 2
      px(ctx, 11, 13 + bobY, 6, 3, plumTones.midShadow);
    } else if (isDnStroke && !grapplePhase) {
      drawVRect(ctx, 14, 24 + bobY, 17, 20, plumTones, { rimTop: false });
      px(ctx, 16, 25 + bobY, 12, 4, plumTones.base);
      px(ctx, 10, 37 + bobY, 6, 4, goldBase);
      px(ctx, 11, 41 + bobY, 6, 4, plumTones.deep);
    } else {
      const glideY = Math.round(wingPhase * 5) + (isAtk ? -3 : 0);
      drawVRect(ctx, 9, 17 + bobY + glideY, 21, 12, plumTones, { rimTop: true });
      px(ctx, 7, 19 + bobY + glideY, 5, 3, goldBase);
      px(ctx, 8, 24 + bobY + glideY, 6, 3, plumTones.deep);
    }

    // 6) Vòng bờm cổ lông xù hoàng kim oai vệ
    const ruffX = 27 + Math.round(atkX * 0.5);
    drawVRect(ctx, ruffX, 17 + bobY + Math.round(atkY * 0.5), isMale ? 8 : 6, 12, goldTones, { rimTop: true });
    px(ctx, ruffX + 1, 25 + bobY + Math.round(atkY * 0.5), isMale ? 6 : 4, 3, goldDark);

    // 7) Đầu đại bàng & mắt sắc lạnh + phản quang 1px
    const headX = atkX + Math.round(glanceX * 0.7);
    const headY = bobY + atkY + Math.round(glanceY * 0.5);
    drawVRect(ctx, 31 + headX, 13 + headY, 10, 10, plumTones, { rimTop: true });
    if (isBlink) {
      px(ctx, 36 + headX, 16 + headY, 3, 1, pal.eye);
    } else {
      px(ctx, 36 + headX, 15 + headY, 3, 3, pal.eyeWhite);
      px(ctx, 37 + headX, 16 + headY, 2, 2, pal.eye);
      px(ctx, 37 + headX, 15 + headY, 1, 1, '#ffffff');
    }

    // 8) Mỏ quặp đại bàng vàng sắc lẹm bên phải
    if (grapplePhase) {
      drawVRect(ctx, 40 + headX, 15 + headY, 8, 4, goldTones, { rimTop: true });
      px(ctx, 42 + headX, 15 + headY, 5, 2, '#ffffff');
      px(ctx, 46 + headX, 18 + headY, 2, 3, goldDark);
      px(ctx, 39 + headX, 19 + headY, 6, 3, mouthIn);
      px(ctx, 39 + headX, 22 + headY, 7, 2, goldDark);
    } else {
      drawVRect(ctx, 40 + headX, 16 + headY, 8, 5, goldTones, { rimTop: true });
      px(ctx, 42 + headX, 16 + headY, 5, 2, '#ffffff');
      px(ctx, 46 + headX, 19 + headY, 2, 4, goldDark); // Móc quặp nhọn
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

  const ARGENTAVIS_MODEL = {
    id: 'argentavis',
    name: 'Argentavis',
    habitat: 'air',
    weightClass: 'medium',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 80,
    displayH: 80,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 đại bàng sải cánh lớn, bán kính chạm rộng ~24%)
    touchRadius: 48,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -34 },
      up:    { x: 0,   y: -36 },
      left:  { x: -18, y: -34 },
      right: { x: 18,  y: -34 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -26 },
      up:    { x: 0,  y: -26 },
      left:  { x: 2,  y: -26 },
      right: { x: -2, y: -26 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -26 },
      up:    { x: 0,  y: -26 },
      left:  { x: 2,  y: -26 },
      right: { x: -2, y: -26 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -22 },
      up:    { x: 0,   y: -38 },
      left:  { x: -27, y: -29 },
      right: { x: 27,  y: -29 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ mỏ đại bàng
    muzzleAnchor: {
      down:  { x: 0,   y: -20 },
      up:    { x: 0,   y: -40 },
      left:  { x: -29, y: -29 },
      right: { x: 29,  y: -29 }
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
        tailShiftY: isFlapUp ? 1 : isFlapDn ? -1 : 0
      };
      renderArgentavisPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với nhịp vỗ cánh lông vũ bản rộng & đòn quắp vuốt đại bàng 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const rawWing = (org.gait && typeof org.gait.wingStroke === 'number')
        ? org.gait.wingStroke
        : ((limbs[0] && limbs[0].y) ? limbs[0].y * 0.65 : 0);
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
        wingPhase: rawWing,
        tailShiftY: t0.dy * 1.4
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderArgentavisPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[ARGENTAVIS_MODEL.id] = ARGENTAVIS_MODEL;
})();



