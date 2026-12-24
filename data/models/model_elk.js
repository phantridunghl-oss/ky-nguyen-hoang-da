/**
 * Đường dẫn lưu file: data/models/model_elk.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #12 (Đợt 3 — Rừng Sâu & Băng Tuyết)
 * Loài: Hươu Sừng Tấm (id: 'elk') — Hệ Cạn | Tier 2 (Cưỡi phi nhanh spd 152, Cleave Húc Sừng)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'medium', limbCount 4,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Giải phẫu đặc trưng: Thân 4 chân mảnh dài thanh thoát màu nâu đỏ ấm (#a87449) 3 sắc độ thể tích,
 *   mông sáng & đuôi ngắn xù màu kem trắng; phân biệt giới tính rõ nét: Con Đực (♂) sở hữu cặp gạc
 *   sừng tấm phân nhánh bản rộng (#f5e4c6, nhánh xa tối hơn 20%) + bờm cổ dày, Con Cái (♀) thanh tú
 *   không gạc với đôi tai dựng rõ nét.
 * - Chuyển động sinh học: 4 chân phi nước đại vòng cung bám đất (chân xa tối hơn 20%), nhịp thở
 *   lồng ngực, chớp mắt & liếc đầu (glance), sóng cổ cao 2 đốt & đuôi ngắn 2 đốt, đòn Húc Quét Gạc
 *   3 pha (Anticipation -> Strike -> Recoil) cúi gạc chĩa thẳng kèm vệt sáng Cleave, mắt phản quang 1px,
 *   hitFlash, KO & xác thú (isCorpse).
 * - Khóa cứng Yên cưỡi vào spineAnchor (giữa lưng võng yên) & Z-Order 4 hướng (down: đầu/gạc đè mũi yên).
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
   * Dựng hình giải phẫu Hươu Sừng Tấm HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderElkPose(ctx, dir, pose, pal, shading) {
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

    const coatTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const maneTones = makeTones(pal.deep, 0.20);
    const bellyTones = makeTones(pal.belly, 0.20);
    const antlerBase = pal.accent || '#f5e4c6';
    const antlerTones = {
      base: antlerBase,
      midShadow: pal.accentDark || farColor(antlerBase, 0.18),
      deep: pal.accentDark || '#b5a07a',
      rimHighlight: pal.accentLight || '#fff8eb',
      farBase: farColor(antlerBase, 0.20),
      farMidShadow: farColor(pal.accentDark || '#b5a07a', 0.20),
      farRim: farColor(pal.accentLight || '#fff8eb', 0.20)
    };

    const hoof = '#261e1a';
    const hoofFar = farColor(hoof, 0.20);
    const nose = '#2e221d';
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
    const n0 = pose.neck0 || { dx: 0, dy: 0 };
    const n1 = pose.neck1 || { dx: 0, dy: 0 };
    const legFR = pose.legFR || { x: 0, y: 0 }; // Chân sau xa
    const legFF = pose.legFF || { x: 0, y: 0 }; // Chân trước xa
    const legNR = pose.legNR || { x: 0, y: 0 }; // Chân sau gần
    const legNF = pose.legNF || { x: 0, y: 0 }; // Chân trước gần

    const drawElemCoatFlecks = (bx, by, bw) => {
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
      // Đuôi ngắn xù kem bên trái
      drawVRect(ctx, 6, 26 + bY, 5, 5, bellyTones);
      px(ctx, 5, 27 + bY, 3, 3, '#ffffff');

      // 4 chân mảnh phía xa (tối 20%) duỗi ngang sát đất
      drawVRect(ctx, 12, 35, 9, 3, coatTones, { far: true, noRim: true });
      px(ctx, 19, 36, 4, 2, hoofFar);
      drawVRect(ctx, 25, 35, 9, 3, coatTones, { far: true, noRim: true });
      px(ctx, 32, 36, 4, 2, hoofFar);

      // Thân hươu nằm nghiêng 3 sắc độ thể tích
      drawVEllipse(ctx, 20, 29 + bY, 10, 6, coatTones);
      drawVRect(ctx, 14, 31 + bY, 13, 4, bellyTones, { noRim: true });
      if (isMale) {
        drawVRect(ctx, 24, 24 + bY, 6, 9, maneTones);
      }
      drawElemCoatFlecks(13, 24 + bY, 14);

      // Cổ & Đầu hươu gục xuống đất bên phải
      drawVRect(ctx, 28, 26 + bY, 6, 6, coatTones);
      drawVRect(ctx, 32, 27, 11, 6, coatTones);
      px(ctx, 41, 29, 3, 3, nose);
      drawVRect(ctx, 31, 24, 3, 3, coatTones, { far: true }); // Tai cụp

      // Gạc sừng tấm ngả ngang phía trên đầu (nếu là Đực)
      if (isMale) {
        drawVRect(ctx, 27, 19, 12, 4, antlerTones);
        px(ctx, 29, 17, 7, 3, antlerTones.rimHighlight);
        px(ctx, 33, 22, 4, 4, antlerTones.midShadow);
      }

      // Mắt nhắm hình > rõ nét
      px(ctx, 35, 28, 2, 1, '#12141c');
      px(ctx, 37, 29, 1, 1, '#12141c');
      px(ctx, 35, 30, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legNF.y);
      const legRY = Math.round(legFF.y);
      const rearLY = Math.round(legFR.y * 0.5);
      const rearRY = Math.round(legNR.y * 0.5);
      const atkDrop = Math.round(str * 5.2 - ant * 1.6 - rec * 0.9);
      const gx = Math.round(glanceX * 1.3);
      const gy = Math.round(glanceY * 0.8);

      // Hai chân sau mờ tối phía xa (tối hơn 20%)
      drawVRect(ctx, 15, 29 + bobY + rearLY, 4, 11, coatTones, { far: true, noRim: true });
      drawVRect(ctx, 29, 29 + bobY + rearRY, 4, 11, coatTones, { far: true, noRim: true });

      // Hai chân trước thanh cao bám đất vòng cung
      drawVRect(ctx, 16, 29 + bobY + legLY, 4, 11, coatTones);
      px(ctx, 16, 40 + bobY + legLY, 4, 3, hoof);
      drawVRect(ctx, 28, 29 + bobY + legRY, 4, 11, coatTones);
      px(ctx, 28, 40 + bobY + legRY, 4, 3, hoof);

      // Thân ngực rộng + bờm cổ dày (con Đực) 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 26 + bobY, 10, 7, coatTones);
      if (isMale) {
        drawVRect(ctx, 18, 22 + bobY, 12, 9, maneTones);
      }
      drawVRect(ctx, 20, 25 + bobY, 8, 6, bellyTones, { noRim: true });
      drawElemCoatFlecks(16, 19 + bobY, 16);

      // Cổ cao 2 đốt & Đầu hươu thanh thoát (đè lên mũi yên khi quay down!)
      const hx = 24 + gx + Math.round(n1.dx * 0.4);
      const hy = 13 + bobY + atkDrop + gy + Math.round(n1.dy * 0.4);
      drawVRect(ctx, hx - 4, hy + 1, 8, 8, isMale ? maneTones : coatTones);
      drawVRect(ctx, hx - 6, hy - 4, 12, 10, coatTones);

      // Đôi tai dựng hai bên
      drawVRect(ctx, hx - 10, hy - 4, 4, 3, coatTones, { far: true });
      px(ctx, hx - 9, hy - 3, 2, 1, bellyTones.base);
      drawVRect(ctx, hx + 6, hy - 4, 4, 3, coatTones, { far: true });
      px(ctx, hx + 7, hy - 3, 2, 1, bellyTones.base);

      // CẶP GẠC SỪNG TẤM BẢN RỘNG (+15% điểm nhấn — xòe rộng sang 2 bên!)
      if (isMale) {
        px(ctx, hx - 6, hy - 7, 3, 4, antlerTones.midShadow);
        px(ctx, hx + 3, hy - 7, 3, 4, antlerTones.midShadow);

        drawVRect(ctx, hx - 18, hy - 10, 13, 5, antlerTones);
        px(ctx, hx - 17, hy - 11, 3, 3, antlerTones.rimHighlight);
        px(ctx, hx - 12, hy - 12, 3, 3, antlerTones.rimHighlight);
        px(ctx, hx - 19, hy - 8, 3, 2, antlerTones.rimHighlight);

        drawVRect(ctx, hx + 5, hy - 10, 13, 5, antlerTones);
        px(ctx, hx + 14, hy - 11, 3, 3, antlerTones.rimHighlight);
        px(ctx, hx + 9, hy - 12, 3, 3, antlerTones.rimHighlight);
        px(ctx, hx + 16, hy - 8, 3, 2, antlerTones.rimHighlight);

        if (isAtk && str > 0.28) {
          px(ctx, hx - 20, hy - 6, 2, 3, '#ffffff');
          px(ctx, hx + 18, hy - 6, 2, 3, '#ffffff');
        }
      }

      // Mắt hươu to trong sáng + đốm sáng phản quang 1px
      if (isBlink || (isAtk && str > 0.2)) {
        px(ctx, hx - 5, hy, 3, 1, pal.eye);
        px(ctx, hx + 2, hy, 3, 1, pal.eye);
      } else {
        const pOff = gx > 0 ? 1 : 0;
        px(ctx, hx - 5, hy - 1, 3, 3, pal.eyeWhite);
        px(ctx, hx - 4 + pOff, hy, 2, 2, pal.eye);
        px(ctx, hx - 5, hy - 1, 1, 1, '#ffffff');

        px(ctx, hx + 2, hy - 1, 3, 3, pal.eyeWhite);
        px(ctx, hx + 2 + pOff, hy, 2, 2, pal.eye);
        px(ctx, hx + 4, hy - 1, 1, 1, '#ffffff');
      }

      // Mõm thuôn + mũi đen
      drawVRect(ctx, hx - 3, hy + 3, 6, 4, bellyTones, { noRim: true });
      px(ctx, hx - 2, hy + 5, 4, 2, nose);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legNR.y);
      const legRY = Math.round(legFR.y);
      const tailWag = Math.round(t0.dx * 1.1);

      // Hai chân sau
      drawVRect(ctx, 16, 29 + bobY + legLY, 4, 11, coatTones, { far: true });
      px(ctx, 16, 40 + bobY + legLY, 4, 3, hoof);
      drawVRect(ctx, 28, 29 + bobY + legRY, 4, 11, coatTones);
      px(ctx, 28, 40 + bobY + legRY, 4, 3, hoof);

      // Thân sau & mảng mông sáng đặc trưng của hươu 3 sắc độ
      drawVEllipse(ctx, 24, 25 + bobY, 10, 8, coatTones);
      drawVRect(ctx, 18, 26 + bobY, 12, 7, bellyTones, { noRim: true });
      drawElemCoatFlecks(16, 18 + bobY, 16);

      // Đuôi ngắn xù màu kem trắng
      px(ctx, 21 + tailWag, 28 + bobY, 6, 5, '#ffffff');
      px(ctx, 22 + tailWag, 32 + bobY, 4, 2, bellyTones.base);

      // Cổ & đầu sau
      const hx = 24 + Math.round(glanceX * 1.0);
      const hy = 13 + bobY + Math.round(n1.dy * 0.4);
      drawVRect(ctx, hx - 5, hy - 4, 10, 10, isMale ? maneTones : coatTones);
      drawVRect(ctx, hx - 10, hy - 4, 4, 3, coatTones, { far: true });
      drawVRect(ctx, hx + 6, hy - 4, 4, 3, coatTones, { far: true });

      // Cặp gạc sừng tấm rộng phía sau đầu (nếu là Đực)
      if (isMale) {
        drawVRect(ctx, hx - 17, hy - 10, 13, 5, antlerTones);
        px(ctx, hx - 15, hy - 12, 3, 3, antlerTones.rimHighlight);
        px(ctx, hx - 10, hy - 11, 3, 3, antlerTones.rimHighlight);
        drawVRect(ctx, hx + 4, hy - 10, 13, 5, antlerTones);
        px(ctx, hx + 12, hy - 12, 3, 3, antlerTones.rimHighlight);
        px(ctx, hx + 7, hy - 11, 3, 3, antlerTones.rimHighlight);
      }
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Đòn Húc Quét Gạc 3 pha: Anticipation (ngẩng cổ lấy đà) -> Strike (cúi gạc chĩa ngang) -> Recoil
    const atkX = Math.round(str * 4.5 - ant * 1.8 - rec * 1.2);
    const atkY = Math.round(str * 6.0 - ant * 2.2 - rec * 1.0);
    const tailLift = Math.round(t0.dy * 0.9 - str * 1.8);

    // 4.1 CẶP CHÂN MẢNH PHÍA XA (tối hơn 20% bằng far: true — phi nước đại vòng cung!)
    const frX = Math.round(14 + legFR.x);
    const frY = Math.round(28 + legFR.y + bobY);
    drawVRect(ctx, frX, frY, 4, 11, coatTones, { far: true });
    px(ctx, frX, frY + 11, 4, 3, hoofFar);

    const ffX = Math.round(28 + legFF.x);
    const ffY = Math.round(28 + legFF.y + bobY);
    drawVRect(ctx, ffX, ffY, 4, 11, coatTones, { far: true });
    px(ctx, ffX, ffY + 11, 4, 3, hoofFar);

    // 4.2 ĐUÔI NGẮN XÙ MÀU KEM BÊN TRÁI
    drawVRect(ctx, 7, 21 + bobY + tailLift, 5, 5, bellyTones);
    px(ctx, 6, 22 + bobY + tailLift, 3, 3, '#ffffff');

    // 4.3 THÂN HƯƠU THON GỌN 3 SẮC ĐỘ (lưng võng yên tự nhiên cho saddleAnchor)
    drawVRect(ctx, 11, 20 + bobY, 21, 11, coatTones);
    drawVRect(ctx, 15, 28 + bobY, 14, 3, bellyTones, { noRim: true });
    drawElemCoatFlecks(13, 20 + bobY, 16);
    // Bờm ngực rậm cho con Đực
    if (isMale) {
      drawVRect(ctx, 25, 19 + bobY, 8, 10, maneTones);
      px(ctx, 27, 21 + bobY, 5, 6, coatTones.midShadow);
    }

    // 4.4 CẶP CHÂN MẢNH PHÍA GẦN (dài, khỏe, guốc đen sắc nét)
    const nrX = Math.round(15 + legNR.x);
    const nrY = Math.round(31 + legNR.y + bobY);
    drawVRect(ctx, Math.round(14 + legNR.x * 0.6), 26 + bobY + Math.round(legNR.y * 0.35), 5, 6, coatTones);
    drawVRect(ctx, nrX, nrY, 3, 9, coatTones);
    px(ctx, nrX, nrY + 8, 4, 3, hoof);

    const nfX = Math.round(28 + legNF.x);
    const nfY = Math.round(32 + legNF.y + bobY);
    drawVRect(ctx, Math.round(27 + legNF.x * 0.6), 26 + bobY + Math.round(legNF.y * 0.35), 4, 7, coatTones);
    drawVRect(ctx, nfX, nfY, 3, 8, coatTones);
    px(ctx, nfX, nfY + 7, 4, 3, hoof);

    // 4.5 CỔ CAO KIÊU HÃNH 2 ĐỐT & ĐẦU HƯƠU
    const n0x = Math.round(atkX * 0.4 + n0.dx * 0.35);
    const n0y = Math.round(atkY * 0.55 + n0.dy * 0.35);
    const hx = 30 + atkX + Math.round(n1.dx * 0.5 + glanceX * 0.8);
    const hy = 9 + bobY + atkY + Math.round(n1.dy * 0.5 + glanceY * 0.7);

    drawVRect(ctx, 28 + n0x, 13 + bobY + n0y, 6, 10, isMale ? maneTones : coatTones);
    px(ctx, 30 + n0x, 15 + bobY + n0y, 4, 8, bellyTones.base);

    drawVRect(ctx, hx, hy, 10, 7, coatTones);
    // Mõm thuôn + mũi đen
    drawVRect(ctx, hx + 9, hy + 2, 5, 4, coatTones);
    px(ctx, hx + 12, hy + 2, 2, 3, nose);
    drawVRect(ctx, hx + 6, hy + 5, 6, 2, bellyTones, { noRim: true });
    // Tai dựng rõ nét
    drawVRect(ctx, hx - 1, hy - 2, 3, 4, coatTones, { far: true });
    px(ctx, hx, hy - 1, 1, 2, bellyTones.base);

    // 4.6 GẠC SỪNG TẤM PHÂN NHÁNH LỚN (+15% điểm nhấn — nhánh xa tối 20%, nghiêng húc khi Strike!)
    if (isMale) {
      if (isAtk && str > 0.25) {
        // Gạc chĩa ngang thẳng về phía trước tạo góc húc Cleave cực uy lực
        drawVRect(ctx, hx + 3, hy - 5, 11, 3, antlerTones, { far: true });
        drawVRect(ctx, hx + 2, hy - 4, 12, 4, antlerTones);
        px(ctx, hx + 5, hy - 6, 8, 3, antlerTones.rimHighlight);
        px(ctx, hx + 12, hy - 5, 3, 4, '#ffffff');
        px(ctx, hx + 1, hy - 1, 4, 2, antlerTones.midShadow);
      } else {
        // Nhánh gạc xa tối 20% + nhánh gạc gần vươn cao tỏa rộng uy nghi
        drawVRect(ctx, hx - 3, hy - 8, 11, 4, antlerTones, { far: true });
        px(ctx, hx + 2, hy - 3, 3, 4, antlerTones.midShadow);
        drawVRect(ctx, hx - 5, hy - 7, 13, 5, antlerTones);
        px(ctx, hx - 6, hy - 8, 3, 3, antlerTones.rimHighlight);
        px(ctx, hx - 1, hy - 9, 3, 3, antlerTones.rimHighlight);
        px(ctx, hx + 5, hy - 8, 4, 3, antlerTones.rimHighlight);
      }
    }

    // 4.7 MẮT HƯƠU TO TRONG SÁNG + ĐỐM SÁNG PHẢN QUANG 1PX
    if (isBlink || (isAtk && str > 0.2)) {
      px(ctx, hx + 5, hy + 2, 3, 1, pal.eye);
    } else {
      const lookOff = glanceX > 0.3 ? 1 : 0;
      px(ctx, hx + 5, hy + 1, 3, 3, pal.eyeWhite);
      px(ctx, hx + 6 + lookOff, hy + 2, 2, 2, pal.eye);
      px(ctx, hx + 5, hy + 1, 1, 1, '#ffffff');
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

  const ELK_MODEL = {
    id: 'elk',
    name: 'Hươu Sừng Tấm',
    habitat: 'land',
    weightClass: 'medium',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 64,
    displayH: 64,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (rộng hơn thân ~25% để chạm dễ khi Hươu chạy tốc độ 152)
    touchRadius: 40,

    // Tỷ lệ cắt Z-Order 4 hướng (khi quay down đầu/cổ/gạc sừng tấm đè lên mũi yên)
    headOverlayRatio: 0.50,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -36 },
      up:    { x: 0,   y: -36 },
      left:  { x: -15, y: -34 },
      right: { x: 15,  y: -34 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -21 },
      up:    { x: 0,  y: -21 },
      left:  { x: 1,  y: -21 },
      right: { x: -1, y: -21 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -21 },
      up:    { x: 0,  y: -21 },
      left:  { x: 1,  y: -21 },
      right: { x: -1, y: -21 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -31 },
      left:  { x: -22, y: -26 },
      right: { x: 22,  y: -26 }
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
      const stride = isWalkA ? 4.5 : isWalkB ? -4.0 : 0;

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
        tail0: { dx: isWalkA ? -0.8 : isWalkB ? 0.8 : 0, dy: isWalkA ? -1.5 : isBlink ? -0.8 : 0 },
        neck0: { dx: 0, dy: 0 },
        neck1: { dx: 0, dy: 0 },
        legFR: { x: -stride * 0.8, y: isWalkB ? -2.5 : 0 },
        legFF: { x: stride * 0.8,  y: isWalkA ? -2.5 : 0 },
        legNR: { x: stride,        y: isWalkA ? -2.5 : 0 },
        legNF: { x: -stride,       y: isWalkB ? -2.5 : 0 }
      };
      renderElkPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với 4 chân phi nước đại, gạc sừng tấm 2.5D & húc 3 pha (0% shadowBlur)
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
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        neck1: neckSegs[1] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderElkPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[ELK_MODEL.id] = ELK_MODEL;
})();



