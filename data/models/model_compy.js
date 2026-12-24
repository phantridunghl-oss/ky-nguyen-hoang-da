/**
 * Đường dẫn lưu file: data/models/model_compy.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #02 (Đợt 1 — Khởi Đầu Thảo Nguyên & Bờ Biển)
 * Loài: Compy (id: 'compy') — Hệ Cạn | Tier 1 | Carnivore | Khủng long chạy nhanh
 * Chuẩn v1.8.7 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.7: weightClass 'light', limbCount 2,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Đổ bóng 2.5D Thể tích 3 sắc độ (Base -> Mid-Shadow dưới bụng -> Rim Highlight sống lưng),
 *   chân sau & tay trước phía xa tối hơn 20% (far: true / palette.farBase), mắt bò sát phản quang 1px.
 * - Chuyển động sinh học: nhịp thở lồng ngực, chớp mắt & liếc đầu (glance), sóng đuôi roi 4 đốt lệch pha mượt
 *   (tailSegments[0..3]), bước chạy lò xo vòng cung bám đất (gait.limbs), đòn đớp 3 pha (Anticipation -> Strike -> Recoil).
 * - Khóa cứng Yên cưỡi vào spineAnchor & Z-Order 4 hướng (down: đầu/cổ/mào đè lên mũi yên).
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
   * Dựng hình giải phẫu Compy HD Pixel Art 2.5D vào cell 48x48 (dùng chung cho cả Bake Sheet & drawLive)
   */
  function renderCompyPose(ctx, dir, pose, pal, shading) {
    const drawVRect = shading && shading.drawVolumetricRect ? shading.drawVolumetricRect : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = shading && shading.drawVolumetricEllipse ? shading.drawVolumetricEllipse : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = shading && shading.farLimbColor ? shading.farLimbColor : (hex) => hex;
    const makeTones = shading && shading.volumetricTones ? shading.volumetricTones : (hex) => ({
      base: hex, midShadow: pal.dark, deepShadow: pal.deep, rimHighlight: pal.light,
      farBase: pal.farBase || pal.dark, farMidShadow: pal.farDark || pal.deep, farRim: pal.farRim || pal.base
    });

    const scaleTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const bellyTones = makeTones(pal.belly, 0.20);
    const stripeTones = makeTones(pal.accent, 0.20);

    const scaleDeep = pal.deep;
    const claw = '#e8dfc5';
    const clawFar = farColor(claw, 0.20);
    const mouthRed = '#d13d47';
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

    const drawElemScaleFlecks = (bx, by, bw) => {
      if (!elemId) return;
      if (elemId === 'fire') {
        px(ctx, bx + 2, by + 1, 2, 1, '#ff9426');
        px(ctx, bx + Math.round(bw * 0.6), by + 3, 2, 1, '#ffd242');
      } else if (elemId === 'ice') {
        px(ctx, bx + 1, by, 3, 1, '#d9fbff');
        px(ctx, bx + Math.round(bw * 0.5), by, 2, 1, '#a6eeff');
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
      // Đuôi roi dài nằm bẹt bên trái (3 sắc độ)
      drawVRect(ctx, 3, 30, 11, 3, scaleTones, { far: true });
      px(ctx, 6, 30, 2, 2, stripeTones.farBase);
      px(ctx, 10, 30, 2, 2, stripeTones.farBase);

      // Chân sau xa tối hơn 20% duỗi ngang
      drawVRect(ctx, 16, 35, 8, 3, scaleTones, { far: true, noRim: true });
      px(ctx, 22, 37, 4, 2, clawFar);
      // Đùi gần
      drawVRect(ctx, 13, 33, 6, 4, scaleTones, { deepUnder: true });

      // Thân mảnh nằm nghiêng 3 sắc độ thể tích
      drawVEllipse(ctx, 21, 30 + breathY * 0.5, 8, 5, scaleTones);
      px(ctx, 16, 26 + breathY * 0.5, 2, 4, scaleDeep);
      px(ctx, 21, 26 + breathY * 0.5, 2, 4, scaleDeep);
      drawVRect(ctx, 16, 31 + breathY * 0.5, 11, 4, bellyTones, { noRim: true });
      drawElemScaleFlecks(15, 25, 12);

      // Tay trước nhỏ buông lơi
      drawVRect(ctx, 25, 33, 4, 2, scaleTones, { far: true, noRim: true });
      px(ctx, 28, 34, 2, 1, claw);

      // Cổ & đầu nhọn gục xuống đất bên phải
      drawVRect(ctx, 27, 26, 6, 6, scaleTones);
      drawVRect(ctx, 31, 25, 12, 7, scaleTones);
      drawVRect(ctx, 33, 30, 9, 2, bellyTones, { noRim: true });
      if (isMale) {
        drawVRect(ctx, 30, 22, 5, 3, stripeTones);
      }

      // Mắt nhắm chữ > sắc nét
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
      const atkPush = Math.round(str * 3.2 - ant * 1.8 - rec * 0.9);
      const gx = Math.round(glanceX * 1.4);
      const gy = Math.round(glanceY * 0.8);

      // Đuôi roi vểnh nhẹ phía sau đầu/lưng (tối hơn 20% để tách chiều sâu)
      const tailSway = Math.round(t2.dx * 1.1);
      drawVRect(ctx, 22 + tailSway, 14 + bobY, 4, 8, scaleTones, { far: true });
      px(ctx, 23 + tailSway, 13 + bobY, 2, 3, stripeTones.farBase);

      // Hai chân sau lò xo + móng 3 ngón bám đất vòng cung
      drawVRect(ctx, 16, 30 + bobY + legLY, 4, 10, scaleTones, { far: true });
      drawVRect(ctx, 15, 39 + bobY + legLY, 6, 3, scaleTones);
      px(ctx, 15, 41 + bobY + legLY, 2, 2, claw);
      px(ctx, 19, 41 + bobY + legLY, 2, 2, claw);

      drawVRect(ctx, 28, 30 + bobY + legRY, 4, 10, scaleTones, { far: true });
      drawVRect(ctx, 27, 39 + bobY + legRY, 6, 3, scaleTones);
      px(ctx, 27, 41 + bobY + legRY, 2, 2, claw);
      px(ctx, 31, 41 + bobY + legRY, 2, 2, claw);

      // Thân thon gọn săn mồi (3 sắc độ thể tích)
      drawVEllipse(ctx, 24, 26 + bobY, 8, 6, scaleTones);
      drawVEllipse(ctx, 24, 28 + bobY, 5, 4, bellyTones, { noRim: true });
      drawElemScaleFlecks(18, 20 + bobY, 12);

      // Hai tay trước tí hon co trước ngực (vung chém khi strike)
      const armSpread = Math.round((str + ant * 0.5) * 3);
      drawVRect(ctx, 13 - armSpread, 24 + bobY, 4, 5, scaleTones, { far: true });
      px(ctx, 13 - armSpread, 28 + bobY, 2, 2, claw);
      drawVRect(ctx, 31 + armSpread, 24 + bobY, 4, 5, scaleTones, { far: true });
      px(ctx, 33 + armSpread, 28 + bobY, 2, 2, claw);

      // Cổ & Đầu nhọn (+15% kích thước, liếc đầu sinh học, đè lên mũi yên khi quay down!)
      const hx = 24 + gx + Math.round(n1.dx * 0.4);
      const hy = 12 + bobY + atkPush + gy + Math.round(n1.dy * 0.4);
      drawVRect(ctx, hx - 5, hy + 1, 10, 8, scaleTones);
      px(ctx, hx - 3, hy + 3, 6, 6, bellyTones.base);
      drawVEllipse(ctx, hx, hy, 7, 5, scaleTones);

      // Mào gáy & diềm cổ con Đực (♂)
      if (isMale) {
        drawVRect(ctx, hx - 3, hy - 8, 6, 3, stripeTones);
        px(ctx, hx - 2, hy - 8, 4, 1, pal.accentLight);
        drawVRect(ctx, hx - 8, hy + 2, 3, 4, stripeTones, { far: true });
        drawVRect(ctx, hx + 5, hy + 2, 3, 4, stripeTones, { far: true });
      }

      // Mắt bò sát vàng rực đồng tử dọc + đốm sáng phản quang 1px
      if (isBlink) {
        px(ctx, hx - 6, hy - 1, 3, 1, pal.eye);
        px(ctx, hx + 3, hy - 1, 3, 1, pal.eye);
      } else {
        const pOff = gx > 0 ? 2 : (gx < 0 ? 0 : 1);
        px(ctx, hx - 6, hy - 2, 3, 3, stripeTones.base);
        px(ctx, hx - 6 + pOff, hy - 2, 1, 3, pal.eye);
        px(ctx, hx - 6, hy - 2, 1, 1, '#ffffff');

        px(ctx, hx + 3, hy - 2, 3, 3, stripeTones.base);
        px(ctx, hx + 3 + pOff, hy - 2, 1, 3, pal.eye);
        px(ctx, hx + 5, hy - 2, 1, 1, '#ffffff');
      }

      // Mõm nhọn chính diện + hàm mở rộng nanh trắng khi strike
      drawVRect(ctx, hx - 4, hy + 2, 8, 5, scaleTones);
      px(ctx, hx - 3, hy + 3, 1, 1, scaleDeep);
      px(ctx, hx + 2, hy + 3, 1, 1, scaleDeep);
      if (isAtk && str > 0.25) {
        px(ctx, hx - 5, hy + 6, 10, 5, mouthRed);
        px(ctx, hx - 4, hy + 6, 2, 2, claw);
        px(ctx, hx + 2, hy + 6, 2, 2, claw);
        drawVRect(ctx, hx - 3, hy + 10, 6, 2, bellyTones, { noRim: true });
      } else {
        px(ctx, hx - 3, hy + 6, 6, 2, scaleTones.midShadow);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const legLY = Math.round(legFar.y);
      const legRY = Math.round(legNear.y);
      const bobY = Math.round(breathY);

      // Hai chân sau
      drawVRect(ctx, 16, 30 + bobY + legLY, 4, 10, scaleTones, { far: true });
      drawVRect(ctx, 15, 39 + bobY + legLY, 6, 3, scaleTones, { far: true });
      drawVRect(ctx, 28, 30 + bobY + legRY, 4, 10, scaleTones);
      drawVRect(ctx, 27, 39 + bobY + legRY, 6, 3, scaleTones);

      // Thân sau 3 sắc độ + vằn lưng + sọc vàng sống lưng
      drawVEllipse(ctx, 24, 25 + bobY, 8, 7, scaleTones);
      px(ctx, 18, 21 + bobY, 12, 2, scaleDeep);
      px(ctx, 18, 26 + bobY, 12, 2, scaleDeep);
      drawVRect(ctx, 22, 18 + bobY, 4, 12, stripeTones);
      drawElemScaleFlecks(18, 19 + bobY, 12);

      // Đầu & cổ sau
      const hx = 24 + Math.round(glanceX * 1.1);
      const hy = 12 + bobY + Math.round(n1.dy * 0.4);
      drawVEllipse(ctx, hx, hy, 6, 5, scaleTones);
      if (isMale) {
        drawVRect(ctx, hx - 2, hy - 8, 4, 6, stripeTones);
        px(ctx, hx - 1, hy - 9, 2, 2, pal.accentLight);
      }

      // Đuôi roi 4 đốt lệch pha mượt vuốt xuống dưới
      const w0 = Math.round(t0.dx * 0.5);
      const w1 = Math.round(t1.dx * 0.9);
      const w2 = Math.round(t2.dx * 1.25);
      const w3 = Math.round(t3.dx * 1.6);
      drawVRect(ctx, 21 + w0, 29 + bobY, 6, 5, scaleTones);
      drawVRect(ctx, 22 + w1, 33 + bobY, 4, 5, scaleTones);
      px(ctx, 22 + w1, 33 + bobY, 4, 2, stripeTones.base);
      drawVRect(ctx, 22 + w2, 37 + bobY, 3, 4, scaleTones, { far: true });
      px(ctx, 23 + w3, 40 + bobY, 2, 3, stripeTones.midShadow);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Đòn đớp 3 pha: Lấy đà (co cổ lùi) -> Bùng lực (lao mõm) -> Giật hồi (nảy êm)
    const atkX = Math.round(str * 4.5 - ant * 2.6 - rec * 1.5);
    const atkY = Math.round(str * 2.2 - ant * 1.3 + rec * 0.6);
    const tailAtkLift = Math.round(-ant * 2.5 - str * 3.0 + rec * 1.2);

    // 4.1 CHÂN SAU PHÍA XA (tối hơn 20% bằng far: true — bước lò xo vòng cung bám đất!)
    const fx = Math.round(18 + legFar.x);
    const fy = Math.round(33 + legFar.y);
    drawVRect(ctx, fx + 1, 28 + bobY + Math.round(legFar.y * 0.4), 5, 6, scaleTones, { far: true });
    drawVRect(ctx, fx, fy, 3, 7, scaleTones, { far: true, noRim: true });
    drawVRect(ctx, fx - 1, fy + 6, 6, 2, scaleTones, { far: true });
    px(ctx, fx + 4, fy + 7, 2, 1, clawFar);

    // 4.2 TAY TRƯỚC PHÍA XA (tối hơn 20%)
    const clawX = Math.round(str * 3.2 - ant * 1.4);
    drawVRect(ctx, 28 + clawX, 24 + bobY, 3, 3, scaleTones, { far: true, noRim: true });
    px(ctx, 31 + clawX, 26 + bobY, 2, 1, clawFar);

    // 4.3 ĐUÔI ROI 4 ĐỐT LỆCH PHA MƯỢT (sóng cân bằng đặc trưng Compy)
    const ty0 = Math.round(t0.dy * 0.45 + tailAtkLift * 0.35);
    const ty1 = Math.round(t1.dy * 0.75 + tailAtkLift * 0.65);
    const ty2 = Math.round(t2.dy * 1.05 + tailAtkLift * 0.90);
    const ty3 = Math.round(t3.dy * 1.35 + tailAtkLift * 1.15);

    // Đốt 0 (gốc đuôi nối hông)
    drawVRect(ctx, 12, 22 + bobY + ty0, 6, 5, scaleTones);
    // Đốt 1 (thân đuôi giữa + sọc vàng)
    drawVRect(ctx, 8, 21 + bobY + ty1, 5, 4, scaleTones);
    px(ctx, 10, 21 + bobY + ty1, 2, 2, stripeTones.base);
    // Đốt 2 (đuôi thon + sọc vàng)
    drawVRect(ctx, 4, 22 + bobY + ty2, 5, 3, scaleTones);
    px(ctx, 5, 22 + bobY + ty2, 2, 2, stripeTones.base);
    // Đốt 3 (chóp roi mảnh)
    drawVRect(ctx, 1, 22 + bobY + ty3, 4, 2, scaleTones, { noShadow: true });

    // 4.4 THÂN MẢNH CHÚI VỀ TRƯỚC — 3 SẮC ĐỘ THỂ TÍCH + VẰN HỔ + SỌC LƯNG VÀNG
    drawVEllipse(ctx, 22, 25 + bobY, 7, 5, scaleTones);
    // Sọc vàng chạy dọc sống lưng (Rim)
    px(ctx, 17, 20 + bobY, 9, 2, stripeTones.base);
    px(ctx, 18, 20 + bobY, 7, 1, stripeTones.rimHighlight);
    // Vằn lưng tối tạo độ sắc nét
    px(ctx, 18, 22 + bobY, 2, 4, scaleDeep);
    px(ctx, 23, 22 + bobY, 2, 4, scaleDeep);
    // Bụng kem sáng mềm
    drawVRect(ctx, 18, 27 + bobY, 10, 3, bellyTones, { noRim: true });
    drawElemScaleFlecks(16, 20 + bobY, 12);

    // 4.5 CHÂN SAU PHÍA GẦN (đùi khỏe, cẳng lò xo dài bám đất vòng cung)
    const nx = Math.round(21 + legNear.x);
    const ny = Math.round(32 + legNear.y);
    drawVEllipse(ctx, Math.round(23 + legNear.x * 0.45), 29 + bobY + Math.round(legNear.y * 0.35), 3, 4, scaleTones);
    drawVRect(ctx, nx, ny, 3, 8, scaleTones);
    drawVRect(ctx, nx, ny + 7, 6, 2, scaleTones);
    px(ctx, nx + 5, ny + 7, 2, 2, claw);

    // 4.6 TAY TRƯỚC PHÍA GẦN (2 vuốt sắc vươn chém khi strike)
    drawVRect(ctx, 27 + clawX, 25 + bobY, 4, 3, scaleTones);
    drawVRect(ctx, 30 + clawX, 26 + bobY, 3, 2, scaleTones);
    px(ctx, 32 + clawX, 27 + bobY, 2, 2, claw);

    // 4.7 CỔ CHỮ S 2 ĐỐT LỆCH PHA & ĐẦU BÒ SÁT NHỌN (+15% điểm nhấn, liếc đầu)
    const n0x = Math.round(n0.dx * 0.35 + atkX * 0.4);
    const n0y = Math.round(n0.dy * 0.35 + atkY * 0.4);
    const hx = 27 + atkX + Math.round(n1.dx * 0.55 + glanceX * 0.9);
    const hy = 9 + bobY + atkY + Math.round(n1.dy * 0.55 + glanceY * 0.8);

    drawVRect(ctx, 26 + n0x, 15 + bobY + n0y, 6, 8, scaleTones);
    px(ctx, 28 + n0x, 17 + bobY + n0y, 4, 6, bellyTones.base);
    drawVRect(ctx, hx, hy, 10, 8, scaleTones);

    // Mào gáy sắc & vây cổ con Đực (♂)
    if (isMale) {
      drawVRect(ctx, hx - 2, hy - 2, 5, 3, stripeTones);
      px(ctx, hx - 3, hy - 3, 3, 2, pal.accentLight);
      drawVRect(ctx, hx, hy + 7, 3, 3, stripeTones, { far: true });
    }

    // Mắt bò sát vàng đồng tử dọc + đốm sáng phản quang 1px
    if (isBlink) {
      px(ctx, hx + 5, hy + 3, 3, 1, pal.eye);
    } else {
      const lookOff = glanceX > 0.3 ? 1 : 0;
      px(ctx, hx + 5, hy + 1, 3, 3, stripeTones.base);
      px(ctx, hx + 6 + lookOff, hy + 1, 1, 3, pal.eye);
      px(ctx, hx + 5, hy + 1, 1, 1, '#ffffff'); // Specular glint 1px
    }

    // Mõm nhọn & Hàm răng (há rộng lộ nanh trắng ở pha Strike)
    if (isAtk && str > 0.25) {
      drawVRect(ctx, hx + 9, hy, 8, 4, scaleTones);
      px(ctx, hx + 10, hy + 4, 2, 2, claw);
      px(ctx, hx + 14, hy + 4, 2, 2, claw);
      px(ctx, hx + 8, hy + 4, 6, 3, mouthRed);
      drawVRect(ctx, hx + 8, hy + 7, 8, 2, bellyTones, { noRim: true });
      px(ctx, hx + 12, hy + 6, 2, 1, claw);
    } else {
      drawVRect(ctx, hx + 9, hy + 2, 8, 4, scaleTones);
      px(ctx, hx + 15, hy + 3, 1, 1, scaleDeep);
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

  const COMPY_MODEL = {
    id: 'compy',
    name: 'Compy',
    habitat: 'land',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 52,
    displayH: 52,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (chạm dễ dù Compy chạy nhanh)
    touchRadius: 32,

    // Tỷ lệ cắt Z-Order 4 hướng (khi quay down đầu/cổ/mào đè lên mũi yên)
    headOverlayRatio: 0.45,
    tailOverlayRatio: 0.44,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.7 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -26 },
      left:  { x: -12, y: -24 },
      right: { x: 12,  y: -24 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -14 },
      up:    { x: 0,  y: -15 },
      left:  { x: 0,  y: -14 },
      right: { x: 0,  y: -14 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -14 },
      up:    { x: 0,  y: -15 },
      left:  { x: 0,  y: -14 },
      right: { x: 0,  y: -14 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -18 },
      up:    { x: 0,   y: -24 },
      left:  { x: -19, y: -21 },
      right: { x: 19,  y: -21 }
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
        legFar: { x: isWalkA ? -4 : isWalkB ? 4 : 0, y: isWalkA ? -3 : 0 },
        legNear: { x: isWalkA ? 4 : isWalkB ? -4 : 0, y: isWalkB ? -3 : 0 }
      };
      renderCompyPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với sóng đuôi roi 4 đốt, bước chạy lò xo & đòn đớp 3 pha (0% shadowBlur)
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
      renderCompyPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[COMPY_MODEL.id] = COMPY_MODEL;
})();


