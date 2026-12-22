/**
 * ============================================================================
 * TƯỚNG #01: THỢ SĂN RỪNG SÂU (id: 'hunter') — "Xạ Thủ Nguyên Thủy"
 * File: js/models/model_hero_1.js (Đợt 1/3)
 * ----------------------------------------------------------------------------
 * Ngoại hình đặc trưng:
 *  - Tóc nâu hạt dẻ rối gió kèm băng đô rừng & lông chim màu chanh sáng (#e0ff82)
 *  - Áo choàng/khăn choàng rừng sâu xẻ tà xanh lục bảo (#1e6e3a -> #42c96b)
 *  - Ống tên da đeo chéo sau lưng lộ 3 đuôi lông tên, giáp tay cung thủ không ngón
 *  - Đầy đủ 4 hướng (down, up, left, right) & trọn bộ động tác (idle, walk, run,
 *    crouch_walk, ride_saddle, swim, dive, dead) trên lưới 48x48 HD Pixel Art.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const Engine = global.KNG && global.KNG.HeroEngine;
  if (!Engine) return;

  // Bảng màu 4 cấp độ chuẩn Thợ Săn Rừng Sâu (khớp data/heroes.js)
  const PAL = {
    // Da
    skinD: '#c78d67', skinM: '#e8b690', skinL: '#fad2b0', skinS: '#ffe8d4',
    // Tóc nâu hạt dẻ
    hairD: '#2b1b12', hairM: '#4e3322', hairL: '#785038', hairS: '#9e6f50',
    // Khăn choàng & Áo choàng rừng sâu
    capeD: '#114224', capeM: '#1e6e3a', capeL: '#2f9650', capeS: '#42c96b',
    // Áo chẽn thợ săn
    tunicD: '#1d3328', tunicM: '#2d4d3c', tunicL: '#427057',
    // Điểm nhấn lá non / lông chim
    accD: '#8fb835', accM: '#c2eb59', accL: '#e0ff82',
    // Đồ da (ống tên, dây đai, găng tay, giày bốt)
    leathD: '#3b2415', leathM: '#613d25', leathL: '#8a5937', leathS: '#b57b50',
    // Quần cơ động
    pantD: '#1d2421', pantM: '#2d3833', pantL: '#42524a',
    // Khóa đồng & mắt xanh lục
    brass: '#f2c85b',
    eye: '#35b864'
  };

  /** Vẽ ống tên đeo chéo sau lưng (nhìn rõ ở góc up & side) */
  function drawQuiverBack(ctx, x, y, px, isSide) {
    if (isSide) {
      // Ống tên nghiêng sau vai trái
      px.shadedBox(ctx, x, y, 4, 10, PAL.leathL, PAL.leathM, PAL.leathD);
      px.hline(ctx, x, y + 1, 4, PAL.leathS);
      // 2 đuôi lông tên nhô lên
      px.rect(ctx, x, y - 3, 2, 3, PAL.accL);
      px.dot(ctx, x + 2, y - 2, '#f5f0e0');
      px.dot(ctx, x + 3, y - 3, PAL.accM);
    } else {
      // Ống tên chéo từ vai phải xuống eo trái
      px.line(ctx, x + 7, y, x + 1, y + 9, PAL.leathD);
      px.line(ctx, x + 8, y, x + 2, y + 9, PAL.leathM);
      px.line(ctx, x + 9, y + 1, x + 3, y + 9, PAL.leathL);
      px.line(ctx, x + 6, y + 1, x + 9, y + 2, PAL.brass);
      // 3 lông đuôi tên
      px.rect(ctx, x + 6, y - 3, 2, 3, PAL.accL);
      px.rect(ctx, x + 8, y - 4, 2, 3, '#f5f0e0');
      px.rect(ctx, x + 10, y - 2, 2, 2, PAL.accM);
    }
  }

  /** Vẽ chân & giày bốt ở tư thế đứng / đi / chạy / ngồi rón rén */
  function drawStandingLegs(ctx, rig, px) {
    const hipY = rig.hipY;
    if (rig.isSide) {
      // Góc nghiêng (mặc định hướng phải; hướng trái được engine tự mirror)
      const backX = 21 + rig.legRX;
      const frontX = 23 + rig.legLX;
      const legH = rig.crouch ? 7 : 10;

      // Chân sau (tối hơn để tạo chiều sâu 2.5D)
      if (rig.crouch) {
        px.shadedBox(ctx, backX, hipY, 4, 4, PAL.pantM, PAL.pantD, PAL.pantD);
        px.shadedBox(ctx, backX - 1, hipY + 3, 5, 5, PAL.leathM, PAL.leathD, PAL.leathD);
      } else {
        px.shadedBox(ctx, backX, hipY + rig.legRY, 4, 5, PAL.pantM, PAL.pantD, PAL.pantD);
        px.shadedBox(ctx, backX, hipY + 5 + rig.legRY, 5, legH - 4, PAL.leathM, PAL.leathD, PAL.leathD);
      }

      // Chân trước (sáng hơn)
      if (rig.crouch) {
        px.shadedBox(ctx, frontX + 1, hipY, 4, 4, PAL.pantL, PAL.pantM, PAL.pantD);
        px.shadedBox(ctx, frontX, hipY + 3, 5, 5, PAL.leathL, PAL.leathM, PAL.leathD);
        px.hline(ctx, frontX + 1, hipY + 4, 3, PAL.leathS);
      } else {
        px.shadedBox(ctx, frontX, hipY + rig.legLY, 4, 5, PAL.pantL, PAL.pantM, PAL.pantD);
        px.shadedBox(ctx, frontX, hipY + 5 + rig.legLY, 5, legH - 4, PAL.leathL, PAL.leathM, PAL.leathD);
        px.hline(ctx, frontX, hipY + 5 + rig.legLY, 4, PAL.leathS); // Cổ bốt gập
      }
      return;
    }

    // Góc trước (down) hoặc sau (up)
    const legH = rig.crouch ? 8 : 11;
    const lx = 19, rx = 25;
    // Chân trái
    px.shadedBox(ctx, lx, hipY + rig.legLY, 4, legH - 5, PAL.pantL, PAL.pantM, PAL.pantD);
    px.shadedBox(ctx, lx, hipY + (legH - 5) + rig.legLY, 4, 5, PAL.leathL, PAL.leathM, PAL.leathD);
    px.hline(ctx, lx, hipY + (legH - 5) + rig.legLY, 4, PAL.leathS);
    // Chân phải
    px.shadedBox(ctx, rx, hipY + rig.legRY, 4, legH - 5, PAL.pantL, PAL.pantM, PAL.pantD);
    px.shadedBox(ctx, rx, hipY + (legH - 5) + rig.legRY, 4, 5, PAL.leathL, PAL.leathM, PAL.leathD);
    px.hline(ctx, rx, hipY + (legH - 5) + rig.legRY, 4, PAL.leathS);
  }

  /**
   * Vẽ chân tư thế NGỒI CƯỠI TRÊN YÊN THÚ (ride_saddle)
   * Đùi co gập chữ L kẹp hai bên yên — KHÔNG đứng thẳng thõng xuống!
   */
  function drawRidingLegs(ctx, rig, px) {
    const hipY = rig.hipY;
    if (rig.isSide) {
      // Đùi đưa ngang về trước, đầu gối gập vuông xuống bốt đặt trên bàn đạp
      px.shadedBox(ctx, 22, hipY, 7, 4, PAL.pantL, PAL.pantM, PAL.pantD);       // Đùi ngang
      px.shadedBox(ctx, 26, hipY + 3, 4, 4, PAL.leathL, PAL.leathM, PAL.leathD); // Bắp chân gập xuống
      px.shadedBox(ctx, 26, hipY + 6, 5, 3, PAL.leathS, PAL.leathM, PAL.leathD); // Mũi giày hướng trước
    } else {
      // Hướng trước / sau: 2 đùi dang nhẹ kẹp 2 bên hông yên thú
      // Đùi trái
      px.shadedBox(ctx, 16, hipY, 5, 4, PAL.pantL, PAL.pantM, PAL.pantD);
      px.shadedBox(ctx, 15, hipY + 3, 4, 5, PAL.leathL, PAL.leathM, PAL.leathD);
      px.hline(ctx, 15, hipY + 3, 4, PAL.leathS);
      // Đùi phải
      px.shadedBox(ctx, 27, hipY, 5, 4, PAL.pantL, PAL.pantM, PAL.pantD);
      px.shadedBox(ctx, 29, hipY + 3, 4, 5, PAL.leathL, PAL.leathM, PAL.leathD);
      px.hline(ctx, 29, hipY + 3, 4, PAL.leathS);
    }
  }

  /** Vẽ tư thế LẶN ĐÁY BIỂN nằm ngang (dive) */
  function drawDivePose(ctx, rig, px) {
    const kick = rig.legLY;
    if (rig.isSide) {
      // Dáng bơi lặn nằm ngang: chân trái đạp bên trái, đầu hướng bên phải
      // 2 chân đạp so le
      px.shadedBox(ctx, 7, 22 + kick, 7, 3, PAL.leathL, PAL.leathM, PAL.leathD);
      px.shadedBox(ctx, 13, 21 + Math.round(kick * 0.5), 6, 4, PAL.pantL, PAL.pantM, PAL.pantD);
      px.shadedBox(ctx, 8, 26 - kick, 7, 3, PAL.leathM, PAL.leathD, PAL.leathD);
      px.shadedBox(ctx, 14, 25 - Math.round(kick * 0.5), 5, 3, PAL.pantM, PAL.pantD, PAL.pantD);
      // Thân nằm ngang
      px.shadedRound(ctx, 18, 21, 11, 8, PAL.tunicL, PAL.tunicM, PAL.tunicD);
      px.shadedBox(ctx, 18, 20, 9, 3, PAL.capeS, PAL.capeL, PAL.capeM); // Khăn choàng bay theo nước
      // Tay quạt nước
      px.shadedBox(ctx, 25, 27 + Math.round(kick * 0.5), 6, 3, PAL.leathL, PAL.leathM, PAL.leathD);
      px.rect(ctx, 30, 27 + Math.round(kick * 0.5), 2, 3, PAL.skinM);
      // Đầu hướng phải
      px.shadedRound(ctx, 28, 16, 9, 9, PAL.skinL, PAL.skinM, PAL.skinD);
      px.shadedRound(ctx, 27, 15, 9, 5, PAL.hairL, PAL.hairM, PAL.hairD);
      px.hline(ctx, 28, 18, 7, PAL.capeL); // Băng đô
      px.drawEye(ctx, 34, 20, PAL.eye, false, true);
    } else {
      // Lặn góc trước / sau: thân hơi thuôn, chân đạp phía sau
      drawNormalBody(ctx, rig, px, true);
    }
  }

  /** Vẽ tư thế GỤC XUỐNG HẾT MÁU (dead) */
  function drawDeadPose(ctx, rig, px) {
    // Nằm ngang gọn sát mặt đất (y = 33..43)
    px.shadedRound(ctx, 10, 35, 10, 8, PAL.capeL, PAL.capeM, PAL.capeD); // Áo choàng phủ vai
    px.shadedRound(ctx, 18, 35, 12, 8, PAL.tunicL, PAL.tunicM, PAL.tunicD); // Thân
    px.shadedBox(ctx, 29, 36, 7, 4, PAL.pantM, PAL.pantD, PAL.pantD); // Chân
    px.shadedBox(ctx, 35, 35, 4, 6, PAL.leathL, PAL.leathM, PAL.leathD); // Bốt
    // Đầu gục bên trái
    px.shadedRound(ctx, 11, 33, 9, 9, PAL.skinM, PAL.skinD, PAL.skinD);
    px.shadedRound(ctx, 10, 32, 9, 5, PAL.hairL, PAL.hairM, PAL.hairD);
    px.hline(ctx, 13, 37, 2, '#14131c'); // Nhắm mắt
    px.hline(ctx, 16, 37, 2, '#14131c');
  }

  /** Vẽ cơ thể đầy đủ cho các tư thế thường (idle, walk, run, crouch_walk, ride_saddle, swim) */
  function drawNormalBody(ctx, rig, px, isDiveVertical) {
    const dir = rig.dir;
    const isUp = (dir === 'up');
    const isSide = rig.isSide;
    const hx = rig.headX, hy = rig.headY;
    const tx = rig.torsoX, ty = rig.torsoY, th = rig.torsoH;
    const sway = rig.capeSway;

    // ------------------------------------------------------------------------
    // LỚP 1: ÁO CHOÀNG SAU LƯNG (khi nhìn hướng trước hoặc nghiêng)
    // ------------------------------------------------------------------------
    if (!isUp) {
      if (isSide) {
        // Tà áo choàng bay phía sau lưng
        px.shadedRound(ctx, tx - 5 + sway, ty + 1, 7, th + 3 - rig.capeLift, PAL.capeL, PAL.capeM, PAL.capeD);
        px.hline(ctx, tx - 4 + sway, ty + th + 2 - rig.capeLift, 5, PAL.accM); // Viền lá non
        drawQuiverBack(ctx, tx - 3, ty, px, true);
      } else {
        // Hai mép áo choàng lộ ra sau vai ở góc trước
        px.shadedRound(ctx, tx - 3 + Math.min(0, sway), ty + 1, 18, th + 2, PAL.capeM, PAL.capeD, PAL.capeD);
        px.hline(ctx, tx - 2, ty + th + 2, 16, PAL.accD);
      }
    }

    // ------------------------------------------------------------------------
    // LỚP 2: CHÂN (đứng / chạy / ngồi rón rén / cưỡi yên thú)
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
    // LỚP 3: THÂN TRÊN, ÁO CHẼN RỪNG & ĐAI DA
    // ------------------------------------------------------------------------
    if (isSide) {
      // Tay sau (mờ/tối hơn)
      const backArmX = tx + 4 + rig.armRX;
      const backArmY = ty + 2 + rig.armRY;
      if (rig.riding) {
        // Tay sau vươn ra nắm dây cương
        px.shadedBox(ctx, tx + 6, ty + 3, 6, 3, PAL.tunicM, PAL.tunicD, PAL.tunicD);
        px.rect(ctx, tx + 11, ty + 3, 2, 3, PAL.skinD);
      } else {
        px.shadedBox(ctx, backArmX, backArmY, 3, 8, PAL.tunicM, PAL.tunicD, PAL.tunicD);
        px.rect(ctx, backArmX, backArmY + 6, 3, 2, PAL.leathD);
      }

      // Thân nghiêng
      px.shadedRound(ctx, tx + 1, ty, 9, th, PAL.tunicL, PAL.tunicM, PAL.tunicD);
      // Thắt lưng da + khóa đồng
      px.rect(ctx, tx + 1, ty + th - 4, 9, 2, PAL.leathM);
      px.rect(ctx, tx + 8, ty + th - 4, 2, 2, PAL.brass);
      // Khăn choàng cổ xanh lục bảo
      px.shadedRound(ctx, tx, ty - 1, 10, 4, PAL.capeS, PAL.capeL, PAL.capeM);
      px.hline(ctx, tx + 1, ty + 2, 8, PAL.accL);

      // Tay trước (mang găng cung thủ da)
      const frontArmX = tx + 3 + rig.armLX;
      const frontArmY = ty + 2 + rig.armLY;
      px.shadedBox(ctx, frontArmX, frontArmY, 4, 5, PAL.tunicL, PAL.tunicM, PAL.tunicD);
      px.shadedBox(ctx, frontArmX, frontArmY + 5, 4, 3, PAL.leathL, PAL.leathM, PAL.leathD);
      px.rect(ctx, frontArmX + 1, frontArmY + 8, 2, 2, PAL.skinM);
    } else if (isUp) {
      // GÓC QUAY LƯNG (up): Áo choàng xẻ tà lớn + Ống tên đeo chéo
      px.shadedBox(ctx, tx - 2, ty + 2 + rig.armLY, 3, 8, PAL.tunicM, PAL.tunicD, PAL.tunicD);
      px.shadedBox(ctx, tx + 11, ty + 2 + rig.armRY, 3, 8, PAL.tunicM, PAL.tunicD, PAL.tunicD);
      px.rect(ctx, tx - 2, ty + 9 + rig.armLY, 3, 2, PAL.leathM);
      px.rect(ctx, tx + 11, ty + 9 + rig.armRY, 3, 2, PAL.leathM);

      // Thân áo choàng lớn phủ lưng
      px.shadedRound(ctx, tx - 2 + Math.round(sway * 0.5), ty, 16, th + 2, PAL.capeS, PAL.capeL, PAL.capeM);
      // Nếp gấp tạo khối cho áo choàng
      px.vline(ctx, tx + 2, ty + 3, th - 2, PAL.capeD);
      px.vline(ctx, tx + 9, ty + 3, th - 2, PAL.capeD);
      px.hline(ctx, tx - 1 + Math.round(sway * 0.5), ty + th + 1, 14, PAL.accL); // Viền đuôi áo choàng
      // Cổ khăn choàng
      px.shadedBox(ctx, tx, ty - 1, 12, 3, PAL.capeS, PAL.capeM, PAL.capeD);
      // Ống tên đeo chéo nổi bật trên lưng
      drawQuiverBack(ctx, tx + 1, ty + 1, px, false);
    } else {
      // GÓC CHÍNH DIỆN (down)
      // Thân áo chẽn thợ săn
      px.shadedRound(ctx, tx, ty, 12, th, PAL.tunicL, PAL.tunicM, PAL.tunicD);
      // Vạt áo chẽn xẻ giữa
      px.vline(ctx, tx + 6, ty + 3, th - 3, PAL.tunicD);
      // Dây đeo ống tên chéo qua ngực
      px.line(ctx, tx + 2, ty + 1, tx + 9, ty + th - 4, PAL.leathM);
      px.line(ctx, tx + 3, ty + 1, tx + 10, ty + th - 4, PAL.leathL);
      // Đai lưng da + khóa đồng sáng
      px.rect(ctx, tx, ty + th - 4, 12, 2, PAL.leathM);
      px.rect(ctx, tx + 5, ty + th - 4, 2, 2, PAL.brass);
      // Khăn choàng cổ xanh lục bảo + vạt khăn rủ trước ngực
      px.shadedRound(ctx, tx - 1, ty - 1, 14, 4, PAL.capeS, PAL.capeL, PAL.capeM);
      px.shadedBox(ctx, tx + 1 + Math.round(sway * 0.5), ty + 2, 4, 5, PAL.capeL, PAL.capeM, PAL.capeD);
      px.hline(ctx, tx + 1 + Math.round(sway * 0.5), ty + 6, 4, PAL.accL);

      // Hai cánh tay + găng cung thủ
      const laY = ty + 2 + rig.armLY;
      const raY = ty + 2 + rig.armRY;
      // Tay trái
      px.shadedBox(ctx, tx - 3, laY, 3, 5, PAL.tunicL, PAL.tunicM, PAL.tunicD);
      px.shadedBox(ctx, tx - 3, laY + 5, 3, 3, PAL.leathL, PAL.leathM, PAL.leathD);
      px.rect(ctx, tx - 3, laY + 8, 3, 2, PAL.skinM);
      // Tay phải
      px.shadedBox(ctx, tx + 12, raY, 3, 5, PAL.tunicL, PAL.tunicM, PAL.tunicD);
      px.shadedBox(ctx, tx + 12, raY + 5, 3, 3, PAL.leathL, PAL.leathM, PAL.leathD);
      px.rect(ctx, tx + 12, raY + 8, 3, 2, PAL.skinM);
    }

    // ------------------------------------------------------------------------
    // LỚP 4: ĐẦU, KHUÔN MẶT, TÓC RỐI GIÓ & LÔNG CHIM THỢ SĂN
    // ------------------------------------------------------------------------
    if (isSide) {
      // Đầu góc nghiêng
      px.shadedRound(ctx, hx + 1, hy + 1, 10, 10, PAL.skinL, PAL.skinM, PAL.skinD, PAL.skinS);
      // Tai
      px.rect(ctx, hx + 4, hy + 6, 2, 2, PAL.skinD);
      // Mắt xanh lục sắc sảo
      px.drawEye(ctx, hx + 8, hy + 6, PAL.eye, rig.blink, true);
      // Mái tóc nâu hạt dẻ + phần gáy xù gió
      px.shadedRound(ctx, hx, hy, 11, 5, PAL.hairL, PAL.hairM, PAL.hairD, PAL.hairS);
      px.shadedBox(ctx, hx - 1, hy + 3, 5, 7, PAL.hairL, PAL.hairM, PAL.hairD);
      px.rect(ctx, hx - 2 + Math.min(0, sway), hy + 5, 2, 4, PAL.hairD); // Lọn tóc bay sau gáy
      px.rect(ctx, hx + 8, hy + 3, 3, 2, PAL.hairM); // Tóc mái che trán
      // Băng đô rừng + 2 dải băng bay sau
      px.hline(ctx, hx, hy + 3, 10, PAL.capeS);
      px.hline(ctx, hx, hy + 4, 10, PAL.capeM);
      px.rect(ctx, hx - 3 + sway, hy + 4, 3, 2, PAL.capeL);
      // Lông chim chanh sáng đặc trưng của Thợ Săn
      px.line(ctx, hx + 3, hy + 2, hx - 1, hy - 2, PAL.accL);
      px.line(ctx, hx + 4, hy + 2, hx, hy - 2, PAL.accM);
    } else if (isUp) {
      // Đầu quay lưng: tóc dày + băng đô nút thắt + lông chim
      px.shadedRound(ctx, hx, hy, 12, 11, PAL.hairL, PAL.hairM, PAL.hairD, PAL.hairS);
      px.hline(ctx, hx + 2, hy + 9, 8, PAL.hairD); // Gáy tóc
      // Băng đô xanh có 2 dải buông sau gáy
      px.rect(ctx, hx, hy + 4, 12, 2, PAL.capeS);
      px.rect(ctx, hx + 5, hy + 5, 2, 4, PAL.capeL);
      px.rect(ctx, hx + 7 + Math.round(sway * 0.5), hy + 6, 2, 4, PAL.capeM);
      // Lông chim bên trái đầu
      px.line(ctx, hx + 2, hy + 2, hx - 1, hy - 2, PAL.accL);
      px.line(ctx, hx + 3, hy + 2, hx, hy - 2, PAL.accM);
    } else {
      // Đầu chính diện
      px.shadedRound(ctx, hx, hy + 1, 12, 10, PAL.skinL, PAL.skinM, PAL.skinD, PAL.skinS);
      // Má ửng nhẹ tạo sức sống
      px.dot(ctx, hx + 2, hy + 8, '#e39a84');
      px.dot(ctx, hx + 9, hy + 8, '#e39a84');
      // Cặp mắt xanh lục biểu cảm
      px.drawEye(ctx, hx + 2, hy + 5, PAL.eye, rig.blink, false);
      px.drawEye(ctx, hx + 8, hy + 5, PAL.eye, rig.blink, false);
      // Tóc mái rối gió 3 lớp
      px.shadedRound(ctx, hx - 1, hy - 1, 14, 5, PAL.hairL, PAL.hairM, PAL.hairD, PAL.hairS);
      px.rect(ctx, hx - 1, hy + 3, 2, 4, PAL.hairD); // Tóc mai trái
      px.rect(ctx, hx + 11, hy + 3, 2, 4, PAL.hairD); // Tóc mai phải
      px.rect(ctx, hx + 2, hy + 3, 3, 2, PAL.hairM); // Lọn mái giữa
      px.rect(ctx, hx + 7, hy + 3, 3, 2, PAL.hairM);
      // Băng đô rừng + lông chim chanh
      px.hline(ctx, hx, hy + 2, 12, PAL.capeS);
      px.hline(ctx, hx, hy + 3, 12, PAL.capeM);
      px.dot(ctx, hx + 5, hy + 2, PAL.accL);
      px.dot(ctx, hx + 6, hy + 2, PAL.accL);
      px.line(ctx, hx + 1, hy + 2, hx - 2, hy - 2, PAL.accL);
      px.line(ctx, hx + 2, hy + 2, hx - 1, hy - 2, PAL.accM);
    }
  }

  // Đăng ký Model Tướng #01 ('hunter') vào HeroEngine
  Engine.registerHero('hunter', {
    id: 'hunter',
    name: 'Thợ Săn Rừng Sâu',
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