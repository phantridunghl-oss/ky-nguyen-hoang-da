/**
 * Đường dẫn lưu file: data/models/model_allosaurus.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #18 (Đợt 4 — Núi Lửa & Đầm Lầy)
 * Loài: Allosaurus (id: 'allosaurus') — Hệ Cạn | Tier 3 Apex (HP 380, Sư Tử Kỷ Jura, Cắn Xé Chảy Máu)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 52x52 (Tier 3 Apex), weightClass 'heavy', limbCount 2,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas 52x52 tái sử dụng.
 * - Giải phẫu đặc trưng: Cặp mào sừng mắt (lacrimal crest) vàng hổ phách (#ffb84d) vút ngược (+15% điểm nhấn),
 *   hộp sọ thuôn dài sắc bén, cặp tay trước 3 vuốt cong dài sắc lẹm, hàng gai vảy nhọn chạy dọc sống lưng
 *   thân đỏ đô (#8a3e33) 3 sắc độ thể tích kèm vằn hổ và đuôi dài cân bằng linh hoạt.
 * - Khác biệt giới tính: Con Đực (♂) cặp mào mắt dựng cao sắc cạnh + hàng gai sống lưng nổi đậm;
 *   Con Cái (♀) mào mắt gọn thanh hơn và thân hình săn chắc linh hoạt.
 * - Chuyển động sinh học: Dáng chạy 2 chân săn mồi (chi xa & tay xa tối hơn 20%), nhịp thở phồng lồng ngực,
 *   cổ chữ S & đuôi dài vẫy lệch pha 2 đốt, chớp mắt 1px specular & liếc đầu (glance), đòn CẮN XÉ & CÀO VUỐT
 *   3 pha (Anticipation thu cổ -> Strike lao tới há hàm nanh + chém 3 vuốt -> Recoil), hitFlash, KO & xác thú.
 * - Giữ trọn vẹn touchRadius (48px), headAnchor, spineAnchor/saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas 52x52 tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 52;
  const CELL_H = 52;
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
   * Dựng hình giải phẫu Allosaurus HD Pixel Art 2.5D vào cell 52x52
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderAllosaurusPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const hideTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const crestBase = pal.accent || '#ffb84d';
    const crestDark = pal.accentDark || farColor(crestBase, 0.22);
    const crestTones = {
      base: crestBase,
      midShadow: crestDark,
      deep: farColor(crestDark, 0.20),
      rimHighlight: '#fff4d1',
      farBase: farColor(crestBase, 0.20),
      farMidShadow: farColor(crestDark, 0.20),
      farRim: '#e6d7b0'
    };

    const belly = pal.belly || '#d6b29a';
    const fang = '#ffffff';
    const claw = '#262024';
    const clawFar = farColor(claw, 0.20);
    const mouthIn = '#691926';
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
    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    const bitePhase = isAtk && str > 0.20;

    const drawElemCrestTip = (cx, cy, cw, ch) => {
      if (!elemId) return;
      const c = elemId === 'fire' ? '#ff9426'
        : elemId === 'ice' ? '#a6f4ff'
        : elemId === 'electric' ? '#fff066'
        : elemId === 'shadow' ? '#bf78ff'
        : fang;
      px(ctx, cx, cy, cw, ch, c);
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Đổ nằm nghiêng hẳn sang bên, chân sau duỗi dài, tay 3 vuốt buông thõng, hàm hé lộ nanh, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      // Đuôi dài duỗi ngang bên trái
      drawVRect(ctx, 1, 33, 13, 4, hideTones, { far: true, rimTop: false });
      drawVRect(ctx, 4, 32, 10, 3, hideTones, { rimTop: true });
      px(ctx, 7, 31, 2, 2, crestBase);

      // Chân sau xa nằm dưới (tối hơn 20%)
      drawVRect(ctx, 15, 35, 12, 5, hideTones, { far: true, rimTop: false });
      px(ctx, 26, 38, 6, 3, hideTones.farMidShadow);

      // Chân sau gần duỗi bệt trên đất
      drawVRect(ctx, 14, 37, 13, 5, hideTones, { rimTop: true });
      px(ctx, 24, 39, 7, 4, hideTones.midShadow);
      px(ctx, 30, 40, 3, 3, claw);

      // Thân săn chắc nằm nghiêng + vằn lưng + hàng gai sống lưng
      drawVEllipse(ctx, 22, 31, 10, 7, hideTones, { rimTop: true });
      px(ctx, 16, 25, 3, 6, hideTones.deep);
      px(ctx, 23, 25, 3, 6, hideTones.deep);
      px(ctx, 15, 34, 14, 4, belly);
      px(ctx, 15, 22, 3, 2, crestBase);
      px(ctx, 21, 22, 3, 2, crestBase);
      px(ctx, 27, 22, 3, 2, crestBase);

      // Tay trước 3 vuốt dài buông xuống đất
      drawVRect(ctx, 28, 33, 6, 4, hideTones, { rimTop: false });
      px(ctx, 33, 35, 3, 3, claw);

      // Cổ & đầu thuôn dài gục xuống bên phải
      drawVRect(ctx, 30, 24, 6, 9, hideTones, { rimTop: true });
      drawVRect(ctx, 34, 23, 14, 10, hideTones, { rimTop: true });
      // Mào sừng mắt vàng hổ phách nổi rõ
      drawVRect(ctx, 37, 20, isMale ? 5 : 4, 3, crestTones, { rimTop: true });
      // Hàm hé mở lộ nanh
      px(ctx, 39, 31, 8, 3, mouthIn);
      px(ctx, 41, 31, 1, 2, fang);
      px(ctx, 45, 31, 1, 2, fang);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 37, 26, 2, 1, '#12141c');
      px(ctx, 39, 27, 1, 1, '#12141c');
      px(ctx, 37, 28, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.7 - str * 1.4 + ant * 1.2);
      const lungeY = Math.round(str * 3.2 - ant * 1.4 + rec * 0.8);
      const headX = Math.round(glanceX * 1.4 + n0.dx * 0.5);
      const headY = Math.round(bobY + lungeY + glanceY * 0.9 + n0.dy * 0.4);
      const armLift = Math.round(-str * 3.5 + ant * 1.5);

      // Đuôi lấp ló phía sau (lệch pha)
      drawVRect(ctx, 23 + Math.round(t1.dx * 0.9), 34 + bobY, 6, 6, hideTones, { far: true, rimTop: false });

      // Cặp đùi cơ bắp & chân chạy khỏe 2 bên
      const legLY = Math.round(legNear.y * 0.85);
      const legRY = Math.round(legFar.y * 0.85);
      drawVRect(ctx, 13, 27 + bobY + Math.round(legLY * 0.45), 8, 11, hideTones, { rimTop: true });
      drawVRect(ctx, 14, 37 + bobY + legLY, 5, 7, hideTones, { rimTop: false });
      px(ctx, 13, 43 + bobY + legLY, 7, 3, claw);

      drawVRect(ctx, 31, 27 + bobY + Math.round(legRY * 0.45), 8, 11, hideTones, { rimTop: true });
      drawVRect(ctx, 33, 37 + bobY + legRY, 5, 7, hideTones, { rimTop: false });
      px(ctx, 32, 43 + bobY + legRY, 7, 3, claw);

      // Thân săn chắc & ngực bụng sáng
      drawVEllipse(ctx, 26, 28 + bobY, 10, 8, hideTones, { rimTop: true });
      px(ctx, 20, 23 + bobY, 12, 12, belly);

      // Cặp tay trước 3 vuốt dài sắc lẹm (vung rộng cào xé khi Strike!)
      drawVRect(ctx, 11, 24 + bobY + armLift, 6, 7, hideTones, { rimTop: true });
      px(ctx, 10, 30 + bobY + armLift, 5, 4, claw);
      drawVRect(ctx, 35, 24 + bobY + armLift, 6, 7, hideTones, { rimTop: true });
      px(ctx, 37, 30 + bobY + armLift, 5, 4, claw);
      if (bitePhase) {
        px(ctx, 8, 32 + bobY + armLift, 3, 2, fang);
        px(ctx, 41, 32 + bobY + armLift, 3, 2, fang);
      }

      // Đầu thuôn dài hung tợn & sừng mào mắt vàng hổ phách (+15% điểm nhấn!)
      drawVRect(ctx, 18 + headX, 10 + headY, 16, 15, hideTones, { rimTop: true });

      // Cặp mào mắt vút sắc hai bên trán
      const crestH = isMale ? 6 : 4;
      drawVRect(ctx, 16 + headX, 11 - crestH + 2 + headY, 4, crestH, crestTones, { rimTop: true });
      px(ctx, 17 + headX, 11 - crestH + headY, 2, Math.max(2, crestH - 1), fang);
      drawElemCrestTip(17 + headX, 11 - crestH + headY, 2, 2);

      drawVRect(ctx, 32 + headX, 11 - crestH + 2 + headY, 4, crestH, crestTones, { rimTop: true });
      px(ctx, 33 + headX, 11 - crestH + headY, 2, Math.max(2, crestH - 1), fang);
      drawElemCrestTip(33 + headX, 11 - crestH + headY, 2, 2);

      // Mắt thú săn mồi sắc lạnh + 1px specular glint
      if (isBlink) {
        px(ctx, 19 + headX, 16 + headY, 3, 1, pal.eye);
        px(ctx, 30 + headX, 16 + headY, 3, 1, pal.eye);
      } else {
        px(ctx, 19 + headX, 15 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 20 + headX, 16 + headY, 2, 2, pal.eye);
        px(ctx, 20 + headX, 15 + headY, 1, 1, '#ffffff');
        px(ctx, 30 + headX, 15 + headY, 3, 3, pal.eyeWhite);
        px(ctx, 30 + headX, 16 + headY, 2, 2, pal.eye);
        px(ctx, 31 + headX, 15 + headY, 1, 1, '#ffffff');
      }

      // Mõm dài & hàm răng trắng sắc bén
      if (bitePhase || ant > 0.55) {
        const jawH = bitePhase ? 9 : 5;
        px(ctx, 19 + headX, 20 + headY, 14, jawH, mouthIn);
        px(ctx, 18 + headX, 19 + jawH + headY, 16, 3, hideTones.midShadow);
        px(ctx, 20 + headX, 20 + headY, 2, 3, fang);
        px(ctx, 25 + headX, 20 + headY, 2, 3, fang);
        px(ctx, 30 + headX, 20 + headY, 2, 3, fang);
        if (bitePhase) {
          px(ctx, 21 + headX, 26 + headY, 2, 2, fang);
          px(ctx, 29 + headX, 26 + headY, 2, 2, fang);
        }
      } else {
        px(ctx, 19 + headX, 22 + headY, 14, 3, hideTones.midShadow);
        px(ctx, 20 + headX, 23 + headY, 2, 2, fang);
        px(ctx, 25 + headX, 23 + headY, 2, 2, fang);
        px(ctx, 30 + headX, 23 + headY, 2, 2, fang);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.7 - str * 1.4 + ant * 1.0);
      const tailWag0 = Math.round(t0.dx * 1.0);
      const tailWag1 = Math.round(t1.dx * 1.5);
      const headLungeY = Math.round(-str * 2.2 + ant * 1.2);

      // Cặp mào mắt vàng nhô sắc hai bên đầu
      const crestH = isMale ? 5 : 4;
      drawVRect(ctx, 16, 9 - crestH + 2 + bobY + headLungeY, 4, crestH, crestTones, { rimTop: true });
      drawVRect(ctx, 32, 9 - crestH + 2 + bobY + headLungeY, 4, crestH, crestTones, { rimTop: true });
      drawElemCrestTip(17, 9 - crestH + 2 + bobY + headLungeY, 2, 2);
      drawElemCrestTip(33, 9 - crestH + 2 + bobY + headLungeY, 2, 2);

      // Đầu & cổ cơ bắp
      drawVRect(ctx, 19, 8 + bobY + headLungeY, 14, 12, hideTones, { rimTop: true });

      // Cặp đùi & chân sau hai bên
      const legLY = Math.round(legNear.y * 0.85);
      const legRY = Math.round(legFar.y * 0.85);
      drawVRect(ctx, 13, 26 + bobY + Math.round(legLY * 0.45), 8, 11, hideTones, { rimTop: true });
      drawVRect(ctx, 14, 36 + bobY + legLY, 5, 7, hideTones, { rimTop: false });
      px(ctx, 13, 42 + bobY + legLY, 7, 3, claw);

      drawVRect(ctx, 31, 26 + bobY + Math.round(legRY * 0.45), 8, 11, hideTones, { rimTop: true });
      drawVRect(ctx, 33, 36 + bobY + legRY, 5, 7, hideTones, { rimTop: false });
      px(ctx, 32, 42 + bobY + legRY, 7, 3, claw);

      // Thân sau có vằn sẫm & sống gai vàng sắc chạy giữa lưng
      drawVEllipse(ctx, 26, 27 + bobY, 10, 9, hideTones, { rimTop: true });
      px(ctx, 17, 22 + bobY, 18, 2, hideTones.deep);
      px(ctx, 17, 28 + bobY, 18, 2, hideTones.deep);
      for (let gy = 13; gy <= 35; gy += 4) {
        px(ctx, 25, gy + bobY, 2, 3, crestBase);
      }

      // Đuôi dài uyển chuyển vẩy lệch pha 2 đốt (Z-order đè lưng người cưỡi)
      drawVRect(ctx, 22 + tailWag0, 34 + bobY, 8, 7, hideTones, { rimTop: true });
      drawVRect(ctx, 23 + tailWag1, 40 + bobY, 6, 6, hideTones, { rimTop: false });
      drawVRect(ctx, 24 + Math.round(tailWag1 * 1.2), 45 + bobY, 4, 4, hideTones, { far: true, rimTop: false });
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.7 - str * 1.3 + ant * 1.2);
    // 3 pha Cắn Xé & Cào Vuốt 3 Ngón:
    // Anticipation: thu cổ & tay về sau (-2.2), cúi nhẹ (+1.5) nạp lực
    // Strike: lao cổ về trước (+4.5), há toạc hàm nanh & vung tay 3 vuốt chém AOE
    // Recoil: giữ đà (+1.0) rồi thu về
    const atkX = Math.round(str * 4.5 - ant * 2.2 + rec * 1.0);
    const atkY = Math.round(str * 2.2 + ant * 1.2 + rec * 0.5);
    const glanceOffX = Math.round(glanceX * 0.9 + n0.dx * 0.5);
    const glanceOffY = Math.round(glanceY * 0.9 + n0.dy * 0.45);
    const tailLift0 = Math.round(t0.dy * 0.8 - str * 2.0 + ant * 1.0);
    const tailLift1 = Math.round(t1.dy * 1.1 - str * 2.8 + ant * 1.4);

    // 4a. CHÂN SAU BÊN XA (tối hơn 20% tạo chiều sâu 2.5D)
    const farHipX = Math.round(20 + legFar.x * 0.65);
    const farFootX = Math.round(19 + legFar.x * 0.95);
    const farFootY = Math.round(legFar.y * 0.9);
    drawVRect(ctx, farHipX, 26 + bobY + Math.round(farFootY * 0.4), 8, 11, hideTones, { far: true, rimTop: false });
    drawVRect(ctx, farFootX, 35 + bobY + farFootY, 5, 8, hideTones, { far: true, rimTop: false });
    px(ctx, farFootX, 42 + bobY + farFootY, 8, 3, clawFar);

    // 4b. TAY TRƯỚC BÊN XA (tối hơn 20%)
    const clawX = Math.round(str * 3.5 - ant * 1.5);
    const clawY = Math.round(-str * 2.2 + ant * 1.0);
    drawVRect(ctx, 31 + Math.round(clawX * 0.5), 25 + bobY + clawY, 5, 4, hideTones, { far: true, rimTop: false });
    px(ctx, 35 + clawX, 28 + bobY + clawY, 3, 3, clawFar);

    // 4c. ĐUÔI DÀI THANH THOÁT 2 ĐỐT LỆCH PHA BÊN TRÁI
    drawVRect(ctx, 1, 23 + bobY + tailLift1, 9, 4, hideTones, { rimTop: true });
    drawVRect(ctx, 7, 21 + bobY + tailLift0, 10, 7, hideTones, { rimTop: true });
    px(ctx, 6, 19 + bobY + tailLift1, 3, 2, crestBase);
    px(ctx, 12, 18 + bobY + tailLift0, 3, 2, crestBase);

    // 4d. THÂN DÀI CƠ BẮP SĂN CHẮC + VẰN HỔ ĐẬM + BỤNG SÁNG
    drawVEllipse(ctx, 23, 25 + bobY, 10, 7, hideTones, { rimTop: true });
    px(ctx, 17, 19 + bobY, 3, 7, hideTones.deep);
    px(ctx, 23, 19 + bobY, 3, 7, hideTones.deep);
    px(ctx, 17, 29 + bobY, 14, 4, belly);

    // Hàng gai sống lưng sắc bén chạy dọc thân & cổ
    const spikeH = isMale ? 4 : 3;
    drawVRect(ctx, 16, 18 - spikeH + 1 + bobY, 3, spikeH, crestTones, { rimTop: true });
    drawVRect(ctx, 21, 17 - spikeH + 1 + bobY, 3, spikeH, crestTones, { rimTop: true });
    drawVRect(ctx, 26, 16 - spikeH + 1 + bobY, 3, spikeH, crestTones, { rimTop: true });

    // 4e. CHÂN SAU BÊN GẦN (đùi cơ bắp vạm vỡ + 3 móng sắc)
    const nearHipX = Math.round(18 + legNear.x * 0.65);
    const nearFootX = Math.round(19 + legNear.x * 0.95);
    const nearFootY = Math.round(legNear.y * 0.9);
    drawVRect(ctx, nearHipX, 24 + bobY + Math.round(nearFootY * 0.4), 9, 12, hideTones, { rimTop: true });
    px(ctx, nearHipX + 2, 25 + bobY + Math.round(nearFootY * 0.4), 4, 7, hideTones.rimHighlight);
    drawVRect(ctx, nearFootX, 35 + bobY + nearFootY, 5, 8, hideTones, { rimTop: false });
    px(ctx, nearFootX, 42 + bobY + nearFootY, 8, 3, claw);

    // 4f. TAY TRƯỚC BÊN GẦN 3 VUỐT DÀI SẮC LẸM (vung ra chém khi Strike!)
    drawVRect(ctx, 29 + Math.round(clawX * 0.5), 26 + bobY + clawY, 6, 4, hideTones, { rimTop: true });
    drawVRect(ctx, 33 + clawX, 28 + bobY + clawY, 4, 5, hideTones, { rimTop: true });
    px(ctx, 35 + clawX, 31 + bobY + clawY, 4, 3, claw);
    if (bitePhase) {
      // Vệt chém vuốt tay 3 ngón sắc lẹm!
      px(ctx, 39 + clawX, 30 + bobY + clawY, 3, 3, fang);
      px(ctx, 41 + clawX, 32 + bobY + clawY, 2, 2, crestBase);
    }

    // 4g. CỔ HÌNH CHỮ S SĂN CHẮC VƯƠN CAO
    const neckX = Math.round(28 + atkX * 0.45 + glanceOffX * 0.5);
    const neckY = Math.round(13 + bobY + atkY * 0.6 + glanceOffY * 0.5);
    drawVRect(ctx, neckX, neckY, 8, 13, hideTones, { rimTop: true });
    px(ctx, neckX + 2, neckY + 7, 5, 7, belly);
    px(ctx, neckX, neckY - 1, 3, 2, crestBase);

    // 4h. HỘP SỌ THUÔN DÀI SẮC BÉN + CẶP MÀO SỪNG MẮT VÚT NGƯỢC (+15% điểm nhấn!)
    const hx = Math.round(32 + atkX + glanceOffX);
    const hy = Math.round(9 + bobY + atkY + glanceOffY);
    drawVRect(ctx, hx, hy, 16, 10, hideTones, { rimTop: true });
    drawVRect(ctx, hx + 12, hy + 2, 4, 6, hideTones, { rimTop: true }); // Mõm dài nhọn

    // Mào mắt bên xa (tối hơn 20%) & mào mắt bên gần vàng hổ phách
    const crestH = isMale ? 5 : 4;
    drawVRect(ctx, hx + 5, hy - crestH + 2, 5, crestH, crestTones, { far: true, rimTop: false });
    drawVRect(ctx, hx + 3, hy - crestH + 1, 5, crestH, crestTones, { rimTop: true });
    px(ctx, hx + 3, hy - crestH + 1, 3, 2, fang);
    drawElemCrestTip(hx + 3, hy - crestH + 1, 2, 2);

    // Mắt hung tợn + 1px specular glint
    if (isBlink) {
      px(ctx, hx + 5, hy + 4, 3, 1, pal.eye);
    } else {
      px(ctx, hx + 5, hy + 3, 3, 3, pal.eyeWhite);
      px(ctx, hx + 6, hy + 4, 2, 2, pal.eye);
      px(ctx, hx + 6, hy + 3, 1, 1, '#ffffff');
    }

    // Hàm & Nanh cưa trắng sắc lẹm
    if (bitePhase || ant > 0.55) {
      const jawH = bitePhase ? 6 : 3;
      px(ctx, hx + 4, hy + 8, 11, jawH, mouthIn);
      px(ctx, hx + 3, hy + 7 + jawH, 12, 3, hideTones.midShadow);
      // Hàng nanh trắng trên & dưới
      px(ctx, hx + 6, hy + 8, 2, 3, fang);
      px(ctx, hx + 10, hy + 8, 2, 3, fang);
      px(ctx, hx + 13, hy + 8, 2, 3, fang);
      if (bitePhase) {
        px(ctx, hx + 8, hy + 11, 2, 2, fang);
        px(ctx, hx + 12, hy + 11, 2, 2, fang);
      }
    } else {
      px(ctx, hx + 4, hy + 9, 11, 2, hideTones.midShadow);
      px(ctx, hx + 7, hy + 9, 2, 2, fang);
      px(ctx, hx + 11, hy + 9, 2, 2, fang);
      px(ctx, hx + 14, hy + 9, 1, 2, fang);
    }
  }

  /**
   * Bọc viền đen 1px (4-hướng sắc nét) + Hit-Flash / Corpse tint trên Offscreen Scratch Canvas 52x52 tái sử dụng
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

  const ALLOSAURUS_MODEL = {
    id: 'allosaurus',
    name: 'Allosaurus',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 78,
    displayH: 78,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 thân lớn, bán kính chạm rộng ~24%)
    touchRadius: 48,

    // Tỷ lệ cắt Z-Order 4 hướng (down: đầu & cặp mào mắt đè mũi yên; up: đuôi dài đè lưng người cưỡi)
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.36,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -43 },
      up:    { x: 0,   y: -43 },
      left:  { x: -21, y: -41 },
      right: { x: 21,  y: -41 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -30 },
      up:    { x: 0,  y: -30 },
      left:  { x: 2,  y: -30 },
      right: { x: -2, y: -30 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -30 },
      up:    { x: 0,  y: -30 },
      left:  { x: 2,  y: -30 },
      right: { x: -2, y: -30 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -26 },
      up:    { x: 0,   y: -37 },
      left:  { x: -29, y: -31 },
      right: { x: 29,  y: -31 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -24 },
      up:    { x: 0,   y: -38 },
      left:  { x: -31, y: -31 },
      right: { x: 31,  y: -31 }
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
        neck0: { dx: 0, dy: 0 },
        tail0: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : (isBlink ? 0.8 : 0), dy: isWalkA ? -0.8 : isWalkB ? 0.8 : 0 },
        tail1: { dx: isWalkA ? -1.8 : isWalkB ? 1.8 : (isBlink ? 1.0 : 0), dy: isWalkA ? -1.0 : isWalkB ? 1.0 : 0 },
        legFar:  { x: -stride * 0.8, y: isWalkB ? -2.5 : 0 },
        legNear: { x: stride * 0.8,  y: isWalkA ? -2.5 : 0 }
      };
      renderAllosaurusPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với dáng chạy 2 chân săn mồi, mào mắt hổ phách & đòn cắn xé + cào vuốt 3 pha (0% shadowBlur)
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
        legFar:  limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 }
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderAllosaurusPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[ALLOSAURUS_MODEL.id] = ALLOSAURUS_MODEL;
})();



