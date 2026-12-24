/**
 * ============================================================================
 *  KỶ NGUYÊN HOANG DÃ — SKILL AIM & VFX ANCHOR SYNC ENGINE (v1.0.0)
 *  File: data/models/skill_aim_vfx_sync.js
 * ============================================================================
 *  Module độc lập nối tiếp cho `data/models/pixelfx_vfx_engine.js`.
 *  Tự động hook sạch vào:
 *    - window.KNG.PixelFxVFX (spawn / spawnBeam / update)
 *    - window.KNG.Render     (render -> vẽ Vòng Ngắm Chiến Thuật 2.5D & Target Lock)
 *    - window.KNG.SkillAim   (API điều khiển Hold-to-Aim & Anchor Sync PC/Mobile)
 *
 *  KỶ LUẬT HIỆU NĂNG 120-240FPS+:
 *    - 0% ctx.shadowBlur (tuyệt đối không dùng blur phần mềm)
 *    - ctx.imageSmoothingEnabled = false (pixel art sắc gọn)
 *    - 0 cấp phát bộ nhớ / GC mỗi frame (tái sử dụng scratch objects & pre-baked stamps)
 * ============================================================================
 */
(function (global) {
  'use strict';

  const root = global || (typeof window !== 'undefined' ? window : globalThis);
  if (!root.KNG) root.KNG = {};
  const KNG = root.KNG;

  // Chống nạp trùng
  if (KNG.SkillAim && KNG.SkillAim._installed && KNG.SkillAim.version === '1.0.0') {
    return;
  }

  // ==========================================================================
  // 1. HẰNG SỐ & CẤU HÌNH CHIẾN THUẬT
  // ==========================================================================
  const VERSION = '1.0.0';
  const QUICK_TAP_MS = 160;        // < 160ms = Quick Tap (Smart Auto-Target & tung chiêu ngay)
  const DRAG_THRESHOLD_PX = 12;    // Kéo tay > 12px trên Mobile chuyển ngay sang Hold-to-Aim
  const ISO_GROUND_RATIO = 0.72;   // Tỷ lệ nén trục Y mặt đất 2.5D
  const TWO_PI = Math.PI * 2;

  // Bán kính gốc tham chiếu (px) của các VFX AoE trong PixelFxVFX (scale = 1.0)
  // Dùng để đồng bộ `scale` sóng chấn động khớp 100% bán kính sát thương `aoeRadius`
  const BASE_AOE_RADIUS_PX = {
    'ground-slam': 56,
    'stomp': 56,
    'earth-spike': 52,
    'shockwave': 58,
    'fire-ring': 60,
    'frost-nova': 62,
    'emp-blast': 64,
    'chronos-pulse': 64,
    'aether-burst': 64,
    'healing-ring': 58,
    'poison-cloud': 56,
    'big-explosion': 62,
    'dark-explosion': 62
  };

  // Phân loại hiệu ứng theo điểm neo giải phẫu học
  const EFFECT_ANCHOR_CLASS = {
    // Miệng / Mõm / Hơi thở / Phun độc / Gầm
    'fire-breath': 'mouth',
    'frost-breath': 'mouth',
    'acid-splash': 'mouth',
    'poison-cloud': 'mouth_or_ground',
    // Quật đuôi phía sau hông (angle + PI)
    'tail-whip': 'tail',
    'tail_whip': 'tail',
    // Dậm chân / Đập đất / AoE mặt đất (Bottom-Center Foot Anchor)
    'ground-slam': 'foot_aoe',
    'stomp': 'foot_aoe',
    'earth-spike': 'foot_aoe',
    'shockwave': 'foot_aoe',
    'fire-ring': 'foot_aoe',
    'frost-nova': 'foot_aoe',
    'emp-blast': 'foot_aoe',
    'chronos-pulse': 'foot_aoe',
    'aether-burst': 'foot_aoe',
    'healing-ring': 'foot_aoe',
    // Cận chiến tay cầm / vai 360°
    'claw-swipe': 'melee_grip',
    'double-slash': 'melee_grip',
    'heavy-cleave': 'melee_grip',
    'scythe-reap': 'melee_grip',
    'hammer-smash': 'melee_grip',
    'dagger-flurry': 'melee_grip',
    // Tia lửa đầu nòng / Đầu cung / Tia năng lượng
    'hit-flash': 'muzzle_or_hit',
    'bullet-tracer': 'muzzle',
    'arrow': 'muzzle',
    'ice-lance': 'muzzle',
    'cannonball': 'muzzle',
    'cannon-shot': 'muzzle',
    'plasma-ball': 'muzzle',
    'energy-disc': 'muzzle',
    'arcane-beam': 'muzzle'
  };

  // Bảng thông số độ dài nòng & độ cao tay cầm 2.5D cho vũ khí nhân vật
  const WEAPON_MUZZLE_PRESETS = {
    pistol:  { len: 22, elevY: 16, grip: 14 },
    rifle:   { len: 32, elevY: 17, grip: 16 },
    sniper:  { len: 38, elevY: 17, grip: 16 },
    shotgun: { len: 30, elevY: 16, grip: 16 },
    railgun: { len: 36, elevY: 18, grip: 16 },
    plasma:  { len: 32, elevY: 17, grip: 16 },
    cannon:  { len: 34, elevY: 18, grip: 16 },
    bow:     { len: 24, elevY: 18, grip: 15 },
    crossbow:{ len: 26, elevY: 17, grip: 15 },
    melee:   { len: 24, elevY: 15, grip: 22 }
  };

  // Bảng màu chiến thuật theo nguyên tố (không dùng shadowBlur, tạo tương phản bằng viền đen 1px)
  const TELEGRAPH_PALETTES = {
    default:   { stroke: '#00f7ff', fill: 'rgba(0, 247, 255, 0.14)', core: '#d8ffff', rim: '#072a36' },
    fire:      { stroke: '#ff7b29', fill: 'rgba(255, 108, 36, 0.16)', core: '#ffe6b0', rim: '#3b1205' },
    ice:       { stroke: '#6eeeff', fill: 'rgba(110, 238, 255, 0.15)', core: '#eefcff', rim: '#0b2b3d' },
    lightning: { stroke: '#ffe14d', fill: 'rgba(255, 225, 77, 0.15)', core: '#fffbe0', rim: '#332804' },
    poison:    { stroke: '#6eff5b', fill: 'rgba(110, 255, 91, 0.15)', core: '#e2ffd9', rim: '#0d2e08' },
    nature:    { stroke: '#7cff6b', fill: 'rgba(124, 255, 107, 0.15)', core: '#e6ffe0', rim: '#0d2e08' },
    aether:    { stroke: '#00f7ff', fill: 'rgba(0, 247, 255, 0.16)', core: '#e6ffff', rim: '#062633' },
    shadow:    { stroke: '#c76bff', fill: 'rgba(199, 107, 255, 0.16)', core: '#f3d9ff', rim: '#240836' },
    earth:     { stroke: '#ffb84d', fill: 'rgba(255, 184, 77, 0.16)', core: '#fff0d1', rim: '#362105' },
    gold:      { stroke: '#ffd84d', fill: 'rgba(255, 216, 77, 0.16)', core: '#fff7d1', rim: '#362804' },
    cancel:    { stroke: '#ff3b4e', fill: 'rgba(255, 48, 68, 0.22)', core: '#ffd1d6', rim: '#3d070e' }
  };

  // ==========================================================================
  // 2. SCRATCH OBJECTS & PRE-BAKED PIXEL STAMPS (ZERO GC PER FRAME)
  // ==========================================================================
  const _anchorOut = { x: 0, y: 0, angle: 0, scale: 1, kind: 'default', flipped: false };
  const _targetOut = { entity: null, dist: 0, score: 0 };
  const _muzzleOut = { x: 0, y: 0, angle: 0 };
  const _worldPt   = { x: 0, y: 0 };
  const _screenPt  = { x: 0, y: 0 };

  let _liveState = null;       // Cập nhật tự động mỗi frame qua hook Render.render
  let _lastViewW = 1280;
  let _lastViewH = 720;
  let _stampCache = null;      // Pre-baked pixel reticle & lock-bracket stamps (Offscreen Canvas)

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= TWO_PI;
    while (a < -Math.PI) a += TWO_PI;
    return a;
  }

  function nowMs() {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  }

  function makeCanvas(w, h) {
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    return null;
  }

  /**
   * Pre-bake các icon pixel sắc gọn 1 lần (hồng tâm trung tâm, mũi tên hướng, góc khóa mục tiêu)
   * Để trong vòng lặp render() chỉ gọi drawImage (0 shadowBlur, 0 cấp phát).
   */
  function ensureStamps() {
    if (_stampCache) return _stampCache;
    _stampCache = {};
    const keys = ['default', 'fire', 'ice', 'lightning', 'poison', 'aether', 'gold', 'cancel'];
    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      const pal = TELEGRAPH_PALETTES[key] || TELEGRAPH_PALETTES.default;
      const c = makeCanvas(24, 24);
      if (!c) continue;
      const g = c.getContext('2d');
      if (!g) continue;
      g.imageSmoothingEnabled = false;
      // Viền đen 1px + chữ thập hồng tâm pixel sắc nét
      g.fillStyle = pal.rim;
      g.fillRect(10, 1, 4, 8);
      g.fillRect(10, 15, 4, 8);
      g.fillRect(1, 10, 8, 4);
      g.fillRect(15, 10, 8, 4);
      g.fillRect(9, 9, 6, 6);
      // Lõi màu chính
      g.fillStyle = pal.stroke;
      g.fillRect(11, 2, 2, 6);
      g.fillRect(11, 16, 2, 6);
      g.fillRect(2, 11, 6, 2);
      g.fillRect(16, 11, 6, 2);
      // Điểm sáng tâm 2x2
      g.fillStyle = pal.core;
      g.fillRect(11, 11, 2, 2);
      _stampCache[key] = c;
    }
    return _stampCache;
  }

  // ==========================================================================
  // 3. PHẦN 1: KHÓA CHUẨN ĐIỂM NEO & HƯỚNG TUNG CHIÊU 100%
  // ==========================================================================

  function getActorBodyRadius(actor, spec) {
    if (KNG.getHurtboxRadius && actor && spec) {
      try {
        const r = KNG.getHurtboxRadius(actor, spec);
        if (r > 0) return r;
      } catch (_) {}
    }
    const tier = (spec && spec.sizeTier) || 2;
    const base = tier <= 1 ? 16 : (tier === 2 ? 24 : (tier === 3 ? 34 : 46));
    const sc = (actor && actor.scale) || 1;
    return base * sc * (actor && actor.isBoss ? 1.35 : 1.0);
  }

  function classifyWeaponMuzzle(w) {
    if (!w) return WEAPON_MUZZLE_PRESETS.melee;
    const id = String(w.id || '').toLowerCase();
    if (w.mode === 'melee') return WEAPON_MUZZLE_PRESETS.melee;
    if (id.indexOf('rail') >= 0 || id.indexOf('ion') >= 0 || id.indexOf('aether') >= 0) return WEAPON_MUZZLE_PRESETS.railgun;
    if (id.indexOf('plasma') >= 0 || id.indexOf('emp') >= 0 || id.indexOf('laser') >= 0) return WEAPON_MUZZLE_PRESETS.plasma;
    if (id.indexOf('cannon') >= 0 || id.indexOf('rocket') >= 0 || id.indexOf('launcher') >= 0) return WEAPON_MUZZLE_PRESETS.cannon;
    if (id.indexOf('sniper') >= 0 || id.indexOf('longneck') >= 0) return WEAPON_MUZZLE_PRESETS.sniper;
    if (id.indexOf('shotgun') >= 0 || id.indexOf('blunder') >= 0) return WEAPON_MUZZLE_PRESETS.shotgun;
    if (id.indexOf('crossbow') >= 0) return WEAPON_MUZZLE_PRESETS.crossbow;
    if (id.indexOf('bow') >= 0 || id.indexOf('sling') >= 0 || id.indexOf('blowgun') >= 0) return WEAPON_MUZZLE_PRESETS.bow;
    if (id.indexOf('rifle') >= 0 || id.indexOf('assault') >= 0 || id.indexOf('smg') >= 0) return WEAPON_MUZZLE_PRESETS.rifle;
    return WEAPON_MUZZLE_PRESETS.pistol;
  }

  function getActiveHeroWeapon(state) {
    if (!state || !state.player) return null;
    const wList = KNG.WEAPONS;
    if (Array.isArray(wList)) {
      const wid = state.player.weaponId;
      for (let i = 0; i < wList.length; i++) {
        if (wList[i] && wList[i].id === wid) return wList[i];
      }
      return wList[0] || null;
    }
    return null;
  }

  /**
   * Tính chính xác điểm neo `mouthAnchor` của sinh vật / Boss theo vector hướng ngắm (atan2).
   */
  function computeMouthAnchor(actor, spec, ang, out) {
    const res = out || _anchorOut;
    const ax = actor ? (actor.x || 0) : 0;
    const ay = actor ? (actor.y || 0) : 0;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const dir = (Math.abs(cosA) >= Math.abs(sinA))
      ? (cosA >= 0 ? 'right' : 'left')
      : (sinA >= 0 ? 'down' : 'up');

    const R = KNG.Render;
    if (R && typeof R.getCreatureAnchor === 'function' && actor && spec) {
      try {
        const ma = R.getCreatureAnchor(actor, spec, 'mouthAnchor', dir);
        if (ma && Number.isFinite(ma.x) && Number.isFinite(ma.y)) {
          res.x = ma.x + cosA * 4;
          res.y = ma.y + sinA * 3;
          res.angle = ang;
          return res;
        }
        const ha = R.getCreatureAnchor(actor, spec, 'headAnchor', dir);
        if (ha && Number.isFinite(ha.x) && Number.isFinite(ha.y)) {
          const snout = (spec.sizeTier || 2) >= 3 ? 18 : 12;
          res.x = ha.x + cosA * snout;
          res.y = ha.y + sinA * (snout * 0.72);
          res.angle = ang;
          return res;
        }
      } catch (_) {}
    }

    const r = getActorBodyRadius(actor, spec);
    const headElev = (spec && spec.habitat === 'air') ? 18 : Math.min(26, 8 + r * 0.32);
    res.x = ax + cosA * (r * 0.92);
    res.y = ay - headElev + sinA * (r * 0.62);
    res.angle = ang;
    return res;
  }

  /**
   * Tính chính xác tâm quét đuôi (`tail_whip`) phía sau hông/đuôi và ép hướng `angle + Math.PI`.
   * Tuyệt đối không cho hiệu ứng quật đuôi nổ phía trước mặt thú!
   */
  function computeTailAnchor(actor, spec, facingAng, out) {
    const res = out || _anchorOut;
    const ax = actor ? (actor.x || 0) : 0;
    const ay = actor ? (actor.y || 0) : 0;
    const rearAng = wrapAngle(facingAng + Math.PI);
    const r = getActorBodyRadius(actor, spec);

    const R = KNG.Render;
    if (R && typeof R.getCreatureAnchor === 'function' && actor && spec) {
      try {
        const dir = Math.cos(facingAng) >= 0 ? 'right' : 'left';
        const ta = R.getCreatureAnchor(actor, spec, 'tailAnchor', dir);
        if (ta && Number.isFinite(ta.x) && Number.isFinite(ta.y)) {
          res.x = ta.x + Math.cos(rearAng) * (r * 0.25);
          res.y = ta.y + Math.sin(rearAng) * (r * 0.2);
          res.angle = rearAng;
          res.flipped = true;
          return res;
        }
      } catch (_) {}
    }

    // Tâm hông/đuôi ở phía sau hướng mặt thú
    res.x = ax + Math.cos(rearAng) * (r * 0.68);
    res.y = ay + Math.sin(rearAng) * (r * 0.52) - 4;
    res.angle = rearAng;
    res.flipped = true;
    return res;
  }

  /**
   * Tính tâm chân chạm đất (`Bottom-Center Foot Anchor`) và đồng bộ `scale` khớp 100% `aoeRadius`.
   */
  function computeFootAoeAnchor(actor, spec, aoeRadius, effectId, out) {
    const res = out || _anchorOut;
    const ax = actor ? (actor.x || 0) : 0;
    const ay = actor ? (actor.y || 0) : 0;
    // Bù nhẹ xuống chân chạm mặt đất 2.5D
    const footOffsetY = (actor && actor.isBoss) ? 8 : 4;
    res.x = ax;
    res.y = ay + footOffsetY;
    res.angle = 0;

    if (aoeRadius && aoeRadius > 0) {
      const baseR = BASE_AOE_RADIUS_PX[effectId] || 56;
      res.scale = clamp(aoeRadius / baseR, 0.5, 3.4);
    } else {
      res.scale = 1.0;
    }
    return res;
  }

  /**
   * Tính điểm đầu nòng súng / mũi cung / vai cầm vũ khí cận chiến 360° cho Nhân vật (có bù độ cao 2.5D).
   */
  function computeHeroWeaponAnchor(player, weapon, ang, isRanged, mounted, out) {
    const res = out || _muzzleOut;
    const px = player ? (player.x || 0) : 0;
    const py = player ? (player.y || 0) : 0;
    const preset = classifyWeaponMuzzle(weapon);
    const mountElev = mounted ? 22 : 0;
    const elevY = preset.elevY + mountElev;
    const reach = isRanged ? preset.len : preset.grip;

    res.x = px + Math.cos(ang) * reach;
    res.y = (py - elevY) + Math.sin(ang) * (reach * ISO_GROUND_RATIO);
    res.angle = ang;
    return res;
  }

  /**
   * Tự động dò tìm thực thể vừa tung đòn (nếu caller không truyền `opts.actor` / `opts.caster`)
   * với độ phức tạp O(N) nhẹ và 0 cấp phát bộ nhớ.
   */
  function inferNearestCaster(state, x, y, effectClass) {
    if (!state) return null;
    const p = state.player;
    let best = null;
    let bestD2 = 160 * 160;

    if (p) {
      const dx = p.x - x;
      const dy = p.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = p;
      }
    }

    // Ưu tiên sinh vật đang trong khung animation tấn công (lungeT > 0.55)
    const ents = state.entities;
    if (ents && ents.length) {
      for (let i = 0; i < ents.length; i++) {
        const e = ents[i];
        if (!e || e.dead) continue;
        const dx = e.x - x;
        const dy = e.y - y;
        const d2 = dx * dx + dy * dy;
        const bonus = (e.lungeT && e.lungeT > 0.55) ? 0.35 : 1.0;
        if (d2 * bonus < bestD2 && d2 < 210 * 210) {
          bestD2 = d2 * bonus;
          best = e;
        }
      }
    }

    // Nếu là thú cưỡi của người chơi
    if (best === p && state.mounted && state.activePet && (effectClass === 'mouth' || effectClass === 'tail' || effectClass === 'foot_aoe')) {
      return {
        x: p.x,
        y: p.y,
        dir: p.dir,
        aimAngle: p.aimAngle,
        scale: 1,
        isMountedPlayer: true,
        spec: KNG.CREATURE_MAP ? KNG.CREATURE_MAP[state.activePet.creatureId] : null
      };
    }
    return best;
  }

  /**
   * Bộ chuẩn hóa trung tâm trước khi gọi PixelFxVFX.spawn / spawnBeam.
   * Không cấp phát object mới — ghi trực tiếp vào `_anchorOut`.
   */
  function resolveVfxSpawn(effectId, x, y, opts, state) {
    const o = opts || {};
    _anchorOut.x = x;
    _anchorOut.y = y;
    _anchorOut.angle = (typeof o.angle === 'number' && Number.isFinite(o.angle)) ? o.angle : 0;
    _anchorOut.scale = (typeof o.scale === 'number' && o.scale > 0) ? o.scale : 1;
    _anchorOut.kind = 'passthrough';
    _anchorOut.flipped = false;

    if (o.skipAnchorSync) return _anchorOut;

    const st = o.state || state || _liveState;
    const anchorHint = o.anchorType || o.attackStyle || EFFECT_ANCHOR_CLASS[effectId] || null;
    if (!anchorHint) return _anchorOut;

    const explicitActor = o.actor || o.caster || null;
    const actor = explicitActor || inferNearestCaster(st, x, y, anchorHint);
    const spec = o.spec || (actor && actor.spec) ||
      (actor && actor.creatureId && KNG.CREATURE_MAP ? KNG.CREATURE_MAP[actor.creatureId] : null);
    const isHero = !!(st && st.player && actor === st.player && !st.mounted);

    // 1) BITE / BREATH / ROAR / SPIT -> Khóa chuẩn mouthAnchor theo vector atan2
    if (anchorHint === 'mouth' || anchorHint === 'bite' || anchorHint === 'breath' || anchorHint === 'roar' || anchorHint === 'spit') {
      if (actor && spec) {
        const ang = (typeof o.angle === 'number')
          ? o.angle
          : (typeof actor.lungeAng === 'number' ? actor.lungeAng : (actor.aimAngle || Math.atan2(y - actor.y, x - actor.x)));
        computeMouthAnchor(actor, spec, ang, _anchorOut);
        _anchorOut.kind = 'mouth';
        return _anchorOut;
      }
    }

    // 2) TAIL WHIP -> Khóa tâm phía sau hông/đuôi và đảo hướng (angle + Math.PI) nếu đang hướng về trước mặt
    if (anchorHint === 'tail' || anchorHint === 'tail_whip' || anchorHint === 'tail_swipe') {
      if (actor) {
        const facingAng = (typeof actor.aimAngle === 'number')
          ? actor.aimAngle
          : (typeof actor.lungeAng === 'number' ? actor.lungeAng : _anchorOut.angle);
        // Nếu caller đã tự cộng PI rồi (chênh lệch > 95° so với mặt thú) thì giữ nguyên rearAng; ngược lại đảo +PI
        const diff = Math.abs(wrapAngle(_anchorOut.angle - facingAng));
        const baseFacing = diff > 1.65 ? wrapAngle(_anchorOut.angle - Math.PI) : facingAng;
        computeTailAnchor(actor, spec, baseFacing, _anchorOut);
        _anchorOut.kind = 'tail';
        return _anchorOut;
      }
    }

    // 3) STOMP / SLAM / LEAP_LAND / AOE -> Khóa Bottom-Center Foot Anchor + đồng bộ scale 100% theo aoeRadius
    if (anchorHint === 'foot_aoe' || anchorHint === 'stomp' || anchorHint === 'slam' || anchorHint === 'leap_land') {
      const aoeR = o.aoeRadius || o.radius || 0;
      if (o.groundTarget && Number.isFinite(x) && Number.isFinite(y)) {
        // AoE chọn vùng từ xa: giữ đúng tọa độ chọn vùng, chỉ khóa scale theo aoeRadius
        _anchorOut.x = x;
        _anchorOut.y = y;
        if (aoeR > 0) {
          const baseR = BASE_AOE_RADIUS_PX[effectId] || 56;
          _anchorOut.scale = clamp(aoeR / baseR, 0.5, 3.4);
        }
        _anchorOut.kind = 'ground_aoe';
        return _anchorOut;
      }
      if (actor) {
        // Chỉ neo vào chân caster nếu hiệu ứng nổ gần caster (không phải AoE đặt ở xa)
        const d2 = (actor.x - x) * (actor.x - x) + (actor.y - y) * (actor.y - y);
        if (explicitActor || d2 < 95 * 95) {
          computeFootAoeAnchor(actor, spec, aoeR, effectId, _anchorOut);
          if (!aoeR && o.scale) _anchorOut.scale = o.scale;
          _anchorOut.kind = 'foot_aoe';
          return _anchorOut;
        }
      }
      if (aoeR > 0) {
        const baseR = BASE_AOE_RADIUS_PX[effectId] || 56;
        _anchorOut.scale = clamp(aoeR / baseR, 0.5, 3.4);
      }
      return _anchorOut;
    }

    // 4) VŨ KHÍ CẬN CHIẾN NHÂN VẬT -> Bám đúng tâm xoay vai/tay cầm 360°
    if (anchorHint === 'melee_grip' && isHero) {
      const w = o.weapon || getActiveHeroWeapon(st);
      const ang = (typeof o.angle === 'number') ? o.angle : (st.player.aimAngle || 0);
      computeHeroWeaponAnchor(st.player, w, ang, false, false, _muzzleOut);
      _anchorOut.x = _muzzleOut.x;
      _anchorOut.y = _muzzleOut.y;
      _anchorOut.angle = ang;
      _anchorOut.kind = 'melee_grip';
      return _anchorOut;
    }

    // 5) TIA LỬA ĐẦU NÒNG / ĐẠN BẮN NHÂN VẬT -> Đầu mũi súng/cung (có bù độ cao tay cầm 2.5D)
    if ((anchorHint === 'muzzle' || (anchorHint === 'muzzle_or_hit' && o.isMuzzle)) && st && st.player) {
      const d2p = (st.player.x - x) * (st.player.x - x) + (st.player.y - y) * (st.player.y - y);
      if (explicitActor === st.player || d2p < 55 * 55) {
        const w = o.weapon || getActiveHeroWeapon(st);
        const ang = (typeof o.angle === 'number') ? o.angle : (st.player.aimAngle || 0);
        computeHeroWeaponAnchor(st.player, w, ang, true, !!st.mounted, _muzzleOut);
        _anchorOut.x = _muzzleOut.x;
        _anchorOut.y = _muzzleOut.y;
        _anchorOut.angle = ang;
        _anchorOut.kind = 'muzzle';
        return _anchorOut;
      }
    }

    return _anchorOut;
  }

  /**
   * Chuẩn hóa điểm xuất phát của đạn người chơi mới bắn ra (không để đạn xuất phát từ dưới chân).
   */
  function syncFreshProjectiles(state) {
    if (!state || !state.projectiles || !state.player) return;
    const p = state.player;
    const projs = state.projectiles;
    const w = getActiveHeroWeapon(state);
    for (let i = 0; i < projs.length; i++) {
      const pr = projs[i];
      if (!pr || pr._muzzleSynced) continue;
      pr._muzzleSynced = true;
      // Chỉ chỉnh đạn của người chơi vừa xuất phát sát chân (cách player < 28px)
      if (pr.fromEnemy || pr.enemy) continue;
      const dx = pr.x - p.x;
      const dy = pr.y - p.y;
      if (dx * dx + dy * dy <= 28 * 28) {
        const ang = Math.atan2(pr.vy || 0, pr.vx || 1);
        computeHeroWeaponAnchor(p, w, ang, true, !!state.mounted, _muzzleOut);
        pr.x = _muzzleOut.x;
        pr.y = _muzzleOut.y;
      }
    }
  }

  // ==========================================================================
  // 4. PHẦN 2: HỆ THỐNG HOLD-TO-AIM & TARGET LOCK (PC + MOBILE)
  // ==========================================================================

  // Trạng thái ngắm dùng chung (0 cấp phát mỗi frame)
  const aimState = {
    active: false,
    slot: null,             // 'atk1' | 'skillQ' | 'skillC'
    source: null,           // 'key' | 'mouse' | 'touch'
    keyCode: null,
    touchId: null,
    startAt: 0,
    isHolding: false,       // true khi >= 160ms hoặc kéo > 12px
    inCancelZone: false,
    // Cấu hình kỹ năng đang ngắm
    shape: 'line',          // 'line' | 'cone' | 'aoe'
    maxRange: 260,
    aoeRadius: 68,
    halfArc: 0.65,
    isTailRear: false,
    palette: 'default',
    label: '',
    // Tọa độ ngắm thế giới & màn hình
    originX: 0,
    originY: 0,
    angle: 0,
    targetX: 0,
    targetY: 0,
    touchOriginX: 0,
    touchOriginY: 0,
    dragDist: 0,
    // Mục tiêu đang khóa (Target Lock)
    lockedEntity: null,
    // Cờ chống lặp khi tung chiêu thật
    _dispatching: false
  };

  /**
   * Quét mục tiêu hợp lệ tốt nhất (Smart Auto-Target cho Quick Tap & Target Lock cho Hold-to-Aim).
   * Trả về `_targetOut` (không cấp phát object).
   */
  function findSmartTarget(state, ox, oy, aimAng, maxRange, halfArc, cursorX, cursorY, preferCursor) {
    _targetOut.entity = null;
    _targetOut.dist = Infinity;
    _targetOut.score = Infinity;
    if (!state || !state.entities || !state.entities.length) return _targetOut;

    const ents = state.entities;
    const rangePad = maxRange + 36;
    const rangePad2 = rangePad * rangePad;

    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (!e || e.dead || e.sleeping || e.hackable || e.isAlly || e.isTamed) continue;
      const dx = e.x - ox;
      const dy = e.y - oy;
      const d2 = dx * dx + dy * dy;
      if (d2 > rangePad2) continue;
      const d = Math.sqrt(d2);

      let score;
      if (preferCursor) {
        // Chế độ Hold-to-Aim: ưu tiên kẻ địch gần hồng tâm / đường ngắm nhất
        const cdx = e.x - cursorX;
        const cdy = e.y - cursorY;
        const cd = Math.sqrt(cdx * cdx + cdy * cdy);
        if (cd > Math.max(92, (aimState.aoeRadius || 68) * 1.45)) continue;
        score = cd;
      } else {
        // Chế độ Quick Tap (<160ms): ưu tiên mục tiêu gần nhất nằm trong góc nhìn trước mặt
        const angToE = Math.atan2(dy, dx);
        const diff = Math.abs(wrapAngle(angToE - aimAng));
        const maxAng = Math.max(halfArc || 0.85, 0.95);
        if (diff > maxAng && d > 75) continue;
        score = d * (1 + diff * 0.75);
      }

      if (score < _targetOut.score) {
        _targetOut.entity = e;
        _targetOut.dist = d;
        _targetOut.score = score;
      }
    }
    return _targetOut;
  }

  /**
   * Suy luận cấu hình Telegraph (hình dáng, tầm xa, góc mở, bán kính AoE, bảng màu)
   * cho đúng kỹ năng Tướng hoặc Thú Cưỡi hiện tại.
   */
  function resolveSkillDescriptor(state, slot) {
    const p = state && state.player;
    const mounted = !!(state && state.mounted && state.activePet);
    const desc = {
      shape: 'line',
      maxRange: 260,
      aoeRadius: 64,
      halfArc: 0.65,
      isTailRear: false,
      palette: 'default',
      label: 'Kỹ Năng'
    };

    if (!p) return desc;

    if (mounted) {
      const pet = state.activePet;
      const msp = KNG.CREATURE_MAP ? KNG.CREATURE_MAP[pet.creatureId] : null;
      const elem = (pet.element || (msp && msp.mecha ? 'aether' : 'default')).toLowerCase();
      desc.palette = TELEGRAPH_PALETTES[elem] ? elem : 'gold';

      if (slot === 'atk1') {
        const prof = (KNG.getAttackProfile && msp) ? KNG.getAttackProfile(msp) : null;
        desc.shape = 'cone';
        desc.maxRange = (prof && prof.meleeReach ? prof.meleeReach : 56) + getActorBodyRadius(p, msp);
        desc.halfArc = 0.96; // ~110° front cone
        desc.label = (pet.name || 'Thú') + ' • Đòn 1';
        return desc;
      }

      if (slot === 'skillQ') {
        const sec = (KNG.getCreatureSecondaryProfile && msp) ? KNG.getCreatureSecondaryProfile(msp) : null;
        const prof = (KNG.getAttackProfile && msp) ? KNG.getAttackProfile(msp) : null;
        const isTail = sec ? sec.type === 'tail_swipe' : !!(prof && prof.attackStyle === 'tail_whip');
        if (isTail) {
          desc.shape = 'cone';
          desc.isTailRear = true;
          desc.maxRange = (sec && sec.reach) || ((prof && prof.meleeReach ? prof.meleeReach : 56) + 28);
          desc.halfArc = (sec && sec.halfArc) || 1.35; // ~155° rear tail sweep
          desc.palette = (sec && sec.palette) || 'gold';
          desc.label = (sec && sec.name) || 'Quật Đuôi';
        } else {
          desc.shape = 'aoe';
          desc.maxRange = 0; // Tâm tại chân thú (Stomp AoE)
          desc.aoeRadius = (sec && sec.radius) || (getActorBodyRadius(p, msp) + 68);
          desc.palette = (sec && sec.palette) || 'earth';
          desc.label = (sec && sec.name) || 'Dậm Đất AoE';
        }
        return desc;
      }

      // slot === 'skillC' -> Chiêu Đặc Biệt / Sinh Học Thú
      const spSkill = (KNG.getCreatureSpecial && msp) ? KNG.getCreatureSpecial(msp, pet.element) : null;
      if (spSkill) {
        const pat = String(spSkill.pattern || spSkill.type || '').toLowerCase();
        desc.maxRange = spSkill.range || 300;
        desc.label = spSkill.name || 'Chiêu Đặc Biệt';
        if (pat.indexOf('aoe') >= 0 || pat.indexOf('nova') >= 0 || pat.indexOf('leap') >= 0 || pat.indexOf('slam') >= 0 || pat.indexOf('ring') >= 0 || pat.indexOf('meteor') >= 0) {
          desc.shape = 'aoe';
          desc.aoeRadius = spSkill.radius || spSkill.aoeRadius || 84;
        } else if (pat.indexOf('cone') >= 0 || pat.indexOf('breath') >= 0 || pat.indexOf('fan') >= 0) {
          desc.shape = 'cone';
          desc.halfArc = spSkill.halfArc || 0.46;
        } else {
          desc.shape = 'line';
        }
      } else {
        desc.shape = 'aoe';
        desc.maxRange = 0;
        desc.aoeRadius = 110;
        desc.label = 'Tiếng Gầm';
      }
      return desc;
    }

    // KHÔNG CƯỠI THÚ (NHÂN VẬT)
    if (slot === 'atk1') {
      const w = getActiveHeroWeapon(state);
      if (w && w.mode === 'melee') {
        desc.shape = 'cone';
        desc.maxRange = (w.range || 68) + 12;
        desc.halfArc = 0.85;
        desc.palette = 'gold';
      } else {
        desc.shape = 'line';
        desc.maxRange = (w && w.range) ? w.range : 320;
        desc.palette = 'default';
      }
      desc.label = (w && w.name) || 'Tấn Công';
      return desc;
    }

    const heroes = KNG.HEROES || [];
    let hero = heroes[0] || null;
    for (let i = 0; i < heroes.length; i++) {
      if (heroes[i] && heroes[i].id === p.heroId) { hero = heroes[i]; break; }
    }

    if (slot === 'skillQ' && hero) {
      desc.label = hero.skillName || 'Kỹ Năng Q';
      if (hero.skillType === 'arrow_fan') {
        desc.shape = 'cone';
        desc.maxRange = 340;
        desc.halfArc = 0.52;
        desc.palette = 'nature';
      } else if (hero.skillType === 'deploy_turret') {
        desc.shape = 'aoe';
        desc.maxRange = 280;
        desc.aoeRadius = 56;
        desc.palette = 'aether';
      } else if (hero.skillType === 'jet_shield') {
        desc.shape = 'aoe';
        desc.maxRange = 0;
        desc.aoeRadius = 150;
        desc.palette = 'aether';
      } else if (hero.skillType === 'beast_aura') {
        desc.shape = 'aoe';
        desc.maxRange = 0;
        desc.aoeRadius = 135;
        desc.palette = 'gold';
      } else {
        desc.shape = 'aoe';
        desc.maxRange = 260;
        desc.aoeRadius = 72;
        desc.palette = 'default';
      }
      return desc;
    }

    // slot === 'skillC' khi đi bộ (nếu có chiêu phụ hoặc ném/kỹ năng đặc biệt)
    desc.shape = 'line';
    desc.maxRange = 240;
    desc.palette = 'aether';
    desc.label = 'Chiêu Chiến Thuật';
    return desc;
  }

  // ==========================================================================
  // 5. QUẢN LÝ NÚT HỦY CHIÊU MOBILE (`✕ Hủy Chiêu`)
  // ==========================================================================
  let _cancelBtnEl = null;

  function ensureCancelZoneEl() {
    if (typeof document === 'undefined') return null;
    if (_cancelBtnEl && _cancelBtnEl.isConnected) return _cancelBtnEl;
    _cancelBtnEl = document.getElementById('skill-cancel-zone');
    if (!_cancelBtnEl) {
      const el = document.createElement('div');
      el.id = 'skill-cancel-zone';
      el.className = 'hidden';
      el.textContent = '✕ Hủy Chiêu';
      el.style.cssText = [
        'position:fixed', 'top:18px', 'right:18px', 'z-index:9999',
        'padding:10px 18px', 'border-radius:10px', 'font:bold 13px Consolas,monospace',
        'color:#fff', 'background:rgba(42,14,20,0.88)', 'border:2px solid #ff4d63',
        'pointer-events:none', 'user-select:none', 'transition:transform 0.08s ease'
      ].join(';');
      if (document.body) document.body.appendChild(el);
      _cancelBtnEl = el;
    }
    return _cancelBtnEl;
  }

  function setCancelZoneUI(show, hovered) {
    const el = ensureCancelZoneEl();
    if (!el) return;
    el.classList.toggle('hidden', !show);
    el.classList.toggle('active', !!(show && hovered));
    if (show) {
      el.style.background = hovered ? 'rgba(220,30,52,0.95)' : 'rgba(42,14,20,0.86)';
      el.style.transform = hovered ? 'scale(1.1)' : 'scale(1)';
    }
  }

  function checkInCancelZone(clientX, clientY) {
    const el = ensureCancelZoneEl();
    if (!el || el.classList.contains('hidden')) return false;
    const r = el.getBoundingClientRect();
    return clientX >= r.left - 18 && clientX <= r.right + 18 &&
           clientY >= r.top - 18 && clientY <= r.bottom + 18;
  }

  function screenToWorldPt(clientX, clientY, state, out) {
    const res = out || _worldPt;
    const canvas = (typeof document !== 'undefined') ? document.getElementById('game-canvas') : null;
    const st = state || _liveState;
    if (!st) { res.x = 0; res.y = 0; return res; }
    const z = st.camZoom || 1.0;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const vw = _lastViewW || rect.width || 1280;
      const vh = _lastViewH || rect.height || 720;
      res.x = (clientX - rect.left - vw * 0.5) / z + (st.camX || 0);
      res.y = (clientY - rect.top - vh * 0.5) / z + (st.camY || 0);
    } else {
      res.x = (st.camX || 0);
      res.y = (st.camY || 0);
    }
    return res;
  }

  // ==========================================================================
  // 6. VÒNG ĐỜI NGẮM CHIÊU (START -> UPDATE -> CANCEL / COMMIT)
  // ==========================================================================

  function beginAim(slot, source, opts) {
    const st = _liveState;
    if (!st || !st.player) return false;
    const o = opts || {};
    const p = st.player;
    const desc = resolveSkillDescriptor(st, slot);

    aimState.active = true;
    aimState.slot = slot;
    aimState.source = source || 'key';
    aimState.keyCode = o.keyCode || null;
    aimState.touchId = (o.touchId !== undefined) ? o.touchId : null;
    aimState.startAt = nowMs();
    aimState.isHolding = false;
    aimState.inCancelZone = false;
    aimState.dragDist = 0;

    aimState.shape = desc.shape;
    aimState.maxRange = desc.maxRange;
    aimState.aoeRadius = desc.aoeRadius;
    aimState.halfArc = desc.halfArc;
    aimState.isTailRear = desc.isTailRear;
    aimState.palette = desc.palette;
    aimState.label = desc.label;

    aimState.originX = p.x;
    aimState.originY = p.y;
    aimState.angle = p.aimAngle || 0;
    aimState.touchOriginX = o.clientX || 0;
    aimState.touchOriginY = o.clientY || 0;

    // Khởi tạo điểm ngắm ban đầu theo vị trí chuột thế giới (PC) hoặc phía trước mặt (Mobile)
    if (source !== 'touch' && st.mouseWorld) {
      updateAimFromWorld(st.mouseWorld.x, st.mouseWorld.y);
    } else {
      const defDist = desc.maxRange > 0 ? Math.min(desc.maxRange, 150) : 0;
      aimState.targetX = p.x + Math.cos(aimState.angle) * defDist;
      aimState.targetY = p.y + Math.sin(aimState.angle) * defDist;
      const tRes = findSmartTarget(st, p.x, p.y, aimState.angle, desc.maxRange || 220, desc.halfArc, aimState.targetX, aimState.targetY, false);
      aimState.lockedEntity = tRes.entity;
    }

    if (source === 'touch') {
      setCancelZoneUI(true, false);
    }
    return true;
  }

  function updateAimFromWorld(wx, wy) {
    if (!aimState.active || !_liveState || !_liveState.player) return;
    const st = _liveState;
    const p = st.player;
    aimState.originX = p.x;
    aimState.originY = p.y;

    const dx = wx - p.x;
    const dy = wy - p.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > 4) {
      aimState.angle = Math.atan2(dy, dx);
      p.aimAngle = aimState.angle;
      p.faceX = Math.cos(aimState.angle) >= 0 ? 1 : -1;
    }

    const clamped = aimState.maxRange > 0 ? Math.min(aimState.maxRange, d) : 0;
    aimState.targetX = p.x + Math.cos(aimState.angle) * clamped;
    aimState.targetY = p.y + Math.sin(aimState.angle) * clamped;

    // Cập nhật Target Lock Ring cho kẻ địch gần tâm ngắm nhất
    const preferCursor = aimState.shape === 'aoe' && aimState.maxRange > 0;
    const lockRange = aimState.maxRange > 0 ? aimState.maxRange : (aimState.aoeRadius || 140);
    const tRes = findSmartTarget(st, p.x, p.y, aimState.angle, lockRange, aimState.halfArc, aimState.targetX, aimState.targetY, preferCursor);
    aimState.lockedEntity = tRes.entity;
  }

  function updateAimFromTouch(clientX, clientY) {
    if (!aimState.active || !_liveState || !_liveState.player) return;
    const st = _liveState;
    const p = st.player;

    aimState.inCancelZone = checkInCancelZone(clientX, clientY);
    setCancelZoneUI(true, aimState.inCancelZone);

    const dx = clientX - aimState.touchOriginX;
    const dy = clientY - aimState.touchOriginY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    aimState.dragDist = dist;

    if (dist >= DRAG_THRESHOLD_PX) {
      aimState.isHolding = true;
      const ang = Math.atan2(dy, dx);
      aimState.angle = ang;
      p.aimAngle = ang;
      p.faceX = Math.cos(ang) >= 0 ? 1 : -1;
      // Ánh xạ bán kính kéo ngón tay (0..75px) ra tầm chiêu (0..maxRange)
      const ratio = clamp(dist / 75, 0, 1);
      const worldDist = aimState.maxRange > 0 ? (aimState.maxRange * ratio) : 0;
      aimState.targetX = p.x + Math.cos(ang) * worldDist;
      aimState.targetY = p.y + Math.sin(ang) * worldDist;

      const preferCursor = aimState.shape === 'aoe' && aimState.maxRange > 0;
      const lockRange = aimState.maxRange > 0 ? aimState.maxRange : (aimState.aoeRadius || 140);
      const tRes = findSmartTarget(st, p.x, p.y, ang, lockRange, aimState.halfArc, aimState.targetX, aimState.targetY, preferCursor);
      aimState.lockedEntity = tRes.entity;
    }
  }

  function cancelAim(silent) {
    if (!aimState.active) return false;
    aimState.active = false;
    aimState.isHolding = false;
    aimState.inCancelZone = false;
    aimState.lockedEntity = null;
    aimState.touchId = null;
    aimState.keyCode = null;
    setCancelZoneUI(false, false);

    // Xóa luôn state ngắm gốc nếu đang mở
    if (_liveState) {
      _liveState.qAiming = null;
      _liveState.mountSkillAim = null;
    }
    if (!silent && typeof root.toast === 'function') {
      try { root.toast('✕ Đã hủy chiêu (không mất hồi chiêu)', 'info'); } catch (_) {}
    }
    return true;
  }

  function commitAim() {
    if (!aimState.active) return false;
    const st = _liveState;
    if (aimState.inCancelZone) {
      return cancelAim(false);
    }

    const elapsed = nowMs() - aimState.startAt;
    const isQuickTap = !aimState.isHolding && elapsed < QUICK_TAP_MS && aimState.dragDist < DRAG_THRESHOLD_PX;
    const slot = aimState.slot;
    let finalAngle = aimState.angle;
    let finalX = aimState.targetX;
    let finalY = aimState.targetY;

    if (st && st.player) {
      const p = st.player;
      if (isQuickTap) {
        // Quick Tap (<160ms): Smart Auto-Target kẻ địch hợp lệ gần nhất trong tầm theo hướng mặt
        const searchRange = aimState.maxRange > 0 ? aimState.maxRange : Math.max(180, aimState.aoeRadius || 160);
        const tRes = findSmartTarget(st, p.x, p.y, p.aimAngle || 0, searchRange, aimState.halfArc, p.x, p.y, false);
        if (tRes.entity) {
          finalAngle = Math.atan2(tRes.entity.y - p.y, tRes.entity.x - p.x);
          finalX = tRes.entity.x;
          finalY = tRes.entity.y;
          aimState.lockedEntity = tRes.entity;
        }
      } else if (aimState.lockedEntity && !aimState.lockedEntity.dead) {
        // Hold-to-Aim có mục tiêu khóa: khóa cứng góc/tọa độ vào mục tiêu đang sáng Target Lock Ring
        const le = aimState.lockedEntity;
        if (aimState.shape !== 'aoe' || aimState.maxRange > 0) {
          finalAngle = Math.atan2(le.y - p.y, le.x - p.x);
          if (aimState.shape === 'aoe') {
            const dx = le.x - p.x;
            const dy = le.y - p.y;
            const d = Math.sqrt(dx * dx + dy * dy);
            const cl = aimState.maxRange > 0 ? Math.min(aimState.maxRange, d) : 0;
            finalX = p.x + Math.cos(finalAngle) * cl;
            finalY = p.y + Math.sin(finalAngle) * cl;
          }
        }
      }

      // Đồng bộ hướng & tọa độ ngắm cuối cùng vào player trước khi tung chiêu
      p.aimAngle = finalAngle;
      p.faceX = Math.cos(finalAngle) >= 0 ? 1 : -1;
      if (st.mouseWorld) {
        st.mouseWorld.x = finalX;
        st.mouseWorld.y = finalY;
      }
    }

    const lockedRef = aimState.lockedEntity;
    aimState.active = false;
    aimState.isHolding = false;
    aimState.inCancelZone = false;
    aimState.touchId = null;
    aimState.keyCode = null;
    aimState.lockedEntity = null;
    setCancelZoneUI(false, false);

    // Thực thi chiêu tương ứng thông qua game.js với cờ `_dispatching` chống đệ quy
    dispatchCommittedSkill(slot, finalAngle, finalX, finalY, isQuickTap, lockedRef);
    return true;
  }

  /**
   * Kích hoạt kỹ năng gốc trong game.js tại đúng tọa độ/góc đã khóa mà không sửa trực tiếp game.js.
   */
  function dispatchCommittedSkill(slot, angle, tx, ty, isQuickTap, lockedEntity) {
    const st = _liveState;
    if (!st || !st.player) return;

    // Gọi callback tùy biến nếu có
    if (typeof SkillAim.onSkillCommit === 'function') {
      try {
        const handled = SkillAim.onSkillCommit({ slot, angle, x: tx, y: ty, isQuickTap, target: lockedEntity, state: st });
        if (handled === true) return;
      } catch (_) {}
    }

    aimState._dispatching = true;
    try {
      const mounted = !!(st.mounted && st.activePet);
      if (slot === 'skillQ') {
        if (mounted) {
          const btn = typeof document !== 'undefined' ? document.getElementById('btn-mount-atk2') : null;
          if (btn) btn.click();
        } else {
          // Ghi sẵn qAiming cho game.js để performSkillQ dùng đúng tọa độ castX/castY
          st.qAiming = { active: true, angle: angle, x: tx, y: ty, startAt: nowMs() - 300, held: true };
          if (typeof window !== 'undefined' && typeof KeyboardEvent !== 'undefined') {
            window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyQ', key: 'q', bubbles: true }));
          }
        }
      } else if (slot === 'skillC') {
        if (mounted) {
          const btn = typeof document !== 'undefined' ? document.getElementById('btn-mount-skill') : null;
          if (btn && typeof MouseEvent !== 'undefined') {
            btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
            if (st.mountSkillAim) {
              st.mountSkillAim.dragged = true;
              st.mountSkillAim.angle = angle;
            }
            window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
          }
        } else {
          // Khi không cưỡi thú: ưu tiên tung Q/tấn công chiến thuật theo hướng đã khóa
          const btn = typeof document !== 'undefined' ? document.getElementById('btn-attack') : null;
          if (btn && typeof MouseEvent !== 'undefined') {
            btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
            window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
          }
        }
      } else if (slot === 'atk1') {
        const btn = typeof document !== 'undefined' ? document.getElementById('btn-attack') : null;
        if (btn && typeof MouseEvent !== 'undefined') {
          btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
          window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
        }
      }
    } finally {
      aimState._dispatching = false;
    }
  }

  // ==========================================================================
  // 7. VẼ VÒNG NGẮM CHIẾN THUẬT 2.5D (`drawAimTelegraph`) & TARGET LOCK RING
  //    0% ctx.shadowBlur | imageSmoothingEnabled = false | 0 GC/frame
  // ==========================================================================

  function drawTargetLockRing(ctx, target, t, pal) {
    if (!target || target.dead) return;
    const r = Math.max(18, getActorBodyRadius(target, target.spec) + 6);
    const ry = r * ISO_GROUND_RATIO;
    const pulse = 1 + Math.sin(t * 10) * 0.06;
    const tx = Math.round(target.x);
    const ty = Math.round(target.y + 4);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Vòng elip mặt đất viền đen 1px + viền sáng chính
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.rim;
    ctx.beginPath();
    ctx.ellipse(tx, ty, r * pulse, ry * pulse, 0, 0, TWO_PI);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.strokeStyle = pal.stroke;
    ctx.beginPath();
    ctx.ellipse(tx, ty, r * pulse, ry * pulse, 0, 0, TWO_PI);
    ctx.stroke();

    // 4 móc khóa xoay mượt quanh chân mục tiêu
    const baseRot = t * 2.4;
    ctx.strokeStyle = pal.core;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a0 = baseRot + i * (Math.PI * 0.5) - 0.24;
      const a1 = a0 + 0.48;
      ctx.beginPath();
      ctx.ellipse(tx, ty, (r + 4) * pulse, (ry + 3) * pulse, 0, a0, a1);
      ctx.stroke();
    }

    // Mũi tên chỉ thị pixel trên đầu mục tiêu
    const bob = Math.round(Math.sin(t * 9) * 2.5);
    const headY = Math.round(target.y - r * 1.15 - 12 + bob);
    ctx.fillStyle = pal.rim;
    ctx.fillRect(tx - 5, headY - 1, 10, 4);
    ctx.fillRect(tx - 3, headY + 3, 6, 3);
    ctx.fillRect(tx - 1, headY + 6, 2, 2);
    ctx.fillStyle = pal.core;
    ctx.fillRect(tx - 4, headY, 8, 2);
    ctx.fillRect(tx - 2, headY + 2, 4, 2);
    ctx.fillRect(tx - 1, headY + 4, 2, 2);

    ctx.restore();
  }

  function drawLineRayTelegraph(ctx, ox, oy, ang, range, t, pal) {
    const halfW = 10;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const ex = ox + cosA * range;
    const ey = oy + sinA * range;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(ox, oy);
    ctx.rotate(ang);

    // Hành lang ngắm bán trong suốt
    ctx.fillStyle = pal.fill;
    ctx.fillRect(0, -halfW, range, halfW * 2);

    // Viền hai bên sắc nét (không shadowBlur)
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -halfW); ctx.lineTo(range, -halfW);
    ctx.moveTo(0, halfW);  ctx.lineTo(range, halfW);
    ctx.stroke();

    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -halfW); ctx.lineTo(range, -halfW);
    ctx.moveTo(0, halfW);  ctx.lineTo(range, halfW);
    ctx.stroke();

    // Đường tâm đứt khúc + các mũi tên chevron trượt dọc theo tia ngắm
    const step = 36;
    const scroll = (t * 95) % step;
    ctx.strokeStyle = pal.core;
    ctx.lineWidth = 2;
    for (let d = scroll; d < range - 14; d += step) {
      ctx.beginPath();
      ctx.moveTo(d - 5, -5);
      ctx.lineTo(d + 2, 0);
      ctx.lineTo(d - 5, 5);
      ctx.stroke();
    }

    // Đầu mũi tên chốt tầm xa
    ctx.fillStyle = pal.rim;
    ctx.beginPath();
    ctx.moveTo(range + 8, 0);
    ctx.lineTo(range - 6, -halfW - 3);
    ctx.lineTo(range - 6, halfW + 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.stroke;
    ctx.beginPath();
    ctx.moveTo(range + 5, 0);
    ctx.lineTo(range - 5, -halfW);
    ctx.lineTo(range - 5, halfW);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Điểm chấm khóa cuối tia
    ctx.fillStyle = pal.core;
    ctx.fillRect(Math.round(ex) - 2, Math.round(ey) - 2, 4, 4);
  }

  function drawConeSectorTelegraph(ctx, ox, oy, ang, range, halfArc, t, pal) {
    const a0 = ang - halfArc;
    const a1 = ang + halfArc;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Quạt hình nón 2.5D
    ctx.fillStyle = pal.fill;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.arc(ox, oy, range, a0, a1);
    ctx.closePath();
    ctx.fill();

    // Vòng sóng trượt từ tâm ra rìa quạt
    const waveR = ((t * 140) % Math.max(24, range));
    ctx.strokeStyle = pal.core;
    ctx.globalAlpha = 0.45 * (1 - waveR / Math.max(24, range));
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox, oy, waveR, a0, a1);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Viền ngoài đen 1px + viền sáng chính
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.arc(ox, oy, range, a0, a1);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.arc(ox, oy, range, a0, a1);
    ctx.closePath();
    ctx.stroke();

    // Tia định hướng trung tâm quạt
    ctx.strokeStyle = pal.core;
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(ang) * range, oy + Math.sin(ang) * range);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  function drawGroundAoeTelegraph(ctx, ox, oy, tx, ty, maxRange, aoeRadius, t, pal, palKey) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1) Vòng giới hạn tầm ném/nhảy tối đa quanh caster (nếu maxRange > 0)
    if (maxRange > 0) {
      ctx.strokeStyle = pal.stroke;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(ox, oy + 4, maxRange, maxRange * ISO_GROUND_RATIO, 0, 0, TWO_PI);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Đường dẫn mảnh nối từ caster đến tâm AoE
      ctx.strokeStyle = pal.core;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // 2) Vòng AoE mục tiêu 2.5D khớp 100% bán kính `aoeRadius`
    const cx = maxRange > 0 ? tx : ox;
    const cy = (maxRange > 0 ? ty : oy) + 4;
    const rx = aoeRadius;
    const ry = aoeRadius * ISO_GROUND_RATIO;
    const pulse = 0.94 + Math.sin(t * 8) * 0.06;

    ctx.fillStyle = pal.fill;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TWO_PI);
    ctx.fill();

    // Vòng xung nhịp bên trong
    ctx.strokeStyle = pal.core;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * pulse * 0.65, ry * pulse * 0.65, 0, 0, TWO_PI);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Viền ngoài đen + viền sáng chính
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TWO_PI);
    ctx.stroke();

    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TWO_PI);
    ctx.stroke();

    // Dán pre-baked pixel crosshair stamp ngay tâm hồng tâm
    const stamps = ensureStamps();
    const stamp = stamps[palKey] || stamps.default;
    if (stamp) {
      ctx.drawImage(stamp, Math.round(cx - 12), Math.round(cy - 12));
    }

    ctx.restore();
  }

  /**
   * Hàm vẽ Vòng Ngắm Chiến Thuật 2.5D (được tự động gọi trong world-space từ Render.render).
   */
  function drawAimTelegraph(ctx, state, t) {
    if (!ctx || !aimState.active) return;
    const st = state || _liveState;
    if (!st || !st.player) return;

    // Chỉ vẽ telegraph khi người chơi đã giữ >= 160ms hoặc kéo ngón tay > 12px
    const elapsed = nowMs() - aimState.startAt;
    if (!aimState.isHolding && elapsed >= QUICK_TAP_MS) {
      aimState.isHolding = true;
    }
    if (!aimState.isHolding) return;

    const p = st.player;
    aimState.originX = p.x;
    aimState.originY = p.y;

    const palKey = aimState.inCancelZone ? 'cancel' : (TELEGRAPH_PALETTES[aimState.palette] ? aimState.palette : 'default');
    const pal = TELEGRAPH_PALETTES[palKey] || TELEGRAPH_PALETTES.default;
    const timeSec = (typeof t === 'number') ? t : (st.time || nowMs() * 0.001);

    // Tính góc hiển thị thực tế (nếu là Tail Whip thì xoay quạt về đúng phía sau đuôi!)
    const drawAngle = aimState.isTailRear ? wrapAngle(aimState.angle + Math.PI) : aimState.angle;

    if (aimState.shape === 'line') {
      drawLineRayTelegraph(ctx, p.x, p.y - 6, drawAngle, aimState.maxRange, timeSec, pal);
    } else if (aimState.shape === 'cone') {
      drawConeSectorTelegraph(ctx, p.x, p.y, drawAngle, aimState.maxRange, aimState.halfArc, timeSec, pal);
    } else {
      drawGroundAoeTelegraph(ctx, p.x, p.y, aimState.targetX, aimState.targetY, aimState.maxRange, aimState.aoeRadius, timeSec, pal, palKey);
    }

    // Vẽ Target Lock Ring dưới chân mục tiêu khóa gần nhất
    if (aimState.lockedEntity && !aimState.lockedEntity.dead && !aimState.inCancelZone) {
      drawTargetLockRing(ctx, aimState.lockedEntity, timeSec, pal);
    }

    // Nhãn trạng thái hủy chiêu khi kéo vào vùng Hủy
    if (aimState.inCancelZone) {
      ctx.save();
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0b0d12';
      ctx.fillText('✕ THẢ ĐỂ HỦY CHIÊU', Math.round(p.x) + 1, Math.round(p.y - 46) + 1);
      ctx.fillStyle = '#ff6b7a';
      ctx.fillText('✕ THẢ ĐỂ HỦY CHIÊU', Math.round(p.x), Math.round(p.y - 46));
      ctx.restore();
    }
  }

  // ==========================================================================
  // 8. GẮN SỰ KIỆN PC & MOBILE (CAPTURE-PHASE, KHÔNG XUNG ĐỘT GAME.JS)
  // ==========================================================================
  let _inputsBound = false;

  function isModalOpen() {
    if (typeof document === 'undefined') return false;
    const ov = document.getElementById('modal-overlay');
    if (ov && !ov.classList.contains('hidden')) return true;
    return false;
  }

  function findTouchById(list, id) {
    if (id === null || id === undefined || !list) return null;
    for (let i = 0; i < list.length; i++) {
      if (list[i] && list[i].identifier === id) return list[i];
    }
    return null;
  }

  function bindPCAndMobileControls() {
    if (_inputsBound || typeof window === 'undefined' || typeof document === 'undefined') return;
    _inputsBound = true;

    // --- PC: KEYDOWN (Giữ Q, C để ngắm; Esc để hủy) ---
    window.addEventListener('keydown', function (e) {
      if (aimState._dispatching) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Escape' && aimState.active) {
        e.preventDefault();
        e.stopImmediatePropagation();
        cancelAim(false);
        return;
      }

      if (isModalOpen() || !_liveState || !_liveState.player) return;

      if (e.code === 'KeyQ' && !e.repeat) {
        // Chặn handler tức thì của game.js để Hold-to-Aim quản lý trọn vẹn <160ms vs >=160ms
        e.stopImmediatePropagation();
        beginAim('skillQ', 'key', { keyCode: e.code });
      } else if (e.code === 'KeyR' && !e.repeat && _liveState.mounted && _liveState.activePet) {
        // Chỉ chặn KeyR khi đang cưỡi thú (khi đi bộ giữ nguyên KeyR = Nạp đạn, KeyC = Lặn/Chỉ số)
        e.stopImmediatePropagation();
        beginAim('skillC', 'key', { keyCode: e.code });
      }
    }, true);

    // --- PC: KEYUP (Thả Q, C -> Quick Tap hoặc tung chiêu vào tâm đã khóa) ---
    window.addEventListener('keyup', function (e) {
      if (aimState._dispatching) return;
      if (aimState.active && aimState.source === 'key' && e.code === aimState.keyCode) {
        e.stopImmediatePropagation();
        commitAim();
      }
    }, true);

    // --- PC: MOUSEMOVE (Di chuyển tâm ngắm / hướng tia mượt theo chuột) ---
    window.addEventListener('mousemove', function (e) {
      if (!aimState.active || aimState.source === 'touch') return;
      const wp = screenToWorldPt(e.clientX, e.clientY, _liveState, _worldPt);
      updateAimFromWorld(wp.x, wp.y);
    }, true);

    // --- PC: MOUSEDOWN (Chuột phải: hủy chiêu nếu đang giữ phím, hoặc giữ Chuột phải để ngắm chiêu Q/Đòn 2) ---
    window.addEventListener('mousedown', function (e) {
      if (aimState._dispatching || isModalOpen() || !_liveState || !_liveState.player) return;
      if (e.button === 2) {
        // Nếu đang giữ phím Q/C mà bấm Chuột phải -> Hủy chiêu thông minh (0 mất hồi chiêu)
        if (aimState.active && aimState.source === 'key') {
          e.preventDefault();
          e.stopImmediatePropagation();
          cancelAim(false);
          return;
        }
        // Giữ Chuột phải trên canvas -> Hold-to-Aim cho Chiêu Q / Đòn 2
        const canvas = document.getElementById('game-canvas');
        if (canvas && e.target === canvas) {
          e.preventDefault();
          e.stopImmediatePropagation();
          beginAim('skillQ', 'mouse', { clientX: e.clientX, clientY: e.clientY });
        }
      }
    }, true);

    // --- PC: MOUSEUP (Thả Chuột phải -> tung chiêu) ---
    window.addEventListener('mouseup', function (e) {
      if (aimState._dispatching) return;
      if (e.button === 2 && aimState.active && aimState.source === 'mouse') {
        e.preventDefault();
        e.stopImmediatePropagation();
        commitAim();
      }
    }, true);

    // Chặn menu chuột phải khi đang ngắm trên canvas
    window.addEventListener('contextmenu', function (e) {
      const canvas = document.getElementById('game-canvas');
      if (aimState.active || (canvas && e.target === canvas)) {
        e.preventDefault();
      }
    }, true);

    // --- MOBILE & POINTER: Nút kỹ năng (Hold & Drag >= 160ms hoặc kéo > 12px, chạm nhanh < 160ms Auto-Target) ---
    const buttonMap = [
      { id: 'btn-skill-q',      slot: 'skillQ' },
      { id: 'btn-mount-atk2',   slot: 'skillQ' },
      { id: 'btn-mount-skill',  slot: 'skillC' },
      { id: 'btn-mount-skill-2',slot: 'skillC' }
    ];

    for (let i = 0; i < buttonMap.length; i++) {
      (function (entry) {
        const el = document.getElementById(entry.id);
        if (!el) return;
        el.addEventListener('pointerdown', function (e) {
          if (aimState._dispatching || isModalOpen() || !_liveState || !_liveState.player) return;
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          if (aimState.active) return;
          e.preventDefault();
          e.stopImmediatePropagation();
          try { if (el.setPointerCapture) el.setPointerCapture(e.pointerId); } catch (_) {}
          const r = el.getBoundingClientRect();
          beginAim(entry.slot, 'touch', {
            touchId: e.pointerId,
            clientX: r.left + r.width * 0.5,
            clientY: r.top + r.height * 0.5
          });
        }, { passive: false, capture: true });
        const blockLegacy = function (e) {
          if (aimState._dispatching) return;
          if (isModalOpen() || !_liveState || !_liveState.player) return;
          e.preventDefault();
          e.stopImmediatePropagation();
        };
        el.addEventListener('touchstart', blockLegacy, { passive: false, capture: true });
        el.addEventListener('mousedown', blockLegacy, { passive: false, capture: true });
        el.addEventListener('click', blockLegacy, { passive: false, capture: true });
      })(buttonMap[i]);
    }

    // Theo dõi con trỏ/ngón tay kéo ngắm & kéo vào vùng ✕ Hủy Chiêu trên Mobile/Pointer
    window.addEventListener('pointermove', function (e) {
      if (!aimState.active || aimState.source !== 'touch') return;
      if (e.pointerId !== aimState.touchId) return;
      updateAimFromTouch(e.clientX, e.clientY);
    }, { passive: true, capture: true });

    window.addEventListener('pointerup', function (e) {
      if (!aimState.active || aimState.source !== 'touch') return;
      if (e.pointerId !== aimState.touchId) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      updateAimFromTouch(e.clientX, e.clientY);
      commitAim();
    }, { passive: false, capture: true });

    window.addEventListener('pointercancel', function (e) {
      if (!aimState.active || aimState.source !== 'touch') return;
      if (e.pointerId !== aimState.touchId) return;
      cancelAim(true);
    }, { passive: true, capture: true });
  }

  // ==========================================================================
  // 9. TỰ ĐỘNG HOOK SẠCH VÀO `window.KNG.PixelFxVFX` & `window.KNG.Render`
  // ==========================================================================

  function hookPixelFxVFX() {
    const pfx = KNG.PixelFxVFX || root.PixelFxVFX;
    if (!pfx || pfx._aimVfxSynced) return false;

    const origSpawn = pfx.spawn;
    const origSpawnBeam = pfx.spawnBeam;
    const origUpdate = pfx.update;

    if (typeof origSpawn === 'function') {
      pfx.spawn = function syncedSpawn(effectId, x, y, opts) {
        const synced = resolveVfxSpawn(effectId, x, y, opts, _liveState);
        if (opts && typeof opts === 'object') {
          const prevAngle = opts.angle;
          const prevScale = opts.scale;
          if (synced.kind !== 'passthrough') {
            opts.angle = synced.angle;
            if (synced.scale && (opts.aoeRadius || opts.radius || synced.kind === 'foot_aoe' || synced.kind === 'ground_aoe')) {
              opts.scale = synced.scale;
            }
          }
          const ret = origSpawn.call(this, effectId, synced.x, synced.y, opts);
          // Khôi phục lại nếu caller tái sử dụng object opts
          if (prevAngle !== undefined) opts.angle = prevAngle;
          if (prevScale !== undefined) opts.scale = prevScale;
          return ret;
        }
        return origSpawn.call(this, effectId, synced.x, synced.y, {
          angle: synced.angle,
          scale: synced.scale
        });
      };
    }

    if (typeof origSpawnBeam === 'function') {
      pfx.spawnBeam = function syncedSpawnBeam(effectId, x0, y0, x1, y1, opts) {
        const o = opts || {};
        let sx = x0;
        let sy = y0;
        if (!o.skipAnchorSync) {
          const ang = Math.atan2(y1 - y0, x1 - x0);
          const actor = o.actor || o.caster || inferNearestCaster(o.state || _liveState, x0, y0, 'mouth');
          const spec = o.spec || (actor && actor.spec) ||
            (actor && actor.creatureId && KNG.CREATURE_MAP ? KNG.CREATURE_MAP[actor.creatureId] : null);
          if (actor && spec) {
            computeMouthAnchor(actor, spec, ang, _anchorOut);
            sx = _anchorOut.x;
            sy = _anchorOut.y;
          } else if (_liveState && _liveState.player && actor === _liveState.player) {
            computeHeroWeaponAnchor(_liveState.player, getActiveHeroWeapon(_liveState), ang, true, !!_liveState.mounted, _muzzleOut);
            sx = _muzzleOut.x;
            sy = _muzzleOut.y;
          }
        }
        return origSpawnBeam.call(this, effectId, sx, sy, x1, y1, opts);
      };
    }

    if (typeof origUpdate === 'function') {
      pfx.update = function syncedUpdate(dt, state) {
        if (state) {
          _liveState = state;
          syncFreshProjectiles(state);
        }
        return origUpdate.call(this, dt, state);
      };
    }

    pfx._aimVfxSynced = true;
    return true;
  }

  function hookRenderLoop() {
    const R = KNG.Render;
    if (!R || typeof R.render !== 'function' || R._aimTelegraphHooked) return false;

    const origRender = R.render;
    R.render = function syncedRender(ctx, state, vw, vh) {
      if (state) _liveState = state;
      if (vw) _lastViewW = vw;
      if (vh) _lastViewH = vh;

      const res = origRender.call(this, ctx, state, vw, vh);

      // Vẽ Vòng Ngắm Chiến Thuật 2.5D + Target Lock Ring đúng tọa độ World Space
      if (aimState.active && ctx && state && state.player) {
        const z = state.camZoom || 1.0;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate((vw || _lastViewW) * 0.5, (vh || _lastViewH) * 0.5);
        ctx.scale(z, z);
        ctx.translate(-(state.camX || 0), -(state.camY || 0));
        drawAimTelegraph(ctx, state, state.time || 0);
        ctx.restore();
      }
      return res;
    };

    R._aimTelegraphHooked = true;
    return true;
  }

  function installHooks() {
    const pfxOk = hookPixelFxVFX();
    const rndOk = hookRenderLoop();
    bindPCAndMobileControls();
    return { pfxHooked: pfxOk, renderHooked: rndOk };
  }

  // Tự động hook ngay khi nạp và thử lại 1 lần sau DOMContentLoaded phòng thứ tự <script>
  installHooks();
  if (typeof document !== 'undefined' && document.addEventListener) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', installHooks, { once: true });
    }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('load', installHooks, { once: true });
    }
  }

  // ==========================================================================
  // 10. XUẤT PUBLIC API: `window.KNG.SkillAim` & `window.SkillAim`
  // ==========================================================================
  const SkillAim = {
    version: VERSION,
    _installed: true,
    QUICK_TAP_MS: QUICK_TAP_MS,
    DRAG_THRESHOLD_PX: DRAG_THRESHOLD_PX,
    BASE_AOE_RADIUS_PX: BASE_AOE_RADIUS_PX,
    TELEGRAPH_PALETTES: TELEGRAPH_PALETTES,
    state: aimState,

    // Anchor & Direction Sync API
    computeMouthAnchor: computeMouthAnchor,
    computeTailAnchor: computeTailAnchor,
    computeFootAoeAnchor: computeFootAoeAnchor,
    computeHeroWeaponAnchor: computeHeroWeaponAnchor,
    resolveVfxSpawn: resolveVfxSpawn,
    syncFreshProjectiles: syncFreshProjectiles,

    // Hold-to-Aim & Target Lock API
    findSmartTarget: findSmartTarget,
    resolveSkillDescriptor: resolveSkillDescriptor,
    beginAim: beginAim,
    updateAimFromWorld: updateAimFromWorld,
    updateAimFromTouch: updateAimFromTouch,
    cancelAim: cancelAim,
    commitAim: commitAim,
    drawAimTelegraph: drawAimTelegraph,
    drawTargetLockRing: drawTargetLockRing,

    // Lifecycle & Integration helpers
    setLiveState: function (st) { _liveState = st; },
    installHooks: installHooks,
    onSkillCommit: null
  };

  KNG.SkillAim = SkillAim;
  root.SkillAim = SkillAim;
})(typeof window !== 'undefined' ? window : globalThis);