/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Zero-MB Procedural Web Audio Ecosystem (16-bit)
 * Plays all combat, weapon, creature, footstep, UI & gentle ambience sounds using AudioContext
 * (no MP3 files, 100% offline PWA, auto-unlocks on first touch/click/key on iOS/Android).
 */
window.KNG = window.KNG || {};

(function () {
  'use strict';

  const PREF_KEY = 'KNG_AUDIO_PREFS';
  const prefs = { muted: false, masterVol: 0.90, sfxVol: 0.72, ambVol: 0.35 };
  try {
    const raw = typeof localStorage !== 'undefined' && localStorage.getItem(PREF_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (typeof saved.muted === 'boolean') prefs.muted = saved.muted;
      if (typeof saved.masterVol === 'number') prefs.masterVol = Math.max(0, Math.min(1, saved.masterVol));
      if (typeof saved.sfxVol === 'number') prefs.sfxVol = Math.max(0, Math.min(1, saved.sfxVol));
      if (typeof saved.ambVol === 'number') prefs.ambVol = Math.max(0, Math.min(1, saved.ambVol));
    }
  } catch (_) {}

  let ctx = null;
  let noiseBuf = null;
  let ambSrc = null;
  let ambFilter = null;
  let ambGain = null;
  let chimeTimer = null;
  let lastStepAt = 0;
  let curZone = 'camp';
  let curRain = false;

  function savePrefs() {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    } catch (_) {}
  }

  function ensureCtx() {
    if (prefs.muted) return null;
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
        const len = ctx.sampleRate;
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      } catch (_) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume().catch(() => {}); } catch (_) {}
    }
    return ctx;
  }

  function updateAmbGain() {
    if (!ambGain || !ctx) return;
    const hidden = typeof document !== 'undefined' && document.hidden;
    const target = (prefs.muted || hidden) ? 0 : prefs.masterVol * prefs.ambVol * (curRain ? 0.14 : 0.055);
    try { ambGain.gain.setTargetAtTime(target, ctx.currentTime, 0.25); } catch (_) {}
  }

  function startAmbienceLoop() {
    const ac = ensureCtx();
    if (!ac || !noiseBuf || ambSrc) return;
    try {
      ambSrc = ac.createBufferSource();
      ambSrc.buffer = noiseBuf;
      ambSrc.loop = true;
      ambFilter = ac.createBiquadFilter();
      ambFilter.type = 'lowpass';
      ambFilter.frequency.value = curRain ? 1200 : 420;
      ambGain = ac.createGain();
      ambGain.gain.value = 0;
      ambSrc.connect(ambFilter);
      ambFilter.connect(ambGain);
      ambGain.connect(ac.destination);
      ambSrc.start();
      updateAmbGain();
      if (!chimeTimer) {
        const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
        chimeTimer = setInterval(() => {
          if (prefs.muted || prefs.ambVol <= 0.02 || !ctx || ctx.state !== 'running') return;
          if (typeof document !== 'undefined' && document.hidden) return;
          if (Math.random() < 0.45) {
            const f = PENTA[Math.floor(Math.random() * PENTA.length)];
            const t0 = ctx.currentTime;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = curZone && curZone.startsWith('cave_') ? 'triangle' : 'sine';
            o.frequency.value = f * (curZone === 'snow_peaks' ? 1.5 : 1);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(prefs.ambVol * 0.045, t0 + 0.18);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.45);
            o.connect(g); g.connect(ctx.destination);
            o.start(t0); o.stop(t0 + 1.5);
          }
        }, 4200);
      }
    } catch (_) {}
  }

  function tone(type, f0, f1, dur, vol, delay) {
    const ac = ensureCtx();
    if (!ac || prefs.sfxVol <= 0.005) return;
    try {
      const t0 = ac.currentTime + (delay || 0);
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(20, f0), t0);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
      const peak = Math.max(0.0002, (vol || 0.25) * prefs.sfxVol * prefs.masterVol);
      g.gain.setValueAtTime(peak, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (_) {}
  }

  function noise(filterType, freq, dur, vol, delay, q) {
    const ac = ensureCtx();
    if (!ac || !noiseBuf || prefs.sfxVol <= 0.005) return;
    try {
      const t0 = ac.currentTime + (delay || 0);
      const src = ac.createBufferSource();
      src.buffer = noiseBuf;
      const flt = ac.createBiquadFilter();
      flt.type = filterType || 'bandpass';
      flt.frequency.value = freq || 800;
      if (q) flt.Q.value = q;
      const g = ac.createGain();
      const peak = Math.max(0.0002, (vol || 0.2) * prefs.sfxVol * prefs.masterVol);
      g.gain.setValueAtTime(peak, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt); flt.connect(g); g.connect(ac.destination);
      src.start(t0, Math.random() * 0.4, dur + 0.02);
    } catch (_) {}
  }

  const Audio = {
    unlock() {
      const ac = ensureCtx();
      if (ac) startAmbienceLoop();
    },

    getPrefs() {
      return { muted: prefs.muted, masterVol: prefs.masterVol, sfxVol: prefs.sfxVol, ambVol: prefs.ambVol };
    },

    setMasterVol(v) {
      prefs.masterVol = Math.max(0, Math.min(1, Number(v)));
      savePrefs();
      updateAmbGain();
    },

    setMuted(m) {
      prefs.muted = !!m;
      savePrefs();
      updateAmbGain();
      if (!prefs.muted) { ensureCtx(); startAmbienceLoop(); }
      return prefs.muted;
    },

    toggleMute() {
      return Audio.setMuted(!prefs.muted);
    },

    setSfxVol(v) {
      prefs.sfxVol = Math.max(0, Math.min(1, Number(v)));
      savePrefs();
    },

    setAmbVol(v) {
      prefs.ambVol = Math.max(0, Math.min(1, Number(v)));
      savePrefs();
      updateAmbGain();
      if (prefs.ambVol > 0 && !prefs.muted) startAmbienceLoop();
    },

    setAmbience(zoneId, isRaining) {
      curZone = zoneId || 'camp';
      curRain = !!isRaining;
      if (ambFilter && ctx) {
        const freq = curRain ? 1350 : (curZone.startsWith('cave_') ? 260 : curZone === 'snow_peaks' ? 760 : curZone === 'ocean' || curZone === 'deep_ocean' ? 620 : 420);
        try { ambFilter.frequency.setTargetAtTime(freq, ctx.currentTime, 0.35); } catch (_) {}
      }
      updateAmbGain();
    },

    play(kind, opts) {
      if (prefs.muted || prefs.sfxVol <= 0.005) return;
      opts = opts || {};
      switch (kind) {
        case 'swing':
          noise('bandpass', 1100, 0.12, 0.18, 0, 1.4);
          tone('triangle', 260, 110, 0.09, 0.10);
          break;
        case 'chop_wood':
          tone('triangle', 155, 68, 0.11, 0.30);
          noise('bandpass', 520, 0.07, 0.18, 0, 1.2);
          break;
        case 'mine_rock':
          tone('sine', 1480, 1120, 0.13, 0.18);
          tone('sine', 2280, 1890, 0.09, 0.12, 0.01);
          noise('highpass', 2400, 0.05, 0.12);
          break;
        case 'bow':
          tone('triangle', 340, 165, 0.14, 0.24);
          noise('highpass', 1600, 0.06, 0.10);
          break;
        case 'gun':
          noise('lowpass', 1400, 0.13, 0.32);
          tone('square', 180, 52, 0.09, 0.22);
          break;
        case 'railgun':
          tone('sawtooth', 240, 1850, 0.18, 0.18);
          tone('sawtooth', 1850, 110, 0.24, 0.22, 0.16);
          noise('bandpass', 950, 0.25, 0.22, 0.16, 0.9);
          break;
        case 'hit':
          tone('triangle', 145, 52, 0.08, 0.24);
          noise('lowpass', 650, 0.06, 0.16);
          break;
        case 'fireball':
          noise('lowpass', 480, 0.36, 0.36);
          tone('sawtooth', 120, 38, 0.32, 0.26);
          break;
        case 'shock':
          tone('sawtooth', 920, 260, 0.07, 0.14);
          noise('highpass', 2600, 0.14, 0.18);
          break;
        case 'step': {
          const now = Date.now();
          if (now - lastStepAt < 260) return;
          lastStepAt = now;
          const sf = opts.surface || 'grass';
          if (sf === 'water') {
            tone('sine', 290, 520, 0.09, 0.08);
            noise('bandpass', 900, 0.08, 0.09, 0, 1.5);
          } else if (sf === 'stone') {
            noise('bandpass', 1650, 0.045, 0.08, 0, 2.0);
          } else {
            noise('lowpass', 580, 0.055, 0.06);
          }
          break;
        }
        case 'levelup':
        case 'tame':
        case 'hatch':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone('square', f, f * 1.01, 0.14, 0.11, i * 0.085));
          break;
        case 'emote':
          tone('sine', 520, 780, 0.09, 0.11);
          break;
        case 'giant_step': {
          const ac = ensureCtx();
          if (!ac) return;
          const prox = Math.max(0, Math.min(1, typeof opts === 'number' ? opts : (opts && opts.prox !== undefined ? Number(opts.prox) : 0.5)));
          if (prox <= 0.02) return;
          try {
            const t0 = ac.currentTime;
            const flt = ac.createBiquadFilter();
            flt.type = 'lowpass';
            flt.frequency.setValueAtTime(180, t0);
            const g = ac.createGain();
            const peak = Math.max(0.0005, Math.min(0.32, 0.32 * prox) * prefs.sfxVol * prefs.masterVol);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(peak, t0 + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.17);
            const o1 = ac.createOscillator();
            o1.type = 'sine';
            o1.frequency.setValueAtTime(92, t0);
            o1.frequency.exponentialRampToValueAtTime(34, t0 + 0.17);
            const o2 = ac.createOscillator();
            o2.type = 'triangle';
            o2.frequency.setValueAtTime(84, t0);
            o2.frequency.exponentialRampToValueAtTime(32, t0 + 0.17);
            const g2 = ac.createGain();
            g2.gain.value = 0.45;
            o1.connect(flt);
            o2.connect(g2);
            g2.connect(flt);
            flt.connect(g);
            g.connect(ac.destination);
            o1.start(t0); o2.start(t0);
            o1.stop(t0 + 0.19); o2.stop(t0 + 0.19);
            noise('lowpass', 155, 0.14, 0.08 * prox);
          } catch (_) {}
          break;
        }
        case 'click':
          tone('triangle', 740, 480, 0.032, 0.08);
          break;
        case 'ui':
          tone('sine', 660, 880, 0.038, 0.07);
          break;
      }
    },

    playCreature(kind, sizeTier) {
      if (prefs.muted || prefs.sfxVol <= 0.005) return;
      const tier = Math.max(1, Math.min(3, sizeTier || 2));
      if (kind === 'roar' || kind === 'cry') {
        if (tier >= 3) {
          tone('sawtooth', 95, 42, 0.62, 0.28);
          noise('lowpass', 360, 0.58, 0.26);
        } else if (tier === 2) {
          tone('sawtooth', 320, 145, 0.28, 0.18);
          noise('bandpass', 720, 0.22, 0.15, 0, 1.4);
        } else {
          tone('triangle', 640, 920, 0.12, 0.12);
          tone('triangle', 840, 560, 0.10, 0.09, 0.09);
        }
      } else if (kind === 'ko') {
        tone('triangle', 110, 36, 0.26, 0.30);
        noise('lowpass', 300, 0.22, 0.20);
      } else if (kind === 'stomp') {
        tone('sine', 76, 32, 0.16, 0.24);
      }
    }
  };

  if (typeof window !== 'undefined' && window.addEventListener) {
    const firstUnlock = () => {
      Audio.unlock();
      window.removeEventListener('touchstart', firstUnlock);
      window.removeEventListener('mousedown', firstUnlock);
      window.removeEventListener('keydown', firstUnlock);
    };
    window.addEventListener('touchstart', firstUnlock, { passive: true });
    window.addEventListener('mousedown', firstUnlock, { passive: true });
    window.addEventListener('keydown', firstUnlock, { passive: true });
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', updateAmbGain);
  }

  window.KNG.Audio = Audio;
})();
