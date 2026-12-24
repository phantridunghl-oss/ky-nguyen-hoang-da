/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — HERO RENDER HOOK & MODULAR EQUIP SYNC (v1.8.9)
 * Đường dẫn: data/models/hero_render_hook.js
 * --------------------------------------------------------------------------
 * Kết nối trực tiếp KNG.HeroEngine v1.8.9 vào KNG.Render:
 *  - Đồng bộ hóa slot `legs` trong player.equipSlots để hỗ trợ đủ 6 slot rời
 *    (head, chest, hands, legs, feet, offhand) theo chuẩn ARK Mix & Match.
 *  - Tương thích ngược 100% với armorId chuỗi cũ khi các ô slot đang trống.
 *  - Xuất đầy đủ R.tryDrawCustomHero, R.tryDrawCustomAfterimage, R.tryDrawCustomPeer
 *    và KNG.installHeroRenderHook.
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});

  function ensureModularEquipSlots(player) {
    if (!player) return null;
    if (!player.equipSlots || typeof player.equipSlots !== 'object') {
      player.equipSlots = {
        head: null,
        chest: null,
        hands: null,
        legs: null,
        feet: null,
        offhand: null,
        seal: null
      };
    } else if (!('legs' in player.equipSlots)) {
      player.equipSlots.legs = null;
    }
    return player.equipSlots;
  }

  function resolvePlayerArmor(player, Engine) {
    if (!player || !Engine) return 'none';
    const slots = ensureModularEquipSlots(player);
    if (typeof Engine.resolveArmorLoadout === 'function') {
      return Engine.resolveArmorLoadout(slots || player.armorId, player);
    }
    return player.armorId || 'none';
  }

  function detachLegacySpriteKeys(Engine) {
    if (!Array.isArray(KNG.HEROES)) return;
    for (let i = 0; i < KNG.HEROES.length; i++) {
      const h = KNG.HEROES[i];
      if (h && Engine.hasHero(h.id) && h.spriteKey) {
        h._legacySpriteKey = h.spriteKey;
        h.spriteKey = null;
      }
    }
  }

  function installHeroRenderHook() {
    const R = KNG.Render;
    const Engine = KNG.HeroEngine;
    if (!R || !Engine) return false;
    if (R._heroHookInstalled && R._heroHookVersion === '1.8.9') return true;

    R._heroHookInstalled = true;
    R._heroHookVersion = '1.8.9';
    R._liveState = R._liveState || null;

    detachLegacySpriteKeys(Engine);

    const origRender = R.render;
    if (typeof origRender === 'function' && !R._origRenderWrapped180) {
      R._origRenderWrapped180 = true;
      R.render = function (ctx, state, vw, vh) {
        R._liveState = state || null;
        if (state && state.player) ensureModularEquipSlots(state.player);
        return origRender.call(this, ctx, state, vw, vh);
      };
    }

    const origDrawAvatar = R.drawHeroAvatar;
    R.drawHeroAvatar = function (canvas, hero) {
      if (hero && Engine.hasHero(hero.id)) {
        const p = R._liveState && R._liveState.player;
        const armorArg = p && p.heroId === hero.id ? resolvePlayerArmor(p, Engine) : 'none';
        if (Engine.drawAvatar(canvas, hero.id, armorArg)) return true;
      }
      return typeof origDrawAvatar === 'function' ? origDrawAvatar.call(this, canvas, hero) : false;
    };

    const origBakeHero = R.bakeHero;
    R.bakeHero = function (hero, dir, frame) {
      if (hero && Engine.hasHero(hero.id)) {
        const st = R._liveState;
        const p = st && st.player;
        const isLocalPlayer = !!(p && p.heroId === hero.id);
        const armorArg = isLocalPlayer ? resolvePlayerArmor(p, Engine) : 'none';
        const pose = isLocalPlayer ? Engine.resolvePose(p, st) : 'idle';
        const diveGear = isLocalPlayer && !!(pose === 'dive' || p.isDiving || (st && st.underwater));
        const resolvedFrame = isLocalPlayer
          ? Engine.resolveFrame(pose, p, st, (st && st.time) || 0)
          : ((frame | 0) % 4 + 4) % 4;

        const baked = Engine.getBakedFrame(hero.id, armorArg, pose, dir || 'down', resolvedFrame, diveGear);
        if (baked) return baked;
      }
      return typeof origBakeHero === 'function' ? origBakeHero.call(this, hero, dir, frame) : null;
    };

    R.tryDrawCustomHero = function (ctx, player, opts) {
      if (!player || !Engine.hasHero(player.heroId)) return false;
      ensureModularEquipSlots(player);
      const o = opts || {};
      return Engine.drawHero(ctx, {
        player: player,
        state: o.state || R._liveState,
        x: o.x,
        y: o.y,
        dir: o.dir,
        pose: o.pose,
        scale: o.scale,
        weapon: o.weapon,
        skipShadow: o.skipShadow,
        fallbackDrawWeapon: o.fallbackDrawWeapon
      });
    };

    R.tryDrawCustomAfterimage = function (ctx, ag) {
      if (!ag || !Engine.hasHero(ag.heroId || 'hunter')) return false;
      return Engine.drawDashAfterimage(ctx, ag, 1.15);
    };

    R.tryDrawCustomPeer = function (ctx, peer, state) {
      if (!peer || !Engine.hasHero(peer.heroId || 'hunter')) return false;
      ensureModularEquipSlots(peer);
      return Engine.drawHero(ctx, {
        player: peer,
        state: state || R._liveState,
        x: peer.x,
        y: peer.y,
        dir: peer.dir,
        pose: peer.pose,
        scale: 1.15,
        weapon: peer.weapon || null
      });
    };

    // Helper công khai cho UI Balo/Trang bị tháo lắp từng mảnh giáp rời
    KNG.setModularArmorSlot = function (player, slot, armorId) {
      if (!player || !slot) return false;
      if (Engine.ARMOR_SLOTS && Engine.ARMOR_SLOTS.indexOf(slot) === -1) return false;
      const slots = ensureModularEquipSlots(player);
      slots[slot] = !armorId || armorId === 'none' ? null : armorId;
      if (typeof Engine.clearCache === 'function') Engine.clearCache();
      return true;
    };

    return true;
  }

  KNG.installHeroRenderHook = installHeroRenderHook;
  KNG.ensureModularEquipSlots = ensureModularEquipSlots;

  // Tự động cài hook nếu KNG.Render và KNG.HeroEngine đã sẵn sàng
  if (KNG.Render && KNG.HeroEngine) {
    installHeroRenderHook();
  }
})(typeof window !== 'undefined' ? window : globalThis);



