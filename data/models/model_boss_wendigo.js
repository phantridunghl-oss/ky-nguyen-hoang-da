/**
 * Đường dẫn lưu file: data/models/model_boss_wendigo.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #47 (Đợt 10 — 5 Siêu Boss Huyền Thoại)
 * Siêu Boss: Cự Viên Wendigo Titan (id: 'boss_wendigo') — Hệ Cạn | Siêu Boss Băng Đỉnh (Nguyên tố Băng Ice)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 64x64 (Siêu Boss Huyền Thoại, displayW/H = 116x116),
 *   weightClass 'colossal', limbCount 4 (đôi tay cự viên bọc băng + 2 chân cột khổng lồ), Pre-baked Sheet (6 frame)
 *   + drawLive qua Offscreen Canvas 64x64 tái sử dụng (0 cấp phát mỗi frame, 0% shadowBlur).
 * - Giải phẫu đặc trưng: Cặp gạc sừng Wendigo phân nhánh khổng lồ bọc pha lê băng phát sáng (#b8f7ff, +15% điểm nhấn)
 *   trên hộp sọ trắng xương (#e8eef5) có đôi hốc mắt băng rực cháy gắn phản quang 1px, thân Cự Viên vai rộng đồ sộ
 *   lông xanh băng 3 sắc độ thể tích (#386f99), hàng gai tinh thể băng dựng dọc bờ vai & sống lưng, lõi băng giữa ngực,
 *   tay & chân bên xa tối hơn ~20% tạo chiều sâu 2.5D và đôi nắm đấm bọc pha lê băng 3 vuốt sắc lạnh.
 * - Chuyển động sinh học Siêu Boss: Bước 4 chi nặng nề bám đất (gait.limbs), nhịp thở lồng ngực băng (breath.ribShiftY),
 *   chớp ánh mắt băng khi blink (idle_b), đảo đầu uy hiếp (glance), đòn NỆN NẮM ĐẤM BĂNG & GẦM BÃO TUYẾT 3 pha
 *   (Anticipation: vung cao đôi nắm đấm băng & tụ sáng lõi ngực -> Strike: gầm mở rộng hàm sọ phóng luồng sương giá
 *   trắng-xanh ngay muzzleAnchor & giáng đòn -> Recoil), hitFlash, KO (quỵ ngã đổ nghiêng tắt mắt băng, lõi ngực & gai pha lê)
 *   & xác Boss (isCorpse).
 * - Giữ trọn vẹn touchRadius (70px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 64x64 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 64;
  const CELL_H = 64;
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
   * Dựng hình giải phẫu Siêu Boss Cự Viên Wendigo Titan HD Pixel Art 2.5D vào cell 64x64
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderBossWendigoPose(ctx, dir, pose, pal, shading) {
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

    const skull = '#e8eef5';
    const skullD = '#9eb2c7';
    const skullTones = {
      base: skull,
      midShadow: skullD,
      deep: '#6d8299',
      rimHighlight: '#ffffff',
      farBase: farColor(skull, 0.20),
      farMidShadow: farColor(skullD, 0.20),
      farRim: '#d4e2f0'
    };

    const ice = pal.accent || '#b8f7ff';
    const iceD = pal.accentDark || farColor(ice, 0.30);
    const core = '#ffffff';

    const isKO = !!pose.isKO;
    const isBreathe = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const bobY = Math.round(pose.breathY || 0);
    const glanceX = pose.glanceX || 0;
    const glanceY = pose.glanceY || 0;
    const legA = pose.legA || 0;
    const legB = pose.legB || 0;

    const smashPhase = isAtk && str > 0.18;
    const chargePhase = isAtk && (ant > 0.15 || smashPhase);
    const glow = (chargePhase || isBreathe) ? core : ice;

    // ========= 1. TRẠNG THÁI BẠI TRẬN / GỤC NGÃ (KO_DOWN) =========
    // Quỵ ngã đổ nghiêng thân Cự Viên khổng lồ, mắt sọ băng, lõi ngực & gai pha lê tắt mờ
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Chân & thân cự viên đổ dài bên trái
      drawVRect(ctx, 5, 38, 12, 13, furTones, { far: true, rimTop: false });
      drawVRect(ctx, 13, 29, 28, 21, furTones, { rimTop: true });
      // Gai băng vai & lõi ngực tắt mờ
      px(ctx, 21, 24, 5, 6, '#506c82');
      px(ctx, 28, 23, 6, 7, '#5c7a91');
      px(ctx, 24, 38, 7, 5, '#466175');

      // Cánh tay cự viên khổng lồ duỗi bất động phía trước
      drawVRect(ctx, 24, 47, 18, 9, furTones, { far: true, rimTop: false });
      px(ctx, 38, 49, 8, 7, '#6b8599');

      // Hộp sọ Wendigo & cặp gạc phân nhánh gục xuống bên phải
      drawVRect(ctx, 39, 31, 15, 14, skullTones, { rimTop: true });
      px(ctx, 41, 32, 11, 4, skullD);
      px(ctx, 46, 36, 4, 3, '#1a232e');
      px(ctx, 42, 23, 4, 9, skullD);
      px(ctx, 47, 21, 4, 11, skullD);
      px(ctx, 51, 25, 5, 3, '#5c7a91');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const headX = Math.round(glanceX * 0.9);
      const armLift = Math.round(-ant * 12 - str * 10 + rec * 2);

      // CẶP GẠC SỪNG WENDIGO PHÂN NHÁNH KHỔNG LỒ BỌC PHA LÊ BĂNG (+15% ĐIỂM NHẤN)
      px(ctx, 16 + headX, 4 + bobY, 4, 12, skullD);
      px(ctx, 12 + headX, 2 + bobY, 4, 7, ice);
      px(ctx, 19 + headX, 8 + bobY, 6, 4, skull);
      px(ctx, 13 + headX, 3 + bobY, 2, 4, glow);

      px(ctx, 44 + headX, 4 + bobY, 4, 12, skullD);
      px(ctx, 48 + headX, 2 + bobY, 4, 7, ice);
      px(ctx, 39 + headX, 8 + bobY, 6, 4, skull);
      px(ctx, 49 + headX, 3 + bobY, 2, 4, glow);

      // HÀNG GAI PHA LÊ BĂNG DỰNG LỞM CHỞM TRÊN 2 BỜ VAI RỘNG
      px(ctx, 11, 13 + bobY, 5, 10, iceD);
      px(ctx, 12, 11 + bobY, 3, 9, ice);
      px(ctx, 16, 15 + bobY, 4, 7, ice);
      px(ctx, 48, 13 + bobY, 5, 10, iceD);
      px(ctx, 49, 11 + bobY, 3, 9, ice);
      px(ctx, 44, 15 + bobY, 4, 7, ice);

      // THÂN CỰ VIÊN VAI RỘNG ĐỒ SỘ 2.5D & LÕI TINH THỂ BĂNG GIỮA NGỰC
      drawVEllipse(ctx, 32, 30 + bobY, 18, 12, furTones, { rimTop: true });
      px(ctx, 27, 29 + bobY, 10, 9, iceD);
      px(ctx, 29, 30 + bobY, 6, 7, ice);
      px(ctx, 31, 32 + bobY, 2, 3, glow);

      // 2 CHÂN CỘT CỰ VIÊN VỮNG CHÃI
      drawVRect(ctx, 18, 42 + bobY + lY, 11, 16, furTones, { rimTop: true });
      px(ctx, 17, 55 + bobY + lY, 12, 4, furTones.deep);
      px(ctx, 18, 57 + bobY + lY, 3, 2, ice);
      px(ctx, 24, 57 + bobY + lY, 3, 2, ice);

      drawVRect(ctx, 35, 42 + bobY + rY, 11, 16, furTones, { rimTop: true });
      px(ctx, 35, 55 + bobY + rY, 12, 4, furTones.deep);
      px(ctx, 37, 57 + bobY + rY, 3, 2, ice);
      px(ctx, 43, 57 + bobY + rY, 3, 2, ice);

      // ĐÔI TAY CỰ VIÊN DÀI KHỔNG LỒ BỌC NẮM ĐẤM BĂNG & 3 VUỐT BĂNG
      const aLY = bobY + Math.round(rY * 0.5) + armLift;
      drawVRect(ctx, 6, 23 + aLY, 11, 21, furTones, { rimTop: true });
      px(ctx, 4,  41 + aLY, 13, 12, iceD);
      px(ctx, 5,  42 + aLY, 11, 9, ice);
      px(ctx, 5,  51 + aLY, 3, 5, core);
      px(ctx, 9,  52 + aLY, 3, 5, core);
      px(ctx, 13, 51 + aLY, 3, 4, ice);

      const aRY = bobY + Math.round(lY * 0.5) + armLift;
      drawVRect(ctx, 47, 23 + aRY, 11, 21, furTones, { rimTop: true });
      px(ctx, 47, 41 + aRY, 13, 12, iceD);
      px(ctx, 48, 42 + aRY, 11, 9, ice);
      px(ctx, 48, 51 + aRY, 3, 4, ice);
      px(ctx, 52, 52 + aRY, 3, 5, core);
      px(ctx, 56, 51 + aRY, 3, 5, core);

      // HỘP SỌ WENDIGO TRẮNG XƯƠNG & ĐÔI HỐC MẮT BĂNG RỰC CHÁY + PHẢN QUANG 1PX
      const hy = 11 + bobY + Math.round(-ant * 1 - str * 1 + glanceY * 0.4);
      drawVRect(ctx, 22 + headX, hy, 20, 15, skullTones, { rimTop: true });
      px(ctx, 23 + headX, hy + 12, 18, 4, skullD);
      const eyeH = isBreathe ? 1 : 2;
      px(ctx, 24 + headX, hy + 5, 6, 4, furTones.deep);
      px(ctx, 25 + headX, hy + 6, 4, eyeH, ice); px(ctx, 26 + headX, hy + 6, 2, 1, core);
      px(ctx, 34 + headX, hy + 5, 6, 4, furTones.deep);
      px(ctx, 35 + headX, hy + 6, 4, eyeH, ice); px(ctx, 36 + headX, hy + 6, 2, 1, core);

      // Hàm sọ gầm mở rộng phun sương giá ngay muzzleAnchor
      const jawOpen = Math.round(1 + (isBreathe ? 1 : 0) + ant * 2.5 + str * 5 - rec * 1);
      px(ctx, 25 + headX, hy + 14, 14, 3 + jawOpen, furTones.deep);
      if (chargePhase) {
        px(ctx, 27 + headX, hy + 15, 10, 5, ice);
        px(ctx, 29 + headX, hy + 16, 6, 4, smashPhase ? core : ice);
      }
      px(ctx, 26 + headX, hy + 14, 2, 3, core);
      px(ctx, 31 + headX, hy + 14, 2, 3, core);
      px(ctx, 36 + headX, hy + 14, 2, 3, core);
      px(ctx, 26 + headX, hy + 16 + jawOpen, 12, 3, skullD);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const lY = Math.round(legA);
      const rY = Math.round(legB);
      const headX = Math.round(glanceX * 0.7);
      const armLift = Math.round(-ant * 9 - str * 8 + rec * 2);

      // Cặp gạc sừng Wendigo vươn cao đối xứng
      px(ctx, 15 + headX, 4 + bobY, 4, 12, skullD);
      px(ctx, 11 + headX, 2 + bobY, 4, 7, ice);
      px(ctx, 18 + headX, 9 + bobY, 6, 4, skull);
      px(ctx, 45 + headX, 4 + bobY, 4, 12, skullD);
      px(ctx, 49 + headX, 2 + bobY, 4, 7, ice);
      px(ctx, 40 + headX, 9 + bobY, 6, 4, skull);

      // Đỉnh hộp sọ & chớp hơi lạnh phía trước khi attack
      drawVRect(ctx, 23 + headX, 10 + bobY, 18, 12, skullTones, { far: true, rimTop: true });
      if (smashPhase) {
        px(ctx, 27 + headX, Math.max(1, 4 + bobY), 10, 5, ice);
        px(ctx, 29 + headX, Math.max(1, 4 + bobY), 6, 3, core);
      }

      // Thân lưng Cự Viên rộng lớn 2.5D & sống lưng mọc đầy gai pha lê băng
      drawVRect(ctx, 14, 19 + bobY, 36, 24, furTones, { rimTop: true });
      px(ctx, 11, 14 + bobY, 5, 9, ice);
      px(ctx, 48, 14 + bobY, 5, 9, ice);
      px(ctx, 29, 17 + bobY, 6, 8, ice);  px(ctx, 31, 18 + bobY, 2, 5, glow);
      px(ctx, 28, 26 + bobY, 8, 9, iceD); px(ctx, 30, 27 + bobY, 4, 6, ice);
      px(ctx, 29, 36 + bobY, 6, 6, ice);

      // Đôi tay cự viên dài 2 bên bọc băng
      drawVRect(ctx, 5,  22 + bobY + Math.round(rY * 0.5) + armLift, 11, 24, furTones, { rimTop: true });
      px(ctx, 4,  43 + bobY + Math.round(rY * 0.5) + armLift, 12, 10, ice);
      drawVRect(ctx, 48, 22 + bobY + Math.round(lY * 0.5) + armLift, 11, 24, furTones, { rimTop: true });
      px(ctx, 48, 43 + bobY + Math.round(lY * 0.5) + armLift, 12, 10, ice);

      // 2 chân cột sau
      drawVRect(ctx, 18, 41 + bobY + lY, 11, 16, furTones, { rimTop: true });
      px(ctx, 17, 55 + bobY + lY, 12, 4, furTones.deep);
      drawVRect(ctx, 35, 41 + bobY + rY, 11, 16, furTones, { rimTop: true });
      px(ctx, 35, 55 + bobY + rY, 12, 4, furTones.deep);
      return;
    }

    // ========= 4. HƯỚNG NGANG (LEFT NATIVE & RIGHT MIRRORED) =========
    if (dir === 'right') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const atkX = Math.round(ant * 1.4 - str * 2.5 + rec * 0.8);
    const strideA = Math.round(legA);
    const strideB = Math.round(legB);
    const armLift = Math.round(-ant * 12 - str * 11 + rec * 2);
    const headPitch = Math.round(glanceY * 0.4);

    // 1) Chân bên xa & Tay bên xa (tối hơn ~20% tạo chiều sâu 2.5D rõ rệt)
    drawVRect(ctx, 36 + strideB, 41 + bobY, 10, 17, furTones, { far: true, rimTop: false });
    px(ctx, 34 + strideB, 56 + bobY, 12, 4, '#182b3b');
    drawVRect(ctx, 16 + atkX + strideA, 32 + bobY + Math.round(armLift * 0.7), 10, 21, furTones, { far: true, rimTop: false });
    px(ctx, 14 + atkX + strideA, 50 + bobY + Math.round(armLift * 0.7), 11, 8, iceD);

    // 2) HÀNG GAI PHA LÊ BĂNG MỌC DỌC BỜ VAI & SỐNG LƯNG PHÍA PHẢI (+15% ĐIỂM NHẤN)
    px(ctx, 29, 11 + bobY, 6, 11, iceD); px(ctx, 30, 10 + bobY, 4, 9, ice); px(ctx, 31, 11 + bobY, 2, 5, glow);
    px(ctx, 36, 13 + bobY, 6, 10, iceD); px(ctx, 37, 12 + bobY, 4, 8, ice);
    px(ctx, 43, 18 + bobY, 6, 9, ice);
    px(ctx, 48, 25 + bobY, 5, 7, iceD);

    // 3) THÂN CỰ VIÊN GÙ VAI ĐỒ SỘ 2.5D & LÕI TINH THỂ BĂNG NGỰC
    drawVEllipse(ctx, 34, 30 + bobY, 14, 11.5, furTones, { rimTop: true });
    px(ctx, 21, 29 + bobY, 7, 8, iceD);
    px(ctx, 22, 30 + bobY, 5, 6, ice);
    px(ctx, 23, 31 + bobY, 2, 3, glow);

    // 4) Chân sau gần vững chãi
    drawVRect(ctx, 38 + strideA, 39 + bobY, 12, 19, furTones, { rimTop: true });
    px(ctx, 36 + strideA, 56 + bobY, 14, 4, furTones.deep);
    px(ctx, 35 + strideA, 57 + bobY, 3, 3, ice);

    // 5) Cặp Gạc Sừng Wendigo phân nhánh khổng lồ vươn cao trên đầu
    const hx = Math.max(2, 8 + atkX) - 8;
    const hy = bobY + headPitch;
    px(ctx, 21 + hx, 4 + hy, 4, 13, skullD);
    px(ctx, 18 + hx, 2 + hy, 4, 7, ice);
    px(ctx, 25 + hx, 6 + hy, 4, 10, skull);
    px(ctx, 28 + hx, 3 + hy, 4, 7, ice);
    px(ctx, 29 + hx, 4 + hy, 2, 4, glow);

    // 6) HỘP SỌ WENDIGO TRẮNG XƯƠNG HƯỚNG TRÁI (giữ x >= 2 cho outline 1px)
    const jawDrop = Math.round((isBreathe ? 2 : 0) + ant * 2 + str * 5 - rec * 1);
    drawVRect(ctx, 9 + hx, 15 + hy, 17, 13, skullTones, { rimTop: true });
    // Hốc mắt băng rực sáng + phản quang 1px
    px(ctx, 13 + hx, 19 + hy, 6, 4, furTones.deep);
    px(ctx, 14 + hx, 20 + hy, 4, isBreathe ? 1 : 2, ice);
    px(ctx, 15 + hx, 20 + hy, 2, 1, core);

    // Hàm sọ há rộng & luồng sương giá sắc nét ngay muzzleAnchor (0% shadowBlur)
    px(ctx, 8 + hx, 26 + hy, 13, 3 + jawDrop, furTones.deep);
    if (chargePhase) {
      px(ctx, 10 + hx, 27 + hy, 8, 4, ice);
    }
    if (smashPhase) {
      px(ctx, 3, 25 + hy, 6, 5, ice);
      px(ctx, 2, 26 + hy, 5, 3, core);
    }
    px(ctx, 9 + hx, 26 + hy, 2, 3, core);
    px(ctx, 13 + hx, 26 + hy, 2, 3, core);
    px(ctx, 10 + hx, 28 + hy + jawDrop, 12, 4, skullD);

    // 7) CÁNH TAY CỰ VIÊN GẦN DÀI KHỔNG LỒ BỌC NẮM ĐẤM BĂNG & 3 VUỐT BĂNG
    const ax = 21 + hx + strideB;
    const ay = 26 + bobY + armLift;
    drawVRect(ctx, ax, ay, 12, 20, furTones, { rimTop: true });
    px(ctx, ax - 3, ay + 18, 15, 12, iceD);
    px(ctx, ax - 2, ay + 19, 13, 9, ice);
    px(ctx, ax - 4, ay + 26, 4, 5, core);
    px(ctx, ax + 1, ay + 28, 4, 5, core);
    px(ctx, ax + 6, ay + 27, 4, 4, ice);
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 64x64 tái sử dụng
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

    // Hit-flash trắng hoặc tint xác Boss (isCorpse) sạch sắc nét không lem bóng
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

  const BOSS_WENDIGO_MODEL = {
    id: 'boss_wendigo',
    name: 'Cự Viên Wendigo Titan',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 116,
    displayH: 116,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Siêu Boss Cự Viên vai rộng khổng lồ, bán kính chạm lớn ~24%)
    touchRadius: 70,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.34,

    // Điểm neo chuẩn 4 hướng cho Boss (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -74 },
      up:    { x: 0,   y: -76 },
      left:  { x: -24, y: -72 },
      right: { x: 24,  y: -72 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -56 },
      up:    { x: 0,  y: -56 },
      left:  { x: 4,  y: -56 },
      right: { x: -4, y: -56 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -56 },
      up:    { x: 0,  y: -56 },
      left:  { x: 4,  y: -56 },
      right: { x: -4, y: -56 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -54 },
      up:    { x: 0,   y: -74 },
      left:  { x: -36, y: -58 },
      right: { x: 36,  y: -58 }
    },
    // Khai báo muzzleAnchor chính xác ngay hàm hộp sọ Wendigo để game.js bắn kỹ năng Boss (bão tuyết / giáo băng)
    muzzleAnchor: {
      down:  { x: 0,   y: -49 },
      up:    { x: 0,   y: -79 },
      left:  { x: -42, y: -58 },
      right: { x: 42,  y: -58 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isBreathe = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isSide = dir === 'left' || dir === 'right';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: isBreathe,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isBreathe ? 1 : ((isWalkA || isWalkB) ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: isWalkA ? (isSide ? -4 : -3) : isWalkB ? (isSide ? 4 : 3) : (isAtk && isSide ? -2 : 0),
        legB: isWalkA ? (isSide ? 4 : 3) : isWalkB ? (isSide ? -4 : -3) : (isAtk && isSide ? 2 : 0)
      };
      renderBossWendigoPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với cặp gạc pha lê băng, nắm đấm băng & gầm bão tuyết 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const isSide = tf.dir === 'left' || tf.dir === 'right';
      const l0 = limbs[0] || { x: 0, y: 0 };
      const l1 = limbs[1] || { x: -l0.x, y: -l0.y };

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
        legA: isSide ? (l0.x * 1.8) : (l0.y * 1.5),
        legB: isSide ? (l1.x * 1.8) : (l1.y * 1.5)
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderBossWendigoPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[BOSS_WENDIGO_MODEL.id] = BOSS_WENDIGO_MODEL;
})();



