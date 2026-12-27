/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — MOBILE-FIRST UI & TOUCH POLISH v2.0.6
 * File: data/models/ark_mobile_ui_polish_v206.js
 * ============================================================================
 * Module độc lập (KHÔNG sửa js/game.js, KHÔNG tạo vòng lặp requestAnimationFrame chạy liên tục).
 * Nạp SAU: style.css, ark_inventory_ux_v194.js, ark_world_manager_v200.js.
 *
 * Các nhóm tối ưu Mobile-First (cả màn hình ngang lẫn dọc):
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
 *  5. Chống bấm đúp (900ms) & chống kẹt khi Dịch Chuyển ([data-tpz], [data-wptp],
 *     đặt state.tpPassThroughTimer = 0.8), mở rộng nút dịch chuyển dễ bấm (>= 36px).
 *  6. Đồng bộ đúng icon & nhãn nút E (#btn-interact) theo từng công trình Doanh Trại
 *     (teleporter, beacon_tower, tent, heroes, enhance, cryo_depot, mecha_foundry,
 *     bio_hatchery) và hỗ trợ bấm nhanh 🌀 Dịch Chuyển ngay cả khi cưỡi thú lớn.
 *  7. Gộp gọn chỉ dùng 1 MutationObserver duy nhất debounce bằng 1-shot requestAnimationFrame.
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
  var QUICK_TP_BTN_ID = 'v206-quick-tp-btn';
  var MOBILE_INSPECTOR_HINT = 'Chạm: Xem • Chạm đúp: Chuyển nhanh • Nhấn giữ: Kéo thả';
  var TP_LOCK_MS = 900;

  var CAMP_STRUCT_LABELS = {
    teleporter:      { icon: '🌀', label: 'Dịch Chuyển' },
    beacon_tower:    { icon: '🗼', label: 'Tháp Radar' },
    tent:            { icon: '⛺', label: 'Nâng Cấp' },
    heroes:          { icon: '⚔️', label: 'Đổi Tướng' },
    enhance:         { icon: '✨', label: 'Nâng Chỉ Số' },
    smelter:         { icon: '🔥', label: 'Lò Nung' },
    forge:           { icon: '🔥', label: 'Lò Nung' },
    craft_workbench: { icon: '⚒️', label: 'Chế Tạo' },
    workbench:       { icon: '⚒️', label: 'Chế Tạo' },
    craft_alchemy:   { icon: '⚗️', label: 'Giả Kim' },
    alchemy_table:   { icon: '⚗️', label: 'Giả Kim' },
    campfire:        { icon: '🔥', label: 'Nấu Ăn' },
    vault:           { icon: '🧰', label: 'Rương Tổng' },
    cryo_depot:      { icon: '❄️', label: 'Kho Cryo' },
    mecha_foundry:   { icon: '⚡', label: 'Xưởng Aether' },
    bio_hatchery:    { icon: '🧬', label: 'Lò Lai Tạo' }
  };

  var _modalObserver = null;
  var _modalSyncRafId = 0;
  var _tpLockUntil = 0;
  var _liveState = null;
  var _lastInteractSyncMs = 0;
  var _quickTpTarget = null;

  // ==========================================================================
  // 1. KIỂM TRA THIẾT BỊ CẢM ỨNG, TRẠNG THÁI MODAL & STATE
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

  function getLiveState() {
    if (_liveState && typeof _liveState === 'object') return _liveState;
    if (KNG.state && typeof KNG.state === 'object') return KNG.state;
    if (KNG.GameState && typeof KNG.GameState === 'object') return KNG.GameState;
    if (window.state && typeof window.state === 'object') return window.state;
    return null;
  }

  function nowMs() {
    return (typeof performance !== 'undefined' && typeof performance.now === 'function')
      ? performance.now()
      : Date.now();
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
    '#hud-event-banner {',
    '  margin-top: 26px !important;',
    '  z-index: 6 !important;',
    '}',
    '#toast-container, #toast-container .toast {',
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
    '  width: 224px !important;',
    '  height: 168px !important;',
    '  pointer-events: none;',
    '}',
    '.action-arc .arc-btn,',
    '.action-arc.action-arc-minimal .arc-btn,',
    '.util-stack .round-util-btn,',
    '.mount-controls .round-util-btn,',
    '#' + QUICK_TP_BTN_ID + ' {',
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
    '  right: 98px !important;',
    '  bottom: 10px !important;',
    '  width: 50px !important;',
    '  height: 50px !important;',
    '  z-index: 5 !important;',
    '}',
    '.action-arc .arc-mount-atk2,',
    '.action-arc.action-arc-minimal .arc-mount-atk2 {',
    '  right: 98px !important;',
    '  bottom: 10px !important;',
    '  width: 50px !important;',
    '  height: 50px !important;',
    '  z-index: 5 !important;',
    '}',
    '.action-arc .arc-dash,',
    '.action-arc.action-arc-minimal .arc-dash {',
    '  right: 92px !important;',
    '  bottom: 78px !important;',
    '  width: 48px !important;',
    '  height: 48px !important;',
    '  z-index: 5 !important;',
    '}',
    '.action-arc .arc-e,',
    '.action-arc.action-arc-minimal .arc-e {',
    '  right: 12px !important;',
    '  bottom: 100px !important;',
    '  width: 50px !important;',
    '  height: 50px !important;',
    '  z-index: 5 !important;',
    '}',

    /* Vành 2: Đòn 3 thú cưỡi, Đòn 4 thú cưỡi, Nạp đạn (cách vành 1 >= 12px) */
    '.action-arc .arc-mount-skill,',
    '.action-arc.action-arc-minimal .arc-mount-skill {',
    '  right: 160px !important;',
    '  bottom: 44px !important;',
    '  width: 52px !important;',
    '  height: 52px !important;',
    '  z-index: 4 !important;',
    '}',
    '.action-arc .arc-mount-skill-2,',
    '.action-arc.action-arc-minimal .arc-mount-skill-2 {',
    '  right: 156px !important;',
    '  bottom: 110px !important;',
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

    /* Nút bấm nhanh 🌀 Dịch Chuyển khi cưỡi thú lớn gần Trạm Dịch Chuyển */
    '#' + QUICK_TP_BTN_ID + ' {',
    '  position: absolute !important;',
    '  right: 10px !important;',
    '  bottom: 208px !important;',
    '  z-index: 8 !important;',
    '  display: inline-flex !important;',
    '  align-items: center !important;',
    '  justify-content: center !important;',
    '  gap: 5px !important;',
    '  min-height: 36px !important;',
    '  padding: 6px 11px !important;',
    '  border-radius: 999px !important;',
    '  border: 2px solid #59e8ff !important;',
    '  background: linear-gradient(180deg, rgba(20, 76, 108, 0.95), rgba(10, 34, 54, 0.96)) !important;',
    '  color: #e6fbff !important;',
    '  font-size: 11px !important;',
    '  font-weight: 800 !important;',
    '  white-space: nowrap !important;',
    '  cursor: pointer !important;',
    '  box-shadow: 0 3px 12px rgba(0, 210, 255, 0.4) !important;',
    '}',
    '#' + QUICK_TP_BTN_ID + '.hidden {',
    '  display: none !important;',
    '}',
    '#' + QUICK_TP_BTN_ID + ':active {',
    '  transform: scale(0.95) !important;',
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

    /* 3. Sửa triệt để đè chữ, cắt chữ & rớt nút + trong bảng Chỉ Số (.ark-stat-row) */
    '.ark-stat-row {',
    '  display: grid !important;',
    '  grid-template-columns: minmax(0, 1fr) auto 28px !important;',
    '  align-items: center !important;',
    '  gap: 4px !important;',
    '  white-space: nowrap !important;',
    '  min-height: 28px !important;',
    '  padding: 2px 5px !important;',
    '  box-sizing: border-box !important;',
    '}',
    '.ark-stat-row .st-lbl {',
    '  min-width: 0 !important;',
    '  overflow: hidden !important;',
    '  text-overflow: ellipsis !important;',
    '  white-space: nowrap !important;',
    '}',
    '.ark-stat-row .st-val-group {',
    '  display: inline-flex !important;',
    '  align-items: center !important;',
    '  justify-content: flex-end !important;',
    '  gap: 3px !important;',
    '  min-width: 0 !important;',
    '  white-space: nowrap !important;',
    '  position: relative !important;',
    '  z-index: 1 !important;',
    '}',
    '.ark-stat-row .st-val {',
    '  min-width: 0 !important;',
    '  white-space: nowrap !important;',
    '  display: inline-flex !important;',
    '  align-items: center !important;',
    '  justify-content: flex-end !important;',
    '  text-align: right !important;',
    '  line-height: 1.15 !important;',
    '}',
    '.ark-stat-row .st-val:has(.v190-rider-tag) {',
    '  flex-direction: column !important;',
    '  align-items: flex-end !important;',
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

    /* Mở rộng vùng chạm & trạng thái đang dịch chuyển cho [data-tpz], [data-wptp] */
    '#modal-content [data-tpz],',
    '#modal-content [data-wptp] {',
    '  min-height: 36px !important;',
    '  padding: 6px 12px !important;',
    '  font-size: 11.5px !important;',
    '  font-weight: 800 !important;',
    '  touch-action: manipulation !important;',
    '  transition: opacity 0.14s ease, transform 0.1s ease !important;',
    '}',
    '#modal-content [data-tpz].v206-tp-busy,',
    '#modal-content [data-wptp].v206-tp-busy {',
    '  opacity: 0.76 !important;',
    '  pointer-events: none !important;',
    '  border-color: #7ef2ff !important;',
    '  filter: brightness(1.15) !important;',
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
    '    display: flex !important;',
    '    flex-direction: column !important;',
    '    width: min(980px, 98vw) !important;',
    '    height: calc(100dvh - 12px) !important;',
    '    max-height: calc(100dvh - 12px) !important;',
    '  }',
    '  body.knhd-modal-hotbar-keep #modal-overlay {',
    '    padding-bottom: calc(54px + env(safe-area-inset-bottom, 0px)) !important;',
    '    z-index: 65 !important;',
    '  }',
    '  body.knhd-modal-hotbar-keep #modal-box.ark-split-mode {',
    '    height: calc(100dvh - 60px) !important;',
    '    max-height: calc(100dvh - 60px) !important;',
    '  }',
    '  #modal-box.ark-split-mode #modal-header {',
    '    flex-shrink: 0 !important;',
    '    height: 34px !important;',
    '    min-height: 34px !important;',
    '    padding: 2px 8px !important;',
    '  }',
    '  #modal-box.ark-split-mode #modal-title {',
    '    font-size: 12px !important;',
    '  }',
    '  #modal-box.ark-split-mode #modal-close {',
    '    width: 28px !important;',
    '    height: 28px !important;',
    '    min-width: 28px !important;',
    '    min-height: 28px !important;',
    '    font-size: 14px !important;',
    '  }',
    '  #modal-box.ark-split-mode #modal-content {',
    '    padding: 6px !important;',
    '    display: flex !important;',
    '    flex-direction: column !important;',
    '    gap: 5px !important;',
    '    overflow: hidden !important;',
    '    flex: 1 1 0 !important;',
    '    min-height: 0 !important;',
    '  }',
    '  #modal-box.ark-split-mode .ark-split-grid,',
    '  #modal-box.ark-split-mode .ark-split-grid.ark-v151 {',
    '    display: grid !important;',
    '    grid-template-rows: minmax(0, 1fr) !important;',
    '    height: 100% !important;',
    '    min-height: 0 !important;',
    '    flex: 1 1 0 !important;',
    '    overflow: hidden !important;',
    '    gap: 6px !important;',
    '  }',
    '  #modal-box.ark-split-mode .ark-split-grid > .ark-col {',
    '    display: flex !important;',
    '    flex-direction: column !important;',
    '    min-height: 0 !important;',
    '    height: 100% !important;',
    '    max-height: 100% !important;',
    '    overflow: hidden !important;',
    '    padding: 5px !important;',
    '    touch-action: pan-y !important;',
    '    -webkit-overflow-scrolling: touch !important;',
    '  }',
    '  #modal-box.ark-split-mode .ark-split-grid > .ark-col.ark-left-col {',
    '    overflow: hidden !important;',
    '  }',
    '  #modal-box.ark-split-mode .ark-split-grid > .ark-col.ark-center,',
    '  #modal-box.ark-split-mode .ark-split-grid > .ark-col.ark-right-col {',
    '    overflow-y: auto !important;',
    '    touch-action: pan-y !important;',
    '  }',
    '  #modal-box.ark-split-mode .ark-col .ark-item-grid,',
    '  #modal-box.ark-split-mode .ark-left-col .ark-item-grid.ark-grid-5 {',
    '    flex: 1 1 0 !important;',
    '    min-height: 0 !important;',
    '    max-height: none !important;',
    '    overflow-y: auto !important;',
    '    touch-action: pan-y !important;',
    '    -webkit-overflow-scrolling: touch !important;',
    '  }',
    '  .ark-pane-tabs,',
    '  .ark-weight-bar,',
    '  .ark-cat-pills,',
    '  .ark-compact-toolbar,',
    '  .ark-bp-detail,',
    '  .ark-sel-detail {',
    '    flex-shrink: 0 !important;',
    '  }',
    '  .ark-cat-pills {',
    '    min-height: 30px !important;',
    '    touch-action: pan-x !important;',
    '  }',
    '  .ark-bp-detail {',
    '    flex-shrink: 0 !important;',
    '    max-height: 44% !important;',
    '    overflow-y: auto !important;',
    '    touch-action: pan-y !important;',
    '    -webkit-overflow-scrolling: touch !important;',
    '  }',
    '  #v194-inspector,',
    '  .v194-inspector {',
    '    flex-shrink: 0 !important;',
    '    margin-top: 2px !important;',
    '    padding: 4px 6px !important;',
    '  }',
    '  /* v2.2.11: Mobile landscape bio_hatchery & campfire ergonomics */',
    '  .bh-modal-wrap {',
    '    gap: 5px !important;',
    '  }',
    '  .bh-egg-list {',
    '    max-height: calc(100vh - 210px) !important;',
    '    overflow-y: auto !important;',
    '    -webkit-overflow-scrolling: touch !important;',
    '  }',
    '  .bh-egg-card {',
    '    padding: 6px 8px !important;',
    '    min-height: 48px !important;',
    '  }',
    '  .bh-hatch-btn {',
    '    min-height: 40px !important;',
    '    padding: 8px 12px !important;',
    '    flex-shrink: 0 !important;',
    '    touch-action: manipulation !important;',
    '  }',
    '  .cf-cook-list {',
    '    max-height: calc(100vh - 180px) !important;',
    '    overflow-y: auto !important;',
    '    -webkit-overflow-scrolling: touch !important;',
    '  }',
    '  .cf-cook-btns .pixel-btn {',
    '    min-height: 34px !important;',
    '    padding: 4px 8px !important;',
    '    touch-action: manipulation !important;',
    '  }',
    '  /* v2.4.2: Mobile landscape 2-column Smelter layout with independent scroll */',
    '  .smelter-grid {',
    '    display: grid !important;',
    '    grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr) !important;',
    '    gap: 8px !important;',
    '    max-height: calc(100dvh - 76px) !important;',
    '    overflow: hidden !important;',
    '  }',
    '  .smelter-grid .smelter-card {',
    '    min-height: 0 !important;',
    '    overflow-y: auto !important;',
    '    touch-action: pan-y !important;',
    '    -webkit-overflow-scrolling: touch !important;',
    '  }',
    '  .smelter-grid .smelter-list {',
    '    flex: 1 1 0 !important;',
    '    min-height: 0 !important;',
    '    max-height: none !important;',
    '    overflow-y: auto !important;',
    '    touch-action: pan-y !important;',
    '    -webkit-overflow-scrolling: touch !important;',
    '  }',
    '  #smelt-collect-all {',
    '    min-height: 34px !important;',
    '    font-weight: 800 !important;',
    '    touch-action: manipulation !important;',
    '  }',
    '}',
    '@media (orientation: landscape) and (max-height: 520px) {',
    '  #v194-inspector,',
    '  .v194-inspector {',
    '    padding: 4px 6px !important;',
    '    margin-top: 2px !important;',
    '    font-size: 10px !important;',
    '    flex-shrink: 0 !important;',
    '  }',
    '  #v194-inspector .v194-ins-top,',
    '  .v194-inspector .v194-ins-top {',
    '    gap: 6px !important;',
    '  }',
    '  #v194-inspector .v194-ins-icon,',
    '  .v194-inspector .v194-ins-icon {',
    '    flex: 0 0 34px !important;',
    '    width: 34px !important;',
    '    height: 34px !important;',
    '  }',
    '  #v194-inspector .v194-ins-desc,',
    '  .v194-inspector .v194-ins-desc {',
    '    margin-bottom: 2px !important;',
    '    font-size: 9.5px !important;',
    '    line-height: 1.25 !important;',
    '  }',
    '  #v194-inspector .v194-ins-actions,',
    '  .v194-inspector .v194-ins-actions {',
    '    gap: 4px !important;',
    '    margin-top: 3px !important;',
    '    padding-top: 3px !important;',
    '  }',
    '  #v194-inspector .v194-act-btn,',
    '  .v194-inspector .v194-act-btn {',
    '    min-height: 32px !important;',
    '    padding: 3px 7px !important;',
    '    font-size: 10px !important;',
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
    '    min-width: 26px !important;',
    '    min-height: 24px !important;',
    '    width: 26px !important;',
    '    height: 24px !important;',
    '    padding: 0 !important;',
    '    font-size: 14px !important;',
    '    display: inline-flex !important;',
    '    align-items: center !important;',
    '    justify-content: center !important;',
    '    touch-action: manipulation !important;',
    '  }',
    '  .v194-ins-empty {',
    '    font-size: 10px !important;',
    '    padding: 3px 6px !important;',
    '    line-height: 1.25 !important;',
    '  }',
    '  /* v2.4.2: Modal quantity & tab buttons min touch target 34px */',
    '  .cf-cook-btns .pixel-btn,',
    '  .ark-bp-detail .bp-btns .pixel-btn,',
    '  .smelter-recipe-row .pixel-btn,',
    '  .ark-btn-row .pixel-btn,',
    '  .stat-mult-bar .pixel-btn,',
    '  .settings-tabs .pixel-btn,',
    '  .tech-tabs .pixel-btn,',
    '  .ark-pane-tab,',
    '  .v200-prop-tab,',
    '  .v200-preset-btn,',
    '  .v194-act-btn {',
    '    min-height: 34px !important;',
    '    min-width: 34px !important;',
    '    touch-action: manipulation !important;',
    '  }',
    '}',

    /* Đồng bộ khi bật chế độ giả lập cảm ứng body.force-touch trên desktop */
    'body.force-touch .cf-cook-btns .pixel-btn,',
    'body.force-touch .ark-bp-detail .bp-btns .pixel-btn,',
    'body.force-touch .smelter-recipe-row .pixel-btn,',
    'body.force-touch .ark-btn-row .pixel-btn,',
    'body.force-touch .stat-mult-bar .pixel-btn,',
    'body.force-touch .settings-tabs .pixel-btn,',
    'body.force-touch .tech-tabs .pixel-btn,',
    'body.force-touch .ark-pane-tab,',
    'body.force-touch .v200-prop-tab,',
    'body.force-touch .v200-preset-btn,',
    'body.force-touch .v194-act-btn {',
    '  min-height: 34px !important;',
    '  min-width: 34px !important;',
    '  touch-action: manipulation !important;',
    '}',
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
    '  min-width: 26px !important;',
    '  min-height: 24px !important;',
    '  width: 26px !important;',
    '  height: 24px !important;',
    '  padding: 0 !important;',
    '  font-size: 14px !important;',
    '  display: inline-flex !important;',
    '  align-items: center !important;',
    '  justify-content: center !important;',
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
  // 3. BẢO VỆ DỊCH CHUYỂN (CHỐNG BẤM ĐÚP 900MS & CHỐNG KẸT tpPassThroughTimer)
  // ==========================================================================
  function installTeleportClickGuard() {
    var content = document.getElementById('modal-content');
    if (!content || content.__v206TpGuardBound) return;

    content.addEventListener('click', function onModalTeleportCapture(ev) {
      var target = ev.target;
      var tpBtn = target && typeof target.closest === 'function'
        ? target.closest('[data-tpz], [data-wptp]')
        : null;
      if (!tpBtn || tpBtn.disabled) return;

      var now = Date.now();
      if (now < _tpLockUntil) {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === 'function') {
          ev.stopImmediatePropagation();
        }
        return;
      }

      _tpLockUntil = now + TP_LOCK_MS;

      // Đặt miễn va chạm 0.8s trước khi chuyển khu để người chơi & thú cưỡi không kẹt vào cây/đá tại điểm hạ cánh
      var st = getLiveState();
      if (st) {
        st.tpPassThroughTimer = Math.max(Number(st.tpPassThroughTimer) || 0, 0.8);
      }

      // Phản hồi trực quan trạng thái đang dịch chuyển trên nút vừa bấm
      var origLabel = tpBtn.getAttribute('data-v206-orig-label') || tpBtn.textContent || 'Dịch Chuyển';
      tpBtn.setAttribute('data-v206-orig-label', origLabel);
      tpBtn.classList.add('v206-tp-busy');
      tpBtn.textContent = '🌀 Đang dịch chuyển...';

      setTimeout(function () {
        if (tpBtn && tpBtn.isConnected) {
          tpBtn.classList.remove('v206-tp-busy');
          var saved = tpBtn.getAttribute('data-v206-orig-label');
          if (saved) tpBtn.textContent = saved;
        }
      }, TP_LOCK_MS);
    }, true);

    content.__v206TpGuardBound = true;
  }

  // ==========================================================================
  // 4. ĐỒNG BỘ NHÃN NÚT E (#btn-interact) CHO CÔNG TRÌNH DOANH TRẠI & NÚT DỊCH CHUYỂN NHANH
  // ==========================================================================
  function lookupCampStructLabel(st) {
    if (!st) return null;
    var key = String(st.interact || st.type || '').toLowerCase();
    return CAMP_STRUCT_LABELS[key] || null;
  }

  function wrapFindBestInteractTarget() {
    if (typeof KNG.findBestInteractTarget !== 'function' || KNG.findBestInteractTarget.__v206Wrapped) return;
    var origFind = KNG.findBestInteractTarget;
    var wrappedFind = function v206FindBestInteractTarget() {
      var best = origFind.apply(this, arguments);
      if (best && best.kind === 'structure' && best.ref) {
        var mapped = lookupCampStructLabel(best.ref);
        if (mapped) {
          best.icon = mapped.icon;
          best.label = mapped.label;
        }
      }
      return best;
    };
    wrappedFind.__v206Wrapped = true;
    wrappedFind._orig = origFind;
    KNG.findBestInteractTarget = wrappedFind;
  }

  function ensureQuickTeleportBtn() {
    var rightHud = document.getElementById('hud-bottom-right');
    if (!rightHud) return null;
    var btn = document.getElementById(QUICK_TP_BTN_ID);
    if (btn) return btn;

    btn = document.createElement('button');
    btn.id = QUICK_TP_BTN_ID;
    btn.type = 'button';
    btn.className = 'hidden';
    btn.title = 'Mở Trạm Dịch Chuyển nhanh khi đang cưỡi thú';
    btn.textContent = '🌀 Dịch Chuyển';

    btn.addEventListener('click', function onQuickTpClick(ev) {
      ev.preventDefault();
      ev.stopPropagation();

      var now = Date.now();
      if (now < _tpLockUntil) return;

      var st = getLiveState();
      if (typeof KNG.openModal === 'function') {
        KNG.openModal('teleporter');
        return;
      }

      // Khi đang cưỡi thú lớn gần Trạm Dịch Chuyển: xuống thú mượt rồi tự động mở ngay Trạm Dịch Chuyển
      var interactBtn = document.getElementById('btn-interact');
      if (!interactBtn) return;

      if (st && st.mounted) {
        interactBtn.click();
        setTimeout(function () {
          var live = getLiveState();
          if (live && live.player && _quickTpTarget && !live.mounted) {
            var dx = live.player.x - _quickTpTarget.x;
            var dy = live.player.y - _quickTpTarget.y;
            var dist = Math.hypot(dx, dy);
            // Nếu thú quá to khiến vị trí xuống yên hơi xa (> 95px), dịch nhẹ người chơi về rìa cổng để bấm E trúng ngay
            if (dist > 95 && dist < 240) {
              var ratio = 76 / dist;
              live.player.x = _quickTpTarget.x + dx * ratio;
              live.player.y = _quickTpTarget.y + dy * ratio;
            }
          }
          var ib = document.getElementById('btn-interact');
          if (ib && !isModalOpen()) ib.click();
        }, 55);
      } else {
        interactBtn.click();
      }
    });

    rightHud.appendChild(btn);
    return btn;
  }

  function syncCampInteractLabel(state) {
    var quickBtn = document.getElementById(QUICK_TP_BTN_ID);
    if (!state || !state.player || isModalOpen()) {
      _quickTpTarget = null;
      if (quickBtn) quickBtn.classList.add('hidden');
      return;
    }

    var campZone = KNG.ZONES && KNG.ZONES.camp;
    var curZone = KNG.ZONES && KNG.ZONES[state.zoneId];
    var structs = state.zoneId === 'camp'
      ? (campZone && campZone.structures)
      : (curZone && curZone.structures);

    if (!Array.isArray(structs) || !structs.length) {
      _quickTpTarget = null;
      if (quickBtn) quickBtn.classList.add('hidden');
      return;
    }

    var px = Number(state.player.x) || 0;
    var py = Number(state.player.y) || 0;
    var nearestMapped = null;
    var nearestDist = Infinity;
    var nearestTp = null;
    var nearestTpDist = Infinity;

    for (var i = 0; i < structs.length; i++) {
      var st = structs[i];
      if (!st) continue;
      var d = Math.hypot(px - (Number(st.x) || 0), py - (Number(st.y) || 0));
      var mapped = lookupCampStructLabel(st);
      if (mapped && d < nearestDist) {
        nearestDist = d;
        nearestMapped = { struct: st, mapped: mapped };
      }
      var stKey = String(st.interact || st.type || '').toLowerCase();
      if ((stKey === 'teleporter' || stKey === 'waypoint') && d < nearestTpDist) {
        nearestTpDist = d;
        nearestTp = st;
      }
    }

    // Hỗ trợ nút bấm nhanh 🌀 Dịch Chuyển khi đang cưỡi thú lớn gần Trạm Dịch Chuyển (bán kính 175px)
    if (state.mounted && nearestTp && nearestTpDist <= 175) {
      _quickTpTarget = nearestTp;
      var qb = ensureQuickTeleportBtn();
      if (qb) qb.classList.remove('hidden');
    } else {
      _quickTpTarget = null;
      if (quickBtn) quickBtn.classList.add('hidden');
    }

    // Khi đi bộ gần công trình Doanh Trại: sửa ngay nhãn/icon nếu js/game.js đang hiện nhầm 'Bàn Rèn'
    if (!state.mounted && state.zoneId === 'camp' && nearestMapped && nearestDist <= 120) {
      var icEl = document.getElementById('interact-icon');
      var lbEl = document.getElementById('interact-label');
      var curLb = lbEl ? (lbEl.textContent || '').trim() : '';
      var curIc = icEl ? (icEl.textContent || '').trim() : '';
      if (curLb === 'Bàn Rèn' || curIc === '⚒') {
        if (icEl && icEl.textContent !== nearestMapped.mapped.icon) {
          icEl.textContent = nearestMapped.mapped.icon;
        }
        if (lbEl && lbEl.textContent !== nearestMapped.mapped.label) {
          lbEl.textContent = nearestMapped.mapped.label;
        }
      }
    }
  }

  function hookStateUpdateLight() {
    var pfx = KNG.PixelFxVFX || (root && root.PixelFxVFX);
    if (!pfx || typeof pfx.update !== 'function' || pfx._v206Hooked) return;

    var origUpdate = pfx.update;
    pfx.update = function v206LightUpdate(dt, state) {
      if (state) {
        _liveState = state;
        var t = nowMs();
        if (t - _lastInteractSyncMs >= 100) {
          _lastInteractSyncMs = t;
          syncCampInteractLabel(state);
        }
      }
      return origUpdate.apply(this, arguments);
    };
    pfx._v206Hooked = true;
  }

  // ==========================================================================
  // 5. ĐỒNG BỘ DOCK CỤM TIỆN ÍCH THÚ CƯỠI (.mount-controls -> #hud-bottom-right)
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
  // 6. 1 MUTATIONOBSERVER DUY NHẤT (DEBOUNCE 1-SHOT requestAnimationFrame)
  // ==========================================================================
  function syncModalBadgeVisibility() {
    if (!document.body) return;
    var open = isModalOpen();
    document.body.classList.toggle('v206-modal-open', open);
    if (open) {
      var qb = document.getElementById(QUICK_TP_BTN_ID);
      if (qb) qb.classList.add('hidden');
    }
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
    if (_modalSyncRafId) return;
    var raf = typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame
      : function (fn) { return setTimeout(fn, 16); };
    _modalSyncRafId = raf(function () {
      _modalSyncRafId = 0;
      syncModalBadgeVisibility();
      if (isModalOpen()) {
        compactMobileInspectorHint();
      }
    });
  }

  function installUnifiedModalObserver() {
    if (typeof MutationObserver === 'undefined' || _modalObserver) return;
    var overlay = document.getElementById('modal-overlay');
    if (!overlay) return;

    _modalObserver = new MutationObserver(function onModalMutation(mutations) {
      var modalOpenNow = isModalOpen();
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        // Luôn xử lý khi #modal-overlay đổi class/style (đóng/mở modal);
        // chỉ xử lý thay đổi nội dung con khi modal đang mở để giảm tải tối đa.
        if (m.type === 'attributes' && m.target === overlay) {
          scheduleModalDomSync();
          return;
        }
        if (modalOpenNow && m.type === 'childList') {
          scheduleModalDomSync();
          return;
        }
      }
    });

    _modalObserver.observe(overlay, {
      attributes: true,
      attributeFilter: ['class', 'style'],
      childList: true,
      subtree: true
    });
  }

  // ==========================================================================
  // 7. KHỞI CHẠY & API CÔNG KHAI
  // ==========================================================================
  function installAll() {
    injectStyles();
    dockMountControlsToRight();
    installTeleportClickGuard();
    wrapFindBestInteractTarget();
    hookStateUpdateLight();
    syncModalBadgeVisibility();
    compactMobileInspectorHint();
    installUnifiedModalObserver();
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
    campStructLabels: CAMP_STRUCT_LABELS,
    tpLockMs: TP_LOCK_MS,
    isCoarseTouchDevice: isCoarseTouchDevice,
    reapply: installAll
  };
  if (root) {
    root.ArkMobileUiPolishV206 = KNG.MobileUiPolishV206;
  }
})(typeof window !== 'undefined' ? window : globalThis);