/**
 * Đường dẫn lưu file: data/models/model_mammoth.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #15 (Chốt Đợt 3 — Rừng Sâu & Băng Tuyết)
 * Loài: Voi Ma Mút (id: 'mammoth') — Hệ Cạn | Tier 3 Giant Apex (HP 410, AOE Quét Ngà & Đập Vòi, Farm Gỗ Khổng Lồ)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 56x56 (Tier 3 Giant Apex), weightClass 'colossal',
 *   limbCount 4, Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas 56x56 tái sử dụng.
 * - Giải phẫu đặc trưng: Cặp ngà cong chữ J khổng lồ (+15% vũ khí) màu ngà kem (#fff0d1, ngà xa tối hơn 20%),
 *   chỏm đầu vòm cao cùng sống lưng dốc phủ lớp lông nâu gụ xù dày tầng (#7a543e) 3 sắc độ thể tích,
 *   diềm lông rủ dọc hông bụng, vòi dài linh hoạt đa đốt, 4 chân cột đồ sộ và đuôi chùm lông.
 * - Khác biệt giới tính: Con Đực (♂) cặp ngà dài cong vút vượt trội + chỏm vòm đầu dựng cao bề thế;
 *   Con Cái (♀) ngà thon gọn hơn, chỏm đầu tròn mượt và diềm lông bụng dày.
 * - Chuyển động sinh học: 4 chân cột bước nặng bám đất (chi xa tối hơn 20%), nhịp thở phồng lồng ngực & diềm lông,
 *   vòi đung đưa tự nhiên, đuôi chùm lông vẫy lệch pha 2 đốt, chớp mắt 1px specular & liếc đầu (glance),
 *   đòn QUÉT NGÀ & VÒI GẦM AOE 3 pha (Anticipation -> Strike -> Recoil), hitFlash, KO & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (52px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Voi Ma Mút HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderMammothPose(ctx, dir, pose, pal, shading) {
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
    const tuskBase = pal.accent || '#fff0d1';
    const tuskDark = pal.accentDark || farColor(tuskBase, 0.22);
    const tuskTones = {
      base: tuskBase,
      midShadow: tuskDark,
      deep: farColor(tuskDark, 0.20),
      rimHighlight: '#ffffff',
      farBase: farColor(tuskBase, 0.20),
      farMidShadow: farColor(tuskDark, 0.20),
      farRim: '#e8e0cf'
    };

    const belly = pal.belly || '#c9a68b';
    const hoof = '#2e241f';
    const hoofFar = farColor(hoof, 0.20);
    const tuskL = '#ffffff';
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

    // Pha dựng vòi gầm & quét ngà AOE (kích hoạt rõ ở Strike)
    const trumpetPhase = isAtk && str > 0.22;

    const drawElemFurFlecks = (bx, by, bw) => {
      if (!elemId) return;
      if (elemId === 'fire') {
        px(ctx, bx + 2, by + 1, 2, 1, '#ff9426');
        px(ctx, bx + Math.round(bw * 0.55), by + 2, 3, 1, '#ffd242');
      } else if (elemId === 'ice') {
        px(ctx, bx + 2, by, 3, 1, '#d9fbff');
        px(ctx, bx + Math.round(bw * 0.55), by + 1, 3, 1, '#a6eeff');
      } else if (elemId === 'electric') {
        px(ctx, bx + 3, by + 1, 2, 1, '#fff380');
        px(ctx, bx + Math.round(bw * 0.62), by, 2, 1, '#8cf2ff');
      } else if (elemId === 'shadow') {
        px(ctx, bx + 2, by + 1, 3, 1, '#c37dff');
        px(ctx, bx + Math.round(bw * 0.58), by + 2, 2, 1, '#8b4dff');
      }
    };

    const drawElemTuskGlow = (tx, ty, tw, th) => {
      if (!elemId) return;
      const c = elemId === 'fire' ? '#ff9d2e'
        : elemId === 'ice' ? '#c2f7ff'
        : elemId === 'electric' ? '#fff06b'
        : elemId === 'shadow' ? '#bf78ff'
        : tuskL;
      px(ctx, tx, ty, tw, th, c);
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Đổ sụp nghiêng hẳn sang bên, 4 chân cột duỗi ngang, vòi bệt đất, cặp ngà cong nằm ngang, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi chùm lông nhỏ bên trái
      drawVRect(ctx, 3, 35, 6, 4, shagTones, { rimTop: false });
      px(ctx, 2, 37, 3, 3, furTones.deep);

      // 2 chân cột xa nằm dưới (tối hơn 20%)
      drawVRect(ctx, 11, 39, 10, 5, furTones, { far: true, rimTop: false });
      px(ctx, 19, 41, 4, 3, hoofFar);
      drawVRect(ctx, 25, 39, 10, 5, furTones, { far: true, rimTop: false });
      px(ctx, 33, 41, 4, 3, hoofFar);

      // 2 chân cột gần duỗi ngang sát đất
      drawVRect(ctx, 10, 42, 10, 5, furTones, { rimTop: true });
      px(ctx, 18, 43, 4, 4, hoof);
      drawVRect(ctx, 24, 42, 10, 5, furTones, { rimTop: true });
      px(ctx, 32, 43, 4, 4, hoof);

      // Thân phủ lông xù khổng lồ nằm nghiêng
      drawVEllipse(ctx, 22, 32, 14, 10, furTones, { rimTop: true });
      drawVRect(ctx, 13, 19, 19, 5, furTones, { rimTop: true }); // Bướu vai cao
      // Các tầng tua lông rủ ngang
      px(ctx, 11, 38, 6, 4, furTones.midShadow);
      px(ctx, 19, 38, 6, 4, furTones.midShadow);
      px(ctx, 27, 38, 6, 4, furTones.midShadow);
      px(ctx, 15, 25, 3, 9, furTones.midShadow);
      px(ctx, 24, 24, 3, 10, furTones.midShadow);

      // Chỏm đầu vòm gục sang phải
      drawVRect(ctx, 32, 23, 13, 15, furTones, { rimTop: true });
      px(ctx, 35, 21, 8, 3, furTones.rimHighlight);
      drawVRect(ctx, 31, 27, 4, 6, shagTones, { rimTop: false }); // Tai nhỏ phủ lông

      // Vòi dài duỗi bệt trên đất
      drawVRect(ctx, 43, 32, 9, 5, shagTones, { rimTop: true });
      drawVRect(ctx, 49, 35, 5, 4, furTones, { rimTop: true });

      // Cặp ngà cong khổng lồ chĩa ngang
      const koTuskLen = isMale ? 11 : 8;
      drawVRect(ctx, 40, 29, koTuskLen, 4, tuskTones, { rimTop: true });
      px(ctx, 43, 27, Math.max(4, koTuskLen - 3), 3, tuskL);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 36, 28, 2, 1, '#12141c');
      px(ctx, 38, 29, 1, 1, '#12141c');
      px(ctx, 36, 30, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.7 - str * 1.5 + ant * 1.2);
      // 3 pha Quét Ngà & Vòi Gầm AOE: Anticipation cúi nhẹ -> Strike nhổm đầu hất ngà & dựng vòi -> Recoil
      const atkLift = Math.round(ant * 2.5 - str * 3.5 + rec * 0.8);
      const headX = Math.round(glanceX * 1.4 + n0.dx * 0.45);
      const headY = Math.round(bobY + atkLift + glanceY * 0.9 + n0.dy * 0.35);

      // Hai chân sau tối hơn 20% phía sau
      const rLY = Math.round(34 + bobY + legFR.y * 0.5);
      const rRY = Math.round(34 + bobY + legNR.y * 0.5);
      drawVRect(ctx, 12, rLY, 8, 14, furTones, { far: true, rimTop: false });
      px(ctx, 12, rLY + 12, 8, 3, hoofFar);
      drawVRect(ctx, 36, rRY, 8, 14, furTones, { far: true, rimTop: false });
      px(ctx, 36, rRY + 12, 8, 3, hoofFar);

      // Thân rộng đồ sộ & diềm lông rủ dày
      drawVEllipse(ctx, 28, 27 + bobY, 18, 11, furTones, { rimTop: true });
      drawElemFurFlecks(17, 17 + bobY, 22);
      // Tua lông rủ ngang bụng (phồng nhẹ theo nhịp thở)
      const shagDrop = Math.round(breathY * 0.5);
      px(ctx, 11, 35 + bobY + shagDrop, 6, 5, furTones.midShadow);
      px(ctx, 20, 35 + bobY + shagDrop, 16, 4, belly);
      px(ctx, 39, 35 + bobY + shagDrop, 6, 5, furTones.midShadow);
      px(ctx, 14, 22 + bobY, 3, 10, furTones.midShadow);
      px(ctx, 39, 22 + bobY, 3, 10, furTones.midShadow);

      // Hai chân trước cột khổng lồ
      const fLY = Math.round(33 + bobY + legNF.y * 0.85);
      const fRY = Math.round(33 + bobY + legFF.y * 0.85);
      drawVRect(ctx, 12, fLY, 9, 15, furTones, { rimTop: true });
      px(ctx, 13, fLY + 2, 4, 7, furTones.rimHighlight);
      px(ctx, 12, fLY + 13, 9, 4, hoof);
      px(ctx, 15, fLY + 15, 1, 2, '#14100e');
      px(ctx, 18, fLY + 15, 1, 2, '#14100e');

      drawVRect(ctx, 35, fRY, 9, 15, furTones, { rimTop: true });
      px(ctx, 36, fRY + 2, 4, 7, furTones.rimHighlight);
      px(ctx, 35, fRY + 13, 9, 4, hoof);
      px(ctx, 38, fRY + 15, 1, 2, '#14100e');
      px(ctx, 41, fRY + 15, 1, 2, '#14100e');

      // Tai phủ lông gọn hai bên đầu
      drawVRect(ctx, 11 + headX, 16 + headY, 6, 9, shagTones, { rimTop: true });
      drawVRect(ctx, 39 + headX, 16 + headY, 6, 9, shagTones, { rimTop: true });

      // CHỎM ĐẦU VÒM CAO ĐẶC TRƯNG VOI MA MÚT
      const domeTop = isMale ? 7 : 9;
      drawVEllipse(ctx, 28 + headX, domeTop + 7 + headY, 11, isMale ? 9 : 8, furTones, { rimTop: true });
      drawVRect(ctx, 18 + headX, 15 + headY, 20, 14, furTones, { rimTop: false });
      px(ctx, 21 + headX, domeTop - 2 + headY, 14, 3, furTones.rimHighlight); // Chóp lông vòm sáng

      // Mắt uy nghiêm (nheo lại khi gầm/húc, 1px specular khi mở)
      if (isBlink || trumpetPhase) {
        px(ctx, 19 + headX, 21 + headY, 3, 1, pal.eye);
        px(ctx, 34 + headX, 21 + headY, 3, 1, pal.eye);
      } else {
        px(ctx, 19 + headX, 20 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 20 + headX, 21 + headY, 2, 2, pal.eye);
        px(ctx, 20 + headX, 20 + headY, 1, 1, '#ffffff');
        px(ctx, 34 + headX, 20 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 34 + headX, 21 + headY, 2, 2, pal.eye);
        px(ctx, 35 + headX, 20 + headY, 1, 1, '#ffffff');
      }

      // CẶP NGÀ CONG KHỔNG LỒ (+15% vũ khí — vòng rộng hai bên mặt!)
      const tuskOut = isMale ? 13 : 10;
      const tipLift = (isMale ? 9 : 6) + Math.round(str * 2.5);
      // Gốc ngà hai bên vòi
      px(ctx, 17 + headX, 25 + headY, 5, 5, tuskDark);
      px(ctx, 34 + headX, 25 + headY, 5, 5, tuskDark);
      // Nhánh ngà vươn rộng & uốn cong lên
      drawVRect(ctx, 17 - tuskOut + 4 + headX, 27 + headY, tuskOut, 5, tuskTones, { rimTop: true });
      drawVRect(ctx, 35 + headX, 27 + headY, tuskOut, 5, tuskTones, { rimTop: true });
      // Đầu ngà cong vút ngược lên trên
      drawVRect(ctx, 17 - tuskOut + 2 + headX, 27 - tipLift + headY, 4, tipLift + 3, tuskTones, { rimTop: true });
      px(ctx, 17 - tuskOut + 3 + headX, 27 - tipLift + headY, 2, Math.max(2, tipLift - 1), tuskL);
      drawElemTuskGlow(17 - tuskOut + 3 + headX, 27 - tipLift + headY, 2, 3);

      drawVRect(ctx, 35 + tuskOut - 2 + headX, 27 - tipLift + headY, 4, tipLift + 3, tuskTones, { rimTop: true });
      px(ctx, 35 + tuskOut - 1 + headX, 27 - tipLift + headY, 2, Math.max(2, tipLift - 1), tuskL);
      drawElemTuskGlow(35 + tuskOut - 1 + headX, 27 - tipLift + headY, 2, 3);

      // Vòi dài phủ lông ở chính giữa
      if (trumpetPhase) {
        // Vòi cuộn vươn cao lên trước trán khi gầm AOE!
        drawVRect(ctx, 24 + headX, 15 + headY, 8, 12, shagTones, { rimTop: true });
        drawVRect(ctx, 25 + headX, 12 + headY, 6, 6, furTones, { rimTop: true });
        px(ctx, 26 + headX, 11 + headY, 4, 2, furTones.rimHighlight);
        // Vệt sáng đầu 2 ngà quét diện rộng
        px(ctx, 17 - tuskOut + 1 + headX, 25 - tipLift + headY, 4, 2, tuskL);
        px(ctx, 35 + tuskOut - 1 + headX, 25 - tipLift + headY, 4, 2, tuskL);
      } else {
        const sway = Math.round((legNF.x - legFF.x) * 0.25 + n0.dx * 0.6);
        const curlY = Math.round(ant * 2.5);
        drawVRect(ctx, 24 + headX, 24 + headY, 8, 10, furTones, { rimTop: false });
        drawVRect(ctx, 25 + headX + sway, 33 + headY - curlY * 0.4, 6, 8, shagTones, { rimTop: false });
        drawVRect(ctx, 26 + headX + sway * 1.6, 39 + headY - curlY, 5, 4, furTones, { rimTop: true });
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.65 - str * 1.4 + ant * 1.0);
      const tailWag0 = Math.round(t0.dx * 1.2);
      const tailWag1 = Math.round(t1.dx * 1.5);

      // Hai chân trước thấp thoáng phía trước (tối hơn 20%)
      const fLY = Math.round(32 + bobY + legFF.y * 0.55);
      const fRY = Math.round(32 + bobY + legNF.y * 0.55);
      drawVRect(ctx, 12, fLY, 8, 12, furTones, { far: true, rimTop: false });
      drawVRect(ctx, 36, fRY, 8, 12, furTones, { far: true, rimTop: false });

      // Hai đầu ngà cong vươn rộng lộ ra hai bên vai
      const tuskOut = isMale ? 7 : 5;
      const tuskLift = Math.round(str * 2.2);
      drawVRect(ctx, 12 - tuskOut, 14 + bobY - tuskLift, tuskOut + 2, 4, tuskTones, { rimTop: true });
      drawVRect(ctx, 42, 14 + bobY - tuskLift, tuskOut + 2, 4, tuskTones, { rimTop: true });
      drawElemTuskGlow(12 - tuskOut, 14 + bobY - tuskLift, 2, 2);
      drawElemTuskGlow(42 + tuskOut, 14 + bobY - tuskLift, 2, 2);

      // Chỏm đầu vòm cao nhô phía trên
      const domeTop = isMale ? 7 : 8;
      drawVEllipse(ctx, 28, domeTop + 6 + bobY - Math.round(str * 1.5), 11, 6, furTones, { rimTop: true });
      px(ctx, 20, domeTop - 2 + bobY - Math.round(str * 1.5), 16, 3, furTones.rimHighlight);

      // Hai chân sau trụ lớn
      const rLY = Math.round(33 + bobY + legNR.y * 0.85);
      const rRY = Math.round(33 + bobY + legFR.y * 0.85);
      drawVRect(ctx, 12, rLY, 9, 15, furTones, { rimTop: true });
      px(ctx, 12, rLY + 13, 9, 4, hoof);
      drawVRect(ctx, 35, rRY, 9, 15, furTones, { rimTop: true });
      px(ctx, 35, rRY + 13, 9, 4, hoof);

      // Bướu vai rộng & thân sau dốc phủ lớp lông tầng dày
      drawVEllipse(ctx, 28, 27 + bobY, 18, 11, furTones, { rimTop: true });
      drawElemFurFlecks(16, 17 + bobY, 24);
      px(ctx, 12, 22 + bobY, 32, 3, furTones.midShadow);
      px(ctx, 12, 29 + bobY, 32, 3, furTones.midShadow);
      // Diềm lông rủ hai bên hông
      px(ctx, 10, 35 + bobY, 6, 5, furTones.midShadow);
      px(ctx, 40, 35 + bobY, 6, 5, furTones.midShadow);

      // Đuôi chùm lông nhỏ rung lệch pha 2 đốt (Z-order đè lưng người cưỡi)
      drawVRect(ctx, 25 + tailWag0, 35 + bobY, 6, 6, shagTones, { rimTop: true });
      drawVRect(ctx, 26 + tailWag1, 40 + bobY, 4, 5, shagTones, { far: true, rimTop: false });
      px(ctx, 27 + tailWag1, 43 + bobY, 2, 2, furTones.deep);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.7 - str * 1.4 + ant * 1.1);
    // 3 pha Quét Ngà & Đập Vòi AOE:
    // Anticipation: lùi nhẹ & cúi đầu cuộn vòi nạp lực
    // Strike: lao tới, dựng cao vòi gầm vang & hất quét cặp ngà chữ J lên trên
    // Recoil: giữ đà rồi đầm xuống
    const bodyLungeX = Math.round(str * 2.2 - ant * 1.0 + rec * 0.5);
    const headAtkX = Math.round(str * 3.2 - ant * 1.0 + rec * 0.8);
    const headAtkY = Math.round(ant * 2.5 - str * 2.6 + rec * 0.8);
    const glanceOffX = Math.round(glanceX * 0.8 + n0.dx * 0.45);
    const glanceOffY = Math.round(glanceY * 0.9 + n0.dy * 0.4);
    const tailLift = Math.round(t0.dy * 0.8 - str * 2.0);
    const tailTipY = Math.round(t1.dy * 1.1 - str * 2.5);

    // 4a. HAI CHÂN CỘT BÊN XA (tối hơn 20% tạo chiều sâu 2.5D)
    const farRearX = Math.round(13 + bodyLungeX * 0.4 + legFR.x * 0.7);
    const farRearY = Math.round(34 + bobY + legFR.y * 0.85);
    drawVRect(ctx, farRearX, farRearY, 7, 14, furTones, { far: true, rimTop: false });
    px(ctx, farRearX, farRearY + 12, 8, 4, hoofFar);

    const farFrontX = Math.round(29 + bodyLungeX * 0.5 + legFF.x * 0.7);
    const farFrontY = Math.round(34 + bobY + legFF.y * 0.85);
    drawVRect(ctx, farFrontX, farFrontY, 7, 14, furTones, { far: true, rimTop: false });
    px(ctx, farFrontX, farFrontY + 12, 8, 4, hoofFar);

    // 4b. ĐUÔI CHÙM LÔNG 2 ĐỐT LỆCH PHA BÊN TRÁI
    drawVRect(ctx, 4 + bodyLungeX * 0.4, 29 + bobY + tailLift, 5, 4, shagTones, { rimTop: true });
    drawVRect(ctx, 2 + bodyLungeX * 0.3, 32 + bobY + tailTipY, 4, 5, shagTones, { far: true, rimTop: false });
    px(ctx, 2 + bodyLungeX * 0.3, 35 + bobY + tailTipY, 3, 2, furTones.deep);

    // 4c. THÂN VOI MA MÚT DÁNG DỐC TỪ VAI CAO XUỐNG HÔNG SAU
    const bx = 8 + bodyLungeX;
    drawVEllipse(ctx, bx + 14, 29 + bobY, 15, 9, furTones, { rimTop: true });
    // Bướu vai cao đồ sộ nối liền đầu
    drawVEllipse(ctx, bx + 20, 19 + bobY, 9, 7, furTones, { rimTop: true });
    px(ctx, bx + 14, 12 + bobY, 13, 3, furTones.rimHighlight);
    px(ctx, bx + 3, 20 + bobY, 12, 2, furTones.rimHighlight);
    drawElemFurFlecks(bx + 14, 14 + bobY, 14);

    // Lớp lông tầng xù đậm + diềm lông rủ dày dọc bụng (phồng nhẹ theo nhịp thở)
    const shagDrop = Math.round(breathY * 0.55);
    px(ctx, bx + 5, 24 + bobY, 3, 10, furTones.midShadow);
    px(ctx, bx + 13, 19 + bobY, 3, 14, furTones.midShadow);
    px(ctx, bx + 21, 20 + bobY, 3, 13, furTones.midShadow);
    px(ctx, bx + 1, 36 + bobY + shagDrop, 6, 4, furTones.midShadow);
    px(ctx, bx + 9, 36 + bobY + shagDrop, 6, 5, furTones.midShadow);
    px(ctx, bx + 17, 36 + bobY + shagDrop, 6, 4, furTones.midShadow);
    px(ctx, bx + 6, 34 + bobY + shagDrop, 14, 3, belly);

    // 4d. HAI CHÂN CỘT BÊN GẦN PHỦ LÔNG DÀY CHẮC NỊCH
    const nearRearX = Math.round(10 + bodyLungeX * 0.5 + legNR.x * 0.7);
    const nearRearY = Math.round(32 + bobY + legNR.y * 0.85);
    drawVRect(ctx, nearRearX, nearRearY, 9, 16, furTones, { rimTop: true });
    px(ctx, nearRearX + 1, nearRearY + 1, 4, 8, furTones.rimHighlight);
    px(ctx, nearRearX, nearRearY + 14, 10, 4, hoof);
    px(ctx, nearRearX + 6, nearRearY + 16, 1, 2, '#14100e');

    const nearFrontX = Math.round(26 + bodyLungeX * 0.6 + legNF.x * 0.7);
    const nearFrontY = Math.round(31 + bobY + legNF.y * 0.85);
    drawVRect(ctx, nearFrontX, nearFrontY, 9, 17, furTones, { rimTop: true });
    px(ctx, nearFrontX + 1, nearFrontY + 1, 4, 8, furTones.rimHighlight);
    px(ctx, nearFrontX, nearFrontY + 15, 10, 4, hoof);
    px(ctx, nearFrontX + 6, nearFrontY + 17, 1, 2, '#14100e');

    // 4e. CHỎM ĐẦU VÒM CAO ĐẶC TRƯNG (+15% silhouette)
    const headTop = isMale ? 8 : 10;
    const hx = Math.round(32 + headAtkX + glanceOffX);
    const hy = Math.round(headTop + bobY + headAtkY + glanceOffY);
    drawVEllipse(ctx, hx + 6, hy + 6, 7, isMale ? 8 : 7, furTones, { rimTop: true });
    drawVRect(ctx, hx, hy + 6, 13, 14 - (headTop - 8), furTones, { rimTop: false });
    px(ctx, hx + 2, hy - 2, 9, 3, furTones.rimHighlight); // Chóp đầu vòm
    // Tai nhỏ phủ lông đặc trưng voi băng hà
    drawVRect(ctx, hx - 2, hy + (17 - headTop), 5, 8, shagTones, { rimTop: true });

    // Mắt (nheo khi gầm, 1px specular khi mở)
    const eyeY = hy + (18 - headTop);
    if (isBlink || trumpetPhase) {
      px(ctx, hx + 6, eyeY + 1, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 6, eyeY, 3, 3, pal.eyeWhite);
      px(ctx, hx + 7, eyeY + 1, 2, 2, pal.eye);
      px(ctx, hx + 7, eyeY, 1, 1, '#ffffff');
    }

    // 4f. NGÀ BÊN XA (tối hơn 20% tạo chiều sâu 2.5D — vẽ trước vòi)
    const tuskSpan = isMale ? 14 : 10;
    const tuskRise = (isMale ? 11 : 8) + Math.round(str * 2.5 - ant * 1.5);
    const tuskBaseY = hy + (25 - headTop);
    drawVRect(ctx, hx + 9, tuskBaseY, tuskSpan - 1, 3, tuskTones, { far: true, rimTop: false });
    drawVRect(ctx, hx + 8 + tuskSpan, tuskBaseY - tuskRise + 3, 3, Math.max(3, tuskRise - 1), tuskTones, { far: true, rimTop: false });

    // 4g. VÒI DÀI LINH HOẠT ĐA ĐỐT
    const trunkBaseY = hy + (20 - headTop);
    if (trumpetPhase) {
      // Vòi vươn cao uốn cong gầm vang AOE!
      drawVRect(ctx, hx + 11, trunkBaseY - 2, 6, 8, furTones, { rimTop: true });
      drawVRect(ctx, hx + 14, trunkBaseY - 8, 6, 9, furTones, { rimTop: true });
      drawVRect(ctx, hx + 11, trunkBaseY - 11, 7, 5, furTones, { rimTop: true });
      px(ctx, hx + 12, trunkBaseY - 11, 5, 2, furTones.rimHighlight);
    } else {
      const sway = Math.round((legNF.x - legFF.x) * 0.35 + n0.dx * 0.65 - ant * 2.5);
      drawVRect(ctx, hx + 10, trunkBaseY, 6, 12, furTones, { rimTop: true });
      drawVRect(ctx, hx + 11 + sway, trunkBaseY + 11, 5, 9, shagTones, { rimTop: false });
      drawVRect(ctx, hx + 9 + sway, trunkBaseY + 18, 6, 4, furTones, { rimTop: true }); // Đầu vòi uốn vào trong
    }

    // 4h. NGÀ BÊN GẦN KHỔNG LỒ (sáng sắc, cong chữ J mạnh mẽ — vẽ đè lên gốc vòi)
    px(ctx, hx + 7, tuskBaseY + 1, 5, 4, tuskDark); // Gốc ngà bám hàm
    drawVRect(ctx, hx + 9, tuskBaseY + 2, tuskSpan, 4, tuskTones, { rimTop: true });
    drawVRect(ctx, hx + 9 + tuskSpan - 3, tuskBaseY + 2 - tuskRise + 2, 4, tuskRise + 2, tuskTones, { rimTop: true });
    // Highlight sống ngà trắng bóng
    px(ctx, hx + 11, tuskBaseY + 3, Math.max(4, tuskSpan - 4), 2, tuskL);
    px(ctx, hx + 9 + tuskSpan - 2, tuskBaseY + 2 - tuskRise + 2, 2, Math.max(3, tuskRise - 1), tuskL);
    drawElemTuskGlow(hx + 9 + tuskSpan - 2, tuskBaseY + 2 - tuskRise + 2, 2, Math.max(2, Math.floor(tuskRise * 0.45)));

    // Vệt sáng quét ngà AOE diện rộng ở pha Strike!
    if (trumpetPhase) {
      px(ctx, hx + 9 + tuskSpan - 2, tuskBaseY - tuskRise - 1, 4, 4, tuskL);
      px(ctx, hx + 11 + tuskSpan - 2, tuskBaseY - tuskRise - 3, 2, 3, tuskBase);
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

  const MAMMOTH_MODEL = {
    id: 'mammoth',
    name: 'Voi Ma Mút',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 84,
    displayH: 84,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Giant Apex thân rất lớn, bán kính chạm rộng ~24%)
    touchRadius: 52,

    // Tỷ lệ cắt Z-Order 4 hướng (down: chỏm đầu vòm + cặp ngà cong đè mũi yên; up: đuôi đè lưng người cưỡi)
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.32,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -44 },
      up:    { x: 0,   y: -44 },
      left:  { x: -22, y: -40 },
      right: { x: 22,  y: -40 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -36 },
      up:    { x: 0,  y: -36 },
      left:  { x: 3,  y: -36 },
      right: { x: -3, y: -36 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -36 },
      up:    { x: 0,  y: -36 },
      left:  { x: 3,  y: -36 },
      right: { x: -3, y: -36 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -22 },
      up:    { x: 0,   y: -34 },
      left:  { x: -31, y: -23 },
      right: { x: 31,  y: -23 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ đầu vòi/miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -18 },
      up:    { x: 0,   y: -36 },
      left:  { x: -34, y: -22 },
      right: { x: 34,  y: -22 }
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
      renderMammothPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với 4 chân cột khổng lồ, cặp ngà cong chữ J & đòn vòi gầm quét ngà AOE 3 pha (0% shadowBlur)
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
      renderMammothPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[MAMMOTH_MODEL.id] = MAMMOTH_MODEL;
})();



