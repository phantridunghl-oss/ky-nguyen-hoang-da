/**
 * ============================================================================
 * TRỌN BỘ 33 VŨ KHÍ CẦM TAY & ỐNG NHÒM SPYGLASS XOAY 360° (HD PIXEL ART)
 * File: js/models/model_weapons.js (Đợt 3/3)
 * ----------------------------------------------------------------------------
 * Khớp 100% 33 ID vũ khí trong data/items.js (window.KNG.WEAPONS) + spyglass:
 *  - Đồ Đá (7): fists, stone_axe, stone_pick, bone_spear, spiked_club, bow, blowpipe
 *  - Kim Khí (6): iron_axe, iron_pick, iron_sword, repeat_xbow, harpoon_gun, pistol
 *  - Hỏa Lực (10): fire_xbow, ice_xbow, volt_xbow, rifle, shotgun, sniper,
 *                  grenade_launcher, air_tranq, tranq_rifle, acid_gun
 *  - Quang Tử (4): emp_gun, plasma_sword, plasma_rifle, ion_cannon
 *  - Di Vật Boss (6): boss_arachne_bow, boss_wendigo_scythe, boss_ignis_cannon,
 *                     boss_ignis_blade, boss_leviathan_trident, boss_aether_railgun
 *  - Tiện ích (1): spyglass
 *
 * Hiệu năng 120FPS+ Mobile:
 *  - Mỗi vũ khí được lazy-bake 1 lần duy nhất ra Offscreen Canvas có viền 1px #0d0f17.
 *  - 0% ctx.shadowBlur; hiệu ứng vệt chém Slash Arc, giật nòng Recoil, tia lửa
 *    đầu nòng Muzzle Flash & đeo chéo sau lưng Holster đều tối ưu nhẹ tuyệt đối.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const Engine = global.KNG && global.KNG.HeroEngine;
  if (!Engine) return;

  const PX = Engine.PX;
  const _weaponCache = new Map();

  // ==========================================================================
  // 1. BỘ BAKE VŨ KHÍ RA OFFSCREEN CANVAS CÓ VIỀN 1PX SẮC CẠNH
  // ==========================================================================
  function getBakedWeapon(id, w, h, drawFn) {
    let spr = _weaponCache.get(id);
    if (spr) return spr;
    const raw = document.createElement('canvas');
    raw.width = w;
    raw.height = h;
    const ctx = raw.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, PX);
    spr = Engine.applyCrispOutline(raw);
    _weaponCache.set(id, spr);
    return spr;
  }

  // ==========================================================================
  // 2. HIỆU ỨNG CHIẾN ĐẤU (SLASH ARC THEO HỆ, MUZZLE FLASH, ĐEO LƯNG HOLSTER)
  // ==========================================================================
  function drawSlashArc(ctx, swingT, range, color, elem) {
    if (swingT <= 0.02) return;
    const radius = Math.min(48, Math.max(22, (range || 68) * 0.56));
    const alpha = Math.min(0.88, swingT * 1.15);
    const outerCol = elem === 'fire' ? '#ff6a26'
      : elem === 'ice' ? '#5be8ff'
      : elem === 'lightning' ? '#00f7ff'
      : elem === 'poison' ? '#7dff42'
      : (color || '#fff3c4');

    ctx.save();
    ctx.globalAlpha = alpha;
    // Lớp vệt chém ngoài
    ctx.strokeStyle = outerCol;
    ctx.lineWidth = (elem ? 6 : 4.5) * Math.max(0.4, swingT);
    ctx.beginPath();
    ctx.arc(3, 0, radius, -1.05, 1.05);
    ctx.stroke();
    // Lõi trắng sắc bén bên trong
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2 * Math.max(0.35, swingT);
    ctx.beginPath();
    ctx.arc(3, 0, radius - 2, -0.85, 0.85);
    ctx.stroke();
    ctx.restore();
  }

  function drawMuzzleFlash(ctx, mx, my, recoil, color, elem) {
    if (recoil <= 0.42) return;
    const s = recoil;
    const flareCol = elem === 'fire' ? '#ff7b29'
      : elem === 'ice' ? '#66eeff'
      : elem === 'lightning' ? '#00f7ff'
      : elem === 'poison' ? '#8cff4a'
      : (color || '#ffe169');

    ctx.save();
    ctx.globalAlpha = Math.min(0.95, s * 1.1);
    ctx.fillStyle = flareCol;
    ctx.beginPath();
    ctx.moveTo(mx, my - 7 * s);
    ctx.lineTo(mx + 12 * s, my);
    ctx.lineTo(mx, my + 7 * s);
    ctx.lineTo(mx - 2 * s, my);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(mx - 1), Math.round(my - 2.5 * s), Math.round(6 * s), Math.round(5 * s));
    ctx.restore();
  }

  /**
   * Tạo wrapper chuẩn cho 1 vũ khí: xoay 360°, hỗ trợ lật góc trái,
   * vung chém melee / giật nòng ranged / kéo dây cung & đeo chéo sau lưng.
   */
  function registerWeaponSpec(spec) {
    const bw = spec.w || 42;
    const bh = spec.h || 20;
    const gripX = spec.gripX !== undefined ? spec.gripX : 8;
    const gripY = spec.gripY !== undefined ? spec.gripY : Math.floor(bh / 2);
    const muzzleX = spec.muzzleX !== undefined ? spec.muzzleX : (bw - 4 - gripX);

    Engine.registerWeapon(spec.id, {
      id: spec.id,
      kind: spec.kind || 'melee',

      draw(ctx, opts) {
        const spr = getBakedWeapon(spec.id, bw, bh, spec.paint);
        const angle = opts.angle || 0;
        const flipY = Math.abs(angle) > Math.PI / 2;
        const scale = opts.scale || 1.15;
        const player = opts.player || {};
        const swingT = player.swingT || 0;
        const recoil = player.recoil || 0;
        const wMeta = opts.weapon || {};

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(opts.x), Math.round(opts.y));
        ctx.rotate(angle);
        if (flipY) ctx.scale(1, -1);

        // 1) Vệt chém Melee Slash Arc
        if (spec.kind === 'melee' && swingT > 0.02) {
          drawSlashArc(ctx, swingT, wMeta.range || spec.range || 68, wMeta.color || spec.glow, wMeta.elem || spec.elem);
          const sweep = (0.5 - swingT) * (spec.sweepAmp || 2.15);
          ctx.rotate(sweep);
        }

        // 2) Giật nòng súng / kéo cung
        const kick = (spec.kind === 'ranged' || spec.kind === 'gun') ? (-recoil * (spec.kickAmp || 6.5)) : 0;
        const thrust = (spec.kind === 'spear' && swingT > 0.02) ? (Math.sin(swingT * Math.PI) * 11) : 0;
        if (spec.kind === 'spear' && swingT > 0.02) {
          drawSlashArc(ctx, swingT * 0.8, wMeta.range || 76, wMeta.color || spec.glow, wMeta.elem || spec.elem);
        }

        ctx.translate(Math.round(kick + thrust), 0);

        // 3) Vẽ sprite vũ khí đã bake (1px outline sắc nét)
        ctx.drawImage(
          spr,
          Math.round(-gripX * scale),
          Math.round(-gripY * scale),
          Math.round(bw * scale),
          Math.round(bh * scale)
        );

        // 4) Hiệu ứng dây cung kéo căng (bow / boss_arachne_bow)
        if (spec.kind === 'bow' && recoil > 0.1) {
          const pull = Math.min(5, recoil * 6) * scale;
          ctx.strokeStyle = spec.id === 'boss_arachne_bow' ? '#a6ff66' : '#f0ead8';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(Math.round((gripX + 2) * scale - gripX * scale), Math.round(-7 * scale));
          ctx.lineTo(Math.round(-pull), 0);
          ctx.lineTo(Math.round((gripX + 2) * scale - gripX * scale), Math.round(7 * scale));
          ctx.stroke();
        }

        // 5) Tia lửa đầu nòng (gun / cannon / railgun)
        if (spec.kind === 'gun' && recoil > 0.42) {
          drawMuzzleFlash(ctx, muzzleX * scale, 0, recoil, wMeta.color || spec.glow, wMeta.elem || spec.elem);
        }

        ctx.restore();
      },

      /** Đeo chéo gọn gàng sau lưng khi nhân vật quay lưng (dir === 'up') và không tấn công */
      drawHolster(ctx, opts) {
        if (spec.noHolster) return;
        const spr = getBakedWeapon(spec.id, bw, bh, spec.paint);
        const scale = (opts.scale || 1.15) * 0.86;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(opts.x), Math.round(opts.y));
        ctx.rotate(-0.78);
        ctx.drawImage(
          spr,
          Math.round((-bw * 0.45) * scale),
          Math.round((-bh * 0.5) * scale),
          Math.round(bw * scale),
          Math.round(bh * scale)
        );
        ctx.restore();
      }
    });
  }

  // ==========================================================================
  // 3. ĐĂNG KÝ TRỌN BỘ 33 VŨ KHÍ + ỐNG NHÒM SPYGLASS
  // ==========================================================================

  // --- [01] TAY KHÔNG (fists) ---
  registerWeaponSpec({
    id: 'fists', kind: 'melee', w: 16, h: 12, gripX: 4, gripY: 6, noHolster: true,
    paint(ctx, px) {
      px.shadedRound(ctx, 5, 3, 6, 6, '#fad2b0', '#e6b48c', '#b8815c');
      px.hline(ctx, 7, 4, 2, '#fff0e0');
    }
  });

  // --- [02] RÌU ĐÁ (stone_axe) ---
  registerWeaponSpec({
    id: 'stone_axe', kind: 'melee', w: 32, h: 20, gripX: 6, gripY: 11,
    paint(ctx, px) {
      px.shadedBox(ctx, 3, 10, 22, 3, '#a67244', '#784e2b', '#4d3019');
      px.shadedRound(ctx, 17, 3, 9, 9, '#b5c0cc', '#84909e', '#56606b');
      px.vline(ctx, 25, 4, 7, '#e4ecf5'); // Cạnh sắc đá ghè
      px.rect(ctx, 18, 9, 5, 4, '#d4b483'); // Dây buộc sợi
    }
  });

  // --- [03] CUỐC ĐÁ (stone_pick) ---
  registerWeaponSpec({
    id: 'stone_pick', kind: 'melee', w: 32, h: 22, gripX: 6, gripY: 11,
    paint(ctx, px) {
      px.shadedBox(ctx, 3, 10, 21, 3, '#a67244', '#784e2b', '#4d3019');
      px.shadedBox(ctx, 19, 3, 4, 16, '#b5c0cc', '#84909e', '#56606b');
      px.rect(ctx, 22, 4, 4, 3, '#9aa6b5'); px.rect(ctx, 25, 6, 3, 2, '#d6e0eb');
      px.rect(ctx, 22, 15, 4, 3, '#9aa6b5'); px.rect(ctx, 25, 14, 3, 2, '#d6e0eb');
      px.rect(ctx, 18, 9, 5, 4, '#d4b483');
    }
  });

  // --- [04] GIÁO GỖ / XƯƠNG (bone_spear) ---
  registerWeaponSpec({
    id: 'bone_spear', kind: 'spear', w: 44, h: 14, gripX: 12, gripY: 7,
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 6, 28, 3, '#a67244', '#784e2b', '#4d3019');
      px.rect(ctx, 27, 5, 3, 5, '#b84232'); // Dây buộc đỏ
      px.shadedBox(ctx, 30, 4, 6, 6, '#fff8e6', '#e6dac0', '#b8a98a');
      px.rect(ctx, 36, 5, 4, 4, '#fff8e6');
      px.rect(ctx, 40, 6, 2, 2, '#ffffff');
    }
  });

  // --- [05] CHÙY GAI (spiked_club) ---
  registerWeaponSpec({
    id: 'spiked_club', kind: 'melee', w: 34, h: 18, gripX: 6, gripY: 9,
    paint(ctx, px) {
      px.shadedBox(ctx, 3, 8, 10, 3, '#8f5e36', '#633e20', '#3d2512');
      px.shadedRound(ctx, 12, 5, 17, 9, '#b88253', '#8c5d35', '#57371c');
      // Gai xương cắm quanh thân chùy
      px.rect(ctx, 16, 2, 2, 3, '#f7f0dc'); px.rect(ctx, 23, 2, 2, 3, '#f7f0dc');
      px.rect(ctx, 19, 14, 2, 3, '#f7f0dc'); px.rect(ctx, 26, 13, 2, 3, '#f7f0dc');
      px.rect(ctx, 29, 8, 3, 2, '#f7f0dc');
    }
  });

  // --- [06] CUNG SĂN (bow) ---
  registerWeaponSpec({
    id: 'bow', kind: 'bow', w: 26, h: 26, gripX: 10, gripY: 13,
    paint(ctx, px) {
      // Thân cung gỗ uốn cong
      px.line(ctx, 10, 2, 16, 6, '#a67244'); px.line(ctx, 11, 2, 17, 6, '#6e4728');
      px.shadedBox(ctx, 15, 6, 3, 14, '#c78f56', '#8f5e32', '#57361a');
      px.line(ctx, 16, 20, 10, 24, '#a67244'); px.line(ctx, 17, 20, 11, 24, '#6e4728');
      // Dây cung & mũi tên sẵn sàng
      px.vline(ctx, 10, 3, 20, '#e8e2d5');
      px.hline(ctx, 8, 13, 14, '#d9b582');
      px.rect(ctx, 21, 12, 3, 3, '#c8d4e0'); // Đầu tên
      px.rect(ctx, 6, 12, 3, 3, '#e0ff82');  // Lông đuôi
    }
  });

  // --- [07] ỐNG THỔI MÊ (blowpipe) ---
  registerWeaponSpec({
    id: 'blowpipe', kind: 'gun', w: 34, h: 12, gripX: 7, gripY: 6, kickAmp: 2.5, glow: '#9eff78',
    paint(ctx, px) {
      px.shadedBox(ctx, 3, 5, 27, 3, '#7de06c', '#459e42', '#266128');
      px.vline(ctx, 11, 5, 3, '#1e4a20'); px.vline(ctx, 20, 5, 3, '#1e4a20');
      px.rect(ctx, 26, 4, 4, 5, '#b8f77e'); // Đầu ống phủ thuốc mê
    }
  });

  // --- [08] RÌU SẮT (iron_axe) ---
  registerWeaponSpec({
    id: 'iron_axe', kind: 'melee', w: 34, h: 22, gripX: 6, gripY: 11, glow: '#a8d1f0',
    paint(ctx, px) {
      px.shadedBox(ctx, 3, 10, 24, 3, '#8f5e36', '#613c20', '#3d2412');
      px.shadedRound(ctx, 18, 2, 11, 10, '#d6ebff', '#8fb6d9', '#4d6b87', '#ffffff');
      px.vline(ctx, 28, 3, 8, '#ffffff');
      px.rect(ctx, 21, 10, 4, 3, '#4d6b87');
    }
  });

  // --- [09] CUỐC SẮT (iron_pick) ---
  registerWeaponSpec({
    id: 'iron_pick', kind: 'melee', w: 34, h: 24, gripX: 6, gripY: 12, glow: '#98bdd9',
    paint(ctx, px) {
      px.shadedBox(ctx, 3, 11, 22, 3, '#8f5e36', '#613c20', '#3d2412');
      px.shadedBox(ctx, 20, 3, 4, 18, '#d6ebff', '#8fb6d9', '#4d6b87');
      px.rect(ctx, 24, 4, 4, 3, '#b8d7f2'); px.rect(ctx, 28, 6, 3, 2, '#ffffff');
      px.rect(ctx, 24, 17, 4, 3, '#b8d7f2'); px.rect(ctx, 28, 16, 3, 2, '#ffffff');
    }
  });

  // --- [10] KIẾM THÉP (iron_sword) ---
  registerWeaponSpec({
    id: 'iron_sword', kind: 'melee', w: 40, h: 16, gripX: 8, gripY: 8, glow: '#d9ebff',
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 7, 7, 3, '#8f5e36', '#5e3a1f', '#382211');
      px.rect(ctx, 1, 6, 2, 5, '#f2c85b'); // Chuôi vàng
      px.shadedBox(ctx, 9, 3, 3, 11, '#ffe699', '#e0b13a', '#8c6918'); // Chắn kiếm
      px.shadedBox(ctx, 12, 6, 22, 5, '#eef6ff', '#a8c3db', '#5c758c');
      px.hline(ctx, 13, 7, 20, '#ffffff'); // Sống lưỡi sáng
      px.rect(ctx, 34, 7, 4, 3, '#eef6ff');
      px.rect(ctx, 38, 8, 1, 1, '#ffffff');
    }
  });

  // --- [11..14] BỘ NỎ (repeat_xbow, fire_xbow, ice_xbow, volt_xbow) ---
  function registerCrossbow(id, boltLight, boltMid, elem) {
    registerWeaponSpec({
      id, kind: 'gun', w: 34, h: 24, gripX: 8, gripY: 12, kickAmp: 4, elem, glow: boltLight,
      paint(ctx, px) {
        px.shadedBox(ctx, 3, 10, 20, 4, '#a67244', '#704928', '#452b15');
        px.shadedBox(ctx, 15, 3, 4, 18, '#9aa8b8', '#5e6d7d', '#343e4a'); // Cánh cung thép
        px.line(ctx, 16, 4, 8, 12, '#dce4ed');
        px.line(ctx, 16, 20, 8, 12, '#dce4ed');
        // Mũi tên nguyên tố phát sáng
        px.shadedBox(ctx, 12, 11, 16, 2, boltLight, boltMid, boltMid);
        px.rect(ctx, 27, 10, 4, 4, boltLight);
        px.dot(ctx, 29, 11, '#ffffff');
      }
    });
  }
  registerCrossbow('repeat_xbow', '#ffe082', '#d4a33b', null);
  registerCrossbow('fire_xbow', '#ffb84d', '#ff5722', 'fire');
  registerCrossbow('ice_xbow', '#c4f8ff', '#29d4ff', 'ice');
  registerCrossbow('volt_xbow', '#fff580', '#ffd000', 'lightning');

  // --- [15] SÚNG LAO MÓC (harpoon_gun) ---
  registerWeaponSpec({
    id: 'harpoon_gun', kind: 'gun', w: 40, h: 16, gripX: 8, gripY: 9, kickAmp: 5.5, glow: '#8ad4e8',
    paint(ctx, px) {
      px.shadedBox(ctx, 4, 9, 5, 6, '#704928', '#4d311a', '#2e1c0e');
      px.shadedBox(ctx, 5, 6, 20, 5, '#7391ad', '#47617a', '#28394a');
      px.hline(ctx, 12, 7, 22, '#c8e4f5'); // Thân lao thép
      px.rect(ctx, 32, 5, 5, 5, '#e8f7ff'); // Ngạnh móc lao
      px.rect(ctx, 37, 7, 2, 2, '#ffffff');
    }
  });

  // --- [16] SÚNG LỤC (pistol) ---
  registerWeaponSpec({
    id: 'pistol', kind: 'gun', w: 24, h: 16, gripX: 7, gripY: 9, kickAmp: 5, glow: '#ffe899',
    paint(ctx, px) {
      px.shadedBox(ctx, 5, 8, 5, 6, '#7a5233', '#52341f', '#301d10');
      px.shadedBox(ctx, 6, 4, 14, 5, '#96a3b3', '#5a6675', '#323a45');
      px.hline(ctx, 7, 5, 12, '#cfdbe8');
      px.rect(ctx, 19, 5, 2, 3, '#232933');
    }
  });

  // --- [17] SÚNG TRƯỜNG (rifle) ---
  registerWeaponSpec({
    id: 'rifle', kind: 'gun', w: 38, h: 16, gripX: 10, gripY: 9, kickAmp: 5.5, glow: '#ffd966',
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 7, 10, 5, '#8c5a32', '#613c1f', '#3b2311'); // Báng gỗ
      px.shadedBox(ctx, 11, 5, 16, 5, '#6e7c8c', '#45505e', '#262d36'); // Thân súng
      px.shadedBox(ctx, 16, 10, 4, 5, '#3b4452', '#262d36', '#181c24'); // Băng đạn
      px.shadedBox(ctx, 27, 6, 9, 3, '#8a99ab', '#525f6e', '#2d3540');  // Nòng dài
    }
  });

  // --- [18] SHOTGUN (shotgun) ---
  registerWeaponSpec({
    id: 'shotgun', kind: 'gun', w: 36, h: 16, gripX: 9, gripY: 9, kickAmp: 8, glow: '#ffae42',
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 8, 9, 5, '#8f582c', '#5e371a', '#38200d');
      px.shadedBox(ctx, 10, 5, 22, 4, '#7d8a99', '#495461', '#282f38'); // Nòng đôi dày
      px.shadedBox(ctx, 16, 9, 10, 3, '#a66938', '#734622', '#472a13'); // Ốp tay kéo bơm
      px.rect(ctx, 32, 5, 2, 5, '#262c33');
    }
  });

  // --- [19] SNIPER (sniper) ---
  registerWeaponSpec({
    id: 'sniper', kind: 'gun', w: 46, h: 18, gripX: 11, gripY: 10, kickAmp: 8.5, glow: '#fff3a1',
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 8, 10, 5, '#4c5966', '#2e3842', '#1a2026');
      px.shadedBox(ctx, 11, 7, 17, 5, '#68798a', '#3d4a57', '#222a33');
      px.shadedBox(ctx, 14, 3, 12, 3, '#8ea4ba', '#495866', '#222b33'); // Ống ngắm dài
      px.dot(ctx, 25, 4, '#2ae8ff'); // Kính ngắm quang học
      px.shadedBox(ctx, 28, 8, 15, 2, '#99adc2', '#526170', '#2b343d'); // Nòng siêu dài
      px.rect(ctx, 42, 7, 3, 4, '#36414d'); // Loa che lửa đầu nòng
    }
  });

  // --- [20] SÚNG PHÓNG LỰU (grenade_launcher) ---
  registerWeaponSpec({
    id: 'grenade_launcher', kind: 'gun', w: 36, h: 18, gripX: 9, gripY: 10, kickAmp: 8, elem: 'fire', glow: '#ff8a3d',
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 8, 9, 5, '#4f5761', '#31373d', '#1c2024');
      px.shadedRound(ctx, 12, 5, 10, 9, '#7a8796', '#4d5863', '#2a3138'); // Ổ xoay 6 viên
      px.shadedBox(ctx, 22, 6, 11, 7, '#ffad42', '#cc6b1d', '#7a3b0b');  // Nòng phóng rộng
      px.rect(ctx, 32, 6, 2, 7, '#262b33');
    }
  });

  // --- [21] SÚNG HƠI GÂY MÊ (air_tranq) ---
  registerWeaponSpec({
    id: 'air_tranq', kind: 'gun', w: 34, h: 16, gripX: 9, gripY: 9, kickAmp: 4, glow: '#8dff75',
    paint(ctx, px) {
      px.shadedBox(ctx, 3, 8, 8, 5, '#785032', '#4f331e', '#301d10');
      px.shadedBox(ctx, 10, 6, 18, 4, '#608c6f', '#385c45', '#1f3628');
      px.shadedBox(ctx, 14, 10, 10, 3, '#b8ffd0', '#5ee687', '#2b8a4b'); // Bình khí nén gây mê
      px.rect(ctx, 28, 7, 4, 2, '#9eff78');
    }
  });

  // --- [22] SÚNG ĐIỆN TỪ GÂY MÊ (tranq_rifle) ---
  registerWeaponSpec({
    id: 'tranq_rifle', kind: 'gun', w: 40, h: 16, gripX: 10, gripY: 9, kickAmp: 4.5, glow: '#5eff9e',
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 7, 10, 5, '#3b5247', '#23332c', '#141f1a');
      px.shadedBox(ctx, 11, 5, 20, 6, '#57826c', '#335243', '#1c3027');
      px.hline(ctx, 15, 7, 14, '#5eff9e'); // Ống dẫn thuốc mê phát sáng
      px.shadedBox(ctx, 31, 6, 7, 3, '#a6ffd0', '#4ad488', '#227548');
    }
  });

  // --- [23] SÚNG AXIT (acid_gun) ---
  registerWeaponSpec({
    id: 'acid_gun', kind: 'gun', w: 36, h: 18, gripX: 9, gripY: 10, kickAmp: 5, elem: 'poison', glow: '#6dff45',
    paint(ctx, px) {
      px.shadedBox(ctx, 3, 8, 8, 5, '#43523c', '#293324', '#161c14');
      px.shadedBox(ctx, 10, 6, 18, 6, '#627858', '#3c4d35', '#222b1e');
      px.shadedRound(ctx, 14, 2, 9, 5, '#b8ff75', '#6dff45', '#349e1c'); // Bình chứa axit xanh lục
      px.rect(ctx, 28, 6, 6, 5, '#6dff45');
    }
  });

  // --- [24] SÚNG XUNG ĐIỆN EMP (emp_gun) ---
  registerWeaponSpec({
    id: 'emp_gun', kind: 'gun', w: 38, h: 18, gripX: 9, gripY: 10, kickAmp: 5, elem: 'lightning', glow: '#2ae8ff',
    paint(ctx, px) {
      px.shadedBox(ctx, 3, 8, 8, 5, '#384e66', '#213142', '#131d29');
      px.shadedBox(ctx, 10, 5, 18, 7, '#587ea3', '#324e6b', '#1b2d40');
      // 3 vòng đồng tụ xung điện
      px.vline(ctx, 28, 4, 9, '#2ae8ff');
      px.vline(ctx, 31, 5, 7, '#a8fbff');
      px.vline(ctx, 34, 6, 5, '#ffffff');
      px.rect(ctx, 15, 7, 8, 3, '#2ae8ff');
    }
  });

  // --- [25] KIẾM QUANG TỬ (plasma_sword) ---
  registerWeaponSpec({
    id: 'plasma_sword', kind: 'melee', w: 42, h: 16, gripX: 8, gripY: 8, elem: 'lightning', glow: '#00f2ff',
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 6, 8, 4, '#5a6e85', '#334152', '#1b2430');
      px.rect(ctx, 9, 4, 3, 8, '#00f2ff'); // Bộ phát quang
      // Lưỡi kiếm năng lượng cyan sáng rực
      px.shadedBox(ctx, 12, 5, 25, 6, '#9efaff', '#00f2ff', '#0099cc');
      px.hline(ctx, 13, 7, 24, '#ffffff');
      px.hline(ctx, 13, 8, 22, '#ffffff');
      px.rect(ctx, 37, 6, 3, 4, '#9efaff');
    }
  });

  // --- [26] SÚNG PLASMA (plasma_rifle) ---
  registerWeaponSpec({
    id: 'plasma_rifle', kind: 'gun', w: 40, h: 18, gripX: 10, gripY: 10, kickAmp: 5.5, elem: 'lightning', glow: '#38f9ff',
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 8, 10, 5, '#344c66', '#1f3042', '#121c29');
      px.shadedBox(ctx, 11, 5, 20, 7, '#587da3', '#304c69', '#192a3d');
      px.rect(ctx, 15, 7, 13, 3, '#38f9ff');
      px.hline(ctx, 16, 8, 11, '#ffffff');
      px.shadedBox(ctx, 31, 6, 7, 5, '#8ceeff', '#26b5d9', '#126480');
    }
  });

  // --- [27] ĐẠI BÁC ION (ion_cannon) ---
  registerWeaponSpec({
    id: 'ion_cannon', kind: 'gun', w: 44, h: 20, gripX: 11, gripY: 11, kickAmp: 9, elem: 'lightning', glow: '#a8fbff',
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 8, 10, 6, '#3b495e', '#232c3b', '#131924');
      px.shadedRound(ctx, 11, 4, 22, 12, '#6c85a6', '#3d516b', '#1e2a3b');
      px.rect(ctx, 16, 7, 14, 6, '#00e5ff');
      px.hline(ctx, 17, 9, 12, '#ffffff');
      px.shadedBox(ctx, 33, 5, 9, 10, '#a8fbff', '#38c7e8', '#196c87');
    }
  });

  // ==========================================================================
  // 4. 6 THẦN KHÍ DI VẬT BOSS (LEGENDARY BOSS RELICS)
  // ==========================================================================

  // --- [28] CUNG KÉP ĐỘC NHA ARACHNE (boss_arachne_bow) ---
  registerWeaponSpec({
    id: 'boss_arachne_bow', kind: 'bow', w: 30, h: 30, gripX: 11, gripY: 15, elem: 'poison', glow: '#7dff42',
    paint(ctx, px) {
      // Cánh cung chitin tím đen + nanh nhện xanh độc
      px.line(ctx, 10, 2, 18, 7, '#7552ad'); px.line(ctx, 11, 2, 19, 7, '#342152');
      px.shadedBox(ctx, 17, 7, 4, 16, '#573d80', '#34244d', '#1c1429');
      px.line(ctx, 18, 23, 10, 28, '#7552ad'); px.line(ctx, 19, 23, 11, 28, '#342152');
      // 2 nanh phát sáng ở 2 đầu cánh cung
      px.rect(ctx, 8, 2, 3, 3, '#7dff42');
      px.rect(ctx, 8, 25, 3, 3, '#7dff42');
      // Dây tơ phát quang & mũi tên độc kép
      px.vline(ctx, 10, 4, 22, '#a6ff66');
      px.hline(ctx, 8, 14, 17, '#7dff42');
      px.hline(ctx, 8, 16, 17, '#7dff42');
      px.rect(ctx, 24, 13, 4, 5, '#c8ff80');
    }
  });

  // --- [29] LƯỠI HÁI HÀN BĂNG WENDIGO (boss_wendigo_scythe) ---
  registerWeaponSpec({
    id: 'boss_wendigo_scythe', kind: 'melee', w: 46, h: 28, gripX: 10, gripY: 16, elem: 'ice', glow: '#5be8ff', sweepAmp: 2.35,
    paint(ctx, px) {
      // Cán xương băng dài
      px.shadedBox(ctx, 2, 15, 32, 3, '#b5e8ff', '#5c94b8', '#2c4d66');
      // Lưỡi hái tinh thể băng cong dài sắc lẹm
      px.shadedRound(ctx, 30, 3, 10, 14, '#eefaff', '#7ef5ff', '#289ec9');
      px.shadedBox(ctx, 24, 2, 9, 5, '#ffffff', '#9ef5ff', '#3bb4e0');
      px.rect(ctx, 20, 4, 5, 3, '#ccf8ff');
      px.vline(ctx, 39, 5, 10, '#ffffff');
    }
  });

  // --- [30] ĐẠI PHÁO DUNG NHAM IGNIS (boss_ignis_cannon) ---
  registerWeaponSpec({
    id: 'boss_ignis_cannon', kind: 'gun', w: 46, h: 22, gripX: 11, gripY: 12, kickAmp: 10, elem: 'fire', glow: '#ff6a26',
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 9, 10, 6, '#4a2a22', '#2e1812', '#1a0c09');
      // Thân pháo hắc diện thạch nứt mạch dung nham
      px.shadedRound(ctx, 11, 4, 24, 14, '#5e3c34', '#38221d', '#1c100d');
      px.rect(ctx, 15, 7, 16, 3, '#ff6a26');
      px.hline(ctx, 16, 8, 14, '#ffe066');
      px.rect(ctx, 18, 12, 11, 2, '#ff4d1a');
      // Miệng pháo hàm rồng lửa
      px.shadedBox(ctx, 35, 5, 9, 12, '#ff9436', '#d94816', '#7d2008');
      px.rect(ctx, 41, 7, 3, 8, '#ffe066');
    }
  });

  // --- [31] ĐẠI KIẾM HỎA LONG (boss_ignis_blade) ---
  registerWeaponSpec({
    id: 'boss_ignis_blade', kind: 'melee', w: 46, h: 20, gripX: 9, gripY: 10, elem: 'fire', glow: '#ff9436', sweepAmp: 2.3,
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 8, 8, 4, '#593326', '#381e15', '#1f0f0a');
      px.shadedBox(ctx, 9, 4, 4, 12, '#ffe066', '#d98a26', '#7a440d'); // Chắn kiếm sừng rồng
      // Bản đại kiếm rộng rực lửa
      px.shadedBox(ctx, 13, 6, 26, 8, '#ffba52', '#e8521a', '#7a1c08');
      px.hline(ctx, 15, 9, 23, '#fff099');
      px.hline(ctx, 15, 10, 21, '#ffffff');
      px.rect(ctx, 39, 7, 5, 6, '#ff9436');
      px.rect(ctx, 44, 9, 2, 2, '#fff099');
    }
  });

  // --- [32] ĐINH BA LÔI THỦY LEVIATHAN (boss_leviathan_trident) ---
  registerWeaponSpec({
    id: 'boss_leviathan_trident', kind: 'spear', w: 48, h: 20, gripX: 14, gripY: 10, elem: 'lightning', glow: '#36f5ff',
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 9, 30, 3, '#4dc7e8', '#1e719c', '#0e3c59');
      px.rect(ctx, 29, 7, 4, 7, '#ffe066'); // Cổ đinh ba vàng
      // 3 mũi đinh ba lôi thủy sáng chói
      px.shadedBox(ctx, 33, 3, 11, 3, '#c4fbff', '#36f5ff', '#168ab8');
      px.shadedBox(ctx, 33, 9, 14, 3, '#ffffff', '#36f5ff', '#168ab8');
      px.shadedBox(ctx, 33, 15, 11, 3, '#c4fbff', '#36f5ff', '#168ab8');
    }
  });

  // --- [33] SÚNG PHÁO TỪ TRƯỜNG RAILGUN AETHER (boss_aether_railgun) ---
  registerWeaponSpec({
    id: 'boss_aether_railgun', kind: 'gun', w: 50, h: 20, gripX: 11, gripY: 11, kickAmp: 10, elem: 'lightning', glow: '#00f7ff',
    paint(ctx, px) {
      px.shadedBox(ctx, 2, 8, 10, 6, '#384663', '#20293d', '#111624');
      px.shadedBox(ctx, 11, 5, 16, 10, '#5a7099', '#2f3d59', '#171f30');
      px.rect(ctx, 14, 7, 10, 6, '#ffe066'); // Lõi năng lượng Aether vàng-cyan
      px.rect(ctx, 16, 8, 6, 4, '#00f7ff');
      // 2 thanh ray từ trường song song dài vươn ra trước
      px.shadedBox(ctx, 27, 5, 20, 3, '#b8d0f2', '#4a648c', '#1e2c45');
      px.shadedBox(ctx, 27, 12, 20, 3, '#b8d0f2', '#4a648c', '#1e2c45');
      // Tia lõi plasma chạy giữa 2 thanh ray
      px.hline(ctx, 27, 9, 21, '#00f7ff');
      px.hline(ctx, 28, 10, 19, '#ffffff');
    }
  });

  // --- [34] ỐNG NHÒM SPYGLASS (spyglass) ---
  registerWeaponSpec({
    id: 'spyglass', kind: 'tool', w: 22, h: 12, gripX: 4, gripY: 6, noHolster: true,
    paint(ctx, px) {
      px.shadedBox(ctx, 3, 4, 6, 4, '#ffe28a', '#c9932c', '#7a5212');
      px.shadedBox(ctx, 9, 3, 6, 6, '#ffea9e', '#d9a43b', '#875c15');
      px.shadedBox(ctx, 15, 2, 5, 8, '#9ef5ff', '#2ad4ff', '#14779c'); // Thấu kính xanh ngọc
      px.vline(ctx, 19, 3, 6, '#ffffff');
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);