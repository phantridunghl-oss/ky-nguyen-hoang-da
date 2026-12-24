/**
 * Đường dẫn lưu file: data/models/model_plesiosaur.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #30 (Đợt 6 — Thủy Quái & Đại Dương Cổ Đại)
 * Loài: Plesiosaur (id: 'plesiosaur') — Hệ Nước/Đại Dương | Tier 3 (Thằn Lằn Cổ Dài Biển, Cưỡi Bơi Nhanh)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 56x56 (Tier 3 Ocean Apex), weightClass 'heavy',
 *   limbCount 4 (4 vây mái chèo quạt nước lệch pha), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 56x56 tái sử dụng.
 * - Giải phẫu đặc trưng: Chiếc cổ rắn biển siêu dài uốn chữ S (+15% điểm nhấn), 4 vây mái chèo to bản
 *   (2 vây bên xa tối hơn 20%), thân thuôn tròn xanh thẳm biển sâu (#246c9e) 3 sắc độ thể tích phân mảng bụng & mào cổ
 *   xanh băng (#8ff0ff), đầu nhỏ đầy răng kim sắc bén, mắt phản quang 1px và đuôi bánh lái nhọn.
 * - Khác biệt giới tính: Con Đực (♂) vây mào cổ & sống lưng xanh băng dựng cao sắc nét; Con Cái (♀) dáng cổ mượt thanh thoát.
 * - Chuyển động sinh học: Cổ dài 3 đốt uốn nhịp (neckSegments + glance), 4 vây chèo quạt nước ngược pha (gait.limbs),
 *   đuôi bánh lái lắc 2 đốt (tailSegments), nhịp thở (breath.ribShiftY), chớp mắt (blink), đòn QUẤT CỔ ĐỚP RĂNG KIM 3 pha
 *   (Anticipation: cuộn cổ lấy đà -> Strike: quất lao đớp mồi -> Recoil), hitFlash, KO (nổi nghiêng rũ cổ, mắt nhắm >) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (50px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi), mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Plesiosaur HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderPlesiosaurPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const skinTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const aqua = pal.accent || '#8ff0ff';
    const aquaD = pal.accentDark || farColor(aqua, 0.26);
    const tooth = '#ffffff';
    const mouthIn = '#5a1e38';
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
    const rowF = pose.rowF || 0;
    const rowR = pose.rowR || 0;
    const n0 = pose.neck0 || { dx: 0, dy: 0 };
    const n1 = pose.neck1 || { dx: 0, dy: 0 };
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };

    const strikePhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Nổi nghiêng rũ cổ dài gục xuống bên phải, 4 vây chèo xòe lỏng, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi bánh lái nằm ngang bên trái
      drawVRect(ctx, 2, 30, 10, 4, skinTones, { rimTop: false });
      px(ctx, 1, 29, 4, 4, aquaD);

      // 2 vây chèo bên xa rũ sau (tối hơn 20%)
      drawVRect(ctx, 14, 33, 8, 4, skinTones, { far: true, rimTop: false });
      drawVRect(ctx, 26, 33, 9, 4, skinTones, { far: true, rimTop: false });

      // Thân rùa biển dài lật nghiêng lộ bụng xanh băng sáng 3 sắc độ
      drawVEllipse(ctx, 21, 29, 11, 7, skinTones, { rimTop: true });
      px(ctx, 13, 32, 16, 4, aqua);
      // Đốm phát sáng biển sâu trên lưng
      px(ctx, 16, 26, 2, 2, aqua);
      px(ctx, 22, 25, 2, 2, aqua);
      px(ctx, 27, 27, 2, 2, aqua);

      // 2 vây chèo bên gần buông rũ xuống dưới
      drawVRect(ctx, 12, 35, 9, 5, skinTones, { rimTop: false });
      drawVRect(ctx, 24, 35, 10, 5, skinTones, { rimTop: false });

      // Cổ dài rũ thấp nằm cuộn sang phải
      drawVRect(ctx, 30, 28, 12, 6, skinTones, { rimTop: true });
      px(ctx, 32, 32, 9, 2, aqua);
      if (isMale) {
        px(ctx, 34, 26, 3, 2, aqua);
        px(ctx, 39, 26, 3, 2, aqua);
      }

      // Đầu nhỏ gục sát đất + răng kim hé lộ
      drawVRect(ctx, 41, 27, 10, 7, skinTones, { rimTop: true });
      px(ctx, 46, 32, 5, 2, mouthIn);
      px(ctx, 48, 32, 1, 2, tooth);
      px(ctx, 50, 32, 1, 2, tooth);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 43, 29, 2, 1, '#12141c');
      px(ctx, 45, 30, 1, 1, '#12141c');
      px(ctx, 43, 31, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const rF = Math.round(rowF * 1.4);
      const rR = Math.round(rowR * 1.3);
      const bobY = Math.round(breathY * 0.55 - str * 0.5 + ant * 0.4);
      const atkDrop = Math.round(str * 5.0 - ant * 1.8 + rec * 0.8);
      const nx = Math.round(n1.dx * 0.9 + glanceX * 0.8);
      const ny = Math.round(glanceY * 0.5);

      // 4 VÂY MÁI CHÈO TO BẢN QUẠT NƯỚC 2 BÊN
      // Cặp vây sau (tối hơn 20% ở phía sau)
      drawVRect(ctx, 6, 26 + bobY - rR, 10, 5, skinTones, { far: true, rimTop: false });
      drawVRect(ctx, 40, 26 + bobY - rR, 10, 5, skinTones, { far: true, rimTop: false });
      // Cặp vây trước (to bản quạt nước nhịp nhàng!)
      drawVRect(ctx, 3, 32 + bobY + rF, 14, 7, skinTones, { rimTop: true });
      drawVRect(ctx, 1, 34 + bobY + rF, 5, 5, skinTones, { rimTop: false });
      drawVRect(ctx, 39, 32 + bobY + rF, 14, 7, skinTones, { rimTop: true });
      drawVRect(ctx, 50, 34 + bobY + rF, 5, 5, skinTones, { rimTop: false });

      // Thân thuôn tròn vạm vỡ 3 sắc độ + bụng xanh băng sáng
      drawVEllipse(ctx, 28, 32 + bobY, 14, 8, skinTones, { rimTop: true });
      px(ctx, 19, 34 + bobY, 18, 6, aqua);
      px(ctx, 16, 29 + bobY, 3, 2, aqua);
      px(ctx, 37, 29 + bobY, 3, 2, aqua);

      // CHIẾC CỔ RẮN BIỂN SIÊU DÀI VƯƠN CAO (+15% ĐIỂM NHẤN!)
      const neckH = Math.max(10, 18 - atkDrop);
      drawVRect(ctx, 23 + Math.round(nx * 0.4), 12 + bobY + atkDrop, 10, neckH, skinTones, { rimTop: true });
      px(ctx, 25 + Math.round(nx * 0.4), 13 + bobY + atkDrop, 6, Math.max(8, neckH - 1), aqua);
      if (isMale) {
        // Vây mào cổ xanh băng dựng sắc
        px(ctx, 26 + nx, 6 + bobY + atkDrop + ny, 4, 5, aqua);
        px(ctx, 27 + nx, 5 + bobY + atkDrop + ny, 2, 4, tooth);
      }

      // Đầu nhỏ thon gọn trên đỉnh cổ dài
      const hx = 20 + nx;
      const hy = 9 + bobY + atkDrop + ny;
      drawVRect(ctx, hx, hy, 16, 10, skinTones, { rimTop: true });

      // Đôi mắt đại dương sáng sắc + 1px specular glint
      if (isBlink) {
        px(ctx, hx + 1, hy + 4, 3, 1, pal.eye);
        px(ctx, hx + 12, hy + 4, 3, 1, pal.eye);
      } else {
        px(ctx, hx + 1, hy + 3, 3, 3, pal.eyeWhite);
        px(ctx, hx + 2, hy + 4, 2, 2, pal.eye);
        px(ctx, hx + 2, hy + 3, 1, 1, '#ffffff');
        px(ctx, hx + 12, hy + 3, 3, 3, pal.eyeWhite);
        px(ctx, hx + 12, hy + 4, 2, 2, pal.eye);
        px(ctx, hx + 13, hy + 3, 1, 1, '#ffffff');
      }

      // Miệng & hàng răng kim sắc bén
      if (strikePhase) {
        px(ctx, hx + 2, hy + 7, 12, 7, mouthIn);
        px(ctx, hx + 3, hy + 7, 2, 3, tooth);
        px(ctx, hx + 7, hy + 7, 2, 3, tooth);
        px(ctx, hx + 11, hy + 7, 2, 3, tooth);
        px(ctx, hx + 5, hy + 12, 2, 2, tooth);
        px(ctx, hx + 9, hy + 12, 2, 2, tooth);
      } else {
        px(ctx, hx + 2, hy + 8, 12, 2, skinTones.deep);
        px(ctx, hx + 4, hy + 9, 1, 2, tooth);
        px(ctx, hx + 11, hy + 9, 1, 2, tooth);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const rF = Math.round(rowF * 1.4);
      const rR = Math.round(rowR * 1.3);
      const bobY = Math.round(breathY * 0.55 - str * 0.6);
      const tailWag0 = Math.round(t0.dx * 1.0);
      const tailWag1 = Math.round(t1.dx * 1.6);
      const nx = Math.round(n1.dx * 0.8);
      const headReach = Math.round(-str * 2.5 + ant * 1.2);

      // Cặp vây trước to bản quạt 2 bên (ở xa nên tối nhẹ hơn vây sau)
      drawVRect(ctx, 3, 21 + bobY + rF, 14, 7, skinTones, { far: true, rimTop: false });
      drawVRect(ctx, 1, 23 + bobY + rF, 5, 5, skinTones, { far: true, rimTop: false });
      drawVRect(ctx, 39, 21 + bobY + rF, 14, 7, skinTones, { far: true, rimTop: false });
      drawVRect(ctx, 50, 23 + bobY + rF, 5, 5, skinTones, { far: true, rimTop: false });

      // Cặp vây sau 2 bên
      drawVRect(ctx, 7, 32 + bobY - rR, 10, 6, skinTones, { rimTop: true });
      drawVRect(ctx, 39, 32 + bobY - rR, 10, 6, skinTones, { rimTop: true });

      // Thân sau 3 sắc độ & đốm sáng đại dương
      drawVEllipse(ctx, 28, 29 + bobY, 14, 9, skinTones, { rimTop: true });
      px(ctx, 18, 27 + bobY, 3, 3, aqua);
      px(ctx, 35, 27 + bobY, 3, 3, aqua);
      px(ctx, 26, 25 + bobY, 4, 3, aqua);

      // Cổ dài vươn thẳng lên phía trước + sống vây mào
      drawVRect(ctx, 24 + Math.round(nx * 0.5), 8 + bobY + headReach, 8, 15, skinTones, { rimTop: true });
      drawVRect(ctx, 21 + nx, 5 + bobY + headReach, 14, 6, skinTones, { rimTop: true });
      if (isMale) {
        for (let gy = 7; gy <= 28; gy += 5) {
          px(ctx, 27 + (gy < 18 ? Math.round(nx * 0.5) : 0), gy + bobY + (gy < 15 ? headReach : 0), 2, 3, aqua);
        }
      }

      // Đuôi bánh lái nhọn vẩy lệch pha 2 đốt phía dưới
      drawVRect(ctx, 24 + tailWag0, 37 + bobY, 8, 6, skinTones, { rimTop: true });
      drawVRect(ctx, 25 + tailWag1, 42 + bobY, 6, 7, skinTones, { rimTop: false });
      px(ctx, 26 + tailWag1, 45 + bobY, 4, 4, aquaD);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const rF = Math.round(rowF * 1.4);
    const rR = Math.round(rowR * 1.4);
    const bobY = Math.round(breathY * 0.55 - str * 0.4 + ant * 0.4);
    // Cuộn cổ lùi lấy đà khi Anticipation, quất lao cổ dài & đớp mạnh khi Strike!
    const neckX = Math.round(str * 5.0 - ant * 2.5 + rec * 0.8 + n1.dx * 0.7 + glanceX * 0.5);
    const neckY = Math.round(str * 3.0 - ant * 1.5 + rec * 0.5 + n1.dy * 0.6 + glanceY * 0.5);
    const tailWave0 = Math.round(t0.dy * 0.8);
    const tailWave1 = Math.round(t1.dy * 1.4);

    // 4a. ĐUÔI BÁNH LÁI NHỌN BÊN TRÁI (uốn lệch pha 2 đốt)
    drawVRect(ctx, 1, 29 + bobY + tailWave1, 9, 5, skinTones, { rimTop: false });
    px(ctx, 1, 27 + bobY + tailWave1, 5, 3, aquaD);
    drawVRect(ctx, 7, 27 + bobY + tailWave0, 7, 7, skinTones, { rimTop: true });

    // 4b. CẶP VÂY MÁI CHÈO BÊN XA (tối hơn 20% tạo chiều sâu 2.5D)
    drawVRect(ctx, 12, 34 + bobY - Math.round(rR * 0.6), 9, 7, skinTones, { far: true, rimTop: false });
    drawVRect(ctx, 25, 34 + bobY + Math.round(rF * 0.6), 11, 8, skinTones, { far: true, rimTop: false });

    // 4c. THÂN THUÔN TRÒN LƯỚT NƯỚC 3 SẮC ĐỘ + BỤNG XANH BĂNG SÁNG + ĐỐM BIỂN SÂU
    drawVEllipse(ctx, 23, 30 + bobY, 12, 6, skinTones, { rimTop: true });
    px(ctx, 14, 33 + bobY, 19, 4, aqua);
    px(ctx, 16, 27 + bobY, 3, 2, aqua);
    px(ctx, 23, 26 + bobY, 3, 2, aqua);
    if (isMale) {
      // Sống gai lưng thấp nổi bật
      px(ctx, 15, 21 + bobY, 3, 2, aqua);
      px(ctx, 21, 21 + bobY, 3, 2, aqua);
      px(ctx, 27, 21 + bobY, 3, 2, aqua);
    }

    // 4d. CẶP VÂY MÁI CHÈO (PADDLE FLIPPERS) BÊN GẦN — QUẠT NƯỚC NGƯỢC PHA!
    // Vây sau
    drawVRect(ctx, 11, 33 + bobY - rR, 9, 6, skinTones, { rimTop: true });
    drawVRect(ctx, 8, 38 + bobY - rR, 8, 6, skinTones, { rimTop: false });
    // Vây trước lớn hơn
    drawVRect(ctx, 23, 32 + bobY + rF, 10, 7, skinTones, { rimTop: true });
    drawVRect(ctx, 21, 38 + bobY + rF, 9, 7, skinTones, { rimTop: false });

    // 4e. CHIẾC CỔ RẮN BIỂN SIÊU DÀI UỐN CHỮ S 3 ĐỐT (+15% ĐIỂM NHẤN — BIỂU TƯỢNG PLESIOSAUR!)
    const nOff0 = Math.round(n0.dx * 0.5);
    drawVRect(ctx, 30 + nOff0, 19 + bobY + Math.round(neckY * 0.3), 8, 12, skinTones, { rimTop: true });
    drawVRect(ctx, 33 + Math.round(neckX * 0.25), 12 + bobY + Math.round(neckY * 0.6), 8 + Math.max(0, Math.round(neckX * 0.25)), 12, skinTones, { rimTop: true });
    drawVRect(ctx, 36 + Math.round(neckX * 0.45), 8 + bobY + neckY, 7 + Math.max(0, Math.round(neckX * 0.35)), 9, skinTones, { rimTop: true });
    // Dải bụng xanh băng chạy dọc mặt trước cổ
    px(ctx, 36 + nOff0, 22 + bobY + Math.round(neckY * 0.3), 3, 8, aqua);
    px(ctx, 39 + Math.round(neckX * 0.3), 14 + bobY + Math.round(neckY * 0.6), 3, 8, aqua);
    if (isMale) {
      // Vây mào xanh băng dọc sau gáy cổ rắn biển
      px(ctx, 31 + Math.round(neckX * 0.15), 13 + bobY + Math.round(neckY * 0.6), 3, 4, aqua);
      px(ctx, 34 + Math.round(neckX * 0.35), 8 + bobY + neckY, 3, 4, aqua);
      px(ctx, 38 + Math.round(neckX * 0.55), 5 + bobY + neckY, 4, 3, tooth);
    }

    // 4f. ĐẦU NHỎ & HÀM RĂNG KIM SẮC BÉN BÊN PHẢI
    const hx = Math.min(CELL_W - 14, 39 + neckX);
    const hy = 9 + bobY + neckY;
    drawVRect(ctx, hx, hy, 12, 7, skinTones, { rimTop: true });

    // Mắt sáng + 1px specular glint
    if (isBlink) {
      px(ctx, hx + 4, hy + 2, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 4, hy + 1, 3, 3, pal.eyeWhite);
      px(ctx, hx + 5, hy + 2, 2, 2, pal.eye);
      px(ctx, hx + 5, hy + 1, 1, 1, '#ffffff');
    }

    // Miệng đầy răng kim sắc (há rộng 3 pha khi attack!)
    if (strikePhase) {
      px(ctx, hx + 5, hy + 5, 7, 5, mouthIn);
      drawVRect(ctx, hx + 4, hy + 9, 8, 2, skinTones, { rimTop: false });
      px(ctx, hx + 7, hy + 5, 1, 2, tooth);
      px(ctx, hx + 10, hy + 5, 1, 2, tooth);
      px(ctx, hx + 8, hy + 8, 1, 2, tooth);
      // Vệt sáng đớp răng kim!
      px(ctx, Math.min(CELL_W - 2, hx + 12), hy + 4, 2, 5, tooth);
    } else {
      px(ctx, hx + 5, hy + 5, 7, 2, skinTones.deep);
      px(ctx, hx + 8, hy + 6, 1, 2, tooth);
      px(ctx, hx + 11, hy + 6, 1, 2, tooth);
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

    const yOff = (tf.inWater ? 6 : 4) * tf.totalScale;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH);
  }

  const PLESIOSAUR_MODEL = {
    id: 'plesiosaur',
    name: 'Plesiosaur',
    habitat: 'water',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 84,
    displayH: 84,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 thân dài cổ cao, bán kính chạm rộng ~24%)
    touchRadius: 50,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -44 },
      up:    { x: 0,   y: -46 },
      left:  { x: -24, y: -40 },
      right: { x: 24,  y: -40 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 3,  y: -27 },
      right: { x: -3, y: -27 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 3,  y: -27 },
      right: { x: -3, y: -27 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -34 },
      up:    { x: 0,   y: -45 },
      left:  { x: -31, y: -35 },
      right: { x: 31,  y: -35 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -32 },
      up:    { x: 0,   y: -47 },
      left:  { x: -33, y: -35 },
      right: { x: 33,  y: -35 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isBlink = frameName === 'idle_b';
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isSwimA || isSwimB) ? -1 : (isBlink ? 1 : 0),
        glanceX: 0,
        glanceY: 0,
        rowF: isSwimA ? -2.2 : isSwimB ? 2.2 : 0,
        rowR: isSwimA ? -2.0 : isSwimB ? 2.0 : 0,
        neck0: { dx: 0, dy: 0 },
        neck1: { dx: 0, dy: 0 },
        tail0: { dx: isSwimA ? -1.0 : isSwimB ? 1.0 : 0, dy: isSwimA ? 1.0 : isSwimB ? -1.0 : 0 },
        tail1: { dx: isSwimA ? -1.4 : isSwimB ? 1.4 : 0, dy: isSwimA ? 1.5 : isSwimB ? -1.5 : 0 }
      };
      renderPlesiosaurPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với cổ dài chữ S uốn nhịp, 4 vây mái chèo quạt nước & đớp răng kim 3 pha (0% shadowBlur)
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
        rowF: (limbs[0] && limbs[0].y) || 0,
        rowR: (limbs[2] && limbs[2].y) || ((limbs[1] && limbs[1].y) || 0),
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        neck1: neckSegs[1] || neckSegs[0] || { dx: 0, dy: 0 },
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderPlesiosaurPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[PLESIOSAUR_MODEL.id] = PLESIOSAUR_MODEL;
})();



