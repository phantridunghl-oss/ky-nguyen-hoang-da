/**
 * Đường dẫn lưu file: data/models/model_parasaur.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #08 (Đợt 2 — Thú Săn Mồi & Thảo Nguyên)
 * Loài: Parasaurolophus (id: 'parasaur') — Hệ Cạn | Tier 2 (Cưỡi được, spd 126) | Ăn cỏ Mỏ Vịt
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'medium', limbCount 4,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Giải phẫu đặc trưng: Mào ống cộng hưởng vàng hổ phách (#f0b84d) vuốt dài về sau (+15% điểm nhấn;
 *   con Đực mào dài cong rực rỡ có đầu mút sáng), mõm mỏ vịt (Hadrosaur) bo tròn trên cổ cong chữ S 2 đốt,
 *   thân xanh lục dịu (#6ba882) 3 sắc độ thể tích có dải sọc hổ phách sống lưng & đuôi bản lớn 3 đốt.
 * - Chuyển động sinh học: 4 chân bán đứng đi chéo vòng cung bám đất (chân phía xa tối hơn 20%),
 *   nhịp thở lồng ngực, chớp mắt & liếc đầu (glance), sóng cổ 2 đốt & đuôi bản lớn 3 đốt lệch pha,
 *   đòn Quất đuôi / Rống cộng hưởng 3 pha (Anticipation -> Strike -> Recoil) kèm tia sóng âm quanh mào,
 *   mắt hiền phản quang 1px, hitFlash, KO & xác thú (isCorpse).
 * - Khóa cứng Yên cưỡi vào spineAnchor & Z-Order 4 hướng (down: đầu/mào/cổ đè lên mũi yên).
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
   * Dựng hình giải phẫu Parasaurolophus HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderParasaurPose(ctx, dir, pose, pal, shading) {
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

    const skinTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const bellyTones = makeTones(pal.belly, 0.20);
    const crestBase = pal.accent || '#f0b84d';
    const crestTones = {
      base: crestBase,
      midShadow: pal.accentDark || farColor(crestBase, 0.18),
      deep: pal.accentDark || '#a87822',
      rimHighlight: pal.accentLight || '#ffe08a',
      farBase: farColor(crestBase, 0.20),
      farMidShadow: farColor(pal.accentDark || '#a87822', 0.20),
      farRim: farColor(pal.accentLight || '#ffe08a', 0.20)
    };

    const skinDeep = pal.deep;
    const hoof = '#3e352d';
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
    const n1 = pose.neck1 || { dx: 0, dy: 0 };
    const legFR = pose.legFR || { x: 0, y: 0 }; // Chân sau xa
    const legFF = pose.legFF || { x: 0, y: 0 }; // Chân trước xa
    const legNR = pose.legNR || { x: 0, y: 0 }; // Chân sau gần
    const legNF = pose.legNF || { x: 0, y: 0 }; // Chân trước gần

    const drawElemSkinFlecks = (bx, by, bw) => {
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
      // Đuôi bản dày nằm ngang bên trái
      drawVRect(ctx, 2, 29 + bY, 11, 5, skinTones, { far: true });
      px(ctx, 6, 28 + bY, 5, 2, crestTones.farBase);

      // Cặp chân xa (tối 20%) duỗi ngang sát đất
      drawVRect(ctx, 13, 35, 10, 4, skinTones, { far: true, noRim: true });
      px(ctx, 21, 37, 4, 2, hoofFar);
      drawVRect(ctx, 25, 34, 7, 3, skinTones, { far: true, noRim: true });
      px(ctx, 30, 36, 3, 2, hoofFar);

      // Thân Tier 2 dài chắc nằm nghiêng 3 sắc độ + sọc hổ phách lưng
      drawVEllipse(ctx, 20, 29 + bY, 10, 6, skinTones);
      drawVRect(ctx, 15, 23 + bY, 10, 3, crestTones);
      drawVRect(ctx, 14, 31 + bY, 14, 4, bellyTones, { noRim: true });
      drawElemSkinFlecks(13, 23 + bY, 15);

      // Cổ & đầu mỏ vịt gục xuống đất bên phải
      drawVRect(ctx, 28, 25 + bY, 7, 7, skinTones);
      drawVRect(ctx, 32, 26, 12, 7, skinTones);
      px(ctx, 39, 28, 5, 4, skinTones.rimHighlight); // Mỏ vịt
      drawVRect(ctx, 33, 31, 10, 2, bellyTones, { noRim: true });

      // Mào ống cộng hưởng dài vuốt ngược về trái
      const cLen = isMale ? 11 : 8;
      drawVRect(ctx, 34 - cLen, 22, cLen, 4, crestTones);
      px(ctx, 35 - cLen, 22, Math.max(2, cLen - 2), 2, crestTones.rimHighlight);

      // Mắt nhắm hình > rõ nét
      px(ctx, 35, 28, 2, 1, '#12141c');
      px(ctx, 37, 29, 1, 1, '#12141c');
      px(ctx, 35, 30, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legFR.y);
      const legRY = Math.round(legNR.y);
      const frontLY = Math.round(legNF.y * 0.6);
      const frontRY = Math.round(legFF.y * 0.6);
      const atkPush = Math.round(str * 4.0 - ant * 1.8 - rec * 0.9);
      const gx = Math.round(glanceX * 1.3);
      const gy = Math.round(glanceY * 0.8);

      // Hai chân sau khỏe (tối 20% phía sau)
      drawVRect(ctx, 14, 29 + bobY + legLY, 6, 11, skinTones, { far: true });
      drawVRect(ctx, 13, 39 + bobY + legLY, 8, 3, skinTones);
      px(ctx, 14, 41 + bobY + legLY, 6, 2, hoof);

      drawVRect(ctx, 28, 29 + bobY + legRY, 6, 11, skinTones, { far: true });
      drawVRect(ctx, 27, 39 + bobY + legRY, 8, 3, skinTones);
      px(ctx, 28, 41 + bobY + legRY, 6, 2, hoof);

      // Thân Tier 2 bầu đầy chắc khỏe 3 sắc độ thể tích
      drawVEllipse(ctx, 24, 26 + bobY, 11, 8, skinTones);
      drawVEllipse(ctx, 24, 28 + bobY, 7, 5, bellyTones, { noRim: true });
      drawElemSkinFlecks(15, 19 + bobY, 18);

      // Hai chân trước mảnh hơn đặt trước ngực
      drawVRect(ctx, 11, 25 + bobY + frontLY, 4, 9, skinTones, { deepUnder: true });
      px(ctx, 11, 33 + bobY + frontLY, 4, 2, hoof);
      drawVRect(ctx, 33, 25 + bobY + frontRY, 4, 9, skinTones, { deepUnder: true });
      px(ctx, 33, 33 + bobY + frontRY, 4, 2, hoof);

      // Cổ cao thanh thoát 2 đốt, Đầu mỏ vịt & Mào ống vươn cao (đè lên mũi yên khi quay down!)
      const hx = 24 + gx + Math.round(n1.dx * 0.4);
      const hy = 12 + bobY + atkPush + gy + Math.round(n1.dy * 0.4);

      // Mào ống cộng hưởng vươn cao sau đỉnh đầu
      const crestH = isMale ? 8 : 6;
      drawVRect(ctx, hx - 3, hy - 3 - crestH, 6, crestH, crestTones);
      px(ctx, hx - 2, hy - 4 - crestH, 4, Math.max(2, crestH - 1), crestTones.rimHighlight);

      // Cổ & Đầu
      drawVRect(ctx, hx - 5, hy + 1, 10, 9, skinTones);
      px(ctx, hx - 3, hy + 3, 6, 7, bellyTones.base);
      drawVRect(ctx, hx - 7, hy - 4, 14, 9, skinTones);

      // Mắt hiền hòa + đốm sáng phản quang 1px
      if (isBlink) {
        px(ctx, hx - 6, hy, 3, 1, pal.eye);
        px(ctx, hx + 3, hy, 3, 1, pal.eye);
      } else {
        const pOff = gx > 0 ? 1 : 0;
        px(ctx, hx - 6, hy - 1, 3, 3, pal.eyeWhite);
        px(ctx, hx - 5 + pOff, hy, 2, 2, pal.eye);
        px(ctx, hx - 6, hy - 1, 1, 1, '#ffffff');

        px(ctx, hx + 3, hy - 1, 3, 3, pal.eyeWhite);
        px(ctx, hx + 3 + pOff, hy, 2, 2, pal.eye);
        px(ctx, hx + 5, hy - 1, 1, 1, '#ffffff');
      }

      // Mỏ vịt loe tròn phía trước (+15% đặc trưng Hadrosaur)
      drawVRect(ctx, hx - 5, hy + 3, 10, 5, skinTones);
      px(ctx, hx - 4, hy + 3, 8, 2, skinTones.rimHighlight);
      px(ctx, hx - 4, hy + 7, 8, 2, skinTones.midShadow);

      // Vệt sóng âm vàng rực quanh đỉnh mào khi rống/tấn công ở pha Strike
      if (isAtk && str > 0.25) {
        px(ctx, hx - 7, hy - 8, 2, 3, crestTones.rimHighlight);
        px(ctx, hx + 5, hy - 8, 2, 3, crestTones.rimHighlight);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY);
      const legLY = Math.round(legNR.y);
      const legRY = Math.round(legFR.y);
      const whip = Math.round(str * 3.5 - ant * 2.0);
      const w0 = Math.round(t0.dx * 0.55 + whip * 0.35);
      const w1 = Math.round(t1.dx * 0.95 + whip * 0.70);
      const w2 = Math.round(t2.dx * 1.35 + whip);

      // Hai chân sau
      drawVRect(ctx, 14, 29 + bobY + legLY, 6, 11, skinTones, { far: true });
      drawVRect(ctx, 13, 39 + bobY + legLY, 8, 3, skinTones, { far: true });
      drawVRect(ctx, 28, 29 + bobY + legRY, 6, 11, skinTones);
      drawVRect(ctx, 27, 39 + bobY + legRY, 8, 3, skinTones);

      // Thân sau & dải sọc vàng hổ phách sống lưng nổi bật
      drawVEllipse(ctx, 24, 25 + bobY, 11, 8, skinTones);
      drawVRect(ctx, 21, 18 + bobY, 6, 14, crestTones);
      px(ctx, 22, 18 + bobY, 4, 12, crestTones.rimHighlight);
      drawElemSkinFlecks(15, 19 + bobY, 18);

      // Cổ & Đầu sau + Mào ống dài vuốt ngược về phía người xem
      const hx = 24 + Math.round(glanceX * 1.0);
      const hy = 13 + bobY + Math.round(n1.dy * 0.4);
      drawVRect(ctx, hx - 5, hy - 4, 10, 10, skinTones);

      const crestH = isMale ? 10 : 8;
      drawVRect(ctx, hx - 3, hy - 7, 6, crestH, crestTones);
      px(ctx, hx - 2, hy - 8, 4, Math.max(2, crestH - 1), crestTones.rimHighlight);

      // Đuôi bản lớn 3 đốt lệch pha vuốt xuống dưới
      drawVRect(ctx, 19 + w0, 30 + bobY, 10, 7, skinTones);
      px(ctx, 22 + w1, 31 + bobY, 4, 7, crestTones.midShadow);
      drawVRect(ctx, 20 + w1, 36 + bobY, 8, 5, skinTones, { deepUnder: true });
      px(ctx, 22 + w2, 40 + bobY, 4, 4, skinDeep);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY);
    // Đòn 3 pha (Anticipation: rướn cổ vểnh mào lấy hơi -> Strike: quất đuôi & húc mỏ rống cộng hưởng -> Recoil)
    const atkX = Math.round(str * 4.2 - ant * 2.2 - rec * 1.2);
    const atkY = Math.round(str * 3.8 - ant * 2.0 + rec * 0.6);
    const tailAtkLift = Math.round(-ant * 2.8 - str * 3.4 + rec * 1.2);

    // 4.1 CẶP CHÂN PHÍA XA (tối hơn 20% bằng far: true — bước đi chéo vòng cung bám đất!)
    const frX = Math.round(15 + legFR.x);
    const frY = Math.round(34 + legFR.y + bobY);
    drawVRect(ctx, frX + 1, 28 + bobY + Math.round(legFR.y * 0.4), 6, 7, skinTones, { far: true });
    drawVRect(ctx, frX, frY, 4, 7, skinTones, { far: true, noRim: true });
    px(ctx, frX - 1, frY + 6, 7, 2, hoofFar);

    const ffX = Math.round(27 + legFF.x * 0.7);
    const ffY = Math.round(29 + legFF.y + bobY);
    drawVRect(ctx, ffX, ffY, 4, 9, skinTones, { far: true });
    px(ctx, ffX, ffY + 8, 4, 2, hoofFar);

    // 4.2 ĐUÔI BẢN LỚN 3 ĐỐT LỆCH PHA CÂN BẰNG DÀI VỀ BÊN TRÁI
    const ty0 = Math.round(t0.dy * 0.45 + tailAtkLift * 0.35);
    const ty1 = Math.round(t1.dy * 0.80 + tailAtkLift * 0.70);
    const ty2 = Math.round(t2.dy * 1.15 + tailAtkLift * 1.05);
    drawVRect(ctx, 6, 21 + bobY + ty0, 10, 7, skinTones);
    px(ctx, 8, 21 + bobY + ty0, 7, 2, crestTones.midShadow);
    px(ctx, 5, 26 + bobY + ty1, 9, 2, skinDeep);
    drawVRect(ctx, 1, 24 + bobY + ty2, 7, 4, skinTones, { deepUnder: true });

    // 4.3 THÂN TIER 2 THON DÀI ĐẦY ĐẶN 3 SẮC ĐỘ (yên lưng chuẩn saddleAnchor)
    drawVEllipse(ctx, 22, 25 + bobY, 9, 7, skinTones);
    // Dải sọc hổ phách nổi bật dọc sống lưng
    drawVRect(ctx, 15, 19 + bobY, 13, 3, crestTones);
    px(ctx, 17, 19 + bobY, 9, 1, crestTones.rimHighlight);
    // Bụng sáng kem
    drawVRect(ctx, 17, 29 + bobY, 13, 3, bellyTones, { noRim: true });
    drawElemSkinFlecks(15, 22 + bobY, 15);

    // 4.4 CHÂN SAU PHÍA GẦN (đùi cơ bắp khỏe)
    const nrX = Math.round(18 + legNR.x);
    const nrY = Math.round(33 + legNR.y + bobY);
    drawVEllipse(ctx, Math.round(20 + legNR.x * 0.5), 29 + bobY + Math.round(legNR.y * 0.35), 4, 5, skinTones);
    drawVRect(ctx, nrX, nrY, 5, 8, skinTones);
    px(ctx, nrX, nrY + 7, 7, 2, hoof);

    // 4.5 CHÂN TRƯỚC PHÍA GẦN (vươn nhẹ khi chạy/cảnh báo)
    const nfX = Math.round(27 + legNF.x * 0.75);
    const nfY = Math.round(27 + legNF.y + bobY);
    drawVRect(ctx, nfX, nfY, 4, 11, skinTones);
    px(ctx, nfX + 1, nfY + 1, 2, 7, skinTones.rimHighlight);
    px(ctx, nfX, nfY + 10, 5, 2, hoof);

    // 4.6 CỔ CONG THANH THOÁT CHỮ S 2 ĐỐT & ĐẦU MỎ VỊT
    const n0x = Math.round(atkX * 0.4 + n0.dx * 0.35);
    const n0y = Math.round(atkY * 0.55 + n0.dy * 0.35);
    const hx = 29 + atkX + Math.round(n1.dx * 0.5 + glanceX * 0.8);
    const hy = 9 + bobY + atkY + Math.round(n1.dy * 0.5 + glanceY * 0.7);

    drawVRect(ctx, 27 + n0x, 14 + bobY + n0y, 6, 11, skinTones);
    px(ctx, 29 + n0x, 16 + bobY + n0y, 4, 9, bellyTones.base);

    drawVRect(ctx, hx, hy, 10, 8, skinTones);
    // Mõm mỏ vịt loe bo tròn phía trước
    drawVRect(ctx, hx + 9, hy + 2, 6, 5, skinTones);
    px(ctx, hx + 10, hy + 2, 4, 2, skinTones.rimHighlight);
    px(ctx, hx + 10, hy + 6, 5, 2, skinTones.midShadow);
    drawVRect(ctx, hx + 4, hy + 6, 7, 2, bellyTones, { noRim: true });

    // MÀO ỐNG CỘNG HƯỞNG VUỐT DÀI VỀ SAU (+15% kích thước — nhận diện ngay ở 6 inch!)
    const cLen = isMale ? 13 : 10;
    drawVRect(ctx, hx + 4 - cLen, hy - 4, cLen, 4, crestTones);
    px(ctx, hx + 5 - cLen, hy - 4, Math.max(2, cLen - 2), 2, crestTones.rimHighlight);
    drawVRect(ctx, hx + 2, hy - 2, 5, 3, crestTones);
    if (isMale) {
      px(ctx, hx + 2 - cLen, hy - 5, 3, 2, crestTones.rimHighlight);
    }

    // Mắt hiền sáng rõ + đốm sáng phản quang 1px
    if (isBlink) {
      px(ctx, hx + 5, hy + 3, 3, 1, pal.eye);
    } else {
      const lookOff = glanceX > 0.3 ? 1 : 0;
      px(ctx, hx + 5, hy + 2, 3, 3, pal.eyeWhite);
      px(ctx, hx + 6 + lookOff, hy + 3, 2, 2, pal.eye);
      px(ctx, hx + 5, hy + 2, 1, 1, '#ffffff');
    }

    // Vệt sáng cộng hưởng khi tấn công / rống cảnh báo ở pha Strike
    if (isAtk && str > 0.25) {
      px(ctx, hx + 14, hy + 2, 2, 3, crestTones.rimHighlight);
      px(ctx, hx + 1 - cLen, hy - 6, 2, 2, crestTones.rimHighlight);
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

  const PARASAUR_MODEL = {
    id: 'parasaur',
    name: 'Parasaurolophus',
    habitat: 'land',
    weightClass: 'medium',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 64,
    displayH: 64,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 to rõ, bán kính chạm rộng hơn thân ~25%)
    touchRadius: 40,

    // Tỷ lệ cắt Z-Order 4 hướng (khi quay down đầu/mào/cổ đè lên mũi yên)
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.44,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -36 },
      up:    { x: 0,   y: -36 },
      left:  { x: -16, y: -33 },
      right: { x: 16,  y: -33 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -21 },
      up:    { x: 0,  y: -22 },
      left:  { x: 1,  y: -21 },
      right: { x: -1, y: -21 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -21 },
      up:    { x: 0,  y: -22 },
      left:  { x: 1,  y: -21 },
      right: { x: -1, y: -21 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -32 },
      left:  { x: -24, y: -27 },
      right: { x: 24,  y: -27 }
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
      const stride = isWalkA ? 4 : isWalkB ? -4 : 0;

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
        tail0: { dx: isWalkA ? -0.8 : isWalkB ? 0.8 : 0, dy: isWalkA ? 0.6 : isWalkB ? -0.6 : 0 },
        tail1: { dx: isWalkA ? -1.4 : isWalkB ? 1.4 : 0, dy: isWalkA ? 1.0 : isWalkB ? -1.0 : 0 },
        tail2: { dx: isWalkA ? -2.0 : isWalkB ? 2.0 : 0, dy: isWalkA ? 1.4 : isWalkB ? -1.4 : 0 },
        neck0: { dx: 0, dy: 0 },
        neck1: { dx: 0, dy: 0 },
        legFR: { x: -stride,        y: isWalkB ? -2.5 : 0 },
        legFF: { x: stride * 0.7,   y: isWalkA ? -2.0 : 0 },
        legNR: { x: stride,         y: isWalkA ? -2.5 : 0 },
        legNF: { x: -stride * 0.7,  y: isWalkB ? -2.0 : 0 }
      };
      renderParasaurPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với mào ống cộng hưởng, cổ 2 đốt, đuôi 3 đốt & 4 chân vòng cung (0% shadowBlur)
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
        neck1: neckSegs[1] || { dx: 0, dy: 0 },
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderParasaurPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[PARASAUR_MODEL.id] = PARASAUR_MODEL;
})();



