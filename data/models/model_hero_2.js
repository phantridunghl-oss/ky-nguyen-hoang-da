/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — HERO #2: BẬC THẦY THUẦN THÚ (`beastmaster`) — v1.8.9 HD 2.5D
 * Đường dẫn: data/models/model_hero_2.js
 * --------------------------------------------------------------------------
 * Chuẩn HD Pixel Art 2.5D Tự Nhiên & Sống Động (120–240FPS+):
 *  - Lưới chuẩn 48x48 (FOOT_X = 24, FOOT_Y = 44, SADDLE_Y = 34)
 *  - Đổ bóng thể tích 3 sắc độ (Rim Highlight -> Base -> Mid-Shadow -> Deep)
 *  - Tách chi xa tối hơn 20% (farColor / isFarLimb)
 *  - 0% ctx.shadowBlur — viền 1px sắc nét do HeroEngine.getBakedFrame xử lý
 *  - Phong cách Linh Hồn Hoang Dã: bờm lông sói nâu-vàng, vòng xương thú,
 *    bện tóc bay theo gió, ngọc thuần hóa phát sáng (emissive pixel)
 *  - Tương thích hệ Giáp Rời 6 Slot (head/chest/hands/legs/feet/offhand)
 * ========================================================================== */
(function (global) {
  'use strict';

  const Engine = global.KNG && global.KNG.HeroEngine;
  if (!Engine) return;

  const PAL = {
    skin: '#d9a173',
    skinShade: '#b57b50',
    skinPaint: '#4cc9c0',
    hair: '#2a2220',
    hairLight: '#4a3d38',
    hairDark: '#171211',
    eye: '#f59e0b',
    tunic: '#8a5a32',
    tunicLight: '#b37b49',
    tunicDark: '#59371c',
    pelt: '#6b5e54',
    peltLight: '#9c8c7e',
    peltDark: '#423933',
    bone: '#f2ead8',
    boneShade: '#c7b899',
    strap: '#4f301e',
    strapLight: '#784c31',
    pants: '#4a3b2c',
    pantsDark: '#2e241b',
    boots: '#543c24',
    bootsLight: '#7d5b39',
    bootsDark: '#302214',
    spiritCore: '#5ef2d6',
    spiritHalo: 'rgba(94, 242, 214, 0.35)'
  };

  function hasSlot(meta, slot) {
    return !!(meta && meta.loadout && meta.loadout[slot]);
  }

  function hidesHair(meta) {
    return !!(meta && meta.hidesHair);
  }

  // ------------------------------------------------------------------------
  // 1. ÁO CHOÀNG LÔNG SÓI & BÍCH CẨM HOANG DÃ PHÍA SAU
  // ------------------------------------------------------------------------
  function drawBackPelt(ctx, rig, px, meta) {
    if (rig.dead) return;
    if (hasSlot(meta, 'chest')) return; // Không đè khi đã mặc áo giáp rời khác

    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const th = rig.torsoH;
    const isSide = rig.isSide;
    const sway = rig.capeSway || 0;
    const lift = rig.capeLift || 0;

    if (rig.dir === 'down' || isSide) {
      const cx = rig.dir === 'right' ? tx - 3 + sway : rig.dir === 'left' ? tx + tw - 1 - sway : tx - 1;
      const cw = isSide ? 4 : tw + 2;
      const ch = Math.max(7, th + 3 - lift);
      px.ditherPatch(ctx, cx, ty + 1, cw, ch, isSide ? px.farColor(PAL.pelt) : PAL.pelt, PAL.peltDark);
      px.hline(ctx, cx, ty + 1, cw, PAL.peltLight);
      // Rìa lông răng cưa bay theo gió
      px.dot(ctx, cx + sway, ty + ch + 1, PAL.peltLight);
      if (!isSide) px.dot(ctx, cx + cw - 1 + sway, ty + ch + 1, PAL.peltDark);
    }
  }

  // ------------------------------------------------------------------------
  // 2. CHÂN, QUẦN DA & XÀ CẠP LÔNG THÚ (TÁCH CHI XA -20%)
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
      if (!wearFeet) px.hline(ctx, lxF, lyF + baseLegH - 4, 4, PAL.peltLight);
      return;
    }

    const lx = rig.torsoX + 1 + rig.legLX;
    const rx = rig.torsoX + rig.torsoW - 5 + rig.legRX;
    const ly = hipY - 1 + rig.legLY;
    const ry = hipY - 1 + rig.legRY;

    px.volumetricLimb(ctx, lx, ly, 4, baseLegH - 3, legCol, farL);
    px.volumetricLimb(ctx, lx, ly + baseLegH - 3, 4, 3, bootCol, farL);
    if (!wearFeet) px.hline(ctx, lx, ly + baseLegH - 4, 4, PAL.peltLight);

    px.volumetricLimb(ctx, rx, ry, 4, baseLegH - 3, legCol, farR);
    px.volumetricLimb(ctx, rx, ry + baseLegH - 3, 4, 3, bootCol, farR);
    if (!wearFeet) px.hline(ctx, rx, ry + baseLegH - 4, 4, PAL.peltLight);
  }

  // ------------------------------------------------------------------------
  // 3. THÂN ÁO DA, BỜM LÔNG VAI & VÒNG NANH THÚ
  // ------------------------------------------------------------------------
  function drawTorso(ctx, rig, px, meta) {
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const th = rig.torsoH;
    const isSide = rig.isSide;
    const expand = rig.chestExpand || 0;

    px.volumetricBox(ctx, tx - (expand && !isSide ? 1 : 0), ty, tw + (expand && !isSide ? 2 : 0), th, PAL.tunic, {
      rimHex: PAL.tunicLight
    });

    if (!hasSlot(meta, 'chest')) {
      // Bờm lông sói phủ vai
      px.ditherPatch(ctx, tx - (isSide ? 0 : 1), ty, tw + (isSide ? 0 : 2), 3, PAL.peltLight, PAL.pelt);
      px.hline(ctx, tx, ty + 3, tw, PAL.peltDark);

      // Vòng cổ nanh thú & viên ngọc linh hồn thuần hóa
      if (rig.dir === 'down') {
        px.dot(ctx, tx + 3, ty + 4, PAL.bone);
        px.dot(ctx, tx + tw - 4, ty + 4, PAL.bone);
        px.rect(ctx, tx + Math.floor(tw / 2) - 1, ty + 4, 2, 2, PAL.spiritCore);
      }
    }

    // Thắt lưng da + khuy xương
    px.hline(ctx, tx, ty + th - 3, tw, PAL.strap);
    px.hline(ctx, tx, ty + th - 2, tw, '#301c11');
    if (rig.dir === 'down') {
      px.rect(ctx, tx + Math.floor(tw / 2) - 1, ty + th - 3, 2, 2, PAL.bone);
    }
  }

  // ------------------------------------------------------------------------
  // 4. TAY & VÒNG BĂNG QUẤN THUẦN THÚ (CHI XA TỐI 20%)
  // ------------------------------------------------------------------------
  function drawArm(ctx, x, y, isFar, wearHands, px) {
    const skinCol = isFar ? px.farColor(PAL.skin) : PAL.skin;
    const wrapCol = isFar ? px.farColor(PAL.strap) : PAL.strap;
    px.volumetricLimb(ctx, x, y, 3, 4, skinCol, isFar);
    if (!wearHands) {
      px.hline(ctx, x, y + 3, 3, wrapCol);
      px.hline(ctx, x, y + 4, 3, isFar ? px.farColor(PAL.boneShade) : PAL.boneShade);
    }
    px.volumetricLimb(ctx, x, y + 5, 3, 2, skinCol, isFar);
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
  // 5. ĐẦU, VẼ MẶT BỘ LẠC, TÓC BỆN & LÔNG VŨ THUẦN THÚ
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

    px.shadedRound(ctx, hx, hy + 1, hw, hh - 1, '#ebc098', PAL.skin, PAL.skinShade, '#fae2c8');

    if (rig.dir === 'down') {
      px.drawEye(ctx, hx + 2, hy + 6, PAL.eye, rig.blink, false, rig.eyeGlanceX, rig.eyeGlanceY);
      px.drawEye(ctx, hx + hw - 5, hy + 6, PAL.eye, rig.blink, false, rig.eyeGlanceX, rig.eyeGlanceY);
      // Vạch vẽ mặt ngọc lam thuần hóa
      px.dot(ctx, hx + 1, hy + 8, PAL.skinPaint);
      px.dot(ctx, hx + 2, hy + 8, PAL.skinPaint);
      px.dot(ctx, hx + hw - 2, hy + 8, PAL.skinPaint);
      px.dot(ctx, hx + hw - 3, hy + 8, PAL.skinPaint);
      px.hline(ctx, hx + 5, hy + 9, 2, '#8a5233');
    } else if (isSide) {
      const ex = rig.dir === 'right' ? hx + hw - 4 : hx + 2;
      px.drawEye(ctx, ex, hy + 6, PAL.eye, rig.blink, true, rig.eyeGlanceX, rig.eyeGlanceY);
      px.hline(ctx, rig.dir === 'right' ? hx + hw - 3 : hx + 1, hy + 8, 2, PAL.skinPaint);
    }

    if (!hideHair) {
      // Mái tóc đen hoang dã xếp lớp
      px.shadedRound(ctx, hx - 1, hy - 1, hw + 2, 5, PAL.hairLight, PAL.hair, PAL.hairDark, '#63534d');
      if (rig.dir === 'down') {
        px.rect(ctx, hx - 1, hy + 3, 2, 6, PAL.hairDark);
        px.rect(ctx, hx + hw - 1, hy + 3, 2, 6, PAL.hairDark);
        px.dot(ctx, hx + 2, hy + 3, PAL.hairLight);
        px.dot(ctx, hx + 5, hy + 3, PAL.hair);
        if (!hasSlot(meta, 'head')) {
          // Băng trán da & cặp lông vũ thuần thú
          px.hline(ctx, hx, hy + 3, hw, PAL.strap);
          px.dot(ctx, hx + 3, hy + 3, PAL.bone);
          px.vline(ctx, hx - 1 + hSway, hy - 2 + hLift, 5, '#e8e0d0');
          px.dot(ctx, hx - 1 + hSway, hy - 2 + hLift, PAL.spiritCore);
        }
      } else if (rig.dir === 'up') {
        px.volumetricBox(ctx, hx - 1, hy + 1, hw + 2, hh - 1, PAL.hair, { rimHex: PAL.hairLight });
        // Bím tóc dài đung đưa theo gió
        px.rect(ctx, hx + 4 + hSway, hy + 7 + hLift, 4, 6, PAL.hairDark);
        px.hline(ctx, hx + 4 + hSway, hy + 10 + hLift, 4, PAL.boneShade);
      } else {
        const backX = rig.dir === 'right' ? hx - 2 : hx + hw - 1;
        px.rect(ctx, backX, hy + 2, 3, 7, PAL.hairDark);
        px.rect(ctx, backX + (rig.dir === 'right' ? -1 : 2) + hSway, hy + 5 + hLift, 2, 5, PAL.hair);
        if (!hasSlot(meta, 'head')) {
          px.hline(ctx, hx, hy + 3, hw, PAL.strap);
          px.vline(ctx, backX + 1, hy - 2 + hLift, 5, '#e8e0d0');
          px.dot(ctx, backX + 1, hy - 2 + hLift, PAL.spiritCore);
        }
      }
    }
  }

  // ------------------------------------------------------------------------
  // 6. LỚP PHÁT SÁNG LINH HỒN (0% shadowBlur)
  // ------------------------------------------------------------------------
  function drawEmissive(ctx, rig, px, meta) {
    if (rig.dead || rig.dir !== 'down' || hasSlot(meta, 'chest')) return;
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    px.rimGlowPixel(ctx, tx + Math.floor(tw / 2) - 1, ty + 4, 2, 2, PAL.spiritCore, PAL.spiritHalo);
  }

  function drawDeadPose(ctx, rig, px) {
    px.shadedRound(ctx, 10, 31, 28, 8, PAL.tunicLight, PAL.tunic, PAL.tunicDark);
    px.ditherPatch(ctx, 12, 32, 9, 6, PAL.peltLight, PAL.pelt);
    px.shadedRound(ctx, 8, 28, 9, 9, '#ebc098', PAL.skin, PAL.skinShade);
    px.rect(ctx, 7, 27, 9, 5, PAL.hair);
    px.dot(ctx, 11, 33, '#261a16');
    px.dot(ctx, 13, 33, '#261a16');
    px.shadedBox(ctx, 30, 33, 9, 5, PAL.bootsLight, PAL.boots, PAL.bootsDark);
  }

  Engine.registerHero('beastmaster', {
    id: 'beastmaster',
    name: 'Bậc Thầy Thuần Thú',
    palette: PAL,
    draw: function (ctx, rig, px, meta) {
      if (rig.dead) {
        drawDeadPose(ctx, rig, px);
      } else {
        drawBackPelt(ctx, rig, px, meta);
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



