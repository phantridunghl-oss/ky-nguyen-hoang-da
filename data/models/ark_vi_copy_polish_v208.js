/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — VIETNAMESE COPY & TOOLTIP POLISH v2.0.8
 * File: data/models/ark_vi_copy_polish_v208.js
 * ============================================================================
 * Module độc lập siêu nhẹ (KHÔNG sửa js/game.js, KHÔNG dùng setInterval,
 * KHÔNG tạo vòng lặp requestAnimationFrame chạy liên tục).
 * Nạp SAU: data/zones.js, ark_camp_buildings_balance_v199.js,
 *          ark_inventory_ux_v194.js, ark_world_manager_v200.js.
 *
 * 2 lớp chuẩn hóa tiếng Việt tự nhiên, ngắn gọn, dễ hiểu:
 *  1. Khi khởi động: cập nhật mô tả KNG.CAMP_BUILDINGS (Imprint → Độ Gắn Kết,
 *     Cryopod → Nang Đông Lạnh, EMP → Xung Điện EMP) và chuẩn hóa tooltip HUD
 *     (#btn-attack, #btn-interact, #btn-dash, #btn-skill-q, #btn-open-hero,
 *     #hud-elev, #btn-settings, #btn-whistle-mini).
 *  2. 1 MutationObserver duy nhất (debounce 1-shot requestAnimationFrame) chỉ
 *     thay thế trên text node (tuyệt đối không đụng innerHTML / sự kiện onclick)
 *     cho Modal, Túi Đồ, Thông báo & Màn Hình Chọn Thế Giới.
 * ============================================================================
 */
(function initArkViCopyPolishV208(root) {
  'use strict';

  var VERSION = '2.0.8';
  var KNG = (root && (root.KNG = root.KNG || {})) || {};

  if (typeof window !== 'undefined' && window.__KNG_VI_COPY_POLISH_V208_INSTALLED__) {
    return;
  }
  if (typeof window !== 'undefined') {
    window.__KNG_VI_COPY_POLISH_V208_INSTALLED__ = true;
  }

  // ==========================================================================
  // 1. TỪ ĐIỂN CHUẨN HÓA CÔNG TRÌNH DOANH TRẠI & TOOLTIP HUD
  // ==========================================================================
  var CAMP_BUILDING_DESCS_VI = {
    tent: 'Hồi máu và thể lực cho chủ cùng toàn bộ thú tại Doanh Trại (7.5→30/giây), kèm hiệu ứng Nghỉ Ngơi (+5%→+20% EXP khi ra trận).',
    workbench: 'Tăng tốc chế tạo thủ công (+15%/cấp) và hoàn trả nguyên liệu thừa (2%→20%).',
    forge: 'Tăng tốc nung quặng, hợp kim tại Lò Nung (+15%/cấp), thưởng tỉ lệ cường hóa +10..+15 (+2%/cấp) và rèn ra trang bị hiếm (+3%/cấp).',
    alchemy_table: 'Tăng tốc pha thuốc hồi máu, thuốc mê, đạn mê và Kibble (+15%/cấp).',
    vault: 'Mở rộng sức chứa kho đồ (200→2.000 vật phẩm) và bảo quản đồ ăn, trứng lâu hỏng gấp 10 lần.',
    incubator: 'Ấp cùng lúc 1→5 trứng (gộp chung với Lò Ấp Sinh Học) và rút ngắn thời gian ấp xuống còn 18 giây→4 giây.',
    bio_hatchery: 'Nơi duy nhất ấp trứng, bơm Tinh Chất Đột Biến (2%→15%) & nuôi thú non lớn 3/5/8 phút theo cỡ (2/3/4 đợt chăm sóc đạt 100% Độ Gắn Kết).',
    cryo_depot: 'Chứa 15→60 thú; thú trong kho tự hồi máu, nhận 15→150 EXP/phút và giảm tới 40% chi phí chế Nang Đông Lạnh.',
    mecha_foundry: 'Sửa nhanh Thú Cơ Khí 40%→100% máu/thể lực (Hồi 44s→10s), rèn Xung Điện EMP và cộng thụ động +2%/cấp Giáp & Sát thương khi xuất chiến.',
    beacon_tower: 'Quét 3→12 mục tiêu hiếm (từ Lv.280 xuống Lv.150, hiện khoảng cách) và dịch chuyển 2 chiều giữa 30 khu (Hồi 30s→0s).'
  };

  var HUD_TOOLTIPS_VI = {
    'btn-attack': 'Đánh, bắn hoặc khai thác (kéo để ngắm hướng)',
    'btn-interact': 'Tương tác hoặc lên/xuống thú (nhấn giữ để mở kho thú)',
    'btn-dash': 'Chạm để lướt né, nhấn giữ để ngồi ẩn nấp',
    'btn-skill-q': 'Kích hoạt kỹ năng đặc trưng của tướng',
    'btn-open-hero': 'Xem chỉ số nhân vật hoặc đổi tướng tại Doanh Trại',
    'hud-elev': 'Độ cao tầng địa hình hiện tại',
    'btn-settings': 'Mở bảng Cài đặt và Quản lý thế giới',
    'btn-whistle-mini': 'Mở Còi Chỉ Huy điều khiển đàn thú'
  };

  var SKIP_TAGS = {
    SCRIPT: true,
    STYLE: true,
    TEXTAREA: true,
    INPUT: true,
    CODE: true,
    PRE: true,
    NOSCRIPT: true
  };

  var _processedTextMap = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  var _observer = null;
  var _rafId = 0;
  var _pendingNodes = typeof Set !== 'undefined' ? new Set() : null;

  function isCoarseTouch() {
    try {
      if (typeof document !== 'undefined' && document.body && document.body.classList.contains('force-touch')) {
        return true;
      }
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        return window.matchMedia('(pointer: coarse)').matches;
      }
    } catch (_err) {}
    return false;
  }

  // ==========================================================================
  // 2. HÀM CHUẨN HÓA CHUỖI THUẦN VIỆT (AN TOÀN, KHÔNG ĐỤNG HTML/SỐ LIỆU)
  // ==========================================================================
  function polishVietnameseText(raw, touchMode) {
    if (typeof raw !== 'string' || !raw) return raw;
    var s = raw;

    // 1. Xóa tag dev "ARK Inventory UX v1.9.4 — " -> "Mẹo: "
    if (s.indexOf('ARK Inventory UX') !== -1) {
      s = s.replace(/ARK Inventory UX(?:\s+v[\d.]+)?\s*[—–-]\s*/g, 'Mẹo: ');
      s = s.replace(/ARK Inventory UX(?:\s+v[\d.]+)?/g, 'Mẹo');
    }

    // 2. Stack -> Ô / Xếp chồng (phân biệt cảm ứng vs PC cho nút chuyển cả ô)
    if (s.indexOf('stack') !== -1 || s.indexOf('Stack') !== -1) {
      s = s.replace(/Chuyển cả stack\s*\(T\)/g, touchMode ? 'Chuyển cả ô' : 'Chuyển hết ô (T)');
      s = s.replace(/Chuyển cả stack/g, 'Chuyển cả ô');
      s = s.replace(/Stack tối đa/g, 'Xếp chồng tối đa');
      s = s.replace(/gộp stack/g, 'gộp ô');
      s = s.replace(/Gộp stack/g, 'Gộp ô');
      s = s.replace(/chia stack/g, 'tách ô');
      s = s.replace(/Chia stack/g, 'Tách ô');
      s = s.replace(/Cả stack/g, 'Cả ô');
      s = s.replace(/cả stack/g, 'cả ô');
    }

    // 3. Torpor & Kháng Choáng
    if (s.indexOf('Torpor') !== -1) {
      s = s.replace(/Độ Choáng\s*\(Torpor\)/g, 'Gây Mê (Choáng)');
      s = s.replace(/\bTorpor\b/g, 'Gây Mê (Choáng)');
    }
    if (s.indexOf('(Bền ') !== -1) {
      s = s.replace(/\(Bền /g, '(Kháng Choáng ');
    }

    // 4. Thuật ngữ thuần hóa & cơ khí
    if (s.indexOf('Imprint') !== -1) {
      s = s.replace(/\bImprint\b/g, 'Độ Gắn Kết');
    }
    if (s.indexOf('Cryopod') !== -1) {
      s = s.replace(/\bCryopod\b/g, 'Nang Đông Lạnh');
    }

    // 5. Hồi chiêu / hồi dịch chuyển: "CD 30s" -> "Hồi 30s"
    if (s.indexOf('CD ') !== -1) {
      s = s.replace(/\bCD\s+(?=\d)/g, 'Hồi ');
    }

    // 6. Màn hình chọn thế giới & chế độ chơi
    if (s.indexOf('HOST') !== -1) {
      s = s.replace(/\bHOST\b/g, 'CHỦ PHÒNG');
    }
    if (s.indexOf('JOIN') !== -1) {
      s = s.replace(/\bJOIN\b/g, 'THAM GIA');
    }
    if (s.indexOf('P2P') !== -1) {
      s = s.replace(/\bP2P\b/g, 'Trực Tiếp');
    }
    if (s.indexOf('Hardcore') !== -1) {
      s = s.replace(/\bHardcore\b/g, 'Thử Thách');
    }
    if (s.indexOf('Preset') !== -1) {
      s = s.replace(/\bPreset\b/g, 'Chế Độ');
    }

    // 7. Nút cất nhanh nguyên liệu
    if (s.indexOf('Đổ NL') !== -1) {
      s = s.replace(/Đổ NL/g, 'Cất Nguyên Liệu');
    }

    return s;
  }

  // ==========================================================================
  // 3. CẬP NHẬT DỮ LIỆU CÔNG TRÌNH & TOOLTIP HUD KHI KHỞI ĐỘNG
  // ==========================================================================
  function polishCampBuildingDescs() {
    if (!Array.isArray(KNG.CAMP_BUILDINGS)) return 0;
    var count = 0;
    for (var i = 0; i < KNG.CAMP_BUILDINGS.length; i++) {
      var b = KNG.CAMP_BUILDINGS[i];
      if (!b || !b.id) continue;
      if (CAMP_BUILDING_DESCS_VI[b.id]) {
        if (b.desc !== CAMP_BUILDING_DESCS_VI[b.id]) {
          b.desc = CAMP_BUILDING_DESCS_VI[b.id];
        }
        count++;
      } else if (typeof b.desc === 'string') {
        b.desc = polishVietnameseText(b.desc, false);
        count++;
      }
    }
    return count;
  }

  function polishHudTooltips() {
    if (typeof document === 'undefined') return 0;
    var touch = isCoarseTouch();
    var pcKeys = { 'btn-skill-q': ' (Q)', 'btn-open-hero': ' (C)' };
    var ids = Object.keys(HUD_TOOLTIPS_VI);
    var updated = 0;
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el) continue;
      var nextTitle = HUD_TOOLTIPS_VI[ids[i]] + (!touch && pcKeys[ids[i]] ? pcKeys[ids[i]] : '');
      if (el.getAttribute('title') !== nextTitle) {
        el.setAttribute('title', nextTitle);
        updated++;
      }
    }
    return updated;
  }

  // ==========================================================================
  // 4. DUYỆT TEXT NODE AN TOÀN (KHÔNG ĐỤNG innerHTML, KHÔNG MẤT SỰ KIỆN CLICK)
  // ==========================================================================
  function polishTextNode(node, touchMode) {
    if (!node || node.nodeType !== 3) return false;
    var cur = node.nodeValue;
    if (!cur || !cur.trim()) return false;
    if (_processedTextMap && _processedTextMap.get(node) === cur) return false;

    var parent = node.parentNode;
    if (parent && parent.nodeType === 1 && SKIP_TAGS[parent.tagName]) {
      if (_processedTextMap) _processedTextMap.set(node, cur);
      return false;
    }

    var next = polishVietnameseText(cur, touchMode);

    // Xử lý riêng trường hợp <b>ARK Inventory UX v1.9.4</b> — ... tách thành 2 text node kề nhau
    if (next.indexOf(' — ') === 0 && node.previousSibling && node.previousSibling.nodeType === 1) {
      var prevTxt = (node.previousSibling.textContent || '').trim();
      if (prevTxt === 'Mẹo') {
        next = ': ' + next.slice(3);
      }
    }

    if (next !== cur) {
      node.nodeValue = next;
      if (_processedTextMap) _processedTextMap.set(node, next);
      return true;
    }

    if (_processedTextMap) _processedTextMap.set(node, cur);
    return false;
  }

  function polishSubtreeTextNodes(container) {
    if (typeof document === 'undefined' || !container) return 0;
    var touchMode = isCoarseTouch();
    var changed = 0;

    if (container.nodeType === 3) {
      return polishTextNode(container, touchMode) ? 1 : 0;
    }
    if (container.nodeType !== 1 || SKIP_TAGS[container.tagName]) return 0;

    if (typeof document.createTreeWalker === 'function') {
      var walker = document.createTreeWalker(container, 4 /* NodeFilter.SHOW_TEXT */, null, false);
      var n;
      while ((n = walker.nextNode())) {
        if (polishTextNode(n, touchMode)) changed++;
      }
      return changed;
    }

    // Fallback đệ quy nhẹ nếu môi trường không hỗ trợ TreeWalker
    var stack = [container];
    while (stack.length) {
      var cur = stack.pop();
      if (!cur) continue;
      if (cur.nodeType === 3) {
        if (polishTextNode(cur, touchMode)) changed++;
      } else if (cur.nodeType === 1 && !SKIP_TAGS[cur.tagName]) {
        var children = cur.childNodes;
        for (var i = children.length - 1; i >= 0; i--) {
          stack.push(children[i]);
        }
      }
    }
    return changed;
  }

  function getRelevantTargetRoots() {
    if (typeof document === 'undefined') return [];
    var ids = ['modal-overlay', 'v200-world-overlay', 'v200-world-hud-badge', 'toast-container'];
    var out = [];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) out.push(el);
    }
    return out;
  }

  function isInsideRelevantRegion(node) {
    var cur = node && node.nodeType === 3 ? node.parentNode : node;
    while (cur && cur.nodeType === 1) {
      var id = cur.id;
      if (
        id === 'modal-overlay' ||
        id === 'v200-world-overlay' ||
        id === 'v200-world-hud-badge' ||
        id === 'toast-container' ||
        id === 'v200-toast-host'
      ) {
        return true;
      }
      cur = cur.parentNode;
    }
    return false;
  }

  // ==========================================================================
  // 5. 1 MUTATIONOBSERVER DUY NHẤT (DEBOUNCE 1-SHOT requestAnimationFrame)
  // ==========================================================================
  function flushPendingNodes() {
    _rafId = 0;
    if (!_pendingNodes || !_pendingNodes.size) return;
    var nodes = Array.from(_pendingNodes);
    _pendingNodes.clear();
    for (var i = 0; i < nodes.length; i++) {
      var target = nodes[i];
      if (target && target.isConnected !== false) {
        polishSubtreeTextNodes(target);
      }
    }
  }

  function schedulePolishFlush() {
    if (_rafId) return;
    var raf = (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function')
      ? window.requestAnimationFrame
      : function (fn) { return setTimeout(fn, 16); };
    _rafId = raf(flushPendingNodes);
  }

  function installCopyObserver() {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined' || _observer) {
      return;
    }
    if (!document.body) return;

    _observer = new MutationObserver(function onCopyMutation(mutations) {
      var queued = false;
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        if (m.type === 'characterData') {
          if (m.target && isInsideRelevantRegion(m.target)) {
            if (_pendingNodes) _pendingNodes.add(m.target);
            queued = true;
          }
          continue;
        }
        if (m.type === 'childList' && m.addedNodes && m.addedNodes.length) {
          for (var j = 0; j < m.addedNodes.length; j++) {
            var added = m.addedNodes[j];
            if (!added) continue;
            if (added.nodeType === 1 && (
              added.id === 'v200-world-overlay' ||
              added.id === 'v200-world-hud-badge' ||
              added.id === 'modal-overlay' ||
              isInsideRelevantRegion(added)
            )) {
              if (_pendingNodes) _pendingNodes.add(added);
              queued = true;
            } else if (added.nodeType === 3 && isInsideRelevantRegion(added)) {
              if (_pendingNodes) _pendingNodes.add(added);
              queued = true;
            }
          }
        }
      }
      if (queued) schedulePolishFlush();
    });

    _observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  // ==========================================================================
  // 6. KHỞI CHẠY & API CÔNG KHAI
  // ==========================================================================
  function installAll() {
    polishCampBuildingDescs();
    polishHudTooltips();
    var roots = getRelevantTargetRoots();
    for (var i = 0; i < roots.length; i++) {
      polishSubtreeTextNodes(roots[i]);
    }
    installCopyObserver();
  }

  installAll();

  if (typeof document !== 'undefined' && document.addEventListener) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', installAll, { once: true });
    } else {
      setTimeout(installAll, 0);
    }
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('load', installAll, { once: true });
  }

  KNG.ViCopyPolishV208 = {
    version: VERSION,
    campBuildingDescs: CAMP_BUILDING_DESCS_VI,
    hudTooltips: HUD_TOOLTIPS_VI,
    polishText: polishVietnameseText,
    polishSubtree: polishSubtreeTextNodes,
    reapply: installAll
  };
  if (root) {
    root.ArkViCopyPolishV208 = KNG.ViCopyPolishV208;
  }
})(typeof window !== 'undefined' ? window : globalThis);