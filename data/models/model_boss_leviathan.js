/**
 * Đường dẫn lưu file: data/models/model_boss_leviathan.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #50 (Siêu Boss 5/5 — Hoàn Thiện Trọn Bộ 64/64!)
 * Siêu Boss: Leviathan Kraken (id: 'boss_leviathan') — Thủy Thần Vực Thẳm | Hệ Nước / Nguyên Tố Băng (Lv.95)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Grid chữ nhật 122x88 -> displayW/H = 194x140 (giữ nguyên tỷ lệ pixel vuông 1:1), weightClass 'colossal',
 *   limbCount 6 (6 xúc tu khổng lồ uốn lượn + đôi vây cánh vực thẳm), Pre-baked Sheet 6 frame + drawLive
 *   tái sử dụng hoàn toàn 3 scratch canvas (LIVE_CELL, LIVE_MASK, LIVE_OUT), 0 cấp phát mỗi frame.
 * - Giải phẫu đặc trưng Thủy Thần Kraken:
 *   + Vòm đầu (mantle) đồ sộ 4 tông khối (rimHighlight, base, midShadow, deep) kèm mảng bụng/ống phun nước
 *     countershading sáng lạnh, hoa văn cổ ngữ phát quang sinh học xanh ngọc (#36f5ff) & giáp vảy băng.
 *   + Vương miện 3 gai băng vực thẳm (đực: vương miện gai nhọn đồ sộ + ngạnh băng; cái: vương miện mảnh thanh
 *     thoát + dải vây lụa phát quang) và đôi vây cánh vực thẳm dang rộng nổi gân sáng.
 *   + Cụm 4 mắt vực thẳm sắc lạnh (dạng trưởng thành) hoặc đôi mắt tròn đen bóng kèm 2 đốm sáng trắng + má
 *     hồng #ff7aa8 (dạng non isBaby/juv), mỏ vẹt Kraken sắc bén (#d8f0ff) há rộng tụ lõi Xoáy Băng Vực Thẳm.
 *   + 6 xúc tu dài uốn lượn gắn giác hút phát quang & gai băng; ở góc nhìn ngang (left/right), toàn bộ vây cánh,
 *     nhánh vương miện và xúc tu bên xa tối hơn ~21% (0.79x) và lệch 4-6px tạo chiều sâu 2.5D rõ rệt.
 * - Chạm đáy chuẩn footGap = 0 (maxY = CELL_H - 2 = 86 trên idle_a ở cả 4 hướng), hỗ trợ đầy đủ 4 nguyên tố
 *   (fire/ice/lightning/poison), hitFlash, KO & isCorpse, đầy đủ anchor 4 hướng & touchRadius = 74.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 122;
  const CELL_H = 88;
  const DISPLAY_W = 194;
  const DISPLAY_H = 140;
  const MIN_X = 1;
  const MAX_X = CELL_W - 2; // 120
  const MIN_Y = 1;
  const MAX_Y = CELL_H - 2; // 86 -> 1px outline chạm 87 = CELL_H - 1 (footGap = 0)

  function createScratch(w, h) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (g) g.imageSmoothingEnabled = false;
    return { canvas: c, ctx: g };
  }

  const LIVE_CELL_BUF = createScratch(CELL_W, CELL_H);
  const LIVE_MASK_BUF = createScratch(CELL_W, CELL_H);
  const LIVE_OUT_BUF = createScratch(CELL_W, CELL_H);

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string') return { r: 27, g: 59, b: 111 };
    let h = hex.trim().replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h.slice(0, 6), 16);
    if (isNaN(n)) return { r: 27, g: 59, b: 111 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    const toH = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
    return '#' + toH(r) + toH(g) + toH(b);
  }

  function mixHex(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    return rgbToHex(
      a.r + (b.r - a.r) * t,
      a.g + (b.g - a.g) * t,
      a.b + (b.b - a.b) * t
    );
  }

  function scaleHex(hex, factor) {
    const c = hexToRgb(hex);
    return rgbToHex(c.r * factor, c.g * factor, c.b * factor);
  }

  function px(ctx, x, y, w, h, color) {
    const x0 = Math.max(MIN_X, Math.round(x));
    const y0 = Math.max(MIN_Y, Math.round(y));
    const x1 = Math.min(MAX_X + 1, Math.round(x + w));
    const y1 = Math.min(MAX_Y + 1, Math.round(y + h));
    if (x1 <= x0 || y1 <= y0) return;
    ctx.fillStyle = color;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }

  function fillSteppedEllipse(ctx, cx, cy, rx, ry, tone, opts) {
    const o = opts || {};
    const rxI = Math.max(1, Math.round(rx));
    const ryI = Math.max(1, Math.round(ry));
    const cX = Math.round(cx);
    const cY = Math.round(cy);
    const lightDirX = typeof o.lightDirX === 'number' ? o.lightDirX : -0.35;
    const isFar = !!o.isFar;

    const cRim = isFar ? scaleHex(tone.rim, 0.79) : tone.rim;
    const cBase = isFar ? scaleHex(tone.base, 0.79) : tone.base;
    const cMid = isFar ? scaleHex(tone.mid, 0.79) : tone.mid;
    const cDeep = isFar ? scaleHex(tone.deep, 0.79) : tone.deep;

    for (let dy = -ryI; dy <= ryI; dy++) {
      const ny = dy / (ryI + 0.35);
      const span = Math.sqrt(Math.max(0, 1 - ny * ny));
      const halfW = Math.max(1, Math.round(span * rxI));
      const y = cY + dy;
      if (y < MIN_Y || y > MAX_Y) continue;

      let col = cBase;
      if (ny < -0.52) col = cRim;
      else if (ny > 0.56) col = cDeep;
      else if (ny > 0.20) col = cMid;

      px(ctx, cX - halfW, y, halfW * 2, 1, col);

      if (!o.flat && halfW >= 3) {
        if (ny < -0.18 && ny > -0.78) {
          const rimW = Math.max(1, Math.round(halfW * 0.55));
          const rimX = lightDirX < 0 ? (cX - halfW + 1) : (cX + halfW - rimW - 1);
          px(ctx, rimX, y, rimW, 1, cRim);
        }
        if (ny > 0.10 && ny < 0.72) {
          const shW = Math.max(1, Math.round(halfW * 0.45));
          const shX = lightDirX < 0 ? (cX + halfW - shW) : (cX - halfW);
          px(ctx, shX, y, shW, 1, ny > 0.42 ? cDeep : cMid);
        }
      }
    }
  }

  function drawOrganicPoly(ctx, pts, color) {
    if (!pts || pts.length < 3) return;
    let minY = MAX_Y;
    let maxY = MIN_Y;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i][1] < minY) minY = pts[i][1];
      if (pts[i][1] > maxY) maxY = pts[i][1];
    }
    const yStart = Math.max(MIN_Y, Math.floor(minY));
    const yEnd = Math.min(MAX_Y, Math.ceil(maxY));
    ctx.fillStyle = color;
    for (let y = yStart; y <= yEnd; y++) {
      const scanY = y + 0.5;
      const xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0], yi = pts[i][1];
        const xj = pts[j][0], yj = pts[j][1];
        if ((yi > scanY) !== (yj > scanY)) {
          xs.push(xi + ((scanY - yi) * (xj - xi)) / (yj - yi));
        }
      }
      if (xs.length < 2) continue;
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const x0 = Math.max(MIN_X, Math.round(xs[k]));
        const x1 = Math.min(MAX_X + 1, Math.round(xs[k + 1]));
        if (x1 > x0) ctx.fillRect(x0, y, x1 - x0, 1);
      }
    }
  }

  function drawTaperedTentacle(ctx, nodes, tone, opts) {
    const o = opts || {};
    const isFar = !!o.isFar;
    const cRim = isFar ? scaleHex(tone.rim, 0.79) : tone.rim;
    const cBase = isFar ? scaleHex(tone.base, 0.79) : tone.base;
    const cMid = isFar ? scaleHex(tone.mid, 0.79) : tone.mid;
    const cDeep = isFar ? scaleHex(tone.deep, 0.79) : tone.deep;
    const suckerCol = o.suckerColor ? (isFar ? scaleHex(o.suckerColor, 0.79) : o.suckerColor) : null;
    const suckerCore = o.suckerCore ? (isFar ? scaleHex(o.suckerCore, 0.79) : o.suckerCore) : null;
    const frostCol = o.frostColor ? (isFar ? scaleHex(o.frostColor, 0.79) : o.frostColor) : null;
    const suckerSide = typeof o.suckerSide === 'number' ? o.suckerSide : 1; // 1 = bottom/inner, -1 = top/left

    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const steps = Math.max(2, Math.ceil(dist * 1.35));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t;
        const r = Math.max(1, a.r + (b.r - a.r) * t);
        const rI = Math.round(r);

        // Deep underside
        px(ctx, x - rI, y - rI + 1, rI * 2, Math.max(1, rI * 2 - 1), cDeep);
        // Base body
        px(ctx, x - rI, y - rI, rI * 2, Math.max(1, Math.round(rI * 1.55)), cBase);
        // Mid transition
        if (rI >= 2) {
          px(ctx, x - rI + 1, y, Math.max(1, rI * 2 - 2), Math.max(1, Math.round(rI * 0.7)), cMid);
        }
        // Top rim highlight
        if (rI >= 2) {
          px(ctx, x - Math.max(1, rI - 1), y - rI, Math.max(2, (rI - 1) * 2), 1, cRim);
        }
      }
    }

    // Suction cups & optional frost barbs along tentacle nodes
    if (suckerCol) {
      for (let i = 1; i < nodes.length - 1; i++) {
        const n = nodes[i];
        const prev = nodes[i - 1];
        const next = nodes[i + 1];
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        const len = Math.hypot(dx, dy) || 1;
        // Perpendicular normal
        const nx = (-dy / len) * suckerSide;
        const ny = (dx / len) * suckerSide;
        const sx = Math.round(n.x + nx * Math.max(1, n.r * 0.62));
        const sy = Math.round(n.y + ny * Math.max(1, n.r * 0.62));
        const sz = n.r >= 3.4 ? 2 : 1;
        px(ctx, sx, sy, sz, sz, suckerCol);
        if (suckerCore && sz >= 2 && !o.dimmed) {
          px(ctx, sx, sy, 1, 1, suckerCore);
        }
        if (frostCol && i % 2 === 1 && n.r >= 2.6) {
          const fx = Math.round(n.x - nx * Math.max(1, n.r * 0.85));
          const fy = Math.round(n.y - ny * Math.max(1, n.r * 0.85));
          px(ctx, fx, fy, 2, 2, frostCol);
        }
      }
    }
  }

  function resolvePalette(pal, extra) {
    const p = pal || {};
    const e = extra || {};
    const elemRaw = (e.elem || p.elem || 'ice').toString().toLowerCase();

    const base = p.base || '#1b3b6f';
    const rim = p.rimHighlight || p.light || mixHex(base, '#7ec8ff', 0.36);
    const mid = p.midShadow || p.dark || scaleHex(base, 0.74);
    const deep = p.deep || scaleHex(base, 0.48);

    // Pale abyssal countershading belly / siphon / inner underside
    const bellyBase = mixHex(base, '#9fd8f0', 0.42);
    const belly = {
      rim: mixHex(bellyBase, '#e6faff', 0.45),
      base: bellyBase,
      mid: scaleHex(bellyBase, 0.78),
      deep: scaleHex(bellyBase, 0.56)
    };

    // Armored glacial crown & fin ridges
    const crownBase = mixHex(base, '#3f83c4', 0.48);
    const crown = {
      rim: mixHex(crownBase, '#d4f6ff', 0.52),
      base: crownBase,
      mid: scaleHex(crownBase, 0.74),
      deep: scaleHex(crownBase, 0.48)
    };

    let bio = p.accent || '#36f5ff';
    let bioDark = p.accentDark || '#1092b5';
    let bioCore = '#ffffff';
    let iceTip = '#a8f4ff';
    let eyeGlow = '#4bf9ff';

    if (elemRaw === 'fire') {
      bio = '#ff6a2b';
      bioDark = '#b83212';
      bioCore = '#fff2b0';
      iceTip = '#ffae52';
      eyeGlow = '#ff8c2e';
    } else if (elemRaw === 'lightning' || elemRaw === 'electric') {
      bio = '#7af5ff';
      bioDark = '#4a5ce8';
      bioCore = '#ffffff';
      iceTip = '#c7d2ff';
      eyeGlow = '#b5f8ff';
    } else if (elemRaw === 'poison' || elemRaw === 'shadow') {
      bio = '#52ff96';
      bioDark = '#1c8a56';
      bioCore = '#e6ffef';
      iceTip = '#b57aff';
      eyeGlow = '#6effa6';
    }

    return {
      body: { rim, base, mid, deep },
      belly,
      crown,
      bio,
      bioDark,
      bioCore,
      iceTip,
      eyeGlow,
      eyeDark: '#0b101c',
      beakRim: '#ffffff',
      beakBase: '#d8f0ff',
      beakShadow: '#7aa5c2',
      cheekPink: '#ff7aa8',
      outline: p.outline || '#070b14'
    };
  }

  function resolveGender(extra) {
    const g = extra && (extra.gender || extra.sex);
    if (!g) return 'M';
    const s = String(g).toUpperCase();
    return (s === 'F' || s === 'FEMALE') ? 'F' : 'M';
  }

  function resolveBaby(extra) {
    if (!extra) return false;
    return !!(extra.isBaby || extra.isCuteForm || extra.formKey === 'juv' || extra.stage === 'baby');
  }

  function drawIceSpike(ctx, bx, by, tx, ty, halfW, P, isFar) {
    const dx = tx - bx;
    const dy = ty - by;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const p1 = [bx + nx * halfW, by + ny * halfW];
    const p2 = [bx - nx * halfW, by - ny * halfW];
    const tip = [tx, ty];
    const mid = [(bx + tx) * 0.5, (by + ty) * 0.5];

    const colBase = isFar ? scaleHex(P.crown.base, 0.79) : P.crown.base;
    const colRim = isFar ? scaleHex(P.iceTip, 0.79) : P.iceTip;
    const colCore = isFar ? scaleHex(P.bioCore, 0.79) : P.bioCore;

    drawOrganicPoly(ctx, [p1, p2, tip], colBase);
    drawOrganicPoly(ctx, [p1, mid, tip], colRim);
    px(ctx, Math.round(tx - dx * 0.18), Math.round(ty - dy * 0.18), 2, 2, colCore);
  }

  function drawCryoVortex(ctx, cx, cy, power, P) {
    const r = Math.max(3, Math.round(4 + power * 6));
    // Concentric stepped icy vortex rings (0% shadowBlur)
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > r + 0.3) continue;
        const ang = Math.atan2(dy, dx);
        const swirl = Math.sin(ang * 3 + d * 0.85);
        if (d <= r * 0.36) {
          px(ctx, cx + dx, cy + dy, 1, 1, P.bioCore);
        } else if (d <= r * 0.70 && swirl > -0.25) {
          px(ctx, cx + dx, cy + dy, 1, 1, P.bio);
        } else if (swirl > 0.30) {
          px(ctx, cx + dx, cy + dy, 1, 1, P.iceTip);
        }
      }
    }
    // Ice crystal shards bursting outward
    const shards = [
      [-r - 2, -2], [r + 1, -2], [-r - 1, 2], [r, 2], [0, -r - 2], [0, r + 1]
    ];
    for (let i = 0; i < shards.length; i++) {
      px(ctx, cx + shards[i][0], cy + shards[i][1], 2, 1, i % 2 === 0 ? P.bioCore : P.bio);
    }
  }

  function drawAbyssalEye(ctx, x, y, w, h, isBaby, isBlink, isKO, P) {
    if (isKO || isBlink) {
      px(ctx, x, y + Math.floor(h * 0.5), w, 1, P.eyeDark);
      if (!isKO) px(ctx, x + 1, y + Math.floor(h * 0.5) - 1, Math.max(1, w - 2), 1, P.body.deep);
      return;
    }
    if (isBaby) {
      // Oversized cute glossy dark eye with 2 crisp white catchlights
      px(ctx, x, y + 1, w, h - 2, P.eyeDark);
      px(ctx, x + 1, y, w - 2, h, P.eyeDark);
      // Soft cyan iris crescent at bottom
      px(ctx, x + 1, y + h - 2, Math.max(1, w - 2), 1, P.bioDark);
      // 2 crisp white catchlights
      px(ctx, x + 1, y + 1, 2, 2, '#ffffff');
      px(ctx, x + w - 2, y + h - 2, 1, 1, '#ffffff');
    } else {
      // Fierce glowing abyssal predator eye
      px(ctx, x - 1, y - 1, w + 2, h + 2, P.eyeDark);
      px(ctx, x, y, w, h, P.eyeGlow);
      // Slit pupil + crisp 1px specular catchlight
      px(ctx, x + Math.floor(w * 0.5), y, 1, h, P.eyeDark);
      px(ctx, x, y, 1, 1, '#ffffff');
    }
  }

  function renderDown(ctx, pose, P, gender, isBaby) {
    const cx = 61;
    const breath = pose.breathY;
    const isKO = pose.isKO;
    const isAtk = pose.isAtk;
    const ant = pose.anticipation;
    const str = pose.strike;
    const wA = pose.waveA;
    const wB = pose.waveB;
    const isFem = gender === 'F';
    const koDrop = isKO ? 6 : 0;

    // 1. Far Abyssal Wing-Fins (behind upper mantle, 20% darker)
    const finSpread = isBaby ? 0.66 : (isFem ? 1.08 : 1.0);
    const finFlap = isKO ? 4 : Math.round(wA * 1.1 - ant * 4 + str * 4);
    const finY = (isBaby ? 28 : 22) + breath + koDrop;
    const finW = Math.round((isBaby ? 24 : 38) * finSpread);
    const finH = isBaby ? 13 : (isFem ? 21 : 19);

    for (const side of [-1, 1]) {
      const fPts = [
        [cx + side * (isBaby ? 12 : 16), finY],
        [cx + side * (16 + finW), finY - 7 + finFlap],
        [cx + side * (14 + finW - (isFem ? 2 : 5)), finY + Math.round(finH * 0.55) + finFlap],
        [cx + side * (isBaby ? 15 : 22), finY + finH - 3]
      ];
      drawOrganicPoly(ctx, fPts, scaleHex(P.crown.mid, 0.80));
      const fInner = [
        [cx + side * (isBaby ? 13 : 17), finY + 2],
        [cx + side * (14 + Math.round(finW * 0.88)), finY - 4 + finFlap],
        [cx + side * (13 + Math.round(finW * 0.72)), finY + Math.round(finH * 0.42) + finFlap],
        [cx + side * (isBaby ? 15 : 22), finY + finH - 5]
      ];
      drawOrganicPoly(ctx, fInner, P.crown.base);
      // Rim edge highlight on top of fin
      px(ctx, side < 0 ? (cx - 15 - Math.round(finW * 0.85)) : (cx + 17), finY - 4 + Math.round(finFlap * 0.6), Math.round(finW * 0.65), 1, P.crown.rim);
      // Glowing bioluminescent fin veins
      if (!isKO) {
        const veinCol = str > 0.35 ? P.bioCore : P.bio;
        px(ctx, side < 0 ? (cx - 14 - Math.round(finW * 0.75)) : (cx + 18), finY + 1 + Math.round(finFlap * 0.5), Math.round(finW * 0.55), 1, veinCol);
        if (!isBaby) {
          px(ctx, side < 0 ? (cx - 14 - Math.round(finW * 0.55)) : (cx + 20), finY + 6 + Math.round(finFlap * 0.35), Math.round(finW * 0.42), 1, P.bioDark);
        }
      }
      // Female ribbon tail / Male ice barb on fin tip
      if (!isBaby && !isFem) {
        drawIceSpike(ctx, cx + side * (14 + finW - 3), finY - 4 + finFlap, cx + side * (18 + finW), finY - 10 + finFlap, 2.2, P, false);
      } else if (!isBaby && isFem) {
        px(ctx, cx + side * (15 + finW) - (side < 0 ? 3 : 0), finY - 3 + finFlap, 3, 2, P.iceTip);
      }
    }

    // 2. Back / Outer Pair of Tentacles (2 rear tentacles — 20% darker for depth)
    for (const side of [-1, 1]) {
      const sw = Math.round((side < 0 ? wA : wB) * 1.4);
      const lift = isAtk ? Math.round(-str * 6 + ant * 3) : 0;
      const rearNodes = [
        { x: cx + side * (isBaby ? 13 : 20), y: 55 + breath + koDrop, r: isBaby ? 3.5 : 5.2 },
        { x: cx + side * (isBaby ? 25 : 38) + sw, y: 63 + koDrop + lift, r: isBaby ? 3.0 : 4.2 },
        { x: cx + side * (isBaby ? 33 : 48) + Math.round(sw * 1.2), y: 74 + Math.min(4, koDrop) + lift, r: isBaby ? 2.4 : 3.2 },
        { x: cx + side * (isBaby ? 28 : 44) + sw, y: 84, r: isBaby ? 1.8 : 2.2 }
      ];
      drawTaperedTentacle(ctx, rearNodes, P.body, {
        isFar: true,
        suckerColor: P.bioDark,
        suckerSide: side,
        dimmed: isKO
      });
    }

    // 3. Towering Kraken Mantle Dome (4-tone volumetric)
    const domeY = (isBaby ? 36 : 31) + breath + koDrop;
    const domeRx = isBaby ? 20 : (isFem ? 21 : 23);
    const domeRy = isBaby ? 17 : 21;
    fillSteppedEllipse(ctx, cx, domeY, domeRx, domeRy, P.body, { lightDirX: -0.35 });
    // Sculpted mantle crest ridge & countershading lower collar
    fillSteppedEllipse(ctx, cx, domeY + Math.round(domeRy * 0.62), Math.round(domeRx * 0.86), Math.round(domeRy * 0.42), P.belly, { lightDirX: -0.25 });

    // Bioluminescent Ancient Kraken Runes on Mantle
    const runeCol = isKO ? P.body.deep : (str > 0.35 ? P.bioCore : P.bio);
    const runeSub = isKO ? P.body.mid : P.bioDark;
    px(ctx, cx - 2, domeY - Math.round(domeRy * 0.48), 4, Math.round(domeRy * 0.72), runeSub);
    px(ctx, cx - 1, domeY - Math.round(domeRy * 0.42), 2, Math.round(domeRy * 0.58), runeCol);
    for (const side of [-1, 1]) {
      px(ctx, cx + side * (isBaby ? 7 : 10) - 1, domeY - 5, 2, 8, runeCol);
      px(ctx, cx + side * (isBaby ? 11 : 15) - 1, domeY - 1, 2, 5, runeSub);
      if (isFem && !isBaby) {
        px(ctx, cx + side * 6 - 1, domeY - 9, 2, 2, P.iceTip);
        px(ctx, cx + side * 12 - 1, domeY - 7, 2, 2, P.iceTip);
      }
    }

    // 4. 3-Prong Abyssal Ice Crown atop Mantle
    const crownBaseY = domeY - domeRy + 4;
    if (isBaby) {
      // Tiny cute ice nub-crown
      drawIceSpike(ctx, cx, crownBaseY + 1, cx, crownBaseY - 7, 3.0, P, false);
      drawIceSpike(ctx, cx - 7, crownBaseY + 3, cx - 10, crownBaseY - 3, 2.2, P, false);
      drawIceSpike(ctx, cx + 7, crownBaseY + 3, cx + 10, crownBaseY - 3, 2.2, P, false);
    } else if (isFem) {
      // Sleek regal ice tiara
      drawIceSpike(ctx, cx, crownBaseY + 2, cx, crownBaseY - 11, 3.4, P, false);
      drawIceSpike(ctx, cx - 9, crownBaseY + 4, cx - 15, crownBaseY - 6, 2.6, P, false);
      drawIceSpike(ctx, cx + 9, crownBaseY + 4, cx + 15, crownBaseY - 6, 2.6, P, false);
      px(ctx, cx - 2, crownBaseY - 1, 4, 3, P.bio);
      px(ctx, cx - 1, crownBaseY, 2, 1, P.bioCore);
    } else {
      // Colossal jagged 3-prong glacial crown (Male)
      drawIceSpike(ctx, cx, crownBaseY + 3, cx, crownBaseY - 12, 4.6, P, false);
      drawIceSpike(ctx, cx - 11, crownBaseY + 5, cx - 18, crownBaseY - 7, 3.4, P, false);
      drawIceSpike(ctx, cx + 11, crownBaseY + 5, cx + 18, crownBaseY - 7, 3.4, P, false);
      // Crown core crystal
      px(ctx, cx - 3, crownBaseY - 1, 6, 4, P.bioDark);
      px(ctx, cx - 2, crownBaseY, 4, 2, P.bio);
      px(ctx, cx - 1, crownBaseY, 2, 1, P.bioCore);
    }

    // 5. Massive Kraken Head & Armored Brow
    const headY = (isBaby ? 53 : 51) + breath + koDrop;
    const headRx = isBaby ? 17 : 20;
    const headRy = isBaby ? 11 : 12;
    fillSteppedEllipse(ctx, cx, headY, headRx, headRy, P.body, { lightDirX: -0.35 });
    // Brow ridges (heavier on adult male)
    if (!isBaby) {
      px(ctx, cx - 16, headY - 6, 12, 3, isFem ? P.crown.base : P.crown.mid);
      px(ctx, cx + 4, headY - 6, 12, 3, isFem ? P.crown.base : P.crown.mid);
      px(ctx, cx - 15, headY - 6, 10, 1, P.crown.rim);
      px(ctx, cx + 5, headY - 6, 10, 1, P.crown.rim);
    }

    // Eyes (Baby: 2 huge glossy dark eyes + rosy cheeks; Adult: 4 fierce abyssal eyes)
    const gx = Math.round(pose.glanceX);
    const gy = Math.round(pose.glanceY);
    if (isBaby) {
      drawAbyssalEye(ctx, cx - 11 + gx, headY - 4 + gy, 6, 6, true, pose.isBlink, isKO, P);
      drawAbyssalEye(ctx, cx + 5 + gx, headY - 4 + gy, 6, 6, true, pose.isBlink, isKO, P);
      // Rosy pink cheeks (#ff7aa8)
      px(ctx, cx - 15, headY + 2, 4, 2, P.cheekPink);
      px(ctx, cx + 11, headY + 2, 4, 2, P.cheekPink);
    } else {
      // Primary lower pair
      drawAbyssalEye(ctx, cx - 13 + gx, headY - 2 + gy, 5, 3, false, pose.isBlink, isKO, P);
      drawAbyssalEye(ctx, cx + 8 + gx, headY - 2 + gy, 5, 3, false, pose.isBlink, isKO, P);
      // Secondary upper-outer abyssal pair
      drawAbyssalEye(ctx, cx - 16 + gx, headY - 6 + gy, 3, 2, false, pose.isBlink, isKO, P);
      drawAbyssalEye(ctx, cx + 13 + gx, headY - 6 + gy, 3, 2, false, pose.isBlink, isKO, P);
    }

    // 6. Kraken Parrot Beak & Cryo-Vortex Mouth
    const beakY = headY + (isBaby ? 4 : 5);
    const mouthOpen = isAtk ? Math.round(ant * 2 + str * 4) : 0;
    if (mouthOpen > 0) {
      px(ctx, cx - 5, beakY - 1, 10, 4 + mouthOpen, '#061524');
      px(ctx, cx - 4, beakY, 8, 2 + mouthOpen, P.bioDark);
    }
    // Upper parrot beak
    drawOrganicPoly(ctx, [
      [cx - (isBaby ? 4 : 6), beakY - 1],
      [cx + (isBaby ? 4 : 6), beakY - 1],
      [cx + 1, beakY + (isBaby ? 4 : 6)],
      [cx - 1, beakY + (isBaby ? 4 : 6)]
    ], P.beakBase);
    px(ctx, cx - 2, beakY, 3, 2, P.beakRim);
    // Lower mandible
    px(ctx, cx - (isBaby ? 3 : 4), beakY + 3 + mouthOpen, isBaby ? 6 : 8, 2, P.beakShadow);

    // 7. Mid Pair of Sweeping Tentacles (grounded flush to y = 86 on idle_a!)
    for (const side of [-1, 1]) {
      const sw = Math.round((side < 0 ? wB : wA) * 1.5);
      const lift = isAtk ? Math.round(-str * 5) : 0;
      const midNodes = [
        { x: cx + side * (isBaby ? 10 : 14), y: 61 + breath + koDrop, r: isBaby ? 4.0 : 5.6 },
        { x: cx + side * (isBaby ? 20 : 28) + sw, y: 71 + Math.min(4, koDrop) + lift, r: isBaby ? 3.3 : 4.5 },
        { x: cx + side * (isBaby ? 24 : 34) + Math.round(sw * 1.1), y: 80 + lift, r: isBaby ? 2.6 : 3.5 },
        { x: cx + side * (isBaby ? 19 : 27) + sw, y: 84, r: isBaby ? 2.0 : 2.3 }
      ];
      drawTaperedTentacle(ctx, midNodes, P.body, {
        isFar: false,
        suckerColor: P.bio,
        suckerCore: P.bioCore,
        frostColor: (!isBaby && !isFem) ? P.iceTip : null,
        suckerSide: -side,
        dimmed: isKO
      });
    }

    // 8. Front Primary Hunting Tentacles (2 colossal foreground tentacles grounded flush at MAX_Y = 86!)
    for (const side of [-1, 1]) {
      const sw = Math.round((side < 0 ? wA : wB) * 1.3);
      const atkSpread = isAtk ? Math.round(str * 12 - ant * 4) : 0;
      const atkLift = isAtk ? Math.round(-str * 8 + ant * 2) : 0;
      const baseTipY = isAtk ? (80 + atkLift) : 84; // radius 2 -> touches 84 + 2 = 86 = MAX_Y!
      const frontNodes = [
        { x: cx + side * (isBaby ? 5 : 7), y: 63 + breath + koDrop, r: isBaby ? 4.2 : 5.8 },
        { x: cx + side * (isBaby ? 9 : 13) + Math.round(sw * 0.7) + side * atkSpread, y: 74 + Math.round(atkLift * 0.5), r: isBaby ? 3.5 : 4.6 },
        { x: cx + side * (isBaby ? 11 : 15) + sw + side * atkSpread, y: baseTipY, r: isBaby ? 2.2 : 2.4 },
        { x: cx + side * (isBaby ? 15 : 21) + sw + side * atkSpread, y: baseTipY - 1, r: isBaby ? 1.8 : 2.0 }
      ];
      drawTaperedTentacle(ctx, frontNodes, P.body, {
        isFar: false,
        suckerColor: P.bio,
        suckerCore: P.bioCore,
        frostColor: !isBaby ? P.iceTip : null,
        suckerSide: side,
        dimmed: isKO
      });
      // Explicit grounded tentacle pad ensuring exact maxY = MAX_Y (86) on idle_a
      if (!isAtk) {
        const padX = Math.round(frontNodes[2].x) - 2;
        px(ctx, padX, MAX_Y - 2, 5, 3, P.body.deep);
        px(ctx, padX + 1, MAX_Y - 2, 3, 1, P.body.mid);
      }
    }

    // 9. Cryo-Abyssal Vortex Core on Attack Strike (at muzzleAnchor)
    if (isAtk && str > 0.25 && !isKO) {
      drawCryoVortex(ctx, cx, beakY + 9, str, P);
    }
  }

  function renderUp(ctx, pose, P, gender, isBaby) {
    const cx = 61;
    const breath = pose.breathY;
    const isKO = pose.isKO;
    const isAtk = pose.isAtk;
    const ant = pose.anticipation;
    const str = pose.strike;
    const wA = pose.waveA;
    const wB = pose.waveB;
    const isFem = gender === 'F';
    const koDrop = isKO ? 6 : 0;

    // 1. Far Front Tentacles (ahead of Kraken, 20% darker)
    for (const side of [-1, 1]) {
      const sw = Math.round((side < 0 ? wA : wB) * 1.3);
      const lift = isAtk ? Math.round(-str * 6) : 0;
      const frontNodes = [
        { x: cx + side * (isBaby ? 12 : 18), y: 54 + breath + koDrop, r: isBaby ? 3.5 : 5.0 },
        { x: cx + side * (isBaby ? 25 : 37) + sw, y: 62 + koDrop + lift, r: isBaby ? 2.9 : 4.0 },
        { x: cx + side * (isBaby ? 32 : 47) + sw, y: 74 + lift, r: isBaby ? 2.3 : 3.0 },
        { x: cx + side * (isBaby ? 27 : 42) + sw, y: 84, r: isBaby ? 1.8 : 2.1 }
      ];
      drawTaperedTentacle(ctx, frontNodes, P.body, {
        isFar: true,
        suckerColor: P.bioDark,
        suckerSide: side,
        dimmed: isKO
      });
    }

    // 2. Broad Abyssal Wing-Fins (seen from rear, full dorsal armor & glowing veins)
    const finSpread = isBaby ? 0.66 : (isFem ? 1.08 : 1.0);
    const finFlap = isKO ? 4 : Math.round(wA * 1.1 - ant * 4 + str * 4);
    const finY = (isBaby ? 29 : 23) + breath + koDrop;
    const finW = Math.round((isBaby ? 24 : 38) * finSpread);
    const finH = isBaby ? 13 : (isFem ? 21 : 19);

    for (const side of [-1, 1]) {
      const fPts = [
        [cx + side * (isBaby ? 11 : 15), finY],
        [cx + side * (16 + finW), finY - 7 + finFlap],
        [cx + side * (14 + finW - (isFem ? 2 : 5)), finY + Math.round(finH * 0.58) + finFlap],
        [cx + side * (isBaby ? 14 : 20), finY + finH - 2]
      ];
      drawOrganicPoly(ctx, fPts, P.crown.mid);
      const fTop = [
        [cx + side * (isBaby ? 12 : 16), finY + 1],
        [cx + side * (14 + Math.round(finW * 0.9)), finY - 5 + finFlap],
        [cx + side * (13 + Math.round(finW * 0.7)), finY + Math.round(finH * 0.35) + finFlap],
        [cx + side * (isBaby ? 14 : 20), finY + Math.round(finH * 0.55)]
      ];
      drawOrganicPoly(ctx, fTop, P.crown.base);
      px(ctx, side < 0 ? (cx - 15 - Math.round(finW * 0.82)) : (cx + 17), finY - 4 + Math.round(finFlap * 0.6), Math.round(finW * 0.62), 1, P.crown.rim);
      if (!isKO) {
        px(ctx, side < 0 ? (cx - 14 - Math.round(finW * 0.72)) : (cx + 18), finY + 2 + Math.round(finFlap * 0.5), Math.round(finW * 0.52), 1, str > 0.35 ? P.bioCore : P.bio);
      }
      if (!isBaby && !isFem) {
        drawIceSpike(ctx, cx + side * (14 + finW - 3), finY - 4 + finFlap, cx + side * (18 + finW), finY - 10 + finFlap, 2.2, P, false);
      }
    }

    // 3. Dorsal Armored Mantle Back (4-tone volumetric, clean mid-back saddle area)
    const domeY = (isBaby ? 38 : 34) + breath + koDrop;
    const domeRx = isBaby ? 20 : (isFem ? 21 : 23);
    const domeRy = isBaby ? 18 : 23;
    fillSteppedEllipse(ctx, cx, domeY, domeRx, domeRy, P.body, { lightDirX: -0.35 });

    // Dorsal glacial carapace plates & spine rune
    for (let i = 0; i < (isBaby ? 2 : 4); i++) {
      const py = domeY - Math.round(domeRy * 0.45) + i * 7;
      const pw = Math.max(8, 22 - i * 3);
      px(ctx, cx - Math.floor(pw / 2), py, pw, 3, P.crown.mid);
      px(ctx, cx - Math.floor(pw / 2) + 1, py, pw - 2, 1, P.crown.rim);
      if (!isKO) {
        px(ctx, cx - 2, py + 1, 4, 2, str > 0.35 ? P.bioCore : P.bio);
      }
    }

    // 4. 3-Prong Abyssal Ice Crown (back view)
    const crownBaseY = domeY - domeRy + 4;
    if (isBaby) {
      drawIceSpike(ctx, cx, crownBaseY + 1, cx, crownBaseY - 7, 3.0, P, false);
      drawIceSpike(ctx, cx - 7, crownBaseY + 3, cx - 10, crownBaseY - 3, 2.2, P, false);
      drawIceSpike(ctx, cx + 7, crownBaseY + 3, cx + 10, crownBaseY - 3, 2.2, P, false);
    } else {
      const cH = isFem ? 11 : 12;
      const cW = isFem ? 3.4 : 4.6;
      drawIceSpike(ctx, cx, crownBaseY + 3, cx, crownBaseY - cH, cW, P, false);
      drawIceSpike(ctx, cx - 10, crownBaseY + 5, cx - 17, crownBaseY - 6, isFem ? 2.6 : 3.4, P, false);
      drawIceSpike(ctx, cx + 10, crownBaseY + 5, cx + 17, crownBaseY - 6, isFem ? 2.6 : 3.4, P, false);
    }

    // 5. Mid & Rear Foreground Tentacles draping down to MAX_Y = 86
    for (const side of [-1, 1]) {
      const sw = Math.round((side < 0 ? wB : wA) * 1.4);
      const midNodes = [
        { x: cx + side * (isBaby ? 11 : 15), y: 58 + breath + koDrop, r: isBaby ? 3.9 : 5.4 },
        { x: cx + side * (isBaby ? 20 : 28) + sw, y: 70 + Math.min(4, koDrop), r: isBaby ? 3.2 : 4.3 },
        { x: cx + side * (isBaby ? 23 : 32) + sw, y: 80, r: isBaby ? 2.5 : 3.3 },
        { x: cx + side * (isBaby ? 18 : 25) + sw, y: 84, r: isBaby ? 2.0 : 2.2 }
      ];
      drawTaperedTentacle(ctx, midNodes, P.body, {
        isFar: false,
        suckerColor: P.bioDark,
        frostColor: !isBaby ? P.iceTip : null,
        suckerSide: -side,
        dimmed: isKO
      });
    }

    for (const side of [-1, 1]) {
      const sw = Math.round((side < 0 ? wA : wB) * 1.3);
      const rearMain = [
        { x: cx + side * (isBaby ? 5 : 7), y: 60 + breath + koDrop, r: isBaby ? 4.2 : 5.8 },
        { x: cx + side * (isBaby ? 8 : 12) + Math.round(sw * 0.7), y: 73, r: isBaby ? 3.5 : 4.6 },
        { x: cx + side * (isBaby ? 10 : 14) + sw, y: 84, r: isBaby ? 2.2 : 2.4 },
        { x: cx + side * (isBaby ? 14 : 20) + sw, y: 83, r: isBaby ? 1.8 : 2.0 }
      ];
      drawTaperedTentacle(ctx, rearMain, P.body, {
        isFar: false,
        suckerColor: P.bio,
        suckerCore: P.bioCore,
        suckerSide: side,
        dimmed: isKO
      });
      // Exact bottom grounding pad (y = 84..86 -> maxY = 86 = MAX_Y)
      const padX = Math.round(rearMain[2].x) - 2;
      px(ctx, padX, MAX_Y - 2, 5, 3, P.body.deep);
      px(ctx, padX + 1, MAX_Y - 2, 3, 1, P.body.mid);
    }

    if (isAtk && str > 0.30 && !isKO) {
      drawCryoVortex(ctx, cx, Math.max(8, crownBaseY - 5), str * 0.75, P);
    }
  }

  // Side view rendered facing RIGHT (dir === 'right'), mirrored cleanly for 'left'
  function renderSideRight(ctx, pose, P, gender, isBaby) {
    const breath = pose.breathY;
    const isKO = pose.isKO;
    const isAtk = pose.isAtk;
    const ant = pose.anticipation;
    const str = pose.strike;
    const wA = pose.waveA;
    const wB = pose.waveB;
    const isFem = gender === 'F';
    const koDrop = isKO ? 6 : 0;

    const lunge = isAtk ? Math.round(-ant * 4 + str * 7) : 0;
    const headX = (isBaby ? 72 : 76) + lunge;
    const headY = (isBaby ? 48 : 45) + breath + koDrop;
    const mantleX = (isBaby ? 45 : 43) + Math.round(lunge * 0.7);
    const mantleY = (isBaby ? 38 : 34) + breath + koDrop;

    // 1. Far Wing-Fin (21% darker, offset +5px horizontally & -4px vertically for 2.5D depth)
    const finFlap = isKO ? 3 : Math.round(wA * 1.2 - ant * 4 + str * 4);
    const farFinPts = [
      [mantleX + 5, mantleY - 7],
      [mantleX - (isBaby ? 14 : 26) + 5, mantleY - (isBaby ? 17 : 25) + finFlap],
      [mantleX - (isBaby ? 22 : 34) + 5, mantleY - 7 + finFlap],
      [mantleX - 5, mantleY + 2]
    ];
    drawOrganicPoly(ctx, farFinPts, scaleHex(P.crown.base, 0.79));
    px(ctx, mantleX - (isBaby ? 12 : 22) + 5, mantleY - (isBaby ? 14 : 20) + finFlap, isBaby ? 10 : 18, 1, scaleHex(P.crown.rim, 0.79));

    // 2. Far Crown Prong (offset +5px, 21% darker)
    if (!isBaby) {
      drawIceSpike(
        ctx,
        mantleX + 4, mantleY - 14,
        mantleX - 8, mantleY - 26,
        isFem ? 2.4 : 3.2, P, true
      );
    }

    // 3. Three Far-Side Tentacles (offset +5px horizontally, 21% darker)
    const farT1 = [
      { x: headX - 6 + 5, y: headY + 9, r: isBaby ? 3.5 : 5.0 },
      { x: headX - 18 + 5 + Math.round(wB * 1.1), y: headY + 21, r: isBaby ? 2.9 : 4.0 },
      { x: headX - 34 + 5 + Math.round(wB * 1.4), y: 78, r: isBaby ? 2.3 : 3.0 },
      { x: headX - 48 + 5 + Math.round(wB * 1.5), y: 83, r: isBaby ? 1.8 : 2.1 }
    ];
    drawTaperedTentacle(ctx, farT1, P.body, { isFar: true, suckerColor: P.bioDark, suckerSide: 1, dimmed: isKO });

    const farT2 = [
      { x: headX + 2 + 5, y: headY + 11, r: isBaby ? 3.6 : 5.1 },
      { x: headX + 10 + 5 + Math.round(wA * 1.2), y: headY + 23, r: isBaby ? 3.0 : 4.1 },
      { x: headX + 2 + 5 + Math.round(wA * 1.3), y: 79, r: isBaby ? 2.3 : 3.1 },
      { x: headX - 12 + 5 + Math.round(wA * 1.3), y: 84, r: isBaby ? 1.8 : 2.2 }
    ];
    drawTaperedTentacle(ctx, farT2, P.body, { isFar: true, suckerColor: P.bioDark, suckerSide: 1, dimmed: isKO });

    const farT3 = [
      { x: headX + 8 + 5, y: headY + 8, r: isBaby ? 3.4 : 4.8 },
      { x: headX + 20 + 5 + Math.round(str * 6), y: headY + 17 - Math.round(str * 4), r: isBaby ? 2.7 : 3.8 },
      { x: headX + 27 + 5 + Math.round(str * 8), y: 75 - Math.round(str * 5), r: isBaby ? 2.1 : 2.8 },
      { x: headX + 21 + 5 + Math.round(str * 6), y: 83 - Math.round(str * 3), r: isBaby ? 1.6 : 2.0 }
    ];
    drawTaperedTentacle(ctx, farT3, P.body, { isFar: true, suckerColor: P.bioDark, suckerSide: 1, dimmed: isKO });

    // 4. Colossal Swept Kraken Mantle Dome (tilted backward, 4-tone volumetric)
    const mRx = isBaby ? 22 : (isFem ? 28 : 30);
    const mRy = isBaby ? 15 : 18;
    fillSteppedEllipse(ctx, mantleX, mantleY, mRx, mRy, P.body, { lightDirX: -0.35 });
    // Tapered rear apex of mantle
    fillSteppedEllipse(ctx, mantleX - Math.round(mRx * 0.65), mantleY - 4, Math.round(mRx * 0.45), Math.round(mRy * 0.56), P.body, { lightDirX: -0.4 });
    // Pale abyssal countershading belly + muscular siphon tube
    fillSteppedEllipse(ctx, mantleX + 6, mantleY + Math.round(mRy * 0.52), Math.round(mRx * 0.68), Math.round(mRy * 0.36), P.belly, { lightDirX: -0.25 });
    // Siphon funnel
    px(ctx, headX - 20, headY + 6, 9, 4, P.belly.mid);
    px(ctx, headX - 21, headY + 7, 3, 2, P.body.deep);

    // Bioluminescent Mantle Runes & Dorsal Glacial Plates
    const runeCol = isKO ? P.body.deep : (str > 0.35 ? P.bioCore : P.bio);
    for (let i = 0; i < (isBaby ? 2 : 4); i++) {
      const rx = mantleX - 12 + i * 9;
      const ry = mantleY - 6 + Math.round(Math.sin(i * 0.8) * 2);
      px(ctx, rx, ry, 5, 2, P.bioDark);
      px(ctx, rx + 1, ry, 3, 1, runeCol);
      if (!isBaby) {
        px(ctx, rx - 1, ry - 6, 6, 3, P.crown.mid);
        px(ctx, rx, ry - 6, 4, 1, P.crown.rim);
      }
    }

    // 5. Center & Near Abyssal Ice Crown Prongs
    if (isBaby) {
      drawIceSpike(ctx, mantleX + 4, mantleY - 12, mantleX - 1, mantleY - 21, 2.8, P, false);
      drawIceSpike(ctx, mantleX - 4, mantleY - 11, mantleX - 10, mantleY - 17, 2.2, P, false);
    } else {
      // Main glacial spire
      drawIceSpike(ctx, mantleX + 6, mantleY - 14, mantleX - 2, mantleY - (isFem ? 28 : 30), isFem ? 3.5 : 4.6, P, false);
      // Near front prong
      drawIceSpike(ctx, mantleX + 14, mantleY - 11, mantleX + 10, mantleY - (isFem ? 23 : 25), isFem ? 2.6 : 3.4, P, false);
      // Rear crest spur
      drawIceSpike(ctx, mantleX - 6, mantleY - 13, mantleX - 16, mantleY - 23, isFem ? 2.3 : 3.0, P, false);
    }

    // 6. Near Abyssal Wing-Fin (sweeping proudly back & up)
    const nearFinPts = [
      [mantleX - 2, mantleY - 4],
      [mantleX - (isBaby ? 18 : 32), mantleY - (isBaby ? 15 : 22) + finFlap],
      [mantleX - (isBaby ? 24 : 38), mantleY - 2 + finFlap],
      [mantleX - 10, mantleY + 6]
    ];
    drawOrganicPoly(ctx, nearFinPts, P.crown.mid);
    const nearFinTop = [
      [mantleX - 2, mantleY - 3],
      [mantleX - (isBaby ? 16 : 29), mantleY - (isBaby ? 13 : 19) + finFlap],
      [mantleX - (isBaby ? 20 : 32), mantleY - 4 + finFlap],
      [mantleX - 10, mantleY + 2]
    ];
    drawOrganicPoly(ctx, nearFinTop, P.crown.base);
    px(ctx, mantleX - (isBaby ? 16 : 28), mantleY - (isBaby ? 12 : 18) + finFlap, isBaby ? 12 : 22, 1, P.crown.rim);
    if (!isKO) {
      px(ctx, mantleX - (isBaby ? 15 : 26), mantleY - (isBaby ? 8 : 11) + finFlap, isBaby ? 10 : 19, 1, runeCol);
    }
    if (!isBaby && !isFem) {
      drawIceSpike(ctx, mantleX - 30, mantleY - 17 + finFlap, mantleX - 37, mantleY - 23 + finFlap, 2.2, P, false);
    }

    // 7. Massive Head, Eyes & Parrot Beak (facing right)
    const hRx = isBaby ? 15 : 18;
    const hRy = isBaby ? 12 : 13;
    fillSteppedEllipse(ctx, headX, headY, hRx, hRy, P.body, { lightDirX: -0.3 });
    if (!isBaby) {
      px(ctx, headX - 2, headY - 8, 15, 3, isFem ? P.crown.base : P.crown.mid);
      px(ctx, headX - 1, headY - 8, 13, 1, P.crown.rim);
    }

    const gx = Math.round(pose.glanceX);
    const gy = Math.round(pose.glanceY);
    if (isBaby) {
      drawAbyssalEye(ctx, headX + 2 + gx, headY - 4 + gy, 6, 6, true, pose.isBlink, isKO, P);
      px(ctx, headX - 2, headY + 3, 4, 2, P.cheekPink);
    } else {
      // Main fierce eye + upper-rear secondary abyssal eye
      drawAbyssalEye(ctx, headX + 4 + gx, headY - 3 + gy, 6, 3, false, pose.isBlink, isKO, P);
      drawAbyssalEye(ctx, headX - 3 + gx, headY - 6 + gy, 3, 2, false, pose.isBlink, isKO, P);
    }

    // Kraken Parrot Beak protruding forward-downward
    const beakX = headX + (isBaby ? 12 : 15);
    const beakY = headY + 3;
    const mouthOpen = isAtk ? Math.round(ant * 2 + str * 4) : 0;
    if (mouthOpen > 0) {
      px(ctx, beakX - 2, beakY, 8, 4 + mouthOpen, '#061524');
      px(ctx, beakX, beakY + 1, 6, 2 + mouthOpen, P.bioDark);
    }
    drawOrganicPoly(ctx, [
      [beakX - 2, beakY - 2],
      [beakX + (isBaby ? 6 : 9), beakY + 1],
      [beakX + (isBaby ? 4 : 7), beakY + (isBaby ? 4 : 6)],
      [beakX - 2, beakY + 3]
    ], P.beakBase);
    px(ctx, beakX, beakY - 1, isBaby ? 4 : 6, 2, P.beakRim);
    px(ctx, beakX - 1, beakY + 4 + mouthOpen, isBaby ? 5 : 7, 2, P.beakShadow);

    // 8. Three Near-Side Foreground Tentacles (sweeping & grounded flush at MAX_Y = 86!)
    const swA = Math.round(wA * 1.4);
    const swB = Math.round(wB * 1.4);

    // Near rear sweeping tentacle (grounded at y = 86)
    const nearT1 = [
      { x: headX - 10, y: headY + 10, r: isBaby ? 4.0 : 5.6 },
      { x: headX - 24 + swA, y: headY + 23, r: isBaby ? 3.3 : 4.5 },
      { x: headX - 42 + swA, y: 81, r: isBaby ? 2.5 : 3.2 },
      { x: headX - 54 + swA, y: 84, r: isBaby ? 1.9 : 2.2 }
    ];
    drawTaperedTentacle(ctx, nearT1, P.body, {
      isFar: false,
      suckerColor: P.bio,
      suckerCore: P.bioCore,
      frostColor: (!isBaby && !isFem) ? P.iceTip : null,
      suckerSide: 1,
      dimmed: isKO
    });

    // Near central pillar tentacle (grounded flush at MAX_Y = 86 on idle_a!)
    const nearT2 = [
      { x: headX - 1, y: headY + 12, r: isBaby ? 4.2 : 5.8 },
      { x: headX + 3 + Math.round(swB * 0.8), y: headY + 25, r: isBaby ? 3.5 : 4.7 },
      { x: headX - 6 + swB, y: 84, r: isBaby ? 2.3 : 2.5 },
      { x: headX - 18 + swB, y: 84, r: isBaby ? 1.9 : 2.1 }
    ];
    drawTaperedTentacle(ctx, nearT2, P.body, {
      isFar: false,
      suckerColor: P.bio,
      suckerCore: P.bioCore,
      frostColor: !isBaby ? P.iceTip : null,
      suckerSide: 1,
      dimmed: isKO
    });
    // Exact grounded pad touching y = 86 = MAX_Y
    px(ctx, Math.round(nearT2[2].x) - 3, MAX_Y - 2, 7, 3, P.body.deep);
    px(ctx, Math.round(nearT2[2].x) - 2, MAX_Y - 2, 5, 1, P.body.mid);

    // Near front hunting tentacle (strikes forward on attack, coils to ground on idle)
    const atkReach = isAtk ? Math.round(str * 16 - ant * 5) : 0;
    const atkLift = isAtk ? Math.round(-str * 12 + ant * 3) : 0;
    const nearT3 = [
      { x: headX + 7, y: headY + 9, r: isBaby ? 3.9 : 5.4 },
      { x: headX + 18 + Math.round(swA * 0.8) + atkReach, y: headY + 19 + Math.round(atkLift * 0.6), r: isBaby ? 3.2 : 4.3 },
      { x: headX + 25 + swA + atkReach, y: (isAtk ? 76 + atkLift : 83), r: isBaby ? 2.4 : 3.0 },
      { x: headX + 31 + swA + Math.round(atkReach * 1.15), y: (isAtk ? 69 + atkLift : 80), r: isBaby ? 1.8 : 2.1 }
    ];
    drawTaperedTentacle(ctx, nearT3, P.body, {
      isFar: false,
      suckerColor: P.bio,
      suckerCore: P.bioCore,
      frostColor: !isBaby ? P.iceTip : null,
      suckerSide: -1,
      dimmed: isKO
    });

    // 9. Cryo-Abyssal Vortex Core at Muzzle during Strike
    if (isAtk && str > 0.25 && !isKO) {
      drawCryoVortex(ctx, Math.min(MAX_X - 8, beakX + 12), beakY + 2, str, P);
    }
  }

  function renderBossLeviathanPose(ctx, dir, pose, pal, extra) {
    const P = resolvePalette(pal, extra);
    const gender = resolveGender(extra);
    const isBaby = resolveBaby(extra);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (dir === 'down') {
      renderDown(ctx, pose, P, gender, isBaby);
    } else if (dir === 'up') {
      renderUp(ctx, pose, P, gender, isBaby);
    } else if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
      renderSideRight(ctx, pose, P, gender, isBaby);
    } else {
      renderSideRight(ctx, pose, P, gender, isBaby);
    }
    ctx.restore();
  }

  function poseFromFrameName(frameName) {
    const fn = String(frameName || 'idle_a').toLowerCase();
    return {
      isKO: fn === 'ko' || fn === 'dead' || fn === 'corpse',
      isBlink: fn === 'idle_b' || fn === 'blink',
      isAtk: fn === 'attack' || fn === 'atk',
      anticipation: fn === 'attack' ? 0.15 : 0,
      strike: fn === 'attack' ? 0.92 : 0,
      recoil: 0,
      breathY: fn === 'idle_b' ? 1 : 0,
      glanceX: fn === 'idle_b' ? 1 : 0,
      glanceY: 0,
      waveA: fn === 'walk_a' ? 2.4 : (fn === 'walk_b' ? -2.4 : (fn === 'idle_b' ? 0.9 : 0)),
      waveB: fn === 'walk_a' ? -2.4 : (fn === 'walk_b' ? 2.4 : (fn === 'idle_b' ? -0.9 : 0))
    };
  }

  function toAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  function buildAnchors() {
    return {
      headAnchor: {
        down: toAnchor(61, 51),
        up: toAnchor(61, 32),
        left: toAnchor(CELL_W - 76, 45),
        right: toAnchor(76, 45)
      },
      spineAnchor: {
        down: toAnchor(61, 35),
        up: toAnchor(61, 38),
        left: toAnchor(CELL_W - 48, 36),
        right: toAnchor(48, 36)
      },
      saddleAnchor: {
        down: toAnchor(61, 33),
        up: toAnchor(61, 39),
        left: toAnchor(CELL_W - 49, 34),
        right: toAnchor(49, 34)
      },
      mouthAnchor: {
        down: toAnchor(61, 58),
        up: toAnchor(61, 22),
        left: toAnchor(CELL_W - 92, 49),
        right: toAnchor(92, 49)
      },
      muzzleAnchor: {
        down: toAnchor(61, 65),
        up: toAnchor(61, 16),
        left: toAnchor(CELL_W - 103, 50),
        right: toAnchor(103, 50)
      }
    };
  }

  const ANCHORS = buildAnchors();

  const MODEL = {
    id: 'boss_leviathan',
    name: 'Leviathan Kraken',
    version: '1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'colossal',
    limbCount: 6,
    touchRadius: 74,
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.44,
    headAnchor: ANCHORS.headAnchor,
    spineAnchor: ANCHORS.spineAnchor,
    saddleAnchor: ANCHORS.saddleAnchor,
    mouthAnchor: ANCHORS.mouthAnchor,
    muzzleAnchor: ANCHORS.muzzleAnchor,

    drawFrame: function (ctx, arg1, arg2, arg3, arg4, arg5) {
      if (!ctx) return;
      // Support both (ctx, dir, frameName, pal, shading, extra) and (ctx, tf, pal)
      if (arg1 && typeof arg1 === 'object') {
        const tf = arg1;
        const pal = arg2 || {};
        const dir = tf.dir || 'down';
        const pose = poseFromFrameName(tf.frameName || (tf.isKO ? 'ko' : 'idle_a'));
        renderBossLeviathanPose(ctx, dir, pose, pal, tf);
        return;
      }
      const dir = arg1 || 'down';
      const frameName = arg2 || 'idle_a';
      const pal = arg3 || {};
      const extra = arg5 || (arg4 && typeof arg4 === 'object' && !arg4.drawVolumetricRect ? arg4 : null);
      const pose = poseFromFrameName(frameName);
      renderBossLeviathanPose(ctx, dir, pose, pal, extra);
    },

    drawLive: function (ctx, tf, pal, _Shading, _OrganicMotion, fAlphaOrOpts) {
      if (!ctx || !LIVE_CELL_BUF || !LIVE_MASK_BUF || !LIVE_OUT_BUF) return false;
      const cellCtx = LIVE_CELL_BUF.ctx;
      const maskCtx = LIVE_MASK_BUF.ctx;
      const outCtx = LIVE_OUT_BUF.ctx;
      if (!cellCtx || !maskCtx || !outCtx) return false;

      const o = (typeof fAlphaOrOpts === 'object' && fAlphaOrOpts !== null)
        ? fAlphaOrOpts
        : { fAlpha: typeof fAlphaOrOpts === 'number' ? fAlphaOrOpts : 0 };

      const dir = (tf && tf.dir) ? tf.dir : 'down';
      const isKO = !!(o.isKO || o.isCorpse || (tf && (tf.isKO || tf.isCorpse)));
      const atkTf = (tf && tf.attack) ? tf.attack : null;
      const isAtk = !isKO && !!(atkTf && (atkTf.active || (atkTf.strike || 0) > 0.02 || (atkTf.anticipation || 0) > 0.02));
      const gait = (tf && tf.gait) ? tf.gait : null;
      const isMoving = !!(gait && (gait.isMoving || (gait.speed || 0) > 0.05));
      const limbs = (gait && gait.limbs) ? gait.limbs : null;
      const l0 = limbs && limbs[0] ? limbs[0] : null;
      const l1 = limbs && limbs[1] ? limbs[1] : null;
      const tailSegs = (tf && tf.tailSegments) ? tf.tailSegments : null;

      let waveA = 0;
      let waveB = 0;
      if (!isKO) {
        if (isMoving && l0 && l1) {
          waveA = (l0.stride || 0) * 3.0;
          waveB = (l1.stride || 0) * 3.0;
        } else if (tailSegs && tailSegs[0]) {
          waveA = (tailSegs[0].offset || 0) * 1.4;
          waveB = -(tailSegs[0].offset || 0) * 1.4;
        }
      }

      const pose = {
        isKO,
        isBlink: !!(tf && tf.blink && tf.blink.isBlinking),
        isAtk,
        anticipation: isAtk ? (atkTf.anticipation || 0) : 0,
        strike: isAtk ? (atkTf.strike || 0) : 0,
        recoil: isAtk ? (atkTf.recoil || 0) : 0,
        breathY: isKO ? 0 : ((tf && tf.breath ? (tf.breath.ribShiftY || 0) : 0) * 1.3),
        glanceX: isKO ? 0 : (tf && tf.glance ? (tf.glance.yaw || 0) * 1.3 : 0),
        glanceY: isKO ? 0 : (tf && tf.glance ? (tf.glance.pitch || 0) * 1.1 : 0),
        waveA,
        waveB
      };

      // 1. Render anatomy into reusable scratch cell (0 allocations, 0% shadowBlur)
      cellCtx.setTransform(1, 0, 0, 1, 0, 0);
      cellCtx.clearRect(0, 0, CELL_W, CELL_H);
      renderBossLeviathanPose(cellCtx, dir, pose, pal || {}, tf || o);

      // 2. Crisp 1px pixel-art outline pass on reusable LIVE_OUT
      maskCtx.setTransform(1, 0, 0, 1, 0, 0);
      maskCtx.globalCompositeOperation = 'source-over';
      maskCtx.clearRect(0, 0, CELL_W, CELL_H);
      maskCtx.drawImage(LIVE_CELL_BUF.canvas, 0, 0);
      maskCtx.globalCompositeOperation = 'source-in';
      maskCtx.fillStyle = (pal && pal.outline) || '#070b14';
      maskCtx.fillRect(0, 0, CELL_W, CELL_H);
      maskCtx.globalCompositeOperation = 'source-over';

      outCtx.setTransform(1, 0, 0, 1, 0, 0);
      outCtx.clearRect(0, 0, CELL_W, CELL_H);
      outCtx.drawImage(LIVE_MASK_BUF.canvas, -1, 0);
      outCtx.drawImage(LIVE_MASK_BUF.canvas, 1, 0);
      outCtx.drawImage(LIVE_MASK_BUF.canvas, 0, -1);
      outCtx.drawImage(LIVE_MASK_BUF.canvas, 0, 1);
      outCtx.drawImage(LIVE_CELL_BUF.canvas, 0, 0);

      // 3. Hit-flash pass (0% shadowBlur)
      const fAlpha = typeof o.fAlpha === 'number' ? o.fAlpha : 0;
      if (fAlpha > 0.01) {
        outCtx.save();
        outCtx.globalCompositeOperation = 'source-atop';
        outCtx.fillStyle = `rgba(255,255,255,${Math.min(0.82, fAlpha).toFixed(2)})`;
        outCtx.fillRect(0, 0, CELL_W, CELL_H);
        outCtx.restore();
      }

      // 4. Composite onto main canvas via Bottom-Center Foot Anchor
      const drawW = (o.drawW || this.displayW) * (tf && tf.scaleX ? tf.scaleX : 1);
      const drawH = (o.drawH || this.displayH) * (tf && tf.scaleY ? tf.scaleY : 1);
      const offX = (tf && tf.offsetX) ? tf.offsetX : 0;
      const offY = (tf && tf.offsetY) ? tf.offsetY : 0;
      const rot = (tf && tf.rotation) ? tf.rotation : 0;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(offX), Math.round(offY));
      if (rot) ctx.rotate(rot);
      if (o.isCorpse || (tf && tf.isCorpse)) ctx.globalAlpha = 0.72;
      ctx.drawImage(LIVE_OUT_BUF.canvas, 0, 0, CELL_W, CELL_H, -drawW * 0.5, -drawH, drawW, drawH);
      ctx.restore();
      return true;
    }
  };

  global.CUSTOM_CREATURE_MODELS[MODEL.id] = MODEL;
})(typeof window !== 'undefined' ? window : globalThis);