/**
 * Đường dẫn lưu file: data/models/model_giant_beaver.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #25 (Đợt 5 — Đầm Lầy & Thủy Sinh Cận Bờ)
 * Loài: Hải Ly Khổng Lồ (id: 'giant_beaver') — Hệ Nước/Bờ Sông | Tier 1 (Cưỡi Lưỡng Cư, Vua Farm Gỗ Cổ Đại)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 44x44 chuẩn gốc, weightClass 'light',
 *   limbCount 4 (2 chân sau màng bơi + 2 chân trước khỏe), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 44x44 tái sử dụng.
 * - Giải phẫu đặc trưng: Đuôi mái chèo dẹt to bản có vân vảy lưới (+15% điểm nhấn) màu da xám đậm,
 *   cặp răng cửa đốn gỗ khổng lồ màu cam ngà (#ffb85c) dưới má kem phúng phính (#e0c29b), thân lông nâu hạt dẻ
 *   chống thấm nước (#8f613b) 3 sắc độ thể tích, tai tròn nhỏ, mắt phản quang 1px và chân bên xa tối hơn 20%.
 * - Khác biệt giới tính: Con Đực (♂) đuôi mái chèo bản rộng hơn & cặp răng cửa dài khỏe; Con Cái (♀) đuôi chèo gọn thanh & má kem đầy đặn.
 * - Chuyển động sinh học: 4 chân bước/bơi nhịp nhàng (gait.limbs), đuôi mái chèo lắc/chèo 2 đốt (tailSegments), nhịp thở ngực
 *   (breath.ribShiftY), chớp mắt & liếc đầu (glance), đòn CẠP ĐỐN GỖ & ĐẬP ĐUÔI 3 pha (Anticipation -> Strike -> Recoil),
 *   hitFlash, KO (đổ nằm nghiêng trải ngang đuôi chèo, lộ răng cửa, mắt nhắm >) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (39px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi), mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 44x44 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 44;
  const CELL_H = 44;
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
   * Dựng hình giải phẫu Hải Ly Khổng Lồ HD Pixel Art 2.5D vào cell 44x44
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderGiantBeaverPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const furTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const tailTones = {
      base: '#403838',
      midShadow: '#2e2727',
      deep: '#1f1a1a',
      rimHighlight: '#5c5252',
      farBase: '#332c2c',
      farMidShadow: '#241f1f',
      farRim: '#4a4242'
    };

    const cream = pal.accent || '#e0c29b';
    const tailGrid = '#5c5252';
    const tooth = '#ffb85c';
    const toothL = '#fff7e6';
    const nose = '#261e1d';
    const paw = '#342926';
    const farPaw = '#29201e';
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
    const fL = pose.foreL || { x: 0, y: 0 };
    const fR = pose.foreR || { x: 0, y: 0 };
    const hL = pose.hindL || { x: 0, y: 0 };
    const hR = pose.hindR || { x: 0, y: 0 };
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };

    const bitePhase = isAtk && str > 0.18;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Đổ nằm nghiêng hẳn sang bên, đuôi mái chèo dẹt trải ngang, lộ cặp răng cửa & mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi mái chèo dẹt nằm bệt bên trái
      drawVRect(ctx, 1, 27, 11, 6, tailTones, { rimTop: true });
      px(ctx, 3, 28, 2, 2, tailGrid);
      px(ctx, 7, 29, 2, 2, tailGrid);

      // Chân bên xa duỗi sau (tối hơn 20%)
      drawVRect(ctx, 12, 31, 7, 3, furTones, { far: true, rimTop: false });
      drawVRect(ctx, 23, 31, 6, 3, furTones, { far: true, rimTop: false });

      // Chân màng bên gần duỗi ngang
      drawVRect(ctx, 11, 33, 8, 4, furTones, { rimTop: false });
      px(ctx, 17, 34, 4, 3, paw);
      drawVRect(ctx, 22, 33, 7, 4, furTones, { rimTop: false });
      px(ctx, 27, 34, 4, 3, paw);

      // Thân tròn mũm mĩm nằm nghiêng 3 sắc độ thể tích
      drawVEllipse(ctx, 19, 28, 10, 7, furTones, { rimTop: true });
      px(ctx, 13, 31, 13, 4, cream);

      // Đầu tròn gục sang phải + tai nhỏ + răng cửa ló rõ
      drawVRect(ctx, 27, 22, 11, 11, furTones, { rimTop: true });
      drawVRect(ctx, 27, 20, 3, 3, furTones, { rimTop: false }); // Tai tròn nhỏ
      px(ctx, 31, 28, 7, 4, cream); // Má phúng phính
      px(ctx, 36, 25, 3, 2, nose);
      // Cặp răng cửa đặc trưng
      px(ctx, 35, 31, 3, 4, tooth);
      px(ctx, 36, 32, 2, 2, toothL);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 31, 25, 2, 1, '#12141c');
      px(ctx, 33, 26, 1, 1, '#12141c');
      px(ctx, 31, 27, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.55 - str * 0.5 + ant * 0.5);
      const biteY = Math.round(str * 3.0 - ant * 1.0 + rec * 0.5);
      const gx = Math.round(glanceX * 0.7);
      const gy = Math.round(glanceY * 0.5);
      const legL = Math.round(fL.y * 0.9 + fL.x * 0.4);
      const legR = Math.round(fR.y * 0.9 + fR.x * 0.4);
      const hindLY = Math.round(hL.y * 0.6);
      const hindRY = Math.round(hR.y * 0.6);

      // Chân sau có màng lấp ló 2 bên (tối hơn 20% vì ở phía sau)
      drawVRect(ctx, 10, 28 + bobY + hindRY, 6, 9, furTones, { far: true, rimTop: false });
      drawVRect(ctx, 28, 28 + bobY + hindLY, 6, 9, furTones, { far: true, rimTop: false });

      // Thân tròn mũm mĩm lông dày 3 sắc độ thể tích + bụng kem sáng
      drawVEllipse(ctx, 22, 24 + bobY, 11, 9, furTones, { rimTop: true });
      px(ctx, 15, 24 + bobY, 14, 9, cream);

      // Hai chân trước nhỏ khỏe
      drawVRect(ctx, 12, 29 + bobY + legL, 5, 7, furTones, { rimTop: true });
      px(ctx, 11, 35 + bobY + legL, 6, 3, paw);
      drawVRect(ctx, 27, 29 + bobY + legR, 5, 7, furTones, { rimTop: true });
      px(ctx, 27, 35 + bobY + legR, 6, 3, paw);

      // Đầu tròn mập & cặp tai tròn nhỏ 2 bên
      const hx = gx;
      const hy = bobY + biteY + gy;
      drawVRect(ctx, 12 + hx, 10 + hy, 4, 4, furTones, { far: true, rimTop: false });
      drawVRect(ctx, 28 + hx, 10 + hy, 4, 4, furTones, { far: true, rimTop: false });
      drawVRect(ctx, 13 + hx, 12 + hy, 18, 14, furTones, { rimTop: true });

      // Má phúng phính màu kem & mũi tròn đen
      px(ctx, 15 + hx, 20 + hy, 14, isMale ? 5 : 6, cream);
      px(ctx, 20 + hx, 19 + hy, 4, 3, nose);

      // Mắt tròn tinh anh + 1px specular glint
      if (isBlink) {
        px(ctx, 15 + hx, 17 + hy, 3, 1, pal.eye);
        px(ctx, 26 + hx, 17 + hy, 3, 1, pal.eye);
      } else {
        px(ctx, 15 + hx, 16 + hy, 3, 3, pal.eyeWhite);
        px(ctx, 16 + hx, 17 + hy, 2, 2, pal.eye);
        px(ctx, 16 + hx, 16 + hy, 1, 1, '#ffffff');
        px(ctx, 26 + hx, 16 + hy, 3, 3, pal.eyeWhite);
        px(ctx, 26 + hx, 17 + hy, 2, 2, pal.eye);
        px(ctx, 27 + hx, 16 + hy, 1, 1, '#ffffff');
      }

      // CẶP RĂNG CỬA ĐỐN GỖ KHỔNG LỒ (+15% điểm nhấn nhận diện ngay!)
      const tLen = bitePhase ? 6 : (isMale ? 5 : 4);
      px(ctx, 19 + hx, 24 + hy, 3, tLen, tooth);
      px(ctx, 22 + hx, 24 + hy, 3, tLen, tooth);
      px(ctx, 20 + hx, 24 + hy, 1, tLen - 1, toothL);
      px(ctx, 23 + hx, 24 + hy, 1, tLen - 1, toothL);
      if (bitePhase) {
        // Vệt sáng cạp gỗ sắc bén!
        px(ctx, 18 + hx, 24 + tLen + hy, 8, 2, toothL);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.55 - str * 0.6);
      const legL = Math.round(hL.y * 0.9 + hL.x * 0.4);
      const legR = Math.round(hR.y * 0.9 + hR.x * 0.4);
      const tailWag = Math.round(t1.dx * 1.1 + (bitePhase ? 2 : 0));
      const tailLift = Math.round(bitePhase ? 2 : -ant * 2);

      // Hai tai tròn nhỏ & đầu phía trên
      drawVRect(ctx, 13, 9 + bobY, 4, 4, furTones, { far: true, rimTop: false });
      drawVRect(ctx, 27, 9 + bobY, 4, 4, furTones, { far: true, rimTop: false });
      drawVRect(ctx, 14, 10 + bobY, 16, 10, furTones, { rimTop: true });

      // Hai chân sau có màng 2 bên
      drawVRect(ctx, 10, 25 + bobY + legL, 6, 9, furTones, { rimTop: true });
      px(ctx, 9, 33 + bobY + legL, 7, 3, paw);
      drawVRect(ctx, 28, 25 + bobY + legR, 6, 9, furTones, { rimTop: true });
      px(ctx, 28, 33 + bobY + legR, 7, 3, paw);

      // Thân tròn lông dày 3 sắc độ thể tích
      drawVEllipse(ctx, 22, 24 + bobY, 11, 8, furTones, { rimTop: true });
      px(ctx, 13, 22 + bobY, 18, 2, furTones.midShadow);

      // ĐUÔI MÁI CHÈO DẸT TO BẢN CÓ VÂN VẢY LƯỚI (+15% ĐIỂM NHẤN!)
      const tw = isMale ? 12 : 10;
      const tx = Math.round((CELL_W - tw) / 2) + tailWag;
      const ty = 29 + bobY + tailLift;
      drawVRect(ctx, tx, ty, tw, 12, tailTones, { rimTop: true });
      px(ctx, tx + 2, ty + 2, 2, 2, tailGrid);
      px(ctx, tx + tw - 4, ty + 2, 2, 2, tailGrid);
      px(ctx, tx + Math.floor(tw / 2) - 1, ty + 5, 2, 2, tailGrid);
      px(ctx, tx + 2, ty + 8, 2, 2, tailGrid);
      px(ctx, tx + tw - 4, ty + 8, 2, 2, tailGrid);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.55 - str * 0.5 + ant * 0.5);
    const atkX = Math.round(str * 3.0 - ant * 1.2 + rec * 0.6);
    const gx = Math.round(glanceX * 0.5);
    const gy = Math.round(glanceY * 0.4);
    const tailSlapY = Math.round(t1.dy * 0.8 + str * 3.0 - ant * 2.0);
    const nearHindX = Math.round(hL.x * 0.8);
    const nearHindY = Math.round(hL.y * 0.6);
    const nearForeX = Math.round(fL.x * 0.8);
    const nearForeY = Math.round(fL.y * 0.6);
    const farHindX = Math.round(hR.x * 0.7);
    const farForeX = Math.round(fR.x * 0.7);

    // 4a. HAI CHÂN BÊN XA (tối hơn 20% tạo chiều sâu 2.5D chuẩn)
    drawVRect(ctx, 16 + farHindX, 29 + bobY, 5, 7, furTones, { far: true, rimTop: false });
    px(ctx, 15 + farHindX, 34 + bobY, 6, 2, farPaw);
    drawVRect(ctx, 25 + farForeX, 29 + bobY, 5, 7, furTones, { far: true, rimTop: false });
    px(ctx, 25 + farForeX, 34 + bobY, 5, 2, farPaw);

    // 4b. ĐUÔI MÁI CHÈO DẸT TO BẢN CÓ VÂN VẢY LƯỚI BÊN TRÁI (+15% ĐIỂM NHẤN!)
    const tailLen = isMale ? 13 : 11;
    const tx = 13 - tailLen;
    const ty = 26 + bobY + tailSlapY;
    drawVRect(ctx, tx, ty, tailLen + 2, 7, tailTones, { rimTop: true });
    px(ctx, tx + 2, ty + 1, 2, 2, tailGrid);
    px(ctx, tx + 6, ty + 3, 2, 2, tailGrid);
    px(ctx, tx + 10, ty + 1, 2, 2, tailGrid);

    // 4c. THÂN TRÒN ĐẦY LÔNG NÂU MƯỢT CHỐNG NƯỚC 3 SẮC ĐỘ THỂ TÍCH + BỤNG KEM SÁNG
    drawVEllipse(ctx, 21, 24 + bobY, 10, 8, furTones, { rimTop: true });
    px(ctx, 14, 29 + bobY, 14, 4, cream);

    // 4d. CHÂN SAU CÓ MÀNG BƠI & CHÂN TRƯỚC BÊN GẦN
    drawVRect(ctx, 13 + nearHindX, 27 + bobY + nearHindY, 7, 9, furTones, { rimTop: true });
    px(ctx, 12 + nearHindX, 34 + bobY + Math.min(0, nearHindY), 9, 3, paw); // Bàn chân màng rộng

    drawVRect(ctx, 24 + nearForeX, 28 + bobY + nearForeY, 5, 8, furTones, { rimTop: true });
    px(ctx, 24 + nearForeX, 34 + bobY + Math.min(0, nearForeY), 6, 3, paw);

    // 4e. ĐẦU TRÒN MẠNH MẼ + TAI TRÒN NHỎ + MÁ KEM PHÚNG PHÍNH
    const hx = 26 + atkX + gx;
    const hy = 16 + bobY + gy;
    // Tai bên xa (tối hơn 20%) & tai bên gần
    drawVRect(ctx, hx + 5, hy - 2, 3, 3, furTones, { far: true, rimTop: false });
    drawVRect(ctx, hx, hy, 12, 12, furTones, { rimTop: true });
    drawVRect(ctx, hx, hy - 2, 4, 4, furTones, { rimTop: true });
    px(ctx, hx + 5, hy + 7, 7, isMale ? 4 : 5, cream);
    px(ctx, hx + 10, hy + 4, 3, 3, nose);

    // Mắt sáng + 1px specular glint
    if (isBlink) {
      px(ctx, hx + 5, hy + 4, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 5, hy + 3, 3, 3, pal.eyeWhite);
      px(ctx, hx + 6, hy + 4, 2, 2, pal.eye);
      px(ctx, hx + 6, hy + 3, 1, 1, '#ffffff');
    }

    // 4f. CẶP RĂNG CỬA ĐỐN GỖ CAM NGÀ (+15% điểm nhấn — chĩa xuống rõ nét khi cạp attack!)
    const tLen = bitePhase ? 6 : (isMale ? 5 : 4);
    px(ctx, hx + 8, hy + 9, 3, tLen, tooth);
    px(ctx, hx + 9, hy + 9, 2, tLen - 1, toothL);
    if (bitePhase) {
      // Vệt sáng cạp gỗ sắc bén!
      px(ctx, hx + 11, hy + 10, 3, 4, toothL);
    }
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 44x44 tái sử dụng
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

  const GIANT_BEAVER_MODEL = {
    id: 'giant_beaver',
    name: 'Hải Ly Khổng Lồ',
    habitat: 'water',
    weightClass: 'light',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 62,
    displayH: 62,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 1 thân tròn đầy, bán kính chạm rộng ~25%)
    touchRadius: 39,

    // Tỷ lệ cắt Z-Order 4 hướng (đầu/tai đè mũi yên hướng down, đuôi chèo đè lưng người cưỡi hướng up)
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -29 },
      up:    { x: 0,   y: -29 },
      left:  { x: -16, y: -27 },
      right: { x: 16,  y: -27 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -24 },
      up:    { x: 0,  y: -24 },
      left:  { x: 2,  y: -24 },
      right: { x: -2, y: -24 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -24 },
      up:    { x: 0,  y: -24 },
      left:  { x: 2,  y: -24 },
      right: { x: -2, y: -24 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -26 },
      left:  { x: -21, y: -20 },
      right: { x: 21,  y: -20 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -15 },
      up:    { x: 0,   y: -28 },
      left:  { x: -23, y: -20 },
      right: { x: 23,  y: -20 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0),
        glanceX: 0,
        glanceY: 0,
        foreL: { x: isWalkA ? -2.2 : isWalkB ? 2.2 : 0, y: isWalkA ? -1.5 : isWalkB ? 1.5 : 0 },
        foreR: { x: isWalkA ? 2.2 : isWalkB ? -2.2 : 0, y: isWalkA ? 1.5 : isWalkB ? -1.5 : 0 },
        hindL: { x: isWalkA ? 2.2 : isWalkB ? -2.2 : 0, y: isWalkA ? -1.5 : isWalkB ? 1.5 : 0 },
        hindR: { x: isWalkA ? -2.2 : isWalkB ? 2.2 : 0, y: isWalkA ? 1.5 : isWalkB ? -1.5 : 0 },
        tail0: { dx: isWalkA ? -0.8 : isWalkB ? 0.8 : 0, dy: isWalkA ? -0.8 : isWalkB ? 0.8 : 0 },
        tail1: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : 0, dy: isWalkA ? -1.2 : isWalkB ? 1.2 : 0 }
      };
      renderGiantBeaverPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với bước/bơi chân màng, đuôi mái chèo uốn nhịp & cạp gỗ 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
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
        foreL: limbs[0] || { x: 0, y: 0 },
        foreR: limbs[1] || { x: 0, y: 0 },
        hindL: limbs[2] || limbs[0] || { x: 0, y: 0 },
        hindR: limbs[3] || limbs[1] || { x: 0, y: 0 },
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderGiantBeaverPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[GIANT_BEAVER_MODEL.id] = GIANT_BEAVER_MODEL;
})();



