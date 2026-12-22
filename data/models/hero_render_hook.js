/**
 * ============================================================================
 * FILE NỐI AN TOÀN VÀO js/render.js (SAFE RENDER HOOK)
 * File: js/models/hero_render_hook.js (Đợt 3/3)
 * ----------------------------------------------------------------------------
 * Tích hợp 100% không phá vỡ js/render.js gốc:
 *  1) Nhúng các file theo thứ tự sau js/render.js trong index.html:
 *     <script src="js/models/hero_weapon_engine.js"></script>
 *     <script src="js/models/model_hero_1.js"></script>
 *     <script src="js/models/model_hero_2.js"></script>
 *     <script src="js/models/model_hero_3.js"></script>
 *     <script src="js/models/model_hero_4.js"></script>
 *     <script src="js/models/model_armors.js"></script>
 *     <script src="js/models/model_weapons.js"></script>
 *     <script src="js/models/hero_render_hook.js"></script>
 *
 *  2) Tự động nâng cấp NGAY LẬP TỨC (Zero-Edit):
 *     - Avatar chọn tướng & HUD (R.drawHeroAvatar)
 *     - Nhân vật chính, đồng đội (peers) & bóng mờ Dash Afterimage qua R.bakeHero
 *     - Đồng bộ tự động Giáp đang mặc, Tư thế (idle/walk/run/crouch_walk/ride_saddle/
 *       swim/dive/dead) và vô hiệu hóa sprite 16x16 cũ (hero.spriteKey) an toàn.
 *
 *  3) Nâng cấp toàn phần Vũ Khí 360° + Đeo Lưng + Spyglass + Ngồi Yên không cắt clip:
 *     - Cung cấp sẵn hàm `R.tryDrawCustomHero(ctx, player, opts)` giống hệt mẫu
 *       `R.tryDrawCustomCreature` trong js/render.js để bạn có thể gọi trực tiếp
 *       trong block vẽ player của js/render.js nếu muốn bật 100% tính năng vũ khí 360°.
 * ============================================================================
 */
(function (global) {
  'use strict';

  function installHeroRenderHook() {
    const KNG = global.KNG;
    const R = KNG && KNG.Render;
    const Engine = KNG && KNG.HeroEngine;
    if (!R || !Engine || R._heroHookInstalled) return;
    R._heroHookInstalled = true;

    // ------------------------------------------------------------------------
    // 1. Vô hiệu hóa sprite 16x16 cũ trên 4 Tướng đã có Model HD 48x48
    //    (Lưu dự phòng vào _legacySpriteKey để có thể khôi phục nếu cần)
    // ------------------------------------------------------------------------
    function detachLegacySpriteKeys() {
      if (!Array.isArray(KNG.HEROES)) return;
      for (let i = 0; i < KNG.HEROES.length; i++) {
        const h = KNG.HEROES[i];
        if (h && Engine.hasHero(h.id) && h.spriteKey) {
          h._legacySpriteKey = h.spriteKey;
          h.spriteKey = null;
        }
      }
    }
    detachLegacySpriteKeys();

    // ------------------------------------------------------------------------
    // 2. Bắt state hiện tại ở đầu mỗi khung hình R.render() (0 cấp phát RAM)
    // ------------------------------------------------------------------------
    const origRender = R.render;
    R._liveState = null;
    if (typeof origRender === 'function') {
      R.render = function (ctx, state, vw, vh) {
        R._liveState = state || null;
        return origRender.call(this, ctx, state, vw, vh);
      };
    }

    // ------------------------------------------------------------------------
    // 3. Nâng cấp R.drawHeroAvatar -> dùng HD 48x48 có cả lớp Giáp đang mặc
    // ------------------------------------------------------------------------
    const origDrawAvatar = R.drawHeroAvatar;
    R.drawHeroAvatar = function (canvas, hero) {
      if (hero && Engine.hasHero(hero.id)) {
        const st = R._liveState;
        const armorId = (st && st.player && st.player.heroId === hero.id) ? st.player.armorId : 'none';
        if (Engine.drawAvatar(canvas, hero.id, armorId)) return;
      }
      if (typeof origDrawAvatar === 'function') {
        return origDrawAvatar.call(this, canvas, hero);
      }
    };

    // ------------------------------------------------------------------------
    // 4. Nâng cấp R.bakeHero -> trả về Offscreen Canvas HD 48x48 đã cache sẵn
    //    Giúp cả Player, Peers và Afterimages trong render.js tự động lên HD!
    // ------------------------------------------------------------------------
    const origBakeHero = R.bakeHero;
    R.bakeHero = function (hero, dir, frame) {
      if (hero && Engine.hasHero(hero.id)) {
        const st = R._liveState;
        const p = st && st.player;
        const isLocalPlayer = !!(p && p.heroId === hero.id);
        let armorId = 'none';
        let pose = 'idle';
        let diveGear = false;
        let resolvedFrame = frame || 0;

        if (isLocalPlayer) {
          armorId = p.armorId || 'none';
          pose = Engine.resolvePose(p, st);
          diveGear = !!(st.diving || armorId === 'diving_suit' || armorId === 'armor_leviathan');
          resolvedFrame = Engine.resolveFrame(pose, p, st, st.time || 0);
        }

        const baked = Engine.getBakedFrame(hero.id, armorId, pose, dir || 'down', resolvedFrame, diveGear);
        if (baked) return baked;
      }
      return typeof origBakeHero === 'function' ? origBakeHero.call(this, hero, dir, frame) : null;
    };

    // ------------------------------------------------------------------------
    // 5. API Chuẩn `R.tryDrawCustomHero` (tương tự `R.tryDrawCustomCreature`)
    //    Gọi trực tiếp từ js/render.js để bật trọn bộ:
    //    - Vũ khí 360° HD + Slash Arc + Muzzle Flash + Đeo lưng (up) + Spyglass
    //    - Tư thế ngồi yên kỵ sĩ (ride_saddle) không bị cắt chân
    //    - Hit-Flash trắng 0.12s & bong bóng O2 khi lặn đáy biển
    // ------------------------------------------------------------------------
    R.tryDrawCustomHero = function (ctx, player, opts) {
      if (!player || !Engine.hasHero(player.heroId)) return false;
      opts = opts || {};
      const state = opts.state || R._liveState || {};
      const weapon = opts.weapon || (KNG.WEAPONS || []).find(w => w.id === player.weaponId) || null;
      return Engine.drawHero(ctx, {
        player,
        state,
        x: opts.x !== undefined ? opts.x : player.x,
        y: opts.y !== undefined ? opts.y : player.y,
        dir: opts.dir || player.dir || 'down',
        pose: opts.pose,
        scale: opts.scale || 1.15,
        weapon,
        skipShadow: !!opts.skipShadow,
        fallbackDrawWeapon: opts.fallbackDrawWeapon
      });
    };

    // ------------------------------------------------------------------------
    // 6. API vẽ Afterimage Dash & Đồng đội (Peers) bằng HD Pixel Art
    // ------------------------------------------------------------------------
    R.tryDrawCustomAfterimage = function (ctx, ag) {
      if (!ag || !Engine.hasHero(ag.heroId || 'hunter')) return false;
      return Engine.drawDashAfterimage(ctx, ag, 1.15);
    };

    R.tryDrawCustomPeer = function (ctx, peer, state) {
      if (!peer || !Engine.hasHero(peer.heroId || 'hunter')) return false;
      const peerWeapon = (KNG.WEAPONS || []).find(w => w.id === peer.weaponId) || null;
      return Engine.drawHero(ctx, {
        player: peer,
        state: state || R._liveState || {},
        x: peer.x,
        y: peer.y,
        dir: peer.dir || 'down',
        pose: peer.pose || 'idle',
        scale: 1.15,
        weapon: peerWeapon,
        skipShadow: false
      });
    };
  }

  // Tự động cài đặt ngay khi file được nạp (hoặc đợi DOMContentLoaded nếu nạp sớm)
  if (global.KNG && global.KNG.Render && global.KNG.HeroEngine) {
    installHeroRenderHook();
  } else if (typeof global.addEventListener === 'function') {
    global.addEventListener('DOMContentLoaded', installHeroRenderHook);
  }
  global.KNG = global.KNG || {};
  global.KNG.installHeroRenderHook = installHeroRenderHook;
})(typeof window !== 'undefined' ? window : globalThis);