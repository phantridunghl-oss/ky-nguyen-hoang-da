/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP — v1.5.1
 * Module: data/models/ark_hud_crafting_overhaul.js
 * ============================================================================
 * Exports: window.KNG.ArkHudOverhaul & window.KNHD_ARK_OVERHAUL_V151
 * - Hotbar10Controller: Thanh Hotbar 10 ô (1..9, 0) + nút [🎒] chuẩn ARK/Minecraft
 * - migrateSaveV151: Nâng cấp & dọn sạch Save cũ an toàn
 * - Unified 3-Pane ARK Inventory & Crafting UI helpers
 */
(function (global) {
  'use strict';

  global.KNG = global.KNG || {};

  const HOTBAR_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  const HOTBAR_SIZE = 10;

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getIconHTML(id, fallback, px, rarity) {
    const fn = (global.KNG.UIHooks && typeof global.KNG.UIHooks.getIconHTML === 'function')
      ? global.KNG.UIHooks.getIconHTML
      : (typeof global.KNG.getItemIconHTML === 'function' ? global.KNG.getItemIconHTML : null);
    if (fn) {
      const html = fn(id, {
        px: px || 24,
        rarity: rarity || null,
        autoRarity: !rarity,
        fallback: fallback || '📦'
      });
      if (html) return html;
    }
    return fallback || '📦';
  }

  function getDeployableQty(def, inv) {
    if (!def || !def.cost || !inv) return 0;
    const entries = Object.entries(def.cost);
    if (!entries.length) return 0;
    let minQ = Infinity;
    for (let i = 0; i < entries.length; i++) {
      const [k, v] = entries[i];
      const can = Math.floor((Number(inv[k]) || 0) / Math.max(1, Number(v) || 1));
      if (can < minQ) minQ = can;
    }
    return Number.isFinite(minQ) ? Math.max(0, minQ) : 0;
  }

  function getWeaponObj(id) {
    return (global.KNG.WEAPONS || []).find(w => w.id === id) || null;
  }

  function getArmorObj(id) {
    return (global.KNG.ARMORS || []).find(a => a.id === id) || null;
  }

  function getDeployableObj(id) {
    return (global.KNG.FIELD_DEPLOYABLES || []).find(d => d.id === id) || null;
  }

  function inferEquipSlot(armorObj) {
    if (!armorObj) return 'chest';
    if (armorObj.slot) return armorObj.slot;
    const id = String(armorObj.id || '').toLowerCase();
    if (/helm|hat|mask|hood|_head$|head/.test(id)) return 'head';
    if (/_legs$|pants|greave|legging|leg/.test(id)) return 'legs';
    if (/_hands$|glove|gaunt|hand/.test(id)) return 'hands';
    if (/_feet$|boot|shoe|feet|flipper/.test(id)) return 'feet';
    return 'chest';
  }

  function resolveHotbarEntry(entry, state, weaponCtrl, ammoAdapterFn) {
    if (!entry || !entry.id || !state) return null;
    const kind = entry.kind;
    const id = entry.id;

    // Never allow virtual skills or fists in slots
    if (kind === 'skill' || id === 'fists') return null;

    if (kind === 'weapon') {
      if (!Array.isArray(state.ownedWeapons) || !state.ownedWeapons.includes(id)) return null;
      const w = getWeaponObj(id);
      if (!w) return null;
      const dV = global.KNG.ArkDurabilityV226;
      const dInfo = dV ? dV.getDurability('weapon', w.id, state) : null;
      const durPct = (dInfo && !dInfo.infinite)
        ? dInfo.pct
        : ((state.weaponDur && typeof state.weaponDur[id] === 'number') ? Math.max(0, Math.min(100, state.weaponDur[id])) : (w.durability > 0 ? 100 : null));
      const durBroken = !!(dInfo && !dInfo.infinite && dInfo.broken);
      let ammoText = '';
      if (weaponCtrl && w.mode !== 'melee') {
        const hs = weaponCtrl.getHudState(w.id, w, ammoAdapterFn ? ammoAdapterFn(w) : null);
        if (hs && hs.isRanged) {
          const res = w.ammo ? (Number(state.inv && state.inv[w.ammo]) || 0) : '∞';
          ammoText = hs.isReloading ? `${Math.round(hs.reloadProg * 100)}%` : `${hs.curMag}/${res}`;
        }
      } else if (w.ammo) {
        ammoText = `${Number(state.inv && state.inv[w.ammo]) || 0}`;
      }
      return {
        kind: 'weapon',
        id: w.id,
        name: w.name,
        icon: w.icon || '⚔',
        qty: 1,
        ammoText,
        durPct,
        durBroken,
        rarity: (state.weaponRarities && state.weaponRarities[w.id]) || null
      };
    }

    if (kind === 'armor') {
      if (!Array.isArray(state.ownedArmors) || !state.ownedArmors.includes(id)) return null;
      const a = getArmorObj(id);
      if (!a) return null;
      const dV = global.KNG.ArkDurabilityV226;
      const dInfo = dV ? dV.getDurability('armor', a.id, state) : null;
      const durPct = (dInfo && !dInfo.infinite)
        ? dInfo.pct
        : ((state.armorDur && typeof state.armorDur[id] === 'number') ? Math.max(0, Math.min(100, state.armorDur[id])) : 100);
      const durBroken = !!(dInfo && !dInfo.infinite && dInfo.broken);
      return {
        kind: 'armor',
        id: a.id,
        name: a.name,
        icon: a.icon || '🛡️',
        qty: 1,
        ammoText: '',
        durPct,
        durBroken,
        rarity: (state.armorRarities && state.armorRarities[a.id]) || null
      };
    }

    if (kind === 'place') {
      const def = getDeployableObj(id);
      if (!def) return null;
      const qty = getDeployableQty(def, state.inv);
      if (qty <= 0) return null;
      return {
        kind: 'place',
        id: def.id,
        name: def.name,
        icon: def.icon || '🔥',
        qty,
        ammoText: '',
        durPct: null,
        rarity: null
      };
    }

    // item (food, util, tame, tool, ammo, mat, seal, etc.)
    const it = (global.KNG.ITEMS || {})[id];
    const qty = Number(state.inv && state.inv[id]) || 0;
    if (!it || qty <= 0) return null;
    return {
      kind: 'item',
      id,
      name: it.name || id,
      icon: it.icon || '📦',
      qty,
      ammoText: '',
      durPct: (it.type === 'tool' || it.type === 'gear') ? 100 : null,
      rarity: null
    };
  }

  function makeEntryFromBagToken(token, state) {
    if (!token || !state) return null;
    if (token.startsWith('w:')) {
      const id = token.slice(2);
      if (id === 'fists' || !getWeaponObj(id)) return null;
      return { kind: 'weapon', id };
    }
    if (token.startsWith('a:')) {
      const id = token.slice(2);
      if (!getArmorObj(id)) return null;
      return { kind: 'armor', id };
    }
    if (token.startsWith('p:')) {
      const id = token.slice(2);
      const def = getDeployableObj(id);
      if (!def || getDeployableQty(def, state.inv) <= 0) return null;
      return { kind: 'place', id };
    }
    const id = token.startsWith('i:') ? token.slice(2) : token;
    if ((global.KNG.ITEMS || {})[id] && (Number(state.inv && state.inv[id]) || 0) > 0) {
      return { kind: 'item', id };
    }
    if (getWeaponObj(id) && id !== 'fists' && (state.ownedWeapons || []).includes(id)) {
      return { kind: 'weapon', id };
    }
    if (getDeployableObj(id) && getDeployableQty(getDeployableObj(id), state.inv) > 0) {
      return { kind: 'place', id };
    }
    return null;
  }

  function migrateSaveV151(saved) {
    if (!saved || typeof saved !== 'object') return saved;
    saved.ownedWeapons = Array.isArray(saved.ownedWeapons) ? saved.ownedWeapons.filter(id => id && getWeaponObj(id)) : ['fists'];
    if (!saved.ownedWeapons.includes('fists')) saved.ownedWeapons.unshift('fists');
    saved.ownedArmors = Array.isArray(saved.ownedArmors) ? saved.ownedArmors.filter(id => id && getArmorObj(id)) : [];
    saved.inv = (saved.inv && typeof saved.inv === 'object') ? saved.inv : {};
    saved.player = (saved.player && typeof saved.player === 'object') ? saved.player : {};

    // Normalize 6 equipment slots while keeping armorId synced with chest slot
    const prevSlots = (saved.player.equipSlots && typeof saved.player.equipSlots === 'object') ? saved.player.equipSlots : {};
    const armorId = (saved.player.armorId && saved.ownedArmors.includes(saved.player.armorId)) ? saved.player.armorId : null;
    saved.player.equipSlots = {
      head: (prevSlots.head && saved.ownedArmors.includes(prevSlots.head)) ? prevSlots.head : null,
      chest: (prevSlots.chest && saved.ownedArmors.includes(prevSlots.chest)) ? prevSlots.chest : armorId,
      hands: (prevSlots.hands && saved.ownedArmors.includes(prevSlots.hands)) ? prevSlots.hands : null,
      legs: (prevSlots.legs && saved.ownedArmors.includes(prevSlots.legs)) ? prevSlots.legs : null,
      feet: (prevSlots.feet && saved.ownedArmors.includes(prevSlots.feet)) ? prevSlots.feet : null,
      offhand: (prevSlots.offhand && ((saved.inv[prevSlots.offhand] || 0) > 0 || saved.ownedWeapons.includes(prevSlots.offhand))) ? prevSlots.offhand : null,
      seal: (prevSlots.seal && (saved.inv[prevSlots.seal] || 0) > 0) ? prevSlots.seal : null
    };
    saved.player.armorId = saved.player.equipSlots.chest || null;

    // Normalize 10-slot hotbar: strictly null for empty/invalid/0-qty slots
    const rawHb = Array.isArray(saved.hotbar) ? saved.hotbar : [];
    const nextHb = new Array(HOTBAR_SIZE).fill(null);
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const sl = rawHb[i];
      if (!sl || typeof sl !== 'object' || !sl.id) continue;
      if (sl.kind === 'skill' || sl.id === 'fists') continue;
      const valid = resolveHotbarEntry(sl, saved, null, null);
      if (valid) nextHb[i] = { kind: valid.kind, id: valid.id };
    }

    // Keep currently equipped weapon on hotbar slot 1 (index 0) if valid & not already placed
    const curWpn = saved.player.weaponId;
    if (curWpn && curWpn !== 'fists' && saved.ownedWeapons.includes(curWpn)) {
      const hasCur = nextHb.some(s => s && s.kind === 'weapon' && s.id === curWpn);
      if (!hasCur) {
        const emptyIdx = nextHb[0] === null ? 0 : nextHb.findIndex(s => s === null);
        if (emptyIdx >= 0) nextHb[emptyIdx] = { kind: 'weapon', id: curWpn };
      }
    }

    saved.hotbar = nextHb;
    saved.version = '1.5.1';
    return saved;
  }

  function getItemFilterCat(it, id, kind) {
    if (kind === 'weapon' || kind === 'armor') return 'eq';
    if (!it) return 'mat';
    const rawId = String(id || '').toLowerCase();
    const t = String(it.type || '').toLowerCase();
    if (t === 'saddle' || rawId.startsWith('saddle_')) return 'saddle';
    if (t === 'food') return 'food';
    if (
      t === 'ammo' || t === 'trap' || t === 'tame' || t === 'util' || t === 'utility' ||
      rawId.includes('bola') || rawId.includes('net_') || rawId.includes('dart') ||
      rawId.includes('ammo') || rawId.includes('cell') || rawId.includes('flask') ||
      rawId.includes('narcotic') || rawId.includes('capsule') || rawId.includes('cryopod')
    ) return 'ammo';
    if (t === 'gear' || t === 'tool' || t === 'weapon' || t === 'armor') return 'eq';
    return 'mat';
  }

  function getCellCatClass(kind, it, id) {
    if (kind === 'weapon' || kind === 'armor') return 'cat-equip';
    const rawId = String(id || '').toLowerCase();
    const t = String((it && it.type) || '').toLowerCase();
    if (t === 'seal' || t === 'relic' || t === 'tribute' || rawId.includes('tribute') || rawId.includes('seal_') || rawId.includes('boss_')) return 'cat-relic';
    if (t === 'food') return 'cat-food';
    if (t === 'saddle' || rawId.startsWith('saddle_')) return 'cat-equip';
    if (
      t === 'ammo' || t === 'trap' || t === 'tame' ||
      rawId.includes('bola') || rawId.includes('net_') || rawId.includes('dart') ||
      rawId.includes('ammo') || rawId.includes('cell') || rawId.includes('flask') ||
      rawId.includes('narcotic') || rawId.includes('capsule') || rawId.includes('cryopod')
    ) return 'cat-ammo';
    return 'cat-mat';
  }

  function getUnifiedBagEntries(state, opts) {
    const o = opts || {};
    const filter = o.filter || 'all';
    const search = String(o.search || '').trim().toLowerCase();
    const out = [];
    const eqSlots = (state.player && state.player.equipSlots) || {};
    const equippedArmors = new Set([
      state.player && state.player.armorId,
      eqSlots.head, eqSlots.chest, eqSlots.hands, eqSlots.legs, eqSlots.feet, eqSlots.offhand
    ].filter(Boolean));

    const matchSearch = (name, id) => {
      if (!search) return true;
      return String(name || '').toLowerCase().includes(search) || String(id || '').toLowerCase().includes(search);
    };

    // 1. Owned weapons (excluding fists)
    (state.ownedWeapons || []).forEach(id => {
      if (!id || id === 'fists') return;
      const w = getWeaponObj(id);
      if (!w) return;
      if (filter !== 'all' && filter !== 'eq') return;
      if (!matchSearch(w.name, id)) return;
      const en = (state.enhancements && state.enhancements['w:' + id]) || { lv: 0 };
      const rId = (state.weaponRarities && state.weaponRarities[id]) || 'common';
      out.push({
        token: 'w:' + id,
        kind: 'weapon',
        id,
        name: w.name,
        icon: w.icon || '⚔',
        qty: 1,
        wt: 4.5,
        cat: 'eq',
        catClass: 'cat-equip',
        rarity: rId,
        enhLv: en.lv || 0,
        equipped: state.player && state.player.weaponId === id
      });
    });

    // 2. Unequipped owned armors
    (state.ownedArmors || []).forEach(id => {
      if (!id || equippedArmors.has(id)) return;
      const a = getArmorObj(id);
      if (!a) return;
      if (filter !== 'all' && filter !== 'eq') return;
      if (!matchSearch(a.name, id)) return;
      const en = (state.enhancements && state.enhancements['a:' + id]) || { lv: 0 };
      const rId = (state.armorRarities && state.armorRarities[id]) || 'common';
      out.push({
        token: 'a:' + id,
        kind: 'armor',
        id,
        name: a.name,
        icon: a.icon || '🛡️',
        qty: 1,
        wt: 8.0,
        cat: 'eq',
        catClass: 'cat-equip',
        rarity: rId,
        enhLv: en.lv || 0,
        equipped: false
      });
    });

    // 3. Regular inventory items (qty > 0 only)
    const T = global.KNG.Taming;
    Object.entries(state.inv || {}).forEach(([id, q]) => {
      const qty = Number(q) || 0;
      if (qty <= 0) return;
      const it = (global.KNG.ITEMS || {})[id];
      if (!it) return;
      const cat = getItemFilterCat(it, id, 'item');
      if (filter !== 'all' && filter !== cat) {
        // Legacy 'use' alias keeps food/ammo accessible
        if (!(filter === 'use' && (cat === 'food' || cat === 'ammo'))) return;
      }
      if (!matchSearch(it.name, id)) return;
      const unitW = (T && T.getItemWeight) ? T.getItemWeight(id) : 0.6;
      out.push({
        token: 'i:' + id,
        kind: 'item',
        id,
        name: it.name || id,
        icon: it.icon || '📦',
        qty,
        wt: Math.round(unitW * qty * 10) / 10,
        cat,
        catClass: getCellCatClass('item', it, id),
        type: it.type,
        rarity: (it.type === 'seal' || it.type === 'relic') ? 'legendary' : null,
        enhLv: 0,
        equipped: false
      });
    });

    // Sort
    const sortMode = o.sortMode || 'cat';
    if (sortMode === 'az') {
      out.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    } else if (sortMode === 'weight') {
      out.sort((a, b) => b.wt - a.wt);
    } else {
      const ord = { eq: 0, saddle: 1, food: 2, ammo: 3, use: 3, mat: 4 };
      out.sort((a, b) => ((ord[a.cat] ?? 5) - (ord[b.cat] ?? 5)) || (a.kind === b.kind ? 0 : (a.kind === 'weapon' ? -1 : 1)) || a.name.localeCompare(b.name, 'vi'));
    }

    return out;
  }

  class Hotbar10Controller {
    constructor() {
      this.wrapEl = null;
      this.barEl = null;
      this.toastEl = null;
      this.toastTimer = null;
      this.slots = new Array(HOTBAR_SIZE).fill(null);
      this.callbacks = {};
      this.lastSig = '';
      this._holdTimers = {};
    }

    init(callbacks) {
      this.callbacks = callbacks || {};
      if (typeof document === 'undefined') return;

      // Remove legacy v1.4.5 hotbar if present
      let wrap = document.getElementById('knhd-hotbar-wrap');
      if (wrap && !wrap.dataset.v151) {
        wrap.remove();
        wrap = null;
      }
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'knhd-hotbar-wrap';
        wrap.dataset.v151 = '1';
        wrap.className = 'hud-interactive';
        wrap.innerHTML = '<div id="knhd-hotbar-toast"></div><div id="knhd-hotbar" class="hotbar hotbar-10"></div>';
        document.body.appendChild(wrap);
      }
      this.wrapEl = wrap;
      this.barEl = wrap.querySelector('#knhd-hotbar');
      this.toastEl = wrap.querySelector('#knhd-hotbar-toast');
      this.lastSig = '';
    }

    showItemToast(label) {
      if (!this.toastEl || !label) return;
      this.toastEl.textContent = String(label);
      this.toastEl.classList.add('show');
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        if (this.toastEl) this.toastEl.classList.remove('show');
      }, 1500);
    }

    sync(snapshot) {
      if (!this.barEl || !snapshot) return;
      const state = snapshot.state;
      if (!state) return;
      if (!Array.isArray(state.hotbar) || state.hotbar.length !== HOTBAR_SIZE) {
        state.hotbar = new Array(HOTBAR_SIZE).fill(null);
      }

      const resolved = new Array(HOTBAR_SIZE).fill(null);
      for (let i = 0; i < HOTBAR_SIZE; i++) {
        const raw = state.hotbar[i];
        if (!raw) continue;
        const r = resolveHotbarEntry(raw, state, snapshot.weaponCtrl, snapshot.ammoAdapterFn);
        if (!r) {
          // Auto-clean depleted / invalid entries to null
          state.hotbar[i] = null;
          resolved[i] = null;
        } else {
          resolved[i] = r;
        }
      }

      const activeWpnId = (state.player && state.player.weaponId) || 'fists';
      const ghostId = state.ghostPlaceId || null;
      const equippedSnare = state.equippedSnare || null;
      const bagOpen = !!snapshot.bagOpen;
      const sig = JSON.stringify([resolved, activeWpnId, ghostId, bagOpen, equippedSnare]);
      this.slots = resolved;
      if (sig === this.lastSig) return;
      this.lastSig = sig;
      this.render(activeWpnId, ghostId, bagOpen, equippedSnare);
    }

    selectSlot(idx) {
      if (idx < 0 || idx >= HOTBAR_SIZE) return;
      if (typeof this.callbacks.onSlotActivate === 'function') {
        this.callbacks.onSlotActivate(idx, this.slots[idx]);
      }
    }

    render(activeWpnId, ghostId, bagOpen, equippedSnare) {
      if (!this.barEl || global.KNG.isDraggingItem) return;
      this.barEl.textContent = '';

      for (let i = 0; i < HOTBAR_SIZE; i++) {
        const sl = this.slots[i];
        const slotEl = document.createElement('button');
        slotEl.type = 'button';
        slotEl.dataset.hbIdx = String(i);
        slotEl.dataset.dropZone = 'hotbar';

        const isActive = sl && (
          (!equippedSnare && sl.kind === 'weapon' && sl.id === activeWpnId && activeWpnId !== 'fists') ||
          (sl.kind === 'place' && sl.id === ghostId) ||
          (equippedSnare && sl.kind === 'item' && sl.id === equippedSnare)
        );

        slotEl.className = 'knhd-hb-slot' +
          (sl ? ' has-item' : ' is-empty') +
          (isActive ? ' is-active' : '') +
          (sl && sl.durBroken ? ' is-broken' : '');
        slotEl.title = sl ? `${sl.name} (Phím ${HOTBAR_KEYS[i]} • Nhấn giữ để tháo)` : `Ô trống ${HOTBAR_KEYS[i]}`;

        // Top-right key label (always shown)
        const kSpan = document.createElement('span');
        kSpan.className = 'hb-key';
        kSpan.textContent = HOTBAR_KEYS[i];
        slotEl.appendChild(kSpan);

        if (sl) {
          slotEl.dataset.dragQty = String(Math.max(1, sl.qty || 1));
          const icWrap = document.createElement('span');
          icWrap.className = 'hb-ic';
          icWrap.innerHTML = getIconHTML(sl.id, sl.icon, 26, sl.rarity);
          slotEl.appendChild(icWrap);

          if (sl.qty > 1) {
            const qt = document.createElement('span');
            qt.className = 'hb-qt';
            qt.textContent = `x${sl.qty}`;
            slotEl.appendChild(qt);
          }

          if (sl.ammoText) {
            const am = document.createElement('span');
            am.className = 'hb-ammo';
            am.textContent = sl.ammoText;
            slotEl.appendChild(am);
          }

          if (typeof sl.durPct === 'number') {
            const dur = document.createElement('div');
            dur.className = 'hb-dur';
            const fill = document.createElement('i');
            fill.style.width = `${sl.durPct}%`;
            fill.style.background = sl.durPct > 50 ? '#48e070' : sl.durPct >= 20 ? '#ffd859' : '#ff4d5a';
            dur.appendChild(fill);
            slotEl.appendChild(dur);
          }
          if (sl.durBroken) {
            const br = document.createElement('span');
            br.className = 'hb-broken-ic';
            br.textContent = '🔧';
            slotEl.appendChild(br);
          }
        }

        // Tap & Long-press (0.4s) to clear
        let holdFired = false;
        const startHold = () => {
          holdFired = false;
          if (this._holdTimers[i]) clearTimeout(this._holdTimers[i]);
          if (sl) {
            this._holdTimers[i] = setTimeout(() => {
              holdFired = true;
              if (typeof navigator !== 'undefined' && navigator.vibrate) {
                try { navigator.vibrate(20); } catch (_) {}
              }
              if (typeof this.callbacks.onClearSlot === 'function') this.callbacks.onClearSlot(i);
            }, 400);
          }
        };
        const cancelHold = () => {
          if (this._holdTimers[i]) { clearTimeout(this._holdTimers[i]); this._holdTimers[i] = null; }
        };
        slotEl.classList.add('hotbar-slot');
        slotEl.addEventListener('pointerdown', (ev) => {
          if (ev.button === 2) return;
          startHold();
        });
        slotEl.addEventListener('touchstart', (ev) => {
          ev.stopPropagation();
          ev.preventDefault();
          slotEl._lastTouchTs = performance.now();
          startHold();
          if (performance.now() < (global.KNG._justDraggedUntil || 0)) return;
          if (holdFired) { holdFired = false; return; }
          if (typeof this.callbacks.onSlotClick === 'function') {
            this.callbacks.onSlotClick(i, sl);
          } else {
            this.selectSlot(i);
          }
        }, { passive: false });
        slotEl.addEventListener('touchend', cancelHold, { passive: true });
        slotEl.addEventListener('touchcancel', cancelHold, { passive: true });
        slotEl.addEventListener('pointerup', cancelHold);
        slotEl.addEventListener('pointerleave', cancelHold);
        slotEl.addEventListener('pointercancel', cancelHold);
        slotEl.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (slotEl._lastTouchTs && performance.now() - slotEl._lastTouchTs < 350) return;
          if (performance.now() < (global.KNG._justDraggedUntil || 0)) return;
          if (holdFired) { holdFired = false; return; }
          if (typeof this.callbacks.onSlotClick === 'function') {
            this.callbacks.onSlotClick(i, sl);
          } else {
            this.selectSlot(i);
          }
        });

        this.barEl.appendChild(slotEl);
      }

      // [🎒] toggle button on the far right
      const bagBtn = document.createElement('button');
      bagBtn.type = 'button';
      bagBtn.id = 'knhd-hb-bag-btn';
      bagBtn.className = 'knhd-hb-slot hotbar-slot knhd-hb-bag-btn' + (bagOpen ? ' is-active' : '');
      bagBtn.title = 'Mở / Đóng Balo (I)';
      bagBtn.innerHTML = '<span class="hb-ic">🎒</span>';
      bagBtn.addEventListener('touchstart', (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
        bagBtn._lastTouchTs = performance.now();
        if (typeof this.callbacks.onToggleBag === 'function') this.callbacks.onToggleBag();
      }, { passive: false });
      bagBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (bagBtn._lastTouchTs && performance.now() - bagBtn._lastTouchTs < 350) return;
        if (typeof this.callbacks.onToggleBag === 'function') this.callbacks.onToggleBag();
      });
      this.barEl.appendChild(bagBtn);
    }

    static drawGhostPreview(ctx, placeId, x, y, valid, timeSec) {
      if (global.KNHD_PATCH_V145 && global.KNHD_PATCH_V145.HotbarAndHandHolding) {
        global.KNHD_PATCH_V145.HotbarAndHandHolding.drawGhostPreview(ctx, placeId, x, y, valid, timeSec);
        return;
      }
      if (!ctx || !placeId) return;
      const pulse = 0.52 + 0.18 * Math.sin((timeSec || 0) * 8);
      const col = valid ? '#4dff9b' : '#ff5e57';
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = col;
      ctx.fillStyle = valid ? 'rgba(77, 255, 155, 0.22)' : 'rgba(255, 94, 87, 0.22)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      const rad = placeId === 'dino_gate' ? 30 : 20;
      ctx.beginPath();
      ctx.ellipse(x, y, rad, rad * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // ===== 3-PANE ARK UI RENDERERS =====
  function renderEquipmentSlotHtml(slotKey, label, silhouette, itemObj, isEmpty, enhLv, rarId, dropAttr, durHtml, isBroken) {
    const emptyCls = isEmpty ? 'is-empty' : 'is-filled';
    const rarCls = (!isEmpty && rarId) ? `rar-${rarId}` : '';
    const enhCls = (!isEmpty && enhLv >= 10) ? 'enh-glow' : '';
    const brCls = (!isEmpty && isBroken) ? 'is-broken' : '';
    const inner = isEmpty
      ? `<span class="eq-silhouette" aria-hidden="true">${silhouette}</span>`
      : `<span class="eq-item-ic">${getIconHTML(itemObj.id, itemObj.icon || silhouette, 28, rarId)}</span>${enhLv > 0 ? `<span class="eq-enh">+${enhLv}</span>` : ''}${durHtml || ''}`;
    const title = isEmpty ? label : `${itemObj.name}${enhLv > 0 ? ' +' + enhLv : ''}${isBroken ? ' [ĐÃ HỎNG]' : ''} (Chạm đúp để tháo)`;
    return `<div class="ark-eq-slot ${emptyCls} ${rarCls} ${enhCls} ${brCls}" ${dropAttr}="${slotKey}" data-eq-slot="${slotKey}" data-drop-zone="equip:${slotKey}" title="${escHtml(title)}">${inner}</div>`;
  }

  function renderSelectedItemBarHtml(state, selectedToken) {
    if (!selectedToken || !state) return '';
    const entries = getUnifiedBagEntries(state, { filter: 'all', search: '', sortMode: 'cat' });
    const selEntry = entries.find(x => x.token === selectedToken) || null;
    if (!selEntry) return '';
    return `<div class="ark-sel-detail">
        <span class="sel-name">${getIconHTML(selEntry.id, selEntry.icon, 16, selEntry.rarity)} <b>${escHtml(selEntry.name)}</b></span>
        <div class="sel-acts">
          ${selEntry.kind === 'item' && selEntry.type === 'food' ? `<button type="button" class="pixel-btn green" data-eat-sel="${escHtml(selEntry.id)}">Ăn</button>` : ''}
          ${selEntry.kind === 'item' && (selEntry.type === 'util' || selEntry.id === 'cryopod' || selEntry.id === 'capsule' || selEntry.id === 'narcotic' || selEntry.id === 'hacker_tool' || selEntry.id === 'flippers') ? `<button type="button" class="pixel-btn cyan" data-util-sel="${escHtml(selEntry.id)}">Dùng</button>` : ''}
          ${selEntry.kind === 'armor' ? `<button type="button" class="pixel-btn gold" data-equip-armor="${escHtml(selEntry.id)}">Mặc</button>` : ''}
          <button type="button" class="pixel-btn" data-assign-hb="${escHtml(selEntry.token)}" title="Gắn vào ô Hotbar trống">＋HB</button>
        </div>
      </div>`;
  }

  function getStationBadgeMeta(stKey) {
    if (stKey === 'smelter') return { icon: '🔥', label: 'Lò Nung Nguyên Liệu' };
    if (stKey === 'alchemy_table') return { icon: '⚗️', label: 'Bàn Giả Kim & Cối Chày' };
    if (stKey === 'mecha_foundry') return { icon: '⚡', label: 'Xưởng Cơ Khí & Aether' };
    return { icon: '⚒', label: 'Bàn Chế Tạo Thủ Công' };
  }

  function renderRecipeDetailHtml(state, selIdx, opts) {
    const o = opts || {};
    const recipes = global.KNG.RECIPES || [];
    if (typeof selIdx !== 'number' || selIdx < 0 || !recipes[selIdx]) {
      return '<div class="ark-bp-detail"><small>Chọn 1 bản vẽ để xem nguyên liệu.</small></div>';
    }
    const itemsMap = global.KNG.ITEMS || {};
    const stationId = o.stationId || 'workbench';
    const spdMult = o.spdMult || 1;
    const getAvail = o.getAvailMat || ((k) => Number(state.inv && state.inv[k]) || 0);
    const r = recipes[selIdx];
    const targetStation = (typeof global.KNG.getRecipeStation === 'function')
      ? global.KNG.getRecipeStation(r)
      : (r.requiresSmelter ? 'smelter' : 'workbench');
    const stMeta = getStationBadgeMeta(targetStation);
    const isSmelterOnly = !!(r.requiresSmelter || targetStation === 'smelter');
    const unlocked = (global.KNG.V250 && typeof global.KNG.V250.isRecipeUnlocked === 'function')
      ? global.KNG.V250.isRecipeUnlocked(r, state)
      : (!r.techNode || (state.unlockedTech || []).includes(r.techNode));
    const bossReq = (global.KNG.V250 && typeof global.KNG.V250.getBossRecipeRequirement === 'function')
      ? global.KNG.V250.getBossRecipeRequirement(r) : null;
    const nodeObj = (global.KNG.TECH_NODES || []).find(x => x.id === r.techNode);
    const reqSt = (global.KNG.UnifiedV143 && global.KNG.UnifiedV143.getRecipeRequiredStation)
      ? global.KNG.UnifiedV143.getRecipeRequiredStation(r) : null;
    const stLvNow = (reqSt && reqSt.campKey) ? ((state.campLevels && state.campLevels[reqSt.campKey]) || 1) : 1;
    const stLocked = !!(reqSt && reqSt.campKey && stLvNow < reqSt.minLv);
    let nm = '', ownedToken = null;
    if (r.altLabel) {
      nm = r.altLabel;
      if (r.out && (state.inv && state.inv[r.out]) > 0) ownedToken = 'i:' + r.out;
    } else if (r.out) {
      nm = `${(itemsMap[r.out] || {}).name || r.out} x${r.qty || 1}`;
      if ((state.inv && state.inv[r.out]) > 0) ownedToken = 'i:' + r.out;
    } else if (r.outWeapon) {
      nm = (getWeaponObj(r.outWeapon) || {}).name || r.outWeapon;
      if ((state.ownedWeapons || []).includes(r.outWeapon)) ownedToken = 'w:' + r.outWeapon;
    } else if (r.outArmor) {
      nm = (getArmorObj(r.outArmor) || {}).name || r.outArmor;
      if ((state.ownedArmors || []).includes(r.outArmor)) ownedToken = 'a:' + r.outArmor;
    } else if (r.outPet) {
      nm = `Lắp ${((global.KNG.CREATURE_MAP || {})[r.outPet] || {}).name || r.outPet}`;
    }
    const canCraft = !isSmelterOnly && unlocked && !stLocked && Object.entries(r.cost || {}).every(([k, v]) => getAvail(k, stationId) >= v);
    const estT = state.gmInstantCraft ? 0.1 : Math.max(0.2, (global.KNG.getRecipeCraftTime ? global.KNG.getRecipeCraftTime(r) : 2) / spdMult);
    const costHtml = Object.entries(r.cost || {}).map(([k, v]) => {
      const have = getAvail(k, stationId);
      const cls = have < v ? 'ing-miss' : 'ing-ok';
      return `<span class="${cls}" data-item-tip="${escHtml(k)}" title="Chạm xem nguồn kiếm">${getIconHTML(k, (itemsMap[k] || {}).icon || '📦', 14)} ${have}/${v}</span>`;
    }).join(' ');
    const unlockWarn = bossReq
      ? `🔒 Hạ ${escHtml(bossReq.icon)} ${escHtml(bossReq.bossName)} [${escHtml(bossReq.diffLabel)}] tại Tế Đàn`
      : `🔒 Cần học "${escHtml(nodeObj ? nodeObj.name : r.techNode)}" [T]`;

    return `<div class="ark-bp-detail">
      <div class="bp-head"><b>${escHtml(nm)}</b><span>⏱ ${estT.toFixed(1)}s</span></div>
      <div class="bp-station-tag">${stMeta.icon} ${escHtml(stMeta.label)}</div>
      ${isSmelterOnly ? `<div class="bp-warn">🔥 Cần nung tại <b>Lò Nung Nguyên Liệu</b> (hoặc Lò Nung Dã Chiến)</div>` : ''}
      ${!isSmelterOnly && !unlocked ? `<div class="bp-warn">${unlockWarn}</div>` : ''}
      ${!isSmelterOnly && stLocked ? `<div class="bp-warn">🔒 Cần ${escHtml(reqSt.name)} Lv.${reqSt.minLv}</div>` : ''}
      <div class="bp-cost">${costHtml}</div>
      <div class="bp-btns">
        ${isSmelterOnly
          ? `<button type="button" class="pixel-btn gold" data-goto-smelter="1">🔥 Mở / Chỉ Đường Lò Nung</button>`
          : `<button type="button" class="pixel-btn ${canCraft ? 'gold' : ''}" data-cr-go="${selIdx}:1" ${canCraft ? '' : 'disabled'}>Chế x1</button>
             <button type="button" class="pixel-btn ${canCraft ? 'cyan' : ''}" data-cr-go="${selIdx}:5" ${canCraft ? '' : 'disabled'}>Chế x5</button>
             <button type="button" class="pixel-btn ${canCraft ? 'green' : ''}" data-cr-go="${selIdx}:max" ${canCraft ? '' : 'disabled'}>Tối đa</button>`}
        ${ownedToken ? `<button type="button" class="pixel-btn" data-assign-hb="${escHtml(ownedToken)}" title="Gắn ra Hotbar">＋HB</button>` : ''}
      </div>
    </div>`;
  }

  function renderArkLeftPane(opts) {
    const o = opts || {};
    const state = o.state;
    const hideCraftTab = !!o.hideCraftTab;
    const tab = (!hideCraftTab && o.leftTab === 'craft') ? 'craft' : 'inv';
    const filter = o.filter || 'all';
    const search = o.search || '';
    const sortMode = o.sortMode || 'cat';
    const filterLabels = { all: 'Tất cả', eq: 'Trang bị', mat: 'Nguyên liệu', food: 'Thức ăn', ammo: 'Bẫy & Đạn', saddle: 'Yên', use: 'Tiêu hao' };
    const sortLabels = { cat: 'Loại', weight: 'kg', az: 'A-Z' };
    const pillDefs = [
      ['all', 'Tất cả'],
      ['eq', 'Trang bị'],
      ['mat', 'NL'],
      ['food', 'Thức ăn'],
      ['ammo', 'Đạn/Bẫy'],
      ['saddle', 'Yên']
    ];

    const tabHead = hideCraftTab
      ? `<div class="ark-pane-tabs"><button type="button" class="ark-pane-tab active" data-left-tab="inv">🎒 TÚI ĐỒ</button></div>`
      : `<div class="ark-pane-tabs">
          <button type="button" class="ark-pane-tab ${tab === 'inv' ? 'active' : ''}" data-left-tab="inv">🎒 TÚI ĐỒ</button>
          <button type="button" class="ark-pane-tab ${tab === 'craft' ? 'active' : ''}" data-left-tab="craft">⚒ CHẾ TẠO</button>
        </div>`;

    if (tab === 'inv') {
      const entries = getUnifiedBagEntries(state, { filter, search, sortMode });
      const pCurW = o.pCurW || 0;
      const pMaxW = Math.max(1, o.pMaxW || 100);
      const pPct = Math.min(100, Math.round((pCurW / pMaxW) * 100));
      const wCls = pPct > 90 ? 'w-over over' : (pPct >= 70 ? 'w-warn' : 'w-ok');
      const minSlots = o.isPortrait ? 20 : 25;
      const cols = o.isPortrait ? 4 : 5;
      const totalSlots = Math.max(minSlots, Math.ceil(entries.length / cols) * cols);

      const cells = [];
      for (let i = 0; i < totalSlots; i++) {
        const e = entries[i];
        if (!e) {
          cells.push('<div class="ark-item-cell ark-slot-empty"></div>');
          continue;
        }
        const sel = o.selectedToken === e.token ? 'sel selected' : '';
        const rarCls = e.rarity ? `rar-${e.rarity}` : '';
        const catCls = e.catClass || 'cat-mat';
        const enhCls = e.enhLv >= 10 ? 'enh-glow' : '';
        const dV = global.KNG.ArkDurabilityV226;
        const durHtml = (dV && (e.kind === 'weapon' || e.kind === 'armor')) ? dV.renderDurBarHtml(e.kind, e.id, state) : '';
        const brCls = (dV && (e.kind === 'weapon' || e.kind === 'armor') && dV.isBroken(e.kind, e.id, state)) ? 'is-broken' : '';
        cells.push(`<div class="ark-item-cell has-item ${sel} ${catCls} ${rarCls} ${enhCls} ${brCls}" data-drag-src="player" data-drag-token="${escHtml(e.token)}" data-drag-id="${escHtml(e.id)}" data-drag-qty="${e.qty}" data-pcell="${escHtml(e.token)}" title="${escHtml(e.name)}${e.qty > 1 ? ' x' + e.qty : ''} (${e.wt}kg)">
          <span class="wt">${e.wt > 0 ? e.wt : ''}</span>
          <span class="ic">${getIconHTML(e.id, e.icon, 26, e.rarity)}</span>
          ${e.qty > 1 ? `<span class="qt">x${e.qty}</span>` : ''}
          ${e.enhLv > 0 ? `<span class="en">+${e.enhLv}</span>` : ''}
          ${e.equipped ? '<span class="eq-dot" title="Đang cầm">●</span>' : ''}
          ${durHtml}
        </div>`);
      }

      const selEntry = entries.find(x => x.token === o.selectedToken) || null;
      const selBar = selEntry ? renderSelectedItemBarHtml(state, selEntry.token) : '';
      const catPillsHtml = `<div class="ark-cat-pills" role="tablist" aria-label="Lọc danh mục">${pillDefs.map(([k, lbl]) =>
        `<button type="button" class="ark-cat-pill ${filter === k || (filter === 'use' && k === 'food') ? 'active' : ''}" data-ark-filter="${k}">${lbl}</button>`
      ).join('')}</div>`;

      return `<div class="ark-col ark-left-col" data-drop-zone="player">
        ${tabHead}
        <div class="ark-weight-bar"><div class="wfill ${wCls}" style="width:${pPct}%"></div><span>⚖️ ${pCurW}/${pMaxW} kg (${pPct}%)</span></div>
        ${catPillsHtml}
        <div class="ark-compact-toolbar">
          <input class="ark-search-input" id="ark-search" type="text" placeholder="🔍 Tìm..." value="${escHtml(search)}">
          <button type="button" class="ark-sq-btn" id="ark-filter-cycle" title="Lọc loại: ${filterLabels[filter] || 'Tất cả'}">🏷</button>
          <button type="button" class="ark-sq-btn" data-ark-sort="player" title="Xếp & gộp (${sortLabels[sortMode] || 'Loại'})">⇅</button>
          <button type="button" class="ark-sq-btn ${global.KNG.splitHalfMode ? 'is-active' : ''}" id="ark-split-toggle" title="Tách đôi stack khi kéo thả (✂)">✂</button>
          <button type="button" class="ark-sq-btn" id="ark-quick-xfer" title="${o.hasTarget ? 'Chuyển nhanh sang kho bên phải' : 'Gắn nhanh vào Hotbar'}" ${!selEntry && !o.hasTarget ? 'disabled' : ''}>📦</button>
          <button type="button" class="ark-sq-btn danger" id="ark-drop-btn" data-drop-zone="ground" title="Vứt (O)" ${!selEntry || selEntry.kind !== 'item' ? 'disabled' : ''}>🗑</button>
        </div>
        <div class="ark-item-grid ark-grid-5">${cells.join('')}</div>
        ${selBar}
      </div>`;
    }

    // CRAFTING TAB inside Left Column
    const recipes = global.KNG.RECIPES || [];
    const stationId = o.stationId || 'workbench';
    const stationFilter = o.stationFilter || 'all';
    const spdMult = o.spdMult || 1;
    const getAvail = o.getAvailMat || ((k) => Number(state.inv && state.inv[k]) || 0);
    const itemsMap = global.KNG.ITEMS || {};
    const filteredRecs = recipes.map((r, idx) => ({ r, idx })).filter(({ r }) => {
      const rStation = (typeof global.KNG.getRecipeStation === 'function')
        ? global.KNG.getRecipeStation(r)
        : (r.requiresSmelter ? 'smelter' : 'workbench');
      if (stationFilter && stationFilter !== 'all' && rStation !== stationFilter) return false;
      if (!search) return true;
      let nm = '';
      if (r.altLabel) nm = r.altLabel;
      else if (r.out) nm = (itemsMap[r.out] && itemsMap[r.out].name) || r.out;
      else if (r.outWeapon) nm = (getWeaponObj(r.outWeapon) || {}).name || r.outWeapon;
      else if (r.outArmor) nm = (getArmorObj(r.outArmor) || {}).name || r.outArmor;
      else if (r.outPet) nm = ((global.KNG.CREATURE_MAP || {})[r.outPet] || {}).name || r.outPet;
      return nm.toLowerCase().includes(search.toLowerCase());
    });

    const minRecSlots = o.isPortrait ? 16 : 20;
    const recCols = o.isPortrait ? 4 : 5;
    const totalRecSlots = Math.max(minRecSlots, Math.ceil(filteredRecs.length / recCols) * recCols);
    const selIdx = (typeof o.selectedRecipeIdx === 'number' && filteredRecs.some(p => p.idx === o.selectedRecipeIdx))
      ? o.selectedRecipeIdx
      : (filteredRecs[0] ? filteredRecs[0].idx : -1);

    const recCells = [];
    for (let i = 0; i < totalRecSlots; i++) {
      const pair = filteredRecs[i];
      if (!pair) {
        recCells.push('<div class="ark-item-cell ark-slot-empty"></div>');
        continue;
      }
      const { r, idx } = pair;
      const rStation = (typeof global.KNG.getRecipeStation === 'function')
        ? global.KNG.getRecipeStation(r)
        : (r.requiresSmelter ? 'smelter' : 'workbench');
      const isSmelterOnly = !!(r.requiresSmelter || rStation === 'smelter');
      const unlocked = (global.KNG.V250 && typeof global.KNG.V250.isRecipeUnlocked === 'function')
        ? global.KNG.V250.isRecipeUnlocked(r, state)
        : (!r.techNode || (state.unlockedTech || []).includes(r.techNode));
      const reqSt = (global.KNG.UnifiedV143 && global.KNG.UnifiedV143.getRecipeRequiredStation)
        ? global.KNG.UnifiedV143.getRecipeRequiredStation(r) : null;
      const stLvNow = (reqSt && reqSt.campKey) ? ((state.campLevels && state.campLevels[reqSt.campKey]) || 1) : 1;
      const stLocked = !!(reqSt && reqSt.campKey && stLvNow < reqSt.minLv);
      let maxCraft = !isSmelterOnly && unlocked && !stLocked ? Infinity : 0;
      if (!isSmelterOnly && unlocked && !stLocked) {
        Object.entries(r.cost || {}).forEach(([k, v]) => {
          const can = Math.floor(getAvail(k, stationId) / Math.max(1, v));
          if (can < maxCraft) maxCraft = can;
        });
      }
      if (!Number.isFinite(maxCraft)) maxCraft = 0;

      let iconId = r.out || r.outWeapon || r.outArmor || r.outPet || '';
      let fallback = '⚒', nm = iconId;
      if (r.altLabel) {
        const it = r.out ? (itemsMap[r.out] || {}) : {};
        fallback = it.icon || '♻';
        nm = r.altLabel;
      } else if (r.out) { const it = itemsMap[r.out] || {}; fallback = it.icon || '📦'; nm = it.name || r.out; }
      else if (r.outWeapon) { const w = getWeaponObj(r.outWeapon) || {}; fallback = w.icon || '⚔'; nm = w.name || r.outWeapon; }
      else if (r.outArmor) { const a = getArmorObj(r.outArmor) || {}; fallback = a.icon || '🛡️'; nm = a.name || r.outArmor; }
      else if (r.outPet) { const c = (global.KNG.CREATURE_MAP || {})[r.outPet] || {}; fallback = '🤖'; nm = c.name || r.outPet; }

      const stateCls = isSmelterOnly
        ? 'is-smelter-only is-dim'
        : ((!unlocked || stLocked) ? 'is-locked' : (maxCraft > 0 ? 'is-craftable' : 'is-dim'));
      const selCls = idx === selIdx ? 'sel selected' : '';
      const badgeHtml = isSmelterOnly
        ? '<span class="bp-lock bp-smelt-badge" title="Cần nung tại Lò Nung">🔥</span>'
        : ((!unlocked || stLocked) ? '<span class="bp-lock">🔒</span>' : (maxCraft > 0 ? `<span class="bp-cnt">${maxCraft}</span>` : ''));
      recCells.push(`<div class="ark-item-cell ark-bp-cell ${stateCls} ${selCls}" data-rec-pick="${idx}" title="${escHtml(nm)}${isSmelterOnly ? ' (Cần Lò Nung)' : ''}">
        <span class="ic">${getIconHTML(iconId, fallback, 26)}</span>
        ${r.isAltRecipe ? '<span class="bp-alt-badge" title="Công thức nguyên liệu phụ" style="position:absolute;top:2px;left:2px;font-size:9px;line-height:1">♻</span>' : ''}
        ${badgeHtml}
      </div>`);
    }

    // Selected blueprint detail footer
    const detailHtml = renderRecipeDetailHtml(state, selIdx, { stationId, spdMult, getAvailMat: getAvail });

    return `<div class="ark-col ark-left-col" data-drop-zone="player">
      ${tabHead}
      <div class="ark-compact-toolbar">
        <input class="ark-search-input" id="ark-search" type="text" placeholder="🔍 Tìm bản vẽ..." value="${escHtml(search)}">
        <button type="button" class="ark-sq-btn" id="ark-open-tech" title="Cây Học Thức (T)">🧠</button>
      </div>
      <div class="ark-item-grid ark-grid-5">${recCells.join('')}</div>
      ${detailHtml}
    </div>`;
  }

  function renderArkCenterHeroPane(state, petTabMode, petObj) {
    const p = state.player || {};
    const eq = p.equipSlots || { head: null, chest: p.armorId || null, hands: null, feet: null, offhand: null, seal: null };
    const armEnh = (id) => id ? (((state.enhancements && state.enhancements['a:' + id]) || {}).lv || 0) : 0;
    const armRar = (id) => id ? ((state.armorRarities && state.armorRarities[id]) || null) : null;
    const itemsMap = global.KNG.ITEMS || {};
    const getSlotObj = (id, slotKey) => {
      if (!id) return null;
      if (slotKey === 'seal') return itemsMap[id] ? { id, name: itemsMap[id].name, icon: itemsMap[id].icon } : null;
      if (slotKey === 'offhand') return getWeaponObj(id) || (itemsMap[id] ? { id, name: itemsMap[id].name, icon: itemsMap[id].icon } : null);
      return getArmorObj(id);
    };

    const switchBar = `<div class="ark-center-switch-bar">
      <button type="button" class="ark-tab-btn ${petTabMode !== 'pet' ? 'is-active' : ''}" data-pct="player">🧑 NHÂN VẬT (BẠN)</button>
      ${petObj ? `<button type="button" class="ark-tab-btn ${petTabMode === 'pet' ? 'is-active' : ''}" data-pct="pet">🦖 THÚ CƯỠI</button>` : ''}
    </div>`;

    if (petTabMode === 'pet' && petObj) {
      const spP = (global.KNG.CREATURE_MAP || {})[petObj.creatureId] || {};
      const canRide = !!(global.KNG.canSpeciesRide ? global.KNG.canSpeciesRide(spP, petObj) : spP.rideable !== false);
      const isRidingThis = !!(state.mounted && state.activePet && state.activePet.uid === petObj.uid);
      const saddleObj = petObj.saddle ? { id: petObj.saddle === true ? (spP.habitat === 'air' ? 'saddle_air' : spP.habitat === 'water' ? 'saddle_water' : 'saddle_land') : petObj.saddle, name: 'Yên Cưỡi', icon: '🐎' } : null;
      const isAqua = !!(global.KNG.isSpeciesAquaticOrSemi ? global.KNG.isSpeciesAquaticOrSemi(spP) : spP.habitat === 'water');
      return `<div class="ark-col ark-center">
        ${switchBar}
        <div class="ark-you-layout">
          <div class="ark-eq-col">
            ${canRide ? renderEquipmentSlotHtml('pet_saddle', 'Yên Cưỡi', '🐎', saddleObj, !saddleObj, 0, null, 'data-pet-eq') : ''}
          </div>
          <div class="ark-preview-box">
            <canvas id="ark-preview-canvas" width="96" height="96"></canvas>
            <div class="preview-name">${escHtml(petObj.name)}</div>
          </div>
          <div class="ark-eq-col">
            ${renderEquipmentSlotHtml('pet_acc', 'Phụ Kiện Thú', '💠', null, true, 0, null, 'data-pet-eq')}
          </div>
        </div>
        <div class="ark-summary-strip">
          <span>Lv.<b>${petObj.lv}</b></span>
          <span>HP <b>${Math.round(petObj.hp)}/${petObj.maxHp}</b></span>
          <span>ATK <b>${petObj.atk}</b></span>
          <span>🫧 <b>${isAqua ? '∞ Thủy Sinh' : `${Math.round(petObj.oxy === undefined ? (petObj.maxOxy || 100) : petObj.oxy)}/${Math.round(petObj.maxOxy || 100)}`}</b></span>
        </div>
        <div class="ark-pet-acts">
          ${canRide ? `<button type="button" class="pixel-btn green" data-pet-mount="1">${isRidingThis ? '⬇ Xuống Yên' : (petObj.saddle ? '🐎 Lên Cưỡi' : '🐎 Lắp Yên & Cưỡi')}</button>` : '<span class="badge red">🐾 Loài nhỏ (không cưỡi)</span>'}
          <button type="button" class="pixel-btn cyan" data-pet-cryo="1">❄ Cryopod</button>
          <button type="button" class="pixel-btn" data-pet-rename="1">⚙ Đổi Tên</button>
          <button type="button" class="pixel-btn danger" data-pet-release="1">🕊 Thả Về Tự Nhiên</button>
        </div>
      </div>`;
    }

    const slotMeta = [
      ['head', 'Mũ', '🪖'],
      ['chest', 'Giáp Thân', '🦺'],
      ['hands', 'Găng Tay', '🧤'],
      ['legs', 'Quần Giáp', '👖'],
      ['feet', 'Giày', '🥾'],
      ['offhand', 'Tay Phụ', '🛡️'],
      ['seal', 'Ấn Boss', '👑']
    ];
    const renderOne = ([k, lb, sil]) => {
      const id = eq[k] || null;
      const obj = getSlotObj(id, k);
      const dV = global.KNG.ArkDurabilityV226;
      const eqKind = (obj && k !== 'seal' && k !== 'offhand') ? 'armor' : (obj && k === 'offhand' && getWeaponObj(id) ? 'weapon' : null);
      const durHtml = (dV && eqKind) ? dV.renderDurBarHtml(eqKind, id, state) : '';
      const isBr = !!(dV && eqKind && dV.isBroken(eqKind, id, state));
      return renderEquipmentSlotHtml(k, lb, sil, obj, !obj, armEnh(id), armRar(id), 'data-unequip-slot', durHtml, isBr);
    };

    const defBosses = Array.isArray(p.defeatedBosses) ? p.defeatedBosses.length : 0;
    const aStats = (typeof global.KNG.computePlayerArmorStats === 'function')
      ? global.KNG.computePlayerArmorStats(p, state)
      : null;
    const setBanner = (aStats && aStats.fullSetBonus && aStats.fullSetName)
      ? `<div class="ark-set-bonus-pill">✨ Đủ bộ 5/5 ${escHtml(aStats.fullSetName)}: +15% Giáp &amp; Kháng nhiệt</div>`
      : '';
    const heatTxt = aStats ? Math.round(aStats.heatResist || 0) : 0;
    const coldTxt = aStats ? Math.round(aStats.coldResist || 0) : 0;
    return `<div class="ark-col ark-center">
      ${switchBar}
      <div class="ark-you-layout">
        <div class="ark-eq-col">
          ${renderOne(slotMeta[0])}
          ${renderOne(slotMeta[1])}
          ${renderOne(slotMeta[2])}
          ${renderOne(slotMeta[3])}
        </div>
        <div class="ark-preview-box">
          <canvas id="ark-preview-canvas" width="96" height="96"></canvas>
          <div class="preview-name">${escHtml(p.name || 'Thợ Săn')}</div>
        </div>
        <div class="ark-eq-col">
          ${renderOne(slotMeta[4])}
          ${renderOne(slotMeta[5])}
          ${renderOne(slotMeta[6])}
        </div>
      </div>
      <div class="ark-summary-strip">
        <span>Lv.<b>${p.lv || 1}</b></span>
        <span>Giáp <b>${p.def || 0}</b></span>
        <span>🔥<b>${heatTxt}</b> ❄️<b>${coldTxt}</b></span>
        <span>Ấn <b>${defBosses}/5</b></span>
      </div>
      ${setBanner}
    </div>`;
  }

  function renderArkRightStatsPane(state, maxLv, weightMax, multStep) {
    const p = state.player || {};
    const step = multStep === 10 ? 10 : 1;
    const lv = p.lv || 1;
    const cap = maxLv || 300;
    const isMaxLv = lv >= cap;
    const expPct = isMaxLv ? 100 : Math.min(100, Math.round(((p.exp || 0) / Math.max(1, p.maxExp || 100)) * 100));
    const expText = isMaxLv ? 'XP TỐI ĐA (MAX)' : `XP ${Math.round(p.exp || 0)}/${p.maxExp || 100}`;
    const curW = (global.KNG.Taming && global.KNG.Taming.getInvWeight) ? global.KNG.Taming.getInvWeight(state.inv) : 0;
    const wMax = Math.max(1, weightMax || 100);
    const atkPct = 100 + ((p.stats && p.stats.atk) || 0) * 5;
    const spdPct = Math.min(175, Math.round(100 + ((p.stats && p.stats.spd) || 0) * 1.5));
    const craftPct = (100 + ((p.stats && p.stats.craft) || 0) * 10).toFixed(1);
    const fortVal = ((p.stats && p.stats.fort) || 0) * 2;
    const hpCur = Math.round(p.hp || 0), hpMax = Math.max(1, Math.round(p.maxHp || 100));
    const staCur = Math.round(p.sta || 0), staMax = Math.max(1, Math.round(p.maxSta || 100));
    const oxyCur = Math.round(p.oxy === undefined ? (p.maxOxy || 100) : p.oxy), oxyMax = Math.max(1, Math.round(p.maxOxy || 100));
    const fdCur = Math.round(p.food || 0), fdMax = Math.max(1, Math.round(p.maxFood || 100));
    const torpCur = Math.round(p.torpor || 0);
    const isStarving = fdCur <= 0;
    const hasPts = (p.statPts || 0) > 0;
    const hpStep = lv >= 200 ? 14 : lv >= 100 ? 12 : 10;
    const staStep = lv >= 100 ? 12 : 10;
    const wtStep = lv >= 100 ? 12 : 10;

    const stats = [
      ['hp', '❤️', 'Sinh Lực', `${hpCur}/${hpMax}`, Math.min(100, Math.round(hpCur / hpMax * 100)), `+${hpStep * step}`],
      ['sta', '⚡', 'Thể Lực', `${staCur}/${staMax}`, Math.min(100, Math.round(staCur / staMax * 100)), `+${staStep * step}`],
      ['oxy', '🫧', 'Oxy', `${oxyCur}/${oxyMax}`, Math.min(100, Math.round(oxyCur / oxyMax * 100)), `+${20 * step}`],
      ['food', '🍖', 'Độ No', `${fdCur}/${fdMax}`, Math.min(100, Math.round(fdCur / fdMax * 100)), `+${10 * step}`],
      ['weight', '⚖️', 'Cân Nặng', `${curW}/${wMax} kg`, Math.min(100, Math.round(curW / wMax * 100)), `+${wtStep * step}kg`],
      ['atk', '⚔️', 'Sát Thương', `${atkPct}% (${p.atk || 10})`, Math.min(100, Math.round(atkPct / 3)), `+${5 * step}%`],
      ['spd', '🏃', 'Tốc Chạy', `${spdPct}%`, Math.min(100, Math.round((spdPct / 175) * 100)), `+${(1.5 * step).toFixed(1)}%`],
      ['craft', '🔨', 'Chế Tạo', `${craftPct}%`, Math.min(100, Math.round(Number(craftPct) / 3)), `+${10 * step}%`],
      ['torpor', '🛡️', 'Độ Choáng', `${torpCur}/100 (B.${fortVal})`, Math.min(100, torpCur), `+${2 * step} B.`]
    ];

    return `<div class="ark-col ark-right-stats">
      <div class="ark-col-head">
        <span>📊 CHỈ SỐ (${lv}/${cap})</span>
        <button type="button" class="ark-step-toggle" id="ark-stat-step" title="Đổi bước cộng điểm">+${step}</button>
      </div>
      <div class="ark-xp-bar"><div class="xfill" data-live-fill="xp" style="width:${expPct}%"></div><span data-live-stat="xp">${expText}</span></div>
      <div class="ark-pts-head"><span>Điểm cộng khả dụng</span><b class="badge gold" data-live-stat="pts">${p.statPts || 0}</b></div>
      <div class="ark-stats-list">
        ${stats.map(([k, ic, lb, val, pct, prev]) => `<div class="ark-stat-row has-live-bar ${k === 'food' && isStarving ? 'is-starving' : ''}" data-stat-row="${k}">
          <div class="ark-stat-fill ${k}" data-live-fill="${k}" style="width:${pct}%"></div>
          <span class="st-lbl">${ic} ${lb}</span>
          <span class="st-val-group"><span class="st-val" data-live-stat="${k}">${val}</span>${hasPts ? `<span class="st-preview">${prev}</span>` : ''}</span>
          <button type="button" class="ark-stat-plus" data-bst="${k === 'torpor' ? 'fort' : k}" ${!hasPts ? 'disabled' : ''} title="Nhấn giữ để cộng liên tục">+</button>
        </div>`).join('')}
      </div>
      <div class="ark-btn-row" style="margin-top:6px">
        <button type="button" class="pixel-btn danger" id="bag-reset-pts" style="width:100%">🔄 Tẩy điểm</button>
      </div>
    </div>`;
  }

  // ===== v1.6.8: Unified Live Stat Bars for Pets & Taming HUD =====
  function renderArkPetLiveStatsHtml(pet, spec, opts) {
    const o = opts || {};
    if (!pet) return '';
    const sp = spec || (global.KNG.CREATURE_MAP || {})[pet.creatureId] || {};
    const W = global.KNG.ArkWeightStats;
    const isAqua = !!(global.KNG.isSpeciesAquaticOrSemi ? global.KNG.isSpeciesAquaticOrSemi(sp) : sp.habitat === 'water');
    const diet = global.KNG.getSpeciesDietGroup ? global.KNG.getSpeciesDietGroup(sp) : 'carnivore';
    const dIcon = diet === 'mecha' ? '⚡' : diet === 'herbivore' ? '🍓' : diet === 'omnivore' ? '🍲' : '🥩';
    const hpCur = Math.round(pet.hp || 0), hpMax = Math.max(1, Math.round(pet.maxHp || 100));
    const staCur = Math.round(pet.sta || 0), staMax = Math.max(1, Math.round(pet.maxSta || 100));
    const oxyCur = Math.round(pet.oxy === undefined ? (pet.maxOxy || 100) : pet.oxy), oxyMax = Math.max(1, Math.round(pet.maxOxy || 100));
    const fdCur = Math.round(pet.food === undefined ? (pet.maxFood || 100) : pet.food), fdMax = Math.max(1, Math.round(pet.maxFood || 100));
    const tpCur = Math.round(pet.torpor || 0), tpMax = Math.max(1, Math.round(pet.maxTorpor || 100));
    const curW = global.KNG.Taming ? global.KNG.Taming.getInvWeight(pet.inv, pet.creatureId) : 0;
    const wMax = Math.max(1, Math.round(pet.maxWeight || 200));
    const domLv = pet.domesticLevel || 0;
    const domCap = W && W.getCreatureMaxDomesticCap ? W.getCreatureMaxDomesticCap(pet) : 200;
    const baseLv = pet.tamedBaseLevel || Math.max(1, (pet.lv || 1) - domLv);
    const imp = Math.round(pet.imprintPct || (pet.imprinted ? 100 : 0));
    const isMax = domLv >= domCap;
    const expPct = isMax ? 100 : Math.min(100, Math.round(((pet.domesticExp || pet.exp || 0) / Math.max(1, pet.domesticNextExp || pet.maxExp || 100)) * 100));
    const expTxt = isMax ? 'XP TỐI ĐA (MAX)' : `XP ${Math.round(pet.domesticExp || pet.exp || 0)}/${pet.domesticNextExp || pet.maxExp || 100}`;
    const hasPts = ((pet.pendingPts || 0) + (pet.statPts || 0)) > 0;
    const pv = (k) => (hasPts && W && W.previewStatGainARK) ? `(+${W.previewStatGainARK(pet, k, sp)}${k === 'spd' ? '%' : (k === 'weight' ? 'kg' : '')})` : '';

    const spdPctVal = pet.spdPct || Math.round(100 + ((pet.arkLevelUps && pet.arkLevelUps.spd) || 0) * 1.2);
    const availPts = (pet.pendingPts || 0) + (pet.statPts || 0);
    const babyMatPct = pet.isBaby ? Math.max(5, Math.min(99, Math.round((pet.maturation || 0) * 100))) : 100;
    const hpTip = pet.isBaby ? `Máu: ${hpCur}/${hpMax} (Trưởng thành: ${Math.round(pet.adultMaxHp || hpMax)} • ${babyMatPct}%)` : '';
    const fdTip = pet.isBaby ? `Thức ăn: ${fdCur}/${fdMax} (Trưởng thành: ${Math.round(pet.adultMaxFood || fdMax)} • ${babyMatPct}%)` : '';
    const rows = [
      ['pet_hp', 'hp', '❤️', 'Sinh Lực', `${hpCur}/${hpMax}`, Math.min(100, Math.round(hpCur / hpMax * 100)), pv('hp'), hpTip],
      ['pet_sta', 'sta', '⚡', 'Thể Lực', `${staCur}/${staMax}`, Math.min(100, Math.round(staCur / staMax * 100)), pv('sta'), ''],
      ['pet_oxy', 'oxy', '🫧', 'Oxy', isAqua ? '∞ Thủy Sinh' : `${oxyCur}/${oxyMax}`, isAqua ? 100 : Math.min(100, Math.round(oxyCur / oxyMax * 100)), '', ''],
      ['pet_food', 'food', dIcon, 'Độ No', `${fdCur}/${fdMax}`, Math.min(100, Math.round(fdCur / fdMax * 100)), '', fdTip],
      ['pet_weight', 'weight', '⚖️', 'Cân Nặng', `${curW}/${wMax} kg`, Math.min(100, Math.round(curW / wMax * 100)), pv('weight'), ''],
      ['pet_atk', 'atk', '⚔️', 'Sát Thương', `${pet.atk || 10} ST`, Math.min(100, Math.round((pet.atk || 10) / 3)), pv('atk'), ''],
      ['pet_spd', 'spd', '🏃', 'Tốc Chạy', `${spdPctVal}%`, Math.min(100, Math.round((spdPctVal / 190) * 100)), pv('spd'), ''],
      ['pet_torpor', null, '😴', 'Độ Choáng', `${tpCur}/${tpMax}`, Math.min(100, Math.round(tpCur / tpMax * 100)), '', '']
    ];

    return `<div class="ark-pet-live-stats">
      <div class="ark-pts-head"><span>🧬 Gốc: Lv.${baseLv} (+${domLv} luyện) • 💖 ${imp}%</span><b class="badge gold">${availPts} điểm</b></div>
      <div class="ark-xp-bar"><div class="xfill" data-live-fill="pet_xp" style="width:${expPct}%"></div><span data-live-stat="pet_xp">${expTxt}</span></div>
      <div class="ark-stats-list">
        ${rows.map(([k, stKey, ic, lb, val, pct, prev, tip]) => `<div class="ark-stat-row has-live-bar"${tip ? ` title="${escHtml(tip)}"` : ''}>
          <div class="ark-stat-fill ${k.replace('pet_', '')}" data-live-fill="${k}" style="width:${pct}%"></div>
          <span class="st-lbl">${ic} ${lb}</span>
          <span class="st-val-group"><span class="st-val" data-live-stat="${k}">${val}</span>${prev ? `<span class="st-preview">${prev}</span>` : ''}</span>
          ${stKey ? `<button type="button" class="ark-stat-plus" data-pet-stat="${stKey}" ${availPts <= 0 ? 'disabled' : ''}>+</button>` : '<span class="st-plus-spacer"></span>'}
        </div>`).join('')}
      </div>
      ${(pet.allocatedCount || 0) > 0 ? `<button type="button" class="pixel-btn danger" data-pet-reset="1" style="width:100%;margin-top:4px;font-size:10px">🔄 Tẩy điểm Thú</button>` : ''}
      ${(() => {
        const sk = global.KNG.ArkCreatureSkillsV222 && global.KNG.ArkCreatureSkillsV222.getSkillInfo ? global.KNG.ArkCreatureSkillsV222.getSkillInfo(pet.creatureId) : null;
        if (!sk) return '';
        return `<div style="margin-top:6px;padding:6px 8px;border:1px solid rgba(42,232,255,0.45);border-radius:6px;background:rgba(12,28,42,0.75);font-size:11px;line-height:1.4">
          ${sk.skill ? `<div><b>${sk.skill.icon} ${sk.skill.name}</b> <small>(CD ${sk.skill.cd}s)</small></div><div style="opacity:0.88">${sk.skill.desc}</div>` : ''}
          ${sk.passiveText ? `<div style="margin-top:3px;color:#ffd35c">★ ${sk.passiveText}</div>` : ''}
        </div>`;
      })()}
      ${(global.KNG.ArkStatMutationV222 && global.KNG.ArkStatMutationV222.renderMutationSummaryHtml) ? global.KNG.ArkStatMutationV222.renderMutationSummaryHtml(pet) : ''}
    </div>`;
  }

  function renderTamingLiveBarsHtml(ent) {
    if (!ent) return '';
    const hpCur = Math.round(ent.hp || 0), hpMax = Math.max(1, Math.round(ent.maxHp || 100));
    const tpCur = Math.round(ent.torpor || 0), tpMax = Math.max(1, Math.round(ent.maxTorpor || 100));
    const fdCur = Math.round(ent.food === undefined ? 50 : ent.food), fdMax = Math.max(1, Math.round(ent.maxFood || 100));
    const prog = Math.max(0, Math.min(100, Math.round(ent.tameProg || 0)));
    const te = Math.max(0, Math.min(100, Math.round(ent.tameEff || 100)));
    const bonusLv = Math.floor((ent.lv || 1) * 0.5 * (te / 100));
    const rows = [
      ['tame_hp', '❤️', 'Sinh Lực', `${hpCur}/${hpMax}`, Math.min(100, Math.round(hpCur / hpMax * 100)), 'hp'],
      ['tame_torpor', '😴', 'Độ Choáng (Torpor)', `${tpCur}/${tpMax}`, Math.min(100, Math.round(tpCur / tpMax * 100)), 'torpor'],
      ['tame_food', '🍖', 'Độ Đói', `${fdCur}/${fdMax}`, Math.min(100, Math.round(fdCur / fdMax * 100)), 'food'],
      ['tame_prog', '💛', 'Tiến Độ Thuần', `${prog}%`, prog, 'tame'],
      ['tame_te', '✨', 'Hiệu Quả Thuần', `${te}% → +${bonusLv} Cấp`, te, 'atk']
    ];
    return `<div class="ark-stats-list ark-taming-live-bars">
      ${rows.map(([k, ic, lb, val, pct, cls]) => `<div class="ark-stat-row has-live-bar">
        <div class="ark-stat-fill ${cls}" data-live-fill="${k}" style="width:${pct}%"></div>
        <span class="st-lbl">${ic} ${lb}</span>
        <span class="st-val" data-live-stat="${k}">${val}</span>
      </div>`).join('')}
    </div>`;
  }

  // ===== v1.6.8: 100% Stack-Conserving Transfer (Object-map AND Slot-array + Deep Clone + Swap) =====
  function cloneItemStack(item, overrideCount) {
    if (!item || typeof item !== 'object') return null;
    const copy = {};
    Object.keys(item).forEach(k => {
      const v = item[k];
      copy[k] = (v && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v;
    });
    if (typeof overrideCount === 'number') copy.count = overrideCount;
    return copy;
  }

  function safeMoveItemStack(fromInv, toInv, itemId, qty, opts) {
    const o = opts || {};
    // Slot-array mode (supports deep clone metadata, maxStack partial merge, and full-stack Swap)
    if (Array.isArray(fromInv) && Array.isArray(toInv) && typeof o.srcIdx === 'number' && typeof o.dstIdx === 'number') {
      const sItem = fromInv[o.srcIdx];
      const dItem = toInv[o.dstIdx];
      if (!sItem || (sItem.count || 0) <= 0) return { moved: 0, remaining: 0, totalBefore: 0, totalAfter: 0, swapped: false, full: false, conserved: true };
      const sCount = Math.max(0, Math.floor(Number(sItem.count) || 0));
      const dCount = (dItem && typeof dItem === 'object') ? Math.max(0, Math.floor(Number(dItem.count) || 0)) : 0;
      const totalBefore = sCount + dCount;

      // Empty destination slot
      if (!dItem) {
        let want = qty === 'all' ? sCount : Math.floor(Number(qty) || sCount);
        if (o.splitHalf && sCount > 1) want = Math.max(1, Math.floor(sCount / 2));
        want = Math.min(sCount, Math.max(0, want));
        if (typeof o.maxStack === 'number' && o.maxStack > 0) want = Math.min(want, o.maxStack);
        if (want <= 0) return { moved: 0, remaining: sCount, totalBefore, totalAfter: totalBefore, swapped: false, full: true, conserved: true };
        toInv[o.dstIdx] = cloneItemStack(sItem, want);
        const left = sCount - want;
        if (left <= 0) fromInv[o.srcIdx] = null;
        else sItem.count = left;
        const remaining = fromInv[o.srcIdx] ? fromInv[o.srcIdx].count : 0;
        const totalAfter = remaining + (toInv[o.dstIdx] ? toInv[o.dstIdx].count : 0);
        return { moved: want, remaining, totalBefore, totalAfter, swapped: false, full: want < sCount, conserved: totalBefore === totalAfter };
      }

      // Different item -> full-stack Swap preserving exact count & metadata on both sides
      if (dItem.id !== sItem.id) {
        const tmp = cloneItemStack(dItem);
        toInv[o.dstIdx] = cloneItemStack(sItem);
        fromInv[o.srcIdx] = tmp;
        const totalAfter = (fromInv[o.srcIdx] ? fromInv[o.srcIdx].count : 0) + (toInv[o.dstIdx] ? toInv[o.dstIdx].count : 0);
        return { moved: sCount, remaining: tmp ? tmp.count : 0, totalBefore, totalAfter, swapped: true, full: false, conserved: totalBefore === totalAfter };
      }

      // Same item -> merge up to maxStack, keep remainder in source
      let want = qty === 'all' ? sCount : Math.floor(Number(qty) || sCount);
      if (o.splitHalf && sCount > 1) want = Math.max(1, Math.floor(sCount / 2));
      want = Math.min(sCount, Math.max(0, want));
      const maxS = (typeof o.maxStack === 'number' && o.maxStack > 0) ? o.maxStack : Infinity;
      const moved = Math.min(want, Math.max(0, maxS - dCount));
      if (moved > 0) {
        dItem.count = dCount + moved;
        const left = sCount - moved;
        if (left <= 0) fromInv[o.srcIdx] = null;
        else sItem.count = left;
      }
      const remaining = fromInv[o.srcIdx] ? fromInv[o.srcIdx].count : 0;
      const totalAfter = remaining + dItem.count;
      return { moved, remaining, totalBefore, totalAfter, swapped: false, full: moved < want, conserved: totalBefore === totalAfter };
    }

    // Object-map mode ({ [itemId]: count })
    if (!fromInv || !toInv || !itemId) return { moved: 0, remaining: 0, totalBefore: 0, totalAfter: 0, full: false, conserved: true };
    const srcRaw = Math.max(0, Math.floor(Number(fromInv[itemId]) || 0));
    const dstRaw = Math.max(0, Math.floor(Number(toInv[itemId]) || 0));
    const totalBefore = srcRaw + dstRaw;
    if (srcRaw <= 0) return { moved: 0, remaining: 0, totalBefore, totalAfter: totalBefore, full: false, conserved: true };
    let want = qty === 'all' ? srcRaw : Math.floor(Number(qty) || srcRaw);
    if (o.splitHalf && srcRaw > 1) want = Math.max(1, Math.floor(srcRaw / 2));
    want = Math.min(srcRaw, Math.max(0, want));
    if (want <= 0) return { moved: 0, remaining: srcRaw, totalBefore, totalAfter: totalBefore, full: false, conserved: true };

    let moved = want;
    if (typeof o.maxStack === 'number' && o.maxStack > 0) {
      moved = Math.min(moved, Math.max(0, o.maxStack - dstRaw));
    }
    if (typeof o.targetMaxWeight === 'number' && o.targetMaxWeight >= 0) {
      const T = global.KNG.Taming;
      const unitW = T && T.getItemWeight
        ? T.getItemWeight(itemId) * (T.getWeightReductionFactor ? T.getWeightReductionFactor(o.targetCreatureId, itemId) : 1)
        : 0.6;
      const curW = T && T.getInvWeight ? T.getInvWeight(toInv, o.targetCreatureId) : 0;
      const rem = Math.max(0, o.targetMaxWeight - curW);
      const canFit = unitW > 0 ? Math.floor((rem + 0.001) / unitW) : moved;
      moved = Math.min(moved, Math.max(0, canFit));
    }

    if (moved > 0) {
      const left = srcRaw - moved;
      if (left <= 0) delete fromInv[itemId];
      else fromInv[itemId] = left;
      toInv[itemId] = dstRaw + moved;
    }
    const remaining = Math.max(0, Number(fromInv[itemId]) || 0);
    const totalAfter = remaining + Math.max(0, Number(toInv[itemId]) || 0);
    return { moved, remaining, totalBefore, totalAfter, full: moved < want, conserved: totalBefore === totalAfter };
  }

  // Equip exactly 1 item from a stack, swapping any previous item back into inv (keeps count - 1 in source!)
  function safeEquipOneFromStack(inv, itemId, equipSlots, slotKey) {
    if (!inv || !equipSlots || !slotKey || !itemId) return { ok: false, remaining: 0, conserved: true };
    const srcRaw = Math.max(0, Math.floor(Number(inv[itemId]) || 0));
    if (srcRaw <= 0) return { ok: false, remaining: 0, conserved: true };
    const prevId = equipSlots[slotKey] || null;
    if (prevId === itemId) return { ok: true, remaining: srcRaw, swapped: false, conserved: true };
    const prevInvRaw = prevId ? (Number(inv[prevId]) || 0) : 0;
    const totalBefore = srcRaw + (prevId ? prevInvRaw + 1 : 0);
    const left = srcRaw - 1;
    if (left <= 0) delete inv[itemId];
    else inv[itemId] = left;
    if (prevId) inv[prevId] = prevInvRaw + 1;
    equipSlots[slotKey] = itemId;
    const totalAfter = (Number(inv[itemId]) || 0) + 1 + (prevId ? (Number(inv[prevId]) || 0) : 0);
    return { ok: true, remaining: Number(inv[itemId]) || 0, prevReturned: prevId, swapped: !!prevId, conserved: totalBefore === totalAfter };
  }

  // ===== v1.6.6: Smooth Pointer-Events Drag & Drop with Floating Ghost Icon =====
  const ArkPointerDrag = {
    active: false,
    pending: null,
    ghost: null,
    handlers: {},
    init(handlers) {
      this.handlers = handlers || {};
      if (typeof document === 'undefined' || this._bound) return;
      this._bound = true;

      const ensureGhost = (iconHtml, qty) => {
        let g = document.getElementById('ark-drag-ghost');
        if (!g) {
          g = document.createElement('div');
          g.id = 'ark-drag-ghost';
          document.body.appendChild(g);
        }
        g.innerHTML = `${iconHtml}${qty > 1 ? `<span class="dg-qt">x${qty}</span>` : ''}`;
        g.style.display = 'flex';
        this.ghost = g;
        return g;
      };
      const moveGhost = (x, y) => {
        if (!this.ghost) return;
        this.ghost.style.left = `${Math.round(x - 24)}px`;
        this.ghost.style.top = `${Math.round(y - 24)}px`;
      };
      const cleanup = () => {
        if (this.ghost) this.ghost.style.display = 'none';
        document.querySelectorAll('.is-drag-over').forEach(el => el.classList.remove('is-drag-over'));
        this.pending = null;
        this.active = false;
        global.KNG.isDraggingItem = false;
      };

      document.addEventListener('pointerdown', (ev) => {
        if (ev.button === 2) return;
        const srcEl = ev.target && ev.target.closest ? ev.target.closest('[data-drag-id], .knhd-hb-slot.has-item') : null;
        if (!srcEl) return;
        const isHb = srcEl.classList.contains('knhd-hb-slot') && srcEl.dataset.hbIdx !== undefined;
        const src = isHb ? 'hotbar' : (srcEl.dataset.dragSrc || 'player');
        const id = srcEl.dataset.dragId || '';
        const token = srcEl.dataset.dragToken || (id ? 'i:' + id : '');
        const attrQty = parseInt(srcEl.dataset.dragQty || '', 10);
        const qtyEl = srcEl.querySelector('.qt, .hb-qt');
        const rawQty = (Number.isFinite(attrQty) && attrQty > 0)
          ? attrQty
          : (qtyEl ? Math.max(1, parseInt(qtyEl.textContent.replace(/\D+/g, ''), 10) || 1) : 1);
        const xferQty = (global.KNG.splitHalfMode && rawQty > 1) ? Math.max(1, Math.floor(rawQty / 2)) : rawQty;
        const icEl = srcEl.querySelector('.ic, .hb-ic');
        this.pending = {
          pointerId: ev.pointerId,
          startX: ev.clientX,
          startY: ev.clientY,
          src,
          id,
          token,
          hbIdx: isHb ? parseInt(srcEl.dataset.hbIdx, 10) : -1,
          rawQty,
          xferQty,
          iconHtml: icEl ? icEl.innerHTML : '📦'
        };
      }, true);

      document.addEventListener('pointermove', (ev) => {
        const pd = this.pending;
        if (!pd || ev.pointerId !== pd.pointerId) return;
        if (!this.active) {
          if (Math.hypot(ev.clientX - pd.startX, ev.clientY - pd.startY) < 7) return;
          this.active = true;
          global.KNG.isDraggingItem = true;
          ensureGhost(pd.iconHtml, pd.xferQty);
        }
        moveGhost(ev.clientX, ev.clientY);
        document.querySelectorAll('.is-drag-over').forEach(el => el.classList.remove('is-drag-over'));
        const under = document.elementFromPoint(ev.clientX, ev.clientY);
        const dz = under && under.closest ? under.closest('[data-drop-zone], .knhd-hb-slot, .ark-eq-slot') : null;
        if (dz) dz.classList.add('is-drag-over');
      }, true);

      const finish = (ev, cancelled) => {
        const pd = this.pending;
        if (!pd || ev.pointerId !== pd.pointerId) return;
        const wasActive = this.active;
        let under = null;
        if (!cancelled && wasActive) {
          if (this.ghost) this.ghost.style.display = 'none';
          under = document.elementFromPoint(ev.clientX, ev.clientY);
        }
        cleanup();
        if (!wasActive || cancelled || !under) return;
        global.KNG._justDraggedUntil = performance.now() + 180;
        const dropEl = under.closest ? under.closest('[data-drop-zone], .knhd-hb-slot, .ark-eq-slot') : null;
        if (!dropEl) return;
        const payload = {
          src: pd.src,
          id: pd.id,
          token: pd.token,
          hbIdx: pd.hbIdx,
          qty: pd.xferQty,
          rawQty: pd.rawQty,
          splitHalf: !!global.KNG.splitHalfMode
        };
        if (dropEl.dataset.hbIdx !== undefined && typeof this.handlers.onDropHotbar === 'function') {
          this.handlers.onDropHotbar(parseInt(dropEl.dataset.hbIdx, 10), payload);
        } else if (dropEl.dataset.dropZone && typeof this.handlers.onDropZone === 'function') {
          this.handlers.onDropZone(dropEl.dataset.dropZone, payload);
        }
      };

      document.addEventListener('pointerup', (ev) => finish(ev, false), true);
      document.addEventListener('pointercancel', (ev) => finish(ev, true), true);
    }
  };

  const API = {
    version: '1.8.9',
    HOTBAR_SIZE,
    HOTBAR_KEYS,
    Hotbar10Controller,
    ArkPointerDrag,
    cloneItemStack,
    safeMoveItemStack,
    safeEquipOneFromStack,
    migrateSaveV151,
    resolveHotbarEntry,
    makeEntryFromBagToken,
    getUnifiedBagEntries,
    getItemFilterCat,
    getCellCatClass,
    getDeployableQty,
    inferEquipSlot,
    renderSelectedItemBarHtml,
    renderRecipeDetailHtml,
    renderArkLeftPane,
    renderArkCenterHeroPane,
    renderArkRightStatsPane,
    renderArkPetLiveStatsHtml,
    renderTamingLiveBarsHtml,
    drawGhostPreview: Hotbar10Controller.drawGhostPreview
  };

  global.KNG.ArkHudOverhaul = API;
  global.KNHD_ARK_OVERHAUL_V151 = API;
})(typeof window !== 'undefined' ? window : globalThis);




