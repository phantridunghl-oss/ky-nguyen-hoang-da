/**
 * ============================================================================
 * TƯỚNG #02: BẬC THẦY THUẦN THÚ (id: 'beastmaster') — "Linh Hồn Hoang Dã"
 * File: js/models/model_hero_2.js (Đợt 1/3)
 * ----------------------------------------------------------------------------
 * Ngoại hình đặc trưng:
 *  - Tóc dựng hoang dã màu đồng sẫm buộc đuôi bằng vòng xương + băng trán bộ lạc
 *  - Áo choàng lông sói dày dặn (kem/nâu xám) phủ vai kết hợp tà choàng hổ phách (#f5a623)
 *  - Vòng cổ nanh thú trắng ngà, đai da thú có túi còi thuần thú & bao tay bọc lông
 *  - Đầy đủ 4 hướng (down, up, left, right) & trọn bộ động tác (idle, walk, run,
 *    crouch_walk, ride_saddle, swim, dive, dead) trên lưới 48x48 HD Pixel Art.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const Engine = global.KNG && global.KNG.HeroEngine;
  if (!Engine) return;

  // Bảng màu 4 cấp độ chuẩn Bậc Thầy Thuần Thú (khớp data/heroes.js)
  const PAL = {
    // Da rám nắng hoang dã
    skinD: '#ad724c', skinM: '#d4966a', skinL: '#edb58a', skinS: '#ffd1ab',
    // Tóc đồng sẫm dựng hoang dã
    hairD: '#24120c', hairM: '#472518', hairL: '#703d29', hairS: '#99593f',
    // Áo choàng & trang phục hổ phách / nâu đất
    capeD: '#593109', capeM: '#8c5311', capeL: '#c97b18', capeS: '#f5a623',
    // Áo da thuộc hoang dã
    tunicD: '#4a2b14', tunicM: '#754621', tunicL: '#a66632',
    // Lông thú dày (cổ áo, cầu vai, cổ tay, cổ bốt)
    furD: '#7a6856', furM: '#b5a18b', furL: '#e0d2c0', furS: '#f7efe4',
    // Nanh & xương trắng ngà + nhấn vàng sáng
    bone: '#fff0a6', boneD: '#ccb570',
    // Đai da & bốt buộc dây
    leathD: '#301d12', leathM: '#543420', leathL: '#7d5033',
    // Quần thợ săn thú
    pantD: '#29221d', pantM: '#40352d', pantL: '#594b40',
    // Mắt hổ phách sắc bén & vệt vẽ chiến binh
    eye: '#f59e1d',
    paint: '#d94826'
  };

  /** Vẽ cổ áo & vai lông sói dày đặc trưng */
  function drawFurMantle(ctx, x, y, w, px) {
    px.shadedRound(ctx, x, y, w, 5, PAL.furS, PAL.furL, PAL.furM);
    // Răng cưa lông tự nhiên dọc mép dưới
    for (let ox = x + 1; ox < x + w - 1; ox += 3) {
      px.rect(ctx, ox, y + 4, 2, 2, PAL.furM);
      px.dot(ctx, ox, y + 4, PAL.furL);
    }
  }

  /** Vẽ chân đứng / đi / chạy / ngồi rón rén với bốt bọc lông */
  function drawStandingLegs(ctx, rig, px) {
    const hipY = rig.hipY;
    if (rig.isSide) {
      const backX = 21 + rig.legRX;
      const frontX = 23 + rig.legLX;
      const legH = rig.crouch ? 7 : 10;

      // Chân sau
      if (rig.crouch) {
        px.shadedBox(ctx, backX, hipY, 4, 4, PAL.pantM, PAL.pantD, PAL.pantD);
        px.shadedBox(ctx, backX - 1, hipY + 3, 5, 5, PAL.leathM, PAL.leathD, PAL.leathD);
        px.hline(ctx, backX - 1, hipY + 3, 5, PAL.furD);
      } else {
        px.shadedBox(ctx, backX, hipY + rig.legRY, 4, 5, PAL.pantM, PAL.pantD, PAL.pantD);
        px.shadedBox(ctx, backX, hipY + 5 + rig.legRY, 5, legH - 4, PAL.leathM, PAL.leathD, PAL.leathD);
        px.hline(ctx, backX, hipY + 5 + rig.legRY, 4, PAL.furD);
      }

      // Chân trước
      if (rig.crouch) {
        px.shadedBox(ctx, frontX + 1, hipY, 4, 4, PAL.pantL, PAL.pantM, PAL.pantD);
        px.shadedBox(ctx, frontX, hipY + 3, 5, 5, PAL.leathL, PAL.leathM, PAL.leathD);
        px.hline(ctx, frontX, hipY + 3, 5, PAL.furL);
      } else {
        px.shadedBox(ctx, frontX, hipY + rig.legLY, 4, 5, PAL.pantL, PAL.pantM, PAL.pantD);
        px.shadedBox(ctx, frontX, hipY + 5 + rig.legLY, 5, legH - 4, PAL.leathL, PAL.leathM, PAL.leathD);
        px.hline(ctx, frontX, hipY + 5 + rig.legLY, 4, PAL.furL); // Viền lông cổ bốt
      }
      return;
    }

    // Góc trước (down) & sau (up)
    const legH = rig.crouch ? 8 : 11;
    const lx = 19, rx = 25;
    // Chân trái
    px.shadedBox(ctx, lx, hipY + rig.legLY, 4, legH - 5, PAL.pantL, PAL.pantM, PAL.pantD);
    px.shadedBox(ctx, lx, hipY + (legH - 5) + rig.legLY, 4, 5, PAL.leathL, PAL.leathM, PAL.leathD);
    px.hline(ctx, lx, hipY + (legH - 5) + rig.legLY, 4, PAL.furL);
    // Chân phải
    px.shadedBox(ctx, rx, hipY + rig.legRY, 4, legH - 5, PAL.pantL, PAL.pantM, PAL.pantD);
    px.shadedBox(ctx, rx, hipY + (legH - 5) + rig.legRY, 4, 5, PAL.leathL, PAL.leathM, PAL.leathD);
    px.hline(ctx, rx, hipY + (legH - 5) + rig.legRY, 4, PAL.furL);
  }

  /** Tư thế NGỒI CƯỠI TRÊN YÊN THÚ (ride_saddle): đùi gập chữ L kẹp yên */
  function drawRidingLegs(ctx, rig, px) {
    const hipY = rig.hipY;
    if (rig.isSide) {
      px.shadedBox(ctx, 22, hipY, 7, 4, PAL.pantL, PAL.pantM, PAL.pantD);
      px.shadedBox(ctx, 26, hipY + 3, 4, 4, PAL.leathL, PAL.leathM, PAL.leathD);
      px.hline(ctx, 26, hipY + 3, 4, PAL.furL);
      px.shadedBox(ctx, 26, hipY + 6, 5, 3, PAL.leathL, PAL.leathM, PAL.leathD);
    } else {
      // 2 đùi kẹp 2 bên yên
      px.shadedBox(ctx, 16, hipY, 5, 4, PAL.pantL, PAL.pantM, PAL.pantD);
      px.shadedBox(ctx, 15, hipY + 3, 4, 5, PAL.leathL, PAL.leathM, PAL.leathD);
      px.hline(ctx, 15, hipY + 3, 4, PAL.furL);

      px.shadedBox(ctx, 27, hipY, 5, 4, PAL.pantL, PAL.pantM, PAL.pantD);
      px.shadedBox(ctx, 29, hipY + 3, 4, 5, PAL.leathL, PAL.leathM, PAL.leathD);
      px.hline(ctx, 29, hipY + 3, 4, PAL.furL);
    }
  }

  /** Tư thế LẶN ĐÁY BIỂN nằm ngang (dive) */
  function drawDivePose(ctx, rig, px) {
    const kick = rig.legLY;
    if (rig.isSide) {
      px.shadedBox(ctx, 7, 22 + kick, 7, 3, PAL.leathL, PAL.leathM, PAL.leathD);
      px.shadedBox(ctx, 13, 21 + Math.round(kick * 0.5), 6, 4, PAL.pantL, PAL.pantM, PAL.pantD);
      px.shadedBox(ctx, 8, 26 - kick, 7, 3, PAL.leathM, PAL.leathD, PAL.leathD);
      px.shadedBox(ctx, 14, 25 - Math.round(kick * 0.5), 5, 3, PAL.pantM, PAL.pantD, PAL.pantD);
      // Thân + viền lông sói
      px.shadedRound(ctx, 18, 21, 11, 8, PAL.tunicL, PAL.tunicM, PAL.tunicD);
      px.shadedBox(ctx, 22, 20, 6, 3, PAL.furS, PAL.furL, PAL.furM);
      // Tay quạt nước
      px.shadedBox(ctx, 25, 27 + Math.round(kick * 0.5), 6, 3, PAL.leathL, PAL.leathM, PAL.leathD);
      px.rect(ctx, 30, 27 + Math.round(kick * 0.5), 2, 3, PAL.skinM);
      // Đầu hướng phải
      px.shadedRound(ctx, 28, 16, 9, 9, PAL.skinL, PAL.skinM, PAL.skinD);
      px.shadedRound(ctx, 27, 15, 9, 5, PAL.hairL, PAL.hairM, PAL.hairD);
      px.hline(ctx, 28, 18, 7, PAL.capeS);
      px.drawEye(ctx, 34, 20, PAL.eye, false, true);
    } else {
      drawNormalBody(ctx, rig, px, true);
    }
  }

  /** Tư thế GỤC XUỐNG HẾT MÁU (dead) */
  function drawDeadPose(ctx, rig, px) {
    px.shadedRound(ctx, 10, 35, 11, 8, PAL.furL, PAL.furM, PAL.furD);
    px.shadedRound(ctx, 18, 35, 12, 8, PAL.tunicL, PAL.tunicM, PAL.tunicD);
    px.shadedBox(ctx, 29, 36, 7, 4, PAL.pantM, PAL.pantD, PAL.pantD);
    px.shadedBox(ctx, 35, 35, 4, 6, PAL.leathL, PAL.leathM, PAL.leathD);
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
    // LỚP 1: TÀ ÁO CHOÀNG HỔ PHÁCH PHÍA SAU
    // ------------------------------------------------------------------------
    if (!isUp) {
      if (isSide) {
        px.shadedRound(ctx, tx - 5 + sway, ty + 2, 7, th + 2 - rig.capeLift, PAL.capeS, PAL.capeL, PAL.capeM);
        px.hline(ctx, tx - 4 + sway, ty + th + 2 - rig.capeLift, 5, PAL.bone);
      } else {
        px.shadedRound(ctx, tx - 3 + Math.min(0, sway), ty + 2, 18, th + 1, PAL.capeM, PAL.capeD, PAL.capeD);
        px.hline(ctx, tx - 2, ty + th + 2, 16, PAL.capeL);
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
    // LỚP 3: THÂN TRÊN, ÁO LÔNG SÓI & VÒNG NANH THÚ
    // ------------------------------------------------------------------------
    if (isSide) {
      // Tay sau
      const backArmX = tx + 4 + rig.armRX;
      const backArmY = ty + 2 + rig.armRY;
      if (rig.riding) {
        px.shadedBox(ctx, tx + 6, ty + 3, 6, 3, PAL.skinD, PAL.skinD, PAL.skinD);
        px.rect(ctx, tx + 11, ty + 3, 2, 3, PAL.leathM);
      } else {
        px.shadedBox(ctx, backArmX, backArmY, 3, 8, PAL.skinM, PAL.skinD, PAL.skinD);
        px.rect(ctx, backArmX, backArmY + 5, 3, 3, PAL.leathD);
      }

      // Thân nghiêng: áo da hổ phách + đai da dày
      px.shadedRound(ctx, tx + 1, ty, 9, th, PAL.tunicL, PAL.tunicM, PAL.tunicD);
      px.rect(ctx, tx + 2, ty + 4, 8, 2, PAL.capeS); // Dải họa tiết bộ lạc
      px.rect(ctx, tx + 1, ty + th - 4, 9, 3, PAL.leathM);
      px.rect(ctx, tx + 7, ty + th - 4, 3, 3, PAL.bone); // Khóa xương

      // Cổ áo lông sói dày
      drawFurMantle(ctx, tx - 1, ty - 1, 11, px);

      // Tay trước (bắp tay trần + găng da viền lông)
      const frontArmX = tx + 3 + rig.armLX;
      const frontArmY = ty + 3 + rig.armLY;
      px.shadedBox(ctx, frontArmX, frontArmY, 4, 3, PAL.skinL, PAL.skinM, PAL.skinD);
      px.hline(ctx, frontArmX, frontArmY + 3, 4, PAL.furL);
      px.shadedBox(ctx, frontArmX, frontArmY + 4, 4, 4, PAL.leathL, PAL.leathM, PAL.leathD);
      px.rect(ctx, frontArmX + 1, frontArmY + 8, 2, 2, PAL.skinM);
    } else if (isUp) {
      // GÓC QUAY LƯNG (up): Áo choàng lông sói phủ vai + tà choàng hổ phách
      px.shadedBox(ctx, tx - 2, ty + 3 + rig.armLY, 3, 7, PAL.skinM, PAL.skinD, PAL.skinD);
      px.shadedBox(ctx, tx + 11, ty + 3 + rig.armRY, 3, 7, PAL.skinM, PAL.skinD, PAL.skinD);
      px.rect(ctx, tx - 2, ty + 7 + rig.armLY, 3, 3, PAL.leathM);
      px.rect(ctx, tx + 11, ty + 7 + rig.armRY, 3, 3, PAL.leathM);

      // Tà áo choàng hổ phách dài có hoa văn bộ lạc
      px.shadedRound(ctx, tx - 2 + Math.round(sway * 0.5), ty + 2, 16, th, PAL.capeS, PAL.capeL, PAL.capeM);
      px.hline(ctx, tx - 1 + Math.round(sway * 0.5), ty + th, 14, PAL.bone);
      px.hline(ctx, tx, ty + th - 2, 12, PAL.paint);
      // Tấm da lông sói lớn phủ kín hai vai
      drawFurMantle(ctx, tx - 3, ty - 1, 18, px);
      // Đai còi thuần thú bên hông phải
      px.rect(ctx, tx + 10, ty + th - 4, 3, 3, PAL.bone);
    } else {
      // GÓC CHÍNH DIỆN (down)
      px.shadedRound(ctx, tx, ty, 12, th, PAL.tunicL, PAL.tunicM, PAL.tunicD);
      // Vạt áo chéo màu hổ phách rực rỡ
      px.line(ctx, tx + 1, ty + 3, tx + 10, ty + th - 4, PAL.capeS);
      px.line(ctx, tx + 2, ty + 3, tx + 11, ty + th - 4, PAL.capeL);
      // Đai lưng da thú + khóa nanh xương
      px.rect(ctx, tx, ty + th - 4, 12, 3, PAL.leathM);
      px.rect(ctx, tx + 5, ty + th - 4, 2, 3, PAL.bone);
      // Cổ áo lông sói dày + vòng cổ 3 nanh sói trắng ngà
      drawFurMantle(ctx, tx - 2, ty - 1, 16, px);
      px.dot(ctx, tx + 3, ty + 4, PAL.bone);
      px.rect(ctx, tx + 5, ty + 4, 2, 2, PAL.bone);
      px.dot(ctx, tx + 8, ty + 4, PAL.bone);

      // Hai cánh tay cường tráng + găng da viền lông
      const laY = ty + 3 + rig.armLY;
      const raY = ty + 3 + rig.armRY;
      // Tay trái
      px.shadedBox(ctx, tx - 3, laY, 3, 3, PAL.skinL, PAL.skinM, PAL.skinD);
      px.hline(ctx, tx - 3, laY + 3, 3, PAL.furL);
      px.shadedBox(ctx, tx - 3, laY + 4, 3, 3, PAL.leathL, PAL.leathM, PAL.leathD);
      px.rect(ctx, tx - 3, laY + 7, 3, 2, PAL.skinM);
      // Tay phải
      px.shadedBox(ctx, tx + 12, raY, 3, 3, PAL.skinL, PAL.skinM, PAL.skinD);
      px.hline(ctx, tx + 12, raY + 3, 3, PAL.furL);
      px.shadedBox(ctx, tx + 12, raY + 4, 3, 3, PAL.leathL, PAL.leathM, PAL.leathD);
      px.rect(ctx, tx + 12, raY + 7, 3, 2, PAL.skinM);
    }

    // ------------------------------------------------------------------------
    // LỚP 4: ĐẦU, TÓC DỰNG HOANG DÃ, TRÂM XƯƠNG & VẼ MẶT BỘ LẠC
    // ------------------------------------------------------------------------
    if (isSide) {
      px.shadedRound(ctx, hx + 1, hy + 1, 10, 10, PAL.skinL, PAL.skinM, PAL.skinD, PAL.skinS);
      px.rect(ctx, hx + 4, hy + 6, 2, 2, PAL.skinD);
      // Vệt vẽ chiến binh đỏ cam trên má
      px.hline(ctx, hx + 7, hy + 8, 2, PAL.paint);
      px.drawEye(ctx, hx + 8, hy + 6, PAL.eye, rig.blink, true);
      // Tóc dựng gai góc + búi đuôi sau gáy buộc vòng xương
      px.shadedRound(ctx, hx, hy, 11, 5, PAL.hairL, PAL.hairM, PAL.hairD, PAL.hairS);
      px.rect(ctx, hx + 2, hy - 2, 3, 2, PAL.hairL); // Chỏm tóc dựng 1
      px.rect(ctx, hx + 6, hy - 2, 3, 2, PAL.hairM); // Chỏm tóc dựng 2
      px.shadedBox(ctx, hx - 1, hy + 3, 5, 6, PAL.hairL, PAL.hairM, PAL.hairD);
      // Vòng xương buộc đuôi tóc sau gáy
      px.rect(ctx, hx - 2, hy + 4, 2, 3, PAL.bone);
      px.shadedBox(ctx, hx - 5 + sway, hy + 4, 3, 4, PAL.hairL, PAL.hairM, PAL.hairD);
      // Băng trán hổ phách
      px.hline(ctx, hx, hy + 3, 10, PAL.capeS);
      px.dot(ctx, hx + 8, hy + 3, PAL.bone);
    } else if (isUp) {
      // Đầu quay lưng: tóc dựng + đuôi tóc buộc vòng xương rõ nét
      px.shadedRound(ctx, hx, hy, 12, 11, PAL.hairL, PAL.hairM, PAL.hairD, PAL.hairS);
      px.rect(ctx, hx + 2, hy - 2, 3, 2, PAL.hairL);
      px.rect(ctx, hx + 7, hy - 2, 3, 2, PAL.hairM);
      // Băng trán hổ phách + vòng xương giữa gáy
      px.rect(ctx, hx, hy + 4, 12, 2, PAL.capeS);
      px.rect(ctx, hx + 4, hy + 5, 4, 2, PAL.bone);
      px.shadedBox(ctx, hx + 4 + Math.round(sway * 0.5), hy + 7, 4, 5, PAL.hairL, PAL.hairM, PAL.hairD);
    } else {
      // Đầu chính diện
      px.shadedRound(ctx, hx, hy + 1, 12, 10, PAL.skinL, PAL.skinM, PAL.skinD, PAL.skinS);
      // Vệt vẽ chiến binh 2 bên má
      px.hline(ctx, hx + 1, hy + 8, 2, PAL.paint);
      px.hline(ctx, hx + 9, hy + 8, 2, PAL.paint);
      // Cặp mắt hổ phách mạnh mẽ
      px.drawEye(ctx, hx + 2, hy + 5, PAL.eye, rig.blink, false);
      px.drawEye(ctx, hx + 8, hy + 5, PAL.eye, rig.blink, false);
      // Tóc dựng hoang dã
      px.shadedRound(ctx, hx - 1, hy - 1, 14, 5, PAL.hairL, PAL.hairM, PAL.hairD, PAL.hairS);
      px.rect(ctx, hx + 1, hy - 3, 3, 2, PAL.hairL);
      px.rect(ctx, hx + 5, hy - 3, 3, 2, PAL.hairS);
      px.rect(ctx, hx + 9, hy - 2, 2, 2, PAL.hairM);
      px.rect(ctx, hx - 1, hy + 3, 2, 4, PAL.hairD);
      px.rect(ctx, hx + 11, hy + 3, 2, 4, PAL.hairD);
      // Băng trán bộ lạc + biểu tượng nanh thú giữa trán
      px.hline(ctx, hx, hy + 2, 12, PAL.capeS);
      px.hline(ctx, hx, hy + 3, 12, PAL.paint);
      px.rect(ctx, hx + 5, hy + 1, 2, 3, PAL.bone);
    }
  }

  // Đăng ký Model Tướng #02 ('beastmaster') vào HeroEngine
  Engine.registerHero('beastmaster', {
    id: 'beastmaster',
    name: 'Bậc Thầy Thuần Thú',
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