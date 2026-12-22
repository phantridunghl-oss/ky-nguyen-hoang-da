/**
 * ============================================================================
 * TƯỚNG #03: KỸ SƯ CƠ KHÍ (id: 'engineer') — "Kiến Tạo Kỷ Nguyên Thép"
 * File: js/models/model_hero_3.js (Đợt 2/3)
 * ----------------------------------------------------------------------------
 * Ngoại hình đặc trưng:
 *  - Tóc dựng xanh lam sẫm kèm kính bảo hộ phi công gọng đồng có tròng cyan (#2ad4ff)
 *  - Áo khoác kỹ sư xanh thép (#184d6b) phối cầu vai cam hổ phách (#ffad42) & đai đồ nghề
 *  - Ba lô tụ điện Aether sau lưng (rõ ở góc up & side) phát sáng thanh năng lượng cyan
 *  - Đầy đủ 4 hướng (down, up, left, right) & trọn bộ động tác (idle, walk, run,
 *    crouch_walk, ride_saddle, swim, dive, dead) trên lưới 48x48 HD Pixel Art.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const Engine = global.KNG && global.KNG.HeroEngine;
  if (!Engine) return;

  // Bảng màu 4 cấp độ chuẩn Kỹ Sư Cơ Khí (khớp data/heroes.js)
  const PAL = {
    // Da
    skinD: '#c28d6b', skinM: '#e6b796', skinL: '#fad4b6', skinS: '#ffebd9',
    // Tóc xanh thép tối
    hairD: '#151d2e', hairM: '#263552', hairL: '#3d547d', hairS: '#5c7aa8',
    // Áo khoác kỹ sư (xanh biển sâu)
    coatD: '#0f3045', coatM: '#184d6b', coatL: '#246e94', coatS: '#3592bd',
    // Năng lượng Aether / kính cyan
    cyanD: '#0e85a8', cyanM: '#2ad4ff', cyanL: '#9ef2ff',
    // Điểm nhấn cam đồng cơ khí
    accD: '#a86416', accM: '#e68c22', accL: '#ffad42', accS: '#ffd88a',
    // Kim loại & ba lô công cụ
    metalD: '#2a3340', metalM: '#49586b', metalL: '#788ca3', metalS: '#b5c6d9',
    // Quần bảo hộ & găng/bốt cách điện
    pantD: '#1b222b', pantM: '#2d3745', pantL: '#435163',
    bootD: '#291f1a', bootM: '#4a372d', bootL: '#6e5243',
    eye: '#2ad4ff'
  };

  /** Vẽ ba lô tụ điện Aether sau lưng */
  function drawTechPack(ctx, x, y, px, isSide) {
    if (isSide) {
      px.shadedRound(ctx, x, y, 5, 10, PAL.metalL, PAL.metalM, PAL.metalD);
      px.rect(ctx, x + 1, y + 2, 2, 6, PAL.cyanM);
      px.dot(ctx, x + 1, y + 2, PAL.cyanL);
      px.rect(ctx, x + 1, y - 2, 2, 2, PAL.accL); // Ăng-ten nhỏ
    } else {
      px.shadedRound(ctx, x, y, 10, 10, PAL.metalL, PAL.metalM, PAL.metalD);
      px.rect(ctx, x + 2, y + 2, 6, 5, PAL.coatD);
      px.rect(ctx, x + 3, y + 3, 4, 3, PAL.cyanM);
      px.hline(ctx, x + 3, y + 3, 4, PAL.cyanL);
      px.rect(ctx, x + 1, y + 8, 8, 1, PAL.accL);
      px.rect(ctx, x + 8, y - 2, 1, 3, PAL.metalS); // Ăng-ten tín hiệu
      px.dot(ctx, x + 8, y - 3, PAL.cyanM);
    }
  }

  /** Vẽ chân đứng / đi / chạy / ngồi rón rén với bốt mũi thép */
  function drawStandingLegs(ctx, rig, px) {
    const hipY = rig.hipY;
    if (rig.isSide) {
      const backX = 21 + rig.legRX;
      const frontX = 23 + rig.legLX;
      const legH = rig.crouch ? 7 : 10;

      if (rig.crouch) {
        px.shadedBox(ctx, backX, hipY, 4, 4, PAL.pantM, PAL.pantD, PAL.pantD);
        px.shadedBox(ctx, backX - 1, hipY + 3, 5, 5, PAL.bootM, PAL.bootD, PAL.bootD);
      } else {
        px.shadedBox(ctx, backX, hipY + rig.legRY, 4, 5, PAL.pantM, PAL.pantD, PAL.pantD);
        px.shadedBox(ctx, backX, hipY + 5 + rig.legRY, 5, legH - 4, PAL.bootM, PAL.bootD, PAL.bootD);
      }

      if (rig.crouch) {
        px.shadedBox(ctx, frontX + 1, hipY, 4, 4, PAL.pantL, PAL.pantM, PAL.pantD);
        px.shadedBox(ctx, frontX, hipY + 3, 5, 5, PAL.bootL, PAL.bootM, PAL.bootD);
        px.rect(ctx, frontX + 3, hipY + 6, 2, 2, PAL.metalL); // Mũi thép
      } else {
        px.shadedBox(ctx, frontX, hipY + rig.legLY, 4, 5, PAL.pantL, PAL.pantM, PAL.pantD);
        px.shadedBox(ctx, frontX, hipY + 5 + rig.legLY, 5, legH - 4, PAL.bootL, PAL.bootM, PAL.bootD);
        px.hline(ctx, frontX, hipY + 5 + rig.legLY, 4, PAL.accM); // Khóa cam cổ bốt
        px.rect(ctx, frontX + 3, hipY + legH - 1 + rig.legLY, 2, 2, PAL.metalL);
      }
      return;
    }

    const legH = rig.crouch ? 8 : 11;
    const lx = 19, rx = 25;
    // Chân trái
    px.shadedBox(ctx, lx, hipY + rig.legLY, 4, legH - 5, PAL.pantL, PAL.pantM, PAL.pantD);
    px.shadedBox(ctx, lx, hipY + (legH - 5) + rig.legLY, 4, 5, PAL.bootL, PAL.bootM, PAL.bootD);
    px.hline(ctx, lx, hipY + (legH - 5) + rig.legLY, 4, PAL.accM);
    px.hline(ctx, lx + 1, hipY + legH - 2 + rig.legLY, 2, PAL.metalL);
    // Chân phải
    px.shadedBox(ctx, rx, hipY + rig.legRY, 4, legH - 5, PAL.pantL, PAL.pantM, PAL.pantD);
    px.shadedBox(ctx, rx, hipY + (legH - 5) + rig.legRY, 4, 5, PAL.bootL, PAL.bootM, PAL.bootD);
    px.hline(ctx, rx, hipY + (legH - 5) + rig.legRY, 4, PAL.accM);
    px.hline(ctx, rx + 1, hipY + legH - 2 + rig.legRY, 2, PAL.metalL);
  }

  /** Tư thế NGỒI CƯỠI TRÊN YÊN THÚ (ride_saddle): đùi gập chữ L kẹp yên */
  function drawRidingLegs(ctx, rig, px) {
    const hipY = rig.hipY;
    if (rig.isSide) {
      px.shadedBox(ctx, 22, hipY, 7, 4, PAL.pantL, PAL.pantM, PAL.pantD);
      px.shadedBox(ctx, 26, hipY + 3, 4, 4, PAL.bootL, PAL.bootM, PAL.bootD);
      px.hline(ctx, 26, hipY + 3, 4, PAL.accM);
      px.shadedBox(ctx, 26, hipY + 6, 5, 3, PAL.bootL, PAL.bootM, PAL.bootD);
      px.rect(ctx, 29, hipY + 7, 2, 2, PAL.metalL);
    } else {
      px.shadedBox(ctx, 16, hipY, 5, 4, PAL.pantL, PAL.pantM, PAL.pantD);
      px.shadedBox(ctx, 15, hipY + 3, 4, 5, PAL.bootL, PAL.bootM, PAL.bootD);
      px.hline(ctx, 15, hipY + 3, 4, PAL.accM);

      px.shadedBox(ctx, 27, hipY, 5, 4, PAL.pantL, PAL.pantM, PAL.pantD);
      px.shadedBox(ctx, 29, hipY + 3, 4, 5, PAL.bootL, PAL.bootM, PAL.bootD);
      px.hline(ctx, 29, hipY + 3, 4, PAL.accM);
    }
  }

  /** Tư thế LẶN ĐÁY BIỂN nằm ngang (dive) */
  function drawDivePose(ctx, rig, px) {
    const kick = rig.legLY;
    if (rig.isSide) {
      px.shadedBox(ctx, 7, 22 + kick, 7, 3, PAL.bootL, PAL.bootM, PAL.bootD);
      px.shadedBox(ctx, 13, 21 + Math.round(kick * 0.5), 6, 4, PAL.pantL, PAL.pantM, PAL.pantD);
      px.shadedBox(ctx, 8, 26 - kick, 7, 3, PAL.bootM, PAL.bootD, PAL.bootD);
      px.shadedBox(ctx, 14, 25 - Math.round(kick * 0.5), 5, 3, PAL.pantM, PAL.pantD, PAL.pantD);
      px.shadedRound(ctx, 18, 21, 11, 8, PAL.coatL, PAL.coatM, PAL.coatD);
      px.hline(ctx, 20, 23, 7, PAL.cyanM);
      px.shadedBox(ctx, 25, 27 + Math.round(kick * 0.5), 6, 3, PAL.accL, PAL.accM, PAL.accD);
      px.shadedRound(ctx, 28, 16, 9, 9, PAL.skinL, PAL.skinM, PAL.skinD);
      px.shadedRound(ctx, 27, 15, 9, 5, PAL.hairL, PAL.hairM, PAL.hairD);
      px.drawEye(ctx, 34, 20, PAL.eye, false, true);
    } else {
      drawNormalBody(ctx, rig, px, true);
    }
  }

  /** Tư thế GỤC XUỐNG HẾT MÁU (dead) */
  function drawDeadPose(ctx, rig, px) {
    px.shadedRound(ctx, 10, 35, 10, 8, PAL.metalM, PAL.metalD, PAL.metalD);
    px.shadedRound(ctx, 18, 35, 12, 8, PAL.coatL, PAL.coatM, PAL.coatD);
    px.shadedBox(ctx, 29, 36, 7, 4, PAL.pantM, PAL.pantD, PAL.pantD);
    px.shadedBox(ctx, 35, 35, 4, 6, PAL.bootL, PAL.bootM, PAL.bootD);
    px.shadedRound(ctx, 11, 33, 9, 9, PAL.skinM, PAL.skinD, PAL.skinD);
    px.shadedRound(ctx, 10, 32, 9, 5, PAL.hairL, PAL.hairM, PAL.hairD);
    px.hline(ctx, 13, 37, 2, '#14131c');
    px.hline(ctx, 16, 37, 2, '#14131c');
  }

  /** Vẽ cơ thể đầy đủ cho các tư thế thường */
  function drawNormalBody(ctx, rig, px, isDiveVertical) {
    const dir = rig.dir;
    const isUp = (dir === 'up');
    const isSide = rig.isSide;
    const hx = rig.headX, hy = rig.headY;
    const tx = rig.torsoX, ty = rig.torsoY, th = rig.torsoH;
    const sway = rig.capeSway;

    // ------------------------------------------------------------------------
    // LỚP 1: BA LÔ TỤ ĐIỆN / KHĂN CỔ PHÍA SAU (góc nghiêng)
    // ------------------------------------------------------------------------
    if (isSide) {
      drawTechPack(ctx, tx - 4, ty + 1, px, true);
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
    // LỚP 3: ÁO KHOÁC KỸ SƯ, ĐAI ĐỒ NGHỀ & GĂNG CÁCH ĐIỆN
    // ------------------------------------------------------------------------
    if (isSide) {
      const backArmX = tx + 4 + rig.armRX;
      const backArmY = ty + 2 + rig.armRY;
      if (rig.riding) {
        px.shadedBox(ctx, tx + 6, ty + 3, 6, 3, PAL.coatM, PAL.coatD, PAL.coatD);
        px.rect(ctx, tx + 11, ty + 3, 2, 3, PAL.accD);
      } else {
        px.shadedBox(ctx, backArmX, backArmY, 3, 8, PAL.coatM, PAL.coatD, PAL.coatD);
        px.rect(ctx, backArmX, backArmY + 6, 3, 3, PAL.accD);
      }

      // Thân áo khoác kỹ sư
      px.shadedRound(ctx, tx + 1, ty, 9, th, PAL.coatS, PAL.coatL, PAL.coatM);
      // Cầu vai cam công nghiệp
      px.shadedBox(ctx, tx + 1, ty, 5, 3, PAL.accS, PAL.accL, PAL.accM);
      // Mạch dẫn năng lượng cyan bên sườn
      px.vline(ctx, tx + 7, ty + 2, th - 6, PAL.cyanM);
      // Đai đồ nghề + túi khóa đồng
      px.rect(ctx, tx + 1, ty + th - 4, 9, 3, PAL.metalD);
      px.rect(ctx, tx + 6, ty + th - 4, 3, 3, PAL.accL);

      // Tay trước + găng kỹ sư cách điện
      const frontArmX = tx + 3 + rig.armLX;
      const frontArmY = ty + 2 + rig.armLY;
      px.shadedBox(ctx, frontArmX, frontArmY, 4, 5, PAL.coatL, PAL.coatM, PAL.coatD);
      px.shadedBox(ctx, frontArmX, frontArmY + 5, 4, 4, PAL.accL, PAL.accM, PAL.accD);
      px.hline(ctx, frontArmX, frontArmY + 5, 4, PAL.metalS);
    } else if (isUp) {
      // GÓC QUAY LƯNG (up): Áo khoác + ba lô tụ điện Aether nổi bật
      px.shadedBox(ctx, tx - 2, ty + 2 + rig.armLY, 3, 8, PAL.coatM, PAL.coatD, PAL.coatD);
      px.shadedBox(ctx, tx + 11, ty + 2 + rig.armRY, 3, 8, PAL.coatM, PAL.coatD, PAL.coatD);
      px.rect(ctx, tx - 2, ty + 8 + rig.armLY, 3, 3, PAL.accM);
      px.rect(ctx, tx + 11, ty + 8 + rig.armRY, 3, 3, PAL.accM);

      px.shadedRound(ctx, tx, ty, 12, th, PAL.coatL, PAL.coatM, PAL.coatD);
      px.rect(ctx, tx - 1, ty, 3, 3, PAL.accL);
      px.rect(ctx, tx + 10, ty, 3, 3, PAL.accL);
      // Ba lô tụ điện Aether ở giữa lưng
      drawTechPack(ctx, tx + 1, ty + 1, px, false);
    } else {
      // GÓC CHÍNH DIỆN (down)
      px.shadedRound(ctx, tx, ty, 12, th, PAL.coatS, PAL.coatL, PAL.coatM);
      // Áo trong màu thép + vệt dẫn quang cyan giữa ngực
      px.rect(ctx, tx + 4, ty + 1, 4, th - 4, PAL.metalD);
      px.rect(ctx, tx + 5, ty + 2, 2, th - 6, PAL.cyanM);
      px.dot(ctx, tx + 5, ty + 2, PAL.cyanL);
      // Cổ áo dựng viền cam
      px.hline(ctx, tx, ty, 12, PAL.accL);
      px.rect(ctx, tx - 1, ty + 1, 3, 2, PAL.accM);
      px.rect(ctx, tx + 10, ty + 1, 3, 2, PAL.accM);
      // Đai đồ nghề + cờ lê mini
      px.rect(ctx, tx, ty + th - 4, 12, 3, PAL.metalD);
      px.rect(ctx, tx + 5, ty + th - 4, 2, 3, PAL.accS);
      px.rect(ctx, tx + 9, ty + th - 3, 2, 2, PAL.metalS);

      // Hai cánh tay + găng kỹ sư
      const laY = ty + 2 + rig.armLY;
      const raY = ty + 2 + rig.armRY;
      px.shadedBox(ctx, tx - 3, laY, 3, 5, PAL.coatL, PAL.coatM, PAL.coatD);
      px.shadedBox(ctx, tx - 3, laY + 5, 3, 4, PAL.accL, PAL.accM, PAL.accD);
      px.hline(ctx, tx - 3, laY + 5, 3, PAL.metalS);

      px.shadedBox(ctx, tx + 12, raY, 3, 5, PAL.coatL, PAL.coatM, PAL.coatD);
      px.shadedBox(ctx, tx + 12, raY + 5, 3, 4, PAL.accL, PAL.accM, PAL.accD);
      px.hline(ctx, tx + 12, raY + 5, 3, PAL.metalS);
    }

    // ------------------------------------------------------------------------
    // LỚP 4: ĐẦU, TÓC DỰNG XANH THÉP & KÍNH BẢO HỘ GỌNG ĐỒNG TRÒNG CYAN
    // ------------------------------------------------------------------------
    if (isSide) {
      px.shadedRound(ctx, hx + 1, hy + 1, 10, 10, PAL.skinL, PAL.skinM, PAL.skinD, PAL.skinS);
      px.rect(ctx, hx + 4, hy + 6, 2, 2, PAL.skinD);
      px.drawEye(ctx, hx + 8, hy + 6, PAL.eye, rig.blink, true);
      // Tóc dựng gọn gàng kiểu kỹ sư
      px.shadedRound(ctx, hx, hy, 11, 5, PAL.hairL, PAL.hairM, PAL.hairD, PAL.hairS);
      px.shadedBox(ctx, hx - 1, hy + 3, 5, 6, PAL.hairL, PAL.hairM, PAL.hairD);
      px.rect(ctx, hx + 2, hy - 2, 4, 2, PAL.hairL);
      px.rect(ctx, hx + 7, hy - 1, 3, 2, PAL.hairM);
      // Kính bảo hộ đặt trên trán + dây đeo vòng sau đầu
      px.hline(ctx, hx, hy + 3, 9, PAL.bootM);
      px.shadedBox(ctx, hx + 7, hy + 1, 4, 4, PAL.accS, PAL.accL, PAL.accD);
      px.rect(ctx, hx + 8, hy + 2, 2, 2, PAL.cyanM);
      px.dot(ctx, hx + 8, hy + 2, PAL.cyanL);
    } else if (isUp) {
      px.shadedRound(ctx, hx, hy, 12, 11, PAL.hairL, PAL.hairM, PAL.hairD, PAL.hairS);
      px.rect(ctx, hx + 2, hy - 2, 3, 2, PAL.hairL);
      px.rect(ctx, hx + 7, hy - 2, 3, 2, PAL.hairM);
      // Dây kính bảo hộ + khóa kim loại sau gáy
      px.rect(ctx, hx, hy + 4, 12, 2, PAL.bootM);
      px.rect(ctx, hx + 5, hy + 4, 2, 2, PAL.metalS);
    } else {
      px.shadedRound(ctx, hx, hy + 1, 12, 10, PAL.skinL, PAL.skinM, PAL.skinD, PAL.skinS);
      px.drawEye(ctx, hx + 2, hy + 5, PAL.eye, rig.blink, false);
      px.drawEye(ctx, hx + 8, hy + 5, PAL.eye, rig.blink, false);
      // Tóc dựng xanh thép
      px.shadedRound(ctx, hx - 1, hy - 1, 14, 5, PAL.hairL, PAL.hairM, PAL.hairD, PAL.hairS);
      px.rect(ctx, hx + 2, hy - 3, 3, 2, PAL.hairS);
      px.rect(ctx, hx + 6, hy - 3, 3, 2, PAL.hairL);
      px.rect(ctx, hx - 1, hy + 3, 2, 4, PAL.hairD);
      px.rect(ctx, hx + 11, hy + 3, 2, 4, PAL.hairD);
      // Cặp kính bảo hộ phi công gọng đồng 2 mắt phát sáng cyan trên trán
      px.shadedBox(ctx, hx + 1, hy + 1, 4, 3, PAL.accS, PAL.accL, PAL.accD);
      px.shadedBox(ctx, hx + 7, hy + 1, 4, 3, PAL.accS, PAL.accL, PAL.accD);
      px.hline(ctx, hx + 5, hy + 2, 2, PAL.metalS); // Cầu kính
      px.rect(ctx, hx + 2, hy + 2, 2, 1, PAL.cyanM);
      px.rect(ctx, hx + 8, hy + 2, 2, 1, PAL.cyanM);
      px.dot(ctx, hx + 2, hy + 2, PAL.cyanL);
      px.dot(ctx, hx + 8, hy + 2, PAL.cyanL);
      // Nhấn nhẹ sway vào dây cổ áo
      if (sway !== 0) px.dot(ctx, tx + 6 + Math.sign(sway), ty + 1, PAL.cyanL);
    }
  }

  // Đăng ký Model Tướng #03 ('engineer') vào HeroEngine
  Engine.registerHero('engineer', {
    id: 'engineer',
    name: 'Kỹ Sư Cơ Khí',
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