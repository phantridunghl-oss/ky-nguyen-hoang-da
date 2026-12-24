/**
 * Đường dẫn lưu file: data/models/model_deinonychus.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #05 (Chốt Đợt 1 — Khởi Đầu Thảo Nguyên & Bờ Biển)
 * Loài: Deinonychus (id: 'deinonychus') — Hệ Cạn | Tier 1+ | Raptor Lông Vũ Có Cánh Tay (spd 162)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'light', limbCount 2,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Giải phẫu đặc trưng: Đôi cánh tay lông vũ 2 tầng (xanh lam ngọc #3b808f viền đỏ san hô #ff7059, chóp vàng cho Đực)
 *   tách lớp cánh xa tối 20% và BUNG XÒE NHƯ CHIM ƯNG theo 3 pha vồ chém (Anticipation -> Strike -> Recoil),
 *   mào lông vương miện + bờm cổ xù, quạt lông đuôi hình thoi 4 đốt lệch pha, vuốt liềm cong trắng ngà.
 * - Chuyển động sinh học: nhịp thở lồng ngực, chớp mắt & liếc đầu (glance), sóng đuôi 4 đốt & cổ 2 đốt lệch pha,
 *   bước chạy lò xo vòng cung bám đất (gait.limbs), mắt vàng phản quang 1px, hitFlash, KO & xác thú (isCorpse).
 * - Khóa cứng Yên cưỡi vào spineAnchor & Z-Order 4 hướng (down: đầu/mào/cánh trước đè lên mũi yên).
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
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
   * Dựng hình giải phẫu Deinonychus HD Pixel Art 2.5D vào cell 48x48 (dùng chung cho Bake Sheet & drawLive)
   */
  function renderDeinonychusPose(ctx, dir, pose, pal, shading) {
    const drawVRect = shading && shading.drawVolumetricRect ? shading.drawVolumetricRect : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = shading && shading.drawVolumetricEllipse ? shading.drawVolumetricEllipse : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = shading && shading.farLimbColor ? shading.farLimbColor : (hex) => hex;
    const makeTones = shading && shading.volumetricTones ? shading.volumetricTones : (hex) => ({
      base: hex, midShadow: pal.dark, deepShadow: pal.deep, rimHighlight: pal.light,
      farBase: pal.farBase || pal.dark, farMidShadow: pal.farDark || pal.deep, farRim: pal.farRim || pal.base
    });

    const tealTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const bellyTones = makeTones(pal.belly, 0.20);
    const coralTones = makeTones(pal.accent, 0.20);

    const tealDeep = pal.deep;
    const goldTip = '#ffe169';
    const goldTipFar = farColor(goldTip, 0.20);
    const claw = '#f5f0dc';
    const clawFar = farColor(claw, 0.20);
    const mouthRed = '#b82538';
    const isMale = pal.gender === 'male';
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
    const t2 = pose.tail2 || { dx: 0, dy: 0 };
    const t3 = pose.tail3 || { dx: 0, dy: 0 };
    const n0 = pose.neck0 || { dx: 0, dy: 0 };
    const n1 = pose.neck1 || { dx: 0, dy: 0 };
    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    // Mức độ bung cánh lông vũ theo 3 pha vồ chém (lấy đà nhấc cánh -> bùng lực vung rộng -> giật hồi thu cánh)
    const wingFlare = isAtk ? Math.min(1, ant * 0.75 + str * 1.15 + rec * 0.4) : 0;

    const drawElemFeatherFlecks = (bx, by, bw) => {
      if (!elemId) return;
      if (elemId === 'fire') {
        px(ctx, bx + 2, by + 1, 2, 1, '#ff9426');
        px(ctx, bx + Math.round(bw * 0.6), by + 3, 2, 1, '#ffd242');
      } else if (elemId === 'ice') {
        px(ctx, bx + 2, by, 3, 1, '#d9fbff');
        px(ctx, bx + Math.round(bw * 0.55), by, 2, 1, '#a6eeff');
      } else if (elemId === 'lightning') {
        px(ctx, bx + 2, by + 1, 2, 1, '#ffe545');
        px(ctx, bx + 5, by + 2, 2, 1, '#ffffff');
      } else if (elemId === 'poison') {
        px(ctx, bx + 2, by + 2, 2, 2, '#6eff42');
        px(ctx, bx + Math.round(bw * 0.65), by + 1, 2, 1, '#c4f59a');
      }
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Quạt lông đuôi hình thoi bản lớn nằm bẹt bên trái
      drawVRect(ctx, 1, 27, 9, 7, coralTones, { far: true });
      px(ctx, 2, 28, 6, 4, coralTones.rimHighlight);
      px(ctx, 4, 29, 4, 2, tealTones.rimHighlight);
      drawVRect(ctx, 8, 29, 7, 4, tealTones, { far: true });

      // Chân sau xa tối 20% + vuốt liềm duỗi ngang
      drawVRect(ctx, 14, 34, 9, 4, tealTones, { far: true, noRim: true });
      px(ctx, 21, 36, 4, 2, clawFar);
      px(ctx, 24, 34, 2, 3, claw);
      drawVRect(ctx, 12, 32, 6, 4, tealTones, { deepUnder: true });

      // Thân nằm nghiêng 3 sắc độ thể tích
      drawVEllipse(ctx, 20, 29 + breathY * 0.5, 9, 6, tealTones);
      drawVRect(ctx, 15, 31 + breathY * 0.5, 13, 4, bellyTones, { noRim: true });
      drawElemFeatherFlecks(14, 24, 13);

      // Cánh lông vũ phủ mềm trên hông
      drawVRect(ctx, 16, 26 + breathY * 0.5, 11, 5, tealTones, { deepUnder: true });
      drawVRect(ctx, 16, 30 + breathY * 0.5, 9, 3, coralTones);
      if (isMale) px(ctx, 17, 31 + breathY * 0.5, 5, 1, goldTip);

      // Cổ có bờm lông & Đầu gục xuống đất bên phải
      drawVRect(ctx, 27, 25, 6, 6, tealTones);
      drawVRect(ctx, 26, 24, 4, 6, coralTones, { far: true });
      drawVRect(ctx, 31, 25, 13, 8, tealTones);
      drawVRect(ctx, 33, 31, 10, 2, bellyTones, { noRim: true });
      // Mào lông vương miện xẹp sau gáy
      drawVRect(ctx, 27, 21, isMale ? 8 : 6, 4, coralTones);
      px(ctx, 28, 21, 5, 2, coralTones.rimHighlight);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 34, 27, 2, 1, '#12141c');
      px(ctx, 36, 28, 1, 1, '#12141c');
      px(ctx, 34, 29, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const legLY = Math.round(legFar.y);
      const legRY = Math.round(legNear.y);
      const bobY = Math.round(breathY);
      const atkPush = Math.round(str * 3.0 - ant * 1.8 - rec * 0.9);
      const gx = Math.round(glanceX * 1.4);
      const gy = Math.round(glanceY * 0.8);

      // Quạt lông đuôi hình thoi vẫy sau lưng (tối 20% tách chiều sâu)
      const tailSway = Math.round(t2.dx * 1.25);
      drawVRect(ctx, 20 + tailSway, 11 + bobY, 8, 8, coralTones, { far: true });
      px(ctx, 22 + tailSway, 10 + bobY, 4, 4, coralTones.rimHighlight);

      // Hai chân sau phủ lông đùi + vuốt liềm trắng ngà bám đất vòng cung
      drawVRect(ctx, 14, 29 + bobY + legLY, 6, 11, tealTones, { far: true });
      drawVRect(ctx, 13, 39 + bobY + legLY, 8, 3, tealTones);
      px(ctx, 13, 41 + bobY + legLY, 2, 2, claw);
      px(ctx, 19, 36 + bobY + legLY, 3, 5, claw);
      px(ctx, 20, 35 + bobY + legLY, 2, 2, '#ffffff');

      drawVRect(ctx, 28, 29 + bobY + legRY, 6, 11, tealTones, { far: true });
      drawVRect(ctx, 27, 39 + bobY + legRY, 8, 3, tealTones);
      px(ctx, 33, 41 + bobY + legRY, 2, 2, claw);
      px(ctx, 26, 36 + bobY + legRY, 3, 5, claw);
      px(ctx, 26, 35 + bobY + legRY, 2, 2, '#ffffff');

      // Thân săn mồi 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 26 + bobY, 9, 7, tealTones);
      drawVEllipse(ctx, 24, 28 + bobY, 6, 4, bellyTones, { noRim: true });
      drawElemFeatherFlecks(17, 20 + bobY, 14);

      // ĐÔI CÁNH LÔNG VŨ TAY TRƯỚC (+15% điểm nhấn — bung rộng mượt theo wingFlare!)
      const wSpan = Math.round(7 + wingFlare * 6);
      const wLift = Math.round(-wingFlare * 2.5);
      // Cánh trái
      drawVRect(ctx, 15 - wSpan, 21 + bobY + wLift, wSpan, 7, tealTones);
      drawVRect(ctx, 15 - wSpan, 26 + bobY + wLift, Math.max(5, wSpan - 1), 4, coralTones);
      if (isMale) px(ctx, 16 - wSpan, 28 + bobY + wLift, Math.min(6, wSpan - 2), 2, goldTip);
      px(ctx, 16 - wSpan, 29 + bobY + wLift, 3, 3, claw);
      // Cánh phải
      drawVRect(ctx, 33, 21 + bobY + wLift, wSpan, 7, tealTones);
      drawVRect(ctx, 34, 26 + bobY + wLift, Math.max(5, wSpan - 1), 4, coralTones);
      if (isMale) px(ctx, 34 + Math.max(0, wSpan - 7), 28 + bobY + wLift, Math.min(6, wSpan - 2), 2, goldTip);
      px(ctx, 30 + wSpan, 29 + bobY + wLift, 3, 3, claw);

      // Bờm lông cổ xù & Đầu (liếc đầu sinh học, đè lên mũi yên khi quay down!)
      const hx = 24 + gx + Math.round(n1.dx * 0.4);
      const hy = 12 + bobY + atkPush + gy + Math.round(n1.dy * 0.4);
      drawVRect(ctx, hx - 7, hy + 2, 14, 7, coralTones, { far: true });
      drawVRect(ctx, hx - 5, hy + 2, 10, 7, tealTones);
      px(ctx, hx - 3, hy + 4, 6, 5, bellyTones.base);
      drawVEllipse(ctx, hx, hy, 8, 5, tealTones);

      // Mào lông vương miện đỏ san hô rực rỡ
      const crestH = isMale ? 6 : 4;
      drawVRect(ctx, hx - 7, hy - 5 - crestH, 14, crestH, coralTones);
      px(ctx, hx - 5, hy - 6 - crestH, 10, 3, coralTones.rimHighlight);
      if (isMale) {
        px(ctx, hx - 3, hy - 7 - crestH, 6, 2, goldTip);
      }

      // Mắt săn mồi sắc lẹm + đốm sáng phản quang 1px
      if (isBlink) {
        px(ctx, hx - 7, hy - 1, 4, 1, pal.eye);
        px(ctx, hx + 3, hy - 1, 4, 1, pal.eye);
      } else {
        const pOff = gx > 0 ? 2 : (gx < 0 ? 0 : 1);
        px(ctx, hx - 7, hy - 2, 4, 3, '#ffe545');
        px(ctx, hx - 6 + pOff, hy - 2, 1, 3, pal.eye);
        px(ctx, hx - 7, hy - 2, 1, 1, '#ffffff');

        px(ctx, hx + 3, hy - 2, 4, 3, '#ffe545');
        px(ctx, hx + 4 + pOff, hy - 2, 1, 3, pal.eye);
        px(ctx, hx + 6, hy - 2, 1, 1, '#ffffff');
      }

      // Mõm & Hàm răng (há rộng vồ cắn ở pha Strike)
      drawVRect(ctx, hx - 5, hy + 2, 10, 4, tealTones);
      if (isAtk && str > 0.22) {
        px(ctx, hx - 6, hy + 5, 12, 6, mouthRed);
        px(ctx, hx - 5, hy + 5, 2, 2, claw);
        px(ctx, hx - 1, hy + 5, 2, 2, claw);
        px(ctx, hx + 3, hy + 5, 2, 2, claw);
        drawVRect(ctx, hx - 4, hy + 10, 8, 2, bellyTones, { noRim: true });
      } else {
        px(ctx, hx - 4, hy + 6, 8, 2, tealTones.midShadow);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const legLY = Math.round(legFar.y);
      const legRY = Math.round(legNear.y);
      const bobY = Math.round(breathY);

      // Hai chân sau
      drawVRect(ctx, 14, 29 + bobY + legLY, 6, 11, tealTones, { far: true });
      drawVRect(ctx, 13, 39 + bobY + legLY, 8, 3, tealTones, { far: true });
      drawVRect(ctx, 28, 29 + bobY + legRY, 6, 11, tealTones);
      drawVRect(ctx, 27, 39 + bobY + legRY, 8, 3, tealTones);

      // Cánh lông vũ hai bên hông (bung rộng theo wingFlare)
      const wSpan = Math.round(6 + wingFlare * 5);
      drawVRect(ctx, 15 - wSpan, 20 + bobY, wSpan, 7, tealTones, { far: true });
      drawVRect(ctx, 15 - wSpan, 26 + bobY, wSpan, 4, coralTones, { far: true });
      drawVRect(ctx, 33, 20 + bobY, wSpan, 7, tealTones, { far: true });
      drawVRect(ctx, 33, 26 + bobY, wSpan, 4, coralTones, { far: true });

      // Thân sau phủ lông nhiều tầng 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 25 + bobY, 9, 7, tealTones);
      px(ctx, 20, 19 + bobY, 8, 11, tealDeep);
      drawElemFeatherFlecks(17, 19 + bobY, 14);

      // Đầu & mào lông vương miện phía sau
      const hx = 24 + Math.round(glanceX * 1.1);
      const hy = 12 + bobY + Math.round(n1.dy * 0.4);
      drawVEllipse(ctx, hx, hy, 6, 5, tealTones);
      drawVRect(ctx, hx - 7, hy - 6, 14, isMale ? 8 : 6, coralTones);
      px(ctx, hx - 5, hy - 7, 10, 3, coralTones.rimHighlight);
      if (isMale) px(ctx, hx - 3, hy - 8, 6, 2, goldTip);

      // Đuôi + QUẠT LÔNG ĐUÔI HÌNH THOI 4 đốt lệch pha mượt phía dưới
      const w0 = Math.round(t0.dx * 0.5);
      const w1 = Math.round(t1.dx * 0.9);
      const w2 = Math.round(t2.dx * 1.3);
      const w3 = Math.round(t3.dx * 1.6);
      drawVRect(ctx, 21 + w0, 30 + bobY, 6, 6, tealTones);
      drawVRect(ctx, 16 + w2, 35 + bobY, 16, 8, coralTones);
      px(ctx, 18 + w3, 36 + bobY, 12, 5, coralTones.rimHighlight);
      px(ctx, 21 + w1, 37 + bobY, 6, 5, tealTones.rimHighlight);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Đòn vồ chém 3 pha: Lấy đà (co người nâng cánh) -> Bùng lực (bung cánh vồ & đá vuốt liềm) -> Giật hồi
    const atkX = Math.round(str * 4.5 - ant * 2.6 - rec * 1.5);
    const atkY = Math.round(str * 1.6 - ant * 1.6 + rec * 0.6);
    const tailAtkLift = Math.round(-ant * 2.8 - str * 3.2 + rec * 1.3);

    // 4.1 CHÂN SAU PHÍA XA (tối hơn 20% bằng far: true — bước chạy vòng cung bám đất!)
    const fx = Math.round(17 + legFar.x);
    const fy = Math.round(33 + legFar.y);
    drawVRect(ctx, fx + 1, 27 + bobY + Math.round(legFar.y * 0.4), 5, 7, tealTones, { far: true });
    drawVRect(ctx, fx, fy, 4, 7, tealTones, { far: true, noRim: true });
    drawVRect(ctx, fx - 1, fy + 6, 7, 2, tealTones, { far: true });
    px(ctx, fx + 5, fy + 4, 3, 3, clawFar);

    // 4.2 CÁNH TAY LÔNG VŨ PHÍA XA (tối hơn 20% — vung lộ trước ngực khi chạy/vồ!)
    if (wingFlare > 0.25) {
      drawVRect(ctx, 27 + Math.round(str * 3), 17 + bobY, 10, 7, tealTones, { far: true });
      drawVRect(ctx, 28 + Math.round(str * 3), 22 + bobY, 9, 4, coralTones, { far: true });
      if (isMale) px(ctx, 30 + Math.round(str * 3), 24 + bobY, 5, 2, goldTipFar);
    } else {
      const farSwing = Math.round(-legNear.x * 0.35);
      drawVRect(ctx, 26 + farSwing, 23 + bobY, 7, 5, tealTones, { far: true });
      px(ctx, 27 + farSwing, 26 + bobY, 6, 2, coralTones.farBase);
    }

    // 4.3 QUẠT LÔNG ĐUÔI HÌNH THOI BẢN RỘNG 4 ĐỐT LỆCH PHA BÊN TRÁI
    const ty0 = Math.round(t0.dy * 0.45 + tailAtkLift * 0.35);
    const ty1 = Math.round(t1.dy * 0.75 + tailAtkLift * 0.65);
    const ty2 = Math.round(t2.dy * 1.05 + tailAtkLift * 0.90);
    const ty3 = Math.round(t3.dy * 1.35 + tailAtkLift * 1.15);

    const fanW = isMale ? 11 : 9;
    drawVRect(ctx, 9, 21 + bobY + ty0, 8, 5, tealTones);
    px(ctx, 11, 21 + bobY + ty1, 5, 2, tealTones.rimHighlight);
    drawVRect(ctx, 1, 19 + bobY + ty2, fanW, 8, coralTones);
    px(ctx, 2, 20 + bobY + ty2, Math.max(3, fanW - 3), 5, coralTones.rimHighlight);
    px(ctx, 4, 21 + bobY + ty1, Math.max(3, fanW - 5), 3, tealTones.rimHighlight);
    if (isMale) px(ctx, 1, 21 + bobY + ty3, 2, 3, goldTip);

    // 4.4 THÂN SĂN MỒI 3 SẮC ĐỘ THỂ TÍCH
    drawVEllipse(ctx, 22, 24 + bobY, 8, 5, tealTones);
    drawVRect(ctx, 18, 27 + bobY, 11, 3, bellyTones, { noRim: true });
    drawElemFeatherFlecks(16, 19 + bobY, 13);

    // 4.5 CHÂN SAU PHÍA GẦN (đùi phủ lông + vuốt liềm trắng ngà đá vút khi Strike!)
    const kickY = Math.round(-str * 4.5 + ant * 1.0);
    const kickX = Math.round(str * 4.2 - ant * 1.5);
    const nx = Math.round(19 + legNear.x + kickX);
    const ny = Math.round(32 + legNear.y + kickY);
    drawVEllipse(ctx, Math.round(21 + legNear.x * 0.45 + kickX * 0.35), 29 + bobY + Math.round(legNear.y * 0.35), 4, 4, tealTones);
    drawVRect(ctx, nx, ny, 4, 8, tealTones);
    drawVRect(ctx, nx, ny + 7, 7, 2, tealTones);
    px(ctx, nx + 6, ny + 3, 4, 5, claw);
    px(ctx, nx + 8, ny + 2, 3, 2, '#ffffff');

    // 4.6 CÁNH TAY LÔNG VŨ PHÍA GẦN (+15% điểm nhấn — bung rộng vồ chém theo 3 pha!)
    if (wingFlare > 0.25) {
      const wx = Math.round(22 + str * 2.5 - ant * 2.0);
      const wy = Math.round(18 + bobY - ant * 2.5);
      drawVRect(ctx, wx, wy, 12, 7, tealTones);
      drawVRect(ctx, wx + 1, wy + 5, 11, 5, coralTones);
      px(ctx, wx + 4, wy + 8, 6, 2, isMale ? goldTip : coralTones.rimHighlight);
      px(ctx, wx + 11, wy + 6, 4, 4, claw);
      if (str > 0.3) {
        px(ctx, wx + 14, wy + 4, 2, 7, '#ffffff'); // Vệt chém chảy máu sắc nét
      }
    } else {
      const wingSwing = Math.round(legNear.x * 0.45);
      drawVRect(ctx, 21 + wingSwing, 22 + bobY, 10, 6, tealTones, { deepUnder: true });
      drawVRect(ctx, 20 + wingSwing, 26 + bobY, 9, 4, coralTones);
      if (isMale) px(ctx, 21 + wingSwing, 28 + bobY, 5, 2, goldTip);
      px(ctx, 30 + wingSwing, 26 + bobY, 3, 3, claw);
    }

    // 4.7 CỔ CÓ BỜM LÔNG XÙ 2 ĐỐT LỆCH PHA & ĐẦU SẮC BÉN
    const n0x = Math.round(n0.dx * 0.35 + atkX * 0.4);
    const n0y = Math.round(n0.dy * 0.35 + atkY * 0.4);
    const hx = 27 + atkX + Math.round(n1.dx * 0.55 + glanceX * 0.9);
    const hy = 9 + bobY + atkY + Math.round(n1.dy * 0.55 + glanceY * 0.8);

    drawVRect(ctx, 24 + n0x, 15 + bobY + n0y, 4, 6, coralTones, { far: true }); // Bờm gáy xù
    drawVRect(ctx, 26 + n0x, 14 + bobY + n0y, 6, 9, tealTones);
    px(ctx, 28 + n0x, 16 + bobY + n0y, 4, 6, bellyTones.base);
    drawVRect(ctx, hx, hy, 10, 8, tealTones);

    // MÀO LÔNG VƯƠNG MIỆN ĐỎ SAN HÔ VUỐT NGƯỢC (+15% điểm nhấn)
    const cLen = isMale ? 10 : 7;
    drawVRect(ctx, hx + 4 - cLen, hy - 5, cLen, 6, coralTones);
    px(ctx, hx + 5 - cLen, hy - 5, Math.max(2, cLen - 2), 3, coralTones.rimHighlight);
    if (isMale) {
      px(ctx, hx + 3 - cLen, hy - 6, 4, 2, goldTip);
    }

    // Mắt vàng đồng tử dọc + đốm sáng phản quang 1px
    if (isBlink) {
      px(ctx, hx + 5, hy + 3, 3, 1, pal.eye);
    } else {
      const lookOff = glanceX > 0.3 ? 1 : 0;
      px(ctx, hx + 5, hy + 1, 3, 3, '#ffe545');
      px(ctx, hx + 6 + lookOff, hy + 1, 1, 3, pal.eye);
      px(ctx, hx + 5, hy + 1, 1, 1, '#ffffff');
    }

    // Mõm dài & Hàm răng sắc (há rộng vồ cắn ở pha Strike)
    if (isAtk && str > 0.22) {
      drawVRect(ctx, hx + 9, hy, 9, 4, tealTones);
      px(ctx, hx + 10, hy + 4, 2, 2, claw);
      px(ctx, hx + 14, hy + 4, 2, 2, claw);
      px(ctx, hx + 8, hy + 4, 7, 3, mouthRed);
      drawVRect(ctx, hx + 8, hy + 7, 9, 2, bellyTones, { noRim: true });
      px(ctx, hx + 12, hy + 6, 2, 1, claw);
    } else {
      drawVRect(ctx, hx + 9, hy + 2, 9, 4, tealTones);
      px(ctx, hx + 16, hy + 3, 1, 1, tealDeep);
      drawVRect(ctx, hx + 8, hy + 6, 9, 2, bellyTones, { noRim: true });
    }
  }

  /**
   * Tổng hợp Offscreen 1px Crisp Outline + HitFlash + Corpse Darken (0% shadowBlur, 0 getImageData!)
   */
  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = pal.outline || '#0b0d12';
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.globalCompositeOperation = 'source-over';
    LIVE_OUT_CTX.globalAlpha = 1;
    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    if (tf.isCorpse || fAlpha > 0) {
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

  const DEINONYCHUS_MODEL = {
    id: 'deinonychus',
    name: 'Deinonychus',
    habitat: 'land',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 60,
    displayH: 60,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (chạm dễ ở tốc độ cực nhanh spd 162)
    touchRadius: 38,

    // Tỷ lệ cắt Z-Order 4 hướng (khi quay down đầu/mào/cánh trước đè lên mũi yên)
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.45,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -30 },
      up:    { x: 0,   y: -30 },
      left:  { x: -14, y: -28 },
      right: { x: 14,  y: -28 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -17 },
      up:    { x: 0,  y: -18 },
      left:  { x: 0,  y: -17 },
      right: { x: 0,  y: -17 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -17 },
      up:    { x: 0,  y: -18 },
      left:  { x: 0,  y: -17 },
      right: { x: 0,  y: -17 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -21 },
      up:    { x: 0,   y: -27 },
      left:  { x: -22, y: -23 },
      right: { x: 22,  y: -23 }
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
        tail0: { dx: isWalkA ? -1 : isWalkB ? 1 : 0, dy: isWalkA ? 0.5 : isWalkB ? -0.5 : 0 },
        tail1: { dx: isWalkA ? -1.5 : isWalkB ? 1.5 : 0, dy: isWalkA ? 1 : isWalkB ? -1 : 0 },
        tail2: { dx: isWalkA ? -2 : isWalkB ? 2 : 0, dy: isWalkA ? 1.5 : isWalkB ? -1.5 : 0 },
        tail3: { dx: isWalkA ? -2.5 : isWalkB ? 2.5 : 0, dy: isWalkA ? 2 : isWalkB ? -2 : 0 },
        neck0: { dx: 0, dy: 0 },
        neck1: { dx: 0, dy: 0 },
        legFar: { x: isWalkA ? -4.5 : isWalkB ? 4.5 : 0, y: isWalkA ? -3 : 0 },
        legNear: { x: isWalkA ? 4.5 : isWalkB ? -4.5 : 0, y: isWalkB ? -3 : 0 }
      };
      renderDeinonychusPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với đôi cánh tay bung 3 pha, quạt đuôi hình thoi 4 đốt & bước chạy lò xo (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const neckSegs = org.neckSegments || [];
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
        tail1: tailSegs[1] || { dx: 0, dy: 0 },
        tail2: tailSegs[2] || { dx: 0, dy: 0 },
        tail3: tailSegs[3] || { dx: 0, dy: 0 },
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        neck1: neckSegs[1] || { dx: 0, dy: 0 },
        legFar: limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderDeinonychusPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[DEINONYCHUS_MODEL.id] = DEINONYCHUS_MODEL;
})();



