/**
 * Đường dẫn lưu file: data/models/model_sabertooth.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #06 (Mở Đầu Đợt 2 — Thú Săn Mồi & Thảo Nguyên)
 * Loài: Sói Răng Kiếm / Smilodon (id: 'sabertooth') — Hệ Cạn | Tier 2 (Cưỡi nhanh spd 150, canRoar)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'medium', limbCount 4,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Giải phẫu đặc trưng: Dáng Smilodon vai ngực cơ bắp cao rộng hơn hông sau, bộ lông vàng hổ phách (#e69b3a)
 *   có vằn sẫm ngang lưng, CẶP RĂNG NANH KIẾM NGÀ DÀI uốn cong nhô rõ quá cằm (+15% điểm nhấn,
 *   con Đực có bờm cổ xù dày & nanh dài vượt trội), đuôi cụt đặc trưng và vuốt hổ trắng sáng.
 * - Chuyển động sinh học: 4 chân đi chéo vòng cung bám đất (far legs tối hơn 20%), nhịp thở lồng ngực,
 *   chớp mắt & liếc đầu (glance), sóng đuôi cụt 2-3 đốt, đòn vồ cào 3 pha (Anticipation -> Strike -> Recoil)
 *   kèm há hàm gầm & vệt chém vuốt, mắt vàng phản quang 1px, hitFlash, KO & xác thú (isCorpse).
 * - Khóa cứng Yên cưỡi vào spineAnchor & Z-Order 4 hướng (down: đầu/tai/bờm đè lên mũi yên).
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
   * Dựng hình giải phẫu Sói Răng Kiếm (Smilodon) HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderSabertoothPose(ctx, dir, pose, pal, shading) {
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
    const maneTones = makeTones(pal.deep, 0.20);
    const bellyTones = makeTones(pal.belly, 0.20);

    const stripe = pal.deep;
    const fang = pal.accent || '#fff4d4';
    const fangFar = farColor(fang, 0.20);
    const fangL = '#ffffff';
    const claw = '#f2ead3';
    const clawFar = farColor(claw, 0.20);
    const nose = '#2b1c1a';
    const mouthRed = '#b82538';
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
    const n0 = pose.neck0 || { dx: 0, dy: 0 };
    const legFR = pose.legFR || { x: 0, y: 0 }; // Chân sau phía xa
    const legFF = pose.legFF || { x: 0, y: 0 }; // Chân trước phía xa
    const legNR = pose.legNR || { x: 0, y: 0 }; // Chân sau phía gần
    const legNF = pose.legNF || { x: 0, y: 0 }; // Chân trước phía gần

    const drawElemFurFlecks = (bx, by, bw) => {
      if (!elemId) return;
      if (elemId === 'fire') {
        px(ctx, bx + 2, by + 1, 2, 1, '#ff9426');
        px(ctx, bx + Math.round(bw * 0.55), by + 2, 2, 1, '#ffd242');
      } else if (elemId === 'ice') {
        px(ctx, bx + 2, by, 3, 1, '#d9fbff');
        px(ctx, bx + Math.round(bw * 0.6), by + 1, 2, 1, '#a6eeff');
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
      // Đuôi cụt Smilodon nằm bẹt bên trái
      drawVRect(ctx, 5, 27 + bY, 6, 4, furTones, { far: true });
      px(ctx, 4, 28 + bY, 3, 3, stripe);

      // Cặp chân xa (tối 20%) duỗi sát đất
      drawVRect(ctx, 11, 35, 9, 4, furTones, { far: true, noRim: true });
      px(ctx, 19, 36, 4, 3, bellyTones.farBase);
      drawVRect(ctx, 25, 35, 10, 4, furTones, { far: true, noRim: true });
      px(ctx, 34, 36, 3, 2, clawFar);

      // Thân hổ vai rộng cơ bắp nằm nghiêng có vằn lưng
      drawVEllipse(ctx, 19, 29 + bY, 11, 6, furTones);
      px(ctx, 13, 23 + bY, 2, 6, stripe);
      px(ctx, 18, 23 + bY, 2, 6, stripe);
      px(ctx, 23, 23 + bY, 2, 5, stripe);
      drawVRect(ctx, 13, 32 + bY, 15, 4, bellyTones, { noRim: true });
      drawElemFurFlecks(12, 23 + bY, 15);

      // Chân trước gần nghỉ trên sườn
      drawVRect(ctx, 22, 31 + bY, 7, 4, furTones, { deepUnder: true });
      px(ctx, 28, 32 + bY, 3, 3, claw);

      // Bờm cổ dày (con Đực) & Đầu gục xuống đất bên phải
      if (isMale) {
        drawVRect(ctx, 25, 22 + bY, 6, 11, maneTones);
      }
      drawVRect(ctx, 29, 24, 13, 9, furTones);
      drawVRect(ctx, 30, 22, 3, 3, furTones, { far: true }); // Tai tròn
      drawVRect(ctx, 39, 27, 4, 4, bellyTones, { noRim: true });
      px(ctx, 41, 27, 2, 2, nose);

      // Cặp răng nanh kiếm ngà nhô xuống sát đất
      const koFLen = isMale ? 6 : 5;
      px(ctx, 38, 31, 3, koFLen, fang);
      px(ctx, 39, 31, 1, koFLen - 1, fangL);

      // Mắt nhắm hình > rõ nét
      px(ctx, 33, 26, 2, 1, '#12141c');
      px(ctx, 35, 27, 1, 1, '#12141c');
      px(ctx, 33, 28, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legNF.y);
      const legRY = Math.round(legFF.y);
      const rearLY = Math.round(legFR.y * 0.5);
      const rearRY = Math.round(legNR.y * 0.5);
      const atkPush = Math.round(str * 3.0 - ant * 1.8 - rec * 0.9);
      const pawLift = Math.round(-ant * 2.0 - str * 3.2 + rec * 1.0);
      const gx = Math.round(glanceX * 1.4);
      const gy = Math.round(glanceY * 0.8);

      // Hai chân sau phía xa (tối hơn 20% tách chiều sâu)
      drawVRect(ctx, 13, 29 + bobY + rearLY, 5, 11, furTones, { far: true, noRim: true });
      drawVRect(ctx, 30, 29 + bobY + rearRY, 5, 11, furTones, { far: true, noRim: true });

      // Thân & vai hổ nở rộng cực khỏe (3 sắc độ thể tích)
      drawVEllipse(ctx, 24, 25 + bobY, 12, 8, furTones);
      drawVEllipse(ctx, 24, 28 + bobY, 7, 5, bellyTones, { noRim: true });
      drawElemFurFlecks(15, 18 + bobY, 18);

      // Hai chân trước cơ bắp + vuốt sắc (bám đất vòng cung, vung cao khi vồ!)
      drawVRect(ctx, 13, 28 + bobY + legLY + pawLift, 6, 12, furTones);
      drawVRect(ctx, 13, 38 + bobY + legLY + pawLift, 6, 4, bellyTones, { noRim: true });
      px(ctx, 13, 41 + bobY + legLY + pawLift, 2, 2, claw);
      px(ctx, 17, 41 + bobY + legLY + pawLift, 2, 2, claw);

      drawVRect(ctx, 29, 28 + bobY + legRY + pawLift, 6, 12, furTones);
      drawVRect(ctx, 29, 38 + bobY + legRY + pawLift, 6, 4, bellyTones, { noRim: true });
      px(ctx, 29, 41 + bobY + legRY + pawLift, 2, 2, claw);
      px(ctx, 33, 41 + bobY + legRY + pawLift, 2, 2, claw);

      // Vệt chém vuốt khi Strike
      if (isAtk && str > 0.30) {
        px(ctx, 12, 34 + bobY + pawLift, 2, 7, '#ffffff');
        px(ctx, 34, 34 + bobY + pawLift, 2, 7, '#ffffff');
      }

      // Đầu, tai & bờm cổ (liếc đầu sinh học, đè lên mũi yên khi quay down!)
      const hx = 24 + gx + Math.round(n0.dx * 0.35);
      const hy = 15 + bobY + atkPush + gy + Math.round(n0.dy * 0.35);

      if (isMale) {
        drawVEllipse(ctx, hx, hy + 2, 12, 7, maneTones);
      }

      // Đôi tai tròn (ép nhẹ ra sau khi lấy đà gầm)
      const earDrop = Math.round(ant * 1.5);
      drawVRect(ctx, hx - 10, hy - 6 + earDrop, 4, 4, furTones, { far: true });
      px(ctx, hx - 9, hy - 5 + earDrop, 2, 2, bellyTones.base);
      drawVRect(ctx, hx + 6, hy - 6 + earDrop, 4, 4, furTones, { far: true });
      px(ctx, hx + 7, hy - 5 + earDrop, 2, 2, bellyTones.base);

      // Khối đầu hổ bản vuông uy dũng 3 sắc độ
      drawVRect(ctx, hx - 9, hy - 5, 18, 12, furTones);
      px(ctx, hx - 3, hy - 5, 2, 3, stripe);
      px(ctx, hx + 1, hy - 5, 2, 3, stripe);

      // Mắt săn mồi sắc lẹm + đốm sáng phản quang 1px
      if (isBlink) {
        px(ctx, hx - 7, hy, 4, 1, pal.eye);
        px(ctx, hx + 3, hy, 4, 1, pal.eye);
      } else {
        const pOff = gx > 0 ? 2 : (gx < 0 ? 0 : 1);
        px(ctx, hx - 7, hy - 1, 4, 3, '#ffe545');
        px(ctx, hx - 6 + pOff, hy - 1, 1, 3, pal.eye);
        px(ctx, hx - 7, hy - 1, 1, 1, '#ffffff');

        px(ctx, hx + 3, hy - 1, 4, 3, '#ffe545');
        px(ctx, hx + 4 + pOff, hy - 1, 1, 3, pal.eye);
        px(ctx, hx + 6, hy - 1, 1, 1, '#ffffff');
      }

      // Mõm trắng kem + mũi sẫm + CẶP RĂNG NANH KIẾM KHỔNG LỒ (+15% điểm nhấn!)
      drawVRect(ctx, hx - 5, hy + 3, 10, 5, bellyTones, { noRim: true });
      px(ctx, hx - 2, hy + 3, 4, 2, nose);
      if (isAtk && str > 0.20) {
        px(ctx, hx - 5, hy + 6, 10, 5, mouthRed);
        drawVRect(ctx, hx - 4, hy + 10, 8, 2, bellyTones, { noRim: true });
      }
      const fLen = isMale ? 8 : 6;
      // Nanh kiếm trái
      px(ctx, hx - 6, hy + 6, 3, fLen, fang);
      px(ctx, hx - 5, hy + 6, 1, fLen - 1, fangL);
      // Nanh kiếm phải
      px(ctx, hx + 3, hy + 6, 3, fLen, fang);
      px(ctx, hx + 4, hy + 6, 1, fLen - 1, fangL);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legNR.y);
      const legRY = Math.round(legFR.y);
      const tailWag0 = Math.round(t0.dx * 0.6);
      const tailWag1 = Math.round(t1.dx * 1.15);

      // Hai chân sau khỏe (chân trái đậm nhẹ tách chiều sâu)
      drawVRect(ctx, 14, 28 + bobY + legLY, 6, 12, furTones, { far: true });
      drawVRect(ctx, 14, 39 + bobY + legLY, 6, 3, bellyTones, { far: true, noRim: true });
      drawVRect(ctx, 28, 28 + bobY + legRY, 6, 12, furTones);
      drawVRect(ctx, 28, 39 + bobY + legRY, 6, 3, bellyTones, { noRim: true });

      // Thân sau vạm vỡ có vằn sẫm ngang lưng
      drawVEllipse(ctx, 24, 25 + bobY, 11, 8, furTones);
      px(ctx, 15, 21 + bobY, 18, 2, stripe);
      px(ctx, 15, 26 + bobY, 18, 2, stripe);
      px(ctx, 17, 30 + bobY, 14, 2, stripe);
      drawElemFurFlecks(16, 18 + bobY, 16);

      // Đuôi cụt đặc trưng của Smilodon lắc lệch pha 2 đốt
      drawVRect(ctx, 21 + tailWag0, 31 + bobY, 6, 5, furTones, { deepUnder: true });
      px(ctx, 22 + tailWag1, 35 + bobY, 4, 3, stripe);

      // Bờm vai & Đầu sau + đôi tai tròn
      const hx = 24 + Math.round(glanceX * 1.1);
      const hy = 14 + bobY + Math.round(n0.dy * 0.35);
      if (isMale) {
        drawVRect(ctx, hx - 11, hy - 1, 22, 8, maneTones);
      }
      drawVRect(ctx, hx - 8, hy - 5, 16, 10, furTones);
      drawVRect(ctx, hx - 10, hy - 6, 4, 4, furTones, { far: true });
      drawVRect(ctx, hx + 6, hy - 6, 4, 4, furTones, { far: true });
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Đòn vồ chém 3 pha: Lấy đà (thu người cụp tai) -> Bùng lực (lao vồ + há hàm cào vuốt) -> Giật hồi
    const atkX = Math.round(str * 4.5 - ant * 2.5 - rec * 1.3);
    const atkY = Math.round(str * 1.5 - ant * 1.2 + rec * 0.5);
    const tailAtkLift = Math.round(-ant * 1.8 - str * 2.2 + rec * 0.9);

    // 4.1 CẶP CHÂN PHÍA XA (tối hơn 20% bằng far: true — bước đi chéo vòng cung bám đất!)
    const frX = Math.round(13 + legFR.x);
    const frY = Math.round(28 + legFR.y + bobY);
    drawVRect(ctx, frX, frY, 5, 11, furTones, { far: true });
    drawVRect(ctx, frX, frY + 10, 6, 3, furTones, { far: true, noRim: true });

    const ffX = Math.round(27 + legFF.x);
    const ffY = Math.round(27 + legFF.y + bobY);
    drawVRect(ctx, ffX, ffY, 5, 12, furTones, { far: true });
    drawVRect(ctx, ffX, ffY + 11, 6, 3, furTones, { far: true, noRim: true });

    // 4.2 ĐUÔI CỤT LỰC LƯỠNG BÊN TRÁI (2 đốt lệch pha đặc trưng Smilodon)
    const ty0 = Math.round(t0.dy * 0.55 + tailAtkLift * 0.5);
    const ty1 = Math.round(t1.dy * 0.95 + tailAtkLift);
    drawVRect(ctx, 5, 22 + bobY + ty0, 6, 4, furTones, { deepUnder: true });
    px(ctx, 4, 23 + bobY + ty1, 3, 3, stripe);

    // 4.3 THÂN HỔ CƠ BẮP (vai trước cao rộng hơn hông sau — chuẩn dáng Smilodon!)
    drawVRect(ctx, 9, 20 + bobY, 22, 12, furTones);
    drawVRect(ctx, 18, 18 + bobY, 12, 4, furTones); // Ụ vai cơ bắp cao vồng
    // Vằn lưng đậm sắc nét
    px(ctx, 13, 19 + bobY, 2, 7, stripe);
    px(ctx, 18, 19 + bobY, 2, 7, stripe);
    px(ctx, 23, 19 + bobY, 2, 6, stripe);
    // Bụng sáng kem
    drawVRect(ctx, 13, 29 + bobY, 16, 3, bellyTones, { noRim: true });
    drawElemFurFlecks(11, 19 + bobY, 18);

    // 4.4 BỜM VAI/CỔ XÙ DÀY CHO CON ĐỰC (♂)
    if (isMale) {
      drawVRect(ctx, 24, 15 + bobY, 9, 13, maneTones);
      px(ctx, 26, 17 + bobY, 6, 9, furTones.midShadow);
    }

    // 4.5 CHÂN SAU BÊN GẦN (đùi lò xo săn mồi)
    const nrX = Math.round(12 + legNR.x);
    const nrY = Math.round(32 + legNR.y + bobY);
    drawVEllipse(ctx, Math.round(14 + legNR.x * 0.5), 29 + bobY + Math.round(legNR.y * 0.35), 4, 4, furTones);
    drawVRect(ctx, nrX, nrY, 4, 8, furTones);
    drawVRect(ctx, nrX, nrY + 7, 6, 3, bellyTones, { noRim: true });
    px(ctx, nrX + 5, nrY + 8, 2, 2, claw);

    // 4.6 CHÂN TRƯỚC BÊN GẦN (tay hổ cực khỏe — vung vồ kèm vệt chém khi Strike!)
    const swipeX = Math.round(str * 5.2 - ant * 1.8 - rec * 1.2);
    const swipeY = Math.round(-str * 4.8 - ant * 1.6 + rec * 1.0);
    const nfX = Math.round(26 + legNF.x + swipeX);
    const nfY = Math.round(31 + legNF.y + bobY + swipeY);
    drawVRect(ctx, Math.round(25 + legNF.x * 0.5 + swipeX * 0.45), 24 + bobY + Math.round(swipeY * 0.45), 6, 9, furTones);
    drawVRect(ctx, nfX, nfY, 5, 9, furTones);
    drawVRect(ctx, nfX, nfY + 7, 6, 3, bellyTones, { noRim: true });
    px(ctx, nfX + 5, nfY + 7, 3, 3, claw);
    if (isAtk && str > 0.30) {
      px(ctx, nfX + 8, nfY + 2, 2, 8, '#ffffff'); // Vệt chém vuốt sắc nét
    }

    // 4.7 ĐẦU HỔ BẢN TO, TAI TRÒN, MẮT PHẢN QUANG 1PX & CẶP NANH KIẾM
    const hx = 28 + atkX + Math.round(n0.dx * 0.4 + glanceX * 0.8);
    const hy = 11 + bobY + atkY + Math.round(n0.dy * 0.4 + glanceY * 0.7);
    const earDrop = Math.round(ant * 1.4);

    drawVRect(ctx, hx + 1, hy - 3 + earDrop, 4, 4, furTones, { far: true });
    px(ctx, hx + 2, hy - 2 + earDrop, 2, 2, bellyTones.base);
    drawVRect(ctx, hx, hy, 12, 10, furTones);

    // Mõm hổ + Mũi đen
    drawVRect(ctx, hx + 10, hy + 3, 6, 5, bellyTones, { noRim: true });
    px(ctx, hx + 14, hy + 3, 2, 2, nose);

    // Mắt vàng đồng tử dọc dữ tợn + đốm sáng phản quang 1px
    if (isBlink) {
      px(ctx, hx + 6, hy + 3, 3, 1, pal.eye);
    } else {
      const lookOff = glanceX > 0.3 ? 1 : 0;
      px(ctx, hx + 6, hy + 2, 3, 3, '#ffe545');
      px(ctx, hx + 7 + lookOff, hy + 2, 1, 3, pal.eye);
      px(ctx, hx + 6, hy + 2, 1, 1, '#ffffff');
    }

    // CẶP RĂNG NANH KIẾM CONG DÀI (+15% điểm nhấn nhận diện tức thì!)
    const fLen = isMale ? 8 : 6;
    if (isAtk && str > 0.22) {
      // Há hàm rộng gầm cắn — nanh kiếm sáng rực vươn hẳn ra ngoài!
      px(ctx, hx + 8, hy + 7, 7, 4, mouthRed);
      drawVRect(ctx, hx + 8, hy + 11, 7, 2, bellyTones, { noRim: true });
      px(ctx, hx + 9, hy + 7, 2, fLen - 1, fangFar);
      px(ctx, hx + 11, hy + 6, 3, fLen + 1, fang);
      px(ctx, hx + 12, hy + 6, 1, fLen, fangL);
    } else {
      // Miệng ngậm nhưng cặp nanh kiếm vẫn thò dài xuống quá cằm!
      px(ctx, hx + 11, hy + 7, 3, fLen, fang);
      px(ctx, hx + 12, hy + 7, 1, fLen - 1, fangL);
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

  const SABERTOOTH_MODEL = {
    id: 'sabertooth',
    name: 'Sói Răng Kiếm',
    habitat: 'land',
    weightClass: 'medium',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 64,
    displayH: 64,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 to rõ, rộng hơn thân ~25% để chạm dễ khi lao nhanh spd 150)
    touchRadius: 40,

    // Tỷ lệ cắt Z-Order 4 hướng (khi quay down đầu/tai/bờm đè lên mũi yên)
    headOverlayRatio: 0.45,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -31 },
      up:    { x: 0,   y: -31 },
      left:  { x: -16, y: -28 },
      right: { x: 16,  y: -28 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -20 },
      up:    { x: 0,  y: -20 },
      left:  { x: 1,  y: -20 },
      right: { x: -1, y: -20 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -20 },
      up:    { x: 0,  y: -20 },
      left:  { x: 1,  y: -20 },
      right: { x: -1, y: -20 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -19 },
      up:    { x: 0,   y: -26 },
      left:  { x: -23, y: -21 },
      right: { x: 23,  y: -21 }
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
        tail1: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : 0, dy: isWalkA ? -2.0 : isBlink ? -1.0 : 0 },
        neck0: { dx: 0, dy: 0 },
        // Nhịp bước chéo 4 chân
        legFR: { x: -stride * 0.8, y: isWalkB ? -2.5 : 0 },
        legFF: { x: stride * 0.8,  y: isWalkA ? -2.5 : 0 },
        legNR: { x: stride,        y: isWalkA ? -2.5 : 0 },
        legNF: { x: -stride,       y: isWalkB ? -2.5 : 0 }
      };
      renderSabertoothPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với 4 chân chéo vòng cung, nanh kiếm cong & vồ cào 3 pha (0% shadowBlur)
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
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderSabertoothPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[SABERTOOTH_MODEL.id] = SABERTOOTH_MODEL;
})();



