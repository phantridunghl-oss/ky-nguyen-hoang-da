/**
 * Đường dẫn lưu file: data/models/model_pachy.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #07 (Đợt 2 — Thú Săn Mồi & Thảo Nguyên)
 * Loài: Pachy / Pachycephalosaurus (id: 'pachy') — Hệ Cạn | Tier 1 | Ăn cỏ húc sọ vòm (spd 118)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'light', limbCount 2,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Giải phẫu đặc trưng: Vòm sọ xương kem ngà khổng lồ (#f5dfb8) bóng loáng đỉnh vòm + vành gai xương
 *   quanh gáy (+15% tỷ lệ điểm nhấn; con Đực vòm sọ cao & gai ngoài sắc nhọn), thân 2 chân mập chắc
 *   nâu đất ấm (#c48f5a) có sọc lưng, đuôi dày cứng giữ thăng bằng 3 đốt & chân móng guốc khỏe.
 * - Chuyển động sinh học: 2 chân đi vòng cung bám đất (chân xa tối hơn 20%), nhịp thở lồng ngực,
 *   chớp mắt & liếc đầu (glance), sóng đuôi cứng 3 đốt & cổ 1 đốt, đòn Húc sọ 3 pha
 *   (Anticipation -> Strike -> Recoil) chúi ngang đầu kèm nheo mắt & tia va chạm trên trán,
 *   mắt phản quang 1px, hitFlash, KO & xác thú (isCorpse).
 * - Khóa cứng Yên cưỡi vào spineAnchor & Z-Order 4 hướng (down: đầu/vòm sọ đè lên mũi yên).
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
   * Dựng hình giải phẫu Pachycephalosaurus HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderPachyPose(ctx, dir, pose, pal, shading) {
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
    const domeTones = {
      base: pal.accent || '#f5dfb8',
      midShadow: pal.accentDark || farColor(pal.accent || '#f5dfb8', 0.18),
      deep: pal.accentDark || '#b5986e',
      rimHighlight: pal.accentLight || '#fff7e6',
      farBase: farColor(pal.accent || '#f5dfb8', 0.20),
      farMidShadow: farColor(pal.accentDark || '#b5986e', 0.20),
      farRim: farColor(pal.accentLight || '#fff7e6', 0.20)
    };

    const stripe = pal.deep;
    const hoof = '#4a382b';
    const hoofFar = farColor(hoof, 0.20);
    const isMale = pal.gender === 'male';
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
    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    const drawElemHideFlecks = (bx, by, bw) => {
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
      // Đuôi dày nằm ngang bên trái
      drawVRect(ctx, 4, 29 + bY, 10, 5, hideTones, { far: true });

      // Chân sau xa (tối 20%) duỗi ngang sát đất
      drawVRect(ctx, 15, 35, 9, 4, hideTones, { far: true, noRim: true });
      px(ctx, 22, 37, 4, 2, hoofFar);
      drawVRect(ctx, 12, 33, 6, 4, hideTones, { far: true });

      // Thân ăn cỏ chắc nịch nằm nghiêng 3 sắc độ
      drawVEllipse(ctx, 21, 29 + bY, 9, 6, hideTones);
      px(ctx, 16, 24 + bY, 3, 4, stripe);
      px(ctx, 22, 24 + bY, 3, 4, stripe);
      drawVRect(ctx, 15, 31 + bY, 13, 4, bellyTones, { noRim: true });
      drawElemHideFlecks(14, 23 + bY, 14);

      // Tay trước nhỏ buông lơi
      drawVRect(ctx, 26, 33 + bY, 4, 2, hideTones, { deepUnder: true });

      // Đầu & Vòm sọ xương lớn gục xuống đất bên phải
      drawVRect(ctx, 29, 25, 13, 9, hideTones);
      drawVRect(ctx, 32, 32, 9, 2, bellyTones, { noRim: true });
      // Vòm sọ kem ngà lớn nổi bật
      drawVRect(ctx, 31, 21, 11, 6, domeTones);
      px(ctx, 33, 21, 7, 2, domeTones.rimHighlight);
      px(ctx, 31, 26, 10, 1, domeTones.midShadow);
      if (isMale) {
        px(ctx, 29, 22, 2, 2, domeTones.midShadow);
        px(ctx, 30, 24, 2, 2, domeTones.base);
      }

      // Mắt nhắm hình > rõ nét
      px(ctx, 34, 28, 2, 1, '#12141c');
      px(ctx, 36, 29, 1, 1, '#12141c');
      px(ctx, 34, 30, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legFar.y);
      const legRY = Math.round(legNear.y);
      const ramDrop = Math.round(str * 5.0 - ant * 1.6 - rec * 1.0);
      const tailSway = Math.round(t1.dx * 0.9);
      const gx = Math.round(glanceX * 1.2);
      const gy = Math.round(glanceY * 0.7);

      // Đuôi dày nhô nhẹ sau hông (tối 20% tách chiều sâu)
      drawVRect(ctx, 21 + tailSway, 16 + bobY, 6, 6, hideTones, { far: true });

      // Hai chân sau cơ bắp vững chãi (móng guốc tối)
      drawVRect(ctx, 14, 30 + bobY + legLY, 6, 10, hideTones, { far: true });
      drawVRect(ctx, 13, 39 + bobY + legLY, 8, 3, hideTones);
      px(ctx, 14, 41 + bobY + legLY, 6, 2, hoof);

      drawVRect(ctx, 28, 30 + bobY + legRY, 6, 10, hideTones, { far: true });
      drawVRect(ctx, 27, 39 + bobY + legRY, 8, 3, hideTones);
      px(ctx, 28, 41 + bobY + legRY, 6, 2, hoof);

      // Thân tròn chắc khỏe 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 26 + bobY, 11, 7, hideTones);
      drawVEllipse(ctx, 24, 29 + bobY, 7, 4, bellyTones, { noRim: true });
      drawElemHideFlecks(15, 20 + bobY, 18);

      // Hai tay trước nhỏ gọn ép thân
      drawVRect(ctx, 11, 25 + bobY, 3, 5, hideTones, { far: true });
      drawVRect(ctx, 34, 25 + bobY, 3, 5, hideTones, { far: true });

      // Đầu & Vòm sọ xương (liếc đầu sinh học, đè lên mũi yên khi quay down!)
      const hx = 24 + gx + Math.round(n0.dx * 0.35);
      const hy = 15 + bobY + ramDrop + gy + Math.round(n0.dy * 0.35);
      drawVRect(ctx, hx - 8, hy - 4, 16, 10, hideTones);
      drawVRect(ctx, hx - 5, hy + 2, 10, 4, bellyTones, { noRim: true });

      // VÒM SỌ XƯƠNG KHỔNG LỒ (+15% điểm nhấn — khi húc gần như phủ kín mặt trước!)
      const domeH = isMale ? 8 : 7;
      drawVEllipse(ctx, hx, hy - 3 - Math.round(domeH * 0.35), 9, Math.max(4, Math.round(domeH * 0.6)), domeTones);
      px(ctx, hx - 6, hy - 4 - domeH, 12, 2, domeTones.rimHighlight);
      px(ctx, hx - 8, hy - 4, 16, 2, domeTones.midShadow);
      // Vành gai xương 2 bên rìa sọ
      drawVRect(ctx, hx - 11, hy - 6, 3, 3, domeTones, { far: true });
      drawVRect(ctx, hx + 8, hy - 6, 3, 3, domeTones, { far: true });
      if (isMale) {
        px(ctx, hx - 12, hy - 8, 3, 2, domeTones.rimHighlight);
        px(ctx, hx + 9, hy - 8, 3, 2, domeTones.rimHighlight);
      }

      // Mắt hiền nhưng kiên nghị (nheo lại khi lao đầu húc) + đốm sáng phản quang 1px
      if (isBlink || (isAtk && str > 0.2)) {
        px(ctx, hx - 7, hy, 3, 1, pal.eye);
        px(ctx, hx + 4, hy, 3, 1, pal.eye);
      } else {
        const pOff = gx > 0 ? 1 : 0;
        px(ctx, hx - 7, hy - 1, 3, 3, pal.eyeWhite);
        px(ctx, hx - 6 + pOff, hy, 2, 2, pal.eye);
        px(ctx, hx - 7, hy - 1, 1, 1, '#ffffff');

        px(ctx, hx + 4, hy - 1, 3, 3, pal.eyeWhite);
        px(ctx, hx + 4 + pOff, hy, 2, 2, pal.eye);
        px(ctx, hx + 6, hy - 1, 1, 1, '#ffffff');
      }

      // Mõm ăn cỏ ngắn & vệt sáng lực húc đỉnh trán khi Strike
      px(ctx, hx - 3, hy + 3, 6, 3, hideTones.midShadow);
      if (isAtk && str > 0.35) {
        px(ctx, hx - 2, hy - 6 - domeH, 4, 2, '#ffffff');
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legFar.y);
      const legRY = Math.round(legNear.y);
      const w0 = Math.round(t0.dx * 0.5);
      const w1 = Math.round(t1.dx * 0.9);
      const w2 = Math.round(t2.dx * 1.25);

      // Hai chân sau
      drawVRect(ctx, 14, 30 + bobY + legLY, 6, 10, hideTones, { far: true });
      drawVRect(ctx, 13, 39 + bobY + legLY, 8, 3, hideTones, { far: true });
      drawVRect(ctx, 28, 30 + bobY + legRY, 6, 10, hideTones);
      drawVRect(ctx, 27, 39 + bobY + legRY, 8, 3, hideTones);

      // Thân sau chắc nịch có sọc ngang đất đậm
      drawVEllipse(ctx, 24, 25 + bobY, 11, 8, hideTones);
      px(ctx, 15, 22 + bobY, 18, 2, stripe);
      px(ctx, 15, 27 + bobY, 18, 2, stripe);
      drawElemHideFlecks(16, 18 + bobY, 16);

      // Đỉnh vòm sọ & hàng gai xương sau gáy
      const domeY = Math.round(6 + str * 3.0 - ant * 1.0) + bobY;
      const hx = 24 + Math.round(glanceX * 1.0);
      drawVEllipse(ctx, hx, domeY + 4, 8, 5, domeTones);
      px(ctx, hx - 6, domeY - 1, 12, 2, domeTones.rimHighlight);
      px(ctx, hx - 8, domeY + 8, 16, 2, domeTones.midShadow);
      drawVRect(ctx, hx - 10, domeY + 6, 3, 3, domeTones);
      drawVRect(ctx, hx + 7, domeY + 6, 3, 3, domeTones);
      if (isMale) {
        px(ctx, hx - 5, domeY + 9, 2, 2, domeTones.rimHighlight);
        px(ctx, hx - 1, domeY + 9, 2, 2, domeTones.rimHighlight);
        px(ctx, hx + 3, domeY + 9, 2, 2, domeTones.rimHighlight);
      }

      // Đuôi dày cứng 3 đốt lệch pha phía dưới
      drawVRect(ctx, 19 + w0, 29 + bobY, 10, 7, hideTones);
      drawVRect(ctx, 20 + w1, 35 + bobY, 8, 5, hideTones, { deepUnder: true });
      px(ctx, 22 + w2, 39 + bobY, 4, 4, stripe);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Đòn Húc Sọ 3 pha: Lấy đà (rụt đầu nâng đuôi) -> Bùng lực (chúi ngang lao thẳng) -> Giật hồi
    const atkX = Math.round(str * 5.0 - ant * 2.5 - rec * 1.4);
    const atkY = Math.round(str * 6.5 - ant * 1.5 - rec * 0.8);
    const tailAtkLift = Math.round(-ant * 2.4 - str * 2.6 + rec * 1.0);

    // 4.1 CHÂN SAU PHÍA XA (tối hơn 20% bằng far: true — bước đi vòng cung bám đất!)
    const fx = Math.round(16 + legFar.x);
    const fy = Math.round(33 + legFar.y + bobY);
    drawVRect(ctx, fx + 1, 28 + bobY + Math.round(legFar.y * 0.4), 6, 6, hideTones, { far: true });
    drawVRect(ctx, fx, fy, 4, 7, hideTones, { far: true, noRim: true });
    drawVRect(ctx, fx - 1, fy + 6, 7, 2, hideTones, { far: true });
    px(ctx, fx + 4, fy + 7, 3, 2, hoofFar);

    // 4.2 ĐUÔI DÀY THẲNG CỨNG 3 ĐỐT LỆCH PHA BÊN TRÁI (giữ thăng bằng khi lao húc)
    const ty0 = Math.round(t0.dy * 0.45 + tailAtkLift * 0.35);
    const ty1 = Math.round(t1.dy * 0.75 + tailAtkLift * 0.65);
    const ty2 = Math.round(t2.dy * 1.05 + tailAtkLift * 0.95);
    drawVRect(ctx, 7, 21 + bobY + ty0, 9, 6, hideTones);
    px(ctx, 6, 25 + bobY + ty1, 8, 2, stripe);
    drawVRect(ctx, 2, 23 + bobY + ty2, 8, 4, hideTones, { deepUnder: true });

    // 4.3 THÂN ĂN CỎ CHẮC NỊCH 3 SẮC ĐỘ THỂ TÍCH
    drawVEllipse(ctx, 21, 25 + bobY, 9, 7, hideTones);
    px(ctx, 17, 19 + bobY, 3, 6, stripe);
    px(ctx, 23, 19 + bobY, 3, 6, stripe);
    drawVRect(ctx, 17, 28 + bobY, 12, 4, bellyTones, { noRim: true });
    drawElemHideFlecks(14, 19 + bobY, 14);

    // 4.4 CHÂN TRƯỚC PHÍA GẦN (đùi to khỏe + móng guốc)
    const nx = Math.round(19 + legNear.x);
    const ny = Math.round(32 + legNear.y + bobY);
    drawVEllipse(ctx, Math.round(21 + legNear.x * 0.5), 29 + bobY + Math.round(legNear.y * 0.35), 4, 4, hideTones);
    drawVRect(ctx, nx, ny, 5, 8, hideTones);
    drawVRect(ctx, nx, ny + 7, 7, 2, hideTones);
    px(ctx, nx + 5, ny + 7, 3, 2, hoof);

    // 4.5 TAY TRƯỚC NHỎ GỌN
    drawVRect(ctx, 27, 26 + bobY, 4, 3, hideTones, { deepUnder: true });
    px(ctx, 30, 27 + bobY, 3, 2, hideTones.base);

    // 4.6 CỔ LỰC LƯỠNG & ĐẦU + VÒM SỌ XƯƠNG KHỔNG LỒ (chúi ngang ra trước khi húc!)
    const n0x = Math.round(atkX * 0.4 + n0.dx * 0.35);
    const n0y = Math.round(atkY * 0.55 + n0.dy * 0.35);
    const hx = 28 + atkX + Math.round(glanceX * 0.8);
    const hy = 11 + bobY + atkY + Math.round(glanceY * 0.6);

    drawVRect(ctx, 26 + n0x, 15 + bobY + n0y, 7, 8, hideTones);
    px(ctx, 28 + n0x, 18 + bobY + n0y, 5, 5, bellyTones.base);
    drawVRect(ctx, hx, hy, 12, 8, hideTones);
    drawVRect(ctx, hx + 5, hy + 6, 7, 2, bellyTones, { noRim: true });

    // VÒM SỌ XƯƠNG KEM NGÀ (+15% điểm nhấn nhận diện tức thì)
    const domeH = isMale ? 7 : 6;
    drawVEllipse(ctx, hx + 5, hy - Math.round(domeH * 0.4), 7, Math.max(3, Math.round(domeH * 0.55)), domeTones);
    px(ctx, hx + 1, hy - domeH, 9, 2, domeTones.rimHighlight);
    px(ctx, hx - 1, hy, 12, 2, domeTones.midShadow);
    // Vành gai xương sau gáy đặc trưng Pachycephalosaurus
    drawVRect(ctx, hx - 3, hy - 2, 3, 3, domeTones, { far: true });
    px(ctx, hx - 2, hy, 3, 2, domeTones.base);
    if (isMale) {
      px(ctx, hx - 4, hy - 4, 3, 2, domeTones.rimHighlight);
      px(ctx, hx - 4, hy - 1, 2, 2, domeTones.rimHighlight);
    }

    // Mắt phản quang 1px (nheo tập trung khi lao đầu húc)
    if (isBlink || (isAtk && str > 0.2)) {
      px(ctx, hx + 5, hy + 3, 3, 1, pal.eye);
    } else {
      const lookOff = glanceX > 0.3 ? 1 : 0;
      px(ctx, hx + 5, hy + 2, 3, 3, pal.eyeWhite);
      px(ctx, hx + 6 + lookOff, hy + 3, 2, 2, pal.eye);
      px(ctx, hx + 5, hy + 2, 1, 1, '#ffffff');
    }

    // Mõm ngắn ăn cỏ & vệt sáng lực húc trước trán khi Strike
    px(ctx, hx + 10, hy + 3, 4, 4, hideTones.midShadow);
    if (isAtk && str > 0.32) {
      px(ctx, hx + 11, hy - 3, 2, 4, '#ffffff');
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

  const PACHY_MODEL = {
    id: 'pachy',
    name: 'Pachy',
    habitat: 'land',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 56,
    displayH: 56,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (rộng hơn thân ~25% để chạm chọn / ghim Ống nhòm mượt)
    touchRadius: 35,

    // Tỷ lệ cắt Z-Order 4 hướng (khi quay down đầu/vòm sọ đè lên mũi yên)
    headOverlayRatio: 0.45,
    tailOverlayRatio: 0.42,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -27 },
      up:    { x: 0,   y: -27 },
      left:  { x: -13, y: -25 },
      right: { x: 13,  y: -25 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -16 },
      up:    { x: 0,  y: -16 },
      left:  { x: -1, y: -16 },
      right: { x: 1,  y: -16 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -16 },
      up:    { x: 0,  y: -16 },
      left:  { x: -1, y: -16 },
      right: { x: 1,  y: -16 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -17 },
      up:    { x: 0,   y: -24 },
      left:  { x: -19, y: -19 },
      right: { x: 19,  y: -19 }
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
        tail2: { dx: isWalkA ? -1.4 : isWalkB ? 1.4 : 0, dy: isBlink ? -0.9 : 0 },
        neck0: { dx: 0, dy: 0 },
        legFar:  { x: isWalkA ? -3 : isWalkB ? 3 : 0,  y: isWalkA ? -2 : 0 },
        legNear: { x: isWalkA ? 3 : isWalkB ? -3 : 0,  y: isWalkB ? -2 : 0 }
      };
      renderPachyPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với vòm sọ bóng loáng, đuôi 3 đốt & đòn húc sọ 3 pha (0% shadowBlur)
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
        legFar: limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderPachyPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[PACHY_MODEL.id] = PACHY_MODEL;
})();



