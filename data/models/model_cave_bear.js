/**
 * Đường dẫn lưu file: data/models/model_cave_bear.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #13 (Đợt 3 — Rừng Sâu & Băng Tuyết)
 * Loài: Gấu Hang Động (id: 'cave_bear') — Hệ Cạn | Tier 2+ (Cưỡi Tank HP 270, canRoar, spd 102)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'heavy', limbCount 4,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Giải phẫu đặc trưng: Bướu vai cơ bắp khổng lồ (con Đực bướu vai cao & bờm vai xù dày),
 *   thân gấu đồ sộ lông nâu hang động (#6b4d3b) 3 sắc độ thể tích, mõm & ngực be sáng (#c9a687)
 *   kèm mũi đen to, đôi tai tròn, bàn chân to với móng vuốt dài trắng ngà (+15% điểm nhấn).
 * - Chuyển động sinh học: 4 chân trụ nặng đi chéo vòng cung đầm chắc (chân xa tối hơn 20%),
 *   nhịp thở lồng ngực, chớp mắt & liếc đầu (glance), đòn ĐỨNG DỰNG 2 CHÂN GẦM VẢ MÓNG 3 pha
 *   (Anticipation -> Strike -> Recoil) há hàm lộ nanh kèm vệt chém vuốt, mắt phản quang 1px,
 *   hitFlash, KO & xác thú (isCorpse).
 * - Khóa cứng Yên cưỡi vào spineAnchor (ngay sau bướu vai) & Z-Order 4 hướng (down: đầu/tai đè mũi yên).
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
   * Dựng hình giải phẫu Gấu Hang Động HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderCaveBearPose(ctx, dir, pose, pal, shading) {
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
    const snoutBase = pal.accent || '#c9a687';
    const snoutTones = {
      base: snoutBase,
      midShadow: pal.accentDark || farColor(snoutBase, 0.18),
      deep: pal.accentDark || '#8a6d55',
      rimHighlight: pal.accentLight || '#e8ccb0',
      farBase: farColor(snoutBase, 0.20),
      farMidShadow: farColor(pal.accentDark || '#8a6d55', 0.20),
      farRim: farColor(pal.accentLight || '#e8ccb0', 0.20)
    };

    const claw = '#f5eedc';
    const clawFar = farColor(claw, 0.20);
    const nose = '#1c1512';
    const mouthRed = '#b32434';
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
    const legFR = pose.legFR || { x: 0, y: 0 }; // Chân sau xa
    const legFF = pose.legFF || { x: 0, y: 0 }; // Chân trước xa
    const legNR = pose.legNR || { x: 0, y: 0 }; // Chân sau gần
    const legNF = pose.legNF || { x: 0, y: 0 }; // Chân trước gần

    // Pha đứng dựng 2 chân gầm vả móng (kích hoạt rõ ở Strike & chuyển mượt từ Anticipation)
    const rearPhase = isAtk && (str > 0.22 || ant > 0.55);

    const drawElemFurFlecks = (bx, by, bw) => {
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
      // Đuôi tròn cụt nhỏ bên trái
      drawVRect(ctx, 4, 27 + bY, 4, 4, furTones, { far: true });

      // 4 chân to khỏe phía xa (tối 20%) duỗi ngang sát đất
      drawVRect(ctx, 10, 35, 10, 5, furTones, { far: true, noRim: true });
      px(ctx, 18, 37, 4, 3, clawFar);
      drawVRect(ctx, 24, 35, 10, 5, furTones, { far: true, noRim: true });
      px(ctx, 33, 37, 4, 3, clawFar);

      // Thân gấu đồ sộ nằm nghiêng 3 sắc độ thể tích
      drawVEllipse(ctx, 19, 28 + bY, 12, 8, furTones);
      if (isMale) drawVRect(ctx, 21, 18 + bY, 9, 6, maneTones);
      drawVRect(ctx, 11, 31 + bY, 17, 5, snoutTones, { far: true, noRim: true });
      drawElemFurFlecks(10, 21 + bY, 18);

      // Đầu gấu to & mõm be gục sát đất bên phải
      drawVRect(ctx, 29, 23, 13, 11, furTones);
      drawVRect(ctx, 30, 20, 4, 4, furTones, { far: true });
      drawVRect(ctx, 39, 27, 6, 6, snoutTones);
      px(ctx, 43, 27, 2, 3, nose);

      // Mắt nhắm hình > rõ nét
      px(ctx, 34, 26, 2, 1, '#12141c');
      px(ctx, 36, 27, 1, 1, '#12141c');
      px(ctx, 34, 28, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legNF.y);
      const legRY = Math.round(legFF.y);
      const rearLY = Math.round(legFR.y * 0.5);
      const rearRY = Math.round(legNR.y * 0.5);
      const gx = Math.round(glanceX * 1.1);
      const gy = Math.round(glanceY * 0.7);

      if (rearPhase) {
        // TƯ THẾ ĐỨNG DỰNG 2 CHÂN GẦM VẢ MÓNG (Rearing Bear Maul!)
        const swipeY = Math.round(str * 4 - ant * 3);
        drawVRect(ctx, 13, 33, 8, 9, furTones, { far: true });
        px(ctx, 13, 41, 8, 2, claw);
        drawVRect(ctx, 27, 33, 8, 9, furTones, { far: true });
        px(ctx, 27, 41, 8, 2, claw);

        // Thân gấu dựng thẳng đồ sộ
        drawVEllipse(ctx, 24, 25, 13, 10, furTones);
        drawVRect(ctx, 16, 21, 16, 13, snoutTones, { far: true, noRim: true });
        drawVRect(ctx, 18, 23, 12, 9, snoutTones, { noRim: true });

        // Hai cánh tay gấu khổng lồ giơ cao vung vả hai bên + vệt chém vuốt!
        drawVRect(ctx, 3, 14 + swipeY, 10, 9, furTones);
        px(ctx, 2, 21 + swipeY, 7, 5, claw);
        drawVRect(ctx, 35, 14 + swipeY, 10, 9, furTones);
        px(ctx, 39, 21 + swipeY, 7, 5, claw);
        if (str > 0.30) {
          px(ctx, 1, 25 + swipeY, 2, 5, '#ffffff');
          px(ctx, 45, 25 + swipeY, 2, 5, '#ffffff');
        }

        // Đầu gấu gầm ngửa cao
        drawVRect(ctx, 14, 4, 4, 4, furTones, { far: true });
        drawVRect(ctx, 30, 4, 4, 4, furTones, { far: true });
        drawVRect(ctx, 15, 5, 18, 13, furTones);
        // Mắt dữ + đốm phản quang 1px
        px(ctx, 17, 9, 3, 2, pal.eyeWhite);
        px(ctx, 18, 9, 2, 2, pal.eye);
        px(ctx, 17, 9, 1, 1, '#ffffff');
        px(ctx, 28, 9, 3, 2, pal.eyeWhite);
        px(ctx, 28, 9, 2, 2, pal.eye);
        px(ctx, 30, 9, 1, 1, '#ffffff');
        // Mõm há rộng gầm thét lộ nanh trắng
        drawVRect(ctx, 19, 11, 10, 4, snoutTones, { noRim: true });
        px(ctx, 22, 11, 4, 2, nose);
        px(ctx, 19, 14, 10, 5, mouthRed);
        px(ctx, 20, 14, 2, 2, claw);
        px(ctx, 26, 14, 2, 2, claw);
        drawVRect(ctx, 20, 18, 8, 2, snoutTones, { far: true, noRim: true });
        return;
      }

      // Bốn chân gấu trụ dày (chân sau mờ tối phía xa giảm 20%)
      drawVRect(ctx, 11, 28 + bobY + rearLY, 6, 12, furTones, { far: true, noRim: true });
      drawVRect(ctx, 31, 28 + bobY + rearRY, 6, 12, furTones, { far: true, noRim: true });

      // Thân gấu đồ sộ + bướu vai cao (con Đực cao rộng hơn)
      const humpH = isMale ? 4 : 2;
      drawVEllipse(ctx, 24, 25 - Math.round(humpH * 0.4) + bobY, 13, 10 + Math.round(humpH * 0.4), furTones);
      if (isMale) {
        drawVRect(ctx, 12, 15 + bobY, 24, 6, maneTones);
      }
      drawVRect(ctx, 16, 25 + bobY, 16, 9, snoutTones, { far: true, noRim: true });
      drawElemFurFlecks(13, 17 + bobY, 22);

      // Hai chân trước to như cột + móng vuốt dài (+15% điểm nhấn)
      drawVRect(ctx, 11, 27 + bobY + legLY, 8, 13, furTones);
      px(ctx, 11, 39 + bobY + legLY, 8, 3, furTones.midShadow);
      px(ctx, 11, 41 + bobY + legLY, 2, 2, claw);
      px(ctx, 14, 41 + bobY + legLY, 2, 2, claw);
      px(ctx, 17, 41 + bobY + legLY, 2, 2, claw);

      drawVRect(ctx, 29, 27 + bobY + legRY, 8, 13, furTones);
      px(ctx, 29, 39 + bobY + legRY, 8, 3, furTones.midShadow);
      px(ctx, 29, 41 + bobY + legRY, 2, 2, claw);
      px(ctx, 32, 41 + bobY + legRY, 2, 2, claw);
      px(ctx, 35, 41 + bobY + legRY, 2, 2, claw);

      // Đầu gấu bản rộng + Đôi tai tròn (liếc đầu sinh học, đè lên mũi yên khi quay down!)
      const hx = 24 + gx + Math.round(n0.dx * 0.35);
      const hy = 18 + bobY + gy + Math.round(n0.dy * 0.35);
      drawVRect(ctx, hx - 11, hy - 8, 5, 5, furTones, { far: true });
      px(ctx, hx - 10, hy - 7, 3, 2, snoutTones.midShadow);
      drawVRect(ctx, hx + 6, hy - 8, 5, 5, furTones, { far: true });
      px(ctx, hx + 7, hy - 7, 3, 2, snoutTones.midShadow);

      drawVRect(ctx, hx - 10, hy - 7, 20, 14, furTones);

      // Mắt gấu sắc trầm + đốm sáng phản quang 1px
      if (isBlink) {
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

      // Mõm be sáng to bản + mũi đen lớn
      drawVRect(ctx, hx - 6, hy, 12, 7, snoutTones, { noRim: true });
      px(ctx, hx - 3, hy + 1, 6, 3, nose);
      px(ctx, hx - 4, hy + 6, 8, 2, snoutTones.midShadow);
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legNR.y);
      const legRY = Math.round(legFR.y);
      const rearLift = rearPhase ? Math.round(-4.5 * Math.max(str, ant)) : 0;

      // Hai chân sau trụ to
      drawVRect(ctx, 12, 28 + bobY + legLY, 8, 13, furTones, { far: true });
      px(ctx, 12, 40 + bobY + legLY, 8, 3, furTones.deep);
      drawVRect(ctx, 28, 28 + bobY + legRY, 8, 13, furTones);
      px(ctx, 28, 40 + bobY + legRY, 8, 3, furTones.deep);

      // Tay vung rộng sang 2 bên khi đứng dựng vả móng
      if (rearPhase) {
        drawVRect(ctx, 3, 14, 10, 9, furTones);
        px(ctx, 2, 21, 6, 4, claw);
        drawVRect(ctx, 35, 14, 10, 9, furTones);
        px(ctx, 40, 21, 6, 4, claw);
      }

      // Thân sau đồ sộ & bướu vai lông xù 3 sắc độ
      drawVEllipse(ctx, 24, 25 + bobY + rearLift, 14, 10, furTones);
      if (isMale) {
        drawVRect(ctx, 12, 16 + bobY + rearLift, 24, 5, maneTones);
      }
      drawElemFurFlecks(13, 17 + bobY + rearLift, 22);
      // Đuôi gấu tròn cụt nhỏ
      drawVRect(ctx, 21, 32 + bobY, 6, 5, furTones, { deepUnder: true });

      // Đầu sau + đôi tai tròn
      const hx = 24 + Math.round(glanceX * 0.9);
      drawVRect(ctx, hx - 9, 8 + bobY + rearLift, 18, 11, furTones);
      drawVRect(ctx, hx - 11, 7 + bobY + rearLift, 5, 5, furTones, { far: true });
      drawVRect(ctx, hx + 6, 7 + bobY + rearLift, 5, 5, furTones, { far: true });
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);

    if (rearPhase) {
      // TƯ THẾ ĐỨNG DỰNG 2 CHÂN GẦM VẢ MÓNG NHÌN NGANG (3 pha mượt: Anticipation -> Strike -> Recoil)
      const swipeX = Math.round(str * 4 - ant * 3);
      const swipeY = Math.round(str * 3 - ant * 4);
      // Chân sau (bên xa tối 20% & bên gần trụ chắc)
      drawVRect(ctx, 12, 32, 8, 10, furTones, { far: true });
      drawVRect(ctx, 14, 31, 9, 10, furTones);
      px(ctx, 14, 40, 10, 3, furTones.midShadow);
      px(ctx, 22, 40, 4, 3, claw);

      // Cánh tay phía xa vung lấy đà (tối 20%)
      drawVRect(ctx, 28 + Math.round(swipeX * 0.5), 14 + swipeY, 9, 6, furTones, { far: true });

      // Thân gấu dựng xiên uy dũng 3 sắc độ
      drawVEllipse(ctx, 19, 24, 10, 10, furTones);
      drawVRect(ctx, 23, 18, 7, 13, snoutTones, { far: true, noRim: true });

      // Đầu gấu gầm ngửa cao + hàm mở rộng lộ nanh trắng
      drawVRect(ctx, 21, 5, 13, 11, furTones);
      drawVRect(ctx, 22, 3, 4, 4, furTones, { far: true });
      drawVRect(ctx, 32, 7, 7, 4, snoutTones, { noRim: true });
      px(ctx, 37, 7, 2, 2, nose);
      px(ctx, 31, 11, 7, 4, mouthRed);
      px(ctx, 35, 11, 2, 2, claw);
      drawVRect(ctx, 31, 14, 7, 2, snoutTones, { far: true, noRim: true });
      px(ctx, 28, 8, 3, 2, pal.eyeWhite);
      px(ctx, 29, 8, 2, 2, pal.eye);
      px(ctx, 28, 8, 1, 1, '#ffffff');

      // Cánh tay gấu khổng lồ phía gần vung vả về phía trước + vệt chém vuốt dài!
      drawVRect(ctx, 26 + swipeX, 17 + swipeY, 11, 7, furTones);
      drawVRect(ctx, 34 + swipeX, 18 + swipeY, 6, 7, furTones);
      px(ctx, 39 + swipeX, 19 + swipeY, 5, 6, claw);
      if (str > 0.28) {
        px(ctx, Math.min(46, 44 + swipeX), 16 + swipeY, 2, 11, '#ffffff');
      }
      return;
    }

    const recBack = Math.round(-rec * 1.5);

    // 4.1 CẶP CHÂN TRỤ PHÍA XA (tối hơn 20% bằng far: true — bước đi chéo đầm chắc!)
    const frX = Math.round(11 + legFR.x);
    const frY = Math.round(29 + legFR.y + bobY);
    drawVRect(ctx, frX, frY, 7, 11, furTones, { far: true });
    px(ctx, frX, frY + 10, 8, 3, furTones.farMidShadow);

    const ffX = Math.round(26 + legFF.x);
    const ffY = Math.round(28 + legFF.y + bobY);
    drawVRect(ctx, ffX, ffY, 7, 12, furTones, { far: true });
    px(ctx, ffX, ffY + 11, 8, 3, furTones.farMidShadow);

    // 4.2 ĐUÔI GẤU TRÒN CỤT BÊN TRÁI
    drawVRect(ctx, 4, 24 + bobY, 4, 5, furTones, { deepUnder: true });

    // 4.3 THÂN GẤU ĐỒ SỘ + BƯỚU VAI CAO ĐẶC TRƯNG (+15% khối lượng)
    const humpH = isMale ? 4 : 2;
    drawVEllipse(ctx, 20, 25 + bobY, 13, 8, furTones);
    drawVRect(ctx, 18, 15 - humpH + bobY, 14, 6 + humpH, furTones); // Bướu vai trước cao
    if (isMale) {
      drawVRect(ctx, 24, 16 + bobY, 9, 13, maneTones); // Bờm vai lông xù con Đực
    }
    drawVRect(ctx, 12, 30 + bobY, 16, 4, snoutTones, { far: true, noRim: true });
    drawElemFurFlecks(10, 18 + bobY, 18);

    // 4.4 CHÂN SAU PHÍA GẦN (cột chân to khỏe)
    const nrX = Math.round(9 + legNR.x);
    const nrY = Math.round(26 + legNR.y + bobY);
    drawVRect(ctx, nrX, nrY, 8, 14, furTones);
    px(ctx, nrX + 1, nrY + 13, 8, 3, furTones.midShadow);
    px(ctx, nrX + 8, nrY + 14, 3, 2, claw);

    // 4.5 CHÂN TRƯỚC PHÍA GẦN (bàn tay gấu to + vuốt trắng ngà sắc nét)
    const nfX = Math.round(24 + legNF.x);
    const nfY = Math.round(25 + legNF.y + bobY);
    drawVRect(ctx, nfX, nfY, 8, 15, furTones);
    px(ctx, nfX + 1, nfY + 14, 8, 3, furTones.midShadow);
    px(ctx, nfX + 8, nfY + 14, 4, 3, claw);

    // 4.6 ĐẦU GẤU BẢN VUÔNG NẶNG, TAI TRÒN, MÕM BE SÁNG & MẮT PHẢN QUANG 1PX
    const hx = 29 + recBack + Math.round(n0.dx * 0.35 + glanceX * 0.7);
    const hy = 13 + bobY + Math.round(n0.dy * 0.35 + glanceY * 0.6);

    drawVRect(ctx, hx + 1, hy - 3, 4, 4, furTones, { far: true });
    px(ctx, hx + 2, hy - 2, 2, 2, snoutTones.midShadow);
    drawVRect(ctx, hx, hy, 12, 12, furTones);

    // Mõm be sáng & mũi đen lớn
    drawVRect(ctx, hx + 10, hy + 3, 7, 7, snoutTones, { noRim: true });
    px(ctx, hx + 15, hy + 3, 2, 3, nose);
    px(ctx, hx + 9, hy + 9, 7, 2, snoutTones.midShadow);

    // Mắt gấu + đốm sáng phản quang 1px
    if (isBlink) {
      px(ctx, hx + 6, hy + 3, 3, 1, pal.eye);
    } else {
      const lookOff = glanceX > 0.3 ? 1 : 0;
      px(ctx, hx + 6, hy + 2, 3, 3, pal.eyeWhite);
      px(ctx, hx + 7 + lookOff, hy + 3, 2, 2, pal.eye);
      px(ctx, hx + 6, hy + 2, 1, 1, '#ffffff');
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

  const CAVE_BEAR_MODEL = {
    id: 'cave_bear',
    name: 'Gấu Hang Động',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 68,
    displayH: 68,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 to nặng, bán kính chạm rộng ~25%)
    touchRadius: 42,

    // Tỷ lệ cắt Z-Order 4 hướng (khi quay down đầu gấu bản rộng + tai tròn đè lên mũi yên)
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.34,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -34 },
      up:    { x: 0,   y: -34 },
      left:  { x: -18, y: -30 },
      right: { x: 18,  y: -30 }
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
      down:  { x: 0,   y: -21 },
      up:    { x: 0,   y: -28 },
      left:  { x: -25, y: -23 },
      right: { x: 25,  y: -23 }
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
        legFR: { x: -stride * 0.7, y: isWalkB ? -2 : 0 },
        legFF: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNR: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNF: { x: -stride * 0.7, y: isWalkB ? -2 : 0 }
      };
      renderCaveBearPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với 4 chân trụ nặng, bướu vai đồ sộ & thế đứng dựng vả móng 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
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
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderCaveBearPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[CAVE_BEAR_MODEL.id] = CAVE_BEAR_MODEL;
})();



