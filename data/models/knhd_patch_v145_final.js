/**
 * ============================================================================
 * UNIFIED MODULE (v1.5.1): data/models/knhd_patch_v145_final.js
 * ============================================================================
 * 1. TapAimController: Chạm đơn xoay hướng nhìn/ngắm 360° (KHÔNG tự di chuyển)
 *    + Chạm đúp (Double-Tap) tung đòn đánh/đào/bắn ngay về hướng chạm.
 * 2. MobileInteractSystem: Nút Tương Tác rời (✋) + Hỗ trợ giữ nút Đánh (0.35s)
 *    để mở Bàn/Rương, Nhặt đồ, Lên/Xuống yên, hoặc Nhấn giữ 0.32s mở thẳng Kho Thú.
 * 3. HotbarAndHandHolding: Khung Hotbar chuẩn ARK & Minecraft (Viền chọn,
 *    Tên nổi 1.5s, Thanh độ bền, Bấm lần 2 Cất/Rút vũ khí) + Cầm nắm 2.5D & Ghost Preview.
 */
(function (global) {
  'use strict';

  global.KNG = global.KNG || {};

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById('knhd-v145-styles')) return;
    const st = document.createElement('style');
    st.id = 'knhd-v145-styles';
    st.textContent = `
      .knhd-interact-btn {
        position: fixed;
        right: 162px;
        bottom: 132px;
        z-index: 16;
        min-width: 72px;
        height: 44px;
        padding: 0 10px;
        display: none;
        align-items: center;
        justify-content: center;
        gap: 4px;
        border-radius: 10px;
        border: 2px solid #ffe07a;
        background: linear-gradient(180deg, rgba(42, 34, 18, 0.94), rgba(20, 16, 10, 0.94));
        color: #fff6d2;
        font-family: Consolas, monospace;
        font-size: 11px;
        font-weight: 800;
        box-shadow: 0 3px 12px rgba(0, 0, 0, 0.55);
        touch-action: none;
        user-select: none;
      }
      .knhd-interact-btn.is-visible { display: flex; }
      .knhd-interact-btn.is-pressed { transform: scale(0.92); filter: brightness(1.22); border-color: #7ef2ff; }
      .knhd-interact-btn .int-icon { font-size: 16px; line-height: 1; }

      #knhd-hotbar-wrap {
        position: fixed;
        left: 50%;
        bottom: 8px;
        transform: translateX(-50%);
        z-index: 14;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        pointer-events: none;
      }
      #knhd-hotbar-toast {
        font-family: Consolas, monospace;
        font-size: 11px;
        font-weight: 800;
        color: #fff3c4;
        background: rgba(12, 16, 26, 0.86);
        border: 1px solid #d4a846;
        border-radius: 6px;
        padding: 2px 8px;
        opacity: 0;
        transition: opacity 0.18s ease;
        text-shadow: 1px 1px 0 #000;
      }
      #knhd-hotbar-toast.show { opacity: 1; }
      #knhd-hotbar {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 3px 4px;
        background: rgba(14, 18, 28, 0.86);
        border: 2px solid #596784;
        border-radius: 8px;
        pointer-events: auto;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.5);
      }
      .knhd-hb-slot {
        position: relative;
        width: 40px;
        height: 40px;
        min-width: 40px;
        padding: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background: rgba(24, 30, 44, 0.92);
        border: 1.5px solid #4d5a78;
        border-radius: 6px;
        color: #fff;
        cursor: pointer;
        touch-action: manipulation;
        user-select: none;
      }
      .knhd-hb-slot.is-active {
        border: 2px solid #ffd859;
        background: rgba(68, 52, 20, 0.95);
        box-shadow: 0 0 8px rgba(255, 216, 89, 0.65);
      }
      .knhd-hb-slot .hb-key {
        position: absolute;
        top: 1px;
        left: 3px;
        font-size: 7px;
        font-weight: 800;
        color: #9cb2d4;
      }
      .knhd-hb-slot .hb-ic { font-size: 18px; line-height: 1; }
      .knhd-hb-slot .hb-qt {
        position: absolute;
        right: 2px;
        bottom: 4px;
        font-size: 8px;
        font-weight: 900;
        color: #ffe8a3;
        text-shadow: 1px 1px 0 #000;
      }
      .knhd-hb-slot .hb-dur {
        position: absolute;
        left: 3px;
        right: 3px;
        bottom: 2px;
        height: 2.5px;
        border-radius: 2px;
        background: rgba(0, 0, 0, 0.65);
        overflow: hidden;
      }
      .knhd-hb-slot .hb-dur > i { display: block; height: 100%; background: #5be068; }
      @media (orientation: portrait) {
        #knhd-hotbar-wrap { bottom: 6px; }
        .knhd-hb-slot { width: 34px; height: 34px; min-width: 34px; }
        .knhd-hb-slot .hb-ic { font-size: 15px; }
        .knhd-interact-btn { right: 12px; bottom: 230px; }
      }
    `;
    document.head.appendChild(st);
  }

  class TapAimController {
    constructor() {
      this.enabled = true;
      this.doubleTapAttackEnabled = true;
      this.activeTouchId = null;
      this.curScreenX = 0;
      this.curScreenY = 0;
      this.lastAimAngle = null;

      this.lastTapTime = 0;
      this.lastTapX = 0;
      this.lastTapY = 0;
      this.doubleTapWindowMs = 280;
      this.doubleTapMaxDistSq = 28 * 28;

      this.markerTimer = 0;
      this.markerWorldX = 0;
      this.markerWorldY = 0;
      this.isAttackMarker = false;
    }

    isPointOnUI(el) {
      return Boolean(el && el.closest && el.closest(
        'button, .ui-btn, #joystick-zone, .joystick-zone, .hotbar, #knhd-hotbar, .ark-quick6-bar, .ark-3pane-modal, #modal-overlay, #radial-wheel, #ark-creature-radial, #btn-mobile-interact, .gm-panel, .hud-interactive'
      ));
    }

    bindCanvas(canvas, screenToWorldFn, isPlayingFn, onImmediateAimCb, onDoubleTapAttackCb) {
      if (!canvas || canvas._tapAimBound) return;
      canvas._tapAimBound = true;

      const applyTouchAim = (clientX, clientY, isDoubleTap = false) => {
        if (!screenToWorldFn) return null;
        const wp = screenToWorldFn(clientX, clientY);
        if (!wp) return null;
        this.markerWorldX = wp.x;
        this.markerWorldY = wp.y;
        this.markerTimer = 0.38;
        this.isAttackMarker = isDoubleTap;
        if (typeof onImmediateAimCb === 'function') onImmediateAimCb(wp.x, wp.y);
        return wp;
      };

      canvas.addEventListener('touchstart', (e) => {
        if (!this.enabled || (isPlayingFn && !isPlayingFn()) || this.activeTouchId !== null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          const hitEl = typeof document !== 'undefined' && document.elementFromPoint ? document.elementFromPoint(t.clientX, t.clientY) : null;
          if (this.isPointOnUI(hitEl)) continue;

          const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
          const dxTap = t.clientX - this.lastTapX;
          const dyTap = t.clientY - this.lastTapY;
          const isDoubleTap = this.doubleTapAttackEnabled &&
            (now - this.lastTapTime) <= this.doubleTapWindowMs &&
            (dxTap * dxTap + dyTap * dyTap) <= this.doubleTapMaxDistSq;

          this.activeTouchId = t.identifier;
          this.curScreenX = t.clientX;
          this.curScreenY = t.clientY;
          const wp = applyTouchAim(t.clientX, t.clientY, isDoubleTap);

          if (isDoubleTap) {
            this.lastTapTime = 0;
            if (wp && typeof onDoubleTapAttackCb === 'function') onDoubleTapAttackCb(wp.x, wp.y);
          } else {
            this.lastTapTime = now;
            this.lastTapX = t.clientX;
            this.lastTapY = t.clientY;
          }
          break;
        }
      }, { passive: true });

      canvas.addEventListener('touchmove', (e) => {
        if (this.activeTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.activeTouchId) {
            this.curScreenX = t.clientX;
            this.curScreenY = t.clientY;
            if ((t.clientX - this.lastTapX) ** 2 + (t.clientY - this.lastTapY) ** 2 > this.doubleTapMaxDistSq) {
              this.lastTapTime = 0;
            }
            applyTouchAim(t.clientX, t.clientY, false);
            break;
          }
        }
      }, { passive: true });

      const releaseTouch = (e) => {
        if (this.activeTouchId === null) return;
        const list = (e && e.changedTouches) || [];
        for (let i = 0; i < list.length; i++) {
          if (list[i].identifier === this.activeTouchId) {
            this.activeTouchId = null;
            break;
          }
        }
      };
      canvas.addEventListener('touchend', releaseTouch, { passive: true });
      canvas.addEventListener('touchcancel', releaseTouch, { passive: true });
    }

    update(dt, entityX, entityY, screenToWorldFn, twinStickAimActive) {
      if (this.markerTimer > 0) this.markerTimer = Math.max(0, this.markerTimer - (dt || 0));
      if (!this.enabled || twinStickAimActive) return { hasAim: false, angle: this.lastAimAngle, dir: null };

      if (this.activeTouchId !== null && screenToWorldFn) {
        const wp = screenToWorldFn(this.curScreenX, this.curScreenY);
        if (wp) {
          this.markerWorldX = wp.x;
          this.markerWorldY = wp.y;
          this.markerTimer = 0.25;
          const dx = wp.x - entityX;
          const dy = wp.y - entityY;
          if (dx * dx + dy * dy > 4) {
            const angle = Math.atan2(dy, dx);
            this.lastAimAngle = angle;
            const dir = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up');
            return { hasAim: true, angle, dir };
          }
        }
      }
      return { hasAim: false, angle: this.lastAimAngle, dir: null };
    }

    drawAimMarker(ctx, worldToScreenFn) {
      if (this.markerTimer <= 0 || !worldToScreenFn || !ctx) return;
      const pt = worldToScreenFn(this.markerWorldX, this.markerWorldY);
      if (!pt) return;
      const x = pt.x | 0;
      const y = pt.y | 0;
      const alpha = Math.min(1, this.markerTimer / 0.35).toFixed(2);

      ctx.save();
      ctx.fillStyle = this.isAttackMarker ? `rgba(255, 94, 87, ${alpha})` : `rgba(244, 197, 66, ${alpha})`;
      ctx.fillRect(x - 7, y - 1, 5, 2);
      ctx.fillRect(x + 2, y - 1, 5, 2);
      ctx.fillRect(x - 1, y - 7, 2, 5);
      ctx.fillRect(x - 1, y + 2, 2, 5);
      if (this.isAttackMarker) ctx.fillRect(x - 1, y - 1, 2, 2);
      ctx.restore();
    }
  }

  class MobileInteractSystem {
    constructor() {
      this.btnEl = null;
      this.nearestTarget = null;
      this.scanRadius = 96;
      this.holdTimer = null;
      this.attackHoldTimer = null;
      this.callbacks = {};
    }

    init(callbacks = {}) {
      this.callbacks = callbacks || {};
      this.createInteractButton();
      injectStyles();
    }

    createInteractButton() {
      if (typeof document === 'undefined') return;
      if (document.getElementById('btn-mobile-interact')) {
        this.btnEl = document.getElementById('btn-mobile-interact');
        return;
      }
      const btn = document.createElement('button');
      btn.id = 'btn-mobile-interact';
      btn.type = 'button';
      btn.className = 'knhd-interact-btn hud-interactive';
      btn.innerHTML = `<span class="int-icon">✋</span><span class="int-label">Tương tác</span>`;
      document.body.appendChild(btn);
      this.btnEl = btn;

      let isLongPress = false;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        isLongPress = false;
        btn.classList.add('is-pressed');
        this.holdTimer = setTimeout(() => {
          isLongPress = true;
          if (typeof navigator !== 'undefined' && navigator.vibrate) try { navigator.vibrate(25); } catch (_) {}
          this.triggerInteraction(true);
        }, 320);
      });

      const releaseHandler = (e) => {
        e.preventDefault();
        btn.classList.remove('is-pressed');
        if (this.holdTimer) { clearTimeout(this.holdTimer); this.holdTimer = null; }
        if (!isLongPress) this.triggerInteraction(false);
      };
      btn.addEventListener('pointerup', releaseHandler);
      btn.addEventListener('pointercancel', () => {
        btn.classList.remove('is-pressed');
        if (this.holdTimer) { clearTimeout(this.holdTimer); this.holdTimer = null; }
      });
    }

    bindAttackButtonHold(attackBtnSelector) {
      if (typeof document === 'undefined') return;
      const atkBtn = document.querySelector(attackBtnSelector);
      if (!atkBtn || atkBtn._interactHoldBound) return;
      atkBtn._interactHoldBound = true;

      let startX = 0, startY = 0;
      atkBtn.addEventListener('pointerdown', (e) => {
        startX = e.clientX; startY = e.clientY;
        if (this.attackHoldTimer) clearTimeout(this.attackHoldTimer);
        if (!this.nearestTarget) return;
        this.attackHoldTimer = setTimeout(() => {
          this.attackHoldTimer = null;
          if (typeof navigator !== 'undefined' && navigator.vibrate) try { navigator.vibrate(20); } catch (_) {}
          this.triggerInteraction(false);
        }, 350);
      }, { passive: true });

      atkBtn.addEventListener('pointermove', (e) => {
        if (!this.attackHoldTimer) return;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 14) {
          clearTimeout(this.attackHoldTimer);
          this.attackHoldTimer = null;
        }
      }, { passive: true });

      const cancelAtkHold = () => {
        if (this.attackHoldTimer) { clearTimeout(this.attackHoldTimer); this.attackHoldTimer = null; }
      };
      atkBtn.addEventListener('pointerup', cancelAtkHold, { passive: true });
      atkBtn.addEventListener('pointercancel', cancelAtkHold, { passive: true });
    }

    updateTarget(targetInfo) {
      this.nearestTarget = targetInfo || null;
      if (!this.btnEl) return;
      if (!targetInfo) {
        this.btnEl.classList.remove('is-visible');
        return;
      }
      this.btnEl.classList.add('is-visible');
      const ic = this.btnEl.querySelector('.int-icon');
      const lb = this.btnEl.querySelector('.int-label');
      if (ic) ic.textContent = targetInfo.icon || '✋';
      if (lb) lb.textContent = targetInfo.label || 'Tương tác';
    }

    triggerInteraction(isHold) {
      if (isHold && typeof this.callbacks.onHold === 'function') {
        this.callbacks.onHold(this.nearestTarget);
        return;
      }
      if (typeof this.callbacks.onTap === 'function') {
        this.callbacks.onTap(this.nearestTarget);
      }
    }
  }

  class HotbarAndHandHolding {
    constructor() {
      this.wrapEl = null;
      this.barEl = null;
      this.toastEl = null;
      this.toastTimer = null;
      this.slots = [];
      this.activeIndex = -1;
      this.lastDrawnWeaponId = null;
      this.callbacks = {};
      this.lastKeySig = '';
    }

    init(callbacks = {}) {
      this.callbacks = callbacks || {};
      injectStyles();
      if (typeof document === 'undefined') return;
      if (document.getElementById('knhd-hotbar-wrap')) {
        this.wrapEl = document.getElementById('knhd-hotbar-wrap');
        this.barEl = document.getElementById('knhd-hotbar');
        this.toastEl = document.getElementById('knhd-hotbar-toast');
        return;
      }
      const wrap = document.createElement('div');
      wrap.id = 'knhd-hotbar-wrap';
      wrap.className = 'hud-interactive';
      wrap.innerHTML = `<div id="knhd-hotbar-toast"></div><div id="knhd-hotbar" class="hotbar"></div>`;
      document.body.appendChild(wrap);
      this.wrapEl = wrap;
      this.barEl = wrap.querySelector('#knhd-hotbar');
      this.toastEl = wrap.querySelector('#knhd-hotbar-toast');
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

    selectSlot(idx) {
      const sl = this.slots[idx];
      if (!sl) return;
      if (sl.kind === 'weapon') {
        if (this.activeIndex === idx && !this.stowed) {
          this.stowed = true;
          this.showItemToast('✊ Đã cất: Tay Không');
          if (typeof this.callbacks.onStowWeapon === 'function') this.callbacks.onStowWeapon();
        } else {
          this.stowed = false;
          this.activeIndex = idx;
          this.lastDrawnWeaponId = sl.id;
          this.showItemToast(`${sl.icon || '⚔'} ${sl.name}`);
          if (typeof this.callbacks.onSelectWeapon === 'function') this.callbacks.onSelectWeapon(sl.id);
        }
      } else if (sl.kind === 'place') {
        if (this.activeIndex === idx && this.activePlaceId === sl.id) {
          this.activePlaceId = null;
          this.activeIndex = -1;
          if (typeof this.callbacks.onSelectPlace === 'function') this.callbacks.onSelectPlace(null);
          if (typeof this.callbacks.onDeployPlace === 'function') this.callbacks.onDeployPlace(sl.id);
        } else {
          this.stowed = false;
          this.activeIndex = idx;
          this.activePlaceId = sl.id;
          this.showItemToast(`${sl.icon || '📦'} ${sl.name} (chạm lại để đặt)`);
          if (typeof this.callbacks.onSelectPlace === 'function') this.callbacks.onSelectPlace(sl.id);
        }
      }
      this.lastKeySig = '';
      this.render();
    }

    sync(opts) {
      const o = opts || {};
      const weapons = Array.isArray(o.weapons) ? o.weapons : [];
      const curWpnId = o.activeWeaponId || 'fists';
      const placeables = Array.isArray(o.placeables) ? o.placeables : [];
      const nextSlots = [];

      weapons.filter(w => w && w.id !== 'fists').slice(0, 4).forEach(w => {
        nextSlots.push({
          kind: 'weapon',
          id: w.id,
          icon: w.icon || '⚔',
          name: w.name || w.id,
          durPct: typeof w.durPct === 'number' ? Math.max(0, Math.min(100, w.durPct)) : 100
        });
      });
      placeables.slice(0, 2).forEach(pl => {
        nextSlots.push({
          kind: 'place',
          id: pl.id,
          icon: pl.icon || '🔥',
          name: pl.name || pl.id,
          qty: Number(pl.qty) || 0
        });
      });

      this.slots = nextSlots;
      if (o.ghostPlaceId) {
        this.activePlaceId = o.ghostPlaceId;
        this.activeIndex = nextSlots.findIndex(s => s.kind === 'place' && s.id === o.ghostPlaceId);
      } else {
        this.activePlaceId = null;
        if (curWpnId === 'fists') {
          this.stowed = true;
          this.activeIndex = -1;
        } else {
          this.stowed = false;
          this.activeIndex = nextSlots.findIndex(s => s.kind === 'weapon' && s.id === curWpnId);
        }
      }

      const sig = JSON.stringify([nextSlots, this.activeIndex, this.stowed]);
      if (sig === this.lastKeySig) return;
      this.lastKeySig = sig;
      this.render();
    }

    render() {
      if (!this.barEl) return;
      this.barEl.textContent = '';
      this.slots.forEach((sl, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'knhd-hb-slot' + (idx === this.activeIndex && !this.stowed ? ' is-active' : '');
        b.title = sl.name;
        const k = document.createElement('span');
        k.className = 'hb-key';
        k.textContent = String(idx + 1);
        const ic = document.createElement('span');
        ic.className = 'hb-ic';
        ic.textContent = sl.icon || '📦';
        b.appendChild(k);
        b.appendChild(ic);
        if (sl.kind === 'place') {
          const qt = document.createElement('span');
          qt.className = 'hb-qt';
          qt.textContent = String(sl.qty || 0);
          b.appendChild(qt);
        } else {
          const dur = document.createElement('div');
          dur.className = 'hb-dur';
          const fill = document.createElement('i');
          fill.style.width = `${sl.durPct}%`;
          fill.style.background = sl.durPct > 50 ? '#5be068' : sl.durPct > 20 ? '#ffd859' : '#ff5e57';
          dur.appendChild(fill);
          b.appendChild(dur);
        }
        b.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.selectSlot(idx);
        });
        this.barEl.appendChild(b);
      });
    }

    static drawGhostPreview(ctx, placeId, x, y, valid, timeSec) {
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
      ctx.setLineDash([]);
      if (placeId === 'dino_gate') {
        ctx.fillRect(x - 24, y - 34, 8, 34);
        ctx.fillRect(x + 16, y - 34, 8, 34);
        ctx.fillRect(x - 26, y - 40, 52, 9);
      } else {
        ctx.fillRect(x - 10, y - 8, 20, 8);
        ctx.fillRect(x - 5, y - 20, 10, 12);
      }
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#0b0d12';
      ctx.fillText(placeId === 'dino_gate' ? '⛩ Đặt Cổng Bẫy' : '🔥 Đặt Lửa Trại', x + 1, y - (placeId === 'dino_gate' ? 46 : 26));
      ctx.fillStyle = col;
      ctx.fillText(placeId === 'dino_gate' ? '⛩ Đặt Cổng Bẫy' : '🔥 Đặt Lửa Trại', x, y - (placeId === 'dino_gate' ? 47 : 27));
      ctx.restore();
    }
  }

  const EXPORT = {
    TapAimController,
    MobileInteractSystem,
    HotbarAndHandHolding,
    injectStyles
  };

  global.KNHD_PATCH_V145 = EXPORT;
  global.KNG.PatchV145 = EXPORT;
})(typeof window !== 'undefined' ? window : globalThis);
