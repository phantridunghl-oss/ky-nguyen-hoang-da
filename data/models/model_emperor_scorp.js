/**
 * Đường dẫn lưu file: data/models/model_emperor_scorp.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #11 (Mở Đầu Đợt 3 — Rừng Sâu & Băng Tuyết)
 * Loài: Bò Cạp Đế Vương (id: 'emperor_scorp') — Hệ Cạn | Tier 2 | Giáp Chitin & Đuôi Độc (⚥, spd 112)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khai thác đầy đủ creature_model_engine.js v1.8.9: weightClass 'medium', limbCount 6,
 *   Pre-baked Sheet (6 frame cốt lõi) + drawLive siêu tốc qua Offscreen Scratch Canvas tái sử dụng.
 * - Giải phẫu đặc trưng: Mai giáp chitin phân đốt nâu gụ (#783b26) bóng sắc 3 sắc độ thể tích,
 *   cặp càng kẹp giáp khổng lồ (+15% điểm nhấn; càng xa tối hơn 20% tách chiều sâu 2.5D),
 *   đuôi 4 đốt cong vồng hình chữ C mang bầu nọc độc xanh dạ quang (#7eff47) & kim chích đen sắc.
 * - Chuyển động sinh học: 3–4 cặp chân nhện bước luân phiên vòng cung bám đất (chân xa tối hơn 20%),
 *   nhịp thở mai giáp, chớp mắt dạ quang (có đốm sáng phản quang 1px) & liếc càng, sóng đuôi độc
 *   4 đốt lệch pha, đòn Chích Độc 3 pha (Anticipation -> Strike -> Recoil) quất vút kim chích kèm
 *   giọt nọc độc văng & hàm càng mở rộng, hitFlash, KO & xác thú (isCorpse).
 * - Khóa cứng Yên cưỡi vào spineAnchor (giữa mai giáp) & Z-Order 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  // Scratch Offscreen Canvas tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const CELL_W = 48;
  const CELL_H = 48;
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
   * Dựng hình giải phẫu Bò Cạp Đế Vương HD Pixel Art 2.5D vào cell 48x48
   * (dùng chung cho Pre-baked Sheet 6 frame & drawLive 120-240FPS+)
   */
  function renderScorpPose(ctx, dir, pose, pal, shading) {
    const drawVRect = (shading && shading.drawVolumetricRect)
      ? shading.drawVolumetricRect
      : (c, x, y, w, h, p) => px(c, x, y, w, h, typeof p === 'string' ? p : p.base);
    const drawVEllipse = (shading && shading.drawVolumetricEllipse)
      ? shading.drawVolumetricEllipse
      : (c, cx, cy, rx, ry, p) => px(c, cx - rx, cy - ry, rx * 2, ry * 2, typeof p === 'string' ? p : p.base);
    const farColor = (shading && shading.farLimbColor) ? shading.farLimbColor : (hex) => hex;

    const shellTones = {
      base: pal.base,
      midShadow: pal.midShadow || pal.dark,
      deep: pal.deep,
      rimHighlight: pal.rimHighlight || pal.light,
      farBase: pal.farBase || farColor(pal.base, 0.20),
      farMidShadow: pal.farMidShadow || farColor(pal.midShadow || pal.dark, 0.20),
      farRim: pal.farRim || farColor(pal.rimHighlight || pal.light, 0.20)
    };
    const venomBase = pal.accent || '#7eff47';
    const venomTones = {
      base: venomBase,
      midShadow: pal.accentDark || farColor(venomBase, 0.25),
      deep: pal.accentDark || '#368a1a',
      rimHighlight: '#dcffbd',
      farBase: farColor(venomBase, 0.20),
      farMidShadow: farColor(pal.accentDark || '#368a1a', 0.20),
      farRim: farColor('#dcffbd', 0.20)
    };

    const shellDeep = pal.deep;
    const venomD = venomTones.midShadow;
    const venomL = '#dcffbd';
    const stinger = '#241a18';
    const elemId = pal.elemId || null;

    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = pose.breathY || 0;
    const glanceX = pose.glanceX || 0;
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const t2 = pose.tail2 || { dx: 0, dy: 0 };
    const t3 = pose.tail3 || { dx: 0, dy: 0 };
    const limbs = pose.limbs || [];
    const l0 = limbs[0] || { x: 0, y: 0 };
    const l1 = limbs[1] || { x: 0, y: 0 };
    const l2 = limbs[2] || { x: 0, y: 0 };
    const l3 = limbs[3] || { x: 0, y: 0 };
    const l4 = limbs[4] || { x: 0, y: 0 };
    const l5 = limbs[5] || { x: 0, y: 0 };

    const drawElemShellFlecks = (bx, by, bw) => {
      if (!elemId) return;
      if (elemId === 'fire') {
        px(ctx, bx + 2, by + 1, 2, 1, '#ff9426');
        px(ctx, bx + Math.round(bw * 0.6), by + 2, 2, 1, '#ffd242');
      } else if (elemId === 'ice') {
        px(ctx, bx + 2, by, 3, 1, '#d9fbff');
        px(ctx, bx + Math.round(bw * 0.55), by + 1, 2, 1, '#a6eeff');
      } else if (elemId === 'lightning') {
        px(ctx, bx + 3, by + 1, 2, 1, '#ffe545');
        px(ctx, bx + Math.round(bw * 0.5), by, 2, 1, '#ffffff');
      } else if (elemId === 'poison') {
        px(ctx, bx + 2, by + 2, 2, 2, '#6eff42');
        px(ctx, bx + Math.round(bw * 0.65), by + 1, 2, 1, '#c4f59a');
      }
    };

    // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
    if (isKO) {
      if (dir === 'left') {
        ctx.translate(CELL_W, 0);
        ctx.scale(-1, 1);
      }
      const bY = Math.round(breathY * 0.4);
      // Đuôi đốt gục xẹp nằm ngang bên trái (bầu độc tối dịu)
      drawVRect(ctx, 3, 28 + bY, 10, 4, shellTones, { far: true });
      px(ctx, 2, 27 + bY, 4, 4, venomD);
      px(ctx, 1, 29 + bY, 2, 2, stinger);

      // Chân nhện co quắp dưới bụng (tối 20%)
      drawVRect(ctx, 13, 35, 4, 4, shellTones, { far: true, noRim: true });
      drawVRect(ctx, 19, 35, 4, 4, shellTones, { far: true, noRim: true });
      drawVRect(ctx, 25, 35, 4, 4, shellTones, { far: true, noRim: true });

      // Mai giáp phân đốt nằm bẹt 3 sắc độ
      drawVRect(ctx, 11, 24 + bY, 20, 11, shellTones);
      px(ctx, 16, 24 + bY, 2, 9, shellDeep);
      px(ctx, 22, 24 + bY, 2, 9, shellDeep);
      drawElemShellFlecks(12, 24 + bY, 16);

      // Càng kẹp nặng buông xõa xuống đất bên phải
      drawVRect(ctx, 29, 29, 7, 4, shellTones, { far: true });
      drawVRect(ctx, 34, 27, 10, 8, shellTones);
      px(ctx, 41, 30, 3, 2, shellDeep);

      // Cụm mắt tắt dịu
      px(ctx, 29, 27, 3, 1, '#12141c');
      return;
    }

    // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
    if (dir === 'down') {
      const bobY = Math.round(breathY * 0.8);
      const atkPush = Math.round(str * 3.5 - ant * 1.5 - rec * 0.8);
      const pinch = (isBlink || (isAtk && str > 0.25)) ? 1 : 0;
      const gOff = Math.round(glanceX * 1.0);

      // 3 cặp chân nhện xòe hai bên bước luân phiên vòng cung
      const pairSteps = [l0.y, l2.y, l4.y];
      for (let i = 0; i < 3; i++) {
        const ly = 24 + i * 4 + bobY;
        const stepL = Math.round(pairSteps[i] || 0);
        const stepR = -stepL;
        drawVRect(ctx, 7, ly + stepL, 7, 3, shellTones, { far: true });
        px(ctx, 5, ly + 2 + stepL, 3, 4, shellDeep);
        drawVRect(ctx, 34, ly + stepR, 7, 3, shellTones, { far: true });
        px(ctx, 40, ly + 2 + stepR, 3, 4, shellDeep);
      }

      // Thân giáp phân đốt cứng cáp 3 sắc độ thể tích
      drawVRect(ctx, 14, 19 + bobY, 20, 16, shellTones);
      px(ctx, 15, 23 + bobY, 18, 2, shellDeep);
      px(ctx, 15, 28 + bobY, 18, 2, shellDeep);
      drawElemShellFlecks(16, 20 + bobY, 16);

      // CẶP CÀNG KẸP KHỔNG LỒ (+15% điểm nhấn) vươn phía trước hai bên
      const clawY = 30 + bobY + atkPush;
      // Càng trái
      drawVRect(ctx, 6, 26 + bobY, 9, 5, shellTones, { far: true });
      drawVRect(ctx, 4, clawY, 11, 10, shellTones);
      px(ctx, 9 - pinch, clawY + 7, 3, 4, shellDeep);
      px(ctx, 5, clawY + 8, 4, 3, venomD);
      // Càng phải
      drawVRect(ctx, 33, 26 + bobY, 9, 5, shellTones, { far: true });
      drawVRect(ctx, 33, clawY, 11, 10, shellTones);
      px(ctx, 36 + pinch, clawY + 7, 3, 4, shellDeep);
      px(ctx, 39, clawY + 8, 4, 3, venomD);

      // Cụm mắt bò cạp xanh dạ quang + đốm sáng phản quang 1px
      if (isBlink) {
        px(ctx, 18 + gOff, 30 + bobY, 3, 1, venomD);
        px(ctx, 27 + gOff, 30 + bobY, 3, 1, venomD);
      } else {
        px(ctx, 18 + gOff, 29 + bobY, 3, 2, venomBase);
        px(ctx, 18 + gOff, 29 + bobY, 1, 1, '#ffffff');
        px(ctx, 27 + gOff, 29 + bobY, 3, 2, venomBase);
        px(ctx, 29 + gOff, 29 + bobY, 1, 1, '#ffffff');
      }
      px(ctx, 22, 31 + bobY, 4, 2, shellDeep); // Kìm miệng

      // ĐUÔI ĐỘC CONG VỒNG CAO TRÊN LƯNG 4 ĐỐT (+15% điểm nhấn — chích mạnh xuống khi Strike!)
      const tailDrop = Math.round(str * 8.5 - ant * 2.5 - rec * 1.2);
      const sway1 = Math.round(t1.dx * 0.9);
      const sway3 = Math.round(t3.dx * 1.3);
      drawVRect(ctx, 20 + sway1, 10 + bobY + Math.round(tailDrop * 0.4), 8, 10, shellTones);
      px(ctx, 21 + sway1, 13 + bobY + Math.round(tailDrop * 0.4), 6, 2, shellDeep);
      // Bầu nọc độc xanh dạ quang + kim chích đen
      drawVEllipse(ctx, 24 + sway3, 9 + bobY + tailDrop, 5, 4, venomTones);
      px(ctx, 22 + sway3, 7 + bobY + tailDrop, 4, 3, venomL);
      px(ctx, 22 + sway3, 12 + bobY + tailDrop, 4, 4, stinger);
      if (isAtk && str > 0.28) {
        px(ctx, 17 + sway3, 15 + bobY + tailDrop, 2, 3, venomL);
        px(ctx, 29 + sway3, 15 + bobY + tailDrop, 2, 3, venomL);
      }
      return;
    }

    // ========= 3. HƯỚNG LƯNG (UP) =========
    if (dir === 'up') {
      const bobY = Math.round(breathY * 0.8);
      const pairSteps = [l0.y, l2.y, l4.y];

      // 3 cặp chân nhện xòe hai bên
      for (let i = 0; i < 3; i++) {
        const ly = 21 + i * 4 + bobY;
        const stepL = Math.round(pairSteps[i] || 0);
        const stepR = -stepL;
        drawVRect(ctx, 7, ly + stepL, 7, 3, shellTones, { far: true });
        px(ctx, 5, ly + 2 + stepL, 3, 4, shellDeep);
        drawVRect(ctx, 34, ly + stepR, 7, 3, shellTones, { far: true });
        px(ctx, 40, ly + 2 + stepR, 3, 4, shellDeep);
      }

      // Cặp càng lớn nhô lên phía trước (trên màn hình)
      const clawUp = Math.round(-str * 3.5 + ant * 1.5);
      drawVRect(ctx, 6, 11 + bobY + clawUp, 10, 10, shellTones);
      drawVRect(ctx, 32, 11 + bobY + clawUp, 10, 10, shellTones);

      // Mai giáp phân đốt sau 3 sắc độ thể tích
      drawVRect(ctx, 14, 17 + bobY, 20, 17, shellTones);
      px(ctx, 15, 22 + bobY, 18, 2, shellDeep);
      px(ctx, 15, 27 + bobY, 18, 2, shellDeep);
      drawElemShellFlecks(16, 18 + bobY, 16);

      // Đuôi đốt vồng lên từ phần đuôi phía dưới (chích vút lên khi Strike!)
      const tailUp = Math.round(-str * 6.5 + ant * 2.2 + rec * 1.0);
      const sway1 = Math.round(t1.dx * 0.8);
      const sway3 = Math.round(t3.dx * 1.2);
      drawVRect(ctx, 20 + sway1, 28 + bobY + Math.round(tailUp * 0.4), 8, 12, shellTones);
      px(ctx, 21 + sway1, 33 + bobY + Math.round(tailUp * 0.4), 6, 2, shellDeep);
      // Bầu nọc độc phát sáng ở đỉnh đuôi
      drawVEllipse(ctx, 24 + sway3, 20 + bobY + tailUp, 5, 4, venomTones);
      px(ctx, 22 + sway3, 18 + bobY + tailUp, 4, 3, venomL);
      px(ctx, 22 + sway3, 14 + bobY + tailUp, 4, 4, stinger);
      return;
    }

    // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }

    const bobY = Math.round(breathY * 0.8);
    // Đòn Chích Độc 3 pha: Anticipation (kéo căng đuôi về sau) -> Strike (quất vút kim chích về trước) -> Recoil
    const atkX = Math.round(str * 4.2 - ant * 1.8 - rec * 1.0);
    const stX = Math.round(str * 14.0 - ant * 3.8 - rec * 2.0 + t3.dx * 0.9);
    const stY = Math.round(str * 4.5 - ant * 2.5 + rec * 0.8 + t3.dy * 0.8);

    // 4.1 HÀNG CHÂN PHÍA XA (tối hơn 20% bằng far: true — bước luân phiên vòng cung!)
    const f1x = Math.round(14 + l0.x * 0.8);
    const f2x = Math.round(21 + l2.x * 0.8);
    const f3x = Math.round(28 + l4.x * 0.8);
    drawVRect(ctx, f1x, 32 + bobY + Math.round(l0.y * 0.6), 4, 8, shellTones, { far: true, noRim: true });
    drawVRect(ctx, f2x, 32 + bobY + Math.round(l2.y * 0.6), 4, 8, shellTones, { far: true, noRim: true });
    drawVRect(ctx, f3x, 32 + bobY + Math.round(l4.y * 0.6), 4, 8, shellTones, { far: true, noRim: true });

    // 4.2 CÀNG KẸP PHÍA XA (tối hơn 20% tách chiều sâu 2.5D)
    drawVRect(ctx, 31 + atkX, 21 + bobY, 10, 7, shellTones, { far: true });

    // 4.3 THÂN MAI GIÁP PHÂN ĐỐT ĐẶC TRƯNG 3 SẮC ĐỘ THỂ TÍCH
    drawVRect(ctx, 11, 22 + bobY, 21, 12, shellTones);
    px(ctx, 15, 22 + bobY, 2, 10, shellDeep);
    px(ctx, 20, 22 + bobY, 2, 10, shellDeep);
    px(ctx, 25, 22 + bobY, 2, 10, shellDeep);
    drawElemShellFlecks(13, 22 + bobY, 16);

    // 4.4 4 CHÂN NHỆN PHÍA GẦN BƯỚC LUÂN PHIÊN SẮC NÉT
    const nearLegs = [
      { bx: 12, m: l1 },
      { bx: 18, m: l3 },
      { bx: 24, m: l5 },
      { bx: 29, m: l0 }
    ];
    for (let i = 0; i < nearLegs.length; i++) {
      const nl = nearLegs[i];
      const lx = Math.round(nl.bx + nl.m.x * 0.85);
      const ly = Math.round(30 + bobY + nl.m.y * 0.7);
      drawVRect(ctx, lx, ly, 4, 9, shellTones, i === 0 || i === 3 ? { deepUnder: true } : undefined);
      px(ctx, lx - (i < 3 ? 1 : 0), ly + 8, 3, 3, shellDeep);
    }

    // 4.5 ĐUÔI ĐỘC 4 ĐỐT CONG VỒNG HÌNH CHỮ C (+15% điểm nhấn — quất thẳng về trước khi Strike!)
    const t0y = Math.round(t0.dy * 0.45);
    const t1y = Math.round(t1.dy * 0.75);
    const t2y = Math.round(t2.dy * 0.95);
    // Gốc đuôi cong lên bên trái
    drawVRect(ctx, 5, 19 + bobY + t0y, 8, 7, shellTones, { deepUnder: true });
    drawVRect(ctx, 4, 12 + bobY + t1y, 6, 9, shellTones);
    // Vòng cung trên lưng
    drawVRect(ctx, 7, 7 + bobY + t2y, Math.max(9, Math.round(12 + stX * 0.5)), 6, shellTones);
    px(ctx, 12, 7 + bobY + t2y, 2, 5, shellDeep);
    // Bầu nọc độc xanh dạ quang + kim chích cong sắc
    const bx = Math.min(35, 17 + stX);
    const by = 6 + bobY + stY;
    drawVEllipse(ctx, bx + 4, by + 3, 5, 4, venomTones);
    px(ctx, bx + 2, by + 1, 5, 4, venomL);
    px(ctx, bx + 8, by + 3, 5, 3, stinger);
    px(ctx, bx + 11, by + 5, 3, 3, stinger);
    if (isAtk && str > 0.28) {
      px(ctx, Math.min(45, bx + 15), by + 7, 3, 3, venomL);
      px(ctx, Math.min(46, bx + 17), by + 10, 2, 2, venomBase);
    }

    // 4.6 MẮT BÒ CẠP XANH DẠ QUANG + ĐỐM SÁNG PHẢN QUANG 1PX
    if (isBlink) {
      px(ctx, 29, 26 + bobY, 3, 1, venomD);
    } else {
      px(ctx, 29, 25 + bobY, 3, 2, venomBase);
      px(ctx, 29, 25 + bobY, 1, 1, '#ffffff');
    }

    // 4.7 CÀNG KẸP PHÍA GẦN KHỔNG LỒ (+15% điểm nhấn — mở rộng khi Strike!)
    const clawX = 30 + atkX + Math.round(glanceX * 0.6);
    const clawY = 23 + bobY;
    drawVRect(ctx, 28, 26 + bobY, 5, 5, shellTones, { deepUnder: true });
    drawVRect(ctx, clawX, clawY, 13, 10, shellTones);
    if (isAtk && str > 0.22) {
      drawVRect(ctx, clawX + 9, clawY - 1, 6, 4, shellTones);
      drawVRect(ctx, clawX + 9, clawY + 8, 6, 4, shellTones, { deepUnder: true });
      px(ctx, clawX + 10, clawY + 3, 4, 4, venomD);
    } else {
      drawVRect(ctx, clawX + 10, clawY + 2, 4, 3, shellTones);
      drawVRect(ctx, clawX + 10, clawY + 6, 4, 3, shellTones, { deepUnder: true });
      px(ctx, clawX + 11, clawY + 5, 3, 1, shellDeep);
    }
  }

  /**
   * Tổng hợp Offscreen 1px Crisp Outline + HitFlash + Corpse Darken (0% shadowBlur, 0 getImageData!)
   */
  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = pal.outline || '#0b0d12';
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.globalCompositeOperation = 'source-over';
    LIVE_OUT_CTX.globalAlpha = 1;
    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    if (tf.isCorpse || fAlpha > 0) {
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

  const EMPEROR_SCORP_MODEL = {
    id: 'emperor_scorp',
    name: 'Bò Cạp Đế Vương',
    habitat: 'land',
    weightClass: 'medium',
    limbCount: 6,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: 62,
    displayH: 62,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 2 to rộng, dễ chạm chọn & ghim Ống nhòm)
    touchRadius: 40,

    // Tỷ lệ cắt Z-Order 4 hướng (down: cặp càng đè mũi yên; up: đuôi độc đè lưng người cưỡi)
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.48,

    // Điểm neo chuẩn 4 hướng (giữ khớp 100% v1.8.9 + khóa cứng spineAnchor)
    headAnchor: {
      down:  { x: 0,   y: -26 },
      up:    { x: 0,   y: -28 },
      left:  { x: -13, y: -26 },
      right: { x: 13,  y: -26 }
    },
    spineAnchor: {
      down:  { x: 0,  y: -17 },
      up:    { x: 0,  y: -17 },
      left:  { x: 0,  y: -17 },
      right: { x: 0,  y: -17 }
    },
    saddleAnchor: {
      down:  { x: 0,  y: -17 },
      up:    { x: 0,  y: -17 },
      left:  { x: 0,  y: -17 },
      right: { x: 0,  y: -17 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -14 },
      up:    { x: 0,   y: -24 },
      left:  { x: -20, y: -16 },
      right: { x: 20,  y: -16 }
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
      const shift = isWalkA ? 2.5 : isWalkB ? -2.5 : 0;

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -1 : 0,
        glanceX: 0,
        tail0: { dx: 0, dy: 0 },
        tail1: { dx: 0, dy: isBlink ? 0.5 : 0 },
        tail2: { dx: 0, dy: isBlink ? 0.8 : 0 },
        tail3: { dx: isBlink ? 0.8 : 0, dy: isBlink ? 1.0 : 0 },
        limbs: [
          { x: -shift, y: isWalkA ? -2 : 0 },
          { x: shift,  y: isWalkB ? -2 : 0 },
          { x: shift,  y: isWalkB ? -2 : 0 },
          { x: -shift, y: isWalkA ? -2 : 0 },
          { x: -shift, y: isWalkA ? -2 : 0 },
          { x: shift,  y: isWalkB ? -2 : 0 }
        ]
      };
      renderScorpPose(ctx, dir, pose, pal, shading);
    },

    /**
     * Render sống động 120-240FPS+ với 6 chân nhện luân phiên, đuôi độc 4 đốt & chích 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlpha) {
      const org = tf.organic || {};
      const limbs = (org.gait && org.gait.limbs) || [];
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
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || { dx: 0, dy: 0 },
        tail2: tailSegs[2] || { dx: 0, dy: 0 },
        tail3: tailSegs[3] || { dx: 0, dy: 0 },
        limbs
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderScorpPose(LIVE_CELL_CTX, tf.dir, pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  window.CUSTOM_CREATURE_MODELS[EMPEROR_SCORP_MODEL.id] = EMPEROR_SCORP_MODEL;
})();



