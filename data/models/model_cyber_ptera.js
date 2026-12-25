/**
 * Đường dẫn lưu file: data/models/model_cyber_ptera.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #42 (Hệ Không — Tiêm Kích Dực Long Cyber-Pteranodon)
 * Loài: Cyber-Pteranodon (id: 'cyber_ptera') — Hệ Không | SizeTier 2 | Tier Mecha | Hack EMP | Tiêm Kích Bắn Pháo Railgun
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 104x64 -> 126x78px đúng sải cánh rộng tiêm kích dực long (SPD 170, HP 500, ATK 46):
 *   đôi cánh khung thép cong 3 khớp (vai -> khuỷu -> mũi cánh) xếp lớp màng năng lượng hologram xanh băng (#5be0ff)
 *   và các lá cánh khí động học sắc nét, thân tiêm kích giáp thép xanh xám (#3c5675) đổ bóng 4 sắc độ thể tích,
 *   cặp ống động cơ phản lực sau đuôi, mào radar vút ngược gắn đèn khóa mục tiêu đỏ (#ff4763), kính visor chiến đấu
 *   và mỏ pháo điện từ (railgun beak) tách 2 thanh ray; 0% khối hộp chữ nhật thô.
 * - Góc ngang (left/right): cánh phía xa, ống phản lực xa & vuốt hạ cánh xa tối hơn 21% (0.79x) lệch pha 5px tạo
 *   chiều sâu 2.5D; đáy vuốt hạ cánh chạm chuẩn đáy khung (maxY = 62 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Bắn Pháo Laser Railgun 3 pha (Anticipation: bật đèn khóa mục tiêu đỏ & tách 2 thanh ray tụ năng lượng ->
 *   Strike: giật lùi nhẹ, bùng lửa phản lực & lóe chớp laser trắng-lam ngay đầu nòng muzzleAnchor -> Recoil),
 *   chuẩn hóa 4 hướng headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor.
 * - Hỗ trợ đầy đủ Mini-Ptera dễ thương (isBaby: thân tròn bầu, cánh hologram nhỏ xinh, mắt visor to 2 đốm sáng, đèn má hồng),
 *   phân biệt đực/cái (M: mào radar dài sắc cạnh hơn, F: mào gọn thanh thoát), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO sập nguồn EMP.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 104;
  const CELL_H = 64;
  const DISPLAY_W = 126;
  const DISPLAY_H = 78;

  // Scratch Offscreen Canvas tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const LIVE_CELL = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  const LIVE_MASK = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  const LIVE_OUT = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  let LIVE_CELL_CTX = null;
  let LIVE_MASK_CTX = null;
  let LIVE_OUT_CTX = null;

  if (LIVE_CELL && LIVE_MASK && LIVE_OUT) {
    LIVE_CELL.width = CELL_W; LIVE_CELL.height = CELL_H;
    LIVE_MASK.width = CELL_W; LIVE_MASK.height = CELL_H;
    LIVE_OUT.width = CELL_W;  LIVE_OUT.height = CELL_H;
    LIVE_CELL_CTX = LIVE_CELL.getContext('2d');
    LIVE_MASK_CTX = LIVE_MASK.getContext('2d');
    LIVE_OUT_CTX = LIVE_OUT.getContext('2d');
    if (LIVE_CELL_CTX) LIVE_CELL_CTX.imageSmoothingEnabled = false;
    if (LIVE_MASK_CTX) LIVE_MASK_CTX.imageSmoothingEnabled = false;
    if (LIVE_OUT_CTX) LIVE_OUT_CTX.imageSmoothingEnabled = false;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  // Giữ toàn bộ pixel vẽ bên trong biên an toàn [1..CELL_W-2] x [1..CELL_H-2]
  function px(ctx, x, y, w, h, color) {
    let rx = Math.round(x);
    let ry = Math.round(y);
    let rw = Math.round(w);
    let rh = Math.round(h);
    if (rw <= 0 || rh <= 0) return;
    if (rx < 1) { rw -= (1 - rx); rx = 1; }
    if (ry < 1) { rh -= (1 - ry); ry = 1; }
    if (rx + rw > CELL_W - 1) rw = (CELL_W - 1) - rx;
    if (ry + rh > CELL_H - 1) rh = (CELL_H - 1) - ry;
    if (rw <= 0 || rh <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(rx, ry, rw, rh);
  }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 60, g: 86, b: 117 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 60, g: 86, b: 117 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    const cr = clamp(Math.round(r), 0, 255);
    const cg = clamp(Math.round(g), 0, 255);
    const cb = clamp(Math.round(b), 0, 255);
    return '#' + ((1 << 24) | (cr << 16) | (cg << 8) | cb).toString(16).slice(1);
  }

  function scaleColor(hex, factor) {
    const c = hexToRgb(hex);
    return rgbToHex(c.r * factor, c.g * factor, c.b * factor);
  }

  function mixColor(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const k = clamp(t, 0, 1);
    return rgbToHex(
      a.r + (b.r - a.r) * k,
      a.g + (b.g - a.g) * k,
      a.b + (b.b - a.b) * k
    );
  }

  function buildPalette(pal) {
    const p = pal || {};
    const base = p.base || p.body || '#3c5675';
    const rim = p.rimHighlight || p.light || mixColor(base, '#d2e8ff', 0.45);
    const mid = p.midShadow || p.dark || scaleColor(base, 0.72);
    const deep = p.deep || scaleColor(base, 0.46);
    const steel = mixColor(base, '#eef6ff', 0.62);
    const steelDark = scaleColor(steel, 0.68);
    const belly = p.belly || mixColor(base, '#a8c4e0', 0.36);
    const bellyDark = scaleColor(belly, 0.74);

    // Màng cánh hologram & tia railgun (tự đổi theo nguyên tố)
    const elemId = p.elemId || p.element || null;
    let neon = p.accent || '#5be0ff';
    let neonCore = '#ecfcff';
    let neonMid = '#1f9cc7';
    let neonDark = '#0f4f6e';

    if (elemId === 'fire') {
      neon = '#ff8b3d';
      neonCore = '#fff0d6';
      neonMid = '#d64c18';
      neonDark = '#782208';
    } else if (elemId === 'ice') {
      neon = '#8ef8ff';
      neonCore = '#f2ffff';
      neonMid = '#2db0d6';
      neonDark = '#135c7a';
    } else if (elemId === 'electric' || elemId === 'lightning') {
      neon = '#ffe94d';
      neonCore = '#ffffff';
      neonMid = '#cfb000';
      neonDark = '#6e5c00';
    } else if (elemId === 'poison' || elemId === 'shadow') {
      neon = '#cf7aff';
      neonCore = '#f8eaff';
      neonMid = '#8538bf';
      neonDark = '#44146b';
    }

    return {
      rim,
      base,
      mid,
      deep,
      steel,
      steelDark,
      belly,
      bellyDark,
      joint: '#1d2836',
      radarRed: '#ff4763',
      radarHot: '#ffd0d8',
      farRim: scaleColor(rim, 0.79),
      farBase: scaleColor(base, 0.79),
      farMid: scaleColor(mid, 0.79),
      farDeep: scaleColor(deep, 0.79),
      farSteel: scaleColor(steel, 0.79),
      farNeon: scaleColor(neon, 0.77),
      farNeonMid: scaleColor(neonMid, 0.77),
      farNeonDark: scaleColor(neonDark, 0.77),
      neon,
      neonCore,
      neonMid,
      neonDark,
      deadMetal: '#263240',
      visorBg: '#0f1824',
      cheekPink: '#ff7aa8',
      outline: p.outline || '#0a111a'
    };
  }

  // Vẽ khối oval/elip hữu cơ 4 sắc độ thể tích (0% khối hộp thô)
  function drawOrganicEllipse(ctx, cx, cy, rx, ry, rimC, baseC, midC, deepC) {
    const irx = Math.max(1, Math.round(rx));
    const iry = Math.max(1, Math.round(ry));
    for (let dy = -iry; dy <= iry; dy++) {
      const ny = dy / (iry + 0.35);
      const span = Math.sqrt(Math.max(0, 1 - ny * ny));
      const halfW = Math.round(irx * span);
      if (halfW <= 0) continue;
      const y = cy + dy;
      let col = baseC;
      if (ny < -0.52) col = rimC;
      else if (ny > 0.56) col = deepC;
      else if (ny > 0.18) col = midC;
      px(ctx, cx - halfW, y, halfW * 2, 1, col);
      if (ny >= -0.52 && ny < -0.15 && halfW >= 3) {
        px(ctx, cx - halfW + 1, y, Math.max(1, Math.round(halfW * 0.9)), 1, rimC);
      }
    }
  }

  // Vẽ thanh xương cánh cơ khí nối 2 khớp có độ dày giảm dần
  function drawSparSegment(ctx, x0, y0, x1, y1, thickStart, thickEnd, rimC, baseC, deepC) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const sx = Math.round(x0 + (x1 - x0) * t);
      const sy = Math.round(y0 + (y1 - y0) * t);
      const th = Math.max(1, Math.round(thickStart + (thickEnd - thickStart) * t));
      px(ctx, sx, sy, th, th, baseC);
      if (th >= 2) {
        px(ctx, sx, sy, th, 1, rimC);
        px(ctx, sx, sy + th - 1, th, 1, deepC);
      }
    }
  }

  // Vẽ cánh tiêm kích 3 khớp (vai -> khuỷu -> mũi cánh) xếp lớp màng hologram & lá cánh sắc nét
  function drawArticulatedCyberWing(ctx, p0, p1, p2, p3, trailDrop, colors, isFar, isKO, isBaby) {
    const rimC = isFar ? colors.farRim : colors.rim;
    const baseC = isFar ? colors.farBase : colors.base;
    const deepC = isFar ? colors.farDeep : colors.deep;
    const steelC = isFar ? colors.farSteel : colors.steel;
    const holoC = isFar ? colors.farNeon : colors.neon;
    const holoMidC = isFar ? colors.farNeonMid : colors.neonMid;
    const holoDarkC = isFar ? colors.farNeonDark : colors.neonDark;
    const hotC = isFar ? colors.farNeon : colors.neonCore;

    // 1. Màng năng lượng hologram xếp lớp lông khí động học (tắt hoàn toàn khi KO sập nguồn EMP)
    if (!isKO) {
      const bladeCount = isBaby ? 5 : 8;
      // Nối đường viền trước qua 3 đoạn p0->p1->p2->p3
      for (let b = 0; b < bladeCount; b++) {
        const t = (b + 0.5) / bladeCount;
        let lx, ly;
        if (t < 0.35) {
          const k = t / 0.35;
          lx = p0.x + (p1.x - p0.x) * k;
          ly = p0.y + (p1.y - p0.y) * k;
        } else if (t < 0.72) {
          const k = (t - 0.35) / 0.37;
          lx = p1.x + (p2.x - p1.x) * k;
          ly = p1.y + (p2.y - p1.y) * k;
        } else {
          const k = (t - 0.72) / 0.28;
          lx = p2.x + (p3.x - p2.x) * k;
          ly = p2.y + (p3.y - p2.y) * k;
        }

        // Độ dài lá cánh năng lượng cong thon dần về mũi cánh
        const bell = Math.sin(t * Math.PI);
        const bladeLen = Math.max(3, Math.round(trailDrop * (0.45 + 0.65 * bell)));
        const bladeW = isBaby ? 2 : (t > 0.75 ? 2 : 3);
        const dirY = trailDrop >= 0 ? 1 : -1;

        for (let d = 1; d <= bladeLen; d++) {
          const dt = d / bladeLen;
          const bx = Math.round(lx + (b >= bladeCount - 2 ? 1 : 0) * dt);
          const by = Math.round(ly + d * dirY);
          const col = dt < 0.25 ? hotC : (dt < 0.7 ? holoC : (d === bladeLen ? holoDarkC : holoMidC));
          const w = dt > 0.78 ? Math.max(1, bladeW - 1) : bladeW;
          px(ctx, bx, by, w, 1, col);
        }
      }
    }

    // 2. Khung xương cánh thép 3 khớp sắc nét
    drawSparSegment(ctx, p0.x, p0.y, p1.x, p1.y, isBaby ? 2 : 3, 2, rimC, baseC, deepC);
    drawSparSegment(ctx, p1.x, p1.y, p2.x, p2.y, 2, 2, steelC, baseC, deepC);
    drawSparSegment(ctx, p2.x, p2.y, p3.x, p3.y, 2, 1, steelC, rimC, deepC);

    // Chốt khớp servo phát sáng tại 3 khớp vai - khuỷu - cổ cánh
    const pinC = isKO ? colors.deadMetal : hotC;
    px(ctx, p0.x - 1, p0.y - 1, 2, 2, colors.joint);
    px(ctx, p1.x - 1, p1.y - 1, 3, 3, colors.joint);
    px(ctx, p1.x, p1.y, 1, 1, pinC);
    px(ctx, p2.x - 1, p2.y - 1, 2, 2, colors.joint);
    px(ctx, p2.x, p2.y, 1, 1, pinC);
  }

  // Vẽ vuốt hạ cánh cơ khí chạm sát GROUND_Y = 62 ở idle_a (footGap = 0)
  function drawLandingTalon(ctx, hipX, hipY, footX, groundY, isFar, colors, isBaby) {
    const baseC = isFar ? colors.farBase : colors.base;
    const midC = isFar ? colors.farMid : colors.mid;
    const deepC = isFar ? colors.farDeep : colors.deep;
    const steelC = isFar ? colors.farSteel : colors.steel;

    const kneeX = Math.round((hipX + footX) * 0.5 + 1);
    const kneeY = Math.round((hipY + groundY) * 0.5);
    drawSparSegment(ctx, hipX, hipY, kneeX, kneeY, isBaby ? 2 : 3, 2, baseC, midC, deepC);
    drawSparSegment(ctx, kneeX, kneeY, footX, groundY - 1, 2, 2, steelC, midC, deepC);

    // 3 móng hạ cánh chạm phẳng y = groundY
    px(ctx, footX - 2, groundY - 1, 5, 1, midC);
    px(ctx, footX - 3, groundY, 2, 1, steelC);
    px(ctx, footX, groundY, 2, 1, steelC);
    px(ctx, footX + 2, groundY, 2, 1, deepC);
  }

  // ==================== GÓC NGANG (LEFT / RIGHT) ====================
  function renderSide(ctx, facingRight, pose, colors) {
    ctx.save();
    if (facingRight) {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }
    // Hệ tọa độ chuẩn hóa: mỏ railgun hướng TRÁI (x nhỏ), phản lực đuôi hướng PHẢI (x lớn)
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const isBlink = !!pose.isBlink;
    const wingPhase = isKO ? 0.65 : clamp(pose.wingPhase || 0, -1, 1);
    const breathY = isKO ? 0 : Math.round(clamp(pose.breathY || 0, -2, 2));
    const glanceX = isKO ? 0 : Math.round(clamp(pose.glanceX || 0, -2, 2));
    const glanceY = isKO ? 0 : Math.round(clamp(pose.glanceY || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const recoil = clamp(pose.recoil || 0, 0, 1);
    const isCharging = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;

    const GROUND_Y = CELL_H - 2; // 62 -> footGap = 0
    const bodyShiftX = Math.round(strike * 3 - anti * 1 + recoil * 1);
    const bodyY = (isKO ? 49 : (37 + breathY + Math.round(wingPhase * 2)));
    const torsoCx = 52 + bodyShiftX;
    const torsoRx = isBaby ? 11 : 14;
    const torsoRy = isBaby ? 7 : 8;

    // 1. CÁNH PHÍA XA 3 KHỚP (tối hơn 21%, lệch +5px sang phải & lên nhẹ, vẽ sau thân)
    const farSpan = isBaby ? 20 : 30;
    const farStroke = Math.round(wingPhase * (isBaby ? 10 : 15));
    const fp0 = { x: torsoCx + 2, y: bodyY - 4 };
    const fp1 = { x: torsoCx + 9, y: bodyY - 12 + Math.round(farStroke * 0.55) };
    const fp2 = { x: torsoCx + 18, y: bodyY - 18 + Math.round(farStroke * 0.85) };
    const fp3 = { x: Math.min(CELL_W - 4, torsoCx + 4 + farSpan), y: bodyY - 14 + farStroke };
    drawArticulatedCyberWing(ctx, fp0, fp1, fp2, fp3, isBaby ? 9 : 13, colors, true, isKO, isBaby);

    // 2. VUỐT HẠ CÁNH PHÍA XA (tối hơn 21%, lệch +5px)
    const talonY = isKO ? GROUND_Y : (GROUND_Y - (Math.abs(wingPhase) > 0.35 ? 2 : 0));
    if (!isKO) {
      drawLandingTalon(ctx, torsoCx + 5, bodyY + 5, torsoCx + 8, talonY, true, colors, isBaby);
    }

    // 3. ĐUÔI PHẢN LỰC KÉP (ống xa tối hơn 21%, ống gần sáng + tia lửa đẩy xanh-trắng)
    const tailX = torsoCx + torsoRx - 1;
    const tailY = bodyY + 1;
    // Ống phản lực xa
    px(ctx, tailX + 2, tailY - 4, 8, 4, colors.farMid);
    px(ctx, tailX + 9, tailY - 4, 2, 4, colors.joint);
    // Ống phản lực gần
    drawOrganicEllipse(ctx, tailX + 4, tailY, 6, 3, colors.rim, colors.base, colors.mid, colors.deep);
    px(ctx, tailX + 9, tailY - 2, 3, 5, colors.joint);
    px(ctx, tailX + 9, tailY - 2, 1, 5, colors.steel);

    if (!isKO) {
      const jetLen = (strike > 0.2 ? 12 : 7) + (breathY > 0 ? 1 : 0);
      // Lửa phản lực ống xa
      px(ctx, tailX + 11, tailY - 3, Math.max(3, jetLen - 2), 2, colors.farNeon);
      // Lửa phản lực ống gần phân lớp lõi trắng-lam
      px(ctx, tailX + 12, tailY - 1, jetLen, 3, colors.neon);
      px(ctx, tailX + 12, tailY, Math.max(2, jetLen - 3), 1, colors.neonCore);
    }

    // 4. THÂN TIÊM KÍCH ĐỔ BÓNG 4 SẮC ĐỘ THỂ TÍCH
    drawOrganicEllipse(ctx, torsoCx, bodyY, torsoRx, torsoRy, colors.rim, colors.base, colors.mid, colors.deep);
    // Giáp ức khí động học sáng nhẹ
    drawOrganicEllipse(ctx, torsoCx - 2, bodyY + torsoRy - 3, Math.round(torsoRx * 0.68), 3, colors.belly, colors.belly, colors.bellyDark, colors.deep);
    // Kính buồng lái / điểm neo yên trên lưng
    px(ctx, torsoCx - 4, bodyY - torsoRy + 1, 8, 3, colors.joint);
    px(ctx, torsoCx - 3, bodyY - torsoRy + 2, 6, 1, isKO ? colors.deadMetal : colors.neon);
    // Khe tản nhiệt hông
    px(ctx, torsoCx + 2, bodyY - 1, 5, 2, colors.deep);
    if (!isKO) px(ctx, torsoCx + 3, bodyY - 1, 3, 1, colors.neonMid);

    // 5. VUỐT HẠ CÁNH PHÍA GẦN (chạm chuẩn GROUND_Y = 62 ở idle_a -> footGap = 0)
    if (!isKO) {
      drawLandingTalon(ctx, torsoCx - 1, bodyY + 5, torsoCx + 1, talonY, false, colors, isBaby);
    } else {
      // Sập nguồn EMP nằm sát đất
      drawOrganicEllipse(ctx, torsoCx - 2, GROUND_Y - 1, 8, 2, colors.rim, colors.base, colors.mid, colors.deep);
      px(ctx, torsoCx - 6, GROUND_Y, 12, 1, colors.steelDark);
    }

    // 6. CỔ KHÍ ĐỘNG HỌC, ĐẦU MÀO RADAR & MỎ PHÁO RAILGUN
    const headX = (isBaby ? 31 : 27) + bodyShiftX + glanceX;
    const headY = (isKO ? 48 : (32 + breathY + glanceY));

    // Cổ cong nối từ ngực lên đầu
    drawSparSegment(ctx, torsoCx - torsoRx + 2, bodyY - 1, headX + 5, headY + 1, isBaby ? 5 : 6, 4, colors.rim, colors.base, colors.deep);

    // Mào radar vút ngược phía sau đầu (Đực dài & sắc hơn Cái)
    const crestLen = isBaby ? 9 : (isMale ? 17 : 13);
    drawSparSegment(ctx, headX + 1, headY - 3, headX + crestLen, headY - (isBaby ? 7 : 11), 3, 1, colors.steel, colors.base, colors.deep);
    // Đèn khóa mục tiêu đỏ cuối mào radar
    if (!isKO) {
      px(ctx, headX + crestLen - 1, headY - (isBaby ? 8 : 12), 2, 2, isCharging ? colors.radarHot : colors.radarRed);
    }

    // Hộp sọ chiến đấu
    const headRx = isBaby ? 8 : 7;
    const headRy = isBaby ? 6 : 5;
    drawOrganicEllipse(ctx, headX, headY, headRx, headRy, colors.rim, colors.base, colors.mid, colors.deep);

    // Mỏ pháo điện từ Railgun (tách 2 thanh ray tụ năng lượng khi anticipation/strike)
    const beakLen = isBaby ? 10 : 17;
    const railGap = isCharging ? 2 : 1;
    // Thanh ray trên
    drawSparSegment(ctx, headX - 5, headY - 2, headX - 5 - beakLen, headY - railGap, 3, 1, colors.steel, colors.base, colors.deep);
    // Thanh ray dưới
    drawSparSegment(ctx, headX - 5, headY + 2, headX - 5 - beakLen + 2, headY + railGap + 1, 2, 1, colors.mid, colors.deep, colors.joint);
    // Lõi dẫn năng lượng giữa 2 thanh ray
    if (!isKO) {
      const railCol = isCharging ? colors.neonCore : colors.neon;
      px(ctx, headX - 5 - beakLen + 3, headY, beakLen - 3, 1, railCol);
    }
    // Chớp laser trắng-lam ngay đầu nòng muzzleAnchor khi bắn (Strike)
    if (strike > 0.25 && !isKO) {
      const mx = headX - 5 - beakLen;
      px(ctx, mx - 5, headY - 2, 6, 5, colors.neon);
      px(ctx, mx - 7, headY - 1, 8, 3, colors.neonCore);
      px(ctx, mx - 3, headY - 4, 2, 9, colors.neonCore);
    }

    // Mắt / Kính Visor (Baby dễ thương 2 đốm sáng + má hồng vs Adult chiến đấu)
    if (isBaby) {
      px(ctx, headX - 4, headY - 2, 5, 5, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 4, headY, 5, 1, colors.neon);
        } else {
          px(ctx, headX - 3, headY - 1, 3, 3, colors.neon);
          px(ctx, headX - 3, headY - 1, 2, 2, '#ffffff');
          px(ctx, headX, headY + 1, 1, 1, '#ffffff');
        }
        px(ctx, headX - 1, headY + 2, 3, 2, colors.cheekPink);
      }
    } else {
      px(ctx, headX - 5, headY - 2, 6, 3, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 4, headY - 1, 4, 1, colors.neonCore);
        } else {
          px(ctx, headX - 4, headY - 1, 4, 2, colors.neon);
          px(ctx, headX - 4, headY - 1, 2, 1, colors.neonCore);
          px(ctx, headX - 1, headY, 1, 1, '#ffffff');
        }
      }
    }

    // 7. CÁNH PHÍA GẦN 3 KHỚP (xòe rộng & đập toàn biên độ)
    const nearSpan = isBaby ? 24 : 36;
    const nearStroke = Math.round(wingPhase * (isBaby ? 13 : 20));
    const np0 = { x: torsoCx - 3, y: bodyY - 2 };
    const np1 = { x: torsoCx + 6, y: bodyY - 10 + Math.round(nearStroke * 0.55) };
    const np2 = { x: torsoCx + 18, y: bodyY - 15 + Math.round(nearStroke * 0.88) };
    const np3 = { x: Math.min(CELL_W - 3, torsoCx + nearSpan), y: bodyY - 9 + nearStroke };
    drawArticulatedCyberWing(ctx, np0, np1, np2, np3, isBaby ? 10 : 15, colors, false, isKO, isBaby);

    ctx.restore();
  }

  // ==================== GÓC CHÍNH DIỆN (DOWN) ====================
  function renderDown(ctx, pose, colors) {
    const cx = 52;
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const isBlink = !!pose.isBlink;
    const wingPhase = isKO ? 0.55 : clamp(pose.wingPhase || 0, -1, 1);
    const breathY = isKO ? 0 : Math.round(clamp(pose.breathY || 0, -2, 2));
    const glanceX = isKO ? 0 : Math.round(clamp(pose.glanceX || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const isCharging = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;

    const GROUND_Y = CELL_H - 2; // 62 -> footGap = 0
    const bodyY = isKO ? 47 : (34 + breathY + Math.round(wingPhase * 2));
    const span = isBaby ? 32 : 45;
    const strokeY = Math.round(wingPhase * (isBaby ? 10 : 16));

    // 1. Mào radar vút cao phía trên đầu + đèn đỏ khóa mục tiêu
    const crestH = isBaby ? 8 : (isMale ? 15 : 11);
    px(ctx, cx - 2, bodyY - 10 - crestH, 4, crestH, colors.base);
    px(ctx, cx - 1, bodyY - 10 - crestH, 2, crestH, colors.steel);
    if (!isKO) {
      px(ctx, cx - 1, bodyY - 11 - crestH, 2, 2, isCharging ? colors.radarHot : colors.radarRed);
    }

    // 2. Đôi cánh 3 khớp xòe đối xứng sang 2 bên
    for (let side = -1; side <= 1; side += 2) {
      const p0 = { x: cx + side * 8, y: bodyY - 3 };
      const p1 = { x: cx + side * Math.round(span * 0.42), y: bodyY - 10 + Math.round(strokeY * 0.5) };
      const p2 = { x: cx + side * Math.round(span * 0.78), y: bodyY - 13 + Math.round(strokeY * 0.85) };
      const p3 = { x: cx + side * span, y: bodyY - 6 + strokeY };
      drawArticulatedCyberWing(ctx, p0, p1, p2, p3, isBaby ? 9 : 13, colors, false, isKO, isBaby);
    }

    // 3. Thân tiêm kích mặt trước
    const bodyRx = isBaby ? 10 : 12;
    const bodyRy = isBaby ? 9 : 10;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, cx, bodyY + 3, Math.round(bodyRx * 0.65), 5, colors.belly, colors.belly, colors.bellyDark, colors.deep);
    // Lõi năng lượng ức
    px(ctx, cx - 3, bodyY - 2, 6, 4, colors.joint);
    px(ctx, cx - 2, bodyY - 1, 4, 2, isKO ? colors.deadMetal : colors.neon);

    // 4. Cặp vuốt hạ cánh chạm phẳng GROUND_Y = 62 (footGap = 0)
    const talonY = isKO ? GROUND_Y : (GROUND_Y - (Math.abs(wingPhase) > 0.35 ? 2 : 0));
    if (!isKO) {
      drawLandingTalon(ctx, cx - 6, bodyY + 7, cx - 7, talonY, false, colors, isBaby);
      drawLandingTalon(ctx, cx + 6, bodyY + 7, cx + 7, talonY, false, colors, isBaby);
    } else {
      px(ctx, cx - 10, GROUND_Y - 1, 20, 2, colors.steelDark);
    }

    // 5. Đầu & mỏ pháo Railgun hướng thẳng phía trước (đè lên trước mũi yên)
    const headX = cx + glanceX;
    const headY = bodyY + 4;
    drawOrganicEllipse(ctx, headX, headY, isBaby ? 8 : 7, isBaby ? 6 : 5, colors.rim, colors.base, colors.mid, colors.deep);
    // Mỏ railgun chĩa xuống dưới
    px(ctx, headX - 3, headY + 4, 2, isBaby ? 5 : 8, colors.steel);
    px(ctx, headX + 1, headY + 4, 2, isBaby ? 5 : 8, colors.steel);
    if (!isKO) {
      px(ctx, headX - 1, headY + 4, 2, isBaby ? 5 : 8, isCharging ? colors.neonCore : colors.neon);
    }
    if (strike > 0.25 && !isKO) {
      const my = headY + (isBaby ? 9 : 12);
      px(ctx, headX - 3, my, 6, 4, colors.neon);
      px(ctx, headX - 2, my + 1, 4, 4, colors.neonCore);
    }

    // Mắt / Kính Visor
    if (isBaby) {
      px(ctx, headX - 6, headY - 2, 4, 4, colors.visorBg);
      px(ctx, headX + 2, headY - 2, 4, 4, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 6, headY, 4, 1, colors.neon);
          px(ctx, headX + 2, headY, 4, 1, colors.neon);
        } else {
          px(ctx, headX - 5, headY - 1, 2, 2, '#ffffff');
          px(ctx, headX - 3, headY + 1, 1, 1, '#ffffff');
          px(ctx, headX + 3, headY - 1, 2, 2, '#ffffff');
          px(ctx, headX + 5, headY + 1, 1, 1, '#ffffff');
        }
        px(ctx, headX - 7, headY + 2, 2, 2, colors.cheekPink);
        px(ctx, headX + 5, headY + 2, 2, 2, colors.cheekPink);
      }
    } else {
      px(ctx, headX - 6, headY - 1, 12, 3, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 5, headY, 10, 1, colors.neonCore);
        } else {
          px(ctx, headX - 5, headY - 1, 4, 2, colors.neon);
          px(ctx, headX + 1, headY - 1, 4, 2, colors.neon);
          px(ctx, headX - 5, headY - 1, 2, 1, colors.neonCore);
          px(ctx, headX + 1, headY - 1, 2, 1, colors.neonCore);
        }
      }
    }
  }

  // ==================== GÓC SAU LƯNG (UP) ====================
  function renderUp(ctx, pose, colors) {
    const cx = 52;
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const wingPhase = isKO ? 0.55 : clamp(pose.wingPhase || 0, -1, 1);
    const breathY = isKO ? 0 : Math.round(clamp(pose.breathY || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const isCharging = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;

    const GROUND_Y = CELL_H - 2; // 62 -> footGap = 0
    const bodyY = isKO ? 47 : (33 + breathY + Math.round(wingPhase * 2));
    const span = isBaby ? 32 : 45;
    const strokeY = Math.round(wingPhase * (isBaby ? 10 : 16));

    // 1. Đầu & mỏ railgun hướng lên trên
    const headY = bodyY - 16;
    drawOrganicEllipse(ctx, cx, headY, isBaby ? 6 : 6, 4, colors.rim, colors.base, colors.mid, colors.deep);
    px(ctx, cx - 2, headY - 6, 4, 5, colors.steel);
    if (strike > 0.25 && !isKO) {
      px(ctx, cx - 2, Math.max(2, headY - 10), 4, 5, colors.neonCore);
    }

    // 2. Đôi cánh 3 khớp xòe đối xứng sang 2 bên
    for (let side = -1; side <= 1; side += 2) {
      const p0 = { x: cx + side * 8, y: bodyY - 2 };
      const p1 = { x: cx + side * Math.round(span * 0.42), y: bodyY - 9 + Math.round(strokeY * 0.5) };
      const p2 = { x: cx + side * Math.round(span * 0.78), y: bodyY - 12 + Math.round(strokeY * 0.85) };
      const p3 = { x: cx + side * span, y: bodyY - 5 + strokeY };
      drawArticulatedCyberWing(ctx, p0, p1, p2, p3, isBaby ? 9 : 13, colors, false, isKO, isBaby);
    }

    // 3. Thân tiêm kích mặt lưng + khóa yên buồng lái giữa lưng (y=29, không đội lên đầu)
    const bodyRx = isBaby ? 10 : 12;
    const bodyRy = isBaby ? 9 : 10;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);
    // Mào radar vút ngược phía trên vai
    const crestH = isBaby ? 6 : (isMale ? 10 : 8);
    px(ctx, cx - 2, headY + 2, 4, crestH, colors.steel);
    if (!isKO) {
      px(ctx, cx - 1, headY + 1 + crestH, 2, 2, isCharging ? colors.radarHot : colors.radarRed);
    }
    // Khóa yên buồng lái giữa lưng
    px(ctx, cx - 4, bodyY - 4, 8, 5, colors.joint);
    px(ctx, cx - 3, bodyY - 3, 6, 3, isKO ? colors.deadMetal : colors.neon);

    // 4. Cặp ống phản lực đuôi phun lửa hướng xuống
    px(ctx, cx - 6, bodyY + 6, 4, 6, colors.mid);
    px(ctx, cx + 2, bodyY + 6, 4, 6, colors.mid);
    px(ctx, cx - 6, bodyY + 11, 4, 2, colors.joint);
    px(ctx, cx + 2, bodyY + 11, 4, 2, colors.joint);
    if (!isKO) {
      const fl = strike > 0.2 ? 9 : 6;
      px(ctx, cx - 5, bodyY + 13, 2, fl, colors.neon);
      px(ctx, cx + 3, bodyY + 13, 2, fl, colors.neon);
      px(ctx, cx - 5, bodyY + 13, 2, Math.max(2, fl - 3), colors.neonCore);
      px(ctx, cx + 3, bodyY + 13, 2, Math.max(2, fl - 3), colors.neonCore);
    }

    // 5. Cặp vuốt hạ cánh chạm phẳng GROUND_Y = 62 (footGap = 0)
    const talonY = isKO ? GROUND_Y : (GROUND_Y - (Math.abs(wingPhase) > 0.35 ? 2 : 0));
    if (!isKO) {
      drawLandingTalon(ctx, cx - 7, bodyY + 6, cx - 8, talonY, false, colors, isBaby);
      drawLandingTalon(ctx, cx + 7, bodyY + 6, cx + 8, talonY, false, colors, isBaby);
    } else {
      px(ctx, cx - 10, GROUND_Y - 1, 20, 2, colors.steelDark);
    }
  }

  function renderCyberPteraPose(ctx, dir, pose, pal) {
    const colors = buildPalette(pal);
    const d = dir || 'right';
    if (d === 'down') {
      renderDown(ctx, pose, colors);
    } else if (d === 'up') {
      renderUp(ctx, pose, colors);
    } else {
      renderSide(ctx, d === 'right', pose, colors);
    }
  }

  // Blit kết quả LIVE_CELL lên ctx đích kèm viền pixel 1px & HitFlash (0% shadowBlur)
  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    if (!LIVE_CELL || !LIVE_MASK || !LIVE_OUT || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;
    const outlineColor = (pal && pal.outline) || '#0a111a';

    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = outlineColor;
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    if (fAlpha > 0.01) {
      LIVE_OUT_CTX.save();
      LIVE_OUT_CTX.globalCompositeOperation = 'source-atop';
      LIVE_OUT_CTX.globalAlpha = clamp(fAlpha, 0, 1);
      LIVE_OUT_CTX.fillStyle = '#ffffff';
      LIVE_OUT_CTX.fillRect(0, 0, CELL_W, CELL_H);
      LIVE_OUT_CTX.restore();
    }

    const dw = (tf && tf.displayW) || DISPLAY_W;
    const dh = (tf && tf.displayH) || DISPLAY_H;
    const dx = (tf && typeof tf.drawX === 'number') ? tf.drawX : -dw / 2;
    const dy = (tf && typeof tf.drawY === 'number') ? tf.drawY : (-dh + 12);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, dx, dy, dw, dh);
    ctx.restore();
  }

  function toAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  // Chuẩn hóa 4 hướng: up yên giữa lưng (y=29), down đầu/mỏ railgun đè lên trước mũi yên
  const HEAD_ANCHOR = {
    down:  toAnchor(52, 38),
    up:    toAnchor(52, 17),
    left:  toAnchor(27, 32),
    right: toAnchor(77, 32)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(52, 28),
    up:    toAnchor(52, 29),
    left:  toAnchor(52, 29),
    right: toAnchor(52, 29)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(52, 48),
    up:    toAnchor(52, 11),
    left:  toAnchor(5, 32),
    right: toAnchor(99, 32)
  };

  const CYBER_PTERA_MODEL = {
    id: 'cyber_ptera',
    name: 'Cyber-Pteranodon',
    habitat: 'air',
    weightClass: 'medium',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 47,
    headOverlayRatio: 0.40,
    tailOverlayRatio: 0.30,

    headAnchor: HEAD_ANCHOR,
    spineAnchor: SPINE_ANCHOR,
    saddleAnchor: SPINE_ANCHOR,
    mouthAnchor: MOUTH_ANCHOR,
    muzzleAnchor: MOUTH_ANCHOR,

    drawFrame(ctx, dirOrTf, frameNameOrPal, palArg, shadingArg, extraArg) {
      let dir = 'right';
      let frameName = 'idle_a';
      let pal = palArg;
      let extra = extraArg;

      if (dirOrTf && typeof dirOrTf === 'object') {
        const tf = dirOrTf;
        dir = tf.dir || tf.facing || 'right';
        frameName = tf.frame || tf.state || 'idle_a';
        pal = frameNameOrPal || palArg;
        extra = tf;
      } else {
        dir = dirOrTf || 'right';
        frameName = frameNameOrPal || 'idle_a';
      }

      const isScan = frameName === 'idle_b';
      const isFlapUp = frameName === 'walk_a';
      const isFlapDn = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down' || !!(extra && (extra.isKO || extra.isCorpse)),
        isBlink: isScan,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 0.92 : 0,
        recoil: 0,
        wingPhase: isFlapUp ? -0.9 : (isFlapDn ? 0.9 : 0),
        breathY: isScan ? 1 : 0,
        glanceX: 0,
        glanceY: 0,
        isBaby: !!(extra && (extra.isBaby || extra.isCuteForm || extra.formKey === 'juv')),
        sex: (extra && (extra.sex || extra.gender)) || (pal && pal.sex) || 'N'
      };
      renderCyberPteraPose(ctx, dir, pose, pal);
    },

    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlphaArg) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const gait = org.gait || {};
      const atk = (tf && (tf.attackPhase || tf.atkTf)) || {};
      const fAlpha = (typeof fAlphaArg === 'number') ? fAlphaArg : ((tf && tf.hitFlashAlpha) || 0);

      let wingPhase = 0;
      if (typeof gait.wingStroke === 'number') {
        wingPhase = gait.wingStroke;
      } else if (gait.limbs && gait.limbs[0]) {
        wingPhase = gait.limbs[0].y * 0.7;
      } else if (tf && tf.limbs && tf.limbs[0]) {
        wingPhase = (typeof tf.limbs[0] === 'number' ? tf.limbs[0] : (tf.limbs[0].y || 0)) * 0.7;
      }

      const dir = (tf && (tf.dir || tf.facing)) || 'right';
      const pose = {
        isKO: !!(tf && (tf.isKO || tf.isCorpse)),
        isBlink: !!(org.blink && org.blink.isBlinking),
        isAtk: !!(tf && (tf.isAttacking || tf.isAttack)),
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        wingPhase,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && (tf.sex || tf.gender)) || (pal && pal.sex) || 'N'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderCyberPteraPose(LIVE_CELL_CTX, dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[CYBER_PTERA_MODEL.id] = CYBER_PTERA_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);