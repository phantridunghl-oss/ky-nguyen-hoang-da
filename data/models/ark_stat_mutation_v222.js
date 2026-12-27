// ============================================================================
// KỶ NGUYÊN HOANG DÃ — ĐỘT BIẾN CHỈ SỐ & DÒNG MÁU CHUẨN ARK (v2.2.2)
// File: data/models/ark_stat_mutation_v222.js
// Quy chuẩn: 0% ctx.shadowBlur, imageSmoothingEnabled = false, tiếng Việt tự nhiên
// ============================================================================
(function initArkStatMutationV222(root) {
  'use strict';

  const KNG = (root.KNG = root.KNG || {});
  if (KNG.ArkStatMutationV222 && KNG.ArkStatMutationV222._installed) {
    return;
  }

  const VERSION = '2.2.2';
  const MAX_SIDE_MUT = 20;
  const MAX_TOTAL_MUT = 40;
  const MAX_SPD_STACKS = 10; // tối đa +30% tốc chạy từ đột biến

  const MUTATION_COLORS = [
    { id: 'blood_dragon', name: 'Đỏ Huyết Long', hex: '#ff4757' },
    { id: 'aether_blue',  name: 'Xanh Aether',   hex: '#2ae8ff' },
    { id: 'golden',       name: 'Vàng Hoàng Kim', hex: '#ffd35c' },
    { id: 'void_purple',  name: 'Tím Hư Không',  hex: '#b565ff' },
    { id: 'emerald',      name: 'Lục Ngọc Bích', hex: '#2ed573' },
    { id: 'platinum',     name: 'Bạch Kim',      hex: '#e8f4ff' },
    { id: 'obsidian',     name: 'Hắc Diện',      hex: '#57606f' }
  ];

  const STAT_LABELS = {
    hp: 'Máu',
    atk: 'Sát Thương',
    sta: 'Thể Lực',
    weight: 'Tải Trọng',
    spd: 'Tốc Chạy'
  };

  const STAT_KEYS = ['hp', 'atk', 'sta', 'weight', 'spd'];

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ensureMutations(pet) {
    if (!pet) return null;
    if (!pet.mutations || typeof pet.mutations !== 'object') {
      pet.mutations = {
        pat: 0,
        mat: 0,
        stats: { hp: 0, atk: 0, sta: 0, weight: 0, spd: 0 },
        colorId: null,
        colorHex: null,
        colorName: null
      };
    }
    const m = pet.mutations;
    m.pat = Math.max(0, Math.floor(Number(m.pat) || 0));
    m.mat = Math.max(0, Math.floor(Number(m.mat) || 0));
    if (!m.stats || typeof m.stats !== 'object') {
      m.stats = { hp: 0, atk: 0, sta: 0, weight: 0, spd: 0 };
    }
    for (let i = 0; i < STAT_KEYS.length; i++) {
      const k = STAT_KEYS[i];
      m.stats[k] = Math.max(0, Math.floor(Number(m.stats[k]) || 0));
    }
    return m;
  }

  function getTotalStacks(pet) {
    const m = ensureMutations(pet);
    if (!m) return 0;
    return m.pat + m.mat;
  }

  function getSpec(specOrId) {
    if (!specOrId) return {};
    if (typeof specOrId === 'string') return (KNG.CREATURE_MAP && KNG.CREATURE_MAP[specOrId]) || {};
    return specOrId;
  }

  function getStatDeltaPerStack(spec, statKey) {
    const sp = getSpec(spec);
    if (statKey === 'hp') return Math.max(25, Math.round((sp.hp || 100) * 0.06));
    if (statKey === 'atk') return Math.max(4, Math.round((sp.atk || 15) * 0.05));
    if (statKey === 'sta') {
      const baseSta = sp.sta || (140 + (sp.sizeTier || 2) * 30);
      return Math.max(12, Math.round(baseSta * 0.06));
    }
    if (statKey === 'weight') {
      const baseW = sp.weight || (140 + (sp.sizeTier || 2) * 140);
      return Math.max(20, Math.round(baseW * 0.08));
    }
    if (statKey === 'spd') {
      const baseSpd = Number(sp.spd) || 100;
      return Math.max(3, Math.round(baseSpd * 0.03));
    }
    return 0;
  }

  function applyOneStackToPet(pet, sp, statKey) {
    const m = ensureMutations(pet);
    const delta = getStatDeltaPerStack(sp, statKey);
    m.stats[statKey] = (m.stats[statKey] || 0) + 1;
    pet.lv = (pet.lv || 1) + 2;

    if (statKey === 'hp') {
      pet.maxHp = (pet.maxHp || 100) + delta;
      pet.hp = Math.min(pet.maxHp, (pet.hp || pet.maxHp) + delta);
      if (typeof pet.baseMaxHp === 'number') pet.baseMaxHp += delta;
      if (pet.postTameBase && typeof pet.postTameBase.hp === 'number') pet.postTameBase.hp += delta;
      if (pet._arkAdultBase && typeof pet._arkAdultBase.maxHp === 'number') pet._arkAdultBase.maxHp += delta;
    } else if (statKey === 'atk') {
      pet.atk = (pet.atk || 10) + delta;
      if (typeof pet.baseAtk === 'number') pet.baseAtk += delta;
      if (pet.postTameBase && typeof pet.postTameBase.atk === 'number') pet.postTameBase.atk += delta;
      if (pet._arkAdultBase && typeof pet._arkAdultBase.atk === 'number') pet._arkAdultBase.atk += delta;
    } else if (statKey === 'sta') {
      pet.maxSta = (pet.maxSta || 150) + delta;
      pet.sta = Math.min(pet.maxSta, (pet.sta || pet.maxSta) + delta);
      if (typeof pet.baseMaxSta === 'number') pet.baseMaxSta += delta;
      if (pet.postTameBase && typeof pet.postTameBase.sta === 'number') pet.postTameBase.sta += delta;
    } else if (statKey === 'weight') {
      pet.maxWeight = (pet.maxWeight || 200) + delta;
      if (typeof pet.baseMaxWeight === 'number') pet.baseMaxWeight += delta;
      if (pet.postTameBase && typeof pet.postTameBase.weight === 'number') pet.postTameBase.weight += delta;
      if (pet._arkAdultBase && typeof pet._arkAdultBase.maxWeight === 'number') pet._arkAdultBase.maxWeight += delta;
    } else if (statKey === 'spd') {
      const baseSpd = Number(sp.spd) || 100;
      const capSpd = Math.round(baseSpd * 1.30);
      pet.spd = Math.min(capSpd, (pet.spd || baseSpd) + delta);
      pet.spdPct = Math.min(130, Math.round(((pet.spd || baseSpd) / baseSpd) * 100));
      if (typeof pet.baseSpd === 'number') pet.baseSpd = Math.min(capSpd, pet.baseSpd + delta);
      if (pet.postTameBase && typeof pet.postTameBase.spd === 'number') pet.postTameBase.spd = Math.min(capSpd, pet.postTameBase.spd + delta);
      if (pet._arkAdultBase && typeof pet._arkAdultBase.spd === 'number') pet._arkAdultBase.spd = Math.min(capSpd, pet._arkAdultBase.spd + delta);
    }

    return delta;
  }

  function pickHigherStat(a, b) {
    const hi = Math.max(a, b);
    const lo = Math.min(a, b);
    return Math.random() < 0.70 ? hi : lo;
  }

  function buildBredEggInheritance(petA, petB, spec) {
    const sp = getSpec(spec || (petA && petA.creatureId));
    const dad = (petA && petA.gender === 'male') ? petA : (petB && petB.gender === 'male') ? petB : petA;
    const mom = (dad === petA) ? petB : petA;
    const md = ensureMutations(dad);
    const mm = ensureMutations(mom);

    const inheritedStats = {
      hp: pickHigherStat((dad && dad.maxHp) || sp.hp || 100, (mom && mom.maxHp) || sp.hp || 100),
      atk: pickHigherStat((dad && dad.atk) || sp.atk || 15, (mom && mom.atk) || sp.atk || 15),
      sta: pickHigherStat((dad && dad.maxSta) || 180, (mom && mom.maxSta) || 180),
      weight: pickHigherStat((dad && dad.maxWeight) || 260, (mom && mom.maxWeight) || 260),
      spd: pickHigherStat((dad && dad.spd) || sp.spd || 100, (mom && mom.spd) || sp.spd || 100)
    };

    const stats = {};
    for (let i = 0; i < STAT_KEYS.length; i++) {
      const k = STAT_KEYS[i];
      stats[k] = Math.max((md && md.stats[k]) || 0, (mm && mm.stats[k]) || 0);
    }

    const pat = Math.min(MAX_SIDE_MUT, ((md && (md.pat + md.mat)) || 0));
    const mat = Math.min(MAX_SIDE_MUT, ((mm && (mm.pat + mm.mat)) || 0));
    const colorSrc = (md && md.colorId) ? md : (mm && mm.colorId) ? mm : null;

    return {
      inheritedStats,
      inheritedMutations: {
        pat,
        mat,
        stats,
        colorId: colorSrc ? colorSrc.colorId : null,
        colorHex: colorSrc ? colorSrc.colorHex : null,
        colorName: colorSrc ? colorSrc.colorName : null
      }
    };
  }

  function getHatchMutationChancePct(state) {
    const lv = (state && state.campLevels && Number(state.campLevels.bio_hatchery)) || 1;
    const clampedLv = Math.max(1, Math.min(10, Math.floor(lv)));
    let basePct = Math.round((2 + ((clampedLv - 1) / 9) * 13) * 10) / 10;
    if (KNG.CampBalanceV199 && typeof KNG.CampBalanceV199.getBuildingStats === 'function') {
      try {
        const st = KNG.CampBalanceV199.getBuildingStats('bio_hatchery', clampedLv);
        if (st && typeof st.mutationChancePct === 'number') basePct = st.mutationChancePct;
      } catch (_) {}
    }
    const mutRate = (KNG.getWorldRates && Number(KNG.getWorldRates().mutationRate)) || 1.0;
    basePct = Math.round(basePct * Math.max(0.5, mutRate) * 10) / 10;
    const charges = (state && Number(state.mutationSerumCharges)) || 0;
    if (charges > 0) {
      let boosted = Math.round(basePct * 2.5 * 10) / 10;
      if (clampedLv >= 7) boosted = Math.max(35, boosted);
      return Math.min(95, boosted);
    }
    return Math.min(95, basePct);
  }

  function pickRandomStatKey(pet) {
    const m = ensureMutations(pet);
    const pool = STAT_KEYS.filter(k => k !== 'spd' || (m.stats.spd || 0) < MAX_SPD_STACKS);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function rollAndApplyHatchMutations(pet, egg, state, api) {
    if (!pet || pet._v222MutRolled) return { gained: 0, details: [] };
    pet._v222MutRolled = true;
    const sp = getSpec(pet.creatureId);
    const m = ensureMutations(pet);

    if (egg && egg.inheritedMutations) {
      const im = egg.inheritedMutations;
      m.pat = Math.min(MAX_SIDE_MUT, Math.floor(Number(im.pat) || 0));
      m.mat = Math.min(MAX_SIDE_MUT, Math.floor(Number(im.mat) || 0));
      if (im.stats) {
        STAT_KEYS.forEach(k => { m.stats[k] = Math.max(0, Math.floor(Number(im.stats[k]) || 0)); });
      }
      if (im.colorId) {
        m.colorId = im.colorId;
        m.colorHex = im.colorHex;
        m.colorName = im.colorName;
      }
    }

    const baseChance = getHatchMutationChancePct(state);
    const usedSerum = !!((state && state.mutationSerumCharges > 0));
    if (usedSerum && state) {
      state.mutationSerumCharges = Math.max(0, state.mutationSerumCharges - 1);
    }

    const details = [];
    let gained = 0;

    // Roll nhánh Cha
    if (m.pat < MAX_SIDE_MUT && (m.pat + m.mat) < MAX_TOTAL_MUT) {
      if (Math.random() * 100 < baseChance) {
        const sk = pickRandomStatKey(pet);
        const delta = applyOneStackToPet(pet, sp, sk);
        m.pat += 1;
        gained++;
        details.push(`Cha +${sk === 'spd' ? '3%' : delta} ${STAT_LABELS[sk]}`);
      }
    }

    // Roll nhánh Mẹ (cho phép Đột Biến Kép +2 tầng cùng lúc!)
    if (m.mat < MAX_SIDE_MUT && (m.pat + m.mat) < MAX_TOTAL_MUT) {
      if (Math.random() * 100 < baseChance) {
        const sk = pickRandomStatKey(pet);
        const delta = applyOneStackToPet(pet, sp, sk);
        m.mat += 1;
        gained++;
        details.push(`Mẹ +${sk === 'spd' ? '3%' : delta} ${STAT_LABELS[sk]}`);
      }
    }

    if (gained > 0) {
      const col = MUTATION_COLORS[Math.floor(Math.random() * MUTATION_COLORS.length)];
      m.colorId = col.id;
      m.colorHex = col.hex;
      m.colorName = col.name;
      pet.mutated = true;
      pet.mutationLabel = col.name;
      pet.mutationStat = details.join(', ');
      const kindLbl = gained >= 2 ? 'ĐỘT BIẾN KÉP (+2 tầng)' : 'ĐỘT BIẾN';
      const msg = `🧬 ${kindLbl}! ${pet.name} nhận màu ${col.name} (${details.join(' • ')}) [Cha ${m.pat}/20 • Mẹ ${m.mat}/20]!`;
      if (api && api.toast) api.toast(msg, 'good');
      if (api && api.logChat) api.logChat(msg, 'sys');
    }

    return { gained, details, usedSerum };
  }

  function injectMutationSerum(state, api) {
    if (!state || !state.inv) return false;
    const hasCrystals = (state.inv.element_crystal || 0) >= 3 && (state.inv.energy_core || 0) >= 1;
    const hasTribute = (state.inv.boss_tribute || 0) >= 1;
    if (!hasCrystals && !hasTribute) {
      if (api && api.toast) api.toast('Cần 3 Pha Lê Nguyên Tố + 1 Lõi Năng Lượng (hoặc 1 Cổ Vật Boss)!', 'bad');
      return false;
    }
    if (hasCrystals) {
      state.inv.element_crystal -= 3;
      state.inv.energy_core -= 1;
    } else {
      state.inv.boss_tribute -= 1;
    }
    state.mutationSerumCharges = (Number(state.mutationSerumCharges) || 0) + 3;
    const pct = getHatchMutationChancePct(state);
    if (api && api.toast) api.toast(`🧬 Đã bơm Tinh Chất Đột Biến! (+3 trứng • Tỉ lệ hiện tại: ${pct}%)`, 'good');
    if (api && api.saveGame) api.saveGame(true);
    if (api && api.openModal) api.openModal('bio_hatchery');
    return true;
  }

  function renderMutationSummaryHtml(pet) {
    if (!pet) return '';
    const m = ensureMutations(pet);
    const total = m.pat + m.mat;
    const parts = STAT_KEYS
      .filter(k => (m.stats[k] || 0) > 0)
      .map(k => `${STAT_LABELS[k]} +${m.stats[k]}`);
    const colHtml = m.colorHex
      ? `<span style="display:inline-flex;align-items:center;gap:4px;margin-top:2px"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${escHtml(m.colorHex)};border:1px solid #fff"></i><b>${escHtml(m.colorName || 'Màu Hiếm')}</b></span>`
      : '<span style="opacity:0.75">Chưa mang màu đột biến</span>';
    return `<div style="margin-top:6px;padding:6px 8px;border:1px solid rgba(181,101,255,0.55);border-radius:6px;background:rgba(28,18,46,0.72);font-size:11px;line-height:1.45">
      <div><b>🧬 Dòng Máu Đột Biến:</b> Cha <b style="color:#7cd8ff">${m.pat}/${MAX_SIDE_MUT}</b> • Mẹ <b style="color:#ff9ad5">${m.mat}/${MAX_SIDE_MUT}</b> <small>(Tổng ${total}/${MAX_TOTAL_MUT})</small></div>
      <div>${parts.length ? `<span style="color:#ffe169">${escHtml(parts.join(' • '))}</span>` : '<span style="opacity:0.75">Chưa có tầng chỉ số đột biến</span>'}</div>
      <div>${colHtml}</div>
    </div>`;
  }

  KNG.ArkStatMutationV222 = {
    version: VERSION,
    _installed: true,
    MUTATION_COLORS,
    MAX_SIDE_MUT,
    MAX_TOTAL_MUT,
    ensureMutations,
    getTotalStacks,
    getStatDeltaPerStack,
    buildBredEggInheritance,
    getHatchMutationChancePct,
    rollAndApplyHatchMutations,
    injectMutationSerum,
    renderMutationSummaryHtml
  };
})(typeof window !== 'undefined' ? window : globalThis);
