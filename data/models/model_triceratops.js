/**
 * Đường dẫn lưu file: data/models/model_triceratops.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #10 (Chốt Đợt 2 — Thú Săn Mồi & Thảo Nguyên)
 * Loài: Triceratops (id: 'triceratops') — Hệ Cạn | Tier 2+ (Cưỡi Tank & Farm Gỗ/Quả, Cleave Húc 3 Sừng, spd 95)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'heavy', limbCount 4,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Giải phẫu đặc trưng: Khiên cổ vương miện khổng lồ viền gai xương ngà (#f7e4b5) có hoa văn giáp
 *   (+15% điểm nhấn; con Đực khiên rộng cao & cặp sừng trán dài vượt trội), 3 sừng ngà sắc bén
 *   (sừng trán xa tối hơn 20% tách chiều sâu 2.5D), mỏ vẹt cong, thân thùng nâu cam đất (#c97e42)
 *   3 sắc độ thể tích có vằn lưng sẫm & 4 chân trụ nặng nề.
 * - Chuyển động sinh học: 4 chân trụ đi chéo vòng cung đầm chắc (chân xa tối hơn 20%), nhịp thở
 *   lồng ngực, chớp mắt & liếc đầu (glance), sóng đuôi 3 đốt & cổ 1 đốt lệch pha, đòn Húc 3 Sừng 3 pha
 *   (Anticipation -> Strike -> Recoil) hạ khiên lao húc kèm vệt sáng đầu sừng, mắt phản quang 1px,
 *   hitFlash, KO & xác thú (isCorpse).
 * - Khóa cứng Yên cưỡi vào spineAnchor (ngay sau khiên cổ) & Z-Order 4 hướng (down: khiên/sừng đè mũi yên).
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
   * Dựng hình giải phẫu Triceratops HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderTriceratopsPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;
    const makeTones = (shading && shading.volumetricTones)
      ? shading.volumetricTones
      : (hex) => ({
        base: hex, midShadow: pal.dark, deep: pal.deep, rimHighlight: pal.light,
        farBase: pal.farBase || pal.dark, farMidShadow: pal.farDark || pal.deep, farRim: pal.farRim || pal.base
      });

    const hideTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const bellyTones = makeTones(pal.belly, 0.20);
    const hornBase = pal.accent || '#f7e4b5';
    const hornFar = farColor(hornBase, 0.20);
    const hornL = '#ffffff';

    const stripe = pal.deep;
    const hoof = '#3a2c24';
    const hoofFar = farColor(hoof, 0.20);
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
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const t2 = pose.tail2 || { dx: 0, dy: 0 };
    const n0 = pose.neck0 || { dx: 0, dy: 0 };
    const legFR = pose.legFR || { x: 0, y: 0 }; // Chân sau xa
    const legFF = pose.legFF || { x: 0, y: 0 }; // Chân trước xa
    const legNR = pose.legNR || { x: 0, y: 0 }; // Chân sau gần
    const legNF = pose.legNF || { x: 0, y: 0 }; // Chân trước gần

    const drawElemHideFlecks = (bx, by, bw) => {
      if (!elemId) return;
      if (elemId === 'fire') {
        px(ctx, bx + 2, by + 1, 2, 1, '#ff9426');
        px(ctx, bx + Math.round(bw * 0.6), by + 2, 2, 1, '#ffd242');
      } else if (elemId === 'ice') {
        px(ctx, bx + 2, by, 3, 1, '#d9fbff');
        px(ctx, bx + Math.round(bw * 0.55), by + 1, 2, 1, '#a6eeff');
      } else if (elemId === 'lightning') {
        px(ctx, bx + 3, by + 1, 2, 1, '#ffe545');
        px(ctx, bx + Math.round(bw * 0.5), by, 2, 1, '#ffffff');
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
      const bY = Math.round(breathY * 0.45);
      // Đuôi dày nằm ngang bên trái
      drawVRect(ctx, 2, 29 + bY, 9, 5, hideTones, { far: true });

      // 4 chân trụ nặng phía xa (tối 20%) duỗi ngang sát đất
      drawVRect(ctx, 10, 35, 9, 5, hideTones, { far: true, noRim: true });
      px(ctx, 17, 37, 4, 3, hoofFar);
      drawVRect(ctx, 23, 35, 9, 5, hideTones, { far: true, noRim: true });
      px(ctx, 30, 37, 4, 3, hoofFar);

      // Thân thùng đồ sộ nằm nghiêng 3 sắc độ thể tích
      drawVEllipse(ctx, 19, 29 + bY, 11, 7, hideTones);
      px(ctx, 14, 22 + bY, 3, 6, stripe);
      px(ctx, 21, 22 + bY, 3, 6, stripe);
      drawVRect(ctx, 12, 32 + bY, 16, 4, bellyTones, { noRim: true });
      drawElemHideFlecks(11, 23 + bY, 16);

      // Khiên cổ lớn đổ nghiêng bên phải + gai xương ngà
      drawVRect(ctx, 26, 17 + bY, 8, 17, hideTones, { far: true });
      drawVRect(ctx, 28, 19 + bY, 5, 13, hideTones);
      px(ctx, 25, 18 + bY, 2, 3, hornBase);
      px(ctx, 25, 24 + bY, 2, 3, hornBase);
      px(ctx, 25, 30 + bY, 2, 3, hornBase);

      // Đầu & mỏ vẹt gục xuống đất
      drawVRect(ctx, 32, 24, 10, 10, hideTones);
      px(ctx, 40, 28, 4, 5, hideTones.midShadow);
      // Sừng trán & sừng mũi chĩa ngang
      px(ctx, 36, 22, isMale ? 10 : 8, 3, hornBase);
      px(ctx, 38, 22, isMale ? 7 : 5, 1, hornL);
      px(ctx, 41, 25, 4, 2, hornBase);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 34, 27, 2, 1, '#12141c');
      px(ctx, 36, 28, 1, 1, '#12141c');
      px(ctx, 34, 29, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legNF.y);
      const legRY = Math.round(legFF.y);
      const rearLY = Math.round(legFR.y * 0.5);
      const rearRY = Math.round(legNR.y * 0.5);
      const ramDrop = Math.round(str * 4.5 - ant * 1.5 - rec * 0.8);
      const gx = Math.round(glanceX * 1.0);
      const gy = Math.round(glanceY * 0.6);

      // Hai chân sau mờ tối phía xa (tối hơn 20%)
      drawVRect(ctx, 11, 28 + bobY + rearLY, 6, 12, hideTones, { far: true, noRim: true });
      drawVRect(ctx, 31, 28 + bobY + rearRY, 6, 12, hideTones, { far: true, noRim: true });

      // Thân thùng rộng chắc khỏe 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 26 + bobY, 13, 8, hideTones);
      drawVEllipse(ctx, 24, 29 + bobY, 8, 4, bellyTones, { noRim: true });
      drawElemHideFlecks(13, 19 + bobY, 22);

      // Hai chân trước trụ cột dày khỏe bám đất vòng cung
      drawVRect(ctx, 11, 28 + bobY + legLY, 7, 13, hideTones);
      px(ctx, 11, 39 + bobY + legLY, 7, 3, hoof);
      drawVRect(ctx, 30, 28 + bobY + legRY, 7, 13, hideTones);
      px(ctx, 30, 39 + bobY + legRY, 7, 3, hoof);

      // KHIÊN CỔ VƯƠNG MIỆN KHỔNG LỒ (+15% điểm nhấn — chắn trọn mặt trước, đè lên mũi yên khi quay down!)
      const hx = 24 + gx + Math.round(n0.dx * 0.35);
      const hy = 21 + bobY + ramDrop + gy + Math.round(n0.dy * 0.35);
      const frillH = isMale ? 15 : 13;
      const frillW = isMale ? 30 : 26;
      const fx = Math.round(hx - frillW / 2);
      const fy = hy - 2 - frillH;

      drawVRect(ctx, fx, fy, frillW, frillH, hideTones, { far: true });
      drawVRect(ctx, fx + 2, fy + 2, frillW - 4, frillH - 3, hideTones);
      // Hoa văn giáp trên khiên
      px(ctx, fx + 4, fy + 5, 5, 4, stripe);
      px(ctx, fx + frillW - 9, fy + 5, 5, 4, stripe);
      // Hàng gai xương ngà quanh viền khiên
      for (let sx = fx; sx <= fx + frillW - 3; sx += 5) {
        px(ctx, sx, fy - 2, 3, 3, hornBase);
      }
      px(ctx, fx - 2, fy + 4, 3, 3, hornBase);
      px(ctx, fx + frillW - 1, fy + 4, 3, 3, hornBase);

      // Đầu & Mỏ vẹt ăn cỏ
      drawVRect(ctx, hx - 8, hy - 6, 16, 13, hideTones);
      px(ctx, hx - 4, hy + 3, 8, 5, hideTones.midShadow); // Mỏ vẹt

      // Mắt kiên nghị (nheo lại khi lao húc) + đốm sáng phản quang 1px
      if (isBlink || (isAtk && str > 0.2)) {
        px(ctx, hx - 7, hy - 2, 3, 1, pal.eye);
        px(ctx, hx + 4, hy - 2, 3, 1, pal.eye);
      } else {
        const pOff = gx > 0 ? 1 : 0;
        px(ctx, hx - 7, hy - 3, 3, 3, pal.eyeWhite);
        px(ctx, hx - 6 + pOff, hy - 2, 2, 2, pal.eye);
        px(ctx, hx - 7, hy - 3, 1, 1, '#ffffff');

        px(ctx, hx + 4, hy - 3, 3, 3, pal.eyeWhite);
        px(ctx, hx + 4 + pOff, hy - 2, 2, 2, pal.eye);
        px(ctx, hx + 6, hy - 3, 1, 1, '#ffffff');
      }

      // 3 CHIẾC SỪNG NGÀ SẮC BÉN (+15% vũ khí — chĩa thẳng tới khi Strike!)
      const hLen = isMale ? 10 : 8;
      // 2 sừng trán
      px(ctx, hx - 9, hy - 5, 4, hLen, hornBase);
      px(ctx, hx - 8, hy - 5, 2, hLen - 2, hornL);
      px(ctx, hx + 5, hy - 5, 4, hLen, hornBase);
      px(ctx, hx + 6, hy - 5, 2, hLen - 2, hornL);
      // 1 sừng mũi giữa
      px(ctx, hx - 2, hy, 4, 6, hornBase);
      px(ctx, hx - 1, hy, 2, 4, hornL);
      if (isAtk && str > 0.30) {
        px(ctx, hx - 9, hy - 5 + hLen, 3, 2, hornL);
        px(ctx, hx + 6, hy - 5 + hLen, 3, 2, hornL);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legNR.y);
      const legRY = Math.round(legFR.y);
      const w0 = Math.round(t0.dx * 0.55);
      const w1 = Math.round(t1.dx * 1.0);

      // Hai chân sau trụ to
      drawVRect(ctx, 12, 28 + bobY + legLY, 7, 13, hideTones, { far: true });
      px(ctx, 12, 40 + bobY + legLY, 7, 3, hoof);
      drawVRect(ctx, 29, 28 + bobY + legRY, 7, 13, hideTones);
      px(ctx, 29, 40 + bobY + legRY, 7, 3, hoof);

      // Mặt sau khiên cổ vương miện lớn nhô cao
      const frillW = isMale ? 30 : 26;
      const fx = Math.round(24 - frillW / 2 + glanceX * 0.8);
      drawVRect(ctx, fx, 6 + bobY, frillW, 13, hideTones, { far: true });
      drawVRect(ctx, fx + 2, 8 + bobY, frillW - 4, 9, hideTones);
      for (let sx = fx; sx <= fx + frillW - 3; sx += 5) {
        px(ctx, sx, 4 + bobY, 3, 3, hornBase);
      }

      // Thân sau thùng lớn có vằn ngang lưng
      drawVEllipse(ctx, 24, 25 + bobY, 13, 9, hideTones);
      px(ctx, 13, 21 + bobY, 22, 2, stripe);
      px(ctx, 13, 27 + bobY, 22, 2, stripe);
      drawElemHideFlecks(13, 18 + bobY, 22);

      // Đuôi nặng ngắn 2 đốt phía dưới
      drawVRect(ctx, 19 + w0, 31 + bobY, 10, 7, hideTones);
      drawVRect(ctx, 21 + w1, 37 + bobY, 6, 5, hideTones, { deepUnder: true });
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Đòn Húc 3 Sừng Cleave 3 pha: Anticipation (rụt đầu nén lực) -> Strike (chúi khiên lao 3 sừng) -> Recoil
    const atkX = Math.round(str * 4.5 - ant * 2.2 - rec * 1.2);
    const atkY = Math.round(str * 4.2 - ant * 1.4 - rec * 0.8);
    const tailAtkLift = Math.round(-ant * 1.6 - str * 2.2 + rec * 0.8);

    // 4.1 CẶP CHÂN TRỤ PHÍA XA (tối hơn 20% bằng far: true — bước đi chéo đầm chắc!)
    const frX = Math.round(12 + legFR.x);
    const frY = Math.round(28 + legFR.y + bobY);
    drawVRect(ctx, frX, frY, 6, 12, hideTones, { far: true });
    px(ctx, frX, frY + 11, 7, 3, hoofFar);

    const ffX = Math.round(25 + legFF.x);
    const ffY = Math.round(28 + legFF.y + bobY);
    drawVRect(ctx, ffX, ffY, 6, 12, hideTones, { far: true });
    px(ctx, ffX, ffY + 11, 7, 3, hoofFar);

    // 4.2 ĐUÔI DÀY CÂN BẰNG 3 ĐỐT LỆCH PHA BÊN TRÁI
    const ty0 = Math.round(t0.dy * 0.45 + tailAtkLift * 0.4);
    const ty1 = Math.round(t1.dy * 0.80 + tailAtkLift * 0.75);
    const ty2 = Math.round(t2.dy * 1.05 + tailAtkLift);
    drawVRect(ctx, 5, 22 + bobY + ty0, 8, 7, hideTones);
    drawVRect(ctx, 1, 25 + bobY + ty1, 7, 4, hideTones, { deepUnder: true });
    px(ctx, 1, 27 + bobY + ty2, 3, 2, stripe);

    // 4.3 THÂN THÙNG ĐỒ SỘ 3 SẮC ĐỘ CÓ VẰN ĐẤT ĐẬM
    drawVEllipse(ctx, 20, 24 + bobY, 12, 8, hideTones);
    px(ctx, 14, 17 + bobY, 3, 7, stripe);
    px(ctx, 20, 17 + bobY, 3, 7, stripe);
    drawVRect(ctx, 12, 29 + bobY, 17, 4, bellyTones, { noRim: true });
    drawElemHideFlecks(11, 17 + bobY, 18);

    // 4.4 CẶP CHÂN TRỤ PHÍA GẦN (chắc như voi)
    const nrX = Math.round(10 + legNR.x);
    const nrY = Math.round(26 + legNR.y + bobY);
    drawVRect(ctx, nrX, nrY, 7, 14, hideTones);
    px(ctx, nrX + 1, nrY + 1, 3, 7, hideTones.rimHighlight);
    px(ctx, nrX, nrY + 13, 8, 3, hoof);

    const nfX = Math.round(23 + legNF.x);
    const nfY = Math.round(26 + legNF.y + bobY);
    drawVRect(ctx, nfX, nfY, 7, 14, hideTones);
    px(ctx, nfX + 1, nfY + 1, 3, 7, hideTones.rimHighlight);
    px(ctx, nfX, nfY + 13, 8, 3, hoof);

    // 4.5 KHIÊN CỔ VƯƠNG MIỆN LỚN (+15% điểm nhấn — dựng che cổ & vai)
    const fTop = isMale ? 7 : 9;
    const fx = 26 + Math.round(atkX * 0.5 + n0.dx * 0.3);
    const fy = fTop + bobY + Math.round(atkY * 0.7 + n0.dy * 0.3);
    drawVRect(ctx, fx, fy, 9, 25 - fTop, hideTones, { far: true });
    drawVRect(ctx, fx + 2, fy + 2, 6, 21 - fTop, hideTones);
    px(ctx, fx + 3, fy + 3, 3, 5, stripe);
    // Gai xương ngà viền sau khiên
    px(ctx, fx - 2, fy + 1, 3, 3, hornBase);
    px(ctx, fx - 2, fy + 7, 3, 3, hornBase);
    px(ctx, fx - 2, fy + 13, 3, 3, hornBase);

    // 4.6 ĐẦU TO CHẮC, MỎ VẸT & MẮT PHẢN QUANG 1PX
    const hx = 31 + atkX + Math.round(glanceX * 0.7);
    const hy = 15 + bobY + atkY + Math.round(glanceY * 0.6);
    drawVRect(ctx, hx, hy, 11, 11, hideTones);
    px(ctx, hx + 9, hy + 5, 5, 6, hideTones.midShadow); // Mỏ vẹt cong
    drawVRect(ctx, hx + 3, hy + 9, 7, 2, bellyTones, { noRim: true });

    if (isBlink || (isAtk && str > 0.2)) {
      px(ctx, hx + 3, hy + 4, 3, 1, pal.eye);
    } else {
      const lookOff = glanceX > 0.3 ? 1 : 0;
      px(ctx, hx + 3, hy + 3, 3, 3, pal.eyeWhite);
      px(ctx, hx + 4 + lookOff, hy + 4, 2, 2, pal.eye);
      px(ctx, hx + 3, hy + 3, 1, 1, '#ffffff');
    }

    // 4.7 3 CHIẾC SỪNG NGÀ SẮC BÉN (+15% vũ khí — sừng xa tối 20%, sừng gần sáng sắc!)
    const hLen = isMale ? 11 : 8;
    // Sừng trán xa (tối hơn 20% tạo chiều sâu 2.5D)
    px(ctx, hx + 4, hy - 4, hLen - 1, 3, hornFar);
    // Sừng trán gần
    px(ctx, hx + 3, hy - 2, hLen, 4, hornBase);
    px(ctx, hx + 5, hy - 2, Math.max(2, hLen - 2), 2, hornL);
    // Sừng mũi nhọn trên đầu mỏ
    px(ctx, hx + 9, hy + 1, 4, 5, hornBase);
    px(ctx, hx + 10, hy + 1, 2, 3, hornL);

    if (isAtk && str > 0.30) {
      px(ctx, hx + 3 + hLen, hy - 2, 3, 3, hornL);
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

  const TRICERATOPS_MODEL = {
    id: 'triceratops',
    name: 'Triceratops',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 70,
    displayH: 70,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2+ thân lớn, bán kính chạm rộng ~25%)
    touchRadius: 44,

    // Tỷ lệ cắt Z-Order 4 hướng (khi quay down khiên cổ vương miện + 3 sừng đè lên mũi yên)
    headOverlayRatio: 0.52,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor & muzzleAnchor)
    headAnchor: {
      down:  { x: 0,   y: -35 },
      up:    { x: 0,   y: -35 },
      left:  { x: -19, y: -31 },
      right: { x: 19,  y: -31 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -24 },
      up:    { x: 0,  y: -24 },
      left:  { x: 3,  y: -24 },
      right: { x: -3, y: -24 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -24 },
      up:    { x: 0,  y: -24 },
      left:  { x: 3,  y: -24 },
      right: { x: -3, y: -24 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -20 },
      up:    { x: 0,   y: -28 },
      left:  { x: -27, y: -21 },
      right: { x: 27,  y: -21 }
    },
    muzzleAnchor: {
      down:  { x: 0,   y: -19 },
      up:    { x: 0,   y: -29 },
      left:  { x: -28, y: -21 },
      right: { x: 28,  y: -21 }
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
      const stride = isWalkA ? 2.5 : isWalkB ? -2.5 : 0;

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
        tail0: { dx: isWalkA ? -0.6 : isWalkB ? 0.6 : 0, dy: 0 },
        tail1: { dx: isWalkA ? -1.0 : isWalkB ? 1.0 : 0, dy: isBlink ? -0.6 : 0 },
        tail2: { dx: isWalkA ? -1.3 : isWalkB ? 1.3 : 0, dy: isBlink ? -0.9 : 0 },
        neck0: { dx: 0, dy: 0 },
        legFR: { x: -stride * 0.7, y: isWalkB ? -2 : 0 },
        legFF: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNR: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNF: { x: -stride * 0.7, y: isWalkB ? -2 : 0 }
      };
      renderTriceratopsPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với khiên cổ vương miện, 3 sừng ngà 2.5D & húc 3 pha (0% shadowBlur)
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
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderTriceratopsPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[TRICERATOPS_MODEL.id] = TRICERATOPS_MODEL;
})();



