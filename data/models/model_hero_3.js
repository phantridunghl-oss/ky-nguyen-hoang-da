/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — HERO #3: KỸ SƯ CƠ KHÍ (`engineer`) — v1.8.9 HD 2.5D
 * Đường dẫn: data/models/model_hero_3.js
 * --------------------------------------------------------------------------
 * Chuẩn HD Pixel Art 2.5D Tự Nhiên & Sống Động (120–240FPS+):
 *  - Lưới chuẩn 48x48 (FOOT_X = 24, FOOT_Y = 44, SADDLE_Y = 34)
 *  - Đổ bóng thể tích 3 sắc độ (Rim Highlight -> Base -> Mid-Shadow -> Deep)
 *  - Tách chi xa tối hơn 20% (farColor / isFarLimb)
 *  - 0% ctx.shadowBlur — viền 1px sắc nét do HeroEngine.getBakedFrame xử lý
 *  - Phong cách Kiến Tạo Kỷ Nguyên Thép: bộ đồ bảo hộ xanh coban, tạp dề da
 *    đựng cờ-lê, kính bảo hộ đồng trên trán, balo tụ điện phát sáng pixel
 *  - Tương thích hệ Giáp Rời 6 Slot (head/chest/hands/legs/feet/offhand)
 * ========================================================================== */
(function (global) {
  'use strict';

  const Engine = global.KNG && global.KNG.HeroEngine;
  if (!Engine) return;

  const PAL = {
    skin: '#efd0b4',
    skinShade: '#d1a884',
    hair: '#a65128',
    hairLight: '#cf7442',
    hairDark: '#6b3116',
    eye: '#2563eb',
    suit: '#2e5c8a',
    suitLight: '#4982ba',
    suitDark: '#1b3a59',
    apron: '#8c6239',
    apronLight: '#b38659',
    apronDark: '#593c21',
    brass: '#d9a441',
    brassLight: '#f5ce73',
    brassDark: '#8c641c',
    goggleGlass: '#56e2ff',
    goggleHalo: 'rgba(86, 226, 255, 0.35)',
    steel: '#687887',
    steelLight: '#97a9b8',
    steelDark: '#3d4954',
    pants: '#2b3b4e',
    pantsDark: '#192430',
    boots: '#3d2d22',
    bootsLight: '#634a39',
    bootsDark: '#241a13',
    packCore: '#fbbf24',
    packHalo: 'rgba(251, 191, 36, 0.36)'
  };

  function hasSlot(meta, slot) {
    return !!(meta && meta.loadout && meta.loadout[slot]);
  }

  function hidesHair(meta) {
    return !!(meta && meta.hidesHair);
  }

  // ------------------------------------------------------------------------
  // 1. BALO TỤ ĐIỆN & ỐNG XẢ CƠ KHÍ SAU LƯNG
  // ------------------------------------------------------------------------
  function drawBackPack(ctx, rig, px, meta) {
    if (rig.dead) return;
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const isSide = rig.isSide;
    const bob = rig.torsoBob || 0;

    if (rig.dir === 'up') {
      px.volumetricBox(ctx, tx + 1, ty + 1, tw - 2, 9, PAL.steel, { rimHex: PAL.steelLight });
      // Tụ điện đồng & van hơi
      px.rect(ctx, tx + 2, ty + 3, 2, 5, PAL.brass);
      px.rect(ctx, tx + tw - 4, ty + 3, 2, 5, PAL.brass);
      px.rect(ctx, tx + Math.floor(tw / 2) - 1, ty + 4, 2, 3, PAL.packCore);
      // Ăng-ten nhỏ lắc nhẹ
      px.vline(ctx, tx + tw - 2, ty - 3 + bob, 4, PAL.steelLight);
      px.dot(ctx, tx + tw - 2, ty - 3 + bob, PAL.packCore);
    } else if (isSide) {
      const bx = rig.dir === 'right' ? tx - 4 : tx + tw;
      px.volumetricBox(ctx, bx, ty + 1, 4, 8, PAL.steel, { isFarLimb: true });
      px.dot(ctx, bx + 1, ty + 4, PAL.packCore);
      px.vline(ctx, bx + 2, ty - 3 + bob, 4, PAL.steelLight);
      px.dot(ctx, bx + 2, ty - 3 + bob, PAL.packCore);
    } else if (!hasSlot(meta, 'chest')) {
      // Lộ nhẹ đầu ăng-ten sau vai khi nhìn thẳng
      px.vline(ctx, tx + tw - 1, ty - 3 + bob, 4, PAL.steelLight);
      px.dot(ctx, tx + tw - 1, ty - 3 + bob, PAL.packCore);
    }
  }

  // ------------------------------------------------------------------------
  // 2. CHÂN, QUẦN BẢO HỘ & ỦNG BỌC THÉP (TÁCH CHI XA -20%)
  // ------------------------------------------------------------------------
  function drawLegsAndBoots(ctx, rig, px, meta) {
    const wearLegs = hasSlot(meta, 'legs');
    const wearFeet = hasSlot(meta, 'feet');
    const hipY = rig.hipY;
    const isSide = rig.isSide;
    const farL = rig.farSide === 'L';
    const farR = rig.farSide === 'R';
    const baseLegH = rig.riding ? 5 : rig.crouch ? 6 : 8;
    const legCol = wearLegs ? PAL.pantsDark : PAL.pants;
    const bootCol = wearFeet ? PAL.bootsDark : PAL.boots;

    if (isSide) {
      const cx = rig.torsoX + 2;
      const lxB = cx + (rig.dir === 'right' ? rig.legLX : rig.legRX);
      const lyB = hipY - 1 + (rig.dir === 'right' ? rig.legLY : rig.legRY);
      const lxF = cx + (rig.dir === 'right' ? rig.legRX : rig.legLX);
      const lyF = hipY - 1 + (rig.dir === 'right' ? rig.legRY : rig.legLY);

      px.volumetricLimb(ctx, lxB, lyB, 4, baseLegH - 3, legCol, true);
      px.volumetricLimb(ctx, lxB, lyB + baseLegH - 3, 5, 3, bootCol, true);
      px.volumetricLimb(ctx, lxF, lyF, 4, baseLegH - 3, legCol, false);
      px.volumetricLimb(ctx, lxF, lyF + baseLegH - 3, 5, 3, bootCol, false);
      if (!wearFeet) px.dot(ctx, lxF + (rig.dir === 'right' ? 4 : 0), lyF + baseLegH - 2, PAL.brass);
      return;
    }

    const lx = rig.torsoX + 1 + rig.legLX;
    const rx = rig.torsoX + rig.torsoW - 5 + rig.legRX;
    const ly = hipY - 1 + rig.legLY;
    const ry = hipY - 1 + rig.legRY;

    px.volumetricLimb(ctx, lx, ly, 4, baseLegH - 3, legCol, farL);
    px.volumetricLimb(ctx, lx, ly + baseLegH - 3, 4, 3, bootCol, farL);
    if (!wearFeet) px.hline(ctx, lx, ly + baseLegH - 3, 4, PAL.steelLight);

    px.volumetricLimb(ctx, rx, ry, 4, baseLegH - 3, legCol, farR);
    px.volumetricLimb(ctx, rx, ry + baseLegH - 3, 4, 3, bootCol, farR);
    if (!wearFeet) px.hline(ctx, rx, ry + baseLegH - 3, 4, PAL.steelLight);
  }

  // ------------------------------------------------------------------------
  // 3. THÂN ÁO KỸ SƯ, TẠP DỀ ĐỒ NGHỀ & ĐAI ĐỒNG
  // ------------------------------------------------------------------------
  function drawTorso(ctx, rig, px, meta) {
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const th = rig.torsoH;
    const isSide = rig.isSide;
    const expand = rig.chestExpand || 0;

    px.volumetricBox(ctx, tx - (expand && !isSide ? 1 : 0), ty, tw + (expand && !isSide ? 2 : 0), th, PAL.suit, {
      rimHex: PAL.suitLight
    });

    if (!hasSlot(meta, 'chest')) {
      if (rig.dir === 'down') {
        // Tạp dề da & túi đựng cờ-lê
        px.shadedBox(ctx, tx + 2, ty + 2, tw - 4, th - 4, PAL.apronLight, PAL.apron, PAL.apronDark);
        px.hline(ctx, tx + 1, ty, tw - 2, PAL.brass);
        px.dot(ctx, tx + 3, ty + 4, PAL.steelLight);
        px.dot(ctx, tx + tw - 4, ty + 4, PAL.brassLight);
      } else if (isSide) {
        px.vline(ctx, tx + (rig.dir === 'right' ? tw - 2 : 1), ty + 2, th - 4, PAL.apron);
      }
    }

    // Thắt lưng dụng cụ nhiều ngăn
    px.hline(ctx, tx, ty + th - 3, tw, PAL.apronDark);
    px.hline(ctx, tx, ty + th - 2, tw, PAL.apron);
    if (rig.dir === 'down') {
      px.rect(ctx, tx + 1, ty + th - 3, 2, 2, PAL.brass);
      px.rect(ctx, tx + tw - 3, ty + th - 3, 2, 2, PAL.brass);
    }
  }

  // ------------------------------------------------------------------------
  // 4. TAY & GĂNG CÁCH ĐIỆN KỸ SƯ (CHI XA TỐI 20%)
  // ------------------------------------------------------------------------
  function drawArm(ctx, x, y, isFar, wearHands, px) {
    const sleeveCol = isFar ? px.farColor(PAL.suit) : PAL.suit;
    const gloveCol = wearHands ? PAL.steelDark : PAL.apronDark;
    px.volumetricLimb(ctx, x, y, 3, 4, sleeveCol, isFar);
    px.volumetricLimb(ctx, x, y + 4, 3, 3, gloveCol, isFar);
    if (!wearHands) px.hline(ctx, x, y + 4, 3, isFar ? px.farColor(PAL.brass) : PAL.brass);
  }

  function drawArms(ctx, rig, px, meta, pass) {
    const wearHands = hasSlot(meta, 'hands');
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    if (rig.isSide) {
      const fx = tx + 2 + (rig.dir === 'right' ? rig.armLX : rig.armRX);
      const fy = ty + 1 + (rig.dir === 'right' ? rig.armLY : rig.armRY);
      const nx = tx + 3 + (rig.dir === 'right' ? rig.armRX : rig.armLX);
      const ny = ty + 1 + (rig.dir === 'right' ? rig.armRY : rig.armLY);
      if (pass === 'back') drawArm(ctx, fx, fy, true, wearHands, px);
      if (pass === 'front') drawArm(ctx, nx, ny, false, wearHands, px);
      return;
    }
    if (pass === 'front') {
      drawArm(ctx, tx - 3 + rig.armLX, ty + 1 + rig.armLY, rig.farSide === 'L', wearHands, px);
      drawArm(ctx, tx + tw + rig.armRX, ty + 1 + rig.armRY, rig.farSide === 'R', wearHands, px);
    }
  }

  // ------------------------------------------------------------------------
  // 5. ĐẦU, TÓC ĐỒNG RỐI & KÍNH BẢO HỘ ĐỒNG TRÊN TRÁN
  // ------------------------------------------------------------------------
  function drawHead(ctx, rig, px, meta) {
    const hx = rig.headX;
    const hy = rig.headY;
    const hw = rig.headW;
    const hh = rig.headH;
    const isSide = rig.isSide;
    const hideHair = hidesHair(meta);
    const hSway = rig.hairSwayX || 0;
    const hLift = rig.hairLiftY || 0;

    px.shadedRound(ctx, hx, hy + 1, hw, hh - 1, '#fce4cf', PAL.skin, PAL.skinShade, '#fff5ec');

    if (rig.dir === 'down') {
      px.drawEye(ctx, hx + 2, hy + 6, PAL.eye, rig.blink, false, rig.eyeGlanceX, rig.eyeGlanceY);
      px.drawEye(ctx, hx + hw - 5, hy + 6, PAL.eye, rig.blink, false, rig.eyeGlanceX, rig.eyeGlanceY);
      px.hline(ctx, hx + 5, hy + 9, 2, '#b07b61');
    } else if (isSide) {
      const ex = rig.dir === 'right' ? hx + hw - 4 : hx + 2;
      px.drawEye(ctx, ex, hy + 6, PAL.eye, rig.blink, true, rig.eyeGlanceX, rig.eyeGlanceY);
    }

    if (!hideHair) {
      px.shadedRound(ctx, hx - 1, hy - 1, hw + 2, 5, PAL.hairLight, PAL.hair, PAL.hairDark, '#e39666');
      if (rig.dir === 'down') {
        px.rect(ctx, hx + 1, hy + 3, 2, 2, PAL.hair);
        px.rect(ctx, hx + hw - 3, hy + 3, 2, 2, PAL.hairDark);
        if (!hasSlot(meta, 'head')) {
          // Kính bảo hộ gọng đồng trên trán
          px.hline(ctx, hx, hy + 2, hw, PAL.brassDark);
          px.shadedBox(ctx, hx + 1, hy + 1, 4, 3, PAL.brassLight, PAL.brass, PAL.brassDark);
          px.shadedBox(ctx, hx + hw - 5, hy + 1, 4, 3, PAL.brassLight, PAL.brass, PAL.brassDark);
          px.rect(ctx, hx + 2, hy + 2, 2, 1, PAL.goggleGlass);
          px.rect(ctx, hx + hw - 4, hy + 2, 2, 1, PAL.goggleGlass);
        }
      } else if (rig.dir === 'up') {
        px.volumetricBox(ctx, hx, hy + 1, hw, hh - 2, PAL.hair, { rimHex: PAL.hairLight });
        px.rect(ctx, hx + 2 + hSway, hy + 6 + hLift, 3, 3, PAL.hairDark);
        if (!hasSlot(meta, 'head')) px.hline(ctx, hx, hy + 2, hw, PAL.brassDark);
      } else {
        const backX = rig.dir === 'right' ? hx - 1 : hx + hw - 2;
        px.rect(ctx, backX, hy + 2, 3, 5, PAL.hairDark);
        px.dot(ctx, backX + hSway, hy + 4 + hLift, PAL.hairLight);
        if (!hasSlot(meta, 'head')) {
          px.hline(ctx, hx, hy + 2, hw, PAL.brassDark);
          const gx = rig.dir === 'right' ? hx + hw - 4 : hx + 1;
          px.shadedBox(ctx, gx, hy + 1, 3, 3, PAL.brassLight, PAL.brass, PAL.brassDark);
          px.dot(ctx, gx + 1, hy + 2, PAL.goggleGlass);
        }
      }
    }
  }

  function drawEmissive(ctx, rig, px, meta) {
    if (rig.dead) return;
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const bob = rig.torsoBob || 0;
    // Điểm sáng trên tụ điện balo & ăng-ten
    if (rig.dir === 'up') {
      px.rimGlowPixel(ctx, tx + Math.floor(tw / 2) - 1, ty + 4, 2, 3, PAL.packCore, PAL.packHalo);
      px.rimGlowPixel(ctx, tx + tw - 2, ty - 3 + bob, 1, 1, PAL.packCore, PAL.packHalo);
    } else if (!hasSlot(meta, 'head') && rig.dir === 'down' && !hidesHair(meta)) {
      px.rimGlowPixel(ctx, rig.headX + 2, rig.headY + 2, 2, 1, PAL.goggleGlass, PAL.goggleHalo);
      px.rimGlowPixel(ctx, rig.headX + rig.headW - 4, rig.headY + 2, 2, 1, PAL.goggleGlass, PAL.goggleHalo);
    }
  }

  function drawDeadPose(ctx, rig, px) {
    px.shadedRound(ctx, 10, 31, 28, 8, PAL.suitLight, PAL.suit, PAL.suitDark);
    px.shadedBox(ctx, 14, 33, 8, 5, PAL.apronLight, PAL.apron, PAL.apronDark);
    px.shadedRound(ctx, 8, 28, 9, 9, '#fce4cf', PAL.skin, PAL.skinShade);
    px.rect(ctx, 7, 27, 9, 4, PAL.hair);
    px.dot(ctx, 11, 33, '#261a16');
    px.dot(ctx, 13, 33, '#261a16');
    px.shadedBox(ctx, 30, 33, 9, 5, PAL.bootsLight, PAL.boots, PAL.bootsDark);
  }

  Engine.registerHero('engineer', {
    id: 'engineer',
    name: 'Kỹ Sư Cơ Khí',
    palette: PAL,
    draw: function (ctx, rig, px, meta) {
      if (rig.dead) {
        drawDeadPose(ctx, rig, px);
      } else {
        drawBackPack(ctx, rig, px, meta);
        drawArms(ctx, rig, px, meta, 'back');
        drawLegsAndBoots(ctx, rig, px, meta);
        drawTorso(ctx, rig, px, meta);
        drawArms(ctx, rig, px, meta, 'front');
        drawHead(ctx, rig, px, meta);
      }
    },
    drawEmissive: drawEmissive
  });
})(typeof window !== 'undefined' ? window : globalThis);



