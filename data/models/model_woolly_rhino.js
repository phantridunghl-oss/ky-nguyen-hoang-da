/**
 * Đường dẫn lưu file: data/models/model_woolly_rhino.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #14 (Đợt 3 — Rừng Sâu & Băng Tuyết)
 * Loài: Tê Giác Lông Mượt (id: 'woolly_rhino') — Hệ Cạn | Tier 2 (Tank Tuyết HP 310, Cleave Húc Sừng Đẩy Lùi)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'heavy', limbCount 4,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Giải phẫu đặc trưng: Sừng mũi chính ngà kem (#fff0d1) cong vút ngoại cỡ (+15% vũ khí) kèm sừng phụ,
 *   bướu vai cơ bắp cao phủ lớp lông xù dày tầng nâu xám ấm (#9c8b7a) 3 sắc độ thể tích,
 *   diềm tua lông rủ dọc hông bụng, 4 chân trụ ngắn chắc nịch và đuôi chùm lông.
 * - Khác biệt giới tính: Con Đực (♂) sừng chính dài cong sắc vượt trội & bờm vai dựng dày;
 *   Con Cái (♀) sừng thon gọn hơn và bướu vai mượt tròn.
 * - Chuyển động sinh học: 4 chân trụ bước chéo vòng cung bám đất (chi xa tối hơn 20%),
 *   nhịp thở phồng lồng ngực & rung tua lông, chớp mắt 1px specular & liếc đầu (glance),
 *   đuôi chùm lông vẫy lệch pha, đòn HÚC SỪNG CLEAVE 3 pha (Anticipation chúi đầu -> Strike hất sừng -> Recoil),
 *   hitFlash, KO & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (44px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Tê Giác Lông Mượt HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderWoollyRhinoPose(ctx, dir, pose, pal, shading) {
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

    const furTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const shagTones = makeTones(pal.dark, 0.20);
    const hornBase = pal.accent || '#fff0d1';
    const hornDark = pal.accentDark || farColor(hornBase, 0.22);
    const hornTones = {
      base: hornBase,
      midShadow: hornDark,
      deep: farColor(hornDark, 0.20),
      rimHighlight: '#ffffff',
      farBase: farColor(hornBase, 0.20),
      farMidShadow: farColor(hornDark, 0.20),
      farRim: '#eae2d2'
    };

    const belly = pal.belly || '#d4c3b0';
    const hoof = '#342923';
    const hoofFar = farColor(hoof, 0.20);
    const hornL = '#ffffff';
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
    const n0 = pose.neck0 || { dx: 0, dy: 0 };
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const legFR = pose.legFR || { x: 0, y: 0 }; // Chân sau xa
    const legFF = pose.legFF || { x: 0, y: 0 }; // Chân trước xa
    const legNR = pose.legNR || { x: 0, y: 0 }; // Chân sau gần
    const legNF = pose.legNF || { x: 0, y: 0 }; // Chân trước gần

    const drawElemFurFlecks = (bx, by, bw) => {
      if (!elemId) return;
      if (elemId === 'fire') {
        px(ctx, bx + 2, by + 1, 2, 1, '#ff9426');
        px(ctx, bx + Math.round(bw * 0.6), by + 2, 2, 1, '#ffd242');
      } else if (elemId === 'ice') {
        px(ctx, bx + 2, by, 3, 1, '#d9fbff');
        px(ctx, bx + Math.round(bw * 0.55), by + 1, 2, 1, '#a6eeff');
      } else if (elemId === 'electric') {
        px(ctx, bx + 3, by + 1, 2, 1, '#fff380');
        px(ctx, bx + Math.round(bw * 0.65), by, 2, 1, '#8cf2ff');
      } else if (elemId === 'shadow') {
        px(ctx, bx + 2, by + 1, 2, 1, '#c37dff');
        px(ctx, bx + Math.round(bw * 0.6), by + 2, 2, 1, '#8b4dff');
      }
    };

    const drawElemHornGlow = (hx, hy, hw, hh) => {
      if (!elemId) return;
      const c = elemId === 'fire' ? '#ff9d2e'
        : elemId === 'ice' ? '#c2f7ff'
        : elemId === 'electric' ? '#fff06b'
        : elemId === 'shadow' ? '#bf78ff'
        : hornL;
      px(ctx, hx, hy, hw, hh, c);
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Đổ nghiêng hẳn sang bên, lớp lông xù sụp xuống, sừng ngà chĩa ngang, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi chùm lông nằm bệt bên trái
      drawVRect(ctx, 3, 29, 7, 4, shagTones, { rimTop: false });
      px(ctx, 2, 30, 3, 3, furTones.deep);

      // 2 chân xa nằm dưới (tối hơn 20%)
      drawVRect(ctx, 11, 34, 8, 4, furTones, { far: true, rimTop: false });
      px(ctx, 17, 36, 4, 2, hoofFar);
      drawVRect(ctx, 23, 34, 8, 4, furTones, { far: true, rimTop: false });
      px(ctx, 29, 36, 4, 2, hoofFar);

      // 2 chân trụ gần duỗi ngang sát đất
      drawVRect(ctx, 10, 36, 8, 4, furTones, { rimTop: true });
      px(ctx, 16, 37, 4, 3, hoof);
      drawVRect(ctx, 22, 36, 8, 4, furTones, { rimTop: true });
      px(ctx, 28, 37, 4, 3, hoof);

      // Thân phủ lông xù dày nằm nghiêng
      drawVEllipse(ctx, 20, 28, 12, 8, furTones, { rimTop: true });
      drawVRect(ctx, 12, 19, 17, 4, furTones, { rimTop: true }); // Bướu vai cao
      // Các lọn tua lông rủ ngang
      px(ctx, 10, 33, 5, 3, furTones.midShadow);
      px(ctx, 17, 33, 5, 3, furTones.midShadow);
      px(ctx, 24, 33, 5, 3, furTones.midShadow);
      px(ctx, 13, 24, 3, 6, furTones.midShadow);
      px(ctx, 21, 23, 3, 7, furTones.midShadow);

      // Đầu to phủ lông gục xuống đất bên phải
      drawVRect(ctx, 29, 23, 12, 11, furTones, { rimTop: true });
      px(ctx, 29, 21, 3, 3, furTones.midShadow); // Tai nhỏ phủ lông

      // Sừng chính lớn & sừng phụ chĩa ngang
      const koHornLen = isMale ? 9 : 7;
      drawVRect(ctx, 35, 21, 4, 3, hornTones, { rimTop: true });
      drawVRect(ctx, 38, 22, koHornLen, 4, hornTones, { rimTop: true });
      px(ctx, 40, 22, koHornLen - 2, 1, hornL);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 32, 27, 2, 1, '#12141c');
      px(ctx, 34, 28, 1, 1, '#12141c');
      px(ctx, 32, 29, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.65 - str * 1.4 + ant * 1.1);
      // 3 pha húc sừng trực diện: Anticipation cúi thấp -> Strike hất sừng lao mạnh -> Recoil hồi
      const ramDrop = Math.round(ant * 4.2 + str * 2.2 - rec * 1.0);
      const hornThrust = Math.round(str * 3.0 - ant * 1.0);
      const headX = Math.round(glanceX * 1.4 + n0.dx * 0.45);
      const headY = Math.round(bobY + ramDrop + glanceY * 0.9 + n0.dy * 0.35);

      // Hai chân sau tối hơn 20% phía sau
      const rLY = Math.round(29 + bobY + legFR.y * 0.55);
      const rRY = Math.round(29 + bobY + legNR.y * 0.55);
      drawVRect(ctx, 11, rLY, 6, 11, furTones, { far: true, rimTop: false });
      px(ctx, 11, rLY + 9, 6, 2, hoofFar);
      drawVRect(ctx, 31, rRY, 6, 11, furTones, { far: true, rimTop: false });
      px(ctx, 31, rRY + 9, 6, 2, hoofFar);

      // Bướu vai lông xù cao sừng sững phía sau đầu
      const humpTop = isMale ? 10 : 12;
      drawVEllipse(ctx, 24, humpTop + 6 + bobY, 12, isMale ? 7 : 6, furTones, { rimTop: true });
      if (isMale) {
        // Bờm vai dựng dày của Tê Giác Đực
        px(ctx, 16, humpTop - 1 + bobY, 16, 2, furTones.rimHighlight);
        px(ctx, 13, humpTop + 2 + bobY, 2, 4, furTones.midShadow);
        px(ctx, 33, humpTop + 2 + bobY, 2, 4, furTones.midShadow);
      }
      drawElemFurFlecks(16, humpTop + 1 + bobY, 16);

      // Thân thùng rộng dày lông + diềm tua lông rủ ngang bụng
      drawVEllipse(ctx, 24, 25 + bobY, 14, 8, furTones, { rimTop: false });
      px(ctx, 12, 29 + bobY, 5, 5, furTones.midShadow);
      px(ctx, 19, 30 + bobY, 10, 4, belly);
      px(ctx, 31, 29 + bobY, 5, 5, furTones.midShadow);
      // Lằn bóng khe lông 2 bên vai
      px(ctx, 13, 21 + bobY, 2, 7, furTones.midShadow);
      px(ctx, 33, 21 + bobY, 2, 7, furTones.midShadow);

      // Hai chân trước trụ cột phủ lông dày (bước vòng cung rõ nhịp)
      const fLY = Math.round(28 + bobY + legNF.y * 0.85);
      const fRY = Math.round(28 + bobY + legFF.y * 0.85);
      drawVRect(ctx, 11, fLY, 7, 12, furTones, { rimTop: true });
      px(ctx, 12, fLY + 2, 3, 5, furTones.rimHighlight);
      px(ctx, 11, fLY + 11, 7, 3, hoof);
      px(ctx, 13, fLY + 12, 1, 2, '#1a1411'); // Khe móng

      drawVRect(ctx, 30, fRY, 7, 12, furTones, { rimTop: true });
      px(ctx, 31, fRY + 2, 3, 5, furTones.rimHighlight);
      px(ctx, 30, fRY + 11, 7, 3, hoof);
      px(ctx, 34, fRY + 12, 1, 2, '#1a1411'); // Khe móng

      // Đầu to phủ lông dày & 2 tai nhỏ dựng 2 bên (Z-order đè lên mũi yên khi quay down)
      drawVRect(ctx, 15 + headX, 16 + headY, 18, 14, furTones, { rimTop: true });
      // Tai trái & phải
      drawVRect(ctx, 13 + headX, 14 + headY, 4, 4, shagTones, { rimTop: true });
      px(ctx, 14 + headX, 15 + headY, 2, 2, furTones.deep);
      drawVRect(ctx, 31 + headX, 14 + headY, 4, 4, shagTones, { rimTop: true });
      px(ctx, 32 + headX, 15 + headY, 2, 2, furTones.deep);
      // Râu & bờm cằm dày + mõm vuông
      px(ctx, 17 + headX, 28 + headY, 14, 3, furTones.midShadow);
      px(ctx, 19 + headX, 26 + headY, 10, 3, belly);

      // Mắt sắc lạnh (nheo khi húc, 1px specular glint khi mở)
      if (isBlink || (isAtk && str > 0.3)) {
        px(ctx, 16 + headX, 21 + headY, 3, 1, pal.eye);
        px(ctx, 29 + headX, 21 + headY, 3, 1, pal.eye);
      } else {
        px(ctx, 16 + headX, 20 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 17 + headX, 21 + headY, 2, 2, pal.eye);
        px(ctx, 17 + headX, 20 + headY, 1, 1, '#ffffff'); // 1px specular
        px(ctx, 29 + headX, 20 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 29 + headX, 21 + headY, 2, 2, pal.eye);
        px(ctx, 30 + headX, 20 + headY, 1, 1, '#ffffff'); // 1px specular
      }

      // SỪNG PHỤ & SỪNG CHÍNH NGÀ KHỔNG LỒ (+15% điểm nhấn giữa mặt!)
      const hLen = (isMale ? 13 : 10) + hornThrust;
      // Sừng phụ phía trên
      drawVRect(ctx, 22 + headX, 16 + headY, 4, 4, hornTones, { rimTop: true });
      px(ctx, 23 + headX, 15 + headY, 2, 2, hornL);
      // Sừng mũi chính to dài chĩa thẳng về trước
      drawVRect(ctx, 21 + headX, 20 + headY, 6, hLen, hornTones, { rimTop: false });
      px(ctx, 22 + headX, 21 + headY, 2, Math.max(3, hLen - 3), hornL); // Sống sừng bóng sắc
      px(ctx, 21 + headX, 20 + headY, 6, 2, hornDark); // Đế sừng bám mũi
      drawElemHornGlow(22 + headX, 23 + headY, 2, Math.max(2, hLen - 5));

      // Vệt sáng đâm sừng Cleave ở pha Strike
      if (isAtk && str > 0.25) {
        px(ctx, 22 + headX, 20 + hLen + headY, 4, 2, hornL);
        px(ctx, 19 + headX, 19 + hLen + headY, 2, 2, hornBase);
        px(ctx, 27 + headX, 19 + hLen + headY, 2, 2, hornBase);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.6 - str * 1.4 + ant * 1.0);
      const hornPeek = Math.round(str * 2.5 - ant * 1.5);
      const tailWag0 = Math.round(t0.dx * 1.1);
      const tailWag1 = Math.round(t1.dx * 1.4);

      // Hai chân trước thấp thoáng phía trước (tối hơn 20%)
      const fLY = Math.round(27 + bobY + legFF.y * 0.55);
      const fRY = Math.round(27 + bobY + legNF.y * 0.55);
      drawVRect(ctx, 11, fLY, 6, 10, furTones, { far: true, rimTop: false });
      drawVRect(ctx, 31, fRY, 6, 10, furTones, { far: true, rimTop: false });

      // Đầu sừng ngà nhô sắc nét phía đỉnh đầu & 2 tai
      drawVRect(ctx, 22, 5 + bobY - hornPeek, 4, 5 + Math.max(0, hornPeek), hornTones, { rimTop: true });
      px(ctx, 23, 5 + bobY - hornPeek, 2, 3, hornL);
      drawElemHornGlow(23, 6 + bobY - hornPeek, 2, 2);
      drawVRect(ctx, 14, 11 + bobY, 4, 4, shagTones, { rimTop: true });
      drawVRect(ctx, 30, 11 + bobY, 4, 4, shagTones, { rimTop: true });

      // Bướu vai lông xù nhô cao rộng
      const humpTop = isMale ? 10 : 11;
      drawVEllipse(ctx, 24, humpTop + 6 + bobY, 13, 6, furTones, { rimTop: true });
      if (isMale) {
        px(ctx, 15, humpTop - 1 + bobY, 18, 2, furTones.rimHighlight);
      }
      drawElemFurFlecks(16, humpTop + 2 + bobY, 16);

      // Hai chân sau trụ to chắc nịch
      const rLY = Math.round(28 + bobY + legNR.y * 0.85);
      const rRY = Math.round(28 + bobY + legFR.y * 0.85);
      drawVRect(ctx, 11, rLY, 7, 12, furTones, { rimTop: true });
      px(ctx, 11, rLY + 11, 7, 3, hoof);
      drawVRect(ctx, 30, rRY, 7, 12, furTones, { rimTop: true });
      px(ctx, 30, rRY + 11, 7, 3, hoof);

      // Thân sau thùng lông dày có các tầng lớp lông sẫm
      drawVEllipse(ctx, 24, 26 + bobY, 14, 8, furTones, { rimTop: false });
      px(ctx, 12, 21 + bobY, 24, 2, furTones.midShadow);
      px(ctx, 12, 27 + bobY, 24, 2, furTones.midShadow);
      // Diềm lông rủ 2 bên hông
      px(ctx, 10, 31 + bobY, 5, 4, furTones.midShadow);
      px(ctx, 33, 31 + bobY, 5, 4, furTones.midShadow);

      // Đuôi chùm lông vẫy lệch pha 2 đốt (Z-order đè lên lưng người cưỡi)
      drawVRect(ctx, 21 + tailWag0, 30 + bobY, 6, 5, shagTones, { rimTop: true });
      drawVRect(ctx, 22 + tailWag1, 35 + bobY, 4, 5, shagTones, { far: true, rimTop: false });
      px(ctx, 23 + tailWag1, 38 + bobY, 2, 2, furTones.deep);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.65 - str * 1.2 + ant * 1.0);
    // 3 pha Húc Sừng Cleave:
    // Anticipation: lùi nhẹ (-1.5), chúi đầu thấp (+4.2) chuẩn bị húc
    // Strike: lao sầm tới (+4.2), hất đầu & sừng cong ngược lên (-2.5) tung đối thủ!
    // Recoil: giữ đà (+1.2) rồi hồi về cân bằng
    const bodyLungeX = Math.round(str * 2.2 - ant * 1.2 + rec * 0.6);
    const headAtkX = Math.round(str * 4.2 - ant * 1.0 + rec * 1.0);
    const headAtkY = Math.round(ant * 4.2 - str * 1.8 + rec * 1.0);
    const hornTiltUp = Math.round(str * 3.0 - ant * 2.0);
    const glanceOffX = Math.round(glanceX * 0.8 + n0.dx * 0.45);
    const glanceOffY = Math.round(glanceY * 0.9 + n0.dy * 0.4);
    const tailLift = Math.round(t0.dy * 0.8 - str * 2.0);
    const tailTipY = Math.round(t1.dy * 1.1 - str * 2.5);

    // 4a. HAI CHÂN BÊN XA (tối hơn 20% tạo chiều sâu 2.5D)
    const farRearX = Math.round(11 + bodyLungeX * 0.4 + legFR.x * 0.72);
    const farRearY = Math.round(29 + bobY + legFR.y * 0.85);
    drawVRect(ctx, farRearX, farRearY, 6, 11, furTones, { far: true, rimTop: false });
    px(ctx, farRearX, farRearY + 10, 7, 3, hoofFar);

    const farFrontX = Math.round(24 + bodyLungeX * 0.5 + legFF.x * 0.72);
    const farFrontY = Math.round(29 + bobY + legFF.y * 0.85);
    drawVRect(ctx, farFrontX, farFrontY, 6, 11, furTones, { far: true, rimTop: false });
    px(ctx, farFrontX, farFrontY + 10, 7, 3, hoofFar);

    // 4b. ĐUÔI CHÙM LÔNG 2 ĐỐT LỆCH PHA BÊN TRÁI
    drawVRect(ctx, 3 + bodyLungeX * 0.4, 24 + bobY + tailLift, 5, 4, shagTones, { rimTop: true });
    drawVRect(ctx, 1 + bodyLungeX * 0.3, 26 + bobY + tailTipY, 4, 5, shagTones, { far: true, rimTop: false });
    px(ctx, 1 + bodyLungeX * 0.3, 29 + bobY + tailTipY, 3, 2, furTones.deep);

    // 4c. THÂN THÙNG LỚN PHỦ LÔNG XÙ DÀY + BƯỚU VAI CAO ĐẶC TRƯNG
    const bx = 7 + bodyLungeX;
    drawVEllipse(ctx, bx + 12, 25 + bobY, 13, 8, furTones, { rimTop: true });
    // Bướu vai cao nhô lên phía trước lưng
    const humpY = isMale ? 11 : 13;
    drawVEllipse(ctx, bx + 18, humpY + 5 + bobY, 7, isMale ? 5 : 4, furTones, { rimTop: true });
    if (isMale) {
      // Bờm vai dày dựng sắc của con Đực
      px(ctx, bx + 13, humpY - 1 + bobY, 10, 2, furTones.rimHighlight);
      px(ctx, bx + 11, humpY + 1 + bobY, 3, 4, furTones.midShadow);
    }
    px(ctx, bx + 3, 16 + bobY, 12, 2, furTones.rimHighlight);
    drawElemFurFlecks(bx + 12, humpY + 1 + bobY, 12);

    // Lớp lông tầng xù đậm + diềm lông rủ sắc nét dọc bụng (phồng nhẹ theo nhịp thở)
    const shagDrop = Math.round(breathY * 0.5);
    px(ctx, bx + 5, 20 + bobY, 3, 8, furTones.midShadow);
    px(ctx, bx + 12, 19 + bobY, 3, 9, furTones.midShadow);
    px(ctx, bx + 19, 20 + bobY, 3, 8, furTones.midShadow);
    px(ctx, bx + 2, 31 + bobY + shagDrop, 5, 3, furTones.midShadow);
    px(ctx, bx + 9, 31 + bobY + shagDrop, 5, 4, furTones.midShadow);
    px(ctx, bx + 16, 31 + bobY + shagDrop, 5, 3, furTones.midShadow);
    px(ctx, bx + 5, 30 + bobY + shagDrop, 14, 2, belly);

    // 4d. HAI CHÂN BÊN GẦN (trụ dày chắc nịch phủ lông)
    const nearRearX = Math.round(9 + bodyLungeX * 0.5 + legNR.x * 0.72);
    const nearRearY = Math.round(27 + bobY + legNR.y * 0.85);
    drawVRect(ctx, nearRearX, nearRearY, 7, 13, furTones, { rimTop: true });
    px(ctx, nearRearX + 1, nearRearY + 1, 3, 6, furTones.rimHighlight);
    px(ctx, nearRearX, nearRearY + 12, 8, 3, hoof);
    px(ctx, nearRearX + 5, nearRearY + 13, 1, 2, '#1a1411');

    const nearFrontX = Math.round(22 + bodyLungeX * 0.6 + legNF.x * 0.72);
    const nearFrontY = Math.round(27 + bobY + legNF.y * 0.85);
    drawVRect(ctx, nearFrontX, nearFrontY, 7, 13, furTones, { rimTop: true });
    px(ctx, nearFrontX + 1, nearFrontY + 1, 3, 6, furTones.rimHighlight);
    px(ctx, nearFrontX, nearFrontY + 12, 8, 3, hoof);
    px(ctx, nearFrontX + 5, nearFrontY + 13, 1, 2, '#1a1411');

    // 4e. ĐẦU TO DÀI CHÚI THẤP + TAI NHỎ DỰNG + BỜM CẰM DÀY
    const hx = Math.round(28 + headAtkX * 0.75 + glanceOffX);
    const hy = Math.round(16 + bobY + headAtkY * 0.75 + glanceOffY);
    drawVRect(ctx, hx, hy, 13, 12, furTones, { rimTop: true });
    // Tai xa (tối hơn 20%) & tai gần
    drawVRect(ctx, hx + 3, hy - 3, 2, 3, furTones, { far: true, rimTop: false });
    drawVRect(ctx, hx + 1, hy - 3, 3, 4, shagTones, { rimTop: true });
    // Mõm vuông khỏe
    drawVRect(ctx, hx + 9, hy + 4, 6, 7, furTones, { rimTop: true });
    px(ctx, hx + 13, hy + 7, 2, 2, furTones.deep); // Lỗ mũi
    // Lông cằm rậm
    px(ctx, hx + 3, hy + 10, 9, 3, furTones.midShadow);

    // Mắt (nheo khi lao húc, 1px specular glint khi mở)
    if (isBlink || (isAtk && str > 0.3)) {
      px(ctx, hx + 5, hy + 5, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 5, hy + 4, 3, 3, pal.eyeWhite);
      px(ctx, hx + 6, hy + 5, 2, 2, pal.eye);
      px(ctx, hx + 6, hy + 4, 1, 1, '#ffffff'); // 1px specular
    }

    // 4f. CẶP SỪNG NGÀ CONG VÚT NGOẠI CỠ (+15% vũ khí — đặc sản Tê Giác Lông Mượt!)
    const hornX = Math.round(hx + 8 + headAtkX * 0.25);
    const hornY = Math.round(hy - hornTiltUp * 0.4);
    // Sừng phụ phía sau
    drawVRect(ctx, hornX, hornY - 1, 3, 5, hornTones, { rimTop: true });
    px(ctx, hornX + 1, hornY - 2, 2, 3, hornBase);

    // Sừng mũi chính siêu dài cong ngược lên phía trước
    const hHeight = isMale ? 13 : 10;
    // Đế sừng rộng gắn chặt mũi
    px(ctx, hornX + 3, hornY, 5, 6, hornDark);
    drawVRect(ctx, hornX + 4, hornY - 1, 4, 6, hornTones, { rimTop: true });
    // Thân sừng vươn cong sắc lên trên & về trước
    const midH = Math.ceil(hHeight * 0.65);
    const topH = Math.ceil(hHeight * 0.55);
    drawVRect(ctx, hornX + 5, hornY - Math.floor(hHeight * 0.55), 4, midH, hornTones, { rimTop: false });
    drawVRect(ctx, hornX + 7, hornY - hHeight + 2 - Math.round(hornTiltUp * 0.35), 3, topH, hornTones, { rimTop: true });
    // Highlight sống sừng trắng bóng
    px(ctx, hornX + 6, hornY - hHeight + 3 - Math.round(hornTiltUp * 0.25), 2, Math.max(3, hHeight - 4), hornL);
    drawElemHornGlow(hornX + 7, hornY - hHeight + 3 - Math.round(hornTiltUp * 0.35), 2, Math.max(2, topH - 2));

    // Vệt sáng quét sừng Cleave cực bén ở pha Strike!
    if (isAtk && str > 0.25) {
      const slashY = hornY - hHeight + 1 - Math.round(hornTiltUp * 0.35);
      px(ctx, hornX + 9, slashY, 2, 6, hornL);
      px(ctx, hornX + 10, slashY - 1, 1, 4, hornBase);
    }
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas tái sử dụng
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

  const WOOLLY_RHINO_MODEL = {
    id: 'woolly_rhino',
    name: 'Tê Giác Lông Mượt',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 70,
    displayH: 70,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 thân nặng dày lông, bán kính chạm rộng ~25%)
    touchRadius: 44,

    // Tỷ lệ cắt Z-Order 4 hướng (khi quay down đầu & sừng mũi ngoại cỡ đè lên mũi yên; up đuôi đè lưng người cưỡi)
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.34,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -31 },
      up:    { x: 0,   y: -33 },
      left:  { x: -20, y: -27 },
      right: { x: 20,  y: -27 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -26 },
      up:    { x: 0,  y: -26 },
      left:  { x: 3,  y: -26 },
      right: { x: -3, y: -26 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -26 },
      up:    { x: 0,  y: -26 },
      left:  { x: 3,  y: -26 },
      right: { x: -3, y: -26 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -27 },
      left:  { x: -25, y: -18 },
      right: { x: 25,  y: -18 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -28 },
      left:  { x: -27, y: -18 },
      right: { x: 27,  y: -18 }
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
      const stride = isWalkA ? 3.5 : isWalkB ? -3.5 : 0;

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
        neck0: { dx: 0, dy: 0 },
        tail0: { dx: isWalkA ? -1 : isWalkB ? 1 : (isBlink ? 1 : 0), dy: isBlink ? -1 : 0 },
        tail1: { dx: isWalkA ? -1.4 : isWalkB ? 1.4 : (isBlink ? 1 : 0), dy: isBlink ? -1 : 0 },
        legFR: { x: -stride * 0.7, y: isWalkB ? -2 : 0 },
        legFF: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNR: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNF: { x: -stride * 0.7, y: isWalkB ? -2 : 0 }
      };
      renderWoollyRhinoPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với 4 chân trụ nặng, bướu vai lông xù & đòn húc sừng Cleave 3 pha (0% shadowBlur)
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
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderWoollyRhinoPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[WOOLLY_RHINO_MODEL.id] = WOOLLY_RHINO_MODEL;
})();



