/**
 * ============================================================================
 * TƯỚNG #04: CHIẾN BINH THIẾT GIÁP (id: 'vanguard') — "Pháo Đài Sống"
 * File: js/models/model_hero_4.js (Đợt 2/3)
 * ----------------------------------------------------------------------------
 * Ngoại hình đặc trưng:
 *  - Tóc ngắn màu bạc thép + vương miện/băng trán thiết giáp xanh lam viền vàng (#ffe28a)
 *  - Bộ giáp nền hiệp sĩ xanh lam cobalt (#7a8eff), cầu vai lớn, áo choàng hoàng gia (#2c3d7a)
 *  - Giáp ống chân & găng sắt chắc nịch toát khí chất "Pháo Đài Sống"
 *  - Đầy đủ 4 hướng (down, up, left, right) & trọn bộ động tác (idle, walk, run,
 *    crouch_walk, ride_saddle, swim, dive, dead) trên lưới 48x48 HD Pixel Art.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const Engine = global.KNG && global.KNG.HeroEngine;
  if (!Engine) return;

  // Bảng màu 4 cấp độ chuẩn Chiến Binh Thiết Giáp (khớp data/heroes.js)
  const PAL = {
    // Da
    skinD: '#bf8c6c', skinM: '#e3b494', skinL: '#f7cfb2', skinS: '#ffe8d6',
    // Tóc bạc bạch kim chiến binh
    hairD: '#6d788c', hairM: '#9aa7bd', hairL: '#ccd6e8', hairS: '#edf2fa',
    // Áo choàng chiến trận xanh dương hoàng gia
    capeD: '#1a254d', capeM: '#2c3d7a', capeL: '#445cb0', capeS: '#5f7be0',
    // Thiết giáp xanh cobalt (#7a8eff)
    plateD: '#384682', plateM: '#5a6ec4', plateL: '#7a8eff', plateS: '#b8c4ff',
    // Viền vàng hoàng gia (#ffe28a)
    goldD: '#a67d24', goldM: '#dbb044', goldL: '#ffe28a', goldS: '#fff6cc',
    // Thép tối bên trong khớp
    steelD: '#1e2433', steelM: '#333d54', steelL: '#516080',
    // Mắt xanh lam kiên nghị
    eye: '#4d79ff'
  };

  /** Vẽ chân giáp sắt nặng (đứng / đi / chạy / ngồi rón rén) */
  function drawStandingLegs(ctx, rig, px) {
    const hipY = rig.hipY;
    if (rig.isSide) {
      const backX = 21 + rig.legRX;
      const frontX = 23 + rig.legLX;
      const legH = rig.crouch ? 7 : 10;

      if (rig.crouch) {
        px.shadedBox(ctx, backX, hipY, 4, 4, PAL.steelM, PAL.steelD, PAL.steelD);
        px.shadedBox(ctx, backX - 1, hipY + 3, 5, 5, PAL.plateM, PAL.plateD, PAL.plateD);
      } else {
        px.shadedBox(ctx, backX, hipY + rig.legRY, 4, 5, PAL.steelM, PAL.steelD, PAL.steelD);
        px.shadedBox(ctx, backX, hipY + 5 + rig.legRY, 5, legH - 4, PAL.plateM, PAL.plateD, PAL.plateD);
      }

      if (rig.crouch) {
        px.shadedBox(ctx, frontX + 1, hipY, 4, 4, PAL.steelL, PAL.steelM, PAL.steelD);
        px.shadedBox(ctx, frontX, hipY + 3, 5, 5, PAL.plateS, PAL.plateL, PAL.plateD);
        px.hline(ctx, frontX, hipY + 3, 4, PAL.goldL);
      } else {
        px.shadedBox(ctx, frontX, hipY + rig.legLY, 4, 5, PAL.steelL, PAL.steelM, PAL.steelD);
        px.shadedBox(ctx, frontX, hipY + 5 + rig.legLY, 5, legH - 4, PAL.plateS, PAL.plateL, PAL.plateD);
        px.hline(ctx, frontX, hipY + 5 + rig.legLY, 4, PAL.goldL); // Viền đầu gối vàng
      }
      return;
    }

    const legH = rig.crouch ? 8 : 11;
    const lx = 19, rx = 25;
    // Chân trái
    px.shadedBox(ctx, lx, hipY + rig.legLY, 4, legH - 5, PAL.steelL, PAL.steelM, PAL.steelD);
    px.shadedBox(ctx, lx, hipY + (legH - 5) + rig.legLY, 4, 5, PAL.plateS, PAL.plateL, PAL.plateD);
    px.hline(ctx, lx, hipY + (legH - 5) + rig.legLY, 4, PAL.goldL);
    // Chân phải
    px.shadedBox(ctx, rx, hipY + rig.legRY, 4, legH - 5, PAL.steelL, PAL.steelM, PAL.steelD);
    px.shadedBox(ctx, rx, hipY + (legH - 5) + rig.legRY, 4, 5, PAL.plateS, PAL.plateL, PAL.plateD);
    px.hline(ctx, rx, hipY + (legH - 5) + rig.legRY, 4, PAL.goldL);
  }

  /** Tư thế NGỒI CƯỠI TRÊN YÊN THÚ (ride_saddle): đùi bọc giáp gập chữ L kẹp yên */
  function drawRidingLegs(ctx, rig, px) {
    const hipY = rig.hipY;
    if (rig.isSide) {
      px.shadedBox(ctx, 22, hipY, 7, 4, PAL.steelL, PAL.steelM, PAL.steelD);
      px.shadedBox(ctx, 26, hipY + 3, 4, 4, PAL.plateS, PAL.plateL, PAL.plateD);
      px.hline(ctx, 26, hipY + 3, 4, PAL.goldL);
      px.shadedBox(ctx, 26, hipY + 6, 5, 3, PAL.plateL, PAL.plateM, PAL.plateD);
    } else {
      px.shadedBox(ctx, 16, hipY, 5, 4, PAL.steelL, PAL.steelM, PAL.steelD);
      px.shadedBox(ctx, 15, hipY + 3, 4, 5, PAL.plateS, PAL.plateL, PAL.plateD);
      px.hline(ctx, 15, hipY + 3, 4, PAL.goldL);

      px.shadedBox(ctx, 27, hipY, 5, 4, PAL.steelL, PAL.steelM, PAL.steelD);
      px.shadedBox(ctx, 29, hipY + 3, 4, 5, PAL.plateS, PAL.plateL, PAL.plateD);
      px.hline(ctx, 29, hipY + 3, 4, PAL.goldL);
    }
  }

  /** Tư thế LẶN ĐÁY BIỂN nằm ngang (dive) */
  function drawDivePose(ctx, rig, px) {
    const kick = rig.legLY;
    if (rig.isSide) {
      px.shadedBox(ctx, 7, 22 + kick, 7, 3, PAL.plateL, PAL.plateM, PAL.plateD);
      px.shadedBox(ctx, 13, 21 + Math.round(kick * 0.5), 6, 4, PAL.steelL, PAL.steelM, PAL.steelD);
      px.shadedBox(ctx, 8, 26 - kick, 7, 3, PAL.plateM, PAL.plateD, PAL.plateD);
      px.shadedBox(ctx, 14, 25 - Math.round(kick * 0.5), 5, 3, PAL.steelM, PAL.steelD, PAL.steelD);
      px.shadedRound(ctx, 18, 21, 11, 8, PAL.plateS, PAL.plateL, PAL.plateD);
      px.hline(ctx, 20, 22, 7, PAL.goldL);
      px.shadedBox(ctx, 25, 27 + Math.round(kick * 0.5), 6, 3, PAL.plateL, PAL.plateM, PAL.plateD);
      px.shadedRound(ctx, 28, 16, 9, 9, PAL.skinL, PAL.skinM, PAL.skinD);
      px.shadedRound(ctx, 27, 15, 9, 5, PAL.hairS, PAL.hairL, PAL.hairM);
      px.hline(ctx, 28, 18, 7, PAL.goldL);
      px.drawEye(ctx, 34, 20, PAL.eye, false, true);
    } else {
      drawNormalBody(ctx, rig, px, true);
    }
  }

  /** Tư thế GỤC XUỐNG HẾT MÁU (dead) */
  function drawDeadPose(ctx, rig, px) {
    px.shadedRound(ctx, 10, 35, 10, 8, PAL.capeL, PAL.capeM, PAL.capeD);
    px.shadedRound(ctx, 18, 35, 12, 8, PAL.plateL, PAL.plateM, PAL.plateD);
    px.shadedBox(ctx, 29, 36, 7, 4, PAL.steelM, PAL.steelD, PAL.steelD);
    px.shadedBox(ctx, 35, 35, 4, 6, PAL.plateL, PAL.plateM, PAL.plateD);
    px.shadedRound(ctx, 11, 33, 9, 9, PAL.skinM, PAL.skinD, PAL.skinD);
    px.shadedRound(ctx, 10, 32, 9, 5, PAL.hairL, PAL.hairM, PAL.hairD);
    px.hline(ctx, 13, 37, 2, '#14131c');
    px.hline(ctx, 16, 37, 2, '#14131c');
  }

  /** Vẽ cơ thể đầy đủ cho mọi tư thế thường */
  function drawNormalBody(ctx, rig, px, isDiveVertical) {
    const dir = rig.dir;
    const isUp = (dir === 'up');
    const isSide = rig.isSide;
    const hx = rig.headX, hy = rig.headY;
    const tx = rig.torsoX, ty = rig.torsoY, th = rig.torsoH;
    const sway = rig.capeSway;

    // ------------------------------------------------------------------------
    // LỚP 1: ÁO CHOÀNG HIỆP SĨ HOÀNG GIA PHÍA SAU
    // ------------------------------------------------------------------------
    if (!isUp) {
      if (isSide) {
        px.shadedRound(ctx, tx - 5 + sway, ty + 1, 7, th + 3 - rig.capeLift, PAL.capeS, PAL.capeL, PAL.capeM);
        px.hline(ctx, tx - 4 + sway, ty + th + 2 - rig.capeLift, 5, PAL.goldL);
      } else {
        px.shadedRound(ctx, tx - 3 + Math.min(0, sway), ty + 1, 18, th + 2, PAL.capeM, PAL.capeD, PAL.capeD);
        px.hline(ctx, tx - 2, ty + th + 2, 16, PAL.goldM);
      }
    }

    // ------------------------------------------------------------------------
    // LỚP 2: CHÂN
    // ------------------------------------------------------------------------
    if (!rig.swimming) {
      if (rig.riding) {
        drawRidingLegs(ctx, rig, px);
      } else {
        drawStandingLegs(ctx, rig, px);
      }
    } else if (isDiveVertical) {
      drawStandingLegs(ctx, rig, px);
    }

    // ------------------------------------------------------------------------
    // LỚP 3: THIẾT GIÁP NGỰC COBALT, CẦU VAI LỚN & GĂNG SẮT
    // ------------------------------------------------------------------------
    if (isSide) {
      const backArmX = tx + 4 + rig.armRX;
      const backArmY = ty + 2 + rig.armRY;
      if (rig.riding) {
        px.shadedBox(ctx, tx + 6, ty + 3, 6, 3, PAL.plateM, PAL.plateD, PAL.plateD);
        px.rect(ctx, tx + 11, ty + 3, 2, 3, PAL.goldM);
      } else {
        px.shadedBox(ctx, backArmX, backArmY, 3, 8, PAL.plateM, PAL.plateD, PAL.plateD);
        px.rect(ctx, backArmX, backArmY + 6, 3, 3, PAL.steelD);
      }

      // Thân thiết giáp dày dặn
      px.shadedRound(ctx, tx, ty, 10, th, PAL.plateS, PAL.plateL, PAL.plateD);
      // Viền ngực vàng + đai chiến binh
      px.hline(ctx, tx + 2, ty + 2, 7, PAL.goldL);
      px.rect(ctx, tx, ty + th - 4, 10, 3, PAL.steelD);
      px.rect(ctx, tx + 7, ty + th - 4, 3, 3, PAL.goldL);

      // Cầu vai lớn + tay trước bọc găng sắt
      const frontArmX = tx + 3 + rig.armLX;
      const frontArmY = ty + 2 + rig.armLY;
      px.shadedRound(ctx, tx + 1, ty - 1, 6, 5, PAL.plateS, PAL.plateL, PAL.plateM);
      px.hline(ctx, tx + 2, ty + 3, 4, PAL.goldL);
      px.shadedBox(ctx, frontArmX, frontArmY + 2, 4, 6, PAL.plateL, PAL.plateM, PAL.plateD);
      px.hline(ctx, frontArmX, frontArmY + 6, 4, PAL.goldM);
    } else if (isUp) {
      // GÓC QUAY LƯNG (up): Cầu vai lớn + áo choàng hoàng gia rộng viền vàng
      px.shadedBox(ctx, tx - 3, ty + 2 + rig.armLY, 3, 8, PAL.plateM, PAL.plateD, PAL.plateD);
      px.shadedBox(ctx, tx + 12, ty + 2 + rig.armRY, 3, 8, PAL.plateM, PAL.plateD, PAL.plateD);

      px.shadedRound(ctx, tx - 2 + Math.round(sway * 0.5), ty + 1, 16, th + 2, PAL.capeS, PAL.capeL, PAL.capeM);
      // Biểu tượng khiên vàng thêu giữa lưng áo choàng
      px.rect(ctx, tx + 4 + Math.round(sway * 0.5), ty + 4, 4, 5, PAL.goldL);
      px.rect(ctx, tx + 5 + Math.round(sway * 0.5), ty + 5, 2, 3, PAL.capeD);
      px.hline(ctx, tx - 1 + Math.round(sway * 0.5), ty + th + 1, 14, PAL.goldL);
      // Hai cầu vai thiết giáp rộng
      px.shadedRound(ctx, tx - 3, ty - 1, 5, 5, PAL.plateS, PAL.plateL, PAL.plateM);
      px.shadedRound(ctx, tx + 10, ty - 1, 5, 5, PAL.plateS, PAL.plateL, PAL.plateM);
      px.hline(ctx, tx + 1, ty, 10, PAL.goldL);
    } else {
      // GÓC CHÍNH DIỆN (down)
      px.shadedRound(ctx, tx - 1, ty, 14, th, PAL.plateS, PAL.plateL, PAL.plateD);
      // Biểu tượng chữ V hoàng gia bằng vàng trên ngực giáp
      px.line(ctx, tx + 2, ty + 2, tx + 6, ty + 6, PAL.goldL);
      px.line(ctx, tx + 10, ty + 2, tx + 6, ty + 6, PAL.goldL);
      px.rect(ctx, tx + 5, ty + 3, 2, 2, PAL.goldS);
      // Đai giáp thép + khóa vàng + vạt giáp che đùi
      px.rect(ctx, tx - 1, ty + th - 4, 14, 3, PAL.steelD);
      px.rect(ctx, tx + 5, ty + th - 4, 2, 3, PAL.goldL);
      px.shadedBox(ctx, tx + 4, ty + th - 1, 4, 3, PAL.capeL, PAL.capeM, PAL.capeD);

      // Hai cầu vai lớn + hai cánh tay găng sắt
      const laY = ty + 2 + rig.armLY;
      const raY = ty + 2 + rig.armRY;
      px.shadedRound(ctx, tx - 4, ty - 1, 5, 5, PAL.plateS, PAL.plateL, PAL.plateM);
      px.hline(ctx, tx - 3, ty + 3, 3, PAL.goldL);
      px.shadedRound(ctx, tx + 11, ty - 1, 5, 5, PAL.plateS, PAL.plateL, PAL.plateM);
      px.hline(ctx, tx + 12, ty + 3, 3, PAL.goldL);

      px.shadedBox(ctx, tx - 3, laY + 2, 3, 6, PAL.plateL, PAL.plateM, PAL.plateD);
      px.hline(ctx, tx - 3, laY + 6, 3, PAL.goldM);
      px.shadedBox(ctx, tx + 12, raY + 2, 3, 6, PAL.plateL, PAL.plateM, PAL.plateD);
      px.hline(ctx, tx + 12, raY + 6, 3, PAL.goldM);
    }

    // ------------------------------------------------------------------------
    // LỚP 4: ĐẦU, TÓC BẠC CHIẾN BINH & VÒNG TRÁN THIẾT GIÁP VIỀN VÀNG
    // ------------------------------------------------------------------------
    if (isSide) {
      px.shadedRound(ctx, hx + 1, hy + 1, 10, 10, PAL.skinL, PAL.skinM, PAL.skinD, PAL.skinS);
      px.rect(ctx, hx + 4, hy + 6, 2, 2, PAL.skinD);
      px.drawEye(ctx, hx + 8, hy + 6, PAL.eye, rig.blink, true);
      // Tóc bạc cắt gọn dứt khoát
      px.shadedRound(ctx, hx, hy, 11, 5, PAL.hairS, PAL.hairL, PAL.hairM);
      px.shadedBox(ctx, hx - 1, hy + 3, 5, 6, PAL.hairL, PAL.hairM, PAL.hairD);
      // Vòng trán thiết giáp + cánh thép bên thái dương
      px.hline(ctx, hx, hy + 3, 10, PAL.plateL);
      px.hline(ctx, hx, hy + 4, 10, PAL.goldL);
      px.rect(ctx, hx + 3, hy + 1, 3, 3, PAL.goldS);
    } else if (isUp) {
      px.shadedRound(ctx, hx, hy, 12, 11, PAL.hairS, PAL.hairL, PAL.hairM);
      px.hline(ctx, hx + 2, hy + 9, 8, PAL.hairD);
      px.rect(ctx, hx, hy + 3, 12, 2, PAL.plateL);
      px.hline(ctx, hx, hy + 5, 12, PAL.goldL);
    } else {
      px.shadedRound(ctx, hx, hy + 1, 12, 10, PAL.skinL, PAL.skinM, PAL.skinD, PAL.skinS);
      px.drawEye(ctx, hx + 2, hy + 5, PAL.eye, rig.blink, false);
      px.drawEye(ctx, hx + 8, hy + 5, PAL.eye, rig.blink, false);
      // Tóc bạc bạch kim
      px.shadedRound(ctx, hx - 1, hy - 1, 14, 5, PAL.hairS, PAL.hairL, PAL.hairM);
      px.rect(ctx, hx - 1, hy + 3, 2, 4, PAL.hairM);
      px.rect(ctx, hx + 11, hy + 3, 2, 4, PAL.hairM);
      // Vòng trán thiết giáp + huy hiệu khiên vàng ở giữa trán
      px.hline(ctx, hx, hy + 2, 12, PAL.plateL);
      px.hline(ctx, hx, hy + 3, 12, PAL.goldL);
      px.rect(ctx, hx + 5, hy + 1, 2, 3, PAL.goldS);
    }
  }

  // Đăng ký Model Tướng #04 ('vanguard') vào HeroEngine
  Engine.registerHero('vanguard', {
    id: 'vanguard',
    name: 'Chiến Binh Thiết Giáp',
    palette: PAL,
    draw(ctx, rig, px) {
      if (rig.dead) {
        drawDeadPose(ctx, rig, px);
      } else if (rig.diving) {
        drawDivePose(ctx, rig, px);
      } else {
        drawNormalBody(ctx, rig, px, false);
      }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);