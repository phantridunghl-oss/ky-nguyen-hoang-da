/**
 * ============================================================================
 * GÓI 1/3: data/models/knhd_patch_part1_mount_water_tp.js (v1.4.4)
 * ============================================================================
 * Giải quyết triệt để 6 lỗi Vật lý, Hiển thị 2.5D & Dịch chuyển:
 *  1. Thú Bay cất cánh: Khóa chung 1 khung xương (Thân + Yên + Người + Thanh HP) theo totalLiftY.
 *  2. Yên cưỡi khi KHÔNG có người ngồi & thú nhìn thẳng (down/up): Sửa phối cảnh foreshortening 2.5D.
 *  3. Hiệu ứng Xuống Nước / Chìm 2.5D cho mọi loài thú (kể cả thú dưới nước/bán thủy sinh).
 *  4. Chế độ Đứng Yên (Stay/Hold): Khi cưỡi đi chỗ khác rồi xuống yên -> Chốt ngay tọa độ mới.
 *  5. Thú đang Ngủ (Sleeping/Resting): Leo lên cưỡi hoặc di chuyển -> Lập tức thức dậy.
 *  6. Dịch chuyển (Waypoints / Đài Dịch Chuyển): Tìm điểm đáp vòng ngoài bán kính hitbox trụ
 *     + miễn va chạm trụ 0.6s đầu để 0% bị kẹt cứng trong lòng trụ.
 */
(function (global) {
  'use strict';

  global.KNG = global.KNG || {};

  // ==========================================================================
  // 1. ĐỒNG BỘ KHUNG XƯƠNG THÚ BAY + YÊN 4 HƯỚNG & HIỆU ỨNG CHÌM NƯỚC 2.5D
  // ==========================================================================
  const MountAndWaterRenderer = {
    resolveTransform(creature, modelDef, terrainInfo = {}) {
      const scale = creature.renderScale || creature.scale || (modelDef && modelDef.scale) || 1.0;
      const dir = String(creature.dir || creature.facing || 'down').toLowerCase();
      const isFrontOrBack = (dir === 'down' || dir === 's' || dir === 'up' || dir === 'n');
      const isFacingDown = (dir === 'down' || dir === 's');
      const isFacingUp = (dir === 'up' || dir === 'n');
      const flipX = (dir === 'left' || dir === 'w' || dir === 'nw' || dir === 'sw' || creature.flipX === -1) ? -1 : 1;

      // A. Độ cao bay (Flying Lift)
      const rawAltitude = Math.max(
        0,
        creature.flyAltitude ?? creature.altitude ?? creature.flyZ ??
        ((creature.isAirborne || creature.flyMode) && !creature.isLanded ? 32 : 0)
      );
      const isAirborne = rawAltitude > 0.5;
      let flapBobY = 0;
      if (isAirborne) {
        flapBobY = typeof creature.currentFlapBobY === 'number'
          ? creature.currentFlapBobY
          : Math.sin((creature.animTime || (typeof performance !== 'undefined' ? performance.now() : 0) * 0.001) * 7.5) * 3.0 * scale;
      }

      // B. Độ chìm khi xuống nước (mọi loài thú cạn lẫn dưới nước/bán thủy sinh)
      const inWater = Boolean(!isAirborne && (creature.inWater || terrainInfo.inWater || (creature.elevation ?? 0) < 0));
      const waterDepth = terrainInfo.waterDepth ?? (creature.elevation <= -2 ? 2 : (inWater ? 1 : 0));
      const isAquaticSpecies = Boolean(
        creature.isAquatic || creature.isSemiAquatic || creature.habitat === 'water' ||
        /spino|bary|sarco|mosa|plesi|megalo|basilo|tuso|ichthy|angler|kapro|carbo|ray|coel|turtle/i.test(
          `${creature.speciesId || creature.creatureId || ''} ${creature.name || ''}`
        )
      );

      let waterSinkY = 0;
      let clipBottomRatio = 0;
      if (inWater) {
        const swimBob = Math.sin((creature.animTime || (typeof performance !== 'undefined' ? performance.now() : 0) * 0.001) * 3.2) * 1.8 * scale;
        const spriteH = ((modelDef && modelDef.visualHeight) || 44) * scale;
        if (isAquaticSpecies) {
          const submergeFactor = (creature.isDiving || waterDepth >= 2) ? 0.42 : 0.28;
          waterSinkY = spriteH * submergeFactor + swimBob;
          clipBottomRatio = (creature.isDiving || waterDepth >= 2) ? 0.22 : 0.38;
        } else {
          const submergeFactor = waterDepth >= 1 ? 0.36 : 0.18;
          waterSinkY = spriteH * submergeFactor + swimBob;
          clipBottomRatio = waterDepth >= 1 ? 0.45 : 0.24;
        }
      }

      const netOffsetY = waterSinkY - (rawAltitude + flapBobY);

      // C. Yên cưỡi 2.5D (foreshortening khi nhìn thẳng down/up)
      const baseSaddle = (modelDef && modelDef.saddleAnchor) || { x: 0, y: -22 };
      const flyShiftY = isAirborne ? (((modelDef && modelDef.flySaddleShiftY) ?? -2) * scale) : 0;
      const saddleLocalX = isFrontOrBack ? 0 : (baseSaddle.x * scale * flipX);
      const saddleLocalY = (baseSaddle.y * scale) + flyShiftY + (isFacingDown ? 2 * scale : (isFacingUp ? -1 * scale : 0));
      const saddleAspectX = isFrontOrBack ? 0.62 : 1.0;

      const hasRider = Boolean(creature.rider || creature.isMountedByPlayer);
      const bodyX = creature.x;
      const bodyY = creature.y + netOffsetY;
      const saddleX = bodyX + saddleLocalX;
      const saddleY = bodyY + saddleLocalY;
      const riderX = saddleX;
      const riderY = saddleY + (((modelDef && modelDef.riderSeatOffsetY) ?? -4) * scale);
      const spriteHeight = ((modelDef && modelDef.visualHeight) || 46) * scale;
      const hudY = bodyY - spriteHeight - (hasRider ? 18 : 6);

      return {
        scale, dir, flipX, isAirborne, inWater, isAquaticSpecies,
        netOffsetY, waterSinkY, clipBottomRatio,
        waterSurfaceY: creature.y, hasRider,
        isFrontOrBack, isFacingDown, isFacingUp,
        drawHeadOverSaddle: isFacingDown,
        shadow: {
          visible: !inWater,
          x: creature.x, y: creature.y,
          scale: isAirborne ? (1 - Math.min(1, rawAltitude / 60) * 0.28) : 1.0,
          alpha: isAirborne ? 0.24 : 0.36
        },
        body: { x: bodyX, y: bodyY },
        saddle: {
          x: saddleX, y: saddleY,
          scaleX: saddleAspectX * scale * (isFrontOrBack ? 1 : flipX),
          scaleY: scale,
          viewMode: isFacingDown ? 'front' : (isFacingUp ? 'back' : 'side')
        },
        rider: { x: riderX, y: riderY },
        hudTop: { x: bodyX, y: hudY }
      };
    },

    drawProceduralSaddleFallback(ctx, saddleTf, saddleColor = '#8c5a2b', trimColor = '#d49b27') {
      if (!ctx || !saddleTf) return;
      ctx.save();
      ctx.translate(saddleTf.x, saddleTf.y);
      if (saddleTf.rot) ctx.rotate(saddleTf.rot);
      if (saddleTf.viewMode === 'front' || saddleTf.viewMode === 'back') {
        const halfW = Math.max(5, Math.round(8 * saddleTf.scaleY));
        const h = Math.max(4, Math.round(6 * saddleTf.scaleY));
        ctx.fillStyle = '#3b2614';
        ctx.fillRect(-halfW - 1, -1, (halfW + 1) * 2, h);
        ctx.fillStyle = saddleColor;
        ctx.fillRect(-halfW + 1, -h + 1, (halfW - 1) * 2, h);
        ctx.fillStyle = trimColor;
        if (saddleTf.viewMode === 'back') ctx.fillRect(-halfW + 2, -h - 2, (halfW - 2) * 2, 3);
        else ctx.fillRect(-3, -h, 6, 2);
      } else {
        ctx.scale(saddleTf.scaleX >= 0 ? 1 : -1, 1);
        const s = saddleTf.scaleY;
        ctx.fillStyle = '#3b2614';
        ctx.fillRect((-6 * s) | 0, 0, (12 * s) | 0, (6 * s) | 0);
        ctx.fillStyle = saddleColor;
        ctx.fillRect((-9 * s) | 0, (-5 * s) | 0, (18 * s) | 0, (6 * s) | 0);
        ctx.fillStyle = trimColor;
        ctx.fillRect((-10 * s) | 0, (-8 * s) | 0, (4 * s) | 0, (4 * s) | 0);
        ctx.fillRect((6 * s) | 0, (-7 * s) | 0, (3 * s) | 0, (3 * s) | 0);
      }
      ctx.restore();
    },

    beginWaterSubmersionClip(ctx, screenWaterY, clipBottomRatio, spriteScreenHeight) {
      ctx.save();
      if (clipBottomRatio > 0) {
        const cutLineY = Math.round(screenWaterY + spriteScreenHeight * (0.12 - clipBottomRatio * 0.2));
        ctx.beginPath();
        ctx.rect(-4096, -4096, 8192, cutLineY + 4096);
        ctx.clip();
        return cutLineY;
      }
      return screenWaterY;
    },

    endWaterSubmersionAndDrawRipples(ctx, screenX, cutLineY, bodyWidthPx, animTime = 0, isDeepDive = false) {
      ctx.restore();
      const rx = Math.max(12, Math.round(bodyWidthPx * 0.62));
      const ry = Math.max(4, Math.round(rx * 0.34));
      const pulse1 = Math.sin(animTime * 4.2) * 2.5;
      const pulse2 = ((animTime * 1.4) % 1);
      ctx.save();
      // Subtle translucent water seam line covering clipped feet
      ctx.fillStyle = isDeepDive ? 'rgba(22, 108, 152, 0.38)' : 'rgba(64, 188, 224, 0.28)';
      ctx.beginPath();
      ctx.ellipse(screenX, cutLineY + 1, rx + pulse1, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      // Inner foam arc
      ctx.strokeStyle = 'rgba(220, 248, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(screenX, cutLineY, rx + pulse1, ry, 0, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      // Expanding outer ripple ring
      ctx.strokeStyle = `rgba(210, 245, 255, ${(0.55 * (1 - pulse2)).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(screenX, cutLineY, rx + 2 + pulse2 * 10, ry + pulse2 * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Deep-dive rising pixel bubbles
      if (isDeepDive) {
        const bOff = Math.round((animTime * 18) % 14);
        ctx.fillStyle = 'rgba(220, 250, 255, 0.8)';
        ctx.fillRect(Math.round(screenX - rx * 0.45), Math.round(cutLineY - 2 - bOff), 2, 2);
        ctx.fillRect(Math.round(screenX + rx * 0.35), Math.round(cutLineY - 6 - ((bOff + 7) % 14)), 2, 2);
      }
      ctx.restore();
    }
  };

  // ==========================================================================
  // 2. BẢO VỆ TRẠNG THÁI THÚ (CHỐT ĐỨNG YÊN MỚI & THỨC DẬY KHI CƯỠI)
  // ==========================================================================
  const PetStateGuards = {
    wakePet(pet) {
      if (!pet) return;
      pet.resting = false;
      pet.sleeping = false;
      pet.isSleeping = false;
      pet.stayIdleSec = 0;
    },
    lockAnchorOnDismount(pet) {
      if (!pet) return;
      pet.anchorX = pet.x;
      pet.anchorY = pet.y;
      pet.stayIdleSec = 0;
      pet.resting = false;
      pet.sleeping = false;
      pet.isSleeping = false;
    }
  };

  // ==========================================================================
  // 3. TÌM ĐIỂM ĐÁP DỊCH CHUYỂN AN TOÀN NGOÀI HITBOX TRỤ WAYPOINT
  // ==========================================================================
  const TeleportSafeLanding = {
    findSafeLandingPoint(zone, anchorX, anchorY, pillarRadius = 42, isBlockedFn = null) {
      const zw = (zone && zone.width) || 2400;
      const zh = (zone && zone.height) || 1800;
      const rings = [pillarRadius + 44, pillarRadius + 68, pillarRadius + 96];
      for (let ri = 0; ri < rings.length; ri++) {
        const r = rings[ri];
        for (let ai = 0; ai < 12; ai++) {
          // Prefer south side (Math.PI/2) first so player spawns visibly in front of pillar
          const ang = Math.PI / 2 + ai * (Math.PI * 2 / 12);
          const tx = Math.round(anchorX + Math.cos(ang) * r);
          const ty = Math.round(anchorY + Math.sin(ang) * r);
          if (tx < 60 || tx > zw - 60 || ty < 60 || ty > zh - 60) continue;
          if (!isBlockedFn || !isBlockedFn(tx, ty)) return { x: tx, y: ty };
        }
      }
      return {
        x: Math.max(60, Math.min(zw - 60, Math.round(anchorX))),
        y: Math.max(60, Math.min(zh - 60, Math.round(anchorY + pillarRadius + 56)))
      };
    }
  };

  global.KNG.PatchPart1V144 = {
    MountAndWaterRenderer,
    PetStateGuards,
    TeleportSafeLanding
  };
})(typeof window !== 'undefined' ? window : globalThis);
