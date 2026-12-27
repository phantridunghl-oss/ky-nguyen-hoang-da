/** data/models/model_crystal_drake.js — Drake Tinh Thể Hang (id: 'crystal_drake')
 *  Thằn lằn bò sát đất, chân dạng ngang, giáp phiến đá, tinh thể phát quang, đuôi cuộn. */
(function (global) {
  'use strict';
  const W = 90, H = 60, DW = 144, DH = 96, R = Math.round;
  const shade = (h, k) => '#' + [1, 3, 5].map(i => Math.min(255, R(parseInt(h.substr(i, 2), 16) * k)).toString(16).padStart(2, '0')).join('');
  const GLOW = { fire: '#ff9c3b', ice: '#8ceeff', lightning: '#fff066', poison: '#66f285', shadow: '#bf73ff' };
  let CELL, MASK, OUT;

  function px(c, x, y, w, h, col) {
    const a = Math.max(1, R(x)), b = Math.max(1, R(y)), e = Math.min(W - 1, R(x) + R(w)), f = Math.min(H - 1, R(y) + R(h));
    if (e > a && f > b) { c.fillStyle = col; c.fillRect(a, b, e - a, f - b); }
  }
  function ell(c, cx, cy, rx, ry, t) {
    for (let y = -R(ry); y <= R(ry); y++) {
      const n = y / Math.max(1, R(ry)), s = Math.floor(rx * Math.sqrt(1 - n * n));
      px(c, R(cx) - s, R(cy) + y, s * 2 + 1, 1, n < -0.6 ? t.hi : n > 0.55 ? t.lo : t.base);
    }
  }
  function limb(c, pts, w0, w1, t) {
    for (let k = 1; k < pts.length; k++) {
      const [a, b] = [pts[k - 1], pts[k]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1;
      for (let i = 0; i <= n; i++) { const u = i / n, r = (w0 + (w1 - w0) * (k - 1 + u) / (pts.length - 1)) / 2;
        ell(c, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, r, r, t); }
    }
  }
  function gem(c, x, y, h, lean, glow) {
    for (let i = 0; i < h; i++) { const w = Math.max(1, R(4 * (1 - i / h))), X = x + lean * i / h - w / 2;
      px(c, X, y - i, w, 1, glow); px(c, X, y - i, 1, 1, '#ffffff'); }
  }
  // chân gập khuỷu cao hơn thân, bàn xòe 3 ngón
  function leg(c, hx, hy, kx, ky, fx, fy, t) {
    limb(c, [[hx, hy], [fx, fy - 2]], 7, 4, t);
    px(c, fx - 3, fy - 2, 8, 2, t.base);
    [-4, 0, 4].forEach(d => px(c, fx + d, fy - 1, 2, 2, '#1a1622'));
  }
  const tone = h => ({ hi: shade(h, 1.3), base: h, lo: shade(h, 0.66) });

  function drawFrame(c, dir, pose, pal) {
    if (!c) return;
    pal = pal || {};
    const hide = tone(pal.base || '#59506e'), far = tone(shade(hide.base, 0.7)), plate = tone(shade(hide.base, 0.72));
    const glow = GLOW[pal.elemId] || pal.accent || '#a6ff4d';
    const baby = !!(pal.isCuteForm || pal.formKey === 'juv'), male = pal.gender !== 'F';
    const walk = pose === 'walk_a' ? 1 : pose === 'walk_b' ? -1 : 0, atk = pose === 'attack', sleep = pose === 'sleep';
    const k = baby ? 0.55 : male ? 1 : 0.75, breath = pose === 'idle_b' ? 1 : 0;
    const lift = v => walk === v ? 3 : 0;
    const eye = (x, y) => { if (sleep) return px(c, x - 1, y, 4, 1, '#120d1c');
      ell(c, x, y, baby ? 3 : 2, baby ? 3 : 2, tone(glow)); px(c, x, y - 1, 1, 3, '#120d1c'); };
    c.save();
    c.imageSmoothingEnabled = false;
    if (dir === 'left') { c.translate(W, 0); c.scale(-1, 1); }

    if (dir === 'left' || dir === 'right') {
      const by = (sleep ? 50 : atk ? 44 : 42) + breath, hx = atk ? 70 : 67, hy = sleep ? 51 : by - (atk ? 1 : 4);
      leg(c, 56, by, 66, by - 7 + (sleep ? 8 : 0), 68 + walk * 3, 57 - lift(-1), far);
      leg(c, 34, by, 26, by - 7 + (sleep ? 8 : 0), 30 - walk * 3, 57 - lift(1), far);
      limb(c, [[32, by], [18, by + 6], [7, by + 2 + walk * 2], [6, by - 9], [13, by - 11], [15, by - 5]], 10, 2, hide);
      ell(c, 44, by, 19, baby ? 9 : 8, hide);
      [[30, 6], [38, 8], [47, 9], [55, 7]].forEach(([x, w], i) => { ell(c, x, by - 5, w * 0.7, 4, plate);
        gem(c, x, by - 8, R((i % 2 ? 13 : 8) * k), -4, glow); });
      for (let x = 34; x < 56; x += 6) px(c, x, by + 2, 3, 1, glow);
      limb(c, [[56, by], [hx, hy]], 10, 8, hide);
      ell(c, hx + 3, hy, 8, baby ? 7 : 6, hide);
      px(c, hx + 6, hy - 2, 13, 5, hide.base); px(c, hx + 6, hy - 3, 10, 1, hide.hi);
      if (atk) { px(c, hx + 6, hy + 3, 12, 4, '#3a1430'); [8, 12, 16].forEach(d => px(c, hx + d, hy + 3, 1, 2, '#ffffff')); }
      px(c, hx + 4, hy + (atk ? 7 : 3), 14, 2, hide.lo);
      gem(c, hx - 1, hy - 4, R(9 * k), -6, glow);
      eye(hx + 4, hy - 3); px(c, hx + 17, hy - 1, 1, 1, '#120d1c');
      leg(c, 53, by + 2, 61, by + 3 + (sleep ? 3 : 0), 61 - walk * 3, 58 - lift(1), hide);
      leg(c, 37, by + 2, 45, by + 2 + (sleep ? 3 : 0), 40 + walk * 3, 58 - lift(-1), hide);
    } else {
      const back = dir === 'up', by = (sleep ? 47 : 40) + breath, hy = back ? by - 17 : sleep ? 50 : by + (atk ? 4 : -2);
      for (const d of [-1, 1]) {
        const X = v => 45 + d * v, up = lift(d);
        leg(c, X(8), by - 7, X(19), by - 8 + up, X(22), 50 - up, far);
        leg(c, X(10), by + 3, X(22), by + 2 - up, X(24), 58 - up, hide);
      }
      const head = () => {
        for (const d of [-1, 1]) gem(c, 45 + d * 9, hy - 4, R(10 * k), d * 6, glow);
        ell(c, 45, hy, 12, baby ? 9 : 7, back ? plate : hide);
        if (back) return;
        eye(37, hy - 5); eye(53, hy - 5);
        px(c, 42, hy + 1, 2, 1, hide.lo); px(c, 47, hy + 1, 2, 1, hide.lo);
        px(c, 37, hy + 3, 17, atk ? 5 : 1, atk ? '#3a1430' : hide.lo);
        if (atk) [39, 44, 50].forEach(x => px(c, x, hy + 3, 1, 2, '#ffffff'));
      };
      if (back) head();
      ell(c, 45, by, 14, 12, hide);
      ell(c, 45, by - 2, 10, 8, plate);
      [[-7, 7], [7, 7], [0, 13]].forEach(([d, h]) => gem(c, 45 + d, by - 2 + (d ? 3 : 0), R(h * k), d / 2, glow));
      if (back) limb(c, [[45, by + 8], [45 + walk * 5, 55], [56 + walk * 3, 54], [57 + walk * 3, 48]], 8, 2, hide);
      else head();
    }
    c.restore();
  }

  function ensureLiveBuffers(w, h) {
    if (typeof document === 'undefined') return null;
    if (!CELL) [CELL, MASK, OUT] = [0, 1, 2].map(() => document.createElement('canvas'));
    if (CELL.width !== w || CELL.height !== h) [CELL, MASK, OUT].forEach(x => { x.width = w; x.height = h; });
    return { cell: CELL, mask: MASK, out: OUT };
  }
  const anchor = (x, y) => ({ x: R((x / W - 0.5) * DW * 10) / 10, y: R(((y / H - 1) * DH + 12) * 10) / 10 });
  const set = ([x, y], d, u) => ({ right: anchor(x, y), left: anchor(W - x, y), down: anchor(...d), up: anchor(...u) });
  const spine = set([44, 33], [45, 30], [45, 37]), mouth = set([85, 40], [45, 42], [45, 17]);

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};
  global.CUSTOM_CREATURE_MODELS.crystal_drake = {
    id: 'crystal_drake', name: 'Drake Tinh Thể Hang', frameW: W, frameH: H, displayW: DW, displayH: DH,
    weightClass: 'medium', limbCount: 4, isFly: false, isAquatic: false,
    touchRadius: 52, headOverlayRatio: 0.46, tailOverlayRatio: 0.36,
    headAnchor: set([70, 38], [45, 38], [45, 23]), spineAnchor: spine, saddleAnchor: spine,
    mouthAnchor: mouth, muzzleAnchor: mouth, ensureLiveBuffers, drawFrame
  };
})(typeof window !== 'undefined' ? window : globalThis);
