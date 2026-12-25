/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — MOBILE-FIRST UI & TOUCH POLISH v2.0.6
 * File: data/models/ark_mobile_ui_polish_v206.js
 * ============================================================================
 * Module độc lập (KHÔNG sửa js/game.js, KHÔNG tạo vòng lặp requestAnimationFrame).
 * Nạp SAU: style.css, ark_inventory_ux_v194.js, ark_world_manager_v200.js.
 *
 * 4 nhóm tối ưu Mobile-First (cả màn hình ngang lẫn dọc):
 *  1. Đưa #v200-world-hud-badge lên cạnh trên gọn gàng, không bao giờ đè Hotbar;
 *     tự động ẩn khi #modal-overlay đang mở.
 *  2. Sắp xếp lại cụm nút chiến đấu cảm ứng góc phải dưới thành 2 vành bán nguyệt
 *     thoáng (gap >= 10px, hỗ trợ safe-area-inset tai thỏ/vuốt), tách gọn cụm
 *     .util-stack / .mount-controls phía trên, khóa touch-action: none chống zoom.
 *  3. Sửa triệt để đè chữ & cắt chữ trong bảng Chỉ Số (.ark-stat-row), tách
 *     .v190-rider-tag thành badge phụ gọn phía dưới, phóng to nút cộng điểm (+).
 *  4. Tối ưu Modal Túi đồ / Chế tạo / Kho Thú trên điện thoại ngang (max-height: 540px):
 *     mỗi cột .ark-col tự cuộn độc lập, thu gọn gợi ý chạm Inspector trên cảm ứng
 *     và phóng to nút đóng ✕ (38px × 38px) dễ chạm.
 * ============================================================================
 */
(function initArkMobileUiPolishV206(root) {
  'use strict';

  var VERSION = '2.0.6';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__KNG_MOBILE_UI_POLISH_V206_INSTALLED__) return;
  window.__KNG_MOBILE_UI_POLISH_V206_INSTALLED__ = true;

  var KNG = (window.KNG = window.KNG || {});
  var STYLE_ID = 'ark-mobile-ui-polish-v206-style';
  var MOBILE_INSPECTOR_HINT = 'Chạm: Xem • Chạm đúp: Chuyển nhanh • Nhấn giữ: Kéo thả';

  var _modalAttrObserver = null;
  var _modalBodyObserver = null;
  var _debounceTimer = null;

  // ==========================================================================
  // 1. KIỂM TRA THIẾT BỊ CẢM ỨNG & TRẠNG THÁI MODAL
  // ==========================================================================
  function isCoarseTouchDevice() {
    try {
      if (document.body && document.body.classList.contains('force-touch')) return true;
      if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) {
        return true;
      }
      if ('ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)) {
        return window.innerWidth <= 1024;
      }
    } catch (_err) {}
    return false;
  }

  function isModalOpen() {
    var ov = document.getElementById('modal-overlay');
    if (!ov) return false;
    if (ov.classList.contains('hidden')) return false;
    if (ov.style && ov.style.display === 'none') return false;
    return true;
  }

  // ==========================================================================
  // 2. INJECT CSS MOBILE-FIRST ĐỘ ƯU TIÊN CAO
  // ==========================================================================
  var CSS_TEXT = [
    '/* === ARK MOBILE-FIRST UI POLISH v2.0.6 === */',

    /* 1. Đưa #v200-world-hud-badge lên cạnh trên gọn gàng, không bao giờ đè Hotbar */
    '#v200-world-hud-badge {',
    '  top: calc(40px + env(safe-area-inset-top, 0px)) !important;',
    '  bottom: auto !important;',
    '  left: 50% !important;',
    '  transform: translateX(-50%) !important;',
    '  font-size: 10px !important;',
    '  padding: 2px 9px !important;',
    '  line-height: 1.25 !important;',
    '  max-width: calc(100vw - 120px) !important;',
    '  overflow: hidden !important;',
    '  text-overflow: ellipsis !important;',
    '  transition: opacity 0.16s ease !important;',
    '}',
    'body.v206-modal-open #v200-world-hud-badge,',
    '#modal-overlay:not(.hidden) ~ #v200-world-hud-badge {',
    '  opacity: 0 !important;',
    '  pointer-events: none !important;',
    '}',

    /* 2. Cụm nút chiến đấu cảm ứng góc phải dưới: 2 vành bán nguyệt thoáng (gap >= 10px) */
    '#hud-bottom-right {',
    '  right: calc(8px + env(safe-area-inset-right, 0px)) !important;',
    '  bottom: calc(8px + env(safe-area-inset-bottom, 0px)) !important;',
    '  pointer-events: none;',
    '}',
    '#hud-bottom-right > * {',
    '  pointer-events: auto;',
    '}',
    '.action-arc,',
    '.action-arc.action-arc-minimal {',
    '  position: relative !important;',
    '  width: 214px !important;',
    '  height: 158px !important;',
    '  pointer-events: none;',
    '}',
    '.action-arc .arc-btn,',
    '.action-arc.action-arc-minimal .arc-btn,',
    '.util-stack .round-util-btn,',
    '.mount-controls .round-util-btn {',
    '  pointer-events: auto;',
    '  touch-action: none !important;',
    '  -webkit-tap-highlight-color: transparent !important;',
    '  user-select: none !important;',
    '  -webkit-user-select: none !important;',
    '}',

    /* Nút đánh chính (Main) */
    '.action-arc #btn-attack,',
    '.action-arc .arc-main,',
    '.action-arc.action-arc-minimal .arc-main {',
    '  width: 74px !important;',
    '  height: 74px !important;',
    '  right: 8px !important;',
    '  bottom: 8px !important;',
    '  z-index: 6 !important;',
    '}',

    /* Vành 1: Q / Đòn 2 thú cưỡi, Lướt/Ngồi, Tương tác E */
    '.action-arc .arc-q,',
    '.action-arc.action-arc-minimal .arc-q {',
    '  right: 94px !important;',
    '  bottom: 10px !important;',
    '  width: 50px !important;',
    '  height: 50px !important;',
    '  z-index: 5 !important;',
    '}',
    '.action-arc .arc-mount-atk2,',
    '.action-arc.action-arc-minimal .arc-mount-atk2 {',
    '  right: 94px !important;',
    '  bottom: 10px !important;',
    '  width: 50px !important;',
    '  height: 50px !important;',
    '  z-index: 5 !important;',
    '}',
    '.action-arc .arc-dash,',
    '.action-arc.action-arc-minimal .arc-dash {',
    '  right: 88px !important;',
    '  bottom: 72px !important;',
    '  width: 48px !important;',
    '  height: 48px !important;',
    '  z-index: 5 !important;',
    '}',
    '.action-arc .arc-e,',
    '.action-arc.action-arc-minimal .arc-e {',
    '  right: 14px !important;',
    '  bottom: 94px !important;',
    '  width: 50px !important;',
    '  height: 50px !important;',
    '  z-index: 5 !important;',
    '}',

    /* Vành 2: Đòn 3 thú cưỡi, Đòn 4 thú cưỡi, Nạp đạn (cách vành 1 >= 12px) */
    '.action-arc .arc-mount-skill,',
    '.action-arc.action-arc-minimal .arc-mount-skill {',
    '  right: 152px !important;',
    '  bottom: 42px !important;',
    '  width: 52px !important;',
    '  height: 52px !important;',
    '  z-index: 4 !important;',
    '}',
    '.action-arc .arc-mount-skill-2,',
    '.action-arc.action-arc-minimal .arc-mount-skill-2 {',
    '  right: 148px !important;',
    '  bottom: 104px !important;',
    '  width: 46px !important;',
    '  height: 46px !important;',
    '  z-index: 4 !important;',
    '}',
    '.action-arc .arc-reload,',
    '.action-arc.action-arc-minimal .arc-reload {',
    '  right: 148px !important;',
    '  bottom: 68px !important;',
    '  width: 46px !important;',
    '  height: 46px !important;',
    '  z-index: 4 !important;',
    '}',

    /* Cụm tiện ích thú cưỡi (.util-stack & .mount-controls): gọn phía trên bên phải */
    '.util-stack,',
    '#hud-bottom-right .mount-controls,',
    '.mount-controls.v206-docked-right {',
    '  position: absolute !important;',
    '  bottom: 156px !important;',
    '  right: 10px !important;',
    '  left: auto !important;',
    '  top: auto !important;',
    '  display: flex !important;',
    '  flex-direction: row !important;',
    '  align-items: center !important;',
    '  justify-content: flex-end !important;',
    '  gap: 8px !important;',
    '  z-index: 7 !important;',
    '  pointer-events: none;',
    '}',
    '.util-stack > button,',
    '#hud-bottom-right .mount-controls > button,',
    '.mount-controls.v206-docked-right > button {',
    '  pointer-events: auto;',
    '  width: 44px !important;',
    '  height: 44px !important;',
    '  min-width: 44px !important;',
    '  min-height: 44px !important;',
    '}',

    /* Safe-area & tránh đè Hotbar trên màn hình nhỏ */
    '@media (orientation: portrait) {',
    '  #hud-bottom-right {',
    '    bottom: calc(52px + env(safe-area-inset-bottom, 0px)) !important;',
    '    right: calc(6px + env(safe-area-inset-right, 0px)) !important;',
    '    transform: scale(0.84) !important;',
    '    transform-origin: bottom right !important;',
    '  }',
    '  #hud-bottom-left {',
    '    bottom: calc(52px + env(safe-area-inset-bottom, 0px)) !important;',
    '    left: calc(6px + env(safe-area-inset-left, 0px)) !important;',
    '  }',
    '}',
    '@media (orientation: landscape) and (max-width: 960px) {',
    '  #hud-bottom-right {',
    '    bottom: calc(52px + env(safe-area-inset-bottom, 0px)) !important;',
    '    right: calc(8px + env(safe-area-inset-right, 0px)) !important;',
    '  }',
    '  #hud-bottom-left {',
    '    bottom: calc(52px + env(safe-area-inset-bottom, 0px)) !important;',
    '    left: calc(8px + env(safe-area-inset-left, 0px)) !important;',
    '  }',
    '}',
    '@media (orientation: landscape) and (max-height: 440px) {',
    '  #hud-bottom-right {',
    '    transform: scale(0.86) !important;',
    '    transform-origin: bottom right !important;',
    '  }',
    '}',

    /* 3. Sửa triệt để đè chữ & cắt chữ trong bảng Chỉ Số (.ark-stat-row) */
    '.ark-stat-row {',
    '  display: grid !important;',
    '  grid-template-columns: minmax(74px, 1fr) minmax(0, auto) auto !important;',
    '  align-items: center !important;',
    '  gap: 6px !important;',
    '  min-height: 36px !important;',
    '  padding: 4px 6px !important;',
    '  box-sizing: border-box !important;',
    '}',
    '.ark-stat-row .st-lbl {',
    '  min-width: 0 !important;',
    '  overflow: hidden !important;',
    '  text-overflow: ellipsis !important;',
    '  white-space: nowrap !important;',
    '}',
    '.ark-stat-row .st-val {',
    '  min-width: 0 !important;',
    '  white-space: nowrap !important;',
    '  display: flex !important;',
    '  flex-direction: column !important;',
    '  align-items: flex-end !important;',
    '  justify-content: center !important;',
    '  text-align: right !important;',
    '  line-height: 1.15 !important;',
    '}',
    '.ark-stat-row .v190-rider-tag,',
    '.v190-rider-tag {',
    '  display: block !important;',
    '  margin: 2px 0 0 0 !important;',
    '  padding: 1px 5px !important;',
    '  font-size: 9px !important;',
    '  line-height: 1.1 !important;',
    '  opacity: 0.9 !important;',
    '  white-space: nowrap !important;',
    '  border-radius: 999px !important;',
    '  background: rgba(255, 196, 86, 0.16) !important;',
    '  border: 1px solid rgba(255, 196, 86, 0.45) !important;',
    '  color: #ffd98a !important;',
    '  max-width: 100% !important;',
    '  overflow: hidden !important;',
    '  text-overflow: ellipsis !important;',
    '}',

    /* 4. Tối ưu Modal Túi đồ / Chế tạo / Kho Thú trên điện thoại ngang (max-height: 540px) */
    '@media (max-height: 540px) {',
    '  #modal-overlay {',
    '    padding: calc(4px + env(safe-area-inset-top, 0px)) calc(6px + env(safe-area-inset-right, 0px)) calc(6px + env(safe-area-inset-bottom, 0px)) calc(6px + env(safe-area-inset-left, 0px)) !important;',
    '  }',
    '  #modal-box {',
    '    max-height: calc(100dvh - 10px) !important;',
    '  }',
    '  #modal-box.ark-split-mode {',
    '    width: min(980px, 98vw) !important;',
    '    max-height: calc(100dvh - 10px) !important;',
    '  }',
    '  #modal-box.ark-split-mode #modal-content {',
    '    padding: 6px !important;',
    '    display: flex !important;',
    '    flex-direction: column !important;',
    '    gap: 5px !important;',
    '    overflow: hidden !important;',
    '    min-height: 0 !important;',
    '  }',
    '  .ark-split-grid.ark-v151 {',
    '    max-height: calc(100dvh - 86px) !important;',
    '    min-height: 0 !important;',
    '    flex: 1 1 auto !important;',
    '    overflow: hidden !important;',
    '    gap: 6px !important;',
    '  }',
    '  .ark-split-grid.ark-v151 > .ark-col {',
    '    overflow-y: auto !important;',
    '    max-height: 100% !important;',
    '    min-height: 0 !important;',
    '    padding: 5px !important;',
    '    -webkit-overflow-scrolling: touch !important;',
    '  }',
    '  .ark-split-grid.ark-v151 .ark-item-grid.ark-grid-5 {',
    '    min-height: 100px !important;',
    '    max-height: none !important;',
    '    flex: 1 1 auto !important;',
    '  }',
    '  #v194-inspector,',
    '  .v194-inspector {',
    '    flex-shrink: 0 !important;',
    '    margin-top: 2px !important;',
    '    padding: 4px 6px !important;',
    '  }',
    '}',

    /* Tối ưu riêng cho thiết bị cảm ứng (pointer: coarse hoặc body.force-touch) */
    '@media (pointer: coarse) {',
    '  #modal-header {',
    '    padding: 5px 8px !important;',
    '    min-height: 44px !important;',
    '  }',
    '  #modal-title {',
    '    font-size: 13.5px !important;',
    '  }',
    '  #modal-content {',
    '    padding: 7px 8px !important;',
    '  }',
    '  #modal-close,',
    '  .modal-close {',
    '    width: 38px !important;',
    '    height: 38px !important;',
    '    min-width: 38px !important;',
    '    min-height: 38px !important;',
    '    padding: 0 !important;',
    '    font-size: 16px !important;',
    '    display: inline-flex !important;',
    '    align-items: center !important;',
    '    justify-content: center !important;',
    '    touch-action: manipulation !important;',
    '  }',
    '  .ark-stat-plus {',
    '    min-width: 34px !important;',
    '    min-height: 30px !important;',
    '    width: 34px !important;',
    '    height: 30px !important;',
    '    font-size: 15px !important;',
    '    touch-action: manipulation !important;',
    '  }',
    '  .v194-ins-empty {',
    '    font-size: 10px !important;',
    '    padding: 3px 6px !important;',
    '    line-height: 1.25 !important;',
    '  }',
    '}',

    /* Đồng bộ khi bật chế độ giả lập cảm ứng body.force-touch trên desktop */
    'body.force-touch #modal-close,',
    'body.force-touch .modal-close {',
    '  width: 38px !important;',
    '  height: 38px !important;',
    '  min-width: 38px !important;',
    '  min-height: 38px !important;',
    '  padding: 0 !important;',
    '  font-size: 16px !important;',
    '  display: inline-flex !important;',
    '  align-items: center !important;',
    '  justify-content: center !important;',
    '}',
    'body.force-touch .ark-stat-plus {',
    '  min-width: 34px !important;',
    '  min-height: 30px !important;',
    '  width: 34px !important;',
    '  height: 30px !important;',
    '  font-size: 15px !important;',
    '}'
  ].join('\n');

  function injectStyles() {
    var existing = document.getElementById(STYLE_ID);
    if (existing) {
      if (existing.textContent !== CSS_TEXT) existing.textContent = CSS_TEXT;
      return existing;
    }
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS_TEXT;
    (document.head || document.documentElement).appendChild(style);
    return style;
  }

  // ==========================================================================
  // 3. ĐỒNG BỘ DOCK CỤM TIỆN ÍCH THÚ CƯỠI (.mount-controls -> #hud-bottom-right)
  // ==========================================================================
  function dockMountControlsToRight() {
    var rightHud = document.getElementById('hud-bottom-right');
    if (!rightHud) return;
    // Nếu trang đã có .util-stack riêng thì chỉ gắn cờ chuẩn hóa, không di chuyển chồng chéo
    if (document.querySelector('.util-stack')) return;
    var mountCtrl = document.querySelector('.mount-controls');
    if (!mountCtrl) return;
    if (mountCtrl.parentNode !== rightHud) {
      rightHud.insertBefore(mountCtrl, rightHud.firstChild);
    }
    mountCtrl.classList.add('v206-docked-right');
  }

  // ==========================================================================
  // 4. ĐỒNG BỘ ẨN BADGE KHI MỞ MODAL & RÚT GỌN GỢI Ý INSPECTOR CHO CẢM ỨNG
  // ==========================================================================
  function syncModalBadgeVisibility() {
    if (!document.body) return;
    var open = isModalOpen();
    document.body.classList.toggle('v206-modal-open', open);
  }

  function compactMobileInspectorHint() {
    if (!isCoarseTouchDevice() || !isModalOpen()) return;
    var content = document.getElementById('modal-content');
    if (!content) return;

    var emptyHint = content.querySelector('#v194-inspector .v194-ins-empty, .v194-inspector .v194-ins-empty');
    if (emptyHint) {
      var curText = emptyHint.textContent || '';
      if (curText.indexOf('[T]') !== -1 || curText.indexOf('[O]') !== -1 || curText.indexOf('[E]') !== -1 || curText.indexOf('Phím PC') !== -1) {
        emptyHint.innerHTML = '<span>📱 ' + MOBILE_INSPECTOR_HINT + '</span>';
      }
    }
  }

  function scheduleModalDomSync() {
    if (_debounceTimer) clearTimeout(_debounceTimer);
    _debounceTimer = setTimeout(function () {
      _debounceTimer = null;
      syncModalBadgeVisibility();
      compactMobileInspectorHint();
    }, 40);
  }

  function installLightweightObservers() {
    if (typeof MutationObserver === 'undefined') return;

    var overlay = document.getElementById('modal-overlay');
    if (overlay && !_modalAttrObserver) {
      _modalAttrObserver = new MutationObserver(scheduleModalDomSync);
      _modalAttrObserver.observe(overlay, {
        attributes: true,
        attributeFilter: ['class', 'style']
      });
    }

    var content = document.getElementById('modal-content');
    if (content && !_modalBodyObserver) {
      _modalBodyObserver = new MutationObserver(function () {
        if (!isModalOpen()) return;
        scheduleModalDomSync();
      });
      _modalBodyObserver.observe(content, {
        childList: true,
        subtree: true
      });
    }
  }

  // ==========================================================================
  // 5. KHỞI CHẠY & API CÔNG KHAI
  // ==========================================================================
  function installAll() {
    injectStyles();
    dockMountControlsToRight();
    syncModalBadgeVisibility();
    compactMobileInspectorHint();
    installLightweightObservers();
  }

  installAll();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installAll, { once: true });
  } else {
    setTimeout(installAll, 0);
  }
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('load', installAll, { once: true });
  }

  KNG.MobileUiPolishV206 = {
    version: VERSION,
    styleId: STYLE_ID,
    mobileInspectorHint: MOBILE_INSPECTOR_HINT,
    isCoarseTouchDevice: isCoarseTouchDevice,
    reapply: installAll
  };
  if (root) {
    root.ArkMobileUiPolishV206 = KNG.MobileUiPolishV206;
  }
})(typeof window !== 'undefined' ? window : globalThis);