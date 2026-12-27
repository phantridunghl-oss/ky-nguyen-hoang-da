/**
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP — v2.2.7
 * Module: data/models/ark_durability_repair_v226.js
 * Hệ thống Độ Bền & Sửa Chữa Vật Phẩm chuẩn ARK (0% ctx.shadowBlur, tiếng Việt tự nhiên)
 * Exports: window.KNG.ArkDurabilityV226
 */
(function (global) {
  'use strict';

  global.KNG = global.KNG || {};
  const KNG = global.KNG;

  const RARITY_DUR_MULT = {
    common: 1.0,
    uncommon: 1.25,
    rare: 1.55,
    epic: 1.9,
    legendary: 2.3,
    mythic: 2.3
  };

  const STATION_CONTEXTS = new Set([
    'craft', 'station', 'enhance', 'forge', 'mecha_foundry', 'field_bench'
  ]);
  const CAMP_PULL_CONTEXTS = new Set([
    'craft', 'craft_workbench', 'craft_alchemy', 'station', 'enhance', 'forge', 'mecha_foundry'
  ]);
  const STONE_ARMOR_IDS = new Set(['armor_cloth', 'armor_hide']);

  const _lowWarned = new Set();
  const _brokenWarnTs = Object.create(null);

  function round1(v) {
    return Math.round((Number(v) || 0) * 10) / 10;
  }

  function makeKey(kind, id) {
    return (kind === 'armor' ? 'a:' : 'w:') + String(id || '');
  }

  function getWeaponObj(id) {
    return (KNG.WEAPONS || []).find(w => w.id === id) || null;
  }

  function getArmorObj(id) {
    return (KNG.ARMORS || []).find(a => a.id === id) || null;
  }

  function getEquipObj(kind, id) {
    return kind === 'armor' ? getArmorObj(id) : getWeaponObj(id);
  }

  function getItemName(kind, id) {
    const o = getEquipObj(kind, id);
    return (o && o.name) || id || 'Trang bị';
  }

  function getRarityMult(kind, id, state) {
    if (!state) return 1.0;
    const map = kind === 'armor' ? state.armorRarities : state.weaponRarities;
    const rId = (map && map[id]) || 'common';
    return RARITY_DUR_MULT[rId] != null ? RARITY_DUR_MULT[rId] : 1.0;
  }

  function ensureStore(state) {
    if (!state) return {};
    if (!state.itemDurability || typeof state.itemDurability !== 'object' || Array.isArray(state.itemDurability)) {
      state.itemDurability = {};
    }
    return state.itemDurability;
  }

  function getMaxDurability(kind, id, state) {
    if (!id) return 0;
    if (kind === 'weapon') {
      if (id === 'fists') return 0;
      const w = getWeaponObj(id);
      if (!w || !w.durability || w.durability <= 0) return 0;
      return Math.max(1, Math.round(w.durability * getRarityMult('weapon', id, state)));
    }
    if (kind === 'armor') {
      const a = getArmorObj(id);
      if (!a) return 0;
      const base = (typeof a.durability === 'number' && a.durability > 0)
        ? a.durability
        : Math.max(80, Math.round(60 + (a.def || a.armor || 10) * 1.4));
      return Math.max(1, Math.round(base * getRarityMult('armor', id, state)));
    }
    return 0;
  }

  function getDurability(kind, id, state) {
    const key = makeKey(kind, id);
    const max = getMaxDurability(kind, id, state);
    if (max <= 0) {
      return { key, cur: 0, max: 0, pct: 100, broken: false, low: false, infinite: true };
    }
    const store = state && state.itemDurability;
    const raw = (store && typeof store[key] === 'number' && Number.isFinite(store[key]))
      ? store[key]
      : max;
    const cur = Math.max(0, Math.min(max, raw));
    const pct = cur <= 0 ? 0 : Math.min(100, Math.max(1, Math.round((cur / max) * 100)));
    return {
      key,
      cur: round1(cur),
      max,
      pct,
      broken: cur <= 0.001,
      low: cur > 0.001 && (cur / max) < 0.2,
      infinite: false
    };
  }

  function isBroken(kind, id, state) {
    const d = getDurability(kind, id, state);
    return !d.infinite && d.broken;
  }

  function setFullDurability(kind, id, state) {
    const max = getMaxDurability(kind, id, state);
    if (max <= 0 || !state) return;
    const store = ensureStore(state);
    const key = makeKey(kind, id);
    store[key] = max;
    _lowWarned.delete(key);
    delete _brokenWarnTs[key];
  }

  function damageItemDurability(kind, id, amount, state, opts) {
    if (!state || !id) return null;
    const max = getMaxDurability(kind, id, state);
    if (max <= 0) return null;
    const wDurDrain = (KNG.getWorldRates && Number.isFinite(Number(KNG.getWorldRates().durabilityDrain)))
      ? Number(KNG.getWorldRates().durabilityDrain)
      : 1.0;
    if (wDurDrain <= 0) return getDurability(kind, id, state);
    const loss = Math.max(0, (Number(amount) || 0) * wDurDrain);
    if (loss <= 0) return getDurability(kind, id, state);

    const store = ensureStore(state);
    const key = makeKey(kind, id);
    const prev = (typeof store[key] === 'number' && Number.isFinite(store[key])) ? store[key] : max;
    const next = Math.max(0, Math.min(max, Math.round((prev - loss) * 100) / 100));
    store[key] = next;

    const info = getDurability(kind, id, state);
    const toastFn = (opts && typeof opts.toast === 'function')
      ? opts.toast
      : (KNG._durabilityHooks && KNG._durabilityHooks.toast);
    const itemName = getItemName(kind, id);

    if (prev > 0.001 && info.broken) {
      _lowWarned.add(key);
      if (toastFn) toastFn(`🔧 ${itemName} đã hỏng! Hãy sửa chữa để dùng tiếp.`, 'bad');
      if (opts && typeof opts.onBreak === 'function') opts.onBreak(info);
    } else if (info.low && !_lowWarned.has(key)) {
      _lowWarned.add(key);
      if (toastFn) toastFn(`⚠️ ${itemName} sắp hỏng (còn ${info.pct}%)!`, 'bad');
    } else if (info.pct >= 20) {
      _lowWarned.delete(key);
    }

    return info;
  }

  function notifyBrokenUse(kind, id, state, toastFn) {
    const key = makeKey(kind, id);
    const now = Date.now();
    if (_brokenWarnTs[key] && now - _brokenWarnTs[key] < 1600) return;
    _brokenWarnTs[key] = now;
    const itemName = getItemName(kind, id);
    const fn = toastFn || (KNG._durabilityHooks && KNG._durabilityHooks.toast);
    if (!fn) return;
    if (isStoneEra(kind, id) && canAffordRepair(kind, id, state, 'bag')) {
      fn(`🔧 ${itemName} đã hỏng! Mở Balo hoặc chạm lại ô Hotbar để sửa nhanh.`, 'bad');
    } else {
      fn(`🔧 ${itemName} đã hỏng! Hãy sửa chữa để dùng tiếp.`, 'bad');
    }
  }

  function findBaseRecipe(kind, id) {
    const list = KNG.RECIPES || [];
    if (kind === 'weapon') return list.find(r => r && r.outWeapon === id) || null;
    if (kind === 'armor') {
      const direct = list.find(r => r && r.outArmor === id);
      if (direct) return direct;
      const chestFallback = list.find(r => r && r.outArmor === id + '_chest');
      if (chestFallback) return chestFallback;
      const baseSet = (KNG.BASE_ARMORS || KNG.ARMORS || []).find(a => a && a.id === id);
      if (baseSet && baseSet.partCosts && baseSet.partCosts.chest) return { cost: baseSet.partCosts.chest };
      return null;
    }
    return null;
  }

  function isStoneEra(kind, id) {
    if (kind === 'weapon') {
      const w = getWeaponObj(id);
      if (w && w.era === 'Đồ Đá') return true;
    } else if (kind === 'armor') {
      const baseId = String(id || '').replace(/_(head|chest|legs|hands|feet)$/, '');
      if (STONE_ARMOR_IDS.has(id) || STONE_ARMOR_IDS.has(baseId)) return true;
    }
    const rec = findBaseRecipe(kind, id);
    if (rec && rec.techNode) {
      const node = (KNG.TECH_NODES || []).find(n => n.id === rec.techNode);
      if (node && node.era === 'Đồ Đá') return true;
    }
    return false;
  }

  function getRepairCost(kind, id, state) {
    const d = getDurability(kind, id, state);
    if (d.infinite || d.cur >= d.max - 0.001) return {};
    const lossRatio = Math.max(0, Math.min(1, 1 - d.cur / Math.max(1, d.max)));
    if (lossRatio <= 0) return {};

    const rec = findBaseRecipe(kind, id);
    let baseCost = (rec && rec.cost && Object.keys(rec.cost).length) ? rec.cost : { iron_ingot: 2, wood: 2 };
    const entries = Object.entries(baseCost).filter(([k, v]) => k && v > 0);
    const nonTribute = entries.filter(([k]) => k !== 'boss_tribute');
    const chosen = nonTribute.length > 0 ? nonTribute : entries;

    const cost = {};
    chosen.forEach(([mat, qty]) => {
      cost[mat] = Math.max(1, Math.ceil(Number(qty) * 0.5 * lossRatio));
    });
    return cost;
  }

  function isAtRepairStation(state, context) {
    if (context && STATION_CONTEXTS.has(context)) return true;
    if (!state) return false;
    if (state.zoneId === 'camp') return true;
    const p = state.player;
    const builds = (state.builds && state.builds[state.zoneId]) || [];
    if (p && builds.length) {
      for (let i = 0; i < builds.length; i++) {
        const b = builds[i];
        if (b && (b.type === 'workbench' || b.type === 'field_workbench') && Math.hypot((b.x || 0) - p.x, (b.y || 0) - p.y) <= 140) {
          return true;
        }
      }
    }
    return false;
  }

  function canPullFromCampStorage(state, context) {
    if (!state) return false;
    return state.zoneId === 'camp' || (context && CAMP_PULL_CONTEXTS.has(context));
  }

  function canRepairHere(kind, id, state, context) {
    return isStoneEra(kind, id) || isAtRepairStation(state, context);
  }

  function getAvailableMatForRepair(matId, state, context) {
    if (!state || !matId) return 0;
    let total = Number(state.inv && state.inv[matId]) || 0;
    if (canPullFromCampStorage(state, context)) {
      const wb = state.stationInv && state.stationInv.workbench;
      if (wb) total += Number(wb[matId]) || 0;
      if (state.vaultStorage) total += Number(state.vaultStorage[matId]) || 0;
    }
    return Math.max(0, Math.floor(total));
  }

  function consumeMatForRepair(matId, qty, state, context) {
    let rem = Math.max(0, Math.floor(Number(qty) || 0));
    if (rem <= 0 || !state) return 0;
    const sources = [state.inv];
    if (canPullFromCampStorage(state, context)) {
      if (state.stationInv && state.stationInv.workbench) sources.push(state.stationInv.workbench);
      if (state.vaultStorage) sources.push(state.vaultStorage);
    }
    for (let i = 0; i < sources.length && rem > 0; i++) {
      const src = sources[i];
      if (!src) continue;
      const have = Math.max(0, Math.floor(Number(src[matId]) || 0));
      if (have <= 0) continue;
      const take = Math.min(have, rem);
      src[matId] = have - take;
      if (src[matId] <= 0) delete src[matId];
      rem -= take;
    }
    return qty - rem;
  }

  function canAffordRepair(kind, id, state, context) {
    const cost = getRepairCost(kind, id, state);
    const entries = Object.entries(cost);
    if (!entries.length) return false;
    return entries.every(([mat, need]) => getAvailableMatForRepair(mat, state, context) >= need);
  }

  function formatRepairCostText(cost, state, context) {
    const itemsMap = KNG.ITEMS || {};
    return Object.entries(cost || {}).map(([mat, need]) => {
      const it = itemsMap[mat] || {};
      const have = state ? getAvailableMatForRepair(mat, state, context) : 0;
      return `${it.icon || '📦'} ${it.name || mat} ${have}/${need}`;
    }).join(' • ');
  }

  function formatRepairCostHtml(cost, state, context) {
    const itemsMap = KNG.ITEMS || {};
    return Object.entries(cost || {}).map(([mat, need]) => {
      const it = itemsMap[mat] || {};
      const have = state ? getAvailableMatForRepair(mat, state, context) : 0;
      const ok = have >= need;
      return `<span class="${ok ? 'v226-cost-ok' : 'v226-cost-miss'}" data-item-tip="${mat}" title="Chạm xem nguồn kiếm">${it.icon || '📦'} ${need} (${have})</span>`;
    }).join(' ');
  }

  function getHooks(opts) {
    const def = KNG._durabilityHooks || {};
    return {
      toast: (opts && opts.toast) || def.toast || null,
      recalcStats: (opts && opts.recalcStats) || def.recalcStats || null,
      saveGame: (opts && opts.saveGame) || def.saveGame || null,
      updateHUD: (opts && opts.updateHUD) || def.updateHUD || null
    };
  }

  function repairItem(kind, id, state, opts) {
    const o = opts || {};
    const ctx = o.context || 'bag';
    const hooks = getHooks(o);
    if (!state || !id) return { ok: false, reason: 'invalid' };
    const d = getDurability(kind, id, state);
    if (d.infinite || d.cur >= d.max - 0.001) {
      return { ok: false, reason: 'full' };
    }
    if (!canRepairHere(kind, id, state, ctx)) {
      if (hooks.toast && !o.silent) {
        hooks.toast('⚒ Cần đứng tại Bàn Chế Tạo, Lò Rèn, Xưởng Lõi hoặc Doanh Trại để sửa món đồ này!', 'bad');
      }
      return { ok: false, reason: 'station' };
    }
    const cost = getRepairCost(kind, id, state);
    const entries = Object.entries(cost);
    if (!entries.every(([mat, need]) => getAvailableMatForRepair(mat, state, ctx) >= need)) {
      if (hooks.toast && !o.silent) {
        hooks.toast(`Thiếu nguyên liệu sửa: ${formatRepairCostText(cost, state, ctx)}`, 'bad');
      }
      return { ok: false, reason: 'mats', cost };
    }
    entries.forEach(([mat, need]) => consumeMatForRepair(mat, need, state, ctx));
    setFullDurability(kind, id, state);
    if (KNG.Audio && !o.silent) KNG.Audio.play('click');
    if (hooks.recalcStats) hooks.recalcStats();
    if (hooks.saveGame && !o.silent) hooks.saveGame(true);
    if (hooks.updateHUD && !o.silent) hooks.updateHUD();
    if (hooks.toast && !o.silent) hooks.toast(`🔧 Đã sửa đầy 100% ${getItemName(kind, id)}!`, 'good');
    return { ok: true, name: getItemName(kind, id), cost };
  }

  function getOwnedRepairCandidates(state, context) {
    if (!state) return [];
    const seen = new Set();
    const list = [];
    const pushIfWorn = (kind, id) => {
      if (!id || id === 'fists') return;
      const key = makeKey(kind, id);
      if (seen.has(key)) return;
      seen.add(key);
      const d = getDurability(kind, id, state);
      if (d.infinite || d.cur >= d.max - 0.001) return;
      list.push({ kind, id, key, dur: d, allowed: canRepairHere(kind, id, state, context) });
    };
    (state.ownedWeapons || []).forEach(id => pushIfWorn('weapon', id));
    (state.ownedArmors || []).forEach(id => pushIfWorn('armor', id));
    // Equipped armor IDs in case legacy save omits from ownedArmors
    const eq = (state.player && state.player.equipSlots) || {};
    [state.player && state.player.armorId, eq.head, eq.chest, eq.hands, eq.legs, eq.feet].forEach(id => {
      if (id) pushIfWorn('armor', id);
    });
    // Broken items first, then lowest %
    list.sort((a, b) => (a.dur.broken === b.dur.broken ? a.dur.pct - b.dur.pct : (a.dur.broken ? -1 : 1)));
    return list;
  }

  function countRepairableItems(state, context) {
    const all = getOwnedRepairCandidates(state, context);
    const allowed = all.filter(x => x.allowed);
    const affordable = allowed.filter(x => canAffordRepair(x.kind, x.id, state, context));
    return {
      totalWorn: all.length,
      allowedCount: allowed.length,
      affordableCount: affordable.length,
      brokenCount: all.filter(x => x.dur.broken).length
    };
  }

  function repairAllBroken(state, opts) {
    const o = opts || {};
    const ctx = o.context || 'craft';
    const hooks = getHooks(o);
    const list = getOwnedRepairCandidates(state, ctx);
    if (!list.length) {
      if (hooks.toast) hooks.toast('Tất cả vũ khí và giáp đều còn nguyên vẹn 100%!', 'info');
      return { repaired: 0, skippedMats: 0, skippedStation: 0 };
    }
    let repaired = 0, skippedMats = 0, skippedStation = 0;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item.allowed) { skippedStation++; continue; }
      const res = repairItem(item.kind, item.id, state, { context: ctx, silent: true });
      if (res.ok) repaired++;
      else if (res.reason === 'mats') skippedMats++;
    }
    if (repaired > 0) {
      if (KNG.Audio) KNG.Audio.play('click');
      if (hooks.recalcStats) hooks.recalcStats();
      if (hooks.saveGame) hooks.saveGame(true);
      if (hooks.updateHUD) hooks.updateHUD();
      const extra = [];
      if (skippedMats > 0) extra.push(`${skippedMats} món thiếu nguyên liệu`);
      if (skippedStation > 0) extra.push(`${skippedStation} món cần Bàn Chế Tạo/Lò Rèn`);
      if (hooks.toast) hooks.toast(`🔧 Đã sửa ${repaired} món đồ${extra.length ? ' (' + extra.join(', ') + ')' : ''}!`, 'good');
    } else if (hooks.toast) {
      if (skippedMats > 0) hooks.toast(`Thiếu nguyên liệu để sửa ${skippedMats} món đồ.`, 'bad');
      else if (skippedStation > 0) hooks.toast(`Cần Bàn Chế Tạo / Lò Rèn / Doanh Trại để sửa ${skippedStation} món đồ cao cấp.`, 'bad');
    }
    return { repaired, skippedMats, skippedStation };
  }

  function getBarColor(pct) {
    if (pct > 50) return '#48e070';
    if (pct >= 20) return '#ffd859';
    return '#ff4d5a';
  }

  function renderDurBarHtml(kind, id, state) {
    const d = getDurability(kind, id, state);
    if (d.infinite) return '';
    const col = getBarColor(d.pct);
    const bar = `<div class="ark-dur-bar"><i style="width:${d.pct}%;background:${col}"></i></div>`;
    if (d.broken) {
      return `<span class="ark-dur-broken-ic" title="Đã hỏng — cần sửa chữa">🔧</span>${bar}`;
    }
    return bar;
  }

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById('ark-dur-v226-css')) return;
    const style = document.createElement('style');
    style.id = 'ark-dur-v226-css';
    style.textContent = `
      .ark-dur-bar {
        position: absolute; left: 2px; right: 2px; bottom: 2px;
        height: 3px; background: rgba(0, 0, 0, 0.72);
        border-radius: 2px; overflow: hidden; pointer-events: none; z-index: 4;
      }
      .ark-dur-bar > i {
        display: block; height: 100%; transition: width 0.16s linear;
      }
      .ark-dur-broken-ic, .hb-broken-ic {
        position: absolute; right: 2px; top: 2px;
        font-size: 11px; line-height: 1;
        background: rgba(140, 20, 28, 0.88);
        border: 1px solid #ff5e57;
        border-radius: 3px; padding: 1px;
        pointer-events: none; z-index: 5;
      }
      .ark-item-cell.is-broken, .ark-eq-slot.is-broken, .knhd-hb-slot.is-broken {
        background: rgba(155, 28, 36, 0.38) !important;
        border-color: #ff4d5a !important;
      }
      .knhd-hb-slot .hb-dur {
        height: 3px !important;
        left: 2px !important; right: 2px !important; bottom: 2px !important;
      }
      .v226-repair-row {
        display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
        font-size: 11px; margin-top: 4px; color: #dbe7f5;
      }
      .v226-cost-ok { color: #5be068; font-weight: 700; }
      .v226-cost-miss { color: #ff6b6b; font-weight: 700; }
      .v226-dur-badge {
        display: inline-block; padding: 1px 6px; border-radius: 4px;
        font-size: 10.5px; font-weight: 800; border: 1px solid transparent;
      }
      .v226-dur-badge.ok { background: rgba(72, 224, 112, 0.16); border-color: #48e070; color: #7dff9b; }
      .v226-dur-badge.mid { background: rgba(255, 216, 89, 0.16); border-color: #ffd859; color: #ffe588; }
      .v226-dur-badge.low { background: rgba(255, 77, 90, 0.22); border-color: #ff4d5a; color: #ff8e96; }
    `;
    document.head.appendChild(style);
  }

  injectStyles();

  KNG.ArkDurabilityV226 = {
    RARITY_DUR_MULT,
    getMaxDurability,
    getDurability,
    isBroken,
    setFullDurability,
    damageItemDurability,
    notifyBrokenUse,
    findBaseRecipe,
    isStoneEra,
    getRepairCost,
    isAtRepairStation,
    canPullFromCampStorage,
    canRepairHere,
    getAvailableMatForRepair,
    consumeMatForRepair,
    canAffordRepair,
    formatRepairCostText,
    formatRepairCostHtml,
    repairItem,
    getOwnedRepairCandidates,
    countRepairableItems,
    repairAllBroken,
    getBarColor,
    renderDurBarHtml,
    injectStyles
  };
})(typeof window !== 'undefined' ? window : globalThis);
