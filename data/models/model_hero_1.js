/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — HERO #1: THỢ SĂN RỪNG SÂU (`hunter`) — v1.8.9 HD 2.5D
 * Đường dẫn: data/models/model_hero_1.js
 * --------------------------------------------------------------------------
 * Chuẩn HD Pixel Art 2.5D Tự Nhiên & Sống Động (120–240FPS+):
 *  - Lưới chuẩn 48x48 (FOOT_X = 24, FOOT_Y = 44, SADDLE_Y = 34)
 *  - Đổ bóng thể tích 3 sắc độ (Rim Highlight -> Base -> Mid-Shadow -> Deep)
 *  - Tách chi xa tối hơn 20% (farColor / isFarLimb)
 *  - 0% ctx.shadowBlur — viền 1px sắc nét do HeroEngine.getBakedFrame xử lý
 *  - Động học sống động: nhịp thở, chớp/liếc mắt, tóc & khăn/áo choàng bay,
 *    bước chạy vòng cung (arc stride), đầy đủ 4 hướng & 8 pose
 *  - Tương thích hệ Giáp Rời 6 Slot (head/chest/hands/legs/feet/offhand):
 *    tự ẩn phần tóc trên đỉnh khi đội mũ kín (`meta.hidesHair`),
 *    lộ đúng cơ thể/trang phục lót/tóc gốc ở các ô giáp trống.
 * ========================================================================== */
(function (global) {
  'use strict';

  const Engine = global.KNG && global.KNG.HeroEngine;
  if (!Engine) return;

  const PAL = {
    skin: '#e7b992',
    skinShade: '#cc956e',
    skinBlush: '#d98c72',
    hair: '#4a2f1d',
    hairLight: '#6e472b',
    hairDark: '#2f1c11',
    eye: '#2d6a4f',
    tunic: '#356643',
    tunicDark: '#23472d',
    tunicLight: '#4e8a5d',
    cloak: '#1f4d36',
    cloakLight: '#316e4f',
    cloakDark: '#122f21',
    scarf: '#b84231',
    scarfLight: '#dc634f',
    scarfDark: '#7a261b',
    leather: '#6d472c',
    leatherLight: '#946642',
    leatherDark: '#472c1a',
    beltBuckle: '#e0b857',
    pants: '#403830',
    pantsLight: '#594e43',
    pantsDark: '#29231e',
    boots: '#3b2517',
    bootsLight: '#5c3b25',
    bootsDark: '#21140c',
    quiver: '#7a4b2a',
    arrowFletch: '#f2e8cf',
    arrowTip: '#b8c4cc'
  };

  function hasSlot(meta, slot) {
    return !!(meta && meta.loadout && meta.loadout[slot]);
  }

  function hidesHair(meta) {
    return !!(meta && meta.hidesHair);
  }

  // ------------------------------------------------------------------------
  // 1. ỐNG TÊN & ÁO CHOÀNG RỪNG BAY PHÍA SAU LƯNG
  // ------------------------------------------------------------------------
  function drawBackCapeAndQuiver(ctx, rig, px, meta) {
    if (rig.dead) return;
    const isSide = rig.isSide;
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const th = rig.torsoH;
    const sway = rig.capeSway || 0;
    const lift = rig.capeLift || 0;

    // Ống tên đeo chéo sau vai khi không mặc giáp ngực quá dày hoặc luôn hiển thị nhẹ
    if (rig.dir === 'up' || isSide) {
      const qx = rig.dir === 'right' ? tx - 2 : tx + tw - 2;
      const qy = ty - 1;
      px.volumetricBox(ctx, qx, qy + 1, 3, 7, PAL.quiver, { isFarLimb: isSide });
      px.dot(ctx, qx, qy, PAL.arrowFletch);
      px.dot(ctx, qx + 2, qy - 1, PAL.arrowFletch);
      px.dot(ctx, qx + 1, qy - 1, PAL.arrowTip);
    }

    // Vạt áo choàng rừng bay phía sau (không vẽ đè lên giáp ngực khác nếu đang mix&match)
    if (rig.dir === 'down' || isSide) {
      const cx = rig.dir === 'right' ? tx - 2 + sway : rig.dir === 'left' ? tx + tw - 1 - sway : tx - 1;
      const cw = isSide ? 4 : tw + 2;
      const ch = Math.max(6, th + 2 - lift);
      const cCol = isSide ? px.farColor(PAL.cloakDark) : PAL.cloakDark;
      px.shadedBox(ctx, cx, ty + 2, cw, ch, isSide ? PAL.cloak : PAL.cloakLight, cCol, '#0c1f16');
      // Đuôi rách chữ V đặc trưng thợ săn
      if (!isSide) {
        px.rect(ctx, cx + 1 + sway, ty + ch + 1, 3, 2, PAL.cloakDark);
        px.rect(ctx, cx + cw - 4 + sway, ty + ch + 1, 3, 2, '#0c1f16');
      } else {
        px.dot(ctx, cx + sway, ty + ch + 1, PAL.cloakDark);
      }
    }
  }

  // ------------------------------------------------------------------------
  // 2. CHÂN, QUẦN & ỦNG DA (BƯỚC CHẠY VÒNG CUNG + TÁCH CHI XA -20%)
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
      const lxBack = cx + (rig.dir === 'right' ? rig.legLX : rig.legRX);
      const lyBack = hipY - 1 + (rig.dir === 'right' ? rig.legLY : rig.legRY);
      const lxFront = cx + (rig.dir === 'right' ? rig.legRX : rig.legLX);
      const lyFront = hipY - 1 + (rig.dir === 'right' ? rig.legRY : rig.legLY);

      // Chi xa (tối hơn 20%)
      px.volumetricLimb(ctx, lxBack, lyBack, 4, baseLegH - 3, legCol, true);
      px.volumetricLimb(ctx, lxBack - (rig.dir === 'left' ? 1 : 0), lyBack + baseLegH - 3, 5, 3, bootCol, true);
      // Chi gần
      px.volumetricLimb(ctx, lxFront, lyFront, 4, baseLegH - 3, legCol, false);
      px.volumetricLimb(ctx, lxFront - (rig.dir === 'left' ? 1 : 0), lyFront + baseLegH - 3, 5, 3, bootCol, false);
      // Dây buộc ủng da
      if (!wearFeet) {
        px.hline(ctx, lxFront, lyFront + baseLegH - 3, 4, PAL.leatherLight);
      }
      return;
    }

    const lx = rig.torsoX + 1 + rig.legLX;
    const rx = rig.torsoX + rig.torsoW - 5 + rig.legRX;
    const ly = hipY - 1 + rig.legLY;
    const ry = hipY - 1 + rig.legRY;

    // Chân trái
    px.volumetricLimb(ctx, lx, ly, 4, baseLegH - 3, legCol, farL);
    px.volumetricLimb(ctx, lx, ly + baseLegH - 3, 4, 3, bootCol, farL);
    if (!wearFeet) px.hline(ctx, lx, ly + baseLegH - 3, 4, PAL.leatherLight);

    // Chân phải
    px.volumetricLimb(ctx, rx, ry, 4, baseLegH - 3, legCol, farR);
    px.volumetricLimb(ctx, rx, ry + baseLegH - 3, 4, 3, bootCol, farR);
    if (!wearFeet) px.hline(ctx, rx, ry + baseLegH - 3, 4, PAL.leatherLight);
  }

  // ------------------------------------------------------------------------
  // 3. THÂN ÁO RỪNG, ĐAI DA & KHĂN CHOÀNG ĐỎ
  // ------------------------------------------------------------------------
  function drawTorso(ctx, rig, px, meta) {
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const th = rig.torsoH;
    const isSide = rig.isSide;
    const expand = rig.chestExpand || 0;

    // Áo lót thợ săn xanh rừng
    px.volumetricBox(ctx, tx - (expand && !isSide ? 1 : 0), ty, tw + (expand && !isSide ? 2 : 0), th, PAL.tunic, {
      rimHex: PAL.tunicLight
    });

    // Dây da đeo chéo ngực
    if (rig.dir === 'down') {
      px.line(ctx, tx + 1, ty + 1, tx + tw - 2, ty + th - 3, PAL.leather);
      px.dot(ctx, tx + 2, ty + 2, PAL.leatherLight);
      px.dot(ctx, tx + tw - 3, ty + th - 4, PAL.leatherLight);
    } else if (rig.dir === 'up') {
      px.line(ctx, tx + tw - 2, ty + 1, tx + 1, ty + th - 3, PAL.leatherDark);
    }

    // Thắt lưng da + khóa đồng
    px.hline(ctx, tx, ty + th - 3, tw, PAL.leatherDark);
    px.hline(ctx, tx, ty + th - 2, tw, PAL.leather);
    if (rig.dir === 'down') {
      px.rect(ctx, tx + Math.floor(tw / 2) - 1, ty + th - 3, 2, 2, PAL.beltBuckle);
    }

    // Khăn quàng đỏ đặc trưng của hunter
    if (!hasSlot(meta, 'chest')) {
      px.volumetricBox(ctx, tx - (isSide ? 0 : 1), ty, tw + (isSide ? 0 : 2), 3, PAL.scarf, {
        rimHex: PAL.scarfLight
      });
      // Đuôi khăn bay theo gió
      const tailX = rig.dir === 'right' ? tx - 2 + rig.capeSway : tx + tw - 2 + rig.capeSway;
      px.shadedBox(ctx, tailX, ty + 2, 2, 4 - Math.min(2, rig.capeLift), PAL.scarfLight, PAL.scarf, PAL.scarfDark);
    }
  }

  // ------------------------------------------------------------------------
  // 4. TAY & BÀN TAY (CHI XA TỐI 20%)
  // ------------------------------------------------------------------------
  function drawArm(ctx, x, y, isFar, wearHands, px) {
    const sleeveCol = isFar ? px.farColor(PAL.tunic) : PAL.tunic;
    const gloveCol = wearHands ? (isFar ? px.farColor(PAL.leatherDark) : PAL.leatherDark) : (isFar ? px.farColor(PAL.skin) : PAL.skin);
    px.volumetricLimb(ctx, x, y, 3, 4, sleeveCol, isFar);
    if (!wearHands) {
      // Bao tay da ngắn thợ săn
      px.rect(ctx, x, y + 3, 3, 2, isFar ? px.farColor(PAL.leather) : PAL.leather);
    }
    px.volumetricLimb(ctx, x, y + 5, 3, 2, gloveCol, isFar);
  }

  function drawArmsFrontOrBack(ctx, rig, px, meta, pass) {
    const wearHands = hasSlot(meta, 'hands');
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const isSide = rig.isSide;

    if (isSide) {
      const farArmX = tx + 2 + (rig.dir === 'right' ? rig.armLX : rig.armRX);
      const farArmY = ty + 1 + (rig.dir === 'right' ? rig.armLY : rig.armRY);
      const nearArmX = tx + 3 + (rig.dir === 'right' ? rig.armRX : rig.armLX);
      const nearArmY = ty + 1 + (rig.dir === 'right' ? rig.armRY : rig.armLY);
      if (pass === 'back') drawArm(ctx, farArmX, farArmY, true, wearHands, px);
      if (pass === 'front') drawArm(ctx, nearArmX, nearArmY, false, wearHands, px);
      return;
    }

    if (pass === 'front') {
      drawArm(ctx, tx - 3 + rig.armLX, ty + 1 + rig.armLY, rig.farSide === 'L', wearHands, px);
      drawArm(ctx, tx + tw + rig.armRX, ty + 1 + rig.armRY, rig.farSide === 'R', wearHands, px);
    }
  }

  // ------------------------------------------------------------------------
  // 5. ĐẦU, MẮT CHỚP/LIẾC & TÓC GỐC (TỰ ẨN ĐỈNH TÓC KHI ĐỘI MŨ KÍN)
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

    // Khuôn mặt / da đầu
    px.shadedRound(ctx, hx, hy + 1, hw, hh - 1, '#f4cfb0', PAL.skin, PAL.skinShade, '#fff0e0');

    // Gương mặt
    if (rig.dir === 'down') {
      px.drawEye(ctx, hx + 2, hy + 6, PAL.eye, rig.blink, false, rig.eyeGlanceX, rig.eyeGlanceY);
      px.drawEye(ctx, hx + hw - 5, hy + 6, PAL.eye, rig.blink, false, rig.eyeGlanceX, rig.eyeGlanceY);
      px.dot(ctx, hx + 1, hy + 8, PAL.skinBlush);
      px.dot(ctx, hx + hw - 2, hy + 8, PAL.skinBlush);
      px.hline(ctx, hx + 5, hy + 9, 2, '#9c6248');
    } else if (isSide) {
      const ex = rig.dir === 'right' ? hx + hw - 4 : hx + 2;
      px.drawEye(ctx, ex, hy + 6, PAL.eye, rig.blink, true, rig.eyeGlanceX, rig.eyeGlanceY);
      px.dot(ctx, rig.dir === 'right' ? hx + hw - 2 : hx + 1, hy + 8, PAL.skinBlush);
    }

    // Tóc nâu gọn gàng kiểu thợ săn + đuôi tóc bay nhẹ theo gió
    if (!hideHair) {
      px.shadedRound(ctx, hx - 1, hy - 1, hw + 2, 5, PAL.hairLight, PAL.hair, PAL.hairDark, '#8a5d3b');
      if (rig.dir === 'down') {
        // Mái tóc chéo tự nhiên
        px.rect(ctx, hx, hy + 3, 3, 2, PAL.hair);
        px.rect(ctx, hx + 4, hy + 3, 3, 1, PAL.hairLight);
        px.rect(ctx, hx + hw - 2, hy + 3, 2, 2, PAL.hairDark);
        // Lông chim nhỏ cài băng trán da khi không đội mũ
        if (!hasSlot(meta, 'head')) {
          px.hline(ctx, hx, hy + 3, hw, PAL.leather);
          px.dot(ctx, hx + hw - 2, hy + 2, '#f0d788');
          px.vline(ctx, hx + hw - 1, hy - 2 + hLift, 4, '#d9534f');
          px.dot(ctx, hx + hw - 1, hy - 2 + hLift, '#fff3cd');
        }
      } else if (rig.dir === 'up') {
        px.volumetricBox(ctx, hx, hy + 1, hw, hh - 2, PAL.hair, { rimHex: PAL.hairLight });
        px.rect(ctx, hx + 3 + hSway, hy + 7 + hLift, 5, 4, PAL.hairDark);
        if (!hasSlot(meta, 'head')) {
          px.hline(ctx, hx, hy + 3, hw, PAL.leather);
        }
      } else {
        const backX = rig.dir === 'right' ? hx - 1 : hx + hw - 2;
        px.rect(ctx, backX, hy + 3, 3, 5, PAL.hairDark);
        // Đuôi tóc bay sau gáy
        px.rect(ctx, backX + (rig.dir === 'right' ? -1 : 2) + hSway, hy + 4 + hLift, 2, 4, PAL.hair);
        if (!hasSlot(meta, 'head')) {
          px.hline(ctx, hx, hy + 3, hw, PAL.leather);
          px.vline(ctx, backX + 1, hy - 2 + hLift, 4, '#d9534f');
        }
      }
    } else if (rig.dir === 'up') {
      px.rect(ctx, hx + 2, hy + 7, hw - 4, 2, PAL.hairDark);
    }
  }

  // ------------------------------------------------------------------------
  // 6. TƯ THẾ NGÃ (`dead`) & BƠI/LẶN (`swim` / `dive`)
  // ------------------------------------------------------------------------
  function drawDeadPose(ctx, rig, px) {
    px.shadedRound(ctx, 10, 31, 28, 8, PAL.tunicLight, PAL.tunic, PAL.tunicDark);
    px.shadedBox(ctx, 12, 33, 6, 6, PAL.scarfLight, PAL.scarf, PAL.scarfDark);
    px.shadedRound(ctx, 8, 28, 9, 9, '#f4cfb0', PAL.skin, PAL.skinShade);
    px.rect(ctx, 7, 27, 9, 4, PAL.hair);
    px.dot(ctx, 11, 33, '#261a16');
    px.dot(ctx, 13, 33, '#261a16');
    px.shadedBox(ctx, 30, 33, 9, 5, PAL.bootsLight, PAL.boots, PAL.bootsDark);
  }

  function drawNormalBody(ctx, rig, px, meta) {
    drawBackCapeAndQuiver(ctx, rig, px, meta);
    drawArmsFrontOrBack(ctx, rig, px, meta, 'back');
    drawLegsAndBoots(ctx, rig, px, meta);
    drawTorso(ctx, rig, px, meta);
    drawArmsFrontOrBack(ctx, rig, px, meta, 'front');
    drawHead(ctx, rig, px, meta);
  }

  Engine.registerHero('hunter', {
    id: 'hunter',
    name: 'Thợ Săn Rừng Sâu',
    palette: PAL,
    draw: function (ctx, rig, px, meta) {
      if (rig.dead) {
        drawDeadPose(ctx, rig, px);
      } else {
        drawNormalBody(ctx, rig, px, meta);
      }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);



