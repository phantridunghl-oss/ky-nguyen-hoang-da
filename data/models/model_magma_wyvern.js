/** data/models/model_magma_wyvern.js — Wyvern Hỏa Nham (id: 'magma_wyvern')
 *  Vảy hắc diện thạch nứt dung nham, cổ cao, 4 sừng lao thẳng, gai cong dày, đuôi lưỡi mác. */
(function (global) {
  'use strict';
  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};
  const W = 116, H = 68, DW = 156, DH = 92, R = Math.round;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const mk = () => { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const CELL = mk(), MASK = mk(), OUT = mk();

  function px(c, x, y, w, h, col) {
    let a = Math.max(1, R(x)), b = Math.max(1, R(y));
    const e = Math.min(W - 1, R(x) + R(w)), f = Math.min(H - 1, R(y) + R(h));
    if (e > a && f > b) { c.fillStyle = col; c.fillRect(a, b, e - a, f - b); }
  }
  const shade = (hex, k) => '#' + [1, 3, 5].map(i => clamp(R(parseInt(hex.substr(i, 2), 16) * k), 0, 255).toString(16).padStart(2, '0')).join('');
  const tones = (h, k = 1) => ({ rim: shade(h, 1.14 * k), base: shade(h, k), mid: shade(h, 0.8 * k), deep: shade(h, 0.6 * k) });
  const ELEM = { ice: ['#b8ccd8', '#2b4466', '#8ceeff'], lightning: ['#3c3a5c', '#5a50a8', '#fff066'], electric: ['#3c3a5c', '#5a50a8', '#fff066'], poison: ['#31463a', '#2c6a48', '#7cff6a'], shadow: ['#342a44', '#582e8a', '#d07cff'] };

  function palette(pal) {
    const s = pal || {};
    const e = ELEM[s.element || s.elementType || s.elem || s.elemId] || [s.body || '#4b3a3e', '#8c2a1c', s.accent || '#ff8a2a'];
    return { hide: tones(e[0]), far: tones(e[0], 0.72), back: tones(e[1]), ice: tones(e[2]), iceFar: tones(e[2], 0.7),
      mem: tones(e[1], 1.3), memFar: tones(e[1], 0.9), outline: s.outline || '#0a1524' };
  }
  function ell(c, cx, cy, rx, ry, t) {
    cx = R(cx); cy = R(cy); rx = Math.max(1, R(rx)); ry = Math.max(1, R(ry));
    for (let y = -ry; y <= ry; y++) {
      const n = y / ry, s = Math.floor(rx * Math.sqrt(1 - n * n));
      px(c, cx - s, cy + y, s * 2 + 1, 1, n < -0.6 ? t.rim : n > 0.6 ? t.deep : n > 0.2 ? t.mid : t.base);
    }
  }
  function limb(c, x0, y0, x1, y1, w0, w1, t) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
    for (let i = 0; i <= n; i++) { const k = i / n, r = (w0 + (w1 - w0) * k) / 2; ell(c, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, r, r, t); }
  }
  function poly(c, pts, col) {
    const ys = pts.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs = [];
      pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], m = y + 0.5;
        if ((a[1] <= m) !== (b[1] <= m)) xs.push(a[0] + (m - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) px(c, xs[i], y, xs[i + 1] - xs[i], 1, col);
    }
  }
  // S vai, E khuỷu, K cổ tay, T mút cánh, B gốc sau; màng rách khuyết
  function wing(c, S, E, K, T, B, bone, mem, ice) {
    const mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const n1 = mid(mid(T, B, 0.33), E, 0.28), n2 = mid(mid(T, B, 0.66), E, 0.28);
    poly(c, [S, E, K, T, n1, mid(T, B, 0.5), n2, B], mem.base);
    [T, mid(T, B, 0.5), B].forEach(q => limb(c, E[0], E[1], q[0], q[1], 1.6, 1, mem.rim ? { rim: mem.rim, base: mem.rim, mid: mem.rim, deep: mem.rim } : mem));
    limb(c, S[0], S[1], E[0], E[1], 6, 4.5, bone);
    limb(c, E[0], E[1], K[0], K[1], 4.5, 3.5, bone);
    limb(c, E[0], E[1], E[0] - 2, E[1] - 6, 3, 1, ice);
    px(c, K[0] - 1, K[1] - 1, 4, 3, ice.rim);
  }
  function leg(c, x, y, fx, t, ice, up = 0) {
    ell(c, x, y, 7, 8, t);
    limb(c, x, y + 4, fx, 64 - up, 7, 4, t);
    
    px(c, fx - 3, 64 - up, 9, 2, t.deep); px(c, fx + 4, 65 - up, 3, 1, ice.rim);
  }
  function tuck(c, x, y, thigh, shin) {
    ell(c, x, y + 2, 5, 4, thigh); limb(c, x, y + 3, x - 4, y + 12, 6, 3, shin);
    px(c, x - 6, y + 12, 5, 2, shin.lo || shin.deep); [-6, -3].forEach(d => px(c, x + d, y + 14, 1, 2, '#e8f4ff'));
  }
  function eyes(c, x, y, shut, p) {
    if (shut) return px(c, x, y + 1, 3, 1, p.back.deep);
    px(c, x, y, 3, 2, '#08111f'); px(c, x + 1, y, 1, 2, p.ice.rim);
  }
  function headSide(c, x, y, o, p) {
    const s = o.baby ? 0.7 : 1, jaw = o.breath ? 6 : 0;
    const horn = (dx, dy, t) => { limb(c, x - 2 + dx, y - 4 + dy, x - (o.male ? 18 : 13) * s + dx, y - 11 * s + dy, 4 * s, 1, t);
      limb(c, x - 4 + dx, y + dy, x - 13 * s + dx, y + dy, 3 * s, 1, t); };
    horn(3, -1, p.iceFar);
    ell(c, x, y, 8 * s, 6 * s, p.hide);
    poly(c, [[x + 2, y - 5 * s], [x + 17 * s, y - 1], [x + 17 * s, y + 3], [x + 2, y + 3]], p.hide.base);
    px(c, x + 2, y - 5 * s, 9 * s, 2, p.back.base);
    if (jaw) px(c, x + 3, y + 3, 12 * s, jaw, '#4a0f0a');
    limb(c, x + 1, y + 4 + jaw, x + 14 * s, y + 4 + jaw, 3.5, 2.5, p.hide);
    [4, 8, 12].forEach(d => { px(c, x + d * s, y + 3, 1, 2, '#ffffff');
       });
    horn(0, 0, p.ice);
    eyes(c, x + 2, y - 3, o.blink, p);
    if (o.breath) { const fx = Math.min(W - 8, x + 21 * s);
      ell(c, fx, y + 5, 6, 6, p.ice); ell(c, fx + 1, y + 5, 3, 3, tones('#ffe890'));
      [[-8, -4], [-7, 5], [-10, 1]].forEach(([a, b]) => px(c, fx + a, y + 5 + b, 3, 2, p.ice.base)); }
  }
  function spikes(c, list, p) {
    list.forEach(([x, y, h, lean]) => { poly(c, [[x - 3, y + 2], [x - lean, y - h], [x + 3, y + 1]], p.ice.base);
      limb(c, x - 1, y, x - lean, y - h + 1, 1, 1, { rim: p.ice.rim, base: p.ice.rim, mid: p.ice.rim, deep: p.ice.rim }); });
  }
  function mace(c, x, y, p) {
    poly(c, [[x + 4, y], [x - 3, y - 8], [x - 11, y], [x - 3, y + 6]], p.ice.base);
    poly(c, [[x + 1, y], [x - 4, y - 3], [x - 8, y], [x - 4, y + 2]], '#ffe890');
  }
  function side(c, o, p) {
    const s = o.baby ? 0.6 : 1;
    if (o.ko) {
      wing(c, [52, 52], [34, 44], [18, 62], [8, 65], [46, 62], p.hide, p.mem, p.ice);
      limb(c, 40, 58, 14, 60, 10, 4, p.hide); mace(c, 12, 59, p);
      ell(c, 54, 56, 19, 10, p.hide); spikes(c, [[46, 48, 7, 4], [57, 47, 8, 4]], p);
      limb(c, 68, 57, 82, 60, 9, 7, p.hide);
      return headSide(c, 86, 59, { baby: o.baby, male: o.male, blink: true }, p);
    }
    const g = o.fly ? 0 : o.step || 0, bx = 53, by = (o.fly ? 37 : 43) + o.breathY, w = o.wing;
    const far = o.fly
      ? [[58, by - 4], [52, by - 12 + w * 8], [62, by - 18 + w * 16], [30, by - 22 + w * 24], [44, by]]
      : [[62, by - 4], [56, by - 20 * s], [78, 62], [34, by - 14 * s], [50, by]];
    wing(c, ...far, p.far, p.memFar, p.iceFar);
    if (o.fly) tuck(c, 54, by + 6, p.far, p.far); else leg(c, 50, by + 7, 54 - g * 6, p.far, p.iceFar, g < 0 ? 4 : 0);
    const ty = clamp(by + 6 + o.tail, 24, 60), tx = o.baby ? 26 : 14;
    limb(c, bx - 14, by + 1, 28, by + 8, 12 * s, 7 * s, p.hide);
    limb(c, 28, by + 8, tx, ty, 7 * s, 4, p.hide);
    mace(c, tx, ty, p);
    ell(c, bx, by, 19 * (o.baby ? 0.8 : 1), 12 * (o.baby ? 0.85 : 1), p.hide);
    ell(c, bx - 2, by - 5, 15 * s, 6 * s, p.back);
    for (let i = 0; i < 4; i++) px(c, bx - 8 + i * 6, by + 7, 4, 2, p.hide.rim);
    spikes(c, [38, 44, 50, 56, 62].map((x, i) => [x, by - 9, (i % 2 ? 9 : 6) * s, 6]), { ice: p.back });
    [[46, 1, 4, 4], [50, 5, 6, 2], [55, 2, 3, 4], [66, -3, 2, 5]].forEach(([x, y, w, h]) => { px(c, x, by + y, w, 1, p.ice.base); px(c, x + w - 1, by + y, 1, h, p.ice.base); });
    if (o.fly) tuck(c, 46, by + 8, p.hide, p.hide); else leg(c, 43, by + 7, 45 + g * 6, p.hide, p.ice, g > 0 ? 4 : 0);
    const hx = (o.baby ? 74 : 78) + o.strike * 4 - o.ant * 5, hy = by - (o.baby ? 13 : 19) + o.sway + o.strike * 3 - o.ant * 3;
    limb(c, 64, by - 2, hx - 3, hy + 1, 13 * s + 1, 9 * s, p.hide);
    spikes(c, [[69, by - 8, 4 * s, 2], [75, hy + 1, 4 * s, 2]], p);
    headSide(c, hx, hy, o, p);
    const near = o.fly
      ? [[62, by - 2], [50, by - 6 + w * 10], [52, clamp(by - 6 + w * 22, 6, 62)], [12, clamp(by - 6 + w * 30, 6, 64)], [42, by + 6]]
      : [[63, by - 1], [52, by - 17 * s], [70 - g * 5, 64 - (g < 0 ? 4 : 0)], [26, by - 4], [46, by + 5]];
    wing(c, ...near, p.hide, p.mem, p.ice);
  }

  function front(c, o, p, back) {
    const s = o.baby ? 0.65 : 1, cy = (o.fly ? 36 : 43) + o.breathY + (o.ko ? 10 : 0), w = o.wing;
    for (const d of [-1, 1]) {
      const X = v => 58 + d * v * (o.baby ? 0.8 : 1);
      const q = o.ko ? [[X(10), cy], [X(28), cy - 2], [X(42), 62], [X(52), 64], [X(14), 64]]
        : o.fly ? [[X(10), cy - 4], [X(26), cy - 10 + w * 10], [X(40), cy - 8 + w * 18], [X(55), clamp(cy - 6 + w * 28, 6, 64)], [X(12), cy + 10]]
        : [[X(11), cy - 4], [X(33), cy - 24 * s], [X(30), 63], [X(52), cy - 2], [X(14), cy + 8]];
      wing(c, ...q, p.hide, p.mem, p.ice);
    }
    if (!o.ko) for (const d of [-1, 1]) {
      if (!o.fly) { leg(c, 58 + d * 11 * s, cy + 6, 58 + d * 13 * s - 1, p.hide, p.ice, o.step === d ? 4 : 0); continue; }
      const x = 58 + d * 9 * s; limb(c, x, cy + 6, x + d * 3, cy + 14 * s, 8 * s, 4, p.hide);
      [-2, 0, 2].forEach(k => px(c, x + d * 3 + k, cy + 14 * s + 2, 1, 2, p.ice.rim));
    }
    ell(c, 58, cy, 15 * s, 13 * s, back ? p.back : p.hide);
    const hy = o.ko ? 58 : cy - (back ? 25 : 19) * s + o.sway + o.strike * 4;
    const head = () => {
      for (const d of [-1, 1]) {
        limb(c, 58 + d * 5, hy - 4, 58 + d * 15 * s, hy - 10 * s, 5 * s, 3.5 * s, p.ice);
        if (o.male) limb(c, 58 + d * 15 * s, hy - 10 * s, 58 + d * 18 * s, hy - 2, 3.5, 1, p.ice);
      }
      ell(c, 58, hy, 10 * s, 7 * s, back ? p.back : p.hide);
      if (back) return;
      eyes(c, 51, hy - 3, o.blink || o.ko, p); eyes(c, 62, hy - 3, o.blink || o.ko, p);
      ell(c, 58, hy + 5, 6 * s, 4 * s, p.hide);
      px(c, 54, hy + 1, 2, 4, p.ice.base); px(c, 60, hy + 1, 2, 4, p.ice.base); px(c, 55, hy + 4, 1, 1, p.back.deep); px(c, 61, hy + 4, 1, 1, p.back.deep);
      if (!o.baby) [-4, 3].forEach(d => px(c, 58 + d, hy + 8, 1, 3, '#ffffff'));
      if (o.breath) { px(c, 53, hy + 7, 11, 4, '#4a0f0a');
        for (let i = 0; i < 14; i++) px(c, 57 + ((i * 7) % 13 - 6) * i / 8, hy + 8 + i, 2, 2, i % 2 ? p.ice.base : '#ffffff'); }
    };
    if (back) {
      limb(c, 58, cy - 6, 58, hy + 2, 12 * s, 9 * s, p.hide); head();
      spikes(c, [[58, cy - 6, 7 * s, 0], [58, cy + 2, 9 * s, 0], [58, cy + 10, 7 * s, 0]], p);
      limb(c, 58, cy + 10, 58 + o.tail, 60, 10 * s, 4, p.hide); mace(c, 58 + o.tail, 61, p);
    } else {
      for (let i = 0; i < 3; i++) px(c, 52 + i, cy + i * 4, 12 - i * 2, 2, p.hide.rim);
      limb(c, 58, cy - 6, 58, hy + 2, 12 * s, 10 * s, p.hide); head();
    }
  }

  function render(c, dir, o, pal) {
    const p = palette(pal);
    c.save();
    if (dir === 'left') { c.translate(W, 0); c.scale(-1, 1); }
    if (dir === 'down' || dir === 'up') front(c, o, p, dir === 'up'); else side(c, o, p);
    c.restore();
  }
  const anchor = (x, y) => ({ x: R((x / W - 0.5) * DW * 10) / 10, y: R(((y / H - 1) * DH + 12) * 10) / 10 });
  const set = (d, u, l, r) => ({ down: anchor(...d), up: anchor(...u), left: anchor(...l), right: anchor(...r) });
  const head = set([58, 24], [58, 18], [38, 24], [78, 24]);
  const spine = set([58, 36], [58, 40], [63, 33], [53, 33]);
  const mouth = set([58, 33], [58, 14], [20, 29], [96, 29]);

  global.CUSTOM_CREATURE_MODELS.magma_wyvern = {
    id: 'magma_wyvern', name: 'Wyvern Hỏa Nham', habitat: 'air', weightClass: 'colossal', limbCount: 2,
    frameW: W, frameH: H, displayW: DW, displayH: DH,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],
    touchRadius: 58, headOverlayRatio: 0.44, tailOverlayRatio: 0.38,
    headAnchor: head, spineAnchor: spine, saddleAnchor: spine, mouthAnchor: mouth, muzzleAnchor: mouth,

    drawFrame(ctx, dir, f, pal, shading, extra) {
      const walk = f === 'walk_a' ? -1 : f === 'walk_b' ? 1 : 0;
      render(ctx, dir || 'right', {
        ko: f === 'ko_down', blink: f === 'idle_b', breath: f === 'attack', step: walk, fly: !!((extra && extra.isFlying) || (pal && (pal.isFly === true || pal.landed === false))),
        wing: walk * 0.9, tail: walk * 3, sway: -walk, breathY: f === 'idle_b' ? -1 : 0,
        strike: f === 'attack' ? 0.9 : 0, ant: 0,
        baby: !!(extra && extra.isBaby), male: !/^f/i.test((extra && extra.sex) || (pal && pal.sex) || 'M')
      }, pal);
    },

    drawLive(ctx, tf, pal, Shading, _motion, flash) {
      if (!CELL) return;
      tf = tf || {};
      const org = tf.organic || {}, atk = tf.attackPhase || tf.atkTf || {}, gait = org.gait || {};
      const t0 = ((org.tail && org.tail.segments) || [])[0] || {}, n0 = ((org.neck && org.neck.segments) || [])[0] || {};
      const limbs = gait.limbs || tf.limbs || [];
      const wingP = clamp(typeof gait.wingStroke === 'number' ? gait.wingStroke : ((limbs[0] && limbs[0].y) || 0) * 0.65, -1.2, 1.2);
      // Game nên truyền tf.isFlying; nếu thiếu thì suy từ nhịp cánh
      const fly = !!(tf.isFlying || (pal && pal.landed === false));
      const c = CELL.getContext('2d'), m = MASK.getContext('2d'), out = OUT.getContext('2d');
      c.clearRect(0, 0, W, H);
      render(c, tf.dir || 'right', {
        ko: !!(tf.isKO || tf.isCorpse), blink: !!(org.blink && org.blink.isBlinking),
        breath: !!tf.isAttacking && (atk.strike || 0) > 0.16, fly, step: Math.abs(wingP) > 0.15 ? Math.sign(wingP) : 0, wing: wingP,
        tail: clamp((t0.dy || 0) * 1.8, -4, 4), sway: clamp(n0.dy || 0, -3, 3),
        breathY: clamp((org.breath && org.breath.ribShiftY) || 0, -1, 1),
        strike: atk.strike || 0, ant: atk.anticipation || 0,
        baby: !!(tf.isBaby || tf.isCuteForm || tf.formKey === 'juv'), male: !/^f/i.test(tf.sex || (pal && pal.sex) || 'M')
      }, pal);
      const tint = col => { m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H); m.drawImage(CELL, 0, 0);
        m.globalCompositeOperation = 'source-in'; m.fillStyle = col; m.fillRect(0, 0, W, H); };
      out.clearRect(0, 0, W, H);
      tint(palette(pal).outline);
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([x, y]) => out.drawImage(MASK, x, y));
      out.drawImage(CELL, 0, 0);
      const a = typeof flash === 'number' ? flash : tf.hitFlashAlpha || 0;
      if (a > 0.01) { tint('rgba(255,255,255,' + clamp(a, 0, 1) + ')'); out.drawImage(MASK, 0, 0); }
      const w = tf.drawW || DW, h = tf.drawH || DH;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(OUT, R(tf.drawX != null ? tf.drawX : -w / 2), R(tf.drawY != null ? tf.drawY : -h + 12), R(w), R(h));
      ctx.restore();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
