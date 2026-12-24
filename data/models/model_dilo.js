/**
 * Đường dẫn lưu file: data/models/model_dilo.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #03 (Đợt 1 — Khởi Đầu Thảo Nguyên & Bờ Biển)
 * Loài: Dilophosaurus (id: 'dilo') — Hệ Cạn | Tier 1 | Carnivore | Phun độc tầm xa
 * Chuẩn v1.8.7 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.7: weightClass 'light', limbCount 2,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Giải phẫu đặc trưng: Đôi mào bán nguyệt cam rực tách lớp 2.5D (mào xa tối 20%), diềm cổ xếp gọn khi đứng/đi
 *   và BUNG XÒE QUẠT RỰC RỠ theo 3 pha tấn công (Lấy đà nạp độc -> Phun tia độc xanh dạ quang #8aff42 -> Giật hồi),
 *   thân vảy xanh ngọc vằn rừng 3 sắc độ thể tích, mắt bò sát vàng phản quang 1px.
 * - Chuyển động sinh học: nhịp thở lồng ngực, chớp mắt & liếc đầu (glance), sóng đuôi 4 đốt & cổ 2 đốt lệch pha,
 *   bước chạy 2 chân vòng cung bám đất (gait.limbs), hitFlash, KO & xác thú (isCorpse).
 * - Khóa cứng Yên cưỡi vào spineAnchor & Z-Order 4 hướng (down: đầu/mào/diềm cổ đè lên mũi yên).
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
   * Dựng hình giải phẫu Dilophosaurus HD Pixel Art 2.5D vào cell 48x48 (dùng chung cho Bake Sheet & drawLive)
   */
  function renderDiloPose(ctx, dir, pose, pal, shading) {
    const drawVRect = shading && shading.drawVolumetricRect ? shading.drawVolumetricRect : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = shading && shading.drawVolumetricEllipse ? shading.drawVolumetricEllipse : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = shading && shading.farLimbColor ? shading.farLimbColor : (hex) => hex;
    const makeTones = shading && shading.volumetricTones ? shading.volumetricTones : (hex) => ({
      base: hex, midShadow: pal.dark, deepShadow: pal.deep, rimHighlight: pal.light,
      farBase: pal.farBase || pal.dark, farMidShadow: pal.farDark || pal.deep, farRim: pal.farRim || pal.base
    });

    const skinTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const bellyTones = makeTones(pal.belly, 0.20);
    const frillTones = makeTones(pal.accent, 0.20);

    const skinDeep = pal.deep;
    const venom = '#8aff42';      // Độc tố xanh dạ quang khớp đạn phun độc
    const venomL = '#d4ffad';     // Lõi giọt độc sáng chói
    const claw = '#e8dfc5';       // Móng vuốt & nanh trắng ngà
    const clawFar = farColor(claw, 0.20);
    const mouthDark = '#3a1d2e';  // Khoang miệng sẫm làm bật giọt độc
    const isMale = pal.gender === 'male';
    const elemId = pal.elemId || null;

    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const isAlert = !!pose.isAlert;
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

    // Mức độ bung quạt diềm cổ mượt theo 3 pha tấn công (hoặc nhấp nhẹ khi cảnh giác alert)
    const frillFlare = isAtk
      ? Math.min(1, ant * 0.85 + str * 1.15 + rec * 0.45)
      : (isAlert ? 0.35 : 0);

    const drawElemScaleFlecks = (bx, by, bw) => {
      if (!elemId) return;
      if (elemId === 'fire') {
        px(ctx, bx + 2, by + 1, 2, 1, '#ff9426');
        px(ctx, bx + Math.round(bw * 0.58), by + 3, 2, 1, '#ffd242');
      } else if (elemId === 'ice') {
        px(ctx, bx + 2, by, 3, 1, '#d9fbff');
        px(ctx, bx + Math.round(bw * 0.52), by, 2, 1, '#a6eeff');
      } else if (elemId === 'lightning') {
        px(ctx, bx + 2, by + 1, 2, 1, '#ffe545');
        px(ctx, bx + 5, by + 2, 2, 1, '#ffffff');
      } else if (elemId === 'poison') {
        px(ctx, bx + 2, by + 2, 2, 2, '#6eff42');
        px(ctx, bx + Math.round(bw * 0.62), by + 1, 2, 1, '#c4f59a');
      }
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi dài nằm bẹt bên trái
      drawVRect(ctx, 3, 30, 11, 4, skinTones, { far: true });
      px(ctx, 7, 30, 2, 3, skinDeep);

      // Chân sau xa tối hơn 20% duỗi ngang
      drawVRect(ctx, 15, 35, 9, 4, skinTones, { far: true, noRim: true });
      px(ctx, 22, 37, 4, 2, clawFar);
      // Đùi gần
      drawVRect(ctx, 12, 33, 6, 4, skinTones, { deepUnder: true });

      // Thân nằm nghiêng 3 sắc độ thể tích + vằn rừng
      drawVEllipse(ctx, 20, 29 + breathY * 0.5, 9, 6, skinTones);
      px(ctx, 16, 24 + breathY * 0.5, 2, 5, skinDeep);
      px(ctx, 21, 24 + breathY * 0.5, 2, 5, skinDeep);
      drawVRect(ctx, 15, 31 + breathY * 0.5, 13, 4, bellyTones, { noRim: true });
      drawElemScaleFlecks(14, 24, 13);

      // Diềm cổ xẹp gọn trên cổ
      drawVRect(ctx, 26, 24, 5, 6, frillTones, { far: true });
      px(ctx, 27, 25, 3, 4, frillTones.base);

      // Tay trước buông lơi
      drawVRect(ctx, 25, 33, 4, 2, skinTones, { far: true, noRim: true });
      px(ctx, 28, 34, 2, 1, claw);

      // Đầu & đôi mào bán nguyệt gục xuống đất bên phải
      drawVRect(ctx, 30, 25, 13, 8, skinTones);
      drawVRect(ctx, 32, 31, 10, 2, bellyTones, { noRim: true });
      drawVRect(ctx, 33, 21, 8, 4, frillTones);
      if (isMale) {
        px(ctx, 35, 20, 5, 2, frillTones.rimHighlight);
      }

      // Mắt nhắm chữ > sắc nét
      px(ctx, 33, 27, 2, 1, '#12141c');
      px(ctx, 35, 28, 1, 1, '#12141c');
      px(ctx, 33, 29, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const legLY = Math.round(legFar.y);
      const legRY = Math.round(legNear.y);
      const bobY = Math.round(breathY);
      const atkPush = Math.round(str * 2.6 - ant * 1.6 - rec * 0.8);
      const gx = Math.round(glanceX * 1.4);
      const gy = Math.round(glanceY * 0.8);

      // Đuôi cong vẫy sau lưng (tối hơn 20% để tách chiều sâu)
      const tailSway = Math.round(t2.dx * 1.15);
      drawVRect(ctx, 21 + tailSway, 15 + bobY, 6, 8, skinTones, { far: true });

      // Hai chân sau vững + móng vuốt bám đất vòng cung
      drawVRect(ctx, 15, 30 + bobY + legLY, 5, 10, skinTones, { far: true });
      drawVRect(ctx, 14, 39 + bobY + legLY, 7, 3, skinTones);
      px(ctx, 14, 41 + bobY + legLY, 2, 2, claw);
      px(ctx, 19, 41 + bobY + legLY, 2, 2, claw);

      drawVRect(ctx, 28, 30 + bobY + legRY, 5, 10, skinTones, { far: true });
      drawVRect(ctx, 27, 39 + bobY + legRY, 7, 3, skinTones);
      px(ctx, 27, 41 + bobY + legRY, 2, 2, claw);
      px(ctx, 32, 41 + bobY + legRY, 2, 2, claw);

      // Thân gọn săn mồi 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 26 + bobY, 9, 6, skinTones);
      drawVEllipse(ctx, 24, 28 + bobY, 6, 4, bellyTones, { noRim: true });
      drawElemScaleFlecks(17, 20 + bobY, 14);

      // Hai tay trước (giơ rộng khi lấy đà & phun độc)
      const armOut = Math.round((str + ant * 0.65) * 3);
      drawVRect(ctx, 12 - armOut, 24 + bobY, 4, 5, skinTones, { far: true });
      px(ctx, 12 - armOut, 28 + bobY, 2, 2, claw);
      drawVRect(ctx, 32 + armOut, 24 + bobY, 4, 5, skinTones, { far: true });
      px(ctx, 34 + armOut, 28 + bobY, 2, 2, claw);

      const hx = 24 + gx + Math.round(n1.dx * 0.4);
      const hy = 12 + bobY + atkPush + gy + Math.round(n1.dy * 0.4);

      // DIỀM CỔ ĐẶC TRƯNG: Xòe quạt rực rỡ 2 bên theo frillFlare (đè lên mũi yên khi quay down!)
      if (frillFlare > 0.25) {
        const fw = Math.round(4 + frillFlare * 8);
        const fh = Math.round(7 + frillFlare * 6);
        const fy = hy - 4;
        // Quạt diềm trái
        drawVRect(ctx, hx - 7 - fw, fy, fw, fh, frillTones);
        px(ctx, hx - 6 - fw, fy + 2, Math.max(2, fw - 4), fh - 4, frillTones.midShadow);
        px(ctx, hx - 6 - fw, fy + 3, Math.min(4, fw - 2), 2, frillTones.rimHighlight);
        px(ctx, hx - 6 - fw, fy + fh - 4, Math.min(4, fw - 2), 2, frillTones.rimHighlight);
        // Quạt diềm phải
        drawVRect(ctx, hx + 7, fy, fw, fh, frillTones);
        px(ctx, hx + 9, fy + 2, Math.max(2, fw - 4), fh - 4, frillTones.midShadow);
        px(ctx, hx + 7 + Math.max(1, fw - 5), fy + 3, Math.min(4, fw - 2), 2, frillTones.rimHighlight);
        px(ctx, hx + 7 + Math.max(1, fw - 5), fy + fh - 4, Math.min(4, fw - 2), 2, frillTones.rimHighlight);

        if (isMale && frillFlare > 0.6) {
          // Đốm độc phát sáng trên rìa quạt diềm con Đực
          px(ctx, hx - 5 - fw, fy + 5, 2, 2, venom);
          px(ctx, hx + 5 + fw, fy + 5, 2, 2, venom);
        }
      } else {
        // Diềm cổ xếp gọn ôm 2 bên cổ (tối hơn 20% khi cụp)
        drawVRect(ctx, hx - 9, hy + 1, 4, 7, frillTones, { far: true });
        px(ctx, hx - 8, hy + 2, 2, 5, frillTones.base);
        drawVRect(ctx, hx + 5, hy + 1, 4, 7, frillTones, { far: true });
        px(ctx, hx + 6, hy + 2, 2, 5, frillTones.base);
      }

      // Cổ & Đầu 3 sắc độ thể tích
      drawVRect(ctx, hx - 5, hy + 2, 10, 7, skinTones);
      px(ctx, hx - 3, hy + 4, 6, 5, bellyTones.base);
      drawVEllipse(ctx, hx, hy, 7, 5, skinTones);

      // Đôi mào bán nguyệt trên đỉnh đầu (biểu tượng Dilophosaurus)
      const crestH = isMale ? 5 : 4;
      drawVRect(ctx, hx - 6, hy - 5 - crestH, 4, crestH, frillTones);
      px(ctx, hx - 5, hy - 5 - crestH, 2, 2, frillTones.rimHighlight);
      drawVRect(ctx, hx + 2, hy - 5 - crestH, 4, crestH, frillTones);
      px(ctx, hx + 3, hy - 5 - crestH, 2, 2, frillTones.rimHighlight);

      // Mắt bò sát vàng rực + đốm sáng phản quang 1px
      if (isBlink) {
        px(ctx, hx - 6, hy - 1, 3, 1, pal.eye);
        px(ctx, hx + 3, hy - 1, 3, 1, pal.eye);
      } else {
        const pOff = gx > 0 ? 2 : (gx < 0 ? 0 : 1);
        px(ctx, hx - 6, hy - 2, 3, 3, '#ffe545');
        px(ctx, hx - 6 + pOff, hy - 2, 1, 3, pal.eye);
        px(ctx, hx - 6, hy - 2, 1, 1, '#ffffff');

        px(ctx, hx + 3, hy - 2, 3, 3, '#ffe545');
        px(ctx, hx + 3 + pOff, hy - 2, 1, 3, pal.eye);
        px(ctx, hx + 5, hy - 2, 1, 1, '#ffffff');
      }

      // Mõm & Phun nọc độc xanh dạ quang (tụ độc ở Anticipation, phun rực ở Strike)
      drawVRect(ctx, hx - 4, hy + 2, 8, 4, skinTones);
      if (isAtk && (str > 0.2 || ant > 0.45)) {
        px(ctx, hx - 5, hy + 5, 10, 6, mouthDark);
        px(ctx, hx - 4, hy + 5, 2, 2, claw);
        px(ctx, hx + 2, hy + 5, 2, 2, claw);
        const vSz = str > 0.2 ? 4 : 2;
        const vOff = str > 0.2 ? 0 : 1;
        px(ctx, hx - 2 + vOff, hy + 6 + vOff, vSz, vSz, venom);
        px(ctx, hx - 1, hy + 7, 2, 2, venomL);
        drawVRect(ctx, hx - 4, hy + 10, 8, 2, bellyTones, { noRim: true });
      } else {
        px(ctx, hx - 3, hy + 6, 6, 2, skinTones.midShadow);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const legLY = Math.round(legFar.y);
      const legRY = Math.round(legNear.y);
      const bobY = Math.round(breathY);

      // Hai chân sau
      drawVRect(ctx, 15, 30 + bobY + legLY, 5, 10, skinTones, { far: true });
      drawVRect(ctx, 14, 39 + bobY + legLY, 7, 3, skinTones, { far: true });
      drawVRect(ctx, 28, 30 + bobY + legRY, 5, 10, skinTones);
      drawVRect(ctx, 27, 39 + bobY + legRY, 7, 3, skinTones);

      // Thân sau có vằn rừng đậm & sống lưng cam (3 sắc độ thể tích)
      drawVEllipse(ctx, 24, 25 + bobY, 9, 7, skinTones);
      px(ctx, 17, 21 + bobY, 14, 2, skinDeep);
      px(ctx, 17, 26 + bobY, 14, 2, skinDeep);
      drawVRect(ctx, 22, 19 + bobY, 4, 11, frillTones, { far: true });
      drawElemScaleFlecks(17, 19 + bobY, 14);

      const hx = 24 + Math.round(glanceX * 1.1);
      const hy = 12 + bobY + Math.round(n1.dy * 0.4);

      // Diềm cổ phía sau (xòe rộng khi phun độc)
      if (frillFlare > 0.25) {
        const fw = Math.round(4 + frillFlare * 7);
        const fh = Math.round(6 + frillFlare * 6);
        drawVRect(ctx, hx - 7 - fw, hy - 4, fw, fh, frillTones, { far: true });
        px(ctx, hx - 5 - fw, hy - 2, Math.max(2, fw - 4), fh - 4, frillTones.base);
        drawVRect(ctx, hx + 7, hy - 4, fw, fh, frillTones, { far: true });
        px(ctx, hx + 9, hy - 2, Math.max(2, fw - 4), fh - 4, frillTones.base);
      } else {
        drawVRect(ctx, hx - 9, hy + 1, 4, 6, frillTones, { far: true });
        drawVRect(ctx, hx + 5, hy + 1, 4, 6, frillTones, { far: true });
      }

      // Đầu & đôi mào sau
      drawVEllipse(ctx, hx, hy, 6, 5, skinTones);
      const crestH = isMale ? 5 : 4;
      drawVRect(ctx, hx - 5, hy - 5 - crestH, 3, crestH, frillTones);
      drawVRect(ctx, hx + 2, hy - 5 - crestH, 3, crestH, frillTones);

      // Đuôi vằn 4 đốt lệch pha mượt vẫy phía dưới
      const w0 = Math.round(t0.dx * 0.5);
      const w1 = Math.round(t1.dx * 0.9);
      const w2 = Math.round(t2.dx * 1.25);
      const w3 = Math.round(t3.dx * 1.6);
      drawVRect(ctx, 20 + w0, 29 + bobY, 8, 5, skinTones);
      drawVRect(ctx, 21 + w1, 33 + bobY, 6, 5, skinTones);
      px(ctx, 21 + w1, 33 + bobY, 6, 2, skinDeep);
      drawVRect(ctx, 22 + w2, 37 + bobY, 4, 4, skinTones, { far: true });
      px(ctx, 22 + w3, 40 + bobY, 4, 3, frillTones.midShadow);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Đòn phun độc 3 pha: Lấy đà (co cổ nạp độc) -> Phun mạnh -> Giật hồi
    const atkX = Math.round(str * 3.8 - ant * 2.4 - rec * 1.4);
    const atkY = Math.round(str * 1.6 - ant * 1.4 + rec * 0.5);
    const tailAtkLift = Math.round(-ant * 2.4 - str * 2.8 + rec * 1.1);

    // 4.1 CHÂN SAU PHÍA XA (tối hơn 20% bằng far: true — quỹ đạo vòng cung bám đất!)
    const fx = Math.round(17 + legFar.x);
    const fy = Math.round(33 + legFar.y);
    drawVRect(ctx, fx + 1, 28 + bobY + Math.round(legFar.y * 0.4), 5, 6, skinTones, { far: true });
    drawVRect(ctx, fx, fy, 4, 7, skinTones, { far: true, noRim: true });
    drawVRect(ctx, fx - 1, fy + 6, 6, 2, skinTones, { far: true });
    px(ctx, fx + 4, fy + 7, 2, 1, clawFar);

    // 4.2 TAY TRƯỚC PHÍA XA (tối hơn 20%)
    const clawX = Math.round(str * 3.0 - ant * 1.2);
    drawVRect(ctx, 27 + clawX, 24 + bobY, 3, 3, skinTones, { far: true, noRim: true });
    px(ctx, 30 + clawX, 26 + bobY, 2, 1, clawFar);

    // 4.3 ĐUÔI VẰN 4 ĐỐT LỆCH PHA MƯỢT (sóng cân bằng sinh học)
    const ty0 = Math.round(t0.dy * 0.45 + tailAtkLift * 0.35);
    const ty1 = Math.round(t1.dy * 0.75 + tailAtkLift * 0.65);
    const ty2 = Math.round(t2.dy * 1.05 + tailAtkLift * 0.90);
    const ty3 = Math.round(t3.dy * 1.35 + tailAtkLift * 1.15);

    drawVRect(ctx, 11, 21 + bobY + ty0, 6, 5, skinTones);
    px(ctx, 12, 21 + bobY + ty0, 3, 2, frillTones.midShadow);
    drawVRect(ctx, 7, 21 + bobY + ty1, 5, 4, skinTones);
    px(ctx, 9, 21 + bobY + ty1, 2, 3, skinDeep);
    drawVRect(ctx, 4, 22 + bobY + ty2, 4, 3, skinTones);
    px(ctx, 5, 22 + bobY + ty2, 2, 2, skinDeep);
    drawVRect(ctx, 1, 22 + bobY + ty3, 4, 2, skinTones, { noShadow: true });

    // 4.4 THÂN CHẮC KHỎE 3 SẮC ĐỘ THỂ TÍCH + VẰN RỪNG ĐẬM
    drawVEllipse(ctx, 21, 24 + bobY, 8, 5, skinTones);
    px(ctx, 17, 19 + bobY, 2, 6, skinDeep);
    px(ctx, 22, 19 + bobY, 2, 6, skinDeep);
    drawVRect(ctx, 18, 27 + bobY, 10, 3, bellyTones, { noRim: true });
    drawElemScaleFlecks(16, 19 + bobY, 12);

    // 4.5 CHÂN SAU PHÍA GẦN (đùi khỏe, cẳng linh hoạt bám đất vòng cung)
    const nx = Math.round(20 + legNear.x);
    const ny = Math.round(32 + legNear.y);
    drawVEllipse(ctx, Math.round(22 + legNear.x * 0.45), 29 + bobY + Math.round(legNear.y * 0.35), 3, 4, skinTones);
    drawVRect(ctx, nx, ny, 4, 8, skinTones);
    drawVRect(ctx, nx, ny + 7, 6, 2, skinTones);
    px(ctx, nx + 5, ny + 7, 2, 2, claw);

    // 4.6 TAY TRƯỚC PHÍA GẦN (có vuốt vươn ra khi phun độc)
    drawVRect(ctx, 26 + clawX, 25 + bobY, 4, 3, skinTones);
    drawVRect(ctx, 29 + clawX, 26 + bobY, 3, 2, skinTones);
    px(ctx, 31 + clawX, 27 + bobY, 2, 2, claw);

    // 4.7 CỔ CONG 2 ĐỐT LỆCH PHA & QUẠT DIỀM CỔ
    const n0x = Math.round(n0.dx * 0.35 + atkX * 0.4);
    const n0y = Math.round(n0.dy * 0.35 + atkY * 0.4);
    const hx = 27 + atkX + Math.round(n1.dx * 0.55 + glanceX * 0.9);
    const hy = 9 + bobY + atkY + Math.round(n1.dy * 0.55 + glanceY * 0.8);

    // Diềm cổ phía xa (tối hơn 20% lộ nhẹ sau gáy khi xòe quạt)
    if (frillFlare > 0.35) {
      drawVRect(ctx, hx - 9, hy - 3, 6, 12, frillTones, { far: true });
    }

    drawVRect(ctx, 25 + n0x, 14 + bobY + n0y, 6, 9, skinTones);
    px(ctx, 27 + n0x, 16 + bobY + n0y, 4, 6, bellyTones.base);

    // Quạt diềm cổ phía gần (bung xòe lớn theo frillFlare, xếp gọn sau gáy khi đứng/đi)
    if (frillFlare > 0.25) {
      const fw = Math.round(4 + frillFlare * 6);
      const fh = Math.round(7 + frillFlare * 8);
      drawVRect(ctx, hx - 7, hy - 2, fw, fh, frillTones);
      px(ctx, hx - 5, hy, Math.max(2, fw - 3), fh - 4, frillTones.midShadow);
      px(ctx, hx - 6, hy + 1, 4, 2, frillTones.rimHighlight);
      px(ctx, hx - 6, hy + fh - 5, 4, 2, frillTones.rimHighlight);
      if (isMale && frillFlare > 0.6) {
        px(ctx, hx - 5, hy + 4, 2, 2, venom);
      }
    } else {
      drawVRect(ctx, hx - 4, hy + 4, 4, 7, frillTones, { far: true });
      px(ctx, hx - 3, hy + 5, 2, 5, frillTones.base);
    }

    // 4.8 ĐẦU & ĐÔI MÀO BÁN NGUYỆT TÁCH LỚP 2.5D (+15% kích thước)
    const cH = isMale ? 5 : 4;
    // Mào bán nguyệt phía xa (tối hơn 20%, nhô nhẹ phía trên tạo cảm giác 2 mào song song thật sự!)
    drawVRect(ctx, hx + 4, hy - cH - 1, 8, cH, frillTones, { far: true });

    // Hộp sọ 3 sắc độ thể tích
    drawVRect(ctx, hx, hy, 10, 8, skinTones);

    // Mào bán nguyệt phía gần sáng nổi bật
    drawVRect(ctx, hx + 3, hy - cH, 9, cH, frillTones);
    px(ctx, hx + 5, hy - cH, 6, 2, frillTones.rimHighlight);
    px(ctx, hx + 4, hy - 1, 7, 1, frillTones.midShadow);

    // Mắt bò sát vàng rực + đốm sáng phản quang 1px
    if (isBlink) {
      px(ctx, hx + 5, hy + 3, 3, 1, pal.eye);
    } else {
      const lookOff = glanceX > 0.3 ? 1 : 0;
      px(ctx, hx + 5, hy + 1, 3, 3, '#ffe545');
      px(ctx, hx + 6 + lookOff, hy + 1, 1, 3, pal.eye);
      px(ctx, hx + 5, hy + 1, 1, 1, '#ffffff'); // Specular glint 1px
    }

    // Mõm & Phun nọc độc xanh dạ quang (Anticipation tụ độc -> Strike phun tia rực)
    if (isAtk && (str > 0.2 || ant > 0.45)) {
      drawVRect(ctx, hx + 9, hy, 8, 4, skinTones);
      px(ctx, hx + 11, hy + 4, 2, 2, claw);
      px(ctx, hx + 8, hy + 4, 6, 3, mouthDark);
      if (str > 0.2) {
        px(ctx, hx + 13, hy + 4, 4, 3, venom);
        px(ctx, hx + 14, hy + 5, 2, 1, venomL);
      } else {
        px(ctx, hx + 11, hy + 5, 2, 2, venom);
      }
      drawVRect(ctx, hx + 8, hy + 7, 8, 2, bellyTones, { noRim: true });
    } else {
      drawVRect(ctx, hx + 9, hy + 2, 8, 4, skinTones);
      px(ctx, hx + 15, hy + 3, 1, 1, skinDeep);
      drawVRect(ctx, hx + 8, hy + 6, 8, 2, bellyTones, { noRim: true });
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

  const DILO_MODEL = {
    id: 'dilo',
    name: 'Dilophosaurus',
    habitat: 'land',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 56,
    displayH: 56,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile
    touchRadius: 34,

    // Tỷ lệ cắt Z-Order 4 hướng (khi quay down đầu/mào/diềm cổ đè lên mũi yên)
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.43,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.7 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -28 },
      up:    { x: 0,   y: -28 },
      left:  { x: -13, y: -26 },
      right: { x: 13,  y: -26 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -15 },
      up:    { x: 0,  y: -16 },
      left:  { x: -1, y: -15 },
      right: { x: 1,  y: -15 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -15 },
      up:    { x: 0,  y: -16 },
      left:  { x: -1, y: -15 },
      right: { x: 1,  y: -15 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -19 },
      up:    { x: 0,   y: -25 },
      left:  { x: -20, y: -22 },
      right: { x: 20,  y: -22 }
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
        isAlert: false,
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
        legFar: { x: isWalkA ? -4 : isWalkB ? 4 : 0, y: isWalkA ? -3 : 0 },
        legNear: { x: isWalkA ? 4 : isWalkB ? -4 : 0, y: isWalkB ? -3 : 0 }
      };
      renderDiloPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với bung quạt diềm cổ 3 pha, sóng đuôi 4 đốt & bước chạy vòng cung (0% shadowBlur)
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
        isAlert: !!tf.isAlert,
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
      renderDiloPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[DILO_MODEL.id] = DILO_MODEL;
})();


