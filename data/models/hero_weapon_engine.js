/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP — HD PIXEL ART HERO, ARMOR & WEAPON ENGINE
 * File: js/models/hero_weapon_engine.js (Đợt 1/3)
 * ----------------------------------------------------------------------------
 * Chuẩn mỹ thuật:
 *  - HD Pixel Art 48x48 sắc nét (imageSmoothingEnabled = false), viền 1px #0d0f17
 *  - Đổ bóng khối 3–4 cấp độ (không dithering vụn, không ctx.shadowBlur)
 *  - Lazy Offscreen Sprite Sheet Cache (chỉ bake 1 lần khi đổi Tướng/Giáp -> 120FPS+ Mobile)
 *  - Chuẩn Điểm Neo Đế Chân (Bottom-Center Foot Anchor: x = 24, y = 44)
 *  - Trọn bộ 4 hướng (down, up, left, right) & đầy đủ trạng thái:
 *    idle, walk, run, crouch_walk, ride_saddle, swim, dive, hurt, dash, dead
 * ============================================================================
 */
(function (global) {
  'use strict';

  global.KNG = global.KNG || {};
  global.CUSTOM_HERO_MODELS = global.CUSTOM_HERO_MODELS || {};
  global.CUSTOM_ARMOR_MODELS = global.CUSTOM_ARMOR_MODELS || {};
  global.CUSTOM_WEAPON_MODELS = global.CUSTOM_WEAPON_MODELS || {};

  const GRID = 48;            // Lưới pixel logic 48x48 HD
  const FOOT_X = 24;          // Điểm neo giữa hai đế chân (trục X)
  const FOOT_Y = 44;          // Điểm neo mặt tiếp đất đế giày (trục Y)
  const SADDLE_Y = 34;        // Điểm neo đáy hông khi ngồi yên thú (ride_saddle)
  const MAX_CACHE_ENTRIES = 512;

  // ==========================================================================
  // 1. PRIMITIVES PIXEL ART 3-4 CẤP ĐỘ (0% shadowBlur, 0% dithering vụn)
  // ==========================================================================
  const PX = {
    GRID,
    FOOT_X,
    FOOT_Y,
    SADDLE_Y,

    /** Hình chữ nhật nguyên pixel */
    rect(ctx, x, y, w, h, color) {
      if (w <= 0 || h <= 0 || !color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
    },

    /** 1 pixel đơn */
    dot(ctx, x, y, color) {
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x | 0, y | 0, 1, 1);
    },

    /** Đường ngang 1px */
    hline(ctx, x, y, len, color) {
      if (len <= 0 || !color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x | 0, y | 0, len | 0, 1);
    },

    /** Đường dọc 1px */
    vline(ctx, x, y, len, color) {
      if (len <= 0 || !color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x | 0, y | 0, 1, len | 0);
    },

    /**
     * Khối hộp đổ bóng 3 cấp (Ánh sáng từ trên-trái xuống dưới-phải)
     * cLight: cạnh sáng trên/trái | cMid: thân chính | cDark: cạnh tối dưới/phải
     */
    shadedBox(ctx, x, y, w, h, cLight, cMid, cDark) {
      x |= 0; y |= 0; w |= 0; h |= 0;
      if (w <= 0 || h <= 0) return;
      ctx.fillStyle = cMid;
      ctx.fillRect(x, y, w, h);
      if (cLight && w >= 2 && h >= 2) {
        ctx.fillStyle = cLight;
        ctx.fillRect(x, y, w - 1, 1);
        ctx.fillRect(x, y, 1, h - 1);
      }
      if (cDark && w >= 2 && h >= 2) {
        ctx.fillStyle = cDark;
        ctx.fillRect(x + 1, y + h - 1, w - 1, 1);
        ctx.fillRect(x + w - 1, y + 1, 1, h - 1);
      }
    },

    /**
     * Khối bo góc pixel (cắt 4 góc 1px để tạo hình đầu, vai, mũ, ủng mềm mại)
     * Tuyệt đối tránh cảm giác ghép hình vuông thô.
     */
    shadedRound(ctx, x, y, w, h, cLight, cMid, cDark, cSpec) {
      x |= 0; y |= 0; w |= 0; h |= 0;
      if (w < 3 || h < 3) {
        this.shadedBox(ctx, x, y, w, h, cLight, cMid, cDark);
        return;
      }
      ctx.fillStyle = cMid;
      ctx.fillRect(x + 1, y, w - 2, h);
      ctx.fillRect(x, y + 1, w, h - 2);

      if (cLight) {
        ctx.fillStyle = cLight;
        ctx.fillRect(x + 1, y, w - 3, 1);
        ctx.fillRect(x, y + 1, 1, h - 3);
      }
      if (cDark) {
        ctx.fillStyle = cDark;
        ctx.fillRect(x + 2, y + h - 1, w - 3, 1);
        ctx.fillRect(x + w - 1, y + 2, 1, h - 3);
      }
      if (cSpec && w >= 5 && h >= 4) {
        ctx.fillStyle = cSpec;
        ctx.fillRect(x + 2, y + 1, Math.max(1, (w * 0.35) | 0), 1);
      }
    },

    /**
     * Vẽ mắt HD Pixel Art 2x2 hoặc 2x3 có điểm sáng & chớp mắt
     */
    drawEye(ctx, x, y, irisCol, blink, isProfile) {
      x |= 0; y |= 0;
      if (blink) {
        this.hline(ctx, x, y + 1, 2, '#1a1418');
        return;
      }
      if (isProfile) {
        this.rect(ctx, x, y, 2, 2, '#14131c');
        this.dot(ctx, x, y, '#ffffff');
        this.dot(ctx, x + 1, y + 1, irisCol || '#2b7a4b');
      } else {
        this.rect(ctx, x, y, 2, 3, '#14131c');
        this.dot(ctx, x, y, '#ffffff');
        this.dot(ctx, x, y + 2, irisCol || '#2b7a4b');
        this.dot(ctx, x + 1, y + 2, irisCol || '#2b7a4b');
      }
    },

    /**
     * Vẽ đoạn thẳng pixel Bresenham (dùng cho dây cung, dây cương, quai đeo chéo)
     */
    line(ctx, x0, y0, x1, y1, color) {
      x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
      ctx.fillStyle = color;
      let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
      let dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      while (true) {
        ctx.fillRect(x0, y0, 1, 1);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }
  };

  // ==========================================================================
  // 2. KHUNG XƯƠNG DÙNG CHUNG (SHARED ANATOMICAL RIG) CHO HERO + ARMOR OVERLAY
  // ==========================================================================
  /**
   * Tính toán tọa độ khớp xương trên lưới 48x48 theo từng pose, dir, frame (0..3).
   * Mọi Tướng (model_hero_1..4) và Lớp Giáp (model_armors.js) đều bám đúng rig này
   * để đảm bảo giáp phủ khít từng pixel mà không lệch khi chạy/ngồi/cưỡi thú!
   */
  function computeRig(pose, dir, frame) {
    const f = ((frame | 0) % 4 + 4) % 4;
    const isSide = (dir === 'left' || dir === 'right');

    // Khung đứng chuẩn (Bottom-Center Foot Anchor = 24, 44)
    const rig = {
      pose,
      dir,
      frame: f,
      isSide,
      // Điểm neo gốc các bộ phận (hệ tọa độ chuẩn hướng 'down'/'up' hoặc 'right', 'left' sẽ tự mirror)
      headX: 18, headY: 9, headW: 12, headH: 11,
      torsoX: 18, torsoY: 20, torsoW: 12, torsoH: 13,
      hipY: 33,
      footY: FOOT_Y,
      leanX: 0,
      // Độ lệch tay/chân theo nhịp bước
      legLY: 0, legRY: 0,
      legLX: 0, legRX: 0,
      armLY: 0, armRY: 0,
      armLX: 0, armRX: 0,
      capeSway: 0,
      capeLift: 0,
      blink: false,
      crouch: false,
      riding: false,
      swimming: false,
      diving: false,
      dead: false,
      // Điểm neo cầm vũ khí & đeo sau lưng (trên lưới 48x48)
      handX: isSide ? 28 : 31,
      handY: 28,
      offHandX: isSide ? 22 : 16,
      offHandY: 28,
      backX: 24,
      backY: 25
    };

    if (pose === 'idle') {
      const breathe = (f === 1 || f === 2) ? 1 : 0;
      rig.headY += breathe;
      rig.torsoY += breathe;
      rig.armLY = breathe;
      rig.armRY = breathe;
      rig.capeSway = [0, 1, 0, -1][f];
      rig.blink = (f === 3);
      rig.handY += breathe;
      rig.offHandY += breathe;
    } else if (pose === 'walk') {
      const bob = (f === 1 || f === 3) ? -1 : 0;
      const stride = [0, 3, 0, -3][f];
      rig.headY += bob;
      rig.torsoY += bob;
      if (isSide) {
        rig.legLX = stride;
        rig.legRX = -stride;
        rig.legLY = f === 1 ? -1 : 0;
        rig.legRY = f === 3 ? -1 : 0;
        rig.armLX = -stride;
        rig.armRX = stride;
      } else {
        rig.legLY = f === 1 ? -2 : (f === 3 ? 1 : 0);
        rig.legRY = f === 3 ? -2 : (f === 1 ? 1 : 0);
        rig.armLY = f === 1 ? 2 : (f === 3 ? -1 : 0);
        rig.armRY = f === 3 ? 2 : (f === 1 ? -1 : 0);
      }
      rig.capeSway = [-1, 1, 1, -1][f];
      rig.handY += bob;
    } else if (pose === 'run') {
      const bob = (f === 1 || f === 3) ? -2 : 0;
      const stride = [2, 5, -2, -5][f];
      rig.leanX = isSide ? 2 : 0;
      rig.headX += rig.leanX;
      rig.torsoX += (isSide ? 1 : 0);
      rig.headY += 1 + bob;
      rig.torsoY += 1 + bob;
      if (isSide) {
        rig.legLX = stride;
        rig.legRX = -stride;
        rig.legLY = f === 1 ? -2 : 0;
        rig.legRY = f === 3 ? -2 : 0;
        rig.armLX = -stride;
        rig.armRX = stride;
      } else {
        rig.legLY = f === 1 ? -3 : (f === 3 ? 1 : 0);
        rig.legRY = f === 3 ? -3 : (f === 1 ? 1 : 0);
        rig.armLY = f === 1 ? 3 : (f === 3 ? -2 : 0);
        rig.armRY = f === 3 ? 3 : (f === 1 ? -2 : 0);
      }
      rig.capeSway = isSide ? (-3 - (f % 2)) : [-2, 2, -2, 2][f];
      rig.capeLift = 2;
      rig.handX += rig.leanX;
      rig.handY += 1 + bob;
    } else if (pose === 'crouch_walk') {
      // Ngồi rón rén (Z): hạ thấp đầu gối và trọng tâm cơ thể 5px
      rig.crouch = true;
      const bob = (f === 1 || f === 3) ? 1 : 0;
      const stride = [0, 2, 0, -2][f];
      rig.leanX = isSide ? 2 : 0;
      rig.headX += rig.leanX;
      rig.headY = 14 + bob;
      rig.torsoY = 24 + bob;
      rig.torsoH = 11;
      rig.hipY = 35 + bob;
      if (isSide) {
        rig.legLX = stride;
        rig.legRX = -stride;
        rig.armLX = -stride;
        rig.armRX = stride;
      } else {
        rig.legLY = f === 1 ? -1 : 0;
        rig.legRY = f === 3 ? -1 : 0;
      }
      rig.capeSway = [-1, 0, 1, 0][f];
      rig.handX += rig.leanX;
      rig.handY = 31 + bob;
      rig.offHandY = 31 + bob;
      rig.backY = 28 + bob;
    } else if (pose === 'ride_saddle') {
      // Tư thế ngồi yên kỵ sĩ: đùi gập chữ L kẹp hai bên yên, 1 tay nắm cương, 1 tay cầm vũ khí
      rig.riding = true;
      const saddleBob = (f === 1 || f === 3) ? -1 : 0;
      rig.headY = 8 + saddleBob;
      rig.torsoY = 19 + saddleBob;
      rig.torsoH = 12;
      rig.hipY = 31 + saddleBob;
      rig.capeSway = isSide ? (-2 - (f % 2)) : [-1, 1, 0, -1][f];
      rig.capeLift = 1;
      rig.handX = isSide ? 29 : 31;
      rig.handY = 26 + saddleBob;
      rig.offHandX = isSide ? 31 : 17; // Tay nắm dây cương phía trước
      rig.offHandY = 27 + saddleBob;
      rig.backY = 24 + saddleBob;
    } else if (pose === 'swim') {
      // Bơi mặt nước: thân trên nổi, tay quạt nước, phần dưới clipped trong nước
      rig.swimming = true;
      const bob = [0, 1, 2, 1][f];
      rig.headY = 13 + bob;
      rig.torsoY = 24 + bob;
      rig.armLX = [0, 3, 1, -2][f];
      rig.armRX = [0, -2, 1, 3][f];
      rig.armLY = [0, -2, 1, 0][f];
      rig.armRY = [0, 0, 1, -2][f];
      rig.handY = 29 + bob;
    } else if (pose === 'dive') {
      // Lặn đáy biển (C): dáng nằm ngang đạp chân vịt + bình O2 sau lưng
      rig.diving = true;
      const kick = [-2, 0, 2, 0][f];
      rig.headY = 16;
      rig.torsoY = 22;
      rig.legLY = kick;
      rig.legRY = -kick;
      rig.armLY = -kick;
      rig.armRY = kick;
      rig.handX = isSide ? 33 : 30;
      rig.handY = 24;
    } else if (pose === 'dead') {
      // Gục xuống nằm ngang chờ hồi sinh 5s
      rig.dead = true;
      rig.headY = 33;
      rig.torsoY = 35;
      rig.blink = true;
    }

    return rig;
  }

  // ==========================================================================
  // 3. VIỀN TỐI 1PX SẮC CẠNH (OUTLINE POST-PASS) & HIT-FLASH 0.12s
  // ==========================================================================
  const OUTLINE_R = 13, OUTLINE_G = 15, OUTLINE_B = 23; // #0d0f17

  function applyCrispOutline(srcCanvas) {
    const w = srcCanvas.width, h = srcCanvas.height;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = false;

    const sdata = srcCanvas.getContext('2d').getImageData(0, 0, w, h).data;
    const oimg = octx.createImageData(w, h);
    const od = oimg.data;

    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const i = (rowOff + x) * 4;
        if (sdata[i + 3] > 24) {
          od[i] = sdata[i];
          od[i + 1] = sdata[i + 1];
          od[i + 2] = sdata[i + 2];
          od[i + 3] = 255;
        } else {
          // Kiểm tra 4 láng giềng trực giao để tạo viền 1px mảnh, sắc cạnh
          const hit =
            (x > 0 && sdata[i - 4 + 3] > 24) ||
            (x < w - 1 && sdata[i + 4 + 3] > 24) ||
            (y > 0 && sdata[i - w * 4 + 3] > 24) ||
            (y < h - 1 && sdata[i + w * 4 + 3] > 24);
          if (hit) {
            od[i] = OUTLINE_R;
            od[i + 1] = OUTLINE_G;
            od[i + 2] = OUTLINE_B;
            od[i + 3] = 255;
          }
        }
      }
    }
    octx.putImageData(oimg, 0, 0);
    return out;
  }

  // Scratch canvas dùng chung cho Hit-Flash trắng 0.12s (0 cấp phát mỗi frame)
  let _flashCanvas = null;
  let _flashCtx = null;

  function ensureFlashCanvas(w, h) {
    if (typeof document === 'undefined') return null;
    if (!_flashCanvas) {
      _flashCanvas = document.createElement('canvas');
      _flashCanvas.width = w;
      _flashCanvas.height = h;
      _flashCtx = _flashCanvas.getContext('2d');
      _flashCtx.imageSmoothingEnabled = false;
    } else if (_flashCanvas.width !== w || _flashCanvas.height !== h) {
      _flashCanvas.width = w;
      _flashCanvas.height = h;
      _flashCtx.imageSmoothingEnabled = false;
    }
    return _flashCanvas;
  }

  function drawSpriteWithTint(ctx, sprite, dx, dy, dw, dh, tintColor, tintAlpha) {
    ctx.drawImage(sprite, dx, dy, dw, dh);
    if (tintAlpha > 0.01 && tintColor) {
      const fc = ensureFlashCanvas(sprite.width, sprite.height);
      if (!fc) return;
      _flashCtx.globalCompositeOperation = 'source-over';
      _flashCtx.clearRect(0, 0, fc.width, fc.height);
      _flashCtx.drawImage(sprite, 0, 0);
      _flashCtx.globalCompositeOperation = 'source-in';
      _flashCtx.fillStyle = tintColor;
      _flashCtx.fillRect(0, 0, fc.width, fc.height);
      _flashCtx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.globalAlpha = Math.min(0.92, tintAlpha);
      ctx.drawImage(fc, dx, dy, dw, dh);
      ctx.restore();
    }
  }

  // ==========================================================================
  // 4. LỚP ĐỒ LẶN / KÍNH LẶN & BÌNH O2 MẶC ĐỊNH KHI LẶN ĐÁY BIỂN (C)
  // ==========================================================================
  function drawDefaultDiveOverlay(ctx, rig, armorId) {
    const dir = rig.dir;
    const isUp = dir === 'up';
    const isSide = rig.isSide;
    const isHighTech = (armorId === 'armor_leviathan' || armorId === 'armor_aether' || armorId === 'armor_quantum');
    const tankMain = isHighTech ? '#1d78a6' : '#d99e26';
    const tankLight = isHighTech ? '#4be8ff' : '#ffe066';
    const tankDark = isHighTech ? '#104463' : '#8c5e0f';

    // Bình dưỡng khí O2 sau lưng (khi lặn nằm ngang hoặc quay lưng)
    if (rig.diving) {
      if (isSide) {
        // Thân nằm ngang đầu bên phải -> bình O2 trên lưng
        PX.shadedRound(ctx, 15, 16, 11, 5, tankLight, tankMain, tankDark);
        PX.rect(ctx, 25, 17, 2, 3, '#c8d6e5'); // Van áp suất
        // Kính lặn xanh ngọc trước mắt
        PX.rect(ctx, 32, 18, 4, 4, '#243447');
        PX.rect(ctx, 33, 19, 3, 2, '#6df7ff');
        PX.dot(ctx, 34, 19, '#ffffff');
      } else if (isUp) {
        // 2 bình O2 song song trên lưng
        PX.shadedRound(ctx, 18, 21, 5, 11, tankLight, tankMain, tankDark);
        PX.shadedRound(ctx, 25, 21, 5, 11, tankLight, tankMain, tankDark);
        PX.hline(ctx, 19, 20, 10, '#c8d6e5');
      } else {
        // Mặt trước: kính lặn & ống thở
        PX.rect(ctx, 19, rig.headY + 4, 10, 4, '#243447');
        PX.rect(ctx, 20, rig.headY + 5, 8, 2, '#6df7ff');
        PX.hline(ctx, 21, rig.headY + 5, 3, '#ffffff');
        PX.rect(ctx, 23, rig.headY + 8, 2, 2, '#3d4c5c');
      }
      return;
    }

    // Khi đang bơi/đứng mà mặc đồ lặn (diving_suit) nhưng chưa có model_armors.js (Đợt 2)
    if (armorId === 'diving_suit') {
      if (isUp) {
        PX.shadedRound(ctx, 19, rig.torsoY + 1, 4, 9, tankLight, tankMain, tankDark);
        PX.shadedRound(ctx, 25, rig.torsoY + 1, 4, 9, tankLight, tankMain, tankDark);
      } else if (isSide) {
        PX.shadedRound(ctx, rig.torsoX - 3, rig.torsoY + 2, 4, 9, tankLight, tankMain, tankDark);
        PX.rect(ctx, rig.headX + 8, rig.headY + 4, 4, 3, '#243447');
        PX.rect(ctx, rig.headX + 9, rig.headY + 5, 3, 2, '#6df7ff');
      } else {
        PX.rect(ctx, rig.headX + 1, rig.headY + 4, 10, 4, '#243447');
        PX.rect(ctx, rig.headX + 2, rig.headY + 5, 8, 2, '#6df7ff');
      }
    }
  }

  // ==========================================================================
  // 5. LAZY OFFSCREEN SPRITE SHEET CACHE (120FPS+ MOBILE SAFE)
  // ==========================================================================
  const Engine = {
    GRID,
    FOOT_X,
    FOOT_Y,
    SADDLE_Y,
    PX,
    computeRig,
    applyCrispOutline,

    _cache: new Map(),
    _hits: 0,
    _misses: 0,

    /** Đăng ký Model Tướng HD */
    registerHero(heroId, modelDef) {
      if (!heroId || !modelDef) return;
      global.CUSTOM_HERO_MODELS[heroId] = modelDef;
      this.invalidateHero(heroId);
    },

    /** Đăng ký Lớp Giáp Trang Bị (Đợt 2: model_armors.js) */
    registerArmor(armorId, armorDef) {
      if (!armorId || !armorDef) return;
      global.CUSTOM_ARMOR_MODELS[armorId] = armorDef;
      this.clearCache();
    },

    /** Đăng ký Vũ Khí Cầm Tay 360° (Đợt 3: model_weapons.js) */
    registerWeapon(weaponId, weaponDef) {
      if (!weaponId || !weaponDef) return;
      global.CUSTOM_WEAPON_MODELS[weaponId] = weaponDef;
    },

    hasHero(heroId) {
      return !!global.CUSTOM_HERO_MODELS[heroId];
    },

    /** Xóa cache riêng 1 Tướng khi hot-reload hoặc đổi trang bị */
    invalidateHero(heroId) {
      const prefix = heroId + '|';
      for (const k of this._cache.keys()) {
        if (k.startsWith(prefix)) this._cache.delete(k);
      }
    },

    clearCache() {
      this._cache.clear();
    },

    getCacheStats() {
      return { size: this._cache.size, hits: this._hits, misses: this._misses };
    },

    /**
     * Lấy (hoặc lazy-bake đúng 1 lần) Offscreen Canvas 48x48 của Tướng + Giáp + Pose + Dir + Frame
     */
    getBakedFrame(heroId, armorId, pose, dir, frame, diveGear) {
      const heroModel = global.CUSTOM_HERO_MODELS[heroId];
      if (!heroModel) return null;

      const safeArmor = armorId || 'none';
      const safePose = pose || 'idle';
      const safeDir = dir || 'down';
      const safeFrame = ((frame | 0) % 4 + 4) % 4;
      const gearFlag = diveGear ? 1 : 0;

      // Hướng 'left' dùng chung bản vẽ với 'right' nhưng flip ngang ở bước cuối
      const key = `${heroId}|${safeArmor}|${safePose}|${safeDir}|${safeFrame}|${gearFlag}`;
      const cached = this._cache.get(key);
      if (cached) {
        this._hits++;
        return cached;
      }

      this._misses++;
      if (this._cache.size >= MAX_CACHE_ENTRIES) {
        // Xóa 64 entry cũ nhất (FIFO trên Map) để giữ RAM siêu nhẹ trên Mobile
        let removed = 0;
        for (const oldKey of this._cache.keys()) {
          this._cache.delete(oldKey);
          if (++removed >= 64) break;
        }
      }

      const raw = document.createElement('canvas');
      raw.width = GRID;
      raw.height = GRID;
      const rctx = raw.getContext('2d');
      rctx.imageSmoothingEnabled = false;

      const rig = computeRig(safePose, safeDir, safeFrame);
      const armorModel = safeArmor !== 'none' ? global.CUSTOM_ARMOR_MODELS[safeArmor] : null;
      const shouldMirror = (safeDir === 'left');

      rctx.save();
      if (shouldMirror) {
        rctx.translate(GRID, 0);
        rctx.scale(-1, 1);
      }

      // 1) Lớp sau lưng của giáp (Áo choàng giáp / Bình O2 / Động cơ phản lực Aether)
      if (armorModel && typeof armorModel.drawBack === 'function') {
        armorModel.drawBack(rctx, rig, PX, heroModel);
      }

      // 2) Lớp thân tướng gốc (Tóc, mặt, trang phục cơ bản, tư thế chân/tay/cưỡi/lặn)
      heroModel.draw(rctx, rig, PX, { armorId: safeArmor, hasArmor: !!armorModel });

      // 3) Lớp giáp phủ trực tiếp lên khung xương (Giáp ngực, cầu vai, găng, ủng, mũ/kính)
      if (armorModel && typeof armorModel.drawFront === 'function') {
        armorModel.drawFront(rctx, rig, PX, heroModel);
      }

      // 4) Lớp phụ kiện lặn O2 (nếu đang lặn đáy biển hoặc mặc đồ lặn)
      if (gearFlag && (!armorModel || !armorModel.handlesDiveGear)) {
        drawDefaultDiveOverlay(rctx, rig, safeArmor);
      }

      rctx.restore();

      // 5) Áp viền tối 1px sắc nét ngoài cùng
      const outlined = applyCrispOutline(raw);

      // 6) Lớp phát sáng năng lượng (mạch Aether / kính lặn sáng) vẽ SAU viền để không bị tối cạnh
      if (armorModel && typeof armorModel.drawEmissive === 'function') {
        const octx = outlined.getContext('2d');
        octx.imageSmoothingEnabled = false;
        octx.save();
        if (shouldMirror) {
          octx.translate(GRID, 0);
          octx.scale(-1, 1);
        }
        armorModel.drawEmissive(octx, rig, PX, heroModel);
        octx.restore();
      }

      this._cache.set(key, outlined);
      return outlined;
    },

    /**
     * Xác định Pose chuẩn từ state của game (render.js)
     */
    resolvePose(player, state) {
      if (player.dead || (player.hp !== undefined && player.hp <= 0)) return 'dead';
      if (state.diving) return 'dive';
      if (state.swimming) return 'swim';
      if (state.mounted && state.activePet) return 'ride_saddle';
      const speed = Math.hypot(player.vx || 0, player.vy || 0);
      const moving = speed > 6;
      if (state.sitting) return 'crouch_walk';
      if (moving && state.sprinting) return 'run';
      if (moving) return 'walk';
      return 'idle';
    },

    /**
     * Tính số frame (0..3) khớp tốc độ từng hành động
     */
    resolveFrame(pose, player, state, t) {
      if (pose === 'dead') return 0;
      const speed = Math.hypot(player.vx || 0, player.vy || 0);
      const moving = speed > 6;
      if (pose === 'idle') return Math.floor(t * 2.2) % 4;
      if (pose === 'crouch_walk') return moving ? (Math.floor(t * 5.2) % 4) : 0;
      if (pose === 'walk') return Math.floor(t * 8.5) % 4;
      if (pose === 'run') return Math.floor(t * 12.5) % 4;
      if (pose === 'ride_saddle') return moving ? (Math.floor(t * 8.0) % 4) : (Math.floor(t * 2.0) % 4);
      if (pose === 'swim' || pose === 'dive') return Math.floor(t * (moving ? 8.5 : 4.2)) % 4;
      return 0;
    },

    /**
     * Tính tọa độ bàn tay cầm vũ khí & lưng đeo vũ khí trong không gian thế giới (world coords)
     */
    getAnchors(anchorX, anchorY, scale, pose, dir, frame) {
      const rig = computeRig(pose, dir, frame);
      const isLeft = dir === 'left';
      const hx = isLeft ? (GRID - rig.handX) : rig.handX;
      const bx = isLeft ? (GRID - rig.backX) : rig.backX;
      const footRefY = (pose === 'ride_saddle') ? SADDLE_Y : FOOT_Y;

      return {
        handX: anchorX + (hx - FOOT_X) * scale,
        handY: anchorY + (rig.handY - footRefY) * scale,
        backX: anchorX + (bx - FOOT_X) * scale,
        backY: anchorY + (rig.backY - footRefY) * scale,
        rig
      };
    },

    /**
     * Vẽ bóng elip bán trong suốt dưới đế chân (0% shadowBlur)
     */
    drawGroundShadow(ctx, x, y, rx, ry, alpha) {
      ctx.save();
      ctx.fillStyle = `rgba(12, 14, 22, ${(alpha !== undefined ? alpha : 0.34).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y), Math.max(4, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },

    /**
     * Vẽ Afterimage (bóng mờ khi Dash/Lướt)
     */
    drawDashAfterimage(ctx, ag, scale) {
      const sc = scale || 1.15;
      const spr = this.getBakedFrame(
        ag.heroId || 'hunter',
        ag.armorId || 'none',
        ag.pose || 'run',
        ag.dir || 'down',
        ag.frame || 1,
        false
      );
      if (!spr) return false;
      const k = Math.max(0, (ag.life || 0) / (ag.maxLife || 0.22));
      const dw = Math.round(GRID * sc);
      const dh = Math.round(GRID * sc);
      const dx = Math.round(ag.x - FOOT_X * sc);
      const dy = Math.round(ag.y - FOOT_Y * sc);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = k * 0.45;
      drawSpriteWithTint(ctx, spr, dx, dy, dw, dh, '#5ef2ff', 0.72);
      ctx.restore();
      return true;
    },

    /**
     * HÀM RENDER CHÍNH CHO NHÂN VẬT NGƯỜI CHƠI / ĐỒNG ĐỘI
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} opts - { player, state, x, y, dir, scale, weapon, skipShadow, isPeer }
     * @returns {boolean} true nếu đã render bằng HD Pixel Art Engine
     */
    drawHero(ctx, opts) {
      const player = opts.player;
      if (!player) return false;
      const heroId = player.heroId || 'hunter';
      if (!this.hasHero(heroId)) return false;

      const state = opts.state || {};
      const t = state.time || 0;
      const dir = opts.dir || player.dir || 'down';
      const pose = opts.pose || this.resolvePose(player, state);
      const frame = (opts.frame !== undefined) ? opts.frame : this.resolveFrame(pose, player, state, t);
      const armorId = player.armorId || 'none';
      const diveGear = !!(state.diving || armorId === 'diving_suit' || armorId === 'armor_leviathan');

      const spr = this.getBakedFrame(heroId, armorId, pose, dir, frame, diveGear);
      if (!spr) return false;

      const scale = opts.scale || 1.15; // 48 * 1.15 ≈ 55px sắc nét trên màn hình
      const anchorX = opts.x !== undefined ? opts.x : player.x;
      const anchorY = opts.y !== undefined ? opts.y : player.y;
      const footRefY = (pose === 'ride_saddle') ? SADDLE_Y : FOOT_Y;

      // Nhấp nhô nhẹ khi ăn / bơi
      const eatBob = (player.eatT > 0) ? Math.abs(Math.sin(t * 16)) * 3 : 0;
      const swimBob = (pose === 'swim' || pose === 'dive') ? Math.sin(t * 6.5) * 2.5 : 0;
      const drawY = anchorY + eatBob + swimBob;

      // 1) Bóng elip dưới đế chân (bỏ qua nếu đang cưỡi thú hoặc skipShadow)
      if (!opts.skipShadow && pose !== 'ride_saddle' && pose !== 'swim') {
        const isMoving = Math.hypot(player.vx || 0, player.vy || 0) > 6;
        const pulse = isMoving ? (1 + Math.sin(t * 11) * 0.06) : 1;
        const rx = (pose === 'dead' ? 18 : pose === 'crouch_walk' ? 15 : 13) * pulse;
        const ry = (pose === 'dead' ? 6 : 5.5) * pulse;
        const alpha = pose === 'dive' ? 0.22 : (pose === 'crouch_walk' ? 0.40 : 0.34);
        this.drawGroundShadow(ctx, anchorX, anchorY + (pose === 'dive' ? 10 : 1), rx, ry, alpha);
      }

      // 2) Tính điểm neo vũ khí
      const anchors = this.getAnchors(anchorX, drawY, scale, pose, dir, frame);
      const activeWeapon = opts.weapon || null;
      const aimAngle = player.aimAngle || 0;
      const isAttacking = (player.swingT > 0.02 || player.recoil > 0.05);
      const isSpyglass = !!(state.spyglass && state.spyglass.active);
      const holsterOnBack = (dir === 'up' && !isAttacking && !isSpyglass && activeWeapon && activeWeapon.id !== 'fists');
      const weaponBehind = !holsterOnBack && (dir === 'up' || aimAngle < -0.15);

      const weaponModel = activeWeapon ? global.CUSTOM_WEAPON_MODELS[activeWeapon.id] : null;
      const drawWeaponNow = (layer) => {
        if (pose === 'dead') return;
        if (isSpyglass && global.CUSTOM_WEAPON_MODELS.spyglass && layer === 'front') {
          global.CUSTOM_WEAPON_MODELS.spyglass.draw(ctx, {
            x: anchors.handX, y: anchors.handY - 4 * scale, angle: aimAngle,
            scale, player, state, time: t
          });
          return;
        }
        if (!activeWeapon) return;
        if (holsterOnBack) {
          if (layer === 'front' && weaponModel && typeof weaponModel.drawHolster === 'function') {
            weaponModel.drawHolster(ctx, {
              x: anchors.backX, y: anchors.backY, scale, dir, weapon: activeWeapon, time: t
            });
          }
          return;
        }
        if ((weaponBehind && layer === 'back') || (!weaponBehind && layer === 'front')) {
          if (weaponModel && typeof weaponModel.draw === 'function') {
            weaponModel.draw(ctx, {
              x: anchors.handX, y: anchors.handY, angle: aimAngle,
              scale, dir, player, state, weapon: activeWeapon, time: t
            });
          } else if (typeof opts.fallbackDrawWeapon === 'function') {
            opts.fallbackDrawWeapon(ctx, player, activeWeapon, anchors.handX, anchors.handY);
          }
          // Optional PixelFxVFX muzzle flash hook on recoil
          if (player.recoil > 0.72 && activeWeapon.mode !== 'melee' && global.KNG && global.KNG.PixelFxVFX) {
            const mx = anchors.handX + Math.cos(aimAngle) * 14 * scale;
            const my = anchors.handY + Math.sin(aimAngle) * 14 * scale;
            const pal = activeWeapon.elem || (activeWeapon.id && activeWeapon.id.includes('plasma') ? 'aether' : 'fire');
            const seq = global.KNG.PixelFxVFX.getBakedSequence('hit-flash', pal);
            if (seq && seq.frames.length) {
              const img = seq.frames[Math.min(seq.frames.length - 1, Math.floor((1 - player.recoil) * seq.frames.length))];
              if (img) {
                ctx.save();
                ctx.imageSmoothingEnabled = false;
                ctx.globalAlpha = 0.85;
                ctx.translate(Math.round(mx), Math.round(my));
                ctx.rotate(aimAngle);
                ctx.scale(0.55, 0.55);
                ctx.drawImage(img, seq.ox, seq.oy, seq.w, seq.h);
                ctx.restore();
              }
            }
          }
        }
      };

      // Vẽ vũ khí lớp sau (khi hướng lên hoặc ngắm lên trên)
      drawWeaponNow('back');

      // 3) Vẽ nhân vật đã bake (có Hit-Flash trắng 0.12s & hiệu ứng bơi/lặn)
      const dw = Math.round(GRID * scale);
      const dh = Math.round(GRID * scale);
      const dx = Math.round(anchorX - FOOT_X * scale);
      const dy = Math.round(drawY - footRefY * scale);
      const hitFlash = (player.hitFlash > 0.005) ? Math.min(0.90, (player.hitFlash / 0.12) * 0.90) : 0;

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      if (pose === 'swim') {
        // Cắt nhẹ phần chân chìm trong mặt nước + vòng sóng đạp nước
        ctx.save();
        ctx.beginPath();
        ctx.rect(dx - 6, dy - 6, dw + 12, Math.round(dh * 0.72));
        ctx.clip();
        drawSpriteWithTint(ctx, spr, dx, dy, dw, dh, '#ffffff', hitFlash);
        ctx.restore();
        // Bọt nước trắng mảnh ngang ngực
        const waveR = 14 + (t * 20) % 12;
        ctx.strokeStyle = 'rgba(220, 250, 255, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(anchorX, drawY - 4, waveR, waveR * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Nghiêng nhẹ khi trúng đòn
        if (hitFlash > 0.2 && pose !== 'dead') {
          ctx.translate(anchorX, drawY);
          ctx.rotate((player.faceX || 1) * -0.10);
          ctx.translate(-anchorX, -drawY);
        }
        drawSpriteWithTint(ctx, spr, dx, dy, dw, dh, '#ffffff', hitFlash);
      }

      // Bong bóng O2 nhỏ nhả ra từ bình dưỡng khí khi lặn đáy biển
      if (pose === 'dive') {
        ctx.strokeStyle = 'rgba(205, 250, 255, 0.78)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 3; i++) {
          const ph = ((t * 1.4 + i * 0.33) % 1);
          const bx = anchorX + (dir === 'left' ? 6 : -6) + Math.sin(t * 5 + i * 2) * 4;
          const by = drawY - 14 - ph * 22;
          ctx.beginPath();
          ctx.arc(bx, by, 1.5 + (1 - ph) * 1.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 4) Vẽ vũ khí lớp trước (hoặc đeo chéo sau lưng khi quay lưng dir === 'up')
      drawWeaponNow('front');

      return true;
    },

    /**
     * Vẽ chân dung Avatar sắc nét cho khung UI chọn Tướng & HUD
     */
    drawAvatar(canvas, heroId, armorId) {
      if (!canvas || !this.hasHero(heroId)) return false;
      const spr = this.getBakedFrame(heroId, armorId || 'none', 'idle', 'down', 0, false);
      if (!spr) return false;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const heroMeta = (global.KNG.HEROES || []).find(h => h.id === heroId);
      const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
      g.addColorStop(0, (heroMeta && heroMeta.color) || '#2d4a66');
      g.addColorStop(1, '#111622');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Cắt phần chân dung bán thân (từ đỉnh đầu tới thắt lưng)
      ctx.drawImage(spr, 8, 4, 32, 32, 0, 2, canvas.width, canvas.height);
      return true;
    }
  };

  global.KNG.HeroEngine = Engine;
  global.HERO_WEAPON_ENGINE = Engine;
})(typeof window !== 'undefined' ? window : globalThis);