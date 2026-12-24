/**
 * Đường dẫn lưu file: data/models/model_raptor.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #04 (Đợt 1 — Khởi Đầu Thảo Nguyên & Bờ Biển)
 * Loài: Velociraptor (id: 'raptor') — Hệ Cạn | Tier 1+ | Săn mồi tốc độ cao (spd 158, canRoar)
 * Chuẩn v1.8.7 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.7: weightClass 'light', limbCount 2,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Giải phẫu đặc trưng: Dáng sát thủ chúi ngang kiểu tên lửa, vuốt liềm cong khổng lồ (+15% điểm nhấn)
 *   giương sáng ở bàn chân sau (tách lớp chân xa tối 20%), chùm lông vũ gáy vuốt ngược + quạt lông đuôi 4 đốt
 *   lệch pha màu vàng kem (#ffe18a), lưng đỏ gạch vằn hổ 3 sắc độ thể tích, mắt vàng đồng tử dọc phản quang 1px.
 * - Chuyển động sinh học: nhịp thở lồng ngực, chớp mắt & liếc đầu (glance), sóng đuôi 4 đốt & cổ 2 đốt lệch pha,
 *   bước chạy lò xo bám đất vòng cung (gait.limbs), đòn vồ cắn + đá vuốt liềm 3 pha (Anticipation -> Strike -> Recoil).
 * - Khóa cứng Yên cưỡi vào spineAnchor & Z-Order 4 hướng (down: đầu/cổ/lông gáy đè lên mũi yên).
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
   * Dựng hình giải phẫu Velociraptor HD Pixel Art 2.5D vào cell 48x48 (dùng chung cho Bake Sheet & drawLive)
   */
  function renderRaptorPose(ctx, dir, pose, pal, shading) {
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
    const plumeTones = makeTones(pal.accent, 0.20);

    const skinDeep = pal.deep;
    const claw = '#f5f0dc';
    const clawFar = farColor(claw, 0.20);
    const mouthRed = '#c93440';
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

    const drawElemBackFlecks = (bx, by, bw) => {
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
      // Quạt lông đuôi & đuôi dài nằm bẹt bên trái
      drawVRect(ctx, 2, 28, 7, 5, plumeTones, { far: true });
      px(ctx, 3, 29, 4, 2, plumeTones.rimHighlight);
      drawVRect(ctx, 7, 29, 8, 4, skinTones, { far: true });

      // Chân sau cơ bắp duỗi ngang kèm vuốt liềm trắng ngà
      drawVRect(ctx, 14, 34, 9, 4, skinTones, { far: true, noRim: true });
      px(ctx, 21, 36, 4, 2, clawFar);
      px(ctx, 24, 34, 2, 3, claw); // Vuốt liềm cong
      drawVRect(ctx, 12, 32, 6, 4, skinTones, { deepUnder: true });

      // Thân săn mồi nằm nghiêng 3 sắc độ + vằn hổ
      drawVEllipse(ctx, 20, 29 + breathY * 0.5, 9, 6, skinTones);
      px(ctx, 15, 24 + breathY * 0.5, 2, 5, skinDeep);
      px(ctx, 20, 24 + breathY * 0.5, 2, 5, skinDeep);
      px(ctx, 25, 24 + breathY * 0.5, 2, 4, skinDeep);
      drawVRect(ctx, 15, 31 + breathY * 0.5, 13, 4, bellyTones, { noRim: true });
      drawElemBackFlecks(14, 24, 13);

      // Tay vuốt trước buông lơi
      drawVRect(ctx, 25, 33, 5, 2, skinTones, { far: true, noRim: true });
      px(ctx, 29, 34, 3, 2, claw);

      // Cổ & Đầu gục xuống đất bên phải + chùm lông gáy
      drawVRect(ctx, 27, 25, 6, 6, skinTones);
      drawVRect(ctx, 31, 25, 13, 8, skinTones);
      drawVRect(ctx, 33, 31, 10, 2, bellyTones, { noRim: true });
      drawVRect(ctx, 28, 22, isMale ? 7 : 5, 3, plumeTones);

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
      const atkPush = Math.round(str * 3.2 - ant * 1.8 - rec * 0.9);
      const gx = Math.round(glanceX * 1.4);
      const gy = Math.round(glanceY * 0.8);

      // Quạt lông đuôi vẫy cao phía sau lưng (tối 20% để tách chiều sâu)
      const tailSway = Math.round(t2.dx * 1.25);
      drawVRect(ctx, 21 + tailSway, 12 + bobY, 6, 7, plumeTones, { far: true });
      px(ctx, 22 + tailSway, 11 + bobY, 4, 3, plumeTones.rimHighlight);

      // Hai chân sau cơ bắp + VUỐT LIỀM CONG (+15% điểm nhấn bên mép trong!)
      drawVRect(ctx, 14, 29 + bobY + legLY, 6, 11, skinTones, { far: true });
      drawVRect(ctx, 13, 39 + bobY + legLY, 8, 3, skinTones);
      px(ctx, 13, 41 + bobY + legLY, 2, 2, claw);
      px(ctx, 19, 36 + bobY + legLY, 3, 5, claw);
      px(ctx, 20, 35 + bobY + legLY, 2, 2, '#ffffff');

      drawVRect(ctx, 28, 29 + bobY + legRY, 6, 11, skinTones, { far: true });
      drawVRect(ctx, 27, 39 + bobY + legRY, 8, 3, skinTones);
      px(ctx, 33, 41 + bobY + legRY, 2, 2, claw);
      px(ctx, 26, 36 + bobY + legRY, 3, 5, claw);
      px(ctx, 26, 35 + bobY + legRY, 2, 2, '#ffffff');

      // Thân săn mồi lực lưỡng 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 26 + bobY, 9, 7, skinTones);
      drawVEllipse(ctx, 24, 28 + bobY, 6, 4, bellyTones, { noRim: true });
      drawElemBackFlecks(17, 20 + bobY, 14);

      // Hai tay vuốt dài vươn chém khi strike
      const armOut = Math.round((str + ant * 0.5) * 4);
      drawVRect(ctx, 10 - armOut, 23 + bobY, 5, 6, skinTones, { far: true });
      px(ctx, 9 - armOut, 28 + bobY, 4, 4, claw);
      drawVRect(ctx, 33 + armOut, 23 + bobY, 5, 6, skinTones, { far: true });
      px(ctx, 35 + armOut, 28 + bobY, 4, 4, claw);

      // Cổ & Đầu góc cạnh dữ tợn (liếc đầu sinh học, đè lên mũi yên khi quay down!)
      const hx = 24 + gx + Math.round(n1.dx * 0.4);
      const hy = 12 + bobY + atkPush + gy + Math.round(n1.dy * 0.4);
      drawVRect(ctx, hx - 5, hy + 1, 10, 8, skinTones);
      px(ctx, hx - 3, hy + 3, 6, 6, bellyTones.base);
      drawVEllipse(ctx, hx, hy, 8, 5, skinTones);

      // Chùm lông vũ gáy vươn đỉnh đầu
      const plumeH = isMale ? 5 : 3;
      drawVRect(ctx, hx - 5, hy - 5 - plumeH, 10, plumeH, plumeTones);
      px(ctx, hx - 3, hy - 6 - plumeH, 6, 2, plumeTones.rimHighlight);
      if (isMale) {
        drawVRect(ctx, hx - 7, hy - 7, 3, 3, plumeTones, { far: true });
        drawVRect(ctx, hx + 4, hy - 7, 3, 3, plumeTones, { far: true });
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

      // Mõm nhọn & Hàm răng sắc (há rộng gầm cắn khi strike)
      drawVRect(ctx, hx - 5, hy + 2, 10, 4, skinTones);
      if (isAtk && str > 0.22) {
        px(ctx, hx - 6, hy + 5, 12, 6, mouthRed);
        px(ctx, hx - 5, hy + 5, 2, 2, claw);
        px(ctx, hx - 1, hy + 5, 2, 2, claw);
        px(ctx, hx + 3, hy + 5, 2, 2, claw);
        drawVRect(ctx, hx - 4, hy + 10, 8, 2, bellyTones, { noRim: true });
      } else {
        px(ctx, hx - 4, hy + 6, 8, 2, skinTones.midShadow);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const legLY = Math.round(legFar.y);
      const legRY = Math.round(legNear.y);
      const bobY = Math.round(breathY);

      // Hai chân sau
      drawVRect(ctx, 14, 29 + bobY + legLY, 6, 11, skinTones, { far: true });
      drawVRect(ctx, 13, 39 + bobY + legLY, 8, 3, skinTones, { far: true });
      drawVRect(ctx, 28, 29 + bobY + legRY, 6, 11, skinTones);
      drawVRect(ctx, 27, 39 + bobY + legRY, 8, 3, skinTones);

      // Thân sau có vằn hổ đậm 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 25 + bobY, 9, 7, skinTones);
      px(ctx, 16, 20 + bobY, 16, 2, skinDeep);
      px(ctx, 16, 25 + bobY, 16, 2, skinDeep);
      px(ctx, 17, 29 + bobY, 14, 2, skinDeep);
      drawElemBackFlecks(17, 19 + bobY, 14);

      // Đầu & chùm lông gáy vuốt ngược
      const hx = 24 + Math.round(glanceX * 1.1);
      const hy = 12 + bobY + Math.round(n1.dy * 0.4);
      drawVEllipse(ctx, hx, hy, 6, 5, skinTones);
      drawVRect(ctx, hx - 5, hy - 6, 10, isMale ? 7 : 5, plumeTones);
      px(ctx, hx - 3, hy - 7, 6, 3, plumeTones.rimHighlight);

      // Đuôi cứng + QUẠT LÔNG ĐUÔI 4 đốt lệch pha mượt phía dưới
      const w0 = Math.round(t0.dx * 0.5);
      const w1 = Math.round(t1.dx * 0.9);
      const w2 = Math.round(t2.dx * 1.3);
      const w3 = Math.round(t3.dx * 1.6);
      drawVRect(ctx, 21 + w0, 30 + bobY, 6, 6, skinTones);
      drawVRect(ctx, 22 + w1, 35 + bobY, 4, 4, skinTones);
      drawVRect(ctx, 18 + w2, 37 + bobY, 12, 6, plumeTones);
      px(ctx, 20 + w3, 39 + bobY, 8, 4, plumeTones.rimHighlight);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Đòn vồ cắn + đá vuốt liềm 3 pha: Lấy đà (co người) -> Bùng lực (lao cắn & đá vuốt) -> Giật hồi
    const atkX = Math.round(str * 4.5 - ant * 2.8 - rec * 1.5);
    const atkY = Math.round(str * 1.5 - ant * 1.6 + rec * 0.6);
    const tailAtkLift = Math.round(-ant * 2.8 - str * 3.2 + rec * 1.3);

    // 4.1 CHÂN SAU PHÍA XA (tối hơn 20% bằng far: true — bước chạy vòng cung bám đất!)
    const fx = Math.round(17 + legFar.x);
    const fy = Math.round(33 + legFar.y);
    drawVRect(ctx, fx + 1, 27 + bobY + Math.round(legFar.y * 0.4), 5, 7, skinTones, { far: true });
    drawVRect(ctx, fx, fy, 4, 7, skinTones, { far: true, noRim: true });
    drawVRect(ctx, fx - 1, fy + 6, 7, 2, skinTones, { far: true });
    px(ctx, fx + 5, fy + 4, 3, 3, clawFar); // Vuốt liềm chân xa tối 20%

    // 4.2 TAY VUỐT PHÍA XA (tối hơn 20%)
    const slashX = Math.round(str * 5.0 - ant * 2.0 - rec * 1.0);
    drawVRect(ctx, 28 + Math.round(slashX * 0.6), 23 + bobY, 4, 3, skinTones, { far: true, noRim: true });
    px(ctx, 32 + Math.round(slashX * 0.8), 25 + bobY, 3, 3, clawFar);

    // 4.3 ĐUÔI CÂN BẰNG 4 ĐỐT LỆCH PHA + QUẠT LÔNG ĐUÔI RỰC RỠ BÊN TRÁI
    const ty0 = Math.round(t0.dy * 0.45 + tailAtkLift * 0.35);
    const ty1 = Math.round(t1.dy * 0.75 + tailAtkLift * 0.65);
    const ty2 = Math.round(t2.dy * 1.05 + tailAtkLift * 0.90);
    const ty3 = Math.round(t3.dy * 1.35 + tailAtkLift * 1.15);

    const fanW = isMale ? 9 : 7;
    // Đốt 0 & 1 (gốc & thân đuôi vằn hổ)
    drawVRect(ctx, 12, 21 + bobY + ty0, 6, 5, skinTones);
    px(ctx, 14, 21 + bobY + ty0, 2, 4, skinDeep);
    drawVRect(ctx, 7, 21 + bobY + ty1, 6, 4, skinTones);
    px(ctx, 9, 21 + bobY + ty1, 2, 4, skinDeep);
    // Đốt 2 & 3 (quạt lông vũ đuôi rực rỡ)
    drawVRect(ctx, 2, 20 + bobY + ty2, fanW, 6, plumeTones);
    px(ctx, 2, 21 + bobY + ty3, Math.max(3, fanW - 3), 3, plumeTones.rimHighlight);

    // 4.4 THÂN SÁT THỦ CHÚI NGANG KIỂU TÊN LỬA — 3 SẮC ĐỘ THỂ TÍCH + VẰN HỔ ĐẬM
    drawVEllipse(ctx, 22, 24 + bobY, 8, 5, skinTones);
    px(ctx, 17, 19 + bobY, 2, 6, skinDeep);
    px(ctx, 21, 19 + bobY, 2, 6, skinDeep);
    px(ctx, 25, 19 + bobY, 2, 5, skinDeep);
    drawVRect(ctx, 18, 27 + bobY, 11, 3, bellyTones, { noRim: true });
    drawElemBackFlecks(16, 19 + bobY, 13);

    // 4.5 CHÂN SAU PHÍA GẦN (đùi cơ bắp + VUỐT LIỀM CONG KHỔNG LỒ +15%, đá vút lên khi Strike!)
    const kickY = Math.round(-str * 4.5 + ant * 1.0);
    const kickX = Math.round(str * 4.2 - ant * 1.5);
    const nx = Math.round(19 + legNear.x + kickX);
    const ny = Math.round(32 + legNear.y + kickY);
    drawVEllipse(ctx, Math.round(21 + legNear.x * 0.45 + kickX * 0.35), 29 + bobY + Math.round(legNear.y * 0.35), 4, 4, skinTones);
    drawVRect(ctx, nx, ny, 4, 8, skinTones);
    drawVRect(ctx, nx, ny + 7, 7, 2, skinTones);
    // Vuốt liềm cong sáng sắc vươn cao lên trên bàn chân
    px(ctx, nx + 6, ny + 3, 4, 5, claw);
    px(ctx, nx + 8, ny + 2, 3, 2, '#ffffff');

    // 4.6 TAY VUỐT SĂN MỒI 3 NGÓN DÀI PHÍA GẦN (vung chém kèm vệt sáng ở pha Strike)
    drawVRect(ctx, 27 + Math.round(slashX * 0.5), 24 + bobY, 5, 3, skinTones);
    drawVRect(ctx, 30 + slashX, 25 + bobY, 4, 3, skinTones);
    px(ctx, 33 + slashX, 26 + bobY, 4, 4, claw);
    if (isAtk && str > 0.3) {
      px(ctx, 36 + slashX, 24 + bobY, 2, 6, '#ffffff');
    }

    // 4.7 CỔ CHỮ S 2 ĐỐT LỆCH PHA & ĐẦU SÁT THỦ GÓC CẠNH
    const n0x = Math.round(n0.dx * 0.35 + atkX * 0.4);
    const n0y = Math.round(n0.dy * 0.35 + atkY * 0.4);
    const hx = 27 + atkX + Math.round(n1.dx * 0.55 + glanceX * 0.9);
    const hy = 9 + bobY + atkY + Math.round(n1.dy * 0.55 + glanceY * 0.8);

    drawVRect(ctx, 26 + n0x, 14 + bobY + n0y, 6, 9, skinTones);
    px(ctx, 28 + n0x, 16 + bobY + n0y, 4, 6, bellyTones.base);
    drawVRect(ctx, hx, hy, 10, 8, skinTones);

    // Chùm lông vũ gáy vuốt ngược mạnh mẽ (con Đực dài rực hơn)
    const pLen = isMale ? 8 : 5;
    drawVRect(ctx, hx + 2 - pLen, hy - 3, pLen, 4, plumeTones);
    px(ctx, hx + 3 - pLen, hy - 3, Math.max(2, pLen - 2), 2, plumeTones.rimHighlight);

    // Mắt vàng đồng tử dọc dữ tợn + đốm sáng phản quang 1px
    if (isBlink) {
      px(ctx, hx + 5, hy + 3, 3, 1, pal.eye);
    } else {
      const lookOff = glanceX > 0.3 ? 1 : 0;
      px(ctx, hx + 5, hy + 1, 3, 3, '#ffe545');
      px(ctx, hx + 6 + lookOff, hy + 1, 1, 3, pal.eye);
      px(ctx, hx + 5, hy + 1, 1, 1, '#ffffff'); // Specular glint 1px
    }

    // Mõm dài & Hàm răng sắc bén (há rộng vồ cắn ở pha Strike)
    if (isAtk && str > 0.22) {
      drawVRect(ctx, hx + 9, hy, 9, 4, skinTones);
      px(ctx, hx + 10, hy + 4, 2, 2, claw);
      px(ctx, hx + 14, hy + 4, 2, 2, claw);
      px(ctx, hx + 8, hy + 4, 7, 3, mouthRed);
      drawVRect(ctx, hx + 8, hy + 7, 9, 2, bellyTones, { noRim: true });
      px(ctx, hx + 12, hy + 6, 2, 1, claw);
    } else {
      drawVRect(ctx, hx + 9, hy + 2, 9, 4, skinTones);
      px(ctx, hx + 16, hy + 3, 1, 1, skinDeep);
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

  const RAPTOR_MODEL = {
    id: 'raptor',
    name: 'Velociraptor',
    habitat: 'land',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 58,
    displayH: 58,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (chạm trúng dễ dù Raptor lao nhanh spd 158)
    touchRadius: 36,

    // Tỷ lệ cắt Z-Order 4 hướng (khi quay down đầu/cổ/lông gáy đè lên mũi yên)
    headOverlayRatio: 0.45,
    tailOverlayRatio: 0.44,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.7 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -29 },
      up:    { x: 0,   y: -29 },
      left:  { x: -14, y: -27 },
      right: { x: 14,  y: -27 }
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
      down:  { x: 0,   y: -20 },
      up:    { x: 0,   y: -26 },
      left:  { x: -22, y: -22 },
      right: { x: 22,  y: -22 }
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
      renderRaptorPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với đá vuốt liềm 3 pha, quạt đuôi 4 đốt & bước chạy lò xo (0% shadowBlur)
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
      renderRaptorPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[RAPTOR_MODEL.id] = RAPTOR_MODEL;
})();


