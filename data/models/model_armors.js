/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — MODULAR ARMOR SYSTEM (1/2) — v1.8.9 HD 2.5D
 * Đường dẫn: data/models/model_armors.js
 * --------------------------------------------------------------------------
 * Chuẩn Giáp Rời 6 Slot Độc Lập (Chuẩn ARK — Mix & Match tự do):
 *   head | chest | hands | legs | feet | offhand
 * Ô nào trống sẽ tự động lộ đúng cơ thể / tóc / trang phục lót gốc của Tướng.
 *
 * Bao gồm 6 bộ giáp Sơ–Trung cấp khớp 100% ID trong data/items.js:
 *   1. armor_cloth   (Giáp Vải)
 *   2. armor_hide    (Giáp Da)
 *   3. armor_fur     (Giáp Lông Thú)
 *   4. armor_chitin  (Giáp Kitin)
 *   5. diving_suit   (Bộ Đồ Lặn — handlesDiveGear: true)
 *   6. armor_steel   (Giáp Thép)
 *
 * Chuẩn HD Pixel Art 2.5D: 3 sắc độ thể tích, tách chi xa -20%, 0% shadowBlur.
 * Xuất kèm KNG.ModularArmorBuilder để model_armors_boss.js (#B05) tái sử dụng.
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const Engine = KNG.HeroEngine;
  if (!Engine) return;

  const SLOTS = ['head', 'chest', 'hands', 'legs', 'feet', 'offhand'];

  // ------------------------------------------------------------------------
  // 1. CÁC HÀM VẼ 6 MẢNH RỜI CHUẨN 2.5D THEO `spec`
  // ------------------------------------------------------------------------
  function drawHeadPart(spec, ctx, rig, px) {
    if (rig.dead) return;
    const hx = rig.headX;
    const hy = rig.headY;
    const hw = rig.headW;
    const hh = rig.headH;
    const isSide = rig.isSide;
    const p = spec.pal;
    const style = spec.headStyle || 'cap';
    const sway = rig.hairSwayX || 0;
    const lift = rig.hairLiftY || 0;

    if (style === 'hood') {
      // Mũ trùm vải / lông hở mặt
      px.shadedRound(ctx, hx - 1, hy - 1, hw + 2, 5, p.light, p.base, p.dark, p.spec);
      if (rig.dir === 'down') {
        px.rect(ctx, hx - 1, hy + 2, 2, 7, p.base);
        px.rect(ctx, hx + hw - 1, hy + 2, 2, 7, p.dark);
        px.hline(ctx, hx, hy + 3, hw, p.trim || p.light);
      } else if (rig.dir === 'up') {
        px.volumetricBox(ctx, hx - 1, hy, hw + 2, hh - 1, p.base, { rimHex: p.light });
        px.hline(ctx, hx + 1, hy + 7, hw - 2, p.trim || p.dark);
      } else {
        const backX = rig.dir === 'right' ? hx - 1 : hx + hw - 2;
        px.rect(ctx, backX, hy + 2, 3, 7, p.dark);
        px.hline(ctx, hx, hy + 3, hw, p.trim || p.light);
      }
      if (spec.furTrim) {
        px.ditherPatch(ctx, hx - 1, hy + 2, hw + 2, 2, p.trimLight || '#f3ede0', p.trim || '#c7bba6');
      }
      return;
    }

    if (style === 'hide_helm') {
      px.shadedRound(ctx, hx - 1, hy - 1, hw + 2, 5, p.light, p.base, p.dark, p.spec);
      px.hline(ctx, hx - 1, hy + 3, hw + 2, p.dark);
      // Cài chốt xương / sừng nhỏ hai bên
      if (rig.dir === 'down') {
        px.dot(ctx, hx - 1, hy + 2, p.trim);
        px.dot(ctx, hx + hw, hy + 2, p.trim);
        px.vline(ctx, hx + Math.floor(hw / 2), hy, 3, p.trim);
      } else if (rig.dir === 'up') {
        px.volumetricBox(ctx, hx - 1, hy, hw + 2, 6, p.base, { rimHex: p.light });
        px.hline(ctx, hx, hy + 4, hw, p.trim);
      } else {
        const hornX = rig.dir === 'right' ? hx + hw - 2 : hx;
        px.dot(ctx, hornX, hy + 2, p.trim);
      }
      return;
    }

    if (style === 'chitin_helm') {
      // Mũ kín vỏ Kitin bóng + 2 râu nhỏ rung nhẹ
      px.shadedRound(ctx, hx - 1, hy - 1, hw + 2, hh - 1, p.light, p.base, p.dark, p.spec);
      if (rig.dir === 'down') {
        px.rect(ctx, hx + 2, hy + 5, hw - 4, 2, '#0d1b1e');
        px.dot(ctx, hx + 3, hy + 5, p.glow || '#5ef2c8');
        px.dot(ctx, hx + hw - 4, hy + 5, p.glow || '#5ef2c8');
        px.hline(ctx, hx + 1, hy + 3, hw - 2, p.trim);
      } else if (isSide) {
        const vx = rig.dir === 'right' ? hx + hw - 5 : hx + 1;
        px.rect(ctx, vx, hy + 5, 4, 2, '#0d1b1e');
        px.dot(ctx, vx + (rig.dir === 'right' ? 2 : 1), hy + 5, p.glow || '#5ef2c8');
      } else {
        px.vline(ctx, hx + Math.floor(hw / 2), hy, hh - 2, p.trim);
      }
      // Hai râu kitin trên đỉnh
      px.vline(ctx, hx + 1 + sway, hy - 3 + lift, 3, p.trim);
      px.vline(ctx, hx + hw - 2 + sway, hy - 3 + lift, 3, p.trim);
      return;
    }

    if (style === 'dive_helm') {
      // Mũ lặn vòm đồng + kính xanh nước biển kín đầu
      px.shadedRound(ctx, hx - 1, hy - 1, hw + 2, hh + 1, p.light, p.base, p.dark, p.spec);
      if (rig.dir === 'down') {
        px.shadedRound(ctx, hx + 1, hy + 2, hw - 2, 6, '#bae6fd', '#0ea5e9', '#0369a1', '#ffffff');
        px.hline(ctx, hx + 2, hy + 3, 2, '#e0f2fe');
      } else if (isSide) {
        const gx = rig.dir === 'right' ? hx + 4 : hx;
        px.shadedRound(ctx, gx, hy + 2, 6, 6, '#bae6fd', '#0ea5e9', '#0369a1', '#ffffff');
      } else {
        px.rect(ctx, hx + 2, hy + 2, hw - 4, 5, p.dark);
        px.dot(ctx, hx + Math.floor(hw / 2), hy + 4, p.trim);
      }
      // Van xả khí trên đỉnh
      px.rect(ctx, hx + Math.floor(hw / 2) - 1, hy - 2, 2, 2, p.trim);
      return;
    }

    if (style === 'steel_helm') {
      // Mũ sắt hiệp sĩ khe chữ T + mào đỏ
      px.shadedRound(ctx, hx - 1, hy - 1, hw + 2, hh, p.light, p.base, p.dark, p.spec);
      // Mào đỏ tung bay
      px.shadedBox(ctx, hx + Math.floor(hw / 2) - 1 + sway, hy - 4 + lift, 3, 3, '#f87171', p.trim || '#b91c1c', '#7f1d1d');
      if (rig.dir === 'down') {
        px.hline(ctx, hx + 2, hy + 5, hw - 4, '#0f172a');
        px.vline(ctx, hx + Math.floor(hw / 2), hy + 5, 4, '#0f172a');
        px.hline(ctx, hx + 1, hy + 3, hw - 2, p.light);
      } else if (isSide) {
        const vx = rig.dir === 'right' ? hx + hw - 5 : hx + 1;
        px.rect(ctx, vx, hy + 5, 4, 1, '#0f172a');
        px.rect(ctx, vx + (rig.dir === 'right' ? 2 : 1), hy + 5, 1, 4, '#0f172a');
      } else {
        px.vline(ctx, hx + Math.floor(hw / 2), hy, hh - 2, p.light);
        px.hline(ctx, hx, hy + hh - 3, hw, p.dark);
      }
    }
  }

  function drawChestBackPart(spec, ctx, rig, px) {
    if (rig.dead) return;
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;
    const th = rig.torsoH;
    const p = spec.pal;
    const isSide = rig.isSide;
    const sway = rig.capeSway || 0;
    const lift = rig.capeLift || 0;

    if (spec.backStyle === 'oxygen_tank') {
      // Bình dưỡng khí đôi vàng của bộ đồ lặn
      if (rig.dir === 'up') {
        px.volumetricBox(ctx, tx + 1, ty + 1, 4, 9, '#eab308', { rimHex: '#fef08a' });
        px.volumetricBox(ctx, tx + tw - 5, ty + 1, 4, 9, '#eab308', { rimHex: '#fef08a' });
        px.hline(ctx, tx + 2, ty + 1, tw - 4, p.light);
      } else if (isSide) {
        const bx = rig.dir === 'right' ? tx - 4 : tx + tw;
        px.volumetricBox(ctx, bx, ty + 1, 4, 9, '#eab308', { isFarLimb: true });
        px.hline(ctx, bx, ty + 2, 4, p.dark);
      }
    } else if (spec.backStyle === 'cape') {
      if (rig.dir === 'down' || isSide) {
        const cx = rig.dir === 'right' ? tx - 3 + sway : rig.dir === 'left' ? tx + tw - 1 - sway : tx - 1;
        const cw = isSide ? 4 : tw + 2;
        const ch = Math.max(6, th + 2 - lift);
        px.shadedBox(ctx, cx, ty + 1, cw, ch, p.trim || p.light, isSide ? px.farColor(p.dark) : p.dark, '#18181b');
      }
    } else if (spec.backStyle === 'carapace') {
      if (rig.dir === 'up') {
        px.shadedRound(ctx, tx, ty + 1, tw, th - 1, p.light, p.base, p.dark, p.spec);
        px.hline(ctx, tx + 2, ty + 4, tw - 4, p.trim);
        px.hline(ctx, tx + 2, ty + 7, tw - 4, p.trim);
      }
    }
  }

  function drawChestFrontPart(spec, ctx, rig, px) {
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

    if (spec.furTrim) {
      px.ditherPatch(ctx, rx, ty, rw, th - 2, p.base, p.dark);
      px.ditherPatch(ctx, rx - (isSide ? 0 : 1), ty, rw + (isSide ? 0 : 2), 3, p.trimLight || '#f3ede0', p.trim || '#c7bba6');
    } else {
      px.volumetricBox(ctx, rx, ty, rw, th - 1, p.base, { rimHex: p.light });
    }

    // Đệm vai cho giáp trung/cao cấp
    if (spec.hasPauldrons && !isSide) {
      px.shadedBox(ctx, rx - 2, ty, 3, 4, p.light, p.base, p.dark);
      px.shadedBox(ctx, rx + rw - 1, ty, 3, 4, p.light, p.base, p.dark);
      if (p.trim) {
        px.hline(ctx, rx - 2, ty, 3, p.trim);
        px.hline(ctx, rx + rw - 1, ty, 3, p.trim);
      }
    }

    // Chi tiết mặt ngực & thắt lưng
    if (rig.dir === 'down') {
      if (spec.chestEmblem === 'strap') {
        px.line(ctx, rx + 1, ty + 1, rx + rw - 2, ty + th - 4, p.trim);
      } else if (spec.chestEmblem === 'plate') {
        px.hline(ctx, rx + 2, ty + 3, rw - 4, p.light);
        px.hline(ctx, rx + 2, ty + 5, rw - 4, p.dark);
        px.dot(ctx, rx + 1, ty + 2, p.trim);
        px.dot(ctx, rx + rw - 2, ty + 2, p.trim);
      } else if (spec.chestEmblem === 'gauge') {
        px.rect(ctx, rx + Math.floor(rw / 2) - 1, ty + 2, 3, 3, '#0f172a');
        px.dot(ctx, rx + Math.floor(rw / 2), ty + 3, p.glow || '#38bdf8');
      } else if (spec.chestEmblem === 'chitin') {
        px.hline(ctx, rx + 1, ty + 3, rw - 2, p.dark);
        px.hline(ctx, rx + 2, ty + 6, rw - 4, p.dark);
        px.dot(ctx, rx + Math.floor(rw / 2), ty + 2, p.glow || '#5ef2c8');
      }
    }

    // Đai lưng
    px.hline(ctx, rx, ty + th - 3, rw, p.dark);
    if (p.trim && rig.dir === 'down') {
      px.rect(ctx, rx + Math.floor(rw / 2) - 1, ty + th - 3, 2, 2, p.trim);
    }
  }

  function drawHandsPart(spec, ctx, rig, px) {
    if (rig.dead) return;
    const p = spec.pal;
    const tx = rig.torsoX;
    const ty = rig.torsoY;
    const tw = rig.torsoW;

    const drawOne = (x, y, isFar) => {
      px.volumetricLimb(ctx, x, y + 3, 3, 4, p.base, isFar);
      if (p.trim) px.hline(ctx, x, y + 3, 3, isFar ? px.farColor(p.trim) : p.trim);
    };

    if (rig.isSide) {
      const nx = tx + 3 + (rig.dir === 'right' ? rig.armRX : rig.armLX);
      const ny = ty + 1 + (rig.dir === 'right' ? rig.armRY : rig.armLY);
      drawOne(nx, ny, false);
    } else {
      drawOne(tx - 3 + rig.armLX, ty + 1 + rig.armLY, rig.farSide === 'L');
      drawOne(tx + tw + rig.armRX, ty + 1 + rig.armRY, rig.farSide === 'R');
    }
  }

  function drawLegsPart(spec, ctx, rig, px) {
    if (rig.dead) return;
    const p = spec.pal;
    const hipY = rig.hipY;
    const legH = rig.riding ? 3 : rig.crouch ? 3 : 5;
    const legCol = p.leg || p.dark;

    if (rig.isSide) {
      const cx = rig.torsoX + 2;
      const lxB = cx + (rig.dir === 'right' ? rig.legLX : rig.legRX);
      const lyB = hipY - 1 + (rig.dir === 'right' ? rig.legLY : rig.legRY);
      const lxF = cx + (rig.dir === 'right' ? rig.legRX : rig.legLX);
      const lyF = hipY - 1 + (rig.dir === 'right' ? rig.legRY : rig.legLY);
      px.volumetricLimb(ctx, lxB, lyB, 4, legH, legCol, true);
      px.volumetricLimb(ctx, lxF, lyF, 4, legH, legCol, false);
      if (spec.hasKneePlates) px.dot(ctx, lxF + (rig.dir === 'right' ? 3 : 0), lyF + 2, p.light);
      return;
    }

    const lx = rig.torsoX + 1 + rig.legLX;
    const rx = rig.torsoX + rig.torsoW - 5 + rig.legRX;
    const ly = hipY - 1 + rig.legLY;
    const ry = hipY - 1 + rig.legRY;
    px.volumetricLimb(ctx, lx, ly, 4, legH, legCol, rig.farSide === 'L');
    px.volumetricLimb(ctx, rx, ry, 4, legH, legCol, rig.farSide === 'R');
    if (spec.hasKneePlates) {
      px.hline(ctx, lx + 1, ly + 2, 2, p.light);
      px.hline(ctx, rx + 1, ry + 2, 2, p.light);
    }
  }

  function drawFeetPart(spec, ctx, rig, px) {
    if (rig.dead) return;
    const p = spec.pal;
    const hipY = rig.hipY;
    const bootOffsetY = (rig.riding ? 5 : rig.crouch ? 6 : 8) - 3;
    const bootCol = p.boot || p.dark;
    const isFlipper = !!spec.isFlipper;
    const bw = isFlipper ? 6 : 4;

    if (rig.isSide) {
      const cx = rig.torsoX + 2;
      const lxB = cx + (rig.dir === 'right' ? rig.legLX : rig.legRX);
      const lyB = hipY - 1 + (rig.dir === 'right' ? rig.legLY : rig.legRY) + bootOffsetY;
      const lxF = cx + (rig.dir === 'right' ? rig.legRX : rig.legLX);
      const lyF = hipY - 1 + (rig.dir === 'right' ? rig.legRY : rig.legLY) + bootOffsetY;
      const fOff = rig.dir === 'left' ? -(isFlipper ? 2 : 1) : 0;
      px.volumetricLimb(ctx, lxB + fOff, lyB, bw + 1, 3, bootCol, true);
      px.volumetricLimb(ctx, lxF + fOff, lyF, bw + 1, 3, bootCol, false);
      if (p.trim) px.hline(ctx, lxF, lyF, 4, p.trim);
      return;
    }

    const lx = rig.torsoX + 1 + rig.legLX;
    const rx = rig.torsoX + rig.torsoW - 5 + rig.legRX;
    const ly = hipY - 1 + rig.legLY + bootOffsetY;
    const ry = hipY - 1 + rig.legRY + bootOffsetY;
    px.volumetricLimb(ctx, lx, ly, isFlipper ? 5 : 4, 3, bootCol, rig.farSide === 'L');
    px.volumetricLimb(ctx, rx - (isFlipper ? 1 : 0), ry, isFlipper ? 5 : 4, 3, bootCol, rig.farSide === 'R');
    if (p.trim) {
      px.hline(ctx, lx, ly, 4, rig.farSide === 'L' ? px.farColor(p.trim) : p.trim);
      px.hline(ctx, rx, ry, 4, rig.farSide === 'R' ? px.farColor(p.trim) : p.trim);
    }
  }

  function drawOffhandPart(spec, ctx, rig, px) {
    if (rig.dead || rig.dir === 'up') return;
    const p = spec.pal;
    const ox = rig.offHandX - (rig.isSide ? 1 : 3);
    const oy = rig.offHandY - 4;

    if (spec.offhandStyle === 'dive_light') {
      px.shadedBox(ctx, ox, oy + 2, 3, 5, '#fde047', '#ca8a04', '#713f12');
      px.dot(ctx, ox + 1, oy + 1, '#fef9c3');
      return;
    }

    // Khiên rời bên tay phụ theo chất liệu bộ giáp
    const sw = spec.offhandStyle === 'kite' ? 6 : 5;
    const sh = spec.offhandStyle === 'kite' ? 9 : 7;
    px.shadedRound(ctx, ox, oy, sw, sh, p.light, p.base, p.dark, p.spec);
    if (p.trim) {
      if (spec.offhandStyle === 'kite') {
        px.vline(ctx, ox + Math.floor(sw / 2), oy + 1, sh - 2, p.trim);
        px.hline(ctx, ox + 1, oy + 3, sw - 2, p.trim);
      } else {
        px.dot(ctx, ox + Math.floor(sw / 2), oy + Math.floor(sh / 2), p.trim);
      }
    }
  }

  function drawEmissivePart(spec, slot, ctx, rig, px) {
    if (rig.dead || !spec.pal.glow) return;
    const glow = spec.pal.glow;
    const halo = spec.pal.glowHalo || 'rgba(94, 242, 200, 0.35)';
    if (slot === 'head' && spec.headStyle === 'chitin_helm' && rig.dir === 'down') {
      px.rimGlowPixel(ctx, rig.headX + 3, rig.headY + 5, 1, 1, glow, halo);
      px.rimGlowPixel(ctx, rig.headX + rig.headW - 4, rig.headY + 5, 1, 1, glow, halo);
    } else if (slot === 'chest' && (spec.chestEmblem === 'gauge' || spec.chestEmblem === 'chitin') && rig.dir === 'down') {
      px.rimGlowPixel(ctx, rig.torsoX + Math.floor(rig.torsoW / 2), rig.torsoY + 3, 1, 1, glow, halo);
    } else if (slot === 'offhand' && spec.offhandStyle === 'dive_light' && rig.dir !== 'up') {
      px.rimGlowPixel(ctx, rig.offHandX - (rig.isSide ? 0 : 2), rig.offHandY - 3, 1, 1, '#fef9c3', 'rgba(254, 249, 195, 0.45)');
    }
  }

  // ------------------------------------------------------------------------
  // 2. FACTORY TẠO GIÁP MODULAR 6 SLOT (DÙNG CHUNG CHO #B04 & #B05)
  // ------------------------------------------------------------------------
  function createModularArmor(spec) {
    const parts = {
      head: {
        hidesHair: !!spec.hidesHair,
        handlesDiveGear: !!spec.handlesDiveGear,
        drawFront: function (ctx, rig, px) {
          drawHeadPart(spec, ctx, rig, px);
        },
        drawEmissive: function (ctx, rig, px) {
          drawEmissivePart(spec, 'head', ctx, rig, px);
        }
      },
      chest: {
        handlesDiveGear: !!spec.handlesDiveGear,
        drawBack: function (ctx, rig, px) {
          drawChestBackPart(spec, ctx, rig, px);
        },
        drawFront: function (ctx, rig, px) {
          drawChestFrontPart(spec, ctx, rig, px);
        },
        drawEmissive: function (ctx, rig, px) {
          drawEmissivePart(spec, 'chest', ctx, rig, px);
        }
      },
      hands: {
        drawFront: function (ctx, rig, px) {
          drawHandsPart(spec, ctx, rig, px);
        }
      },
      legs: {
        drawFront: function (ctx, rig, px) {
          drawLegsPart(spec, ctx, rig, px);
        }
      },
      feet: {
        drawFront: function (ctx, rig, px) {
          drawFeetPart(spec, ctx, rig, px);
        }
      },
      offhand: {
        drawFront: function (ctx, rig, px) {
          drawOffhandPart(spec, ctx, rig, px);
        },
        drawEmissive: function (ctx, rig, px) {
          drawEmissivePart(spec, 'offhand', ctx, rig, px);
        }
      }
    };

    return {
      id: spec.id,
      name: spec.name,
      tier: spec.tier || 'basic',
      hidesHair: !!spec.hidesHair,
      handlesDiveGear: !!spec.handlesDiveGear,
      parts: parts,
      // Fallback tương thích ngược 100% khi gọi ở chế độ full-set
      drawBack: function (ctx, rig, px) {
        parts.chest.drawBack(ctx, rig, px);
      },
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

  KNG.ModularArmorBuilder = {
    SLOTS: SLOTS,
    createModularArmor: createModularArmor
  };

  // ------------------------------------------------------------------------
  // 3. ĐĂNG KÝ 6 BỘ GIÁP RỜI SƠ–TRUNG CẤP
  // ------------------------------------------------------------------------
  const SPECS = [
    {
      id: 'armor_cloth',
      name: 'Giáp Vải',
      tier: 'cloth',
      headStyle: 'hood',
      hidesHair: false,
      chestEmblem: 'strap',
      offhandStyle: 'buckler',
      pal: {
        light: '#f3e5c8',
        base: '#d4be96',
        dark: '#9e8760',
        spec: '#fff9eb',
        trim: '#b8965d',
        leg: '#a69270',
        boot: '#6e5238'
      }
    },
    {
      id: 'armor_hide',
      name: 'Giáp Da',
      tier: 'hide',
      headStyle: 'hide_helm',
      hidesHair: false,
      backStyle: 'cape',
      chestEmblem: 'strap',
      hasPauldrons: false,
      offhandStyle: 'buckler',
      pal: {
        light: '#b87d4b',
        base: '#8c562c',
        dark: '#573318',
        spec: '#d69d6b',
        trim: '#e6dcc5',
        leg: '#6e4524',
        boot: '#472a15'
      }
    },
    {
      id: 'armor_fur',
      name: 'Giáp Lông Thú',
      tier: 'fur',
      headStyle: 'hood',
      furTrim: true,
      hidesHair: false,
      backStyle: 'cape',
      hasPauldrons: true,
      offhandStyle: 'buckler',
      pal: {
        light: '#c7bdb0',
        base: '#8f8274',
        dark: '#574e45',
        spec: '#ede6dc',
        trim: '#d6cfc2',
        trimLight: '#f7f3eb',
        leg: '#695f54',
        boot: '#4a3d33'
      }
    },
    {
      id: 'armor_chitin',
      name: 'Giáp Kitin',
      tier: 'chitin',
      headStyle: 'chitin_helm',
      hidesHair: true,
      backStyle: 'carapace',
      chestEmblem: 'chitin',
      hasPauldrons: true,
      hasKneePlates: true,
      offhandStyle: 'kite',
      pal: {
        light: '#3da89c',
        base: '#1f756b',
        dark: '#10453f',
        spec: '#8cf0e3',
        trim: '#9de8d8',
        leg: '#185952',
        boot: '#0e3632',
        glow: '#5ef2c8',
        glowHalo: 'rgba(94, 242, 200, 0.38)'
      }
    },
    {
      id: 'diving_suit',
      name: 'Bộ Đồ Lặn',
      tier: 'dive',
      headStyle: 'dive_helm',
      hidesHair: true,
      handlesDiveGear: true,
      backStyle: 'oxygen_tank',
      chestEmblem: 'gauge',
      isFlipper: true,
      offhandStyle: 'dive_light',
      pal: {
        light: '#64748b',
        base: '#334155',
        dark: '#1e293b',
        spec: '#cbd5e1',
        trim: '#facc15',
        leg: '#283548',
        boot: '#eab308',
        glow: '#38bdf8',
        glowHalo: 'rgba(56, 189, 248, 0.38)'
      }
    },
    {
      id: 'armor_steel',
      name: 'Giáp Thép',
      tier: 'steel',
      headStyle: 'steel_helm',
      hidesHair: true,
      backStyle: 'cape',
      chestEmblem: 'plate',
      hasPauldrons: true,
      hasKneePlates: true,
      offhandStyle: 'kite',
      pal: {
        light: '#cbd5e1',
        base: '#8391a1',
        dark: '#475569',
        spec: '#f8fafc',
        trim: '#dc2626',
        leg: '#64748b',
        boot: '#334155'
      }
    }
  ];

  for (let i = 0; i < SPECS.length; i++) {
    const model = createModularArmor(SPECS[i]);
    Engine.registerArmor(SPECS[i].id, model);
  }
})(typeof window !== 'undefined' ? window : globalThis);



