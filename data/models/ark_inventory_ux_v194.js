/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP — ARK INVENTORY UX OVERHAUL v1.9.4
 * Đường dẫn lưu file: data/models/ark_inventory_ux_v194.js
 * Thứ tự nạp: Đặt SAU hotfix_v193_perf_dummy_balance.js trong index.html
 * ============================================================================
 * Mô-đun độc lập 100% (KHÔNG sửa js/game.js, KHÔNG bọc KNG.Render.render()):
 *  1. Tách bạch tuyệt đối 3 thao tác chuẩn ARK PC & Mobile:
 *     - Nhấn đơn (Single Click / Tap): CHỈ chọn ô (highlight viền sáng),
 *       mở bảng Thông tin chi tiết (tên, phẩm chất, trọng lượng 1 cái / cả
 *       stack, công dụng, chỉ số, thời gian hỏng) + thanh nút ngữ cảnh
 *       [Sử dụng / Ăn / Cho thú ăn], [Trang bị / Tháo], [Tách 1 / Tách đôi],
 *       [Chuyển 1 / Chuyển cả stack], [Vứt bỏ]. TUYỆT ĐỐI không tự chuyển đồ!
 *     - Nhấn đúp (Double Click / Double Tap <= 300ms): Chuyển nhanh cả stack
 *       (hoặc 1 cái nếu giữ Shift) giữa Balo Người <-> Kho Thú / Rương / Trạm.
 *     - Phím tắt PC khi trỏ chuột vào ô vật phẩm:
 *       [T] Chuyển cả stack (Shift+T = 1 cái), [O] Vứt bỏ (Shift+O = 1 cái),
 *       [E] Sử dụng / Ăn / Cho thú ăn / Trang bị / Tháo.
 *  2. Kéo-thả (Drag & Drop) mượt trên cả chuột & cảm ứng:
 *     - Chỉ kích hoạt kéo khi rê quá ngưỡng 8px (tránh nhầm tap/double-tap).
 *     - Hiện ghost preview bán trong suốt (icon + số lượng) bám con trỏ,
 *       tô sáng ô đích (gộp/đổi chỗ) và khung kho đích.
 *     - Thả cùng loại -> gộp stack; thả khác loại -> đổi chỗ; thả sang kho
 *       đối diện -> chuyển đồ kèm kiểm tra trọng lượng ngay lập tức (bảo toàn
 *       100% số lượng, 0 mất/nhân bản đồ).
 *  3. Tương thích 100% với nút "Chuyển tất cả", "Lấy tất cả", bộ lọc tìm kiếm,
 *     sắp xếp và đồng bộ hiển thị cân nặng live của hotfix_v190.
 * ============================================================================
 */
(function (root) {
  'use strict';

  const VERSION = '1.9.4-ark-inventory-ux';
  const KNG = (root.KNG = root.KNG || {});

  if (KNG.ArkInventoryUXv194 && KNG.ArkInventoryUXv194._installed) return;

  // ==========================================================================
  // 0. HẰNG SỐ & TRẠNG THÁI NỘI BỘ
  // ==========================================================================
  const DRAG_THRESHOLD_PX = 8;
  const DOUBLE_TAP_MS = 300;
  const TOUCH_LONG_PRESS_MS = 180;
  const LIVE_SYNC_INTERVAL_MS = 600;
  const MODAL_RENDER_THROTTLE_MS = 250;

  let _liveState = null;
  let _activePetRef = null;
  let _activePetSpec = null;
  let _lastLeftOpts = null;
  let _capturedDropHandlers = { onDropHotbar: null, onDropZone: null };

  let _selected = null; // { src, token, id, kind, qty, chunkIdx, slotKey }
  let _inspectorCollapsed = false;
  let _hovered = null;  // { src, token, id, kind, qty, chunkIdx, slotKey, cellEl }
  let _lastTap = { key: null, time: 0 };

  let _dragState = {
    pending: null,
    active: false,
    ghostEl: null,
    longPressTimer: null,
    rafId: 0,
    lastClientX: 0,
    lastClientY: 0,
    lastHoverZone: null,
    lastHoverCell: null,
    lastHoverClass: ''
  };

  let _modalObserver = null;
  let _syncTimer = null;
  let _isUpgradingDom = false;
  let _stylesInjected = false;
  let _listenersBound = false;

  // Phân tách stack ảo & thứ tự ô tùy chỉnh theo từng kho (bảo toàn 100% tổng inv[id])
  const _virtualSplits = Object.create(null); // { [containerKey]: { [itemId]: number[] } }
  const _customOrder = Object.create(null);   // { [containerKey]: string[] } ('i:meat#0', 'w:bow#0', ...)
  const _spoilAnchors = Object.create(null);  // { [containerKey + '|' + itemId]: { startedAt, baseSec } }

  // Thời gian hỏng tham chiếu chuẩn ARK (giây, trong balo người; Kho Thú x4, Rương x20)
  const PERISHABLE_SPOIL_SEC = {
    prime_meat: 180,
    meat: 600,
    fish: 540,
    berry: 900,
    cooked_meat: 1200,
    egg_small: 1800,
    egg_med: 1800,
    egg_large: 2100,
    egg_special: 2400
  };

  // ==========================================================================
  // 1. TIỆN ÍCH CƠ BẢN & ĐỊNH DẠNG
  // ==========================================================================
  function nowMs() {
    return (typeof performance !== 'undefined' && performance.now)
      ? performance.now()
      : Date.now();
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function round1(v) {
    return Math.round((Number(v) || 0) * 10) / 10;
  }

  function fmtNum(v) {
    const r = round1(v);
    return Number.isInteger(r) ? String(r) : r.toFixed(1);
  }

  function fmtUnitWeight(v) {
    const n = Number(v) || 0;
    if (n <= 0) return '0';
    const r = Math.round(n * 100) / 100;
    if (Number.isInteger(r)) return String(r);
    return r.toFixed(2).replace(/\.?0+$/, '');
  }

  function isTextInputTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el.isContentEditable;
  }

  function getModalOverlay() {
    if (typeof document === 'undefined') return null;
    return document.getElementById('modal-overlay') || document.getElementById('modal');
  }

  function getModalBody() {
    if (typeof document === 'undefined') return null;
    return document.getElementById('modal-content') || document.getElementById('modal-body');
  }

  function isModalOpen() {
    const ov = getModalOverlay();
    return !!(ov && !ov.classList.contains('hidden'));
  }

  function isInventoryModalDom(body) {
    if (!body) return false;
    return !!(
      body.querySelector('.ark-split-grid') ||
      body.querySelector('[data-pcell]') ||
      body.querySelector('[data-from-pet]') ||
      body.querySelector('[data-vget]') ||
      body.querySelector('[data-stget]')
    );
  }

  function getIconHTML(id, fallback, px, rarity) {
    const fn = (KNG.UIHooks && typeof KNG.UIHooks.getIconHTML === 'function')
      ? KNG.UIHooks.getIconHTML
      : (typeof KNG.getItemIconHTML === 'function' ? KNG.getItemIconHTML : null);
    if (fn) {
      try {
        const html = fn(id, { size: px || 24, fallback: fallback || '📦', rarity: rarity || null });
        if (html) return html;
      } catch (_) {}
    }
    return `<span style="font-size:${Math.round((px || 24) * 0.78)}px;line-height:1">${escHtml(fallback || '📦')}</span>`;
  }

  function getWeaponObj(id) {
    return (KNG.WEAPONS || []).find(w => w && w.id === id) || null;
  }

  function getArmorObj(id) {
    return (KNG.ARMORS || []).find(a => a && a.id === id) || null;
  }

  function getRarityObj(rarityId) {
    const arr = KNG.RARITIES || [];
    return arr.find(r => r && r.id === rarityId) || { id: 'common', name: 'Thô sơ', color: '#e6e8ec', mult: 1.0 };
  }

  function showToast(msg, type) {
    if (typeof root.toast === 'function') {
      try { root.toast(msg, type || 'info'); return; } catch (_) {}
    }
    if (typeof document === 'undefined') return;
    let host = document.getElementById('v194-toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'v194-toast-host';
      document.body.appendChild(host);
    }
    const el = document.createElement('div');
    el.className = `v194-toast v194-toast-${type || 'info'}`;
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => { el.classList.add('is-out'); setTimeout(() => el.remove(), 220); }, 2100);
  }

  // ==========================================================================
  // 2. XÁC ĐỊNH NGỮ CẢNH MODAL & KHO ĐỐI DIỆN
  // ==========================================================================
  function detectModalContext(body) {
    const b = body || getModalBody();
    const st = _liveState;
    if (!b || !st) {
      return { modalType: 'none', hasTarget: false, targetInv: null, targetKey: null, targetMaxW: null, targetCreatureId: null, pet: null, petSpec: null };
    }

    const titleEl = document.getElementById('modal-title');
    const titleTxt = titleEl ? (titleEl.textContent || '') : '';

    // 1. Pet Detail Modal
    if (
      b.querySelector('[data-prt]') ||
      b.querySelector('#ark-take-all') ||
      b.querySelector('[data-from-pet]') ||
      b.querySelector('[data-live-stat="pet_weight"]')
    ) {
      const pet = _activePetRef || st.activePet || null;
      const sp = pet ? (_activePetSpec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {}) : null;
      if (pet && KNG.Taming && typeof KNG.Taming.ensurePetInventory === 'function') {
        KNG.Taming.ensurePetInventory(pet, sp);
      }
      const wInfo = pet ? computePetWeightSafe(pet, st) : null;
      const rightIsInv = !!b.querySelector('[data-prt="inv"].active') || !!b.querySelector('#ark-take-all') || !!b.querySelector('[data-from-pet]');
      return {
        modalType: 'pet_detail',
        hasTarget: !!pet,
        rightIsInv,
        targetInv: pet ? (pet.inv || (pet.inv = {})) : null,
        targetKey: pet ? `pet:${pet.uid || pet.creatureId || 'active'}` : null,
        targetLabel: pet ? `Kho ${pet.name || 'Thú'}` : 'Kho Thú',
        targetMaxW: wInfo ? wInfo.maxWeight : (pet ? (pet.maxWeight || 300) : null),
        targetCreatureId: pet ? pet.creatureId : null,
        pet,
        petSpec: sp
      };
    }

    // 2. Vault Storage Modal
    if (b.querySelector('[data-vault-storage="1"]') || b.querySelector('#v-take-all') || b.querySelector('[data-vget]') || /Rương/i.test(titleTxt)) {
      if (!st.vaultStorage) st.vaultStorage = {};
      return {
        modalType: 'vault',
        hasTarget: true,
        rightIsInv: true,
        targetInv: st.vaultStorage,
        targetKey: 'vault',
        targetLabel: 'Rương Tổng',
        targetMaxW: null,
        targetCreatureId: null,
        pet: null,
        petSpec: null
      };
    }

    // 3. Crafting Station Modal
    const stEl = b.querySelector('[data-station-id]');
    if (stEl || b.querySelector('#st-take-all') || b.querySelector('#st-dep-mats') || b.querySelector('[data-stget]') || /Chế Tạo|Giả Kim|Cối Chày|Xưởng Cơ Khí|Aether|Lò Rèn/i.test(titleTxt)) {
      let stationId = stEl ? (stEl.dataset.stationId || '') : '';
      if (!stationId) {
        if (/Giả Kim|Cối Chày/i.test(titleTxt)) stationId = 'alchemy_table';
        else if (/Xưởng Cơ Khí|Aether/i.test(titleTxt)) stationId = 'mecha_foundry';
        else stationId = (_lastLeftOpts && _lastLeftOpts.stationId) || 'workbench';
      }
      if (!st.stationInv) st.stationInv = {};
      if (!st.stationInv[stationId]) st.stationInv[stationId] = {};
      return {
        modalType: 'craft',
        hasTarget: true,
        rightIsInv: true,
        targetInv: st.stationInv[stationId],
        targetKey: `station:${stationId}`,
        targetLabel: 'Kho Trạm',
        targetMaxW: null,
        targetCreatureId: null,
        stationId,
        pet: null,
        petSpec: null
      };
    }

    // 4. Campfire Modal
    if (b.querySelector('#cf-cook') || /Lửa Trại/i.test(titleTxt)) {
      return {
        modalType: 'campfire',
        hasTarget: false,
        rightIsInv: false,
        targetInv: null,
        targetKey: null,
        targetLabel: null,
        targetMaxW: null,
        targetCreatureId: null,
        pet: null,
        petSpec: null
      };
    }

    // 5. Player Bag Modal
    return {
      modalType: 'bag',
      hasTarget: false,
      rightIsInv: false,
      targetInv: null,
      targetKey: null,
      targetLabel: null,
      targetMaxW: null,
      targetCreatureId: null,
      pet: st.mounted ? st.activePet : null,
      petSpec: (st.mounted && st.activePet && KNG.CREATURE_MAP) ? KNG.CREATURE_MAP[st.activePet.creatureId] : null
    };
  }

  function computePetWeightSafe(pet, st) {
    if (!pet) return { petInvWeight: 0, riderWeight: 0, totalWeight: 0, maxWeight: 200, pct: 0, isRidingThis: false, overloaded: false, heavyWarn: false };
    if (KNG.HotfixV190 && typeof KNG.HotfixV190.computeArkPetWeightInfo === 'function') {
      try { return KNG.HotfixV190.computeArkPetWeightInfo(pet, st); } catch (_) {}
    }
    const W = KNG.ArkWeightStats;
    const T = KNG.Taming;
    const isRidingThis = !!(st && st.mounted && st.activePet && st.activePet.uid === pet.uid);
    if (W && typeof W.getMountWeightBreakdownARK === 'function' && st && st.player) {
      const bd = W.getMountWeightBreakdownARK(pet, st.player, st.inv, isRidingThis);
      const maxW = Math.max(1, round1(bd.maxWeight || pet.maxWeight || 200));
      const totW = round1(bd.totalWeight || 0);
      return {
        petInvWeight: round1(bd.petInvWeight || 0),
        riderWeight: round1(bd.riderWeight || 0),
        totalWeight: totW,
        maxWeight: maxW,
        pct: Math.min(100, Math.round((totW / maxW) * 100)),
        isRidingThis,
        overloaded: totW > maxW + 0.01,
        heavyWarn: totW >= maxW * 0.85
      };
    }
    const petInvW = (T && typeof T.getInvWeight === 'function') ? Number(T.getInvWeight(pet.inv, pet.creatureId) || 0) : 0;
    const rawMaxW = (typeof KNG.getEffectivePetMaxWeight === 'function') ? KNG.getEffectivePetMaxWeight(pet) : (pet.maxWeight || 200);
    const maxW = Math.max(1, round1(rawMaxW));
    const totW = round1(petInvW);
    return {
      petInvWeight: totW,
      riderWeight: 0,
      totalWeight: totW,
      maxWeight: maxW,
      pct: Math.min(100, Math.round((totW / maxW) * 100)),
      isRidingThis,
      overloaded: totW > maxW + 0.01,
      heavyWarn: totW >= maxW * 0.85
    };
  }

  function computePlayerWeightSafe(st) {
    if (!st || !st.player) return { cur: 0, max: 100, pct: 0 };
    const T = KNG.Taming;
    const cur = (T && typeof T.getInvWeight === 'function') ? round1(T.getInvWeight(st.inv)) : 0;
    let max = (_lastLeftOpts && _lastLeftOpts.pMaxW) ? Number(_lastLeftOpts.pMaxW) : 0;
    if (!max || !Number.isFinite(max)) {
      max = (T && typeof T.getPlayerMaxWeight === 'function') ? Number(T.getPlayerMaxWeight(st.player)) : 100;
    }
    max = Math.max(1, round1(max));
    return { cur, max, pct: Math.min(100, Math.round((cur / max) * 100)) };
  }

  function getItemUnitWeight(id, creatureId) {
    const T = KNG.Taming;
    const base = (T && typeof T.getItemWeight === 'function')
      ? Number(T.getItemWeight(id) || 0)
      : Number((KNG.ITEMS && KNG.ITEMS[id] && KNG.ITEMS[id].weight) || 0.5);
    let fac = 1.0;
    if (creatureId) {
      if (T && typeof T.getWeightReductionFactor === 'function') {
        fac = Number(T.getWeightReductionFactor(creatureId, id) || 1.0);
      } else if (KNG.UnifiedV143 && typeof KNG.UnifiedV143.getPetWeightFactor === 'function') {
        fac = Number(KNG.UnifiedV143.getPetWeightFactor(creatureId, id) || 1.0);
      }
    }
    return { base, fac, eff: base * fac };
  }

  // ==========================================================================
  // 3. QUẢN LÝ TÁCH STACK ẢO & THỨ TỰ Ô (BẢO TOÀN 100% SỐ LƯỢNG)
  // ==========================================================================
  function ensureSplitMap(containerKey) {
    if (!_virtualSplits[containerKey]) _virtualSplits[containerKey] = Object.create(null);
    return _virtualSplits[containerKey];
  }

  function reconcileSplitsForInv(containerKey, invObj) {
    const sm = ensureSplitMap(containerKey);
    const inv = invObj || {};
    Object.keys(sm).forEach(id => {
      const actual = Math.max(0, Math.floor(Number(inv[id]) || 0));
      if (actual <= 0) {
        delete sm[id];
        return;
      }
      const chunks = (sm[id] || []).map(x => Math.max(0, Math.floor(Number(x) || 0))).filter(x => x > 0);
      if (!chunks.length) {
        delete sm[id];
        return;
      }
      let sum = chunks.reduce((a, b) => a + b, 0);
      if (sum === actual) {
        if (chunks.length === 1) delete sm[id];
        else sm[id] = chunks;
        return;
      }
      if (sum < actual) {
        chunks[chunks.length - 1] += (actual - sum);
      } else {
        let excess = sum - actual;
        for (let i = chunks.length - 1; i >= 0 && excess > 0; i--) {
          const cut = Math.min(chunks[i], excess);
          chunks[i] -= cut;
          excess -= cut;
        }
      }
      const cleaned = chunks.filter(x => x > 0);
      if (cleaned.length <= 1) delete sm[id];
      else sm[id] = cleaned;
    });
  }

  function getChunksForItem(containerKey, invObj, itemId) {
    reconcileSplitsForInv(containerKey, invObj);
    const actual = Math.max(0, Math.floor(Number((invObj && invObj[itemId]) || 0)));
    if (actual <= 0) return [];
    const sm = ensureSplitMap(containerKey);
    if (Array.isArray(sm[itemId]) && sm[itemId].length > 1) {
      return sm[itemId].slice();
    }
    return [actual];
  }

  function splitStackLocal(containerKey, invObj, itemId, chunkIdx, mode) {
    reconcileSplitsForInv(containerKey, invObj);
    const actual = Math.max(0, Math.floor(Number((invObj && invObj[itemId]) || 0)));
    if (actual < 2) return false;
    const sm = ensureSplitMap(containerKey);
    const chunks = (Array.isArray(sm[itemId]) && sm[itemId].length) ? sm[itemId].slice() : [actual];
    const idx = Math.max(0, Math.min(chunks.length - 1, Number(chunkIdx) || 0));
    const cur = chunks[idx];
    if (cur < 2) return false;

    const take = mode === 'one' ? 1 : Math.max(1, Math.floor(cur / 2));
    const left = cur - take;
    if (left <= 0 || take <= 0) return false;

    const beforeSum = chunks.reduce((a, b) => a + b, 0);
    chunks[idx] = left;
    chunks.splice(idx + 1, 0, take);
    const afterSum = chunks.reduce((a, b) => a + b, 0);
    if (beforeSum !== afterSum || afterSum !== actual) return false;

    sm[itemId] = chunks;
    // Cập nhật thứ tự ô tùy chỉnh để stack mới xuất hiện ngay cạnh stack cũ
    const ord = _customOrder[containerKey];
    if (Array.isArray(ord)) {
      const prefix = `i:${itemId}#`;
      const nextOrd = [];
      ord.forEach(k => {
        if (!k.startsWith(prefix)) {
          nextOrd.push(k);
        } else {
          const ci = parseInt(k.slice(prefix.length), 10);
          if (ci < idx) nextOrd.push(k);
          else if (ci === idx) {
            nextOrd.push(`${prefix}${idx}`);
            nextOrd.push(`${prefix}${idx + 1}`);
          } else {
            nextOrd.push(`${prefix}${ci + 1}`);
          }
        }
      });
      _customOrder[containerKey] = nextOrd;
    }
    return true;
  }

  function mergeStacksLocal(containerKey, invObj, itemId, srcChunkIdx, dstChunkIdx) {
    reconcileSplitsForInv(containerKey, invObj);
    const actual = Math.max(0, Math.floor(Number((invObj && invObj[itemId]) || 0)));
    const sm = ensureSplitMap(containerKey);
    const chunks = Array.isArray(sm[itemId]) ? sm[itemId].slice() : null;
    if (!chunks || chunks.length < 2) return false;
    if (srcChunkIdx === dstChunkIdx || srcChunkIdx < 0 || dstChunkIdx < 0 || srcChunkIdx >= chunks.length || dstChunkIdx >= chunks.length) {
      return false;
    }

    const beforeSum = chunks.reduce((a, b) => a + b, 0);
    chunks[dstChunkIdx] += chunks[srcChunkIdx];
    chunks.splice(srcChunkIdx, 1);
    const afterSum = chunks.reduce((a, b) => a + b, 0);
    if (beforeSum !== afterSum || afterSum !== actual) return false;

    if (chunks.length <= 1) delete sm[itemId];
    else sm[itemId] = chunks;

    // Gọn lại _customOrder cho itemId này
    const ord = _customOrder[containerKey];
    if (Array.isArray(ord)) {
      const prefix = `i:${itemId}#`;
      const filtered = ord.filter(k => k !== `${prefix}${srcChunkIdx}`);
      let reidx = 0;
      _customOrder[containerKey] = filtered.map(k => k.startsWith(prefix) ? `${prefix}${reidx++}` : k);
    }
    return true;
  }

  function deductFromChunkAfterMutation(containerKey, invObj, itemId, chunkIdx, movedQty) {
    const sm = ensureSplitMap(containerKey);
    const chunks = Array.isArray(sm[itemId]) ? sm[itemId].slice() : null;
    if (chunks && chunks.length > 1 && chunkIdx >= 0 && chunkIdx < chunks.length) {
      chunks[chunkIdx] = Math.max(0, chunks[chunkIdx] - movedQty);
      const cleaned = chunks.filter(x => x > 0);
      if (cleaned.length <= 1) delete sm[itemId];
      else sm[itemId] = cleaned;
    }
    reconcileSplitsForInv(containerKey, invObj);
  }

  function swapSlotsInOrder(containerKey, currentKeys, keyA, keyB) {
    if (!keyA || !keyB || keyA === keyB) return false;
    const base = Array.isArray(_customOrder[containerKey]) ? _customOrder[containerKey].slice() : currentKeys.slice();
    // Đồng bộ khóa còn tồn tại
    const setCur = new Set(currentKeys);
    const synced = base.filter(k => setCur.has(k));
    currentKeys.forEach(k => { if (!synced.includes(k)) synced.push(k); });
    const ia = synced.indexOf(keyA);
    const ib = synced.indexOf(keyB);
    if (ia < 0 || ib < 0) return false;
    const tmp = synced[ia];
    synced[ia] = synced[ib];
    synced[ib] = tmp;
    _customOrder[containerKey] = synced;
    return true;
  }

  function clearContainerLayout(containerKey) {
    delete _virtualSplits[containerKey];
    delete _customOrder[containerKey];
  }

  // ==========================================================================
  // 4. THỜI GIAN HỎNG (SPOIL TIMER) & BẢNG THÔNG TIN CHI TIẾT
  // ==========================================================================
  function getSpoilInfo(itemId, containerKey, modalType) {
    const it = (KNG.ITEMS || {})[itemId];
    const baseSec = (it && (it.spoilTime || it.spoilSec)) || PERISHABLE_SPOIL_SEC[itemId] || 0;
    if (!baseSec) return { perishable: false, text: '♾ Không hỏng' };

    let mult = 1;
    let envTag = '';
    if (containerKey && containerKey.startsWith('pet:')) { mult = 4; envTag = ' (x4 Kho Thú)'; }
    else if (containerKey === 'vault' || modalType === 'vault') { mult = 20; envTag = ' (x20 Rương)'; }
    else if (containerKey && containerKey.startsWith('station:')) { mult = 8; envTag = ' (x8 Kho Trạm)'; }

    const spoilMult = (KNG.getWorldRates && Number(KNG.getWorldRates().spoilTime)) || 1.0;
    const totalSec = Math.max(10, Math.round(baseSec * mult * spoilMult));
    const anchorKey = `${containerKey || 'player'}|${itemId}`;
    const now = Date.now();
    if (!_spoilAnchors[anchorKey] || _spoilAnchors[anchorKey].totalSec !== totalSec) {
      _spoilAnchors[anchorKey] = { startedAt: now, totalSec };
    }
    const elapsed = Math.floor((now - _spoilAnchors[anchorKey].startedAt) / 1000) % totalSec;
    const rem = Math.max(1, totalSec - elapsed);
    const pct = Math.max(2, Math.min(100, Math.round((rem / totalSec) * 100)));
    const hrs = Math.floor(rem / 3600);
    const mins = Math.floor((rem % 3600) / 60);
    const secs = rem % 60;
    const fmt = hrs > 0
      ? `${hrs}g ${String(mins).padStart(2, '0')}p`
      : `${mins}p ${String(secs).padStart(2, '0')}s`;
    return { perishable: true, text: `⏱ ${fmt}${envTag}`, rem, pct };
  }

  function getItemCategoryLabel(kind, it) {
    if (kind === 'weapon') return 'Vũ khí / Công cụ';
    if (kind === 'armor') return 'Giáp bảo hộ';
    if (!it) return 'Vật phẩm';
    const map = {
      food: 'Thực phẩm / Hồi phục',
      util: 'Vật phẩm chiến thuật',
      utility: 'Tiện ích sinh tồn',
      tame: 'Dụng cụ thuần hóa',
      tool: 'Công cụ chuyên dụng',
      gear: 'Trang bị hỗ trợ',
      ammo: 'Đạn dược',
      saddle: 'Yên cưỡi thú',
      seal: 'Ấn Cổ Đại / Cổ vật',
      mat: 'Nguyên liệu chế tạo'
    };
    return map[it.type] || 'Vật phẩm';
  }

  function buildItemDetailData(sel, ctx) {
    if (!sel || !_liveState) return null;
    const st = _liveState;
    const itemsMap = KNG.ITEMS || {};
    const qty = Math.max(1, Number(sel.qty) || 1);

    if (sel.kind === 'weapon') {
      const w = getWeaponObj(sel.id);
      if (!w) return null;
      const enh = (st.enhancements && st.enhancements['w:' + w.id]) || { lv: 0, substats: [] };
      const rar = getRarityObj((st.weaponRarities && st.weaponRarities[w.id]) || 'common');
      const unitW = Number(w.weight || 4.5);
      const isEquipped = !!(st.player && st.player.weaponId === w.id);
      const dV = KNG.ArkDurabilityV226;
      const durInfo = dV ? dV.getDurability('weapon', w.id, st) : null;
      const repCtx = (KNG._durabilityHooks && KNG._durabilityHooks.getCurrentModal && KNG._durabilityHooks.getCurrentModal()) || 'bag';
      const canRepHere = !!(dV && durInfo && !durInfo.infinite && durInfo.cur < durInfo.max && dV.canRepairHere('weapon', w.id, st, repCtx));
      const repCost = (dV && durInfo && !durInfo.infinite && durInfo.cur < durInfo.max) ? dV.getRepairCost('weapon', w.id, st) : null;
      const canAffRep = !!(dV && repCost && dV.canAffordRepair('weapon', w.id, st, repCtx));
      const stats = [];
      if (w.dmg || w.damage) stats.push(`⚔️ ST: ${w.dmg || w.damage}`);
      if (w.torpor || w.torporDamage) stats.push(`😴 Choáng: ${w.torpor || w.torporDamage}`);
      if (w.emp || w.empDamage) stats.push(`⚡ EMP: ${w.emp || w.empDamage}`);
      if (w.range) stats.push(`🎯 Tầm: ${w.range}`);
      if (durInfo && !durInfo.infinite) stats.push(`🔧 Độ bền: ${Math.ceil(durInfo.cur)}/${durInfo.max} (${durInfo.broken ? 'HỎNG 0%' : durInfo.pct + '%'})`);
      else if (w.id === 'fists') stats.push('♾ Vô hạn');
      else if (w.durability) stats.push(`🔧 Bền: ${w.durability}`);
      if (w.ammo) stats.push(`🔹 Đạn: ${(itemsMap[w.ammo] && itemsMap[w.ammo].name) || w.ammo}`);
      if (w.harvest) stats.push(`⛏ Thu hoạch: ${w.harvest}`);
      return {
        name: `${w.name}${enh.lv > 0 ? ` +${enh.lv}` : ''}`,
        iconHtml: getIconHTML(w.id, w.icon || '⚔️', 30, rar.id),
        rarity: rar,
        category: `${getItemCategoryLabel('weapon')} • ${w.era || 'Sinh tồn'}`,
        unitWeight: unitW,
        stackWeight: unitW,
        weightRedPct: 0,
        qty: 1,
        stats,
        desc: w.desc || (w.mode === 'melee' ? 'Vũ khí cận chiến / công cụ thu hoạch.' : 'Vũ khí tầm xa.'),
        spoil: { perishable: false, text: (durInfo && !durInfo.infinite) ? (durInfo.broken ? '🔧 Đã hỏng' : `🔧 ${Math.ceil(durInfo.cur)}/${durInfo.max} (${durInfo.pct}%)`) : '♾ Không hỏng' },
        durInfo,
        repCost,
        repCtx,
        canRepHere,
        canAffRep,
        isEquipped,
        canEat: false,
        canUse: false,
        canFeedPet: false,
        canEquip: !isEquipped,
        canUnequip: false,
        canSplit: false,
        canTransfer: false,
        canDrop: false
      };
    }

    if (sel.kind === 'armor') {
      const a = getArmorObj(sel.id);
      if (!a) return null;
      const enh = (st.enhancements && st.enhancements['a:' + a.id]) || { lv: 0 };
      const rar = getRarityObj((st.armorRarities && st.armorRarities[a.id]) || 'common');
      const unitW = Number(a.weight || 8.0);
      const eq = (st.player && st.player.equipSlots) || {};
      const equippedSlotKey = sel.slotKey || Object.keys(eq).find(k => eq[k] === a.id) || null;
      const isEquipped = !!equippedSlotKey;
      const dV = KNG.ArkDurabilityV226;
      const durInfo = dV ? dV.getDurability('armor', a.id, st) : null;
      const repCtx = (KNG._durabilityHooks && KNG._durabilityHooks.getCurrentModal && KNG._durabilityHooks.getCurrentModal()) || 'bag';
      const canRepHere = !!(dV && durInfo && !durInfo.infinite && durInfo.cur < durInfo.max && dV.canRepairHere('armor', a.id, st, repCtx));
      const repCost = (dV && durInfo && !durInfo.infinite && durInfo.cur < durInfo.max) ? dV.getRepairCost('armor', a.id, st) : null;
      const canAffRep = !!(dV && repCost && dV.canAffordRepair('armor', a.id, st, repCtx));
      const slotLabels = { head: '🪖 Nón', chest: '🦺 Áo', legs: '👖 Quần', hands: '🧤 Găng Tay', feet: '🥾 Giày' };
      const armorSlotKey = a.slot || (KNG.ArkHudOverhaul && KNG.ArkHudOverhaul.inferEquipSlot ? KNG.ArkHudOverhaul.inferEquipSlot(a) : 'chest');
      const setId = a.setId || a.id;
      const setStats = (typeof KNG.computePlayerArmorStats === 'function') ? KNG.computePlayerArmorStats(st.player, st) : null;
      const setCount = (setStats && setStats.setCounts && setStats.setCounts[setId]) || 0;
      const setName = a.setName || a.name;
      const stats = [];
      if (a.isPiece) stats.push(`📍 ${slotLabels[armorSlotKey] || armorSlotKey}`);
      if (a.def || a.armor) stats.push(`🛡️ Giáp: ${durInfo && durInfo.broken ? '0 (HỎNG)' : (a.def || a.armor)}`);
      if (a.hp) stats.push(`❤️ +${a.hp} HP`);
      if (a.spd) stats.push(`🏃 Tốc: ${a.spd > 0 ? '+' : ''}${a.spd}`);
      if (a.coldResist) stats.push(`❄️ Lạnh: ${a.coldResist > 0 ? '+' : ''}${a.coldResist}`);
      if (a.heatResist) stats.push(`🔥 Nóng: ${a.heatResist > 0 ? '+' : ''}${a.heatResist}`);
      if (durInfo && !durInfo.infinite) stats.push(`🔧 Độ bền: ${Math.ceil(durInfo.cur)}/${durInfo.max} (${durInfo.broken ? 'HỎNG 0%' : durInfo.pct + '%'})`);
      else if (a.durability) stats.push(`🔧 Bền: ${a.durability}`);
      const traits = [];
      if (a.poisonImmune) traits.push('Miễn nhiễm độc');
      if (a.frostImmune) traits.push('Miễn nhiễm băng');
      if (a.infOxy) traits.push('Thở vô hạn dưới nước');
      if (a.swimMult && a.swimMult > 1) traits.push(`Bơi nhanh x${a.swimMult}`);
      if (a.dashCdMult && a.dashCdMult < 1) traits.push(`Giảm hồi lướt ${Math.round((1 - a.dashCdMult) * 100)}%`);
      if (a.sneakSpdBonus) traits.push(`+${Math.round(a.sneakSpdBonus * 100)}% tốc độ lén lút`);
      const setInfo = a.isPiece
        ? `Bộ ${setName}: ${setCount}/5${setStats && setStats.fullSetBonus && setStats.fullSetId === setId ? ' ✨ (ĐỦ BỘ +15% Giáp & Kháng nhiệt)' : ' (Đủ 5/5: +15% Giáp & Kháng nhiệt)'}`
        : `Giáp trọn bộ cũ (tương thích save) — mặc đủ 5 mảnh rời để nhận +15% Giáp & Kháng nhiệt`;
      return {
        name: `${a.name}${enh.lv > 0 ? ` +${enh.lv}` : ''}`,
        iconHtml: getIconHTML(a.id, a.icon || '🛡️', 30, rar.id),
        rarity: rar,
        category: `${getItemCategoryLabel('armor')}${a.isPiece ? ` • ${slotLabels[armorSlotKey] || ''}` : ''}`,
        unitWeight: unitW,
        stackWeight: unitW,
        weightRedPct: 0,
        qty: 1,
        stats,
        desc: `${traits.length ? traits.join(' • ') + ' • ' : ''}${setInfo}`,
        spoil: { perishable: false, text: (durInfo && !durInfo.infinite) ? (durInfo.broken ? '🔧 Đã hỏng' : `🔧 ${Math.ceil(durInfo.cur)}/${durInfo.max} (${durInfo.pct}%)`) : '♾ Không hỏng' },
        durInfo,
        repCost,
        repCtx,
        canRepHere,
        canAffRep,
        isEquipped,
        equippedSlotKey,
        canEat: false,
        canUse: false,
        canFeedPet: false,
        canEquip: !isEquipped,
        canUnequip: isEquipped,
        canSplit: false,
        canTransfer: false,
        canDrop: false
      };
    }

    // Regular item in player/target/equip(seal/offhand)
    const it = itemsMap[sel.id];
    if (!it) return null;
    const isTarget = sel.src === 'target';
    const creatureId = isTarget ? ctx.targetCreatureId : null;
    const wObj = getItemUnitWeight(sel.id, creatureId);
    const rarId = it.type === 'seal' ? 'legendary' : (it.kibbleTier >= 4 ? 'epic' : (it.kibbleTier >= 2 ? 'rare' : 'common'));
    const rar = getRarityObj(rarId);
    const stats = [];
    if (it.heal) stats.push(`❤️ +${it.heal} HP`);
    if (it.foodRestore) stats.push(`🍖 +${it.foodRestore} No`);
    if (it.staRestore) stats.push(`⚡ +${it.staRestore} TL`);
    if (it.tamePower) stats.push(`🐾 Thuần: ${it.tamePower}`);
    if (it.torporFill || it.torporRestore) stats.push(`💉 Choáng: +${it.torporFill || it.torporRestore}`);
    if (it.empPower) stats.push(`⚡ EMP: ${it.empPower}`);
    if (it.armor) stats.push(`🛡️ Giáp yên: ${it.armor}`);
    if (it.habitat) stats.push(`🌍 Hệ: ${it.habitat}`);
    if (it.maxStack) stats.push(`📦 Stack tối đa: ${it.maxStack}`);

    const containerKey = sel.src === 'target' ? (ctx.targetKey || 'target') : 'player';
    const spoil = getSpoilInfo(sel.id, containerKey, ctx.modalType);
    const isFood = it.type === 'food';
    const isUsable = it.type === 'util' || sel.id === 'spyglass' || sel.id === 'grappling_hook' || sel.id === 'smoke_bomb' || sel.id === 'cryopod' || sel.id === 'capsule' || sel.id === 'narcotic' || sel.id === 'hacker_tool' || sel.id === 'flippers';
    const isSaddle = it.type === 'saddle';
    const isSeal = it.type === 'seal';
    const canFeedPet = !!(ctx.pet && isFood);
    const canEquipItem = !!(
      (sel.src === 'player' && isSaddle && ctx.pet) ||
      (sel.src === 'player' && isSeal)
    );
    const isEquipSlot = sel.src === 'equip';

    return {
      name: it.name || sel.id,
      iconHtml: getIconHTML(sel.id, it.icon || '📦', 30, rar.id),
      rarity: rar,
      category: getItemCategoryLabel('item', it),
      unitWeight: wObj.eff,
      stackWeight: wObj.eff * qty,
      weightRedPct: wObj.fac < 0.999 ? Math.round((1 - wObj.fac) * 100) : 0,
      qty,
      stats,
      desc: it.desc || (isFood ? 'Dùng để ăn hồi phục hoặc cho thú ăn.' : (it.type === 'mat' ? 'Nguyên liệu chế tạo & xây dựng.' : 'Vật phẩm sinh tồn trong kho.')),
      spoil,
      isEquipped: isEquipSlot,
      equippedSlotKey: sel.slotKey || null,
      canEat: sel.src === 'player' && isFood,
      canUse: sel.src === 'player' && isUsable,
      canFeedPet,
      canEquip: canEquipItem,
      canUnequip: isEquipSlot,
      canSplit: !isEquipSlot && qty >= 2,
      canTransfer: !isEquipSlot && !!ctx.hasTarget && !!ctx.targetInv,
      canDrop: !isEquipSlot && qty > 0
    };
  }

  // ==========================================================================
  // 5. HÀNH ĐỘNG KHO ĐỒ AN TOÀN (BẢO TOÀN 100% SỐ LƯỢNG)
  // ==========================================================================
  function persistSaveNow() {
    if (typeof KNG.saveGameNow === 'function') {
      try { KNG.saveGameNow(); } catch (_) {}
    }
  }

  function saveAndSyncUi(body, opts) {
    const o = opts || {};
    syncAllLiveWeights(body);
    persistSaveNow();
    if (o.rebuild) {
      rerenderInventoryModalSafe(body);
    }
  }

  function rerenderInventoryModalSafe(body) {
    const b = body || getModalBody();
    if (!b || !isModalOpen()) return;
    // Dùng nút chuyển tab hiện hành nếu không có refresh từ game.js, hoặc tái tạo lưới trực tiếp
    upgradeModalDom(b);
    syncAllLiveWeights(b);
  }

  function executeTransfer(sel, qtyMode, ctx) {
    if (!sel || sel.kind !== 'item' || !ctx || !ctx.hasTarget || !ctx.targetInv || !_liveState) return false;
    if (sel.src === 'player' && typeof KNG.isPinnedOnHotbar === 'function' && KNG.isPinnedOnHotbar(sel.id, sel.kind)) {
      showToast('📌 Vật phẩm đang gắn trên Thanh Công Cụ — hãy tháo khỏi Thanh Công Cụ trước khi chuyển!', 'bad');
      return false;
    }
    const st = _liveState;
    const fromIsPlayer = sel.src === 'player';
    const fromInv = fromIsPlayer ? st.inv : ctx.targetInv;
    const toInv = fromIsPlayer ? ctx.targetInv : st.inv;
    const containerKey = fromIsPlayer ? 'player' : (ctx.targetKey || 'target');
    if (!fromInv || !toInv) return false;

    const availInInv = Math.max(0, Math.floor(Number(fromInv[sel.id]) || 0));
    if (availInInv <= 0) return false;

    const stackQty = Math.min(availInInv, Math.max(1, Number(sel.qty) || availInInv));
    let wantQty = stackQty;
    if (qtyMode === 1 || qtyMode === '1') wantQty = 1;
    else if (qtyMode === 'half') wantQty = Math.max(1, Math.floor(stackQty / 2));
    else if (typeof qtyMode === 'number' && qtyMode > 0) wantQty = Math.min(stackQty, Math.floor(qtyMode));

    const totalBefore = (Number(fromInv[sel.id]) || 0) + (Number(toInv[sel.id]) || 0);
    const targetZone = fromIsPlayer ? 'target' : 'player';

    // Ưu tiên gọi handler chính chủ của game.js (có saveGame + refreshFn + toast đầy đủ!)
    if (typeof _capturedDropHandlers.onDropZone === 'function') {
      const prevFrom = Number(fromInv[sel.id]) || 0;
      const prevSplitFlag = KNG.splitHalfMode;
      KNG.splitHalfMode = false;
      try {
        _capturedDropHandlers.onDropZone(targetZone, {
          src: sel.src,
          id: sel.id,
          token: 'i:' + sel.id,
          qty: wantQty,
          rawQty: stackQty,
          splitHalf: false
        });
      } finally {
        KNG.splitHalfMode = prevSplitFlag;
      }
      const afterFrom = Number(fromInv[sel.id]) || 0;
      const moved = Math.max(0, prevFrom - afterFrom);
      const totalAfter = afterFrom + (Number(toInv[sel.id]) || 0);
      // Kiểm chứng bảo toàn 100%
      if (totalBefore !== totalAfter) {
        toInv[sel.id] = Math.max(0, totalBefore - afterFrom);
      }
      if (moved > 0) {
        deductFromChunkAfterMutation(containerKey, fromInv, sel.id, sel.chunkIdx, moved);
        reconcileSplitsForInv(fromIsPlayer ? (ctx.targetKey || 'target') : 'player', toInv);
        if (afterFrom <= 0 && _selected && _selected.id === sel.id && _selected.src === sel.src) {
          _selected = null;
        }
      }
      syncAllLiveWeights();
      persistSaveNow();
      return moved > 0;
    }

    // Fallback trực tiếp bằng safeMoveItemStack
    const safeMove = KNG.ArkHudOverhaul && KNG.ArkHudOverhaul.safeMoveItemStack;
    let res = null;
    if (typeof safeMove === 'function') {
      res = safeMove(fromInv, toInv, sel.id, wantQty, fromIsPlayer
        ? { targetMaxWeight: ctx.targetMaxW, targetCreatureId: ctx.targetCreatureId }
        : {});
    } else if (KNG.Taming && typeof KNG.Taming.transferItem === 'function') {
      res = KNG.Taming.transferItem(fromInv, toInv, sel.id, wantQty, fromIsPlayer ? ctx.targetMaxW : null, fromIsPlayer ? ctx.targetCreatureId : null);
    }
    if (res && res.full) {
      showToast('Kho đích không đủ tải trọng (đã giữ phần dư ở ô nguồn)!', 'bad');
    }
    const moved = (res && res.moved) || 0;
    if (moved > 0) {
      deductFromChunkAfterMutation(containerKey, fromInv, sel.id, sel.chunkIdx, moved);
      reconcileSplitsForInv(fromIsPlayer ? (ctx.targetKey || 'target') : 'player', toInv);
    }
    saveAndSyncUi(getModalBody(), { rebuild: true });
    return moved > 0;
  }

  function executeTransferAllPlayerToTarget(ctx) {
    if (!ctx || !ctx.hasTarget || !ctx.targetInv || !_liveState) return 0;
    const st = _liveState;
    const safeMove = KNG.ArkHudOverhaul && KNG.ArkHudOverhaul.safeMoveItemStack;
    const searchVal = (document.getElementById('ark-search') && document.getElementById('ark-search').value || '').trim().toLowerCase();
    const filter = (_lastLeftOpts && _lastLeftOpts.filter) || 'all';
    const itemsMap = KNG.ITEMS || {};
    let totalMoved = 0;
    let anyFull = false;
    let skippedPinned = 0;

    const ids = Object.keys(st.inv || {}).filter(id => {
      const q = Number(st.inv[id]) || 0;
      if (q <= 0 || !itemsMap[id]) return false;
      const it = itemsMap[id];
      const cat = (it.type === 'food' || it.type === 'util' || it.type === 'tame' || it.type === 'utility')
        ? 'use' : (it.type === 'saddle' || it.type === 'gear' || it.type === 'tool') ? 'eq' : 'mat';
      if (filter !== 'all' && cat !== filter) return false;
      if (searchVal && !(it.name || id).toLowerCase().includes(searchVal) && !id.toLowerCase().includes(searchVal)) return false;
      if (typeof KNG.isPinnedOnHotbar === 'function' && KNG.isPinnedOnHotbar(id, 'item')) {
        skippedPinned++;
        return false;
      }
      return true;
    });

    ids.forEach(id => {
      const res = typeof safeMove === 'function'
        ? safeMove(st.inv, ctx.targetInv, id, 'all', { targetMaxWeight: ctx.targetMaxW, targetCreatureId: ctx.targetCreatureId })
        : (KNG.Taming ? KNG.Taming.transferItem(st.inv, ctx.targetInv, id, 'all', ctx.targetMaxW, ctx.targetCreatureId) : { moved: 0 });
      if (res && res.moved) totalMoved += res.moved;
      if (res && res.full) anyFull = true;
    });

    clearContainerLayout('player');
    reconcileSplitsForInv(ctx.targetKey || 'target', ctx.targetInv);
    _selected = null;

    const pinNote = skippedPinned > 0 ? ` (Đã giữ lại ${skippedPinned} vật phẩm đang gắn trên Thanh Công Cụ)` : '';
    if (anyFull) showToast(`Đã chuyển ${totalMoved} vật phẩm (kho đích đầy tải trọng, giữ lại phần dư)!${pinNote}`, 'info');
    else if (totalMoved > 0) showToast(`📦 Đã chuyển tất cả (${totalMoved} vật phẩm) sang ${ctx.targetLabel || 'kho đích'}!${pinNote}`, 'good');
    else if (skippedPinned > 0) showToast(`📌 Đã giữ lại ${skippedPinned} vật phẩm đang gắn trên Thanh Công Cụ.`, 'info');
    else showToast('Không có vật phẩm nào chuyển được.', 'info');

    // Kích hoạt refresh sạch thông qua nút sort/tab hoặc tái dựng DOM
    const body = getModalBody();
    if (body) {
      const activeTab = body.querySelector('[data-prt].active, [data-left-tab].active');
      if (activeTab && typeof activeTab.onclick === 'function') {
        activeTab.onclick();
      } else {
        rerenderInventoryModalSafe(body);
      }
    }
    syncAllLiveWeights();
    persistSaveNow();
    return totalMoved;
  }

  function executeDropItem(sel, qtyMode, ctx) {
    if (!sel || sel.kind !== 'item' || !_liveState) return false;
    const st = _liveState;
    const fromInv = sel.src === 'player' ? st.inv : (ctx && ctx.targetInv ? ctx.targetInv : null);
    if (!fromInv || (Number(fromInv[sel.id]) || 0) <= 0) return false;

    const avail = Math.max(0, Math.floor(Number(fromInv[sel.id]) || 0));
    const stackQty = Math.min(avail, Math.max(1, Number(sel.qty) || avail));
    const dropQty = (qtyMode === 1 || qtyMode === '1') ? 1 : stackQty;
    const containerKey = sel.src === 'player' ? 'player' : ((ctx && ctx.targetKey) || 'target');

    if (typeof _capturedDropHandlers.onDropZone === 'function') {
      const prev = Number(fromInv[sel.id]) || 0;
      const prevSplitFlag = KNG.splitHalfMode;
      KNG.splitHalfMode = false;
      try {
        _capturedDropHandlers.onDropZone('ground', {
          src: sel.src,
          id: sel.id,
          token: 'i:' + sel.id,
          qty: dropQty,
          rawQty: stackQty,
          splitHalf: false
        });
      } finally {
        KNG.splitHalfMode = prevSplitFlag;
      }
      const after = Number(fromInv[sel.id]) || 0;
      const dropped = Math.max(0, prev - after);
      if (dropped > 0) {
        deductFromChunkAfterMutation(containerKey, fromInv, sel.id, sel.chunkIdx, dropped);
        if (after <= 0 && _selected && _selected.id === sel.id && _selected.src === sel.src) {
          _selected = null;
        }
      }
      syncAllLiveWeights();
      persistSaveNow();
      return dropped > 0;
    }

    // Fallback vứt trực tiếp vào state.droppedItems
    fromInv[sel.id] = avail - dropQty;
    if (fromInv[sel.id] <= 0) delete fromInv[sel.id];
    if (!Array.isArray(st.droppedItems)) st.droppedItems = [];
    const ang = (st.player && st.player.aimAngle) || 0;
    const dx = Math.round(((st.player && st.player.x) || 0) + Math.cos(ang) * 34);
    const dy = Math.round(((st.player && st.player.y) || 0) + Math.sin(ang) * 34);
    st.droppedItems.push({
      id: 'drop_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      zoneId: st.zoneId,
      x: dx,
      y: dy,
      itemId: sel.id,
      items: { [sel.id]: dropQty },
      expiresAt: Date.now() + 300000
    });
    deductFromChunkAfterMutation(containerKey, fromInv, sel.id, sel.chunkIdx, dropQty);
    showToast(`🗑 Đã vứt x${dropQty} ${((KNG.ITEMS || {})[sel.id] || {}).name || sel.id}`, 'info');
    saveAndSyncUi(getModalBody(), { rebuild: true });
    return true;
  }

  function executeUseOrEat(sel, ctx, forceFeedPet) {
    if (!sel || !_liveState) return false;
    const st = _liveState;
    const body = getModalBody();
    const it = (KNG.ITEMS || {})[sel.id];

    // 1. Cho thú ăn trực tiếp (khi đang xem thú & chọn thức ăn)
    if (forceFeedPet && ctx && ctx.pet && it && it.type === 'food') {
      const pet = ctx.pet;
      const sp = ctx.petSpec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {};
      const inv = sel.src === 'target' ? ctx.targetInv : st.inv;
      if (!inv || (Number(inv[sel.id]) || 0) <= 0) return false;
      const maxFood = Math.max(1, Number(pet.maxFood || 100));
      const curFood = pet.food === undefined ? maxFood : Number(pet.food);
      const maxHp = Math.max(1, Number(pet.maxHp || 100));
      const curHp = Number(pet.hp || 0);
      if (curFood >= maxFood - 0.5 && curHp >= maxHp - 0.5) {
        showToast(`${pet.name || 'Thú'} đã đầy máu và độ no!`, 'info');
        return false;
      }
      inv[sel.id] = Number(inv[sel.id]) - 1;
      if (inv[sel.id] <= 0) delete inv[sel.id];
      pet.food = Math.min(maxFood, curFood + (it.foodRestore || 25));
      pet.hp = Math.min(maxHp, curHp + (it.heal || 15));
      const cKey = sel.src === 'target' ? (ctx.targetKey || 'target') : 'player';
      deductFromChunkAfterMutation(cKey, inv, sel.id, sel.chunkIdx, 1);
      showToast(`🍖 ${pet.name || 'Thú'} đã ăn 1 ${it.name} (+${it.foodRestore || 25} No, +${it.heal || 15} HP)!`, 'good');
      const activeTab = body && body.querySelector('[data-prt].active');
      if (activeTab && typeof activeTab.onclick === 'function') activeTab.onclick();
      else saveAndSyncUi(body, { rebuild: true });
      syncAllLiveWeights();
      return true;
    }

    // 2. Trang bị / Tháo
    if (sel.src === 'equip' && sel.slotKey) {
      return executeUnequip(sel.slotKey);
    }
    if (sel.kind === 'weapon') {
      return executeEquip(sel, ctx);
    }
    if (sel.kind === 'armor') {
      return executeEquip(sel, ctx);
    }

    // 3. Ăn / Dùng vật phẩm trong túi người
    if (sel.src === 'player' && sel.kind === 'item' && it) {
      if ((Number(st.inv && st.inv[sel.id]) || 0) <= 0) return false;
      if ((sel.id === 'cryopod' || sel.id === 'capsule' || sel.id === 'narcotic' || sel.id === 'hacker_tool' || sel.id === 'flippers' || it.type === 'util') && typeof KNG.useConsumableById === 'function') {
        const beforeQ = Number(st.inv[sel.id]) || 0;
        const used = KNG.useConsumableById(sel.id);
        const afterQ = Number(st.inv[sel.id]) || 0;
        if (used) {
          if (afterQ < beforeQ) deductFromChunkAfterMutation('player', st.inv, sel.id, sel.chunkIdx, beforeQ - afterQ);
          syncAllLiveWeights();
          persistSaveNow();
          if (isModalOpen() && body && isInventoryModalDom(body)) upgradeModalDom(body);
        }
        return !!used;
      }
      // Kiểm tra nếu game.js đã render sẵn nút [data-eat-sel] / [data-util-sel] khớp id này
      const nativeBtn = body && (body.querySelector(`[data-eat-sel="${sel.id}"]`) || body.querySelector(`[data-util-sel="${sel.id}"]`));
      if (nativeBtn && typeof nativeBtn.onclick === 'function') {
        nativeBtn.onclick();
        deductFromChunkAfterMutation('player', st.inv, sel.id, sel.chunkIdx, 1);
        syncAllLiveWeights();
        persistSaveNow();
        return true;
      }
      // Fallback xử lý ăn/hồi trực tiếp chuẩn game.js
      if (it.type === 'food') {
        st.inv[sel.id] -= 1;
        if (st.inv[sel.id] <= 0) delete st.inv[sel.id];
        const p = st.player;
        const hMult = (p.statusEffects && p.statusEffects.poison) ? 0.7 : 1.0;
        const healAmt = Math.round((it.heal || 0) * hMult);
        const dur = sel.id === 'heal_potion' ? 6.0 : 4.5;
        if (!Array.isArray(p.hotList)) p.hotList = [];
        if (healAmt > 0) p.hotList.push({ rem: healAmt, rate: healAmt / dur });
        p.food = Math.min(p.maxFood || 100, (p.food || 0) + (it.foodRestore || 15));
        if (it.staRestore) p.sta = Math.min(p.maxSta || 100, (p.sta || 0) + it.staRestore);
        p.eatT = 0.55;
        deductFromChunkAfterMutation('player', st.inv, sel.id, sel.chunkIdx, 1);
        showToast(`🍖 Đã ăn ${it.name} (+${it.foodRestore || 15} No${healAmt > 0 ? `, +${healAmt} HP` : ''})!`, 'good');
        const activeTab = body && body.querySelector('[data-left-tab].active, [data-prt].active');
        if (activeTab && typeof activeTab.onclick === 'function') activeTab.onclick();
        else saveAndSyncUi(body, { rebuild: true });
        syncAllLiveWeights();
        return true;
      }
      if (it.type === 'saddle' && ctx && ctx.pet && KNG.Taming && typeof KNG.Taming.equipSaddle === 'function') {
        const r = KNG.Taming.equipSaddle(ctx.pet, st);
        showToast(r.msg || 'Đã lắp Yên cưỡi!', r.ok ? 'good' : 'bad');
        const activeTab = body && body.querySelector('[data-prt].active');
        if (activeTab && typeof activeTab.onclick === 'function') activeTab.onclick();
        else saveAndSyncUi(body, { rebuild: true });
        return !!r.ok;
      }
    }

    // Nếu đang ở kho thú và nhấn E vào thức ăn -> tự động cho thú ăn
    if (sel.src === 'target' && ctx && ctx.pet && it && it.type === 'food') {
      return executeUseOrEat(sel, ctx, true);
    }
    return false;
  }

  function executeEquip(sel, ctx) {
    if (!sel || !_liveState) return false;
    const st = _liveState;
    const body = getModalBody();

    if (sel.kind === 'weapon') {
      if (!st.player) return false;
      st.player.weaponId = sel.id;
      showToast(`⚔️ Đã trang bị ${(getWeaponObj(sel.id) || {}).name || sel.id}!`, 'good');
      persistSaveNow();
      const activeTab = body && body.querySelector('[data-left-tab].active');
      if (activeTab && typeof activeTab.onclick === 'function') activeTab.onclick();
      else saveAndSyncUi(body, { rebuild: true });
      return true;
    }

    if (sel.kind === 'armor') {
      const a = getArmorObj(sel.id);
      const slotKey = (a && a.slot)
        ? a.slot
        : ((KNG.ArkHudOverhaul && typeof KNG.ArkHudOverhaul.inferEquipSlot === 'function')
          ? KNG.ArkHudOverhaul.inferEquipSlot(a)
          : 'chest');
      if (typeof _capturedDropHandlers.onDropZone === 'function') {
        _capturedDropHandlers.onDropZone(`equip:${slotKey}`, {
          src: 'player',
          id: sel.id,
          token: 'a:' + sel.id,
          qty: 1
        });
        syncAllLiveWeights();
        return true;
      }
      const nativeBtn = body && body.querySelector(`[data-equip-armor="${sel.id}"]`);
      if (nativeBtn && typeof nativeBtn.onclick === 'function') {
        nativeBtn.onclick();
        syncAllLiveWeights();
        return true;
      }
      return false;
    }

    if (sel.kind === 'item') {
      const it = (KNG.ITEMS || {})[sel.id];
      if (!it) return false;
      if (it.type === 'seal' && typeof _capturedDropHandlers.onDropZone === 'function') {
        _capturedDropHandlers.onDropZone('equip:seal', { src: 'player', id: sel.id, token: 'i:' + sel.id, qty: 1 });
        syncAllLiveWeights();
        return true;
      }
      if (it.type === 'saddle' && ctx && ctx.pet && KNG.Taming && typeof KNG.Taming.equipSaddle === 'function') {
        const r = KNG.Taming.equipSaddle(ctx.pet, st);
        showToast(r.msg || 'Đã lắp Yên cưỡi!', r.ok ? 'good' : 'bad');
        const activeTab = body && body.querySelector('[data-prt].active');
        if (activeTab && typeof activeTab.onclick === 'function') activeTab.onclick();
        else saveAndSyncUi(body, { rebuild: true });
        return !!r.ok;
      }
    }
    return false;
  }

  function executeUnequip(slotKey) {
    if (!slotKey || !_liveState || !_liveState.player) return false;
    const body = getModalBody();
    const slotEl = body && body.querySelector(`[data-unequip-slot="${slotKey}"]`);
    if (slotEl && typeof slotEl._v194OrigUnequip === 'function') {
      slotEl._v194OrigUnequip();
      _selected = null;
      syncAllLiveWeights();
      persistSaveNow();
      return true;
    }
    const eq = _liveState.player.equipSlots;
    if (!eq || !eq[slotKey]) return false;
    eq[slotKey] = null;
    if (slotKey === 'chest') _liveState.player.armorId = null;
    if (KNG.HeroEngine && typeof KNG.HeroEngine.clearCache === 'function') KNG.HeroEngine.clearCache();
    _selected = null;
    persistSaveNow();
    const activeTab = body && body.querySelector('[data-left-tab].active, [data-prt].active');
    if (activeTab && typeof activeTab.onclick === 'function') activeTab.onclick();
    else saveAndSyncUi(body, { rebuild: true });
    return true;
  }

  // ==========================================================================
  // 6. ĐỒNG BỘ HIỂN THỊ CÂN NẶNG LIVE (TƯƠNG THÍCH 100% HOTFIX v190)
  // ==========================================================================
  function setTextIfChanged(el, text) {
    if (el && el.textContent !== text) el.textContent = text;
  }

  function setWidthIfChanged(el, widthStr) {
    if (el && el.style.width !== widthStr) el.style.width = widthStr;
  }

  function setClassIfChanged(el, cls, active) {
    if (!el) return;
    const on = !!active;
    if (on !== el.classList.contains(cls)) {
      if (on) el.classList.add(cls);
      else el.classList.remove(cls);
    }
  }

  function syncAllLiveWeights(body) {
    if (typeof document === 'undefined' || !isModalOpen() || !_liveState) return;
    const b = body || getModalBody();
    if (!b) return;
    const st = _liveState;

    // 1. Thanh cân nặng Người (cột trái) — dirty-check tránh layout thrashing
    const pW = computePlayerWeightSafe(st);
    const pPctStr = `${pW.pct}%`;
    const pOver = pW.cur > pW.max || pW.pct >= 95;
    const pLabel = `⚖️ ${fmtNum(pW.cur)}/${fmtNum(pW.max)} kg`;
    const pShort = `${fmtNum(pW.cur)}/${fmtNum(pW.max)} kg`;

    const leftBar = b.querySelector('.ark-left-col .ark-weight-bar, [data-drop-zone="player"] .ark-weight-bar');
    if (leftBar) {
      const fill = leftBar.querySelector('.wfill');
      const sp = leftBar.querySelector('span');
      setWidthIfChanged(fill, pPctStr);
      setClassIfChanged(fill, 'over', pOver);
      setTextIfChanged(sp, pLabel);
    }
    setTextIfChanged(b.querySelector('[data-live-stat="weight"]'), pShort);
    setWidthIfChanged(b.querySelector('[data-live-fill="weight"]'), pPctStr);

    // 2. Thanh cân nặng Thú & đồng bộ hotfix_v190 (cả #modal-content lẫn #modal-body)
    const pet = _activePetRef || st.activePet;
    if (pet) {
      const info = computePetWeightSafe(pet, st);
      const petPctStr = `${info.pct}%`;
      const petOver = info.overloaded || info.pct >= 95;
      const petBarText = info.isRidingThis
        ? `⚖️ ${fmtNum(info.totalWeight)}/${fmtNum(info.maxWeight)} kg (+Người ${fmtNum(info.riderWeight)}kg)`
        : `⚖️ ${fmtNum(info.totalWeight)}/${fmtNum(info.maxWeight)} kg`;

      const rightBar = b.querySelector('[data-drop-zone="target"] .ark-weight-bar');
      if (rightBar) {
        const fill = rightBar.querySelector('.wfill');
        const sp = rightBar.querySelector('span');
        setWidthIfChanged(fill, petPctStr);
        setClassIfChanged(fill, 'over', petOver);
        setTextIfChanged(sp, petBarText);
      }

      const valEl = b.querySelector('[data-live-stat="pet_weight"]');
      if (valEl) {
        const valText = `${fmtNum(info.totalWeight)}/${fmtNum(info.maxWeight)} kg`;
        const desiredHtml = info.isRidingThis
          ? `${valText}<span class="v190-rider-tag" title="Túi thú: ${fmtNum(info.petInvWeight)} kg + Người cưỡi: ${fmtNum(info.riderWeight)} kg">+Người ${fmtNum(info.riderWeight)}kg</span>`
          : valText;
        if (valEl.innerHTML !== desiredHtml) valEl.innerHTML = desiredHtml;
        setWidthIfChanged(b.querySelector('[data-live-fill="pet_weight"]'), petPctStr);
        const rowEl = valEl.closest('.ark-stat-row');
        setClassIfChanged(rowEl, 'v190-overweight', !!info.overloaded);
        setClassIfChanged(rowEl, 'v190-heavy-warn', !info.overloaded && !!info.heavyWarn);
      }
    }

    // 3. Cập nhật bộ đếm thời gian hỏng đang hiển thị trong Inspector
    const spoilEl = b.querySelector('#v194-spoil-live');
    if (spoilEl && _selected && _selected.kind === 'item') {
      const ctx = detectModalContext(b);
      const cKey = _selected.src === 'target' ? (ctx.targetKey || 'target') : 'player';
      const spInfo = getSpoilInfo(_selected.id, cKey, ctx.modalType);
      setTextIfChanged(spoilEl, spInfo.text);
    }
  }

  // ==========================================================================
  // 7. DỰNG LƯỚI VẬT PHẨM HỖ TRỢ TÁCH STACK & ĐỔI CHỖ + INSPECTOR NGỮ CẢNH
  // ==========================================================================
  function buildSlotListForContainer(containerKey, srcTag, invObj, extraEntries, creatureId, filter, search) {
    const itemsMap = KNG.ITEMS || {};
    const searchLc = String(search || '').trim().toLowerCase();
    const rawSlots = [];

    // 1. Weapons / Armors (chỉ ở túi người)
    if (Array.isArray(extraEntries)) {
      extraEntries.forEach(e => {
        if (e.kind !== 'item') {
          rawSlots.push({
            slotKey: `${e.token}#0`,
            token: e.token,
            kind: e.kind,
            id: e.id,
            name: e.name,
            icon: e.icon,
            qty: 1,
            chunkIdx: 0,
            wt: e.wt,
            catClass: e.catClass || 'cat-equip',
            rarity: e.rarity,
            enhLv: e.enhLv || 0,
            equipped: !!e.equipped,
            redPct: 0
          });
        }
      });
    }

    // 2. Regular items (mở rộng theo _virtualSplits, bảo toàn tổng == invObj[id])
    reconcileSplitsForInv(containerKey, invObj);
    Object.keys(invObj || {}).forEach(id => {
      const totalQ = Math.max(0, Math.floor(Number(invObj[id]) || 0));
      if (totalQ <= 0) return;
      const it = itemsMap[id];
      if (!it) return;
      const cat = (KNG.ArkHudOverhaul && KNG.ArkHudOverhaul.getItemFilterCat)
        ? KNG.ArkHudOverhaul.getItemFilterCat(it, id, 'item')
        : ((it.type === 'food') ? 'food' : (it.type === 'saddle' ? 'saddle' : ((it.type === 'util' || it.type === 'tame' || it.type === 'utility') ? 'ammo' : 'mat')));
      if (filter && filter !== 'all' && cat !== filter) {
        if (!(filter === 'use' && (cat === 'food' || cat === 'ammo'))) return;
      }
      if (searchLc && !(it.name || id).toLowerCase().includes(searchLc) && !id.toLowerCase().includes(searchLc)) return;

      const catClass = (KNG.ArkHudOverhaul && KNG.ArkHudOverhaul.getCellCatClass)
        ? KNG.ArkHudOverhaul.getCellCatClass('item', it, id)
        : (it.type === 'food' ? 'cat-food' : (it.type === 'seal' ? 'cat-relic' : 'cat-mat'));
      const wObj = getItemUnitWeight(id, creatureId);
      const redPct = wObj.fac < 0.999 ? Math.round((1 - wObj.fac) * 100) : 0;
      const chunks = getChunksForItem(containerKey, invObj, id);
      chunks.forEach((cq, ci) => {
        rawSlots.push({
          slotKey: `i:${id}#${ci}`,
          token: `i:${id}`,
          kind: 'item',
          id,
          name: it.name || id,
          icon: it.icon || '📦',
          qty: cq,
          chunkIdx: ci,
          wt: round1(wObj.eff * cq),
          catClass,
          rarity: (it.type === 'seal' || it.type === 'relic') ? 'legendary' : null,
          enhLv: 0,
          equipped: false,
          redPct
        });
      });
    });

    // Áp dụng thứ tự ô tùy chỉnh (nếu người chơi đã kéo đổi chỗ)
    const ord = _customOrder[containerKey];
    if (Array.isArray(ord) && ord.length) {
      const rank = new Map();
      ord.forEach((k, i) => rank.set(k, i));
      rawSlots.sort((a, b) => {
        const ra = rank.has(a.slotKey) ? rank.get(a.slotKey) : 999999;
        const rb = rank.has(b.slotKey) ? rank.get(b.slotKey) : 999999;
        return ra - rb;
      });
    }
    return rawSlots;
  }

  function renderGridCellsHtml(slots, srcTag, minCells, cols) {
    const total = Math.max(minCells, Math.ceil(slots.length / cols) * cols);
    const out = [];
    for (let i = 0; i < total; i++) {
      const s = slots[i];
      if (!s) {
        out.push(`<div class="ark-item-cell ark-slot-empty" data-v194-empty="1" data-v194-src="${srcTag}" data-v194-slot-idx="${i}"></div>`);
        continue;
      }
      const isSel = !!(_selected && _selected.src === srcTag && _selected.slotKey === s.slotKey);
      const rarCls = s.rarity ? `rar-${s.rarity}` : '';
      const catCls = s.catClass || (s.kind === 'weapon' || s.kind === 'armor' ? 'cat-equip' : 'cat-mat');
      const enhCls = s.enhLv >= 10 ? 'enh-glow' : '';
      const redTag = s.redPct > 0 ? ` (-${s.redPct}%)` : '';
      const dV = KNG.ArkDurabilityV226;
      const durHtml = (dV && (s.kind === 'weapon' || s.kind === 'armor')) ? dV.renderDurBarHtml(s.kind, s.id, _liveState) : '';
      let spoilBarHtml = '';
      if (!durHtml && s.kind === 'item') {
        const spInfo = getSpoilInfo(s.id, srcTag === 'target' ? 'target' : 'player', '');
        if (spInfo && spInfo.perishable) {
          const spColor = spInfo.pct < 25 ? '#f87171' : (spInfo.pct < 55 ? '#facc15' : '#4ade80');
          spoilBarHtml = `<div class="v194-spoil-bar"><i style="width:${spInfo.pct}%;background:${spColor}"></i></div>`;
        }
      }
      const brCls = (dV && (s.kind === 'weapon' || s.kind === 'armor') && dV.isBroken(s.kind, s.id, _liveState)) ? 'is-broken' : '';
      const isHbPinned = srcTag === 'player' && typeof KNG.isPinnedOnHotbar === 'function' && KNG.isPinnedOnHotbar(s.id, s.kind);
      const pinCls = isHbPinned ? 'is-hb-pinned' : '';
      out.push(`<div class="ark-item-cell has-item ${isSel ? 'sel selected v194-selected' : ''} ${catCls} ${rarCls} ${enhCls} ${brCls} ${pinCls}"
        data-v194-cell="1"
        data-v194-src="${srcTag}"
        data-v194-token="${escHtml(s.token)}"
        data-v194-id="${escHtml(s.id)}"
        data-v194-kind="${s.kind}"
        data-v194-qty="${s.qty}"
        data-v194-chunk="${s.chunkIdx}"
        data-v194-slot-key="${escHtml(s.slotKey)}"
        data-v194-slot-idx="${i}"
        data-drag-src="${srcTag}"
        data-drag-token="${escHtml(s.token)}"
        data-drag-id="${escHtml(s.id)}"
        data-drag-qty="${s.qty}"
        title="${escHtml(s.name)}${s.qty > 1 ? ' x' + s.qty : ''} (${fmtNum(s.wt)}kg${redTag})${isHbPinned ? ' • 📌 Đang gắn trên Thanh Công Cụ' : ''}">
        <span class="wt">${s.wt > 0 ? fmtNum(s.wt) : ''}</span>
        ${isHbPinned ? '<span class="v194-hb-pin" title="Đang gắn trên Thanh Công Cụ">📌</span>' : ''}
        <span class="ic">${getIconHTML(s.id, s.icon, 26, s.rarity)}</span>
        ${s.qty > 1 ? `<span class="qt">x${s.qty}</span>` : ''}
        ${s.enhLv > 0 ? `<span class="en">+${s.enhLv}</span>` : ''}
        ${s.equipped ? '<span class="eq-dot" title="Đang cầm">●</span>' : ''}
        ${durHtml}${spoilBarHtml}
      </div>`);
    }
    return out.join('');
  }

  function renderInspectorPanel(body, ctx) {
    if (!body) return;
    // Ẩn thanh sel-detail cũ nhỏ xíu của v1.51 để tránh trùng lặp
    body.querySelectorAll('.ark-sel-detail').forEach(el => { el.style.display = 'none'; });

    let host = body.querySelector('#v194-inspector');
    if (!host) {
      host = document.createElement('div');
      host.id = 'v194-inspector';
      host.className = 'v194-inspector';
      const splitGrid = body.querySelector('.ark-split-grid');
      if (splitGrid && splitGrid.parentNode) {
        splitGrid.parentNode.insertBefore(host, splitGrid.nextSibling);
      } else {
        body.appendChild(host);
      }
    }

    const detail = (_selected && !_inspectorCollapsed) ? buildItemDetailData(_selected, ctx) : null;
    if (!detail) {
      host.classList.add('is-empty');
      host.classList.toggle('is-collapsed', !!_inspectorCollapsed);
      const hintTarget = ctx && ctx.hasTarget
        ? 'Nhấn đơn để xem chi tiết • Nhấn đúp để chuyển nhanh (Shift+Đúp = 1 cái) • Kéo thả (>8px) • Phím PC: [T] Chuyển, [O] Vứt, [E] Dùng'
        : 'Nhấn đơn vào ô vật phẩm để xem thông tin chi tiết & hành động • Kéo thả (>8px) để sắp xếp / gắn Hotbar • Phím PC: [O] Vứt, [E] Dùng';
      host.innerHTML = `<div class="v194-ins-empty">
        <span>🧭 <b>ARK Inventory UX v1.9.4</b> — ${escHtml(hintTarget)}</span>
      </div>`;
      return;
    }
    host.classList.remove('is-empty', 'is-collapsed');

    const srcBadge = _selected.src === 'target'
      ? `<span class="v194-src-pill is-target">${escHtml(ctx.targetLabel || 'Kho đích')}</span>`
      : (_selected.src === 'equip'
        ? '<span class="v194-src-pill is-equip">Đang trang bị</span>'
        : '<span class="v194-src-pill is-player">Balo Người</span>');

    const wtText = detail.qty > 1
      ? `⚖️ 1 cái: <b>${fmtUnitWeight(detail.unitWeight)} kg</b> • Cả stack (x${detail.qty}): <b>${detail.stackWeight < 1 ? fmtUnitWeight(detail.stackWeight) : fmtNum(detail.stackWeight)} kg</b>`
      : `⚖️ Trọng lượng: <b>${fmtUnitWeight(detail.unitWeight)} kg</b>`;
    const redBadge = detail.weightRedPct > 0
      ? ` <span class="v194-wt-red">-${detail.weightRedPct}% thú</span>`
      : '';

    const statsHtml = detail.stats.length
      ? `<div class="v194-ins-stats">${detail.stats.map(s => `<span class="v194-stat-chip">${escHtml(s)}</span>`).join('')}</div>`
      : '';

    const btns = [];
    if (detail.canEat) {
      btns.push('<button type="button" class="pixel-btn green v194-act-btn" data-v194-act="eat">🍖 Ăn (E)</button>');
    } else if (detail.canUse) {
      btns.push('<button type="button" class="pixel-btn cyan v194-act-btn" data-v194-act="use">✨ Sử dụng (E)</button>');
    }
    if (detail.canFeedPet) {
      btns.push('<button type="button" class="pixel-btn green v194-act-btn" data-v194-act="feed_pet">🦖 Cho thú ăn</button>');
    }
    if (detail.canEquip) {
      btns.push('<button type="button" class="pixel-btn gold v194-act-btn" data-v194-act="equip">🛡️ Trang bị (E)</button>');
    }
    if (detail.canUnequip) {
      btns.push('<button type="button" class="pixel-btn gold v194-act-btn" data-v194-act="unequip">🔓 Tháo (E)</button>');
    }
    if (detail.canSplit) {
      btns.push('<button type="button" class="pixel-btn v194-act-btn" data-v194-act="split_one">✂ Tách 1</button>');
      btns.push('<button type="button" class="pixel-btn v194-act-btn" data-v194-act="split_half">½ Tách đôi</button>');
    }
    const isPinned = _selected.src === 'player' && typeof KNG.isPinnedOnHotbar === 'function' && KNG.isPinnedOnHotbar(_selected.id, _selected.kind);
    if (detail.canTransfer) {
      const dirArrow = _selected.src === 'player' ? '→' : '←';
      const pinCls = isPinned ? ' v194-btn-pinned' : '';
      const pinTip = isPinned ? ' title="📌 Đang gắn trên Thanh Công Cụ — hãy tháo khỏi Thanh Công Cụ trước khi chuyển!"' : '';
      btns.push(`<button type="button" class="pixel-btn cyan v194-act-btn${pinCls}" data-v194-act="xfer_one"${pinTip}>${dirArrow} Chuyển 1</button>`);
      btns.push(`<button type="button" class="pixel-btn cyan v194-act-btn${pinCls}" data-v194-act="xfer_all"${pinTip}>${dirArrow} Chuyển cả stack (T)</button>`);
    }
    if (_selected.src === 'player' && _selected.token) {
      if (isPinned) {
        btns.push('<button type="button" class="pixel-btn danger v194-act-btn" data-v194-act="unpin_hotbar" title="Tháo khỏi Thanh Công Cụ">✖ Tháo HB</button>');
      } else {
        btns.push('<button type="button" class="pixel-btn v194-act-btn" data-v194-act="hotbar" title="Gắn nhanh ra Hotbar">＋HB</button>');
      }
    }
    if (detail.durInfo && !detail.durInfo.infinite && detail.durInfo.cur < detail.durInfo.max) {
      btns.push(`<button type="button" class="pixel-btn ${detail.canRepHere && detail.canAffRep ? 'green' : ''} v194-act-btn" data-v194-act="repair" ${detail.canRepHere && detail.canAffRep ? '' : 'disabled'}>🔧 Sửa</button>`);
    }
    if (detail.canDrop) {
      btns.push('<button type="button" class="pixel-btn danger v194-act-btn" data-v194-act="drop">🗑 Vứt bỏ (O)</button>');
    }

    let repairRowHtml = '';
    if (detail.durInfo && !detail.durInfo.infinite && detail.durInfo.cur < detail.durInfo.max && KNG.ArkDurabilityV226) {
      const cHtml = KNG.ArkDurabilityV226.formatRepairCostHtml(detail.repCost || {}, _liveState, detail.repCtx || 'bag');
      const hint = detail.canRepHere
        ? ''
        : ' <span class="v226-cost-miss">(Cần Bàn Chế Tạo / Lò Rèn / Doanh Trại)</span>';
      repairRowHtml = `<div class="v226-repair-row"><span>🔧 Sửa cần:</span> ${cHtml}${hint}</div>`;
    }

    host.innerHTML = `
      <button type="button" class="v194-ins-close" id="v194-ins-close" aria-label="Đóng chi tiết" title="Thu gọn bảng chi tiết">✕</button>
      <div class="v194-ins-top">
        <div class="v194-ins-icon" style="border-color:${escHtml(detail.rarity.color)}">${detail.iconHtml}</div>
        <div class="v194-ins-meta">
          <div class="v194-ins-title-row">
            <b class="v194-ins-name" style="color:${escHtml(detail.rarity.color)}">${escHtml(detail.name)}</b>
            <span class="v194-rar-pill" style="border-color:${escHtml(detail.rarity.color)};color:${escHtml(detail.rarity.color)}">${escHtml(detail.rarity.name)}</span>
            ${srcBadge}
            <span class="v194-cat-txt">${escHtml(detail.category)}</span>
          </div>
          <div class="v194-ins-sub-row">
            <span>${wtText}${redBadge}</span>
            <span class="v194-spoil-pill ${detail.spoil.perishable ? 'is-perishable' : ''}" id="v194-spoil-live">${escHtml(detail.spoil.text)}</span>
          </div>
          <div class="v194-ins-desc">${escHtml(detail.desc)}</div>
          ${statsHtml}
          ${repairRowHtml}
        </div>
      </div>
      <div class="v194-ins-actions">${btns.join('')}</div>
    `;

    const closeBtn = host.querySelector('#v194-ins-close');
    if (closeBtn) {
      closeBtn.onclick = (ev) => {
        ev.stopPropagation();
        _selected = null;
        _inspectorCollapsed = true;
        body.querySelectorAll('.v194-selected, .ark-item-cell.sel, .ark-item-cell.selected').forEach(el => {
          el.classList.remove('v194-selected', 'sel', 'selected');
        });
        renderInspectorPanel(body, detectModalContext(body));
      };
    }

    // Gắn sự kiện cho các nút ngữ cảnh
    host.querySelectorAll('[data-v194-act]').forEach(btn => {
      btn.onclick = (ev) => {
        ev.stopPropagation();
        if (!_selected) return;
        const act = btn.dataset.v194Act;
        const curCtx = detectModalContext(body);
        if (act === 'eat' || act === 'use') {
          executeUseOrEat(_selected, curCtx, false);
        } else if (act === 'feed_pet') {
          executeUseOrEat(_selected, curCtx, true);
        } else if (act === 'equip') {
          executeEquip(_selected, curCtx);
        } else if (act === 'unequip') {
          executeUnequip(_selected.slotKey || detail.equippedSlotKey);
        } else if (act === 'split_one' || act === 'split_half') {
          const isP = _selected.src === 'player';
          const cKey = isP ? 'player' : (curCtx.targetKey || 'target');
          const inv = isP ? _liveState.inv : curCtx.targetInv;
          if (splitStackLocal(cKey, inv, _selected.id, _selected.chunkIdx, act === 'split_one' ? 'one' : 'half')) {
            upgradeModalDom(body);
            // Cập nhật lại qty mới của ô đang chọn
            const updatedCell = body.querySelector(`[data-v194-src="${_selected.src}"][data-v194-slot-key="${CSS.escape(_selected.slotKey)}"]`);
            if (updatedCell) selectCellElement(updatedCell, body);
          }
        } else if (act === 'xfer_one') {
          executeTransfer(_selected, 1, curCtx);
        } else if (act === 'xfer_all') {
          executeTransfer(_selected, 'all', curCtx);
        } else if (act === 'hotbar') {
          if (typeof _capturedDropHandlers.onDropHotbar === 'function') {
            _capturedDropHandlers.onDropHotbar(-1, { src: 'player', id: _selected.id, token: _selected.token, qty: _selected.qty });
            persistSaveNow();
            upgradeModalDom(body);
            renderInspectorPanel(body, detectModalContext(body));
          }
        } else if (act === 'unpin_hotbar') {
          let removed = false;
          if (typeof KNG.unpinFromHotbar === 'function') {
            removed = KNG.unpinFromHotbar(_selected.id, _selected.kind);
          } else if (_liveState && Array.isArray(_liveState.hotbar)) {
            for (let hi = 0; hi < _liveState.hotbar.length; hi++) {
              const s = _liveState.hotbar[hi];
              if (s && s.id === _selected.id && (!s.kind || s.kind === _selected.kind || (_selected.kind === 'item' && s.kind === 'place'))) {
                _liveState.hotbar[hi] = null;
                removed = true;
              }
            }
          }
          if (removed) showToast('📌 Đã tháo khỏi Thanh Công Cụ!', 'good');
          persistSaveNow();
          upgradeModalDom(body);
          renderInspectorPanel(body, detectModalContext(body));
        } else if (act === 'repair') {
          if (KNG.ArkDurabilityV226 && (_selected.kind === 'weapon' || _selected.kind === 'armor')) {
            const repCtx = (KNG._durabilityHooks && KNG._durabilityHooks.getCurrentModal && KNG._durabilityHooks.getCurrentModal()) || 'bag';
            KNG.ArkDurabilityV226.repairItem(_selected.kind, _selected.id, _liveState, { context: repCtx });
            persistSaveNow();
            upgradeModalDom(body);
            renderInspectorPanel(body, detectModalContext(body));
          }
        } else if (act === 'drop') {
          executeDropItem(_selected, ev.shiftKey ? 1 : 'all', curCtx);
        }
      };
    });
  }

  function selectCellElement(cellEl, body) {
    const b = body || getModalBody();
    if (!b || !cellEl) return;
    _inspectorCollapsed = false;
    b.querySelectorAll('.v194-selected, .ark-item-cell.sel, .ark-item-cell.selected').forEach(el => {
      el.classList.remove('v194-selected', 'sel', 'selected');
    });
    cellEl.classList.add('v194-selected', 'sel', 'selected');

    if (cellEl.hasAttribute('data-eq-slot')) {
      const sk = cellEl.dataset.eqSlot;
      const eq = (_liveState && _liveState.player && _liveState.player.equipSlots) || {};
      const eqId = eq[sk] || null;
      if (!eqId) {
        _selected = null;
      } else {
        const kind = sk === 'seal' ? 'item' : (getArmorObj(eqId) ? 'armor' : (getWeaponObj(eqId) ? 'weapon' : 'item'));
        _selected = {
          src: 'equip',
          token: (kind === 'armor' ? 'a:' : kind === 'weapon' ? 'w:' : 'i:') + eqId,
          id: eqId,
          kind,
          qty: 1,
          chunkIdx: 0,
          slotKey: sk
        };
      }
    } else {
      _selected = {
        src: cellEl.dataset.v194Src || cellEl.dataset.dragSrc || 'player',
        token: cellEl.dataset.v194Token || cellEl.dataset.dragToken || '',
        id: cellEl.dataset.v194Id || cellEl.dataset.dragId || '',
        kind: cellEl.dataset.v194Kind || 'item',
        qty: Math.max(1, parseInt(cellEl.dataset.v194Qty || cellEl.dataset.dragQty || '1', 10) || 1),
        chunkIdx: parseInt(cellEl.dataset.v194Chunk || '0', 10) || 0,
        slotKey: cellEl.dataset.v194SlotKey || `${cellEl.dataset.dragToken || ('i:' + cellEl.dataset.dragId)}#0`
      };
    }

    renderInspectorPanel(b, detectModalContext(b));
  }

  function upgradeModalDom(body) {
    const b = body || getModalBody();
    if (!b || !_liveState || !isInventoryModalDom(b)) return;
    if (_isUpgradingDom) return;
    _isUpgradingDom = true;

    try {
      const ctx = detectModalContext(b);
      const isPort = root.innerHeight > root.innerWidth;
      const cols = isPort ? 4 : 5;
      const minSlots = isPort ? 20 : 25;
      const filter = (_lastLeftOpts && _lastLeftOpts.filter) || 'all';
      const search = (document.getElementById('ark-search') && document.getElementById('ark-search').value) || ((_lastLeftOpts && _lastLeftOpts.search) || '');
      const sortMode = (_lastLeftOpts && _lastLeftOpts.sortMode) || 'cat';

      // 1. Nâng cấp lưới Túi Người (chỉ khi đang ở tab Túi Đồ, không phải tab Chế Tạo)
      const leftCol = b.querySelector('.ark-left-col, [data-drop-zone="player"]');
      const isCraftTab = !!(leftCol && leftCol.querySelector('[data-left-tab="craft"].active'));
      if (leftCol && !isCraftTab) {
        const pGrid = leftCol.querySelector('.ark-item-grid');
        if (pGrid) {
          const savedScroll = pGrid.scrollTop;
          const unified = (KNG.ArkHudOverhaul && typeof KNG.ArkHudOverhaul.getUnifiedBagEntries === 'function')
            ? KNG.ArkHudOverhaul.getUnifiedBagEntries(_liveState, { filter, search, sortMode })
            : [];
          const pSlots = buildSlotListForContainer('player', 'player', _liveState.inv, unified, null, filter, search);
          pGrid.innerHTML = renderGridCellsHtml(pSlots, 'player', minSlots, cols);
          pGrid.scrollTop = savedScroll;
        }
        const leftToolbar = leftCol.querySelector('.ark-compact-toolbar');
        const dV = KNG.ArkDurabilityV226;
        if (leftToolbar && dV) {
          const oldRepBtn = leftToolbar.querySelector('#v226-bag-repair-all');
          if (oldRepBtn) oldRepBtn.remove();
          const repCtx = (KNG._durabilityHooks && KNG._durabilityHooks.getCurrentModal && KNG._durabilityHooks.getCurrentModal()) || 'bag';
          const cnt = dV.countRepairableItems(_liveState, repCtx);
          if (cnt.totalWorn > 0) {
            const rBtn = document.createElement('button');
            rBtn.type = 'button';
            rBtn.id = 'v226-bag-repair-all';
            rBtn.className = 'ark-sq-btn';
            rBtn.title = `Sửa tất cả đồ đang mòn (${cnt.allowedCount}/${cnt.totalWorn} sửa được tại đây)`;
            rBtn.textContent = '🔧';
            if (cnt.allowedCount <= 0) rBtn.disabled = true;
            rBtn.onclick = (ev) => {
              ev.stopPropagation();
              dV.repairAllBroken(_liveState, { context: repCtx });
              upgradeModalDom(b);
              renderInspectorPanel(b, detectModalContext(b));
            };
            leftToolbar.appendChild(rBtn);
          }
        }
      }

      // 2. Nâng cấp lưới Kho Đích (Thú / Rương / Trạm chế tạo)
      const rightCol = b.querySelector('[data-drop-zone="target"]');
      if (rightCol && ctx.hasTarget && ctx.targetInv && ctx.rightIsInv) {
        const tGrid = rightCol.querySelector('.ark-item-grid');
        if (tGrid) {
          const savedScrollT = tGrid.scrollTop;
          const tSlots = buildSlotListForContainer(ctx.targetKey || 'target', 'target', ctx.targetInv, null, ctx.targetCreatureId, filter, search);
          if (!tGrid.classList.contains('ark-grid-5')) tGrid.classList.add('ark-grid-5');
          tGrid.innerHTML = renderGridCellsHtml(tSlots, 'target', Math.min(20, minSlots), cols);
          tGrid.scrollTop = savedScrollT;
        }

        // Bổ sung nút "Chuyển tất cả »" ngay cạnh "Lấy tất cả" nếu chưa có
        const btnRow = rightCol.querySelector('.ark-btn-row');
        if (btnRow && !btnRow.querySelector('#v194-transfer-all')) {
          const xferAllBtn = document.createElement('button');
          xferAllBtn.type = 'button';
          xferAllBtn.id = 'v194-transfer-all';
          xferAllBtn.className = 'pixel-btn gold';
          xferAllBtn.textContent = 'Chuyển Tất Cả »';
          xferAllBtn.title = 'Chuyển toàn bộ vật phẩm đang hiển thị từ Balo sang kho này';
          xferAllBtn.onclick = () => executeTransferAllPlayerToTarget(detectModalContext(b));
          btnRow.insertBefore(xferAllBtn, btnRow.firstChild);
        }
      }

      // 3. Vô hiệu hóa onclick cũ trên các ô trang bị (lưu bản gốc để nút Tháo gọi được)
      b.querySelectorAll('[data-unequip-slot]').forEach(el => {
        if (!el._v194OrigUnequip && typeof el.ondblclick === 'function') {
          el._v194OrigUnequip = el.ondblclick;
        }
        el.onclick = null;
        el.ondblclick = null;
      });

      // 4. Đảm bảo các nút Sắp xếp / Lấy tất cả / Đổ NL dọn sạch layout ảo & đồng bộ cân nặng
      b.querySelectorAll('[data-ark-sort]').forEach(btn => {
        if (btn._v194Wrapped) return;
        btn._v194Wrapped = true;
        const orig = btn.onclick;
        btn.onclick = (ev) => {
          const cKey = btn.dataset.arkSort === 'player' ? 'player' : (ctx.targetKey || 'target');
          clearContainerLayout(cKey);
          if (typeof orig === 'function') orig.call(btn, ev);
          syncAllLiveWeights();
        };
      });

      ['#v-take-all', '#st-take-all', '#ark-take-all', '#st-dep-mats'].forEach(selId => {
        const btn = b.querySelector(selId);
        if (!btn || btn._v194Wrapped) return;
        btn._v194Wrapped = true;
        const orig = btn.onclick;
        btn.onclick = (ev) => {
          clearContainerLayout('player');
          if (ctx.targetKey) clearContainerLayout(ctx.targetKey);
          _selected = null;
          if (typeof orig === 'function') orig.call(btn, ev);
          syncAllLiveWeights();
        };
      });

      // 5. Đồng bộ lại lựa chọn hiện tại nếu ô vẫn tồn tại
      if (_selected && _selected.src !== 'equip') {
        const stillEl = b.querySelector(`[data-v194-src="${_selected.src}"][data-v194-slot-key="${CSS.escape(_selected.slotKey)}"]`);
        if (stillEl) {
          _selected.qty = Math.max(1, parseInt(stillEl.dataset.v194Qty || '1', 10) || 1);
          stillEl.classList.add('v194-selected', 'sel');
        } else {
          _selected = null;
        }
      }

      // 6. Vẽ bảng Inspector + thanh hành động ngữ cảnh & đồng bộ cân nặng
      renderInspectorPanel(b, ctx);
      syncAllLiveWeights(b);
    } finally {
      _isUpgradingDom = false;
    }
  }

  // ==========================================================================
  // 8. HỆ THỐNG TƯƠNG TÁC CON TRỎ (NHẤN ĐƠN / NHẤN ĐÚP / KÉO THẢ > 8px)
  // ==========================================================================
  function ensureDragGhost(iconHtml, qty, name) {
    let g = _dragState.ghostEl || document.getElementById('v194-drag-ghost');
    if (!g) {
      g = document.createElement('div');
      g.id = 'v194-drag-ghost';
      document.body.appendChild(g);
    }
    g.innerHTML = `
      <span class="v194-dg-ic">${iconHtml}</span>
      ${qty > 1 ? `<span class="v194-dg-qt">x${qty}</span>` : ''}
    `;
    g.style.display = 'flex';
    _dragState.ghostEl = g;
    return g;
  }

  function moveDragGhost(x, y) {
    const g = _dragState.ghostEl;
    if (!g) return;
    g.style.transform = `translate3d(${Math.round(x - 26)}px, ${Math.round(y - 26)}px, 0)`;
  }

  function cancelLongPressTimer() {
    if (_dragState.longPressTimer) {
      clearTimeout(_dragState.longPressTimer);
      _dragState.longPressTimer = null;
    }
  }

  function cancelDragRaf() {
    if (_dragState.rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(_dragState.rafId);
    }
    _dragState.rafId = 0;
  }

  function clearDragHighlights() {
    if (_dragState.lastHoverZone) {
      _dragState.lastHoverZone.classList.remove('is-drag-over');
      _dragState.lastHoverZone = null;
    }
    if (_dragState.lastHoverCell) {
      if (_dragState.lastHoverClass) {
        _dragState.lastHoverCell.classList.remove(_dragState.lastHoverClass);
      } else {
        _dragState.lastHoverCell.classList.remove('v194-drop-merge', 'v194-drop-swap', 'v194-drop-empty');
      }
      _dragState.lastHoverCell = null;
      _dragState.lastHoverClass = '';
    }
    if (_dragState.pending && _dragState.pending.srcEl) {
      _dragState.pending.srcEl.classList.remove('v194-dragging-src');
    }
  }

  function updateDragHoverTarget(pd, clientX, clientY) {
    moveDragGhost(clientX, clientY);
    // #v194-drag-ghost đã có pointer-events: none nên elementFromPoint xuyên thẳng không cần tắt/bật display
    const under = document.elementFromPoint(clientX, clientY);

    const nextZone = (under && under.closest)
      ? under.closest('[data-drop-zone], .knhd-hb-slot, .ark-eq-slot')
      : null;
    if (nextZone !== _dragState.lastHoverZone) {
      if (_dragState.lastHoverZone) _dragState.lastHoverZone.classList.remove('is-drag-over');
      if (nextZone) nextZone.classList.add('is-drag-over');
      _dragState.lastHoverZone = nextZone;
    }

    let nextCell = null;
    let nextClass = '';
    const rawCell = (under && under.closest) ? under.closest('[data-v194-cell], [data-v194-empty]') : null;
    if (rawCell && rawCell !== pd.srcEl) {
      const dstSrc = rawCell.dataset.v194Src || '';
      if (dstSrc === pd.src) {
        nextCell = rawCell;
        if (rawCell.hasAttribute('data-v194-empty')) {
          nextClass = 'v194-drop-empty';
        } else if (pd.kind === 'item' && rawCell.dataset.v194Kind === 'item' && rawCell.dataset.v194Id === pd.id) {
          nextClass = 'v194-drop-merge';
        } else {
          nextClass = 'v194-drop-swap';
        }
      }
    }

    if (nextCell !== _dragState.lastHoverCell || nextClass !== _dragState.lastHoverClass) {
      if (_dragState.lastHoverCell && _dragState.lastHoverClass) {
        _dragState.lastHoverCell.classList.remove(_dragState.lastHoverClass);
      }
      if (nextCell && nextClass) {
        nextCell.classList.add(nextClass);
      }
      _dragState.lastHoverCell = nextCell;
      _dragState.lastHoverClass = nextClass;
    }
  }

  function activateDrag(pd, clientX, clientY) {
    if (!pd || _dragState.active || pd.isEq) return;
    cancelLongPressTimer();
    _dragState.active = true;
    KNG.isDraggingItem = true;
    if (document.body) document.body.classList.add('v194-dragging');
    if (pd.srcEl) pd.srcEl.classList.add('v194-dragging-src');
    ensureDragGhost(pd.iconHtml, pd.xferQty);
    updateDragHoverTarget(pd, clientX, clientY);
  }

  function cleanupDrag() {
    cancelLongPressTimer();
    cancelDragRaf();
    if (_dragState.ghostEl) _dragState.ghostEl.style.display = 'none';
    clearDragHighlights();
    if (document.body) document.body.classList.remove('v194-dragging');
    _dragState.pending = null;
    _dragState.active = false;
    KNG.isDraggingItem = false;
  }

  function handleCompletedDrop(pd, clientX, clientY) {
    if (_dragState.ghostEl) _dragState.ghostEl.style.display = 'none';
    const under = document.elementFromPoint(clientX, clientY);
    if (!under) return;

    const body = getModalBody();
    const ctx = detectModalContext(body);

    // 1. Thả lên Hotbar
    const hbEl = under.closest ? under.closest('.knhd-hb-slot') : null;
    if (hbEl && hbEl.dataset.hbIdx !== undefined && typeof _capturedDropHandlers.onDropHotbar === 'function') {
      _capturedDropHandlers.onDropHotbar(parseInt(hbEl.dataset.hbIdx, 10), {
        src: pd.src,
        id: pd.id,
        token: pd.token,
        hbIdx: pd.hbIdx,
        qty: pd.xferQty,
        rawQty: pd.rawQty,
        splitHalf: pd.splitHalf
      });
      persistSaveNow();
      if (body) {
        upgradeModalDom(body);
        renderInspectorPanel(body, detectModalContext(body));
      }
      return;
    }

    // 2. Thả lên nút Vứt bỏ / Ground
    const groundEl = under.closest ? under.closest('[data-drop-zone="ground"]') : null;
    if (groundEl && pd.kind === 'item') {
      executeDropItem({ src: pd.src, id: pd.id, kind: 'item', qty: pd.xferQty, chunkIdx: pd.chunkIdx }, 'all', ctx);
      return;
    }

    // 3. Thả lên ô Trang bị nhân vật
    const eqEl = under.closest ? under.closest('[data-drop-zone^="equip:"], .ark-eq-slot') : null;
    if (eqEl && eqEl.dataset.dropZone && typeof _capturedDropHandlers.onDropZone === 'function') {
      _capturedDropHandlers.onDropZone(eqEl.dataset.dropZone, {
        src: pd.src,
        id: pd.id,
        token: pd.token,
        qty: 1
      });
      syncAllLiveWeights();
      return;
    }

    // 4. Thả lên 1 ô vật phẩm (cùng kho hoặc khác kho)
    const dstCell = under.closest ? under.closest('[data-v194-cell], [data-v194-empty]') : null;
    const dstZoneEl = under.closest ? under.closest('[data-drop-zone]') : null;
    const dstZone = dstCell
      ? (dstCell.dataset.v194Src || 'player')
      : (dstZoneEl ? dstZoneEl.dataset.dropZone : null);

    if (!dstZone) return;

    // 4A. Kéo từ Hotbar thả vào Túi Người -> gỡ khỏi Hotbar
    if (pd.src === 'hotbar' && dstZone === 'player' && typeof _capturedDropHandlers.onDropZone === 'function') {
      _capturedDropHandlers.onDropZone('player', { src: 'hotbar', hbIdx: pd.hbIdx });
      return;
    }

    // 4B. Cùng kho -> Gộp stack (nếu cùng loại item) hoặc Đổi chỗ (nếu khác loại)
    if (dstZone === pd.src && dstCell && dstCell.hasAttribute('data-v194-cell')) {
      const dstId = dstCell.dataset.v194Id || '';
      const dstKind = dstCell.dataset.v194Kind || 'item';
      const dstChunk = parseInt(dstCell.dataset.v194Chunk || '0', 10) || 0;
      const dstSlotKey = dstCell.dataset.v194SlotKey || '';
      const cKey = pd.src === 'player' ? 'player' : (ctx.targetKey || 'target');
      const invObj = pd.src === 'player' ? (_liveState && _liveState.inv) : ctx.targetInv;

      if (dstSlotKey === pd.slotKey) return;

      // Cùng loại item -> gộp stack
      if (pd.kind === 'item' && dstKind === 'item' && pd.id === dstId) {
        if (mergeStacksLocal(cKey, invObj, pd.id, pd.chunkIdx, dstChunk)) {
          _selected = null;
          persistSaveNow();
          upgradeModalDom(body);
          showToast(`📦 Đã gộp stack ${((KNG.ITEMS || {})[pd.id] || {}).name || pd.id}!`, 'good');
        }
        return;
      }

      // Khác loại -> đổi chỗ vị trí 2 ô trong lưới
      const grid = dstCell.closest('.ark-item-grid');
      if (grid) {
        const curKeys = Array.from(grid.querySelectorAll('[data-v194-cell]')).map(el => el.dataset.v194SlotKey);
        if (swapSlotsInOrder(cKey, curKeys, pd.slotKey, dstSlotKey)) {
          persistSaveNow();
          upgradeModalDom(body);
        }
      }
      return;
    }

    // 4C. Khác kho (Balo Người <-> Kho Thú / Rương / Trạm) -> Chuyển đồ kèm kiểm tra cân nặng
    if ((pd.src === 'player' && dstZone === 'target') || (pd.src === 'target' && dstZone === 'player')) {
      if (pd.kind !== 'item') {
        showToast('Chỉ có thể chuyển vật phẩm/nguyên liệu sang kho này.', 'info');
        return;
      }
      executeTransfer(
        { src: pd.src, id: pd.id, kind: 'item', qty: pd.xferQty, chunkIdx: pd.chunkIdx },
        pd.xferQty,
        ctx
      );
    }
  }

  function bindGlobalInteractionListeners() {
    if (_listenersBound || typeof document === 'undefined') return;
    _listenersBound = true;

    // Theo dõi ô đang trỏ chuột trên PC (cho phím tắt T / O / E)
    document.addEventListener('pointerover', (ev) => {
      if (!isModalOpen()) { _hovered = null; return; }
      const cell = ev.target && ev.target.closest ? ev.target.closest('[data-v194-cell], .ark-eq-slot.is-filled') : null;
      if (!cell) return;
      if (cell.hasAttribute('data-eq-slot')) {
        const sk = cell.dataset.eqSlot;
        const eq = (_liveState && _liveState.player && _liveState.player.equipSlots) || {};
        const eqId = eq[sk];
        if (eqId) {
          const kind = sk === 'seal' ? 'item' : (getArmorObj(eqId) ? 'armor' : (getWeaponObj(eqId) ? 'weapon' : 'item'));
          _hovered = { src: 'equip', id: eqId, kind, qty: 1, chunkIdx: 0, slotKey: sk, token: (kind === 'armor' ? 'a:' : kind === 'weapon' ? 'w:' : 'i:') + eqId, cellEl: cell };
        }
      } else {
        _hovered = {
          src: cell.dataset.v194Src || 'player',
          token: cell.dataset.v194Token || '',
          id: cell.dataset.v194Id || '',
          kind: cell.dataset.v194Kind || 'item',
          qty: Math.max(1, parseInt(cell.dataset.v194Qty || '1', 10) || 1),
          chunkIdx: parseInt(cell.dataset.v194Chunk || '0', 10) || 0,
          slotKey: cell.dataset.v194SlotKey || '',
          cellEl: cell
        };
      }
    }, true);

    document.addEventListener('pointerout', (ev) => {
      if (!_hovered || !_hovered.cellEl) return;
      const related = ev.relatedTarget;
      if (!related || !_hovered.cellEl.contains(related)) {
        const nextCell = related && related.closest ? related.closest('[data-v194-cell], .ark-eq-slot.is-filled') : null;
        if (!nextCell) _hovered = null;
      }
    }, true);

    // PointerDown: bắt đầu theo dõi tap / double-tap / kéo (>8px)
    document.addEventListener('pointerdown', (ev) => {
      if (ev.button === 2) return;
      if (!isModalOpen() && ev.target && ev.target.closest && ev.target.closest('#knhd-hotbar-root, .knhd-hb-bar, .hotbar-slot')) return;
      const srcEl = ev.target && ev.target.closest
        ? ev.target.closest('[data-v194-cell], .ark-eq-slot.is-filled, .knhd-hb-slot.has-item')
        : null;
      if (!srcEl) return;

      const isHb = srcEl.classList.contains('knhd-hb-slot') && srcEl.dataset.hbIdx !== undefined;
      const isEq = srcEl.hasAttribute('data-eq-slot');
      if (!isHb && !isModalOpen()) return;

      const src = isHb ? 'hotbar' : (isEq ? 'equip' : (srcEl.dataset.v194Src || srcEl.dataset.dragSrc || 'player'));
      const id = isEq
        ? ((_liveState && _liveState.player && _liveState.player.equipSlots && _liveState.player.equipSlots[srcEl.dataset.eqSlot]) || '')
        : (srcEl.dataset.v194Id || srcEl.dataset.dragId || '');
      const kind = isEq ? 'armor' : (srcEl.dataset.v194Kind || 'item');
      const token = srcEl.dataset.v194Token || srcEl.dataset.dragToken || (id ? 'i:' + id : '');
      const rawQty = Math.max(1, parseInt(srcEl.dataset.v194Qty || srcEl.dataset.dragQty || '1', 10) || 1);
      const splitHalf = !!(KNG.splitHalfMode || ev.shiftKey) && rawQty > 1 && kind === 'item';
      const xferQty = splitHalf ? Math.max(1, Math.floor(rawQty / 2)) : rawQty;
      const icEl = srcEl.querySelector('.ic, .hb-ic, .eq-item-ic');

      cancelLongPressTimer();
      const isTouch = ev.pointerType === 'touch';
      const pd = {
        pointerId: ev.pointerId,
        pointerType: ev.pointerType || 'mouse',
        isTouch,
        startX: ev.clientX,
        startY: ev.clientY,
        curX: ev.clientX,
        curY: ev.clientY,
        shiftKey: !!ev.shiftKey,
        isHb,
        isEq,
        src,
        id,
        kind,
        token,
        hbIdx: isHb ? parseInt(srcEl.dataset.hbIdx, 10) : -1,
        chunkIdx: parseInt(srcEl.dataset.v194Chunk || '0', 10) || 0,
        slotKey: isEq ? srcEl.dataset.eqSlot : (srcEl.dataset.v194SlotKey || ''),
        rawQty,
        xferQty,
        splitHalf,
        iconHtml: icEl ? icEl.innerHTML : '📦',
        srcEl
      };
      _dragState.pending = pd;

      // Mobile Touch: chỉ bật chế độ kéo thả khi nhấn giữ tại chỗ ~260ms (vuốt ngay sẽ cuộn mượt 60 FPS)
      if (isTouch && !isEq) {
        _dragState.longPressTimer = setTimeout(() => {
          _dragState.longPressTimer = null;
          if (_dragState.pending === pd && !_dragState.active) {
            activateDrag(pd, pd.curX, pd.curY);
          }
        }, TOUCH_LONG_PRESS_MS);
      }
    }, true);

    // Chặn cuộn trang CHỈ khi chế độ kéo thả bằng cảm ứng đã kích hoạt sau Long Press
    document.addEventListener('touchmove', (ev) => {
      if (_dragState.active && ev.cancelable) ev.preventDefault();
    }, { passive: false, capture: true });

    // PointerMove: Touch vuốt > 8px trước khi đủ 260ms sẽ hủy drag để cuộn mượt; Mouse > 8px kéo ngay
    document.addEventListener('pointermove', (ev) => {
      const pd = _dragState.pending;
      if (!pd || ev.pointerId !== pd.pointerId) return;
      pd.curX = ev.clientX;
      pd.curY = ev.clientY;

      if (!_dragState.active) {
        const dist = Math.hypot(ev.clientX - pd.startX, ev.clientY - pd.startY);
        if (pd.isTouch) {
          if (dist > DRAG_THRESHOLD_PX) {
            // Người dùng đang vuốt cuộn danh sách -> hủy pending drag ngay để trình duyệt cuộn mượt phần cứng
            cancelLongPressTimer();
            _dragState.pending = null;
          }
          return;
        }
        if (dist <= DRAG_THRESHOLD_PX) return;
        if (pd.isEq) return; // Ô trang bị dùng click/double-click để chọn/tháo
        activateDrag(pd, ev.clientX, ev.clientY);
      }

      if (ev.cancelable) ev.preventDefault();
      _dragState.lastClientX = ev.clientX;
      _dragState.lastClientY = ev.clientY;

      // Gom cập nhật ghost & elementFromPoint vào requestAnimationFrame (tối đa 1 lần/frame)
      if (!_dragState.rafId) {
        _dragState.rafId = requestAnimationFrame(() => {
          _dragState.rafId = 0;
          const activePd = _dragState.pending;
          if (!_dragState.active || !activePd) return;
          updateDragHoverTarget(activePd, _dragState.lastClientX, _dragState.lastClientY);
        });
      }
    }, true);

    const finishPointer = (ev, cancelled) => {
      const pd = _dragState.pending;
      if (!pd || ev.pointerId !== pd.pointerId) return;

      const wasDrag = _dragState.active;
      const sx = ev.clientX;
      const sy = ev.clientY;
      cleanupDrag();

      if (cancelled) return;

      if (wasDrag) {
        KNG._justDraggedUntil = nowMs() + 220;
        handleCompletedDrop(pd, sx, sy);
        return;
      }

      // Không phải kéo (di chuyển <= 8px) -> xử lý Nhấn đơn vs Nhấn đúp (<= 300ms)
      if (pd.isHb || !isModalOpen()) return;
      const body = getModalBody();
      if (!body) return;

      const tapKey = `${pd.src}|${pd.slotKey || pd.id}`;
      const now = nowMs();
      const isDoubleTap = (_lastTap.key === tapKey && (now - _lastTap.time) <= DOUBLE_TAP_MS);

      if (isDoubleTap) {
        _lastTap = { key: null, time: 0 };
        const ctx = detectModalContext(body);
        if (pd.isEq) {
          executeUnequip(pd.slotKey);
          return;
        }
        if (pd.kind === 'item' && ctx.hasTarget && ctx.targetInv) {
          // Nhấn đúp chuẩn ARK: chuyển cả stack (hoặc 1 cái nếu giữ Shift)
          executeTransfer(
            { src: pd.src, id: pd.id, kind: 'item', qty: pd.rawQty, chunkIdx: pd.chunkIdx },
            ev.shiftKey ? 1 : 'all',
            ctx
          );
          return;
        }
        // Không có kho đối diện -> Trang bị / Dùng nhanh
        executeUseOrEat({ src: pd.src, token: pd.token, id: pd.id, kind: pd.kind, qty: pd.rawQty, chunkIdx: pd.chunkIdx, slotKey: pd.slotKey }, ctx, false);
        return;
      }

      // Nhấn đơn: bấm lại chính ô đang chọn -> thu gọn inspector; chọn ô mới -> mở inspector
      const tappedKey = pd.isEq ? pd.slotKey : (pd.slotKey || pd.id);
      const sameAsSelected = !!(_selected && _selected.src === pd.src && (_selected.slotKey || _selected.id) === tappedKey);
      if (sameAsSelected) {
        _lastTap = { key: null, time: 0 };
        _selected = null;
        _inspectorCollapsed = true;
        body.querySelectorAll('.v194-selected, .ark-item-cell.sel, .ark-item-cell.selected').forEach(el => {
          el.classList.remove('v194-selected', 'sel', 'selected');
        });
        renderInspectorPanel(body, detectModalContext(body));
        return;
      }
      _lastTap = { key: tapKey, time: now };
      selectCellElement(pd.srcEl, body);
    };

    document.addEventListener('pointerup', (ev) => finishPointer(ev, false), true);
    document.addEventListener('pointercancel', (ev) => finishPointer(ev, true), true);

    // Phím tắt PC chuẩn ARK khi đang mở kho đồ: T (Chuyển), O (Vứt), E (Dùng / Cho ăn / Trang bị)
    root.addEventListener('keydown', (ev) => {
      if (!isModalOpen() || isTextInputTarget(ev.target)) return;
      const body = getModalBody();
      if (!isInventoryModalDom(body)) return;

      const code = ev.code;
      if (code !== 'KeyT' && code !== 'KeyO' && code !== 'KeyE') return;

      // Ưu tiên ô đang trỏ chuột trên PC, fallback về ô đang chọn
      const targetItem = _hovered || _selected;
      if (!targetItem) return;

      const ctx = detectModalContext(body);
      if (code === 'KeyT') {
        if (!ctx.hasTarget || !ctx.targetInv) return;
        if (targetItem.kind !== 'item') return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
        executeTransfer(targetItem, ev.shiftKey ? 1 : 'all', ctx);
      } else if (code === 'KeyO') {
        if (targetItem.kind !== 'item') return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
        executeDropItem(targetItem, ev.shiftKey ? 1 : 'all', ctx);
      } else if (code === 'KeyE') {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        executeUseOrEat(targetItem, ctx, false);
      }
    }, true);
  }

  // ==========================================================================
  // 9. HOOK KHÔNG XÂM LẤN VÀO ARK HUD OVERHAUL & VÒNG LẶP PIXELFX
  //    (KHÔNG sửa js/game.js, KHÔNG bọc KNG.Render.render())
  // ==========================================================================
  function hookArkHudOverhaul() {
    const HUD = KNG.ArkHudOverhaul || root.KNHD_ARK_OVERHAUL_V151;
    if (!HUD || HUD._v194Hooked) return;

    // 1. Bắt state & tùy chọn bảng trái
    if (typeof HUD.renderArkLeftPane === 'function') {
      const origLeft = HUD.renderArkLeftPane;
      HUD.renderArkLeftPane = function v194LeftPane(opts) {
        if (opts && opts.state) _liveState = opts.state;
        _lastLeftOpts = opts ? Object.assign({}, opts) : null;
        return origLeft.apply(this, arguments);
      };
    }

    // 2. Bắt state & petObj ở bảng giữa
    if (typeof HUD.renderArkCenterHeroPane === 'function') {
      const origCenter = HUD.renderArkCenterHeroPane;
      HUD.renderArkCenterHeroPane = function v194CenterPane(state, petTabMode, petObj) {
        if (state) _liveState = state;
        if (petObj) _activePetRef = petObj;
        return origCenter.apply(this, arguments);
      };
    }

    // 3. Bắt pet & spec ở bảng chỉ số thú
    if (typeof HUD.renderArkPetLiveStatsHtml === 'function') {
      const origPetStats = HUD.renderArkPetLiveStatsHtml;
      HUD.renderArkPetLiveStatsHtml = function v194PetStats(pet, spec, opts) {
        if (pet) _activePetRef = pet;
        if (spec) _activePetSpec = spec;
        return origPetStats.apply(this, arguments);
      };
    }

    // 4. Tiếp quản ArkPointerDrag.init để lấy handlers (onDropHotbar, onDropZone) và tắt kéo 7px cũ
    if (HUD.ArkPointerDrag && typeof HUD.ArkPointerDrag.init === 'function') {
      HUD.ArkPointerDrag._bound = true; // Ngăn kéo 7px cũ tự gắn listener trùng
      HUD.ArkPointerDrag.init = function v194DragInit(handlers) {
        _capturedDropHandlers = handlers || {};
        HUD.ArkPointerDrag.handlers = _capturedDropHandlers;
      };
    }

    HUD._v194Hooked = true;
  }

  function hookPixelFxUpdateLoop() {
    const pfx = KNG.PixelFxVFX || root.PixelFxVFX;
    if (!pfx || typeof pfx.update !== 'function' || pfx._v194Hooked) return;
    const origUpdate = pfx.update;
    pfx.update = function v194StateSniff(dt, state) {
      if (state) _liveState = state;
      return origUpdate.apply(this, arguments);
    };
    pfx._v194Hooked = true;
  }

  function installModalObserver() {
    if (typeof document === 'undefined' || _modalObserver) return;
    const body = getModalBody();
    if (!body) return;

    _modalObserver = new MutationObserver(() => {
      if (_isUpgradingDom || !isModalOpen()) return;
      if (isInventoryModalDom(body)) {
        upgradeModalDom(body);
      } else {
        _selected = null;
        _hovered = null;
      }
    });
    _modalObserver.observe(body, { childList: true });

    // Đồng bộ cân nặng live & đồng hồ spoil theo nhịp 600ms (dirty-check) khi modal mở
    if (!_syncTimer) {
      _syncTimer = setInterval(() => {
        if (isModalOpen()) syncAllLiveWeights();
      }, LIVE_SYNC_INTERVAL_MS);
    }
  }

  // ==========================================================================
  // 10. CSS GIAO DIỆN ARK INVENTORY UX v1.9.4
  // ==========================================================================
  function injectStyles() {
    if (_stylesInjected || typeof document === 'undefined') return;
    _stylesInjected = true;
    const css = document.createElement('style');
    css.id = 'ark-inventory-ux-v194-css';
    css.textContent = `
      .ark-item-cell.v194-selected {
        border-color: #3df4ff !important;
        box-shadow: 0 0 0 2px rgba(61, 244, 255, 0.45), 0 0 12px rgba(61, 244, 255, 0.55) !important;
        background: linear-gradient(180deg, rgba(28, 66, 94, 0.92), rgba(16, 36, 56, 0.96)) !important;
      }
      .ark-item-cell.v194-dragging-src {
        opacity: 0.35 !important;
        transform: scale(0.95);
      }
      .ark-item-cell.v194-drop-merge {
        border-color: #4eff92 !important;
        box-shadow: 0 0 10px rgba(78, 255, 146, 0.75) !important;
        background: rgba(24, 78, 46, 0.85) !important;
      }
      .ark-item-cell.v194-drop-swap {
        border-color: #ffd35c !important;
        box-shadow: 0 0 10px rgba(255, 211, 92, 0.75) !important;
        background: rgba(82, 64, 22, 0.85) !important;
      }
      .ark-item-cell.v194-drop-empty {
        border-color: #3df4ff !important;
        background: rgba(28, 72, 92, 0.45) !important;
      }
      [data-drop-zone].is-drag-over {
        border-color: #3df4ff !important;
        box-shadow: inset 0 0 14px rgba(61, 244, 255, 0.32), 0 0 10px rgba(61, 244, 255, 0.35) !important;
      }
      .ark-item-grid, .ark-split-grid, #modal-content {
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
      }
      [data-v194-cell] {
        touch-action: pan-x pan-y;
        user-select: none;
        -webkit-user-select: none;
      }
      .v194-hb-pin {
        position: absolute;
        top: 1px;
        right: 2px;
        font-size: 9px;
        line-height: 1;
        pointer-events: none;
        z-index: 4;
      }
      .ark-item-cell.is-hb-pinned {
        border-color: rgba(255, 211, 92, 0.72);
      }
      .v194-btn-pinned {
        opacity: 0.55;
        border-style: dashed !important;
      }
      #v194-drag-ghost {
        position: fixed;
        top: 0;
        left: 0;
        width: 52px;
        height: 52px;
        display: none;
        align-items: center;
        justify-content: center;
        background: rgba(14, 24, 38, 0.88);
        border: 2px solid #3df4ff;
        border-radius: 8px;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.65), 0 0 14px rgba(61, 244, 255, 0.55);
        pointer-events: none;
        z-index: 99999;
        opacity: 0.9;
        will-change: transform;
      }
      #v194-drag-ghost .v194-dg-qt {
        position: absolute;
        right: 3px;
        bottom: 1px;
        font-size: 10px;
        font-weight: 900;
        color: #ffe8a3;
        text-shadow: 1px 1px 2px #000;
      }
      .v194-inspector {
        position: relative;
        margin-top: 8px;
        padding: 8px 10px;
        background: linear-gradient(180deg, rgba(13, 21, 35, 0.96), rgba(9, 14, 24, 0.98));
        border: 1.5px solid #3b5578;
        border-radius: 7px;
        color: #e4eefc;
        font-size: 11px;
        box-shadow: inset 0 1px 0 rgba(120, 210, 255, 0.14);
      }
      .v194-inspector.is-collapsed {
        display: none !important;
      }
      @media (max-width: 960px), (max-height: 580px), (pointer: coarse) {
        .v194-inspector.is-empty {
          display: none !important;
        }
      }
      .v194-ins-close {
        position: absolute;
        top: 6px;
        right: 6px;
        min-width: 30px;
        min-height: 30px;
        border-radius: 6px;
        border: 1px solid rgba(248, 113, 113, 0.55);
        background: rgba(127, 29, 29, 0.72);
        color: #ffe4e6;
        font-weight: 900;
        font-size: 13px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        touch-action: manipulation;
        z-index: 3;
      }
      .v194-ins-close:active {
        transform: scale(0.94);
        background: rgba(185, 28, 28, 0.9);
      }
      .v194-ins-empty {
        color: #9ab2d1;
        font-size: 10.5px;
        text-align: center;
        padding: 3px 0;
      }
      .v194-ins-top {
        display: flex;
        gap: 10px;
        align-items: flex-start;
      }
      .v194-ins-icon {
        flex: 0 0 44px;
        width: 44px;
        height: 44px;
        border-radius: 6px;
        border: 1.5px solid #6b7f9e;
        background: rgba(20, 30, 48, 0.9);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .v194-ins-meta {
        flex: 1;
        min-width: 0;
      }
      .v194-ins-title-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        margin-bottom: 3px;
        padding-right: 36px;
      }
      .v194-ins-name {
        font-size: 12.5px;
      }
      .v194-rar-pill, .v194-src-pill {
        font-size: 9.5px;
        font-weight: 800;
        padding: 1px 5px;
        border-radius: 4px;
        border: 1px solid rgba(255, 255, 255, 0.28);
        background: rgba(255, 255, 255, 0.06);
      }
      .v194-src-pill.is-player { color: #7ef2ff; border-color: rgba(126, 242, 255, 0.45); }
      .v194-src-pill.is-target { color: #ffd978; border-color: rgba(255, 217, 120, 0.45); }
      .v194-src-pill.is-equip { color: #7cffb2; border-color: rgba(124, 255, 178, 0.45); }
      .v194-cat-txt {
        color: #8ea6c4;
        font-size: 10px;
      }
      .v194-ins-sub-row {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 8px;
        font-size: 10.5px;
        color: #cfe0f7;
        margin-bottom: 3px;
      }
      .v194-wt-red {
        color: #6ef09a;
        font-weight: 800;
      }
      .v194-spoil-pill {
        color: #93b0cf;
        font-weight: 700;
      }
      .v194-spoil-pill.is-perishable {
        color: #ffb866;
      }
      .v194-ins-desc {
        color: #a9bfd9;
        font-size: 10.5px;
        line-height: 1.35;
        margin-bottom: 4px;
      }
      .v194-ins-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-bottom: 4px;
      }
      .v194-stat-chip {
        background: rgba(45, 72, 108, 0.52);
        border: 1px solid rgba(98, 152, 212, 0.35);
        border-radius: 4px;
        padding: 1px 6px;
        font-size: 10px;
        color: #e9f4ff;
        font-weight: 700;
      }
      .v194-ins-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-top: 6px;
        padding-top: 6px;
        border-top: 1px solid rgba(90, 120, 160, 0.32);
      }
      .v194-act-btn {
        font-size: 10.5px !important;
        padding: 4px 8px !important;
      }
      #v194-toast-host {
        position: fixed;
        top: 56px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 100000;
        display: flex;
        flex-direction: column;
        gap: 5px;
        pointer-events: none;
      }
      .v194-toast {
        padding: 6px 12px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 700;
        background: rgba(12, 20, 34, 0.95);
        border: 1px solid #3df4ff;
        color: #eef6ff;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
        transition: opacity 0.2s ease;
      }
      .v194-toast-good { border-color: #5be068; color: #c7ffd0; }
      .v194-toast-bad { border-color: #ff6262; color: #ffd0d0; }
      .v194-toast.is-out { opacity: 0; }
    `;
    document.head.appendChild(css);
  }

  // ==========================================================================
  // 11. KHỞI ĐỘNG & XUẤT API CÔNG KHAI
  // ==========================================================================
  // ==========================================================================
  // 10B. GIẢM TẢI RENDER NỀN KHI MỞ MODAL (~4 FPS, BỎ QUA MINIMAP, 60 FPS NGAY KHI ĐÓNG)
  // ==========================================================================
  function isNonWorldmapModalOpen() {
    if (typeof document === 'undefined') return false;
    const ov = document.getElementById('modal-overlay');
    if (!ov || ov.classList.contains('hidden')) return false;
    const wm = ov.querySelector('#worldmap-canvas');
    if (wm && !wm.classList.contains('hidden')) return false;
    return true;
  }

  function hookModalRenderThrottle() {
    const R = KNG.Render;
    if (!R || R._v198ModalThrottle) return;
    R._v198ModalThrottle = true;

    let lastModalRenderAt = 0;
    let wasThrottled = false;

    if (typeof R.render === 'function') {
      const origRender = R.render;
      R.render = function () {
        if (isNonWorldmapModalOpen()) {
          const t = nowMs();
          if (wasThrottled && (t - lastModalRenderAt) < MODAL_RENDER_THROTTLE_MS) {
            return;
          }
          wasThrottled = true;
          lastModalRenderAt = t;
          return origRender.apply(this, arguments);
        }
        if (wasThrottled) {
          wasThrottled = false;
          lastModalRenderAt = 0;
        }
        return origRender.apply(this, arguments);
      };
    }

    if (typeof R.renderMinimap === 'function') {
      const origMinimap = R.renderMinimap;
      R.renderMinimap = function () {
        if (isNonWorldmapModalOpen()) return;
        return origMinimap.apply(this, arguments);
      };
    }
  }

  function installAll() {
    injectStyles();
    hookModalRenderThrottle();
    hookArkHudOverhaul();
    hookPixelFxUpdateLoop();
    bindGlobalInteractionListeners();
    installModalObserver();
  }

  function boot() {
    installAll();
    // Retry nhẹ 2 lần để chắc chắn bắt được khi các script nạp sau/async
    let tries = 0;
    const iv = setInterval(() => {
      tries++;
      installAll();
      if (tries >= 8) clearInterval(iv);
    }, 350);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  } else {
    boot();
  }

  KNG.ArkInventoryUXv194 = {
    version: VERSION,
    _installed: true,
    DRAG_THRESHOLD_PX,
    DOUBLE_TAP_MS,
    upgradeModalDom,
    syncAllLiveWeights,
    splitStackLocal,
    mergeStacksLocal,
    clearContainerLayout,
    getSelected: () => _selected,
    getHovered: () => _hovered
  };
})(typeof window !== 'undefined' ? window : globalThis);