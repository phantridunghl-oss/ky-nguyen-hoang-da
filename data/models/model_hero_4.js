/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — HERO #4: CHIẾN BINH THIẾT GIÁP (`vanguard`) — v1.8.9 HD 2.5D
 * Đường dẫn: data/models/model_hero_4.js
 * --------------------------------------------------------------------------
 * Chuẩn HD Pixel Art 2.5D Tự Nhiên & Sống Động (120–240FPS+):
 *  - Lưới chuẩn 48x48 (FOOT_X = 24, FOOT_Y = 44, SADDLE_Y = 34)
 *  - Đổ bóng thể tích 3 sắc độ (Rim Highlight -> Base -> Mid-Shadow -> Deep)
 *  - Tách chi xa tối hơn 20% (farColor / isFarLimb)
 *  - 0% ctx.shadowBlur — viền 1px sắc nét do HeroEngine.getBakedFrame xử lý
 *  - Phong cách Pháo Đài Sống: giáp nền thép xám-đỏ thẫm vững chãi, áo choàng
 *    ngắn đỏ chiến trận bay theo gió, lõi phản lực xanh băng trước ngực
 *  - Tương thích hệ Giáp Rời 6 Slot (head/chest/hands/legs/feet/offhand)
 * ========================================================================== */
(function (global) {
  'use strict';

  const Engine = global.KNG && global.KNG.HeroEngine;
  if (!Engine) return;

  const PAL = {
    skin: '#deb494',
    skinShade: '#ba8c6c',
    hair: '#2b303a',
    hairLight: '#4e5666',
    hairDark: '#181b21',
    eye: '#38bdf8',
    plate: '#4a5568',
    plateLight: '#7a889e',
    plateDark: '#262c38',
    under: '#232830',
    crimson: '#a82834',
    crimsonLight: '#d94553',
    crimsonDark: '#66141d',
    trim: '#cbd5e1',
    boots: '#2d3440',
    bootsLight: '#556073',
    bootsDark: '#181c24',
    core: '#38e8ff',
    coreHalo: 'rgba(56, 232, 255, 0.4)'
  };

  function hasSlot(meta, slot) {
    return !!(meta && meta.loadout && meta.loadout[slot]);
  }

  function hidesHair(meta) {
    return !!(meta && meta.hidesHair);
  }

  // ------------------------------------------------------------------------
  // 1. ÁO CHOÀNG ĐỎ CHIẾN TRẬN BAY THEO GIÓ
  // ------------------------------------------------------------------------
  function drawBackCape(ctx, rig, px, meta) {
    if (rig.dead || hasSlot(meta, 'chest')) return;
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
      px.shadedBox(ctx, cx, ty + 1, cw, ch, PAL.crimsonLight, isSide ? px.farColor(PAL.crimson) : PAL.crimson, PAL.crimsonDark);
      px.hline(ctx, cx + sway, ty + ch, cw, PAL.trim);
    }
  }

  // ------------------------------------------------------------------------
  // 2. CHÂN VỮNG CHÃI & ỦNG TỪ TÍNH (TÁCH CHI XA -20%)
  // ------------------------------------------------------------------------
  function drawLegsAndBoots(ctx, rig, px, meta) {
    const wearLegs = hasSlot(meta, 'legs');
    const wearFeet = hasSlot(meta, 'feet');
    const hipY = rig.hipY;
    const isSide = rig.isSide;
    const farL = rig.farSide === 'L';
    const farR = rig.farSide === 'R';
    const baseLegH = rig.riding ? 5 : rig.crouch ? 6 : 8;
    const legCol = wearLegs ? PAL.under : PAL.plate;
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
      if (!wearFeet) px.hline(ctx, lxF, lyF + baseLegH - 2, 4, PAL.crimsonLight);
      return;
    }

    const lx = rig.torsoX + 1 + rig.legLX;
    const rx = rig.torsoX + rig.torsoW - 5 + rig.legRX;
    const ly = hipY - 1 + rig.legLY;
    const ry = hipY - 1 + rig.legRY;

    px.volumetricLimb(ctx, lx, ly, 4, baseLegH - 3, legCol, farL);
    px.volumetricLimb(ctx, lx, ly + baseLegH - 3, 4, 3, bootCol, farL);
    if (!wearFeet) px.hline(ctx, lx, ly + baseLegH - 3, 4, PAL.trim);

    px.volumetricLimb(ctx, rx, ry, 4, baseLegH - 3, legCol, farR);
    px.volumetricLimb(ctx, rx, ry + baseLegH - 3, 4, 3, bootCol, farR);
    if (!wearFeet) px.hline(ctx, rx, ry + baseLegH - 3, 4, PAL.trim);
  }

  // ------------------------------------------------------------------------
  // 3. THÂN GIÁP VAI RỘNG & LÕI PHẢN LỰC NGỰC
  // ------------------------------------------------------------------------
  function drawTorso(ctx, rig, px, meta) {
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const th = rig.torsoH;
    const isSide = rig.isSide;
    const expand = rig.chestExpand || 0;

    px.volumetricBox(ctx, tx - (expand && !isSide ? 1 : 0), ty, tw + (expand && !isSide ? 2 : 0), th, PAL.plate, {
      rimHex: PAL.plateLight
    });

    if (!hasSlot(meta, 'chest')) {
      // Đệm vai rộng uy dũng của Chiến Binh Thiết Giáp
      if (!isSide) {
        px.shadedBox(ctx, tx - 2, ty, 3, 4, PAL.plateLight, PAL.plate, PAL.plateDark);
        px.shadedBox(ctx, tx + tw - 1, ty, 3, 4, PAL.plateLight, PAL.plate, PAL.plateDark);
        px.hline(ctx, tx - 2, ty, 3, PAL.crimsonLight);
        px.hline(ctx, tx + tw - 1, ty, 3, PAL.crimsonLight);
      }
      if (rig.dir === 'down') {
        // Viền chữ V & lõi phản lực trước ngực
        px.hline(ctx, tx + 2, ty + 2, tw - 4, PAL.crimson);
        px.rect(ctx, tx + Math.floor(tw / 2) - 1, ty + 3, 2, 3, PAL.core);
      } else if (rig.dir === 'up') {
        px.rect(ctx, tx + 2, ty + 2, tw - 4, 6, PAL.plateDark);
        px.vline(ctx, tx + Math.floor(tw / 2), ty + 3, 4, PAL.core);
      }
    }

    // Đai lưng thép
    px.hline(ctx, tx, ty + th - 3, tw, PAL.plateDark);
    px.hline(ctx, tx, ty + th - 2, tw, PAL.crimson);
    if (rig.dir === 'down') px.rect(ctx, tx + Math.floor(tw / 2) - 1, ty + th - 3, 2, 2, PAL.trim);
  }

  // ------------------------------------------------------------------------
  // 4. TAY & BAO TAY PHÁO ĐÀI (CHI XA TỐI 20%)
  // ------------------------------------------------------------------------
  function drawArm(ctx, x, y, isFar, wearHands, px) {
    const sleeveCol = isFar ? px.farColor(PAL.plate) : PAL.plate;
    const fistCol = wearHands ? PAL.under : PAL.boots;
    px.volumetricLimb(ctx, x, y, 3, 4, sleeveCol, isFar);
    px.volumetricLimb(ctx, x, y + 4, 3, 3, fistCol, isFar);
    if (!wearHands) px.hline(ctx, x, y + 4, 3, isFar ? px.farColor(PAL.crimson) : PAL.crimsonLight);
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
  // 5. ĐẦU, TÓC NGẮN THÉP & VẾT SẸO CHIẾN BINH
  // ------------------------------------------------------------------------
  function drawHead(ctx, rig, px, meta) {
    const hx = rig.headX;
    const hy = rig.headY;
    const hw = rig.headW;
    const hh = rig.headH;
    const isSide = rig.isSide;
    const hideHair = hidesHair(meta);
    const hSway = rig.hairSwayX || 0;

    px.shadedRound(ctx, hx, hy + 1, hw, hh - 1, '#f0cbb0', PAL.skin, PAL.skinShade, '#fff0e2');

    if (rig.dir === 'down') {
      px.drawEye(ctx, hx + 2, hy + 6, PAL.eye, rig.blink, false, rig.eyeGlanceX, rig.eyeGlanceY);
      px.drawEye(ctx, hx + hw - 5, hy + 6, PAL.eye, rig.blink, false, rig.eyeGlanceX, rig.eyeGlanceY);
      // Vết sẹo chiến trận mảnh trên má phải
      px.vline(ctx, hx + hw - 3, hy + 7, 2, '#a35d4f');
      px.hline(ctx, hx + 4, hy + 9, 4, '#8c5a44');
    } else if (isSide) {
      const ex = rig.dir === 'right' ? hx + hw - 4 : hx + 2;
      px.drawEye(ctx, ex, hy + 6, PAL.eye, rig.blink, true, rig.eyeGlanceX, rig.eyeGlanceY);
    }

    if (!hideHair) {
      // Tóc ngắn vuốt ngược gọn gàng
      px.shadedRound(ctx, hx - 1, hy - 1, hw + 2, 5, PAL.hairLight, PAL.hair, PAL.hairDark, '#6d768a');
      if (rig.dir === 'down') {
        px.rect(ctx, hx, hy + 3, 2, 2, PAL.hairDark);
        px.rect(ctx, hx + hw - 2, hy + 3, 2, 2, PAL.hairDark);
        if (!hasSlot(meta, 'head')) {
          px.hline(ctx, hx, hy + 2, hw, PAL.crimson);
          px.dot(ctx, hx + Math.floor(hw / 2), hy + 2, PAL.trim);
        }
      } else if (rig.dir === 'up') {
        px.volumetricBox(ctx, hx, hy + 1, hw, hh - 2, PAL.hair, { rimHex: PAL.hairLight });
        px.dot(ctx, hx + 4 + hSway, hy + 7, PAL.hairLight);
      } else {
        const backX = rig.dir === 'right' ? hx - 1 : hx + hw - 2;
        px.rect(ctx, backX, hy + 2, 3, 5, PAL.hairDark);
        if (!hasSlot(meta, 'head')) px.hline(ctx, hx, hy + 2, hw, PAL.crimson);
      }
    }
  }

  function drawEmissive(ctx, rig, px, meta) {
    if (rig.dead || hasSlot(meta, 'chest')) return;
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    if (rig.dir === 'down') {
      px.rimGlowPixel(ctx, tx + Math.floor(tw / 2) - 1, ty + 3, 2, 3, PAL.core, PAL.coreHalo);
    } else if (rig.dir === 'up') {
      px.rimGlowPixel(ctx, tx + Math.floor(tw / 2), ty + 3, 1, 4, PAL.core, PAL.coreHalo);
    }
  }

  function drawDeadPose(ctx, rig, px) {
    px.shadedRound(ctx, 10, 31, 28, 8, PAL.plateLight, PAL.plate, PAL.plateDark);
    px.shadedBox(ctx, 14, 33, 8, 5, PAL.crimsonLight, PAL.crimson, PAL.crimsonDark);
    px.shadedRound(ctx, 8, 28, 9, 9, '#f0cbb0', PAL.skin, PAL.skinShade);
    px.rect(ctx, 7, 27, 9, 4, PAL.hair);
    px.dot(ctx, 11, 33, '#261a16');
    px.dot(ctx, 13, 33, '#261a16');
    px.shadedBox(ctx, 30, 33, 9, 5, PAL.bootsLight, PAL.boots, PAL.bootsDark);
  }

  Engine.registerHero('vanguard', {
    id: 'vanguard',
    name: 'Chiến Binh Thiết Giáp',
    palette: PAL,
    draw: function (ctx, rig, px, meta) {
      if (rig.dead) {
        drawDeadPose(ctx, rig, px);
      } else {
        drawBackCape(ctx, rig, px, meta);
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



