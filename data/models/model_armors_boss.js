/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — MODULAR ARMOR SYSTEM (2/2): CAO CẤP & DI VẬT BOSS
 * Đường dẫn: data/models/model_armors_boss.js (v1.8.9 HD 2.5D)
 * --------------------------------------------------------------------------
 * Bao gồm 5 bộ giáp Cao cấp & Di vật Boss tách rời 6 slot độc lập:
 *   head | chest | hands | legs | feet | offhand
 * Khớp 100% ID trong data/items.js:
 *   1. armor_quantum    (Giáp Lượng Tử)
 *   2. armor_arachne    (Giáp Nhện Chúa Arachne)
 *   3. armor_wendigo    (Giáp Băng Hồn Wendigo)
 *   4. armor_leviathan  (Giáp Thủy Thần Leviathan)
 *   5. armor_aether     (Giáp Thiên Cơ Aether / Tek)
 *
 * Chuẩn HD Pixel Art 2.5D: 3 sắc độ thể tích, tách chi xa -20%, 0% shadowBlur.
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const Engine = KNG.HeroEngine;
  if (!Engine) return;

  function drawHeadBoss(spec, ctx, rig, px) {
    if (rig.dead) return;
    const hx = rig.headX;
    const hy = rig.headY;
    const hw = rig.headW;
    const hh = rig.headH;
    const isSide = rig.isSide;
    const p = spec.pal;
    const sway = rig.hairSwayX || 0;
    const lift = rig.hairLiftY || 0;

    px.shadedRound(ctx, hx - 1, hy - 1, hw + 2, hh, p.light, p.base, p.dark, p.spec);

    if (spec.headStyle === 'quantum') {
      if (rig.dir === 'down') {
        px.rect(ctx, hx + 1, hy + 4, hw - 2, 2, '#091926');
        px.hline(ctx, hx + 2, hy + 4, hw - 4, p.glow);
      } else if (isSide) {
        const vx = rig.dir === 'right' ? hx + hw - 5 : hx + 1;
        px.rect(ctx, vx, hy + 4, 4, 2, '#091926');
        px.hline(ctx, vx + 1, hy + 4, 3, p.glow);
      } else {
        px.vline(ctx, hx + Math.floor(hw / 2), hy, hh - 2, p.glow);
      }
      // Hai vây cảm biến năng lượng trên thái dương
      px.vline(ctx, hx - 1, hy + 1, 3, p.trim);
      px.vline(ctx, hx + hw, hy + 1, 3, p.trim);
      return;
    }

    if (spec.headStyle === 'arachne') {
      // Mũ nhện chúa với 4 mắt đỏ-tím
      if (rig.dir === 'down') {
        px.rect(ctx, hx + 2, hy + 4, hw - 4, 3, '#14081c');
        px.dot(ctx, hx + 3, hy + 4, p.glow);
        px.dot(ctx, hx + hw - 4, hy + 4, p.glow);
        px.dot(ctx, hx + 4, hy + 6, p.trim);
        px.dot(ctx, hx + hw - 5, hy + 6, p.trim);
      } else if (isSide) {
        const vx = rig.dir === 'right' ? hx + hw - 5 : hx + 1;
        px.dot(ctx, vx + 2, hy + 4, p.glow);
        px.dot(ctx, vx + 1, hy + 6, p.trim);
      }
      // Cặp sừng hàm kìm nhỏ
      px.dot(ctx, hx, hy - 2 + lift, p.trim);
      px.dot(ctx, hx + hw - 1, hy - 2 + lift, p.trim);
      return;
    }

    if (spec.headStyle === 'wendigo') {
      // Mũ xương hươu băng giá với cặp gạc lớn
      if (rig.dir === 'down') {
        px.rect(ctx, hx + 2, hy + 5, hw - 4, 2, '#0f172a');
        px.dot(ctx, hx + 3, hy + 5, p.glow);
        px.dot(ctx, hx + hw - 4, hy + 5, p.glow);
      } else if (isSide) {
        const vx = rig.dir === 'right' ? hx + hw - 4 : hx + 2;
        px.dot(ctx, vx, hy + 5, p.glow);
      }
      // Gạc băng hai bên
      px.line(ctx, hx, hy, hx - 3, hy - 4 + lift, p.trim);
      px.dot(ctx, hx - 2, hy - 2 + lift, p.glow);
      px.line(ctx, hx + hw - 1, hy, hx + hw + 2, hy - 4 + lift, p.trim);
      px.dot(ctx, hx + hw + 1, hy - 2 + lift, p.glow);
      return;
    }

    if (spec.headStyle === 'leviathan') {
      // Mũ thủy thần có vây mang rồng biển
      if (rig.dir === 'down') {
        px.rect(ctx, hx + 1, hy + 4, hw - 2, 2, '#062030');
        px.hline(ctx, hx + 2, hy + 5, hw - 4, p.glow);
      } else if (isSide) {
        const vx = rig.dir === 'right' ? hx + hw - 5 : hx + 1;
        px.hline(ctx, vx, hy + 5, 4, p.glow);
      }
      // Vây vương miện sóng biển
      px.vline(ctx, hx + Math.floor(hw / 2), hy - 4 + lift, 4, p.trim);
      px.dot(ctx, hx + Math.floor(hw / 2), hy - 4 + lift, p.glow);
      px.line(ctx, hx - 1, hy + 2, hx - 3 + sway, hy, p.trim);
      px.line(ctx, hx + hw, hy + 2, hx + hw + 2 + sway, hy, p.trim);
      return;
    }

    if (spec.headStyle === 'aether') {
      // Mũ Thiên Cơ Aether / Tek với vương miện năng lượng lơ lửng
      if (rig.dir === 'down') {
        px.rect(ctx, hx + 1, hy + 4, hw - 2, 2, '#0b1026');
        px.hline(ctx, hx + 2, hy + 4, hw - 4, p.glow);
        px.dot(ctx, hx + Math.floor(hw / 2), hy + 2, p.trim);
      } else if (isSide) {
        const vx = rig.dir === 'right' ? hx + hw - 5 : hx + 1;
        px.rect(ctx, vx, hy + 4, 4, 2, '#0b1026');
        px.hline(ctx, vx + 1, hy + 4, 3, p.glow);
      } else {
        px.vline(ctx, hx + Math.floor(hw / 2), hy, hh - 2, p.glow);
      }
      // Vòng hào quang Aether lơ lửng trên đầu
      px.hline(ctx, hx + 1, hy - 4 + lift, hw - 2, p.glow);
      px.dot(ctx, hx + Math.floor(hw / 2), hy - 5 + lift, p.trim);
    }
  }

  function drawChestBackBoss(spec, ctx, rig, px) {
    if (rig.dead) return;
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const th = rig.torsoH;
    const isSide = rig.isSide;
    const p = spec.pal;
    const sway = rig.capeSway || 0;
    const lift = rig.capeLift || 0;

    if (spec.backStyle === 'spider_legs') {
      // 4 chân nhện cơ học sau lưng
      const ox = isSide ? (rig.dir === 'right' ? tx - 3 : tx + tw + 1) : tx - 4;
      px.line(ctx, tx, ty + 2, ox, ty - 2 + lift, p.dark);
      px.line(ctx, ox, ty - 2 + lift, ox - 2, ty + 4 + lift, p.trim);
      if (!isSide) {
        px.line(ctx, tx + tw, ty + 2, tx + tw + 4, ty - 2 + lift, p.dark);
        px.line(ctx, tx + tw + 4, ty - 2 + lift, tx + tw + 6, ty + 4 + lift, p.trim);
      }
      return;
    }

    if (spec.backStyle === 'aether_wings' || spec.backStyle === 'quantum_fins') {
      // Cánh năng lượng Tek / Lượng tử lơ lửng
      if (!isSide) {
        px.shadedBox(ctx, tx - 5 + sway, ty - 1 - lift, 4, 8, p.glow, p.trim, p.dark);
        px.shadedBox(ctx, tx + tw + 1 - sway, ty - 1 - lift, 4, 8, p.glow, p.trim, p.dark);
      } else {
        const bx = rig.dir === 'right' ? tx - 5 : tx + tw + 1;
        px.shadedBox(ctx, bx + sway, ty - 1 - lift, 4, 8, p.glow, p.trim, p.dark);
      }
      return;
    }

    if (rig.dir === 'down' || isSide) {
      const cx = rig.dir === 'right' ? tx - 3 + sway : rig.dir === 'left' ? tx + tw - 1 - sway : tx - 1;
      const cw = isSide ? 4 : tw + 2;
      const ch = Math.max(7, th + 3 - lift);
      px.shadedBox(ctx, cx, ty + 1, cw, ch, p.trim, isSide ? px.farColor(p.dark) : p.dark, '#090d16');
    }
  }

  function drawChestFrontBoss(spec, ctx, rig, px) {
    if (rig.dead) return;
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const th = rig.torsoH;
    const p = spec.pal;
    const isSide = rig.isSide;
    const expand = rig.chestExpand || 0;
    const rx = tx - (expand && !isSide ? 1 : 0);
    const rw = tw + (expand && !isSide ? 2 : 0);

    px.volumetricBox(ctx, rx, ty, rw, th - 1, p.base, { rimHex: p.light });

    // Đệm vai uy lực
    if (!isSide) {
      px.shadedBox(ctx, rx - 2, ty - 1, 4, 4, p.light, p.base, p.dark);
      px.shadedBox(ctx, rx + rw - 2, ty - 1, 4, 4, p.light, p.base, p.dark);
      px.hline(ctx, rx - 2, ty - 1, 4, p.trim);
      px.hline(ctx, rx + rw - 2, ty - 1, 4, p.trim);
    }

    if (rig.dir === 'down') {
      // Lõi năng lượng trước ngực
      px.rect(ctx, rx + Math.floor(rw / 2) - 1, ty + 2, 2, 4, p.glow);
      px.hline(ctx, rx + 2, ty + 3, rw - 4, p.trim);
    } else if (rig.dir === 'up') {
      px.vline(ctx, rx + Math.floor(rw / 2), ty + 2, 5, p.glow);
    }

    px.hline(ctx, rx, ty + th - 3, rw, p.dark);
    if (rig.dir === 'down') {
      px.rect(ctx, rx + Math.floor(rw / 2) - 1, ty + th - 3, 2, 2, p.trim);
    }
  }

  function drawHandsBoss(spec, ctx, rig, px) {
    if (rig.dead) return;
    const p = spec.pal;
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const drawOne = (x, y, isFar) => {
      px.volumetricLimb(ctx, x, y + 3, 3, 4, p.base, isFar);
      px.hline(ctx, x, y + 3, 3, isFar ? px.farColor(p.trim) : p.trim);
      px.dot(ctx, x + 1, y + 5, p.glow);
    };
    if (rig.isSide) {
      drawOne(tx + 3 + (rig.dir === 'right' ? rig.armRX : rig.armLX), ty + 1 + (rig.dir === 'right' ? rig.armRY : rig.armLY), false);
    } else {
      drawOne(tx - 3 + rig.armLX, ty + 1 + rig.armLY, rig.farSide === 'L');
      drawOne(tx + tw + rig.armRX, ty + 1 + rig.armRY, rig.farSide === 'R');
    }
  }

  function drawLegsBoss(spec, ctx, rig, px) {
    if (rig.dead) return;
    const p = spec.pal;
    const hipY = rig.hipY;
    const legH = rig.riding ? 3 : rig.crouch ? 3 : 5;
    if (rig.isSide) {
      const cx = rig.torsoX + 2;
      const lxB = cx + (rig.dir === 'right' ? rig.legLX : rig.legRX);
      const lyB = hipY - 1 + (rig.dir === 'right' ? rig.legLY : rig.legRY);
      const lxF = cx + (rig.dir === 'right' ? rig.legRX : rig.legLX);
      const lyF = hipY - 1 + (rig.dir === 'right' ? rig.legRY : rig.legLY);
      px.volumetricLimb(ctx, lxB, lyB, 4, legH, p.leg, true);
      px.volumetricLimb(ctx, lxF, lyF, 4, legH, p.leg, false);
      px.dot(ctx, lxF + (rig.dir === 'right' ? 3 : 0), lyF + 2, p.glow);
      return;
    }
    const lx = rig.torsoX + 1 + rig.legLX;
    const rx = rig.torsoX + rig.torsoW - 5 + rig.legRX;
    const ly = hipY - 1 + rig.legLY;
    const ry = hipY - 1 + rig.legRY;
    px.volumetricLimb(ctx, lx, ly, 4, legH, p.leg, rig.farSide === 'L');
    px.volumetricLimb(ctx, rx, ry, 4, legH, p.leg, rig.farSide === 'R');
    px.hline(ctx, lx + 1, ly + 2, 2, p.trim);
    px.hline(ctx, rx + 1, ry + 2, 2, p.trim);
  }

  function drawFeetBoss(spec, ctx, rig, px) {
    if (rig.dead) return;
    const p = spec.pal;
    const hipY = rig.hipY;
    const bootOffsetY = (rig.riding ? 5 : rig.crouch ? 6 : 8) - 3;
    if (rig.isSide) {
      const cx = rig.torsoX + 2;
      const lxB = cx + (rig.dir === 'right' ? rig.legLX : rig.legRX);
      const lyB = hipY - 1 + (rig.dir === 'right' ? rig.legLY : rig.legRY) + bootOffsetY;
      const lxF = cx + (rig.dir === 'right' ? rig.legRX : rig.legLX);
      const lyF = hipY - 1 + (rig.dir === 'right' ? rig.legRY : rig.legLY) + bootOffsetY;
      px.volumetricLimb(ctx, lxB, lyB, 5, 3, p.boot, true);
      px.volumetricLimb(ctx, lxF, lyF, 5, 3, p.boot, false);
      px.hline(ctx, lxF, lyF, 4, p.trim);
      return;
    }
    const lx = rig.torsoX + 1 + rig.legLX;
    const rx = rig.torsoX + rig.torsoW - 5 + rig.legRX;
    const ly = hipY - 1 + rig.legLY + bootOffsetY;
    const ry = hipY - 1 + rig.legRY + bootOffsetY;
    px.volumetricLimb(ctx, lx, ly, 4, 3, p.boot, rig.farSide === 'L');
    px.volumetricLimb(ctx, rx, ry, 4, 3, p.boot, rig.farSide === 'R');
    px.hline(ctx, lx, ly, 4, rig.farSide === 'L' ? px.farColor(p.trim) : p.trim);
    px.hline(ctx, rx, ry, 4, rig.farSide === 'R' ? px.farColor(p.trim) : p.trim);
  }

  function drawOffhandBoss(spec, ctx, rig, px) {
    if (rig.dead || rig.dir === 'up') return;
    const p = spec.pal;
    const ox = rig.offHandX - (rig.isSide ? 1 : 3);
    const oy = rig.offHandY - 5;
    // Khiên năng lượng / Di vật boss 6x10
    px.shadedRound(ctx, ox, oy, 6, 10, p.light, p.base, p.dark, p.spec);
    px.vline(ctx, ox + 2, oy + 2, 6, p.glow);
    px.hline(ctx, ox + 1, oy + 4, 4, p.trim);
  }

  function drawEmissiveBoss(spec, slot, ctx, rig, px) {
    if (rig.dead) return;
    const p = spec.pal;
    const lift = rig.hairLiftY || 0;
    if (slot === 'head') {
      if (rig.dir === 'down') {
        px.rimGlowPixel(ctx, rig.headX + 3, rig.headY + 4, rig.headW - 6, 1, p.glow, p.glowHalo);
      }
      if (spec.headStyle === 'aether') {
        px.rimGlowPixel(ctx, rig.headX + 2, rig.headY - 4 + lift, rig.headW - 4, 1, p.glow, p.glowHalo);
      }
    } else if (slot === 'chest' && rig.dir === 'down') {
      px.rimGlowPixel(ctx, rig.torsoX + Math.floor(rig.torsoW / 2) - 1, rig.torsoY + 2, 2, 3, p.glow, p.glowHalo);
    } else if (slot === 'offhand' && rig.dir !== 'up') {
      px.rimGlowPixel(ctx, rig.offHandX - (rig.isSide ? -1 : 1), rig.offHandY - 3, 1, 5, p.glow, p.glowHalo);
    }
  }

  function createBossArmor(spec) {
    const parts = {
      head: {
        hidesHair: true,
        handlesDiveGear: !!spec.handlesDiveGear,
        drawFront: function (ctx, rig, px) { drawHeadBoss(spec, ctx, rig, px); },
        drawEmissive: function (ctx, rig, px) { drawEmissiveBoss(spec, 'head', ctx, rig, px); }
      },
      chest: {
        handlesDiveGear: !!spec.handlesDiveGear,
        drawBack: function (ctx, rig, px) { drawChestBackBoss(spec, ctx, rig, px); },
        drawFront: function (ctx, rig, px) { drawChestFrontBoss(spec, ctx, rig, px); },
        drawEmissive: function (ctx, rig, px) { drawEmissiveBoss(spec, 'chest', ctx, rig, px); }
      },
      hands: { drawFront: function (ctx, rig, px) { drawHandsBoss(spec, ctx, rig, px); } },
      legs: { drawFront: function (ctx, rig, px) { drawLegsBoss(spec, ctx, rig, px); } },
      feet: { drawFront: function (ctx, rig, px) { drawFeetBoss(spec, ctx, rig, px); } },
      offhand: {
        drawFront: function (ctx, rig, px) { drawOffhandBoss(spec, ctx, rig, px); },
        drawEmissive: function (ctx, rig, px) { drawEmissiveBoss(spec, 'offhand', ctx, rig, px); }
      }
    };

    return {
      id: spec.id,
      name: spec.name,
      tier: 'boss',
      hidesHair: true,
      handlesDiveGear: !!spec.handlesDiveGear,
      parts: parts,
      drawBack: function (ctx, rig, px) { parts.chest.drawBack(ctx, rig, px); },
      drawFront: function (ctx, rig, px) {
        parts.feet.drawFront(ctx, rig, px);
        parts.legs.drawFront(ctx, rig, px);
        parts.chest.drawFront(ctx, rig, px);
        parts.hands.drawFront(ctx, rig, px);
        parts.head.drawFront(ctx, rig, px);
      },
      drawEmissive: function (ctx, rig, px) {
        parts.head.drawEmissive(ctx, rig, px);
        parts.chest.drawEmissive(ctx, rig, px);
      }
    };
  }

  const BOSS_SPECS = [
    {
      id: 'armor_quantum',
      name: 'Giáp Lượng Tử',
      headStyle: 'quantum',
      backStyle: 'quantum_fins',
      handlesDiveGear: true,
      pal: {
        light: '#cbd5e1',
        base: '#475569',
        dark: '#1e293b',
        spec: '#f8fafc',
        trim: '#38bdf8',
        leg: '#334155',
        boot: '#0f172a',
        glow: '#5ef2ff',
        glowHalo: 'rgba(94, 242, 255, 0.4)'
      }
    },
    {
      id: 'armor_arachne',
      name: 'Giáp Nhện Chúa Arachne',
      headStyle: 'arachne',
      backStyle: 'spider_legs',
      pal: {
        light: '#6d28d9',
        base: '#3b0764',
        dark: '#1e0333',
        spec: '#c4b5fd',
        trim: '#f43f5e',
        leg: '#2e1065',
        boot: '#14081c',
        glow: '#ff4d8d',
        glowHalo: 'rgba(255, 77, 141, 0.42)'
      }
    },
    {
      id: 'armor_wendigo',
      name: 'Giáp Băng Hồn Wendigo',
      headStyle: 'wendigo',
      backStyle: 'cape',
      pal: {
        light: '#e0f2fe',
        base: '#64748b',
        dark: '#1e293b',
        spec: '#ffffff',
        trim: '#f1f5f9',
        leg: '#475569',
        boot: '#1e293b',
        glow: '#7dd3fc',
        glowHalo: 'rgba(125, 211, 252, 0.42)'
      }
    },
    {
      id: 'armor_leviathan',
      name: 'Giáp Thủy Thần Leviathan',
      headStyle: 'leviathan',
      backStyle: 'cape',
      handlesDiveGear: true,
      pal: {
        light: '#38bdf8',
        base: '#0c4a6e',
        dark: '#082f49',
        spec: '#bae6fd',
        trim: '#2dd4bf',
        leg: '#075985',
        boot: '#041d2e',
        glow: '#5eead4',
        glowHalo: 'rgba(94, 234, 212, 0.42)'
      }
    },
    {
      id: 'armor_aether',
      name: 'Giáp Thiên Cơ Aether',
      headStyle: 'aether',
      backStyle: 'aether_wings',
      handlesDiveGear: true,
      pal: {
        light: '#fef08a',
        base: '#312e81',
        dark: '#1e1b4b',
        spec: '#ffffff',
        trim: '#facc15',
        leg: '#3730a3',
        boot: '#1e1b4b',
        glow: '#38f9ff',
        glowHalo: 'rgba(56, 249, 255, 0.45)'
      }
    }
  ];

  for (let i = 0; i < BOSS_SPECS.length; i++) {
    Engine.registerArmor(BOSS_SPECS[i].id, createBossArmor(BOSS_SPECS[i]));
  }
})(typeof window !== 'undefined' ? window : globalThis);



