/**
 * Đường dẫn lưu file: data/models/model_stego.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #09 (Đợt 2 — Thú Săn Mồi & Thảo Nguyên)
 * Loài: Stegosaurus (id: 'stego') — Hệ Cạn | Tier 2+ (Cưỡi Tank Giáp Gai, Cleave Quật Đuôi Gai, spd 86)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'heavy', limbCount 4,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Giải phẫu đặc trưng: Lưng uốn vòm cao (hông sau cao hơn vai trước chuẩn Stegosaurus),
 *   2 hàng vảy giáp hình thoi màu cam rực (#f08a35) xếp so le dọc sống lưng (hàng vảy phía xa tối 20%
 *   tạo chiều sâu 2.5D; con Đực vảy cao nhọn & gai dài hơn), chùm 4 gai đuôi Thagomizer trắng ngà,
 *   thân xanh rêu đậm (#6ba346) 3 sắc độ thể tích, cổ thấp đầu nhỏ ăn cỏ.
 * - Chuyển động sinh học: 4 chân trụ nặng đi chéo vòng cung đầm chắc (chân xa tối hơn 20%),
 *   nhịp thở lồng ngực, chớp mắt & liếc đầu (glance), sóng đuôi gai 3 đốt & cổ 1 đốt lệch pha,
 *   đòn Quật Đuôi Gai Cleave 3 pha (Anticipation -> Strike -> Recoil) kèm vệt chém sắc nét,
 *   mắt hiền phản quang 1px, hitFlash, KO & xác thú (isCorpse).
 * - Khóa cứng Yên cưỡi vào spineAnchor (giữa khe 2 hàng vảy) & Z-Order 4 hướng + muzzleAnchor đồng bộ.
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
   * Dựng hình giải phẫu Stegosaurus HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderStegoPose(ctx, dir, pose, pal, shading) {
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
    const plateBase = pal.accent || '#f08a35';
    const plateTones = {
      base: plateBase,
      midShadow: pal.accentDark || farColor(plateBase, 0.20),
      deep: pal.accentDark || '#a65414',
      rimHighlight: pal.accentLight || '#ffc46b',
      farBase: farColor(plateBase, 0.22),
      farMidShadow: farColor(pal.accentDark || '#a65414', 0.22),
      farRim: farColor(pal.accentLight || '#ffc46b', 0.22)
    };

    const stripe = pal.deep;
    const spike = '#f5eedc';
    const spikeFar = farColor(spike, 0.20);
    const hoof = '#343b2a';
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
      // Đuôi gai Thagomizer nằm ngang bên trái
      drawVRect(ctx, 2, 29 + bY, 10, 4, hideTones, { far: true });
      px(ctx, 3, 25 + bY, 2, 4, spike);
      px(ctx, 6, 25 + bY, 2, 4, spike);
      px(ctx, 3, 33 + bY, 2, 3, spikeFar);

      // 4 chân trụ nặng phía xa (tối 20%) duỗi sát đất
      drawVRect(ctx, 11, 35, 9, 5, hideTones, { far: true, noRim: true });
      px(ctx, 18, 37, 4, 3, hoofFar);
      drawVRect(ctx, 24, 35, 8, 4, hideTones, { far: true, noRim: true });
      px(ctx, 30, 37, 4, 2, hoofFar);

      // Hàng vảy lưng cam hình thoi xòe phía trên thân (hàng xa tối 22% + hàng gần sáng)
      const pH = isMale ? 7 : 5;
      drawVRect(ctx, 14, 21 - pH + bY, 5, pH, plateTones, { far: true });
      drawVRect(ctx, 21, 20 - pH + bY, 5, pH, plateTones, { far: true });
      drawVRect(ctx, 11, 22 - pH + bY, 5, pH, plateTones);
      drawVRect(ctx, 17, 20 - pH + bY, 6, pH + 1, plateTones);
      px(ctx, 19, 20 - pH + bY, 2, 2, plateTones.rimHighlight);
      drawVRect(ctx, 24, 21 - pH + bY, 5, pH, plateTones);

      // Thân vòm lớn nằm nghiêng 3 sắc độ thể tích
      drawVEllipse(ctx, 20, 29 + bY, 11, 7, hideTones);
      drawVRect(ctx, 13, 32 + bY, 15, 4, bellyTones, { noRim: true });
      drawElemHideFlecks(12, 23 + bY, 16);

      // Cổ nhỏ & đầu nhỏ gục xuống đất bên phải
      drawVRect(ctx, 30, 27, 6, 6, hideTones);
      drawVRect(ctx, 35, 28, 9, 6, hideTones);
      drawVRect(ctx, 37, 32, 6, 2, bellyTones, { noRim: true });

      // Mắt nhắm hình > rõ nét
      px(ctx, 38, 29, 2, 1, '#12141c');
      px(ctx, 40, 30, 1, 1, '#12141c');
      px(ctx, 38, 31, 2, 1, '#12141c');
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

      // 2 hàng vảy lưng thoi màu cam xếp so le vươn cao sau lưng (+15% điểm nhấn!)
      const pH = isMale ? 10 : 8;
      drawVRect(ctx, 15, 16 - pH + bobY, 6, pH, plateTones, { far: true });
      px(ctx, 17, 15 - pH + bobY, 2, 3, plateTones.farRim);
      drawVRect(ctx, 27, 16 - pH + bobY, 6, pH, plateTones, { far: true });
      px(ctx, 29, 15 - pH + bobY, 2, 3, plateTones.farRim);
      drawVRect(ctx, 20, 13 - pH + bobY, 8, pH + 2, plateTones);
      px(ctx, 22, 12 - pH + bobY, 4, 3, plateTones.rimHighlight);
      px(ctx, 20, 14 + bobY, 8, 2, plateTones.midShadow);

      // Đuôi gai vung mạnh sang bên phải theo 3 pha Cleave khi tấn công!
      if (isAtk && (str > 0.15 || ant > 0.25)) {
        const swingOut = Math.round(str * 4 - ant * 2);
        drawVRect(ctx, 33 + swingOut, 22 + bobY, 10, 6, hideTones);
        px(ctx, 37 + swingOut, 17 + bobY, 3, 6, spike);
        px(ctx, 41 + swingOut, 19 + bobY, 3, 6, spike);
        px(ctx, 39 + swingOut, 27 + bobY, 3, 5, spike);
        if (str > 0.30) {
          px(ctx, 44 + swingOut, 18 + bobY, 2, 10, '#ffffff');
        }
      }

      // Hai chân sau cao hơn ở phía xa (tối hơn 20%)
      drawVRect(ctx, 11, 27 + bobY + rearLY, 6, 13, hideTones, { far: true, noRim: true });
      drawVRect(ctx, 31, 27 + bobY + rearRY, 6, 13, hideTones, { far: true, noRim: true });

      // Thân vòm dày chắc khỏe 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 25 + bobY, 12, 9, hideTones);
      drawVEllipse(ctx, 24, 29 + bobY, 7, 4, bellyTones, { noRim: true });
      drawElemHideFlecks(14, 17 + bobY, 20);

      // Hai chân trước thấp chắc chắn bám đất vòng cung
      drawVRect(ctx, 12, 29 + bobY + legLY, 6, 11, hideTones);
      px(ctx, 12, 39 + bobY + legLY, 6, 3, hoof);
      drawVRect(ctx, 30, 29 + bobY + legRY, 6, 11, hideTones);
      px(ctx, 30, 39 + bobY + legRY, 6, 3, hoof);

      // Đầu nhỏ đặt thấp đặc trưng Stegosaurus (liếc đầu sinh học, đè lên mũi yên khi quay down!)
      const hx = 24 + gx + Math.round(n0.dx * 0.35);
      const hy = 27 + bobY + gy + Math.round(n0.dy * 0.35);
      drawVRect(ctx, hx - 5, hy - 5, 10, 10, hideTones);
      px(ctx, hx - 3, hy + 2, 6, 4, hideTones.midShadow); // Mỏ nhỏ ăn cỏ

      // Mắt hiền + đốm sáng phản quang 1px
      if (isBlink) {
        px(ctx, hx - 4, hy - 1, 2, 1, pal.eye);
        px(ctx, hx + 2, hy - 1, 2, 1, pal.eye);
      } else {
        px(ctx, hx - 4, hy - 2, 2, 2, pal.eyeWhite);
        px(ctx, hx - 3, hy - 2, 1, 2, pal.eye);
        px(ctx, hx - 4, hy - 2, 1, 1, '#ffffff');

        px(ctx, hx + 2, hy - 2, 2, 2, pal.eyeWhite);
        px(ctx, hx + 2, hy - 2, 1, 2, pal.eye);
        px(ctx, hx + 3, hy - 2, 1, 1, '#ffffff');
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legNR.y);
      const legRY = Math.round(legFR.y);
      // Quất đuôi gai ngang 3 pha (Anticipation kéo sang trái -> Strike quất mạnh sang phải -> Recoil)
      const atkSwing = Math.round(str * 8.5 - ant * 4.5 - rec * 2.0);
      const w0 = Math.round(t0.dx * 0.45 + atkSwing * 0.35);
      const w1 = Math.round(t1.dx * 0.85 + atkSwing * 0.72);
      const w2 = Math.round(t2.dx * 1.25 + atkSwing);

      // Hai chân sau trụ to
      drawVRect(ctx, 12, 27 + bobY + legLY, 7, 14, hideTones, { far: true });
      px(ctx, 12, 40 + bobY + legLY, 7, 3, hoof);
      drawVRect(ctx, 29, 27 + bobY + legRY, 7, 14, hideTones);
      px(ctx, 29, 40 + bobY + legRY, 7, 3, hoof);

      // Thân sau vòm rộng 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 24 + bobY, 12, 9, hideTones);
      drawElemHideFlecks(14, 16 + bobY, 20);

      // 2 hàng vảy giáp cam chạy dọc sống lưng cực rõ
      drawVRect(ctx, 18, 8 + bobY, 4, 22, plateTones);
      drawVRect(ctx, 26, 10 + bobY, 4, 20, plateTones);
      px(ctx, 19, 8 + bobY, 2, 18, plateTones.rimHighlight);
      px(ctx, 27, 10 + bobY, 2, 16, plateTones.rimHighlight);
      px(ctx, 22, 12 + bobY, 4, 18, plateTones.midShadow);

      // Đuôi dài 3 đốt + CHÙM 4 GAI THAGOMIZER phía dưới (quật ngang mạnh khi Strike!)
      drawVRect(ctx, 20 + w0, 30 + bobY, 8, 8, hideTones);
      drawVRect(ctx, 21 + w1, 36 + bobY, 6, 7, hideTones, { deepUnder: true });
      // 4 gai trắng ngà xòe 2 bên chóp đuôi
      px(ctx, 16 + w2, 37 + bobY, 5, 2, spike);
      px(ctx, 17 + w2, 40 + bobY, 5, 2, spike);
      px(ctx, 27 + w2, 37 + bobY, 5, 2, spike);
      px(ctx, 26 + w2, 40 + bobY, 5, 2, spike);
      if (isAtk && str > 0.30) {
        px(ctx, 32 + w2, 36 + bobY, 2, 7, '#ffffff');
      }
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Đòn Quật Đuôi Gai 3 pha: Anticipation (hạ đuôi nén lực) -> Strike (vung vút lên cao quất mạnh) -> Recoil
    const tailAtkLift = Math.round(ant * 3.2 - str * 8.5 + rec * 2.2);

    // 4.1 CẶP CHÂN TRỤ PHÍA XA (tối hơn 20% bằng far: true — chân sau cao, chân trước thấp)
    const frX = Math.round(14 + legFR.x);
    const frY = Math.round(26 + legFR.y + bobY);
    drawVRect(ctx, frX, frY, 6, 14, hideTones, { far: true });
    px(ctx, frX, frY + 13, 7, 3, hoofFar);

    const ffX = Math.round(28 + legFF.x);
    const ffY = Math.round(29 + legFF.y + bobY);
    drawVRect(ctx, ffX, ffY, 5, 11, hideTones, { far: true });
    px(ctx, ffX, ffY + 10, 6, 3, hoofFar);

    // 4.2 2 HÀNG VẢY GIÁP HÌNH THOI MÀU CAM DỰNG CAO DỌC LƯNG (+15% điểm nhấn!)
    const pBoost = isMale ? 2 : 0;
    // Hàng vảy phía xa (tối hơn 22% tạo chiều sâu 2 hàng so le 2.5D)
    drawVRect(ctx, 14, 11 - pBoost + bobY, 5, 7 + pBoost, plateTones, { far: true });
    drawVRect(ctx, 21, 9 - pBoost + bobY, 6, 8 + pBoost, plateTones, { far: true });
    drawVRect(ctx, 28, 12 - pBoost + bobY, 5, 6 + pBoost, plateTones, { far: true });

    // Hàng vảy phía gần (sáng rực sắc nét hình thoi!)
    drawVRect(ctx, 11, 13 - pBoost + bobY, 5, 7 + pBoost, plateTones);
    px(ctx, 12, 12 - pBoost + bobY, 3, 2, plateTones.rimHighlight);
    // Vảy đỉnh vòm lưng (lớn nhất)
    drawVRect(ctx, 17, 9 - pBoost + bobY, 7, 9 + pBoost, plateTones);
    px(ctx, 19, 7 - pBoost + bobY, 3, 3, plateTones.rimHighlight);
    // Vảy vai giữa
    drawVRect(ctx, 25, 11 - pBoost + bobY, 6, 8 + pBoost, plateTones);
    px(ctx, 27, 10 - pBoost + bobY, 2, 3, plateTones.rimHighlight);
    // Vảy cổ
    drawVRect(ctx, 32, 16 + bobY, 4, 5, plateTones);

    // 4.3 ĐUÔI DÀY 3 ĐỐT LỆCH PHA + CHÙM 4 GAI THAGOMIZER (+15% vũ khí — vung cao quất mạnh khi Strike!)
    const ty0 = Math.round(t0.dy * 0.45 + tailAtkLift * 0.40);
    const ty1 = Math.round(t1.dy * 0.75 + tailAtkLift * 0.75);
    const ty2 = Math.round(t2.dy * 1.10 + tailAtkLift * 1.05);
    drawVRect(ctx, 7, 21 + bobY + ty0, 8, 7, hideTones);
    drawVRect(ctx, 2, 23 + bobY + ty1, 10, 5, hideTones, { deepUnder: true });
    // 4 gai xương trắng ngà sắc nhọn ở chóp đuôi
    const spLen = isMale ? 6 : 5;
    px(ctx, 2, 23 - spLen + bobY + ty2, 2, spLen, spike);
    px(ctx, 5, 22 - spLen + bobY + ty1, 2, spLen, spike);
    px(ctx, 1, 24 + bobY + ty2, 3, 2, spikeFar);
    px(ctx, 4, 27 + bobY + ty2, 2, 4, spike);
    if (isAtk && str > 0.30) {
      px(ctx, 0, 14 + bobY + ty2, 2, 10, '#ffffff');
      px(ctx, 3, 13 + bobY + ty2, 4, 2, '#ffffff');
    }

    // 4.4 THÂN VÒM CAO ĐẶC TRƯNG 3 SẮC ĐỘ (hông cao dốc xuống vai trước)
    drawVEllipse(ctx, 22, 24 + bobY, 11, 8, hideTones);
    px(ctx, 16, 19 + bobY, 3, 6, stripe);
    px(ctx, 23, 19 + bobY, 3, 6, stripe);
    drawVRect(ctx, 15, 29 + bobY, 15, 4, bellyTones, { noRim: true });
    drawElemHideFlecks(14, 17 + bobY, 17);

    // 4.5 CHÂN SAU BÊN GẦN (cao khỏe)
    const nrX = Math.round(13 + legNR.x);
    const nrY = Math.round(23 + legNR.y + bobY);
    drawVRect(ctx, nrX, nrY, 7, 17, hideTones);
    px(ctx, nrX + 1, nrY + 1, 3, 9, hideTones.rimHighlight);
    px(ctx, nrX, nrY + 16, 8, 3, hoof);

    // 4.6 CHÂN TRƯỚC BÊN GẦN (ngắn hơn chân sau — chuẩn dáng Stegosaurus!)
    const nfX = Math.round(26 + legNF.x);
    const nfY = Math.round(27 + legNF.y + bobY);
    drawVRect(ctx, nfX, nfY, 6, 13, hideTones);
    px(ctx, nfX + 1, nfY + 1, 3, 7, hideTones.rimHighlight);
    px(ctx, nfX, nfY + 12, 7, 3, hoof);

    // 4.7 CỔ THẤP & ĐẦU NHỎ ĐẶC TRƯNG Ở BÊN PHẢI (liếc đầu + mắt phản quang 1px)
    const hx = 37 + Math.round(n0.dx * 0.35 + glanceX * 0.7);
    const hy = 21 + bobY + Math.round(n0.dy * 0.35 + glanceY * 0.6);
    drawVRect(ctx, 32 + Math.round(n0.dx * 0.2), 21 + bobY + Math.round(n0.dy * 0.2), 6, 7, hideTones);
    px(ctx, 33 + Math.round(n0.dx * 0.2), 25 + bobY + Math.round(n0.dy * 0.2), 5, 3, bellyTones.base);

    drawVRect(ctx, hx, hy, 9, 6, hideTones);
    px(ctx, hx + 6, hy + 3, 3, 3, hideTones.midShadow); // Mỏ nhỏ ăn cỏ

    if (isBlink) {
      px(ctx, hx + 3, hy + 2, 2, 1, pal.eye);
    } else {
      px(ctx, hx + 3, hy + 1, 2, 2, pal.eyeWhite);
      px(ctx, hx + 4, hy + 1, 1, 2, pal.eye);
      px(ctx, hx + 3, hy + 1, 1, 1, '#ffffff');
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

  const STEGO_MODEL = {
    id: 'stego',
    name: 'Stegosaurus',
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

    // Tỷ lệ cắt Z-Order 4 hướng (down: đầu thấp đè mũi yên; up: đuôi gai đè lưng người cưỡi)
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.46,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor & muzzleAnchor)
    headAnchor: {
      down:  { x: 0,   y: -25 },
      up:    { x: 0,   y: -30 },
      left:  { x: -22, y: -23 },
      right: { x: 22,  y: -23 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 1,  y: -27 },
      right: { x: -1, y: -27 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -27 },
      up:    { x: 0,  y: -27 },
      left:  { x: 1,  y: -27 },
      right: { x: -1, y: -27 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -18 },
      up:    { x: 0,   y: -27 },
      left:  { x: -27, y: -19 },
      right: { x: 27,  y: -19 }
    },
    muzzleAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -28 },
      left:  { x: -28, y: -19 },
      right: { x: 28,  y: -19 }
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
        tail0: { dx: isWalkA ? -0.8 : isWalkB ? 0.8 : 0, dy: isWalkA ? 0.5 : isWalkB ? -0.5 : 0 },
        tail1: { dx: isWalkA ? -1.4 : isWalkB ? 1.4 : 0, dy: isWalkA ? 0.9 : isWalkB ? -0.9 : 0 },
        tail2: { dx: isWalkA ? -2.0 : isWalkB ? 2.0 : 0, dy: isWalkA ? 1.2 : isWalkB ? -1.2 : 0 },
        neck0: { dx: 0, dy: 0 },
        legFR: { x: -stride * 0.7, y: isWalkB ? -2 : 0 },
        legFF: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNR: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNF: { x: -stride * 0.7, y: isWalkB ? -2 : 0 }
      };
      renderStegoPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với 2 hàng vảy so le 2.5D, đuôi gai 3 đốt & 4 chân trụ nặng (0% shadowBlur)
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
      renderStegoPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[STEGO_MODEL.id] = STEGO_MODEL;
})();



