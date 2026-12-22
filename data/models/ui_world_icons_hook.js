/* ============================================================================
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP
 * ui_world_icons_hook.js — Tự Động Gắn Icon HD 32x32 & Công Trình 2.5D (0% Lỗi)
 * ----------------------------------------------------------------------------
 * 1. Hook `window.KNG.Render.render` KHÔNG CẦN SỬA `js/render.js`:
 *    - Thay thế toàn bộ Công trình Doanh Trại bằng `CampBuildingModels` 2.5D
 *      tiến hóa Lv.1–10 giữ nguyên 100% Y-sorting & làm mờ 0.45 khi nhân vật
 *      đi ra sau công trình.
 *    - Tự động vẽ vật phẩm rơi dưới đất (`state.drops` / `state.lootDrops`)
 *      bằng `ItemIcons.drawWorldDrop` sắc nét.
 * 2. Ánh xạ 100% 44 nút Cây Học Thức (`KNG.TECH_NODES`) sang Icon HD 32x32.
 * 3. Tự động gắn `<img>` Pixel Art sắc nét vào UI Balo 3 cột / Kho thú /
 *    Cây Học Thức / Bàn Chế Tạo / Hotbar qua API chuẩn + MutationObserver nhẹ.
 * ============================================================================ */

window.KNG = window.KNG || {};

(function () {
  'use strict';

  // ========= 100% MAPPING FOR ALL 44 TECH_NODES IN data/items.js =========
  const TECH_NODE_ICON_MAP = {
    // TAB 1: VŨ KHÍ
    w_stone_tools: 'stone_axe',
    w_spear: 'bone_spear',
    w_bow: 'bow',
    w_iron_tools: 'iron_sword',
    w_repeat_xbow: 'repeat_xbow',
    w_harpoon: 'harpoon_gun',
    w_pistol: 'pistol',
    w_elem_xbow: 'fire_xbow',
    w_rifle: 'rifle',
    w_shotgun: 'shotgun',
    w_sniper: 'sniper',
    w_plasma_sword: 'plasma_sword',
    w_plasma_rifle: 'plasma_rifle',
    w_ion_cannon: 'ion_cannon',
    // TAB 2: GIÁP & PHÒNG THỦ
    a_cloth: 'armor_cloth',
    a_hide: 'armor_hide',
    a_fur: 'armor_fur',
    a_chitin: 'armor_chitin',
    a_diving: 'diving_suit',
    a_steel: 'armor_steel',
    a_quantum: 'armor_quantum',
    // TAB 3: THUẦN THÚ & YÊN CƯỠI
    tm_blowpipe: 'blowpipe',
    tm_saddle_land: 'saddle_land',
    tm_air_tranq: 'air_tranq',
    tm_saddle_water: 'saddle_water',
    tm_tranq_rifle: 'tranq_rifle',
    tm_kibble: 'kibble_exceptional',
    tm_saddle_air: 'saddle_air',
    tm_emp_hacker: 'emp_gun',
    tm_capsule: 'capsule',
    tm_saddle_q: 'saddle_quantum',
    // TAB 4: DỤNG CỤ & VẬT PHẨM
    tl_campfire: 'wood',
    tl_dino_gate: 'stone',
    tl_spyglass: 'spyglass',
    tl_flippers: 'flippers',
    tl_hook: 'grappling_hook',
    tl_grenades: 'stun_grenade',
    tl_boosters: 'tame_booster',
    tl_mindwipe: 'mindwipe_tonic',
    // TAB 5: BẢN VẼ DI VẬT BOSS
    tek_arachne: 'boss_arachne_bow',
    tek_wendigo: 'boss_wendigo_scythe',
    tek_ignis: 'boss_ignis_cannon',
    tek_leviathan: 'boss_leviathan_trident',
    tek_chronos: 'boss_aether_railgun',
    // v1.4.0 aliases
    protect_charm: 'seal_nham'
  };

  // ========= CSS INJECTION FOR CRISP PIXEL ART UI SLOTS =========
  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('kng-hd-icons-style')) return;
    const style = document.createElement('style');
    style.id = 'kng-hd-icons-style';
    style.textContent = [
      '.kng-item-icon{image-rendering:pixelated;image-rendering:crisp-edges;vertical-align:middle;object-fit:contain;pointer-events:none;display:inline-block;}',
      '.kng-slot-common{border-color:#cfd6e0 !important;}',
      '.kng-slot-uncommon{border-color:#5be068 !important;box-shadow:inset 0 0 6px rgba(91,224,104,0.28);}',
      '.kng-slot-rare{border-color:#45b8ff !important;box-shadow:inset 0 0 7px rgba(69,184,255,0.34);}',
      '.kng-slot-epic{border-color:#c46bff !important;box-shadow:inset 0 0 8px rgba(196,107,255,0.40);}',
      '.kng-slot-legendary{border-color:#ffae2b !important;box-shadow:inset 0 0 10px rgba(255,174,43,0.48);}'
    ].join('\n');
    document.head.appendChild(style);
  }

  // ========= PUBLIC ICON HELPER API =========
  function resolveIconId(rawId) {
    if (!rawId) return null;
    const E = window.KNG.ItemIcons;
    if (!E) return null;
    if (E.has(rawId)) return rawId;
    if (TECH_NODE_ICON_MAP[rawId] && E.has(TECH_NODE_ICON_MAP[rawId])) {
      return TECH_NODE_ICON_MAP[rawId];
    }
    return null;
  }

  function getIconHTML(rawId, opts) {
    const E = window.KNG.ItemIcons;
    if (!E) return '';
    const id = resolveIconId(rawId);
    if (!id) return (opts && opts.fallback) || '';
    const merged = Object.assign({ px: 28 }, opts);
    if (merged.autoRarity && !merged.rarity && typeof E.getDefaultRarity === 'function') {
      merged.rarity = E.getDefaultRarity(id);
    }
    return E.getImgHTML(id, merged);
  }

  function getIconURL(rawId, opts) {
    const E = window.KNG.ItemIcons;
    if (!E) return '';
    const id = resolveIconId(rawId);
    if (!id) return '';
    const merged = Object.assign({}, opts);
    if (merged.autoRarity && !merged.rarity && typeof E.getDefaultRarity === 'function') {
      merged.rarity = E.getDefaultRarity(id);
    }
    return E.getDataURL(id, merged);
  }

  // Non-destructive enrichment of KNG.ITEMS / WEAPONS / ARMORS / TECH_NODES
  function enrichDataRegistries() {
    const E = window.KNG.ItemIcons;
    if (!E) return;
    if (window.KNG.ITEMS) {
      Object.keys(window.KNG.ITEMS).forEach((id) => {
        if (!E.has(id)) return;
        const item = window.KNG.ITEMS[id];
        if (!item.hdIconId) item.hdIconId = id;
      });
    }
    (window.KNG.WEAPONS || []).forEach((w) => {
      if (E.has(w.id)) w.hdIconId = w.id;
    });
    (window.KNG.ARMORS || []).forEach((a) => {
      if (E.has(a.id)) a.hdIconId = a.id;
    });
    (window.KNG.TECH_NODES || []).forEach((n) => {
      const mapped = TECH_NODE_ICON_MAP[n.id];
      if (mapped && E.has(mapped)) n.hdIconId = mapped;
    });
  }

  // ========= SAFE NON-INVASIVE HOOK INTO js/render.js =========
  function installRenderHook() {
    const R = window.KNG.Render;
    const B = window.KNG.CampBuildingModels;
    const E = window.KNG.ItemIcons;
    if (!R || typeof R.render !== 'function' || R._kngHdHooked) return false;

    const origRender = R.render;
    R._kngHdHooked = true;
    R.drawCampBuilding = function (ctx, st, t, campLevels, state) {
      return B ? B.drawBuilding(ctx, st, t, campLevels, state) : false;
    };
    R.drawItemDrop = function (ctx, id, x, y, size, t, opts) {
      if (E && E.has(id)) E.drawWorldDrop(ctx, id, x, y, size, t, opts);
    };

    const TALL_TYPES = {
      tent: 1, main_house: 1, forge: 1, workbench: 1, vault: 1, incubator: 1,
      enhancer: 1, bio_hatchery: 1, cryo_depot: 1, mecha_foundry: 1,
      beacon_tower: 1, stone_gate: 1
    };

    R.render = function (ctx, state, vw, vh) {
      const zone = state && window.KNG.ZONES && window.KNG.ZONES[state.zoneId];
      const canSwapBuildings = !!(B && zone && !state.diving && Array.isArray(zone.structures) && zone.structures.length > 0);
      const drops = (state && (state.drops || state.lootDrops || state.droppedItems)) || null;
      const hasDrops = !!(E && Array.isArray(drops) && drops.length > 0);

      if (!canSwapBuildings && !hasDrops) {
        return origRender.call(this, ctx, state, vw, vh);
      }

      const origStructures = canSwapBuildings ? zone.structures : null;
      let customStructs = null;

      if (canSwapBuildings) {
        const keepStructs = [];
        customStructs = [];
        for (let i = 0; i < origStructures.length; i++) {
          const st = origStructures[i];
          if (st && B.has(st.type)) customStructs.push(st);
          else keepStructs.push(st);
        }
        zone.structures = keepStructs;
      }

      // Ensure reusable drawList exists & intercept its sort() once per frame to inject Y-sorted buildings + world drops
      const drawList = R._drawList || (R._drawList = []);
      const origSort = drawList.sort;
      let injected = false;

      drawList.sort = function (cmpFn) {
        if (!injected) {
          injected = true;
          const plRef = state.player || { x: 0, y: 0 };
          const t = state.time || 0;

          if (customStructs && customStructs.length > 0) {
            for (let i = 0; i < customStructs.length; i++) {
              const st = customStructs[i];
              drawList.push({
                y: st.y,
                fn: function () {
                  const occ = !!TALL_TYPES[st.type] && !state.flying &&
                    plRef.y < st.y && plRef.y > st.y - 125 && Math.abs(plRef.x - st.x) < 68;
                  ctx.save();
                  if (occ) ctx.globalAlpha = 0.45;
                  B.drawBuilding(ctx, st, t, state.campLevels, state);
                  ctx.restore();
                }
              });
            }
          }

          if (hasDrops) {
            for (let i = 0; i < drops.length; i++) {
              const dr = drops[i];
              if (!dr || (dr.zoneId && dr.zoneId !== state.zoneId)) continue;
              const id = resolveIconId(dr.itemId || dr.id);
              if (!id) continue;
              drawList.push({
                y: dr.y,
                fn: function () {
                  E.drawWorldDrop(ctx, id, dr.x, dr.y, dr.size || 28, t, {
                    rarity: dr.rarity || null,
                    fertilized: !!dr.fertilized,
                    element: dr.element || null
                  });
                }
              });
            }
          }
        }
        return origSort.call(this, cmpFn);
      };

      try {
        return origRender.call(this, ctx, state, vw, vh);
      } finally {
        drawList.sort = origSort;
        if (canSwapBuildings) zone.structures = origStructures;
      }
    };

    return true;
  }

  // ========= AUTOMATIC DOM HYDRATOR FOR BACKPACK / PET INV / TECH TREE =========
  function hydrateElement(el) {
    if (!el || el.nodeType !== 1 || el.getAttribute('data-kng-hydrated') === '1') return;
    const rawId =
      el.getAttribute('data-item-id') ||
      el.getAttribute('data-weapon-id') ||
      el.getAttribute('data-armor-id') ||
      el.getAttribute('data-tech-id') ||
      el.getAttribute('data-icon-id');

    if (!rawId) return;
    const id = resolveIconId(rawId);
    if (!id) return;

    const E = window.KNG.ItemIcons;
    const rarity = el.getAttribute('data-rarity') || (el.hasAttribute('data-auto-rarity') && E.getDefaultRarity ? E.getDefaultRarity(id) : null);
    const pxSize = parseInt(el.getAttribute('data-icon-size') || '28', 10) || 28;
    const fertilized = el.getAttribute('data-fertilized') === '1' || el.getAttribute('data-fertilized') === 'true';
    const element = el.getAttribute('data-element') || null;

    const target = el.querySelector('.item-icon, .slot-icon, .inv-icon, .tech-icon, .hotbar-icon') || el;
    if (target.tagName === 'IMG') {
      target.src = E.getDataURL(id, { rarity, fertilized, element, scale: pxSize >= 48 ? 2 : 1 });
      target.classList.add('kng-item-icon');
    } else {
      target.innerHTML = E.getImgHTML(id, { px: pxSize, rarity, fertilized, element, scale: pxSize >= 48 ? 2 : 1 });
    }
    if (rarity) el.classList.add('kng-slot-' + rarity);
    el.setAttribute('data-kng-hydrated', '1');
  }

  function hydrateSubtree(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    if (root.nodeType === 1) hydrateElement(root);
    const nodes = root.querySelectorAll('[data-item-id],[data-weapon-id],[data-armor-id],[data-tech-id],[data-icon-id]');
    for (let i = 0; i < nodes.length; i++) hydrateElement(nodes[i]);
  }

  let _observer = null;
  let _rafPending = false;
  let _pendingRoots = [];

  function startDomObserver() {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined' || _observer) return;
    const body = document.body;
    if (!body) return;
    hydrateSubtree(body);
    _observer = new MutationObserver((mutations) => {
      for (let i = 0; i < mutations.length; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          if (added[j].nodeType === 1) _pendingRoots.push(added[j]);
        }
      }
      if (_pendingRoots.length && !_rafPending) {
        _rafPending = true;
        const raf = window.requestAnimationFrame || ((fn) => setTimeout(fn, 16));
        raf(() => {
          _rafPending = false;
          const batch = _pendingRoots.splice(0, _pendingRoots.length);
          for (let k = 0; k < batch.length; k++) hydrateSubtree(batch[k]);
        });
      }
    });
    _observer.observe(body, { childList: true, subtree: true });
  }

  function initAll() {
    injectStyles();
    enrichDataRegistries();
    installRenderHook();
    startDomObserver();
  }

  window.KNG.UIHooks = {
    TECH_NODE_ICON_MAP: TECH_NODE_ICON_MAP,
    resolveIconId: resolveIconId,
    getIconHTML: getIconHTML,
    getIconURL: getIconURL,
    hydrateElement: hydrateElement,
    hydrateSubtree: hydrateSubtree,
    installRenderHook: installRenderHook,
    init: initAll
  };

  // Auto-init safely when DOM is ready (and immediately for Render hook!)
  initAll();
  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll, { once: true });
  }
})();