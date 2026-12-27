/* ==========================================================================
 * KỶ NGUYÊN HOANG DÃ — CORE SYSTEMS v2.5.0
 * File: data/models/ark_v250_core.js
 * ==========================================================================
 * - Hệ thống 5 Siêu Boss 3 độ khó: Yếu (Gamma) • Trung Bình (Beta) • Khó (Alpha)
 * - Mở khóa công thức & vật phẩm theo bậc độ khó Boss
 * - Tương thích 100% file save cũ (migrateLegacyBossProgress)
 * - Danh mục Cửa Hàng Trao Đổi Tiền Vàng (Mua & Bán, chống exploit giá)
 * ========================================================================== */
(function (root) {
  'use strict';

  const KNG = (root.KNG = root.KNG || {});
  const VERSION = '2.5.0';

  // --------------------------------------------------------------------------
  // 1. HỆ THỐNG 5 SIÊU BOSS — 3 CHẾ ĐỘ ĐỘ KHÓ (GAMMA / BETA / ALPHA)
  // --------------------------------------------------------------------------
  const BOSS_DIFFICULTIES = {
    gamma: {
      id: 'gamma',
      label: 'Yếu (Gamma)',
      short: 'Yếu',
      icon: '🟢',
      color: '#4ade80',
      hpMult: 0.60,
      atkMult: 0.70,
      skillCdMult: 1.15,
      atkCdMult: 1.00,
      goldMult: 1,
      expMult: 0.85,
      minRarIdx: 2,
      lootLabel: 'Vật phẩm Hiếm (Tinh xảo)',
      tier: 1
    },
    beta: {
      id: 'beta',
      label: 'Trung Bình (Beta)',
      short: 'Trung Bình',
      icon: '🟡',
      color: '#facc15',
      hpMult: 1.00,
      atkMult: 1.00,
      skillCdMult: 1.00,
      atkCdMult: 1.00,
      goldMult: 2,
      expMult: 1.00,
      minRarIdx: 3,
      lootLabel: 'Vật phẩm Sử Thi',
      tier: 2
    },
    alpha: {
      id: 'alpha',
      label: 'Khó (Alpha)',
      short: 'Khó',
      icon: '🔴',
      color: '#f87171',
      hpMult: 1.65,
      atkMult: 1.40,
      skillCdMult: 0.65,
      atkCdMult: 0.85,
      goldMult: 4,
      expMult: 1.75,
      minRarIdx: 4,
      lootLabel: 'Vật phẩm Truyền Thuyết (Vàng) + Huy hiệu Alpha',
      tier: 3
    }
  };

  const BOSS_DIFF_ORDER = ['gamma', 'beta', 'alpha'];

  const BOSS_BASE_GOLD = {
    boss_arachne: 1500,
    boss_wendigo: 2400,
    boss_ignis_rex: 3600,
    boss_leviathan: 5000,
    boss_chronos_prime: 7500
  };

  const BOSS_DISPLAY_NAMES = {
    boss_arachne: 'Arachne',
    boss_wendigo: 'Wendigo',
    boss_ignis_rex: 'Ignis Rex',
    boss_leviathan: 'Leviathan',
    boss_chronos_prime: 'Chronos Prime'
  };

  const BOSS_TEK_KEYS = {
    boss_arachne: 'tek_arachne',
    boss_wendigo: 'tek_wendigo',
    boss_ignis_rex: 'tek_ignis',
    boss_leviathan: 'tek_leviathan',
    boss_chronos_prime: 'tek_chronos'
  };

  // Mở khóa công thức theo từng bậc độ khó của 5 Siêu Boss
  const BOSS_TIER_UNLOCKS = {
    boss_arachne: {
      gamma: {
        keys: ['item:protect_charm', 'item:net_large'],
        label: 'Bùa Bảo Hộ & Lưới Cáp Khổng Lồ'
      },
      beta: {
        keys: ['armor:armor_arachne', 'item:saddle_mythic'],
        label: 'Giáp Tơ Bóng Đêm (5 mảnh) & Yên Thần Thú Aether'
      },
      alpha: {
        keys: ['weapon:boss_arachne_bow', 'tek:tek_arachne'],
        label: 'Cung Kép Độc Nha Arachne & Toàn bộ Di Vật Arachne'
      }
    },
    boss_wendigo: {
      gamma: {
        keys: ['item:cryopod', 'item:pet_exp_potion'],
        label: 'Viên Nang Cryopod & Thuốc Tăng EXP Thú'
      },
      beta: {
        keys: ['armor:armor_wendigo', 'item:saddle_sauropod'],
        label: 'Giáp Lông Bão Tuyết (5 mảnh) & Yên Cổ Dài Siêu Thú'
      },
      alpha: {
        keys: ['weapon:boss_wendigo_scythe', 'tek:tek_wendigo'],
        label: 'Lưỡi Hái Hàn Băng Wendigo & Toàn bộ Di Vật Wendigo'
      }
    },
    boss_ignis_rex: {
      gamma: {
        keys: ['item:awakening_elixir', 'item:stun_grenade'],
        label: 'Thuốc Thức Tỉnh Nguyên Tố & Lựu Đạn Choáng'
      },
      beta: {
        keys: ['weapon:boss_ignis_blade', 'pet:chrono_raptor'],
        label: 'Đại Kiếm Hỏa Long & Lắp Ráp Chrono Raptor'
      },
      alpha: {
        keys: ['weapon:boss_ignis_cannon', 'tek:tek_ignis'],
        label: 'Đại Pháo Dung Nham Ignis & Toàn bộ Di Vật Ignis'
      }
    },
    boss_leviathan: {
      gamma: {
        keys: ['item:mindwipe_tonic', 'item:capsule'],
        label: 'Thuốc Tẩy Điểm Tiềm Năng & Viên Nang Thu Thú'
      },
      beta: {
        keys: ['armor:armor_leviathan', 'item:saddle_quantum'],
        label: 'Giáp Thâm Hải Áp Suất Cao (5 mảnh) & Yên Quang Tử'
      },
      alpha: {
        keys: ['weapon:boss_leviathan_trident', 'tek:tek_leviathan'],
        label: 'Đinh Ba Lôi Thủy Leviathan & Toàn bộ Di Vật Leviathan'
      }
    },
    boss_chronos_prime: {
      gamma: {
        keys: ['item:plasma_cell', 'item:super_emp_cell'],
        label: 'Pin Plasma & Đạn Siêu Xung EMP'
      },
      beta: {
        keys: ['armor:armor_aether', 'pet:aether_rex'],
        label: 'Giáp Cơ Khí Aether (5 mảnh) & Lắp Ráp Aether Rex'
      },
      alpha: {
        keys: ['weapon:boss_aether_railgun', 'tek:tek_chronos'],
        label: 'Railgun Aether & Toàn bộ Di Vật Chronos'
      }
    }
  };

  function getBossDifficulty(diffId) {
    return BOSS_DIFFICULTIES[diffId] || BOSS_DIFFICULTIES.beta;
  }

  function getBossGoldReward(bossId, diffId) {
    const base = BOSS_BASE_GOLD[bossId] || 1500;
    const diff = getBossDifficulty(diffId);
    return Math.round(base * diff.goldMult);
  }

  function getAltarTribute(gate, diffId) {
    const diff = getBossDifficulty(diffId);
    const gid = (gate && gate.id) || '';
    const seals = (gate && Array.isArray(gate.seals)) ? gate.seals : [];
    const reqTrib = !!(gate && gate.requireTribute);
    const out = {};

    if (diff.id === 'gamma') {
      if (gid === 'altar_arachne') out.seal_moc = 1;
      else if (gid === 'altar_wendigo') out.seal_bang = 1;
      else if (gid === 'altar_ignis_rex') out.seal_hoa = 1;
      else if (gid === 'altar_leviathan') out.seal_hai = 1;
      else if (gid === 'altar_chronos_prime') {
        out.seal_moc = 1;
        out.seal_bang = 1;
        out.seal_hoa = 1;
      } else if (seals.length > 0) {
        out[seals[0]] = 1;
      }
      return out;
    }

    seals.forEach(s => {
      out[s] = (out[s] || 0) + 1;
    });

    if (diff.id === 'beta') {
      if (reqTrib) out.boss_tribute = (out.boss_tribute || 0) + 1;
      return out;
    }

    // Alpha (Khó)
    out.boss_tribute = (out.boss_tribute || 0) + 2;
    if (gid === 'altar_chronos_prime') {
      out.element_crystal = (out.element_crystal || 0) + 5;
    }
    return out;
  }

  function normalizeArmorSetId(armorId) {
    if (!armorId) return '';
    return String(armorId).replace(/_(head|chest|legs|hands|feet)$/, '');
  }

  function getRecipeCanonicalKey(r) {
    if (!r) return '';
    if (r.outWeapon) return 'weapon:' + r.outWeapon;
    if (r.outArmor) return 'armor:' + normalizeArmorSetId(r.outArmor);
    if (r.outPet) return 'pet:' + r.outPet;
    if (r.out) return 'item:' + r.out;
    return '';
  }

  function getRecipeExactKey(r) {
    if (!r) return '';
    if (r.outWeapon) return 'weapon:' + r.outWeapon;
    if (r.outArmor) return 'armor:' + r.outArmor;
    if (r.outPet) return 'pet:' + r.outPet;
    if (r.out) return 'item:' + r.out;
    return '';
  }

  function getBossRecipeRequirement(r) {
    if (!r) return null;
    const node = r.techNode || '';
    if (!node.startsWith('tek_')) return null;

    const cKey = getRecipeCanonicalKey(r);
    if (cKey === 'item:super_emp_cell') {
      return { bossId: 'boss_chronos_prime', diff: 'gamma', bossName: 'Chronos Prime', diffLabel: 'Yếu (Gamma)', icon: '🟢' };
    }

    const betaMap = {
      'armor:armor_arachne': 'boss_arachne',
      'armor:armor_wendigo': 'boss_wendigo',
      'weapon:boss_ignis_blade': 'boss_ignis_rex',
      'armor:armor_leviathan': 'boss_leviathan',
      'armor:armor_aether': 'boss_chronos_prime'
    };
    if (betaMap[cKey]) {
      const bid = betaMap[cKey];
      return { bossId: bid, diff: 'beta', bossName: BOSS_DISPLAY_NAMES[bid] || bid, diffLabel: 'Trung Bình (Beta)', icon: '🟡' };
    }

    const alphaMap = {
      'weapon:boss_arachne_bow': 'boss_arachne',
      'weapon:boss_wendigo_scythe': 'boss_wendigo',
      'weapon:boss_ignis_cannon': 'boss_ignis_rex',
      'weapon:boss_leviathan_trident': 'boss_leviathan',
      'weapon:boss_aether_railgun': 'boss_chronos_prime'
    };
    if (alphaMap[cKey]) {
      const bid = alphaMap[cKey];
      return { bossId: bid, diff: 'alpha', bossName: BOSS_DISPLAY_NAMES[bid] || bid, diffLabel: 'Khó (Alpha)', icon: '🔴' };
    }

    // Fallback by techNode
    const tekToBoss = {
      tek_arachne: 'boss_arachne',
      tek_wendigo: 'boss_wendigo',
      tek_ignis: 'boss_ignis_rex',
      tek_leviathan: 'boss_leviathan',
      tek_chronos: 'boss_chronos_prime'
    };
    const fb = tekToBoss[node];
    if (fb) {
      return { bossId: fb, diff: 'alpha', bossName: BOSS_DISPLAY_NAMES[fb] || fb, diffLabel: 'Khó (Alpha)', icon: '🔴' };
    }
    return null;
  }

  function isRecipeUnlocked(r, state) {
    if (!r) return false;
    if (!state) return !r.techNode;

    const cKey = getRecipeCanonicalKey(r);
    const eKey = getRecipeExactKey(r);
    const unlockedBoss = Array.isArray(state.unlockedBossRecipes) ? state.unlockedBossRecipes : [];
    if (unlockedBoss.includes(cKey) || unlockedBoss.includes(eKey)) return true;

    const unlockedTech = Array.isArray(state.unlockedTech) ? state.unlockedTech : [];
    const bossReq = getBossRecipeRequirement(r);
    if (bossReq) {
      const bp = state.bossProgress && state.bossProgress[bossReq.bossId];
      if (bp && bp[bossReq.diff]) return true;
      if (r.techNode && unlockedTech.includes(r.techNode)) return true;
      return false;
    }

    return !r.techNode || unlockedTech.includes(r.techNode);
  }

  function ensureBossProgress(state) {
    if (!state) return {};
    if (!state.bossProgress || typeof state.bossProgress !== 'object') {
      state.bossProgress = {};
    }
    if (!Array.isArray(state.unlockedBossRecipes)) {
      state.unlockedBossRecipes = [];
    }
    return state.bossProgress;
  }

  function recordBossVictory(state, bossId, diffId) {
    if (!state || !bossId) return { newlyUnlockedKeys: [], newlyUnlockedLabels: [], isFirstAlpha: false };
    const diff = getBossDifficulty(diffId);
    const bpMap = ensureBossProgress(state);
    if (!bpMap[bossId] || typeof bpMap[bossId] !== 'object') {
      bpMap[bossId] = { gamma: false, beta: false, alpha: false, kills: { gamma: 0, beta: 0, alpha: 0 } };
    }
    const entry = bpMap[bossId];
    if (!entry.kills || typeof entry.kills !== 'object') {
      entry.kills = { gamma: 0, beta: 0, alpha: 0 };
    }
    entry.kills[diff.id] = (Number(entry.kills[diff.id]) || 0) + 1;

    const wasAlpha = !!entry.alpha;
    if (diff.tier >= 1) entry.gamma = true;
    if (diff.tier >= 2) entry.beta = true;
    if (diff.tier >= 3) entry.alpha = true;
    const isFirstAlpha = diff.tier >= 3 && !wasAlpha;

    const unlocks = BOSS_TIER_UNLOCKS[bossId];
    const newlyUnlockedKeys = [];
    const newlyUnlockedLabels = [];
    const list = state.unlockedBossRecipes;
    if (!Array.isArray(state.unlockedTech)) state.unlockedTech = [];

    if (unlocks) {
      BOSS_DIFF_ORDER.forEach(dKey => {
        const dCfg = BOSS_DIFFICULTIES[dKey];
        if (!dCfg || dCfg.tier > diff.tier) return;
        const pack = unlocks[dKey];
        if (!pack || !Array.isArray(pack.keys)) return;
        let addedInPack = false;
        pack.keys.forEach(k => {
          if (k.startsWith('tek:')) {
            const tn = k.slice(4);
            if (!state.unlockedTech.includes(tn)) {
              state.unlockedTech.push(tn);
              newlyUnlockedKeys.push(k);
              addedInPack = true;
            }
          } else if (!list.includes(k)) {
            list.push(k);
            newlyUnlockedKeys.push(k);
            addedInPack = true;
          }
        });
        if (addedInPack && pack.label) {
          newlyUnlockedLabels.push(`${dCfg.icon} ${pack.label}`);
        }
      });
    }

    // Đảm bảo alpha luôn đẩy tek_* vào unlockedTech
    const tekKey = BOSS_TEK_KEYS[bossId];
    if (diff.tier >= 3 && tekKey && !state.unlockedTech.includes(tekKey)) {
      state.unlockedTech.push(tekKey);
    }

    return { newlyUnlockedKeys, newlyUnlockedLabels, isFirstAlpha, diff };
  }

  function migrateLegacyBossProgress(state) {
    if (!state || typeof state !== 'object') return state;
    const bpMap = ensureBossProgress(state);
    const defBosses = (state.player && Array.isArray(state.player.defeatedBosses)) ? state.player.defeatedBosses : [];
    const unlockedTech = Array.isArray(state.unlockedTech) ? state.unlockedTech : [];
    const bossIds = Object.keys(BOSS_TEK_KEYS);

    bossIds.forEach(bid => {
      const tek = BOSS_TEK_KEYS[bid];
      const legacyKilled = defBosses.includes(bid) || unlockedTech.includes(tek);
      if (!legacyKilled) return;
      if (!bpMap[bid] || typeof bpMap[bid] !== 'object') {
        bpMap[bid] = { gamma: true, beta: true, alpha: false, kills: { gamma: 0, beta: 1, alpha: 0 } };
      } else {
        if (!bpMap[bid].gamma) bpMap[bid].gamma = true;
        if (!bpMap[bid].beta) bpMap[bid].beta = true;
      }
      const unlocks = BOSS_TIER_UNLOCKS[bid];
      if (unlocks) {
        ['gamma', 'beta'].forEach(dk => {
          (unlocks[dk].keys || []).forEach(k => {
            if (!k.startsWith('tek:') && !state.unlockedBossRecipes.includes(k)) {
              state.unlockedBossRecipes.push(k);
            }
          });
        });
        if (unlockedTech.includes(tek)) {
          (unlocks.alpha.keys || []).forEach(k => {
            if (!k.startsWith('tek:') && !state.unlockedBossRecipes.includes(k)) {
              state.unlockedBossRecipes.push(k);
            }
          });
        }
      }
    });

    return state;
  }

  // --------------------------------------------------------------------------
  // 2. CỬA HÀNG TRAO ĐỔI TIỀN VÀNG (MERCHANT SHOP)
  // --------------------------------------------------------------------------
  const SHOP_CATEGORIES = [
    { id: 'mat', name: 'Nguyên liệu', icon: '🪵' },
    { id: 'tame', name: 'Thuần hóa & Thuốc', icon: '🧪' },
    { id: 'ammo', name: 'Đạn & Bùa cường hóa', icon: '⚡' },
    { id: 'rare', name: 'Công thức & Đồ hiếm', icon: '📜' }
  ];

  const SHOP_ITEMS = [
    // --- NHÓM 1: NGUYÊN LIỆU ---
    { id: 'wood', cat: 'mat', price: 6 },
    { id: 'stone', cat: 'mat', price: 6 },
    { id: 'fiber', cat: 'mat', price: 4 },
    { id: 'thatch', cat: 'mat', price: 4 },
    { id: 'flint', cat: 'mat', price: 8 },
    { id: 'hide', cat: 'mat', price: 10 },
    { id: 'charcoal', cat: 'mat', price: 14 },
    { id: 'iron_ore', cat: 'mat', price: 18 },
    { id: 'iron_ingot', cat: 'mat', price: 32 },
    { id: 'sulfur', cat: 'mat', price: 25 },
    { id: 'oil', cat: 'mat', price: 30 },
    { id: 'crystal', cat: 'mat', price: 40 },
    { id: 'lava_stone', cat: 'mat', price: 48 },
    { id: 'ice_crystal', cat: 'mat', price: 48 },
    { id: 'obsidian', cat: 'mat', price: 65 },
    { id: 'alloy', cat: 'mat', price: 85 },
    { id: 'pearl', cat: 'mat', price: 55 },
    { id: 'black_pearl', cat: 'mat', price: 180 },
    { id: 'element_crystal', cat: 'mat', price: 140 },
    { id: 'energy_core', cat: 'mat', price: 420 },

    // --- NHÓM 2: THUẦN HÓA & THUỐC ---
    { id: 'cooked_meat', cat: 'tame', price: 20 },
    { id: 'prime_meat', cat: 'tame', price: 55 },
    { id: 'heal_potion', cat: 'tame', price: 45 },
    { id: 'narcotic', cat: 'tame', price: 30 },
    { id: 'kibble_basic', cat: 'tame', price: 65 },
    { id: 'kibble_regular', cat: 'tame', price: 120 },
    { id: 'kibble_superior', cat: 'tame', price: 220 },
    { id: 'kibble_exceptional', cat: 'tame', price: 360 },
    { id: 'bola', cat: 'tame', price: 35 },
    { id: 'net_medium', cat: 'tame', price: 85 },
    { id: 'net_large', cat: 'tame', price: 180 },
    { id: 'tame_booster', cat: 'tame', price: 220 },
    { id: 'pet_exp_potion', cat: 'tame', price: 280 },
    { id: 'capsule', cat: 'tame', price: 240 },
    { id: 'cryopod', cat: 'tame', price: 520 },
    { id: 'mindwipe_tonic', cat: 'tame', price: 650 },
    { id: 'awakening_elixir', cat: 'tame', price: 900 },

    // --- NHÓM 3: ĐẠN & BÙA CƯỜNG HÓA ---
    { id: 'tranq_dart', cat: 'ammo', price: 12 },
    { id: 'ammo', cat: 'ammo', price: 10 },
    { id: 'acid_flask', cat: 'ammo', price: 32 },
    { id: 'emp_cell', cat: 'ammo', price: 55 },
    { id: 'plasma_cell', cat: 'ammo', price: 75 },
    { id: 'super_emp_cell', cat: 'ammo', price: 140 },
    { id: 'smoke_bomb', cat: 'ammo', price: 40 },
    { id: 'stun_grenade', cat: 'ammo', price: 65 },
    { id: 'flare', cat: 'ammo', price: 25 },
    { id: 'protect_charm', cat: 'ammo', price: 480 },

    // --- NHÓM 4: CÔNG THỨC & ĐỒ HIẾM ---
    {
      id: 'bp_kibble_sup', cat: 'rare', kind: 'blueprint', icon: '📜', iconId: 'kibble_superior',
      name: 'Công thức Kibble Thượng Hạng', price: 800,
      unlockTech: 'tm_kibble', unlockRecipe: 'item:kibble_superior',
      desc: 'Mở khóa vĩnh viễn công thức Kibble Thượng Hạng & Đặc Biệt.'
    },
    {
      id: 'bp_saddle_air', cat: 'rare', kind: 'blueprint', icon: '📜', iconId: 'saddle_air',
      name: 'Công thức Yên Bay Hạng Nặng', price: 950,
      unlockTech: 'tm_saddle_air', unlockRecipe: 'item:saddle_air',
      desc: 'Mở khóa chế tạo Yên Hạng Nặng cho thú bay.'
    },
    {
      id: 'bp_cryopod', cat: 'rare', kind: 'blueprint', icon: '📜', iconId: 'cryopod',
      name: 'Công thức Viên Nang Cryopod', price: 1200,
      unlockRecipe: 'item:cryopod',
      desc: 'Mở khóa chế tạo Viên Nang Đông Lạnh Cryopod tại Xưởng.'
    },
    {
      id: 'bp_protect_charm', cat: 'rare', kind: 'blueprint', icon: '📜', iconId: 'protect_charm',
      name: 'Công thức Bùa Bảo Hộ Cường Hóa', price: 1400,
      unlockRecipe: 'item:protect_charm',
      desc: 'Mở khóa pha Bùa Bảo Hộ +10..+15 tại Bàn Giả Kim.'
    },
    {
      id: 'bp_tranq_rifle', cat: 'rare', kind: 'blueprint', icon: '📜', iconId: 'tranq_rifle',
      name: 'Công thức Súng Điện Từ Gây Mê', price: 1800,
      unlockTech: 'tm_tranq_rifle', unlockRecipe: 'weapon:tranq_rifle',
      desc: 'Mở khóa chế tạo Súng Điện Từ Gây Mê siêu mạnh.'
    },
    {
      id: 'bp_mindwipe', cat: 'rare', kind: 'blueprint', icon: '📜', iconId: 'mindwipe_tonic',
      name: 'Công thức Thuốc Tẩy Điểm & Thức Tỉnh', price: 2200,
      unlockTech: 'tl_mindwipe', unlockRecipe: 'item:mindwipe_tonic',
      desc: 'Mở khóa nhánh Thuốc Tẩy Điểm & Thức Tỉnh Nguyên Tố.'
    },
    { id: 'amber', cat: 'rare', price: 120 },
    { id: 'spyglass', cat: 'rare', price: 180 },
    { id: 'grappling_hook', cat: 'rare', price: 220 },
    { id: 'flippers', cat: 'rare', price: 260 },
    { id: 'saddle_land', cat: 'rare', price: 160 },
    { id: 'saddle_water', cat: 'rare', price: 380 },
    { id: 'saddle_air', cat: 'rare', price: 480 },
    { id: 'hacker_tool', cat: 'rare', price: 520 },
    { id: 'saddle_sauropod', cat: 'rare', price: 780 },
    { id: 'boss_tribute', cat: 'rare', price: 950 },
    { id: 'saddle_mythic', cat: 'rare', price: 1150 },
    { id: 'saddle_quantum', cat: 'rare', price: 1600 }
  ];

  const SHOP_BUY_PRICE_MAP = {};
  SHOP_ITEMS.forEach(entry => {
    if (entry && entry.kind !== 'blueprint' && entry.id && entry.price > 0) {
      SHOP_BUY_PRICE_MAP[entry.id] = entry.price;
    }
  });

  // Giá bán riêng cho các vật phẩm không có trong danh mục Mua (đảm bảo cân bằng)
  const EXTRA_SELL_PRICES = {
    gold_ore: 65,
    red_crystal: 45,
    blue_crystal: 45,
    ancient_wood: 10,
    bamboo: 4,
    limestone: 8,
    granite: 14,
    fur: 10,
    feather: 6,
    bone: 8,
    ancient_horn: 28,
    chitin: 12,
    shell: 8,
    venom: 16,
    venom_fang: 22,
    acid_gland: 24,
    tech_scrap: 22,
    chip: 45,
    optic_wire: 40,
    glass: 12,
    gasoline: 35,
    gunpowder: 10,
    berry: 2,
    meat: 6,
    fish: 6,
    cooked_prime: 32,
    kibble: 50,
    seed: 2,
    resin: 6,
    egg_small: 15,
    egg_med: 30,
    egg_large: 60,
    egg_special: 120,
    seal_moc: 220,
    seal_doc: 220,
    seal_nham: 220,
    seal_hai: 220,
    seal_bang: 220,
    seal_hoa: 220
  };

  function getItemSellPrice(itemId) {
    if (!itemId) return 0;
    const buy = SHOP_BUY_PRICE_MAP[itemId];
    if (buy && buy > 0) {
      // Bán luôn thấp hơn mua (44% giá mua, tối thiểu 2G, luôn < buy)
      return Math.min(buy - 1, Math.max(2, Math.floor(buy * 0.44)));
    }
    if (EXTRA_SELL_PRICES[itemId] !== undefined) {
      return Math.max(2, EXTRA_SELL_PRICES[itemId]);
    }
    return 4;
  }

  function isBlueprintOwned(entry, state) {
    if (!entry || entry.kind !== 'blueprint' || !state) return false;
    const tech = Array.isArray(state.unlockedTech) ? state.unlockedTech : [];
    const bossRec = Array.isArray(state.unlockedBossRecipes) ? state.unlockedBossRecipes : [];
    if (entry.unlockTech && tech.includes(entry.unlockTech)) return true;
    if (entry.unlockRecipe && bossRec.includes(entry.unlockRecipe)) return true;
    return false;
  }

  KNG.V250 = {
    version: VERSION,
    BOSS_DIFFICULTIES,
    BOSS_DIFF_ORDER,
    BOSS_BASE_GOLD,
    BOSS_DISPLAY_NAMES,
    BOSS_TEK_KEYS,
    BOSS_TIER_UNLOCKS,
    getBossDifficulty,
    getBossGoldReward,
    getAltarTribute,
    getRecipeCanonicalKey,
    getBossRecipeRequirement,
    isRecipeUnlocked,
    ensureBossProgress,
    recordBossVictory,
    migrateLegacyBossProgress,
    SHOP_CATEGORIES,
    SHOP_ITEMS,
    SHOP_BUY_PRICE_MAP,
    getItemSellPrice,
    isBlueprintOwned
  };
})(typeof window !== 'undefined' ? window : globalThis);
