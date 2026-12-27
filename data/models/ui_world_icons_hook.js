/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — UI, WORLD ICONS, BUILDINGS & ENV HOOK (v1.8.9)
 * Đường dẫn: data/models/ui_world_icons_hook.js
 * --------------------------------------------------------------------------
 * Kết nối đồng bộ toàn bộ hệ thống v1.8.9–v1.8.9 vào KNG.Render & DOM UI:
 *  - KNG.ItemIcons (#B08–#B10): Hotbar, Balo, 66 mảnh giáp rời, vật phẩm rơi
 *  - KNG.CampBuildingModels (#B11–#B13): 15 công trình 10 cấp có Y-sorting & mờ 0.45
 *  - KNG.EnvFlora (v1.8.9): Cây cối 12 vùng sinh thái, 5 bậc kích thước,
 *    bán kính gốc thân va chạm, làm mờ tán 0.45 khi khuất, gốc cây cụt & cỏ hoa
 *  - KNG.EnvWorldNodes (v1.8.9): 6 dáng đá & khoáng sản 2.5D 5 bậc kích thước,
 *    vết nứt 4 bậc, đế đá vỡ, Hòm Tiếp Tế, Waypoint, Túi Đồ Rơi & gợn mặt nước.
 * ========================================================================== */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});
  const HOOK_VERSION = '1.8.9';

  const TALL_TYPES = {
    tent: true,
    main_house: true,
    forge: true,
    bio_hatchery: true,
    vault: true,
    cryo_depot: true,
    mecha_foundry: true,
    teleporter: true,
    beacon_tower: true,
    merchant_shop: true,
    hero_pedestal: true,
    stone_gate: true
  };

  function resolveIconId(rawId) {
    const E = KNG.ItemIcons;
    if (!E || !rawId) return null;
    if (E.has(rawId)) return rawId;
    return null;
  }

  KNG.getItemIconHTML = function (rawId, opts) {
    const E = KNG.ItemIcons;
    const id = resolveIconId(rawId);
    if (!E || !id) return '';
    const merged = Object.assign({ px: 32, scale: 1 }, opts || {});
    if (merged.autoRarity && !merged.rarity && typeof E.getDefaultRarity === 'function') {
      merged.rarity = E.getDefaultRarity(id);
    }
    return E.getImgHTML(id, merged);
  };

  KNG.getItemIconURL = function (rawId, opts) {
    const E = KNG.ItemIcons;
    const id = resolveIconId(rawId);
    if (!E || !id) return '';
    const merged = Object.assign({ scale: 1 }, opts || {});
    if (merged.autoRarity && !merged.rarity && typeof E.getDefaultRarity === 'function') {
      merged.rarity = E.getDefaultRarity(id);
    }
    return E.getDataURL(id, merged);
  };

  KNG.UIHooks = Object.assign(KNG.UIHooks || {}, {
    getIconHTML: KNG.getItemIconHTML,
    getIconURL: KNG.getItemIconURL
  });

  // Helper thống nhất cho hệ thống va chạm: cây chỉ chặn gốc thân, đá theo bậc kích thước
  const FLORA_TREE_KINDS = {
    tree: true, wood: true, pine: true, oak: true, autumn: true, sakura: true,
    willow: true, bamboo: true, palm: true, big_green: true, big_snow: true,
    dead_tree: true, moss_log: true, ancient_tree: true
  };
  const FLORA_BUSH_KINDS = {
    bush: true, berry: true, fiber: true, tall_grass: true, glow_shroom: true, fern: true, herb: true
  };
  KNG.getNodeCollisionRadius = function (node, zoneId) {
    if (!node) return 12;
    const kind = String(node.type || node.kind || '').toLowerCase();
    if (kind === 'loose_stone' || FLORA_BUSH_KINDS[kind]) {
      return 0; // Bụi quả / cỏ / mảnh đá vụn không chặn di chuyển
    }
    if (FLORA_TREE_KINDS[kind] || node.isTree) {
      return KNG.EnvFlora && typeof KNG.EnvFlora.getCollisionRadius === 'function'
        ? KNG.EnvFlora.getCollisionRadius(node, zoneId)
        : 11;
    }
    return KNG.EnvWorldNodes && typeof KNG.EnvWorldNodes.getCollisionRadius === 'function'
      ? KNG.EnvWorldNodes.getCollisionRadius(node, zoneId)
      : 16;
  };

  function bindDataHdIconIds() {
    const E = KNG.ItemIcons;
    if (!E) return;
    if (Array.isArray(KNG.WEAPONS)) {
      for (let i = 0; i < KNG.WEAPONS.length; i++) {
        if (KNG.WEAPONS[i] && E.has(KNG.WEAPONS[i].id)) KNG.WEAPONS[i].hdIconId = KNG.WEAPONS[i].id;
      }
    }
    if (Array.isArray(KNG.ARMORS)) {
      for (let i = 0; i < KNG.ARMORS.length; i++) {
        if (KNG.ARMORS[i] && E.has(KNG.ARMORS[i].id)) KNG.ARMORS[i].hdIconId = KNG.ARMORS[i].id;
      }
    }
  }

  function installWorldAndIconsHook() {
    const R = KNG.Render;
    if (!R || (R._worldIconsHookInstalled && R._worldIconsHookVersion === HOOK_VERSION)) return false;

    R._worldIconsHookInstalled = true;
    R._worldIconsHookVersion = HOOK_VERSION;
    bindDataHdIconIds();

    const E = KNG.ItemIcons;
    const B = KNG.CampBuildingModels;
    const F = KNG.EnvFlora;
    const W = KNG.EnvWorldNodes;

    // 1. Gắn các helper vẽ trực tiếp lên KNG.Render (tương thích ngược + hỗ trợ fade tán 0.45)
    R.drawCampBuilding = function (ctx, st, t, campLevels, state) {
      return B ? B.drawBuilding(ctx, st, t, campLevels, state) : false;
    };
    R.drawWorldDrop = function (ctx, id, x, y, size, t, opts) {
      return E && E.has(id) ? E.drawWorldDrop(ctx, id, x, y, size, t, opts) : false;
    };
    R.drawFloraTree = function (ctx, node, t, zoneId, actorOrState) {
      return F ? F.drawTree(ctx, node, t, zoneId, actorOrState) : false;
    };
    R.drawFloraBush = function (ctx, node, t, zoneId) {
      return F ? F.drawBush(ctx, node, t, zoneId) : false;
    };
    R.drawGroundDeco = function (ctx, deco, t, zoneId) {
      return F ? F.drawGroundDeco(ctx, deco, t, zoneId) : false;
    };
    R.drawMineralNode = function (ctx, node, t, zoneId) {
      return W ? W.drawMineralNode(ctx, node, t, zoneId) : false;
    };
    R.drawWaypoint = function (ctx, wp, t) {
      return W ? W.drawWaypoint(ctx, wp, t) : false;
    };
    R.drawLootBag = function (ctx, bag, t) {
      return W ? W.drawLootBag(ctx, bag, t) : false;
    };
    R.drawWaterRipple = function (ctx, x, y, t, seed, isLava) {
      if (W) W.drawWaterRipple(ctx, x, y, t, seed, isLava);
    };
    R.getNodeCollisionRadius = KNG.getNodeCollisionRadius;

    // 2. Nâng cấp R.bakeTree & R.bakeChest với fallback an toàn về bản gốc
    const NON_TREE_BAKE_KINDS = new Set([
      'loose_stone', 'tall_grass', 'rock', 'vine_rock', 'bush', 'bush_snow',
      'glow_shroom', 'moss_log', 'metal_node', 'crystal_node', 'obsidian_node',
      'ruin_scrap', 'alloy', 'sulfur'
    ]);
    const origBakeTree = R.bakeTree;
    if (F && typeof F.bakeTree === 'function') {
      R.bakeTree = function (zoneId, variant, sizeTier) {
        const z = typeof zoneId === 'object' && zoneId ? zoneId.id : zoneId;
        if (typeof z === 'string' && NON_TREE_BAKE_KINDS.has(z)) {
          return typeof origBakeTree === 'function' ? origBakeTree.apply(this, arguments) : null;
        }
        const spr = F.bakeTree(z || 'forest', variant || 0, sizeTier);
        return spr || (typeof origBakeTree === 'function' ? origBakeTree.apply(this, arguments) : null);
      };
    }

    const origBakeChest = R.bakeChest;
    if (W && typeof W.bakeChest === 'function') {
      R.bakeChest = function (rarity, opened) {
        const spr = W.bakeChest(rarity || 'common', !!opened);
        return spr || (typeof origBakeChest === 'function' ? origBakeChest.apply(this, arguments) : null);
      };
    }

    // 3. Hook R.render để thay thế mượt 15 công trình 10 cấp giữ nguyên Y-sorting
    const origRender = R.render;
    if (typeof origRender === 'function' && !R._worldRenderWrapped180) {
      R._worldRenderWrapped180 = true;
      R.render = function (ctx, state, vw, vh) {
        const zone = state && state.zone;
        const canSwapBuildings = !!(B && zone && !state.diving && Array.isArray(zone.structures) && zone.structures.length > 0);
        if (!canSwapBuildings) {
          return origRender.call(this, ctx, state, vw, vh);
        }

        const origStructures = zone.structures;
        const customStructs = [];
        const keptStructs = [];
        for (let i = 0; i < origStructures.length; i++) {
          const st = origStructures[i];
          if (st && B.has(st.type)) customStructs.push(st);
          else keptStructs.push(st);
        }

        if (customStructs.length === 0) {
          return origRender.call(this, ctx, state, vw, vh);
        }

        zone.structures = keptStructs;
        const origSort = Array.prototype.sort;
        let injected = false;
        const plRef = state.player;
        const t = state.time || 0;

        try {
          Array.prototype.sort = function (cmp) {
            if (!injected && this.length > 0 && this[0] && typeof this[0].y === 'number' && typeof this[0].draw === 'function') {
              injected = true;
              for (let i = 0; i < customStructs.length; i++) {
                const st = customStructs[i];
                this.push({
                  y: st.y,
                  draw: function () {
                    const fade = !!(
                      plRef &&
                      !state.flying &&
                      TALL_TYPES[st.type] &&
                      plRef.y < st.y &&
                      plRef.y > st.y - 125 &&
                      Math.abs(plRef.x - st.x) < 68
                    );
                    if (fade) {
                      ctx.save();
                      ctx.globalAlpha = 0.45;
                      B.drawBuilding(ctx, st, t, state.campLevels, state);
                      ctx.restore();
                    } else {
                      B.drawBuilding(ctx, st, t, state.campLevels, state);
                    }
                  }
                });
              }
            }
            return origSort.call(this, cmp);
          };
          return origRender.call(this, ctx, state, vw, vh);
        } finally {
          Array.prototype.sort = origSort;
          zone.structures = origStructures;
        }
      };
    }

    return true;
  }

  KNG.installWorldAndIconsHook = installWorldAndIconsHook;

  if (KNG.Render) {
    installWorldAndIconsHook();
  }
})(typeof window !== 'undefined' ? window : globalThis);



