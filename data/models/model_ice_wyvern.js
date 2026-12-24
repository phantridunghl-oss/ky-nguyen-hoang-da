/**
 * Đường dẫn lưu file: data/models/model_ice_wyvern.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #37 (Đợt 8 — Rồng Nguyên Tố & Cơ Khí Tiền Sử)
 * Loài: Băng Long (id: 'ice_wyvern') — Hệ Không | Tier 3 (Rồng Băng Phun Hơi Thở Đóng Băng RANGED #5be8ff)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: grid 56x56 (Tier 3 Elemental Dragon), weightClass 'colossal',
 *   limbCount 2 (đôi cánh Wyvern viền nhũ băng toàn biên độ + chân vuốt băng), Pre-baked Sheet (6 frame) + drawLive qua Offscreen Canvas 56x56 tái sử dụng.
 * - Giải phẫu đặc trưng: Vương miện gai băng phân nhánh nhiều đỉnh (+15% điểm nhấn) tinh thể băng (#d6f8ff),
 *   đôi cánh Wyvern viền răng cưa nhũ băng khung vảy xanh sông băng 3 sắc độ thể tích (#3899cc) căng màng băng phát sáng (#5be8ff),
 *   hàng tinh thể băng dọc sống lưng, đuôi quạt 3 mũi băng tinh thể sắc bén, cánh xa & chân xa tối hơn ~20% tạo chiều sâu 2.5D, phản quang mắt 1px.
 * - Chi tiết giới tính: Con Đực (♂) vương miện tinh thể băng dựng cao nhiều nhánh + sống gai băng lưng lớn;
 *   Con Cái (♀) vương miện băng thanh gọn sắc nét và cánh lượn mượt mà.
 * - Chuyển động sinh học: Nhịp vỗ cánh Wyvern toàn biên độ (wingStroke), đuôi quạt 3 mũi băng uốn sóng lệch pha (tailSegments),
 *   cổ chữ S uốn mềm (neckSegments), nhịp thở ngực (breath.ribShiftY), chớp mắt & đảo mắt (glance), đòn PHUN HƠI BĂNG 3 pha
 *   (Anticipation: kéo đầu tụ khí lạnh -> Strike: há hàm tụ tinh thể băng lăng kính trắng-lam khớp muzzleAnchor -> Recoil),
 *   hitFlash, KO (nằm nghiêng gập cánh băng, đuôi 3 mũi rũ ngang, mắt nhắm >) & xác thú (isCorpse).
 * - Giữ trọn vẹn touchRadius (56px), headAnchor, spineAnchor/saddleAnchor (khóa yên cưỡi), mouthAnchor & muzzleAnchor 4 hướng.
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
   * Dựng hình giải phẫu Băng Long (Ice Wyvern) HD Pixel Art 2.5D vào cell 56x56
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderIceWyvernPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const scaleTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };

    const iceBase = pal.accent || '#d6f8ff';
    const iceDark = pal.accentDark || farColor(iceBase, 0.26);
    const iceTones = {
      base: iceBase,
      midShadow: iceDark,
      deep: farColor(iceDark, 0.22),
      rimHighlight: '#ffffff',
      farBase: farColor(iceBase, 0.20),
      farMidShadow: farColor(iceDark, 0.20),
      farRim: farColor('#ffffff', 0.20)
    };

    const elemId = pal.elemId || null;
    const cryo = !elemId || elemId === 'ice' ? '#5be8ff'
      : elemId === 'fire' ? '#ff8a4d'
      : elemId === 'electric' ? '#fff066'
      : elemId === 'shadow' ? '#bf73ff'
      : '#5be8ff';
    const cryoTones = {
      base: cryo,
      midShadow: farColor(cryo, 0.24),
      deep: farColor(cryo, 0.42),
      rimHighlight: iceBase
    };
    const core = '#ffffff';
    const claw = '#1d2d40';
    const mouthIn = '#1c4266';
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
    const wingPhase = Math.max(-1.15, Math.min(1.15, pose.wingPhase || 0));
    const tailWave = pose.tailWave || 0;
    const neckSwayY = pose.neckSwayY || 0;

    const frostPhase = isAtk && str > 0.18;
    const chargePhase = isAtk && ant > 0.22 && !frostPhase;

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    // Đổ nằm nghiêng bệt đất, cánh băng gập rũ, đuôi 3 mũi băng rũ ngang, hàm tắt băng, mắt nhắm >
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }

      // Đuôi quạt 3 mũi băng tinh thể nằm bệt bên trái
      drawVRect(ctx, 3, 31, 12, 4, scaleTones, { far: true, rimTop: false });
      px(ctx, 1, 28, 5, 3, cryo);
      px(ctx, 0, 31, 6, 3, iceBase);
      px(ctx, 1, 34, 5, 3, cryo);

      // Thân vảy băng & cánh băng gập rũ phủ ngang
      drawVEllipse(ctx, 23, 30, 10, 6.5, scaleTones, { rimTop: true });
      drawVRect(ctx, 15, 34, 15, 4, iceTones, { rimTop: false }); // Vảy bụng băng
      drawVRect(ctx, 11, 27, 21, 8, scaleTones, { far: true, rimTop: false });
      px(ctx, 13, 30, 15, 4, cryoTones.midShadow);

      // Chân vuốt sau duỗi ngang (chân xa tối ~20%)
      drawVRect(ctx, 16, 36, 7, 3, scaleTones, { far: true, rimTop: false });
      drawVRect(ctx, 18, 37, 8, 4, scaleTones, { rimTop: true });
      px(ctx, 25, 38, 4, 3, claw);

      // Cổ & đầu rồng đội vương miện gai băng gục sang phải
      drawVRect(ctx, 31, 25, 6, 8, scaleTones, { rimTop: true });
      drawVRect(ctx, 35, 23, 14, 10, scaleTones, { rimTop: true });
      const koIce = isMale ? 8 : 5;
      drawVRect(ctx, 37 - koIce, 19, koIce + 2, 4, iceTones, { rimTop: true });
      px(ctx, 39 - koIce, 17, 3, 3, cryo);
      // Hàm hé mở lộ nanh băng
      px(ctx, 42, 31, 7, 3, mouthIn);
      px(ctx, 44, 31, 1, 2, core);
      px(ctx, 47, 31, 1, 2, core);

      // Mắt nhắm chữ > rõ nét
      px(ctx, 38, 26, 2, 1, '#12141c');
      px(ctx, 40, 27, 1, 1, '#12141c');
      px(ctx, 38, 28, 2, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const wingY = Math.round(wingPhase * 8.5 - ant * 4.5 - str * 3.5 + rec * 2);
      const bobY = Math.round(breathY - wingPhase * 1.4);
      const headX = Math.round(glanceX * 1.1);
      const headY = bobY + Math.round(-ant * 1.8 + str * 2.2 - rec * 0.8 + glanceY * 0.5);

      // ĐÔI CÁNH WYVERN VIỀN NHŨ BĂNG CĂNG MÀNG BĂNG PHÁT SÁNG (+15% ĐIỂM NHẤN)
      // Cánh trái
      drawVRect(ctx, 1, 14 + bobY + wingY, 20, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 2, 18 + bobY + Math.round(wingY * 0.75), 18, 12, cryoTones, { rimTop: false });
      px(ctx, 5, 20 + bobY + Math.round(wingY * 0.7), 12, 7, iceBase);
      px(ctx, 3, 29 + bobY + Math.round(wingY * 0.7), 3, 3, core);
      px(ctx, 10, 29 + bobY + Math.round(wingY * 0.7), 3, 3, iceBase);
      px(ctx, 1, 13 + bobY + wingY, 3, 3, claw);
      // Cánh phải
      drawVRect(ctx, 35, 14 + bobY + wingY, 20, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 36, 18 + bobY + Math.round(wingY * 0.75), 18, 12, cryoTones, { rimTop: false });
      px(ctx, 39, 20 + bobY + Math.round(wingY * 0.7), 12, 7, iceBase);
      px(ctx, 50, 29 + bobY + Math.round(wingY * 0.7), 3, 3, core);
      px(ctx, 43, 29 + bobY + Math.round(wingY * 0.7), 3, 3, iceBase);
      px(ctx, 52, 13 + bobY + wingY, 3, 3, claw);

      // Đuôi quạt 3 mũi băng tinh thể phía dưới (lệch pha tailWave)
      const tWag = Math.round(tailWave);
      drawVRect(ctx, 25 + Math.round(tWag * 0.5), 34 + bobY, 6, 8, scaleTones, { far: true, rimTop: false });
      drawVRect(ctx, 22 + tWag, 41 + bobY, 12, 4, cryoTones, { rimTop: true });
      px(ctx, 26 + tWag, 42 + bobY, 4, 5, core);

      // Thân rồng thon sắc 2.5D & giáp bụng vảy băng
      drawVEllipse(ctx, 28, 26 + bobY, 9, 8.5, scaleTones, { rimTop: true });
      drawVRect(ctx, 22, 21 + bobY, 12, 13, iceTones, { rimTop: false });
      px(ctx, 22, 24 + bobY, 12, 1, iceDark);
      px(ctx, 22, 28 + bobY, 12, 1, iceDark);

      // Hai chân vuốt băng gập gọn 2 bên (tối ~20%)
      drawVRect(ctx, 17, 32 + bobY, 5, 6, scaleTones, { far: true, rimTop: false });
      px(ctx, 16, 37 + bobY, 6, 3, claw);
      drawVRect(ctx, 34, 32 + bobY, 5, 6, scaleTones, { far: true, rimTop: false });
      px(ctx, 34, 37 + bobY, 6, 3, claw);

      // VƯƠNG MIỆN GAI BĂNG PHÂN NHÁNH NHIỀU ĐỈNH (+15% ĐIỂM NHẤN)
      const hH = isMale ? 10 : 7;
      drawVRect(ctx, 17 + headX, 12 - hH + headY, 4, hH, cryoTones, { rimTop: true });
      px(ctx, 15 + headX, 12 - hH + 2 + headY, 3, 5, iceBase);
      px(ctx, 18 + headX, 12 - hH + headY, 2, 4, core);

      drawVRect(ctx, 35 + headX, 12 - hH + headY, 4, hH, cryoTones, { rimTop: true });
      px(ctx, 38 + headX, 12 - hH + 2 + headY, 3, 5, iceBase);
      px(ctx, 36 + headX, 12 - hH + headY, 2, 4, core);

      const midH = Math.floor(hH * 0.7);
      drawVRect(ctx, 26 + headX, 11 - midH + headY, 4, midH, iceTones, { rimTop: true });
      px(ctx, 27 + headX, 11 - midH + headY, 2, 3, core);

      // Đầu rồng băng thon nhọn & đôi mắt lam rực + phản quang 1px
      drawVRect(ctx, 20 + headX, 11 + headY, 16, 13, scaleTones, { rimTop: true });
      const eyeGx = Math.round(glanceX * 0.5);
      if (isBlink) {
        px(ctx, 21 + headX, 15 + headY, 3, 1, cryo);
        px(ctx, 32 + headX, 15 + headY, 3, 1, cryo);
      } else {
        px(ctx, 21 + headX, 14 + headY, 4, 3, cryo);
        px(ctx, 22 + headX + eyeGx, 15 + headY, 2, 2, '#0f2c47');
        px(ctx, 22 + headX, 14 + headY, 1, 1, core);

        px(ctx, 31 + headX, 14 + headY, 4, 3, cryo);
        px(ctx, 32 + headX + eyeGx, 15 + headY, 2, 2, '#0f2c47');
        px(ctx, 33 + headX, 14 + headY, 1, 1, core);
      }

      // Hàm rồng băng & TINH THỂ BĂNG LĂNG KÍNH TỤ NGAY TẠI MUZZLEANCHOR KHI ATTACK
      if (frostPhase) {
        px(ctx, 21 + headX, 19 + headY, 14, 10, mouthIn);
        drawVRect(ctx, 20 + headX, 28 + headY, 16, 3, scaleTones, { far: true, rimTop: false });
        px(ctx, 22 + headX, 19 + headY, 2, 3, core);
        px(ctx, 32 + headX, 19 + headY, 2, 3, core);
        // Lõi tinh thể băng hình thoi sáng rực chuẩn bị phun
        px(ctx, 23 + headX, 23 + headY, 10, 6, cryo);
        px(ctx, 25 + headX, 21 + headY, 6, 10, iceBase);
        px(ctx, 27 + headX, 24 + headY, 2, 4, core);
      } else if (chargePhase) {
        px(ctx, 22 + headX, 20 + headY, 12, 5, mouthIn);
        px(ctx, 25 + headX, 21 + headY, 6, 3, cryo);
        px(ctx, 27 + headX, 22 + headY, 2, 1, core);
      } else {
        px(ctx, 22 + headX, 21 + headY, 12, 3, scaleTones.midShadow);
        px(ctx, 23 + headX, 22 + headY, 2, 2, core);
        px(ctx, 31 + headX, 22 + headY, 2, 2, core);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const wingY = Math.round(wingPhase * 8.5 - ant * 4.5 - str * 3.5 + rec * 2);
      const bobY = Math.round(breathY - wingPhase * 1.4);
      const tWag = Math.round(tailWave);
      const headX = Math.round(glanceX * 1.1);

      // Vương miện gai băng & đầu phía trên
      const hH = isMale ? 8 : 5;
      drawVRect(ctx, 17 + headX, 9 - hH + 2 + bobY, 4, hH, cryoTones, { rimTop: true });
      drawVRect(ctx, 35 + headX, 9 - hH + 2 + bobY, 4, hH, cryoTones, { rimTop: true });
      px(ctx, 26 + headX, 5 + bobY, 4, 5, core);
      drawVRect(ctx, 21 + headX, 7 + bobY, 14, 11, scaleTones, { rimTop: true });

      // Đôi cánh Wyvern màng băng sải rộng 2 bên
      drawVRect(ctx, 1, 15 + bobY + wingY, 20, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 2, 19 + bobY + Math.round(wingY * 0.75), 18, 12, cryoTones, { rimTop: false });
      px(ctx, 5, 21 + bobY + Math.round(wingY * 0.7), 12, 7, iceBase);

      drawVRect(ctx, 35, 15 + bobY + wingY, 20, 5, scaleTones, { rimTop: true });
      drawVRect(ctx, 36, 19 + bobY + Math.round(wingY * 0.75), 18, 12, cryoTones, { rimTop: false });
      px(ctx, 39, 21 + bobY + Math.round(wingY * 0.7), 12, 7, iceBase);

      // Thân rồng nhìn từ sau lưng 2.5D + hàng tinh thể băng dọc sống lưng
      drawVEllipse(ctx, 28, 26 + bobY, 8, 9, scaleTones, { rimTop: true });
      for (let gy = 11; gy <= 34; gy += 5) {
        drawVRect(ctx, 26, gy + bobY, 4, 3, iceTones, { rimTop: true });
        px(ctx, 27, gy + bobY, 2, 2, core);
      }

      // Đuôi quạt 3 mũi băng tinh thể sắc bén (đè lưng người cưỡi theo tailOverlayRatio)
      drawVRect(ctx, 25 + Math.round(tWag * 0.5), 34 + bobY, 6, 9, scaleTones, { far: true, rimTop: false });
      drawVRect(ctx, 21 + tWag, 42 + bobY, 14, 5, cryoTones, { rimTop: true });
      px(ctx, 25 + tWag, 45 + bobY, 6, 6, core);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY - wingPhase * 1.8);
    const atkX = Math.round(-ant * 2.5 + str * 3.8 - rec * 1.2);
    const atkY = Math.round(-ant * 1.4 + str * 1.2);
    const tWave = Math.round(tailWave);
    const isUpStroke = wingPhase < -0.35;
    const isDnStroke = wingPhase > 0.35;

    // 1) ĐUÔI QUẠT 3 MŨI BĂNG TINH THỂ BÊN TRÁI (lệch pha tailSegments)
    drawVRect(ctx, 6, 27 + bobY + Math.round(tWave * 0.6), 12, 5, scaleTones, { far: true, rimTop: true });
    px(ctx, 2, 23 + bobY + tWave, 6, 3, cryo);
    px(ctx, 0, 27 + bobY + tWave, isMale ? 8 : 6, 4, core);
    px(ctx, 2, 31 + bobY + tWave, 6, 3, cryo);
    px(ctx, 10, 25 + bobY + Math.round(tWave * 0.6), 2, 2, iceBase);

    // 2) Cánh Wyvern bên xa (tối hơn ~20% tạo chiều sâu 2.5D)
    if (isUpStroke) {
      drawVRect(ctx, 12, 4 + bobY, 18, 19, scaleTones, { far: true, rimTop: false });
    } else if (isDnStroke) {
      drawVRect(ctx, 12, 29 + bobY, 18, 18, scaleTones, { far: true, rimTop: false });
    } else {
      const glideOff = Math.round(wingPhase * 5);
      drawVRect(ctx, 11, 17 + bobY + glideOff, 18, 11, scaleTones, { far: true, rimTop: false });
    }

    // 3) Chân vuốt bên xa (tối ~20%)
    drawVRect(ctx, 17, 32 + bobY, 6, 6, scaleTones, { far: true, rimTop: false });
    px(ctx, 19, 37 + bobY, 5, 3, claw);

    // 4) Thân rồng thon mạnh 2.5D + giáp bụng băng + hàng tinh thể băng dọc sống lưng
    drawVEllipse(ctx, 23, 27 + bobY, 9.5, 6.5, scaleTones, { rimTop: true });
    drawVRect(ctx, 17, 31 + bobY, 15, 4, iceTones, { rimTop: false });
    const spH = isMale ? 5 : 3;
    drawVRect(ctx, 16, 21 - spH + 1 + bobY, 3, spH, iceTones, { rimTop: true });
    drawVRect(ctx, 22, 20 - spH + 1 + bobY, 3, spH, iceTones, { rimTop: true });
    px(ctx, 23, 20 - spH + 1 + bobY, 1, spH, core);

    // 5) Chân vuốt băng bên gần gập chắc phía dưới
    drawVRect(ctx, 19, 33 + bobY, 7, 7, scaleTones, { rimTop: true });
    px(ctx, 21, 39 + bobY, 6, 3, claw);

    // 6) CÁNH WYVERN KHỔNG LỒ BÊN GẦN — VIỀN NHŨ BĂNG & MÀNG BĂNG PHÁT SÁNG (+15% ĐIỂM NHẤN)
    if (isUpStroke && !frostPhase) {
      drawVRect(ctx, 14, 3 + bobY, 19, 22, cryoTones, { rimTop: true });
      px(ctx, 17, 6 + bobY, 12, 13, iceBase);
      drawVRect(ctx, 23, 3 + bobY, 5, 21, scaleTones, { rimTop: true });
      drawVRect(ctx, 11, 2 + bobY, 15, 4, scaleTones, { rimTop: true });
      px(ctx, 11, 8 + bobY, 3, 4, core);
      px(ctx, 25, 2 + bobY, 3, 3, claw);
    } else if (isDnStroke && !frostPhase) {
      drawVRect(ctx, 14, 25 + bobY, 19, 22, cryoTones, { rimTop: false });
      px(ctx, 17, 31 + bobY, 12, 11, iceBase);
      drawVRect(ctx, 23, 25 + bobY, 5, 20, scaleTones, { far: true, rimTop: false });
      drawVRect(ctx, 11, 44 + bobY, 15, 4, scaleTones, { far: true, rimTop: false });
      px(ctx, 12, 46 + bobY, 3, 3, core);
    } else {
      const glideY = Math.round(wingPhase * 5) + (isAtk ? -3 : 0);
      drawVRect(ctx, 8, 17 + bobY + glideY, 22, 13, cryoTones, { rimTop: false });
      px(ctx, 11, 20 + bobY + glideY, 14, 7, iceBase);
      drawVRect(ctx, 9, 16 + bobY + glideY, 21, 4, scaleTones, { rimTop: true });
      px(ctx, 8, 29 + bobY + glideY, 3, 3, core);
      px(ctx, 16, 29 + bobY + glideY, 3, 3, iceBase);
      px(ctx, 27, 17 + bobY + glideY, 3, 3, claw);
    }

    // 7) Cổ rồng băng thanh thoát vươn cao + gai băng gáy (uốn mềm theo neckSwayY)
    const neckX = Math.round(atkX * 0.4);
    const neckY = Math.round(neckSwayY * 0.6 + atkY * 0.4);
    drawVRect(ctx, 29 + neckX, 15 + bobY + neckY, 8, 14, scaleTones, { rimTop: true });
    drawVRect(ctx, 32 + neckX, 21 + bobY + neckY, 4, 9, iceTones, { rimTop: false });
    px(ctx, 27 + neckX, 14 + bobY + neckY, 4, 3, core);

    // 8) ĐẦU RỒNG BĂNG & VƯƠNG MIỆN TINH THỂ BĂNG PHÂN NHÁNH (+15% SILHOUETTE)
    const headX = atkX + Math.round(glanceX * 0.7);
    const headY = bobY + atkY + Math.round(neckSwayY + glanceY * 0.5);
    const hLen = isMale ? 11 : 7;
    drawVRect(ctx, 35 - hLen + headX, 8 + headY, hLen + 2, 4, cryoTones, { rimTop: true });
    px(ctx, 36 - hLen + headX, 8 + headY, Math.max(2, hLen - 2), 2, core);
    drawVRect(ctx, 38 - hLen + headX, 5 + headY, 4, 4, iceTones, { rimTop: true }); // Nhánh băng chĩa lên
    drawVRect(ctx, 34 + headX, 12 + headY, 14, 10, scaleTones, { rimTop: true });

    // 9) Mắt rồng băng lam rực + phản quang 1px
    if (isBlink) {
      px(ctx, 39 + headX, 15 + headY, 3, 1, cryo);
    } else {
      px(ctx, 39 + headX, 14 + headY, 4, 3, cryo);
      px(ctx, 41 + headX, 15 + headY, 2, 2, '#0f2c47');
      px(ctx, 41 + headX, 14 + headY, 1, 1, core);
    }

    // 10) Hàm rồng & TINH THỂ BĂNG LĂNG KÍNH TỤ NGAY TẠI MUZZLEANCHOR KHI ATTACK
    if (frostPhase) {
      px(ctx, 39 + headX, 19 + headY, 10, 6, mouthIn);
      drawVRect(ctx, 38 + headX, 24 + headY, 11, 3, scaleTones, { far: true, rimTop: false });
      px(ctx, 41 + headX, 19 + headY, 2, 3, core);
      px(ctx, 46 + headX, 19 + headY, 2, 3, core);
      // Khối tinh thể băng lăng kính sắc cạnh ngay miệng rồng (muzzleAnchor)
      px(ctx, 47 + headX, 19 + headY, 8, 6, cryo);
      px(ctx, 49 + headX, 17 + headY, 4, 10, iceBase);
      px(ctx, 50 + headX, 20 + headY, 3, 4, core);
    } else if (chargePhase) {
      px(ctx, 39 + headX, 19 + headY, 9, 4, mouthIn);
      px(ctx, 44 + headX, 19 + headY, 4, 4, cryo);
      px(ctx, 45 + headX, 20 + headY, 2, 2, core);
    } else {
      px(ctx, 39 + headX, 20 + headY, 10, 2, scaleTones.midShadow);
      px(ctx, 42 + headX, 20 + headY, 2, 2, core);
      px(ctx, 46 + headX, 20 + headY, 2, 2, core);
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

    const yOff = (tf.inWater ? 8 : 4) * tf.totalScale;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -tf.drawW / 2, -tf.drawH + yOff, tf.drawW, tf.drawH);
  }

  const ICE_WYVERN_MODEL = {
    id: 'ice_wyvern',
    name: 'Băng Long',
    habitat: 'air',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 92,
    displayH: 92,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Rồng Băng sải cánh khổng lồ, bán kính chạm rộng ~24%)
    touchRadius: 56,

    // Tỷ lệ cắt Z-Order 4 hướng
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.38,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -38 },
      up:    { x: 0,   y: -44 },
      left:  { x: -24, y: -38 },
      right: { x: 24,  y: -38 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 2,  y: -29 },
      right: { x: -2, y: -29 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -29 },
      up:    { x: 0,  y: -29 },
      left:  { x: 2,  y: -29 },
      right: { x: -2, y: -29 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -20 },
      up:    { x: 0,   y: -46 },
      left:  { x: -35, y: -31 },
      right: { x: 35,  y: -31 }
    },
    // Khai báo muzzleAnchor chính xác ngay miệng phun hơi băng cho game.js bắn đạn băng #5be8ff
    muzzleAnchor: {
      down:  { x: 0,   y: -16 },
      up:    { x: 0,   y: -49 },
      left:  { x: -38, y: -31 },
      right: { x: 38,  y: -31 }
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (dùng cho headOverlay/tailOverlay & tương thích ngược)
     */
    drawFrame(ctx, dir, frameName, pal, _px, helpers) {
      const shading = (helpers && helpers.Shading) || (window.KNG && window.KNG.ModelEngine && window.KNG.ModelEngine.Shading);
      const isBlink = frameName === 'idle_b';
      const isFlapUp = frameName === 'walk_a';
      const isFlapDn = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: isBlink ? 1 : 0,
        glanceX: 0,
        glanceY: 0,
        wingPhase: isFlapUp ? -1 : isFlapDn ? 1 : 0,
        tailWave: isFlapUp ? -2 : isFlapDn ? 2 : 0,
        neckSwayY: isFlapUp ? 1 : isFlapDn ? -1 : 0
      };
      renderIceWyvernPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với đôi cánh Wyvern nhũ băng, đuôi 3 mũi băng uốn sóng & phun tinh thể băng 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const tailSegs = org.tailSegments || [];
      const neckSegs = org.neckSegments || [];
      const atk = tf.atkTf || { anticipation: 0, strike: 0, recoil: 0 };

      const rawWing = (org.gait && typeof org.gait.wingStroke === 'number')
        ? org.gait.wingStroke
        : ((limbs[0] && limbs[0].y) ? limbs[0].y * 0.65 : 0);
      const t0 = tailSegs[0] || { dx: 0, dy: 0 };
      const n0 = neckSegs[0] || { dx: 0, dy: 0 };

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
        wingPhase: rawWing,
        tailWave: t0.dy * 1.8 + t0.dx * 0.6,
        neckSwayY: n0.dy * 1.2
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderIceWyvernPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[ICE_WYVERN_MODEL.id] = ICE_WYVERN_MODEL;
})();



